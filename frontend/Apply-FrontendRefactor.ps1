param(
    [string]$FrontendPath = 'P:\Projects\Spring Boot AI\noir research - spring ai\ai-research-frontend\ai-research-assistant'
)
$ErrorActionPreference = 'Stop'
$targetRoot = [IO.Path]::GetFullPath($FrontendPath).TrimEnd('\')
$sourceRoot = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\')
if ($targetRoot -eq $sourceRoot) { throw 'Choose the original frontend folder as the destination.' }
function Get-ContainedPath([string]$RootPath, [string]$RelativePath) {
    $candidatePath = [IO.Path]::GetFullPath((Join-Path $RootPath $RelativePath))
    if (-not $candidatePath.StartsWith($RootPath + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw "Path outside intended folder: $RelativePath"
    }
    return $candidatePath
}
$changes = Get-Content -LiteralPath (Join-Path $sourceRoot 'refactor-manifest.json') -Raw | ConvertFrom-Json
# Validate the complete change set before touching the destination.
foreach ($change in $changes) {
    $destinationPath = Get-ContainedPath $targetRoot $change.path
    $actualHash = if (Test-Path -LiteralPath $destinationPath) { (Get-FileHash -LiteralPath $destinationPath -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
    if ($actualHash -ne $change.before) { throw "The original file has changed. Nothing was applied: $($change.path)" }
    if ($change.after) {
        $preparedPath = Get-ContainedPath $sourceRoot $change.path
        if ((Get-FileHash -LiteralPath $preparedPath -Algorithm SHA256).Hash.ToLowerInvariant() -ne $change.after) {
            throw "The prepared file has changed. Nothing was applied: $($change.path)"
        }
    }
}
$backupRoot = Get-ContainedPath $targetRoot ('.refactor-backups\' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
foreach ($change in $changes) {
    if ($change.before) {
        $backupPath = Get-ContainedPath $backupRoot $change.path
        New-Item -ItemType Directory -Path (Split-Path $backupPath) -Force | Out-Null
        Copy-Item -LiteralPath (Get-ContainedPath $targetRoot $change.path) -Destination $backupPath
    }
}
foreach ($change in $changes) {
    $destinationPath = Get-ContainedPath $targetRoot $change.path
    if ($change.after) {
        New-Item -ItemType Directory -Path (Split-Path $destinationPath) -Force | Out-Null
        Copy-Item -LiteralPath (Get-ContainedPath $sourceRoot $change.path) -Destination $destinationPath -Force
    } else {
        Remove-Item -LiteralPath $destinationPath
    }
}
$featuresPath = Get-ContainedPath $targetRoot 'src\features'
if (Test-Path -LiteralPath $featuresPath) {
    Get-ChildItem -LiteralPath $featuresPath -Directory -Recurse | Sort-Object { $_.FullName.Length } -Descending | ForEach-Object {
        if (-not (Get-ChildItem -LiteralPath $_.FullName -Force)) { Remove-Item -LiteralPath $_.FullName }
    }
    if (-not (Get-ChildItem -LiteralPath $featuresPath -Force)) { Remove-Item -LiteralPath $featuresPath }
}
Write-Host "Frontend refactor applied. Original files backed up in $backupRoot"
