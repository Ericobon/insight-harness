// Criação da estrutura do projeto: templates (só se não existirem), .gitignore e
// arquivos gerenciados (copiados verbatim do harness e atualizáveis com segurança).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { toCodexAgent } from './codex.mjs';
import { exists, fileHash, listFiles, readText, sha256, writeText } from './fsutil.mjs';
import { decideManaged } from './state.mjs';

/** Templates com placeholders. Criados uma vez; depois pertencem ao projeto. */
const TEMPLATES = [
  ['project-AGENTS.md', 'AGENTS.md'],
  ['project-CLAUDE.md', 'CLAUDE.md'],
  ['project-PROJECT.md', 'PROJECT.md'],
  ['.claude-template/README.md', '.claude/README.md'],
  ['.claude-template/settings.json', '.claude/settings.json'],
  ['damage-control-rules.json', '.claude/damage-control-rules.json'],
  // gatilhos do projeto (somados aos embutidos em .claude/harness/triggers.mjs)
  ['triggers.json', '.claude/triggers.json'],
  ['.codex-template/config.toml', '.codex/config.toml'],
  // lido pelo assistente de reuniao (InsightEsfera) para embasar sugestoes
  ['insight-playbook.md', 'docs/references/insight-playbook.md'],
];

/** Workflow do `harness doctor` no GitHub Actions (só com --ci). */
const CI_TEMPLATE = ['github-harness-doctor.yml', '.github/workflows/harness-doctor.yml'];

/** Arquivos verbatim do harness que o `update` mantém em dia. */
const MANAGED_SCRIPTS = [
  { src: 'templates/.claude-template/harness/guard.mjs', dest: '.claude/harness/guard.mjs' },
  { src: 'templates/.claude-template/harness/sync-skills.mjs', dest: '.claude/harness/sync-skills.mjs' },
  { src: 'templates/.claude-template/harness/triggers.mjs', dest: '.claude/harness/triggers.mjs' },
];

/** Versões PowerShell (só Windows), substituídas pelas .mjs na v3.2. */
export const LEGACY_SCRIPTS = ['.claude/harness/guard.ps1', '.claude/harness/sync-skills.ps1'];

export const GITIGNORE_ENTRIES = [
  '.env', '.env.*', '!.env.example',
  '*.pem', '*.key', '*-key.json', 'service-account*.json', 'credentials.json',
  '.claude/settings.local.json', '.claude/harness/guard.log', '.claude/harness/triggers.state.json', 'data/exports/',
  '**/graphify-out/', 'node_modules/', '__pycache__/', '.venv/',
];

export function templateVars(harnessRoot, { name, stack, gcpProject, harnessRepo }) {
  const projects = path.dirname(harnessRoot);
  return {
    PROJECT_NAME: name,
    HARNESS_REPO: harnessRepo,
    PROJECT_MISSION: 'Descreva a missão do projeto em 2-3 frases.',
    PRINCIPLE_1: 'Defina o primeiro princípio não negociável.',
    PRINCIPLE_2: 'Defina o segundo princípio não negociável.',
    TECH_STACK: stack,
    STACK_CONTEXT: `Stack: ${stack} | Projeto GCP: ${gcpProject}`,
    GCP_PROJECT: gcpProject,
    REGION: 'us-central1',
    SERVICE: '<preencher: serviço-alvo>',
    SERVICE_LEGADO: '<preencher ou remover: serviço legado que fatura>',
    PROJECT_SLAS: 'Definir SLAs específicos do projeto.',
    NVIDIA_CLI_PATH: path.join(projects, 'insight-assistant', 'scripts', 'nvidia_cli.py'),
    OBSIDIAN_VAULT: path.join(os.homedir(), 'Desktop', 'projects', 'obsedian-mental', 'ericos-mind'),
    DATA_CATALOG: '<caminho do catálogo de tabelas, ex.: docs/database-schema.md, ou remover>',
  };
}

const fill = (text, vars) => Object.entries(vars).reduce((t, [k, v]) => t.replaceAll(`{{${k}}}`, v), text);

