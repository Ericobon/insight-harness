// Estado do harness no projeto (.harness.json) e regra de atualização de arquivos gerenciados.
import path from 'node:path';
import { exists, readText, writeText } from './fsutil.mjs';

export const STATE_FILE = '.harness.json';

export function readState(projectDir) {
  const p = path.join(projectDir, STATE_FILE);
  if (!exists(p)) return null;
  return JSON.parse(readText(p));
}

export function writeState(projectDir, state) {
  writeText(path.join(projectDir, STATE_FILE), `${JSON.stringify(state, null, 2)}\n`);
}

/** Agentes que o harness instalou (deduzidos dos arquivos gerenciados). */
export function managedAgents(state) {
  return Object.keys(state?.managed ?? {})
    .map((p) => p.match(/^\.claude\/agents\/(.+)\.md$/)?.[1])
    .filter(Boolean);
}

export function emptyState(harness) {
  return { schema: 1, harness, bundles: [], managed: {} };
}

/**
 * O que fazer com um arquivo copiado verbatim do harness.
 * @param {object} h
 * @param {string|null} h.local    hash do arquivo no projeto (null = não existe)
 * @param {string|undefined} h.recorded hash gravado no último init/update (undefined = nunca gerenciado)
 * @param {string} h.upstream      hash da versão atual no harness
 * @returns {'create'|'current'|'update'|'customized'}
 *   create     → não existe: copiar
 *   current    → já igual ao harness: nada (só registrar o hash)
 *   update     → intacto desde a última cópia e o harness mudou: substituir
 *   customized → editado localmente (ou de origem desconhecida) e diferente do harness:
 *                NÃO tocar, avisar (--force substitui)
 */
export function decideManaged({ local, recorded, upstream }) {
  if (local === null) return 'create';
  if (local === upstream) return 'current';
  if (recorded !== undefined && local === recorded) return 'update';
  return 'customized';
}
