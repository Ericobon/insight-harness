// Hooks da maquina (global/harness): mapa do codigo e modelo do subagente.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fingerprint, isStale, mappedProjects, reindex, sessionContext } from '../global/harness/graph-index.mjs';
import { REASON, review } from '../global/harness/subagent-model.mjs';
import { tempDir } from './helpers/temp.mjs';

const MACHINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'global', 'harness');
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const git = (dir, ...args) => assert.equal(spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...args]).status, 0);

function project(root, name, { mapped = true } = {}) {
  const dir = path.join(root, name);
  write(dir, 'src/a.ts', 'export const a = 1;');
  write(dir, '.gitignore', 'graphify-out/\n');
  git(root, 'init', '-q', dir);
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'x');
  if (mapped) write(dir, 'graphify-out/graph.json', '{}');
  return dir;
}

test('mapa: só projeto que já tem mapa, da própria pasta ou das filhas', () => {
  const root = tempDir('graph-');
  const on = project(root, 'com-mapa');
  project(root, 'sem-mapa', { mapped: false });
  assert.deepEqual(mappedProjects(root), [on]);
  assert.deepEqual(mappedProjects(path.join(on, 'src')).map((d) => fs.realpathSync.native(d)), [fs.realpathSync.native(on)]);
  assert.equal(sessionContext([]), '');
  assert.match(sessionContext([on]), /graph\.json/);
});

test('mapa: refaz quando o código muda e ignora o que não é código', () => {
  const dir = project(tempDir('graph-'), 'p');
  let runs = 0;
  const run = () => { runs += 1; return null; };
  reindex(dir, run);
  reindex(dir, run);
  assert.equal(runs, 1, 'sem mudança não refaz');

  write(dir, 'LEIAME.md', 'texto');
  assert.equal(isStale(dir), false, 'documento não conta');
  write(dir, 'src/b.py', 'x = 1');
  assert.equal(isStale(dir), true, 'arquivo novo sem commit conta');
  reindex(dir, run);
  fs.rmSync(path.join(dir, 'src/a.ts'));
  assert.equal(isStale(dir), true, 'arquivo apagado conta');
});

test('mapa: mudança no meio é refeita; falha não fica em repetição', () => {
  const dir = project(tempDir('graph-'), 'p');
  let runs = 0;
  reindex(dir, () => { runs += 1; if (runs === 1) write(dir, 'src/c.ts', 'export {};'); return null; });
  assert.equal(runs, 2);

  write(dir, 'src/d.ts', 'export {};');
  reindex(dir, () => 'quebrou');
  assert.equal(isStale(dir), false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'graphify-out/.harness-index.json'), 'utf8')).error, 'quebrou');
});

test('mapa: duas sessões não refazem ao mesmo tempo, e trava velha não prende', () => {
  const dir = project(tempDir('graph-'), 'p');
  const lock = path.join(dir, 'graphify-out/.harness-lock');
  fs.mkdirSync(lock);
  assert.equal(reindex(dir, () => assert.fail('estava travado')), false);
  const old = new Date(Date.now() - 3_600_000);
  fs.utimesSync(lock, old, old);
  assert.equal(reindex(dir, () => null), true);
  assert.equal(fs.existsSync(lock), false);
});

test('mapa: fora de um repositório ou com entrada inválida, o hook não atrapalha', () => {
  const dir = tempDir('graph-');
  assert.equal(fingerprint(dir), null);
  for (const input of ['', 'não é json', JSON.stringify({ hook_event_name: 'Stop', cwd: path.join(dir, 'nao-existe') })]) {
    const r = spawnSync(process.execPath, [path.join(MACHINE, 'graph-index.mjs')], { input, encoding: 'utf8' });
    assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']);
  }
});

test('subagente: genérico sem modelo volta; com modelo ou especialista segue', () => {
  const ask = (tool_input, tool_name = 'Agent') => review({ tool_name, tool_input });
  assert.equal(ask({ subagent_type: 'general-purpose' }), REASON);
  assert.equal(ask({}), REASON);
  assert.equal(ask({ subagent_type: 'general-purpose', model: 'haiku' }), null);
  assert.equal(ask({ subagent_type: 'haiku-worker' }), null);
  assert.equal(ask({ subagent_type: 'fork' }), null);
  assert.equal(ask({ command: 'ls' }, 'Bash'), null);
});

test('subagente: o processo real devolve o pedido com o motivo', () => {
  const run = (input) => spawnSync(process.execPath, [path.join(MACHINE, 'subagent-model.mjs')], { input, encoding: 'utf8' });
  const back = run(JSON.stringify({ tool_name: 'Agent', tool_input: { prompt: 'x' } }));
  assert.equal(back.status, 2);
  assert.match(back.stderr, /haiku/);
  assert.equal(run('').status, 0);
});
