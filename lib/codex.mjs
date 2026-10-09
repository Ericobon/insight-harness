// Agentes no formato do Codex (.codex/agents/<nome>.toml), gerados a partir dos
// agentes do harness (agents/<nome>.md, formato Claude Code).
// Formato: https://developers.openai.com/codex/subagents (name, description,
// developer_instructions obrigatórios; demais chaves são as do config.toml).
import YAML from 'yaml';

const WRITE_TOOLS = /\b(Write|Edit|MultiEdit|NotebookEdit|Bash)\b/;

const basic = (s) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n')}"`;

/** String TOML multilinha: literal (''') quando possível, senão básica com escape. */
function multiline(s) {
  const body = s.replace(/\r\n/g, '\n').trim();
  if (!body.includes("'''")) return `'''\n${body}\n'''`;
  return `"""\n${body.replace(/\\/g, '\\\\').replace(/"""/g, '""\\"')}\n"""`;
}

/**
 * Converte um agente do Claude Code (frontmatter + corpo) num agente do Codex.
 * - Modelo não é traduzido (nomes do Claude não existem no Codex): herda da sessão.
 * - Agente sem ferramenta de escrita nem shell → sandbox read-only.
 */
export function toCodexAgent(markdown, source) {
  const m = markdown.replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${source}: agente sem frontmatter`);
  const fm = YAML.parse(m[1]) ?? {};
  if (!fm.name || !fm.description) throw new Error(`${source}: frontmatter sem name/description`);
  const tools = Array.isArray(fm.tools) ? fm.tools.join(',') : String(fm.tools ?? '');

  return [
    `# Gerado pelo insight-harness a partir de ${source}. Não edite aqui:`,
    '# edite o .md no harness e rode `harness update`.',
    `name = ${basic(String(fm.name))}`,
    `description = ${basic(String(fm.description))}`,
    ...(tools && !WRITE_TOOLS.test(tools) ? ['sandbox_mode = "read-only"'] : []),
    `developer_instructions = ${multiline(m[2])}`,
    '',
  ].join('\n');
}
