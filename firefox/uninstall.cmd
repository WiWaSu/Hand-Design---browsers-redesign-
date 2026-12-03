@echo off
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0files\installer.ps1" -Action uninstall -UserAppData "%APPDATA%"
echo.
pause
