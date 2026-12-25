import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluate, loadProjectRules, SECRETS } from '../templates/.claude-template/harness/guard.mjs';
import { syncSkills } from '../templates/.claude-template/harness/sync-skills.mjs';
import { tempDir } from './helpers/temp.mjs';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUARD = path.join(HARNESS, 'templates/.claude-template/harness/guard.mjs');
const NO_RULES = { block: [], confirm: [] };
const pre = (command, rules = NO_RULES) => evaluate({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }, rules);

test('guard: bloqueia comandos destrutivos', () => {
  for (const cmd of ['rm -rf /', 'rm -fr ./src', 'rm -r -f /x', 'rm --recursive --force ~/x', 'git push origin +main', 'git push --force origin main', 'git push origin main -f', 'psql -c "DROP DATABASE x"']) {
    assert.equal(pre(cmd).exit, 2, cmd);
  }
});

test('guard: libera comandos seguros e --force-with-lease', () => {
  for (const cmd of ['git status', 'git push origin feat/x', 'git push --force-with-lease', 'rm -rf node_modules', 'rm -r ./x && ls -f /', 'git fetch -f']) {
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
  const dir = tempDir('guard-');
  const leak = path.join(dir, 'a.ts');
  fs.writeFileSync(leak, `const k = "AIza${'x'.repeat(35)}";`);
  const clean = path.join(dir, 'b.ts');
  fs.writeFileSync(clean, 'const k = process.env.KEY;');
  const post = (file_path) => evaluate({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path } });
  assert.equal(post(leak).exit, 2);
  assert.equal(post(clean).exit, 0);
});

test('guard: regras do projeto (JSON) endurecem e somam às embutidas', () => {
  const dir = tempDir('rules-');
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
  const root = tempDir('sync-');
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

test('guard: reconhece as chaves dos serviços em uso e não as grava no log', () => {
  const x = (n) => 'aB3'.repeat(30).slice(0, n);
  const keys = [`sk-ant-api03-${x(40)}`, `sk-proj-${x(40)}`, `sk-or-v1-${x(60)}`, `ghp_${x(36)}`, `github_pat_${x(50)}`, `nvapi-${x(50)}`, `sk_live_${x(24)}`, `1234567890:AA${x(33)}`, `AKIA${'A1'.repeat(8)}`];
  for (const key of keys) assert.ok(SECRETS.some((s) => s.test(`k = "${key}"`)), key.slice(0, 9));
  for (const text of ['sk-learn-pipeline', 'task-force-one', 'id 1234567890:AB', 'ghp_curto']) assert.ok(!SECRETS.some((s) => s.test(text)), text);

  const dir = tempDir('log-');
  const copy = path.join(dir, 'guard.mjs');
  fs.copyFileSync(GUARD, copy);
  spawnSync(process.execPath, [copy], { input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_input: { command: `curl -H ${keys[0]} https://x` } }) });
  const log = fs.readFileSync(path.join(dir, 'guard.log'), 'utf8');
  assert.match(log, /\[segredo\]/);
  assert.ok(!log.includes(keys[0]));
});
