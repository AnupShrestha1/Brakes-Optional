# Deploys the game to Vercel (project "brakes-optional", https://brakes-optional.vercel.app).
# Builds the same files as the CrazyGames upload, copies them to dist/vercel/brakes-optional/ (keeping the
# .vercel link folder there, so it always deploys to the same project) and deploys to production.
# Needs the Vercel CLI login (npx vercel login, once). Run from the project root:
#   powershell -ExecutionPolicy Bypass -File tools/deploy-vercel.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
# never put a module that doesn't parse live (plain `node --check file.js` lets broken ES modules through)
foreach ($f in Get-ChildItem (Join-Path $root 'src/*.js')) {
  cmd /c "node --input-type=module --check < `"$($f.FullName)`""
  if ($LASTEXITCODE -ne 0) { Write-Output "Not deployed: $($f.Name) has a syntax error"; exit 1 }
}
& (Join-Path $PSScriptRoot 'package-crazygames.ps1')

$site = Join-Path $root 'dist/vercel/brakes-optional'
New-Item -ItemType Directory -Force $site | Out-Null
Get-ChildItem $site -Force | Where-Object { $_.Name -ne '.vercel' } | Remove-Item -Recurse -Force
Copy-Item -Recurse (Join-Path $root 'dist/crazygames/*') $site
Copy-Item (Join-Path $root 'share.jpg') $site   # the picture shown with a shared link

# the CLI writes progress to stderr, which Windows PowerShell would treat as a failure: judge by the exit code
$ErrorActionPreference = 'Continue'
Push-Location $site
try { npx --yes vercel@latest deploy --prod --yes 2>&1 | ForEach-Object { "$_" } } finally { Pop-Location }
if ($LASTEXITCODE -ne 0) { Write-Error "Vercel deploy failed (exit $LASTEXITCODE)"; exit 1 }
Write-Output 'Live: https://brakes-optional.vercel.app'
