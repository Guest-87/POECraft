param([switch]$Refresh)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$version='1.0.4402.50'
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
if ($Refresh -or !(Select-String -Quiet -Path web/data.js -SimpleMatch globalThis.EQUIPMENT)) {
    if ($Refresh) { python scripts/fetch-equipment.py --refresh } else { python scripts/fetch-equipment.py }
    if ($LASTEXITCODE) { throw 'Equipment download failed' }
    python scripts/generate-equipment.py
    if ($LASTEXITCODE) { throw 'Equipment data generation failed' }
}
if ($Refresh -or !(Test-Path web/artwork.js)) {
    python scripts/generate-artwork.py
    if ($LASTEXITCODE) { throw 'Artwork reference generation failed' }
}
if ($Refresh -or !(Test-Path web/currency-info.js)) {
    python scripts/generate-currency-info.py
    if ($LASTEXITCODE) { throw 'Currency description generation failed' }
}
node scripts/cache-artwork.js
if ($LASTEXITCODE) { throw 'Artwork cache incomplete' }
python scripts/cache-fonts.py
if ($LASTEXITCODE) { throw 'Font cache incomplete' }
Copy-Item web/* "$out\web" -Recurse -Force
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$out\POECraft.exe" "/r:$out\Microsoft.Web.WebView2.Core.dll" "/r:$out\Microsoft.Web.WebView2.WinForms.dll" /r:System.Net.Http.dll desktop\Program.cs
if ($LASTEXITCODE){throw 'Compilation failed'}
$bundle=@("$out\POECraft.exe","$out\web","$out\WebView2Loader.dll","$out\Microsoft.Web.WebView2.Core.dll","$out\Microsoft.Web.WebView2.WinForms.dll")
Set-Content build/output.txt $out
Compress-Archive -Path $bundle -DestinationPath build\POECraft-win-x64.zip -Force
