// Teste de disparo das skills: casos, leitura da saída do `claude -p` e placar. Sem efeito colateral.
import path from 'node:path';
import { parse } from 'yaml';
import { alwaysBundles, loadCatalog, resolveBundles } from './catalog.mjs';
import { readText, sha256 } from './fsutil.mjs';

export const CASOS = path.join('test', 'evals', 'skills.yaml');
export const BASE = path.join('test', 'evals', 'skills.base.json');
/** Uma skill está boa com pelo menos 80% de acerto e no máximo 10% de disparo indevido. */
export const META = { acerto: 0.8, indevido: 0.1 };

export const skillsBase = (root) => {
  const catalog = loadCatalog(root);
  return resolveBundles(catalog, alwaysBundles(catalog)).skills;
};

export function lerCasos(root) {
  return parse(readText(path.join(root, CASOS))).casos.map((c) => ({ ...c, espera: c.espera ?? null }));
}

/** Impressão digital do que decide o disparo: description e when_to_use. */
export function digital(root, skill) {
  const m = readText(path.join(root, 'skills', skill, 'SKILL.md')).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = parse(m[1]);
  return sha256(`${fm.description ?? ''}|${fm.when_to_use ?? ''}`).slice(0, 12);
}

/** Casos em que a skill deve disparar ou em que é o quase-acerto. */
export const casosDe = (casos, skills) =>
  casos.filter((c) => skills.includes(c.espera) || skills.includes(c.quase));

/**
 * Lê o stream-json de uma execução.
 * @returns {{skill: string|null, passo: string, erro?: string, custo: number}} skill = primeira chamada, ou null;
 *   passo = última ferramenta pedida, "resposta" se só respondeu, ou "limite" se acabaram os passos
 */
export function lerSaida(texto) {
  let skill = null;
  let fim = null;
  let passo = 'resposta';
  for (const linha of texto.split('\n')) {
    let e;
    try { e = JSON.parse(linha); } catch { continue; }
    if (e.type === 'assistant') {
      for (const b of e.message?.content ?? []) {
        if (b.type === 'text' && b.text?.trim()) passo = 'resposta';
        if (b.type !== 'tool_use') continue;
        passo = b.name;
        if (b.name === 'Skill') skill ??= b.input?.skill ?? null;
      }
    }
    if (e.type === 'result') fim = e;
  }
  const custo = fim?.total_cost_usd ?? 0;
  if (!fim) return { skill, passo, erro: 'sem resultado', custo };
  // Bater no limite de passos sem chamar skill é resposta válida: não disparou.
  if (fim.is_error && fim.subtype !== 'error_max_turns') {
    return { skill, passo, erro: String(fim.result ?? fim.subtype).slice(0, 200), custo };
  }
  if (fim.subtype === 'error_max_turns') passo = 'limite';
  return { skill, passo, custo };
}

const taxa = (runs, skill) => (runs.length ? runs.filter((r) => r.skill === skill).length / runs.length : null);

/** Placar por skill. Execução com erro fica de fora da conta. */
export function placar(runs, skills) {
  const ok = runs.filter((r) => !r.erro);
  return Object.fromEntries(skills.map((s) => {
    const acerto = taxa(ok.filter((r) => r.espera === s), s);
    const indevido = taxa(ok.filter((r) => r.quase === s), s);
    const boa = acerto !== null && acerto >= META.acerto && (indevido ?? 0) <= META.indevido;
    return [s, { acerto, indevido, boa }];
  }));
}

/** Pedidos em que a maioria das execuções não fez o esperado, com o que foi chamado. */
export function falhas(runs) {
  const porPedido = Map.groupBy(runs.filter((r) => !r.erro), (r) => r.pedido);
  return [...porPedido].flatMap(([pedido, rs]) => {
    const { espera, quase } = rs[0];
    const certa = (r) => (espera ? r.skill === espera : r.skill !== quase);
    if (rs.filter(certa).length * 2 > rs.length) return [];
    return [{ pedido, espera, chamou: rs.map((r) => r.skill ?? `nada (${r.passo})`) }];
  });
}
