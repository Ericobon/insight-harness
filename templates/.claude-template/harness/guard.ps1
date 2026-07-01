# Damage-Control Guard - InsightEsfera Harness
# Hook universal de damage-control. Windows-native (PowerShell).
# ASCII-only de proposito: PowerShell 5.1 le .ps1 sem BOM como Windows-1252,
# entao caracteres nao-ASCII corrompem o parser. Mantenha este arquivo em ASCII.
#
# Contrato Claude Code: o payload do hook chega via STDIN como JSON
# (NAO via $TOOL_INPUT/$TOOL_OUTPUT, que nao sao injetados). Campos usados:
#   .hook_event_name      -> "PreToolUse" | "PostToolUse"
#   .tool_name            -> "Bash" | "Write" | "Edit" | "MultiEdit"
#   .tool_input.command   -> Bash (fase pre)
#   .tool_input.file_path -> Write/Edit/MultiEdit (fase post-edit)
#
# Saida:
#   exit 2 + stderr  -> bloqueia a tool e devolve o motivo ao Claude
#   JSON em stdout (permissionDecision "ask") -> Claude pede confirmacao
#   exit 0 -> segue normalmente
#
# Deploy: copia global em ~/.claude/harness/guard.ps1, referenciada por
# ~/.claude/settings.json. Fonte da verdade: insight-harness/global/harness/guard.ps1.

$ErrorActionPreference = "Continue"
$LogFile = Join-Path $PSScriptRoot "guard.log"

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $LogFile -Value "[$timestamp] [$Level] $Message" -ErrorAction SilentlyContinue
}

# --- Ler payload do hook (stdin JSON) ----------------------------------------

$raw = [Console]::In.ReadToEnd()
if ([string]::IsNullOrWhiteSpace($raw)) { exit 0 }

try {
    $payload = $raw | ConvertFrom-Json
} catch {
    Write-Log "Falha ao parsear JSON do stdin - guard em no-op" "WARN"
    exit 0
}

$event   = $payload.hook_event_name
$command = $payload.tool_input.command
$file    = $payload.tool_input.file_path

# Inferir fase quando hook_event_name nao vier (robustez)
if (-not $event) {
    if ($command) { $event = "PreToolUse" }
    elseif ($file) { $event = "PostToolUse" }
}

# --- Padroes -----------------------------------------------------------------

# Bloqueio imediato (exit 2)
$BlockPatterns = @(
    @{ Pattern = "rm\s+-rf\s+[/~\.]";                     Reason = "Delecao recursiva destrutiva" },
    @{ Pattern = "DROP\s+DATABASE|TRUNCATE\s+TABLE";      Reason = "Operacao destrutiva de banco" },
    @{ Pattern = "git\s+push\s+.*--force(?!-with-lease)"; Reason = "Force push pode destruir historico remoto" }
)

# Confirmacao do usuario (permissionDecision = ask)
$ConfirmPatterns = @(
    @{ Pattern = "git\s+reset\s+--hard";       Reason = "Desfaz trabalho nao commitado" },
    @{ Pattern = "git\s+clean\s+-[a-z]*f";     Reason = "Remove arquivos nao rastreados permanentemente" },
    @{ Pattern = "firebase\s+deploy";          Reason = "Deploy em producao (Firebase)" },
    @{ Pattern = "vercel\s+.*(deploy|--prod)"; Reason = "Deploy em producao (Vercel)" },
    @{ Pattern = "gcloud\s+run\s+deploy";      Reason = "Deploy em producao (Cloud Run)" }
)

# Secrets hardcoded (escaneados no post-edit)
$SecretPatterns = @(
    "AIza[0-9A-Za-z_-]{35}",                  # Google API key
    "sk-[a-zA-Z0-9]{20,}",                    # OpenAI key
    "ya29\.[0-9A-Za-z_-]+",                  # Google OAuth token
    "-----BEGIN (RSA |EC )?PRIVATE KEY-----", # Chave privada PEM
    "service_account.*private_key",            # GCP service account
    "password\s*[:=]\s*['""][^'""]{8,}"        # Senha hardcoded
)

# --- Fase PRE (Bash) ---------------------------------------------------------

if ($event -eq "PreToolUse" -and $command) {
    Write-Log "PRE-CHECK: $command"

    foreach ($b in $BlockPatterns) {
        if ($command -match $b.Pattern) {
            Write-Log "BLOCKED: $($b.Reason) | CMD: $command" "WARN"
            [Console]::Error.WriteLine("DAMAGE-CONTROL: comando bloqueado - $($b.Reason)")
            [Console]::Error.WriteLine("Comando: $command")
            exit 2
        }
    }

    foreach ($c in $ConfirmPatterns) {
        if ($command -match $c.Pattern) {
            Write-Log "CONFIRM-REQUIRED: $($c.Reason) | CMD: $command" "WARN"
            $out = @{
                hookSpecificOutput = @{
                    hookEventName            = "PreToolUse"
                    permissionDecision       = "ask"
                    permissionDecisionReason = "DAMAGE-CONTROL: $($c.Reason). Confirme antes de prosseguir."
                }
            } | ConvertTo-Json -Compress -Depth 5
            Write-Output $out
            exit 0
        }
    }

    Write-Log "PRE OK"
    exit 0
}

# --- Fase POST-EDIT (Write/Edit/MultiEdit) -----------------------------------

if ($event -eq "PostToolUse" -and $file) {
    Write-Log "POST-EDIT: $file"

    if (Test-Path $file -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($file)
        if ($ext -in @(".js", ".ts", ".tsx", ".jsx", ".html", ".css", ".json", ".py", ".yaml", ".yml", ".env", ".sh", ".ps1")) {
            $content = Get-Content $file -Raw -ErrorAction SilentlyContinue
            if ($content) {
                foreach ($sp in $SecretPatterns) {
                    if ($content -match $sp) {
                        Write-Log "POSSIBLE-SECRET in $file" "WARN"
                        [Console]::Error.WriteLine("DAMAGE-CONTROL: possivel secret hardcoded em: $file")
                        [Console]::Error.WriteLine("Remova o segredo (use Secret Manager / .env nao versionado) ANTES de commitar.")
                        exit 2
                    }
                }
            }
        }
    }

    Write-Log "POST-EDIT OK"
    exit 0
}

exit 0
