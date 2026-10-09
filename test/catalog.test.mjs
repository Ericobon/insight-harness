import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { collectDeps, detectBundles, loadCatalog, resolveBundles } from '../lib/catalog.mjs';
import { walk } from '../lib/fsutil.mjs';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CATALOG = {
  bundles: {
    core: { always: true, skills: ['git-workflow'] },
    gcp: { detect: { files: ['firebase.json', 'cloudbuild*.yaml'] }, skills: ['cloud-run-deploy'] },
    data: { detect: { deps: ['@google-cloud/bigquery', 'scrapling'] }, skills: ['web-scraping'], agents: ['bigquery-analyst'] },
    video: { detect: { deps: ['remotion'] }, external: [{ repo: 'remotion-dev/skills', skills: ['*'] }] },
    manual: { skills: ['x'] },
  },
};

function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-'));
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), content);
  }
  return dir;
}

test('detecta bundle por arquivo com curinga em subpasta de monorepo', () => {
  const dir = fixture({ 'infra/cloudbuild-api.yaml': '' });
  const found = detectBundles(dir, CATALOG).map((d) => d.bundle);
  assert.deepEqual(found, ['core', 'gcp']);
});

test('detecta bundle por dependência npm em workspace e por requirements.txt', () => {
  const dir = fixture({
    'apps/api/package.json': JSON.stringify({ dependencies: { '@google-cloud/bigquery': '^7' } }),
    'tools/requirements.txt': 'requests==2.0\nscrapling>=0.3\n',
  });
  const data = detectBundles(dir, CATALOG).find((d) => d.bundle === 'data');
  assert.ok(data);
  assert.equal(data.reasons.length, 2);
});

test('ignora node_modules na detecção', () => {
  const dir = fixture({ 'node_modules/remotion/package.json': JSON.stringify({ dependencies: { remotion: '1' } }) });
  assert.deepEqual(detectBundles(dir, CATALOG).map((d) => d.bundle), ['core']);
});

test('bundle sem detect nunca é sugerido', () => {
  const dir = fixture({ 'x.txt': '' });
  assert.ok(!detectBundles(dir, CATALOG).some((d) => d.bundle === 'manual'));
});

test('pyproject: lê dependências do array sem confundir com chaves', () => {
  const dir = fixture({ 'pyproject.toml': '[project]\nname = "x"\ndependencies = [\n  "scrapling[fetchers]>=0.3",\n]\n' });
  const deps = collectDeps(dir, walk(dir));
  assert.ok(deps.has('scrapling'));
});

test('resolveBundles junta skills, agentes e externos sem duplicar', () => {
  const r = resolveBundles(CATALOG, ['core', 'data', 'video', 'core']);
  assert.deepEqual(r.skills, ['git-workflow', 'web-scraping']);
  assert.deepEqual(r.agents, ['bigquery-analyst']);
  assert.equal(r.external.length, 1);
});

test('resolveBundles rejeita bundle inexistente', () => {
  assert.throws(() => resolveBundles(CATALOG, ['nao-existe']), /inexistente/);
});

test('bundles.yaml real: toda skill listada existe em skills/ e todo agente em agents/', () => {
  const cat = loadCatalog(HARNESS);
  for (const [name, b] of Object.entries(cat.bundles)) {
    for (const s of b.skills ?? []) {
      assert.ok(fs.existsSync(path.join(HARNESS, 'skills', s, 'SKILL.md')), `${name}: skill ${s}`);
    }
    for (const a of b.agents ?? []) {
      assert.ok(fs.existsSync(path.join(HARNESS, 'agents', `${a}.md`)), `${name}: agente ${a}`);
    }
  }
});
