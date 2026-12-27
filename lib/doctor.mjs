// Diagnóstico de um projeto com harness. Cada checagem devolve achados
// { level: 'error'|'warn'|'info', check, message, fix }.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { loadCatalog } from './catalog.mjs';
import { dirHash, exists, fileHash, isLink, listDirs, listFiles, readFrontmatter, readText } from './fsutil.mjs';
import { contentHash, GITIGNORE_ENTRIES, managedPairs, upstreamContent } from './scaffold.mjs';
import { decideManaged, managedAgents, readState } from './state.mjs';

const finding = (level, check, message, fix = '') => ({ level, check, message, fix });
const MOJIBAKE = /Ã[\u0080-¿]|â€[\u0080-¿‘-”™]/;
const MAX_HOOK_TIMEOUT_S = 600;
const GUARD = /guard\.(mjs|ps1)/;
const PS1_HOOK = /\.claude[\\/]+harness[\\/]+(guard|sync-skills)\.ps1/;
const ps1Warning = (check, file) => finding('warn', check, `${file} chama os hooks em PowerShell: só funcionam no Windows.`, 'harness update (migra para guard.mjs/sync-skills.mjs)');

function checkConstitution(dir) {
  const out = [];
  if (!exists(path.join(dir, 'AGENTS.md'))) {
    out.push(finding('error', 'constituicao', 'AGENTS.md ausente: o Codex fica sem instruções do projeto.', 'harness init'));
  }
  const claude = path.join(dir, 'CLAUDE.md');
  if (exists(claude) && !/^\s*@AGENTS\.md/m.test(readText(claude))) {
    out.push(finding('warn', 'constituicao', 'CLAUDE.md não importa @AGENTS.md: regras podem divergir entre Claude e Codex.', 'mover o universal para AGENTS.md e começar CLAUDE.md com "@AGENTS.md" (QUICKSTART 2.1)'));
  }
  return out;
}

function checkSkills(dir) {
  const out = [];
  const src = path.join(dir, '.agents', 'skills');
  for (const name of listDirs(src)) {
    const files = fs.readdirSync(path.join(src, name));
    if (!files.includes('SKILL.md')) {
      const wrong = files.find((f) => f.toLowerCase() === 'skill.md');
      out.push(finding('error', 'skills', `.agents/skills/${name}: ${wrong ? `"${wrong}" deveria ser "SKILL.md"` : 'sem SKILL.md'} (não é descoberta no Linux/CI).`, 'renomear para SKILL.md'));
      continue;
    }
    const fm = readFrontmatter(path.join(src, name, 'SKILL.md'));
    if (!fm?.name || !fm?.description) {
      out.push(finding('error', 'skills', `.agents/skills/${name}: frontmatter sem name/description — a skill nunca dispara.`, 'adicionar frontmatter (skills/README.md)'));
    } else if (fm.name !== name) {
      out.push(finding('warn', 'skills', `.agents/skills/${name}: name "${fm.name}" difere da pasta.`, 'igualar name ao nome da pasta'));
    }
  }
  return out;
}

/** Regra longa é regra ignorada; 1024 é o teto da especificação de skills; 0,4 fica bem acima de qualquer par do harness (0,19). */
const MAX_RULE_LINES = 200;
const MAX_DESCRIPTION = 1024;
const MAX_SIMILARITY = 0.4;
const MIN_WORDS = 5;

function checkRuleSize(dir) {
  return ['AGENTS.md', 'CLAUDE.md'].flatMap((f) => {
    const p = path.join(dir, f);
    const lines = exists(p) ? readText(p).trimEnd().split('\n').length : 0;
    return lines > MAX_RULE_LINES ? [finding('warn', 'tamanho', `${f} tem ${lines} linhas (ideal: até ${MAX_RULE_LINES}): entra em toda conversa e regra demais é ignorada.`, 'mover detalhe para docs/ ou para uma skill e deixar só o caminho')] : [];
  });
}

function descriptionOf(file) {
  const m = readText(file).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  try { return String(parse(m[1]).description ?? ''); } catch { return readFrontmatter(file)?.description ?? ''; }
}

const keywords = (text) => new Set(text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z0-9]{4,}/g) ?? []);

/** Fração de palavras em comum entre duas descriptions (0 a 1). */
export function similarity(a, b) {
  const [x, y] = [keywords(a), keywords(b)];
  if (Math.min(x.size, y.size) < MIN_WORDS) return 0;
  const common = [...x].filter((w) => y.has(w)).length;
  return common / (x.size + y.size - common);
}

