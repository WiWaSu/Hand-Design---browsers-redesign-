# Изменения / Changelog

> Журнал версии для **Firefox и его форков**. Версия для Chromium — [chrome/CHANGELOG.md](../chrome/CHANGELOG.md).
> Firefox edition changelog. Chromium edition: [chrome/CHANGELOG.md](../chrome/CHANGELOG.md).

> С версии 1.20.2 проект называется **Hand Design** (1.14–1.20.1 — Redesigned Fox, раньше — Floorp Modern).

Версия установщика видна в заголовке окна, в консоли и в файле
`chrome\floorp-modern-version.txt` профиля после установки.
The installer version is shown in the setup window, the console and
`chrome\floorp-modern-version.txt` in the profile.

## 3.3.0 — 2026-12-03

**English summary:** Updates are now authenticated: latest.json is signed with the author's Ed25519 key, Hand Design announces only versions with a valid signature, and "Download" fetches the installer itself and saves it only if its SHA-256 matches the signed value. Custom widgets get more limits: DNS prefetching and preconnect are off in the whole browser while a page with custom widgets is open (nested frames could leak a server name), hd.fetch is limited to 30 requests and 5 MB a minute, and a widget whose file changed outside Hand Design does not run until you check it. The .exe refuses to install when administrator rights were given by another account and cleans up its setup folder. Notes keep a draft of unsaved text and offer to restore it after a crash, and retry saving when the folder is unavailable. The Hand Design tab group no longer piles up closed copies and keeps one group per Floorp workspace; restored PDF and Markdown tabs show the right icon right away. The "Recently closed" widget works again in Firefox 160. Files opened with the browser get their own Explorer icons (PDF, Markdown, CSV, HTML, SVG, images, TXT, JSON). New in the window: a clearer "Open app" request, a camera and microphone request that says what the site gets, a print window that always opens with the main settings only, a Print button in the Markdown viewer with a light page even in dark themes, and a performance mode in Studio that turns off animations and blur. The per-site VPN switch from before Firefox 161 is back. Fixed: wallpapers on the Hand Design new tab, and printing from the image editor.

- Подлинность обновлений:
  - `latest.json` подписан ключом Ed25519 автора, открытый ключ встроен в Hand Design. О новой версии Hand Design сообщает, только если подпись верна, так что подменённый файл не выдаст себя за обновление, даже если кто-то получит доступ к репозиторию.
  - «Скачать» в уведомлении и в Studio сам качает установщик, сверяет SHA-256 с подписанным и кладёт файл в «Загрузки», только если всё совпало. Иначе показывает, что не так, и ничего не сохраняет.
- Свои виджеты:
  - Вложенная рамка внутри виджета могла выдать имя сервера через DNS: на неё не действовал запрет предварительного поиска. Теперь, пока открыта страница со своими виджетами, во всём браузере выключены и `preconnect`, и предварительный поиск DNS. Это значения по умолчанию, в профиль они не пишутся и возвращаются сами. Если вы меняли эти настройки сами, они не трогаются.
  - `hd.fetch` — не больше 30 запросов и 5 МБ в минуту на виджет, считаются настоящие байты ответа. Ответ больше 1 МБ обрывается на лимите, а не скачивается целиком.
  - Страховка на уровне сети: браузер отменяет любой запрос из рамки своего виджета, если адрес не объявил ни один свой виджет. Firefox иногда начинал загружать картинки из `srcset` и `<picture>` раньше, чем применял правила рамки, и такой запрос мог уйти на чужой сервер.
  - `hd.fetch` не идёт по перенаправлениям. Раньше открытый редирект на объявленном сервере позволял виджету отправить запрос на любой адрес.
  - Если файл виджета изменили не через Hand Design, виджет не запускается и предлагает его проверить.
  - `hd.store.set` сохраняет и объекты, не только числа и строки.
- Установщик:
  - Если права администратора ввели от имени другой учётной записи, `.exe` говорит об этом и не ставит Hand Design в чужие профили.
  - После закрытия окна установщика `.exe` убирает за собой `C:\Program Files\Hand Design\Setup`.
- Заметки:
  - Несохранённый текст держится в черновике. Если браузер закрылся раньше, чем заметка записалась, при открытии Hand Design предложит восстановить её.
  - Если папка недоступна (флешка, OneDrive без сети), сохранение повторяется само через 5, 10, 20 секунд и дальше, текст при этом остаётся в черновике.
- Вкладки и группы:
  - Группа «Hand Design» больше не копит закрытые копии в «Недавно закрытых».
  - Во Floorp у каждого рабочего пространства своя группа «Hand Design»: вкладка больше не уезжает в группу из другого пространства.
  - Вкладки PDF и Markdown, восстановленные после перезапуска, сразу показывают синий значок, а не значок из старой сессии.
  - Firefox 160 перенёс `SessionStore`, и из-за этого не работал виджет «Недавно закрытые», а спящие вкладки могли выпадать из группы. Исправлено.
- В вертикальных вкладках заголовок обычной группы нажимался только по названию, хотя подсвечивалась вся строка. Теперь группа сворачивается щелчком в любом месте строки.
- Свои значки файлов в Проводнике: цветной листок с белым знаком для Markdown, CSV, PDF, HTML, SVG, картинок, TXT и JSON. В мелких размерах остаются цвет и знак, в крупных добавляется подпись. Установщик (галочка «Открывать файлы в браузере») ставит их типам Hand Design и типам HTML и PDF самого браузера, а в «Открыть с помощью» браузер теперь есть и для HTML, SVG, картинок, TXT и JSON. Приложения по умолчанию по-прежнему выбираете вы сами в Параметрах. При удалении прежние значки возвращаются. Если Firefox при обновлении вернёт свой значок, Hand Design поставит свой заново при следующем обновлении.
- На новой вкладке Hand Design обои не выбирались: щелчок записывал выбор, но страница его не видела и оставляла прежний фон. Firefox не передаёт строковые настройки в процесс, где работает эта страница, поэтому теперь она спрашивает выбранные обои у браузера. Другие открытые новые вкладки подхватывают выбор, когда на них переключаешься.
- Печать из редактора картинок раньше отправляла на лист страницу редактора: кусок панели с ползунком и масштабом, картинку в масштабе окна, обрезанную по его высоте. Теперь печатается только картинка со всеми правками, целиком и вписанная в лист.
- В панели VPN снова есть переключатель, который выключает VPN на открытом сайте. В Firefox 161 его заменили «Правилами для сайтов». Вернуть их можно в Studio → Меню.
- Окно «Открыть приложение» переделано. Сверху короткий вопрос («Открыть «Claude»?») и строка о том, какой сайт просит. «Другое приложение» теперь кнопка, а не ссылка. Галочка говорит прямо: «Больше не спрашивать для claude.ai».
- В запросе камеры и микрофона под вопросом есть пояснение: что сайт будет видеть или слышать и где потом выключить доступ. Устройства показаны карточками.
- Окно печати всегда открывается с главными настройками: принтер, копии, ориентация, страницы, цвет. Остальное лежит под «Все настройки». Раньше Firefox запоминал, что их раскрыли, и показывал все сразу. Подписи «Книжная» и «Альбомная» больше не обрезаются. Панель настроек и листалка страниц под предпросмотром оформлены в цветах темы: подписи приглушены, поля и кнопки скруглены, листалка стала таблеткой вместо серой полоски с рамками.
- В просмотре Markdown появилась кнопка «Печать». На листе только сам документ, без панелей, в светлых цветах даже при тёмной теме. Заголовки не отрываются от текста, таблицы и блоки кода не режутся между страницами.
- Режим производительности в Studio → Система. Он убирает анимации и размытие в окне браузера, в меню и на страницах Hand Design. Сайты не меняются.
- Автотесты лежат в папке `tests/` репозитория: проверки безопасности виджетов, подписи обновлений, группы вкладок и черновиков Заметок. Их прогоняют в Floorp и Firefox перед каждым релизом. В установочный `.zip` они не входят: им нужна папка с исходниками.

## 3.2.0 — 2026-11-27

**English summary:** Security fixes for custom widgets on the Hand Design new tab and for the installer. A custom widget could put content before its security policy, so the policy did not apply and the widget could send data to any server. The policy now always comes first, pictures load only from the addresses the widget declared, and a widget can no longer send data out by changing its own address. A widget opens a link only right after you click inside it. Widgets also never got answers from `hd.store.get` and `hd.fetch`; that works now. Widgets can no longer leak a server name through DNS prefetching or preconnect. The installer starts PowerShell by its full path, the .exe asks for administrator rights at start and runs the installer from Program Files, update links lead only to this repository, and release notes list SHA-256 hashes. The bookmarks bar drops the pill around every bookmark: items are plain until hovered, folders get an accent icon and a small arrow, and a thin line separates folders from sites. The image editor takes an exact brush size, opens with the select tool, and can place another picture on top that you move and resize. Images dropped into the browser open in the editor. Markdown and PDF files join the Hand Design tab group, PDFs get the blue document icon, and the group survives a browser restart. Site icons in the Ctrl+Tab switcher are sharp.

- Свои виджеты на новой вкладке Hand Design:
  - Если код виджета начинался не с `<head>`, правила безопасности рамки оказывались не на своём месте, и браузер их не применял. Такой виджет мог загрузить картинку, шрифт, стиль или видео с любого сервера и передать в адресе что угодно. Теперь правила всегда стоят первыми в документе виджета.
  - Картинки виджет берёт только из `data:`, `blob:` и со своих объявленных адресов. Раньше — с любого https-сервера.
  - Новая вкладка запрещает рамкам переходить на другие адреса, так что вынести данные сменой своего адреса виджет не может.
  - `hd.open` открывает ссылку только сразу после щелчка внутри этого виджета, один щелчок — одна ссылка. Раньше виджет мог открывать вкладки сам, без вашего действия.
  - Ответы на `hd.store.get`, `hd.fetch` и `hd.open` до виджета не доходили, смена темы и настроек тоже. Теперь доходят, а `hd.store.set` сохраняет и объекты, не только числа и строки.
- Установщик запускает PowerShell по полному пути в `System32`. Раньше `.exe` сначала искал `powershell.exe` в своей папке, обычно это «Загрузки», и мог запустить подложенный туда файл. То же исправлено в `Setup.cmd`, `install.cmd`, `update.cmd` и `uninstall.cmd`.
- Ссылки «Скачать» и «Что нового» в уведомлении об обновлении ведут только на страницы репозитория Hand Design на GitHub.
- Свои виджеты больше не могут выдать имя сервера через DNS. Предварительный поиск DNS (`dns-prefetch` и ссылки) в документе виджета выключен, а `<link rel="preconnect">`, на который браузер не распространяет правила безопасности, выключен во всём браузере, пока открыта страница со своими виджетами. Настройка не записывается в профиль и возвращается сама.
- `.exe` сразу просит права администратора, распаковывает установщик в `C:\Program Files\Hand Design\Setup` и запускает оттуда. Раньше он распаковывал файлы в папку пользователя, и программа, уже работающая от вашего имени, могла подменить их до того, как вы разрешите права администратора.
- В заметках к релизу и в `latest.json` есть SHA-256 `.exe` и `.zip`, скачанный файл можно сверить.
- Панель закладок без «таблеток»: закладки стоят без рамок и фона, подсветка появляется только под курсором. У папок значок в цвете акцента и стрелка, между папками и сайтами тонкая черта.
- Редактор картинок:
  - Толщина задаётся точно: ползунок до 60 и поле с числом до 200 вместо трёх кнопок. У выделенной линии, рамки или текста толщина меняется сразу.
  - При открытии выбран инструмент «Выбрать и двигать», а не стрелка.
  - Поверх открытой картинки можно положить другую: `Ctrl+V`, перетащить файл в окно или кнопка «Вставить картинку поверх». Вставленная картинка двигается, тянется за уголок с сохранением пропорций и поворачивается вместе с основной.
