#!/usr/bin/env python3
"""Floorp Modern: userChrome.css layer (browser UI) + userContent.css layer (about: pages)."""

def svg(body, fill=False, sw="2.1"):
    attrs = ("fill='context-fill'" if fill else
             f"fill='none' stroke='context-fill' stroke-width='{sw}' stroke-linecap='round' stroke-linejoin='round'")
    return ("url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' "
            + attrs + ">" + body + "</svg>\")")

P = lambda d: f"<path d='{d}'/>"

ICONS = {
    "#back-button": svg(P("M19 12H5") + P("M11 6l-6 6 6 6")),
    "#forward-button": svg(P("M5 12h14") + P("M13 6l6 6-6 6")),
    "#reload-button": svg(P("M20 12a8 8 0 1 1-2.35-5.65") + P("M20 4v5h-5")),
    "#stop-button": svg(P("M6 6l12 12M18 6L6 18")),
    "#home-button": svg(P("M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z")),
    "#downloads-button": svg(P("M12 3.5v11") + P("M7 10l5 5 5-5") + P("M4.5 20h15")),
    "#PanelUI-menu-button": svg(P("M4 7h16M4 12h16M4 17h16")),
    "#unified-extensions-button": svg(P("M9.5 4.5a2 2 0 0 1 4 0V6H17a1 1 0 0 1 1 1v3.5h1.5a2 2 0 0 1 0 4H18V18a1 1 0 0 1-1 1h-3.5v-1.5a2 2 0 0 0-4 0V19H6a1 1 0 0 1-1-1v-3.5h1.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h3.5z")),
    "#sidebar-button": svg("<rect x='3' y='4' width='18' height='16' rx='3.5'/>" + P("M9.5 4v16")),
    "#new-tab-button, #tabs-newtab-button, #vertical-tabs-newtab-button": svg(P("M12 5v14M5 12h14")),
    "#alltabs-button": svg(P("M7 10l5 5 5-5")),
    "#PlacesChevron": svg(P("M7 7l5 5-5 5M13 7l5 5-5 5")),
    "#fxa-toolbar-menu-button": svg("<circle cx='12' cy='8.5' r='3.5'/>" + P("M5 19.5c1.3-3.3 4-5 7-5s5.7 1.7 7 5")),
    "#bookmarks-menu-button": svg(P("M7 3.5h10v17l-5-4-5 4z")),
    "#history-panelmenu": svg("<circle cx='12' cy='12' r='8.5'/>" + P("M12 7.5V12l3 2")),
    "#print-button": svg(P("M7 9V3.5h10V9") + "<rect x='3.5' y='9' width='17' height='8' rx='2.5'/>" + P("M7 14h10v6.5H7z")),
    "#screenshot-button": svg(P("M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2")),
    "#developer-button": svg(P("M9 8l-4 4 4 4M15 8l4 4-4 4")),
    "#preferences-button": svg("<circle cx='12' cy='12' r='3'/>" + P("M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z")),
}

TB_NAMES = {'#back-button': 'back', '#forward-button': 'forward', '#reload-button': 'reload', '#stop-button': 'stop', '#home-button': 'home', '#downloads-button': 'downloads', '#PanelUI-menu-button': 'menu', '#unified-extensions-button': 'puzzle', '#sidebar-button': 'sidebar', '#new-tab-button, #tabs-newtab-button, #vertical-tabs-newtab-button': 'plus', '#alltabs-button': 'chevronDown', '#PlacesChevron': 'chevrons', '#fxa-toolbar-menu-button': 'user', '#bookmarks-menu-button': 'bookmark', '#history-panelmenu': 'history', '#print-button': 'print', '#screenshot-button': 'screenshot', '#developer-button': 'code', '#preferences-button': 'settings'}

icon_rules = "\n".join(
    f"{sel} {{ list-style-image: {url} !important; }}\n"
    f":is({sel}) > .toolbarbutton-icon, :is({sel}) > .toolbarbutton-badge-stack > .toolbarbutton-icon "
    f"{{ list-style-image: none !important; min-width: 16px; min-height: 16px; background-color: currentColor !important; "
    f"mask: var(--fm-ic-{TB_NAMES[sel]}, {url.replace('context-fill', 'black')}) center / 16px no-repeat !important; }}"
    for sel, url in ICONS.items()
)

MI = {
    "tab": "<rect x='3.5' y='5' width='17' height='14' rx='3'/><path d='M12 9v6M9 12h6'/>",
    "window": "<rect x='3.5' y='4.5' width='17' height='15' rx='3'/><path d='M3.5 9h17'/>",
    "private": "<path d='M3 10c3-1 5-1 9 0s6 1 9 0'/><circle cx='8' cy='14' r='2.5'/><circle cx='16' cy='14' r='2.5'/>",
    "container": "<rect x='3.5' y='7' width='17' height='12.5' rx='2.5'/><path d='M9 7V5h6v2'/>",
    "grid": "<rect x='4' y='4' width='7' height='7' rx='2'/><rect x='13' y='4' width='7' height='7' rx='2'/><rect x='4' y='13' width='7' height='7' rx='2'/><rect x='13' y='13' width='7' height='7' rx='2'/>",
    "external": "<path d='M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'/>",
    "link": "<path d='M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1'/><path d='M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1'/>",
    "copy": "<rect x='8.5' y='8.5' width='11' height='11' rx='2.5'/><path d='M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5'/>",
    "cut": "<circle cx='6.5' cy='17.5' r='2.5'/><circle cx='17.5' cy='17.5' r='2.5'/><path d='M8.5 16L18 4M15.5 16L6 4'/>",
    "paste": "<rect x='5' y='5' width='14' height='16' rx='2.5'/><path d='M9 5V3.5h6V5'/>",
    "delete": "<path d='M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13'/>",
    "selectall": "<rect x='4' y='4' width='16' height='16' rx='3' stroke-dasharray='3 2.5'/>",
    "undo": "<path d='M9 7L4.5 11.5 9 16'/><path d='M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-2'/>",
    "redo": "<path d='M15 7l4.5 4.5L15 16'/><path d='M19.5 11.5H9a4.5 4.5 0 0 0 0 9h2'/>",
    "save": "<path d='M12 3.5v11M7 10l5 5 5-5M4.5 20h15'/>",
    "bookmark": "<path d='M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z'/>",
    "image": "<rect x='3.5' y='4.5' width='17' height='15' rx='3'/><circle cx='9' cy='10' r='1.8'/><path d='M20.5 16l-5-5L6 19.5'/>",
    "video": "<rect x='2.5' y='6' width='13' height='12' rx='3'/><path d='M15.5 10.5l5-3v9l-5-3'/>",
    "sound": "<path d='M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z'/><path d='M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11'/>",
    "mute": "<path d='M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z'/><path d='M16 9.5l5 5M21 9.5l-5 5'/>",
    "play": "<path d='M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5z'/>",
    "pause": "<path d='M8 5v14M16 5v14'/>",
    "reload": "<path d='M20 12a8 8 0 1 1-2.35-5.65'/><path d='M20 4v5h-5'/>",
    "send": "<path d='M21 3L10 14'/><path d='M21 3l-7 18-4-7-7-4z'/>",
    "screenshot": "<path d='M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2'/>",
    "search": "<circle cx='11' cy='11' r='6.5'/><path d='M20 20l-4.2-4.2'/>",
    "translate": "<path d='M4 6h9M8.5 4v2M6 6c.5 3 2.5 5.5 5 7M11 6c-.5 3-2.5 6-6 8'/><path d='M13 20l3.5-8 3.5 8M14.2 17.5h4.6'/>",
    "code": "<path d='M9 8l-4 4 4 4M15 8l4 4-4 4'/>",
    "inspect": "<rect x='3.5' y='4.5' width='17' height='15' rx='3'/><path d='M8 10l2.5 2-2.5 2M12.5 15H16'/>",
    "a11y": "<circle cx='12' cy='5' r='1.8'/><path d='M5 8.5l7 1.5 7-1.5M12 10v4.5M9 21l3-6.5 3 6.5'/>",
    "print": "<path d='M7 9V3.5h10V9'/><rect x='3.5' y='9' width='17' height='8' rx='2.5'/><path d='M7 14h10v6.5H7z'/>",
    "pin": "<path d='M9 4h6l-1 6 3 3H7l3-3z'/><path d='M12 13v7'/>",
    "close": "<path d='M7 7l10 10M17 7L7 17'/>",
    "group": "<rect x='3.5' y='8' width='17' height='11.5' rx='3'/><path d='M7 4.5h10'/>",
    "move": "<path d='M5 12h14M13 6l6 6-6 6'/>",
    "sleep": "<path d='M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'/>",
    "info": "<circle cx='12' cy='12' r='8.5'/><path d='M12 11v5M12 8h.01'/>",
    "folder": "<path d='M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'/>",
    "edit": "<path d='M4 20l1.2-4.4L15.8 5a2.2 2.2 0 0 1 3.2 3.2L8.4 18.8z'/>",
    "settings": "<circle cx='12' cy='12' r='3'/><path d='M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1'/>",
    "flag": "<path d='M5 21V4h12l-2 4 2 4H5'/>",
    "ai": "<path d='M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'/><path d='M19 16l.6 1.8 1.9.7-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.7z'/>",
    "key": "<circle cx='8' cy='15' r='4'/><path d='M11 12l9-9M16 7l3 3'/>",
    "email": "<rect x='3.5' y='5.5' width='17' height='13' rx='2.5'/><path d='M4 7l8 6 8-6'/>",
    "phone": "<path d='M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z'/>",
    "split": "<rect x='3.5' y='4.5' width='17' height='15' rx='3'/><path d='M12 4.5v15'/>",
    "fullscreen": "<path d='M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'/>",
    "pip": "<rect x='3.5' y='4.5' width='17' height='15' rx='3'/><rect x='12' y='12' width='6' height='5' rx='1'/>",
    "loop": "<path d='M17 4l3 3-3 3M4 12v-2a3 3 0 0 1 3-3h13M7 20l-3-3 3-3M20 12v2a3 3 0 0 1-3 3H4'/>",
    "speed": "<path d='M4 16a8 8 0 1 1 16 0'/><path d='M12 16l4-5'/>",
    "controls": "<path d='M4 7h10M18 7h2M4 17h4M12 17h8'/><circle cx='16' cy='7' r='2'/><circle cx='10' cy='17' r='2'/>",
    "desktop": "<rect x='3.5' y='4.5' width='17' height='12' rx='2.5'/><path d='M9 20h6M12 16.5V20'/>",
    "note": "<path d='M5 4.5h14v15H5z'/><path d='M8.5 9h7M8.5 12.5h7M8.5 16h4'/>",
    "eye": "<path d='M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z'/><circle cx='12' cy='12' r='2.8'/>",
    "marker": "<path d='M9.5 10.5l5-5.5 4.5 4.5-5.5 5z'/><path d='M9.5 10.5L6 14l4 4 3.5-3.5M6 14l-2 4h4M14 20.5h7'/>",
    "sort": "<path d='M7 4v16M4 17l3 3 3-3M14 6h6M14 12h4M14 18h2'/>",
    "line": "<path d='M4 12h16'/>",
    "text": "<path d='M5 7V4.5h14V7M12 4.5v15M9 19.5h6'/>",
    "history": "<circle cx='12' cy='12' r='8.5'/><path d='M12 7.5V12l3 2'/>",
    "check": "<path d='M5 12.5l4.5 4.5L19 7.5'/>",
    "puzzle": "<path d='M9.5 4.5a2 2 0 0 1 4 0V6H17a1 1 0 0 1 1 1v3.5h1.5a2 2 0 0 1 0 4H18V18a1 1 0 0 1-1 1h-3.5v-1.5a2 2 0 0 0-4 0V19H6a1 1 0 0 1-1-1v-3.5h1.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h3.5z'/>",
}

# порядок важен: правило ниже перекрывает правило выше
MI_RULES = [
    ("new", "tab"), ("open", "tab"), ("tab", "tab"), ("frame", "window"), ("window", "window"),
    ("link", "link"), ("copy", "copy"), ("duplicate", "copy"), ("cut", "cut"), ("paste", "paste"), ("select", "selectall"),
    ("save", "save"), ("bookmark", "bookmark"), ("reload", "reload"), ("refresh", "reload"),
    ("image", "image"), ("imagetext", "text"), ("video", "video"), ("audio", "sound"),
    ("play", "play"), ("pause", "pause"), ("mute", "mute"), ("unmute", "sound"), ("playbackrate", "speed"), ("loop", "loop"),
    ("controls", "controls"), ("fullscreen", "fullscreen"), ("pictureinpicture", "pip"), ("mini", "pip"),
    ("send", "send"), ("share", "send"), ("device", "send"), ("screenshot", "screenshot"),
    ("search", "search"), ("engine", "search"), ("translate", "translate"), ("source", "code"), ("goToLine", "code"),
    ("inspect", "inspect"), ("a11y", "a11y"), ("print", "print"), ("pin", "pin"), ("group", "group"),
    ("move", "move"), ("position", "move"), ("unload", "sleep"), ("info", "info"), ("desc", "info"), ("learnmore", "info"),
    ("folder", "folder"), ("edit", "edit"), ("manage", "settings"), ("customize", "settings"),
    ("chat", "ai"), ("aitab", "ai"), ("genai", "ai"), ("smartwindow", "ai"), ("login", "key"), ("password", "key"), ("megalist", "key"),
    ("relay", "email"), ("email", "email"), ("phone", "phone"), ("split", "split"), ("vertical-tabs", "split"),
    ("background", "desktop"), ("note", "note"), ("comment", "note"), ("reveal", "eye"), ("preview", "eye"), ("highlight", "marker"),
    ("sort", "sort"), ("separator", "line"), ("spell", "text"), ("dictionar", "text"), ("bidi", "text"),
    ("history", "history"), ("allow", "check"), ("container", "container"), ("workspace", "grid"),
    ("private", "private"), ("external", "external"), ("extension", "puzzle"), ("report", "flag"),
    ("delete", "delete"), ("remove", "delete"), ("forget", "delete"), ("clear", "delete"), ("close", "close"), ("hide-sidebar", "close"),
    ("undo", "undo"), ("reopen", "undo"), ("redo", "redo"),
    ("saveimage", "save"), ("savevideo", "save"), ("saveaudio", "save"), ("reloadimage", "reload"), ("copyimage", "copy"),
    ("videourl", "link"), ("audiourl", "link"), ("link-to-highlight", "link"), ("stripOnShare", "link"),
    ("reopenInContainer", "container"), ("paste_group", "paste"), ("manage-extension", "settings"), ("ManageExtension", "settings"),
    ("unpin-extension", "pin"), ("ToNewGroup", "group"), ("TabToGroup", "group"),
]

def _mi_url(body):
    return ("url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' "
            "stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'>" + body + "</svg>\")")

MI_ITEM = ':is(menupopup:not(#ContentSelectDropdown *, menulist *), menupopup:not(#ContentSelectDropdown *, menulist *) > menugroup) > :is(menuitem, menu):not([type="checkbox"], [type="radio"], .menuitem-iconic, .menu-iconic, .bookmark-item)'
MI_NAMES = {'tab': 'tabNew', 'window': 'window', 'private': 'private', 'container': 'container', 'grid': 'grid', 'external': 'external', 'link': 'link', 'copy': 'copy', 'cut': 'cut', 'paste': 'paste', 'delete': 'delete', 'selectall': 'selectAll', 'undo': 'undo', 'redo': 'redo', 'save': 'save', 'bookmark': 'star', 'image': 'image', 'video': 'video', 'sound': 'sound', 'mute': 'mute', 'play': 'play', 'pause': 'pause', 'reload': 'reload', 'send': 'send', 'screenshot': 'screenshot', 'search': 'search', 'translate': 'translate', 'code': 'code', 'inspect': 'inspect', 'a11y': 'a11y', 'print': 'print', 'pin': 'pin', 'close': 'close', 'group': 'tabs', 'move': 'forward', 'sleep': 'tabSleep', 'info': 'info', 'folder': 'folder', 'edit': 'edit', 'settings': 'settings', 'flag': 'flag', 'ai': 'ai', 'key': 'key', 'email': 'email', 'phone': 'phone', 'split': 'split', 'fullscreen': 'fullscreen', 'pip': 'pip', 'loop': 'loop', 'speed': 'speed', 'controls': 'permissions', 'desktop': 'monitor', 'note': 'note', 'eye': 'eye', 'marker': 'marker', 'sort': 'sort', 'line': 'separator', 'text': 'text', 'history': 'history', 'check': 'check', 'puzzle': 'puzzle'}

