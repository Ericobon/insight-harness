// Hook PreToolUse do teste de disparo: deixa olhar o projeto; para em skill chamada ou tentativa de agir.
import { readFileSync } from 'node:fs';

const LEITURA = new Set(['Read', 'Grep', 'Glob', 'Bash', 'ToolSearch']);
const { tool_name: tool } = JSON.parse(readFileSync(0, 'utf8'));
// Bash segue para a permissão padrão do `claude -p`, que só aprova comando de leitura.
if (!LEITURA.has(tool)) {
  console.log(JSON.stringify({
    continue: false,
    stopReason: 'fim do teste de disparo',
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: 'teste de disparo: nada é executado',
    },
  }));
}
