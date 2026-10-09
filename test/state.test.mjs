import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideManaged } from '../lib/state.mjs';

test('arquivo ausente → create', () => {
  assert.equal(decideManaged({ local: null, recorded: 'a', upstream: 'b' }), 'create');
});

test('igual ao harness → current, mesmo sem registro', () => {
  assert.equal(decideManaged({ local: 'b', recorded: undefined, upstream: 'b' }), 'current');
});

test('intacto desde a última cópia e harness mudou → update', () => {
  assert.equal(decideManaged({ local: 'a', recorded: 'a', upstream: 'b' }), 'update');
});

test('editado localmente → customized (não sobrescreve)', () => {
  assert.equal(decideManaged({ local: 'x', recorded: 'a', upstream: 'b' }), 'customized');
});

test('projeto legado sem registro e diferente do harness → customized', () => {
  assert.equal(decideManaged({ local: 'x', recorded: undefined, upstream: 'b' }), 'customized');
});
