#!/usr/bin/env node
// Gatilhos - InsightEsfera Harness (Node, sem dependencias).
// Hook UserPromptSubmit e PostToolUse (Write/Edit) do Claude Code. Nunca bloqueia: quando o pedido
// ou o arquivo editado batem com um gatilho, devolve uma dica curta (additionalContext) dizendo qual
// skill ou agente usar. So cita o que esta instalado no projeto (.claude/skills, .claude/agents) e
// cada gatilho dispara uma vez por sessao.
// Regras: as embutidas abaixo + .claude/triggers.json do projeto
// ({ disable: [ids], triggers: [{ id, on: "file"|"prompt", path, content, prompt, why, skills, agents }] },
// regex sem diferenciar caixa; no "prompt" o texto chega sem acentos e em minusculas).
// Arquivo gerenciado pelo insight-harness: edite no harness, nao no projeto.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = process.env.CLAUDE_PROJECT_DIR || path.resolve(HERE, '..', '..');
const RULES_FILE = path.join(HERE, '..', 'triggers.json');
const STATE_FILE = path.join(HERE, 'triggers.state.json');
const MAX_SESSIONS = 20;
const MAX_SCAN_BYTES = 1_000_000;
const TEXT_EXT = new Set(['.py', '.ipynb', '.sql', '.json', '.yaml', '.yml', '.toml', '.md', '.tf', '.proto', '.ts', '.js', '.mjs', '.html']);

const file = (id, why, { path: p, content, skills = [], agents = [] }) => ({ id, on: 'file', why, path: p, content, skills, agents });
const prompt = (id, why, re, { skills = [], agents = [] }) => ({ id, on: 'prompt', why, prompt: re, skills, agents });

