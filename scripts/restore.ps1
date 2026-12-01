<#
.SYNOPSIS
  Restores a Bandhanika PostgreSQL backup (.dump) created by backup.ps1.
  WARNING: Overwrites existing tables in the target database.
.EXAMPLE
  .\scripts\restore.ps1 -BackupFile ".\backups\bandhanika_20261201_120000.dump"
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [switch]$Force
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
  Write-Error "Backup file not found: $BackupFile"
  exit 1
}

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

if (-not $Force) {
  $confirm = Read-Host "This will overwrite tables in the target database using '$BackupFile'. Type YES to continue"
  if ($confirm -ne "YES") {
    Write-Host "Restore cancelled."
    exit 0
  }
}

$pgRestoreCmd = Get-Command pg_restore -ErrorAction SilentlyContinue
$pgRestore = if ($pgRestoreCmd) { $pgRestoreCmd.Source } else { $null }
if (-not $pgRestore) {
  $candidate = "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe"
  if (Test-Path $candidate) { $pgRestore = $candidate }
}
if (-not $pgRestore) {
  Write-Error "pg_restore not found in PATH or C:\Program Files\PostgreSQL\18\bin\pg_restore.exe."
  exit 1
}

Write-Host "Restoring database from $BackupFile ..."
$cleanDbUrl = $env:DATABASE_URL -replace '\?schema=[^&]+', ''
& $pgRestore --clean --if-exists --no-owner --no-acl --dbname="$cleanDbUrl" "$BackupFile"
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_restore exited with code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Host "Database restore complete."
