#!/usr/bin/env node
// Sync de skills - InsightEsfera Harness (Node, sem dependencias: Windows, Linux, macOS).
// Espelha .agents/skills -> .claude/skills. Fonte unica = .agents/skills (Codex e padrao
// agentskills.io); o Claude Code le .claude/skills. Roda como hook SessionStart.
//
// Regras:
//  - Copia skill nova ou alterada na fonte.
//  - NAO sobrescreve se a copia for mais nova que a fonte (alguem editou a copia):
//    avisa no contexto para mover a edicao para .agents/skills.
//  - Ignora symlink/junction (ja aponta para a fonte).
//  - Nunca apaga skills que so existem em .claude/skills.
// Arquivo gerenciado pelo insight-harness: edite no harness, nao no projeto.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function files(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? files(full, base) : [path.relative(base, full)];
  });
}

const dirHash = (dir) => createHash('sha256')
  .update(files(dir).sort().map((f) => `${f}=${createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex')}`).join('|'))
  .digest('hex');

const newest = (dir) => Math.max(0, ...files(dir).map((f) => fs.statSync(path.join(dir, f)).mtimeMs));

const isLink = (p) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } };

/** @returns {{synced: string[], conflicts: string[]}} */
export function syncSkills(root) {
  const src = path.join(root, '.agents', 'skills');
  const dst = path.join(root, '.claude', 'skills');
  const synced = [];
  const conflicts = [];
  if (!fs.existsSync(src)) return { synced, conflicts };
  fs.mkdirSync(dst, { recursive: true });

  for (const e of fs.readdirSync(src, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const from = path.join(src, e.name);
    const to = path.join(dst, e.name);
    if (isLink(to)) continue;
    if (fs.existsSync(to)) {
      if (dirHash(from) === dirHash(to)) continue;
      if (newest(to) > newest(from)) { conflicts.push(e.name); continue; }
      fs.rmSync(to, { recursive: true, force: true });
    }
    fs.cpSync(from, to, { recursive: true });
    synced.push(e.name);
  }
  return { synced, conflicts };
}

function main() {
  try { fs.readFileSync(0); } catch { /* consome o payload do hook (nao usado) */ }
  const { synced, conflicts } = syncSkills(process.env.CLAUDE_PROJECT_DIR || process.cwd());
  const msgs = [];
  if (synced.length) msgs.push(`Skills sincronizadas de .agents/skills para .claude/skills: ${synced.join(', ')}.`);
  if (conflicts.length) {
    msgs.push(`ATENCAO: .claude/skills/{${conflicts.join(', ')}} foi editada direto na copia e esta mais nova que .agents/skills. Mova a edicao para .agents/skills (fonte unica) antes de continuar.`);
  }
  if (msgs.length) process.stdout.write(`${msgs.join(' ')}\n`);
  return 0;
}

// Executado como hook (nao importado pelos testes). Compara so o nome: caminho com outra caixa,
// symlink ou junction nao pode desligar o hook em silencio.
if (path.basename(process.argv[1] ?? '') === 'sync-skills.mjs') {
  process.exitCode = main();
}
