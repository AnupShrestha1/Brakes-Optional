# Builds the CrazyGames upload: dist/crazygames/ (index.html at the root, Three.js bundled in)
# and dist/brakes-optional-crazygames.zip. Run from the project root:
#   powershell -ExecutionPolicy Bypass -File tools/package-crazygames.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'dist/crazygames'
$zip = Join-Path $root 'dist/brakes-optional-crazygames.zip'
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force (Join-Path $out 'src'), (Join-Path $out 'vendor') | Out-Null

Copy-Item (Join-Path $root 'index.html'), (Join-Path $root 'style.css') $out
Copy-Item (Join-Path $root 'vendor/three.module.min.js'), (Join-Path $root 'vendor/three.LICENSE') (Join-Path $out 'vendor')

Copy-Item (Join-Path $root 'src/*.js') (Join-Path $out 'src')

# stamp every file address with a build version, so a browser that still holds an older build (or the
# old game, which used the same file names) can never mix stale files into this one
$v = (Get-Date).ToUniversalTime().ToString('yyMMddHHmmss')
$utf8 = New-Object System.Text.UTF8Encoding($false)
$html = Join-Path $out 'index.html'
$t = [IO.File]::ReadAllText($html, $utf8)
$t = $t.Replace('href="style.css"', "href=`"style.css?v=$v`"").Replace('src="src/main.js"', "src=`"src/main.js?v=$v`"")
[IO.File]::WriteAllText($html, $t, $utf8)
Get-ChildItem (Join-Path $out 'src') -Filter *.js | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName, $utf8)
  $t = [regex]::Replace($t, "(from\s+|import\()'(\.{1,2}/[^']+?\.js)'", "`$1'`$2?v=$v'")
  [IO.File]::WriteAllText($_.FullName, $t, $utf8)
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