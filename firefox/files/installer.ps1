param(
  [ValidateSet("install", "update", "uninstall")]
  [string]$Action = "install",
  # ask | all | список ключей через запятую (floorp,firefox,librewolf,...). both = all
  [string]$Target = "ask",
  [ValidateSet("ask", "oneui", "ios", "material", "fluent", "macos", "nothing", "nightdrive", "aero", "retro", "terminal", "paper", "cyber", "arctic", "sakura", "mint", "latte", "midnight", "fjord", "ember", "forest", "ocean", "rose", "synthwave", "contrast")]
  [string]$Theme = "ask",
  # ask | yes | no — новый просмотрщик PDF
  [ValidateSet("ask", "yes", "no")]
  [string]$Pdf = "ask",
  # windows — акцент из Windows, или свой цвет #RRGGBB
  [string]$Accent = "windows",
  # keep — не трогать; auto | light | dark
  [ValidateSet("keep", "auto", "light", "dark")]
  [string]$Mode = "keep",
  # theme — как в теме; none — без скруглений вообще; square | standard | round
  [ValidateSet("theme", "none", "square", "standard", "round")]
  [string]$Corners = "theme",
  # анимации: apple — пружины как в iOS, smooth — плавные, system — как в Windows, off — выключены
  [ValidateSet("apple", "smooth", "system", "off")]
  [string]$Motion = "apple",
  # обои новой вкладки: keep — не менять, theme — как в теме, aurora|iris|sunset|ocean|forest|night|rose|graphite|bloom|dune,
  # или путь к своей картинке (jpg, png, webp)
  [string]$Wall = "keep",
  # включённые функции через запятую
  [string]$Features = "nowbar,progress,center,clock,wallpaper,notes,files",
  # язык установщика и всего Hand Design в браузере: ask — как в Windows (в окне есть кнопка языка)
  [ValidateSet("ask", "ru", "en", "uk", "de", "fr", "es", "pt", "pl", "tr", "zh")]
  [string]$Lang = "ask",
  [switch]$Gui,
  [string]$UserAppData = $env:APPDATA,
  # для тестов: принудительные пути к папкам браузеров ("ключ=путь;ключ=путь")
  [string]$Dirs = "",
  [string]$FloorpDir = "",
  [string]$FirefoxDir = "",
  [string]$RegRoot = "HKCU:\Software",
  [switch]$SkipAdmin
)

$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

# версия установщика (меняется вместе с файлом VERSION и CHANGELOG.md)
$Version = "3.3.0"
$Here = $PSScriptRoot
$Utf8 = New-Object System.Text.UTF8Encoding($false)
# ---------------------------------------------------------------- языки
# строки в коде — русские и английские: T "по-русски" "in English".
# Остальные языки — словари pdf-tweaks\l10n\<код>.sys.mjs (те же, что у Studio в браузере),
# ключ — русская строка. Чего нет в словаре — показывается по-английски.
$Languages = [ordered]@{
  ru = "Русский"; en = "English"; uk = "Українська"; de = "Deutsch"; fr = "Français"
  es = "Español"; pt = "Português"; pl = "Polski"; tr = "Türkçe"; zh = "中文"
}
$script:LangCode = "en"
$script:LangDict = New-Object 'System.Collections.Generic.Dictionary[string,string]'
function Get-SystemLang {
  try { $c = (Get-UICulture).TwoLetterISOLanguageName.ToLower() } catch { $c = "en" }
  if ($c -eq "be") { $c = "ru" }
  if ($Languages.Contains($c)) { return $c }
  return "en"
}
function Set-Lang($code) {
  if (-not $Languages.Contains([string]$code)) { $code = "en" }
  $script:LangCode = [string]$code
  $script:Ru = ($code -eq "ru")
  # словарь чувствителен к регистру («Как в теме» и «как в теме» — разные строки)
  $script:LangDict = New-Object 'System.Collections.Generic.Dictionary[string,string]'
  if ($code -notin @("ru", "en")) {
    $f = Join-Path $Here "pdf-tweaks\l10n\$code.sys.mjs"
    try {
      # файл — JSON по строке на пару: "ключ": "значение",
      foreach ($line in [IO.File]::ReadAllLines($f, [Text.Encoding]::UTF8)) {
        $m = [regex]::Match($line, '^\s*"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)",?\s*$')
        if ($m.Success) { $script:LangDict[[regex]::Unescape($m.Groups[1].Value)] = [regex]::Unescape($m.Groups[2].Value) }
      }
    } catch {}
  }
  if (Get-Command Build-Tables -ErrorAction SilentlyContinue) { Build-Tables }
}
function T($ru, $en) {
  if ($script:LangCode -eq "ru") { return $ru }
  if ($script:LangCode -ne "en") {
    $v = $null
    if ($script:LangDict.TryGetValue([string]$ru, [ref]$v) -and $v) { return $v }
  }
  return $en
}
$Ru = $true
if ($Lang -ne "ask") { Set-Lang $Lang } else { Set-Lang (Get-SystemLang) }

# ---------------------------------------------------------------- проверка обновлений
# репозиторий релизов; смотрим latest.json, иначе самый новый vX.Y.Z.zip в корне
# все версии Hand Design (Firefox, Chromium) — в одном репозитории; релизы Firefox — теги vX.Y.Z
$ReleasesRepo = "WiWaSu/Hand-Design---browsers-redesign-"
$ReleasesPage = "https://github.com/$ReleasesRepo/releases"
function Get-LatestRelease {
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}
  foreach ($branch in @("main", "master")) {
    try {
      $j = Invoke-RestMethod -Uri "https://raw.githubusercontent.com/$ReleasesRepo/$branch/latest.json" -TimeoutSec 3 -UseBasicParsing
      if ($j.version -match '^v?(\d+\.\d+\.\d+)$') { return $Matches[1] }
    } catch {}
  }
  try {
    # запасной путь — GitHub Releases: теги vX.Y.Z (у Chromium свои теги chrome-vX.Y.Z — их пропускаем)
    $list = Invoke-RestMethod -Uri "https://api.github.com/repos/$ReleasesRepo/releases?per_page=30" -TimeoutSec 3 -UseBasicParsing -Headers @{ "User-Agent" = "Hand-Design-Setup" }
    $best = $null
    foreach ($r in $list) {
      if (-not $r.draft -and -not $r.prerelease -and $r.tag_name -match '^v(\d+\.\d+\.\d+)$') {
        $v = [version]$Matches[1]
        if (-not $best -or $v -gt $best) { $best = $v }
      }
    }
    if ($best) { return $best.ToString() }
  } catch {}
  return $null
}
function Test-Newer($latest) {
  if (-not $latest) { return $false }
  try { return ([version]$latest -gt [version]$Version) } catch { return $false }
}

# выбор языка: в окне — кнопка с глобусом в шапке; в консоли — вопрос при запуске
function Select-Language([switch]$Console) {
  if ($Lang -ne "ask") { return }
  if (-not $Console) { return }
  Write-Host ""
  $codes = @($Languages.Keys)
  for ($i = 0; $i -lt $codes.Count; $i++) {
    $mark = $(if ($codes[$i] -eq $script:LangCode) { " *" } else { "" })
    Write-Host ("  {0,2}. {1}{2}" -f ($i + 1), $Languages[$codes[$i]], $mark) -ForegroundColor Cyan
  }
  $a = Read-Host "Language / Язык [1-$($codes.Count), Enter = *]"
  $n = 0
  if ([int]::TryParse($a, [ref]$n) -and $n -ge 1 -and $n -le $codes.Count) { Set-Lang $codes[$n - 1] }
}

$script:GuiLog = $null
$script:GuiWindow = $null
function Say($text, $color = "Gray") {
  if ($script:GuiLog) {
    $script:GuiLog.Text += "$text`n"
    $script:GuiLog.Parent.ScrollToEnd()
    $script:GuiWindow.Dispatcher.Invoke([action] {}, "Render")
  } else {
    Write-Host $text -ForegroundColor $color
  }
}

# ================================================================ темы
# таблицы с текстом пересобираются при смене языка (Build-Tables)
function Build-ThemeTable {
$script:Themes = [ordered]@{
  oneui    = @{ Name = "One UI";            Desc = (T "Samsung Galaxy: чёрный фон, «таблетки», акцент Windows" "Samsung Galaxy: pure black, pills, Windows accent") }
  ios      = @{ Name = "iOS · Liquid Glass"; Desc = (T "iOS 26: жидкое стекло, обои под окном, стеклянные часы" "iOS 26: Liquid Glass, wallpaper, glass clock") }
  material = @{ Name = "Material You";      Desc = (T "Android / Pixel: тональные цвета из акцента, часы столбиком" "Android / Pixel: tonal colors, stacked clock") }
  fluent   = @{ Name = "Windows 11";        Desc = (T "Fluent: строгие углы, акцентная полоска, обои Bloom" "Fluent: crisp corners, accent underline, Bloom wallpaper") }
  macos    = @{ Name = "macOS";             Desc = (T "Светофор вместо кнопок окна, синие меню, обои-волны" "Traffic-light window buttons, blue menus, wave wallpaper") }
  nothing  = @{ Name = "Nothing";           Desc = (T "Монохром, красная точка, часы из точек" "Monochrome, red dot, dot-matrix clock") }
  nightdrive = @{ Name = "Night Drive";     Desc = (T "Ночная дорога за запотевшим стеклом: размытые огни по краям, тонкие часы" "Night road behind a fogged window: blurred lights at the edges, thin clock") }
  aero     = @{ Name = "Aero";              Desc = (T "Windows 7: голубое стекло с бликом, глянцевые кнопки" "Windows 7: glossy blue glass, shiny buttons") }
  retro    = @{ Name = "Retro 98";          Desc = (T "Windows 98: серые выпуклые кнопки, синие заголовки, никаких скруглений" "Windows 98: grey bevelled buttons, navy title bars, no rounding") }
  terminal = @{ Name = "Terminal";          Desc = (T "Зелёный фосфор, моноширинный шрифт, строки развёртки" "Green phosphor, monospace font, scanlines") }
  paper    = @{ Name = "Paper";             Desc = (T "Тёплая бумага, шрифт с засечками, плоско и спокойно" "Warm paper, serif font, flat and calm") }
  cyber    = @{ Name = "Cyberpunk";         Desc = (T "Срезанные углы, жёлтый неон, розово-голубой город" "Cut corners, yellow neon, pink and cyan city") }
  arctic   = @{ Name = "Arctic";            Desc = (T "Светлая: белый лёд и голубой акцент" "Light: white ice and blue accent") }
  sakura   = @{ Name = "Sakura";            Desc = (T "Светлая: нежно-розовая, мягкие скругления" "Light: soft pink, gentle corners") }
  mint     = @{ Name = "Mint";              Desc = (T "Светлая: свежая мята" "Light: fresh mint") }
  latte    = @{ Name = "Latte";             Desc = (T "Светлая: кофе с молоком, тёплые тона" "Light: coffee with milk, warm tones") }
  midnight = @{ Name = "Midnight";          Desc = (T "Тёмно-синяя ночь со стеклом" "Deep navy night with glass") }
  fjord    = @{ Name = "Fjord";             Desc = (T "Холодный северный серо-голубой, строгая" "Cool nordic blue-grey, strict") }
  ember    = @{ Name = "Ember";             Desc = (T "Тёплые угли: оранжевый на тёмном, ретро-шрифт" "Warm embers: orange on dark, retro font") }
  forest   = @{ Name = "Forest";            Desc = (T "Тёмный лес, зелёный акцент" "Dark forest, green accent") }
  ocean    = @{ Name = "Ocean";             Desc = (T "Глубина океана, бирюза и стекло" "Deep ocean, turquoise and glass") }
  rose     = @{ Name = "Rosé";              Desc = (T "Приглушённая роза на тёмно-фиолетовом" "Muted rose on dark violet") }
  synthwave = @{ Name = "Synthwave";        Desc = (T "80-е: неоновый закат, розовый и фиолетовый" "80s: neon sunset, pink and purple") }
  contrast = @{ Name = "High Contrast";     Desc = (T "Максимальный контраст: чёрный, белый, жёлтый" "Maximum contrast: black, white, yellow") }
}
}
Build-ThemeTable

# ================================================================ браузеры (Firefox и форки)
# Pale Moon и Basilisk не поддерживаются: у них старый движок без userChrome Firefox 100+.
$Browsers = [ordered]@{
  floorp          = @{ Name = "Floorp";                     Exe = "floorp.exe";    Process = "floorp";    Profiles = "Floorp\Profiles";          Dirs = @("Ablaze Floorp") }
  firefox         = @{ Name = "Firefox";                    Exe = "firefox.exe";   Process = "firefox";   Profiles = "Mozilla\Firefox\Profiles"; Dirs = @("Mozilla Firefox") }
  "firefox-dev"   = @{ Name = "Firefox Developer Edition";  Exe = "firefox.exe";   Process = "firefox";   Profiles = "Mozilla\Firefox\Profiles"; Dirs = @("Firefox Developer Edition") }
  "firefox-nightly" = @{ Name = "Firefox Nightly";          Exe = "firefox.exe";   Process = "firefox";   Profiles = "Mozilla\Firefox\Profiles"; Dirs = @("Firefox Nightly") }
  librewolf       = @{ Name = "LibreWolf";                  Exe = "librewolf.exe"; Process = "librewolf"; Profiles = "librewolf\Profiles";       Dirs = @("LibreWolf") }
  waterfox        = @{ Name = "Waterfox";                   Exe = "waterfox.exe";  Process = "waterfox";  Profiles = "Waterfox\Profiles";        Dirs = @("Waterfox") }
  zen             = @{ Name = "Zen Browser";                Exe = "zen.exe";       Process = "zen";       Profiles = "zen\Profiles";             Dirs = @("Zen Browser") }
  mercury         = @{ Name = "Mercury";                    Exe = "mercury.exe";   Process = "mercury";   Profiles = "mercury\Profiles";         Dirs = @("Mercury") }
}

$overrides = @{}
foreach ($pair in ($Dirs -split ";")) {
  if ($pair -match "^\s*([\w-]+)\s*=\s*(.+?)\s*$") { $overrides[$Matches[1]] = $Matches[2] }
}
if ($FloorpDir) { $overrides["floorp"] = $FloorpDir }
if ($FirefoxDir) { $overrides["firefox"] = $FirefoxDir }
$testMode = $overrides.Count -gt 0

function Find-BrowserDir($key) {
  $b = $Browsers[$key]
  if ($testMode) {
    $o = $overrides[$key]
    if ($o -and (Test-Path (Join-Path $o $b.Exe))) { return $o }
    return $null
  }
  $candidates = @()
  if ($key -notlike "firefox-*") {
    foreach ($hive in @("HKLM:", "HKCU:")) {
      try {
        $exe = (Get-ItemProperty -Path "$hive\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$($b.Exe)" -ErrorAction Stop).'(default)'
        if ($exe) {
          $d = Split-Path $exe.Trim('"') -Parent
          # firefox.exe из App Paths может оказаться Developer Edition или Nightly
          if ($key -ne "firefox" -or ($d -notmatch "Developer Edition|Nightly")) { $candidates += $d }
        }
      } catch {}
    }
  }
  foreach ($name in $b.Dirs) {
    $candidates += @("$env:ProgramFiles\$name", "${env:ProgramFiles(x86)}\$name", "$env:LOCALAPPDATA\$name", "$env:LOCALAPPDATA\Programs\$name")
  }
  foreach ($c in $candidates) {
    if ($c -and (Test-Path (Join-Path $c $b.Exe))) { return $c }
  }
  return $null
}

