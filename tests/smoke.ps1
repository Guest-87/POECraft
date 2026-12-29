$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$out=(Get-Content build/output.txt -Raw).Trim()
$cc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $cc /nologo /target:winexe /define:SMOKE /platform:x64 /codepage:65001 "/out:$out\Smoke.exe" "/r:$out\Microsoft.Web.WebView2.Core.dll" "/r:$out\Microsoft.Web.WebView2.WinForms.dll" /r:System.Net.Http.dll desktop\Program.cs
if($LASTEXITCODE){throw 'compile failed'}
$p=Start-Process "$out\Smoke.exe" -WorkingDirectory $PWD -WindowStyle Hidden -PassThru
if(!$p.WaitForExit(125000)){throw 'timeout'}
if($p.ExitCode){throw 'WebView2 test failed'}
Get-Content build/smoke.txt