menu_icon_rules = "\n".join(
    [MI_ITEM + "::before { content: \"\"; flex: none; width: 16px; height: 16px; margin-inline-end: 10px; "
     "background-color: currentColor; opacity: .75; mask: var(--fm-mi, linear-gradient(transparent, transparent)) center / 16px no-repeat; }"]
    + [f'{MI_ITEM}[id*="{k}" i] {{ --fm-mi: var(--fm-ic-{MI_NAMES[v]}, {_mi_url(MI[v])}); }}' for k, v in MI_RULES]
)

TOKENS = r"""
  --fm-accent: light-dark(AccentColor, color-mix(in srgb, AccentColor 62%, white));
  --fm-on-accent: light-dark(AccentColorText, color-mix(in srgb, AccentColor 22%, black));
  --fm-radius: 22px;
  --fm-gap: 8px;
  --fm-frame:  light-dark(#f2f3f5, #000000);
  --fm-bar:    light-dark(#ffffff, #17181a);
  --fm-field:  light-dark(#ffffff, #1f2022);
  --fm-line:   light-dark(rgb(0 0 0 / .07), rgb(255 255 255 / .07));
  --fm-ink:    light-dark(#111214, #f2f2f3);
  --fm-muted:  light-dark(#6b6f76, #9a9da3);
  --fm-hover:  light-dark(rgb(0 0 0 / .05), rgb(255 255 255 / .08));
  --fm-press:  light-dark(rgb(0 0 0 / .10), rgb(255 255 255 / .14));
  --fm-soft:   color-mix(in srgb, var(--fm-accent) 17%, transparent);
  --fm-shine:  inset 0 1px 0 light-dark(rgb(255 255 255 / .95), rgb(255 255 255 / .07));
  --fm-pop:    0 4px 10px light-dark(rgb(0 0 0 / .06), rgb(0 0 0 / .45)),
               0 22px 56px light-dark(rgb(0 0 0 / .14), rgb(0 0 0 / .65));
  --fm-card:   0 1px 3px light-dark(rgb(0 0 0 / .05), rgb(0 0 0 / .6)),
               0 10px 30px light-dark(rgb(0 0 0 / .06), rgb(0 0 0 / .4));
  --fm-font:   "Segoe UI Variable Display", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
"""

