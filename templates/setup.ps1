# Setup Script — InsightEsfera Harness
# Inicializa um novo projeto com o harness universal InsightEsfera.
# Uso: .\setup.ps1 -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto"

param(
    [Parameter(Mandatory=$true)]
    [string]$ProjectPath,

    [Parameter(Mandatory=$true)]
    [string]$ProjectName,

    [string]$Stack = "typescript,gcp",

    [string]$GcpProject = "<GCP_PROJECT>",

    [switch]$DryRun = $false
)

$HarnessRoot = $PSScriptRoot | Split-Path -Parent
$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host "`n→ $Message" -ForegroundColor Cyan
}

function Copy-HarnessFile {
    param([string]$Source, [string]$Dest, [hashtable]$Replacements = @{})

    if ($DryRun) {
        Write-Host "  [DRY-RUN] Copiar: $Source → $Dest" -ForegroundColor Gray
        return
    }

    $destDir = Split-Path $Dest -Parent
    if (-not (Test-Path $destDir)) {
        New-Item -ItemType Directory -Path $destDir -Force | Out-Null
    }

    if (Test-Path $Source) {
        $content = Get-Content $Source -Raw
        foreach ($key in $Replacements.Keys) {
            $content = $content.Replace("{{$key}}", $Replacements[$key])
        }
        Set-Content -Path $Dest -Value $content -Encoding UTF8
        Write-Host "  ✓ $Dest" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ Source não encontrado: $Source" -ForegroundColor Yellow
    }
}

# ─── Validação ────────────────────────────────────────────────────────────────

Write-Host "`n╔══════════════════════════════════════════════════════╗" -ForegroundColor Magenta
Write-Host "║       InsightEsfera Harness — Project Setup          ║" -ForegroundColor Magenta
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Magenta

if ($DryRun) {
    Write-Host "`n[MODO DRY-RUN — Nenhum arquivo será criado]" -ForegroundColor Yellow
}

Write-Host "`nProjeto: $ProjectName" -ForegroundColor White
Write-Host "Caminho: $ProjectPath" -ForegroundColor White
Write-Host "Stack: $Stack" -ForegroundColor White
Write-Host "Projeto GCP: $GcpProject" -ForegroundColor White

if (-not (Test-Path $HarnessRoot)) {
    Write-Error "Harness root não encontrado: $HarnessRoot"
    exit 1
}

if (-not $DryRun -and -not (Test-Path $ProjectPath)) {
    New-Item -ItemType Directory -Path $ProjectPath -Force | Out-Null
}

$replacements = @{
    "PROJECT_NAME" = $ProjectName
    "PROJECT_MISSION" = "Descreva a missão do projeto aqui."
    "PRINCIPLE_1" = "Defina o primeiro princípio não-negociável."
    "PRINCIPLE_2" = "Defina o segundo princípio não-negociável."
    "TECH_STACK" = $Stack
    "GCP_PROJECT" = $GcpProject
    "REGION" = "us-central1"
    "SERVICE" = "<preencher: serviço-alvo>"
    "SERVICE_LEGADO" = "<preencher ou remover: serviço legado que fatura>"
    "DESIGN_TOKENS" = "Ver insight-harness/design/design-systems/insight-esfera/DESIGN.md"
    "PROJECT_SLAS" = "Definir SLAs específicos do projeto."
    "LOCAL_AGENTS_TABLE" = "*(adicionar agentes específicos do projeto)*"
    "LOCAL_SKILLS_TABLE" = "*(adicionar skills específicas do projeto)*"
    "STACK_CONTEXT" = "Stack: $Stack | Projeto GCP: $GcpProject"
}

# ─── Criar estrutura ─────────────────────────────────────────────────────────

Write-Step "Criando arquivos raiz do projeto..."

Copy-HarnessFile `
    "$HarnessRoot\templates\project-CLAUDE.md" `
    "$ProjectPath\CLAUDE.md" `
    $replacements

Copy-HarnessFile `
    "$HarnessRoot\templates\project-AGENTS.md" `
    "$ProjectPath\AGENTS.md" `
    $replacements