/** O agente escolhe a skill pela description: longa demais é cortada, parecida demais confunde. */
function checkDescriptions(dir) {
  const src = path.join(dir, '.agents', 'skills');
  const skills = listDirs(src).filter((n) => exists(path.join(src, n, 'SKILL.md')))
    .map((name) => ({ name, text: descriptionOf(path.join(src, name, 'SKILL.md')) }));
  const long = skills.filter((s) => s.text.length > MAX_DESCRIPTION).map((s) => finding('warn', 'description', `.agents/skills/${s.name}: description com ${s.text.length} caracteres (máximo ${MAX_DESCRIPTION}).`, 'deixar só o que faz e quando usar; o resto vai para o corpo'));
  const alike = skills.flatMap((a, i) => skills.slice(i + 1).filter((b) => similarity(a.text, b.text) >= MAX_SIMILARITY)
    .map((b) => finding('warn', 'description', `${a.name} e ${b.name} têm descriptions parecidas: o agente pode chamar a errada.`, 'dizer em cada uma quando usar a outra, ou juntar as duas')));
  return [...long, ...alike];
}

/** O Claude Code ignora em silêncio ferramenta que não existe: o agente fica sem ela. */
const TOOLS = new Set(['Agent', 'Bash', 'Edit', 'Glob', 'Grep', 'LSP', 'Monitor', 'NotebookEdit', 'PowerShell', 'Read', 'Skill', 'TaskStop', 'TodoWrite', 'ToolSearch', 'WebFetch', 'WebSearch', 'Write']);

export function unknownTools(tools = '') {
  const names = Array.isArray(tools) ? tools : String(tools).split(/,(?![^(]*\))/);
  return names.map((t) => t.trim().replace(/\(.*\)$/, '')).filter((t) => t && t !== '*' && !t.startsWith('mcp__') && !TOOLS.has(t));
}

function checkAgents(dir) {
  const agents = path.join(dir, '.claude', 'agents');
  return listFiles(agents).filter((f) => f.endsWith('.md')).flatMap((f) => {
    const unknown = unknownTools(readFrontmatter(path.join(agents, f))?.tools);
    return unknown.length ? [finding('warn', 'agentes', `.claude/agents/${f}: ferramenta inexistente (${unknown.join(', ')}); o agente fica sem ela.`, 'corrigir tools: no frontmatter (busca em arquivos = Grep, Glob)')] : [];
  });
}

/** Skills instaladas com o nome antigo (`renamed` do bundles.yaml): não recebem mais update. */
function checkRenamed(dir, harnessRoot) {
  const { renamed } = loadCatalog(harnessRoot);
  const old = listDirs(path.join(dir, '.agents', 'skills')).filter((n) => renamed[n]);
  if (!old.length) return [];
  const pairs = old.map((n) => `${n} → ${renamed[n]}`).join(', ');
  return [finding('warn', 'renomeada', `skills com nome antigo (o harness não as atualiza mais): ${pairs}.`, `cópia adaptada ao projeto: git mv .agents/skills/<antigo> .agents/skills/<novo> (idem em .claude/skills; o guard bloqueia rm -rf) e trocar o name no SKILL.md. Sem adaptação: npx skills remove ${old.join(' ')} -y && harness init --skills ${old.map((n) => renamed[n]).join(',')} --yes`)];
}

function checkParity(dir) {
  const out = [];
  const src = path.join(dir, '.agents', 'skills');
  const dst = path.join(dir, '.claude', 'skills');
  for (const name of listDirs(src)) {
    const copy = path.join(dst, name);
    if (isLink(copy)) continue;
    if (!exists(copy)) {
      out.push(finding('warn', 'paridade', `${name}: falta a cópia em .claude/skills (Claude Code não vê).`, 'abrir uma sessão do Claude Code (sync-skills) ou harness update'));
    } else if (dirHash(path.join(src, name)) !== dirHash(copy)) {
      out.push(finding('warn', 'paridade', `${name}: .claude/skills difere de .agents/skills.`, 'editar só em .agents/skills; o sync recria a cópia'));
    }
  }
  for (const name of listDirs(dst).filter((n) => !exists(path.join(src, n)))) {
    out.push(finding('warn', 'paridade', `${name}: existe só em .claude/skills (o Codex não vê).`, `mover para .agents/skills/${name}`));
  }
  return out;
}

