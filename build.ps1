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
if ($Refresh -or !(Test-Path web/data.js) -or !(Select-String -Quiet -Path web/data.js -SimpleMatch globalThis.CRAFT_BASES)) {
    $pob=Get-Command pob2 -ErrorAction SilentlyContinue
    $pobExe=if($pob){$pob.Source}else{Join-Path $PSScriptRoot 'build/pob2-bin/pob2.exe'}
    if (!(Test-Path $pobExe)){throw '請安裝 pob2 0.3.0 並設定 zh-TW'}
    if ((& $pobExe lang | Out-String) -notmatch 'zh-TW') { throw '請先執行 pob2 lang zh-TW' }
    node scripts/generate-data.js $pobExe
    if ($LASTEXITCODE){throw '詞池資料產生失敗'}
}
Copy-Item web/* "$out\web" -Force
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$out\POECraft.exe" "/r:$out\Microsoft.Web.WebView2.Core.dll" "/r:$out\Microsoft.Web.WebView2.WinForms.dll" /r:System.Net.Http.dll desktop\Program.cs
if ($LASTEXITCODE){throw 'Compilation failed'}
$bundle=@("$out\POECraft.exe","$out\web","$out\WebView2Loader.dll","$out\Microsoft.Web.WebView2.Core.dll","$out\Microsoft.Web.WebView2.WinForms.dll")
Set-Content build/output.txt $out
Compress-Archive -Path $bundle -DestinationPath build\POECraft-win-x64.zip -Force