- Картинка с диска, перетащенная в окно браузера, открывается в редакторе Hand Design, если он включён в Studio. Раньше открывался обычный просмотр картинки без правки.
- Markdown и PDF с диска тоже попадают в группу вкладок «Hand Design». У PDF на вкладке синий значок, как у остальных документов.
- Группа «Hand Design» держится после перезапуска браузера. Раньше вкладки выпадали из неё и возвращались, только когда на них нажмёшь.
- Studio: заголовок «Начало» больше не залезает под карточку темы.
- Значки сайтов в окне Ctrl+Tab больше не мутные: раньше туда растягивался значок размером со значок вкладки, теперь он рисуется под свой размер. Особенно заметно на значках Hand Design.

## 3.1.0 — 2026-11-26

**English summary:** A Hand Design new tab with widgets (Studio → New tab): clock, search, shortcuts and wallpaper in the current theme plus 16 widgets you can drag anywhere and resize, drawn in the style of each theme (the calendar keeps events by day, the note widget edits and adds tasks in place), and your own widgets from an .html file that run in an isolated frame. A “Notes and documents” side panel for the Floorp and Firefox sidebars, with search, recent and pinned notes, recent files and a quick note to Inbox, plus an optional toolbar button. Hand Design pages (Notes, Documents, Studio, tables, image editor) gather in one special “Hand Design” tab group with an H badge in the theme color. The Documents page is now one place for every file Hand Design works with: Markdown, tables, PDFs and images you've opened, grouped by day, with type filters, pinned files on top and search by name and inside .md and .csv. PDFs show the page you stopped on. The window buttons no longer drift off their place at 125–150% display scaling in Floorp; they are a bit larger now and line up with the tabs, and in Firefox they and the tab close button are normal size again. Small icons in the Midnight, Night Drive, Synthwave, Aero, Rose, Terminal and Cyberpunk packs are sharp again, and the VPN panel shows a proper status icon instead of a dark square.

- Страница «Документы» собирает все файлы, с которыми работает Hand Design: Markdown, таблицы, PDF и картинки. Раньше там были только .md и .csv.
  - PDF с диска попадают в список сами, рядом видно, на какой странице вы остановились: «стр. 14 из 40».
  - Недавние разложены по дням: сегодня, вчера, на этой неделе, раньше. Сверху фильтры: все, Markdown, таблицы, PDF, картинки.
  - Файл можно закрепить булавкой у строки, закреплённые стоят карточками над списком и не выпадают из него.
  - Поиск сверху (`Ctrl+K`) ищет по имени, а в .md и .csv ещё и по тексту. Найденное показано куском строки с подсвеченным словом.
  - У строки кнопки «Закрепить», «Показать в папке» и «Убрать из списка». Если файл удалили или перенесли, строка пишет «Файл не найден».
  - «Открыть файл» принимает документы, таблицы, PDF и картинки.
- Своя новая вкладка с виджетами. Включается в Studio → Новая вкладка → «Своя новая вкладка с виджетами».
  - На ней часы, поиск, ярлыки сайтов и обои в оформлении текущей темы. Детали тем (часы Nothing, окно Retro 98, фон Night Drive и другие) и настройки Studio для новой вкладки работают и здесь.
  - Кнопка «Виджеты» справа внизу включает правку. Виджеты перетаскиваются куда угодно, размер меняется за уголок, крестик убирает. Часы, поиск и ярлыки тоже двигаются, меняют размер за уголок и убираются: у поиска меняются ширина и высота, часы и ярлыки масштабируются. Сетку выравнивания можно выключить, «Сбросить» возвращает вкладку как было.
  - 16 виджетов:
    - погода: сейчас, по часам, на неделю, «ощущается»;
    - часы мира;
    - календарь: события по дням (точка под числом, список и поле под сеткой), «через 3 дня» у выбранного дня, ближайшее событие, кнопка «Сегодня», месяц листается колесом мыши, видны дни соседних месяцев, по желанию номера недель и неделя с воскресенья;
    - обратный отсчёт до даты;
    - заметка из Заметок: галочки отмечаются прямо на виджете, счётчик задач, правка текста карандашом, поле внизу дописывает задачу или строку, выполненные можно скрыть; без выбранной заметки виджет сразу показывает последние заметки;
    - список дел;
    - последние документы;
    - папка закладок;
    - недавно закрытые вкладки;
    - музыка из любой вкладки с кнопками;
    - таймер: любое время прямо на виджете (часы, минуты, секунды, колёсиком мыши), быстрые кнопки от 1 минуты до часа, «+1 мин», пауза, в конце три сигнала и мигающая карточка до «Стоп», режим «Помидор»;
    - секундомер с сотыми и кругами, лучший и худший круг подсвечены;
    - лента RSS;
    - курсы валют;
    - свой текст;
    - картинка с компьютера.
  - Виджеты рисуются в стиле темы: стекло в iOS, Aero, Night Drive, Midnight и Ocean; окна с синим заголовком в Retro 98; моноширинный шрифт и красная точка в Nothing; фосфор в Terminal; бумага в Paper; неон в Cyberpunk и Synthwave.
  - Свой виджет — один файл .html: вставьте код или откройте файл. Его можно написать самому или попросить нейросеть: кнопка «i» в окне своего виджета копирует задание для неё, это же задание есть в README. Свой виджет работает в изолированной рамке: без доступа к странице, браузеру и файлам, в интернет — только по адресам, которые он объявил и которые вы видите до добавления.
  - Пока своя вкладка включена, виджеты новой вкладки самого браузера (погода Firefox и другие) не используются.
  - В интернет ходят только погода (Open-Meteo), курсы (open.er-api.com), RSS и свои виджеты, и только когда вы их добавили. Подробно — в [SECURITY.md](../SECURITY.md).
- Боковая панель «Заметки и документы». Во Floorp она сама добавляется в его боковую панель, в Firefox — в боковую панель Firefox.
  - Наверху переключатель «Заметки / Документы» и поиск. Заметки ищутся по названию и по тексту.
  - Закреплённые заметки сверху, ниже недавние: у каждой первая строка, папка, время правки и, у списков дел, сколько задач отмечено.
  - Документы — те же файлы, что на странице «Документы», у PDF видна страница, на которой вы остановились.
  - Внизу быстрая заметка: Enter дописывает строку с датой в заметку «Входящие». Кнопка «ссылка на страницу» вставляет название и адрес открытой страницы.
  - Заметка или файл открываются во вкладке, панель остаётся рядом.
  - Studio → Функции → Боковая панель: панель выключается, а кнопку для неё можно поставить на панель инструментов.
- Вкладки Hand Design собираются в одну группу «Hand Design»: Заметки, Документы, Studio, таблицы и редактор картинок больше не теряются среди сайтов. У группы свой ярлык с буквой H в цвете темы, её не спутать с обычными группами. Если во вкладке группы открыть сайт, вкладка сама выходит из группы, а чужую вкладку в неё не добавить ни перетаскиванием, ни через меню. В вертикальных вкладках ярлык компактный, со стрелкой свёртывания, в узкой панели — квадрат с H. В списке свёрнутой группы у вкладок их значки, а не глобусы. Выключается в Studio → Вкладки → «Вкладки Hand Design в своей группе». Работает там, где браузер умеет группы вкладок.
- Кнопки окна справа сверху (свернуть, развернуть, закрыть): значки растягивались на всю кнопку и съезжали вправо и вниз. Крестик вылезал за свою красную подсветку и обрезался у края экрана. Так было в Firefox всегда, а во Floorp при масштабе Windows больше 100 %, в окне и на весь экран. Теперь значок стоит ровно по центру кнопки при любом масштабе. Значки стали чуть крупнее, кнопки высотой со строку вкладок, и значки на одной линии с вкладками. Крестик на вкладке в Firefox тоже стал обычного размера и нарисован значком выбранного набора.
- В превью вкладки при наведении у своей новой вкладки больше нет подписи «handdesign», а у Заметок, Документов и Studio вместо «handdesign» и «fmstudio» написано «Hand Design».
- Панель VPN Firefox и Floorp: вместо значка состояния был тёмный квадрат. Теперь там значок из выбранного набора в цвете состояния: зелёный щит, когда VPN включён или отключён для сайта, предупреждение при ошибке.
- Значки паков Midnight, Night Drive, Synthwave, Aero, Rose, Terminal и Cyberpunk на мелком размере были мутными: полые линии, свечение и ореол сливались в кашу. Теперь значок до 26 пикселей рисуется обычной чёткой линией, а крупный остаётся как в паке.
- Панель инструментов в Заметках и в просмотрщике Markdown была пустой: вместо значков стояли тонкие чёрточки. Значки снова на месте.

## 3.0.0 — 2026-11-25

**English summary:** Notes can import from Notion (Markdown & CSV export), Evernote (.enex), Google Keep (Google Takeout) and any folder of Markdown files such as an Obsidian vault or a Joplin export. Imported notes land in their own folder under Import, links between pages turn into [[links]], images and attachments come along, tags and dates become note properties. The quick switcher (Ctrl+O) got a proper look, and a note with properties now opens with them shown as a card instead of raw text. The password manager opens as a compact window next to the button you pressed instead of a separate tab: search, copy, show, edit, add and delete passwords, with an optional primary password and a lock button. Now Bar hides while the video plays in a picture-in-picture window. Studio is redesigned: sections in a sidebar, search across all settings, a theme gallery, plain-language labels and hints, and a live preview on the side that shows every change and highlights where the hovered setting lives in the window. Every theme now has its own icon pack (24 in all) that redraws every icon in the browser and in Hand Design; any pack can be used with any theme (Studio → Icons), and it switches instantly.

- Импорт заметок: кнопка со стрелкой внизу списка заметок, рядом с «Сменить папку». Откуда можно забрать:
  - Notion — экспорт «Markdown & CSV» (файл .zip). Страницы и подстраницы сохраняют вложенность, ссылки между ними становятся `[[ссылками]]`, длинные номера из названий убираются, базы данных превращаются в заметки с таблицей, картинки переносятся.
  - Evernote — экспорт блокнота (файл .enex). Сохраняются оформление, списки, чекбоксы, таблицы, картинки и вложения, а также теги, даты создания и изменения и адрес источника.
  - Google Keep — архив Google Takeout (файл .zip). Списки становятся чекбоксами, ярлыки — тегами, картинки переносятся, архивные заметки уходят в папку «Архив», закреплённые остаются закреплёнными. Удалённые заметки пропускаются.
  - Папка с файлами .md — хранилище Obsidian, экспорт Joplin в Markdown и любые другие заметки в Markdown. Служебные папки вроде `.obsidian` не копируются.
