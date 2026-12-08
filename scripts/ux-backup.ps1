# Back up the follow-up study data. Run after EVERY participant (the server also backs up
# every 10 minutes while scripts\ux-start.ps1 runs). Never commit backups: they are gitignored.
#
#   powershell -ExecutionPolicy Bypass -File scripts\ux-backup.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\ux-backup.ps1 -SecondCopy "D:\calibra-ux"   # USB / OneDrive
#   powershell -ExecutionPolicy Bypass -File scripts\ux-backup.ps1 -Server https://xyz.trycloudflare.com   # pull an export from a running server
param(
  [string]$DataDir = 'ux-data',
  [string]$BackupDir = 'backups\ux',
  [string]$SecondCopy = '',
  [string]$Server = ''
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if ($Server) {
  # Remote server (e.g. a hosted copy): download the full export with the research key.
  $key = Read-Host 'Research key' -AsSecureString
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($key))
  New-Item -ItemType Directory -Force $BackupDir | Out-Null
  $out = Join-Path $BackupDir ("calibra-ux-export-{0}.json" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
  Invoke-WebRequest -Uri "$($Server.TrimEnd('/'))/api/export/all.json" -Headers @{ Authorization = "Bearer $plain" } -OutFile $out
  Write-Host "Saved $out"
} else {
  $env:DATA_DIR = $DataDir
  node scripts/backup.mjs $BackupDir
  if ($LASTEXITCODE) { throw 'Backup failed.' }
  $out = (Get-ChildItem $BackupDir -Directory | Sort-Object Name | Select-Object -Last 1).FullName
}
if ($SecondCopy) {
  New-Item -ItemType Directory -Force $SecondCopy | Out-Null
  Copy-Item $out -Destination $SecondCopy -Recurse -Force
  Write-Host "Second copy in $SecondCopy"
}
