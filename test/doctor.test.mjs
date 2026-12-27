import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runDoctor, similarity, unknownTools } from '../lib/doctor.mjs';
import { readFrontmatter, sha256 } from '../lib/fsutil.mjs';
import { GITIGNORE_ENTRIES, syncManaged } from '../lib/scaffold.mjs';
import { tempDir } from './helpers/temp.mjs';

const HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = (name) => `---\nname: ${name}\ndescription: faz algo\n---\ncorpo\n`;
const TEMPLATE_SETTINGS = fs.readFileSync(path.join(HARNESS, 'templates/.claude-template/settings.json'), 'utf8');
const TEMPLATE_CODEX = fs.readFileSync(path.join(HARNESS, 'templates/.codex-template/config.toml'), 'utf8');

function project(files) {
  const dir = tempDir('doctor-');
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), content);
  }
  return dir;
}

const healthy = () => ({
  'AGENTS.md': '# AGENTS\nregras\n',
  'CLAUDE.md': '@AGENTS.md\n\n# Claude\n',
  '.agents/skills/deploy/SKILL.md': SKILL('deploy'),
  '.claude/skills/deploy/SKILL.md': SKILL('deploy'),
  '.claude/settings.json': TEMPLATE_SETTINGS,
  '.codex/config.toml': TEMPLATE_CODEX,
  '.gitignore': `${GITIGNORE_ENTRIES.join('\n')}\n`,
  '.harness.json': JSON.stringify({ schema: 1, managed: {} }),
});

const errorsOf = (dir) => runDoctor(dir, HARNESS).filter((f) => f.level === 'error');
const checks = (dir) => runDoctor(dir, HARNESS).map((f) => f.check);

test('projeto saudável: nenhum erro nem aviso', () => {
  const f = runDoctor(project(healthy()), HARNESS).filter((x) => x.level !== 'info');
  assert.deepEqual(f, []);
});

test('detecta acentos corrompidos (caso saas_ambiente)', () => {
  const dir = project({ ...healthy(), '.agents/skills/deploy/SKILL.md': SKILL('deploy').replace('faz algo', 'GuardiÃ£o de produÃ§Ã£o') });
  assert.ok(errorsOf(dir).some((e) => e.check === 'encoding'));
});

test('mojibake citado como exemplo em código não é erro', () => {
  const doc = `${SKILL('deploy')}\n| Encoding | sem mojibake (ex: \`Ã©\` em vez de \`é\`) |\n\n\`\`\`\nGuardiÃ£o\n\`\`\`\n`;
  const dir = project({ ...healthy(), '.agents/skills/deploy/SKILL.md': doc, '.claude/skills/deploy/SKILL.md': doc });
  assert.ok(!errorsOf(dir).some((e) => e.check === 'encoding'));
});

test('detecta skill.md minúsculo e skill sem frontmatter', () => {
  const dir = project({ ...healthy(), '.agents/skills/velha/skill.md': SKILL('velha'), '.agents/skills/crua/SKILL.md': '# sem frontmatter\n' });
  const msgs = errorsOf(dir).filter((e) => e.check === 'skills').map((e) => e.message);
  assert.equal(msgs.length, 2);
});

test('detecta cópia divergente e skill só no .claude', () => {
  const dir = project({ ...healthy(), '.claude/skills/deploy/SKILL.md': SKILL('deploy') + 'editado\n', '.claude/skills/so-claude/SKILL.md': SKILL('so-claude') });
  assert.equal(checks(dir).filter((c) => c === 'paridade').length, 2);
});

test('detecta CLAUDE.md sem @AGENTS.md, legado .agents/config.toml e timeout em ms', () => {
  const settings = JSON.parse(TEMPLATE_SETTINGS);
  settings.hooks.PreToolUse[0].hooks[0].timeout = 5000;
  const dir = project({ ...healthy(), 'CLAUDE.md': '# CLAUDE\n', '.agents/config.toml': 'model = "x"\n', '.claude/settings.json': JSON.stringify(settings) });
  const c = checks(dir);
  for (const expected of ['constituicao', 'legado', 'claude']) assert.ok(c.includes(expected), expected);
});

test('sem hook do guard no Codex é erro', () => {
  const dir = project({ ...healthy(), '.codex/config.toml': 'approval_policy = "on-request"\n' });
  assert.ok(errorsOf(dir).some((e) => e.check === 'codex'));
});

test('.gitignore sem .env é erro', () => {
  const dir = project({ ...healthy(), '.gitignore': 'node_modules/\n' });
  assert.ok(errorsOf(dir).some((e) => e.check === 'gitignore'));
});