function Get-Profiles($key) {
  $root = Join-Path $UserAppData $Browsers[$key].Profiles
  if (-not (Test-Path $root)) { return @() }
  return @(Get-ChildItem $root -Directory | Where-Object { Test-Path (Join-Path $_.FullName "prefs.js") })
}

$found = [ordered]@{}
foreach ($key in $Browsers.Keys) {
  $dir = Find-BrowserDir $key
  if ($dir -and -not ($found.Values -contains $dir)) { $found[$key] = $dir }
}

# ================================================================ права администратора
function Test-Admin {
  $id = [Security.Principal.WindowsIdentity]::GetCurrent()
  return (New-Object Security.Principal.WindowsPrincipal($id)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# ================================================================ файлы и блоки
function Read-Text($path) { if (Test-Path $path) { return [IO.File]::ReadAllText($path, $Utf8) } return "" }
function Write-Text($path, $text) { [IO.File]::WriteAllText($path, $text, $Utf8) }

$PdfRegex    = '(?s)\r?\n?/\*\s*=+\s*PDF-TWEAKS.*?PDF-TWEAKS END\s*=+\s*\*/\r?\n?'
$ModernRegex = '(?s)\r?\n?/\*\s*=+\s*FLOORP-MODERN BEGIN.*?FLOORP-MODERN END\s*=+\s*\*/\r?\n?'
$LoaderRegex = '(?s)\r?\n?// FLOORP-MODERN LOADER BEGIN.*?// FLOORP-MODERN LOADER END\r?\n?'
$UiRegex     = '(user_pref\("floorp\.design\.configs", ".*?\\"userInterface\\":\\")([a-z]+)(\\")'
$PrefComment = '// Floorp Modern: enables userChrome.css / userContent.css'
$PrefLine    = 'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);'
$OurPrefs = @"
$PrefComment
$PrefLine
// Floorp Modern: Firefox Nova design, tabs expand on hover
user_pref("browser.nova.enabled", true);
user_pref("sidebar.visibility", "expand-on-hover");
// Floorp Modern: lets toolbar icons take the theme colour (without it Firefox draws them black)
user_pref("svg.context-properties.content.enabled", true);
"@

function Remove-OurBlocks($text) {
  $text = [regex]::Replace($text, $PdfRegex, "`n")
  return [regex]::Replace($text, $ModernRegex, "`n")
}
function Remove-OurPrefs($text) {
  $lines = $text -split "`r?`n" | Where-Object {
    $_ -notmatch 'toolkit\.legacyUserProfileCustomizations\.stylesheets|browser\.nova\.enabled|widget\.windows\.mica|sidebar\.visibility|svg\.context-properties\.content\.enabled|ui\.prefersReducedMotion|sidebar\.animation\.|floorp\.pdftweaks\.enabled|^// (Floorp PDF|Floorp Modern|Включает userChrome)'
  }
  return ($lines -join "`n")
}
# вставить надстройку перед END-маркером блока (одна замена)
function Add-Overlay($block, $overlay, $endName) {
  if (-not $overlay) { return $block }
  $rx = New-Object System.Text.RegularExpressions.Regex ('(/\*\s*=+\s*' + $endName + ')')
  $safe = $overlay.Replace('$', '$$')
  return $rx.Replace($block, ($safe.TrimEnd() + "`n`n`$1"), 1)
}
# задать или заменить user_pref в prefs.js
function Set-PrefLine($text, $name, $literal) {
  $line = "user_pref(""$name"", $literal);"
  $rx = '(?m)^user_pref\("' + [regex]::Escape($name) + '",[^\n]*$'
  if ([regex]::IsMatch($text, $rx)) { return [regex]::Replace($text, $rx, $line.Replace('$', '$$')) }
  return $text.TrimEnd() + "`n" + $line + "`n"
}

# ---------------------------------------------------------------- настройки темы
function New-Options {
  return @{
    Theme = "oneui"; Pdf = $true; Accent = "windows"; Mode = "keep"; Corners = "theme"; Motion = "apple"; Wall = "keep"; WallFile = ""
    NowBar = $true; Progress = $true; Center = $true; Clock = $true; Wallpaper = $true; Notes = $true; Files = $true
  }
}
function Get-OnAccent($hex) {
  $n = [Convert]::ToInt32($hex.TrimStart('#'), 16)
  $r = ($n -shr 16) -band 255; $g = ($n -shr 8) -band 255; $b = $n -band 255
  if ((0.299 * $r + 0.587 * $g + 0.114 * $b) -gt 160) { return "#000000" } else { return "#ffffff" }
}
# обои новой вкладки (те же ключи, что в FloorpPdfTweaksChild.sys.mjs; цвета — для превью в установщике)
function Build-WallTable {
$script:WallPresets = [ordered]@{
  aurora   = @{ Name = (T "Аврора" "Aurora");   Colors = @("#6B4DFF", "#00B4FF", "#05060C") }
  iris     = @{ Name = (T "Ирис" "Iris");       Colors = @("#409CFF", "#7A3CC8", "#FF5C8C") }
  sunset   = @{ Name = (T "Закат" "Sunset");    Colors = @("#2B1055", "#7A2A7A", "#FF7E5F", "#FEB47B") }
  ocean    = @{ Name = (T "Океан" "Ocean");     Colors = @("#00C6FF", "#0072FF", "#021B3A") }
  forest   = @{ Name = (T "Лес" "Forest");      Colors = @("#A8E063", "#2F8F5B", "#0B2E22") }
  night    = @{ Name = (T "Ночь" "Night");      Colors = @("#0F2027", "#203A43", "#2C5364") }
  rose     = @{ Name = (T "Пудра" "Rose");      Colors = @("#F9C5D1", "#C7B5F0", "#9795EF") }
  graphite = @{ Name = (T "Графит" "Graphite"); Colors = @("#4A4D55", "#2A2C31", "#141518") }
  bloom    = @{ Name = "Bloom";                 Colors = @("#78AAFF", "#2864E6", "#0B1A3A") }
  dune     = @{ Name = (T "Дюна" "Dune");       Colors = @("#F2C98A", "#C07A3A", "#2A1810") }
}
}
function Build-Tables { Build-ThemeTable; Build-WallTable }
Build-WallTable
$WallTypes = @{ ".jpg" = "image/jpeg"; ".jpeg" = "image/jpeg"; ".png" = "image/png"; ".webp" = "image/webp"; ".gif" = "image/gif"; ".bmp" = "image/bmp"; ".avif" = "image/avif" }
# применить выбор обоев к профилю (prefs.js уже прочитан в $prefs)
function Set-Wallpaper($o, $chrome, $prefs) {
  if ($o.WallFile) {
    $ext = [IO.Path]::GetExtension($o.WallFile).ToLower()
    if ((Test-Path -LiteralPath $o.WallFile) -and $WallTypes.Contains($ext)) {
      Copy-Item -LiteralPath $o.WallFile (Join-Path $chrome "pdf-tweaks\fm-wallpaper.img") -Force
      $prefs = Set-PrefLine $prefs "floorp.modern.wallpaper.type" ('"' + $WallTypes[$ext] + '"')
      $prefs = Set-PrefLine $prefs "floorp.modern.wallpaper.rev" ([string](Get-Random -Maximum 1000000))
      $prefs = Set-PrefLine $prefs "floorp.modern.wallpaper" '"custom"'
    } else {
      Say ((T "  ! картинка для обоев не найдена или не поддерживается: " "  ! wallpaper image not found or unsupported: ") + $o.WallFile) Yellow
    }
  } elseif ($o.Wall -eq "theme" -or $WallPresets.Contains([string]$o.Wall)) {
    $prefs = Set-PrefLine $prefs "floorp.modern.wallpaper" ('"' + $o.Wall + '"')
  }
  return $prefs
}

# пружины для режима анимаций «Как в iOS»
$SpringBounce = "linear(0, 0.0385, 0.135, 0.2646, 0.4078, 0.5501, 0.6814, 0.7955, 0.8894, 0.9626, 1.016, 1.0519, 1.073, 1.0823, 1.0828, 1.0772, 1.0676, 1.0561, 1.0441, 1.0325, 1.0222, 1.0134, 1.0063, 1.0009, 0.9972, 0.9947, 0.9934, 0.993, 0.9932, 0.9939, 0.9948, 0.9958, 0.9968, 0.9977, 0.9985, 0.9992, 0.9997, 1.0001, 1.0003, 1.0005, 1.0006, 1.0006, 1.0005, 1.0005, 1)"
$SpringSmooth = "linear(0, 0.0661, 0.2032, 0.3554, 0.4963, 0.6161, 0.7127, 0.7881, 0.8454, 0.8883, 0.9199, 0.9429, 0.9596, 0.9715, 0.98, 0.986, 0.9902, 0.9932, 0.9953, 0.9967, 0.9978, 0.9985, 0.9989, 0.9993, 1)"
# настройки анимаций браузера (user.js)
function Get-MotionPrefs($motion) {
  $l = @()
  switch ($motion) {
    "apple" {
      $l += 'user_pref("ui.prefersReducedMotion", 0);'
      $l += 'user_pref("sidebar.animation.enabled", true);'
      $l += 'user_pref("sidebar.animation.duration-ms", 320);'
      $l += 'user_pref("sidebar.animation.expand-on-hover.duration-ms", 380);'
      $l += 'user_pref("sidebar.animation.expand-on-hover.delay-duration-ms", 120);'
    }
    "smooth" {
      $l += 'user_pref("ui.prefersReducedMotion", 0);'
      $l += 'user_pref("sidebar.animation.enabled", true);'
    }
    "off" { $l += 'user_pref("ui.prefersReducedMotion", 1);' }
  }
  if ($l.Count) { $l = @("// Floorp Modern: animations ($motion)") + $l }
  return ($l -join "`n")
}
# CSS-блок «настройки из установщика»: вставляется после темы, поэтому важнее её
function Get-SettingsCss($o) {
  $chrome = @(); $content = @(); $global = @(); $pdf = @()
  if ($o.Accent -match '^#[0-9a-fA-F]{6}$') {
    $on = Get-OnAccent $o.Accent
    $global += ":root { --fm-user-accent: $($o.Accent) !important; --fm-user-on-accent: $on !important; }"
    $chrome += ":root, menupopup, panel, tooltip, #urlbar, .urlbarView { --fm-user-accent: $($o.Accent) !important; --fm-user-on-accent: $on !important; }"
  }
  $radius = @{ square = 6; standard = 18; round = 30 }[$o.Corners]
  if ($radius) {
    $menu = [math]::Min($radius + 2, 26)
    $chrome += ":root { --fm-radius: ${radius}px !important; }"
    $chrome += ":root:not([inDOMFullscreen], [inFullscreen]) #tabbrowser-tabpanels .browserContainer { border-radius: ${radius}px !important; }"
    $chrome += "menupopup::part(content), panel::part(content) { border-radius: ${menu}px !important; }"
    $content += "  :is(setting-group, groupbox):not([hidden]), .card, .addon.card, moz-card { border-radius: ${radius}px !important; }"
  }
  if ($o.Motion -eq "apple") {
    # настоящие пружины (затухающие колебания), посчитанные заранее: лёгкий перелёт ~8 %, как в iOS
    $vars = "--fm-spring: $SpringBounce !important; --fm-ease: $SpringSmooth !important; --fm-k: 1.15 !important;"
    $chrome += ":root { $vars }"
    $global += ":root { $vars }"
  }
  if (-not $o.NowBar)   { $chrome += ".fm-nowbar { display: none !important; }" }
  if (-not $o.Progress) { $chrome += ".fm-progress { display: none !important; }" }
  if (-not $o.Center)   { $chrome += ":root #urlbar:not([focused], [open]) #urlbar-input, :root moz-urlbar:not([focused], [open]) .urlbar-input { text-align: start !important; }" }
  $newtab = @()
  if (-not $o.Clock)     { $newtab += "  .absolute.top-4.right-4 { display: none !important; }"; $newtab += "  :root:has(#fm-clock) .outer-wrapper { padding-top: revert !important; }" }
  if (-not $o.Wallpaper) { $newtab += "  #root::before { animation: none !important; }" }

  # всё в слое fm-settings: настройки сильнее темы, а Studio (слой fm-studio) — сильнее настроек
  $head = "/* ---------------- Настройки из установщика ---------------- */"
  $order = "@layer fm-studio, fm-settings;"
  $c = @($head, $order, "@layer fm-settings {") + $chrome + @("}")
  $t = @($head, $order, "@layer fm-settings {") + $global + @("}")
  if ($content.Count) { $t += '@-moz-document url-prefix("about:"), url("resource://handdesign/newtab.html"), url-prefix("chrome://browser/content/") {'; $t += "@layer fm-settings {"; $t += $content; $t += "}"; $t += "}" }
  if ($newtab.Count) { $t += '@-moz-document url-prefix("chrome://noraneko-newtab/"), url("about:newtab"), url("about:home"), url("resource://handdesign/newtab.html") {'; $t += "@layer fm-settings {"; $t += $newtab; $t += "}"; $t += "}" }
  if ($o.Corners -eq "none") {
    # без скруглений вообще: окно, меню, вкладки, страницы браузера, новая вкладка, PDF
    $c += (Read-Text (Join-Path $Here "pdf-tweaks\square-chrome.css")).Replace("@layer LAYER", "@layer fm-settings")
    $t += (Read-Text (Join-Path $Here "pdf-tweaks\square-content.css")).Replace("@layer LAYER", "@layer fm-settings")
  }
  return @{ Chrome = ($c -join "`n"); Content = ($t -join "`n") }
}

function Get-Blocks($o) {
  $chrome  = Read-Text (Join-Path $Here "floorp-modern-chrome.css")
  $content = Read-Text (Join-Path $Here "floorp-modern-content.css")
  $pdf     = Read-Text (Join-Path $Here "pdf-viewer-theme.css")
  # тема вписывается между метками FM-THEME BEGIN/END — браузер умеет менять её сам (кнопка «Дизайн»)
  $tdir = Join-Path $Here "pdf-tweaks\themes"
  foreach ($part in @("chrome", "content", "pdf")) {
    if (-not (Test-Path (Join-Path $tdir "$($o.Theme)-$part.css"))) { throw ((T "нет файла темы {0}" "missing theme file {0}") -f "pdf-tweaks\themes\$($o.Theme)-$part.css") }
  }
  $chrome  = Add-Overlay $chrome  (Read-Text (Join-Path $tdir "$($o.Theme)-chrome.css"))  "FLOORP-MODERN END"
  $content = Add-Overlay $content (Read-Text (Join-Path $tdir "$($o.Theme)-content.css")) "FLOORP-MODERN END"
  $pdf     = Add-Overlay $pdf     (Read-Text (Join-Path $tdir "$($o.Theme)-pdf.css"))     "PDF-TWEAKS END"
  $s = Get-SettingsCss $o
  $chrome  = Add-Overlay $chrome  $s.Chrome  "FLOORP-MODERN END"
  $content = Add-Overlay $content $s.Content "FLOORP-MODERN END"
  return @{ Chrome = $chrome; Content = $content; Pdf = $pdf }
}

# ---------------------------------------------------------------- загрузчик скриптов в папке браузера
# Обычно кладём config.js + defaults\pref\config-prefs.js. Если у браузера уже
# свой autoconfig (LibreWolf: librewolf.cfg), дописываем наш загрузчик в его файл
# между метками, чтобы не сломать его настройки.
function Get-ForeignCfg($appDir) {
  $prefDir = Join-Path $appDir "defaults\pref"
  if (-not (Test-Path $prefDir)) { return $null }
  foreach ($f in Get-ChildItem $prefDir -Filter *.js -File) {
    if ($f.Name -eq "config-prefs.js") { continue }
    $m = [regex]::Match((Read-Text $f.FullName), 'pref\(\s*"general\.config\.filename"\s*,\s*"([^"]+)"')
    if ($m.Success -and $m.Groups[1].Value -ne "config.js") { return (Join-Path $appDir $m.Groups[1].Value) }
  }
  return $null
}
function Install-Loader($appDir) {
  $cfg = Get-ForeignCfg $appDir
  if ($cfg) {
    $code = (Read-Text (Join-Path $Here "config.js")).TrimEnd()
    $text = [regex]::Replace((Read-Text $cfg), $LoaderRegex, "`n")
    if (-not $text) { $text = "// autoconfig`n" }
    Write-Text $cfg ($text.TrimEnd() + "`n`n// FLOORP-MODERN LOADER BEGIN`n" + $code + "`n// FLOORP-MODERN LOADER END`n")
    return (T "загрузчик дописан в " "loader added to ") + (Split-Path $cfg -Leaf)
  }
  Copy-Item (Join-Path $Here "config.js") (Join-Path $appDir "config.js") -Force
  $prefDir = Join-Path $appDir "defaults\pref"
  New-Item -ItemType Directory -Force -Path $prefDir | Out-Null
  Copy-Item (Join-Path $Here "config-prefs.js") (Join-Path $prefDir "config-prefs.js") -Force
  return (T "загрузчик скриптов" "script loader")
}
function Remove-Loader($appDir) {
  $cfg = Get-ForeignCfg $appDir
  if ($cfg -and (Test-Path $cfg)) {
    Write-Text $cfg (([regex]::Replace((Read-Text $cfg), $LoaderRegex, "`n")).TrimEnd() + "`n")
  }
  foreach ($f in @((Join-Path $appDir "config.js"), (Join-Path $appDir "defaults\pref\config-prefs.js"))) {
    if (Test-Path $f) {
      # чужой config.js (не наш) не трогаем
      if ((Split-Path $f -Leaf) -eq "config.js" -and (Read-Text $f) -notmatch "Floorp Modern loader") { continue }
      Remove-Item $f -Force
    }
  }
}

function Close-Browser($key) {
  $b = $Browsers[$key]
  $procs = Get-Process -Name $b.Process -ErrorAction SilentlyContinue
  if (-not $procs) { return $true }
  if ($SkipAdmin) { return $true }
  if ($script:GuiWindow) {
    $msg = (T "{0} сейчас открыт. Закрыть его, чтобы применить оформление?`n(Вкладки восстановятся при следующем запуске.)" `
              "{0} is running. Close it to apply the theme?`n(Tabs are restored on next start.)") -f $b.Name
    $r = [System.Windows.MessageBox]::Show($msg, "Hand Design", "YesNo", "Question")
    if ($r -ne "Yes") { return $false }
    foreach ($p in $procs) { try { [void]$p.CloseMainWindow() } catch {} }
    for ($i = 0; $i -lt 16 -and (Get-Process -Name $b.Process -ErrorAction SilentlyContinue); $i++) {
      Start-Sleep -Milliseconds 500
      $script:GuiWindow.Dispatcher.Invoke([action] {}, "Render")
    }
    Get-Process -Name $b.Process -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 600
    return $true
  }
  while (Get-Process -Name $b.Process -ErrorAction SilentlyContinue) {
    Say ""
    Say ((T "{0} сейчас открыт. Закройте все его окна и нажмите Enter." "{0} is running. Close all its windows and press Enter.") -f $b.Name) Yellow
    Say (T "(или введите «п» и Enter, чтобы продолжить так — тогда перезапустите браузер потом)" "(or type 's' and Enter to skip — then restart the browser later)") DarkGray
    $answer = Read-Host
    # любой ответ (п / s / …) — продолжить без закрытия браузера; пусто — проверить ещё раз
    if ($answer.Trim()) { return $true }
  }
  return $true
}

# ================================================================ установка / удаление
# ---------------------------------------------------------------- типы файлов и их значки
# Windows не даёт программе назначить себя «по умолчанию» — только добавить себя в «Открыть с помощью»
# и в «Приложения по умолчанию». Сам выбор человек делает в Параметрах.
$FileTypes = [ordered]@{
  ".md" = "HandDesign.md"; ".markdown" = "HandDesign.md"
  ".csv" = "HandDesign.csv"; ".tsv" = "HandDesign.csv"
  ".pdf" = "HandDesign.pdf"
  ".html" = "HandDesign.html"; ".htm" = "HandDesign.html"
  ".svg" = "HandDesign.svg"
  ".png" = "HandDesign.image"; ".jpg" = "HandDesign.image"; ".jpeg" = "HandDesign.image"; ".gif" = "HandDesign.image"; ".webp" = "HandDesign.image"; ".avif" = "HandDesign.image"
  ".txt" = "HandDesign.txt"; ".json" = "HandDesign.json"
}
# имя типа в «Открыть с помощью» и файл значка из file-icons
$FileTypeInfo = [ordered]@{
  "HandDesign.md" = @("Markdown", "Markdown", "md"); "HandDesign.csv" = @("CSV", "CSV", "csv"); "HandDesign.pdf" = @("PDF", "PDF", "pdf")
  "HandDesign.html" = @("HTML", "HTML", "html"); "HandDesign.svg" = @("SVG", "SVG", "svg"); "HandDesign.image" = @("Картинка", "Image", "image")
  "HandDesign.txt" = @("Текст", "Text", "txt"); "HandDesign.json" = @("JSON", "JSON", "json")
}
$FileIconDir = Join-Path $UserAppData "Hand Design\file-icons"
# типы HTML и PDF самих браузеров (FirefoxHTML-<хэш установки>): им ставим наши значки поверх, старые храним для удаления
$BrowserTypeRe = '^(Firefox|Floorp|LibreWolf|Waterfox|Zen|Mercury)(HTML|PDF)-[0-9A-F]{16}$'
$script:FilesRegistered = $false

function Update-ExplorerIcons {
  try {
    if (-not ("HD.Shell" -as [type])) {
      Add-Type -Namespace HD -Name Shell -MemberDefinition '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int e, uint f, IntPtr a, IntPtr b);'
    }
    [HD.Shell]::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero)
  } catch {}
}

function Set-BrowserTypeIcons {
  $classes = Join-Path $RegRoot "Classes"
  $backup = Join-Path $RegRoot "HandDesign\IconBackup"
  New-Item -Path $backup -Force | Out-Null
  $names = @("HKLM:\SOFTWARE\Classes", "HKCU:\Software\Classes") | ForEach-Object { Get-ChildItem $_ -Name -ErrorAction SilentlyContinue } |
    Where-Object { $_ -match $BrowserTypeRe } | Sort-Object -Unique
  foreach ($name in $names) {
    $ico = Join-Path $FileIconDir $(if ($name -match "PDF-") { "pdf.ico" } else { "html.ico" })
    $key = Join-Path $classes $name
    $icon = Join-Path $key "DefaultIcon"
    if ($null -eq (Get-ItemProperty -Path $backup -Name $name -ErrorAction SilentlyContinue)) {
      # <new> — ключа у нас не было, <none> — не было значка; иначе — прежнее значение
      $old = $(if (-not (Test-Path $key)) { "<new>" } elseif (-not (Test-Path $icon)) { "<none>" } else { [string](Get-Item $icon).GetValue("") })
      New-ItemProperty -Path $backup -Name $name -Value $old -PropertyType String -Force | Out-Null
    }
    New-Item -Path $icon -Force | Out-Null
    Set-Item -Path $icon -Value ('"{0}",0' -f $ico)
  }
}

function Restore-BrowserTypeIcons {
  $classes = Join-Path $RegRoot "Classes"
  $backup = Join-Path $RegRoot "HandDesign\IconBackup"
  $saved = Get-Item -Path $backup -ErrorAction SilentlyContinue
  if (-not $saved) { return }
  foreach ($name in $saved.GetValueNames()) {
    $old = [string]$saved.GetValue($name)
    $key = Join-Path $classes $name
    if ($old -eq "<new>") { Remove-Item -Path $key -Recurse -Force -ErrorAction SilentlyContinue }
    elseif ($old -eq "<none>") { Remove-Item -Path (Join-Path $key "DefaultIcon") -Recurse -Force -ErrorAction SilentlyContinue }
    else { Set-Item -Path (Join-Path $key "DefaultIcon") -Value $old -ErrorAction SilentlyContinue }
  }
}

function Set-FileTypes($exe, $browserName) {
  $classes = Join-Path $RegRoot "Classes"
  New-Item -ItemType Directory -Force $FileIconDir | Out-Null
  Copy-Item (Join-Path $Here "file-icons\*.ico") $FileIconDir -Force
  foreach ($id in $FileTypeInfo.Keys) {
    $info = $FileTypeInfo[$id]
    $key = Join-Path $classes $id
    New-Item -Path (Join-Path $key "shell\open\command") -Force | Out-Null
    New-Item -Path (Join-Path $key "DefaultIcon") -Force | Out-Null
    Set-Item -Path $key -Value ("{0} ({1})" -f (T $info[0] $info[1]), $browserName)
    Set-Item -Path (Join-Path $key "DefaultIcon") -Value ('"{0}",0' -f (Join-Path $FileIconDir "$($info[2]).ico"))
    Set-Item -Path (Join-Path $key "shell\open\command") -Value ('"{0}" "%1"' -f $exe)
  }
  $caps = Join-Path $RegRoot "HandDesign\Capabilities"
  New-Item -Path (Join-Path $caps "FileAssociations") -Force | Out-Null
  New-ItemProperty -Path $caps -Name "ApplicationName" -Value ("Hand Design ({0})" -f $browserName) -PropertyType String -Force | Out-Null
  New-ItemProperty -Path $caps -Name "ApplicationDescription" -Value (T "Markdown, CSV, PDF, HTML, SVG, картинки, текст и JSON в браузере" "Markdown, CSV, PDF, HTML, SVG, images, text and JSON in the browser") -PropertyType String -Force | Out-Null
  foreach ($ext in $FileTypes.Keys) {
    $owp = Join-Path $classes "$ext\OpenWithProgids"
    New-Item -Path $owp -Force | Out-Null
    New-ItemProperty -Path $owp -Name $FileTypes[$ext] -Value "" -PropertyType String -Force | Out-Null
    New-ItemProperty -Path (Join-Path $caps "FileAssociations") -Name $ext -Value $FileTypes[$ext] -PropertyType String -Force | Out-Null
  }
  $reg = Join-Path $RegRoot "RegisteredApplications"
  New-Item -Path $reg -Force | Out-Null
  New-ItemProperty -Path $reg -Name "Hand Design" -Value "Software\HandDesign\Capabilities" -PropertyType String -Force | Out-Null
  Set-BrowserTypeIcons
  Update-ExplorerIcons
  $script:FilesRegistered = $true
}

function Remove-FileTypes {
  $classes = Join-Path $RegRoot "Classes"
  Restore-BrowserTypeIcons
  foreach ($id in $FileTypeInfo.Keys) {
    Remove-Item -Path (Join-Path $classes $id) -Recurse -Force -ErrorAction SilentlyContinue
  }
  foreach ($ext in $FileTypes.Keys) {
    Remove-ItemProperty -Path (Join-Path $classes "$ext\OpenWithProgids") -Name $FileTypes[$ext] -Force -ErrorAction SilentlyContinue
  }
  Remove-Item -Path (Join-Path $RegRoot "HandDesign") -Recurse -Force -ErrorAction SilentlyContinue
  Remove-ItemProperty -Path (Join-Path $RegRoot "RegisteredApplications") -Name "Hand Design" -Force -ErrorAction SilentlyContinue
  Remove-Item -Path $FileIconDir -Recurse -Force -ErrorAction SilentlyContinue
  $parent = Split-Path $FileIconDir -Parent
  if ((Test-Path $parent) -and -not (Get-ChildItem $parent -Force)) { Remove-Item $parent -Force -ErrorAction SilentlyContinue }
  Update-ExplorerIcons
  $script:FilesRegistered = $false
}

function Invoke-Modern($action, $keys, $o) {
  $ok = $true
  $install = $action -ne "uninstall"
  $installed = $o
  $blocks = if ($action -eq "install") { Get-Blocks $o } else { $null }
  $doneRoots = @{}
  foreach ($key in $keys) {
    if ($action -eq "update") {
      $o = $installed[$key].Options
      $blocks = Get-Blocks $o
    }
    $b = $Browsers[$key]
    $appDir = $found[$key]
    Say ""
    Say "— $($b.Name) —" Cyan
    if (-not $appDir) { Say (T "  не установлен, пропускаю" "  not installed, skipping") Red; continue }
    $profiles = Get-Profiles $key
    if ($profiles.Count -eq 0) {
      Say ("  " + ((T "нет профилей — запустите {0} хотя бы раз" "no profiles — start {0} at least once") -f $b.Name)) Red
      $ok = $false; continue
    }
    if (-not (Close-Browser $key)) { Say (T "  пропущено: браузер открыт" "  skipped: browser is running") Yellow; $ok = $false; continue }

    try {
      if ($install) {
        Say ("  ✓ " + (Install-Loader $appDir)) Green
      } else {
        Remove-Loader $appDir
        Say (T "  ✓ загрузчик удалён" "  ✓ loader removed") Green
      }
      # у Firefox, Developer Edition и Nightly общая папка профилей — обрабатываем её один раз
      $root = Join-Path $UserAppData $b.Profiles
      if ($doneRoots[$root]) { Say (T "  ✓ профили уже обработаны выше" "  ✓ profiles already handled above") Green; continue }
      $doneRoots[$root] = $true

      foreach ($p in $profiles) {
        $chrome = Join-Path $p.FullName "chrome"
        $userJs = Join-Path $p.FullName "user.js"
        $prefsJs = Join-Path $p.FullName "prefs.js"
        if ($action -eq "update" -and -not (Test-Path (Join-Path $chrome "floorp-modern-version.txt"))) { continue }
        if ($install) {
          New-Item -ItemType Directory -Force -Path $chrome | Out-Null
          $dst = Join-Path $chrome "pdf-tweaks"
          New-Item -ItemType Directory -Force -Path $dst | Out-Null
          Copy-Item (Join-Path $Here "pdf-tweaks\*") $dst -Recurse -Force

          foreach ($pair in @(
              @{ File = "userContent.css"; Blocks = $(if ($o.Pdf) { @($blocks.Content, $blocks.Pdf) } else { @($blocks.Content) }) },
              @{ File = "userChrome.css";  Blocks = @($blocks.Chrome) })) {
            $path = Join-Path $chrome $pair.File
            $text = Read-Text $path
            if ($text -and -not (Test-Path "$path.bak-floorp-modern")) { Copy-Item $path "$path.bak-floorp-modern" }
            $text = Remove-OurBlocks $text
            foreach ($blk in $pair.Blocks) { $text = $text.TrimEnd() + "`n`n" + $blk.Trim() + "`n" }
            Write-Text $path $text.TrimStart()
          }
          Write-Text (Join-Path $chrome "floorp-modern-theme.txt") $o.Theme
          Write-Text (Join-Path $chrome "floorp-modern-version.txt") $Version
          Write-Text (Join-Path $chrome "floorp-modern-settings.json") ($o | ConvertTo-Json -Compress)

          $u = Remove-OurPrefs (Read-Text $userJs)
          $pdfPref = "// Floorp Modern: new PDF viewer on/off`nuser_pref(""floorp.pdftweaks.enabled"", $(if ($o.Pdf) { 'true' } else { 'false' }));"
          $motionPrefs = Get-MotionPrefs $o.Motion
          if ($motionPrefs) { $pdfPref += "`n" + $motionPrefs }
          Write-Text $userJs ($u.TrimEnd() + "`n" + $OurPrefs.Trim() + "`n" + $pdfPref + "`n").TrimStart()

          $prefs = Read-Text $prefsJs
          $prefs = [regex]::Replace($prefs, '(?m)^user_pref\("widget\.windows\.mica[a-z.-]*",[^\n]*\n', '')
          if ($o.Motion -eq "system") { $prefs = [regex]::Replace($prefs, '(?m)^user_pref\("(ui\.prefersReducedMotion|sidebar\.animation\.[a-z.-]+)",[^\n]*\n', '') }
          $prefs = Set-PrefLine $prefs "floorp.modern.nowbar" $(if ($o.NowBar) { "true" } else { "false" })
          $prefs = Set-PrefLine $prefs "floorp.modern.notes" $(if ($o.Notes) { "true" } else { "false" })
          if ($action -ne "update") { $prefs = Set-Wallpaper $o $chrome $prefs }
          $prefs = Set-PrefLine $prefs "floorp.modern.version" ('"' + $Version + '"')
          $prefs = Set-PrefLine $prefs "floorp.modern.theme" ('"' + $o.Theme + '"')
          if ($action -ne "update" -or $prefs -notmatch '(?m)^user_pref\("floorp\.modern\.lang",') {
            $prefs = Set-PrefLine $prefs "floorp.modern.lang" ('"' + $script:LangCode + '"')
          }
          if ($action -ne "update" -and $o.Mode -ne "keep") {
            $v = @{ dark = 0; light = 1; auto = 2 }[$o.Mode]
            $prefs = Set-PrefLine $prefs "browser.theme.toolbar-theme" $v
            $prefs = Set-PrefLine $prefs "browser.theme.content-theme" $v
          }
          if ($key -eq "floorp") {
            $m = [regex]::Match($prefs, $UiRegex)
            if ($m.Success -and $m.Groups[2].Value -ne "proton") {
              $backup = Join-Path $chrome "floorp-modern-previous-ui.txt"
              if (-not (Test-Path $backup)) { Write-Text $backup $m.Groups[2].Value }
              $prefs = [regex]::Replace($prefs, $UiRegex, '${1}proton${3}')
            }
          }
          Write-Text $prefsJs $prefs
          Say ((T "  ✓ профиль " "  ✓ profile ") + $p.Name) Green
        } else {
          $dst = Join-Path $chrome "pdf-tweaks"
          if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
          foreach ($file in @("userContent.css", "userChrome.css")) {
            $path = Join-Path $chrome $file
            if (Test-Path $path) { Write-Text $path ((Remove-OurBlocks (Read-Text $path)).TrimEnd() + "`n") }
          }
          foreach ($f in @("floorp-modern-theme.txt", "floorp-modern-version.txt", "floorp-modern-settings.json")) {
            $x = Join-Path $chrome $f
            if (Test-Path $x) { Remove-Item $x -Force }
          }
          if (Test-Path $userJs) {
            $u = Remove-OurPrefs (Read-Text $userJs)
            Write-Text $userJs ($u.TrimEnd() + "`n$PrefComment`n$PrefLine`n").TrimStart()
          }
          $prefs = Read-Text $prefsJs
          $prefs = [regex]::Replace($prefs, '(?m)^user_pref\("(browser\.nova\.enabled|widget\.windows\.mica[a-z.-]*|sidebar\.visibility|sidebar\.animation\.[a-z.-]+|ui\.prefersReducedMotion|svg\.context-properties\.content\.enabled|floorp\.pdftweaks\.enabled|floorp\.modern\.[a-z.]+)",[^\n]*\n', '')
          $backup = Join-Path $chrome "floorp-modern-previous-ui.txt"
          if (Test-Path $backup) {
            $old = (Read-Text $backup).Trim()
            if ($old -match '^[a-z]+$') { $prefs = [regex]::Replace($prefs, $UiRegex, '${1}' + $old + '${3}') }
            Remove-Item $backup -Force
          }
          Write-Text $prefsJs $prefs
          Say ((T "  ✓ профиль очищен: " "  ✓ profile cleaned: ") + $p.Name) Green
        }
      }
    } catch {
      Say ((T "  ✗ ошибка: " "  ✗ error: ") + $_.Exception.Message) Red
      $ok = $false
    }
  }
  try {
    $first = @($keys | Where-Object { $found[$_] }) | Select-Object -First 1
    $files = $(if ($action -eq "update" -and $first) { $installed[$first].Options.Files } else { $o.Files })
    if ($install -and $first -and $files -ne $false) {
      Set-FileTypes (Join-Path $found[$first] $Browsers[$first].Exe) $Browsers[$first].Name
      Say ""
      Say ((T "Markdown, CSV, PDF, HTML, SVG, картинки, TXT и JSON: {0} есть в «Открыть с помощью», у файлов свои значки. Сделать его программой по умолчанию — Параметры → Приложения → Приложения по умолчанию → Hand Design." "Markdown, CSV, PDF, HTML, SVG, images, TXT and JSON: {0} is in “Open with”, and the files get their own icons. To make it the default, go to Settings → Apps → Default apps → Hand Design.") -f $Browsers[$first].Name) Green
    } else {
      Remove-FileTypes
    }
  } catch {
    Say ((T "  ✗ типы файлов: " "  ✗ file types: ") + $_.Exception.Message) Yellow
  }
  return $ok
}

# прошлые настройки (из первого найденного профиля) — чтобы окно открывалось с ними
function Get-SavedOptions {
  $o = New-Options
  foreach ($key in $found.Keys) {
    foreach ($p in (Get-Profiles $key)) {
      $f = Join-Path $p.FullName "chrome\floorp-modern-settings.json"
      if (Test-Path $f) {
        try {
          $j = (Read-Text $f) | ConvertFrom-Json
          foreach ($k in @($o.Keys)) { if ($null -ne $j.$k) { $o[$k] = $j.$k } }
          if (-not $Themes.Contains([string]$o.Theme)) { $o.Theme = "oneui" }
          return $o
        } catch {}
      }
    }
  }
  return $o
}

# браузеры, где уже стоит Hand Design: ключ → настройки и версия из первого такого профиля
function Get-Installed {
  $r = [ordered]@{}
  foreach ($key in $found.Keys) {
    $cfg = Get-ForeignCfg $found[$key]
    $loader = if ($cfg) { (Read-Text $cfg) -match "FLOORP-MODERN LOADER BEGIN" } else { (Read-Text (Join-Path $found[$key] "config.js")) -match "Floorp Modern loader" }
    # у Firefox, Developer Edition и Nightly общие профили: без загрузчика в папке — не наш браузер
    $shared = @($found.Keys | Where-Object { $_ -ne $key -and $Browsers[$_].Profiles -eq $Browsers[$key].Profiles }).Count
    if (-not $loader -and $shared) { continue }
    foreach ($p in (Get-Profiles $key)) {
      $chrome = Join-Path $p.FullName "chrome"
      $ver = Join-Path $chrome "floorp-modern-version.txt"
      if (-not (Test-Path $ver)) { continue }
      $o = New-Options
      try {
        $j = (Read-Text (Join-Path $chrome "floorp-modern-settings.json")) | ConvertFrom-Json
        foreach ($k in @($o.Keys)) { if ($null -ne $j.$k) { $o[$k] = $j.$k } }
      } catch {}
      $t = (Read-Text (Join-Path $chrome "floorp-modern-theme.txt")).Trim()
      if ($Themes.Contains($t)) { $o.Theme = $t }
      if (-not $Themes.Contains([string]$o.Theme)) { $o.Theme = "oneui" }
      $r[$key] = @{ Options = $o; Version = (Read-Text $ver).Trim() }
      break
    }
  }
  return $r
}

# ================================================================ окно установщика (стекло Windows 11)
function Get-WindowsAccent {
  try {
    $v = [uint32](Get-ItemProperty "HKCU:\Software\Microsoft\Windows\DWM" -Name AccentColor -ErrorAction Stop).AccentColor
    $r = [byte]($v -band 0xFF); $g = [byte](($v -shr 8) -band 0xFF); $b = [byte](($v -shr 16) -band 0xFF)
    $mix = { param($c) [byte]([math]::Round($c * 0.7 + 255 * 0.3)) }
    return [Windows.Media.Color]::FromRgb((& $mix $r), (& $mix $g), (& $mix $b))
  } catch {
    return [Windows.Media.Color]::FromRgb(0x4C, 0x9A, 0xFF)
  }
}

# как выглядит каждая тема в превью окна установщика
$PreviewLook = @{
  oneui    = @{ Frame = @("#000000");                         Bar = "#1F2022"; BarR = 13; Card = @("#0B0C12", "#16245A", "#3A1E66"); CardR = 14; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#FFFFFF"; Search = "#E6161719"; SearchR = 11; Lights = $false; Swatch = @("#000000", "#1F2022") }
  ios      = @{ Frame = @("#2F7BFF", "#2A1C8C", "#FF5C8C");   Bar = "#30FFFFFF"; BarR = 13; Card = @("#3C8CFF", "#2A1C8C", "#FF5C8C"); CardR = 16; Clock = "Bold";   Font = "Segoe UI Variable Display"; ClockFg = "#D9FFFFFF"; Search = "#26FFFFFF"; SearchR = 12; Lights = $false; Swatch = @("#2F7BFF", "#7A3CC8", "#FF5C8C") }
  material = @{ Frame = @("#14171C");                         Bar = "#2A2F3A"; BarR = 13; Card = @("#1C2433", "#2B3D66", "#6B5A8A"); CardR = 18; Clock = "Normal";   Font = "Segoe UI Variable Display"; ClockFg = "#C9D8FF"; Search = "#2B3550"; SearchR = 12; Lights = $false; Swatch = @("#2B3D66", "#C9D8FF") }
  fluent   = @{ Frame = @("#202020");                         Bar = "#2D2D2D"; BarR = 4;  Card = @("#07122B", "#2860E6", "#0A1838"); CardR = 6;  Clock = "SemiBold"; Font = "Segoe UI Variable Display"; ClockFg = "#FFFFFF"; Search = "#E6202020"; SearchR = 5;  Lights = $false; Swatch = @("#0B2A6B", "#78AAFF") }
  macos    = @{ Frame = @("#1F1E23");                         Bar = "#38373D"; BarR = 7;  Card = @("#3A1D5C", "#C846A0", "#FF8C3C"); CardR = 9;  Clock = "SemiBold"; Font = "Segoe UI Variable Display"; ClockFg = "#EBFFFFFF"; Search = "#29FFFFFF"; SearchR = 8;  Lights = $true;  Swatch = @("#3A1D5C", "#FF8C3C") }
  nothing  = @{ Frame = @("#000000");                         Bar = "#000000"; BarR = 13; Card = @("#000000", "#000000", "#0D0D0D"); CardR = 14; Clock = "Black";    Font = "Consolas";                  ClockFg = "#FFFFFF"; Search = "#000000"; SearchR = 11; Lights = $false; Swatch = @("#000000", "#D71921") }
  nightdrive = @{ Frame = @("#07080D");                       Bar = "#151822"; BarR = 7;  Card = @("#3A0A0A", "#05060B", "#3A2A0A"); CardR = 12; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#F0FFFFFF"; Search = "#14FFFFFF"; SearchR = 8;  Lights = $false; Swatch = @("#FF3C32", "#05060B", "#FFB25B") }
  aero     = @{ Frame = @("#9FC2EA", "#C9DCF2");              Bar = "#C0FFFFFF"; BarR = 3; Card = @("#0B4FA8", "#3FA0E0", "#0A2F6B"); CardR = 5;  Clock = "Light";    Font = "Segoe UI";                  ClockFg = "#FFFFFF"; Search = "#80FFFFFF"; SearchR = 4;  Lights = $false; Swatch = @("#5AA2EC", "#1F62B5") }
  retro    = @{ Frame = @("#C0C0C0");                         Bar = "#FFFFFF"; BarR = 0;  Card = @("#008080");                       CardR = 0;  Clock = "Bold";     Font = "Courier New";               ClockFg = "#000000"; Search = "#FFFFFF"; SearchR = 0;  Lights = $false; Swatch = @("#C0C0C0", "#000080") }
  terminal = @{ Frame = @("#030603");                         Bar = "#000000"; BarR = 1;  Card = @("#010301", "#0F3A18", "#010301"); CardR = 1;  Clock = "Normal";   Font = "Consolas";                  ClockFg = "#5CFF85"; Search = "#000000"; SearchR = 0;  Lights = $false; Swatch = @("#000000", "#33FF66") }
  paper    = @{ Frame = @("#EFE9DE");                         Bar = "#FFFDF8"; BarR = 3;  Card = @("#FBF7EF", "#ECE4D5");            CardR = 4;  Clock = "Normal";   Font = "Georgia";                   ClockFg = "#2B2622"; Search = "#00FFFFFF"; SearchR = 0;  Lights = $false; Swatch = @("#F4EFE6", "#B4532A") }
  cyber    = @{ Frame = @("#0B0912");                         Bar = "#1A1526"; BarR = 0;  Card = @("#0A0614", "#4A0B4E", "#07050D"); CardR = 2;  Clock = "Bold";     Font = "Bahnschrift";               ClockFg = "#FCEE0A"; Search = "#D90A0614"; SearchR = 0;  Lights = $false; Swatch = @("#FCEE0A", "#FF00AA", "#00F0FF") }
  arctic   = @{ Frame = @("#EEF3F9");                         Bar = "#FFFFFF"; BarR = 13; Card = @("#DBE9FF", "#F4F8FC", "#E3F6FF"); CardR = 14; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#14202E"; Search = "#B8FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#EEF3F9", "#2F7DF6") }
  sakura   = @{ Frame = @("#FBF0F3");                         Bar = "#FFFAFB"; BarR = 13; Card = @("#FFD3E0", "#FDF3F6", "#FFE6EE"); CardR = 16; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#C23A64"; Search = "#B8FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#FFD3E0", "#E0567F") }
  mint     = @{ Frame = @("#EEF7F3");                         Bar = "#FBFFFD"; BarR = 13; Card = @("#C9F1E2", "#F3FAF7", "#E2F7EF"); CardR = 14; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#12302A"; Search = "#B8FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#C9F1E2", "#16A37A") }
  latte    = @{ Frame = @("#F2EBE3");                         Bar = "#FBF7F2"; BarR = 8;  Card = @("#F0E2D2", "#F6EFE7");            CardR = 10; Clock = "SemiBold"; Font = "Segoe UI Variable Display"; ClockFg = "#5A3E28"; Search = "#B8FFFFFF"; SearchR = 8;  Lights = $false; Swatch = @("#F0E2D2", "#8B5E3C") }
  midnight = @{ Frame = @("#0B1020");                         Bar = "#141A2E"; BarR = 13; Card = @("#1D2A5C", "#080C18", "#2A1D5C"); CardR = 14; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#DFE5FF"; Search = "#14FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#1D2A5C", "#6C8CFF") }
  fjord    = @{ Frame = @("#242B37");                         Bar = "#2E3644"; BarR = 6;  Card = @("#3B4555", "#242B37");            CardR = 8;  Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#E5E9F0"; Search = "#14FFFFFF"; SearchR = 6;  Lights = $false; Swatch = @("#2E3644", "#88C0D0") }
  ember    = @{ Frame = @("#1D1A17");                         Bar = "#282420"; BarR = 6;  Card = @("#1A1714", "#4A2A10");            CardR = 8;  Clock = "Normal";   Font = "Cascadia Code";             ClockFg = "#FABD2F"; Search = "#14FFFFFF"; SearchR = 6;  Lights = $false; Swatch = @("#282420", "#FE8019") }
  forest   = @{ Frame = @("#0F1A13");                         Bar = "#17241B"; BarR = 13; Card = @("#1F4A2A", "#0B140E", "#23402A"); CardR = 14; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#CFE8D1"; Search = "#14FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#17241B", "#7BC47F") }
  ocean    = @{ Frame = @("#06161D");                         Bar = "#0D222B"; BarR = 13; Card = @("#0B3A4F", "#041015", "#0A5A73"); CardR = 14; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#BFF1FB"; Search = "#14FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#0D222B", "#22C3E6") }
  rose     = @{ Frame = @("#191724");                         Bar = "#1F1D2E"; BarR = 13; Card = @("#3A2A3A", "#191724", "#2E2440"); CardR = 16; Clock = "Light";    Font = "Segoe UI Variable Display"; ClockFg = "#EBBCBA"; Search = "#14FFFFFF"; SearchR = 11; Lights = $false; Swatch = @("#1F1D2E", "#EBBCBA") }
  synthwave = @{ Frame = @("#140A24");                        Bar = "#1F1033"; BarR = 8;  Card = @("#14082A", "#2B0B45", "#FF4FD8"); CardR = 10; Clock = "Bold";     Font = "Bahnschrift";               ClockFg = "#FFD36B"; Search = "#14FFFFFF"; SearchR = 8;  Lights = $false; Swatch = @("#2B0B45", "#FF4FD8") }
  contrast = @{ Frame = @("#000000");                         Bar = "#000000"; BarR = 3;  Card = @("#000000");                       CardR = 3;  Clock = "Black";    Font = "Segoe UI Variable Display"; ClockFg = "#FFE600"; Search = "#000000"; SearchR = 3;  Lights = $false; Swatch = @("#000000", "#FFE600") }
}
$AccentPresets = @("#0A84FF", "#8E6BFF", "#FF375F", "#FF453A", "#FF9F0A", "#30D158", "#40C8E0", "#8E8E93")

function Show-Gui {
  Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
  $xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Hand Design" Width="540" SizeToContent="Height" WindowStartupLocation="CenterScreen"
        ResizeMode="CanMinimize" Background="#1C1D21"
        FontFamily="Segoe UI Variable Display, Segoe UI" UseLayoutRounding="True" TextOptions.TextFormattingMode="Display">
  <Window.Resources>
    <SolidColorBrush x:Key="Accent" Color="#4C9AFF"/>
    <SolidColorBrush x:Key="SwitchOn" Color="#4C9AFF"/>
    <SolidColorBrush x:Key="Ink" Color="#FFFFFFFF"/>
    <SolidColorBrush x:Key="Muted" Color="#99EBEBF5"/>
    <SolidColorBrush x:Key="Rim" Color="#1FFFFFFF"/>
    <SolidColorBrush x:Key="Sheen" Color="#0AFFFFFF"/>

    <Style x:Key="Cell" TargetType="Border">
      <Setter Property="CornerRadius" Value="8"/>
      <Setter Property="Background" Value="{StaticResource Sheen}"/>
      <Setter Property="BorderBrush" Value="{StaticResource Rim}"/>
      <Setter Property="BorderThickness" Value="1"/>
    </Style>
    <Style x:Key="Caption" TargetType="TextBlock">
      <Setter Property="Foreground" Value="{StaticResource Muted}"/>
      <Setter Property="FontSize" Value="12"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Margin" Value="16,16,0,7"/>
    </Style>
    <Style x:Key="RowTitle" TargetType="TextBlock">
      <Setter Property="Foreground" Value="{StaticResource Ink}"/>
      <Setter Property="FontSize" Value="15"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
    </Style>
    <Style x:Key="RowHint" TargetType="TextBlock">
      <Setter Property="Foreground" Value="{StaticResource Muted}"/>
      <Setter Property="FontSize" Value="12"/>
      <Setter Property="TextWrapping" Value="Wrap"/>
      <Setter Property="Margin" Value="0,1,66,0"/>
    </Style>

    <!-- переключатель с «пружинкой» -->
    <Style x:Key="Switch" TargetType="CheckBox">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="HorizontalAlignment" Value="Right"/>
      <Setter Property="VerticalAlignment" Value="Center"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="CheckBox">
            <Border x:Name="Track" Width="44" Height="24" CornerRadius="12" Background="#33FFFFFF">
              <Ellipse x:Name="Knob" Width="18" Height="18" Fill="White" Margin="3,0,0,0" HorizontalAlignment="Left" VerticalAlignment="Center">
                <Ellipse.RenderTransform><TranslateTransform x:Name="KnobMove" X="0"/></Ellipse.RenderTransform>
              </Ellipse>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsChecked" Value="True">
                <Setter TargetName="Track" Property="Background" Value="{DynamicResource SwitchOn}"/>
                <Trigger.EnterActions>
                  <BeginStoryboard>
                    <Storyboard>
                      <DoubleAnimation Storyboard.TargetName="KnobMove" Storyboard.TargetProperty="X" To="20" Duration="0:0:0.12"/>
                    </Storyboard>
                  </BeginStoryboard>
                </Trigger.EnterActions>
                <Trigger.ExitActions>
                  <BeginStoryboard>
                    <Storyboard>
                      <DoubleAnimation Storyboard.TargetName="KnobMove" Storyboard.TargetProperty="X" To="0" Duration="0:0:0.12"/>
                    </Storyboard>
                  </BeginStoryboard>
                </Trigger.ExitActions>
              </Trigger>
              <Trigger Property="IsEnabled" Value="False">
                <Setter TargetName="Track" Property="Opacity" Value="0.35"/>
              </Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>

    <!-- сегмент: выбранный — светлая «таблетка» -->
    <Style x:Key="Seg" TargetType="RadioButton">
      <Setter Property="Foreground" Value="White"/>
      <Setter Property="FontSize" Value="13"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="RadioButton">
            <Border x:Name="B" CornerRadius="6" Background="Transparent" Padding="4,8">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsChecked" Value="True">
                <Setter TargetName="B" Property="Background" Value="#33FFFFFF"/>
              </Trigger>
              <Trigger Property="IsMouseOver" Value="True"><Setter Property="Opacity" Value="0.92"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>

    <!-- карточка темы в галерее -->
    <Style x:Key="ThemeCard" TargetType="RadioButton">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Margin" Value="5"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="RadioButton">
            <Border x:Name="B" CornerRadius="8" BorderThickness="2" BorderBrush="Transparent" Background="#0AFFFFFF" Padding="6">
              <ContentPresenter/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsChecked" Value="True">
                <Setter TargetName="B" Property="BorderBrush" Value="{DynamicResource Accent}"/>
                <Setter TargetName="B" Property="Background" Value="#24FFFFFF"/>
              </Trigger>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#22FFFFFF"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>

    <!-- кружок цвета акцента -->
    <Style x:Key="Chip" TargetType="RadioButton">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Margin" Value="0,0,8,8"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="RadioButton">
            <Grid Width="34" Height="34">
              <Ellipse x:Name="Ring" Stroke="Transparent" StrokeThickness="2"/>
              <Border Margin="5" CornerRadius="12" Background="{TemplateBinding Background}">
                <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
              </Border>
            </Grid>
            <ControlTemplate.Triggers>
              <Trigger Property="IsChecked" Value="True"><Setter TargetName="Ring" Property="Stroke" Value="White"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>

    <Style x:Key="Primary" TargetType="Button">
      <Setter Property="Foreground" Value="White"/>
      <Setter Property="FontSize" Value="16"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Grid Height="44">
              <Border x:Name="Bg" CornerRadius="8" Background="{DynamicResource Accent}"/>
              <Border x:Name="Shade" CornerRadius="8" Background="#000000" Opacity="0"/>
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Grid>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="Bg" Property="Opacity" Value="0.92"/></Trigger>
              <Trigger Property="IsPressed" Value="True"><Setter TargetName="Shade" Property="Opacity" Value="0.15"/></Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.5"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="Link" TargetType="Button">
      <Setter Property="Foreground" Value="{DynamicResource Accent}"/>
      <Setter Property="FontSize" Value="14.5"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="B" Background="Transparent" CornerRadius="6" Padding="14,8"><ContentPresenter HorizontalAlignment="Center"/></Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#14FFFFFF"/></Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.4"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="Step" TargetType="Button">
      <Setter Property="Foreground" Value="{StaticResource Muted}"/>
      <Setter Property="FontSize" Value="13"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="B" Background="Transparent" CornerRadius="6" Padding="12,6"><ContentPresenter HorizontalAlignment="Center"/></Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#14FFFFFF"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style TargetType="ScrollBar">
      <Setter Property="Width" Value="6"/>
      <Setter Property="MinWidth" Value="6"/>
      <Setter Property="Margin" Value="4,2,0,2"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="ScrollBar">
            <Track x:Name="PART_Track" IsDirectionReversed="True">
              <Track.Thumb>
                <Thumb>
                  <Thumb.Template>
                    <ControlTemplate TargetType="Thumb"><Border CornerRadius="3" Background="#38FFFFFF"/></ControlTemplate>
                  </Thumb.Template>
                </Thumb>
              </Track.Thumb>
            </Track>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>

  <Grid x:Name="Root">
    <Grid Margin="24,18,24,22">
      <StackPanel x:Name="MainPanel">
        <!-- шапка -->
        <Grid x:Name="DragArea" Background="Transparent">
          <Button x:Name="LangBtn" HorizontalAlignment="Right" VerticalAlignment="Top" Height="32" Cursor="Hand" ToolTip="Язык · Language">
            <Button.Template>
              <ControlTemplate TargetType="Button">
                <Border x:Name="B" CornerRadius="6" Background="#14FFFFFF" Padding="11,0">
                  <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <Path Width="14" Height="14" Stretch="Uniform" Stroke="#CCFFFFFF" StrokeThickness="1.4" VerticalAlignment="Center"
                          Data="M12,2 A10,10 0 1 1 11.99,2 Z M2,12 L22,12 M12,2 C8,6 8,18 12,22 M12,2 C16,6 16,18 12,22"/>
                    <TextBlock Text="{TemplateBinding Content}" Foreground="#E6FFFFFF" FontSize="12.5" FontWeight="SemiBold" Margin="7,0,0,0" VerticalAlignment="Center"/>
                  </StackPanel>
                </Border>
                <ControlTemplate.Triggers>
                  <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#33FFFFFF"/></Trigger>
                </ControlTemplate.Triggers>
              </ControlTemplate>
            </Button.Template>
          </Button>
          <Popup x:Name="LangPopup" PlacementTarget="{Binding ElementName=LangBtn}" Placement="Bottom" StaysOpen="False" AllowsTransparency="True" PopupAnimation="Fade" VerticalOffset="6">
            <Border CornerRadius="8" Background="#26272C" BorderBrush="#33FFFFFF" BorderThickness="1" Padding="5">
              <StackPanel x:Name="LangList" MinWidth="170"/>
            </Border>
          </Popup>
          <Button x:Name="CloseBtn" HorizontalAlignment="Right" VerticalAlignment="Top" Width="32" Height="32" Cursor="Hand" Visibility="Collapsed">
            <Button.Template>
              <ControlTemplate TargetType="Button">
                <Border x:Name="B" CornerRadius="16" Background="#1AFFFFFF" BorderBrush="{StaticResource Rim}" BorderThickness="1">
                  <TextBlock Text="✕" Foreground="#CCFFFFFF" FontSize="12" HorizontalAlignment="Center" VerticalAlignment="Center"/>
                </Border>
                <ControlTemplate.Triggers>
                  <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#E0FF453A"/></Trigger>
                </ControlTemplate.Triggers>
              </ControlTemplate>
            </Button.Template>
          </Button>
          <StackPanel Orientation="Horizontal" Margin="0,6,0,0">
            <Border x:Name="AppIcon" Width="44" Height="44" CornerRadius="8" Background="{DynamicResource Accent}">
              <TextBlock Text="H" Foreground="White" FontSize="22" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <StackPanel Margin="14,0,0,0" VerticalAlignment="Center">
              <StackPanel Orientation="Horizontal">
                <TextBlock Text="Hand Design" Foreground="{StaticResource Ink}" FontSize="22" FontWeight="SemiBold"/>
                <Border CornerRadius="4" Background="#1AFFFFFF" Padding="6,1" Margin="10,0,0,0" VerticalAlignment="Center">
                  <TextBlock x:Name="VersionLabel" Foreground="{StaticResource Muted}" FontSize="12" FontWeight="SemiBold"/>
                </Border>
              </StackPanel>
              <TextBlock x:Name="Subtitle" Foreground="{StaticResource Muted}" FontSize="13.5"/>
            </StackPanel>
          </StackPanel>
        </Grid>

        <!-- шаги -->
        <Border Style="{StaticResource Cell}" Padding="3" Margin="0,16,0,0">
          <UniformGrid Columns="3">
            <Button x:Name="Step1" Style="{StaticResource Step}"/>
            <Button x:Name="Step2" Style="{StaticResource Step}"/>
            <Button x:Name="Step3" Style="{StaticResource Step}"/>
          </UniformGrid>
        </Border>

        <ScrollViewer x:Name="PageScroll" VerticalScrollBarVisibility="Auto" Focusable="False">
        <Grid Margin="0,4,0,0">
          <!-- 1. тема -->
          <StackPanel x:Name="Page1">
            <Border x:Name="PrevFrame" CornerRadius="8" Height="150" Margin="0,12,0,0" BorderBrush="#26FFFFFF" BorderThickness="1" ClipToBounds="True">
              <Grid Margin="11">
                <Grid.RowDefinitions><RowDefinition Height="28"/><RowDefinition Height="*"/></Grid.RowDefinitions>
                <StackPanel x:Name="PrevLights" Orientation="Horizontal" VerticalAlignment="Center" Margin="2,0,0,0">
                  <Ellipse Width="11" Height="11" Fill="#FF5F57"/>
                  <Ellipse Width="11" Height="11" Fill="#FEBC2E" Margin="6,0,0,0"/>
                  <Ellipse Width="11" Height="11" Fill="#28C840" Margin="6,0,0,0"/>
                </StackPanel>
                <StackPanel x:Name="PrevBtns" Orientation="Horizontal" VerticalAlignment="Center">
                  <Ellipse x:Name="PrevBtnA" Width="20" Height="20" Fill="#1F2022"/>
                  <Ellipse x:Name="PrevBtnB" Width="20" Height="20" Fill="#1F2022" Margin="6,0,0,0"/>
                </StackPanel>
                <Border x:Name="PrevBar" Height="24" CornerRadius="12" Background="#1F2022" BorderThickness="1.5" BorderBrush="{DynamicResource Accent}" Margin="66,0,30,0" VerticalAlignment="Center">
                  <TextBlock Text="floorp.app" Foreground="#C8FFFFFF" FontSize="11" HorizontalAlignment="Center" VerticalAlignment="Center"/>
                </Border>
                <Border x:Name="PrevCard" Grid.Row="1" CornerRadius="14" Margin="0,8,0,0" ClipToBounds="True">
                  <Grid>
                    <TextBlock x:Name="PrevClock" Text="18:18" FontSize="40" HorizontalAlignment="Center" VerticalAlignment="Top" Margin="0,2,0,0"/>
                    <Border x:Name="PrevSearch" Width="190" Height="22" CornerRadius="11" BorderBrush="#2AFFFFFF" BorderThickness="1" VerticalAlignment="Bottom" Margin="0,0,0,8"/>
                  </Grid>
                </Border>
              </Grid>
            </Border>
            <TextBlock x:Name="ThemeCaption" Style="{StaticResource Caption}"/>
            <UniformGrid x:Name="ThemeGrid" Columns="6" Margin="-5,0,-5,0"/>
            <TextBlock x:Name="ThemeHint" Foreground="{StaticResource Muted}" FontSize="13" Margin="16,8,16,0" TextWrapping="Wrap" MinHeight="34"/>
            <TextBlock x:Name="WallCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}" Padding="14,14,6,6">
              <StackPanel>
                <WrapPanel x:Name="WallChips"/>
                <TextBlock x:Name="WallHint" Foreground="{StaticResource Muted}" FontSize="12" Margin="2,0,8,8" TextWrapping="Wrap"/>
              </StackPanel>
            </Border>
          </StackPanel>

          <!-- 2. настройка -->
          <StackPanel x:Name="Page2" Visibility="Hidden">
            <TextBlock x:Name="AccentCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}" Padding="14,14,6,6">
              <StackPanel>
                <WrapPanel x:Name="AccentChips"/>
                <Grid x:Name="HexRow" Margin="0,2,8,8" Visibility="Collapsed">
                  <TextBlock x:Name="HexLabel" Foreground="{StaticResource Muted}" FontSize="13" VerticalAlignment="Center"/>
                  <Border CornerRadius="6" Background="#1AFFFFFF" Width="140" HorizontalAlignment="Right">
                    <TextBox x:Name="HexBox" Text="#0A84FF" Background="Transparent" BorderThickness="0" Foreground="White" CaretBrush="White" FontFamily="Cascadia Mono, Consolas" FontSize="14" Padding="10,6" MaxLength="7"/>
                  </Border>
                </Grid>
              </StackPanel>
            </Border>
            <TextBlock x:Name="ModeCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}" Padding="3">
              <UniformGrid Columns="4">
                <RadioButton x:Name="ModeKeep" Style="{StaticResource Seg}" GroupName="mode" IsChecked="True"/>
                <RadioButton x:Name="ModeAuto" Style="{StaticResource Seg}" GroupName="mode"/>
                <RadioButton x:Name="ModeLight" Style="{StaticResource Seg}" GroupName="mode"/>
                <RadioButton x:Name="ModeDark" Style="{StaticResource Seg}" GroupName="mode"/>
              </UniformGrid>
            </Border>
            <TextBlock x:Name="CornersCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}" Padding="3">
              <UniformGrid Columns="5">
                <RadioButton x:Name="CornTheme" Style="{StaticResource Seg}" GroupName="corn" IsChecked="True"/>
                <RadioButton x:Name="CornNone" Style="{StaticResource Seg}" GroupName="corn"/>
                <RadioButton x:Name="CornSquare" Style="{StaticResource Seg}" GroupName="corn"/>
                <RadioButton x:Name="CornStandard" Style="{StaticResource Seg}" GroupName="corn"/>
                <RadioButton x:Name="CornRound" Style="{StaticResource Seg}" GroupName="corn"/>
              </UniformGrid>
            </Border>
            <TextBlock x:Name="MotionCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}" Padding="3">
              <UniformGrid Columns="4">
                <RadioButton x:Name="MotApple" Style="{StaticResource Seg}" GroupName="motion" IsChecked="True"/>
                <RadioButton x:Name="MotSmooth" Style="{StaticResource Seg}" GroupName="motion"/>
                <RadioButton x:Name="MotSystem" Style="{StaticResource Seg}" GroupName="motion"/>
                <RadioButton x:Name="MotOff" Style="{StaticResource Seg}" GroupName="motion"/>
              </UniformGrid>
            </Border>
            <TextBlock x:Name="FeaturesCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}">
              <StackPanel x:Name="FeatureList"/>
            </Border>
          </StackPanel>

          <!-- 3. браузеры -->
          <StackPanel x:Name="Page3" Visibility="Hidden">
            <TextBlock x:Name="BrowsersCaption" Style="{StaticResource Caption}"/>
            <Border Style="{StaticResource Cell}">
              <ScrollViewer VerticalScrollBarVisibility="Auto" MaxHeight="300">
                <StackPanel x:Name="BrowserList"/>
              </ScrollViewer>
            </Border>
            <TextBlock x:Name="NotFound" Foreground="{StaticResource Muted}" FontSize="12" Margin="16,8,16,0" TextWrapping="Wrap"/>
            <TextBlock x:Name="Summary" Foreground="{StaticResource Ink}" FontSize="13" Margin="16,12,16,0" TextWrapping="Wrap"/>
            <Border x:Name="LogBox" Style="{StaticResource Cell}" Margin="0,14,0,0" Visibility="Collapsed" MaxHeight="150">
              <ScrollViewer VerticalScrollBarVisibility="Auto" Margin="16,10">
                <TextBlock x:Name="Log" Foreground="#D9FFFFFF" FontSize="12.5" TextWrapping="Wrap" FontFamily="Cascadia Mono, Consolas, Segoe UI"/>
              </ScrollViewer>
            </Border>
          </StackPanel>
        </Grid>
        </ScrollViewer>

        <Button x:Name="UpdateBtn" Style="{StaticResource Primary}" Margin="0,20,0,0" Visibility="Collapsed"/>
        <!-- кнопки -->
        <Grid Margin="0,20,0,0">
          <Grid.ColumnDefinitions><ColumnDefinition Width="Auto"/><ColumnDefinition Width="*"/></Grid.ColumnDefinitions>
          <Button x:Name="BackBtn" Style="{StaticResource Link}" VerticalAlignment="Center" Margin="0,0,12,0"/>
          <Button x:Name="NextBtn" Grid.Column="1" Style="{StaticResource Primary}"/>
        </Grid>
        <Button x:Name="UninstallBtn" Style="{StaticResource Link}" Margin="0,6,0,0" HorizontalAlignment="Center" Visibility="Hidden"/>
      </StackPanel>

      <!-- экран «Готово» -->
      <Grid x:Name="DonePanel" Visibility="Collapsed">
        <StackPanel VerticalAlignment="Center">
          <Grid Width="112" Height="112">
            <Ellipse Fill="#30D158"/>
            <Path Data="M 34,58 L 50,74 L 80,40" Stroke="White" StrokeThickness="9" StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round"/>
          </Grid>
          <TextBlock x:Name="DoneTitle" Foreground="{StaticResource Ink}" FontSize="28" FontWeight="Bold" HorizontalAlignment="Center" Margin="0,26,0,0"/>
          <TextBlock x:Name="DoneText" Foreground="{StaticResource Muted}" FontSize="14.5" HorizontalAlignment="Center" TextAlignment="Center" TextWrapping="Wrap" Margin="20,8,20,0"/>
          <Button x:Name="DoneBtn" Style="{StaticResource Primary}" Margin="0,30,0,0"/>
          <Button x:Name="DoneFilesBtn" Style="{StaticResource Link}" Margin="0,14,0,0" HorizontalAlignment="Center" Visibility="Collapsed"/>
          <Button x:Name="DoneLogBtn" Style="{StaticResource Link}" Margin="0,8,0,0" HorizontalAlignment="Center"/>
        </StackPanel>
      </Grid>
    </Grid>
  </Grid>
</Window>
'@
  $window = [Windows.Markup.XamlReader]::Parse($xaml)
  $script:GuiWindow = $window
  $get = { param($n) $window.FindName($n) }
  $res = { param($k) $window.Resources[$k] }

  # тёмный заголовок окна (Windows 10 20H1+ и 11); на старых остаётся светлый
  try {
    if (-not ("FloorpModern.Dwm" -as [type])) {
      Add-Type -Namespace FloorpModern -Name Dwm -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("dwmapi.dll")]
public static extern int DwmSetWindowAttribute(System.IntPtr hwnd, int attr, ref int value, int size);
'@
    }
    $hwnd = (New-Object System.Windows.Interop.WindowInteropHelper($window)).EnsureHandle()
    $v = 1; [void][FloorpModern.Dwm]::DwmSetWindowAttribute($hwnd, 20, [ref]$v, 4)
  } catch {}

  # ---------- помощники ----------
  $conv = New-Object Windows.Media.BrushConverter
  $color = { param($s) [Windows.Media.Color][Windows.Media.ColorConverter]::ConvertFromString($s) }
  $solid = { param($c) [Windows.Media.SolidColorBrush]::new([Windows.Media.Color]$c) }
  $grad = {
    param($list, $diag = $true)
    if ($list.Count -eq 1) { return [Windows.Media.Brush]$conv.ConvertFromString($list[0]) }
    $g = New-Object Windows.Media.LinearGradientBrush
    $g.StartPoint = "0,0"; $g.EndPoint = $(if ($diag) { "1,1" } else { "0,1" })
    for ($i = 0; $i -lt $list.Count; $i++) {
      $g.GradientStops.Add((New-Object Windows.Media.GradientStop ((& $color $list[$i]), ($i / [math]::Max(1, $list.Count - 1)))))
    }
    return [Windows.Media.Brush]$g
  }
  $ms = { param($n) New-Object System.Windows.Duration ([TimeSpan]::FromMilliseconds($n)) }
  $text = { param($t, $style) $tb = New-Object Windows.Controls.TextBlock; $tb.Text = $t; $tb.Style = & $res $style; $tb }
  $sep = { $b = New-Object Windows.Controls.Border; $b.Height = 1; $b.Background = & $solid (& $color "#1AFFFFFF"); $b.Margin = New-Object Windows.Thickness (18, 0, 0, 0); $b }
  $switchRow = {
    param($title, $hint, $checked)
    $g = New-Object Windows.Controls.Grid; $g.Margin = New-Object Windows.Thickness (18, 11, 14, 11)
    $sp = New-Object Windows.Controls.StackPanel; $sp.VerticalAlignment = [Windows.VerticalAlignment]::Center
    [void]$sp.Children.Add((& $text $title "RowTitle"))
    if ($hint) { [void]$sp.Children.Add((& $text $hint "RowHint")) }
    $cb = New-Object Windows.Controls.CheckBox; $cb.Style = & $res "Switch"; $cb.IsChecked = $checked
    [void]$g.Children.Add($sp); [void]$g.Children.Add($cb)
    return @{ Row = $g; Box = $cb; Hint = $sp }
  }

  # ---------- состояние ----------
  if ($script:GuiOpt) {
    # окно открыто заново после смены языка — выбор сохраняется
    $opt = $script:GuiOpt
  } else {
    $opt = Get-SavedOptions
    # обои по умолчанию не трогаем: их могли сменить прямо на новой вкладке
    $opt.Wall = "keep"; $opt.WallFile = ""
  }
  $winAccent = Get-WindowsAccent
  $state = @{ Page = 1 }

  # ---------- тексты ----------
  (& $get "VersionLabel").Text = "v$Version"
  # есть версия новее — показываем рядом с номером, по нажатию открывается страница релизов
  $latest = Get-LatestRelease
  if (Test-Newer $latest) {
    $vl = & $get "VersionLabel"
    $vl.Text = "v$Version  ·  " + ((T "есть v{0} — скачать" "v{0} available — download") -f $latest)
    $vl.Foreground = [Windows.Media.Brushes]::Gold
    $vl.Cursor = [Windows.Input.Cursors]::Hand
    $vl.Add_MouseLeftButtonUp({ Start-Process $ReleasesPage })
  }
  $window.Title = "Hand Design $Version"
  (& $get "Subtitle").Text = T "Новый вид для Floorp, Firefox и их форков" "A fresh look for Floorp, Firefox and forks"
  (& $get "Step1").Content = T "1  Тема" "1  Theme"
  (& $get "Step2").Content = T "2  Настройка" "2  Customize"
  (& $get "Step3").Content = T "3  Браузеры" "3  Browsers"
  (& $get "ThemeCaption").Text = T "ТЕМА" "THEME"
  (& $get "AccentCaption").Text = T "ЦВЕТ АКЦЕНТА" "ACCENT COLOR"
  (& $get "HexLabel").Text = T "Свой цвет (HEX)" "Custom color (HEX)"
  (& $get "ModeCaption").Text = T "СВЕТЛАЯ ИЛИ ТЁМНАЯ" "LIGHT OR DARK"
  (& $get "ModeKeep").Content = T "Не менять" "Keep"
  (& $get "ModeAuto").Content = T "Как в Windows" "System"
  (& $get "ModeLight").Content = T "Светлая" "Light"
  (& $get "ModeDark").Content = T "Тёмная" "Dark"
  (& $get "CornersCaption").Text = T "СКРУГЛЕНИЕ СТРАНИЦЫ И МЕНЮ" "PAGE AND MENU CORNERS"
  (& $get "CornTheme").Content = T "Как в теме" "Theme"
  (& $get "CornNone").Content = T "Без" "None"
  (& $get "CornSquare").Content = T "Строгие" "Square"
  (& $get "CornStandard").Content = T "Обычные" "Standard"
  (& $get "CornRound").Content = T "Круглые" "Round"
  (& $get "MotionCaption").Text = T "АНИМАЦИИ" "ANIMATIONS"
  (& $get "MotApple").Content = T "Как в iOS" "iOS springs"
  (& $get "MotSmooth").Content = T "Плавные" "Smooth"
  (& $get "MotSystem").Content = T "Как в Windows" "System"
  (& $get "MotOff").Content = T "Выкл" "Off"
  (& $get "MotApple").ToolTip = T "Пружинистые анимации с лёгким перелётом, как в iPhone. Включаются, даже если в Windows эффекты анимации выключены." "Springy iPhone-like motion, on even if Windows animations are off."
  (& $get "MotSystem").ToolTip = T "Анимации есть, только если в Windows включены эффекты анимации." "Animate only if Windows animation effects are on."
  (& $get "FeaturesCaption").Text = T "ФУНКЦИИ" "FEATURES"
  (& $get "BrowsersCaption").Text = T "КУДА УСТАНОВИТЬ" "INSTALL INTO"
  (& $get "BackBtn").Content = T "Назад" "Back"
  (& $get "UninstallBtn").Content = T "Удалить оформление" "Remove theme"
  (& $get "DoneBtn").Content = T "Закрыть" "Close"
  (& $get "DoneLogBtn").Content = T "Показать подробности" "Show details"
  (& $get "DoneFilesBtn").Content = T "Открывать файлы этим браузером…" "Open files with this browser…"

  # ---------- акцент ----------
  $currentAccent = {
    if ($opt.Accent -match '^#[0-9a-fA-F]{6}$') { return (& $color $opt.Accent) }
    if ($opt.Theme -in @("ios", "macos")) { return (& $color "#0A84FF") }
    if ($opt.Theme -eq "nothing") { return (& $color "#D71921") }
    return $winAccent
  }

  # ---------- превью и цвета окна ----------
  $applyLook = {
    $L = $PreviewLook[$opt.Theme]
    $acc = & $currentAccent
    $window.Resources["Accent"] = [Windows.Media.SolidColorBrush](& $solid $acc)
    $window.Resources["SwitchOn"] = [Windows.Media.SolidColorBrush]($(if ($opt.Theme -eq "ios") { & $solid (& $color "#30D158") } else { & $solid $acc }))

    $frame = & $get "PrevFrame"
    $frame.Background = & $grad $L.Frame
    $bar = & $get "PrevBar"
    $bar.Background = & $grad @($L.Bar)
    $bar.CornerRadius = New-Object Windows.CornerRadius ($L.BarR)
    $bar.BorderBrush = $(if ($opt.Theme -eq "fluent") { & $solid (& $color "#00000000") } else { & $solid $acc })
    foreach ($n in @("PrevBtnA", "PrevBtnB")) { (& $get $n).Fill = & $grad @($L.Bar) }
    (& $get "PrevLights").Visibility = $(if ($L.Lights) { "Visible" } else { "Collapsed" })
    (& $get "PrevBtns").Visibility = $(if ($L.Lights) { "Collapsed" } else { "Visible" })
    $card = & $get "PrevCard"
    $cardColors = @($L.Card)
    if ($opt.Theme -eq "material") { $cardColors = @("#1C2433", ("#{0:X2}{1:X2}{2:X2}" -f $acc.R, $acc.G, $acc.B), "#6B5A8A") }
    $card.Background = & $grad $cardColors
    if ($opt.WallFile -and (Test-Path -LiteralPath $opt.WallFile)) {
      try {
        $bmp = New-Object Windows.Media.Imaging.BitmapImage
        $bmp.BeginInit(); $bmp.CacheOption = "OnLoad"; $bmp.DecodePixelWidth = 600
        $bmp.UriSource = New-Object Uri ($opt.WallFile); $bmp.EndInit()
        $ib = New-Object Windows.Media.ImageBrush ($bmp); $ib.Stretch = "UniformToFill"
        $card.Background = $ib
      } catch {}
    } elseif ($WallPresets.Contains([string]$opt.Wall)) {
      $card.Background = & $grad $WallPresets[[string]$opt.Wall].Colors
    }
    $r = $L.CardR
    $rc = @{ none = 0; square = 4; standard = 12; round = 20 }[$opt.Corners]
    if ($rc -ne $null) { $r = $rc }
    $card.CornerRadius = New-Object Windows.CornerRadius ($r)
    $clock = & $get "PrevClock"
    $clock.FontWeight = [Windows.FontWeights]::($L.Clock)
    $clock.FontFamily = New-Object Windows.Media.FontFamily ($L.Font)
    $clock.Foreground = & $grad @($L.ClockFg)
    $clock.Visibility = $(if ($opt.Clock) { "Visible" } else { "Hidden" })
    $search = & $get "PrevSearch"
    $search.Background = & $grad @($L.Search)
    $search.CornerRadius = New-Object Windows.CornerRadius ($L.SearchR)
    $search.BorderBrush = $(if ($opt.Theme -eq "fluent") { & $solid $acc } else { & $solid (& $color "#2AFFFFFF") })
    $search.BorderThickness = $(if ($opt.Theme -eq "fluent") { New-Object Windows.Thickness (0, 0, 0, 2) } else { New-Object Windows.Thickness (1) })
    (& $get "ThemeHint").Text = $Themes[$opt.Theme].Desc
  }

  # ---------- галерея тем ----------
  $grid = & $get "ThemeGrid"
  foreach ($key in $Themes.Keys) {
    $rb = New-Object Windows.Controls.RadioButton
    $rb.Style = & $res "ThemeCard"; $rb.GroupName = "theme"; $rb.Tag = $key
    $sp = New-Object Windows.Controls.StackPanel
    $sw = New-Object Windows.Controls.Border
    $sw.Height = 30; $sw.CornerRadius = New-Object Windows.CornerRadius (10)
    $sw.Background = & $grad $PreviewLook[$key].Swatch
    $sw.BorderBrush = & $solid (& $color "#22FFFFFF"); $sw.BorderThickness = New-Object Windows.Thickness (1)
    $name = & $text $Themes[$key].Name "RowTitle"
    $name.FontSize = 11.5; $name.Margin = New-Object Windows.Thickness (4, 7, 4, 2); $name.TextTrimming = [Windows.TextTrimming]::CharacterEllipsis
    [void]$sp.Children.Add($sw); [void]$sp.Children.Add($name)
    $rb.Content = $sp
    if ($key -eq $opt.Theme) { $rb.IsChecked = $true }
    $rb.Add_Checked({ param($s) $opt.Theme = [string]$s.Tag; & $applyLook })
    [void]$grid.Children.Add($rb)
  }

  # ---------- обои новой вкладки ----------
  (& $get "WallCaption").Text = T "ОБОИ НОВОЙ ВКЛАДКИ" "NEW TAB WALLPAPER"
  $wallChips = & $get "WallChips"; $wallHint = & $get "WallHint"
  $wallText = {
    if ($opt.WallFile) { $wallHint.Text = (T "Своя картинка: " "Your picture: ") + [IO.Path]::GetFileName($opt.WallFile) }
    elseif ($opt.Wall -eq "keep") { $wallHint.Text = T "Не менять. Обои можно сменить и потом — кнопкой слева внизу на новой вкладке." "Keep. You can also change it later with the button at the bottom left of the new tab." }
    elseif ($opt.Wall -eq "theme") { $wallHint.Text = T "Обои выбранной темы." "The theme's own wallpaper." }
    else { $wallHint.Text = $WallPresets[[string]$opt.Wall].Name }
  }
  $addWall = {
    param($tag, $brush, $label, $tip)
    $rb = New-Object Windows.Controls.RadioButton
    $rb.Style = & $res "Chip"; $rb.GroupName = "wall"; $rb.Tag = $tag; $rb.Background = $brush; $rb.ToolTip = $tip
    if ($label) { $l = New-Object Windows.Controls.TextBlock; $l.Text = $label; $l.Foreground = & $solid (& $color "#FFFFFFFF"); $l.FontSize = 11; $l.FontWeight = [Windows.FontWeights]::Bold; $rb.Content = $l }
    $rb.Add_Click({
      param($s)
      $t = [string]$s.Tag
      if ($t -eq "custom") {
        $dlg = New-Object Microsoft.Win32.OpenFileDialog
        $dlg.Title = T "Картинка для обоев" "Wallpaper picture"
        $dlg.Filter = (T "Картинки" "Images") + "|*.jpg;*.jpeg;*.png;*.webp;*.bmp;*.gif;*.avif"
        if ($dlg.ShowDialog($window)) { $opt.WallFile = $dlg.FileName; $opt.Wall = "custom" }
        elseif (-not $opt.WallFile) { $s.IsChecked = $false; $keepChip.IsChecked = $true; $opt.Wall = "keep" }
      } else {
        $opt.WallFile = ""; $opt.Wall = $t
      }
      & $wallText
      & $applyLook
    })
    [void]$wallChips.Children.Add($rb)
    return $rb
  }
  $keepChip = & $addWall "keep" (& $solid (& $color "#33FFFFFF")) "—" (T "Не менять" "Keep")
  [void](& $addWall "theme" (& $grad $PreviewLook[$opt.Theme].Swatch) "T" (T "Как в теме" "Theme"))
  foreach ($k in $WallPresets.Keys) { [void](& $addWall $k (& $grad $WallPresets[$k].Colors) "" $WallPresets[$k].Name) }
  [void](& $addWall "custom" $(& $grad @("#3A3B40", "#1E1F23")) "+" (T "Своя картинка…" "Your picture…"))
  $keepChip.IsChecked = $true
  if ($opt.Wall -ne "keep") {
    foreach ($c in $wallChips.Children) { if ([string]$c.Tag -eq [string]$opt.Wall) { $c.IsChecked = $true } }
  }
  & $wallText

  # ---------- акцент: кружки ----------
  $chips = & $get "AccentChips"
  $hexRow = & $get "HexRow"; $hexBox = & $get "HexBox"
  $addChip = {
    param($tag, $brush, $label, $tip)
    $rb = New-Object Windows.Controls.RadioButton
    $rb.Style = & $res "Chip"; $rb.GroupName = "accent"; $rb.Tag = $tag; $rb.Background = $brush; $rb.ToolTip = $tip
    if ($label) { $l = New-Object Windows.Controls.TextBlock; $l.Text = $label; $l.Foreground = & $solid (& $color "#FFFFFFFF"); $l.FontSize = 11; $l.FontWeight = [Windows.FontWeights]::Bold; $rb.Content = $l }
    $rb.Add_Checked({
      param($s)
      $t = [string]$s.Tag
      if ($t -eq "custom") {
        $hexRow.Visibility = "Visible"
        if ($hexBox.Text -match '^#[0-9a-fA-F]{6}$') { $opt.Accent = $hexBox.Text }
      } else {
        $hexRow.Visibility = "Collapsed"
        $opt.Accent = $t
      }
      & $applyLook
    })
    [void]$chips.Children.Add($rb)
    return $rb
  }
  $winChip = & $addChip "windows" (& $solid $winAccent) "W" (T "Как в Windows" "Windows accent")
  $presetChips = @{}
  foreach ($c in $AccentPresets) { $presetChips[$c] = & $addChip $c (& $solid (& $color $c)) "" $c }
  $rainbow = New-Object Windows.Media.LinearGradientBrush
  $rainbow.StartPoint = "0,0"; $rainbow.EndPoint = "1,1"
  foreach ($s in @(@("#FF453A", 0), @("#FFD60A", 0.35), @("#30D158", 0.6), @("#0A84FF", 1))) { $rainbow.GradientStops.Add((New-Object Windows.Media.GradientStop ((& $color $s[0]), $s[1]))) }
  $customChip = & $addChip "custom" $rainbow "+" (T "Свой цвет" "Custom")
  $hexBox.Add_TextChanged({
    if ($hexBox.Text -match '^#[0-9a-fA-F]{6}$') { $opt.Accent = $hexBox.Text.ToUpper(); & $applyLook }
  })
  if ($opt.Accent -eq "windows") { $winChip.IsChecked = $true }
  elseif ($presetChips.Contains([string]$opt.Accent)) { $presetChips[[string]$opt.Accent].IsChecked = $true }
  else { $hexBox.Text = [string]$opt.Accent; $customChip.IsChecked = $true }

  # ---------- режим и скругление ----------
  foreach ($pair in @(@("ModeKeep", "keep"), @("ModeAuto", "auto"), @("ModeLight", "light"), @("ModeDark", "dark"))) {
    $rb = & $get $pair[0]; $rb.Tag = $pair[1]
    if ($opt.Mode -eq $pair[1]) { $rb.IsChecked = $true }
    $rb.Add_Checked({ param($s) $opt.Mode = [string]$s.Tag })
  }
  foreach ($pair in @(@("CornTheme", "theme"), @("CornNone", "none"), @("CornSquare", "square"), @("CornStandard", "standard"), @("CornRound", "round"))) {
    $rb = & $get $pair[0]; $rb.Tag = $pair[1]
    if ($opt.Corners -eq $pair[1]) { $rb.IsChecked = $true }
    $rb.Add_Checked({ param($s) $opt.Corners = [string]$s.Tag; & $applyLook })
  }

  foreach ($pair in @(@("MotApple", "apple"), @("MotSmooth", "smooth"), @("MotSystem", "system"), @("MotOff", "off"))) {
    $rb = & $get $pair[0]; $rb.Tag = $pair[1]
    if ($opt.Motion -eq $pair[1]) { $rb.IsChecked = $true }
    $rb.Add_Checked({ param($s) $opt.Motion = [string]$s.Tag })
  }

  # ---------- функции ----------
  $flist = & $get "FeatureList"
  $features = @(
    @("NowBar",    (T "Плеер Now Bar" "Now Bar player"),           (T "Музыка из другой вкладки: обложка, пауза, назад/вперёд" "Music from another tab: cover, pause, prev/next")),
    @("Progress",  (T "Полоска загрузки" "Loading bar"),          (T "Тонкая линия под панелью, пока грузится страница" "Thin line under the toolbar while a page loads")),
    @("Center",    (T "Адрес по центру" "Centered address"),      (T "Пока адресная строка не в фокусе" "While the address bar is not focused")),
    @("Clock",     (T "Часы на новой вкладке" "New tab clock"),   (T "Большие часы и дата на стартовой странице" "Big clock and date on the start page")),
    @("Wallpaper", (T "Живые обои" "Animated wallpaper"),         (T "Медленное движение фона новой вкладки" "Slow motion of the new tab background")),
    @("Notes",     (T "Заметки" "Notes"),                       (T "Свой блокнот: Alt+Shift+N или меню ☰, заметки — файлы .md в выбранной папке" "Notebook: Alt+Shift+N or the ☰ menu, notes are .md files in a folder you pick")),
    @("Files",     (T "Открывать файлы в браузере" "Open files in the browser"), (T "Браузер появится в «Открыть с помощью» для Markdown, CSV, PDF, HTML, SVG, картинок, TXT и JSON, у файлов будут свои значки" "The browser shows up in “Open with” for Markdown, CSV, PDF, HTML, SVG, images, TXT and JSON, and the files get their own icons")),
    @("Pdf",       (T "Новый просмотрщик PDF" "New PDF viewer"),  (T "Панель, темы страниц, рисование как в Edge, своя палитра" "Toolbar, page themes, Edge-style ink, own palette"))
  )
  $first = $true
  foreach ($f in $features) {
    if (-not $first) { [void]$flist.Children.Add((& $sep)) }
    $first = $false
    $row = & $switchRow $f[1] $f[2] ([bool]$opt[$f[0]])
    $row.Box.Tag = $f[0]
    $row.Box.Add_Checked({ param($s) $opt[[string]$s.Tag] = $true; & $applyLook })
    $row.Box.Add_Unchecked({ param($s) $opt[[string]$s.Tag] = $false; & $applyLook })
    [void]$flist.Children.Add($row.Row)
  }

  # ---------- браузеры ----------
  $blist = & $get "BrowserList"
  $browserBoxes = @{}
  $first = $true
  foreach ($key in $found.Keys) {
    if (-not $first) { [void]$blist.Children.Add((& $sep)) }
    $first = $false
    $profiles = @(Get-Profiles $key)
    $hint = $found[$key]
    if ($profiles.Count -eq 0) { $hint += "`n" + (T "нет профиля — запустите браузер один раз" "no profile — start the browser once") }
    $row = & $switchRow $Browsers[$key].Name $hint ($profiles.Count -gt 0)
    if ($profiles.Count -eq 0) { $row.Box.IsEnabled = $false }
    $browserBoxes[$key] = $row.Box
    [void]$blist.Children.Add($row.Row)
  }
  if ($found.Count -eq 0) {
    $none = & $text (T "Не нашёл ни одного браузера на движке Firefox." "No Firefox-based browser found.") "RowTitle"
    $none.Margin = New-Object Windows.Thickness (18, 14, 18, 14)
    [void]$blist.Children.Add($none)
  }
  $missing = @($Browsers.Keys | Where-Object { -not $found.Contains($_) } | ForEach-Object { $Browsers[$_].Name })
  (& $get "NotFound").Text = $(if ($missing.Count) { (T "Не найдены: " "Not found: ") + ($missing -join ", ") } else { "" })
  $installed = Get-Installed
  $updBtn = & $get "UpdateBtn"
  if ($installed.Count) {
    $old = @($installed.Values | ForEach-Object { $_.Version } | Select-Object -Unique) -join ", "
    $updBtn.Content = (T "Обновить до v{0} (сейчас v{1}), настройки сохранятся" "Update to v{0} (now v{1}), settings are kept") -f $Version, $old
  }

  # ---------- страницы ----------
  $pages = @((& $get "Page1"), (& $get "Page2"), (& $get "Page3"))
  $steps = @((& $get "Step1"), (& $get "Step2"), (& $get "Step3"))
  $showPage = {
    param($n)
    $state.Page = $n
    for ($i = 0; $i -lt 3; $i++) {
      $pages[$i].Visibility = $(if ($i -eq $n - 1) { "Visible" } else { "Hidden" })
      $steps[$i].Foreground = $(if ($i -eq $n - 1) { & $res "Ink" } else { & $res "Muted" })
    }
    (& $get "BackBtn").Visibility = $(if ($n -gt 1) { "Visible" } else { "Hidden" })
    (& $get "UninstallBtn").Visibility = $(if ($n -eq 3) { "Visible" } else { "Hidden" })
    $updBtn.Visibility = $(if ($n -eq 1 -and $installed.Count -and -not $script:guiFinished) { "Visible" } else { "Collapsed" })
    (& $get "NextBtn").Content = $(if ($n -lt 3) { T "Далее" "Next" } else { T "Установить" "Install" })
    if ($n -eq 3) {
      $acc = $(if ($opt.Accent -eq "windows") { T "акцент Windows" "Windows accent" } else { $opt.Accent })
      (& $get "Summary").Text = (T "Тема: " "Theme: ") + $Themes[$opt.Theme].Name + " · " + $acc + $(if ($opt.Pdf) { T " · с просмотрщиком PDF" " · with PDF viewer" } else { "" })
    }
  }
  (& $get "Step1").Add_Click({ & $showPage 1 })
  (& $get "Step2").Add_Click({ & $showPage 2 })
  (& $get "Step3").Add_Click({ & $showPage 3 })
  (& $get "BackBtn").Add_Click({ if ($state.Page -gt 1) { & $showPage ($state.Page - 1) } })

  # на ноутбуке с масштабом 125–150 % окно выше экрана: страницы прокручиваются, шапка и кнопки на месте.
  # ~320 — заголовок окна, шапка, шаги и кнопки внизу
  (& $get "PageScroll").MaxHeight = [math]::Max(240, [Windows.SystemParameters]::WorkArea.Height - 320)
  $script:GuiLog = & $get "Log"
  (& $get "DragArea").Add_MouseLeftButtonDown({ try { $window.DragMove() } catch {} })
  (& $get "CloseBtn").Add_Click({ $window.Close() })
  (& $get "DoneBtn").Add_Click({ $window.Close() })

  $showDone = {
    param($action)
    $main = & $get "MainPanel"; $done = & $get "DonePanel"
    (& $get "DoneTitle").Text = $(if ($action -eq "install") { T "Готово!" "All set!" } elseif ($action -eq "update") { (T "Обновлено до v{0}" "Updated to v{0}") -f $Version } else { T "Оформление удалено" "Theme removed" })
    (& $get "DoneText").Text = $(if ($action -eq "update") { T "Перезапустите браузер. Тема и настройки остались прежними." "Restart the browser. Your theme and settings are unchanged." } elseif ($action -eq "install") { T "Откройте браузер — он уже в новом виде. Поменять тему или настройки можно, запустив установщик ещё раз." "Open the browser — it already has the new look. Run setup again to change the theme or settings." } else { T "После перезапуска браузер выглядит как раньше." "The browser looks as before after a restart." })
    $filesBtn = & $get "DoneFilesBtn"
    $filesBtn.Visibility = $(if ($action -ne "uninstall" -and $script:FilesRegistered) { "Visible" } else { "Collapsed" })
    $done.MinHeight = $main.ActualHeight
    $main.Visibility = "Collapsed"
    $done.Visibility = "Visible"
    $done.Opacity = 1
  }
  (& $get "DoneFilesBtn").Add_Click({ Start-Process "ms-settings:defaultapps?registeredAppUser=Hand%20Design" })
  (& $get "DoneLogBtn").Add_Click({
    (& $get "DonePanel").Visibility = "Collapsed"
    (& $get "MainPanel").Visibility = "Visible"
    & $showPage 3
    (& $get "NextBtn").Content = T "Закрыть" "Close"
  })

  $run = {
    param($action)
    if ($script:guiFinished) { $window.Close(); return }
    $keys = $(if ($action -eq "update") { @($installed.Keys) } else { @($browserBoxes.Keys | Where-Object { $browserBoxes[$_].IsChecked }) })
    if ($keys.Count -eq 0) {
      [System.Windows.MessageBox]::Show((T "Включите хотя бы один браузер." "Turn on at least one browser."), "Hand Design") | Out-Null
      return
    }
    # порядок как в списке браузеров
    $keys = @($Browsers.Keys | Where-Object { $keys -contains $_ })
    if ($action -eq "update") { & $showPage 3 }
    (& $get "LogBox").Visibility = "Visible"
    $script:GuiLog.Text = ""
    $btn = & $get "NextBtn"
    $btn.IsEnabled = $false; $updBtn.IsEnabled = $false; (& $get "UninstallBtn").IsEnabled = $false; (& $get "BackBtn").IsEnabled = $false
    $btn.Content = $(if ($action -eq "install") { T "Устанавливаю…" "Installing…" } elseif ($action -eq "update") { T "Обновляю…" "Updating…" } else { T "Удаляю…" "Removing…" })
    $ok = Invoke-Modern $action $keys $(if ($action -eq "update") { $installed } else { $opt })
    if ($ok) {
      $script:guiFinished = $true
      $btn.IsEnabled = $true
      & $showDone $action
    } else {
      Say ""
      Say (T "Что-то пошло не так — подробности выше." "Something went wrong — see above.")
      $btn.Content = T "Попробовать ещё раз" "Try again"
      $btn.IsEnabled = $true; $updBtn.IsEnabled = $true; (& $get "UninstallBtn").IsEnabled = $true; (& $get "BackBtn").IsEnabled = $true
    }
  }
  $script:guiFinished = $false
  (& $get "NextBtn").Add_Click({ if ($state.Page -lt 3 -and -not $script:guiFinished) { & $showPage ($state.Page + 1) } else { & $run "install" } })
  (& $get "UninstallBtn").Add_Click({ & $run "uninstall" })
  $updBtn.Add_Click({ & $run "update" })

  # ---------- язык ----------
  $langBtn = & $get "LangBtn"; $langPopup = & $get "LangPopup"; $langList = & $get "LangList"
  $langBtn.Content = $Languages[$script:LangCode]
  foreach ($code in $Languages.Keys) {
    $b = New-Object Windows.Controls.Button
    $b.Style = & $res "Link"
    $b.HorizontalAlignment = "Stretch"
    $b.Foreground = $(if ($code -eq $script:LangCode) { $window.Resources["Accent"] } else { & $res "Ink" })
    $b.FontSize = 14
    $b.Content = $Languages[$code] + $(if ($code -eq $script:LangCode) { "  ✓" } else { "" })
    $b.Tag = $code
    $b.Add_Click({
      param($s)
      $langPopup.IsOpen = $false
      $code = [string]$s.Tag
      if ($code -eq $script:LangCode) { return }
      Set-Lang $code
      # окно собирается заново на новом языке, выбранное сохраняется
      $script:GuiOpt = $opt; $script:GuiPage = $state.Page; $script:GuiReopen = $true
      $window.Close()
    })
    [void]$langList.Children.Add($b)
  }
  $langBtn.Add_Click({ $langPopup.IsOpen = -not $langPopup.IsOpen })

  & $applyLook
  & $showPage $(if ($script:GuiPage) { $script:GuiPage } else { 1 })
  $script:GuiPage = 0
  [void]$window.ShowDialog()
}

# ================================================================ запуск
if (-not $SkipAdmin -and -not (Test-Admin)) {
  $argList = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$PSCommandPath`"",
               "-Action", $Action, "-Target", $Target, "-Theme", $Theme, "-Pdf", $Pdf,
               "-Accent", $Accent, "-Mode", $Mode, "-Corners", $Corners, "-Motion", $Motion, "-Wall", "`"$Wall`"", "-Features", "`"$Features`"",
               "-UserAppData", "`"$UserAppData`"", "-Lang", $(if ($Lang -eq "ask") { "ask" } else { $script:LangCode }))
  if ($Gui) { $argList = @("-STA", "-WindowStyle", "Hidden") + $argList + @("-Gui") }
  else { Write-Host (T "Нужны права администратора (чтобы положить загрузчик в папку браузера). Сейчас Windows спросит разрешение..." "Administrator rights are needed. Windows will ask now...") -ForegroundColor Yellow }
  try {
    $p = Start-Process (Join-Path $PSHOME "powershell.exe") -Verb RunAs -ArgumentList $argList -Wait -PassThru
    exit $p.ExitCode
  } catch {
    Write-Host (T "Без прав администратора установить не получится." "Cannot continue without administrator rights.") -ForegroundColor Red
    exit 1
  }
}

# exe распаковал установщик в Program Files\Hand Design\Setup: после закрытия окна убираем эту копию
function Remove-SetupCopy {
  $setup = Join-Path $env:ProgramFiles "Hand Design\Setup"
  if ((Split-Path $Here -Parent) -ne $setup) { return }
  $cmd = Join-Path $env:SystemRoot "System32\cmd.exe"
  $ping = Join-Path $env:SystemRoot "System32\ping.exe"
  Start-Process $cmd -ArgumentList "/c `"$ping`" -n 3 127.0.0.1 >nul & rmdir /s /q `"$setup`" & rmdir `"$(Split-Path $setup -Parent)`"" -WindowStyle Hidden -WorkingDirectory $env:SystemRoot
}

if ($Gui) {
  try {
    do {
      $script:GuiReopen = $false
      Show-Gui
    } while ($script:GuiReopen)
  } catch {
    try {
      Add-Type -AssemblyName System.Windows.Forms
      [System.Windows.Forms.MessageBox]::Show((T "Окно установщика не открылось. Запустите install.cmd — он сделает то же самое в консоли.`n`n" "The setup window failed to open. Run install.cmd instead.`n`n") + $_.Exception.Message, "Hand Design") | Out-Null
    } catch {}
    Remove-SetupCopy
    exit 1
  }
  Remove-SetupCopy
  exit 0
}

# ---------------- консольный режим ----------------
Select-Language -Console
Say ""
Say "Hand Design $Version" Cyan
$latest = Get-LatestRelease
if (Test-Newer $latest) { Say (((T "Есть новая версия v{0}: " "New version v{0} available: ") -f $latest) + $ReleasesPage) Yellow }
if ($found.Count -eq 0) {
  Say (T "Не нашёл ни одного браузера на движке Firefox (Floorp, Firefox, LibreWolf, Waterfox, Zen, Mercury)." "No Firefox-based browser found.") Red
  if (-not $SkipAdmin) { Read-Host (T "Нажмите Enter" "Press Enter") | Out-Null }
  exit 1
}
$keys = @()
$installed = $null
if ($Action -eq "update") {
  $installed = Get-Installed
  if ($installed.Count -eq 0) {
    Say (T "Hand Design ещё не установлен — запустите установку." "Hand Design is not installed yet — run the install.") Red
    if (-not $SkipAdmin) { Read-Host (T "Нажмите Enter" "Press Enter") | Out-Null }
    exit 1
  }
  $keys = @($installed.Keys)
  if ($Target -notin @("ask", "all", "both")) { $keys = @($Target -split "," | ForEach-Object { $_.Trim() } | Where-Object { $installed.Contains($_) }) }
} elseif ($Target -eq "ask") {
  Say $(if ($Action -eq "install") { T "Куда установить?" "Install into:" } else { T "Откуда удалить?" "Remove from:" })
  $menu = @($found.Keys)
  for ($i = 0; $i -lt $menu.Count; $i++) { Say ("  {0}. {1}  ({2})" -f ($i + 1), $Browsers[$menu[$i]].Name, $found[$menu[$i]]) }
  if ($menu.Count -gt 1) { Say ("  {0}. {1}" -f ($menu.Count + 1), (T "Все" "All")) }
  $choice = 0
  if ($menu.Count -eq 1) { $choice = 1 } else {
    while ($choice -lt 1 -or $choice -gt $menu.Count + 1) { [int]::TryParse((Read-Host (T "Введите номер" "Enter a number")), [ref]$choice) | Out-Null }
  }
  $keys = $(if ($choice -eq $menu.Count + 1) { $menu } else { @($menu[$choice - 1]) })
} elseif ($Target -in @("all", "both")) {
  $keys = @($found.Keys)
} else {
  $keys = @($Target -split "," | ForEach-Object { $_.Trim() } | Where-Object { $Browsers.Contains($_) })
}

$o = New-Options
if ($Action -eq "install") {
  if ($Theme -eq "ask") {
    Say (T "Какая тема?" "Which theme?")
    $tk = @($Themes.Keys)
    for ($i = 0; $i -lt $tk.Count; $i++) { Say ("  {0}. {1} — {2}" -f ($i + 1), $Themes[$tk[$i]].Name, $Themes[$tk[$i]].Desc) }
    $c = 0
    while ($c -lt 1 -or $c -gt $tk.Count) { [int]::TryParse((Read-Host (T "Введите номер" "Enter a number")), [ref]$c) | Out-Null }
    $Theme = $tk[$c - 1]
  }
  if ($Pdf -eq "ask") {
    $a = Read-Host (T "Поставить новый просмотрщик PDF (панель, темы страниц, рисование как в Edge)? [Д/н]" "Install the new PDF viewer (toolbar, page themes, Edge-style ink)? [Y/n]")
    $Pdf = if ($a -match '^[nNнНhH否]') { "no" } else { "yes" }
  }
  $o.Theme = $Theme
  $o.Pdf = ($Pdf -ne "no")
  $o.Accent = $(if ($Accent -match '^#[0-9a-fA-F]{6}$') { $Accent.ToUpper() } else { "windows" })
  $o.Mode = $Mode
  $o.Corners = $Corners
  $o.Motion = $Motion
  if ($Wall -match '[\\/.]') { $o.WallFile = $Wall; $o.Wall = "custom" } else { $o.Wall = $Wall }
  $on = @($Features -split "," | ForEach-Object { $_.Trim().ToLower() })
  $o.NowBar = $on -contains "nowbar"; $o.Progress = $on -contains "progress"; $o.Center = $on -contains "center"
  $o.Clock = $on -contains "clock"; $o.Wallpaper = $on -contains "wallpaper"; $o.Notes = $on -contains "notes"; $o.Files = $on -contains "files"
}
$ok = Invoke-Modern $Action $keys $(if ($installed) { $installed } else { $o })
Say ""
if ($Action -ne "uninstall") { Say (T "Готово! Откройте браузер." "Done! Start the browser.") Green }
else { Say (T "Готово. После перезапуска браузер выглядит как раньше." "Done. The browser looks as before after a restart.") Green }
if (-not $SkipAdmin) { Say ""; Read-Host (T "Нажмите Enter, чтобы закрыть окно" "Press Enter to close") | Out-Null }
if ($ok) { exit 0 } else { exit 1 }
