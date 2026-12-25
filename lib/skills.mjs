// Instalação/atualização de skills via `npx skills` (vercel-labs/skills).
// Sempre --copy: no Windows o modo symlink cria junction com caminho absoluto, que o
// git grava como cópia duplicada e diverge em outro clone.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { exists } from './fsutil.mjs';

const AGENTS = ['-a', 'claude-code', '-a', 'codex'];
const ENV = { ...process.env, DISABLE_TELEMETRY: '1', DO_NOT_TRACK: '1' };

const quote = (a) => (/^[\w@./:=-]+$/.test(a) ? a : `"${a.replace(/"/g, '\\"')}"`);

/** Executa `npx -y skills@latest ...` no projeto. @returns {number} exit code */
export function runSkillsCli(projectDir, args, { dryRun = false, log = console.log } = {}) {
  const full = ['-y', 'skills@latest', ...args];
  if (dryRun) {
    log(`  [dry]  npx ${full.map(quote).join(' ')}`);
    return 0;
  }
  // shell:true é necessário no Windows (npx é .cmd); por isso o comando vai como uma
  // string única com os args escapados por `quote`.
  const command = ['npx', ...full.map(quote)].join(' ');
  const r = spawnSync(command, { cwd: projectDir, stdio: 'inherit', shell: true, env: ENV });
  return r.status ?? 1;
}

/** Monta as chamadas de instalação: skills do harness + externas (com pin). */
export function installPlan({ source, skills, external }) {
  const calls = [];
  if (skills.length) {
    calls.push({ label: `harness (${skills.join(', ')})`, args: ['add', source, ...AGENTS, '--copy', '-y', ...skills.flatMap((s) => ['-s', s])], expect: skills });
  }
  for (const e of external) {
    const ref = e.pin ? `${e.repo}#${e.pin}` : e.repo;
    const all = e.skills.includes('*');
    calls.push({
      label: `${e.repo}${e.pin ? `@${e.pin.slice(0, 7)}` : ''}`,
      args: ['add', ref, ...AGENTS, '--copy', '-y', ...(all ? ['-s', '*'] : e.skills.flatMap((s) => ['-s', s]))],
      expect: all ? [] : e.skills,
    });
  }
  return calls;
}

/** Skills esperadas que NÃO foram parar em .agents/skills (o CLI ignora nome errado em silêncio). */
export function missingSkills(projectDir, names) {
  return names.filter((n) => !exists(path.join(projectDir, '.agents', 'skills', n, 'SKILL.md')));
}

/** Só as skills do harness: as de terceiros mudam depois de revisadas, com `npx skills update --source <repo>`. */
export function updateSkills(projectDir, harnessRepo, opts) {
  return runSkillsCli(projectDir, ['update', '-p', '-y', '--source', harnessRepo], opts);
}
