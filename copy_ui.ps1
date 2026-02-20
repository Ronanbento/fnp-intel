$src = "c:\Users\Ronan\Desktop\app\API CONGRESSO\web\src\components\fnp-legislative-insight-main\fnp-legislative-insight-main\src\components\ui"
$dst = "c:\Users\Ronan\Desktop\app\API CONGRESSO\web\src\components\ui"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
$files = @('badge','button','progress','collapsible','tabs','avatar','input','separator','skeleton','sidebar','tooltip','sheet')
foreach ($f in $files) {
    Copy-Item (Join-Path $src "$f.tsx") $dst -Force
    Write-Host "OK: $f.tsx"
}
