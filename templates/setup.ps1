# Setup Script - InsightEsfera Harness
# Inicializa (ou completa) um projeto com o harness hibrido Claude Code + Codex.
# ASCII-only de proposito: PowerShell 5.1 le .ps1 sem BOM como Windows-1252 e
# caracteres nao-ASCII quebram o parser.
#
# Uso:
#   .\setup.ps1 -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto"
#   .\setup.ps1 -ProjectPath ... -ProjectName ... -Skills cloud-run-deploy,web-scraping
#   .\setup.ps1 -ProjectPath ... -ProjectName ... -Agents bigquery-analyst,tech-lead
#   .\setup.ps1 -ProjectPath ... -ProjectName ... -DryRun
#
# Nunca sobrescreve arquivo existente (use -Force para isso). Pode rodar de novo
# em projeto ja configurado para completar o que faltar.

param(
    [Parameter(Mandatory = $true)] [string]$ProjectPath,
    [Parameter(Mandatory = $true)] [string]$ProjectName,
    [string]$Stack = "typescript,gcp",
    [string]$GcpProject = "<GCP_PROJECT>",
    [string[]]$Skills = @(),
    [string[]]$Agents = @(),
    [string]$HarnessRepo = "Ericobon/insight-harness",
    [switch]$NoSkills,
    [switch]$Force,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$HarnessRoot = Split-Path $PSScriptRoot -Parent
$Tpl = Join-Path $HarnessRoot "templates"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$CoreSkills = @("git-workflow", "security-review")

function Write-Step { param([string]$Msg) Write-Host "`n> $Msg" -ForegroundColor Cyan }
function Write-Ok   { param([string]$Msg) Write-Host "  [ok]   $Msg" -ForegroundColor Green }
function Write-Skip { param([string]$Msg) Write-Host "  [skip] $Msg" -ForegroundColor Yellow }
function Write-Dry  { param([string]$Msg) Write-Host "  [dry]  $Msg" -ForegroundColor Gray }

function Install-Template {
    param([string]$Source, [string]$RelDest, [hashtable]$Vars = @{})
    $dest = Join-Path $ProjectPath $RelDest
    if (-not (Test-Path $Source)) { throw "Template nao encontrado: $Source" }
    if ((Test-Path $dest) -and -not $Force) { Write-Skip "$RelDest (ja existe)"; return }
    if ($DryRun) { Write-Dry $RelDest; return }

    $dir = Split-Path $dest -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }

    $content = [IO.File]::ReadAllText($Source, [Text.Encoding]::UTF8)
    foreach ($k in $Vars.Keys) { $content = $content.Replace("{{$k}}", $Vars[$k]) }
    [IO.File]::WriteAllText($dest, $content, $Utf8NoBom)
    Write-Ok $RelDest
}

function New-ProjectDir {
    param([string]$RelDir)
    $d = Join-Path $ProjectPath $RelDir
    if (Test-Path $d) { return }
    if ($DryRun) { Write-Dry "$RelDir/"; return }
    New-Item -ItemType Directory -Path $d -Force | Out-Null
    Write-Ok "$RelDir/"
}

# --- Validacao ----------------------------------------------------------------

Write-Host "`n=== InsightEsfera Harness - setup de projeto ===" -ForegroundColor Magenta
if ($DryRun) { Write-Host "[DRY-RUN - nada sera gravado]" -ForegroundColor Yellow }
Write-Host "Projeto: $ProjectName | Caminho: $ProjectPath | Stack: $Stack"

if (-not (Test-Path $Tpl)) { throw "Harness nao encontrado em $HarnessRoot" }
if (-not $DryRun -and -not (Test-Path $ProjectPath)) {
    New-Item -ItemType Directory -Path $ProjectPath -Force | Out-Null
}

$nim = Join-Path (Split-Path $HarnessRoot -Parent) "insight-assistant\scripts\nvidia_cli.py"
$vault = "C:\Users\$env:USERNAME\Desktop\projects\obsedian-mental\ericos-mind"

$vars = @{
    "PROJECT_NAME"    = $ProjectName
    "PROJECT_MISSION" = "Descreva a missao do projeto em 2-3 frases."
    "PRINCIPLE_1"     = "Defina o primeiro principio nao negociavel."
    "PRINCIPLE_2"     = "Defina o segundo principio nao negociavel."
    "TECH_STACK"      = $Stack
    "STACK_CONTEXT"   = "Stack: $Stack | Projeto GCP: $GcpProject"
    "GCP_PROJECT"     = $GcpProject
    "REGION"          = "us-central1"
    "SERVICE"         = "<preencher: servico-alvo>"
    "SERVICE_LEGADO"  = "<preencher ou remover: servico legado que fatura>"
    "PROJECT_SLAS"    = "Definir SLAs especificos do projeto."
    "NVIDIA_CLI_PATH" = $nim
    "OBSIDIAN_VAULT"  = $vault
    "DATA_CATALOG"    = "<caminho do catalogo de tabelas, ex.: docs/database-schema.md, ou remover>"
}

# Via "powershell -File", listas chegam como UMA string "a,b": normalizar.
function Split-List { param([string[]]$Items) $Items | ForEach-Object { $_ -split "," } | ForEach-Object { $_.Trim() } | Where-Object { $_ } }

