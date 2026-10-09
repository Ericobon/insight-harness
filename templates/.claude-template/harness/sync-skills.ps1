# Sync de skills - InsightEsfera Harness
# Espelha .agents/skills -> .claude/skills. Fonte unica = .agents/skills (lida pelo
# Codex e pelo padrao agentskills.io); o Claude Code le .claude/skills.
# Roda como hook SessionStart do Claude Code. ASCII-only (PowerShell 5.1).
#
# Regras:
#  - Copia skill nova ou alterada na fonte.
#  - NAO sobrescreve se a copia em .claude/skills for mais nova que a fonte
#    (alguem editou a copia): avisa no contexto para mover a edicao p/ .agents/skills.
#  - Ignora junction/symlink (ja aponta para a fonte).
#  - Nunca apaga skills que so existem em .claude/skills.

$ErrorActionPreference = "Continue"
$null = [Console]::In.ReadToEnd()   # consome o payload do hook (nao usado)

$root = if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } else { (Get-Location).Path }
$src = Join-Path $root ".agents\skills"
$dst = Join-Path $root ".claude\skills"
if (-not (Test-Path $src)) { exit 0 }
if (-not (Test-Path $dst)) { New-Item -ItemType Directory -Path $dst -Force | Out-Null }

function Get-DirHash {
    param([string]$Dir)
    $parts = Get-ChildItem -Path $Dir -Recurse -File | Sort-Object FullName | ForEach-Object {
        $rel = $_.FullName.Substring($Dir.Length)
        "$rel=" + (Get-FileHash -Path $_.FullName -Algorithm SHA256).Hash
    }
    return ($parts -join "|")
}

function Get-NewestWrite {
    param([string]$Dir)
    $f = Get-ChildItem -Path $Dir -Recurse -File | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
    if ($f) { return $f.LastWriteTimeUtc }
    return [datetime]::MinValue
}

$synced = @()
$conflicts = @()

foreach ($skill in Get-ChildItem -Path $src -Directory) {
    $target = Join-Path $dst $skill.Name
    $item = Get-Item -LiteralPath $target -ErrorAction SilentlyContinue

    if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { continue }

    if ($item) {
        if ((Get-DirHash $skill.FullName) -eq (Get-DirHash $target)) { continue }
        if ((Get-NewestWrite $target) -gt (Get-NewestWrite $skill.FullName)) {
            $conflicts += $skill.Name
            continue
        }
        Remove-Item -LiteralPath $target -Recurse -Force
    }

    Copy-Item -LiteralPath $skill.FullName -Destination $target -Recurse -Force
    $synced += $skill.Name
}

$msgs = @()
if ($synced.Count -gt 0) {
    $msgs += "Skills sincronizadas de .agents/skills para .claude/skills: " + ($synced -join ", ") + "."
}
if ($conflicts.Count -gt 0) {
    $msgs += "ATENCAO: .claude/skills/{" + ($conflicts -join ", ") + "} foi editada direto na copia e esta mais nova que .agents/skills. Mova a edicao para .agents/skills (fonte unica) antes de continuar."
}
if ($msgs.Count -gt 0) { Write-Output ($msgs -join " ") }
exit 0