CHROME = r"""
/* ======================= FLOORP-MODERN BEGIN ======================= */
/* Блок ставит и убирает установщик. Правки внутри пропадут при переустановке. */

:root {
@TOKENS@
  --color-accent-primary: var(--fm-accent) !important;
  --color-accent-primary-hover: color-mix(in srgb, var(--fm-accent) 88%, var(--fm-ink)) !important;
  --color-accent-primary-active: color-mix(in srgb, var(--fm-accent) 76%, var(--fm-ink)) !important;
  --focus-outline-color: var(--fm-accent) !important;
  --toolbar-field-focus-border-color: var(--fm-accent) !important;
  --toolbarbutton-border-radius: 999px !important;
  --tab-border-radius: 999px !important;
  --tab-background-color-hover: var(--fm-hover) !important;
  --chrome-block-radius: var(--fm-radius) !important;
  --border-radius-medium: 14px !important;
  --arrowpanel-border-radius: 26px !important;
  --arrowpanel-menuitem-border-radius: 16px !important;
  --menuitem-border-radius: 14px !important;
  --panel-shadow: var(--fm-pop) !important;
}

#navigator-toolbox, #sidebar-main, #panel-sidebar-select-box, menupopup, panel, tooltip {
  font-family: var(--fm-font) !important;
}

:root:not([lwtheme]) {
  --toolbox-background-color: var(--fm-frame) !important;
  --toolbox-background-color-inactive: var(--fm-frame) !important;
  --toolbar-background-color: var(--fm-frame) !important;
  --toolbar-bgcolor: var(--fm-frame) !important;
  --sidebar-background-color: var(--fm-frame) !important;
  --panel-sidebar-background-color: var(--fm-frame) !important;
  --toolbox-background-image: none !important;
}
:root:not([lwtheme]) :is(#navigator-toolbox, #nav-bar, #PersonalToolbar, #TabsToolbar, #browser, #sidebar-main, #sidebar-box, #panel-sidebar-select-box, #nora-statusbar) {
  background-color: var(--fm-frame) !important;
  background-image: none !important;
}
#navigator-toolbox { border-bottom: 0 !important; }
#nav-bar { box-shadow: none !important; border-top: 0 !important; padding-block: 4px !important; }

:root:not([inDOMFullscreen], [inFullscreen]) #tabbrowser-tabbox {
  padding: 0 var(--fm-gap) var(--fm-gap) !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
}
:root:not([inDOMFullscreen], [inFullscreen]) #tabbrowser-tabpanels .browserContainer {
  border-radius: var(--fm-radius) !important;
  overflow: clip !important;
  border: 0 !important;
  box-shadow: var(--fm-card) !important;
  outline: none !important;
}
#tabbrowser-tabpanels { background: transparent !important; }

toolbar .toolbarbutton-1 {
  --toolbarbutton-hover-background: var(--fm-hover) !important;
  --toolbarbutton-active-background: var(--fm-press) !important;
}
toolbar .toolbarbutton-1 > :is(.toolbarbutton-icon, .toolbarbutton-badge-stack, .toolbarbutton-text) {
  border-radius: 999px !important;
}
toolbar .toolbarbutton-1[disabled] { opacity: .3 !important; }
toolbarbutton:is([open], [checked]) > :is(.toolbarbutton-icon, .toolbarbutton-badge-stack) {
  background-color: var(--fm-soft) !important;
  fill: var(--fm-accent) !important;
}

@ICONS@

#urlbar { --urlbar-min-height: 38px !important; }
#urlbar-background, .urlbar-background {
  border-radius: 999px !important;
  background-color: color-mix(in srgb, currentColor 9%, var(--toolbar-field-background-color, transparent)) !important;
  border: 0 !important;
  box-shadow: var(--fm-shine), 0 1px 3px light-dark(rgb(0 0 0 / .08), rgb(0 0 0 / .5)) !important;
}
#urlbar-input { font-size: 14px !important; }
#urlbar-input-container { padding-inline: 6px !important; }
.urlbarView-row, .urlbarView-row-inner { border-radius: 16px !important; }
.urlbarView-row[selected] > .urlbarView-row-inner {
  background-color: var(--fm-soft) !important;
  color: inherit !important;
}
#identity-box, #tracking-protection-icon-container, .searchmode-switcher, #urlbar-searchmode-switcher,
#identity-icon-box, #identity-permission-box, .urlbar-page-action {
  border-radius: 999px !important;
}

.tabbrowser-tab > .tab-stack > .tab-background {
  border-radius: 999px !important;
  outline: none !important;
}
.tabbrowser-tab[selected] > .tab-stack > .tab-background,
.tabbrowser-tab[multiselected] > .tab-stack > .tab-background {
  background: var(--fm-soft) !important;
  box-shadow: none !important;
}
.tabbrowser-tab[selected] .tab-label { color: var(--fm-accent) !important; }
.tabbrowser-tab:not([selected]):hover > .tab-stack > .tab-background { background: var(--fm-hover) !important; }
.tab-label { font-size: 13px !important; }
.tab-close-button { border-radius: 999px !important; }
.tab-close-button:hover { background: var(--fm-hover) !important; }
.tab-throbber, .tab-loading-burst { color: var(--fm-accent) !important; }

#PersonalToolbar { padding-block: 0 6px !important; }
#PersonalToolbar .toolbarbutton-1 {
  border-radius: 999px !important;
  padding: 5px 11px !important;
  margin-inline: 2px !important;
}
/* закладки без рамок: подсветка только под курсором, у папок значок цвета акцента и стрелка */
#PlacesToolbarItems > .bookmark-item {
  position: relative;
  border-radius: 8px !important;
  padding: 4px 8px !important;
  margin-inline: 1px !important;
  background: none !important;
  box-shadow: none !important;
}
#PlacesToolbarItems > .bookmark-item:hover { background: color-mix(in srgb, currentColor 10%, transparent) !important; }
#PlacesToolbarItems > .bookmark-item[open] { background: color-mix(in srgb, currentColor 14%, transparent) !important; }
#PlacesToolbarItems > .bookmark-item > .toolbarbutton-text { font-size: 12.5px !important; font-weight: 400 !important; }
#PlacesToolbarItems > .bookmark-item[container] > .toolbarbutton-icon {
  list-style-image: none !important;
  width: 16px !important;
  height: 16px !important;
  background: var(--fm-accent) !important;
  mask: var(--fm-ic-folder) center / 16px no-repeat;
}
#PlacesToolbarItems > .bookmark-item[container]::after {
  content: "";
  width: 10px;
  height: 10px;
  margin-inline-start: 5px;
  background: currentColor;
  opacity: .45;
  mask: var(--fm-ic-chevronDown) center / 10px no-repeat;
}
/* между папками и сайтами — тонкая черта */
#PlacesToolbarItems > .bookmark-item[container] + .bookmark-item:not([container]) { margin-inline-start: 13px !important; }
#PlacesToolbarItems > .bookmark-item[container] + .bookmark-item:not([container])::before {
  content: "";
  position: absolute;
  inset-inline-start: -7px;
  top: 25%;
  height: 50%;
  width: 1px;
  background: currentColor;
  opacity: .2;
}
#PlacesToolbarItems > toolbarseparator { display: none !important; }

/* без обрезки и теней: внутри живая страница, они вызывают перерисовку */
#panel-sidebar-select-box { border-inline: 0 !important; }
.panel-sidebar-panel, .panel-sidebar-actions {
  border-radius: 999px !important;
  box-shadow: none !important;
}
.panel-sidebar-panel:hover, .panel-sidebar-actions:hover {
  background-color: var(--fm-hover) !important;
  box-shadow: none !important;
}
.panel-sidebar-panel[data-checked="true"] {
  background-color: var(--fm-soft) !important;
  box-shadow: none !important;
}
#panel-sidebar-box, #panel-sidebar-header {
  background: var(--fm-bar) !important;
  background-image: none !important;
}
#panel-sidebar-splitter, #sidebar-splitter { border: 0 !important; }
.sidebar-splitter:hover { background-color: color-mix(in srgb, var(--fm-accent) 45%, transparent) !important; }
:root { --toolbarbutton-icon-fill-attention: var(--fm-accent) !important; }
#downloads-button[progress] > .toolbarbutton-badge-stack > #downloads-indicator-anchor > #downloads-indicator-icon {
  visibility: visible !important;
  fill: var(--fm-accent) !important;
  list-style-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='context-fill' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'><path d='M12 3.5v11'/><path d='M7 10l5 5 5-5'/></svg>") !important;
}
#downloads-button > .toolbarbutton-badge-stack { position: relative; }
#downloads-button > .toolbarbutton-badge-stack > #downloads-indicator-progress-outer {
  position: absolute;
  grid-area: auto !important;
  inset-inline: calc(50% - 5.5px) auto !important;
  inset-block: calc(50% + 4.5px) auto !important;
  justify-content: flex-start !important;
  width: 11px !important;
  height: 2px !important;
  margin: 0 !important;
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--fm-ink) 22%, transparent) !important;
}
#downloads-indicator-progress-inner {
  width: var(--download-progress-pcent) !important;
  height: 100% !important;
  border-radius: inherit !important;
  background: var(--fm-accent) !important;
}

menupopup, panel {
  --panel-background: var(--fm-menu) !important;
  --panel-color: var(--fm-ink) !important;
  --panel-padding: 8px !important;
  --menuitem-padding: 8px 14px !important;
  --arrowpanel-dimmed: var(--fm-hover) !important;
  --arrowpanel-dimmed-further: var(--fm-press) !important;
}
menupopup > :is(menuitem, menu) { border-radius: 14px !important; min-height: 36px !important; }
menupopup > menuseparator { opacity: .4 !important; margin-inline: 14px !important; }
.subviewbutton { border-radius: 16px !important; min-height: 38px !important; }
.subviewbutton:not([disabled]):hover { background-color: var(--fm-hover) !important; }
.panel-footer > button, button.primary, .popup-notification-primary-button,
.popup-notification-secondary-button, .footer-button {
  border-radius: 999px !important;
}
button.primary, .popup-notification-primary-button {
  background-color: var(--fm-accent) !important;
  color: var(--fm-on-accent) !important;
}
tooltip {
  appearance: none !important;
  background: var(--fm-bar) !important;
  color: var(--fm-ink) !important;
  border: 1px solid var(--fm-line) !important;
  border-radius: 999px !important;
  padding: 6px 12px !important;
}

.toolbarbutton-badge {
  background-color: var(--fm-accent) !important;
  color: var(--fm-on-accent) !important;
  box-shadow: none !important;
  border-radius: 999px !important;
}
#nav-bar toolbarspring { max-width: 64px !important; }
findbar { border-top: 0 !important; background: var(--fm-frame) !important; }
findbar .findbar-textbox { border-radius: 999px !important; }
.notificationbox-stack notification-message, .infobar { border-radius: 18px !important; }
:is(moz-message-bar, notification-message) {
  --fm-mb: var(--fm-accent);
  --message-bar-background-color: color-mix(in srgb, var(--fm-mb) 12%, var(--fm-bar)) !important;
  --message-bar-text-color: var(--fm-ink) !important;
  --message-bar-icon-color: var(--fm-mb) !important;
  --message-bar-border-color: color-mix(in srgb, var(--fm-mb) 22%, var(--fm-line)) !important;
  --link-color: var(--fm-accent) !important;
  --link-color-hover: var(--fm-accent) !important;
}
:is(moz-message-bar, notification-message)[type="warning"] { --fm-mb: #f5a623; }
:is(moz-message-bar, notification-message):is([type="error"], [type="critical"]) { --fm-mb: #e5484d; }
:is(moz-message-bar, notification-message)[type="success"] { --fm-mb: #30a46c; }

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}

#PlacesToolbarItems > .bookmark-item:active { scale: .94; }

#urlbar:not([focused], [open]) #urlbar-input,
moz-urlbar:not([focused], [open]) .urlbar-input { text-align: center !important; }

.tabbrowser-tab:hover .tab-icon-image { scale: 1.12; }
.tabbrowser-tab[selected] .tab-label { font-weight: 600 !important; }

/* режим фокуса, Alt+Shift+Z */
:root[fm-focus] :is(#PersonalToolbar, #sidebar-main, #sidebar-box, #panel-sidebar-select-box, #panel-sidebar-box, #sidebar-splitter, #panel-sidebar-splitter) {
  visibility: collapse !important;
}

.fm-nowbar {
  position: fixed; left: 50%; bottom: 16px; z-index: 1001;
  display: flex; align-items: center; gap: 4px;
  width: max-content; max-width: min(460px, calc(100vw - 40px));
  padding: 6px 6px 6px 8px; border-radius: 999px;
  background: var(--fm-bar); color: var(--fm-ink);
  border: 1px solid var(--fm-line);
  box-shadow: var(--fm-shine), var(--fm-pop);
  font: 500 13px var(--fm-font);
  opacity: 0; translate: -50% 18px; scale: .96;
  pointer-events: none; cursor: grab;
  transition: opacity .25s ease, translate .4s cubic-bezier(.2, .9, .25, 1.15), scale .4s cubic-bezier(.2, .9, .25, 1.15);
}
.fm-nowbar.fm-in { opacity: 1; translate: -50% 0; scale: 1; pointer-events: auto; }
.fm-nowbar-eq {
  flex: none; width: 30px; height: 30px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; gap: 2px;
  position: relative; overflow: hidden;
  background: var(--fm-accent);
}
.fm-nowbar-eq > span {
  width: 3px; height: 12px; border-radius: 2px; background: var(--fm-on-accent);
  transform-origin: 50% 100%;
  animation: fm-eq .9s ease-in-out infinite alternate;
}
.fm-nowbar-eq > span:nth-child(2) { animation-delay: -.3s; }
.fm-nowbar-eq > span:nth-child(3) { animation-delay: -.6s; }
.fm-nowbar[data-paused] .fm-nowbar-eq > span { animation: none; transform: scaleY(.35); }
@keyframes fm-eq { from { transform: scaleY(.3); } to { transform: scaleY(1); } }
.fm-nowbar-title {
  flex: 1; min-width: 0; padding: 0 8px; cursor: pointer;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.fm-nowbar-title:hover { color: var(--fm-accent); }
.fm-nowbar-btn {
  flex: none; width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
  display: grid; place-items: center;
}
.fm-nowbar-btn::before { content: ""; width: 16px; height: 16px; background: currentColor; mask: var(--i) center / 16px no-repeat; }
.fm-nowbar-close::before { width: 14px; height: 14px; mask-size: 14px; }
.fm-nowbar-btn:hover { background-color: var(--fm-hover); }
.fm-nowbar-btn:active { background-color: var(--fm-press); }
.fm-nowbar-play { --i: var(--fm-ic-pause); }
.fm-nowbar[data-paused] .fm-nowbar-play { --i: var(--fm-ic-play); }
.fm-nowbar-mute { --i: var(--fm-ic-sound); }
.fm-nowbar[data-muted] .fm-nowbar-mute { --i: var(--fm-ic-mute); }
.fm-nowbar-close { --i: var(--fm-ic-close); opacity: .7; }
:root[fm-nowbar] .fm-toasts { bottom: 76px; }
.fm-nowbar.fm-dragging { cursor: grabbing; transition: opacity .25s ease !important; }
.fm-nowbar[data-moved] { translate: 0 18px; }
.fm-nowbar[data-moved].fm-in { translate: 0 0; }
.fm-nowbar-btn[hidden] { display: none !important; }
.fm-nowbar-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: none; }
.fm-nowbar[data-art] .fm-nowbar-art { display: block; }
.fm-nowbar[data-art] .fm-nowbar-eq { box-shadow: 0 0 0 1px var(--fm-line); }
.fm-nowbar[data-art][data-paused] .fm-nowbar-art { opacity: .55; filter: grayscale(.4); }
.fm-nowbar-progress {
  position: absolute; left: 46px; right: 16px; bottom: 3px; height: 2px;
  border-radius: 2px; background: var(--fm-line); overflow: hidden; display: none;
}
.fm-nowbar[data-progress] .fm-nowbar-progress { display: block; }
.fm-nowbar-progress-fill {
  height: 100%; background: var(--fm-accent); transform-origin: 0 50%; transform: scaleX(0);
  transition: transform 1s linear;
}
.fm-nowbar.fm-mini { padding: 5px; gap: 0; }
.fm-nowbar.fm-mini > :not(.fm-nowbar-eq) { display: none !important; }
.fm-nowbar.fm-mini .fm-nowbar-eq { width: 34px; height: 34px; }

.fm-pw {
  position: fixed; z-index: 1002;
  display: flex; flex-direction: column;
  border-radius: var(--fm-radius); overflow: clip;
  background: var(--fm-menu); color: var(--fm-ink);
  border: 1px solid var(--fm-line);
  box-shadow: var(--fm-shine), var(--fm-pop);
  backdrop-filter: blur(24px);
  font: 13px var(--fm-font);
}
:root:is([inDOMFullscreen], [inFullscreen]) .fm-pw { display: none; }
.fm-pw-head { display: flex; align-items: center; gap: 2px; padding: 10px 8px 6px 16px; }
.fm-pw-title { font-weight: 700; font-size: 15px; }
.fm-pw-count { flex: 1; padding-inline-start: 8px; color: var(--fm-muted); }
.fm-pw-btn {
  appearance: none; flex: none; width: 30px; height: 30px; padding: 0;
  border: 0; border-radius: calc(var(--fm-radius) * 2); background: transparent; color: inherit;
}
.fm-pw-btn[hidden] { display: none; }
.fm-pw-btn::before {
  content: ""; display: block; width: 16px; height: 16px; margin: auto;
  background: currentColor; mask: var(--i) center / contain no-repeat;
}
.fm-pw-btn:hover { background: var(--fm-hover); }
.fm-pw-btn:active { background: var(--fm-press); }
.fm-pw-add { --i: var(--fm-ic-plus); }
.fm-pw-gear { --i: var(--fm-ic-settings); }
.fm-pw-full { --i: var(--fm-ic-fullscreen); }
.fm-pw-close { --i: var(--fm-ic-close); }
.fm-pw-lock { --i: var(--fm-ic-lock); }
.fm-pw-copy { --i: var(--fm-ic-copy); }
.fm-pw-go { --i: var(--fm-ic-external); }
.fm-pw-eye { --i: var(--fm-ic-eye); }
.fm-pw-eye[data-on] { --i: var(--fm-ic-eyeOff); }
.fm-pw-search {
  margin: 4px 12px 8px !important; height: 34px; padding: 0 14px !important;
  border: 0 !important; border-radius: calc(var(--fm-radius) * 2) !important; outline: none;
  background: var(--fm-field) !important; color: inherit; font: inherit;
}
.fm-pw-search:focus-visible { box-shadow: 0 0 0 2px var(--fm-accent); }
.fm-pw:not([data-list]) .fm-pw-search { display: none; }
.fm-pw-body { flex: 1; min-height: 0; overflow: auto; padding: 0 8px 12px; }
.fm-pw-section { padding: 10px 8px 4px; font-size: 11px; font-weight: 600; color: var(--fm-muted); text-transform: uppercase; letter-spacing: .04em; }
.fm-pw-row {
  display: flex; align-items: center; gap: 10px;
  padding: 7px 6px 7px 8px; border-radius: calc(var(--fm-radius) * .55); cursor: pointer; outline: none;
}
.fm-pw-row:is(:hover, :focus-visible) { background: var(--fm-hover); }
.fm-pw-row .fm-pw-copy { opacity: 0; }
.fm-pw-row:is(:hover, :focus-visible) .fm-pw-copy { opacity: 1; }
.fm-pw-av {
  flex: none; position: relative; width: 32px; height: 32px; border-radius: calc(var(--fm-radius) * .45);
  display: grid; place-items: center; overflow: hidden;
  background: var(--fm-soft); color: var(--fm-accent); font-weight: 700;
}
.fm-pw-av > img { position: absolute; inset: 0; width: 18px; height: 18px; margin: auto; }
.fm-pw-av[data-img] { color: transparent; background: var(--fm-field); }
.fm-pw-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.fm-pw-text > * { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fm-pw-text > span { color: var(--fm-muted); font-size: 12px; }
.fm-pw-empty { padding: 40px 16px; text-align: center; color: var(--fm-muted); }
.fm-pw-empty > b { display: block; color: var(--fm-ink); font-size: 14px; margin-bottom: 6px; }
.fm-pw-empty > p { margin: 0 0 14px; }
.fm-pw-protect { position: relative; margin: 2px 4px 8px; padding: 12px 34px 12px 14px; border-radius: calc(var(--fm-radius) * .65); background: var(--fm-soft); }
.fm-pw-protect > p { margin: 4px 0 10px; color: var(--fm-muted); }
.fm-pw-protect > .fm-pw-close { position: absolute; top: 4px; inset-inline-end: 4px; width: 26px; height: 26px; }
.fm-pw-back {
  appearance: none; position: relative; margin: 0 0 4px; padding: 6px 10px 6px 24px;
  border: 0; border-radius: calc(var(--fm-radius) * 2); background: transparent;
  color: var(--fm-accent); font: inherit; font-weight: 600;
}
.fm-pw-back::before {
  content: ""; position: absolute; left: 6px; top: 50%; width: 14px; height: 14px; translate: 0 -50%;
  background: currentColor; mask: var(--fm-ic-chevronLeft) center / contain no-repeat;
}
.fm-pw-back:hover { background: var(--fm-hover); }
.fm-pw-site { display: flex; align-items: center; gap: 10px; padding: 6px 8px 12px; }
.fm-pw-site > b { flex: 1; min-width: 0; font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fm-pw-site > .fm-pw-av { width: 40px; height: 40px; border-radius: calc(var(--fm-radius) * .55); }
.fm-pw-field {
  display: flex; align-items: center; flex-wrap: wrap; gap: 2px;
  margin: 0 4px 8px; padding: 8px 6px 8px 12px; border-radius: calc(var(--fm-radius) * .65); background: var(--fm-field);
}
.fm-pw-label { flex: 0 0 100%; font-size: 11px; color: var(--fm-muted); }
.fm-pw-value { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; user-select: text; }
.fm-pw-secret .fm-pw-value { font-family: ui-monospace, Consolas, monospace; }
.fm-pw-input { flex: 1; min-width: 0; height: 28px; margin: 0 !important; padding: 0 !important; border: 0 !important; outline: none; background: transparent !important; box-shadow: none !important; color: inherit; font: inherit; font-size: 14px; }
.fm-pw-edit:focus-within { box-shadow: 0 0 0 2px var(--fm-accent); }
.fm-pw-input:focus { outline: none !important; }
.fm-pw-input::-moz-reveal { display: none !important; }
.fm-pw-when { padding: 0 16px 12px; font-size: 12px; color: var(--fm-muted); }
.fm-pw-note { margin: 0 12px 10px; font-size: 12px; color: var(--fm-muted); }
.fm-pw-error { margin: 0 12px 10px; font-size: 12px; color: #e5484d; }
.fm-pw-error[hidden] { display: none; }
.fm-pw-meter { height: 4px; margin: 0 12px 10px; border-radius: 2px; background: var(--fm-field); overflow: hidden; }
.fm-pw-meter > i { display: block; width: 0; height: 100%; border-radius: 2px; }
.fm-pw-actions { display: flex; gap: 8px; padding: 4px; }
.fm-pw-actions > button { flex: 1; }
:is(.fm-pw-primary, .fm-pw-plain, .fm-pw-danger) {
  appearance: none; height: 34px; padding: 0 16px; border: 0; border-radius: calc(var(--fm-radius) * 2);
  background: var(--fm-field); color: inherit; font: inherit; font-weight: 600;
}
.fm-pw-primary { background: var(--fm-accent); color: var(--fm-on-accent); }
.fm-pw-primary:hover { filter: brightness(1.08); }
:is(.fm-pw-plain, .fm-pw-danger):hover { background: var(--fm-hover); }
.fm-pw-danger { color: #e5484d; }
.fm-pw-danger[data-confirm], .fm-pw-danger[data-confirm]:hover { background: #e5484d; color: #fff; }
.titlebar-button { -moz-context-properties: fill, fill-opacity; fill: currentColor; }
.titlebar-min { content: url("resource://hdicons/minimize.svg") !important; }
.titlebar-max { content: url("resource://hdicons/maximize.svg") !important; }
.titlebar-restore { content: url("resource://hdicons/restoreWin.svg") !important; }
.titlebar-close { content: url("resource://hdicons/close.svg") !important; }
.titlebar-button { width: 46px !important; height: var(--hd-titlebar-h, 32px) !important; padding: calc((var(--hd-titlebar-h, 32px) - 18px) / 2) 14px !important; box-sizing: border-box !important; object-fit: contain; }
#panel-sidebar-select-box #hd-panel > img { content: url("resource://hdicons/fileText.svg"); -moz-context-properties: fill, fill-opacity; fill: currentColor; }
.tabbrowser-tab .tab-close-button { list-style-image: url("resource://hdicons/close.svg") !important; -moz-context-properties: fill, fill-opacity; fill: currentColor; }
/* «Сведения о странице»: вкладки были картинками из одного PNG */
:is(#generalTab, #mediaTab, #permTab, #securityTab) { -moz-image-region: auto !important; -moz-context-properties: fill, fill-opacity; fill: currentColor; }
#generalTab { list-style-image: url("resource://hdicons/pageInfo.svg") !important; }
#mediaTab { list-style-image: url("resource://hdicons/media.svg") !important; }
#permTab { list-style-image: url("resource://hdicons/permissions.svg") !important; }
#securityTab { list-style-image: url("resource://hdicons/lock.svg") !important; }
#QRCodeGeneratePageAction-image { list-style-image: url("resource://hdicons/qr.svg") !important; }
#ipprotection-button :is(.toolbarbutton-icon, .ipprotection-icon-layer) { width: 16px !important; height: 16px !important; }
#panel-sidebar-select-box img[src^="data:image/svg+xml"] { content: url("resource://hdicons/note.svg"); -moz-context-properties: fill, fill-opacity; fill: currentColor; }
.fm-pw-grip { position: absolute; bottom: 0; left: 0; width: 16px; height: 16px; cursor: nesw-resize; }
.fm-pw[data-start] .fm-pw-grip { left: auto; right: 0; cursor: nwse-resize; }
.fm-pw[data-bottom] .fm-pw-grip { bottom: auto; top: 0; cursor: nwse-resize; }
.fm-pw[data-bottom][data-start] .fm-pw-grip { cursor: nesw-resize; }
.fm-nowbar.fm-in:not(.fm-mini) { animation: fm-nowbar-grow .35s cubic-bezier(.2, .9, .25, 1.15); }
@keyframes fm-nowbar-grow { from { scale: .92; } }
.fm-nowbar-prev { --i: var(--fm-ic-prev); }
.fm-nowbar-next { --i: var(--fm-ic-next); }

#navigator-toolbox { position: relative !important; }
@PROGRESS@

.fm-toasts {
  position: fixed; inset-inline: 0; bottom: 28px; z-index: 1000;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  pointer-events: none;
}
.fm-toast {
  display: flex; align-items: center; gap: 10px;
  padding: 11px 18px 11px 14px; border-radius: 999px;
  background: var(--fm-bar); color: var(--fm-ink);
  font: 500 13.5px var(--fm-font);
  box-shadow: var(--fm-shine), var(--fm-pop);
  border: 1px solid var(--fm-line);
  opacity: 0; transform: translateY(14px);
  transition: opacity .28s ease, transform .35s cubic-bezier(.2, .9, .25, 1.2);
}
.fm-toast.fm-in { opacity: 1; transform: none; }
.fm-toast.fm-out { opacity: 0; transform: translateY(8px); }
.fm-toast-dot {
  width: 9px; height: 9px; border-radius: 50%; background: var(--fm-accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--fm-accent) 22%, transparent);
}
.fm-toast[data-kind="ok"] .fm-toast-dot { background: #34c759; box-shadow: 0 0 0 4px rgb(52 199 89 / .22); }
.fm-toast[data-kind="warn"] .fm-toast-dot { background: #ff9f0a; box-shadow: 0 0 0 4px rgb(255 159 10 / .22); }

#fm-theme-button { list-style-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='context-fill' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='8'/><path d='M12 4a8 8 0 0 1 0 16z' fill='context-fill'/></svg>") !important; }
#fm-theme-button[fm-theme="1"] { list-style-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='context-fill' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='4'/><path d='M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'/></svg>") !important; }
#fm-theme-button[fm-theme="0"] { list-style-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='context-fill' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'><path d='M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'/></svg>") !important; }

/* --fm-spring, --fm-ease и --fm-k подменяет установщик (режим анимаций) */
:root {
  --fm-spring: cubic-bezier(.2, .9, .25, 1.15);
  --fm-ease: cubic-bezier(.2, .8, .2, 1);
  --fm-k: 1;
}

.tabbrowser-tab:not([pinned]) > .tab-stack { animation: fm-tab-open calc(.42s * var(--fm-k)) var(--fm-spring) both; }
@keyframes fm-tab-open { from { opacity: 0; translate: 0 10px; scale: .86; } }
.tabbrowser-tab > .tab-stack { transition: opacity calc(.2s * var(--fm-k)) ease, scale calc(.25s * var(--fm-k)) var(--fm-ease); }
.tabbrowser-tab[closing] > .tab-stack { opacity: 0; scale: .85; }
.tabbrowser-tab[selected] .tab-background { animation: fm-tab-sel calc(.45s * var(--fm-k)) var(--fm-spring); }
@keyframes fm-tab-sel { from { scale: .9; opacity: .4; } }
.tabbrowser-tab .tab-background {
  transition: background-color calc(.28s * var(--fm-k)) ease, box-shadow calc(.3s * var(--fm-k)) ease,
              outline-color calc(.28s * var(--fm-k)) ease, scale calc(.35s * var(--fm-k)) var(--fm-spring) !important;
}
.tabbrowser-tab:not([selected]):active .tab-background { scale: .95; }
.tabbrowser-tab .tab-close-button {
  transition: opacity .2s ease, background-color .2s ease, scale calc(.3s * var(--fm-k)) var(--fm-spring) !important;
}
.tabbrowser-tab .tab-close-button:hover { scale: 1.15; }
.tabbrowser-tab .tab-close-button:active { scale: .85; }
.tabbrowser-tab .tab-label { transition: color .25s ease !important; }
.tabbrowser-tab .tab-icon-image { transition: scale calc(.35s * var(--fm-k)) var(--fm-spring) !important; }

:root:has(#sidebar-main[expanded]) #tabbrowser-tabs[orient="vertical"] :is(.tab-label-container, .tab-close-button),
#sidebar-main[expanded] :is(.tools-and-extensions moz-button, moz-button)::part(button) {
  animation: fm-label calc(.4s * var(--fm-k)) var(--fm-ease) both;
}
@keyframes fm-label { from { opacity: 0; translate: -10px 0; } }
#sidebar-main moz-button::part(button), .tools-and-extensions moz-button::part(button) {
  transition: background-color .2s ease, scale calc(.3s * var(--fm-k)) var(--fm-spring) !important;
}
#sidebar-main moz-button:active::part(button) { scale: .9; }

toolbar .toolbarbutton-1 > :is(.toolbarbutton-icon, .toolbarbutton-badge-stack) {
  transition: background-color .22s ease, scale calc(.38s * var(--fm-k)) var(--fm-spring),
              translate calc(.38s * var(--fm-k)) var(--fm-spring), rotate calc(.55s * var(--fm-k)) var(--fm-spring) !important;
}
toolbar .toolbarbutton-1:not([disabled]):hover > :is(.toolbarbutton-icon, .toolbarbutton-badge-stack) { scale: 1.08; }
toolbar .toolbarbutton-1:not([disabled]):active > :is(.toolbarbutton-icon, .toolbarbutton-badge-stack) { scale: .84; }
#back-button:not([disabled]):active > .toolbarbutton-icon { translate: -4px 0; scale: .9; }
#forward-button:not([disabled]):active > .toolbarbutton-icon { translate: 4px 0; scale: .9; }
#reload-button:not([disabled]):active > .toolbarbutton-icon { rotate: 150deg; scale: .9; }
toolbarbutton:is([open], [checked]) > :is(.toolbarbutton-icon, .toolbarbutton-badge-stack) {
  animation: fm-press calc(.45s * var(--fm-k)) var(--fm-spring);
}
@keyframes fm-press { from { scale: .8; } }

menupopup::part(content) {
  animation: fm-pop calc(.32s * var(--fm-k)) var(--fm-spring) both;
  transform-origin: 50% 0;
}
@keyframes fm-pop { from { opacity: 0; translate: 0 -6px; scale: .9; } }
panel[type="arrow"]::part(content) {
  animation: fm-panel calc(.42s * var(--fm-k)) var(--fm-spring) both;
  transform-origin: 85% 0;
}
@keyframes fm-panel { from { opacity: 0; translate: 0 -10px; scale: .88; } }
#appMenu-mainView .subviewbutton { animation: fm-tile calc(.4s * var(--fm-k)) var(--fm-spring) both; }
#appMenu-mainView .subviewbutton:nth-child(2) { animation-delay: .02s; }
#appMenu-mainView .subviewbutton:nth-child(3) { animation-delay: .04s; }
#appMenu-mainView .subviewbutton:nth-child(4) { animation-delay: .06s; }
#appMenu-mainView .subviewbutton:nth-child(5) { animation-delay: .08s; }
#appMenu-mainView .subviewbutton:nth-child(6) { animation-delay: .10s; }
#appMenu-mainView .subviewbutton:nth-child(7) { animation-delay: .12s; }
#appMenu-mainView .subviewbutton:nth-child(8) { animation-delay: .14s; }
#appMenu-mainView .subviewbutton:nth-child(n+9) { animation-delay: .16s; }
@keyframes fm-tile { from { opacity: 0; translate: 0 8px; scale: .94; } }
.subviewbutton, menupopup :is(menuitem, menu) {
  transition: background-color .16s ease, color .16s ease, scale calc(.3s * var(--fm-k)) var(--fm-spring) !important;
}
.subviewbutton:not([disabled]):active, menupopup :is(menuitem, menu):not([disabled]):active { scale: .97; }

#urlbar > :is(#urlbar-background, .urlbar-background), .urlbar > .urlbar-background {
  transition: outline-color .3s ease, box-shadow .4s ease, background-color .3s ease,
              scale calc(.45s * var(--fm-k)) var(--fm-spring) !important;
}
#urlbar:is([focused], [open]) > :is(#urlbar-background, .urlbar-background) { scale: 1.006; }
#urlbar[open] .urlbarView { animation: fm-drop calc(.38s * var(--fm-k)) var(--fm-spring) both; transform-origin: 50% 0; }
.urlbarView-row { animation: fm-row calc(.32s * var(--fm-k)) var(--fm-ease) both; }
.urlbarView-row:nth-child(2) { animation-delay: .025s; }
.urlbarView-row:nth-child(3) { animation-delay: .05s; }
.urlbarView-row:nth-child(4) { animation-delay: .075s; }
.urlbarView-row:nth-child(5) { animation-delay: .1s; }
.urlbarView-row:nth-child(6) { animation-delay: .125s; }
.urlbarView-row:nth-child(n+7) { animation-delay: .15s; }
@keyframes fm-row { from { opacity: 0; translate: 0 -6px; } }

#tabbrowser-tabpanels > .deck-selected .browserStack {
  animation: fm-tab-in calc(.3s * var(--fm-k)) var(--fm-ease);
}
@keyframes fm-tab-in { from { opacity: .5; scale: .992; } }

notification-message { animation: fm-drop calc(.45s * var(--fm-k)) var(--fm-spring) both; }
@keyframes fm-drop { from { opacity: 0; translate: 0 -12px; scale: .97; } }
findbar:not([hidden]) { animation: fm-rise calc(.38s * var(--fm-k)) var(--fm-spring) both; }
@keyframes fm-rise { from { opacity: 0; translate: 0 12px; } }
#sidebar-box:not([hidden]) { animation: fm-side calc(.42s * var(--fm-k)) var(--fm-spring) both; }
@keyframes fm-side { from { opacity: 0; translate: -18px 0; scale: .98; } }
.panel-sidebar-panel, .panel-sidebar-actions {
  transition: background-color .2s ease, scale calc(.35s * var(--fm-k)) var(--fm-spring) !important;
}
.panel-sidebar-panel:hover, .panel-sidebar-actions:hover { scale: 1.1; }
.panel-sidebar-panel:active, .panel-sidebar-actions:active { scale: .88; }
.panel-sidebar-panel[data-checked="true"] { animation: fm-press calc(.45s * var(--fm-k)) var(--fm-spring); }
#panel-sidebar-box:not([hidden], [collapsed]) { animation: fm-side calc(.42s * var(--fm-k)) var(--fm-spring) both; }

#PlacesToolbarItems > .bookmark-item {
  animation: fm-row calc(.34s * var(--fm-k)) var(--fm-ease) both;
  transition: background-color .2s ease, scale calc(.35s * var(--fm-k)) var(--fm-spring) !important;
}

@media (prefers-reduced-motion: reduce) {
  .tabbrowser-tab > .tab-stack, .tabbrowser-tab .tab-background, panel[type="arrow"]::part(content), menupopup::part(content),
  #appMenu-mainView .subviewbutton, .urlbarView, .urlbarView-row, notification-message, findbar, #sidebar-box,
  #panel-sidebar-box, .panel-sidebar-panel, toolbarbutton > .toolbarbutton-icon, toolbarbutton > .toolbarbutton-badge-stack,
  #PlacesToolbarItems > .bookmark-item, #tabbrowser-tabpanels .browserStack,
  #tabbrowser-tabs .tab-label-container, #tabbrowser-tabs .tab-close-button { animation: none !important; }
}

#fm-studio-button { list-style-image: url("resource://hdicons/palette.svg") !important; -moz-context-properties: fill, fill-opacity; }
#fm-notes-button { list-style-image: url("resource://hdicons/note.svg") !important; -moz-context-properties: fill, fill-opacity; }
#fm-panel-button { list-style-image: url("resource://hdicons/fileText.svg") !important; -moz-context-properties: fill, fill-opacity; }
#appMenu-fm-studio { list-style-image: url("resource://hdicons/palette.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #8e6bff; }

#downloadsPanel { --panel-padding: 8px !important; }
#downloadsListBox > richlistitem {
  border-radius: 16px !important; margin: 2px 0 !important; padding-block: 6px !important;
}
#downloadsListBox > richlistitem:hover { background: var(--fm-hover) !important; }
#downloadsListBox > richlistitem[selected] { background: var(--fm-soft) !important; }
.downloadProgress::-moz-progress-bar { background: var(--fm-accent) !important; border-radius: 999px !important; }
.downloadProgress { border-radius: 999px !important; background: var(--fm-hover) !important; }
.downloadButton { border-radius: 999px !important; }
.unified-extensions-item, .unified-extensions-item-action-button, .unified-extensions-item-menu-button {
  border-radius: 16px !important;
}
.unified-extensions-item-icon, .unified-extensions-item .webextension-browser-action > .toolbarbutton-badge-stack {
  border-radius: 10px !important;
}
.panel-header { justify-content: flex-start !important; padding: 10px 16px !important; }
.panel-header > h1 { font-weight: 600 !important; font-size: 15px !important; letter-spacing: -0.01em !important; }
.panel-subview-body { padding-inline: 4px !important; }
toolbarseparator { opacity: .45 !important; }
.toolbaritem-combined-buttons > .subviewbutton { border-radius: 999px !important; }
#appMenu-zoom-controls .subviewbutton { border-radius: 999px !important; }
#identity-popup, #permission-popup, #protections-popup { --panel-border-radius: 26px !important; }
.protections-popup-section, .identity-popup-section { border-radius: 18px !important; }
moz-toggle { --toggle-background-color-pressed: var(--fm-accent) !important; --color-accent-primary: var(--fm-accent) !important; }

:root, menupopup, panel, tooltip, #urlbar, .urlbarView {
  --fm-menu: light-dark(#ffffff, #1c1d20);
  --panel-background-color: var(--fm-menu) !important;
  --panel-text-color: var(--fm-ink) !important;
  --panel-border-color: var(--fm-line) !important;
  --panel-border-radius: 24px !important;
  --panel-separator-color: var(--fm-line) !important;
  --panel-item-hover-bgcolor: color-mix(in srgb, var(--fm-ink) 8%, transparent) !important;
  --panel-item-active-bgcolor: color-mix(in srgb, var(--fm-ink) 13%, transparent) !important;
  --menuitem-hover-background-color: color-mix(in srgb, var(--fm-ink) 8%, transparent) !important;
  --menu-background-color: var(--fm-menu) !important;
  --menu-color: var(--fm-ink) !important;
  --menu-border-color: var(--fm-line) !important;
  --arrowpanel-background: var(--fm-menu) !important;
  --arrowpanel-color: var(--fm-ink) !important;
  --arrowpanel-border-color: var(--fm-line) !important;
  --background-color-box: var(--fm-menu) !important;
  --toolbar-field-background-color: color-mix(in srgb, currentColor 9%, var(--fm-frame)) !important;
  --toolbar-field-background-color-focus: var(--fm-menu) !important;
  --toolbar-field-focus-background-color: var(--fm-menu) !important;
  --toolbar-field-border-color: transparent !important;
  --toolbar-field-border-color-focus: var(--fm-accent) !important;
  --urlbar-background-color: color-mix(in srgb, currentColor 9%, var(--fm-frame)) !important;
  --urlbar-background-color-focus: var(--fm-menu) !important;
  --urlbar-border-radius: 22px !important;
  --urlbar-box-background-color-hover: color-mix(in srgb, var(--fm-ink) 9%, transparent) !important;
  --urlbar-box-background-color-active: color-mix(in srgb, var(--fm-ink) 14%, transparent) !important;
  --urlbarview-border-radius: 16px !important;
  --urlbarview-row-min-height: 44px !important;
  --urlbarview-background-color-hover: color-mix(in srgb, var(--fm-ink) 7%, transparent) !important;
  --urlbarview-background-color-selected: var(--fm-soft) !important;
  --urlbarview-text-color-selected: var(--fm-ink) !important;
  --urlbarview-text-color-secondary: var(--fm-muted) !important;
  --urlbarview-text-color-action: var(--fm-accent) !important;
  --urlbarview-separator-color: var(--fm-line) !important;
  --urlbarview-action-button-background-color-hover: color-mix(in srgb, var(--fm-ink) 10%, transparent) !important;
}
tooltip { --panel-background-color: var(--fm-menu) !important; }

/* у Nova свой серо-фиолетовый фон меню */
menupopup::part(content), panel::part(content) {
  background-color: var(--fm-menu) !important;
  color: var(--fm-ink) !important;
  border: 1px solid var(--fm-line) !important;
  border-radius: 24px !important;
  box-shadow: var(--fm-pop) !important;
}
menupopup > :is(menuitem, menu) { padding-block: 7px !important; margin-inline: 4px !important; }
menupopup > :is(menuitem, menu):is([_moz-menuactive], :hover):not([disabled]) {
  background-color: color-mix(in srgb, var(--fm-ink) 8%, transparent) !important;
  color: var(--fm-ink) !important;
}
menupopup > :is(menuitem, menu)[_moz-menuactive] > .menu-icon { scale: 1.06; }
.menu-accel, .menu-text + .menu-accel-container, .subviewbutton > .toolbarbutton-text + .toolbarbutton-accel {
  color: var(--fm-muted) !important; opacity: 1 !important;
}

#appMenu-new-tab-button2 { list-style-image: url("resource://hdicons/tabNew.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #3e91ff; }
#appMenu-new-window-button2, #appMenu-new-classic-window-button { list-style-image: url("resource://hdicons/window.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #19b5a5; }
#appMenu-new-private-window-button2 { list-style-image: url("resource://hdicons/private.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #8e6bff; }
#appMenu-history-button { list-style-image: url("resource://hdicons/history.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #ff8a3d; }
#appMenu-bookmarks-button { list-style-image: url("resource://hdicons/star.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #f5a300; }
#appMenu-downloads-button { list-style-image: url("resource://hdicons/downloads.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #2fb85a; }
#appMenu-passwords-button { list-style-image: url("resource://hdicons/key.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #6b7a99; }
#appMenu-extensions-themes-button, #appMenu-unified-extensions-button { list-style-image: url("resource://hdicons/puzzle.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #a35cff; }
#appMenu-print-button2 { list-style-image: url("resource://hdicons/print.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #7a7f87; }
#appMenu-save-file-button2 { list-style-image: url("resource://hdicons/save.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #3e91ff; }
#appMenu-translate-button { list-style-image: url("resource://hdicons/translate.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #00a8e8; }
#appMenu-find-button2 { list-style-image: url("resource://hdicons/search.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #5b8cff; }
#appMenu-settings-button { list-style-image: url("resource://hdicons/settings.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #8a8f98; }
#appMenu-more-button2 { list-style-image: url("resource://hdicons/wrench.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #5e6470; }
#appMenu-help-button2 { list-style-image: url("resource://hdicons/help.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #34aadc; }
#appMenu-profiles-button, #appMenu-create-profile-button { list-style-image: url("resource://hdicons/user.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #ff5c8a; }
#appMenu-tab-groups-button { list-style-image: url("resource://hdicons/grid.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #19b5a5; }
#appMenu-quit-button2 { list-style-image: url("resource://hdicons/power.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #ff453a; }
#appMenu-fullscreen-button2 { list-style-image: url("resource://hdicons/fullscreen.svg") !important; -moz-context-properties: fill, fill-opacity; --fm-tile: #5e6470; }
#appMenu-mainView .subviewbutton:is(#appMenu-new-tab-button2, #appMenu-new-window-button2, #appMenu-new-classic-window-button, #appMenu-new-private-window-button2, #appMenu-history-button, #appMenu-bookmarks-button, #appMenu-downloads-button, #appMenu-passwords-button, #appMenu-extensions-themes-button, #appMenu-unified-extensions-button, #appMenu-print-button2, #appMenu-save-file-button2, #appMenu-translate-button, #appMenu-find-button2, #appMenu-settings-button, #appMenu-more-button2, #appMenu-help-button2, #appMenu-profiles-button, #appMenu-create-profile-button, #appMenu-tab-groups-button, #appMenu-quit-button2, #appMenu-fullscreen-button2, #appMenu-fm-studio) > .toolbarbutton-icon {
  display: flex !important;
  width: 30px !important; height: 30px !important;
  padding: 7px !important; box-sizing: border-box !important;
  margin-inline-end: 12px !important;
  border-radius: 50% !important;
  background: var(--fm-tile) !important;
  box-shadow: inset 0 -2px 3px rgb(0 0 0 / .15), 0 2px 6px color-mix(in srgb, var(--fm-tile) 40%, transparent) !important;
  -moz-context-properties: fill, fill-opacity !important; fill: #fff !important;
}
#appMenu-mainView .subviewbutton { min-height: 44px !important; padding-inline: 10px !important; border-radius: 16px !important; }
#appMenu-mainView .subviewbutton > .toolbarbutton-text { font-size: 14px !important; font-weight: 500 !important; }
#appMenu-mainView .subviewbutton:not([disabled]):hover { background: color-mix(in srgb, var(--fm-ink) 7%, transparent) !important; }
#appMenu-popup toolbarseparator { margin-inline: 14px !important; }

#urlbar[open] > :is(#urlbar-background, .urlbar-background) {
  background: var(--fm-menu) !important;
  border-radius: 26px !important;
  border: 1px solid var(--fm-line) !important;
}
.urlbarView { margin-inline: 4px !important; }
.urlbarView-body-outer, .urlbarView-body-inner { border: 0 !important; }
.urlbarView-row { background: transparent !important; padding-block: 1px !important; }
.urlbarView-row-inner { min-height: 44px !important; padding-block: 6px !important; padding-inline: 8px !important; }
.urlbarView-row:not([selected]):hover > .urlbarView-row-inner { background: color-mix(in srgb, var(--fm-ink) 7%, transparent) !important; }
.urlbarView-favicon {
  width: 32px !important; height: 32px !important; padding: 8px !important; box-sizing: border-box !important;
  margin-inline-end: 12px !important; border-radius: 50% !important;
  background: color-mix(in srgb, var(--fm-ink) 9%, transparent) !important;
}
.urlbarView-row[selected] .urlbarView-favicon { background: var(--fm-accent) !important; fill: var(--fm-on-accent) !important; }
.urlbarView-title { font-size: 14px !important; font-weight: 500 !important; }
.urlbarView-row[selected] .urlbarView-title { color: var(--fm-ink) !important; }
.urlbarView-action, .urlbarView-url, .urlbarView-title-separator::before { color: var(--fm-muted) !important; }
.urlbarView-row[selected] :is(.urlbarView-action, .urlbarView-url) { color: var(--fm-accent) !important; }
.urlbarView-button { border-radius: 999px !important; }
.search-one-offs, #urlbar .search-panel-one-offs-header { border-top: 0 !important; }
.searchbar-engine-one-off-item { border-radius: 999px !important; }

:root {
  --fm-ring: color-mix(in srgb, var(--fm-accent) 42%, transparent);
  --fm-ring-focus: color-mix(in srgb, var(--fm-accent) 62%, transparent);
  --fm-ring-glow: color-mix(in srgb, var(--fm-accent) 12%, transparent);
  --urlbar-background-outline-focused: none !important;
  --urlbar-input-container-outline-open-focused: none !important;
}
#urlbar > :is(#urlbar-background, .urlbar-background),
.urlbar > .urlbar-background {
  outline: 1.5px solid var(--fm-ring) !important;
  outline-offset: -1.5px !important;
  border-color: transparent !important;
  box-shadow: 0 0 14px var(--fm-ring-glow) !important;
  animation: none !important;
}
#urlbar:is([focused], [open], [popover-open], [breakout-extend], :focus-within) > :is(#urlbar-background, .urlbar-background),
.urlbar:is([focused], [open], [popover-open], :focus-within) > .urlbar-background {
  outline: 2px solid var(--fm-ring-focus) !important;
  outline-offset: -2px !important;
  box-shadow: 0 0 18px color-mix(in srgb, var(--fm-accent) 16%, transparent) !important;
}
.urlbar > .urlbar-input-container { outline: none !important; }

.tabbrowser-tab[selected] > .tab-stack > .tab-background {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--fm-accent) 35%, transparent),
              0 4px 16px color-mix(in srgb, var(--fm-accent) 22%, transparent) !important;
}

menupopup > :is(menuitem, menu)[_moz-menuactive]:not([disabled]) {
  background-color: color-mix(in srgb, var(--fm-accent) 16%, transparent) !important;
}
@-moz-document url("chrome://browser/content/places/places.xhtml") {
  :root, #placesView, #placesToolbox, #placesToolbar, #placesViewsBox, #contentView,
  #placesList, #placeContent, #downloadsListBox, #detailsPane, #infoBox {
    background-color: var(--fm-frame) !important;
    background-image: none !important;
    color: var(--fm-ink) !important;
    border: 0 !important;
    box-shadow: none !important;
    appearance: none !important;
  }
  :root { font-family: var(--fm-font) !important; }
  #placesToolbox { padding: 8px 10px !important; }
  #placesToolbar { gap: 4px !important; align-items: center !important; }
  :is(#back-button, #forward-button) { border-radius: 999px !important; }
  :is(#placesToolbar > toolbarbutton, #placesMenu > menu, #clearDownloadsButton) {
    border-radius: 999px !important;
    padding: 6px 14px !important;
    margin: 0 2px !important;
    background: transparent !important;
    border: 0 !important;
  }
  :is(#placesToolbar > toolbarbutton, #placesMenu > menu, #clearDownloadsButton):hover,
  #placesMenu > menu[open] {
    background: color-mix(in srgb, var(--fm-ink) 9%, transparent) !important;
  }
  #searchFilter {
    border-radius: 999px !important;
    border: 0 !important;
    outline: none !important;
    min-height: 36px !important;
    padding-inline: 14px !important;
    background-color: color-mix(in srgb, var(--fm-ink) 9%, transparent) !important;
    color: var(--fm-ink) !important;
  }
  #searchFilter:focus-within { outline: 2px solid var(--fm-ring-focus, var(--fm-accent)) !important; outline-offset: -2px !important; }
  #placesView > splitter, splitter {
    border: 0 !important;
    background: transparent !important;
    min-width: 6px !important;
    width: 6px !important;
  }
  #placesList { margin: 8px 4px 8px 8px !important; }
  #placesList treechildren::-moz-tree-row { min-height: 40px !important; }
  #downloadsListBox { margin: 8px 10px !important; padding: 0 !important; }
  #downloadsListBox > richlistitem {
    border: 0 !important;
    outline: none !important;
    border-radius: 18px !important;
    margin-block: 3px !important;
    padding: 10px 12px !important;
    background: transparent !important;
  }
  #downloadsListBox > richlistitem:hover { background: color-mix(in srgb, var(--fm-ink) 6%, transparent) !important; }
  #downloadsListBox > richlistitem[selected],
  #downloadsListBox:focus > richlistitem[selected],
  #downloadsListBox > richlistitem[selected][current] {
    background: color-mix(in srgb, var(--fm-accent) 14%, transparent) !important;
    border: 0 !important;
    outline: none !important;
    box-shadow: none !important;
  }
  #downloadsListBox .downloadTarget { font-weight: 600 !important; font-size: 14px !important; }
  #downloadsListBox .downloadDetails { color: var(--fm-muted) !important; opacity: 1 !important; }
  #downloadsListBox .downloadButton { border-radius: 999px !important; }
  #downloadsListBox .downloadButton:hover { background: color-mix(in srgb, var(--fm-ink) 10%, transparent) !important; }
  .downloadProgress { border-radius: 999px !important; }
  .downloadProgress::-moz-progress-bar { background: var(--fm-accent) !important; border-radius: 999px !important; }
  #placeContent { margin: 8px 10px !important; }
  #placeContent treecol, #placeContent treecolpicker {
    background: transparent !important; border: 0 !important; color: var(--fm-muted) !important;
  }
  #placeContent treechildren::-moz-tree-row(odd) { background-color: transparent !important; }
  #detailsPane, #infoBox { border-top: 0 !important; padding: 10px 14px !important; }
}

@-moz-document url-prefix("chrome://browser/content/places/"), url-prefix("chrome://browser/content/sidebar/"), url-prefix("chrome://browser/content/bookmarks/"), url-prefix("chrome://browser/content/history/") {
  :root, body, #bookmarksPanel, #history-panel, page, window {
    background-color: var(--fm-frame, light-dark(#f2f3f5, #000)) !important;
    color: var(--fm-ink, light-dark(#111214, #f2f2f3)) !important;
    font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif !important;
  }
  #sidebar-search-container, .sidebar-search-container {
    padding: 10px 12px 8px !important;
    background: transparent !important;
  }
  :is(search-textbox, input[type="search"], #search-box):not(moz-input-search) {
    border-radius: 999px !important;
    border: 0 !important;
    background-color: color-mix(in srgb, currentColor 9%, transparent) !important;
    min-height: 36px !important;
    padding-inline: 12px !important;
    outline: none !important;
  }
  :is(search-textbox, input[type="search"], #search-box):not(moz-input-search):focus-within {
    outline: 2px solid var(--fm-accent, AccentColor) !important;
    outline-offset: -2px !important;
  }
  moz-input-search {
    --input-text-border-radius: 999px !important;
    --input-text-border-color: transparent !important;
    --input-text-background-color: color-mix(in srgb, currentColor 9%, transparent) !important;
    --input-text-min-height: 36px !important;
    outline: none !important;
  }
  tree, #bookmarks-view, #historyTree {
    background-color: transparent !important;
    border: 0 !important;
    color: inherit !important;
    margin: 0 6px !important;
    appearance: none !important;
  }
  tree:focus-visible { outline: none !important; }
  treechildren::-moz-tree-row {
    min-height: 36px !important;
    background-color: transparent !important;
    border: 0 !important;
  }
  treechildren::-moz-tree-row(hover) {
    background-color: color-mix(in srgb, currentColor 7%, transparent) !important;
  }
  treechildren::-moz-tree-row(selected),
  treechildren::-moz-tree-row(selected, focus),
  treechildren::-moz-tree-row(selected, current, focus) {
    background-color: color-mix(in srgb, var(--fm-accent, AccentColor) 16%, transparent) !important;
    border: 0 !important;
    outline: none !important;
  }
  treechildren::-moz-tree-row(current, focus) { outline: none !important; border: 0 !important; }
  treechildren::-moz-tree-cell-text {
    color: inherit !important;
    padding-inline-start: 6px !important;
    font-size: 13.5px !important;
  }
  treechildren::-moz-tree-cell-text(selected),
  treechildren::-moz-tree-cell-text(selected, focus) {
    color: var(--fm-ink, light-dark(#111214, #f2f2f3)) !important;
    font-weight: 600 !important;
  }
  treechildren::-moz-tree-twisty { padding-inline: 6px !important; opacity: .7; }
  treechildren::-moz-tree-image { margin-inline-end: 4px !important; }
  .sidebar-placesTree, .sidebar-panel { background: transparent !important; }
  :is(.sidebar-row, sidebar-tab-row, .history-item, fxview-tab-row) { border-radius: 14px !important; }
}

/* индикатор доступа к экрану — отдельное chrome-окно, поэтому здесь */
@-moz-document url("chrome://browser/content/webrtcIndicator.xhtml") {
  :root { background: transparent !important; }
  body {
    border-radius: 999px !important;
    border: 1px solid var(--fm-line) !important;
    background: var(--fm-menu, #1c1d20) !important;
    color: var(--fm-ink) !important;
    font: 500 12.5px var(--fm-font) !important;
    padding-inline: 6px 4px !important;
    white-space: nowrap !important;
    box-shadow: none !important;
  }
  .row-item { margin-block: 4px !important; }
  #drag-indicator { opacity: .5 !important; margin-inline: 4px 2px !important; }
  #display-share { gap: 2px !important; }
  #display-share-icon {
    width: 8px !important; height: 8px !important; margin-inline: 6px 10px !important;
    border-radius: 50% !important; background: #ff453a !important; background-image: none !important;
    box-shadow: 0 0 0 0 rgb(255 69 58 / .6);
    animation: fm-live 1.6s ease-out infinite;
  }
  @keyframes fm-live {
    0% { box-shadow: 0 0 0 0 rgb(255 69 58 / .55); }
    70% { box-shadow: 0 0 0 7px rgb(255 69 58 / 0); }
    100% { box-shadow: 0 0 0 0 rgb(255 69 58 / 0); }
  }
  .stop-button {
    border: 0 !important;
    border-radius: 999px !important;
    padding: 5px 14px !important;
    margin-inline-start: 12px !important;
    font-weight: 600 !important;
    background: #e5484d !important;
    color: #fff !important;
  }
  .stop-button:hover { background: #d13438 !important; }
  .control-icon {
    width: 30px !important; height: 30px !important; padding: 0 !important;
    border-radius: 50% !important; background-size: 15px !important;
    --control-icon-unchecked-hover-background-color: var(--fm-hover);
    --control-icon-unchecked-active-background-color: var(--fm-press);
    --control-icon-checked-background-color: rgb(229 72 77 / .18);
    --control-icon-checked-hover-background-color: rgb(229 72 77 / .26);
    --control-icon-checked-icon-fill: #e5484d;
  }
  .control-icon + .control-icon { margin-inline-start: 4px !important; }
  #minimize { border-radius: 999px !important; }
  #minimize { padding: 9px !important; background-color: var(--fm-hover) !important; }
  #minimize:hover { background-color: var(--fm-press) !important; }
  .separator { border-inline-end-color: var(--fm-line) !important; }
}

tab-group {
  --fm-group: color-mix(in oklab, var(--tab-group-color) 62%, var(--fm-muted));
  --tab-group-line-color: color-mix(in oklab, var(--fm-group) 55%, transparent) !important;
}
#tabbrowser-tabs[orient="vertical"] tab-group .tab-group-label-hover-highlight {
  background-color: transparent !important;
  box-shadow: none !important;
  border-radius: var(--tab-border-radius) !important;
}
#tabbrowser-tabs[orient="vertical"] tab-group .tab-group-label {
  position: relative !important;
  background: color-mix(in oklab, var(--fm-group) 20%, transparent) !important;
  color: var(--fm-group) !important;
  outline: none !important;
  box-shadow: none !important;
  border-radius: calc(var(--tab-border-radius) - 2px) !important;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group .tab-group-label-hover-highlight {
  width: auto !important;
  background: right 10px center / 12px no-repeat url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='context-fill' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><path d='M6 9l6 6 6-6'/></svg>") !important;
  -moz-context-properties: fill;
  fill: var(--fm-muted);
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group[collapsed] .tab-group-label-hover-highlight {
  background-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='context-fill' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><path d='M9 6l6 6-6 6'/></svg>") !important;
  background-color: color-mix(in oklab, var(--fm-group) 10%, transparent) !important;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group .tab-group-label-hover-highlight:hover { background-color: var(--fm-hover) !important; }
#tabbrowser-tabs[orient="vertical"][expanded] tab-group .tab-group-label {
  /* ярлык на весь ряд: щелчок по любому месту строки сворачивает группу */
  width: 100% !important;
  box-sizing: border-box !important;
  align-self: stretch !important;
  max-width: none !important;
  height: var(--tab-min-height) !important;
  padding: 0 32px 0 30px !important;
  background: none !important;
  color: var(--fm-ink) !important;
  text-align: start !important;
  font: 600 12.5px var(--fm-font) !important;
  line-height: var(--tab-min-height) !important;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group .tab-group-label::before {
  content: "";
  position: absolute;
  inset-inline-start: 12px;
  top: calc(50% - 4.5px);
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--fm-group);
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group:is(:not([label]), [label=""], [label="\200B"]) .tab-group-label { font-size: 0 !important; }
#tabbrowser-tabs[orient="vertical"][expanded] tab-group:is(:not([label]), [label=""], [label="\200B"]) .tab-group-label::after {
  content: var(--fm-group-noname, "");
  display: inline-block;
  font: 500 12.5px var(--fm-font);
  line-height: var(--tab-min-height);
  color: var(--fm-muted);
}
#tabbrowser-tabs[orient="vertical"] .tab-group-overflow-count { color: var(--fm-muted) !important; background: none !important; }
/* своя группа вкладок Hand Design: цвет акцента, ярлык с буквой H */
tab-group[id^="hand-design"] {
  --tab-group-color: var(--fm-accent) !important;
  --tab-group-color-invert: var(--fm-on-accent) !important;
  --tab-group-color-pale: color-mix(in srgb, var(--fm-accent) 22%, transparent) !important;
  --tab-group-background-color: var(--fm-accent) !important;
  --tab-group-background-color-hover: color-mix(in srgb, var(--fm-accent) 85%, var(--fm-ink)) !important;
  --tab-group-text-color: var(--fm-on-accent) !important;
  --tab-group-line-color: var(--fm-accent) !important;
  --fm-group: var(--fm-accent);
}
#tabbrowser-tabs tab-group[id^="hand-design"][label] .tab-group-label {
  position: relative !important;
  padding-inline: 21px 8px !important;
  background: linear-gradient(120deg, var(--fm-accent), color-mix(in oklab, var(--fm-accent) 62%, #ff6fb0)) !important;
  color: #fff !important;
  font-weight: 600 !important;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .25), 0 2px 8px color-mix(in srgb, var(--fm-accent) 35%, transparent) !important;
}
#tabbrowser-tabs tab-group[id^="hand-design"][label] .tab-group-label::before {
  content: "";
  position: absolute;
  inset-inline-start: 7px;
  top: calc(50% - 5.5px);
  width: 11px;
  height: 11px;
  border-radius: 0;
  background: #fff;
  mask: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round'><path d='M4.5 3v10M11.5 3v10M4.5 8h7'/></svg>") center / contain no-repeat;
}
#context_moveTabToGroupPopupMenu menuitem[tab-group-id^="hand-design"] { display: none !important; }
#tabbrowser-tabs[orient="vertical"]:not([expanded]) tab-group[id^="hand-design"] .tab-group-label {
  padding: 0 !important;
  font-size: 0 !important;
}
#tabbrowser-tabs[orient="vertical"]:not([expanded]) tab-group[id^="hand-design"] .tab-group-label::before {
  inset-inline-start: calc(50% - 6px);
  top: calc(50% - 6px);
  width: 12px;
  height: 12px;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group[id^="hand-design"] .tab-group-label-hover-highlight {
  width: fit-content !important;
  background: none !important;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group[id^="hand-design"] .tab-group-label {
  width: auto !important;
  height: 24px !important;
  margin-block: 4px !important;
  padding: 0 24px 0 21px !important;
  color: #fff !important;
  font-size: 12px !important;
  line-height: 24px !important;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group[id^="hand-design"] .tab-group-label::before {
  inset-inline-start: 7px;
  top: calc(50% - 5.5px);
  width: 11px;
  height: 11px;
  border-radius: 0;
  background: #fff;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group[id^="hand-design"] .tab-group-label::after {
  content: "";
  position: absolute;
  inset-inline-end: 8px;
  top: calc(50% - 5px);
  width: 10px;
  height: 10px;
  background: #fff;
  mask: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M6 9l6 6 6-6'/></svg>") center / contain no-repeat;
}
#tabbrowser-tabs[orient="vertical"][expanded] tab-group[id^="hand-design"][collapsed] .tab-group-label::after {
  mask-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M9 6l6 6-6 6'/></svg>");
}
#tab-preview-panel .tab-preview-uri:empty { display: none; }
#tab-preview-panel {
  --panel-background: var(--fm-bar) !important;
  --panel-color: var(--fm-ink) !important;
  --panel-border-color: var(--fm-line) !important;
  --panel-border-radius: 18px !important;
  --panel-padding: 6px !important;
  --panel-width: 300px !important;
}
#tab-preview-panel .tab-preview-content-main { padding: 0 !important; gap: 8px !important; }
#tab-preview-panel .tab-preview-thumbnail-container { order: 1 !important; width: 100% !important; border-radius: 12px; }
#tab-preview-panel .tab-preview-thumbnail-container > canvas { border: 0 !important; border-radius: 12px !important; }
#tab-preview-panel .tab-preview-text-container { order: 2 !important; display: grid; gap: 2px; margin: 0 8px 6px !important; }
#tab-preview-panel .tab-preview-title { font: 600 13px/1.35 var(--fm-font) !important; color: var(--fm-ink) !important; }
#tab-preview-panel .tab-preview-uri { font: 12px/1.3 var(--fm-font) !important; color: var(--fm-muted) !important; }
#tab-preview-panel .tab-preview-pid-activeness { font: 11px var(--fm-font) !important; color: var(--fm-muted) !important; }
@MENUICONS@
/* ======================= FLOORP-MODERN END ======================= */
"""

