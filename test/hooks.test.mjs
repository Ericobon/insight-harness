import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluate, loadProjectRules } from '../templates/.claude-template/harness/guard.mjs';
import { syncSkills } from '../templates/.claude-template/harness/sync-skills.mjs';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUARD = path.join(HARNESS, 'templates/.claude-template/harness/guard.mjs');
const NO_RULES = { block: [], confirm: [] };
const pre = (command, rules = NO_RULES) => evaluate({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }, rules);

test('guard: bloqueia comandos destrutivos', () => {
  for (const cmd of ['rm -rf /', 'rm -fr ./src', 'git push --force origin main', 'git push origin main -f', 'psql -c "DROP DATABASE x"']) {
    assert.equal(pre(cmd).exit, 2, cmd);
  }
});

test('guard: libera comandos seguros e --force-with-lease', () => {
  for (const cmd of ['git status', 'git push origin feat/x', 'git push --force-with-lease', 'rm -rf node_modules', 'git fetch -f']) {
    assert.equal(pre(cmd).exit, 0, cmd);
    assert.equal(pre(cmd).stdout, undefined, cmd);
  }
});

test('guard: pede confirmação para deploy e reset --hard', () => {
  for (const cmd of ['gcloud run deploy api', 'firebase deploy --only hosting', 'git reset --hard HEAD~1']) {
    const r = pre(cmd);
    assert.equal(r.exit, 0, cmd);
    assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'ask', cmd);
  }
});

test('guard: bloqueia secret no arquivo editado', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  const leak = path.join(dir, 'a.ts');
  fs.writeFileSync(leak, `const k = "AIza${'x'.repeat(35)}";`);
  const clean = path.join(dir, 'b.ts');
  fs.writeFileSync(clean, 'const k = process.env.KEY;');
  const post = (file_path) => evaluate({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path } });
  assert.equal(post(leak).exit, 2);
  assert.equal(post(clean).exit, 0);
});

test('guard: regras do projeto (JSON) endurecem e somam às embutidas', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-'));
  const file = path.join(dir, 'damage-control-rules.json');
  fs.writeFileSync(file, JSON.stringify({
    blockPatterns: [{ pattern: 'git\\s+reset\\s+--hard', reason: 'projeto bloqueia' }, { pattern: '([', reason: 'regex quebrada' }],
    confirmPatterns: [{ pattern: 'bq\\s+rm', reason: 'apaga tabela' }],
  }));
  const rules = loadProjectRules(file);
  assert.equal(rules.block.length, 1, 'regex inválida é ignorada');
  assert.equal(pre('git reset --hard HEAD', rules).exit, 2, 'confirmação embutida vira bloqueio');
  assert.equal(JSON.parse(pre('bq rm -t ds.t', rules).stdout).hookSpecificOutput.permissionDecision, 'ask');
  assert.equal(pre('git status', rules).exit, 0);
  assert.deepEqual(loadProjectRules(path.join(dir, 'nao-existe.json')), NO_RULES);
});

test('guard: PowerShell Remove-Item -Recurse -Force pede confirmação', () => {
  assert.equal(JSON.parse(pre('Remove-Item -Path dist -Recurse -Force').stdout).hookSpecificOutput.permissionDecision, 'ask');
});

test('guard: processo real lê stdin, sai 2 e escreve o motivo', () => {
  const run = (payload) => spawnSync(process.execPath, [GUARD], { input: payload, encoding: 'utf8' });
  const blocked = run(JSON.stringify({ hook_event_name: 'PreToolUse', tool_input: { command: 'git push -f' } }));
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /DAMAGE-CONTROL/);
  assert.equal(run('').status, 0);
  assert.equal(run('não é json').status, 0);
});

test('sync-skills: copia nova/alterada e preserva cópia editada', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-'));
  const write = (rel, text, mtime) => {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
    if (mtime) fs.utimesSync(p, mtime, mtime);
  };
  write('.agents/skills/nova/SKILL.md', 'nova');
  write('.agents/skills/mudou/SKILL.md', 'v2', new Date(2026, 1, 2));
  write('.claude/skills/mudou/SKILL.md', 'v1', new Date(2026, 1, 1));
  write('.agents/skills/editada/SKILL.md', 'fonte', new Date(2026, 1, 1));
  write('.claude/skills/editada/SKILL.md', 'copia editada', new Date(2026, 1, 2));

  const { synced, conflicts } = syncSkills(root);
  assert.deepEqual(synced.sort(), ['mudou', 'nova']);
  assert.deepEqual(conflicts, ['editada']);
  assert.equal(fs.readFileSync(path.join(root, '.claude/skills/mudou/SKILL.md'), 'utf8'), 'v2');
  assert.equal(fs.readFileSync(path.join(root, '.claude/skills/editada/SKILL.md'), 'utf8'), 'copia editada');
});
