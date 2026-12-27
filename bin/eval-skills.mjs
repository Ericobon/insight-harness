#!/usr/bin/env node
// Mede se cada skill base dispara quando deve. Chama `claude -p` e gasta a assinatura: rode ao mudar uma description.
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readText, writeText } from '../lib/fsutil.mjs';
import { BASE, casosDe, digital, falhas, lerCasos, lerSaida, placar, skillsBase } from '../lib/skill-eval.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HELP = `
npm run eval:skills -- [opções]     (sem opção: só as skills com description mudada desde a base)

  --todas          as skills do bundle core inteiro
  --skills a,b     só estas
  --vezes N        execuções por pedido (padrão 3)
  --modelo X       haiku, sonnet ou opus (padrão: o de global/settings.json)
  --paralelo N     execuções ao mesmo tempo (padrão 4)
  --salvar         grava o resultado como nova base
  --saida arquivo  grava cada execução em JSON
  --dry-run        mostra o que rodaria, sem gastar
`;
const FERRAMENTAS = ['Skill', 'Read', 'Grep', 'Glob', 'Bash', 'Edit', 'Write', 'WebSearch', 'WebFetch'];
const pct = (n) => (n === null ? '  - ' : `${Math.round(n * 100)}%`.padStart(4));

/** Projeto de mentira, com git, uma mudança pendente e só as skills base. */
function montarProjeto(skills) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'eval-skills-'));
  cpSync(path.join(ROOT, 'test', 'evals', 'projeto'), dir, { recursive: true });
  for (const s of skills) cpSync(path.join(ROOT, 'skills', s), path.join(dir, '.claude', 'skills', s), { recursive: true });
  const git = (...a) => execFileSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.com', ...a], { cwd: dir, stdio: 'ignore' });
  git('init', '-b', 'main');
  git('add', '.');
  git('commit', '-m', 'chore: projeto de exemplo');
  const login = path.join(dir, 'src', 'auth', 'login.js');
  writeText(login, readText(login).replace('const { email, senha } = req.body;', 'const { email = \'\', senha = \'\' } = req.body ?? {};'));
  return dir;
}

function executar(pedido, dir, modelo) {
  const trava = { hooks: { PreToolUse: [{ matcher: '*', hooks: [{ type: 'command', command: `node "${path.join(ROOT, 'test', 'evals', 'trava.mjs')}"` }] }] } };
  const args = ['-p', pedido, '--model', modelo, '--setting-sources', 'project', '--settings', JSON.stringify(trava),
    '--strict-mcp-config', '--no-session-persistence', '--permission-mode', 'default', '--max-turns', '8',
    '--max-budget-usd', '0.5', '--output-format', 'stream-json', '--verbose', '--tools', ...FERRAMENTAS];
  return new Promise((resolve) => {
    const p = spawn('claude', args, { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'], timeout: 180_000 });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('error', (e) => resolve({ skill: null, passo: 'erro', erro: e.message, custo: 0 }));
    p.on('close', () => resolve(lerSaida(out)));
  });
}

async function rodar(fila, dir, modelo, paralelo) {
  const runs = [];
  let seguidos = 0;
  const operario = async () => {
    while (fila.length && seguidos < 5) {
      const caso = fila.shift();
      const r = await executar(caso.pedido, dir, modelo);
      seguidos = r.erro ? seguidos + 1 : 0;
      runs.push({ ...caso, ...r });
      if (runs.length % 20 === 0) console.log(`  ${runs.length} feitas, ${fila.length} na fila`);
    }
  };
  await Promise.all(Array.from({ length: paralelo }, operario));
  return { runs, parou: seguidos >= 5 };
}

async function main() {
  const { values: o } = parseArgs({ options: {
    todas: { type: 'boolean' }, skills: { type: 'string' }, vezes: { type: 'string', default: '3' },
    modelo: { type: 'string' }, paralelo: { type: 'string', default: '4' }, salvar: { type: 'boolean' },
    saida: { type: 'string' }, 'dry-run': { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
  } });
  if (o.help) { console.log(HELP); return 0; }
  const vezes = Number(o.vezes);
  const paralelo = Number(o.paralelo);
  if (!Number.isInteger(vezes) || vezes < 1 || !Number.isInteger(paralelo) || paralelo < 1) throw new Error('--vezes e --paralelo pedem um inteiro a partir de 1');

  const todas = skillsBase(ROOT);
  const arqBase = path.join(ROOT, BASE);
  const base = existsSync(arqBase) ? JSON.parse(readText(arqBase)) : { skills: {} };
  const alvo = o.skills?.split(',') ?? (o.todas ? todas : todas.filter((s) => base.skills[s]?.digital !== digital(ROOT, s)));
  const fora = alvo.filter((s) => !todas.includes(s));
  if (fora.length) throw new Error(`fora do bundle core: ${fora.join(', ')}`);
  if (!alvo.length) { console.log('Nenhuma description mudou desde a base. Use --todas para medir tudo.'); return 0; }

  const modelo = o.modelo ?? JSON.parse(readText(path.join(ROOT, 'global', 'settings.json'))).model;
  const casos = casosDe(lerCasos(ROOT), alvo);
  const fila = Array.from({ length: vezes }, () => casos).flat();
  console.log(`${alvo.length} skill(s), ${casos.length} pedidos x ${vezes} = ${fila.length} execuções, modelo ${modelo}`);
  if (o['dry-run']) return 0;

  const dir = montarProjeto(todas);
  let runs, parou;
  try { ({ runs, parou } = await rodar(fila, dir, modelo, paralelo)); } finally { rmSync(dir, { recursive: true, force: true }); }
  if (o.saida) writeText(path.resolve(o.saida), JSON.stringify(runs, null, 1));

  const notas = placar(runs, alvo);
  console.log('\nacerto  indevido  skill');
  for (const [s, n] of Object.entries(notas)) {
    const b = base.skills[s];
    console.log(`${pct(n.acerto)}    ${pct(n.indevido)}    ${n.boa ? 'ok ' : 'RUIM'} ${s}${b ? `  (base: ${pct(b.acerto).trim()} / ${pct(b.indevido).trim()})` : ''}`);
  }
  const ruins = falhas(runs);
  if (ruins.length) console.log('\nPedidos que falharam na maioria das vezes:');
  for (const f of ruins) console.log(`- ${f.pedido}\n    esperada: ${f.espera ?? 'nenhuma'} | chamou: ${f.chamou.join(', ')}`);

  const erros = runs.filter((r) => r.erro);
  console.log(`\n${runs.length} execuções, ${erros.length} com erro, custo de tabela US$ ${runs.reduce((t, r) => t + r.custo, 0).toFixed(2)}`);
  if (erros.length) console.log(`Primeiro erro: ${erros[0].erro}`);
  if (parou || erros.length) { console.error('Medição incompleta: a base não é gravada.'); return 1; }
  if (o.salvar) {
    const novas = Object.fromEntries(alvo.map((s) => [s, { digital: digital(ROOT, s), acerto: notas[s].acerto, indevido: notas[s].indevido }]));
    writeText(arqBase, `${JSON.stringify({ modelo, vezes, skills: { ...base.skills, ...novas } }, null, 2)}\n`);
    console.log(`Base gravada em ${BASE}`);
  }
  return 0;
}

main().then((c) => { process.exitCode = c; }).catch((e) => { console.error(`eval-skills: ${e.message}`); process.exitCode = 1; });
