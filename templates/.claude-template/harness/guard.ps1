# Damage-Control Guard — InsightEsfera Harness
# Executado como hook antes de comandos Bash e após edições de arquivo.
# Windows-native (PowerShell). Compatível com Claude Code hooks.

param(
    [string]$Phase = "pre",       # "pre" ou "post-edit"
    [string]$Command = "",        # Comando bash sendo executado (fase pre)
    [string]$File = ""            # Arquivo editado (fase post-edit)
)

# ─── Configuração ─────────────────────────────────────────────────────────────

$ErrorActionPreference = "Continue"
$LogFile = "$PSScriptRoot\guard.log"
$PolicyFile = "$PSScriptRoot\..\..\damage-control-rules.yaml"

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $entry = "[$timestamp] [$Level] $Message"
    Add-Content -Path $LogFile -Value $entry -ErrorAction SilentlyContinue
}

# ─── Padrões de bloqueio imediato ─────────────────────────────────────────────

$BlockPatterns = @(
    @{ Pattern = "rm\s+-rf\s+[/~\.]"; Reason = "Deleção recursiva destrutiva" },
    @{ Pattern = "DROP\s+DATABASE|TRUNCATE\s+TABLE"; Reason = "Operação destrutiva de banco" },
    @{ Pattern = "git\s+push\s+--force"; Reason = "Force push pode destruir histórico remoto" }
)

$ConfirmPatterns = @(
    @{ Pattern = "git\s+reset\s+--hard"; Reason = "Desfaz trabalho não commitado" },
    @{ Pattern = "firebase\s+deploy"; Reason = "Deploy em produção" }
)

$BlockedPaths = @(".env", "*.pem", "*.key", "*secret*", "credentials.json")

# ─── Fase PRE: Verificar comando antes de executar ────────────────────────────

if ($Phase -eq "pre" -and $Command -ne "") {
    Write-Log "PRE-CHECK: $Command"

    foreach ($block in $BlockPatterns) {
        if ($Command -match $block.Pattern) {
            Write-Log "BLOCKED: $($block.Reason) | CMD: $Command" "WARN"
            Write-Error "🚫 DAMAGE-CONTROL: Comando bloqueado — $($block.Reason)"
            Write-Error "Comando: $Command"
            exit 2  # Exit code 2 = block tool in Claude Code
        }
    }

    foreach ($confirm in $ConfirmPatterns) {
        if ($Command -match $confirm.Pattern) {
            Write-Log "CONFIRM-REQUIRED: $($confirm.Reason) | CMD: $Command" "WARN"
            Write-Host "⚠️  DAMAGE-CONTROL: Confirmação necessária — $($confirm.Reason)" -ForegroundColor Yellow
            Write-Host "Comando: $Command" -ForegroundColor Yellow
            # Não bloqueia, apenas avisa (o agente ainda pode continuar)
        }
    }
}

# ─── Fase POST-EDIT: Verificar arquivo após edição ────────────────────────────

if ($Phase -eq "post-edit" -and $File -ne "") {
    Write-Log "POST-EDIT: $File"

    foreach ($pattern in $BlockedPaths) {
        if ($File -like "*$pattern*") {
            Write-Log "SENSITIVE-FILE-EDIT: $File" "WARN"
            Write-Host "⚠️  DAMAGE-CONTROL: Arquivo sensível editado: $File" -ForegroundColor Yellow
        }
    }

    # Verificar se arquivo contém possíveis secrets hardcoded
    if (Test-Path $File -PathType Leaf) {
        $content = Get-Content $File -Raw -ErrorAction SilentlyContinue
        if ($content) {
            $secretPatterns = @(
                "sk-[a-zA-Z0-9]{20,}",      # OpenAI API key
                "AIza[0-9A-Za-z_-]{35}",     # Google API key
                "ya29\.[0-9A-Za-z_-]+",      # Google OAuth token
                "AAAA[A-Za-z0-9_-]{7}:",     # Firebase server key prefix
                "password\s*=\s*['\"][^'\"]{8,}" # Hardcoded password
            )

            foreach ($sp in $secretPatterns) {
                if ($content -match $sp) {
                    Write-Log "POSSIBLE-SECRET in $File" "WARN"
                    Write-Host "⚠️  DAMAGE-CONTROL: Possível secret hardcoded em: $File" -ForegroundColor Red
                    Write-Host "   Verifique antes de commitar!" -ForegroundColor Red
                    break
                }
            }
        }
    }
}

Write-Log "GUARD OK: Phase=$Phase"
exit 0