export const BUILTIN = [
  // Agentes de IA (Google Cloud)
  file('adk-agent', 'codigo de agente ADK', { path: /\.py$/, content: /\bgoogle\.adk\b|\bLlmAgent\(/, skills: ['ia-agent-design', 'ia-agent-tool-design', 'ia-agent-security-hardening'], agents: ['agent-reviewer'] }),
  file('agent-guardrails', 'callbacks / Model Armor no agente', { path: /\.py$/, content: /model_armor|ModelArmor|(before|after)_(model|tool)_callback/, skills: ['ia-agent-guardrails', 'ia-agent-security-hardening'] }),
  file('agent-eval', 'dataset ou config de avaliacao', { path: /(^|\/)(tests\/eval|evals?)\/|\.evalset\.json$/, skills: ['ia-agent-evaluation', 'dev-eval-driven-dev'] }),
  file('mcp-config', 'configuracao MCP', { path: /(^|\/)\.?mcp\.json$/, skills: ['seg-mcp-dependency-review'] }),
  file('api-contract', 'contrato de API/evento', { path: /(openapi|asyncapi)[^/]*\.(ya?ml|json)$|\.proto$/, skills: ['dev-contract-first'] }),
  file('fastapi', 'servico FastAPI', { path: /\.py$/, content: /from fastapi import|\bFastAPI\(/, skills: ['dev-fastapi', 'dev-contract-first'] }),
  file('python', 'codigo Python alterado (revisar antes do commit)', { path: /\.py$/, agents: ['python-reviewer'] }),
  // Dados e ciencia de dados
  file('ml-code', 'codigo de modelo / treino', { path: /\.(py|ipynb)$/, content: /\bsklearn\b|lightgbm|xgboost|catboost|train_test_split|predict_proba|mlflow|ML\.PREDICT|CREATE\s+(OR\s+REPLACE\s+)?MODEL/i, skills: ['dados-ml-modeling', 'dados-mle-workflow'], agents: ['mle-reviewer'] }),
  file('experiment', 'teste estatistico / experimento', { path: /\.(py|ipynb|sql)$/, content: /ttest_ind|chi2_contingency|statsmodels|cuped|uplift|holdout|diff.?in.?diff|NormalIndPower|power_analysis/i, skills: ['dados-experimentation'] }),
  file('notebook', 'notebook alterado: limpe outputs com dado antes de commitar e revise as conclusoes', { path: /\.ipynb$/, agents: ['analytics-reviewer'] }),
  file('sql', 'SQL alterado', { path: /\.sql$/, skills: ['dados-sql'], agents: ['bigquery-analyst'] }),
  file('readout', 'entrega para stakeholders (readout, deck, relatorio)', { path: /(readout|deck|apresenta|relatorio|report|resumo-executivo)[^/]*\.(md|pptx|html)$/i, skills: ['dados-analytics-consulting'], agents: ['analytics-reviewer'] }),
  file('terraform', 'infraestrutura como codigo', { path: /\.tf$/, skills: ['infra-terraform'] }),
  // Pedidos do usuario
  prompt('p-agent-review', 'pedido de revisao / go-no-go de agente', /\b(revis|review)\w*\b.{0,40}\bagent|\bgo.?no.?go\b|pronto para produc/, { agents: ['agent-reviewer'] }),
  prompt('p-agent-design', 'desenho de agente', /\b(desenh|projet|design|cri|constru)\w*\b.{0,30}\bagent|multi.?agent|\badk\b|\ba2a\b/, { skills: ['ia-agent-design', 'ia-agent-tool-design'] }),
  prompt('p-eval', 'avaliacao de agente / prompt', /\bavaliac|\bevals?\b|golden dataset|llm.as.(a.)?judge|pass@k/, { skills: ['ia-agent-evaluation', 'dev-eval-driven-dev'] }),
  prompt('p-guardrails', 'guardrails e dados pessoais', /prompt injection|guardrail|model armor|\bpii\b|dados pessoais|jailbreak/, { skills: ['ia-agent-guardrails', 'ia-agent-security-hardening'] }),
  prompt('p-governance', 'governanca de agentes', /governanc|agent (gateway|identity|registry)/, { skills: ['ia-agent-governance'] }),
  prompt('p-mcp', 'MCP', /\bmcp\b/, { skills: ['seg-mcp-dependency-review', 'ia-agent-tool-design'] }),
  prompt('p-contract', 'contrato de API', /\bcontrato\b|openapi|asyncapi|contract.first|schema da api/, { skills: ['dev-contract-first'] }),
  prompt('p-analytics', 'enquadramento / comunicacao de analytics', /dashboard|\bkpis?\b|diretoria|storytelling|readout|prioriz|backlog de analytics/, { skills: ['dados-analytics-consulting'] }),
  prompt('p-modeling', 'modelagem preditiva', /churn|propens|\bltv\b|segmentac|previsao de demanda|forecast|modelo preditivo|feature engineering|\bshap\b/, { skills: ['dados-ml-modeling'] }),
  prompt('p-mlops', 'modelo em producao / MLOps', /mlops|pipeline de treino|modelo em produc|model (registry|monitoring)|\bdrift\b|retrein/, { skills: ['dados-mle-workflow'], agents: ['mle-reviewer'] }),
  prompt('p-experiment', 'experimento / causalidade', /teste a\/?b|a\/b test|grupo de controle|holdout|incrementalidade|causal|diff.?in.?diff|uplift|tamanho de amostra/, { skills: ['dados-experimentation'] }),
  prompt('p-analysis-review', 'revisao de analise ou apresentacao', /\b(revis|review)\w*\b.{0,40}(analise|apresentac|deck|notebook|readout|dashboard)/, { agents: ['analytics-reviewer'] }),
  prompt('p-model-review', 'revisao de modelo', /\b(revis|review)\w*\b.{0,40}\bmodel/, { agents: ['mle-reviewer'] }),
];

const normalize = (text) => String(text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Regras do projeto: remove as desligadas e acrescenta as proprias. Regex invalida e ignorada. */
export function loadRules(file = RULES_FILE, builtin = BUILTIN) {
  let raw;
  try { raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')); } catch { return builtin; }
  const disabled = new Set(Array.isArray(raw.disable) ? raw.disable : []);
  const re = (s) => { if (!s) return undefined; try { return new RegExp(s, 'i'); } catch { return null; } };
  const own = (Array.isArray(raw.triggers) ? raw.triggers : []).flatMap((t) => {
    const compiled = { ...t, path: re(t.path), content: re(t.content), prompt: re(t.prompt), skills: t.skills ?? [], agents: t.agents ?? [] };
    return t.id && ['file', 'prompt'].includes(t.on) && ![compiled.path, compiled.content, compiled.prompt].includes(null) ? [compiled] : [];
  });
  return [...builtin.filter((r) => !disabled.has(r.id)), ...own];
}

/** Skills e agentes que existem no projeto. */
export function installedIn(projectDir = PROJECT_DIR) {
  const list = (dir, pick) => { try { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(pick); } catch { return []; } };
  return {
    skills: new Set(list(path.join(projectDir, '.claude', 'skills'), (d) => (d.isDirectory() ? [d.name] : []))),
    agents: new Set(list(path.join(projectDir, '.claude', 'agents'), (d) => (d.isFile() && d.name.endsWith('.md') ? [d.name.slice(0, -3)] : []))),
  };
}

function readSmallText(file) {
  try {
    if (!TEXT_EXT.has(path.extname(file).toLowerCase())) return '';
    if (fs.statSync(file).size > MAX_SCAN_BYTES) return '';
    return fs.readFileSync(file, 'utf8');
  } catch { return ''; }
}

function matches(rule, event, payload) {
  if (event === 'UserPromptSubmit') return rule.on === 'prompt' && rule.prompt?.test(normalize(payload.prompt));
  if (event !== 'PostToolUse' || rule.on !== 'file') return false;
  const file = payload?.tool_input?.file_path;
  if (!file) return false;
  const rel = path.relative(PROJECT_DIR, file).replace(/\\/g, '/');
  const target = rel.startsWith('..') ? file.replace(/\\/g, '/') : rel;
  if (rule.path && !rule.path.test(target)) return false;
  return !rule.content || rule.content.test(readSmallText(file));
}

/**
 * @returns {{exit: 0, stdout?: string, fired: string[]}}
 */
export function evaluate(payload, { rules = loadRules(), installed = installedIn(), alreadyFired = [] } = {}) {
  const event = payload?.hook_event_name;
  const seen = new Set(alreadyFired);
  const hits = rules
    .filter((r) => !seen.has(r.id) && matches(r, event, payload))
    .map((r) => ({ ...r, skills: r.skills.filter((s) => installed.skills.has(s)), agents: r.agents.filter((a) => installed.agents.has(a)) }))
    .filter((r) => r.skills.length || r.agents.length);
  if (!hits.length) return { exit: 0, fired: [] };
  const lines = hits.map((r) => {
    const parts = [
      r.skills.length ? `skill ${r.skills.map((s) => `\`${s}\``).join(', ')}` : '',
      r.agents.length ? `agente ${r.agents.map((a) => `\`${a}\``).join(', ')}` : '',
    ].filter(Boolean);
    return `- ${r.why}: ${parts.join(' e/ou ')}`;
  });
  const context = ['[harness] Gatilhos (use se fizer sentido para a tarefa; ignore se nao):', ...lines].join('\n');
  return {
    exit: 0,
    fired: hits.map((r) => r.id),
    stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: context } }),
  };
}

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return { sessions: {} }; }
}

function saveState(state, sessionId, fired) {
  const sessions = { ...state.sessions, [sessionId]: [...(state.sessions?.[sessionId] ?? []), ...fired] };
  const kept = Object.fromEntries(Object.entries(sessions).slice(-MAX_SESSIONS));
  try { fs.writeFileSync(STATE_FILE, JSON.stringify({ sessions: kept })); } catch { /* estado e opcional */ }
}

function main() {
  let payload;
  try { payload = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return 0; }
  const sessionId = payload.session_id ?? 'default';
  const state = loadState();
  const result = evaluate(payload, { alreadyFired: state.sessions?.[sessionId] ?? [] });
  if (result.fired.length) saveState(state, sessionId, result.fired);
  if (result.stdout) process.stdout.write(`${result.stdout}\n`);
  return 0;
}

// Executado como hook (nao importado pelos testes).
if (path.basename(process.argv[1] ?? '') === 'triggers.mjs') {
  process.exitCode = main();
}
