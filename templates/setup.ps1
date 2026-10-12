# Setup Script - InsightEsfera Harness (compatibilidade)
# Atalho para o CLI em Node: node bin/harness.mjs init. Toda a logica mora la.
# ASCII-only de proposito (PowerShell 5.1).
#
# Uso (igual ao antigo):
#   .\setup.ps1 -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto"
#   .\setup.ps1 -ProjectPath ... -ProjectName ... -Skills infra-cloud-run-deploy -Agents bigquery-analyst
#   .\setup.ps1 -ProjectPath ... -ProjectName ... -Bundles gcp-firebase,data -DryRun
#
# Sem -Bundles: instala os bundles detectados na stack (sem perguntar).

param(
    [Parameter(Mandatory = $true)] [string]$ProjectPath,
    [Parameter(Mandatory = $true)] [string]$ProjectName,
    [string]$Stack = "",
    [string]$GcpProject = "",
    [string[]]$Bundles = @(),
    [string[]]$Skills = @(),
    [string[]]$Agents = @(),
    [string]$HarnessRepo = "",
    [switch]$NoSkills,
    [switch]$Force,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$HarnessRoot = Split-Path $PSScriptRoot -Parent
$Cli = Join-Path $HarnessRoot "bin\harness.mjs"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node 20+ nao encontrado no PATH." }
if (-not (Test-Path (Join-Path $HarnessRoot "node_modules\yaml"))) {
    Write-Host "Instalando dependencias do harness (uma vez)..." -ForegroundColor Cyan
    & npm install --prefix $HarnessRoot --no-audit --no-fund | Out-Null
}

# Via "powershell -File", listas chegam como UMA string "a,b": o CLI ja aceita "a,b".
function Join-List { param([string[]]$Items) ($Items | ForEach-Object { $_ -split "," } | ForEach-Object { $_.Trim() } | Where-Object { $_ }) -join "," }

$cliArgs = @($Cli, "init", $ProjectPath, "--name", $ProjectName, "--yes")
if ($Stack)       { $cliArgs += @("--stack", $Stack) }
if ($GcpProject)  { $cliArgs += @("--gcp-project", $GcpProject) }
if ($HarnessRepo) { $cliArgs += @("--source", $HarnessRepo) }
$b = Join-List $Bundles; if ($b) { $cliArgs += @("--bundles", $b) }
$s = Join-List $Skills;  if ($s) { $cliArgs += @("--skills", $s) }
$a = Join-List $Agents;  if ($a) { $cliArgs += @("--agents", $a) }
if ($NoSkills) { $cliArgs += "--no-skills" }
if ($Force)    { $cliArgs += "--force" }
if ($DryRun)   { $cliArgs += "--dry-run" }

& node @cliArgs
exit $LASTEXITCODE