Copy-HarnessFile `
    "$HarnessRoot\templates\project-PROJECT.md" `
    "$ProjectPath\PROJECT.md" `
    $replacements

Write-Step "Criando estrutura .claude/..."

Copy-HarnessFile `
    "$HarnessRoot\templates\.claude-template\README.md" `
    "$ProjectPath\.claude\README.md" `
    $replacements

Copy-HarnessFile `
    "$HarnessRoot\templates\.claude-template\settings.json" `
    "$ProjectPath\.claude\settings.json"

Copy-HarnessFile `
    "$HarnessRoot\templates\.claude-template\harness\guard.ps1" `
    "$ProjectPath\.claude\harness\guard.ps1"

if (-not $DryRun) {
    New-Item -ItemType Directory -Path "$ProjectPath\.claude\skills" -Force | Out-Null
    New-Item -ItemType Directory -Path "$ProjectPath\.claude\agents" -Force | Out-Null
    New-Item -ItemType Directory -Path "$ProjectPath\.claude\commands" -Force | Out-Null
    Write-Host "  ✓ .claude/skills/ (vazio — adicionar skills do projeto)" -ForegroundColor Green
    Write-Host "  ✓ .claude/agents/ (vazio — adicionar agentes do projeto)" -ForegroundColor Green
}

Write-Step "Criando damage-control-rules.yaml..."

Copy-HarnessFile `
    "$HarnessRoot\templates\damage-control-rules.yaml" `
    "$ProjectPath\.claude\damage-control-rules.yaml" `
    $replacements

Write-Step "Criando .agents/config.toml (para Codex CLI e outros executores)..."

if (-not $DryRun) {
    $agentsDir = "$ProjectPath\.agents"
    if (-not (Test-Path $agentsDir)) {
        New-Item -ItemType Directory -Path $agentsDir -Force | Out-Null
    }
    Copy-Item "$HarnessRoot\model-router\config.toml" "$agentsDir\config.toml" -Force
    Write-Host "  ✓ .agents/config.toml" -ForegroundColor Green
}

# ─── Criar .gitignore básico ──────────────────────────────────────────────────

Write-Step "Criando .gitignore..."

$gitignoreContent = @"
# Environment
.env
.env.*
!.env.example

# Secrets
*.pem
*.key
*-key.json
service-account*.json
credentials.json

# Logs do harness
.claude/harness/guard.log

# Node
node_modules/
dist/
build/
.next/

# Python
__pycache__/
*.pyc
.venv/

# OS
.DS_Store
Thumbs.db
"@

if (-not $DryRun) {
    $gitignorePath = "$ProjectPath\.gitignore"
    if (-not (Test-Path $gitignorePath)) {
        Set-Content -Path $gitignorePath -Value $gitignoreContent -Encoding UTF8
        Write-Host "  ✓ .gitignore" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ .gitignore já existe — não sobrescrito" -ForegroundColor Yellow
    }
}

# ─── Resumo ───────────────────────────────────────────────────────────────────

Write-Host "`n╔══════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║               Setup Concluído!                       ║" -ForegroundColor Green
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Green

Write-Host "`nPróximos passos:" -ForegroundColor White
Write-Host "  1. Edite PROJECT.md com os objetivos e stack do projeto" -ForegroundColor Gray
Write-Host "  2. Edite CLAUDE.md com os princípios não-negociáveis" -ForegroundColor Gray
Write-Host "  3. Adicione skills em .claude/skills/ conforme necessário" -ForegroundColor Gray
Write-Host "  4. Adicione agentes em .claude/agents/ conforme necessário" -ForegroundColor Gray
Write-Host "  5. Configure MCPs em .agents/config.toml" -ForegroundColor Gray
Write-Host "`nHarness reference: $HarnessRoot" -ForegroundColor DarkGray
