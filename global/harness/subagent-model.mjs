#!/usr/bin/env node
// Modelo do subagente pela tarefa - InsightEsfera Harness (Node, sem dependencias).
// Hook PreToolUse (Agent), instalado na maquina. Subagente generico sem `model` herda o modelo da sessao, em
// geral o mais caro. O hook devolve o pedido uma vez para o agente escolher; quem escolhe continua sendo ele.
import fs from 'node:fs';
import path from 'node:path';

const GENERIC = new Set([undefined, '', 'general-purpose', 'claude', 'Explore']);

export const REASON = 'Escolha o modelo deste subagente e chame de novo com `model`: '
  + '"haiku" para tarefa mecânica (varrer arquivos, resumir log, rodar testes, converter formato); '
  + '"sonnet" para pesquisa e tarefa auxiliar de escopo claro; '
  + '"opus" para escrever código, segurança, arquitetura ou decisão.';

/** @returns {string|null} motivo para devolver o pedido, ou null para seguir */
export function review(payload) {
  const { subagent_type: type, model } = payload?.tool_input ?? {};
  return payload?.tool_name === 'Agent' && !model && GENERIC.has(type) ? REASON : null;
}

if (path.basename(process.argv[1] ?? '') === 'subagent-model.mjs') {
  let reason = null;
  try { reason = review(JSON.parse(fs.readFileSync(0, 'utf8'))); } catch { /* sem pedido legivel: segue */ }
  if (reason) { process.stderr.write(`${reason}\n`); process.exitCode = 2; }
}
