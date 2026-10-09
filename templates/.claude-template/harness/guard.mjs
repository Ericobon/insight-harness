#!/usr/bin/env node
// Damage-Control Guard - InsightEsfera Harness (Node, sem dependencias: Windows, Linux, macOS).
// Hook PreToolUse (Bash) e PostToolUse (Write/Edit) do Claude Code e PreToolUse do Codex.
//
// Contrato: o payload chega via STDIN como JSON (mesmo formato nos dois executores):
//   .hook_event_name      -> "PreToolUse" | "PostToolUse"
//   .tool_input.command   -> comando shell (fase pre)
//   .tool_input.file_path -> arquivo editado (fase post)
// Saida:
//   exit 2 + stderr                       -> bloqueia e devolve o motivo ao agente
//   JSON em stdout (permissionDecision ask) -> pede confirmacao ao usuario
//   exit 0                                -> segue
// Arquivo gerenciado pelo insight-harness: edite no harness, nao no projeto.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LOG_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'guard.log');

export const BLOCK = [
  { pattern: /\brm\s+-(?:[a-z]*r[a-z]*f|[a-z]*f[a-z]*r)[a-z]*\s+(?:["']?[/~.]|\*)/i, reason: 'Delecao recursiva destrutiva' },
  { pattern: /DROP\s+DATABASE|TRUNCATE\s+TABLE/i, reason: 'Operacao destrutiva de banco' },
  { pattern: /\bgit\s+push\b[^\n;&|]*(?:--force(?!-with-lease)|\s-f\b)/, reason: 'Force push pode destruir historico remoto' },
];

export const CONFIRM = [
  { pattern: /\bgit\s+reset\s+--hard/, reason: 'Desfaz trabalho nao commitado' },
  { pattern: /\bgit\s+clean\s+-[a-z]*f/, reason: 'Remove arquivos nao rastreados permanentemente' },
  { pattern: /\bfirebase\s+deploy/, reason: 'Deploy em producao (Firebase)' },
  { pattern: /\bvercel\s+.*(?:deploy|--prod)/, reason: 'Deploy em producao (Vercel)' },
  { pattern: /\bgcloud\s+run\s+deploy/, reason: 'Deploy em producao (Cloud Run)' },
];

export const SECRETS = [
  /AIza[0-9A-Za-z_-]{35}/, // Google API key
  /sk-[a-zA-Z0-9]{20,}/, // OpenAI key
  /ya29\.[0-9A-Za-z_-]+/, // Google OAuth token
  /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/, // chave privada PEM
  /service_account.*private_key/, // service account GCP
  /password\s*[:=]\s*['"][^'"]{8,}/i, // senha hardcoded
];

const SCANNED_EXT = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html', '.css', '.json', '.py', '.yaml', '.yml', '.env', '.sh', '.ps1', '.toml']);

function log(message, level = 'INFO') {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
  try { fs.appendFileSync(LOG_FILE, `[${ts}] [${level}] ${message}\n`); } catch { /* log e opcional */ }
}

/** @returns {{exit: number, stdout?: string, stderr?: string}} */
export function evaluate(payload) {
  const command = payload?.tool_input?.command;
  const file = payload?.tool_input?.file_path;
  const event = payload?.hook_event_name ?? (command ? 'PreToolUse' : file ? 'PostToolUse' : null);

  if (event === 'PreToolUse' && command) {
    const block = BLOCK.find((b) => b.pattern.test(command));
    if (block) {
      log(`BLOCKED: ${block.reason} | CMD: ${command}`, 'WARN');
      return { exit: 2, stderr: `DAMAGE-CONTROL: comando bloqueado - ${block.reason}\nComando: ${command}` };
    }
    const confirm = CONFIRM.find((c) => c.pattern.test(command));
    if (confirm) {
      log(`CONFIRM-REQUIRED: ${confirm.reason} | CMD: ${command}`, 'WARN');
      return {
        exit: 0,
        stdout: JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: 'ask',
            permissionDecisionReason: `DAMAGE-CONTROL: ${confirm.reason}. Confirme antes de prosseguir.`,
          },
        }),
      };
    }
    log(`PRE OK: ${command}`);
    return { exit: 0 };
  }

  if (event === 'PostToolUse' && file) {
    let content = '';
    try {
      if (SCANNED_EXT.has(path.extname(file).toLowerCase())) content = fs.readFileSync(file, 'utf8');
    } catch { /* arquivo sumiu ou ilegivel: nada a escanear */ }
    if (SECRETS.some((s) => s.test(content))) {
      log(`POSSIBLE-SECRET in ${file}`, 'WARN');
      return {
        exit: 2,
        stderr: `DAMAGE-CONTROL: possivel secret hardcoded em: ${file}\nRemova o segredo (use Secret Manager / .env nao versionado) ANTES de commitar.`,
      };
    }
    return { exit: 0 };
  }
  return { exit: 0 };
}

function main() {
  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch { /* sem stdin */ }
  if (!raw.trim()) return 0;
  let payload;
  try { payload = JSON.parse(raw); } catch {
    log('Falha ao parsear JSON do stdin - guard em no-op', 'WARN');
    return 0;
  }
  const result = evaluate(payload);
  if (result.stdout) process.stdout.write(`${result.stdout}\n`);
  if (result.stderr) process.stderr.write(`${result.stderr}\n`);
  return result.exit;
}

// Executado como hook (nao importado pelos testes). Compara so o nome: caminho com outra caixa,
// symlink ou junction nao pode desligar o hook em silencio.
if (path.basename(process.argv[1] ?? '') === 'guard.mjs') {
  process.exitCode = main();
}