/** @returns {{path: string, action: 'created'|'exists'}[]} */
export function installTemplates(harnessRoot, projectDir, vars, { dryRun = false, force = false, ci = false } = {}) {
  return [...TEMPLATES, ...(ci ? [CI_TEMPLATE] : [])].map(([src, dest]) => {
    const target = path.join(projectDir, dest);
    if (exists(target) && !force) return { path: dest, action: 'exists' };
    if (!dryRun) writeText(target, fill(readText(path.join(harnessRoot, 'templates', src)), vars));
    return { path: dest, action: 'created' };
  });
}

/** Acrescenta ao .gitignore só as entradas que faltam. @returns {string[]} adicionadas */
export function ensureGitignore(projectDir, { dryRun = false } = {}) {
  const p = path.join(projectDir, '.gitignore');
  const current = exists(p) ? readText(p).split(/\r?\n/).map((l) => l.trim()) : [];
  const missing = GITIGNORE_ENTRIES.filter((e) => !current.includes(e));
  if (missing.length && !dryRun) {
    const prefix = exists(p) && !readText(p).endsWith('\n') ? '\n' : '';
    fs.mkdirSync(projectDir, { recursive: true });
    fs.appendFileSync(p, `${prefix}\n# InsightEsfera harness\n${missing.join('\n')}\n`, 'utf8');
  }
  return missing;
}

/**
 * Arquivos gerenciados: { src no harness, dest no projeto, render? }. Sem `render`, a cópia é
 * verbatim; com `render`, o conteúdo é gerado a partir do src (agente do Codex).
 */
export function managedPairs(agents) {
  return [
    ...MANAGED_SCRIPTS,
    ...agents.flatMap((a) => [
      { src: `agents/${a}.md`, dest: `.claude/agents/${a}.md` },
      { src: `agents/${a}.md`, dest: `.codex/agents/${a}.toml`, render: (text) => toCodexAgent(text, `agents/${a}.md`) },
    ]),
  ];
}

/**
 * Agentes do próprio projeto (.claude/agents que não vieram do harness) → versão Codex.
 * A fonte é o .md do projeto (`from`, absoluto); o .toml é regenerado no `update`.
 */
export function localAgentPairs(projectDir, harnessAgents) {
  const known = new Set(harnessAgents);
  return listFiles(path.join(projectDir, '.claude', 'agents'))
    .filter((f) => f.endsWith('.md') && !f.includes('/'))
    .map((f) => path.basename(f, '.md'))
    .filter((a) => !known.has(a))
    .map((a) => ({
      from: path.join(projectDir, '.claude', 'agents', `${a}.md`),
      src: `.claude/agents/${a}.md`,
      dest: `.codex/agents/${a}.toml`,
      render: (text) => toCodexAgent(text, `.claude/agents/${a}.md`).replace('edite o .md no harness', 'edite o .md em .claude/agents'),
    }));
}

/** Conteúdo que o harness quer em `dest` (null se a origem não existe). */
export function upstreamContent(harnessRoot, { from, src, render }) {
  const file = from ?? path.join(harnessRoot, src);
  if (!exists(file)) return null;
  const text = readText(file);
  return render ? render(text) : text;
}

export const contentHash = (text) => sha256(text.replace(/\r\n/g, '\n'));

/**
 * Sincroniza arquivos gerenciados. Nunca sobrescreve edição local sem `force`.
 * @returns {{managed: object, results: {path: string, action: string}[]}}
 */
export function syncManaged(harnessRoot, projectDir, pairs, recorded = {}, { dryRun = false, force = false } = {}) {
  const managed = { ...recorded };
  const results = pairs.map((pair) => {
    const { dest } = pair;
    let content;
    try { content = upstreamContent(harnessRoot, pair); } catch (e) { return { path: dest, action: 'invalid-source', detail: e.message }; }
    if (content === null) return { path: dest, action: 'missing-upstream' };
    const to = path.join(projectDir, dest);
    const upstream = contentHash(content);
    const local = exists(to) ? fileHash(to) : null;
    let action = decideManaged({ local, recorded: recorded[dest], upstream });
    if (action === 'customized' && force) action = 'update';
    if ((action === 'create' || action === 'update') && !dryRun) {
      writeText(to, content);
    }
    if (action !== 'customized') managed[dest] = upstream;
    return { path: dest, action };
  });
  return { managed, results };
}