CONTENT = r"""
/* ======================= FLOORP-MODERN BEGIN ======================= */
/* Блок ставит и убирает установщик. Правки внутри пропадут при переустановке. */
@-moz-document regexp("about:(?!blank|srcdoc).*"), url("resource://handdesign/newtab.html"), url-prefix("chrome://browser/content/"), url-prefix("chrome://mozapps/"), url-prefix("chrome://global/content/") {
  :root {
@TOKENS@
    --background-color-canvas: var(--fm-frame) !important;
    --background-color-box: var(--fm-bar) !important;
    --background-color-list-item-hover: var(--fm-hover) !important;
    --text-color: var(--fm-ink) !important;
    --text-color-deemphasized: var(--fm-muted) !important;
    --border-color: var(--fm-line) !important;
    --border-color-deemphasized: var(--fm-line) !important;
    --border-color-interactive: color-mix(in srgb, var(--fm-ink) 28%, transparent) !important;
    --border-color-selected: var(--fm-accent) !important;

    --color-accent-primary: var(--fm-accent) !important;
    --color-accent-primary-hover: color-mix(in srgb, var(--fm-accent) 88%, var(--fm-ink)) !important;
    --color-accent-primary-active: color-mix(in srgb, var(--fm-accent) 76%, var(--fm-ink)) !important;
    --color-accent-primary-selected: color-mix(in srgb, var(--fm-accent) 18%, transparent) !important;
    --focus-outline-color: var(--fm-accent) !important;
    --link-color: var(--fm-accent) !important;
    --link-color-hover: color-mix(in srgb, var(--fm-accent) 85%, var(--fm-ink)) !important;

    --border-radius-xsmall: 6px !important;
    --border-radius-small: 10px !important;
    --border-radius-medium: 16px !important;
    --border-radius-large: 26px !important;
    --border-radius-xlarge: 30px !important;

    --card-background-color: var(--fm-bar) !important;
    --card-border: 0 solid transparent !important;
    --card-border-color: transparent !important;
    --card-border-radius: 26px !important;
    --card-box-shadow: none !important;
    --card-box-shadow-hover: none !important;
    --card-padding: 20px !important;
    --box-border: 0 solid transparent !important;
    --box-border-radius: 26px !important;
    --box-border-radius-inner: 18px !important;

    --button-border-radius: 999px !important;
    --button-min-height: 36px !important;
    --button-padding-inline: 18px !important;
    --button-font-weight: 600 !important;
    --button-background-color: color-mix(in srgb, var(--fm-ink) 9%, transparent) !important;
    --button-background-color-hover: color-mix(in srgb, var(--fm-ink) 14%, transparent) !important;
    --button-background-color-active: color-mix(in srgb, var(--fm-ink) 20%, transparent) !important;
    --button-border-color: transparent !important;
    --button-background-color-primary: var(--fm-accent) !important;
    --button-background-color-primary-hover: color-mix(in srgb, var(--fm-accent) 88%, var(--fm-ink)) !important;
    --button-background-color-primary-active: color-mix(in srgb, var(--fm-accent) 76%, var(--fm-ink)) !important;
    --button-text-color-primary: var(--fm-on-accent) !important;
    --button-text-color-primary-hover: var(--fm-on-accent) !important;
    --button-border-color-primary: transparent !important;

    --input-text-border-radius: 999px !important;
    --input-search-border-radius: 999px !important;
    --input-text-background-color: var(--fm-field) !important;
    --input-text-border-color: transparent !important;
    --input-text-min-height: 38px !important;
    --select-border-radius: 999px !important;
    --select-background-color: color-mix(in srgb, var(--fm-ink) 9%, transparent) !important;
    --select-border-color: transparent !important;

    --toggle-background-color-pressed: var(--fm-accent) !important;
    --toggle-background-color-pressed-hover: color-mix(in srgb, var(--fm-accent) 88%, var(--fm-ink)) !important;
    --toggle-border-color: transparent !important;
    --toggle-background-color: color-mix(in srgb, var(--fm-ink) 22%, transparent) !important;
    --toggle-dot-background-color: #fff !important;
    --toggle-height: 22px !important;
    --toggle-width: 40px !important;

    --page-nav-button-border-radius: 999px !important;
    --page-nav-button-background-color-selected: var(--fm-soft) !important;
    --page-nav-button-text-color-selected: var(--fm-accent) !important;
    --page-nav-button-background-color-hover: var(--fm-hover) !important;
    --page-nav-button-indicator-background-color: transparent !important;
    --page-nav-border-color: transparent !important;

    --in-content-page-background: var(--fm-frame) !important;
    --in-content-box-background: var(--fm-bar) !important;
    --in-content-primary-button-background: var(--fm-accent) !important;
    --in-content-primary-button-text-color: var(--fm-on-accent) !important;
    --in-content-focus-outline-color: var(--fm-accent) !important;
    --in-content-accent-color: var(--fm-accent) !important;
    --in-content-border-radius: 16px !important;
  }
  :root { background-color: var(--fm-frame) !important; }
  body { font-family: var(--fm-font) !important; }
  h1 { font-weight: 700 !important; letter-spacing: -0.01em !important; }

  setting-group, groupbox, .card, moz-card, .addon.card, #searchInput + *, .info-box-container {
    border-radius: 26px !important;
  }
  :is(setting-group, groupbox):not([hidden]) {
    background: var(--fm-bar) !important;
    padding: 18px 22px !important;
    margin-block-end: 14px !important;
    border: 0 !important;
  }
  .card, .addon.card { background: var(--fm-bar) !important; border: 0 !important; box-shadow: none !important; }
  .card:hover, .addon.card:hover { box-shadow: none !important; background: color-mix(in srgb, var(--fm-bar) 92%, var(--fm-ink)) !important; }

  .category, .page-nav-button { border-radius: 999px !important; }
  .category[selected] { background: var(--fm-soft) !important; color: var(--fm-accent) !important; }
  .category::before { display: none !important; }
  moz-page-nav { --page-nav-border-color: transparent !important; }
  moz-page-nav-button { --page-nav-button-indicator-width: 0px !important; --page-nav-button-indicator-background-color: transparent !important; }
  @media (min-width: 951px) {
    moz-page-nav { min-width: 280px !important; }
  }
  button:not(.ghost-button):not([type="icon"]), select, menulist, input[type="search"], input[type="text"] {
    border-radius: 999px !important;
  }
  input[type="checkbox"] { accent-color: var(--fm-accent) !important; border-radius: 6px !important; }
  input[type="radio"] { accent-color: var(--fm-accent) !important; }
  richlistbox, .list, tree { border-radius: 18px !important; border-color: var(--fm-line) !important; }
  dialog, .dialogBox { border-radius: 26px !important; }
  :is(moz-message-bar, notification-message) {
    --fm-mb: var(--fm-accent);
    --message-bar-background-color: color-mix(in srgb, var(--fm-mb) 12%, var(--fm-bar)) !important;
    --message-bar-text-color: var(--fm-ink) !important;
    --message-bar-icon-color: var(--fm-mb) !important;
    --message-bar-border-color: color-mix(in srgb, var(--fm-mb) 22%, var(--fm-line)) !important;
  }
  :is(moz-message-bar, notification-message)[type="warning"] { --fm-mb: #f5a623; }
  :is(moz-message-bar, notification-message):is([type="error"], [type="critical"]) { --fm-mb: #e5484d; }
  :is(moz-message-bar, notification-message)[type="success"] { --fm-mb: #30a46c; }
}
@-moz-document url-prefix("chrome://noraneko-newtab/"), url("about:newtab"), url("about:home"), url("resource://handdesign/newtab.html") {
  :root {
    --fm-accent: AccentColor;
    --fm-glow: color-mix(in srgb, AccentColor 75%, white);
  }
  html { background: #04050a !important; }
  html, body {
    font-family: "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif !important;
  }
  body { background: transparent !important; }

  #root::before {
    content: "";
    position: fixed;
    inset: -15%;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(38% 46% at 22% 28%, color-mix(in srgb, AccentColor 92%, transparent), transparent 70%),
      radial-gradient(34% 42% at 78% 22%, rgb(150 90 255 / .72), transparent 70%),
      radial-gradient(40% 50% at 62% 82%, rgb(0 200 255 / .5), transparent 70%),
      radial-gradient(30% 36% at 18% 86%, rgb(255 80 170 / .38), transparent 70%),
      #04050a;
    /* без filter: blur — на большом слое Firefox рисует вместо него серый блок */
    animation: fm-aurora 38s ease-in-out infinite alternate;
    will-change: transform;
  }
  #root::after {
    content: "";
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background: radial-gradient(120% 90% at 50% 40%, transparent 55%, rgb(0 0 0 / .55));
  }
  @keyframes fm-aurora {
    0%   { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
    50%  { transform: translate3d(4%, -3%, 0) rotate(8deg) scale(1.08); }
    100% { transform: translate3d(-4%, 3%, 0) rotate(-6deg) scale(1.04); }
  }
  /* Activity Stream: #fm-clock добавляет скрипт просмотрщика */
  #fm-clock .flex { display: flex !important; align-items: center !important; }
  #fm-clock .flex-col { display: flex !important; }
  #fm-clock { font-family: "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif !important; color: #fff !important; }
  :root:not([hd-edit]) #fm-clock { pointer-events: none !important; }
  :root:has(#fm-clock) :is(.logo-and-wordmark-wrapper, .logo-and-wordmark) { display: none !important; }
  :root:has(#fm-clock) :is(.outer-wrapper, .nova-outer-wrapper) { padding-top: 36vh !important; }
  .bg-cover[style*="noraneko-newtab"] { display: none !important; }

  .flex.justify-center.items-center.mb-8:has(> img[alt="Logo"]) { display: none !important; }

  .w-full.min-h-screen.flex.flex-col.justify-center.items-center {
    padding-top: 16vh !important;
  }
  .absolute.top-4.right-4 {
    position: fixed !important;
    top: 12vh !important;
    left: 50% !important;
    right: auto !important;
    transform: translateX(-50%);
    z-index: 1;
  }
  .absolute.top-4.right-4 > div {
    background: none !important;
    backdrop-filter: none !important;
    box-shadow: none !important;
    padding: 0 !important;
  }
  .absolute.top-4.right-4 > div > .flex {
    flex-direction: column !important;
    align-items: center !important;
    gap: 6px !important;
  }
  .absolute.top-4.right-4 .tabular-nums {
    font-size: clamp(72px, 10.5vw, 156px) !important;
    font-weight: 250 !important;
    line-height: .95 !important;
    letter-spacing: -0.03em !important;
    color: #fff !important;
    text-shadow: 0 6px 40px rgb(0 0 0 / .35), 0 0 60px color-mix(in srgb, AccentColor 35%, transparent);
  }
  .absolute.top-4.right-4 .tabular-nums > .animate-pulse {
    animation: fm-blink 2s ease-in-out infinite !important;
    opacity: .9;
  }
  @keyframes fm-blink { 50% { opacity: .25; } }
  .absolute.top-4.right-4 .flex-col.text-right {
    flex-direction: row !important;
    gap: 8px !important;
    text-align: center !important;
  }
  .absolute.top-4.right-4 .flex-col.text-right > div {
    font-size: 19px !important;
    font-weight: 500 !important;
    color: rgb(255 255 255 / .88) !important;
    letter-spacing: .01em;
  }
  .absolute.top-4.right-4 .flex-col.text-right > div:first-child { text-transform: capitalize; }

  .group.cursor-pointer:has(input[readonly]) {
    min-height: 62px !important;
    padding: 0 12px 0 24px !important;
    border-radius: 999px !important;
    background: rgb(22 23 26 / .92) !important;
    border: 1px solid rgb(255 255 255 / .16) !important;
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .25), 0 20px 60px rgb(0 0 0 / .35) !important;
    transition: transform .3s cubic-bezier(.2, .8, .2, 1), background-color .3s ease, box-shadow .3s ease !important;
  }
  .group.cursor-pointer:has(input[readonly]):hover {
    background: rgb(30 31 35 / .96) !important;
    transform: translateY(-2px) scale(1.012);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .3), 0 26px 70px rgb(0 0 0 / .4), 0 0 0 4px color-mix(in srgb, AccentColor 25%, transparent) !important;
  }
  .group.cursor-pointer:has(input[readonly]) input {
    font-size: 17px !important;
    color: #fff !important;
  }
  .group.cursor-pointer:has(input[readonly]) input::placeholder { color: rgb(255 255 255 / .72) !important; }
  /* без appearance: none Firefox рисует системное поле Windows */
  .group.cursor-pointer:has(input[readonly]) :is(input, input:focus, input:hover) {
    appearance: none !important;
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    outline: none !important;
  }
  .group.cursor-pointer:has(input[readonly]) svg { color: #fff !important; }

  .inline-block.backdrop-blur-sm.p-3 {
    border-radius: 30px !important;
    background: rgb(22 23 26 / .9) !important;
    border: 1px solid rgb(255 255 255 / .12) !important;
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .18), 0 20px 50px rgb(0 0 0 / .3) !important;
    padding: 14px 10px !important;
  }
  a.group.flex.flex-col.items-center { border-radius: 20px !important; }
  a.group.flex.flex-col.items-center:hover { background: rgb(255 255 255 / .10) !important; }
  a.group .overflow-hidden.bg-gray-700 {
    border-radius: 999px !important;
    background: rgb(255 255 255 / .92) !important;
    box-shadow: inset 0 -2px 4px rgb(0 0 0 / .12), 0 6px 16px rgb(0 0 0 / .3) !important;
  }

  button.fixed.bottom-4.right-4 {
    appearance: none !important;
    border-radius: 999px !important;
    background: rgb(22 23 26 / .9) !important;
    border: 1px solid rgb(255 255 255 / .12) !important;
  }

  #fm-wall { position: fixed; inset: 0; z-index: -1; pointer-events: none; display: none; }
  #fm-wall-shade { position: absolute; inset: 0; background: #000; opacity: .15; }
  :root[fm-wall] #fm-wall { display: block; animation: fm-wall-in calc(.7s * var(--fm-k)) var(--fm-ease) both; }
  @keyframes fm-wall-in { from { opacity: 0; scale: 1.06; } }
  :root[fm-wall] { background: #000 !important; }
  :root[fm-wall] body { background: transparent !important; background-image: none !important; }
  :root[fm-wall] #root::before { display: none !important; }
  :root[fm-wall] .bg-cover { display: none !important; }

  #fm-wall-btn {
    position: fixed; left: 16px; bottom: 16px; z-index: 50;
    width: 40px; height: 40px; border-radius: 999px; cursor: pointer;
    display: grid; place-items: center;
    background: rgb(22 23 26 / .62);
    border: 1px solid rgb(255 255 255 / .16);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .2), 0 8px 24px rgb(0 0 0 / .3);
    backdrop-filter: blur(18px) saturate(1.6);
    transition: scale calc(.35s * var(--fm-k)) var(--fm-spring), background-color .2s ease;
  }
  #fm-wall-btn:hover { scale: 1.1; background-color: rgb(40 41 46 / .75); }
  #fm-wall-btn:active { scale: .9; }
  #fm-wall-btn[open] { background-color: color-mix(in srgb, AccentColor 60%, rgb(22 23 26)); }

  #fm-wall-pop {
    position: fixed; left: 16px; bottom: 66px; z-index: 51;
    width: 336px; box-sizing: border-box; padding: 14px;
    border-radius: 26px; color: #fff;
    font: 500 13px "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
    background: rgb(24 25 29 / .82);
    border: 1px solid rgb(255 255 255 / .14);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .18), 0 24px 60px rgb(0 0 0 / .45);
    backdrop-filter: blur(28px) saturate(1.7);
    transform-origin: 0 100%;
    animation: fm-wall-pop calc(.42s * var(--fm-k)) var(--fm-spring) both;
  }
  #fm-wall-pop[hidden] { display: none !important; }
  @keyframes fm-wall-pop { from { opacity: 0; translate: 0 10px; scale: .86; } }
  #fm-wall-pop .fm-wall-title { font-size: 15px; font-weight: 700; margin: 2px 4px 10px; }
  #fm-wall-pop .fm-wall-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  #fm-wall-pop .fm-wall-sw {
    position: relative; height: 54px; border-radius: 14px; cursor: pointer; overflow: hidden;
    background-color: #2a2b30; outline: 2px solid transparent; outline-offset: 2px;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .12);
    transition: scale calc(.3s * var(--fm-k)) var(--fm-spring), outline-color .2s ease;
    animation: fm-nt-pop calc(.5s * var(--fm-k)) var(--fm-spring) both;
  }
  #fm-wall-pop .fm-wall-sw:nth-child(n+5) { animation-delay: .04s; }
  #fm-wall-pop .fm-wall-sw:nth-child(n+9) { animation-delay: .08s; }
  #fm-wall-pop .fm-wall-sw:hover { scale: 1.06; }
  #fm-wall-pop .fm-wall-sw:active { scale: .92; }
  #fm-wall-pop .fm-wall-sw[selected] { outline-color: color-mix(in srgb, AccentColor 70%, white); }
  #fm-wall-pop .fm-wall-cap {
    position: absolute; inset: auto 0 0 0; padding: 10px 6px 4px;
    font-size: 11px; font-weight: 600; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    background: linear-gradient(transparent, rgb(0 0 0 / .55));
  }
  #fm-wall-pop .fm-wall-theme { background: repeating-linear-gradient(135deg, #2a2b30 0 8px, #33343a 8px 16px); }
  #fm-wall-pop .fm-wall-own:not([style*="url("]) {
    background: #2a2b30;
  }
  #fm-wall-btn::before { content: ""; width: 18px; height: 18px; background: #fff; mask: var(--fm-ic-image) center / 18px no-repeat; }
  #fm-wall-pop .fm-wall-own:not([style*="url("])::before { content: ""; position: absolute; left: 50%; top: 14px; width: 18px; height: 18px; translate: -50% 0; background: #fff; mask: var(--fm-ic-plus) center / 18px no-repeat; }
  #fm-wall-pop .fm-wall-own[busy] { opacity: .5; }
  #fm-wall-pop .fm-wall-dim { display: flex; align-items: center; gap: 12px; margin: 12px 4px 2px; color: rgb(255 255 255 / .8); }
  #fm-wall-pop .fm-wall-dim input { flex: 1; accent-color: color-mix(in srgb, AccentColor 70%, white); }
  #fm-wall-pop .fm-wall-more {
    margin: 10px 0 0; padding: 9px 12px; border-radius: 14px; cursor: pointer; text-align: center; font-weight: 600;
    background: rgb(255 255 255 / .08); transition: background-color .2s ease, scale calc(.3s * var(--fm-k)) var(--fm-spring);
  }
  #fm-wall-pop .fm-wall-more:hover { background: rgb(255 255 255 / .14); }
  #fm-wall-pop .fm-wall-more:active { scale: .96; }

  :root {
    --fm-spring: cubic-bezier(.2, .9, .25, 1.15);
    --fm-ease: cubic-bezier(.2, .8, .2, 1);
    --fm-k: 1;
  }
  .absolute.top-4.right-4 > div { animation: fm-nt-clock calc(1s * var(--fm-k)) var(--fm-ease) both; }
  @keyframes fm-nt-clock { from { opacity: 0; translate: 0 26px; scale: .9; filter: blur(14px); } }
  :is(.group.cursor-pointer:has(input[readonly]), .search-wrapper .search-inner-wrapper) {
    animation: fm-nt-in calc(.9s * var(--fm-k)) var(--fm-spring) .12s both;
  }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > * { animation: fm-nt-pop calc(.7s * var(--fm-k)) var(--fm-spring) both; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(1) { animation-delay: .22s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(2) { animation-delay: .26s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(3) { animation-delay: .30s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(4) { animation-delay: .34s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(5) { animation-delay: .38s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(6) { animation-delay: .42s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(7) { animation-delay: .46s; }
  :is(.inline-block.backdrop-blur-sm.p-3, .top-sites-list) > :nth-child(n+8) { animation-delay: .5s; }
  @keyframes fm-nt-in { from { opacity: 0; translate: 0 22px; scale: .94; } }
  @keyframes fm-nt-pop { from { opacity: 0; translate: 0 16px; scale: .7; } }
  :is(a.group.flex.flex-col.items-center, .top-site-outer .top-site-button) {
    transition: translate calc(.4s * var(--fm-k)) var(--fm-spring), scale calc(.4s * var(--fm-k)) var(--fm-spring), background-color .2s ease !important;
  }
  :is(a.group.flex.flex-col.items-center, .top-site-outer .top-site-button):hover { translate: 0 -5px; scale: 1.04; }
  :is(a.group.flex.flex-col.items-center, .top-site-outer .top-site-button):active { scale: .9; }
  .weather-widget, .widgets-wrapper { animation: fm-nt-in calc(.9s * var(--fm-k)) var(--fm-spring) .3s both; }

  @media (max-height: 640px) {
    .absolute.top-4.right-4 { top: 6vh !important; }
    .absolute.top-4.right-4 .tabular-nums { font-size: 64px !important; }
  }
  @media (prefers-reduced-motion: reduce) {
    #root::before, .animate-pulse, .absolute.top-4.right-4 > div, .weather-widget, .widgets-wrapper,
    .group.cursor-pointer, .search-inner-wrapper, .inline-block.backdrop-blur-sm.p-3 > *, .top-sites-list > * { animation: none !important; }
  }
}

#screenshots-component {
  --fm-shot-accent: AccentColor;
  font: 500 13px "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif !important;
}
#screenshots-component #buttons-container {
  padding: 6px !important;
  border-radius: 999px !important;
  background: #17181a !important;
  color: #f2f2f3 !important;
  border: 1px solid rgb(255 255 255 / .1) !important;
  box-shadow: 0 12px 34px rgb(0 0 0 / .45) !important;
}
#screenshots-component .screenshots-button {
  min-height: 38px !important;
  padding: 0 16px !important;
  margin-inline: 3px !important;
  border: 0 !important;
  border-radius: 999px !important;
  background: rgb(255 255 255 / .09) !important;
  color: #f2f2f3 !important;
  font: inherit !important;
  outline: none !important;
  box-shadow: none !important;
  transition: background-color .15s ease, scale .2s cubic-bezier(.3, 1.6, .5, 1) !important;
}
#screenshots-component .screenshots-button:hover { background: rgb(255 255 255 / .16) !important; }
#screenshots-component .screenshots-button:active { scale: .94; }
#screenshots-component .screenshots-button:focus-visible { outline: 2px solid var(--fm-shot-accent) !important; outline-offset: 2px !important; }
#screenshots-component #cancel { width: 38px !important; min-width: 38px !important; padding: 0 !important; }
#screenshots-component #download {
  background: var(--fm-shot-accent) !important;
  color: AccentColorText !important;
  font-weight: 600 !important;
}
#screenshots-component #download:hover { background: color-mix(in srgb, var(--fm-shot-accent) 85%, white) !important; }
#screenshots-component #selection-size {
  padding: 4px 12px !important;
  border-radius: 999px !important;
  border: 1px solid rgb(255 255 255 / .1) !important;
  background: #17181a !important;
  color: #f2f2f3 !important;
  font: 600 12px "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif !important;
  font-variant-numeric: tabular-nums !important;
}
#screenshots-component .highlight {
  border: 2px solid rgb(255 255 255 / .95) !important;
  border-radius: 6px !important;
  box-shadow: 0 0 0 1px rgb(0 0 0 / .25), 0 0 24px rgb(0 0 0 / .25) !important;
}
#screenshots-component #hover-highlight {
  border: 2px solid var(--fm-shot-accent) !important;
  border-radius: 8px !important;
  background: color-mix(in srgb, var(--fm-shot-accent) 16%, transparent) !important;
}
#screenshots-component .mover {
  background: #fff !important;
  box-shadow: 0 0 0 3px var(--fm-shot-accent), 0 2px 8px rgb(0 0 0 / .45) !important;
}
#screenshots-component #screenshots-cancel-button {
  border-radius: 999px !important;
  padding: 8px 20px !important;
  border: 1px solid rgb(255 255 255 / .7) !important;
  background: rgb(0 0 0 / .25) !important;
}
#screenshots-component #screenshots-cancel-button:hover { background: #fff !important; color: #000 !important; }
#screenshots-component .preview-instructions { font: 600 22px "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif !important; }

@-moz-document url-prefix("chrome://noraneko-modal-child/") {
  [class*="bg-[#0061E0]"] {
    background-color: AccentColor !important;
    color: AccentColorText !important;
    border-radius: 999px !important;
    box-shadow: none !important;
  }
  [class*="bg-[#0061E0]"]:hover { background-color: color-mix(in srgb, AccentColor 85%, black) !important; }
  :is(input, select, textarea, button):focus-visible {
    outline: 2px solid AccentColor !important;
    outline-offset: 1px !important;
    border-color: transparent !important;
    box-shadow: none !important;
  }
}
@-moz-document url-prefix("chrome://noraneko-settings/") {
  :root, :root[data-theme], .floorp-standard-ui {
    --floorp-brand: AccentColor !important;
    --floorp-brand-hover: color-mix(in srgb, AccentColor 85%, black) !important;
    --floorp-action: AccentColor !important;
    --floorp-focus: AccentColor !important;
    --floorp-switch-on: AccentColor !important;
    --floorp-font: "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif !important;
    --chakra-colors-purple-solid: AccentColor !important;
    --chakra-colors-purple-fg: AccentColor !important;
    --chakra-colors-purple-contrast: AccentColorText !important;
    --chakra-colors-purple-focus-ring: AccentColor !important;
    --chakra-colors-purple-subtle: color-mix(in srgb, AccentColor 14%, transparent) !important;
    --chakra-colors-purple-muted: color-mix(in srgb, AccentColor 24%, transparent) !important;
    --chakra-colors-purple-emphasized: color-mix(in srgb, AccentColor 34%, transparent) !important;
    --chakra-radii-l1: 10px !important;
    --chakra-radii-l2: 14px !important;
    --chakra-radii-l3: 22px !important;
    --chakra-radii-sm: 8px !important;
    --chakra-radii-md: 12px !important;
    --chakra-radii-lg: 18px !important;
    --chakra-radii-xl: 22px !important;
    --chakra-radii-2xl: 26px !important;
    --chakra-fonts-body: var(--floorp-font) !important;
    --chakra-fonts-heading: var(--floorp-font) !important;
  }
  @media (prefers-color-scheme: dark) {
    :root, :root[data-theme], .floorp-standard-ui {
      --floorp-action: color-mix(in srgb, AccentColor 62%, white) !important;
      --floorp-canvas: #000 !important;
      --floorp-subtle: #17181a !important;
      --floorp-surface: #17181a !important;
      --floorp-line: rgb(255 255 255 / .08) !important;
      --chakra-colors-bg: #000 !important;
      --chakra-colors-bg-muted: #17181a !important;
      --chakra-colors-bg-panel: #17181a !important;
      --chakra-colors-bg-subtle: #17181a !important;
      --chakra-colors-border: rgb(255 255 255 / .08) !important;
      --chakra-colors-purple-fg: color-mix(in srgb, AccentColor 62%, white) !important;
    }
  }
  @media (prefers-color-scheme: light) {
    :root, :root[data-theme], .floorp-standard-ui {
      --floorp-canvas: #f2f3f5 !important;
      --floorp-subtle: #fff !important;
      --floorp-surface: #fff !important;
      --floorp-line: rgb(0 0 0 / .07) !important;
      --chakra-colors-bg: #f2f3f5 !important;
      --chakra-colors-bg-muted: #fff !important;
      --chakra-colors-bg-panel: #fff !important;
      --chakra-colors-border: rgb(0 0 0 / .07) !important;
    }
  }
  body { font-family: var(--floorp-font) !important; }
  button, input, select, textarea { font-family: inherit !important; }
}


@-moz-document url-prefix("chrome://browser/content/places/"), url-prefix("chrome://browser/content/sidebar/"), url-prefix("chrome://browser/content/bookmarks/"), url-prefix("chrome://browser/content/history/") {
  :root, body, #bookmarksPanel, #history-panel, page, window {
    background-color: var(--fm-frame, light-dark(#f2f3f5, #000)) !important;
    color: var(--fm-ink, light-dark(#111214, #f2f2f3)) !important;
    font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif !important;
  }
  #sidebar-search-container, .sidebar-search-container {
    padding: 10px 12px 8px !important;
    background: transparent !important;
  }
  :is(search-textbox, input[type="search"], #search-box):not(moz-input-search) {
    border-radius: 999px !important;
    border: 0 !important;
    background-color: color-mix(in srgb, currentColor 9%, transparent) !important;
    min-height: 36px !important;
    padding-inline: 12px !important;
    outline: none !important;
  }
  :is(search-textbox, input[type="search"], #search-box):not(moz-input-search):focus-within {
    outline: 2px solid var(--fm-accent, AccentColor) !important;
    outline-offset: -2px !important;
  }
  moz-input-search {
    --input-text-border-radius: 999px !important;
    --input-text-border-color: transparent !important;
    --input-text-background-color: color-mix(in srgb, currentColor 9%, transparent) !important;
    --input-text-min-height: 36px !important;
    outline: none !important;
  }
  tree, #bookmarks-view, #historyTree {
    background-color: transparent !important;
    border: 0 !important;
    color: inherit !important;
    margin: 0 6px !important;
    appearance: none !important;
  }
  tree:focus-visible { outline: none !important; }
  treechildren::-moz-tree-row {
    min-height: 36px !important;
    background-color: transparent !important;
    border: 0 !important;
  }
  treechildren::-moz-tree-row(hover) {
    background-color: color-mix(in srgb, currentColor 7%, transparent) !important;
  }
  treechildren::-moz-tree-row(selected),
  treechildren::-moz-tree-row(selected, focus),
  treechildren::-moz-tree-row(selected, current, focus) {
    background-color: color-mix(in srgb, var(--fm-accent, AccentColor) 16%, transparent) !important;
    border: 0 !important;
    outline: none !important;
  }
  treechildren::-moz-tree-row(current, focus) { outline: none !important; border: 0 !important; }
  treechildren::-moz-tree-cell-text {
    color: inherit !important;
    padding-inline-start: 6px !important;
    font-size: 13.5px !important;
  }
  treechildren::-moz-tree-cell-text(selected),
  treechildren::-moz-tree-cell-text(selected, focus) {
    color: var(--fm-ink, light-dark(#111214, #f2f2f3)) !important;
    font-weight: 600 !important;
  }
  treechildren::-moz-tree-twisty { padding-inline: 6px !important; opacity: .7; }
  treechildren::-moz-tree-image { margin-inline-end: 4px !important; }
  .sidebar-placesTree, .sidebar-panel { background: transparent !important; }
  :is(.sidebar-row, sidebar-tab-row, .history-item, fxview-tab-row) { border-radius: 14px !important; }
}
/* ======================= FLOORP-MODERN END ======================= */
"""

