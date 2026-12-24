// O que, se regredir, aumenta o gasto em silêncio: limite de contexto e modelo de cada agente.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(HARNESS, rel), 'utf8');

test('contexto: 80% de uma janela definida, com resumo aos 200 mil tokens', () => {
  const { autoCompactWindow, env } = JSON.parse(read('global/settings.json'));
  assert.ok(autoCompactWindow >= 100_000, 'sem a janela, os 80% contam sobre 1 milhão de tokens');
  assert.equal((autoCompactWindow * Number(env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE)) / 100, 200_000);
});

test('contexto: a conversa parada é resumida antes do limite da ativa', () => {
  const { env } = JSON.parse(read('global/settings.json'));
  const idle = Number(env.CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS);
  assert.ok(idle >= 100_000 && idle < 200_000);
});

test('modelos do Claude: agentes, sessão e roteador usam apelido, sem versão que vence', () => {
  const alias = /^(haiku|sonnet|opus)$/;
  assert.match(JSON.parse(read('global/settings.json')).model, alias);
  for (const file of fs.readdirSync(path.join(HARNESS, 'agents'))) {
    const model = read(`agents/${file}`).match(/^model:\s*(\S+)\s*$/m)?.[1];
    assert.match(model ?? '', alias, file);
  }
  assert.doesNotMatch(read('model-router/router.md'), /claude-(haiku|sonnet|opus|fable)-\d/);
});
