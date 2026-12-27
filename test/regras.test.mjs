// Regras globais: curtas, com os títulos que a VPS usa e sem mandar dado privado a terceiro.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(HARNESS, rel), 'utf8');
const regras = read('global/CLAUDE.md');

test('regras globais: menos de 200 linhas', () => {
  assert.ok(regras.split('\n').length < 200, 'regra demais é regra ignorada: mova o detalhe para outro arquivo');
});

test('regras globais: mantêm os títulos que a VPS corta ou procura', () => {
  const titulos = regras.split('\n').filter((l) => /^#{1,3} /.test(l)).join('\n');
  // Mesma lista de esfera-ops/harness/regras.py: título renomeado levaria à VPS regra que só vale no PC.
  for (const t of ['Economia de Tokens', 'Contexto: resumir', 'Delegação Multi-LLM', 'Antagonist Reviewer',
    'Knowledge Management', 'NotebookLM', 'Módulo de Design', '# Compact instructions']) {
    assert.ok(titulos.includes(t), t);
  }
});

test('NVIDIA: todo arquivo que ensina a chamar proíbe dado privado', () => {
  for (const f of ['global/CLAUDE.md', 'model-router/router.md', 'templates/project-AGENTS.md', 'README.md', 'QUICKSTART.md',
    'skills/dev-token-optimizer/SKILL.md']) {
    const texto = read(f).replace(/\s+/g, ' ');
    assert.match(texto, /a NVIDIA guarda/i, f);
    assert.match(texto, /código (de repositório )?privado/i, f);
    assert.doesNotMatch(texto, /(nvidia_cli|nemotron)[^`]{0,80}"resuma este log/i, f);
  }
});

test('AGENTS.md universal: menos de 200 linhas e de acordo com o CLAUDE.md', () => {
  const agents = read('global/AGENTS.md');
  assert.ok(agents.split('\n').length < 200);
  assert.doesNotMatch(agents, /delegar por padrão|Agent-First|\*\*sugerido\*\*/i);
  assert.match(agents, /antagonist-reviewer`, sem esperar/);
});
