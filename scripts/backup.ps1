<#
.SYNOPSIS
  Creates a compressed PostgreSQL backup (.dump) for Bandhanika.
.EXAMPLE
  .\scripts\backup.ps1
  .\scripts\backup.ps1 -OutputDir "E:\backups\bandhanika" -RetentionDays 14
#>
param(
  [string]$OutputDir = (Join-Path $PSScriptRoot "..\backups"),
  [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

# Load DATABASE_URL from .env if not already in environment
$envFile = Join-Path $PSScriptRoot "..\.env"
if (-not $env:DATABASE_URL -and (Test-Path $envFile)) {
  Get-Content $envFile | ForEach-Object {
    if ($_ -match '^DATABASE_URL=(.+)$') {
      $env:DATABASE_URL = $Matches[1].Trim().Trim('"').Trim("'")
    }
  }
}

if (-not $env:DATABASE_URL) {
  Write-Error "DATABASE_URL is not set in environment or .env file."
  exit 1
}

# Locate pg_dump
$pgDumpCmd = Get-Command pg_dump -ErrorAction SilentlyContinue
$pgDump = if ($pgDumpCmd) { $pgDumpCmd.Source } else { $null }
if (-not $pgDump) {
  $candidate = "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"
  if (Test-Path $candidate) { $pgDump = $candidate }
}
if (-not $pgDump) {
  Write-Error "pg_dump not found in PATH or C:\Program Files\PostgreSQL\18\bin\pg_dump.exe."
  exit 1
}

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = Join-Path $OutputDir "bandhanika_$timestamp.dump"

Write-Host "Creating PostgreSQL backup at $backupFile ..."
$cleanDbUrl = $env:DATABASE_URL -replace '\?schema=[^&]+', ''
& $pgDump --format=custom --no-owner --no-acl --file="$backupFile" "$cleanDbUrl"
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

$sizeKb = [math]::Round((Get-Item $backupFile).Length / 1KB, 2)
Write-Host "Backup complete: $backupFile ($sizeKb KB)"

# Prune backups older than RetentionDays
if ($RetentionDays -gt 0) {
  $cutoff = (Get-Date).AddDays(-$RetentionDays)
  Get-ChildItem -Path $OutputDir -Filter "bandhanika_*.dump" |
    Where-Object { $_.LastWriteTime -lt $cutoff } |
    ForEach-Object {
      Write-Host "Removing expired backup: $($_.Name)"
      Remove-Item $_.FullName -Force
    }
}
