// Comandos do CLI: init, update, doctor, list.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { alwaysBundles, detectBundles, loadCatalog, resolveBundles } from './catalog.mjs';
import { runDoctor } from './doctor.mjs';
import { exists, fileHash, listFiles } from './fsutil.mjs';
import { ensureGitignore, installTemplates, localAgentPairs, managedPairs, syncManaged, templateVars } from './scaffold.mjs';
import { ensureTriggerHooks, migrateLegacyHooks } from './migrate.mjs';
import { installPlan, missingSkills, runSkillsCli, updateSkills } from './skills.mjs';
import { emptyState, managedAgents, readState, writeState } from './state.mjs';

const ICON = { created: '[ok]  ', create: '[ok]  ', update: '[upd] ', current: '[=]   ', exists: '[skip]', customized: '[!]   ', 'missing-upstream': '[erro]', migrated: '[upd] ', 'hooks-added': '[upd] ', removed: '[del] ', 'legacy-kept': '[!]   ', 'invalid-source': '[erro]' };
const LABEL = { exists: 'já existe', current: 'em dia', update: 'atualizado', customized: 'editado no projeto — mantido (use --force para substituir)', 'missing-upstream': 'não existe no harness', migrated: 'hooks PowerShell → Node', 'hooks-added': 'hook de gatilhos adicionado', removed: 'versão PowerShell removida', 'legacy-kept': 'versão PowerShell editada no projeto — mantida; porte a edição e apague', 'invalid-source': 'agente de origem inválido' };

const say = (msg = '') => console.log(msg);
const step = (msg) => say(`\n> ${msg}`);
const report = (results) => results.forEach((r) => say(`  ${ICON[r.action] ?? '      '} ${r.path}${LABEL[r.action] ? ` (${LABEL[r.action]}${r.detail ? `: ${r.detail}` : ''})` : ''}`));
const split = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

