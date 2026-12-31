param([switch]$Public)
$ErrorActionPreference = 'Stop'
$compiler = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$dist = Join-Path (Split-Path -Parent $PSScriptRoot) 'dist'
if ($Public) { $dist = Join-Path $dist 'public' }
$html = Join-Path $dist 'Снежная лига.html'
$exe = Join-Path $dist 'Снежная лига.exe'
$source = Join-Path $PSScriptRoot 'Launcher.cs'
$server = Join-Path $PSScriptRoot 'RoomServer.cs'
$lan = Join-Path $PSScriptRoot 'LanRoutes.cs'
$routes = Join-Path $PSScriptRoot 'LanRoutes.ps1'
$mobile = Join-Path $PSScriptRoot 'mobile.html'
$icon = Join-Path (Split-Path -Parent $PSScriptRoot) 'art\snow.ico'
foreach ($file in @($compiler, $source, $server, $lan, $routes, $mobile, $html, $icon)) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
        throw "File not found: $file"
    }
}
$packed = Join-Path $dist ([IO.Path]::GetRandomFileName())
$compilerArgs = @(
    '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001',
    '/reference:System.Windows.Forms.dll', '/reference:System.Web.Extensions.dll', '/reference:System.Management.dll',
    "/win32icon:$icon",
    "/resource:$packed,SnowLeague.GameHtml.gz",
    "/resource:$mobile,SnowLeague.Mobile",
    "/resource:$routes,SnowLeague.LanRoutes",
    "/out:$exe"
)
if ($Public) { $compilerArgs += '/define:PUBLIC_BUILD' }
$compilerArgs += $source
$compilerArgs += $server
$compilerArgs += $lan
$outputFile = [IO.File]::Open($packed, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
try {
    try {
        # An explicit marker lets the source build read this resource without executing the EXE.
        $marker = [Text.Encoding]::ASCII.GetBytes("SNOWLEAGUE-HTML-GZIP-1`n")
        $outputFile.Write($marker, 0, $marker.Length)
        $gzip = [IO.Compression.GZipStream]::new($outputFile, [IO.Compression.CompressionMode]::Compress)
        try {
            $inputFile = [IO.File]::OpenRead($html)
            try { $inputFile.CopyTo($gzip) } finally { $inputFile.Dispose() }
        } finally { $gzip.Dispose() }
    } finally { $outputFile.Dispose() }
    & $compiler @compilerArgs
    if ($LASTEXITCODE -ne 0) { throw "Build failed, csc.exe exit code $LASTEXITCODE" }
} finally { Remove-Item -LiteralPath $packed }
Get-Item -LiteralPath $exe
