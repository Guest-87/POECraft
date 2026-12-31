$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
# No single ANSI code page holds both Chinese and Korean, so this path also
# catches ANSI-only APIs on a Traditional Chinese Windows.
$root=Join-Path $PWD ("build\安裝測試 한글 "+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $root | Out-Null
& $cc /nologo /target:exe /platform:x64 /codepage:65001 "/out:$root\InstallerTests.exe" /r:System.Drawing.dll /r:System.Windows.Forms.dll tests\InstallerTests.cs
if($LASTEXITCODE){throw 'Installer test compile failed'}
& "$root\InstallerTests.exe" "$PWD\build\release\POECraft-Setup-x64.exe" $root
if($LASTEXITCODE){throw 'Installer test failed'}
Copy-Item -LiteralPath "$root\setup-preview.png" -Destination build\setup-preview.png -Force
