#!/usr/bin/env node
// Mapa do código sempre em dia - InsightEsfera Harness (Node, sem dependencias).
// Hook SessionStart e Stop, instalado na maquina (nao no projeto). Refaz o mapa do Graphify quando o
// codigo mudou desde o ultimo, em segundo plano e sem IA. So cuida de projeto que ja tem mapa: para ligar
// um projeto, rode uma vez `graphify update .` na raiz dele. No SessionStart, diz ao agente onde ha mapa.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const CODE = ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'py', 'go', 'rs', 'java', 'sh', 'sql'].map((ext) => `*.${ext}`);
const LOCK_MAX_MS = 10 * 60_000;
const MAX_ROUNDS = 3;

const graphOf = (dir) => path.join(dir, 'graphify-out', 'graph.json');
const stateOf = (dir) => path.join(dir, 'graphify-out', '.harness-index.json');
const lockOf = (dir) => path.join(dir, 'graphify-out', '.harness-lock');

function git(dir, ...args) {
  const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  return r.status === 0 ? r.stdout : null;
}

/** Projetos com mapa: o repositorio da pasta ou, numa pasta que so reune projetos, os filhos diretos. */
export function mappedProjects(cwd) {
  const top = git(cwd, 'rev-parse', '--show-toplevel')?.trim();
  const dirs = top ? [path.normalize(top)] : fs.readdirSync(cwd, { withFileTypes: true })
    .filter((e) => e.isDirectory()).map((e) => path.join(cwd, e.name)).filter((d) => fs.existsSync(path.join(d, '.git')));
  return dirs.filter((d) => fs.existsSync(graphOf(d)));
}

/** Muda quando qualquer arquivo de codigo muda, com ou sem commit. */
export function fingerprint(dir) {
  const tracked = git(dir, 'ls-files', '-s', '--', ...CODE);
  const dirty = git(dir, 'ls-files', '-z', '-m', '-o', '--exclude-standard', '--', ...CODE);
  if (tracked === null || dirty === null) return null;
  const stats = [...new Set(dirty.split('\0').filter(Boolean))].sort().map((file) => {
    const s = fs.statSync(path.join(dir, file), { throwIfNoEntry: false });
    return `${file}:${s ? `${s.size}:${s.mtimeMs}` : 'apagado'}`;
  });
  return createHash('sha256').update(tracked).update(stats.join('\n')).digest('hex');
}

function lastIndexed(dir) {
  try { return JSON.parse(fs.readFileSync(stateOf(dir), 'utf8')).fingerprint; } catch { return null; }
}

export const isStale = (dir) => { const now = fingerprint(dir); return now !== null && now !== lastIndexed(dir); };

function lock(dir) {
  const file = lockOf(dir);
  try {
    if (Date.now() - fs.statSync(file).mtimeMs > LOCK_MAX_MS) fs.rmdirSync(file);
  } catch { /* sem trava anterior */ }
  try { fs.mkdirSync(file); return true; } catch { return false; }
}

function runGraphify(dir) {
  const local = path.join(os.homedir(), '.local', 'bin', 'graphify');
  const r = spawnSync(fs.existsSync(local) ? local : 'graphify', ['update', '.'], { cwd: dir, encoding: 'utf8', timeout: 5 * 60_000, windowsHide: true });
  return r.status === 0 ? null : (r.error?.message ?? r.stderr ?? '').trim().slice(-300) || `codigo ${r.status}`;
}

/** Refaz o mapa; repete se o codigo mudar no meio. A falha fica gravada e so tenta de novo quando o codigo mudar. */
export function reindex(dir, run = runGraphify) {
  if (!lock(dir)) return false;
  try {
    for (let round = 0; round < MAX_ROUNDS && isStale(dir); round += 1) {
      const current = fingerprint(dir);
      const error = run(dir);
      fs.writeFileSync(stateOf(dir), `${JSON.stringify({ fingerprint: current, at: new Date().toISOString(), error })}\n`);
    }
  } finally { fs.rmdirSync(lockOf(dir)); }
  return true;
}

export function sessionContext(projects) {
  if (!projects.length) return '';
  return ['[harness] Há mapa do código (Graphify) destes projetos. Para saber o que algo faz, quem usa ou o que uma mudança afeta, consulte o mapa '
    + 'antes de abrir vários arquivos: `graphify explain "Nome" --graph <mapa>`, `graphify affected "Nome" --graph <mapa>` ou '
    + '`graphify path "A" "B" --graph <mapa>`. O mapa se atualiza sozinho.', ...projects.map((dir) => `- ${graphOf(dir)}`)].join('\n');
}

function main(argv) {
  if (argv[0] === '--reindex') { reindex(argv[1]); return; }
  let payload;
  try { payload = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return; }
  const projects = mappedProjects(payload.cwd ?? process.cwd());
  if (payload.hook_event_name === 'SessionStart' && projects.length) process.stdout.write(`${sessionContext(projects)}\n`);
  for (const dir of projects.filter(isStale)) {
    // Solto da sessao: `claude -p` encerra os proprios hooks ao terminar
    spawn(process.execPath, [SELF, '--reindex', dir], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
}

if (path.basename(process.argv[1] ?? '') === 'graph-index.mjs') {
  try { main(process.argv.slice(2)); } catch { /* mapa e opcional: nunca atrapalha a sessao */ }
}
