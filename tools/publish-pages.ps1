# Publishes the game to GitHub Pages: builds dist/crazygames/ (same files as the CrazyGames upload)
# and force-pushes it as the only commit on the gh-pages branch. Run from the project root:
#   powershell -ExecutionPolicy Bypass -File tools/publish-pages.ps1
# The site: https://anupshrestha1.com.np/Brakes-Optional/ (GitHub Pages, gh-pages branch)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'package-crazygames.ps1')

$site = Join-Path ([IO.Path]::GetTempPath()) 'brakes-optional-pages'
if (Test-Path $site) { Remove-Item -Recurse -Force $site }
Copy-Item -Recurse (Join-Path $root 'dist/crazygames') $site
New-Item -ItemType File (Join-Path $site '.nojekyll') | Out-Null

$name = git -C $root config user.name
$email = git -C $root config user.email
$remote = git -C $root remote get-url origin
git -C $site init -q -b gh-pages
git -C $site add -A
git -C $site -c "user.name=$name" -c "user.email=$email" commit -q -m "Publish the game to GitHub Pages"
git -C $site push -q -f $remote gh-pages
Remove-Item -Recurse -Force $site
Write-Output 'Published: https://anupshrestha1.com.np/Brakes-Optional/ (live within a minute or two)'
