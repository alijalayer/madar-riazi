param(
    [string]$KeystorePath = "$PSScriptRoot\debug.keystore",
    [string]$KeyAlias = "androiddebugkey",
    [string]$KeyPass = "android",
    [string]$BuildToolsVersion = "34.0.0",
    [string]$PlatformVersion = "android-34"
)

$ErrorActionPreference = 'Stop'
$proj = $PSScriptRoot
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$bt = "$sdk\build-tools\$BuildToolsVersion"
$aj = "$sdk\platforms\$PlatformVersion\android.jar"
$build = "$proj\build_out"

if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Force -Path "$build\res", "$build\gen", "$build\obj", "$build\dex" | Out-Null

$resFiles = Get-ChildItem -Recurse -File "$proj\res" | ForEach-Object { $_.FullName }
& "$bt\aapt2.exe" compile -o "$build\res" $resFiles
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

$compiledRes = Get-ChildItem -File "$build\res" | ForEach-Object { $_.FullName }
& "$bt\aapt2.exe" link -o "$build\unsigned.apk" -I $aj --manifest "$proj\AndroidManifest.xml" -A "$proj\assets" --java "$build\gen" --min-sdk-version 21 --target-sdk-version 35 $compiledRes
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

$javaFiles = @(Get-ChildItem -Recurse -File "$proj\src", "$build\gen" -Filter *.java | ForEach-Object { $_.FullName })
& javac --release 8 -encoding UTF-8 -classpath $aj -d "$build\obj" $javaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

& jar cf "$build\classes.jar" -C "$build\obj" .
if ($LASTEXITCODE -ne 0) { throw "jar failed" }

& "$bt\d8.bat" --min-api 21 --lib $aj --output "$build\dex" "$build\classes.jar"
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

# Normalize Windows '\' separators in ZIP entries to '/' for Linux/Android AssetManager
$py = @"
import zipfile
with zipfile.ZipFile(r"$build\unsigned.apk", "r") as zin, zipfile.ZipFile(r"$build\with_dex.apk", "w") as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        info = zipfile.ZipInfo(item.filename.replace("\\\\", "/"), date_time=item.date_time)
        info.compress_type = item.compress_type
        info.external_attr = item.external_attr
        zout.writestr(info, data)
    zout.write(r"$build\dex\classes.dex", "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
"@
$py | python -
if ($LASTEXITCODE -ne 0) { throw "APK repack failed" }

& "$bt\zipalign.exe" -f -p 4 "$build\with_dex.apk" "$build\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

New-Item -ItemType Directory -Force -Path "$proj\dist" | Out-Null
if (-not (Test-Path $KeystorePath)) {
    keytool -genkeypair -v -keystore $KeystorePath -alias $KeyAlias -keyalg RSA -keysize 2048 -validity 10000 -storepass $KeyPass -keypass $KeyPass -dname "CN=MadarRiazi, O=Portfolio, C=IR" | Out-Null
}

& "$bt\apksigner.bat" sign --ks $KeystorePath --ks-key-alias $KeyAlias --ks-pass "pass:$KeyPass" --key-pass "pass:$KeyPass" --out "$proj\dist\riaziamoz.apk" "$build\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

& "$bt\apksigner.bat" verify --print-certs "$proj\dist\riaziamoz.apk"
Write-Host "APK built cleanly: $proj\dist\riaziamoz.apk"
