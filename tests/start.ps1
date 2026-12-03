# Запуск тестового браузера с Hand Design в отдельном профиле (в %TEMP%\hd-tests) и Marionette на порту 2828.
#   powershell -File tests\start.ps1 -Browser floorp -Reinstall
#   powershell -File tests\start.ps1 -Browser firefox
#   powershell -File tests\start.ps1 -Browser nightly
# Ваши профили и реестр не трогаются: профиль временный, ассоциации файлов пишутся в HKCU:\Software\HDTestSandbox.
# Floorp и Firefox: нужно, чтобы в браузере уже стоял Hand Design, загрузчик (config.js) берётся из папки браузера.
# Nightly: тест идёт на копии папки Nightly в %TEMP%\hd-tests\nightly\app, загрузчик ставится в копию,
# сама установка Nightly не меняется. Копия обновляется, когда выходит новая сборка Nightly.
param([ValidateSet("floorp", "firefox", "nightly")][string]$Browser = "floorp", [switch]$Reinstall, [string]$Theme = "midnight")
$repo = Split-Path $PSScriptRoot -Parent
$base = Join-Path $env:TEMP "hd-tests\$Browser"
$app = Join-Path $base "app"
$exe = switch ($Browser) {
  "floorp" { "C:\Program Files\Ablaze Floorp\floorp.exe" }
  "firefox" { "C:\Program Files\Mozilla Firefox\firefox.exe" }
  "nightly" { Join-Path $app "firefox.exe" }
}
$name = Split-Path $exe -Leaf
$sub = if ($Browser -eq "floorp") { "Floorp\Profiles\hd" } else { "Mozilla\Firefox\Profiles\hd" }
$root = Join-Path $base "appdata"
$prof = Join-Path $root $sub

# закрыть все прошлые тестовые браузеры: порт Marionette у них один
Get-CimInstance Win32_Process | Where-Object { $_.Name -in "floorp.exe", "firefox.exe" -and $_.CommandLine -like "*hd-tests*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 2

if ($Browser -eq "nightly") {
  $src = "C:\Program Files\Firefox Nightly"
  if (-not (Test-Path (Join-Path $src "firefox.exe"))) { "Firefox Nightly не найден в $src"; exit 1 }
  $ini = { param($d) Get-Content -LiteralPath (Join-Path $d "application.ini") -ErrorAction SilentlyContinue | Where-Object { $_ -like "BuildID=*" } }
  $fresh = & $ini $src
  if ((& $ini $app) -ne $fresh) {
    robocopy $src $app /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { "Не удалось скопировать Nightly"; exit 1 }
    $Reinstall = $true
    "Nightly скопирован: $fresh"
  }
}

if ($Reinstall -or -not (Test-Path $prof)) {
  Remove-Item -Recurse -Force $root -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Force $prof | Out-Null
  Set-Content -LiteralPath (Join-Path $prof "prefs.js") -Value "" -Encoding ascii
  # подставная папка браузера: установщику нужен файл с именем браузера, загрузчик он кладёт сюда, а не в Program Files
  New-Item -ItemType Directory -Force $app | Out-Null
  if (-not (Test-Path (Join-Path $app $name))) { Set-Content -LiteralPath (Join-Path $app $name) -Value "" -Encoding ascii }
  $target = switch ($Browser) { "floorp" { "floorp" } "firefox" { "firefox" } "nightly" { "firefox-nightly" } }
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repo "firefox\files\installer.ps1") -Action install -Target $target -Theme $Theme -Pdf yes -Wall theme -Lang ru -Accent "#8E6BFF" -Features "nowbar,progress,center,clock,wallpaper,notes" -RegRoot "HKCU:\Software\HDTestSandbox" -UserAppData $root -Dirs "$target=$app" -SkipAdmin *> (Join-Path $base "install.log")
}
$pt = Join-Path $prof "chrome\pdf-tweaks"
if (-not (Test-Path $pt)) { "Hand Design не встал в тестовый профиль, см. $base\install.log"; exit 1 }
Copy-Item -Recurse -Force (Join-Path $repo "firefox\files\pdf-tweaks\*") $pt
Remove-Item -Recurse -Force (Join-Path $prof "startupCache"), (Join-Path $prof "sessionstore.jsonlz4"), (Join-Path $prof "sessionstore-backups") -ErrorAction SilentlyContinue
Set-Content -LiteralPath (Join-Path $prof "user.js") -Encoding utf8 -Value @(
  'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);',
  'user_pref("browser.sessionstore.resume_from_crash", false);',
  'user_pref("browser.startup.page", 0);',
  'user_pref("browser.shell.checkDefaultBrowser", false);',
  'user_pref("datareporting.policy.dataSubmissionEnabled", false);',
  'user_pref("intl.locale.requested", "ru");'
)
$env:MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = "1"
Start-Process -FilePath $exe -ArgumentList @("-no-remote", "-new-instance", "-profile", "`"$prof`"", "--marionette", "about:blank")
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep 1
  try { $c = New-Object Net.Sockets.TcpClient("127.0.0.1", 2828); $c.Close(); "ready"; exit 0 } catch {}
}
"Marionette не ответил"
exit 1
