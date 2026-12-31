$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$root=Join-Path $PWD ('build\pob-test-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $root | Out-Null
& $cc /nologo /target:exe /platform:x64 /codepage:65001 "/out:$root\PobTests.exe" /r:System.Net.Http.dll /r:System.Web.Extensions.dll desktop\PobClient.cs tests\PobTests.cs
if($LASTEXITCODE){throw 'Pob test compilation failed'}
& "$root\PobTests.exe"
if($LASTEXITCODE){throw 'Pob test failed'}
