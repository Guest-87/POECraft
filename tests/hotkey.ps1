$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$root=Join-Path $PWD ('build\hotkey-test-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $root | Out-Null
& $cc /nologo /target:exe /platform:x64 /codepage:65001 "/out:$root\HotkeyTests.exe" /r:System.Drawing.dll /r:System.Windows.Forms.dll desktop\ImportHotkey.cs desktop\HotkeyDialog.cs tests\HotkeyTests.cs
if($LASTEXITCODE){throw 'Hotkey test compilation failed'}
& "$root\HotkeyTests.exe" $root
if($LASTEXITCODE){throw 'Hotkey test failed'}
Copy-Item -LiteralPath "$root\hotkey-preview.png" -Destination build\hotkey-preview.png -Force