PROGRESS = r"""/* полоска загрузки страницы: у каждой темы своя (Studio → Детали тем → Полоска загрузки) */
.fm-progress {
  position: absolute; inset-inline: 0; bottom: 0; height: 2px;
  pointer-events: none; opacity: 0; transition: opacity .25s ease; z-index: 10;
}
.fm-progress.fm-active { opacity: 1; }
.fm-progress-fill {
  position: relative; width: 0; height: 100%; background: var(--fm-accent);
  transition: width .35s cubic-bezier(.2, .8, .2, 1);
}
@keyframes fm-pb-move { to { background-position: 24px 0; } }
@keyframes fm-pb-shine { from { translate: -100% 0; } to { translate: 300% 0; } }
.fm-progress[data-s="oneui"] { inset-inline: 12px; bottom: 1px; height: 4px; border-radius: 4px; background: color-mix(in srgb, var(--fm-accent) 18%, transparent); }
.fm-progress[data-s="oneui"] .fm-progress-fill { border-radius: 4px; }
.fm-progress[data-s="ios"] .fm-progress-fill { background: var(--fm-accent); }
.fm-progress[data-s="material"] { inset-inline: 8px; bottom: 2px; height: 4px; border-radius: 4px; background: color-mix(in srgb, var(--fm-accent) 24%, transparent); }
.fm-progress[data-s="material"]::after { content: ""; position: absolute; right: 0; top: 0; width: 4px; height: 4px; border-radius: 50%; background: var(--fm-accent); }
.fm-progress[data-s="material"] .fm-progress-fill { border-radius: 4px; box-shadow: 4px 0 0 var(--fm-frame); }
.fm-progress[data-s="fluent"] { inset-inline: 30%; bottom: 2px; height: 3px; border-radius: 3px; background: color-mix(in srgb, var(--fm-ink) 12%, transparent); }
.fm-progress[data-s="fluent"] .fm-progress-fill { border-radius: 3px; }
.fm-progress[data-s="macos"] .fm-progress-fill { background: linear-gradient(90deg, color-mix(in srgb, var(--fm-accent) 60%, #fff), var(--fm-accent)); box-shadow: 0 0 6px var(--fm-accent); }
.fm-progress[data-s="nothing"] { height: 4px; bottom: 1px; }
.fm-progress[data-s="nothing"] .fm-progress-fill { background: radial-gradient(circle, var(--fm-ink) 1.3px, transparent 1.7px) 0 50% / 6px 4px repeat-x; }
.fm-progress[data-s="nothing"] .fm-progress-fill::after { content: ""; position: absolute; right: -2px; top: 0; width: 4px; height: 4px; border-radius: 50%; background: #d71921; }
.fm-progress[data-s="nightdrive"] .fm-progress-fill { background: linear-gradient(90deg, transparent, var(--fm-accent)); box-shadow: 0 0 12px var(--fm-accent); }
.fm-progress[data-s="nightdrive"] .fm-progress-fill::after { content: ""; position: absolute; right: -4px; top: -2px; width: 6px; height: 6px; border-radius: 50%; background: #fff; box-shadow: 0 0 10px 3px var(--fm-accent); }
.fm-progress[data-s="aero"] { inset-inline: 8px; bottom: 2px; height: 7px; border-radius: 4px; background: rgb(255 255 255 / .1); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .25); }
.fm-progress[data-s="aero"] .fm-progress-fill { border-radius: 4px; background: linear-gradient(180deg, color-mix(in srgb, var(--fm-accent) 40%, #fff) 0 45%, var(--fm-accent) 50%, color-mix(in srgb, var(--fm-accent) 70%, #000)); }
.fm-progress[data-s="retro"] { inset-inline: 6px; bottom: 2px; height: 10px; background: #c0c0c0; border: 1px solid; border-color: #808080 #fff #fff #808080; }
.fm-progress[data-s="retro"] .fm-progress-fill { background: repeating-linear-gradient(90deg, #000080 0 7px, transparent 7px 9px); transition: width .35s steps(6); }
.fm-progress[data-s="terminal"] { inset-inline: 8px; bottom: 2px; height: 8px; border: 1px dashed color-mix(in srgb, var(--fm-accent) 45%, transparent); }
.fm-progress[data-s="terminal"] .fm-progress-fill { background: repeating-linear-gradient(90deg, var(--fm-accent) 0 6px, transparent 6px 8px); filter: drop-shadow(0 0 4px var(--fm-accent)); transition: width .35s steps(8); }
.fm-progress[data-s="paper"] { height: 4px; }
.fm-progress[data-s="paper"] .fm-progress-fill { background: var(--fm-ink); mask: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='4' viewBox='0 0 40 4'><path d='M0 2.2C6 1.4 11 2.8 17 2s13 .9 23 .1' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round'/></svg>") 0 50% / 40px 4px repeat-x; opacity: .8; }
.fm-progress[data-s="cyber"] { height: 5px; }
.fm-progress[data-s="cyber"] .fm-progress-fill { background: repeating-linear-gradient(-45deg, var(--fm-accent) 0 6px, #000 6px 12px); transform: skewX(-24deg); animation: fm-pb-move .6s linear infinite; }
.fm-progress[data-s="arctic"] { height: 1px; }
.fm-progress[data-s="arctic"] .fm-progress-fill { overflow: hidden; }
.fm-progress[data-s="arctic"] .fm-progress-fill::after { content: ""; position: absolute; inset: 0; width: 30%; background: linear-gradient(90deg, transparent, #fff, transparent); animation: fm-pb-shine 1.2s linear infinite; }
.fm-progress[data-s="sakura"] { height: 6px; bottom: 1px; }
.fm-progress[data-s="sakura"] .fm-progress-fill { background: radial-gradient(circle, var(--fm-accent) 2.2px, transparent 2.7px) 0 50% / 8px 6px repeat-x; }
.fm-progress[data-s="mint"] { height: 3px; inset-inline: 4px; border-radius: 3px; }
.fm-progress[data-s="mint"] .fm-progress-fill { border-radius: 3px; background: linear-gradient(90deg, var(--fm-accent), #2dd4bf); box-shadow: 0 0 8px color-mix(in srgb, var(--fm-accent) 60%, transparent); }
.fm-progress[data-s="latte"] { inset-inline: 10px; bottom: 2px; height: 5px; border-radius: 5px; background: color-mix(in srgb, var(--fm-ink) 10%, transparent); }
.fm-progress[data-s="latte"] .fm-progress-fill { border-radius: 5px; box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); }
.fm-progress[data-s="midnight"] .fm-progress-fill { background: linear-gradient(90deg, var(--fm-accent), #a78bfa); box-shadow: 0 0 10px #a78bfa; }
.fm-progress[data-s="midnight"] .fm-progress-fill::after { content: ""; position: absolute; right: -3px; top: -2px; width: 6px; height: 6px; background: #fff; rotate: 45deg; box-shadow: 0 0 8px #fff; }
.fm-progress[data-s="fjord"] .fm-progress-fill { background: repeating-linear-gradient(90deg, var(--fm-accent) 0 12px, transparent 12px 16px); }
.fm-progress[data-s="ember"] { height: 3px; }
.fm-progress[data-s="ember"] .fm-progress-fill { background: linear-gradient(90deg, #ff4d00, #ffb000, #fff1a6, #ff4d00) 0 0 / 48px 100%; box-shadow: 0 0 10px #ff7a00; animation: fm-pb-move .8s linear infinite; }
.fm-progress[data-s="forest"] { height: 5px; bottom: 1px; }
.fm-progress[data-s="forest"] .fm-progress-fill { background: radial-gradient(ellipse 4px 2.2px, var(--fm-accent) 85%, transparent 100%) 0 50% / 10px 5px repeat-x; }
.fm-progress[data-s="ocean"] { height: 6px; bottom: 1px; }
.fm-progress[data-s="ocean"] .fm-progress-fill { mask: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='6' viewBox='0 0 16 6'><path d='M0 3q4-3 8 0t8 0' fill='none' stroke='black' stroke-width='2'/></svg>") 0 50% / 16px 6px repeat-x; animation: fm-pb-wave 1s linear infinite; }
@keyframes fm-pb-wave { to { mask-position: 16px 50%; } }
.fm-progress[data-s="rose"] .fm-progress-fill { overflow: hidden; background: linear-gradient(90deg, color-mix(in srgb, var(--fm-accent) 50%, transparent), var(--fm-accent)); }
.fm-progress[data-s="rose"] .fm-progress-fill::after { content: ""; position: absolute; inset: 0; width: 25%; background: linear-gradient(90deg, transparent, rgb(255 255 255 / .8), transparent); animation: fm-pb-shine 1.6s ease-in-out infinite; }
.fm-progress[data-s="synthwave"] { height: 3px; }
.fm-progress[data-s="synthwave"] .fm-progress-fill { background: linear-gradient(90deg, #ff2bd6, #00e5ff); box-shadow: 0 0 8px #ff2bd6, 0 0 16px #00e5ff; }
.fm-progress[data-s="contrast"] { height: 4px; background: color-mix(in srgb, var(--fm-ink) 20%, transparent); }
.fm-progress[data-s="contrast"] .fm-progress-fill { background: var(--fm-ink); }
"""
chrome_css = CHROME.replace("@PROGRESS@", PROGRESS).replace("@TOKENS@", TOKENS).replace("@ICONS@", icon_rules).replace("@MENUICONS@", menu_icon_rules)
content_css = CONTENT.replace("@TOKENS@", TOKENS.replace("\n  ", "\n    "))

# Цвет акцента можно переопределить в установщике: везде, где стоит системный
# AccentColor, сначала берётся --fm-user-accent (если он задан).
import re as _re
def _user_accent(css):
    css = css.replace("AccentColorText", "var(--fm-user-on-accent, AccentColorText)")
    return _re.sub(r"\bAccentColor\b(?!Text)", "var(--fm-user-accent, AccentColor)", css)
chrome_css = _user_accent(chrome_css)
content_css = _user_accent(content_css)

if __name__ == "__main__":
    import sys, pathlib
    out = pathlib.Path(sys.argv[1])
    (out / "floorp-modern-chrome.css").write_text(chrome_css, encoding="utf-8", newline="\n")
    (out / "floorp-modern-content.css").write_text(content_css, encoding="utf-8", newline="\n")
    # те же полоски загрузки — для предпросмотра в Studio
    (out / "pdf-tweaks" / "progress.css").write_text(_user_accent(PROGRESS), encoding="utf-8", newline="\n")
    print("ok")
