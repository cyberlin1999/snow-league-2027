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
$compilerArgs = @(
    '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001',
    '/reference:System.Windows.Forms.dll', '/reference:System.Web.Extensions.dll', '/reference:System.Management.dll',
    "/win32icon:$icon",
    "/resource:$html,SnowLeague.GameHtml",
    "/resource:$mobile,SnowLeague.Mobile",
    "/resource:$routes,SnowLeague.LanRoutes",
    "/out:$exe"
)
if ($Public) { $compilerArgs += '/define:PUBLIC_BUILD' }
$compilerArgs += $source
$compilerArgs += $server
$compilerArgs += $lan
& $compiler @compilerArgs
if ($LASTEXITCODE -ne 0) { throw "Build failed, csc.exe exit code $LASTEXITCODE" }
Get-Item -LiteralPath $exe
