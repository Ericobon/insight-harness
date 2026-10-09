// Criação da estrutura do projeto: templates (só se não existirem), .gitignore e
// arquivos gerenciados (copiados verbatim do harness e atualizáveis com segurança).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exists, fileHash, readText, writeText } from './fsutil.mjs';
import { decideManaged } from './state.mjs';

/** Templates com placeholders. Criados uma vez; depois pertencem ao projeto. */
const TEMPLATES = [
  ['project-AGENTS.md', 'AGENTS.md'],
  ['project-CLAUDE.md', 'CLAUDE.md'],
  ['project-PROJECT.md', 'PROJECT.md'],
  ['.claude-template/README.md', '.claude/README.md'],
  ['.claude-template/settings.json', '.claude/settings.json'],
  ['damage-control-rules.yaml', '.claude/damage-control-rules.yaml'],
  ['.codex-template/config.toml', '.codex/config.toml'],
];

/** Arquivos verbatim do harness que o `update` mantém em dia. */
const MANAGED_SCRIPTS = [
  ['templates/.claude-template/harness/guard.ps1', '.claude/harness/guard.ps1'],
  ['templates/.claude-template/harness/sync-skills.ps1', '.claude/harness/sync-skills.ps1'],
];

export const GITIGNORE_ENTRIES = [
  '.env', '.env.*', '!.env.example',
  '*.pem', '*.key', '*-key.json', 'service-account*.json', 'credentials.json',
  '.claude/settings.local.json', '.claude/harness/guard.log', 'data/exports/',
  '**/graphify-out/', 'node_modules/', '__pycache__/', '.venv/',
];

export function templateVars(harnessRoot, { name, stack, gcpProject }) {
  const projects = path.dirname(harnessRoot);
  return {
    PROJECT_NAME: name,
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
export function installTemplates(harnessRoot, projectDir, vars, { dryRun = false, force = false } = {}) {
  return TEMPLATES.map(([src, dest]) => {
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

/** Pares [origem no harness, destino no projeto] dos arquivos gerenciados. */
export function managedPairs(agents) {
  return [
    ...MANAGED_SCRIPTS,
    ...agents.map((a) => [`agents/${a}.md`, `.claude/agents/${a}.md`]),
  ];
}

/**
 * Sincroniza arquivos gerenciados. Nunca sobrescreve edição local sem `force`.
 * @returns {{managed: object, results: {path: string, action: string}[]}}
 */
export function syncManaged(harnessRoot, projectDir, pairs, recorded = {}, { dryRun = false, force = false } = {}) {
  const managed = { ...recorded };
  const results = pairs.map(([src, dest]) => {
    const from = path.join(harnessRoot, src);
    if (!exists(from)) return { path: dest, action: 'missing-upstream' };
    const to = path.join(projectDir, dest);
    const upstream = fileHash(from);
    const local = exists(to) ? fileHash(to) : null;
    let action = decideManaged({ local, recorded: recorded[dest], upstream });
    if (action === 'customized' && force) action = 'update';
    if ((action === 'create' || action === 'update') && !dryRun) {
      writeText(to, readText(from));
    }
    if (action !== 'customized') managed[dest] = upstream;
    return { path: dest, action };
  });
  return { managed, results };
}