test('doctor: erro quando o .gitignore esconde arquivo do harness', () => {
  const dir = project({ ...healthy(), '.gitignore': `${GITIGNORE_ENTRIES.join('\n')}\n*.json\n` });
  spawnSync('git', ['init', '-q', dir]);
  const hit = runDoctor(dir, HARNESS).find((f) => f.check === 'gitignore' && f.level === 'error');
  assert.ok(hit, 'deveria acusar settings.json ignorado');
  assert.match(hit.message, /\.claude\/settings\.json/);
});

test('syncManaged: cria, mantém edição local e atualiza o intacto', () => {
  const up = project({ 'agents/a.md': 'v2\n', 'agents/b.md': 'v2\n', 'agents/c.md': 'v1\n' });
  const proj = project({ '.claude/agents/a.md': 'v1\n', '.claude/agents/b.md': 'meu\n' });
  const recorded = { '.claude/agents/a.md': sha256('v1\n'), '.claude/agents/b.md': sha256('v1\n') };
  const pairs = ['a', 'b', 'c'].map((n) => ({ src: `agents/${n}.md`, dest: `.claude/agents/${n}.md` }));

  const { results } = syncManaged(up, proj, pairs, recorded);
  const byPath = Object.fromEntries(results.map((r) => [path.basename(r.path), r.action]));
  assert.deepEqual(byPath, { 'a.md': 'update', 'b.md': 'customized', 'c.md': 'create' });
  assert.equal(fs.readFileSync(path.join(proj, '.claude/agents/a.md'), 'utf8'), 'v2\n');
  assert.equal(fs.readFileSync(path.join(proj, '.claude/agents/b.md'), 'utf8'), 'meu\n');
});

test('skill com nome antigo (renamed) gera aviso com o nome novo', () => {
  const dir = project({ ...healthy(), '.agents/skills/git-workflow/SKILL.md': SKILL('git-workflow'), '.claude/skills/git-workflow/SKILL.md': SKILL('git-workflow') });
  const hit = runDoctor(dir, HARNESS).find((f) => f.check === 'renomeada');
  assert.ok(hit);
  assert.match(hit.message, /git-workflow → dev-git-workflow/);
});

test('agentes: nenhum do harness pede ferramenta inexistente, e o doctor saberia avisar', () => {
  for (const f of fs.readdirSync(path.join(HARNESS, 'agents'))) {
    assert.deepEqual(unknownTools(readFrontmatter(path.join(HARNESS, 'agents', f)).tools), [], f);
  }
  assert.deepEqual(unknownTools('Read, Search, Bash(git log:*, ls), mcp__x__y'), ['Search']);
  assert.deepEqual(unknownTools(undefined), []);
});

test('avisa regras longas, description longa e descriptions parecidas', () => {
  const skill = (name, d) => `---\nname: ${name}\ndescription: ${d}\n---\ncorpo\n`;
  const deploy = 'Publica o serviço no Cloud Run com smoke test antes e depois. Use em deploy ou rollback';
  const files = { 'AGENTS.md': 'regra\n'.repeat(201) };
  for (const [n, d] of [['a', deploy], ['b', `${deploy} de produção`], ['c', `>-\n  ${'palavra '.repeat(150)}`]]) {
    files[`.agents/skills/${n}/SKILL.md`] = skill(n, d);
    files[`.claude/skills/${n}/SKILL.md`] = skill(n, d);
  }
  const found = runDoctor(project({ ...healthy(), ...files }), HARNESS).filter((f) => ['tamanho', 'description'].includes(f.check));
  assert.deepEqual(found.map((f) => f.level), ['warn', 'warn', 'warn']);
  assert.match(found[0].message, /AGENTS\.md tem 201 linhas/);
  assert.match(found[1].message, /skills\/c: description/);
  assert.match(found[2].message, /^a e b têm/);
});

test('AGENTS.md com exatamente 200 linhas não gera aviso', () => {
  assert.ok(!checks(project({ ...healthy(), 'AGENTS.md': 'regra\n'.repeat(200) })).includes('tamanho'));
});

test('skills do harness: description dentro do limite e sem par parecido', () => {
  const dir = path.join(HARNESS, 'skills');
  const skills = fs.readdirSync(dir).filter((n) => fs.existsSync(path.join(dir, n, 'SKILL.md')))
    .map((n) => [n, readFrontmatter(path.join(dir, n, 'SKILL.md')).description]);
  for (const [n, d] of skills) assert.ok(d.length <= 1024, n);
  for (const [i, [a, x]] of skills.entries()) for (const [b, y] of skills.slice(i + 1)) assert.ok(similarity(x, y) < 0.4, `${a} e ${b}`);
});
