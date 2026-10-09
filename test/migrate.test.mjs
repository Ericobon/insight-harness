import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { toCodexAgent } from '../lib/codex.mjs';
import { sha256 } from '../lib/fsutil.mjs';
import { migrateHookText, migrateLegacyHooks } from '../lib/migrate.mjs';
import { localAgentPairs, syncManaged } from '../lib/scaffold.mjs';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('migrateHookText: settings.json (aspas escapadas) e config.toml (sem aspas)', () => {
  assert.equal(
    migrateHookText('"command": "powershell -NoProfile -ExecutionPolicy Bypass -File \\"$CLAUDE_PROJECT_DIR/.claude/harness/guard.ps1\\"",'),
    '"command": "node \\"$CLAUDE_PROJECT_DIR/.claude/harness/guard.mjs\\"",',
  );
  assert.equal(
    migrateHookText('"command": "powershell -ExecutionPolicy Bypass -File \\"$CLAUDE_PROJECT_DIR/.claude/harness/sync-skills.ps1\\""'),
    '"command": "node \\"$CLAUDE_PROJECT_DIR/.claude/harness/sync-skills.mjs\\""',
  );
  assert.equal(
    migrateHookText("command = 'powershell -NoProfile -ExecutionPolicy Bypass -File .claude/harness/guard.ps1'"),
    "command = 'node .claude/harness/guard.mjs'",
  );
  assert.equal(migrateHookText('"command": "outro-hook.sh"'), '"command": "outro-hook.sh"');
});

test('migrateLegacyHooks: migra, apaga .ps1 intacto e mantém .ps1 editado', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'migrate-'));
  const put = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  put('.claude/settings.json', '{"hooks":{"PreToolUse":[{"hooks":[{"command":"powershell -File \\"$CLAUDE_PROJECT_DIR/.claude/harness/guard.ps1\\""}]}]}}');
  put('.claude/harness/guard.ps1', 'original');
  put('.claude/harness/sync-skills.ps1', 'editado');
  const managed = { '.claude/harness/guard.ps1': sha256('original'), '.claude/harness/sync-skills.ps1': sha256('original') };

  const { managed: next, results } = migrateLegacyHooks(dir, managed);
  const by = Object.fromEntries(results.map((r) => [r.path, r.action]));
  assert.deepEqual(by, { '.claude/settings.json': 'migrated', '.claude/harness/guard.ps1': 'removed', '.claude/harness/sync-skills.ps1': 'legacy-kept' });
  assert.ok(!fs.existsSync(path.join(dir, '.claude/harness/guard.ps1')));
  assert.ok(fs.existsSync(path.join(dir, '.claude/harness/sync-skills.ps1')));
  assert.equal(next['.claude/harness/guard.ps1'], undefined);
  assert.match(fs.readFileSync(path.join(dir, '.claude/settings.json'), 'utf8'), /guard\.mjs/);
});

test('toCodexAgent: campos obrigatórios e sandbox read-only sem escrita/shell', () => {
  const md = '---\nname: copywriter\ndescription: "Copy B2B: clara"\ntools: Read, Search\nmodel: sonnet\n---\n\n# Copy\nUse \'\'\'aspas\'\'\' e "duplas".\n';
  const toml = toCodexAgent(md, 'agents/copywriter.md');
  assert.match(toml, /^name = "copywriter"$/m);
  assert.match(toml, /^description = "Copy B2B: clara"$/m);
  assert.match(toml, /^sandbox_mode = "read-only"$/m);
  assert.match(toml, /^developer_instructions = """\n# Copy/m);
  assert.doesNotMatch(toml, /model/);
  const withBash = toCodexAgent(md.replace('Read, Search', 'Read, Bash'), 'x');
  assert.doesNotMatch(withBash, /sandbox_mode/);
});

test('toCodexAgent: todos os agentes do harness convertem', () => {
  const dir = path.join(HARNESS, 'agents');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    const toml = toCodexAgent(fs.readFileSync(path.join(dir, f), 'utf8'), `agents/${f}`);
    assert.match(toml, /^developer_instructions = /m, f);
  }
});

test('localAgentPairs: agente do projeto vira .toml do Codex; agente do harness fica de fora', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'local-'));
  fs.mkdirSync(path.join(dir, '.claude/agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude/agents/legal.md'), '---\nname: legal\ndescription: LGPD\ntools: Read\n---\nCorpo\n');
  fs.writeFileSync(path.join(dir, '.claude/agents/planner.md'), '---\nname: planner\ndescription: x\n---\ny\n');
  fs.writeFileSync(path.join(dir, '.claude/agents/quebrado.md'), 'sem frontmatter');
  const pairs = localAgentPairs(dir, ['planner']);
  assert.deepEqual(pairs.map((p) => p.dest).sort(), ['.codex/agents/legal.toml', '.codex/agents/quebrado.toml']);
  const { results } = syncManaged(HARNESS, dir, pairs, {});
  const by = Object.fromEntries(results.map((r) => [r.path, r.action]));
  assert.equal(by['.codex/agents/legal.toml'], 'create');
  assert.equal(by['.codex/agents/quebrado.toml'], 'invalid-source');
  assert.match(fs.readFileSync(path.join(dir, '.codex/agents/legal.toml'), 'utf8'), /edite o \.md em \.claude\/agents/);
});