- Импортированное ложится в отдельную папку «Импорт/Notion», «Импорт/Evernote» и так далее. Повторный импорт идёт в новую папку и ничего не перезаписывает.
- Быстрый переход по заметкам (`Ctrl+O`) получил нормальный вид: окно по центру с полем поиска и списком. Раньше список выводился без оформления внизу страницы.
- Заметка со свойствами (`---` в начале файла) открывается с ними в виде карточки. Раньше курсор вставал в начало, и свойства показывались сырым текстом.
- Менеджер паролей открывается компактным окном, а не отдельной вкладкой. Окно встаёт у края с той стороны, где нажата кнопка: ключ в боковой панели Floorp внизу справа — окно внизу справа, пункт «Пароли» в меню ☰ — вверху справа.
  - Сверху поиск, ниже пароли для открытого сайта, потом все остальные. Пароль копируется прямо из списка.
  - В карточке пароля: копирование логина и пароля, показ пароля, «Изменить», «Удалить» с подтверждением, переход на сайт.
  - Кнопки в заголовке: добавить пароль, настройки паролей, «Развернуть» (полный менеджер во вкладке), закрыть. Размер окна меняется уголком и запоминается.
  - Перед показом или копированием пароля браузер, как и раньше, просит пароль Windows.
  - Пароли и так хранятся зашифрованными. По желанию можно задать основной пароль, тогда без него их не откроет ни другой браузер, ни другая программа на компьютере. Когда он задан, в заголовке появляется замок «Заблокировать».
  - Окно берёт цвета, скругления и шрифт из темы. Выключается в Studio → Пароли.
- Now Bar не появляется, если видео вынесено в маленькое окно «Картинка в картинке»: у этого окна свои кнопки.
- Паки значков: у каждой из 24 тем свой набор, и он перерисовывает все значки браузера и Hand Design. Это панель и адресная строка, вкладки и кнопки окна, меню ☰ и меню правой кнопки, боковые панели Firefox и Floorp, загрузки, разрешения сайтов, настройки и дополнения, окно паролей, Now Bar, заметки, таблицы, редактор картинок, просмотрщик PDF.
  - У главных значков (ключ, замок, дом, поиск, настройки, звезда, папка, корзина, колокольчик, глаз, глобус, щит, стрелки, часы, загрузки и других, около 55) четыре разных рисунка. Ключ бывает классическим, горизонтальным с квадратными бородками, вертикальным с круглым ушком или ключом-картой. Настройки — шестерёнкой, гайкой, цветком или ползунками. Часы — циферблатом или секундомером. Каждая тема берёт свой рисунок и рисует его в своём стиле.
  - Паки отличаются формой, а не только цветом и толщиной:
    - Retro 98 — пиксельные с тенью, Terminal — пиксельные в рамке-скобках, Nothing — точечная матрица;
    - Cyberpunk — граненые с наклоном, Arctic — граненые «кристаллы» в шестиугольнике;
    - One UI и Latte — залитые с прорезями, High Contrast — вырезаны из плитки;
    - Material, Sakura, Mint и Ocean — на плитках: квадратной, круглой, шестиугольной, скруглённой;
    - macOS — в контурной рамке, Rosé — в тонком круге, Fjord — в рамке-скобках;
    - Night Drive, Midnight и Synthwave — полые двойные линии (у Synthwave ещё и с наклоном), Ember — наклонные залитые;
    - Paper — нарисованы карандашом, Forest — от руки и с шестиугольниками, Aero — со стеклянным ореолом.
  - У VPN у каждого состояния свой значок: выключен, включён, пауза, сайт-исключение, ошибка.
  - Ещё четыре набора, нарисованных от руки: «Набросок» (двойная неровная линия со штриховкой), «Маркер» (толстый фломастер), «Каракули» (три небрежных прохода), «Кисть» (жирный мазок с тонким вторым). Их можно поставить к любой теме.
  - В пак попали и значки диалогов и служебных страниц: категории настроек и дополнений, значки контейнеров, менеджер паролей Firefox, страница защиты, вкладки «Сведений о странице», сортировка в таблицах.
  - Любой пак можно поставить к любой теме: Studio → Значки. Не выбрано — пак текущей темы. Значки меняются сразу, без перезапуска, предпросмотр показывает пак при наведении на карточку.
  - Не меняются только логотипы, анимации загрузки, значки сайтов и значки рабочих пространств, которые вы выбираете сами.
- Полоска загрузки страницы своя у каждой темы: пиксельные блоки Retro 98, сегменты Terminal, точки Nothing с красной головой, волна Ocean, огонь Ember, неон Synthwave, бегущие косые полосы Cyberpunk и другие. Любую можно поставить к любой теме: Studio → Плашки и полоски → Вид полоски загрузки.
- Studio переделана.
  - Слева меню по разделам: Внешний вид, Окно браузера, Новая вкладка, Функции, Система. У каждого пункта значок из текущего пака, точка рядом значит, что в разделе что-то изменено.
  - Сверху поиск: «прозрач», «вкладк», «шрифт» оставляют только подходящие настройки.
  - Справа предпросмотр: уменьшенное окно браузера с вкладками, адресной строкой, закладками, новой вкладкой, меню правой кнопки и Now Bar. Он не уезжает при прокрутке. Наведите на настройку, и в окне подсветится место, к которому она относится. Наведите на тему или готовый набор, и окно примерит его, не меняя настоящий браузер.
  - Темы выбираются из галереи: на каждой карточке маленькое окно в цветах темы.
  - Все названия и подсказки переписаны простыми словами, про каждую настройку сказано, что именно она меняет. Настройки, которые лежали не на месте, переехали: прозрачность и скругление меню теперь в «Меню», кнопки панели и закладки — в «Панель и кнопки», Now Bar, плашка звонка и полоска загрузки — в «Плашки и полоски». Отдельная кнопка «Без скруглений» вверху убрана, переключатель остался в «Форме».
  - GitHub, сохранение и загрузка настроек и «Сбросить всё» собраны в меню «⋯» в углу.
  - Сохранённые настройки не сбрасываются: все прежние пункты на месте.
- Настройки браузера (about:preferences): у выбранного раздела слева больше нет полоски, линия между меню и страницей убрана, меню стало шире, и длинные названия разделов не переносятся.

## 2.2.0 — 2026-11-22

**English summary:** PDF: presentation mode shows only the pages, the pencil draws on top of inserted images, Shift lines go straight where you drag, a stroke carries over to the next page, Ctrl+V pastes a copied image without picking a tool, and the alt text dialog no longer pops up. The Pages sidebar is redesigned. The call bar and center notifications no longer fall apart and stay out of the vertical tabs. Tab groups in vertical tabs get a calm header with a name and an arrow. The downloads button takes the theme color and fills a thin bar while a file downloads. New tab hover preview with three styles in Studio. Icons in context menus. Menus are solid in every theme except the glass ones. Blue info bars and the bright blue button in Floorp dialogs now use the theme colors. The image editor gets the same color picker as the PDF viewer. In Firefox 159 the Back, Forward, Reload, menu and sidebar buttons are visible again.

- PDF, режим презентации: на экране только страницы. Панели, рамки и кнопки редактирования спрятаны, рисунки не реагируют на мышь.
- PDF: карандашом можно рисовать поверх вставленной картинки, и линия видна над ней, а не под ней.
- PDF: линия с зажатым `Shift` идёт ровно туда, куда ведёте мышь, с шагом угла из Studio. Раньше конец линии уезжал в сторону.
- PDF: штрих, начатый на одной странице, продолжается на следующей, если довести его туда.
- PDF: `Ctrl+V` с картинкой в буфере вставляет её на текущую страницу сразу, без выбора инструмента «Картинка».
- PDF: при добавлении картинки больше не открывается окно «Изменить альтернативный текст». Белая плашка с предупреждением на картинке тоже убрана.
- PDF: панель «Страницы» переделана. Без зелёного «НОВОЕ» и серой шапки, «Управление» стало небольшой кнопкой. Галочки выбора появляются на миниатюре при наведении, номер страницы стоит под ней, у текущей страницы рамка в цвет акцента.
- Плашка звонка больше не разваливается: подложка всегда целиком под кнопками и временем. Плашка держится в области страницы и не налезает на вертикальные вкладки и боковые панели.
- Уведомления по центру: подложка больше не съезжает влево.
- Вертикальные вкладки, группы: вместо яркой цветной полосы строка с точкой цвета группы, названием и стрелкой. У свёрнутой группы лёгкая подложка, у группы без названия подпись «Без названия». Цвета групп приглушены под тему.
- Кнопка загрузок во время скачивания красится в акцент темы, а вместо круглого индикатора под стрелкой заполняется тонкая полоска.
- Превью вкладки при наведении в стиле Hand Design: миниатюра сверху, под ней название и адрес. В Studio → «Вкладки» → «Превью при наведении» можно выбрать «Карточка», «Компактное» (без миниатюры) или «Крупное».
- Значки во всех контекстных меню: у страницы, ссылки, картинки, вкладки, панели инструментов, закладок, боковой панели. Выключаются в Studio → «Меню правой кнопки» → «Значки в меню».
- Меню: во всех темах фон плотный, кроме стеклянных (iOS, Night Drive, Aero, Midnight, Ocean). В них лёгкая прозрачность осталась, но меню стало плотнее, чтобы текст читался поверх любой страницы.
- Синие информационные полосы (в PDF, в окне браузера, на страницах настроек) теперь в цветах темы, предупреждения и ошибки со своим оттенком. Синяя кнопка в окнах Floorp, например «Добавить панель», стала в цвет акцента, разделитель боковой панели при перетаскивании больше не светится синим.
- В поле поиска боковой панели закладок и истории больше нет двойной обводки.
- Firefox 159: на панели снова видны кнопки «Назад», «Вперёд», «Обновить», меню ☰ и боковая панель. Их значки были прозрачными, теперь они берут цвет темы и рисуются в любой версии Firefox.
- Редактор картинок: цвет выбирается так же, как в PDF. Одна кнопка с текущим цветом открывает 20 цветов, последние выбранные и свой цвет (поле, оттенок, HEX).

## 2.1.0 — 2026-11-21

