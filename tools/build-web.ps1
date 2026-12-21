# Builds dist/artifact/: the copy of the game hosted as a Claude artifact (the shareable web version).
# Same files as the game, with Three.js loaded from jsDelivr (byte-identical to vendor/three.module.min.js, r169)
# because the artifact host only admits scripts from a few CDNs, and without the CrazyGames SDK tag.
# Run from the project root:
#   powershell -ExecutionPolicy Bypass -File tools/build-web.ps1
# then ask Claude to update the "Brakes Optional" artifact from dist/artifact/.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'dist/artifact'
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force (Join-Path $out 'src') | Out-Null
Copy-Item (Join-Path $root 'style.css') $out
$cdn = 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js'
Get-ChildItem (Join-Path $root 'src/*.js') | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName).Replace("'../vendor/three.module.min.js'", "'$cdn'")
  [IO.File]::WriteAllText((Join-Path $out "src/$($_.Name)"), $t)
}
$html = [IO.File]::ReadAllText((Join-Path $root 'index.html')) -replace '<script defer src="https://sdk\.crazygames\.com/[^"]*"></script>\r?\n?', ''
[IO.File]::WriteAllText((Join-Path $out 'index.html'), $html)
Write-Output "Built $out ($((Get-ChildItem $out -Recurse -File).Count) files)"
