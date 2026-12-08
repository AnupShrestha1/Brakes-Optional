# Builds the CrazyGames upload: dist/crazygames/ (index.html at the root, Three.js bundled in)
# and dist/brakes-optional-crazygames.zip. Run from the project root:
#   powershell -ExecutionPolicy Bypass -File tools/package-crazygames.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'dist/crazygames'
$zip = Join-Path $root 'dist/brakes-optional-crazygames.zip'
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force (Join-Path $out 'src'), (Join-Path $out 'vendor') | Out-Null

Copy-Item (Join-Path $root 'game/index.html'), (Join-Path $root 'game/style.css') $out
Copy-Item (Join-Path $root 'vendor/three.module.min.js'), (Join-Path $root 'vendor/three.LICENSE') (Join-Path $out 'vendor')

# the game imports Three.js from the repo's shared vendor folder; in the upload it sits next to src/
$utf8 = New-Object Text.UTF8Encoding $false
Get-ChildItem (Join-Path $root 'game/src') -Filter *.js | ForEach-Object {
  $js = [IO.File]::ReadAllText($_.FullName).Replace("'../../vendor/", "'../vendor/")
  [IO.File]::WriteAllText((Join-Path $out "src/$($_.Name)"), $js, $utf8)
}

# zip by hand: Compress-Archive in Windows PowerShell writes backslashes into entry names,
# which unpack wrongly on Linux servers
if (Test-Path $zip) { Remove-Item -Force $zip }
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$base = (Resolve-Path $out).Path.TrimEnd('\') + '\'
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  Get-ChildItem $out -Recurse -File | ForEach-Object {
    $name = $_.FullName.Substring($base.Length).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $name, 'Optimal') | Out-Null
  }
} finally { $archive.Dispose() }
$files = (Get-ChildItem $out -Recurse -File).Count
$kb = [math]::Round((Get-Item $zip).Length / 1KB)
Write-Output "Built $zip ($files files, $kb KB)"