**English summary:** The Design button (palette icon) on the toolbar opens the quick panel again: in Firefox 160 and Floorp 12.21 it did nothing. The Notes toolbar button works again too, and switching the theme with the moon button shows its notice again. Studio → Theme details shows a picture for every option: the clock, the background, the search box and the window of that theme. New cover and pictures for notes, theme details, PDF and Markdown in the README and on release pages. CSV tables open right in the browser instead of downloading: edit cells, sort by a column, search, add and delete rows and columns, paste a block from Excel, undo, save with Ctrl+S in the same encoding and delimiter. The installer registers the browser for .md, .csv and .pdf in “Open with” and Default apps, with a button to set it as the default. A simple image editor (off by default, turn it on in Studio → Documents): crop, rotate, arrows, boxes, text, blur, compression and format change. Notes show only formatted text: markup characters (#, **, ```) stay hidden even at the cursor; Studio → Notes → “Show markup at the cursor” brings back the old behaviour. The new tab clock shows up in Firefox 157 and newer again.

- Часы на новой вкладке снова появляются в Firefox 157 и новее. С новым оформлением Firefox (Nova, его включает установщик) у страницы другая обёртка, и мод не находил, куда их ставить, а когда находил, цифры оставались пустыми: формат даты брался у окна страницы, где его нет.
- В заметках виден только оформленный текст. Знаки разметки (`#`, `**`, ` ``` `, `>`, `- [ ]`) больше не появляются, когда ставишь на них курсор: заголовок остаётся заголовком, блок кода — блоком без обратных кавычек. Курсор и `Backspace` перескакивают скрытые знаки, `Backspace` в начале заголовка, списка или цитаты превращает строку в обычный текст. `Ctrl+B`, `Ctrl+I` и другие без выделения больше не вставляют пустые `****`: жирным станет то, что напечатаешь дальше, а внутри жирного текста `Ctrl+B` выходит из него. В блоке кода эти сочетания ничего не делают. В файле по-прежнему Markdown. Старое поведение, как в Obsidian, включается в Studio → «Заметки» → «Показывать разметку под курсором».
- Простой редактор картинок. По умолчанию выключен, включается в Studio → «Документы» → «Редактор картинок». Умеет обрезать (свободно или 1:1, 4:3, 16:9 и т. д.), поворачивать, отражать, рисовать стрелки, рамки и кистью, писать текст, размывать кусок картинки (номера, лица, пароли на скриншоте). Всё нарисованное можно двигать, перекрашивать и удалять, `Ctrl+Z` отменяет. «Сохранить как…» сохраняет в PNG, JPEG или WebP с выбором качества и размера и сразу показывает, сколько весит файл. Открывается тремя способами: картинка с компьютера, «Редактировать картинку» в меню правой кнопки на любой картинке, карточка «Картинка» в «Документах», куда можно вставить скриншот по `Ctrl+V`.
- Выключатель «Редактор Markdown» в Studio теперь срабатывает: раньше вкладка не видела эту настройку.
- Страницы проекта открываются по адресу `resource://handdesign/…` вместо `resource://pdftweaks/…`: заметки, «Документы», таблицы, картинки. Открытые вкладки со старым адресом переходят на новый сами.
- Файлы `.md`, `.csv` и `.pdf` можно открывать браузером из проводника. Установщик (галочка «Открывать файлы в браузере», включена по умолчанию) добавляет браузер в «Открыть с помощью» и в Параметры → «Приложения по умолчанию» под именем Hand Design. Назначить его программой по умолчанию Windows разрешает только вам: на последнем экране установщика есть кнопка «Открывать .md, .csv и .pdf этим браузером…», она открывает нужную страницу Параметров. Удаление оформления убирает и эти записи.
- Таблицы CSV открываются прямо в браузере. Раньше Firefox файл `.csv` скачивал, теперь он открывается таблицей — из проводника, перетаскиванием в окно, из адресной строки и со страницы «Документы» (там появилась карточка «Новая таблица»). Щелчок выбирает ячейку, Enter, F2, двойной щелчок или просто ввод — правка; стрелки, Tab и Enter — переход. Щелчок по букве столбца сортирует (числа вида «1 240,50» сортируются как числа), поиск оставляет только подходящие строки. Кнопки и меню правой кнопки: строка выше или ниже, столбец слева или справа, удалить строку или столбец. Блок из Excel или Google Таблиц вставляется по `Ctrl+V` в несколько ячеек сразу. `Ctrl+Z` и `Ctrl+Y` отменяют и возвращают, `Ctrl+S` сохраняет. Разделитель (`;`, `,`, Tab, `|`) определяется сам, кодировка (UTF-8 или Windows-1251, как у русского Excel), BOM и переводы строк сохраняются как были. Выключается в Studio → «Документы» → «Редактор таблиц CSV».
- Кнопка «Дизайн» (палитра) на панели снова открывает быструю панель. В Firefox 160 и Floorp 12.21 у элементов окна убрали свойство `ownerGlobal`, и обработчик кнопки падал на нём, поэтому нажатие ничего не делало. Из-за того же не работала кнопка «Заметки» на панели, а после переключения темы кнопкой с луной не появлялось уведомление.
- Studio → «Детали тем»: у каждого варианта теперь есть картинка — часы, фон новой вкладки, поиск или верх окна из этой темы. Выбранный вариант обведён акцентом.
- Новая обложка и картинки в README и на страницах релизов: заметки и граф связей, детали тем, PDF и Markdown. Сетка всех 24 тем осталась в разделе «Темы».

## 2.0.0 — 2026-11-18

**English summary:** Studio → Theme details: take the window style, new tab clock, new tab background or search style from any theme and mix them with any other theme. Everything a theme is made of can now be set in Studio without it: secondary text, text on accent, input fields, lines, hover, press, soft accent, toggles, menu item radius, main menu tiles and the PDF toolbar colors. New Notes page (Alt+Shift+N or ☰ → Notes): a folder tree like in Obsidian with search, pinned notes, drag and drop and a right-click menu on the left, a Live Preview editor on the right like in Obsidian: you write in the formatted text and the Markdown marks show only on the line with the cursor. Each note is a plain .md file in a folder you pick on first launch, notes save themselves as you type, the title at the top renames the file, deleted notes go to the .trash folder. Editing tools: a bar over selected text, a “/” menu for blocks, an optional toolbar and a right-click menu. Links between notes work like in Obsidian: [[Name]] with suggestions while typing, click to open or create, a Mentions list under each note, and links are updated when a note is renamed. Obsidian syntax: #tags with a tag list and filter, callouts like > [!note], properties at the top of a file, footnotes and %%comments%%. Images work like in Obsidian: paste or drop them into a note, they are saved to the attachments folder and shown inline; ![[image.png]] links from Obsidian vaults show too. Quick switcher (Ctrl+O), a daily note button, templates and a graph view of links. Studio has new Notes and Notes appearance sections: font, size, line spacing and width, Live Preview on or off, spell check, which tools to show, sorting, list width and background. Hand Design pages (Studio, Notes, Documents, .md files) get their own tab icons. Updates are checked each time the browser starts instead of once a day. The screen sharing picker looks like Discord: tabs for windows, screens, tabs and apps with large cards instead of a drop-down list, and a rounded live preview of the selected source. The "you are sharing" indicator gets a red Stop button and round microphone and camera toggles. In PDFs, the "Image removed · Undo" bar now matches Hand Design. The GitHub button and links in Studio open again. Text added to a PDF no longer gets a white box around it after saving. Markdown tables can be edited right in the document: click a cell and type, Tab and Enter move between cells and add rows, a small bar adds and removes rows and columns and sets column alignment. In text mode Tab lines up the table columns. The PDF toolbar now fits a half-screen window.

- Studio → «Детали тем»: особенности любой темы можно взять отдельно и совместить с любой другой темой. Четыре детали: «Окно и меню» (выделенная вкладка, пункты меню, плитки главного меню, стекло iOS и Aero, «светофор» macOS, кнопки Retro 98, неон Cyberpunk и т. д.), «Часы на новой вкладке» (точки Nothing, окно Retro 98, фосфор Terminal, стеклянные iOS…), «Фон новой вкладки» (огни и капли Night Drive, точечная сетка Nothing, строки развёртки, бумага, неоновая сетка…) и «Поиск и ярлыки». Для каждой: тема-источник или «Без особенностей»; не выбрано — как в текущей теме. Сама тема теперь — это цвета, скругления и набор деталей по умолчанию, выглядит она так же, как раньше.
- Studio: всё, из чего состоит тема, настраивается и без неё. В «Цветах» добавились второстепенный текст, текст на акценте, поля ввода, линии и рамки, наведение, нажатие, мягкий акцент (выбранная вкладка и пункт меню) и цвет переключателей. В «Форме» — скругление пунктов меню. Новый раздел «Главное меню ☰»: форма плиток под значками (круглые, скруглённые, квадратные, без плиток) и их цвет. В «Просмотрщике PDF» — цвет панели и фона групп кнопок. При смене темы новые цвета сбрасываются, как и остальные.
- Заметки — отдельно от редактора файлов. Открываются по `Alt+Shift+N` или через ☰ → «Заметки». Кнопку на панель можно добавить через «Настроить панель», сама она там не появляется. При первом запуске страница спрашивает, где хранить заметки: «Документы\Hand Design Notes» или любая своя папка.
- Слева дерево папок, как в Obsidian. Папки сворачиваются, заметки и папки перетаскиваются мышкой в другую папку или в корень. Сверху кнопки: новая заметка, новая папка (создаются в выбранной папке), свернуть все папки, скрыть список. Закреплённые заметки собраны вверху. Правая кнопка по заметке: открыть, переименовать, закрепить, показать в проводнике, удалить; по папке: новая заметка, новая папка, переименовать, показать в проводнике, удалить. F2 — переименовать. Поиск ищет и по названию, и по тексту и показывает найденное списком с папкой.
- Справа редактор как Live Preview в Obsidian: один режим, пишете прямо в оформленном тексте, а значки разметки (`#`, `**`, `[ ]`) видны только в строке с курсором. Заголовки, жирный, курсив, код, ссылки, цитаты, списки, разделители и таблицы показываются оформленными, задачи отмечаются кружком-галочкой, ссылка открывается по щелчку. Таблица всегда показывается таблицей: щёлкните по ячейке и пишите, Tab — следующая ячейка, Enter — ячейка ниже (в конце добавляет строку), Esc — выйти; над таблицей панель: строка, столбец, удалить их, выравнивание, удалить таблицу. Строки без `|` сразу после таблицы остаются обычным текстом, а после блока, вставленного через «/», остаётся пустая строка. `==текст==` — выделение цветом, как в Obsidian. Ctrl+B, Ctrl+I, Ctrl+K — жирный, курсив, ссылка; Ctrl+Shift+H — выделение цветом; Ctrl+F — поиск в заметке. Редактор сделан на CodeMirror 6, том же движке, что в Obsidian.
- Каждая заметка — обычный файл `.md` в выбранной папке, вложенные папки тоже видны. Такую папку можно открыть в Obsidian, и наоборот: папку Obsidian можно выбрать для заметок. Файлы и папки, начинающиеся с точки (например `.obsidian`), не показываются.
- Заметки сохраняются сами, через полсекунды после того, как перестали печатать. Название сверху — это имя файла, поменяли его — файл переименовался. Удалённая заметка не пропадает, а переезжает в папку `.trash` внутри папки заметок.
- Инструменты в заметках: панелька над выделенным текстом (жирный, курсив, зачёркнутый, выделение цветом, код, ссылка, заголовки, цитата); меню по «/» в начале строки (заголовки, списки, задача, цитата, таблица, блок кода, разделитель, можно начать печатать название); панель инструментов сверху (по умолчанию выключена); своё меню правой кнопки с вырезать/копировать/вставить, оформлением и вставкой блоков.
- Ссылки между заметками, как в Obsidian: `[[Название]]`, `[[Название|подпись]]`, `[[Название#заголовок]]`. При вводе `[[` появляется подсказка с заметками. Ссылка показывается названием и открывает заметку по щелчку; если такой заметки ещё нет, ссылка бледная и пунктирная, а щелчок создаёт заметку. Под заметкой блок «Упоминания»: какие заметки ссылаются на эту, с строкой, где стоит ссылка. При переименовании заметки ссылки на неё обновляются во всех заметках.
- Синтаксис Obsidian в заметках: `#теги` (и вложенные `#проекты/дом`) подсвечены, щелчок по тегу показывает все заметки с ним, внизу списка блок «Теги» со счётчиками, поиск понимает `#тег`. Блоки `> [!note]`, `[!tip]`, `[!warning]`, `[!danger]`, `[!question]`, `[!example]`, `[!quote]` и остальные типы Obsidian — цветные, со значком и названием. Свойства в начале файла (`---` … `---`) показываются карточкой «ключ — значение», теги из них тоже работают в фильтре. Сноски `[^1]` показываются номером, текст сноски — при наведении. Комментарии `%%…%%` приглушены.
- Картинки в заметках, как в Obsidian: `Ctrl+V` со скриншотом или перетаскивание файла сохраняет картинку в папку `attachments` (или рядом с заметкой — настройка в Studio) и вставляет `![[имя.png]]`. Показываются и `![[фото.jpg]]` из папок Obsidian (ищутся по имени во всей папке заметок), и `![подпись](путь/фото.jpg)`, и картинки из интернета. Ширина задаётся как в Obsidian: `![[фото.jpg|300]]`. Щелчок по картинке открывает её крупно, Esc или щелчок — закрыть.
- Быстрый переход `Ctrl+O` (или лупа в шапке списка): набираете часть названия, стрелки и Enter открывают заметку, а если такой нет — «Создать». Кнопка с календарём открывает заметку на сегодня (создаёт, если её ещё нет). Шаблоны: заметки из папки «Шаблоны» вставляются через «/» → «Шаблон», `{{title}}`, `{{date}}`, `{{time}}` заменяются на название, дату и время; заметка дня может сразу начинаться с шаблона.
- Граф связей (кнопка с тремя точками в шапке списка): заметки — точки, `[[ссылки]]` — линии, у кого больше связей, тот крупнее, открытая заметка выделена цветом. Колесо мыши — масштаб, перетаскивание — двигать поле или точку, наведение подсвечивает связи и показывает названия, щелчок открывает заметку. Переключатель «Все заметки» / «Связи этой заметки» (сама заметка, её связи и связи связей). Esc — закрыть.
- Studio → «Заметки»: Live Preview вкл/выкл, проверка орфографии, название над заметкой, счётчик слов, какие инструменты показывать, сортировка, начало текста в списке, название новой заметки, куда сохранять картинки, папка и формат заметки дня, папка шаблонов и шаблон заметки дня, задержка автосохранения.
- Studio → «Заметки — оформление»: шрифт текста (в том числе свой), размер, межстрочный интервал, ширина строки; шрифт, размер и цвет заголовков; размер названия; акцент заметок; цвет текста; фон (как в теме, бумага, тёмный или свой цвет); фон списка; скругления; форма галочек; маркер списка; вид тегов; вид блоков [!note]; вид таблиц; ширина и плотность списка. Всё меняется сразу, без перезагрузки.
- Обновления проверяются при каждом запуске браузера, а не раз в сутки. Если вышла новая версия, при запуске появляется уведомление (пока вы её не поставите или не нажмёте «Позже» в панели «Дизайн»).
- У страниц Hand Design свои значки на вкладках вместо серого глобуса: Studio, «Заметки», «Документы» и открытые файлы `.md`.
- В установщике появилась галочка «Заметки» (в разделе функций), включена по умолчанию.
- Редактор Markdown: таблицы правятся прямо в документе. Щёлкните по ячейке и пишите. Tab — следующая ячейка (в конце таблицы добавляет строку), Shift+Tab — предыдущая, Enter — ячейка ниже, Esc — выйти. Над таблицей появляется панель: строка ниже, столбец справа, удалить строку или столбец, выравнивание столбца. В файл таблица записывается обычным Markdown с выровненными колонками. Таблицы внутри цитат и списков пока правятся только в тексте.
- Редактор Markdown, режим «Текст»: Tab внутри таблицы выравнивает её столбцы пробелами и переходит к следующей ячейке, в конце добавляет строку.
- PDF в узком окне, например в разделённом экране Floorp: панель больше не обрезается справа. Печать и скачивание уходят в меню ⋯, затем по мере сужения прячутся кнопки зума, стрелки страниц, переключатель темы и выбор масштаба. Меню ⋯ видно всегда.

- PDF: надписи, добавленные инструментом «Текст», после сохранения и повторного открытия файла были на белом прямоугольнике, который закрывал текст учебника под ними. Причина в Hand Design: при сохранении Firefox рисует каждую надпись на скрытой пустой странице `about:blank`, а оформление Hand Design красило фон и этой страницы. Теперь пустые страницы не трогаются. Уже сохранённые файлы это не исправит: рамки записаны в сам PDF.
- Показ экрана: окно выбора, что показать сайту, теперь как в Discord. Вместо выпадающего списка — вкладки «Окна», «Экраны», «Вкладки», «Приложения» и крупные карточки с названием; выбранная подсвечена. Окна самого браузера подписаны его названием — Floorp, Firefox, LibreWolf и т. д. (их заголовок — название открытой вкладки, поэтому их легко спутать с другими). Под карточками живое превью выбранного источника со скруглёнными углами. Если что-то пойдёт не так, остаётся обычный список Firefox.
- Окошко «Вы делитесь экраном»: кнопка «Остановить» красная, переключатели микрофона и камеры круглые; выключенный микрофон или камера подсвечиваются красным.
- PDF: плашка после удаления картинки или рисунка («Изображение удалено · Отменить») теперь в стиле Hand Design — тёмная капсула в цвет панели вместо синего прямоугольника.
- Studio: кнопка GitHub в шапке и ссылки «Что нового» / «Скачать» в разделе «Обновления» снова открываются, в новой вкладке. Раньше на них ничего не происходило.
- Редактор Markdown: открываются и файлы `.md`, которые начинаются с HTML, например с `<div align="center">` — раньше браузер показывал их сплошным текстом. Блоки `<div align="center">` выравниваются по центру.

## 1.23.0 — 2026-11-14

**English summary:** Markdown editor right in the browser: drag a .md file into the window and it opens formatted, with a table of contents, three modes (read, side by side, text), syntax highlighting, a formatting toolbar, clickable task checkboxes and Ctrl+S to save. A "Documents" page creates new files, opens files and lists recent ones. If the file is changed in another program, the editor notices and does not overwrite it silently. Studio gets an “i” button with a short guide to Hand Design and a “Check for updates” button in the Updates section.

- Редактор Markdown. Файл `.md`, открытый в браузере (перетащите его в окно), показывается оформленным документом: заголовки, списки, таблицы, код, цитаты, ссылки и картинки. Слева содержание по заголовкам, текущий раздел подсвечивается при прокрутке.
- Три режима сверху: «Просмотр», «Рядом» (текст и готовый вид, прокрутка вместе) и «Текст». В тексте подсвечивается разметка: заголовки, жирный, ссылки, код, маркеры списков.
- Сохранение по Ctrl+S, в тот же файл. Переводы строк (CRLF или LF) и BOM остаются как были. Пока есть несохранённые изменения, рядом с именем горит точка, а при закрытии вкладки браузер переспросит.
- Панель кнопок над текстом: заголовок (каждое нажатие меняет уровень), жирный, курсив, зачёркнутый, код, ссылка, список, нумерованный список, задача, цитата, таблица, блок кода, разделитель. Повторное нажатие снимает оформление, Ctrl+Z отменяет.
- Клавиши в тексте: Ctrl+B, Ctrl+I, Ctrl+K — жирный, курсив, ссылка; Tab и Shift+Tab — отступ; Enter в конце пункта продолжает список, в том числе нумерованный и задачи. Ctrl+E переключает просмотр и текст.
- Щелчок по кружку задачи в просмотре отмечает её прямо в тексте.
- Если файл изменили в другой программе, редактор сам загружает новую версию, а при несохранённых правках спрашивает, какую оставить. Перед сохранением он проверяет, не изменился ли файл после открытия, и не перезаписывает чужие правки без спроса.
- HTML из файла не выполняется, ссылки `javascript:` не работают. Записать можно только тот файл, который открыт на странице.
- Страница «Документы» — кнопка в быстрой панели «Дизайн» или значок MD в редакторе. На ней «Новый документ» (выбираете, где сохранить, файл создаётся и сразу открывается), «Открыть файл» и список недавних с папкой и временем. Файл, которого больше нет на диске, помечается; убрать его из списка можно крестиком.
- Выключается в Studio → «Документы» → «Редактор Markdown». Тогда `.md` открывается обычным текстом, как раньше.
- Studio: кнопка «i» в шапке открывает короткую справку по Hand Design: быстрая панель, горячие клавиши, Now Bar, плашка звонка, новая вкладка, PDF, Markdown, Studio, обновление.
- Studio: в разделе «Обновления» появилась кнопка «Проверить обновления». Под ней показывается, какая версия последняя, и ссылки «Что нового» и «Скачать».

## 1.22.1 — 2026-11-14

**English summary:** The call bar, the Now Bar and pop-up notifications no longer get squeezed into a narrow strip with their buttons and text spilling out. The new installer texts from 1.22.0 (the Update button, "Updating…", "Updated to…") are now translated into all 10 languages.

- Плашка звонка, Now Bar и уведомления (например, «Ссылка скопирована») иногда сжимались в узкую полоску, а кнопки и текст вылезали наружу. Теперь их ширина считается по содержимому, а положение — от окна браузера, а не от родительского элемента. Сохранённые места, куда вы перетащили плашки, остаются прежними.
- Надписи установщика из 1.22.0 переведены на все языки: кнопка «Обновить до…», «Обновляю…», «Обновлено до…» и сообщение для `update.cmd`, когда Hand Design ещё не установлен. Раньше на украинском, немецком, французском, испанском, португальском, польском, турецком и китайском они показывались по-английски.

## 1.22.0 — 2026-11-10

**English summary:** The installer can update an existing install. When Hand Design is already in a browser, `Setup.cmd` shows "Update to v1.22.0" on the first screen, and `update.cmd` does the same in the console. The theme (including one picked in the browser), accent, language, wallpaper and other settings are kept. The PDF viewer no longer recalculates the page layout every second while you scroll, and the Now Bar stays collapsed when you switch to another tab or open a new one.

- Обновление без повторной настройки. Если Hand Design уже стоит, на первом экране `Setup.cmd` появляется кнопка «Обновить до v1.22.0». Файлы обновляются только в профилях, где Hand Design уже есть. Тема (в том числе выбранная прямо в браузере), акцент, язык, обои и остальные настройки остаются прежними. В консоли то же делает `update.cmd` (`installer.ps1 -Action update`).
- PDF: меньше рывков при прокрутке. Проверка пустых страниц раз в секунду замеряла положение каждой страницы и заставляла браузер пересчитывать раскладку; теперь видимые страницы отслеживаются без этого. Ленточки закладок перерисовываются, только когда меняются закладки или число страниц, а не каждые 1,5 с. Пока в документе нет рисунков, движение мыши ничего не считает. У холста страницы убрана вторая обрезка со скруглением.
- Now Bar: если плашка уже свернулась в кружок, при переходе на другую или новую вкладку она появляется свёрнутой. Развёрнутой — когда звук пошёл из новой вкладки или при наведении.

## 1.21.1 — 2026-10-21

**English summary:** Hand Design now lives in one repository for every browser — [WiWaSu/Hand-Design---browsers-redesign-](https://github.com/WiWaSu/Hand-Design---browsers-redesign-) (Firefox edition in `firefox/`, Chromium edition in `chrome/`). Update checks, the installer's "new version" link, the GitHub button in the quick panel and in Studio now point there. Downloads are on the Releases page. Also: the call bar mic button no longer always shows "off", and the Now Bar player hides while the call bar is shown.

- Всё в одном репозитории. Hand Design переехал в [WiWaSu/Hand-Design---browsers-redesign-](https://github.com/WiWaSu/Hand-Design---browsers-redesign-): версия для Firefox — папка `firefox/`, для Chromium — `chrome/`, скачивать — со страницы Releases. Туда же теперь смотрят проверка обновлений, ссылка «есть новая версия» в установщике и кнопки GitHub в быстрой панели и Studio. Старый репозиторий релизов ещё какое-то время показывает, что вышла новая версия, и ведёт сюда.
- Плашка звонка: кнопка микрофона больше не «выключена» всегда. Состояние берётся и из индикатора доступа Firefox (webrtcUI), а не только из атрибута вкладки — в видеозвонке он показывал одну камеру. Если сайт сам отпустил микрофон, кнопка не краснеет, пока его не выключили отсюда. Что сообщает браузер — пишется в журнал `fm-log.json` («call bar: состояние»).
- Пока идёт звонок, плеер Now Bar не показывается — сверху только плашка звонка; после звонка плеер возвращается.

## 1.21.0 — 2026-10-16

Большое недельное обновление. / Big weekly update.

**English summary:** Hand Design now speaks 10 languages (English, Russian, Ukrainian, German, French, Spanish, Portuguese, Polish, Turkish, Chinese) — pick one with the globe button in the installer or in Studio. Themes look like themselves again (Studio colors no longer override every theme). PDF viewer: "Clear" button (remove drawings / remove everything), straight lines with Shift like in Paint, tools no longer pop open their settings (small ▾ arrow instead), fast handwriting is no longer merged into one drawing, a new drawing is not auto-selected, a cleaner round toolbar for selected drawings, and two new Studio sections with every PDF viewer and pen timing setting.


- Языки. Hand Design теперь на 10 языках: русский, английский, украинский, немецкий, французский, испанский, португальский, польский, турецкий, китайский. В установщике — кнопка с глобусом в шапке: меняет язык окна сразу и ставит этот же язык всему Hand Design в браузере (Studio, панель «Дизайн», PDF, новая вкладка, уведомления). В Studio — выбор языка в шапке. По умолчанию — язык Windows / браузера.
- Темы снова разные. Свои цвета из Studio (фон окна, поля, меню, текст, акцент) перекрывали любую тему — при смене темы они теперь сбрасываются.
- После рисования рисунок не выделяется сам и панелька не выезжает — выделение по щелчку (Studio → «PDF: карандаш и тайминги»).
- build-exe.bat: собирает .exe и в папке с пробелами в пути.
- PDF: панелька у выделенного рисунка поправлена под новый просмотрщик Firefox: цвет — круглая кнопка с кружком выбранного цвета, без разделителей.
- PDF: «Очистить» — новая кнопка рядом с инструментами: «Убрать все рисунки» (только линии от руки, текст и выделения остаются) и «Убрать всё». Ctrl+Z возвращает.
- PDF: инструменты без лишних окон. Нажатие на карандаш, текст или маркер просто выбирает инструмент — панель настроек больше не выскакивает. Рядом с кнопкой маленькая стрелочка ▾: она открывает полную панель (цвет, толщина/размер с кнопками − / + и готовыми размерами). Клик мимо или Esc — закрыть.
- PDF: быстрое письмо карандашом больше не склеивает всю строку в один рисунок: новый рисунок начинается, если следующий штрих далеко от предыдущего, после паузы или когда рисунок разросся больше слова. Пока пишете, не считается «наведение» на рисунки — не тормозит.
- Studio: два новых раздела для PDF. «Просмотрщик PDF» — оформление и цвет страниц, открывать ли панель инструмента сразу, кнопки − / +, своя палитра, «Очистить», закладки, кнопка темы, быстрый текст, «открывать там, где остановились», анимации. «PDF: карандаш и тайминги» — собирать ли штрихи в рисунок, пауза (мс) и расстояние (px) до нового рисунка, максимальный размер рисунка, захват линии мышью, Shift-линии и шаг угла (45° / 15° / 90°), скорость и задержка автоповтора − / +. Всё применяется сразу.
- PDF: ровные линии с Shift, как в Paint — зажмите Shift во время рисования: линия идёт строго по горизонтали, вертикали или под 45°, пока тянете — видна подсказка.

## 1.20.9 — 2026-10-15
- PDF: размер текста и толщину линии удобно менять. Рядом с ползунком — кнопки − / + с числом (зажатая кнопка меняет быстро, колёсико мыши тоже работает) и готовые размеры одним нажатием. Сам ползунок с видимой дорожкой и заливкой.
- PDF: кружок «Цвет» показывает выбранный цвет (раньше был пустой квадратик).
- PDF: новая панелька у выделенной надписи или рисунка — стеклянная «капсула» без разделителей, круглые кнопки, «Удалить» краснеет при наведении.

## 1.20.8 — 2026-10-15
- Ctrl+Tab: без «рамки в рамке». Браузер обводил выбранную миниатюру своей квадратной рамкой фокуса, а поверх рисовались наши — получалось три рамки. Теперь рамка фокуса браузера убрана, выделение одно.
- «Неон» в Ctrl+Tab переделан: одна светящаяся скруглённая рамка вокруг выбранной вкладки, лёгкая подсветка внутри, без лишних обводок у миниатюр; кнопка «Показать весь список» — неоновая «таблетка».

## 1.20.7 — 2026-10-15
- Ctrl+Tab больше не накладывается. Когда вкладки спрятаны и включено окно с превью, по Ctrl+Tab показывается только это окно — полоска вкладок больше не выезжает поверх него.
- Окно Ctrl+Tab без квадрата вокруг. Само окно теперь прозрачное и без системной тени, у содержимого есть место для тени и свечения — стиль «Неон» светится, а не упирается в прямоугольник. «Неон» ярче: светящаяся рамка у выбранной миниатюры.

## 1.20.6 — 2026-10-14
- Плашка звонка: микрофон и камера — две независимые кнопки, всегда на месте. Каждая показывает своё состояние и включает/выключает только своё устройство.
- Включить то, что сайт выключил сам. Телемост, Meet и другие при выключении камеры отпускают её целиком — браузер тогда не может включить её обратно. Теперь плашка в таком случае нажимает собственную кнопку сайта («Включить камеру», «Turn on camera», «Включить микрофон»…). Если такой кнопки не нашлось — открывает вкладку звонка и говорит об этом.

## 1.20.5 — 2026-10-14
- Плашка звонка: микрофон и камеру можно и выключить, и включить обратно. Кнопка показывает настоящее состояние из браузера (выключено — красная), не пропадает после выключения, повторное нажатие включает. Alt+Shift+M — то же с клавиатуры.
- Время звонка больше не начинается заново, если сайт на секунду отпустил микрофон (смена устройства, переподключение): плашка ждёт 30 секунд, прежде чем считать звонок законченным.
- Плашку можно перетащить за зелёный кружок или надпись — место запоминается. Двойной щелчок по кружку возвращает её наверх по центру. Убрать совсем: Studio → «Показать / скрыть» → «Плашка звонка».

## 1.20.4 — 2026-10-14
- Меню без серых «ушей» по углам. На Windows 11 браузер подкладывал под каждое меню системный фон Mica — серый прямоугольник с маленькими скруглениями, и он торчал из-за круглых углов меню. Теперь подложка выключена (`widget.windows.mica.popups = 0`), окно меню прозрачное, видно только скругление темы. Полностью — после перезапуска браузера.

## 1.20.3 — 2026-10-14
- Свой выбор цвета в Studio вместо серого системного окна Windows: большая область цвета, ползунок оттенка, поле #RRGGBB, кружки цветов текущей темы, недавние цвета и готовая палитра. Всё меняется сразу; «Как было» — вернуть прежний цвет, Esc — отменить, «Как в теме» — сбросить. Если цвет не задан, плитка показывает цвет темы, а не серый.
- Номер версии в Studio заметнее — цветная плашка рядом с заголовком.
- Studio снова сильнее темы (меню правой кнопки и др.). Журнал показал, что в окне браузера CSS-слой Studio проигрывал теме (скругление пунктов меню: в Studio 10px, на деле 12px из темы). Правила Studio больше не в слое — их перевес держится на усиленных селекторах.

## 1.20.2 — 2026-10-14
- Новое имя: Hand Design (раньше Redesigned Fox, ещё раньше Floorp Modern). Поменялись названия в окне установщика, Studio, быстрой панели и README. Внутренние имена файлов и настроек прежние — все настройки сохраняются.
- `build-exe.bat` в папке версии — собирает установщик в один файл `Hand-Design-Setup-v<версия>.exe` встроенными средствами Windows (PowerShell + IExpress), без скачиваний. При запуске .exe распаковывает файлы в `%LOCALAPPDATA%\HandDesign` и открывает обычный установщик. В архивы релизов батник не входит.
- Проект на этой версии «заморожен»: дальше только небольшие исправления.

## 1.20.1 — 2026-10-13
- Настройки Studio теперь сильнее любой темы — в том числе iOS. Браузер не всегда учитывает CSS-слои внутри правил для окна, и тогда правила темы с более «сильными» селекторами перебивали Studio: стили меню правой кнопки (Неон, macOS, Windows 11…), форма вкладок и другое не менялись — заметнее всего в iOS, где у темы больше всего правил. Теперь каждое правило Studio усилено и всегда побеждает тему.
- Цвет акцента из Studio доходит и до меню, панелей и подсказок, а не только до панели инструментов.
- Боковая панель с вертикальными вкладками в iOS: фон — те же обои, что и вокруг окна, без серой подложки при наведении.
- В журнал `fm-log.json` при первом открытии меню правой кнопки пишется, какие стили к нему применились — чтобы быстро находить такие проблемы.

## 1.20.0 — 2026-10-13
- 24 темы вместо 12 — новые на любой вкус: светлые **Arctic, Sakura, Mint, Latte**, тёмные **Midnight, Fjord, Ember, Forest, Ocean, Rosé**, яркая **Synthwave** и **High Contrast** для максимальной читаемости.
- Выбор темы — компактно: в Studio вместо больших карточек маленькие «таблетки» с цветным кружком и фильтр «Все / Тёмные / Светлые / Стекло / Яркие / Строгие / Ретро»; в быстрой панели — сетка цветных кружков, название видно при наведении. В установщике — 6 тем в ряд.
- «Без скруглений» — отдельный блок вверху Studio («Как в теме» / «Без скруглений»). Теперь убирает скругления и внутри элементов: кнопки боковой панели, поля, меню новых версий Firefox, саму область страницы.
- Боковая панель с вертикальными вкладками в цветах темы. Раньше при тёмной/светлой теме Firefox или Floorp панель оставалась серой, а при наведении выезжала «не в тему». Теперь фон, выбранная вкладка и кнопки берутся из темы, развёрнутая панель — полупрозрачное стекло с тенью. Поправка подключается на лету (`fixes.css`), переустановка не нужна.
- Меню правой кнопки: стили из Studio не применялись в новых версиях Firefox — у меню больше нет внутренней части `::part(content)`. Теперь фон, скругление, отступы и рамка задаются ещё и через переменные `--panel-*`, которые понимают и старые, и новые версии.

![Выбор темы](../docs/studio-themes.jpg)

## 1.19.1 — 2026-10-13
- Кнопка GitHub — страница Redesigned Fox ([WiWaSu/Redesigned-Firefox-and-forks-](https://github.com/WiWaSu/Redesigned-Firefox-and-forks-)) открывается из интерфейса: в быстрой панели кнопки «Дизайн» (внизу, рядом с «Проверить обновления») и в Studio (вверху, рядом с «Сохранить в файл»).

## 1.19.0 — 2026-10-13
- Проверка обновлений. Раз в сутки браузер смотрит в репозиторий релизов [WiWaSu/Redesigned-Firefox-and-forks-](https://github.com/WiWaSu/Redesigned-Firefox-and-forks-), есть ли версия новее. Если есть — уведомление, красная точка на кнопке «Дизайн», а в быстрой панели карточка «Доступна версия X»: «Скачать», «Что нового», «Позже». Внизу панели — номер версии и «Проверить обновления» (проверка сразу). Сам ничего не скачивает и не ставит.
- В Studio рядом с версией — ссылка «доступна X»; выключить проверку — Studio → «Обновления».
- Установщик тоже проверяет: если есть версия новее, рядом с номером версии появляется «есть vX — скачать» (в консоли — строка со ссылкой).
- Версия берётся из `latest.json` в репозитории релизов, а если его нет — из самого нового файла `vX.Y.Z.zip`.

## 1.18.0 — 2026-10-13
- Установщик: выбор языка при запуске — первым открывается маленькое окно «Русский / English», и весь установщик дальше на выбранном языке. В консольном режиме (`install.cmd`) — вопрос «1. Русский / 2. English». Для запуска без вопроса: параметр `-Lang ru` или `-Lang en`.
- Studio показывала старую версию («1.13.0»): номер брался из настройки, которую пишет только установщик. Теперь версия зашита в сам Redesigned Fox и обновляется вместе с файлами; `tools/build.sh` проверяет, что она совпадает с `VERSION`.

## 1.17.0 — 2026-10-13
- Скрыть вкладки целиком — не компактный вид, а полностью. Два режима:
  - «У края» — вертикальные вкладки спрятаны и выезжают шторкой поверх страницы, когда подводите мышь к левому краю окна; верхний ряд вкладок появляется при наведении на панель адреса;
  - «Полностью» — вкладок не видно совсем, страница на всю ширину.
- Где включить: быстрая панель по кнопке «Дизайн» → «Скрыть вкладки», Studio → «Вкладки → Скрыть вкладки» (выбор режима) или `Alt+Shift+T` — спрятать / показать в любой момент.
- Пока вкладки спрятаны, переключение `Ctrl+Tab` / `Ctrl+PageDown` на секунду показывает список вкладок.

## 1.16.0 — 2026-10-13
- Плашка звонка — отдельно от музыки. Когда в другой вкладке идёт звонок (Telegram, Discord, WhatsApp, Meet и т. д. — сайт занял микрофон или камеру), сверху по центру появляется «островок»: сайт, время звонка, кнопки «выключить микрофон», «выключить камеру», «перейти к звонку». Через 6 секунд сворачивается в маленькую таблетку с таймером, при наведении раскрывается. `Alt+Shift+M` — выключить / включить микрофон из любой вкладки. Вкладка со звонком больше не попадает в музыкальный Now Bar. Плашку можно скрыть в Studio («Показать / скрыть → Плашка звонка»).
- Now Bar: пауза в Telegram и похожих сайтах. Telegram играет музыку из «невидимого» плеера, которого нет на странице, — поэтому пауза часто не срабатывала. Теперь такие плееры запоминаются (Telegram, VK, OK, Яндекс Музыка, Звук, SoundCloud, Discord, WhatsApp) и останавливаются напрямую.
- Now Bar больше не выключает звук вкладки, когда пауза на самом деле сработала: раньше значок звука у вкладки гаснет с задержкой ~3 секунды, и Now Bar принимал это за «всё ещё играет».

![Плашка звонка](../docs/call-bar.jpg)

## 1.15.0 — 2026-10-13
- Кнопка «Дизайн» (палитра на панели) теперь открывает быструю панель прямо под собой: 12 тем, переключатель «Без скруглений», светлое / тёмное оформление, цвет акцента и кнопка «Все настройки дизайна…». Раньше кнопка открывала вкладку настроек — в Floorp с рабочими пространствами эта вкладка могла оказаться скрытой, и казалось, что ничего не происходит. Теперь скрытая вкладка закрывается и открывается новая.
- Смена темы прямо в браузере, без установщика и без перезапуска. Тема меняется сразу во всех окнах, на новой вкладке, в настройках и в PDF, а заодно переписывается в userChrome.css / userContent.css — после перезапуска всё остаётся как выбрали. Темы можно менять и в Redesigned Fox Studio (новый раздел «Тема» сверху).
- «Без скруглений» — убирает вообще все скругления: окно, страница, вкладки, меню, кнопки, адресная строка, новая вкладка, страницы настроек, PDF. Есть в быстрой панели, в Studio (раздел «Форма») и в установщике («Скругление → Без»).
- Настройки установщика теперь всегда сильнее темы, а настройки Studio — сильнее настроек установщика (CSS-слои).
- Для разработчиков: исходники тем переехали в `src/themes/`, готовые темы для установщика и браузера собирает `tools/pack_themes.py` в `files/pdf-tweaks/themes/`.

![Быстрая панель](../docs/quick-panel.jpg)

## 1.14.0 — 2026-10-12
- Новое имя: Redesigned Fox (раньше Floorp Modern) — проект не только для Floorp, а для Firefox и всех его форков. Настройки дизайна теперь называются **Redesigned Fox Studio**. Все ваши настройки сохраняются.
- 6 новых тем, всего 12:
  - Night Drive — ночная дорога за запотевшим стеклом машины: размытые огни отодвинуты к краям, тонкие светящиеся часы как в One UI, стеклянный поиск (идея из комментария на Reddit);
  - Aero — Windows 7: голубое стекло с бликом, глянцевые кнопки;
  - Retro 98 — Windows 98: серые выпуклые кнопки, часы в «окошке», бирюзовый рабочий стол, ноль скруглений;
  - Terminal — зелёный фосфор, моноширинный шрифт, строки развёртки, мигающий курсор;
  - Paper — тёплая бумага, шрифт с засечками, плоско и спокойно;
  - Cyberpunk — срезанные углы, жёлтый неон, розово-голубая сетка города.
- Установщик: галерея тем в 4 колонки, у каждой новой темы своё превью.
- Релизы на GitHub собираются сами: при заливке новой версии появляется релиз с чистым архивом проекта и описанием с картинками.

## 1.13.4 — 2026-10-12
- Studio: настройки сами превращались в серые цвета и «ползунки посередине». Причина — браузер при восстановлении вкладки Studio заполнял все поля и сообщал об этом так, будто их поменял пользователь. Теперь Studio принимает только то, что вы реально трогали; уже испорченные настройки сбрасываются автоматически.
- «Выбранная вкладка»: новый вариант «Без подсветки».
- Форма «Подчёркивание» на вертикальных вкладках — полоска слева, а не снизу.

## 1.13.3 — 2026-10-12
- Studio: проверка, что настройки действительно дошли до окна браузера. Если общий способ не сработал, стили подключаются к каждому окну напрямую; результат пишется в журнал `chrome\pdf-tweaks\fm-log.json`.
- Studio: собранные стили сохраняются в `chrome\pdf-tweaks\fm-studio.css` — видно, что именно применилось.
- Кнопка «Дизайн» на панели: свой обработчик нажатия (в некоторых сборках Floorp обычный не срабатывал), двойные открытия отсекаются; каждое нажатие отмечается в журнале.

## 1.13.2 — 2026-10-12
- Studio: «Файл не найден» по адресу chrome://fmstudio — новый Floorp/Firefox не поддерживает старый способ регистрации адреса. Теперь адрес регистрируется через chrome.manifest; если и это не выйдет, Studio откроется по запасному адресу.
- Кнопка «Дизайн», когда вкладка Studio уже открыта, теперь не только переключается на неё, но и открывает её заново.

## 1.13.1 — 2026-10-12
- Floorp: кнопка «Дизайн» ничего не открывала. Studio теперь открывается как страница браузера (chrome://fmstudio/), а если что-то пойдёт не так — появится уведомление и запись в журнале.
- Floorp: на новой вкладке не было кнопки обоев, и обои из установщика не применялись — новая вкладка Floorp это страница браузера, туда не заходил скрипт. Теперь заходит.

## 1.13.0 — 2026-10-12
- Floorp Modern Studio — страница тонкой настройки дизайна (кнопка «Дизайн» на панели, пункт «Дизайн» в меню ☰, Alt+Shift+S, ссылка в меню обоев). Всё меняется сразу, без перезапуска, поверх любой темы:
  - цвета: акцент, фон окна, поля, меню, текст; прозрачность и размытие меню;
  - форма: скругление и отступ страницы, тень, скругление меню, форма кнопок, плотность;
  - вкладки: 6 форм (таблетки, скруглённые, прямые, подчёркивание, карточки, как в Chrome), 5 стилей выбранной вкладки, высота, ширина, крестик, жирность;
  - адресная строка: высота, скругление, выравнивание, рамка;
  - шрифт интерфейса (в том числе свой) и размер;
  - анимации: скорость и пружинистость;
  - новая вкладка: размер, толщина, шрифт и место часов, дата, ширина поиска, ярлыки, размытие обоев;
  - показать/скрыть: панель закладок, кнопки, Now Bar, полоску загрузки;
  - 6 готовых наборов, сохранение и загрузка настроек файлом, сброс.
- 7 стилей меню правой кнопки: One UI, стекло iOS, Windows 11, macOS, сенсорное, Nothing, неон.
- Окно Ctrl+Tab с превью вкладок и 4 стиля для него: iOS, Windows 11, список, неон.
- Material You: часы столбиком больше не рассыпаются по одной цифре с некоторыми шрифтами.

## 1.12.0 — 2026-10-11
- Обои на новой вкладке (Floorp, Firefox и форки): кнопка слева внизу открывает меню с 10 готовыми обоями (Аврора, Ирис, Закат, Океан, Лес, Ночь, Пудра, Графит, Bloom, Дюна), своей картинкой с компьютера и ползунком затемнения. Выбор сразу применяется во всех открытых новых вкладках.
- Своя картинка автоматически уменьшается до 3200 px и хранится в профиле (`chrome\pdf-tweaks\fm-wallpaper.img`), поэтому новая вкладка открывается быстро.
- В установщике на первой странице — выбор обоев: «Не менять» (по умолчанию), «Как в теме», готовые обои или своя картинка; превью сразу показывает выбранные обои. В консоли — параметр `-Wall`.

## 1.11.0 — 2026-10-10
- Анимации «как на iPhone»: настоящие пружины (с лёгким перелётом) вместо обычных кривых — вкладки, кнопки, меню, панели, адресная строка, новая вкладка, PDF.
  - главное меню ☰ раскрывается из угла, плитки появляются волной;
  - выбранная вкладка мягко «вспухает», закрываемая сжимается и тает;
  - часы на новой вкладке проявляются из размытия, ярлыки выпрыгивают по очереди;
  - вертикальные вкладки: при раскрытии панели названия выплывают следом;
  - боковая панель сайтов Floorp: значки пружинят под курсором и при нажатии, панель выезжает.
- В установщике новый пункт «Анимации»: «Как в iOS» (по умолчанию), «Плавные», «Как в Windows», «Выкл».
- Исправлено: если в Windows выключены эффекты анимации, Firefox и Floorp отключали все анимации — в том числе раскрытие вертикальных вкладок при наведении. В режимах «Как в iOS» и «Плавные» анимации теперь работают всегда.

## 1.10.0 — 2026-10-10
- Больше плавных анимаций во всех темах:
  - вкладки: новая «выныривает», фон и крестик меняются мягко, нажатая вкладка чуть проседает;
  - кнопки панели слегка приподнимаются под курсором, «назад» и «вперёд» кивают в свою сторону, «обновить» поворачивается;
  - меню ☰, загрузки, расширения раскрываются пружинкой; подсказки адресной строки появляются по очереди; подсветка строки разгорается плавно;
  - плашки уведомлений, поиск по странице, боковая панель и закладки на панели въезжают, а не появляются рывком;
  - новая вкладка: часы, поиск и ярлыки выплывают по очереди, ярлыки приподнимаются под курсором;
  - PDF: первые страницы проявляются при открытии, всплывающие меню PDF.js раскрываются пружинкой.
- Если в Windows выключены эффекты анимации, всё это отключается.

## 1.9.2 — 2026-10-10
- Новая вкладка Firefox: часы не появлялись. Firefox заранее готовит новую вкладку в скрытом виде и рисует её только при открытии, а скрипт ждал всего 5 секунд. Теперь он ждёт, сколько нужно. Ярлыки сайтов остаются на месте под поиском; убрать их можно штатно — карандаш внизу справа → «Ярлыки».
- В журнал `chrome\pdf-tweaks\fm-boot.json` пишется, поставились ли часы, — проще искать ошибки.

## 1.9.1 — 2026-10-05
- Firefox: кнопки «назад», «вперёд», «обновить» и другие значки панели были чёрными и сливались с фоном. Firefox (в отличие от Floorp) по умолчанию не даёт встроенным SVG-значкам брать цвет темы — установщик теперь включает это (`svg.context-properties.content.enabled`) во всех браузерах.

## 1.9.0 — 2026-10-05
- Новая вкладка Firefox, LibreWolf, Waterfox и других форков без своей стартовой страницы теперь как у Floorp: большие часы с датой в стиле выбранной темы, без логотипа Firefox, поиск и ярлыки ниже часов. Часы выключаются в установщике вместе с часами Floorp.

## 1.8.4 — 2026-10-05
- PDF, закладки: в списке пропадала кнопка «+ Стр. N», а длинный текст вылезал за край. Пункты меню больше не кнопки `<button>` (их перекрашивали стили PDF.js), у меню жёсткая ширина, текст обрезается многоточием.
- PDF, закладки: ленточка на странице не показывалась — место `::after` занято значком загрузки PDF.js, теперь ленточка на `::before`.

## 1.8.3 — 2026-10-05
- PDF: после переключения видеокарты (встроенная ↔ дискретная) страницы пропадали. Браузер ловит сброс графики и сам перерисовывает все открытые PDF.
- В меню «Тема» просмотрщика PDF — кнопка «↻ Перерисовать страницы» на всякий случай.

## 1.8.2 — 2026-10-05
- PDF: иногда страница оставалась пустой серой, пока не прокрутишь. Теперь просмотрщик сам замечает недорисованную видимую страницу и через 2 с заставляет PDF.js её дорисовать.
- PDF: убраны белые уголки у страниц в тёмном и ночном режиме; пока страница рисуется, её фон уже нужного цвета (без белых вспышек).

## 1.8.1 — 2026-10-05
- Исправлено: плашка «Вы предоставляете доступ к экрану» не менялась — это отдельное окно браузера, и её стили теперь в userChrome.css. Новый вид: капсула с «живой» красной точкой, кнопка-таблетка в цвете акцента, круглая кнопка «свернуть»; во всех темах.

## 1.8.0 — 2026-10-05
- PDF: **закладки страниц**. Кнопка-ленточка на панели открывает список закладок файла (номер страницы и начало текста), клик — переход, × — убрать. `Ctrl+B` — добавить или убрать закладку на текущей странице. На страницах с закладкой в углу видна ленточка. Закладки хранятся для каждого файла.

## 1.7.0 — 2026-10-05
- Шесть тем: One UI, iOS · Liquid Glass, а также новые **Material You** (Pixel, тональные цвета, часы столбиком), **Windows 11** (Fluent, строгие углы, обои Bloom), **macOS** («светофор» вместо кнопок окна, синие меню) и **Nothing** (монохром, красная точка, часы из точек).
- Настройка перед установкой (окно из трёх шагов: Тема → Настройка → Браузеры): цвет акцента (Windows, 8 готовых или свой HEX), светлая/тёмная, скругление страницы и меню, включение функций (Now Bar, полоска загрузки, адрес по центру, часы и живые обои на новой вкладке, просмотрщик PDF). Установщик запоминает выбор.
- Форки Firefox: Floorp, Firefox, Firefox Developer Edition, Firefox Nightly, LibreWolf, Waterfox, Zen Browser, Mercury. Для LibreWolf загрузчик дописывается в её `librewolf.cfg`, не ломая её настройки.
- Консоль: `-Theme`, `-Accent`, `-Mode`, `-Corners`, `-Features`, `-Target all|floorp,librewolf,…`.

## 1.6.0 — 2026-10-05
- Now Bar: обложка трека (или значок сайта), полоска прогресса, мини-режим — через 5 с плашка сворачивается в кружок и раскрывается при наведении.
- Медиа-клавиши клавиатуры (⏯ ⏭ ⏮) управляют плашкой, пока окно браузера активно.
- PDF: документ открывается на той странице, где вы остановились (с кнопкой «С начала»).
- PDF: быстрый текст — клик по пропуску «……» или двойной клик по пустому месту страницы, и сразу можно печатать; после ухода из поля инструмент «Текст» выключается сам.

## 1.5.1 — 2026-10-04
- Now Bar с Telegram и другими сайтами без «медиа-сессии»: пауза сначала через Firefox, потом через сам плеер на странице, а если звук всё равно идёт — выключается звук вкладки. «Продолжить» всё возвращает.
- Название трека: из данных сайта (исполнитель — трек) или из плеера Telegram; обновляется каждые 3 с.
- «Назад/вперёд» там, где сайт не умеет переключать треки, перематывают звук на 10 с.

## 1.5.0 — 2026-10-04
- Now Bar: кнопки «назад» и «вперёд» (трек или перемотка на 10 с, если сайт это поддерживает).
- Now Bar можно перетаскивать мышью, место запоминается. Двойной клик — вернуть вниз по центру.
- Исправлено: на новой вкладке поле поиска было чёрным прямоугольником, а кнопка настроек — квадратной (системный стиль Windows).

## 1.4.2 — 2026-10-04
- Исправлено: кружки палитры в PDF были серыми квадратами. Firefox рисовал их системным стилем кнопок Windows; теперь он отключён (`appearance: none`).

## 1.4.1 — 2026-10-04
- Исправлено: в PDF не выбирался цвет. Просмотрщик запрещает стили через атрибут `style=""` (CSP), поэтому палитра оставалась без цветов и позиции. Теперь стили задаются через CSSOM.

## 1.4.0 — 2026-10-04
- PDF: своя палитра цветов вместо системного окна Windows «Цвет»: 20 цветов, недавние, «Свой цвет» (поле оттенка, полоса цветов, HEX). Системное окно больше не открывается.
- Меню скриншота страницы (Ctrl+Shift+S) в стиле темы.
- Плашка «Вы предоставляете доступ к экрану» — скруглённая капсула.
- Версия установщика: в окне, консоли и профиле; архив называется `FloorpModern-Setup-vX.Y.Z.zip`.

## 1.3.2
- iOS: боковые панели прозрачные (видно обои), поиск на новой вкладке без двойной рамки, круглая кнопка настроек.

## 1.3.1
- Исправлено: окно установщика не открывалось («недопустимое значение для свойства BorderBrush»).

## 1.3.0
- Тема iOS переделана в **Liquid Glass** (iOS 26): обои под окном, стеклянная панель, вкладки, меню, часы; панель PDF поверх страниц.
- One UI: «пружинящие» меню и кнопки, адрес по центру, **Now Bar** для музыки, уведомления о масштабе и звуке, `Alt+Shift+D`, `Alt+Shift+Z`.
- Окно установщика из стекла Windows 11, живое превью темы, переключатель «Новый просмотрщик PDF».

## 1.2.0
- Вторая тема — iOS; установщик в виде окна (`Setup.cmd`).

## 1.1.0
- Установка во Floorp, Firefox или оба браузера.

## 1.0.0
- Первая версия: оформление One UI, новый просмотрщик PDF, установщик для Floorp.
