# Sets up the hub on this PC. Safe to run again: it only adds what is missing.
# -CheckOnly reports without changing anything.
param([switch]$CheckOnly)

$hub = $PSScriptRoot
$script:problems = @()
function Write-Ok($t) { Write-Host "  OK    $t" -ForegroundColor Green }
function Write-Todo($t) { Write-Host "  TODO  $t" -ForegroundColor Yellow; $script:problems += $t }
function Update-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + $env:Path
}
function Test-Tool($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }

Write-Host "`nProject manager setup`n$hub`n"

Write-Host '1. Tools'
foreach ($t in @(
  @{ cmd = 'git'; id = 'Git.Git'; name = 'Git' },
  @{ cmd = 'node'; id = 'OpenJS.NodeJS.LTS'; name = 'Node.js' }
)) {
  if (-not (Test-Tool $t.cmd) -and -not $CheckOnly -and (Test-Tool 'winget')) {
    $a = Read-Host "  $($t.name) is missing. Install it with winget? (y/n)"
    if ($a -eq 'y') { winget install --id $t.id -e --source winget; Update-Path }
  }
  if (Test-Tool $t.cmd) { Write-Ok $t.name } else { Write-Todo "Install $($t.name), then run setup again" }
}
if ((Test-Tool 'node') -and ([int]((node -p 'process.versions.node.split(`.`)[0]')) -lt 22)) { Write-Todo 'Update Node.js to version 22 or newer' }
if (-not (Test-Tool 'git') -or -not (Test-Tool 'node')) { Write-Host "`nInstall the tools above first."; exit 1 }

Write-Host '2. Git name for commits'
$name = git -C $hub config user.name
$mail = git -C $hub config user.email
if ((-not $name -or -not $mail) -and -not $CheckOnly -and (Test-Path -LiteralPath (Join-Path $hub '.git'))) {
  $name = Read-Host '  Name to show on commits'
  $mail = Read-Host '  Email to show on commits (your GitHub no-reply address keeps it private)'
  if ($name -and $mail) { git -C $hub config user.name $name; git -C $hub config user.email $mail }
}
if ($name -and $mail) { Write-Ok $name } else { Write-Todo 'Set a git name and email' }

Write-Host '3. Username'
if (-not (git -C $hub config hub.user) -and -not $CheckOnly -and $name) {
  $u = Read-Host "  Your username. Use the same one on all your PCs (Enter for $name)"
  if (-not $u) { $u = $name }
  git -C $hub config hub.user $u
}
$mine = $null
if ((git -C $hub config hub.user) -or $name) { $mine = node (Join-Path $hub 'scripts\project.mjs') me | ConvertFrom-Json }
if ($mine) { Write-Ok $mine.user } else { Write-Todo 'Choose a username' }

Write-Host '4. Apps'
$projects = @(if ($mine) { $mine.projects })
if ($projects.Count -eq 0) { Write-Ok 'none yet' }
$web = $null
foreach ($p in $projects) {
  $dir = if ($p.path.StartsWith('~/')) { Join-Path $HOME $p.path.Substring(2) } elseif ([IO.Path]::IsPathRooted($p.path)) { $p.path } else { Join-Path $hub $p.path }
  if (-not (Test-Path -LiteralPath $dir)) {
    if (-not $p.remote) { Write-Todo "$($p.id): not on this PC and has no online copy. Push it from the old PC first"; continue }
    if ($CheckOnly) { Write-Todo "$($p.id): will be downloaded from $($p.remote)"; continue }
    git clone -- $p.remote $dir
    if ($LASTEXITCODE -ne 0) { Write-Todo "$($p.id): download failed. Check your GitHub sign-in"; continue }
    if ($name -and $mail) { git -C $dir config user.name $name; git -C $dir config user.email $mail }
  }
  if (Test-Path -LiteralPath (Join-Path $dir 'package-lock.json')) {
    if (-not (Test-Path -LiteralPath (Join-Path $dir 'node_modules\.package-lock.json'))) {
      if ($CheckOnly) { Write-Todo "$($p.id): packages need installing"; continue }
      Push-Location -LiteralPath $dir; npm.cmd ci --no-fund --no-audit; $failed = $LASTEXITCODE -ne 0; Pop-Location
      if ($failed) { Write-Todo "$($p.id): package install failed"; continue }
    }
    if (Test-Path -LiteralPath (Join-Path $dir 'node_modules\@playwright\test')) { $web = $dir }
  }
  Write-Ok $p.id
}

Write-Host '5. Test browser'
if (-not $web) { Write-Ok 'not needed yet' }
elseif ($CheckOnly) { Write-Ok 'skipped in check mode' }
else {
  Push-Location -LiteralPath $web; npx.cmd playwright install chromium; $failed = $LASTEXITCODE -ne 0; Pop-Location
  if ($failed) { Write-Todo 'The test browser did not install' } else { Write-Ok 'Chromium for Playwright' }
}

Write-Host '6. Board'
if ($mine.board) { Write-Ok $mine.board.url } else { Write-Ok 'Claude makes your own private board the first time you type /work' }

if ($script:problems.Count) {
  Write-Host "`nAlmost there. Still to do:" -ForegroundColor Yellow
  $script:problems | ForEach-Object { Write-Host "  - $_" }
  exit 1
}
Write-Host "`nReady." -ForegroundColor Green
Write-Host 'Open this folder in the Claude app (Code tab), signed in to your Claude account, and type /work'
