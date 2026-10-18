// Migração dos hooks PowerShell (guard.ps1/sync-skills.ps1, só Windows) para as versões
// Node (.mjs, multiplataforma). Edita só a linha do comando, preservando o resto do arquivo.
import fs from 'node:fs';
import path from 'node:path';
import { exists, fileHash, readText, writeText } from './fsutil.mjs';
import { LEGACY_SCRIPTS } from './scaffold.mjs';

/** Mantém as aspas (\" no JSON, nenhuma no TOML) e o prefixo $CLAUDE_PROJECT_DIR/. */
export const LEGACY_HOOK = /powershell(?:\.exe)?\s+(?:-\w+\s+(?:Bypass\s+)?)*-File\s+(\\"|"|')?((?:\$CLAUDE_PROJECT_DIR[\\/])?)\.claude[\\/]harness[\\/](guard|sync-skills)\.ps1\1/g;

export function migrateHookText(text) {
  return text.replace(LEGACY_HOOK, (_, q = '', prefix, name) => `node ${q}${prefix.replace(/\\/g, '/')}.claude/harness/${name}.mjs${q}`);
}

export const HOOK_FILES = ['.claude/settings.json', '.codex/config.toml'];

/**
 * Troca os comandos de hook e apaga os .ps1 que estavam intactos (hash igual ao registrado).
 * .ps1 editado no projeto fica, com aviso.
 * @returns {{managed: object, results: {path: string, action: string}[]}}
 */
export function migrateLegacyHooks(projectDir, managed, { dryRun = false } = {}) {
  const results = [];
  let stillUsed = false;
  for (const rel of HOOK_FILES) {
    const p = path.join(projectDir, rel);
    if (!exists(p)) continue;
    const before = readText(p);
    const after = migrateHookText(before);
    // Referência que o regex não reconheceu (comando montado à mão): não apagar o .ps1.
    stillUsed ||= /\.claude[\\/]+harness[\\/]+(guard|sync-skills)\.ps1/.test(after.replace(/^\s*#.*$/gm, ''));
    if (after === before) continue;
    if (!dryRun) writeText(p, after);
    results.push({ path: rel, action: 'migrated' });
  }

  const next = { ...managed };
  for (const rel of LEGACY_SCRIPTS) {
    const p = path.join(projectDir, rel);
    if (!exists(p)) { delete next[rel]; continue; }
    if (stillUsed) continue;
    if (next[rel] !== undefined && fileHash(p) === next[rel]) {
      if (!dryRun) fs.rmSync(p);
      delete next[rel];
      results.push({ path: rel, action: 'removed' });
    } else {
      results.push({ path: rel, action: 'legacy-kept' });
    }
  }
  return { managed: next, results };
}

const TRIGGERS_CMD = 'node "$CLAUDE_PROJECT_DIR/.claude/harness/triggers.mjs"';
const hasTriggers = (groups) => (groups ?? []).some((g) => (g.hooks ?? []).some((h) => h.command?.includes('triggers.mjs')));

/**
 * Projetos anteriores à v3.8: acrescenta o hook de gatilhos ao .claude/settings.json
 * (UserPromptSubmit e PostToolUse em Write/Edit), sem mexer no resto do arquivo.
 * @returns {{path: string, action: string}[]}
 */
export function ensureTriggerHooks(projectDir, { dryRun = false } = {}) {
  const p = path.join(projectDir, '.claude', 'settings.json');
  if (!exists(p)) return [];
  let settings;
  try { settings = JSON.parse(readText(p)); } catch { return []; }
  const hooks = { ...(settings.hooks ?? {}) };
  const hook = { type: 'command', command: TRIGGERS_CMD, timeout: 10 };
  let changed = false;
  if (!hasTriggers(hooks.UserPromptSubmit)) {
    hooks.UserPromptSubmit = [...(hooks.UserPromptSubmit ?? []), { hooks: [hook] }];
    changed = true;
  }
  if (!hasTriggers(hooks.PostToolUse)) {
    hooks.PostToolUse = [...(hooks.PostToolUse ?? []), { matcher: 'Write|Edit|MultiEdit', hooks: [hook] }];
    changed = true;
  }
  if (!changed) return [];
  if (!dryRun) writeText(p, `${JSON.stringify({ ...settings, hooks }, null, 2)}
`);
  return [{ path: '.claude/settings.json', action: 'hooks-added' }];
}
