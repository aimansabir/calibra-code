# Starts the follow-up usability study server on this laptop, separate from the
# original study: its own data folder (ux-data), its own port (3100), STUDY_MODE=ux
# (refuses original-study registrations), and a research key kept in .env.ux
# (gitignored). Takes a checksummed backup every 10 minutes while it runs.
#
#   powershell -ExecutionPolicy Bypass -File scripts\ux-start.ps1            # local / same Wi-Fi
#   powershell -ExecutionPolicy Bypass -File scripts\ux-start.ps1 -Tunnel    # + public HTTPS link (cloudflared)
#   ... -SecondCopy "C:\Users\<you>\OneDrive\calibra-ux-backups"            # also copy each backup there
param(
  [int]$Port = 3100,
  [string]$DataDir = 'ux-data',
  [string]$BackupDir = 'backups\ux',
  [string]$SecondCopy = '',
  [int]$BackupMinutes = 10,
  [switch]$Tunnel,
  [switch]$Build
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

# Research key: generated once, stored only in .env.ux on this machine.
$envFile = '.env.ux'
if (-not (Test-Path $envFile)) {
  $key = node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
  "RESEARCH_KEY=$key" | Out-File -Encoding ascii $envFile
  Write-Host "Created $envFile with a new research key (keep it private, never commit it)."
}
$key = ((Get-Content $envFile | Where-Object { $_ -match '^RESEARCH_KEY=' }) -replace '^RESEARCH_KEY=', '').Trim()
if ($key.Length -lt 16) { throw "RESEARCH_KEY in $envFile must be at least 16 characters." }

if ($Build -or -not (Test-Path 'dist\index.html')) { npm run build; if ($LASTEXITCODE) { throw 'Build failed.' } }

$env:NODE_ENV = 'production'
$env:PORT = "$Port"
$env:DATA_DIR = $DataDir
$env:STATIC_DIR = 'dist'
$env:STUDY_MODE = 'ux'
$env:RESEARCH_KEY = $key

# Periodic backups (append-only files, so copying while running is safe).
$root = (Get-Location).Path
$backupJob = Start-Job -ArgumentList $root, $DataDir, $BackupDir, $SecondCopy, $BackupMinutes -ScriptBlock {
  param($root, $dataDir, $backupDir, $second, $minutes)
  Set-Location $root
  $env:DATA_DIR = $dataDir
  while ($true) {
    Start-Sleep -Seconds ($minutes * 60)
    if (Test-Path (Join-Path $dataDir 'participants.jsonl')) {
      node scripts/backup.mjs $backupDir | Out-Null
      if ($second) {
        $latest = Get-ChildItem $backupDir -Directory | Sort-Object Name | Select-Object -Last 1
        if ($latest) { Copy-Item $latest.FullName -Destination $second -Recurse -Force }
      }
    }
  }
}

$ips = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' }).IPAddress
Write-Host ''
Write-Host '=== CALIBRA CODE follow-up study ===' -ForegroundColor Magenta
Write-Host "Participant link (this laptop):   http://localhost:$Port/"
foreach ($ip in $ips) { Write-Host "Participant link (same network):  http://${ip}:$Port/   (allow Node.js through the Windows firewall if asked)" }
Write-Host "Researcher dashboard:             http://localhost:$Port/researcher   (paste the key from $envFile; never put it in a URL)"
Write-Host "Data folder: $DataDir   Backups every $BackupMinutes min -> $BackupDir$(if ($SecondCopy) { " and $SecondCopy" })"
Write-Host 'Keep this window open and the laptop awake (plugged in, sleep off) while anyone is taking part.'

$tunnelProc = $null
if ($Tunnel) {
  $cf = Get-Command cloudflared -ErrorAction SilentlyContinue
  if (-not $cf) {
    Write-Warning 'cloudflared is not installed. Install it with:  winget install --id Cloudflare.cloudflared   then run this script again with -Tunnel.'
  } else {
    $log = Join-Path $env:TEMP 'calibra-ux-tunnel.log'
    # IPv4 + HTTP/2: on some networks the default QUIC/IPv6 edge connection drops intermittently.
    $tunnelProc = Start-Process cloudflared -ArgumentList @('tunnel', '--no-autoupdate', '--edge-ip-version', '4', '--protocol', 'http2', '--url', "http://localhost:$Port") -RedirectStandardError $log -PassThru -WindowStyle Hidden
    Write-Host 'Starting a public HTTPS tunnel...'
    for ($i = 0; $i -lt 30; $i++) {
      Start-Sleep -Seconds 1
      $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($m) { Write-Host "PUBLIC participant link: $($m.Matches[0].Value)/" -ForegroundColor Green; break }
    }
    Write-Host 'Open the public link yourself in a private window and check it loads BEFORE sending it. The link changes every time the tunnel restarts.'
  }
}
Write-Host ''

try {
  node --import tsx server/index.ts
} finally {
  Stop-Job $backupJob -ErrorAction SilentlyContinue; Remove-Job $backupJob -Force -ErrorAction SilentlyContinue
  if ($tunnelProc -and -not $tunnelProc.HasExited) { Stop-Process -Id $tunnelProc.Id -Force }
  # One last backup on the way out.
  if (Test-Path (Join-Path $DataDir 'participants.jsonl')) { $env:DATA_DIR = $DataDir; node scripts/backup.mjs $BackupDir }
}
