import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { BUILTIN, evaluate, installedIn, loadRules } from '../templates/.claude-template/harness/triggers.mjs';
import { ensureTriggerHooks } from '../lib/migrate.mjs';
import { tempDir } from './helpers/temp.mjs';

const ALL = {
  skills: new Set(BUILTIN.flatMap((r) => r.skills)),
  agents: new Set(BUILTIN.flatMap((r) => r.agents)),
};
const ctx = (text) => JSON.parse(text).hookSpecificOutput.additionalContext;
const prompt = (p, opts = {}) => evaluate({ hook_event_name: 'UserPromptSubmit', prompt: p }, { rules: BUILTIN, installed: ALL, ...opts });

function tmpFile(name, content) {
  const dir = tempDir('trg-');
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
  const dir = tempDir('trg-proj-');
  fs.mkdirSync(path.join(dir, '.claude', 'skills', 'dados-sql'), { recursive: true });
  fs.mkdirSync(path.join(dir, '.claude', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'agents', 'mle-reviewer.md'), '---\n---');
  const got = installedIn(dir);
  assert.ok(got.skills.has('dados-sql') && got.agents.has('mle-reviewer'));
});

test('gatilhos: recurso nativo e sugerido sem nada instalado', () => {
  const none = { skills: new Set(), agents: new Set() };
  const casos = {
    'revisa o código desse PR': '/code-review', 'faz uma revisão de segurança antes do merge': '/security-review',
    'quero refatorar o módulo de pedidos': 'Plan Mode', 'confere isso a cada 15 dias': '/schedule',
  };
  for (const [pedido, comando] of Object.entries(casos)) {
    const r = prompt(pedido, { installed: none });
    assert.ok(r.stdout && ctx(r.stdout).includes(`\`${comando}\``), pedido);
  }
  for (const pedido of ['bom dia, tudo bem?', 'qual a cotação do dólar?', 'corrige o texto do botão']) {
    assert.equal(prompt(pedido, { installed: none }).stdout, undefined, pedido);
  }
});

test('gatilhos: novidade de plugin chama o refinador; no maximo 3 dicas por vez', () => {
  assert.ok(prompt('vale instalar algum plugin novo?').fired.includes('a-refiner'));
  const r = prompt('refatorar com MCP, corrigir o bug, revisar o código e fazer um dashboard de churn com teste a/b');
  assert.equal(r.fired.length, 3);
});

test('gatilhos: installedIn enxerga tambem a maquina', () => {
  const home = tempDir('trg-home-');
  fs.mkdirSync(path.join(home, '.claude', 'skills', 'skill-creator'), { recursive: true });
  assert.ok(installedIn(tempDir('trg-vazio-'), home).skills.has('skill-creator'));
});

test('gatilhos: como hook da maquina, guarda estado no home e cala se o projeto ja tem o seu', () => {
  const [home, projeto, maquina] = ['h', 'p', 'm'].map((n) => tempDir(`trg-${n}-`));
  const fonte = new URL('../templates/.claude-template/harness/triggers.mjs', import.meta.url);
  const script = path.join(maquina, 'triggers.mjs');
  fs.copyFileSync(fonte, script);
  fs.mkdirSync(path.join(home, '.claude'));
  const rodar = (session, extra = {}) => {
    const feito = spawnSync('node', [script], {
      input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: session, prompt: 'revisa o código do PR', ...extra }),
      env: { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_PROJECT_DIR: projeto }, encoding: 'utf8',
    });
    assert.equal(feito.status, 0, feito.stderr);
    return feito.stdout;
  };
  assert.equal(rodar('a', { permission_mode: 'dontAsk' }), '', 'rotina automatica nao recebe dica');
  assert.ok(rodar('a').includes('/code-review'));
  assert.equal(rodar('a'), '', 'uma vez por sessao');
  assert.deepEqual(fs.readdirSync(maquina), ['triggers.mjs'], 'nada gravado ao lado do script');
  fs.mkdirSync(path.join(projeto, '.claude', 'harness'), { recursive: true });
  fs.copyFileSync(fonte, path.join(projeto, '.claude', 'harness', 'triggers.mjs'));
  assert.equal(rodar('b'), '');
});

test('migracao: acrescenta o hook de gatilhos uma vez, preservando o resto', () => {
  const dir = tempDir('trg-mig-');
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

test('gatilhos: critica visual de tela, sem disparar em mudanca comum', () => {
  for (const p of ['avalia o visual dessa tela', 'essa landing ficou feia']) assert.ok(prompt(p).fired.includes('p-ui-critique'), p);
  for (const p of ['cria uma tela de login', 'corrige o erro da pagina de pedidos']) assert.ok(!prompt(p).fired.includes('p-ui-critique'), p);
});
