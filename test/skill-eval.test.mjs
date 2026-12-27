import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { casosDe, falhas, lerCasos, lerSaida, placar, skillsBase } from '../lib/skill-eval.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const linha = (o) => JSON.stringify(o);
const chama = (skill) => linha({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill } }] } });

test('casos: toda skill base tem pedidos que disparam e quase-acertos, sem repetição', () => {
  const casos = lerCasos(ROOT);
  const skills = skillsBase(ROOT);
  assert.equal(new Set(casos.map((c) => c.pedido)).size, casos.length, 'pedido repetido');
  for (const c of casos) {
    for (const s of [c.espera, c.quase].filter(Boolean)) assert.ok(skills.includes(s), `${s} não está no core`);
    assert.notEqual(c.espera, c.quase, c.pedido);
    assert.ok(c.espera || c.quase, c.pedido);
  }
  for (const s of skills) {
    assert.ok(casos.filter((c) => c.espera === s).length >= 8, `${s}: faltam pedidos que disparam`);
    assert.ok(casos.filter((c) => c.quase === s).length >= 4, `${s}: faltam quase-acertos`);
  }
});

test('casosDe: traz os que disparam e os quase-acertos da skill', () => {
  const casos = [{ pedido: '1', espera: 'a' }, { pedido: '2', espera: null, quase: 'a' }, { pedido: '3', espera: 'b' }];
  assert.deepEqual(casosDe(casos, ['a']).map((c) => c.pedido), ['1', '2']);
});

test('lerSaida: primeira skill chamada; limite de passos não é erro; falha da API é', () => {
  const fim = (o) => linha({ type: 'result', total_cost_usd: 0.01, ...o });
  assert.deepEqual(lerSaida([chama('a'), chama('b'), 'lixo', fim({ subtype: 'success' })].join('\n')), { skill: 'a', passo: 'Skill', custo: 0.01 });
  assert.deepEqual(lerSaida(fim({ is_error: true, subtype: 'error_max_turns' })), { skill: null, passo: 'limite', custo: 0.01 });
  assert.equal(lerSaida(fim({ is_error: true, subtype: 'success', result: 'limite de uso' })).erro, 'limite de uso');
  assert.equal(lerSaida('').erro, 'sem resultado');
});

test('placar: separa acerto de disparo indevido e ignora execução com erro', () => {
  const runs = [
    { pedido: '1', espera: 'a', skill: 'a' }, { pedido: '1', espera: 'a', skill: null },
    { pedido: '1', espera: 'a', skill: null, erro: 'x' }, { pedido: '2', espera: null, quase: 'a', skill: 'a' },
  ];
  assert.deepEqual(placar(runs, ['a']), { a: { acerto: 0.5, indevido: 1, boa: false } });
  assert.deepEqual(falhas(runs).map((f) => f.pedido), ['1', '2']);
});

test('trava: leitura passa; skill e ação param sem executar', () => {
  const rodar = (tool_name) => spawnSync('node', [path.join(ROOT, 'test', 'evals', 'trava.mjs')], { input: linha({ tool_name }), encoding: 'utf8' }).stdout;
  assert.equal(rodar('Read'), '');
  for (const t of ['Skill', 'Write', 'WebSearch']) {
    const r = JSON.parse(rodar(t));
    assert.equal(r.continue, false);
    assert.equal(r.hookSpecificOutput.permissionDecision, 'deny');
  }
});
