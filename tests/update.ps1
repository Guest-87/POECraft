$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$root=Join-Path $PWD ('build\update-test-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $root | Out-Null
& $cc /nologo /target:exe /platform:x64 /codepage:65001 "/out:$root\UpdateTests.exe" /r:System.Net.Http.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll desktop\UpdatePackage.cs tests\UpdateTests.cs build\Version.cs
if($LASTEXITCODE){throw 'Update test compilation failed'}
& "$root\UpdateTests.exe" $root "$PWD\build\release\POECraft-win-x64.zip"
if($LASTEXITCODE){throw 'Update test failed'}
