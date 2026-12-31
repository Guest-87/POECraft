param([switch]$Refresh, [switch]$PublicOnly)
if ($Refresh -and $PublicOnly) { throw "Public packaging requires a verified release seed" }
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$version='1.0.4402.50'
$appVersion=(Get-Content VERSION -Raw).Trim()
if($appVersion -notmatch '^\d+\.\d+\.\d+$'){throw 'Invalid application version'}
node -e "require('./web/release-notes.js'); const v=process.argv[1]; if(!globalThis.RELEASE_NOTES[v]?.length) process.exit(1)" $appVersion
if($LASTEXITCODE){throw 'Missing Traditional Chinese release notes for current VERSION'}
New-Item -ItemType Directory -Force build | Out-Null
Set-Content -Encoding utf8NoBOM build/Version.cs ('[assembly: System.Reflection.AssemblyVersion("'+$appVersion+'.0")]')
$out='build\POECraft'
if(Get-Process POECraft -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq "$PSScriptRoot\$out\POECraft.exe" }){
    $out='build\POECraft-next'
}
New-Item -Force -ItemType Directory "$out\web" | Out-Null
if (!(Test-Path build/sdk.zip)) {
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile build/sdk.zip -UseBasicParsing
}
if ((Get-FileHash build/sdk.zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'){throw 'Invalid SDK'}
Expand-Archive build/sdk.zip build/sdk -Force
foreach ($dll in 'Core','WinForms') { Copy-Item "build/sdk/lib/net462/Microsoft.Web.WebView2.$dll.dll" $out }
Copy-Item build/sdk/build/native/x64/WebView2Loader.dll $out
if ($Refresh -or !(Test-Path web/data.js) -or !(Select-String -Quiet -Path web/data.js -SimpleMatch globalThis.ABYSS)) {
    if ((pob2 lang | Out-String) -notmatch 'zh-TW') { throw '請先執行 pob2 lang zh-TW' }
    $pools=@{}
    $bones=@{}
    foreach ($base in 'Iron Greaves','Rawhide Boots','Straw Sandals','Mail Sabatons','Padded Leggings','Frayed Shoes') {
        $r=pob2 craft odds --base $base --ilvl 100 --realm tw --outcomes --json | ConvertFrom-Json
        if (!$r.ok -or $r.patch -ne '1.0.0' -or [math]::Abs($r.probabilitySum-1) -gt .0001){throw "請核對詞綴資料 $base"}
        $rib=pob2 craft odds --base $base --ilvl 100 --lever 'Preserved Rib' --outcomes --realm tw --json | ConvertFrom-Json
        if (!$rib.ok -or $rib.patch -ne $r.patch -or $rib.baseSlug -ne $r.baseSlug) {throw "請核對褻瀆資料 $base"}
        $bones[$r.baseSlug]=@($rib.outcomes | Where-Object sourcePool -eq desecrated | ForEach-Object {
            @{id=$_.familyId; name=$_.name; side=$_.slot; tiers=@($_.tiers | Select-Object displayTier,ilvlReq,valueRange,weight,statText)}
        })
        if (!$bones[$r.baseSlug].Count){throw "缺少褻瀆詞綴 $base"}
        $pools[$r.baseSlug]=@($r.outcomes | ForEach-Object {
            @{id=$_.familyId; name=$_.name; side=$_.slot; tiers=@($_.tiers | Select-Object displayTier,ilvlReq,valueRange,weight,statText)}
        })
    }
    if($pools.Count -ne 6){throw 'Missing pools'}
    $json=ConvertTo-Json $pools -Depth 12 -Compress
    $abyss=ConvertTo-Json $bones -Depth 12 -Compress
    Set-Content web/data.js "globalThis.POOLS=$json;globalThis.ABYSS=$abyss" -Encoding UTF8
}
if ($Refresh -or !(Select-String -Quiet -Path web/data.js -SimpleMatch globalThis.EQUIPMENT) -or !(Select-String -Quiet -Path web/data.js -SimpleMatch Grasping_Mail) -or !(Select-String -Quiet -Path web/data.js -SimpleMatch englishTemplate) -or !(Select-String -Quiet -Path web/data.js -SimpleMatch corruptions) -or !(Select-String -Quiet -Path web/data.js -SimpleMatch '"tags":') -or !(Select-String -Quiet -Path web/data.js -SimpleMatch '"liquids":') -or !(Select-String -Quiet -Path web/data.js -SimpleMatch Waystones_top_tier)) {
    if ($Refresh) { python scripts/fetch-equipment.py --refresh } else { python scripts/fetch-equipment.py }
    if ($LASTEXITCODE) { throw 'Equipment download failed' }
    if ($Refresh) { python scripts/generate-equipment.py --refresh-english } else { python scripts/generate-equipment.py }
    if ($LASTEXITCODE) { throw 'Equipment data generation failed' }
}
if (!(Select-String -Quiet -Path web/data.js -SimpleMatch 'weightModel')) {
    python scripts/generate-weights.py
    if ($LASTEXITCODE) { throw 'Community weight calibration failed' }
}
if ($Refresh -or !(Test-Path web/socketables.js)) {
    python scripts/generate-socketables.py
    if ($LASTEXITCODE) { throw 'Socket data generation failed' }
}
if ($Refresh -or !(Test-Path web/artwork.js)) {
    python scripts/generate-artwork.py
    if ($LASTEXITCODE) { throw 'Artwork reference generation failed' }
}
if ($Refresh -or !(Test-Path web/instills.js)) {
    if ($Refresh) { python scripts/generate-instills.py --refresh } else { python scripts/generate-instills.py }
    if ($LASTEXITCODE) { throw 'Instilling recipe generation failed' }
}
if ($Refresh -or !(Test-Path web/uniques.js)) {
    if ($Refresh) { python scripts/generate-uniques.py --refresh } else { python scripts/generate-uniques.py }
    if ($LASTEXITCODE) { throw 'Unique modifier generation failed' }
}
if ($Refresh -or !(Test-Path web/implicits.js)) {
    if ($Refresh) { python scripts/generate-implicits.py --refresh } else { python scripts/generate-implicits.py }
    if ($LASTEXITCODE) { throw 'Implicit modifier generation failed' }
}
if ($Refresh -or !(Test-Path web/mod-extra.js)) {
    if ($Refresh) { python scripts/generate-mod-extra.py --refresh } else { python scripts/generate-mod-extra.py }
    if ($LASTEXITCODE) { throw 'Lookup modifier generation failed' }
}
if ($Refresh -or !(Test-Path web/currency-info.js)) {
    python scripts/generate-currency-info.py
    if ($LASTEXITCODE) { throw 'Currency description generation failed' }
}
if ($PublicOnly) {
    foreach ($required in 'web/artwork-cache/index.js','web/fonts-cache/NotoSansTC.ttf','web/fonts-cache/NotoSansTC-OFL.txt') {
        if (!(Test-Path $required -PathType Leaf)) { throw "Missing public release asset $required" }
    }
} else {
    node scripts/cache-artwork.js
    if ($LASTEXITCODE) { throw 'Artwork cache incomplete' }
    python scripts/cache-fonts.py
    if ($LASTEXITCODE) { throw 'Font cache incomplete' }
}
Copy-Item web/* "$out\web" -Recurse -Force
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$icon="/win32icon:$PSScriptRoot\assets\poecraft.ico"
& $compiler $icon /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$out\POECraft.exe" "/r:$out\Microsoft.Web.WebView2.Core.dll" "/r:$out\Microsoft.Web.WebView2.WinForms.dll" /r:System.Net.Http.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:Microsoft.CSharp.dll desktop\InstallerMaintenance.cs desktop\Program.cs desktop\ImportHotkey.cs desktop\HotkeyDialog.cs desktop\UpdatePackage.cs desktop\LocalAssets.cs desktop\MarketClient.cs desktop\PobClient.cs build\Version.cs
if ($LASTEXITCODE){throw 'Compilation failed'}
& $compiler $icon /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$out\POECraft.Update.exe" /r:System.Net.Http.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:Microsoft.CSharp.dll desktop\UpdateHost.cs desktop\UpdatePackage.cs desktop\InstallerMaintenance.cs build\Version.cs
if($LASTEXITCODE){throw 'Updater compilation failed'}
$bundle=@("$out\POECraft.exe","$out\POECraft.Update.exe","$out\web","$out\WebView2Loader.dll","$out\Microsoft.Web.WebView2.Core.dll","$out\Microsoft.Web.WebView2.WinForms.dll")
Set-Content build/output.txt $out
Compress-Archive -Path $bundle -DestinationPath build\POECraft-win-x64.zip -Force
# Public release excludes the separately licensed local game artwork and Fontin downloads.
$release=Join-Path $PWD 'build\release'
$stage=Join-Path $release ('package-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force "$stage\web\artwork-cache","$stage\web\fonts-cache" | Out-Null
foreach($file in $bundle | Where-Object { $_ -notlike '*\web' }){Copy-Item -LiteralPath $file -Destination $stage}
Get-ChildItem "$out\web" -File | Copy-Item -Destination "$stage\web"
Copy-Item "$out\web\artwork-cache\index.js" "$stage\web\artwork-cache"
Copy-Item "$out\web\fonts-cache\NotoSansTC.ttf","$out\web\fonts-cache\NotoSansTC-OFL.txt" "$stage\web\fonts-cache"
Compress-Archive -Path "$stage\*" -DestinationPath "$release\POECraft-win-x64.zip" -Force
$releaseZip=Get-Item "$release\POECraft-win-x64.zip"
$manifest=@{
    tag_name="v$appVersion"; draft=$false; prerelease=$false
    assets=@(@{
        name=$releaseZip.Name
        browser_download_url="https://github.com/Guest-87/POECraft/releases/download/v$appVersion/$($releaseZip.Name)"
        size=$releaseZip.Length
        digest='sha256:'+ (Get-FileHash -LiteralPath $releaseZip.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    })
}
$manifest | ConvertTo-Json -Depth 6 | Set-Content "$release\POECraft-update.json" -Encoding utf8NoBOM
$uninstaller=Join-Path $stage 'POECraft.Uninstall.exe'
& $compiler $icon /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/win32manifest:$PSScriptRoot\desktop\setup.manifest" "/out:$uninstaller" /r:Microsoft.CSharp.dll /r:System.Net.Http.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll desktop\Uninstall.cs desktop\InstallerMaintenance.cs desktop\UpdatePackage.cs build\Version.cs
if($LASTEXITCODE){throw 'Uninstaller compilation failed'}
$setup=Join-Path $release 'POECraft-Setup-x64.exe'
& $compiler $icon /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/win32manifest:$PSScriptRoot\desktop\setup.manifest" "/out:$setup" "/resource:$release\POECraft-win-x64.zip,POECraft.package" "/resource:$uninstaller,POECraft.uninstaller" /r:Microsoft.CSharp.dll /r:System.Net.Http.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll desktop\Setup.cs desktop\SetupPackage.cs desktop\InstallerMaintenance.cs desktop\UpdatePackage.cs build\Version.cs
if($LASTEXITCODE){throw 'Installer compilation failed'}
Write-Output "Release v$appVersion : $release\POECraft-win-x64.zip"
Write-Output "Windows installer : $setup"