# --- Constituicao (AGENTS.md = fonte unica; CLAUDE.md importa) ----------------

Write-Step "Arquivos raiz"
Install-Template (Join-Path $Tpl "project-AGENTS.md")  "AGENTS.md"  $vars
Install-Template (Join-Path $Tpl "project-CLAUDE.md")  "CLAUDE.md"  $vars
Install-Template (Join-Path $Tpl "project-PROJECT.md") "PROJECT.md" $vars

# --- Claude Code ----------------------------------------------------------------

Write-Step "Claude Code (.claude/)"
$ct = Join-Path $Tpl ".claude-template"
Install-Template (Join-Path $ct "README.md")               ".claude\README.md" $vars
Install-Template (Join-Path $ct "settings.json")           ".claude\settings.json"
Install-Template (Join-Path $ct "harness\guard.ps1")       ".claude\harness\guard.ps1"
Install-Template (Join-Path $ct "harness\sync-skills.ps1") ".claude\harness\sync-skills.ps1"
Install-Template (Join-Path $Tpl "damage-control-rules.yaml") ".claude\damage-control-rules.yaml" $vars
New-ProjectDir ".claude\agents"
foreach ($a in Split-List $Agents) {
    $srcAgent = Join-Path $HarnessRoot "agents\$a.md"
    if (-not (Test-Path $srcAgent)) { Write-Host "  [erro] agente nao existe no harness: $a" -ForegroundColor Red; continue }
    Install-Template $srcAgent ".claude\agents\$a.md"
}

# --- Codex ----------------------------------------------------------------------

Write-Step "Codex (.codex/ + .agents/skills/)"
Install-Template (Join-Path $Tpl ".codex-template\config.toml") ".codex\config.toml"
New-ProjectDir ".agents\skills"

# --- .gitignore (acrescenta so o que falta) ------------------------------------

Write-Step ".gitignore"
$needed = @(
    ".env", ".env.*", "!.env.example",
    "*.pem", "*.key", "*-key.json", "service-account*.json", "credentials.json",
    ".claude/settings.local.json", ".claude/harness/guard.log", "data/exports/",
    "**/graphify-out/", "node_modules/", "__pycache__/", ".venv/"
)
$gi = Join-Path $ProjectPath ".gitignore"
$existing = @()
if (Test-Path $gi) { $existing = [IO.File]::ReadAllLines($gi) | ForEach-Object { $_.Trim() } }
$missing = $needed | Where-Object { $existing -notcontains $_ }
if ($missing.Count -eq 0) {
    Write-Skip ".gitignore (ja completo)"
} elseif ($DryRun) {
    Write-Dry (".gitignore += " + ($missing -join ", "))
} else {
    $block = "`n# InsightEsfera harness`n" + ($missing -join "`n") + "`n"
    [IO.File]::AppendAllText($gi, $block, $Utf8NoBom)
    Write-Ok (".gitignore += " + $missing.Count + " entradas")
}

# --- Skills do harness (npx skills) --------------------------------------------

if (-not $NoSkills) {
    $all = @($CoreSkills + (Split-List $Skills) | Select-Object -Unique)
    Write-Step ("Skills: " + ($all -join ", "))
    $npxArgs = @("-y", "skills@latest", "add", $HarnessRepo, "-a", "claude-code", "-a", "codex", "--copy", "-y")
    foreach ($s in $all) { $npxArgs += @("-s", $s) }

    if ($DryRun) {
        Write-Dry ("npx " + ($npxArgs -join " "))
    } else {
        Push-Location $ProjectPath
        try {
            $env:DISABLE_TELEMETRY = "1"
            & npx @npxArgs
            if ($LASTEXITCODE -ne 0) { Write-Host "  npx skills falhou (exit $LASTEXITCODE) - rode manualmente, ver QUICKSTART.md" -ForegroundColor Red }
        } finally { Pop-Location }

        # npx skills ignora nome inexistente em silencio: conferir uma a uma.
        $absent = $all | Where-Object { -not (Test-Path (Join-Path $ProjectPath ".agents\skills\$_\SKILL.md")) }
        if ($absent) {
            Write-Host ("  [erro] skills NAO instaladas: " + ($absent -join ", ") + " - nome errado ou ainda nao publicado no repo do harness?") -ForegroundColor Red
        } else {
            Write-Ok ("todas instaladas em .agents/skills e .claude/skills")
        }
    }
}

# --- Resumo ---------------------------------------------------------------------

Write-Host "`n=== Setup concluido ===" -ForegroundColor Green
Write-Host @"
Proximos passos:
  1. Preencha PROJECT.md e os placeholders de AGENTS.md (missao, principios).
  2. Skills por bundle: veja $HarnessRoot\bundles.yaml e instale com
       npx skills add $HarnessRepo -a claude-code -a codex --copy -s <skill>
  3. Codex: na primeira execucao no projeto, aprove o projeto e os hooks quando ele pedir
     (sem isso o Codex ignora .codex/config.toml e o damage-control).
  4. git add . ; git commit -m "chore: setup insight-harness"
"@ -ForegroundColor Gray