function harnessInfo(harnessRoot, catalog) {
  let commit = 'desconhecido';
  try {
    commit = execFileSync('git', ['-C', harnessRoot, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { /* harness fora de um repo git: fica "desconhecido" */ }
  return { repo: catalog.harnessRepo, commit };
}

async function chooseBundles(catalog, detected, opts) {
  const always = alwaysBundles(catalog);
  if (opts.bundles !== undefined) return [...new Set([...always, ...split(opts.bundles)])];
  const suggested = detected.map((d) => d.bundle);

  step('Bundles');
  for (const [name, b] of Object.entries(catalog.bundles)) {
    const hit = detected.find((d) => d.bundle === name);
    say(`  ${hit ? '[x]' : '[ ]'} ${name.padEnd(17)} ${b.description ?? ''}${hit ? `  ← ${hit.reasons.join('; ')}` : ''}`);
  }
  if (opts.yes || !process.stdin.isTTY) return suggested;

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`\n  Bundles a instalar [${suggested.join(',')}]: `);
  rl.close();
  return answer.trim() ? [...new Set([...always, ...split(answer)])] : suggested;
}

function installSkills(projectDir, source, resolved, opts) {
  const plan = installPlan({ source, skills: resolved.skills, external: resolved.external });
  for (const call of plan) {
    step(`Skills: ${call.label}`);
    const code = runSkillsCli(projectDir, call.args, opts);
    if (code !== 0) say(`  [erro] npx skills saiu com código ${code}`);
  }
  if (opts.dryRun) return [];
  const expected = plan.flatMap((c) => c.expect);
  const missing = missingSkills(projectDir, expected);
  if (missing.length) say(`  [erro] skills NÃO instaladas: ${missing.join(', ')} (nome errado ou ainda não publicada no repo do harness?)`);
  else if (expected.length) say(`  [ok]   ${expected.length} skill(s) em .agents/skills e .claude/skills`);
  return missing;
}

export async function cmdInit(harnessRoot, projectDir, opts) {
  const catalog = loadCatalog(harnessRoot);
  const name = opts.name ?? path.basename(projectDir);
  say(`\n=== harness init — ${name} (${projectDir})${opts.dryRun ? ' [DRY-RUN]' : ''} ===`);

  const bundles = await chooseBundles(catalog, detectBundles(projectDir, catalog), opts);
  const resolved = resolveBundles(catalog, bundles);
  resolved.skills = [...new Set([...resolved.skills, ...split(opts.skills)])];
  resolved.agents = [...new Set([...resolved.agents, ...split(opts.agents)])];
  say(`\n  bundles: ${bundles.join(', ')}`);

  step('Arquivos do projeto (nunca sobrescreve sem --force)');
  const vars = templateVars(harnessRoot, { name, stack: opts.stack ?? '<preencher stack>', gcpProject: opts.gcpProject ?? '<GCP_PROJECT>', harnessRepo: catalog.harnessRepo });
  report(installTemplates(harnessRoot, projectDir, vars, opts));

  step('Arquivos gerenciados (guard, sync, agentes Claude + Codex)');
  const previous = readState(projectDir) ?? emptyState(null);
  const pairs = [...managedPairs(resolved.agents), ...localAgentPairs(projectDir, resolved.agents)];
  const synced = syncManaged(harnessRoot, projectDir, pairs, previous.managed, opts);
  const { managed, results: migrated } = migrateLegacyHooks(projectDir, synced.managed, opts);
  report([...synced.results, ...migrated, ...ensureTriggerHooks(projectDir, opts)]);

  step('.gitignore');
  const added = ensureGitignore(projectDir, opts);
  say(added.length ? `  [ok]   +${added.length}: ${added.join(', ')}` : '  [=]    completo');

  const missing = opts.noSkills ? [] : installSkills(projectDir, opts.source ?? catalog.harnessRepo, resolved, opts);

  if (!opts.dryRun) {
    writeState(projectDir, { ...previous, harness: harnessInfo(harnessRoot, catalog), bundles: [...new Set([...(previous.bundles ?? []), ...bundles])], managed });
  }
  say(`\n=== pronto${missing.length ? ' (com erros acima)' : ''} ===`);
  say('  1. Preencha PROJECT.md e os placeholders de AGENTS.md.');
  say('  2. Codex: na 1ª execução, aprove o projeto e os hooks quando ele pedir.');
  say('  3. Confira com: harness doctor');
  if (opts.ci) say('  4. CI: crie o secret HARNESS_TOKEN no repositório (ver .github/workflows/harness-doctor.yml).');
  return missing.length ? 1 : 0;
}

/** Agentes do harness presentes no projeto e idênticos (legado) → passam a ser gerenciados. */
function adoptableAgents(harnessRoot, projectDir, state) {
  const known = new Set(managedAgents(state));
  return listFiles(path.join(harnessRoot, 'agents'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => path.basename(f, '.md'))
    .filter((a) => !known.has(a))
    .filter((a) => {
      const local = path.join(projectDir, '.claude', 'agents', `${a}.md`);
      return exists(local) && fileHash(local) === fileHash(path.join(harnessRoot, 'agents', `${a}.md`));
    });
}

/** Agentes que entraram num bundle já instalado e ainda não existem no projeto. */
function newBundleAgents(catalog, projectDir, state) {
  const known = new Set(managedAgents(state));
  return resolveBundles(catalog, state.bundles ?? []).agents
    .filter((a) => !known.has(a) && !exists(path.join(projectDir, '.claude', 'agents', `${a}.md`)));
}

export function cmdUpdate(harnessRoot, projectDir, opts) {
  const catalog = loadCatalog(harnessRoot);
  const state = readState(projectDir) ?? emptyState(null);
  say(`\n=== harness update — ${projectDir}${opts.dryRun ? ' [DRY-RUN]' : ''} ===`);

  step('Arquivos gerenciados');
  const agents = [...managedAgents(state), ...adoptableAgents(harnessRoot, projectDir, state), ...newBundleAgents(catalog, projectDir, state)];
  const pairs = [...managedPairs(agents), ...localAgentPairs(projectDir, agents)];
  const synced = syncManaged(harnessRoot, projectDir, pairs, state.managed, opts);
  const { managed, results: migrated } = migrateLegacyHooks(projectDir, synced.managed, opts);
  report([...synced.results, ...migrated, ...ensureTriggerHooks(projectDir, opts)]);

  step('.gitignore');
  const added = ensureGitignore(projectDir, opts);
  say(added.length ? `  [ok]   +${added.length}: ${added.join(', ')}` : '  [=]    completo');

  if (!opts.noSkills) {
    step('Skills do harness (npx skills update)');
    updateSkills(projectDir, catalog.harnessRepo, opts);
  }

  const fresh = detectBundles(projectDir, catalog).map((d) => d.bundle).filter((b) => !(state.bundles ?? []).includes(b));
  if (fresh.length) say(`\n  Novos bundles detectados: ${fresh.join(', ')} → harness init --bundles ${fresh.join(',')}`);

  if (!opts.dryRun) writeState(projectDir, { ...state, harness: harnessInfo(harnessRoot, catalog), managed });
  say('\n=== pronto — confira com: harness doctor ===');
  return 0;
}

export function cmdDoctor(harnessRoot, projectDir) {
  const findings = runDoctor(projectDir, harnessRoot);
  say(`\n=== harness doctor — ${projectDir} ===\n`);
  if (!findings.length) say('  Tudo certo.');
  const tag = { error: 'ERRO ', warn: 'AVISO', info: 'info ' };
  for (const f of findings) {
    say(`  ${tag[f.level]} [${f.check}] ${f.message}`);
    if (f.fix) say(`         → ${f.fix}`);
  }
  const errors = findings.filter((f) => f.level === 'error').length;
  say(`\n  ${errors} erro(s), ${findings.filter((f) => f.level === 'warn').length} aviso(s).`);
  return errors ? 1 : 0;
}

export function cmdList(harnessRoot) {
  const catalog = loadCatalog(harnessRoot);
  for (const [name, b] of Object.entries(catalog.bundles)) {
    say(`\n${name}${b.always ? ' (sempre)' : ''} — ${b.description ?? ''}`);
    if (b.skills?.length) say(`  skills:  ${b.skills.join(', ')}`);
    if (b.agents?.length) say(`  agentes: ${b.agents.join(', ')}`);
    for (const e of b.external ?? []) say(`  externo: ${e.repo} → ${e.skills.join(', ')}${e.pin ? ` @${e.pin.slice(0, 7)}` : ''}`);
    for (const t of b.tools ?? []) say(`  tool:    ${t.name} (${t.url})`);
    const det = [...(b.detect?.files ?? []), ...(b.detect?.deps ?? [])];
    if (det.length) say(`  detecta: ${det.join(', ')}`);
  }
  return 0;
}
