$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$root=Join-Path $PWD ('build\asset-test-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $root | Out-Null
& $cc /nologo /target:exe /platform:x64 /codepage:65001 "/out:$root\LocalAssetsTests.exe" /r:System.Net.Http.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll desktop\UpdatePackage.cs desktop\LocalAssets.cs tests\LocalAssetsTests.cs build\Version.cs
if($LASTEXITCODE){throw 'Asset test compilation failed'}
& "$root\LocalAssetsTests.exe" "$PWD\web" "$root\web"
if($LASTEXITCODE){throw 'Asset test failed'}