function checkMojibake(dir) {
  const roots = ['AGENTS.md', 'CLAUDE.md', 'PROJECT.md', '.agents', '.claude', '.codex'];
  const bad = roots.flatMap((r) => {
    const p = path.join(dir, r);
    if (!exists(p)) return [];
    const files = fs.statSync(p).isDirectory() ? listFiles(p).map((f) => `${r}/${f}`) : [r];
    // Ignora trechos de código: doc que ensina a detectar mojibake cita `Ã©` como exemplo.
    const prose = (f) => readText(path.join(dir, f)).replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    return files.filter((f) => /\.(md|ya?ml|toml|json)$/i.test(f) && MOJIBAKE.test(prose(f)));
  });
  if (!bad.length) return [];
  const sample = bad.slice(0, 5).join(', ') + (bad.length > 5 ? ` (+${bad.length - 5})` : '');
  return [finding('error', 'encoding', `${bad.length} arquivo(s) com acentos corrompidos (dupla codificação): ${sample}`, 'restaurar de uma cópia limpa (QUICKSTART 2.1, passo 1)')];
}

function hookCommands(settings, event) {
  return (settings.hooks?.[event] ?? []).flatMap((g) => g.hooks ?? []);
}

function checkClaudeSettings(dir) {
  const p = path.join(dir, '.claude', 'settings.json');
  if (!exists(p)) return [finding('error', 'claude', '.claude/settings.json ausente: sem damage-control no Claude Code.', 'harness init')];
  let s;
  try { s = JSON.parse(readText(p)); } catch (e) { return [finding('error', 'claude', `settings.json inválido: ${e.message}`)]; }
  const out = [];
  const all = Object.keys(s.hooks ?? {}).flatMap((ev) => hookCommands(s, ev));
  if (!hookCommands(s, 'PreToolUse').some((h) => GUARD.test(h.command ?? ''))) {
    out.push(finding('error', 'claude', 'hook PreToolUse do guard ausente: comandos destrutivos não são bloqueados.', 'ver templates/.claude-template/settings.json'));
  }
  if (all.some((h) => PS1_HOOK.test(h.command ?? ''))) out.push(ps1Warning('claude', '.claude/settings.json'));
  if (!hookCommands(s, 'SessionStart').some((h) => h.command?.includes('sync-skills'))) {
    out.push(finding('warn', 'claude', 'hook SessionStart do sync-skills ausente: .claude/skills pode ficar desatualizada.', 'ver templates/.claude-template/settings.json'));
  }
  if (!all.some((h) => h.command?.includes('triggers.mjs'))) {
    out.push(finding('info', 'claude', 'hook de gatilhos ausente: skills e agentes não são sugeridos automaticamente.', 'harness update'));
  }
  for (const h of all.filter((h) => h.timeout > MAX_HOOK_TIMEOUT_S)) {
    out.push(finding('warn', 'claude', `hook com timeout ${h.timeout} — a unidade é SEGUNDOS.`, 'usar 10–30'));
  }
  if (s.customInstructions !== undefined) {
    out.push(finding('info', 'claude', 'chave "customInstructions" não é configuração do Claude Code (ignorada).', 'mover o conteúdo para AGENTS.md'));
  }
  if ((s.permissions?.allow ?? []).includes('Bash(git*)')) {
    out.push(finding('warn', 'claude', '"Bash(git*)" libera git push --force sem perguntar.', 'listar subcomandos seguros (template)'));
  }
  return out;
}

function checkRules(dir) {
  const json = path.join(dir, '.claude', 'damage-control-rules.json');
  if (!exists(json)) {
    return exists(path.join(dir, '.claude', 'damage-control-rules.yaml'))
      ? [finding('warn', 'regras', '.claude/damage-control-rules.yaml não é aplicado por nenhum hook.', 'portar as regras para .claude/damage-control-rules.json (templates/damage-control-rules.json) e apagar o .yaml')]
      : [];
  }
  let rules;
  try { rules = JSON.parse(readText(json)); } catch (e) {
    return [finding('error', 'regras', `damage-control-rules.json inválido (${e.message}): o guard ignora as regras do projeto.`, 'corrigir o JSON')];
  }
  const bad = [...(rules.blockPatterns ?? []), ...(rules.confirmPatterns ?? [])].filter((r) => {
    try { new RegExp(r.pattern); return false; } catch { return true; }
  });
  return bad.length ? [finding('warn', 'regras', `regex inválida (ignorada pelo guard): ${bad.map((r) => r.pattern).join(', ')}`, 'corrigir o pattern')] : [];
}

