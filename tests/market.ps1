$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$root=Join-Path $PWD ('build\market-test-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $root | Out-Null
& $cc /nologo /target:exe /platform:x64 /codepage:65001 "/out:$root\MarketTests.exe" /r:System.Net.Http.dll /r:System.Web.Extensions.dll desktop\MarketClient.cs tests\MarketTests.cs
if($LASTEXITCODE){throw 'Market test compilation failed'}
& "$root\MarketTests.exe"
if($LASTEXITCODE){throw 'Market test failed'}
