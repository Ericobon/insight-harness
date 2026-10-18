import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { BUILTIN, evaluate, installedIn, loadRules } from '../templates/.claude-template/harness/triggers.mjs';
import { ensureTriggerHooks } from '../lib/migrate.mjs';

const ALL = {
  skills: new Set(BUILTIN.flatMap((r) => r.skills)),
  agents: new Set(BUILTIN.flatMap((r) => r.agents)),
};
const ctx = (text) => JSON.parse(text).hookSpecificOutput.additionalContext;
const prompt = (p, opts = {}) => evaluate({ hook_event_name: 'UserPromptSubmit', prompt: p }, { rules: BUILTIN, installed: ALL, ...opts });

function tmpFile(name, content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trg-'));
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}
const edit = (file, opts = {}) => evaluate({ hook_event_name: 'PostToolUse', tool_input: { file_path: file } }, { rules: BUILTIN, installed: ALL, ...opts });

test('gatilhos: pedido em portugues com acento sugere a skill certa', () => {
  const r = prompt('Preciso montar um teste A/B com grupo de controle para a campanha de retenção');
  assert.ok(r.fired.includes('p-experiment'));
  assert.ok(ctx(r.stdout).includes('`dados-experimentation`'));
});

test('gatilhos: revisao de agente sugere o agent-reviewer', () => {
  const r = prompt('pode revisar o agente antes do go-no-go?');
  assert.ok(r.fired.includes('p-agent-review'));
  assert.ok(ctx(r.stdout).includes('`agent-reviewer`'));
});

test('gatilhos: pedido sem relacao nao gera saida', () => {
  const r = prompt('qual a previsao do tempo amanha?');
  assert.equal(r.stdout, undefined);
  assert.deepEqual(r.fired, []);
});

test('gatilhos: codigo ADK editado sugere design, tools, hardening e reviewer', () => {
  const r = edit(tmpFile('app/agent.py', 'from google.adk.agents import LlmAgent\nroot = LlmAgent(name="x")\n'));
  assert.ok(r.fired.includes('adk-agent'));
  const text = ctx(r.stdout);
  for (const name of ['ia-agent-design', 'ia-agent-tool-design', 'ia-agent-security-hardening', 'agent-reviewer']) assert.ok(text.includes(name), name);
});

test('gatilhos: mcp.json e notebook disparam pelo caminho', () => {
  assert.ok(edit(tmpFile('.mcp.json', '{}')).fired.includes('mcp-config'));
  assert.ok(edit(tmpFile('analise.ipynb', '{}')).fired.includes('notebook'));
});

test('gatilhos: so cita o que esta instalado; sem nada instalado, silencio', () => {
  const only = { skills: new Set(['dados-experimentation']), agents: new Set() };
  const r = prompt('quero medir incrementalidade com holdout e revisar o modelo', { installed: only });
  assert.ok(ctx(r.stdout).includes('dados-experimentation'));
  assert.ok(!ctx(r.stdout).includes('mle-reviewer'));
  const none = prompt('revisar o agente', { installed: { skills: new Set(), agents: new Set() } });
  assert.equal(none.stdout, undefined);
});

test('gatilhos: o que ja disparou na sessao nao repete', () => {
  const r = prompt('desenhar um agente com ADK', { alreadyFired: ['p-agent-design'] });
  assert.ok(!r.fired.includes('p-agent-design'));
});

test('gatilhos: regras do projeto desligam embutidas e acrescentam proprias', () => {
  const file = tmpFile('triggers.json', JSON.stringify({
    disable: ['python'],
    triggers: [{ id: 'telecom', on: 'prompt', prompt: 'portabilidade', why: 'telecom', skills: ['dados-ml-modeling'] }, { id: 'ruim', on: 'prompt', prompt: '(' }],
  }));
  const rules = loadRules(file);
  assert.ok(!rules.some((r) => r.id === 'python'));
  assert.ok(rules.some((r) => r.id === 'telecom'));
  assert.ok(!rules.some((r) => r.id === 'ruim'), 'regex invalida e ignorada');
});

test('gatilhos: installedIn le .claude/skills e .claude/agents', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trg-proj-'));
  fs.mkdirSync(path.join(dir, '.claude', 'skills', 'dados-sql'), { recursive: true });
  fs.mkdirSync(path.join(dir, '.claude', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'agents', 'mle-reviewer.md'), '---\n---');
  const got = installedIn(dir);
  assert.ok(got.skills.has('dados-sql') && got.agents.has('mle-reviewer'));
});

test('migracao: acrescenta o hook de gatilhos uma vez, preservando o resto', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trg-mig-'));
  fs.mkdirSync(path.join(dir, '.claude'));
  const p = path.join(dir, '.claude', 'settings.json');
  fs.writeFileSync(p, JSON.stringify({ permissions: { allow: ['Bash(ls*)'] }, hooks: { PostToolUse: [{ matcher: 'Write|Edit|MultiEdit', hooks: [{ type: 'command', command: 'node guard.mjs' }] }] } }));
  assert.deepEqual(ensureTriggerHooks(dir).map((r) => r.action), ['hooks-added']);
  const s = JSON.parse(fs.readFileSync(p, 'utf8'));
  assert.deepEqual(s.permissions.allow, ['Bash(ls*)']);
  assert.ok(s.hooks.UserPromptSubmit[0].hooks[0].command.includes('triggers.mjs'));
  assert.equal(s.hooks.PostToolUse.length, 2);
  assert.deepEqual(ensureTriggerHooks(dir), [], 'idempotente');
});