function checkCodex(dir) {
  const out = [];
  const cfg = path.join(dir, '.codex', 'config.toml');
  if (!exists(cfg)) {
    out.push(finding('error', 'codex', '.codex/config.toml ausente: sem sandbox/hook no Codex.', 'harness init'));
  } else {
    const text = readText(cfg).replace(/^\s*#.*$/gm, '');
    if (!/\[\[hooks\.PreToolUse\]\]/.test(text) || !GUARD.test(text)) {
      out.push(finding('error', 'codex', '.codex/config.toml sem hook PreToolUse do guard.', 'ver templates/.codex-template/config.toml'));
    } else if (PS1_HOOK.test(text)) {
      out.push(ps1Warning('codex', '.codex/config.toml'));
    }
  }
  if (exists(path.join(dir, '.agents', 'config.toml'))) {
    out.push(finding('warn', 'legado', '.agents/config.toml não é lido pelo Codex.', 'portar o necessário para .codex/config.toml e apagar'));
  }
  for (const legacy of ['agents', 'harness']) {
    if (exists(path.join(dir, '.agents', legacy))) {
      out.push(finding('warn', 'legado', `.agents/${legacy}/ não é lido por nenhum executor.`, 'apagar (fonte: .claude/)'));
    }
  }
  return out;
}

function checkGitignore(dir) {
  const p = path.join(dir, '.gitignore');
  const lines = exists(p) ? readText(p).split(/\r?\n/).map((l) => l.trim()) : [];
  const critical = ['.env', '.claude/settings.local.json', 'data/exports/'];
  const missing = GITIGNORE_ENTRIES.filter((e) => !lines.includes(e));
  const crit = missing.filter((e) => critical.includes(e));
  if (crit.length) return [finding('error', 'gitignore', `.gitignore sem ${crit.join(', ')}.`, 'harness update')];
  if (missing.length) return [finding('info', 'gitignore', `.gitignore sem ${missing.length} entrada(s) padrão: ${missing.join(', ')}.`, 'harness update')];
  return [];
}

/** Arquivos do harness que precisam ir para o git (um `*.json` no .gitignore some com os hooks). */
const MUST_TRACK = ['AGENTS.md', '.claude/settings.json', '.claude/damage-control-rules.json', '.claude/harness/guard.mjs', '.codex/config.toml', '.harness.json', 'skills-lock.json'];

/** Caminhos de `paths` que o .gitignore esconde ([] se não for repo git ou sem git). */
export function gitIgnored(dir, paths) {
  const r = spawnSync('git', ['-c', `safe.directory=${dir.split(path.sep).join('/')}`, '-C', dir, 'check-ignore', '--no-index', ...paths], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/).filter(Boolean) : [];
}

function checkTracked(dir) {
  const present = MUST_TRACK.filter((f) => exists(path.join(dir, f)));
  const ignored = present.length && exists(path.join(dir, '.git')) ? gitIgnored(dir, present) : [];
  return ignored.length
    ? [finding('error', 'gitignore', `o .gitignore esconde arquivos do harness: ${ignored.join(', ')} (não vão para o git; hooks somem em outra máquina).`, `adicionar exceções no .gitignore: ${ignored.map((f) => `!${f}`).join(' ')}`)]
    : [];
}

function checkLock(dir) {
  const p = path.join(dir, 'skills-lock.json');
  if (!exists(p)) return [];
  const lock = JSON.parse(readText(p));
  const missing = Object.keys(lock.skills ?? {}).filter((n) => !exists(path.join(dir, '.agents', 'skills', n)));
  return missing.length ? [finding('error', 'lock', `skills-lock.json lista skills ausentes em .agents/skills: ${missing.join(', ')}.`, 'npx skills experimental_install')] : [];
}

function checkManaged(dir, harnessRoot) {
  const state = readState(dir);
  if (!state) return [finding('info', 'estado', '.harness.json ausente (projeto nunca passou pelo harness CLI).', 'harness update para registrar')];
  const stale = managedPairs(managedAgents(state)).filter((pair) => {
    const content = upstreamContent(harnessRoot, pair);
    if (content === null) return false;
    const to = path.join(dir, pair.dest);
    const local = exists(to) ? fileHash(to) : null;
    return ['create', 'update'].includes(decideManaged({ local, recorded: state.managed?.[pair.dest], upstream: contentHash(content) }));
  }).map((pair) => pair.dest);
  return stale.length ? [finding('info', 'atualizacao', `harness tem arquivo novo/atualizado: ${stale.join(', ')}.`, 'harness update')] : [];
}

export function runDoctor(projectDir, harnessRoot) {
  return [
    ...checkConstitution(projectDir),
    ...checkRuleSize(projectDir),
    ...checkSkills(projectDir),
    ...checkDescriptions(projectDir),
    ...checkAgents(projectDir),
    ...checkRenamed(projectDir, harnessRoot),
    ...checkParity(projectDir),
    ...checkMojibake(projectDir),
    ...checkClaudeSettings(projectDir),
    ...checkRules(projectDir),
    ...checkCodex(projectDir),
    ...checkGitignore(projectDir),
    ...checkTracked(projectDir),
    ...checkLock(projectDir),
    ...checkManaged(projectDir, harnessRoot),
  ];
}
