/* Hand Design (бывш. Floorp Modern) — новые функции окна браузера.
 * Загружается в каждое окно Floorp загрузчиком из папки программы (config.js).
 *
 *  1. Полоска загрузки страницы под панелью (цвет акцента).
 *  2. Всплывающие уведомления в стиле One UI («тосты»).
 *  3. Alt+Shift+C — скопировать адрес страницы.
 *  4. Уведомление о завершённой загрузке файла.
 *  5. Кнопка быстрой смены темы: Авто / Светлая / Тёмная.
 *  6. «Now Bar»: музыка играет в другой вкладке — плашка внизу с паузой и звуком.
 *  7. Уведомления о масштабе страницы и о выключенном звуке вкладки.
 *  8. Alt+Shift+D — закрыть повторяющиеся вкладки.
 *  9. Alt+Shift+Z — режим фокуса (прячет закладки и боковые панели).
 * 10. Плашка звонка: звонок в другой вкладке, микрофон / камера (Alt+Shift+M).
 * 11. Alt+Shift+T — спрятать / показать вкладки целиком.
 */
(function () {
  "use strict";
  const win = window;
  const doc = document;
  if (win.__floorpModern) {
    return;
  }
  win.__floorpModern = true;
  try {
    const res = Services.io.getProtocolHandler("resource").QueryInterface(Ci.nsIResProtocolHandler);
    if (!res.hasSubstitution("handdesign")) {
      res.setSubstitution("handdesign", res.getSubstitution("pdftweaks"));
    }
  } catch (e) {}
  try {
    Services.prefs.getDefaultBranch("").setBoolPref("pdfjs.enableNewAltTextWhenAddingImage", false);
  } catch (e) {}

  const HTML = "http://www.w3.org/1999/xhtml";
  const el = (tag, cls) => {
    const e = doc.createElementNS(HTML, tag);
    if (cls) {
      e.className = cls;
    }
    return e;
  };
  const onUnload = [];

  /* перевод: строки в коде русские, язык — pref floorp.modern.lang (FloorpModernL10n.sys.mjs) */
  let l10n = null;
  const T = (s, ...a) => {
    try {
      l10n = l10n || ChromeUtils.importESModule("resource://pdftweaks/FloorpModernL10n.sys.mjs");
      return l10n.t(s, ...a);
    } catch (e) {
      return a.length ? String(s).replace(/\{(\d)\}/g, (m, i) => a[i] ?? "") : s;
    }
  };

  /* журнал: ошибки пишутся в pdf-tweaks/fm-log.json, чтобы их можно было прочитать */
  const LOG = [];
  const logDir = (() => {
    try {
      return PathUtils.join(Services.dirsvc.get("UChrm", Ci.nsIFile).path, "pdf-tweaks");
    } catch (e) {
      return null;
    }
  })();
  let logTimer = 0;
  const log = (what, err) => {
    LOG.push({ t: new Date().toISOString(), what, err: err ? String(err && err.stack || err) : null });
    if (!logDir) return;
    win.clearTimeout(logTimer);
    logTimer = win.setTimeout(() => {
      IOUtils.writeJSON(PathUtils.join(logDir, "fm-log.json"), LOG).catch(() => {});
    }, 500);
  };
  log("скрипт загружен в окно");
  const safe = (name, fn) => {
    try {
      fn();
      log(name + ": ok");
    } catch (e) {
      log(name + ": ОШИБКА", e);
    }
  };
  win.addEventListener("unload", () => onUnload.forEach(f => {
    try { f(); } catch (e) {}
  }), { once: true });

  /* ------------------------------ тосты ------------------------------ */
  const host = el("div", "fm-toasts");
  try {
    (doc.getElementById("browser") || doc.documentElement).append(host);
    log("toasts: ok");
  } catch (e) {
    log("toasts: ОШИБКА", e);
  }

  function toast(text, kind = "info") {
    const t = el("div", "fm-toast");
    t.dataset.kind = kind;
    const dot = el("span", "fm-toast-dot");
    const label = el("span", "fm-toast-text");
    label.textContent = text;
    t.append(dot, label);
    host.append(t);
    win.requestAnimationFrame(() => t.classList.add("fm-in"));
    win.setTimeout(() => {
      t.classList.remove("fm-in");
      t.classList.add("fm-out");
      win.setTimeout(() => t.remove(), 300);
    }, 2400);
  }
  win.FloorpModernToast = toast;
  doc.documentElement.style.setProperty("--fm-group-noname", JSON.stringify(T("Без названия")));

  safe("progress bar", () => {
    /* ----------------------- полоска загрузки ------------------------- */
    const bar = el("div", "fm-progress");
    const fill = el("div", "fm-progress-fill");
    bar.append(fill);
    const toolbox = doc.getElementById("navigator-toolbox");
    if (toolbox) {
      toolbox.append(bar);
    }
    // вид полоски: выбранный в Studio или вид текущей темы
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    const pickStyle = () => (bar.dataset.s = studio.readConfig().loadBar || Services.prefs.getStringPref("floorp.modern.theme", "oneui"));
    pickStyle();
    Services.prefs.addObserver("floorp.modern.theme", pickStyle);
    Services.prefs.addObserver("floorp.modern.studio", pickStyle);
    onUnload.push(() => {
      Services.prefs.removeObserver("floorp.modern.theme", pickStyle);
      Services.prefs.removeObserver("floorp.modern.studio", pickStyle);
    });
    let hideTimer = 0;
    const setProgress = value => {
      win.clearTimeout(hideTimer);
      bar.classList.add("fm-active");
      fill.style.width = Math.max(0.04, Math.min(1, value)) * 100 + "%";
      if (value >= 1) {
        hideTimer = win.setTimeout(() => {
          bar.classList.remove("fm-active");
          hideTimer = win.setTimeout(() => (fill.style.width = "0"), 250);
        }, 350);
      }
    };
    const progressListener = {
      QueryInterface: ChromeUtils.generateQI(["nsIWebProgressListener", "nsISupportsWeakReference"]),
      onStateChange(webProgress, request, flags) {
        if (!webProgress?.isTopLevel) {
          return;
        }
        const WPL = Ci.nsIWebProgressListener;
        if (flags & WPL.STATE_IS_NETWORK) {
          if (flags & WPL.STATE_START) {
            setProgress(0.08);
          } else if (flags & WPL.STATE_STOP) {
            setProgress(1);
          }
        }
      },
      onProgressChange(webProgress, request, curSelf, maxSelf, curTotal, maxTotal) {
        if (webProgress?.isTopLevel && maxTotal > 0) {
          setProgress(0.08 + 0.87 * (curTotal / maxTotal));
        }
      },
      onLocationChange() {},
      onStatusChange() {},
      onSecurityChange() {},
      onContentBlockingEvent() {},
    };
    if (win.gBrowser) {
      win.gBrowser.addProgressListener(progressListener);
      onUnload.push(() => win.gBrowser.removeProgressListener(progressListener));
      win.gBrowser.tabContainer.addEventListener("TabSelect", () => {
        const busy = win.gBrowser.selectedTab.hasAttribute("busy");
        if (!busy) {
          win.clearTimeout(hideTimer);
          bar.classList.remove("fm-active");
          fill.style.width = "0";
        }
      });
    }

  });
  safe("copy url", () => {
    /* -------------------- Alt+Shift+C: копировать адрес ------------------- */
    win.addEventListener("keydown", e => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyC") {
        e.preventDefault();
        e.stopPropagation();
        try {
          const uri = win.gBrowser.currentURI;
          const url = uri?.displaySpec || uri?.spec;
          if (url) {
            Cc["@mozilla.org/widget/clipboardhelper;1"]
              .getService(Ci.nsIClipboardHelper)
              .copyString(url);
            toast(T("Ссылка скопирована"), "ok");
          }
        } catch (err) {
          toast(T("Не получилось скопировать ссылку"), "warn");
        }
      }
    }, true);

  });
  safe("download toast", () => {
    /* -------------------- уведомление о загрузке файла -------------------- */
    (async () => {
      try {
        const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
        const list = await Downloads.getList(Downloads.ALL);
        const done = new WeakSet();
        const view = {
          onDownloadChanged(d) {
            if (!d.succeeded || done.has(d)) {
              return;
            }
            done.add(d);
            const topWin = Services.wm.getMostRecentWindow("navigator:browser");
            if (topWin !== win) {
              return;
            }
            const name = (d.target?.path || "").split(/[\\/]/).pop() || T("файл");
            toast(T("Загружено: {0}", name), "ok");
          },
          onDownloadAdded(d) {
            if (d.succeeded) {
              done.add(d);
            }
          },
        };
        await list.addView(view);
        onUnload.push(() => list.removeView(view));
      } catch (e) {
        console.error("[floorp-modern] downloads:", e);
      }
    })();

  });
  safe("theme button", () => {
    /* ---------------------- кнопка смены темы ---------------------- */
    const THEME_PREFS = ["browser.theme.toolbar-theme", "browser.theme.content-theme"];
    // 0 = тёмная, 1 = светлая, 2 = как в системе
    const ORDER = [2, 1, 0];
    const NAMES = { 0: T("Тёмная"), 1: T("Светлая"), 2: T("Авто") };
    const currentTheme = () => {
      try {
        return Services.prefs.getIntPref(THEME_PREFS[0], 2);
      } catch (e) {
        return 2;
      }
    };
    const CustomizableUI = win.CustomizableUI;
    const WIDGET = "fm-theme-button";
    if (CustomizableUI.getWidget(WIDGET)?.provider !== CustomizableUI.PROVIDER_API) {
      try {
        CustomizableUI.createWidget({
          id: WIDGET,
          type: "button",
          defaultArea: CustomizableUI.AREA_NAVBAR,
          label: T("Тема"),
          tooltiptext: T("Тема: Авто / Светлая / Тёмная"),
          onCreated(node) {
            node.setAttribute("fm-theme", String(currentTheme()));
          },
          onCommand(event) {
            const now = currentTheme();
            const next = ORDER[(ORDER.indexOf(now) + 1) % ORDER.length];
            for (const p of THEME_PREFS) {
              Services.prefs.setIntPref(p, next);
            }
            const w = event.target.ownerDocument.defaultView;
            w.FloorpModernToast?.(T("Тема: ") + NAMES[next], "info");
          },
        });
      } catch (e) {
        // виджет уже создан в другом окне
      }
    }
    const syncThemeButton = () => {
      const node = doc.getElementById(WIDGET);
      if (node) {
        node.setAttribute("fm-theme", String(currentTheme()));
      }
    };
    const prefObserver = { observe: syncThemeButton };
    Services.prefs.addObserver(THEME_PREFS[0], prefObserver);
    onUnload.push(() => Services.prefs.removeObserver(THEME_PREFS[0], prefObserver));
    syncThemeButton();

  });
  safe("window buttons", () => {
    // кнопки окна высотой со строку вкладок, рядом с которой стоят: значок по её центру.
    // Меряем сам список вкладок: панели вокруг кнопок растягиваются под них.
    const set = () => {
      const tabs = win.gBrowser?.tabContainer;
      const box = [...doc.querySelectorAll(".titlebar-buttonbox-container")].find(c => c.getBoundingClientRect().width);
      const t = tabs?.getBoundingClientRect();
      const b = box?.getBoundingClientRect();
      const h = Math.round(t?.height || 0);
      const beside = b && tabs.getAttribute("orient") !== "vertical" && Math.abs(b.top - t.top) < 12;
      if (beside && h >= 24 && h <= 64) {
        doc.documentElement.style.setProperty("--hd-titlebar-h", h + "px");
      } else {
        doc.documentElement.style.removeProperty("--hd-titlebar-h");
      }
    };
    const ro = new win.ResizeObserver(() => win.requestAnimationFrame(set));
    const tabsEl = doc.getElementById("tabbrowser-tabs");
    if (tabsEl) {
      ro.observe(tabsEl);
    }
    onUnload.push(() => ro.disconnect());
    set();
  });
  safe("vpn state icons", () => {
    // значки состояния в панели VPN (context-fill) рисуются тёмным квадратом — подменяем значками набора
    const STATES = {
      excluded: ["shieldOff", "--icon-color-success"],
      on: ["vpnOn", "--icon-color-success"],
      included: ["vpnOn", "--icon-color-success"],
      loading: ["vpn", "--icon-color"],
      paused: ["vpnPaused", "--icon-color"],
      off: ["vpn", "--icon-color"],
      error: ["warning", "--icon-color-critical"],
      info: ["info", "--icon-color-information"],
    };
    const css = Object.entries(STATES)
      .map(([k, [name, color]]) => `img[src$="/ipprotection/assets/states/ipprotection-${k}.svg"] { content: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>") !important; background-color: var(${color}, currentColor) !important; mask: var(--fm-ic-${name}) center / 60% no-repeat !important; }`)
      .join("\n");
    const sheet = new win.CSSStyleSheet();
    sheet.replaceSync(css);
    const adopt = el => {
      const r = el.shadowRoot;
      if (r && !r.adoptedStyleSheets.includes(sheet)) {
        r.adoptedStyleSheets = [...r.adoptedStyleSheets, sheet];
      }
    };
    const TAGS = ["ipprotection-content", "ipprotection-status-card"];
    // карточки, созданные до перехвата: ищем и в теневых деревьях
    const scan = (root = doc) => {
      for (const el of root.querySelectorAll(TAGS.join(","))) {
        adopt(el);
        if (el.shadowRoot) {
          scan(el.shadowRoot);
        }
      }
    };
    for (const tag of TAGS) {
      win.customElements.whenDefined(tag).then(cls => {
        const proto = cls.prototype;
        const connected = proto.connectedCallback;
        proto.connectedCallback = function (...args) {
          connected?.apply(this, args);
          adopt(this);
        };
        win.setTimeout(scan, 0);
      });
    }
    const onShown = e => e.target.querySelector?.("ipprotection-content") && scan();
    win.addEventListener("popupshown", onShown, true);
    win.addEventListener("ViewShown", onShown, true);
    onUnload.push(() => {
      win.removeEventListener("popupshown", onShown, true);
      win.removeEventListener("ViewShown", onShown, true);
    });
  });
  safe("ctrl tab icons", () => {
    // значки в окне Ctrl+Tab: вкладка отдаёт копию в 16 пикселей, а показывают её вдвое крупнее — перерисовываем под размер
    const sharpen = img => {
      const src = img.getAttribute("src") || "";
      if (!src.startsWith("moz-remote-image:")) {
        return;
      }
      const px = String(Math.ceil(Math.max(img.getBoundingClientRect().width, 32) * win.devicePixelRatio));
      const u = new URL(src);
      if (u.searchParams.get("width") === px) {
        return;
      }
      u.searchParams.set("width", px);
      u.searchParams.set("height", px);
      img.setAttribute("src", u.href);
    };
    let mo = null;
    const onShow = e => {
      if (e.target.id !== "ctrlTab-panel") {
        return;
      }
      e.target.querySelectorAll(".ctrlTab-favicon[src]").forEach(sharpen);
      if (!mo) {
        mo = new win.MutationObserver(list => list.forEach(m => m.target.classList?.contains("ctrlTab-favicon") && sharpen(m.target)));
        mo.observe(e.target, { subtree: true, attributes: true, attributeFilter: ["src"] });
        onUnload.push(() => mo.disconnect());
      }
    };
    win.addEventListener("popupshown", onShow, true);
    onUnload.push(() => win.removeEventListener("popupshown", onShow, true));
  });
  safe("tab preview", () => {
    // в превью вкладки вместо «handdesign» и «fmstudio»: у новой вкладки адреса нет, у остальных — «Hand Design»
    const tabs = win.gBrowser?.tabContainer;
    if (typeof tabs?.ensureTabPreviewPanelLoaded !== "function") {
      return;
    }
    const patch = () => {
      const p = tabs.previewPanel?.tabPanel;
      if (!p || p.hdPretty || typeof p.getPrettyURI !== "function") {
        return;
      }
      const pretty = p.getPrettyURI.bind(p);
      p.getPrettyURI = uri => {
        if (/^resource:\/\/handdesign\/newtab\.html/.test(uri)) {
          return "";
        }
        return /^(resource:\/\/handdesign\/|chrome:\/\/fmstudio\/)/.test(uri) ? "Hand Design" : pretty(uri);
      };
      p.hdPretty = true;
    };
    const load = tabs.ensureTabPreviewPanelLoaded;
    tabs.ensureTabPreviewPanelLoaded = function (...args) {
      const r = load.apply(this, args);
      patch();
      return r;
    };
    patch();
  });
  safe("vpn site toggle", () => {
    // Firefox 161 заменил переключатель «VPN для этого сайта» правилами для сайтов; возвращаем переключатель
    const PREF = "browser.ipProtection.features.siteInclusions";
    const ORIG = "floorp.modern.vpnSiteToggle.orig";
    const def = Services.prefs.getDefaultBranch("");
    if (Services.prefs.getPrefType(PREF) !== Services.prefs.PREF_BOOL) {
      return;
    }
    if (def.getPrefType(ORIG) === def.PREF_INVALID) {
      def.setBoolPref(ORIG, def.getBoolPref(PREF, false));
    }
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    const apply = () => def.setBoolPref(PREF, studio.readConfig().vpnSiteToggle === false && def.getBoolPref(ORIG));
    apply();
    const obs = { observe: apply };
    Services.prefs.addObserver("floorp.modern.studio", obs);
    onUnload.push(() => Services.prefs.removeObserver("floorp.modern.studio", obs));
  });
  safe("own newtab", () => {
    // своя новая вкладка Hand Design: включается в Studio → Новая вкладка
    const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    const URL = "resource://handdesign/newtab.html";
    const apply = () => {
      const on = studio.readConfig().ownNewtab === true;
      if (on && AboutNewTab.newTabURL !== URL) {
        AboutNewTab.newTabURL = URL;
      } else if (!on && AboutNewTab.newTabURL === URL) {
        AboutNewTab.resetNewTabURL();
      }
      if (Array.isArray(win.gInitialPages) && !win.gInitialPages.includes(URL)) {
        win.gInitialPages.push(URL);
      }
    };
    apply();
    const obs = { observe: apply };
    Services.prefs.addObserver("floorp.modern.studio", obs);
    onUnload.push(() => Services.prefs.removeObserver("floorp.modern.studio", obs));
  });
  safe("hd tab group", () => {
    // все вкладки Hand Design (Заметки, Документы, Studio, таблицы, картинки) — в одной своей группе
    const gB = win.gBrowser;
    if (typeof gB?.addTabGroup !== "function") {
      return;
    }
    // список свёрнутой группы берёт значки из базы favicon, где наших страниц нет — ставим значок самой вкладки
    const fixPreview = e => {
      if (e.target.id !== "tabgroup-preview-panel") {
        return;
      }
      for (const b of e.target.querySelectorAll(".group-preview-button")) {
        if (b.tab?.image && b.getAttribute("image")?.startsWith("page-icon:")) {
          b.setAttribute("image", b.tab.image);
        }
      }
    };
    win.addEventListener("TabGroupPreviewUpdated", fixPreview);
    win.addEventListener("popupshowing", fixPreview, true);
    onUnload.push(() => {
      win.removeEventListener("TabGroupPreviewUpdated", fixPreview);
      win.removeEventListener("popupshowing", fixPreview, true);
    });
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    // страницы Hand Design, а также Markdown и PDF с диска
    const HD = /^(resource:\/\/handdesign\/(?!newtab\.html|panel\.html)|chrome:\/\/fmstudio\/content\/studio\.html|file:\/\/\/[^?#]*\.(md|markdown|mdown|mkd|mkdn|pdf)([?#]|$))/i;
    const PREFIX = "hand-design";
    // Firefox 160 перенёс SessionStore в moz-src, старые версии держат его в resource:///modules
    const SS = (() => {
      for (const u of ["moz-src:///browser/components/sessionstore/SessionStore.sys.mjs", "resource:///modules/sessionstore/SessionStore.sys.mjs"]) {
        try {
          return ChromeUtils.importESModule(u).SessionStore;
        } catch {}
      }
      return null;
    })();
    // у вкладки, восстановленной после перезапуска и ещё не загруженной, адрес about:blank — берём его из сессии
    const urlOf = tab => {
      if (tab.hasAttribute("pending")) {
        try {
          return SS.getLazyTabValue(tab, "url") || "";
        } catch {}
      }
      return tab.linkedBrowser?.currentURI?.spec || "";
    };
    const isHd = tab => HD.test(urlOf(tab)) || HD.test(tab.linkedBrowser?.userTypedValue || "");
    // чужие вкладки в группу не пускаем: перетащенная, добавленная из меню или открытая рядом сразу выходит
    const guard = e => {
      const g = e.target;
      const tab = e.detail;
      if (!g?.id?.startsWith(PREFIX) || !tab || isHd(tab)) {
        return;
      }
      win.setTimeout(() => {
        if (tab.group === g && !tab.closing && !tab.hasAttribute("pending") && !isHd(tab)) {
          gB.ungroupTab(tab);
        }
      }, 0);
    };
    win.addEventListener("TabGrouped", guard);
    onUnload.push(() => win.removeEventListener("TabGrouped", guard));
    const enabled = () => studio.readConfig().hdGroup !== false && Services.prefs.getBoolPref("browser.tabs.groups.enabled", true);
    // у Floorp вкладки разложены по рабочим пространствам: группа своя в каждом
    const space = tab => tab.getAttribute("floorpWorkspaceId") || "";
    const ours = tab => (gB.tabGroups || []).find(g => g.id?.startsWith(PREFIX) && (!space(tab) || g.tabs.some(x => space(x) === space(tab))));
    // старые закрытые копии группы не копим в «Недавно закрытых»
    const forgetClosed = () => {
      try {
        for (const g of SS.getClosedTabGroups({ sourceWindow: win }) || []) {
          if (String(g.id).startsWith(PREFIX)) {
            SS.forgetClosedTabGroup(win, g.id);
          }
        }
      } catch {}
    };
    const place = tab => {
      if (!tab || tab.pinned || tab.closing || !tab.linkedBrowser) {
        return;
      }
      const hd = HD.test(urlOf(tab));
      const inOurs = tab.group?.id?.startsWith(PREFIX);
      try {
        if (hd && !inOurs && enabled()) {
          const g = ours(tab);
          if (g) {
            g.addTabs([tab]);
          } else {
            forgetClosed();
            gB.addTabGroup([tab], { id: `${PREFIX}-${Date.now()}`, label: "Hand Design", color: "purple", insertBefore: tab });
          }
        } else if (!hd && inOurs && !tab.hasAttribute("pending")) {
          gB.ungroupTab(tab);
        }
      } catch (e) {
        log("группа вкладок", e);
      }
    };
    const listener = {
      onLocationChange(browser, webProgress) {
        if (webProgress?.isTopLevel) {
          win.setTimeout(() => place(gB.getTabForBrowser(browser)), 0);
        }
      },
    };
    gB.addTabsProgressListener(listener);
    onUnload.push(() => gB.removeTabsProgressListener(listener));
    // вкладка, восстановленная после перезапуска и ещё не загруженная, показывает значок из сессии — ставим наш
    const DOC_ICONS = [
      [/^file:\/\/\/[^?#]*\.pdf([?#]|$)/i, "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2032%2032'%3E%3Cdefs%3E%3ClinearGradient%20id='g'%20x1='0'%20y1='0'%20x2='1'%20y2='1'%3E%3Cstop%20offset='0'%20stop-color='%238b6cff'/%3E%3Cstop%20offset='1'%20stop-color='%233e8bff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width='32'%20height='32'%20rx='8'%20fill='url(%23g)'/%3E%3Cg%20fill='none'%20stroke='white'%20stroke-width='2.4'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Cpath%20d='M10%206.5h8l5%205v14H10z'/%3E%3Cpath%20d='M18%206.5v5h5M13.5%2016.5h6M13.5%2020.5h6'/%3E%3C/g%3E%3C/svg%3E"],
      [/^file:\/\/\/[^?#]*\.(md|markdown|mdown|mkd|mkdn)([?#]|$)/i, "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2032%2032'%3E%3Cdefs%3E%3ClinearGradient%20id='g'%20x1='0'%20y1='0'%20x2='1'%20y2='1'%3E%3Cstop%20offset='0'%20stop-color='%238b6cff'/%3E%3Cstop%20offset='1'%20stop-color='%233e8bff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width='32'%20height='32'%20rx='8'%20fill='url(%23g)'/%3E%3Cg%20fill='none'%20stroke='white'%20stroke-width='3'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Cpath%20d='M7.5%2022V10l5%206%205-6v12M23.5%2010v11.5M20%2018.5l3.5%203.5%203.5-3.5'/%3E%3C/g%3E%3C/svg%3E"],
    ];
    const docIcon = tab => {
      if (!tab.hasAttribute("pending")) {
        return;
      }
      const hit = DOC_ICONS.find(([re]) => re.test(urlOf(tab)));
      if (hit) {
        gB.setIcon(tab, hit[1]);
      }
    };
    const all = () => [...gB.tabs].forEach(t => {
      place(t);
      docIcon(t);
    });
    win.setTimeout(all, 1500);
    const obs = { observe: () => enabled() && all() };
    Services.prefs.addObserver("floorp.modern.studio", obs);
    onUnload.push(() => Services.prefs.removeObserver("floorp.modern.studio", obs));
  });
  safe("side panel", () => {
    // панель «Заметки и документы»: во Floorp — в его боковой панели, в Firefox — в боковой панели Firefox
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    const on = () => studio.readConfig().sidePanel !== false;
    const ADDED = "floorp.modern.panel.added";
    const FDATA = "floorp.panelSidebar.data";
    let sync;
    if (Services.prefs.getPrefType(FDATA) === Services.prefs.PREF_STRING) {
      sync = () => {
        let d;
        try {
          d = JSON.parse(Services.prefs.getStringPref(FDATA));
        } catch {
          return;
        }
        if (!Array.isArray(d?.data)) {
          return;
        }
        const has = d.data.some(x => x.id === "hd-panel");
        if (on() && !has && !Services.prefs.getBoolPref(ADDED, false)) {
          const at = d.data.findIndex(x => x.id === "default-panel-notes");
          d.data.splice(at < 0 ? d.data.length : at + 1, 0, { id: "hd-panel", url: "resource://handdesign/panel.html", width: 340, type: "web" });
          Services.prefs.setBoolPref(ADDED, true);
          Services.prefs.setStringPref(FDATA, JSON.stringify(d));
        } else if (!on() && has) {
          d.data = d.data.filter(x => x.id !== "hd-panel");
          Services.prefs.setBoolPref(ADDED, false);
          Services.prefs.setStringPref(FDATA, JSON.stringify(d));
        }
      };
    } else if (win.SidebarController?.sidebars) {
      const S = win.SidebarController;
      const ID = "viewHandDesignSidebar";
      const NAME = "handdesign";
      const ICON = "resource://hdicons/fileText.svg";
      const TOOLS = "sidebar.main.tools";
      const label = () => {
        const btn = doc.querySelector("sidebar-main")?.shadowRoot?.querySelector(`moz-button[view="${ID}"]`);
        if (btn) {
          btn.title = T("Заметки и документы");
          btn.setAttribute("aria-label", btn.title);
        }
      };
      sync = () => {
        if (!on()) {
          if (S.sidebars.has(ID)) {
            if (S.currentID === ID) S.hide();
            S.sidebars.delete(ID);
            S.toolsAndExtensions.delete(ID);
            Services.prefs.setBoolPref(ADDED, false);
            win.dispatchEvent(new win.CustomEvent("SidebarItemChanged"));
          }
          return;
        }
        const base = S.sidebars.get("viewHistorySidebar") || {};
        if (!S.sidebars.has(ID)) {
          S.sidebars.set(ID, {
            ...base, title: T("Заметки и документы"), name: NAME, url: "chrome://fmstudio/content/panel.html", iconUrl: ICON,
            menuId: null, triggerButtonId: null, keyId: null, menuL10nId: null, revampL10nId: null, contextMenuId: null,
            toolContextMenuId: null, gleanEvent: null, gleanClickEvent: null,
          });
        }
        const tools = Services.prefs.getStringPref(TOOLS, "");
        if (!Services.prefs.getBoolPref(ADDED, false)) {
          Services.prefs.setBoolPref(ADDED, true);
          if (!tools.split(",").includes(NAME)) Services.prefs.setStringPref(TOOLS, tools ? tools + "," + NAME : NAME);
        }
        if (!S.toolsAndExtensions.has(ID)) {
          S.toolsAndExtensions.set(ID, {
            commandID: ID, view: ID, name: NAME, iconUrl: ICON, l10nId: null, hidden: false, attention: false, contextMenu: null,
            disabled: !Services.prefs.getStringPref(TOOLS, "").split(",").includes(NAME),
          });
        }
        win.dispatchEvent(new win.CustomEvent("SidebarItemChanged"));
        win.setTimeout(label, 300);
      };
      win.addEventListener("SidebarItemChanged", () => win.setTimeout(label, 100));
    }
    // кнопка панели на панели инструментов (Studio → Боковая панель)
    const BTN = "fm-panel-button";
    const CUI = win.CustomizableUI;
    const toggle = w => {
      const d = w.document;
      const floorpBtn = d.querySelector("#panel-sidebar-select-box #hd-panel");
      if (floorpBtn) floorpBtn.click();
      else w.SidebarController?.toggle("viewHandDesignSidebar");
    };
    if (CUI.getWidget(BTN)?.provider !== CUI.PROVIDER_API) {
      try {
        CUI.createWidget({ id: BTN, type: "button", label: T("Заметки и документы"), tooltiptext: T("Заметки и документы"), onCommand: e => toggle(e.target.ownerDocument.defaultView) });
      } catch (e) {}
    }
    const placeBtn = () => {
      const cfg = studio.readConfig();
      const want = cfg.sidePanel !== false && cfg.sidePanelButton === true;
      const placed = !!CUI.getPlacementOfWidget(BTN);
      if (want && !placed) CUI.addWidgetToArea(BTN, CUI.AREA_NAVBAR);
      else if (!want && placed) CUI.removeWidgetFromArea(BTN);
    };
    const prevSync = sync;
    sync = () => {
      prevSync?.();
      placeBtn();
    };
    if (sync) {
      sync();
      const obs = { observe: sync };
      Services.prefs.addObserver("floorp.modern.studio", obs);
      onUnload.push(() => Services.prefs.removeObserver("floorp.modern.studio", obs));
    }
  });
  safe("icons", () => {
    ChromeUtils.importESModule("resource://pdftweaks/FloorpModernIcons.sys.mjs").init();
  });
  safe("studio", () => {
    /* ------- Hand Design Studio: тонкая настройка дизайна -------
       Кнопка «Дизайн» на панели, пункт в меню ☰ и Alt+Shift+S. */
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    studio.init();
    // проверяем, что стили Studio дошли до этого окна; если нет — подключаем их прямо к окну
    let windowSheet = "";
    const verify = () => {
      win.setTimeout(() => {
        try {
          const wu = win.windowUtils;
          if (windowSheet) {
            try {
              wu.removeSheetUsingURIString(windowSheet, wu.USER_SHEET);
            } catch (e) {}
            windowSheet = "";
          }
          if (!studio.hasConfig()) {
            return;
          }
          const ok = win.getComputedStyle(doc.documentElement).getPropertyValue("--fm-studio-ok").trim() === "1";
          if (!ok) {
            const spec = studio.currentSheet();
            if (spec) {
              wu.loadSheetUsingURIString(spec, wu.USER_SHEET);
              windowSheet = spec;
              const ok2 = win.getComputedStyle(doc.documentElement).getPropertyValue("--fm-studio-ok").trim() === "1";
              log("studio: стили подключены к окну напрямую, " + (ok2 ? "работает" : "НЕ работает"));
            }
          }
        } catch (e) {
          log("studio: проверка стилей", e);
        }
      }, 250);
    };
    const studioObs = { observe: verify };
    Services.prefs.addObserver("floorp.modern.studio", studioObs);
    onUnload.push(() => Services.prefs.removeObserver("floorp.modern.studio", studioObs));
    verify();
    // адрес chrome://fmstudio/ для страницы настроек (страница браузера с полными правами)
    try {
      Cc["@mozilla.org/chrome/chrome-registry;1"].getService(Ci.nsIChromeRegistry)
        .convertChromeURL(Services.io.newURI("chrome://fmstudio/content/studio.html"));
    } catch (e) {
      try {
        const manifest = Services.dirsvc.get("UChrm", Ci.nsIFile);
        manifest.append("pdf-tweaks");
        manifest.append("chrome.manifest");
        Components.manager.QueryInterface(Ci.nsIComponentRegistrar).autoRegister(manifest);
      } catch (e2) {
        log("studio: chrome:// не зарегистрирован: " + e2, e2);
      }
    }
    // второй актор: заходит и на страницы браузера (новая вкладка Floorp — chrome://noraneko-newtab)
    try {
      ChromeUtils.registerWindowActor("FloorpModernNT", {
        parent: { esModuleURI: "resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs" },
        child: {
          esModuleURI: "resource://pdftweaks/FloorpPdfTweaksChild.sys.mjs",
          events: { DOMContentLoaded: {} },
        },
        includeChrome: true,
        allFrames: true,
      });
    } catch (e) {
      // уже зарегистрирован другим окном
      if (!String(e).includes("NotSupportedError") && !String(e).includes("already")) {
        log("newtab actor", e);
      }
    }
    const open = w => {
      try {
        const how = ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs").openStudio(w);
        log("studio: вкладка настроек — " + how);
      } catch (e) {
        log("studio open: ОШИБКА", e);
        try {
          const t = w.gBrowser.addTrustedTab("resource://handdesign/studio.html", {
            triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
          });
          w.gBrowser.selectedTab = t;
        } catch (e2) {
          log("studio open (запасной путь): ОШИБКА", e2);
          w.FloorpModernToast?.(T("Не получилось открыть настройки: ") + e2, "warn");
        }
      }
    };
    let lastOpen = 0;
    const openOnce = w => {
      if (Date.now() - lastOpen < 600) {
        return;
      }
      lastOpen = Date.now();
      log("studio: открываю настройки");
      open(w);
    };

    /* ---------- темы: смена прямо в браузере ---------- */
    let themes = null;
    try {
      themes = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernThemes.sys.mjs");
      themes.init();
      const syncAttr = () => doc.documentElement.setAttribute("fm-theme", themes.current());
      syncAttr();
      const tObs = { observe: syncAttr };
      Services.prefs.addObserver("floorp.modern.theme", tObs);
      onUnload.push(() => Services.prefs.removeObserver("floorp.modern.theme", tObs));
      log("темы: текущая " + themes.current());
    } catch (e) {
      log("темы: ОШИБКА", e);
    }

    /* ---------- скрыть вкладки целиком (Alt+Shift+T) ---------- */
    const LAST_HIDE = "floorp.modern.tabs.lastHide";
    win.FloorpModernToggleTabs = () => {
      const cfg = studio.readConfig();
      if (cfg.tabsHide) {
        try {
          Services.prefs.setStringPref(LAST_HIDE, cfg.tabsHide);
        } catch (e) {}
        delete cfg.tabsHide;
        toast(T("Вкладки снова видны"), "info");
      } else {
        let mode = "edge";
        try {
          mode = Services.prefs.getStringPref(LAST_HIDE, "edge") === "always" ? "always" : "edge";
        } catch (e) {}
        cfg.tabsHide = mode;
        toast(mode === "edge" ? T("Вкладки спрятаны — подведите мышь к краю окна") : T("Вкладки спрятаны (Alt+Shift+T — вернуть)"), "info");
      }
      studio.save(cfg);
      return !!cfg.tabsHide;
    };
    win.addEventListener("keydown", e => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyT") {
        e.preventDefault();
        e.stopPropagation();
        win.FloorpModernToggleTabs();
      }
    }, true);
    // при переключении вкладок с клавиатуры, пока они спрятаны, — коротко показываем список
    let peekTimer = 0;
    const peek = () => {
      if (!studio.readConfig().tabsHide) {
        return;
      }
      doc.documentElement.setAttribute("fm-tabs-peek", "true");
      win.clearTimeout(peekTimer);
      peekTimer = win.setTimeout(() => doc.documentElement.removeAttribute("fm-tabs-peek"), 1400);
    };
    win.addEventListener("keydown", e => {
      if (e.ctrlKey && (e.key === "Tab" || e.key === "PageDown" || e.key === "PageUp")) {
        // Ctrl+Tab с окном превью — показываем только окно, без выезжающих вкладок (иначе всё накладывается)
        let previews = false;
        try {
          previews = e.key === "Tab" && Services.prefs.getBoolPref("browser.ctrlTab.sortByRecentlyUsed", false);
        } catch (err) {}
        if (!previews) {
          win.setTimeout(peek, 0);
        }
      }
    }, true);

    /* ---------- проверка обновлений (при запуске браузера) ---------- */
    let update = null;
    try {
      update = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernUpdate.sys.mjs");
    } catch (e) {
      log("обновления: модуль", e);
    }
    // красная точка на кнопке «Дизайн», пока есть непросмотренное обновление
    function markUpdate() {
      const k = update?.known();
      const on = !!k && !update.skipped(k.version);
      doc.getElementById("fm-studio-button")?.toggleAttribute("fm-update", on);
    }
    if (update) {
      win.setTimeout(() => {
        update.check(win).then(r => {
          if (r.error) {
            log("обновления: " + r.error);
          }
          markUpdate();
          if (r.newer && !r.cached && !update.skipped(r.latest.version)) {
            toast(T("Доступна Hand Design {0} — нажмите кнопку «Дизайн»", r.latest.version), "info");
            log("обновления: доступна " + r.latest.version + " (" + r.latest.source + ")");
          }
        });
      }, 8000);
    }

    /* ---------- быстрая панель по кнопке «Дизайн» ---------- */
    const QP_CSS = `
      #fm-quick-panel { --arrowpanel-padding: 0; }
      #fm-quick-panel .fm-qp { display: flex; flex-direction: column; gap: 12px; width: 344px; padding: 14px; box-sizing: border-box;
        font: menu; font-size: 13px; color: var(--fm-ink, var(--arrowpanel-color, CanvasText)); }
      #fm-quick-panel .fm-qp-head { display: flex; align-items: center; gap: 8px; }
      #fm-quick-panel .fm-qp-title { font-weight: 700; font-size: 15px; flex: 1; }
      #fm-quick-panel .fm-qp-cap { font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; opacity: .6; margin: 2px 2px -4px; }
      #fm-quick-panel .fm-qp-grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; justify-items: center; }
      #fm-quick-panel .fm-qp-dotth { all: unset; width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
        box-shadow: inset 0 0 0 1px rgb(128 128 128 / .45); transition: scale calc(.3s * var(--fm-k, 1)) var(--fm-spring, ease); }
      #fm-quick-panel .fm-qp-dotth:hover { scale: 1.18; }
      #fm-quick-panel .fm-qp-dotth[on] { box-shadow: 0 0 0 2px var(--fm-menu, Canvas), 0 0 0 4px var(--fm-accent, AccentColor); }
      #fm-quick-panel .fm-qp-capname { opacity: .9; text-transform: none; letter-spacing: 0; font-weight: 700; }
      #fm-quick-panel .fm-qp-theme { all: unset; display: flex; flex-direction: column; gap: 5px; padding: 5px; border-radius: 12px; cursor: pointer;
        border: 1.5px solid transparent; transition: scale calc(.3s * var(--fm-k, 1)) var(--fm-spring, ease), background-color .2s, border-color .2s; }
      #fm-quick-panel .fm-qp-theme:hover { background: var(--fm-hover, rgb(128 128 128 / .12)); scale: 1.04; }
      #fm-quick-panel .fm-qp-theme:active { scale: .95; }
      #fm-quick-panel .fm-qp-theme[on] { border-color: var(--fm-accent, AccentColor); background: var(--fm-soft, rgb(128 128 128 / .12)); }
      #fm-quick-panel .fm-qp-pv { position: relative; height: 42px; border-radius: 8px; overflow: hidden; background: var(--a);
        box-shadow: inset 0 0 0 1px rgb(128 128 128 / .25); }
      #fm-quick-panel .fm-qp-pv > span { position: absolute; display: block; }
      #fm-quick-panel .fm-qp-pv > span:nth-child(1) { inset: 5px 5px auto 5px; height: 8px; border-radius: 4px; background: var(--b); }
      #fm-quick-panel .fm-qp-pv > span:nth-child(2) { inset: 17px 5px 5px 5px; border-radius: 5px; background: var(--b); opacity: .7; }
      #fm-quick-panel .fm-qp-pv > span:nth-child(3) { left: 10px; bottom: 9px; width: 22px; height: 6px; border-radius: 3px; background: var(--c); }
      #fm-quick-panel .fm-qp-name { font-size: 11.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-inline: 2px; }
      #fm-quick-panel .fm-qp-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 12px;
        background: var(--fm-hover, rgb(128 128 128 / .1)); cursor: pointer; }
      #fm-quick-panel .fm-qp-row > span:first-child { flex: 1; font-weight: 600; }
      #fm-quick-panel .fm-qp-sw { width: 38px; height: 22px; border-radius: 11px; background: rgb(128 128 128 / .45); position: relative; transition: background-color .2s; }
      #fm-quick-panel .fm-qp-sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 8px; background: #fff;
        transition: translate calc(.3s * var(--fm-k, 1)) var(--fm-spring, ease); }
      #fm-quick-panel .fm-qp-sw[on] { background: var(--fm-accent, AccentColor); }
      #fm-quick-panel .fm-qp-sw[on]::after { translate: 16px 0; }
      #fm-quick-panel .fm-qp-seg { display: flex; gap: 4px; padding: 3px; border-radius: 12px; background: var(--fm-hover, rgb(128 128 128 / .1)); }
      #fm-quick-panel .fm-qp-seg > button { all: unset; flex: 1; text-align: center; padding: 6px 0; border-radius: 9px; cursor: pointer; font-weight: 600; }
      #fm-quick-panel .fm-qp-seg > button[on] { background: var(--fm-accent, AccentColor); color: var(--fm-on-accent, #fff); }
      #fm-quick-panel .fm-qp-dots { display: flex; gap: 8px; flex-wrap: wrap; padding-inline: 2px; }
      #fm-quick-panel .fm-qp-dot { all: unset; width: 24px; height: 24px; border-radius: 12px; cursor: pointer; background: var(--c);
        box-shadow: inset 0 0 0 1px rgb(128 128 128 / .35); transition: scale calc(.3s * var(--fm-k, 1)) var(--fm-spring, ease); }
      #fm-quick-panel .fm-qp-dot:hover { scale: 1.15; }
      #fm-quick-panel .fm-qp-dot[on] { box-shadow: 0 0 0 2px var(--fm-menu, Canvas), 0 0 0 4px var(--c); }
      #fm-quick-panel .fm-qp-dot.auto { background: conic-gradient(#ff5c5c, #ffd25c, #5cff8a, #5cc8ff, #a35cff, #ff5c5c); }
      #fm-quick-panel .fm-qp-more { all: unset; text-align: center; padding: 10px; border-radius: 12px; cursor: pointer; font-weight: 700;
        background: var(--fm-accent, AccentColor); color: var(--fm-on-accent, #fff); transition: scale calc(.3s * var(--fm-k, 1)) var(--fm-spring, ease); }
      #fm-quick-panel .fm-qp-more:hover { scale: 1.02; }
      #fm-quick-panel .fm-qp-upd { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 14px;
        background: var(--fm-soft, rgb(128 128 128 / .15)); border: 1px solid var(--fm-accent, AccentColor); }
      #fm-quick-panel .fm-qp-upd[hidden] { display: none; }
      #fm-quick-panel .fm-qp-upd b { font-size: 13.5px; }
      #fm-quick-panel .fm-qp-upd-btns { display: flex; gap: 6px; }
      #fm-quick-panel .fm-qp-upd-btns > button { all: unset; flex: 1; text-align: center; padding: 7px 0; border-radius: 10px; cursor: pointer; font-weight: 600;
        background: var(--fm-hover, rgb(128 128 128 / .15)); }
      #fm-quick-panel .fm-qp-upd-btns > button:first-child { background: var(--fm-accent, AccentColor); color: var(--fm-on-accent, #fff); }
      #fm-quick-panel .fm-qp-foot { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; opacity: .65; padding: 0 2px; }
      #fm-quick-panel .fm-qp-links { display: flex; gap: 10px; }
      #fm-quick-panel .fm-qp-links > button { all: unset; cursor: pointer; text-decoration: underline; }
      #fm-quick-panel .fm-qp-links > button:hover { opacity: 1; color: var(--fm-accent, AccentColor); }
      #fm-studio-button[fm-update] .toolbarbutton-icon {
        background-image: radial-gradient(circle at 82% 18%, #ff4d5e 3.2px, transparent 3.8px) !important; }
      #fm-quick-panel .fm-qp-more:active { scale: .97; }
    `;
    try {
      win.windowUtils.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(QP_CSS), win.windowUtils.AUTHOR_SHEET);
    } catch (e) {
      log("быстрая панель: стили", e);
    }
    const ACCENTS = ["#3E91FF", "#8E6BFF", "#FF5C8A", "#FF7A45", "#FFB020", "#2FBF71", "#14B8C4", "#9AA0A6"];
    let panel = null;
    let fill = null;
    const buildPanel = () => {
      panel = doc.createXULElement("panel");
      panel.id = "fm-quick-panel";
      panel.setAttribute("type", "arrow");
      panel.setAttribute("role", "dialog");
      panel.setAttribute("noautofocus", "true");
      const box = el("div", "fm-qp");
      panel.append(box);
      (doc.getElementById("mainPopupSet") || doc.documentElement).append(panel);

      const head = el("div", "fm-qp-head");
      const title = el("div", "fm-qp-title");
      title.textContent = "Hand Design";
      head.append(title);
      box.append(head);
      // карточка «есть обновление»
      const upd = el("div", "fm-qp-upd");
      const updText = el("b");
      const updBtns = el("div", "fm-qp-upd-btns");
      const updGet = el("button");
      updGet.textContent = T("Скачать");
      const updNotes = el("button");
      updNotes.textContent = T("Что нового");
      const updLater = el("button");
      updLater.textContent = T("Позже");
      updBtns.append(updGet, updNotes, updLater);
      upd.append(updText, updBtns);
      upd.hidden = true;
      box.append(upd);
      const openLink = url => {
        panel.hidePopup();
        try {
          win.openWebLinkIn(url, "tab");
        } catch (e) {
          win.gBrowser.selectedTab = win.gBrowser.addTrustedTab(url, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
        }
      };
      updGet.addEventListener("click", async () => {
        if (!update?.known()) {
          return;
        }
        panel.hidePopup();
        toast(T("Скачиваю Hand Design и проверяю подпись…"), "info");
        const d = await update.download(win);
        toast(d.ok ? T("Hand Design {0} скачан и проверен — файл в «Загрузках»", d.version) : T("Обновление не скачано: ") + T(String(d.error)), d.ok ? "info" : "error");
      });
      updNotes.addEventListener("click", () => update && update.known() && openLink(update.known().notes));
      updLater.addEventListener("click", () => {
        const k = update?.known();
        if (k) {
          update.skip(k.version);
        }
        markUpdate();
        upd.hidden = true;
      });

      const cap = text => {
        const c = el("div", "fm-qp-cap");
        c.textContent = text;
        box.append(c);
      };
      // темы: компактная сетка кружков, название — в подписи и подсказке
      const tcap = el("div", "fm-qp-cap");
      tcap.textContent = T("Тема · ");
      const tname = el("span", "fm-qp-capname");
      tcap.append(tname);
      box.append(tcap);
      const grid = el("div", "fm-qp-grid");
      box.append(grid);
      const nameOf = id => (themes ? themes.THEMES.find(t => t[0] === id)?.[1] : "") || "";
      for (const [id, name, sw] of (themes ? themes.THEMES : [])) {
        const b = el("button", "fm-qp-dotth");
        b.dataset.id = id;
        b.title = name;
        b.style.background = `conic-gradient(from 200deg, ${sw[2]} 0 25%, ${sw[1]} 0 62%, ${sw[0]} 0)`;
        b.addEventListener("mouseenter", () => (tname.textContent = name));
        b.addEventListener("mouseleave", () => (tname.textContent = nameOf(themes.current())));
        b.addEventListener("click", () => {
          for (const x of grid.children) x.toggleAttribute("on", x === b);
          tname.textContent = name;
          themes.setTheme(id).then(ok => {
            log("темы: выбрана " + id + (ok ? "" : " (файлы не обновлены: " + themes.lastErrors().join("; ") + ")"));
            toast(T("Тема: ") + name, "info");
          }, e => {
            log("темы: ОШИБКА", e);
            toast(T("Не получилось сменить тему"), "warn");
          });
        });
        grid.append(b);
      }
      // без скруглений
      const sq = el("div", "fm-qp-row");
      const sqLabel = el("span");
      sqLabel.textContent = T("Без скруглений (совсем)");
      const sqSw = el("span", "fm-qp-sw");
      sq.append(sqLabel, sqSw);
      sq.addEventListener("click", () => {
        const cfg = studio.readConfig();
        if (cfg.square) {
          delete cfg.square;
        } else {
          cfg.square = true;
        }
        studio.save(cfg);
        sqSw.toggleAttribute("on", !!cfg.square);
        thSw.toggleAttribute("on", !!cfg.tabsHide);
        const k = update?.known();
        upd.hidden = !k || update.skipped(k.version);
        if (k) {
          updText.textContent = T("Доступна версия {0} (у вас {1})", k.version, update.APP_VERSION);
        }
        verText.textContent = "Hand Design " + (update ? update.APP_VERSION : "");
        toast(cfg.square ? T("Скругления убраны") : T("Скругления как в теме"), "info");
      });
      box.append(sq);
      // скрыть вкладки целиком
      const th = el("div", "fm-qp-row");
      const thLabel = el("span");
      thLabel.textContent = T("Скрыть вкладки");
      const thSw = el("span", "fm-qp-sw");
      th.append(thLabel, thSw);
      th.addEventListener("click", () => {
        const on = win.FloorpModernToggleTabs?.();
        thSw.toggleAttribute("on", !!on);
      });
      box.append(th);
      // светлая / тёмная
      cap(T("Оформление"));
      const seg = el("div", "fm-qp-seg");
      for (const [v, label] of [[2, T("Авто")], [1, T("Светлое")], [0, T("Тёмное")]]) {
        const b = el("button");
        b.textContent = label;
        b.dataset.v = String(v);
        b.addEventListener("click", () => {
          Services.prefs.setIntPref("browser.theme.toolbar-theme", v);
          Services.prefs.setIntPref("browser.theme.content-theme", v);
          for (const x of seg.children) x.toggleAttribute("on", x === b);
        });
        seg.append(b);
      }
      box.append(seg);
      // акцент
      cap(T("Акцент"));
      const dots = el("div", "fm-qp-dots");
      const auto = el("button", "fm-qp-dot auto");
      auto.title = T("Как в теме / Windows");
      auto.dataset.c = "";
      dots.append(auto);
      for (const c of ACCENTS) {
        const d = el("button", "fm-qp-dot");
        d.style.setProperty("--c", c);
        d.dataset.c = c;
        d.title = c;
        dots.append(d);
      }
      dots.addEventListener("click", e => {
        const d = e.target.closest?.(".fm-qp-dot");
        if (!d) {
          return;
        }
        const cfg = studio.readConfig();
        if (d.dataset.c) {
          cfg.accent = d.dataset.c;
        } else {
          delete cfg.accent;
        }
        studio.save(cfg);
        for (const x of dots.children) x.toggleAttribute("on", x === d);
      });
      box.append(dots);
      // все настройки
      const more = el("button", "fm-qp-more");
      more.textContent = T("Все настройки дизайна…");
      more.addEventListener("click", () => {
        panel.hidePopup();
        openOnce(win);
      });
      box.append(more);
      const docs = el("button", "fm-qp-more");
      docs.textContent = T("Документы");
      docs.addEventListener("click", () => {
        panel.hidePopup();
        ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs").openDocs(win);
      });
      box.append(docs);
      // версия и ручная проверка обновлений
      const foot = el("div", "fm-qp-foot");
      const verText = el("span");
      const checkBtn = el("button");
      checkBtn.textContent = T("Проверить обновления");
      // ссылка на GitHub проекта
      const ghBtn = el("button");
      ghBtn.textContent = "GitHub";
      ghBtn.title = T("Открыть страницу Hand Design на GitHub");
      ghBtn.addEventListener("click", () => openLink(update ? update.PAGE : "https://github.com/WiWaSu/Hand-Design---browsers-redesign-"));
      const links = el("span", "fm-qp-links");
      links.append(ghBtn, checkBtn);
      foot.append(verText, links);
      box.append(foot);
      checkBtn.addEventListener("click", () => {
        if (!update) {
          return;
        }
        checkBtn.textContent = T("Проверяю…");
        update.check(win, { force: true }).then(r => {
          checkBtn.textContent = T("Проверить обновления");
          if (r.error) {
            toast(T("Не получилось проверить обновления: ") + T(String(r.error)), "warn");
          } else if (r.newer) {
            Services.prefs.setStringPref("floorp.modern.update.skip", "");
            toast(T("Доступна версия ") + r.latest.version, "info");
          } else {
            toast(T("У вас последняя версия — ") + update.APP_VERSION, "info");
          }
          markUpdate();
          fill();
        });
      });

      fill = () => {
        const cur = themes ? themes.current() : "";
        for (const x of grid.children) x.toggleAttribute("on", x.dataset.id === cur);
        tname.textContent = nameOf(cur);
        const cfg = studio.readConfig();
        sqSw.toggleAttribute("on", !!cfg.square);
        thSw.toggleAttribute("on", !!cfg.tabsHide);
        let mode = 2;
        try {
          mode = Services.prefs.getIntPref("browser.theme.toolbar-theme", 2);
        } catch (e) {}
        for (const x of seg.children) x.toggleAttribute("on", x.dataset.v === String(mode));
        for (const x of dots.children) x.toggleAttribute("on", (x.dataset.c || "") === (cfg.accent || ""));
      };
      panel.addEventListener("popupshowing", () => fill());
      panel.addEventListener("popuphidden", () => (lastHidden = Date.now()));
    };
    let lastToggle = 0;
    let lastHidden = 0;
    const togglePanel = node => {
      // нажатие на кнопку при открытой панели: панель уже закрылась от этого же нажатия
      if (Date.now() - lastToggle < 400 || Date.now() - lastHidden < 300) {
        return;
      }
      lastToggle = Date.now();
      try {
        if (!panel) {
          buildPanel();
        }
        if (panel.state === "open" || panel.state === "showing") {
          panel.hidePopup();
          return;
        }
        let anchor = node && node.isConnected && node.getBoundingClientRect().width ? node : null;
        anchor = anchor?.querySelector?.(".toolbarbutton-icon") || anchor || doc.getElementById("PanelUI-menu-button");
        panel.openPopup(anchor, "bottomright topright", 0, 0, false, false);
        log("быстрая панель: открыта");
      } catch (e) {
        log("быстрая панель: ОШИБКА — открываю вкладку настроек", e);
        openOnce(win);
      }
    };

    const CustomizableUI = win.CustomizableUI;
    const WIDGET = "fm-studio-button";
    const hook = node => {
      if (!node || node._fmHooked) {
        return;
      }
      node._fmHooked = true;
      node.addEventListener("click", e => {
        if (e.button === 0) {
          e.stopPropagation();
          e.preventDefault();
          node.ownerDocument.defaultView.FloorpModernQuickPanel?.(node);
        }
      });
      node.addEventListener("command", e => {
        e.stopPropagation();
        node.ownerDocument.defaultView.FloorpModernQuickPanel?.(node);
      });
    };
    win.FloorpModernQuickPanel = togglePanel;
    if (CustomizableUI.getWidget(WIDGET)?.provider !== CustomizableUI.PROVIDER_API) {
      try {
        CustomizableUI.createWidget({
          id: WIDGET,
          type: "button",
          defaultArea: CustomizableUI.AREA_NAVBAR,
          label: T("Дизайн"),
          tooltiptext: T("Hand Design — тема, скругления, акцент (Alt+Shift+S — все настройки)"),
          onCreated(node) {
            hook(node);
          },
        });
      } catch (e) {}
    }
    hook(doc.getElementById(WIDGET));
    // пункт в главном меню ☰ (меню создаётся при первом открытии)
    const addMenuItem = () => {
      const anchor = doc.getElementById("appMenu-settings-button");
      if (!anchor || doc.getElementById("appMenu-fm-studio")) {
        return;
      }
      const item = doc.createXULElement("toolbarbutton");
      item.id = "appMenu-fm-studio";
      item.className = "subviewbutton";
      item.setAttribute("label", T("Дизайн (Hand Design)"));
      item.addEventListener("command", () => {
        win.PanelUI?.hide();
        openOnce(win);
      });
      anchor.before(item);
    };
    addMenuItem();
    doc.getElementById("appMenu-popup")?.addEventListener("popupshowing", addMenuItem);
    win.addEventListener("keydown", e => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyS") {
        e.preventDefault();
        e.stopPropagation();
        openOnce(win);
      }
    }, true);
  });
  safe("csv", () => {
    // .csv и .tsv Firefox скачивает — открываем их редактором таблиц
    const W = Ci.nsIWebProgressListener;
    win.gBrowser.addTabsProgressListener({
      onStateChange(browser, webProgress, request, flags) {
        if (!webProgress?.isTopLevel || !(flags & W.STATE_START) || !(flags & W.STATE_IS_DOCUMENT)) {
          return;
        }
        let uri = null;
        try {
          uri = request.QueryInterface(Ci.nsIChannel).URI;
        } catch (e) {
          return;
        }
        if (!uri?.schemeIs("file") || !/\.(csv|tsv)$/i.test(uri.filePath)) {
          return;
        }
        try {
          if (JSON.parse(Services.prefs.getStringPref("floorp.modern.studio", "{}")).csvEditor === false) {
            return;
          }
          const path = uri.QueryInterface(Ci.nsIFileURL).file.path;
          ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs").openCsv(browser, path);
        } catch (e) {
          log("csv", e);
        }
      },
    });
  });
  safe("image editor", () => {
    const parent = () => ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs");
    const W = Ci.nsIWebProgressListener;
    win.gBrowser.addTabsProgressListener({
      onStateChange(browser, webProgress, request, flags) {
        if (!webProgress?.isTopLevel || !(flags & W.STATE_START) || !(flags & W.STATE_IS_DOCUMENT)) {
          return;
        }
        let uri = null;
        try {
          uri = request.QueryInterface(Ci.nsIChannel).URI;
        } catch (e) {
          return;
        }
        if (!uri?.schemeIs("file") || !/\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(uri.filePath)) {
          return;
        }
        try {
          if (parent().imageEditorEnabled()) {
            parent().openImage(browser, uri.QueryInterface(Ci.nsIFileURL).file.path);
          }
        } catch (e) {
          log("image editor", e);
        }
      },
    });
    const menu = doc.getElementById("contentAreaContextMenu");
    if (!menu) {
      return;
    }
    const item = doc.createXULElement("menuitem");
    item.id = "fm-context-editimage";
    item.setAttribute("label", T("Редактировать картинку"));
    item.hidden = true;
    item.addEventListener("command", () => {
      const url = win.gContextMenu?.mediaURL;
      if (url) {
        parent().openImageUrl(win, url);
      }
    });
    (doc.getElementById("context-copyimage-contents") || doc.getElementById("context-saveimage"))?.after(item);
    menu.addEventListener("popupshowing", e => {
      if (e.target === menu) {
        const cm = win.gContextMenu;
        item.hidden = !(cm?.onImage && !cm.onCanvas && parent().imageEditorEnabled());
      }
    });
  });
  safe("notes", () => {
    const parent = () => ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs");
    if (!parent().notesEnabled()) {
      return;
    }
    const open = () => parent().openNotes(win);
    const CustomizableUI = win.CustomizableUI;
    const WIDGET = "fm-notes-button";
    if (CustomizableUI.getWidget(WIDGET)?.provider !== CustomizableUI.PROVIDER_API) {
      try {
        CustomizableUI.createWidget({
          id: WIDGET,
          type: "button",
          label: T("Заметки"),
          tooltiptext: T("Заметки") + " (Alt+Shift+N)",
          onCommand: e => parent().openNotes(e.target.ownerDocument.defaultView),
        });
      } catch (e) {}
    }
    const addMenuItem = () => {
      const anchor = doc.getElementById("appMenu-settings-button");
      if (!anchor || doc.getElementById("appMenu-fm-notes")) {
        return;
      }
      const item = doc.createXULElement("toolbarbutton");
      item.id = "appMenu-fm-notes";
      item.className = "subviewbutton";
      item.setAttribute("label", T("Заметки"));
      item.setAttribute("shortcut", "Alt+Shift+N");
      item.addEventListener("command", () => {
        win.PanelUI?.hide();
        open();
      });
      anchor.before(item);
    };
    addMenuItem();
    doc.getElementById("appMenu-popup")?.addEventListener("popupshowing", addMenuItem);
    win.addEventListener("keydown", e => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyN") {
        e.preventDefault();
        e.stopPropagation();
        open();
      }
    }, true);
  });
  safe("now bar", () => {
    /* ------------- «Now Bar»: что играет в другой вкладке ------------- */
    const gB = win.gBrowser;
    if (!gB) {
      return;
    }
    // плашку можно выключить в установщике (Настройка → Плеер Now Bar)
    try {
      if (!Services.prefs.getBoolPref("floorp.modern.nowbar", true)) {
        return;
      }
    } catch (e) {}
    const bar = el("div", "fm-nowbar");
    const eq = el("div", "fm-nowbar-eq");
    eq.append(el("span"), el("span"), el("span"));
    // обложка трека поверх эквалайзера (если сайт её даёт)
    const art = el("img", "fm-nowbar-art");
    art.alt = "";
    art.addEventListener("error", () => art.removeAttribute("src"));
    eq.append(art);
    // тонкая полоска прогресса по низу плашки
    const progress = el("div", "fm-nowbar-progress");
    const progressFill = el("div", "fm-nowbar-progress-fill");
    progress.append(progressFill);
    const title = el("div", "fm-nowbar-title");
    const prev = el("div", "fm-nowbar-btn fm-nowbar-prev");
    const play = el("div", "fm-nowbar-btn fm-nowbar-play");
    const next = el("div", "fm-nowbar-btn fm-nowbar-next");
    const mute = el("div", "fm-nowbar-btn fm-nowbar-mute");
    const close = el("div", "fm-nowbar-btn fm-nowbar-close");
    prev.title = T("Назад");
    next.title = T("Вперёд");
    play.title = T("Пауза / продолжить");
    mute.title = T("Звук вкладки");
    close.title = T("Скрыть");
    bar.append(eq, title, prev, play, next, mute, close, progress);
    host.after(bar);

    let current = null;      // вкладка, которую показывает плашка
    let pausedByUs = false;  // мы поставили на паузу — плашку не прячем
    const dismissed = new WeakSet();

    const controller = tab => {
      try {
        return tab.linkedBrowser.browsingContext.mediaController;
      } catch (e) {
        return null;
      }
    };
    // во вкладке идёт звонок (микрофон / камера) — это работа для плашки звонка
    const inCall = tab => {
      const w = tab._sharingState?.webRTC;
      return !!(w && (w.microphone || w.camera)) || /camera|microphone/.test(tab.getAttribute("sharing") || "");
    };
    // значок звука у вкладки гаснет с задержкой ~3 с; «уже тихо» видно по soundplaying-scheduledremoval
    const audible = tab => tab.hasAttribute("soundplaying") && !tab.hasAttribute("soundplaying-scheduledremoval");
    // видео вынесено в маленькое окно — у него свои кнопки, плашка не нужна
    const skip = tab => inCall(tab) || tab.hasAttribute("pictureinpicture");
    const pick = () => {
      if (current && current.isConnected && !skip(current) && (current.hasAttribute("soundplaying") || pausedByUs)) {
        return current;
      }
      pausedByUs = false;
      mutedByUs = false;
      return [...gB.tabs].reverse().find(t => t.hasAttribute("soundplaying") && !dismissed.has(t) && !skip(t)) || null;
    };
    // появилась / пропала плашка звонка — перерисовать плеер
    try {
      const callObs = new win.MutationObserver(() => win.setTimeout(() => render(), 0));
      callObs.observe(doc.documentElement, { attributes: true, attributeFilter: ["fm-callbar"] });
      onUnload.push(() => callObs.disconnect());
    } catch (e) {}
    const render = () => {
      current = pick();
      // пока сверху плашка звонка — плеер прячем, чтобы не мешал
      const callShown = doc.documentElement.hasAttribute("fm-callbar");
      const show = !!current && current !== gB.selectedTab && !dismissed.has(current) && !callShown;
      bar.classList.toggle("fm-in", show);
      doc.documentElement.toggleAttribute("fm-nowbar", show);
      if (!current) {
        delete bar.dataset.seen;
        if (bar._shown) {
          bar._shown = false;
          pollTitle(false);
        }
        return;
      }
      if (!title.textContent || bar.dataset.tab !== String(current.linkedPanel)) {
        title.textContent = current.label || T("Музыка");
        bar.dataset.tab = String(current.linkedPanel);
      }
      bar.toggleAttribute("data-paused", pausedByUs);
      bar.toggleAttribute("data-muted", current.hasAttribute("muted"));
      if (show !== bar._shown) {
        bar._shown = show;
        if (show) {
          bar.classList.toggle("fm-mini", bar.dataset.seen === bar.dataset.tab);
          bar.dataset.seen = bar.dataset.tab;
        }
        pollTitle(show);
      }
      if (show) {
        placeSaved();
      }
    };

    /* ---- перетаскивание плашки; место запоминается ---- */
    const POS_PREF = "floorp.modern.nowbar.pos";
    const area = () => (doc.getElementById("browser") || doc.documentElement).getBoundingClientRect();
    const placeAt = (x, y) => {
      const a = area();
      const maxX = Math.max(8, a.width - bar.offsetWidth - 8);
      const maxY = Math.max(8, a.height - bar.offsetHeight - 8);
      bar.style.left = a.left + Math.min(maxX, Math.max(8, x)) + "px";
      bar.style.top = a.top + Math.min(maxY, Math.max(8, y)) + "px";
      bar.style.bottom = "auto";
      bar.setAttribute("data-moved", "true");
    };
    function placeSaved() {
      let saved = "";
      try {
        saved = Services.prefs.getStringPref(POS_PREF, "");
      } catch (e) {}
      const m = /^([\d.]+),([\d.]+)$/.exec(saved);
      if (!m) {
        return;
      }
      const a = area();
      placeAt(+m[1] * a.width, +m[2] * a.height);
    }
    let drag = null;
    bar.addEventListener("pointerdown", e => {
      if (e.button !== 0 || e.target.closest(".fm-nowbar-btn")) {
        return;
      }
      const r = bar.getBoundingClientRect();
      const pr = area();
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left + pr.left, dy: e.clientY - r.top + pr.top, moved: false };
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) {
        return;
      }
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) {
        return;
      }
      drag.moved = true;
      bar.classList.add("fm-dragging");
      placeAt(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    const endDrag = e => {
      if (!drag || e.pointerId !== drag.id) {
        return;
      }
      if (drag.moved) {
        const a = area();
        const x = (parseFloat(bar.style.left) - a.left) / a.width;
        const y = (parseFloat(bar.style.top) - a.top) / a.height;
        try {
          Services.prefs.setStringPref(POS_PREF, `${x.toFixed(4)},${y.toFixed(4)}`);
        } catch (err) {}
        // после перетаскивания клик по названию не должен переключать вкладку
        bar.addEventListener("click", ev => ev.stopPropagation(), { capture: true, once: true });
      }
      bar.classList.remove("fm-dragging");
      drag = null;
    };
    bar.addEventListener("pointerup", endDrag);
    bar.addEventListener("pointercancel", endDrag);
    // двойной клик по пустому месту — вернуть плашку вниз по центру
    bar.addEventListener("dblclick", e => {
      if (e.target.closest(".fm-nowbar-btn")) {
        return;
      }
      try {
        Services.prefs.clearUserPref(POS_PREF);
      } catch (err) {}
      bar.removeAttribute("data-moved");
      bar.style.left = bar.style.top = bar.style.bottom = "";
    });
    win.addEventListener("resize", () => bar.classList.contains("fm-in") && placeSaved());

    title.addEventListener("click", () => current && (gB.selectedTab = current));
    /* ---- управление звуком в странице ----
       1) MediaController Firefox — работает там, где сайт сам сообщает о плеере (YouTube).
       2) Если не помогло — просим страницу (через наш actor) поставить на паузу
          сами <audio>/<video> (так работает Telegram и другие сайты без Media Session).
       3) Если звук всё равно играет — выключаем звук вкладки, чтобы «стоп» сработал всегда. */
    let mutedByUs = false;
    const pageMedia = async (tab, data) => {
      const out = [];
      try {
        for (const bc of tab.linkedBrowser.browsingContext.getAllBrowsingContextsInSubtree()) {
          const actor = bc.currentWindowGlobal?.getActor("FloorpPdfTweaks");
          if (actor) {
            out.push(actor.sendQuery("FM:media", data).catch(() => null));
          }
        }
      } catch (e) {
        log("now bar: страница недоступна", e);
      }
      return (await Promise.all(out)).filter(Boolean);
    };
    const wait = ms => new Promise(r => win.setTimeout(r, ms));
    // играет ли ещё что-то: спрашиваем саму страницу (видит и «невидимые» плееры Telegram),
    // если страница не ответила — смотрим на значок звука вкладки
    const stillPlaying = async tab => {
      if (!tab.isConnected) {
        return false;
      }
      const info = await pageMedia(tab, { action: "info" });
      return info.some(x => x.playing) || audible(tab);
    };

    play.addEventListener("click", async () => {
      const tab = current;
      if (!tab) {
        return;
      }
      const mc = controller(tab);
      if (pausedByUs) {
        pausedByUs = false;
        if (mutedByUs && tab.hasAttribute("muted")) {
          tab.toggleMuteAudio();
        }
        mutedByUs = false;
        try { mc?.play(); } catch (e) {}
        await pageMedia(tab, { action: "play" });
        render();
        return;
      }
      pausedByUs = true;
      render();
      // 1) кнопка паузы самого сайта (Media Session) — так сайт видит паузу у себя в интерфейсе
      try { mc?.pause(); } catch (e) {}
      await wait(350);
      // 2) ставим на паузу сами звуки страницы, в том числе невидимые (Telegram)
      if (await stillPlaying(tab)) {
        const r = await pageMedia(tab, { action: "pause" });
        log("now bar: пауза на странице — " + r.map(x => x.count).join(","));
        await wait(500);
        // 3) не вышло — выключаем звук вкладки, чтобы «стоп» срабатывал всегда
        if (await stillPlaying(tab) && !tab.hasAttribute("muted")) {
          tab.toggleMuteAudio();
          mutedByUs = true;
          log("now bar: страница не остановилась, звук вкладки выключен");
        }
      }
      render();
    });
    const mediaKey = async (main, alt, delta) => {
      const tab = current;
      const mc = tab && controller(tab);
      if (!tab) {
        return;
      }
      let keys = [];
      try {
        keys = [...(mc?.supportedKeys || [])];
      } catch (e) {}
      try {
        if (keys.includes(main)) {
          main === "previoustrack" ? mc.prevTrack() : mc.nextTrack();
        } else if (keys.includes(alt)) {
          alt === "seekbackward" ? mc.seekBackward(10) : mc.seekForward(10);
        } else {
          // сайт не сообщает о плеере: перематываем сам звук на 10 секунд
          const r = await pageMedia(tab, { action: "seek", delta });
          if (!r.some(x => x.count)) {
            toast(T("Этот сайт не даёт переключать треки"), "warn");
          }
        }
      } catch (e) {
        log("now bar: назад/вперёд не сработало", e);
      }
      win.setTimeout(refreshTitle, 600);
    };
    prev.addEventListener("click", () => mediaKey("previoustrack", "seekbackward", -10));
    next.addEventListener("click", () => mediaKey("nexttrack", "seekforward", 10));

    /* ---- название трека: Media Session сайта или сам плеер на странице ---- */
    let titleTimer = 0;
    let tick = 0;
    const bigArt = list => {
      const arr = [...(list || [])].filter(a => a?.src);
      const size = a => Math.max(0, ...String(a.sizes || "").split(/\s+/).map(x => parseInt(x, 10) || 0));
      arr.sort((x, y) => size(y) - size(x));
      return arr[0]?.src || "";
    };
    async function refreshTitle() {
      const tab = current;
      if (!tab) {
        return;
      }
      tick++;
      let name = "", cover = "";
      try {
        const md = controller(tab)?.getMetadata?.();
        if (md?.title && md.title !== tab.label) {
          name = md.artist ? `${md.title} — ${md.artist}` : md.title;
        }
        cover = bigArt(md?.artwork);
      } catch (e) {}
      let pos = null;
      for (const r of await pageMedia(tab, { action: "info" })) {
        if (!name && r.title) {
          name = r.artist ? `${r.title} — ${r.artist}` : r.title;
        }
        if (!cover && r.artwork) {
          cover = r.artwork;
        }
        if (!pos && r.duration > 0) {
          pos = r;
        }
      }
      if (tab !== current) {
        return;
      }
      title.textContent = name || tab.label || T("Музыка");
      title.title = (name ? name + "\n" : "") + (tab.label || "");
      // обложка: картинка сайта, иначе значок вкладки
      const src = /^(https?|data|blob):/.test(cover) ? cover : (tab.image || "");
      if (src && art.getAttribute("src") !== src) {
        art.setAttribute("src", src);
      }
      bar.toggleAttribute("data-art", !!src);
      bar.toggleAttribute("data-progress", !!pos);
      if (pos) {
        progressFill.style.transform = `scaleX(${Math.min(1, Math.max(0, pos.position / pos.duration)).toFixed(4)})`;
      }
    }
    const pollTitle = on => {
      win.clearInterval(titleTimer);
      if (on) {
        refreshTitle();
        titleTimer = win.setInterval(refreshTitle, 1000);
        if (!bar.classList.contains("fm-mini")) {
          scheduleMini();
        }
      }
    };

    /* ---- мини-режим: через 5 с плашка сворачивается в кружок с обложкой,
       при наведении снова раскрывается (как Dynamic Island) ---- */
    let miniTimer = 0;
    function scheduleMini() {
      win.clearTimeout(miniTimer);
      miniTimer = win.setTimeout(() => {
        if (!bar.matches(":hover") && !drag) {
          bar.classList.add("fm-mini");
        }
      }, 5000);
    }
    bar.addEventListener("mouseenter", () => {
      win.clearTimeout(miniTimer);
      bar.classList.remove("fm-mini");
    });
    bar.addEventListener("mouseleave", scheduleMini);

    /* ---- медиа-клавиши клавиатуры, пока окно браузера активно ---- */
    win.addEventListener("keydown", e => {
      if (!current || !bar.classList.contains("fm-in")) {
        return;
      }
      const map = { MediaPlayPause: () => play.click(), MediaTrackNext: () => next.click(), MediaTrackPrevious: () => prev.click() };
      const fn = map[e.key];
      if (fn) {
        e.preventDefault();
        e.stopPropagation();
        fn();
      }
    }, true);
    mute.addEventListener("click", () => {
      current?.toggleMuteAudio();
      render();
    });
    close.addEventListener("click", () => {
      if (current) {
        dismissed.add(current);
      }
      pausedByUs = false;
      render();
    });

    const tc = gB.tabContainer;
    const onAttr = e => {
      const changed = e.detail?.changed || [];
      if (changed.includes("soundplaying") || changed.includes("muted") || changed.includes("label")) {
        if (changed.includes("soundplaying") && e.target.hasAttribute("soundplaying")) {
          dismissed.delete(e.target);
          if (e.target === current) {
            pausedByUs = false;
          }
        }
        render();
      }
    };
    tc.addEventListener("TabAttrModified", onAttr);
    tc.addEventListener("TabSelect", render);
    tc.addEventListener("TabClose", () => win.setTimeout(render, 0));
    const pipObs = new win.MutationObserver(render);
    pipObs.observe(tc, { subtree: true, attributeFilter: ["pictureinpicture"] });
    onUnload.push(() => {
      pipObs.disconnect();
      tc.removeEventListener("TabAttrModified", onAttr);
      tc.removeEventListener("TabSelect", render);
    });
  });

  safe("passwords", () => {
    /* менеджер паролей — компактное окно у края (Studio → Пароли) */
    const gB = win.gBrowser;
    const tabbox = doc.getElementById("tabbrowser-tabbox");
    if (!gB || !tabbox) {
      return;
    }
    const parent = ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs");
    const studio = ChromeUtils.importESModule("resource://pdftweaks/FloorpModernStudio.sys.mjs");
    const { LoginHelper } = ChromeUtils.importESModule("resource://gre/modules/LoginHelper.sys.mjs");
    parent.routePasswords();

    // окно встаёт с той стороны, где нажали кнопку (для пункта меню — где кнопка меню)
    let clickX = 0, clickY = 0, clickT = 0;
    win.addEventListener("mousedown", e => {
      let n = e.target;
      for (let p; (p = n?.closest?.("panel, menupopup")); ) {
        n = p.anchorNode || p.triggerNode;
      }
      const r = n?.localName !== "browser" && n?.getBoundingClientRect?.();
      clickX = r?.width ? r.left + r.width / 2 : e.screenX - win.mozInnerScreenX;
      clickY = r?.height ? r.top + r.height / 2 : e.screenY - win.mozInnerScreenY;
      clickT = Date.now();
    }, true);
    // кнопка с ключом в боковой панели Floorp открывает about:logins сама, в обход менеджера
    win.addEventListener("command", e => {
      if (e.target.id === "panel-sidebar-passwords-icon" && win.hdPasswords({ entryPoint: "floorp-sidebar" })) {
        e.stopPropagation();
      }
    }, true);

    const SIZE_PREF = "floorp.modern.passwords.size";
    const host = o => {
      try {
        return new URL(o).host.replace(/^www\./, "");
      } catch (e) {
        return o;
      }
    };
    const btn = (cls, tip) => {
      const b = el("button", "fm-pw-btn " + cls);
      b.title = T(tip);
      return b;
    };
    const copy = (text, sensitive, done) => {
      const ch = Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper);
      try {
        ch.copyString(text, null, sensitive ? ch.Sensitive : ch.NotSensitive);
      } catch (e) {
        ch.copyString(text);
      }
      toast(T(done));
    };
    let authUntil = 0;
    const AUTH_MSG = { reveal: "reveal-password", copy: "copy-password", edit: "edit-login" };
    const auth = async kind => {
      if (Date.now() < authUntil) {
        return true;
      }
      let msg = "", cap = "";
      if (LoginHelper.getOSAuthEnabled()) {
        [msg, cap] = await new win.Localization(["branding/brand.ftl", "browser/aboutLogins.ftl"]).formatValues([
          { id: `about-logins-${AUTH_MSG[kind]}-os-auth-dialog-message-${AppConstants.platform}` },
          { id: "about-logins-os-auth-dialog-caption" },
        ]);
      }
      const { isAuthorized } = await LoginHelper.requestReauth(gB.selectedBrowser, authUntil, msg, cap, kind + "_logins");
      if (isAuthorized) {
        authUntil = Date.now() + 5 * 60 * 1000;
      }
      return isAuthorized;
    };

    // основной пароль: им шифруется ключ ко всем паролям, без него их не прочитает другая программа
    const token = () => Cc["@mozilla.org/security/internalkeytoken;1"].createInstance(Ci.nsIPKCS11Token);
    const HINT_PREF = "floorp.modern.passwords.protectHint";
    const protect = async () => {
      if (LoginHelper.getOSAuthEnabled()) {
        const [msg, cap] = await new win.Localization(["browser/preferences/preferences.ftl", "branding/brand.ftl"]).formatValues([
          { id: "primary-password-os-auth-dialog-message-" + AppConstants.platform },
          { id: "master-password-os-auth-dialog-caption" },
        ]);
        const { OSKeyStore } = ChromeUtils.importESModule("resource://gre/modules/OSKeyStore.sys.mjs");
        if (!(await OSKeyStore.ensureLoggedIn(msg, cap, win, false)).authenticated) {
          return;
        }
      }
      state = { item: "protect", edit: null, del: false, reveal: false };
      render();
    };

    let box = null;
    let logins = [];
    let locked = false;
    let state = {};
    let render = () => {};
    const load = async () => {
      try {
        logins = (await Services.logins.getAllLogins()).filter(l => !l.origin.startsWith("chrome:"));
        locked = token().hasPassword && !token().isLoggedIn;
      } catch (e) {
        logins = [];
        locked = true;
      }
      logins.sort((a, b) => host(a.origin).localeCompare(host(b.origin)) || a.username.localeCompare(b.username));
      render();
    };
    const onStorage = () => box && load();
    const close = () => {
      if (box) {
        Services.obs.removeObserver(onStorage, "passwordmgr-storage-changed");
        box.remove();
        box = null;
      }
    };
    onUnload.push(close, () => delete win.hdPasswords);

    win.hdPasswords = (opts = {}) => {
      if (studio.readConfig().passwordsPanel === false) {
        return false;
      }
      close();
      const recent = Date.now() - clickT < 3000;
      const start = recent && clickX < win.innerWidth / 2;
      const bottom = recent && clickY > win.innerHeight / 2;
      state = { item: opts.loginGuid || null, edit: null, del: false, reveal: false };

      box = el("div", "fm-pw");
      box.toggleAttribute("data-start", start);
      box.toggleAttribute("data-bottom", bottom);
      const head = el("div", "fm-pw-head");
      const title = el("span", "fm-pw-title");
      title.textContent = T("Пароли");
      const count = el("span", "fm-pw-count");
      const lock = btn("fm-pw-lock", "Заблокировать");
      const add = btn("fm-pw-add", "Добавить пароль");
      const gear = btn("fm-pw-gear", "Настройки паролей");
      const full = btn("fm-pw-full", "Развернуть");
      const x = btn("fm-pw-close", "Закрыть");
      head.append(title, count, lock, add, gear, full, x);
      const search = el("input", "fm-pw-search");
      search.type = "search";
      search.placeholder = T("Поиск паролей");
      search.value = opts.filterString || "";
      const body = el("div", "fm-pw-body");
      const grip = el("div", "fm-pw-grip");
      box.append(head, search, body, grip);

      const r = tabbox.getBoundingClientRect();
      const m = /^(\d+),(\d+)$/.exec(Services.prefs.getStringPref(SIZE_PREF, ""));
      const size = (w, h) => {
        box.style.width = Math.min(Math.max(w, 300), win.innerWidth - 40) + "px";
        box.style.height = Math.min(Math.max(h, 320), r.bottom - r.top - 24) + "px";
      };
      box.style[bottom ? "bottom" : "top"] = (bottom ? win.innerHeight - r.bottom : r.top) + 12 + "px";
      box.style[start ? "left" : "right"] = (start ? r.left : win.innerWidth - r.right) + 20 + "px";
      size(m ? +m[1] : 360, m ? +m[2] : 500);
      (doc.getElementById("browser") || doc.documentElement).append(box);

      const avatar = origin => {
        const a = el("span", "fm-pw-av");
        a.textContent = (host(origin)[0] || "?").toUpperCase();
        PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(origin + "/")).then(f => {
          if (f) {
            const img = el("img");
            img.alt = "";
            img.src = f.dataURI.spec;
            a.append(img);
            a.toggleAttribute("data-img", true);
          }
        }, () => {});
        return a;
      };
      const empty = (text, hint) => {
        const e = el("div", "fm-pw-empty");
        const b = el("b");
        b.textContent = T(text);
        e.append(b);
        if (hint) {
          const p = el("p");
          p.textContent = T(hint);
          e.append(p);
        }
        body.append(e);
      };
      const copyPw = async l => (await auth("copy")) && copy(l.password, true, "Пароль скопирован");

      const renderList = () => {
        const q = search.value.trim().toLowerCase();
        const list = logins.filter(l => !q || host(l.origin).toLowerCase().includes(q) || l.username.toLowerCase().includes(q));
        const here = host(LoginHelper.getLoginOrigin(gB.currentURI?.spec) || "");
        const mine = here ? list.filter(l => host(l.origin) === here) : [];
        if (locked) {
          empty("Пароли заблокированы", "Чтобы их открыть, введите основной пароль.");
          const u = el("button", "fm-pw-primary");
          u.textContent = T("Разблокировать");
          u.addEventListener("click", load);
          body.lastChild.append(u);
          return;
        }
        if (!token().hasPassword && Services.prefs.getBoolPref(HINT_PREF, true)) {
          const c = el("div", "fm-pw-protect");
          const b = el("b");
          b.textContent = T("Пароль на менеджер");
          const p = el("p");
          p.textContent = T("Пароли уже хранятся в зашифрованном виде. Если задать основной пароль, без него их не откроет ни другой браузер, ни другая программа на компьютере.");
          const go = el("button", "fm-pw-primary");
          go.textContent = T("Задать пароль");
          go.addEventListener("click", protect);
          const hide = btn("fm-pw-close", "Скрыть");
          hide.addEventListener("click", () => {
            Services.prefs.setBoolPref(HINT_PREF, false);
            render();
          });
          c.append(hide, b, p, go);
          body.append(c);
        }
        if (!logins.length) {
          return empty("Сохранённых паролей нет", "Браузер предложит сохранить пароль, когда вы войдёте на сайт.");
        }
        if (!list.length) {
          return empty("Ничего не найдено");
        }
        const section = (label, items) => {
          if (label) {
            const h = el("div", "fm-pw-section");
            h.textContent = T(label);
            body.append(h);
          }
          for (const l of items) {
            const row = el("div", "fm-pw-row");
            row.tabIndex = 0;
            const text = el("span", "fm-pw-text");
            const a = el("b");
            a.textContent = host(l.origin);
            const u = el("span");
            u.textContent = l.username || T("Без логина");
            text.append(a, u);
            const c = btn("fm-pw-copy", "Копировать пароль");
            row.append(avatar(l.origin), text, c);
            row.addEventListener("click", () => {
              state = { item: l.guid, edit: null, del: false, reveal: false };
              render();
            });
            row.addEventListener("keydown", e => e.key === "Enter" && row.click());
            c.addEventListener("click", e => {
              e.stopPropagation();
              copyPw(l);
            });
            body.append(row);
          }
        };
        section(mine.length ? "Для этого сайта" : "", mine);
        section(mine.length ? "Все пароли" : "", mine.length ? list.filter(l => !mine.includes(l)) : list);
      };

      const field = (label, value, buttons, cls = "") => {
        const f = el("div", "fm-pw-field " + cls);
        const l = el("span", "fm-pw-label");
        l.textContent = T(label);
        const v = el("span", "fm-pw-value");
        v.textContent = value;
        f.append(l, v, ...buttons);
        return f;
      };
      const input = (label, value, type = "text") => {
        const f = el("label", "fm-pw-field fm-pw-edit");
        const l = el("span", "fm-pw-label");
        l.textContent = T(label);
        const i = el("input", "fm-pw-input");
        i.type = type;
        i.value = value;
        f.append(l, i);
        return [f, i];
      };
      const back = () => {
        const b = el("button", "fm-pw-back");
        b.textContent = T("Все пароли");
        b.addEventListener("click", () => {
          state = { item: null, edit: null, del: false, reveal: false };
          render();
        });
        return b;
      };

      // своя форма основного пароля вместо системного окна
      const renderProtect = () => {
        body.append(back());
        const head = el("div", "fm-pw-site");
        const b = el("b");
        b.textContent = T("Пароль на менеджер");
        head.append(b);
        const note = el("p", "fm-pw-note");
        note.textContent = T("Браузер спросит его один раз за запуск, когда понадобятся сохранённые пароли.");
        const [f1, p1] = input("Новый пароль", "", "password");
        const [f2, p2] = input("Ещё раз", "", "password");
        const meter = el("div", "fm-pw-meter");
        const bar = el("i");
        meter.append(bar);
        const warn = el("p", "fm-pw-note");
        warn.textContent = T("Запомните его: если забыть основной пароль, сохранённые пароли не восстановить.");
        const err = el("p", "fm-pw-error");
        err.hidden = true;
        const row = el("div", "fm-pw-actions");
        const save = el("button", "fm-pw-primary");
        save.textContent = T("Задать пароль");
        const cancel = el("button", "fm-pw-plain");
        cancel.textContent = T("Отмена");
        row.append(save, cancel);
        body.append(head, note, f1, f2, meter, warn, err, row);
        p1.focus();
        p1.addEventListener("input", () => {
          const v = p1.value;
          const kinds = [/[a-zа-яё]/, /[A-ZА-ЯЁ]/, /\d/, /[^\p{L}\d]/u].filter(r => r.test(v)).length;
          const score = Math.min(100, v.length * 6 + kinds * 12);
          bar.style.width = (v ? score : 0) + "%";
          bar.style.background = score < 45 ? "#e5484d" : score < 75 ? "#f5a524" : "#30a46c";
        });
        cancel.addEventListener("click", () => {
          state = { item: null, edit: null, del: false, reveal: false };
          render();
        });
        const submit = () => {
          err.hidden = true;
          if (!p1.value) {
            return p1.focus();
          }
          if (p1.value !== p2.value) {
            err.textContent = T("Пароли не совпадают");
            err.hidden = false;
            return p2.focus();
          }
          try {
            token().changePassword("", p1.value);
            Services.obs.notifyObservers(null, "passwordmgr-primary-pw-changed");
            toast(T("Основной пароль задан"));
            state = { item: null, edit: null, del: false, reveal: false };
            load();
          } catch (e) {
            err.textContent = T("Не удалось задать пароль");
            err.hidden = false;
          }
        };
        save.addEventListener("click", submit);
        p2.addEventListener("keydown", e => e.key === "Enter" && submit());
      };

      const renderEdit = l => {
        const isNew = !l;
        body.append(back());
        const [siteF, site] = input("Сайт", "", "url");
        site.placeholder = "example.com";
        const [userF, user] = input("Логин", l?.username || "");
        const [passF, pass] = input("Пароль", l?.password || "", "password");
        const eye = btn("fm-pw-eye", "Показать пароль");
        eye.type = "button";
        eye.addEventListener("click", () => {
          pass.type = pass.type === "password" ? "text" : "password";
          eye.toggleAttribute("data-on", pass.type === "text");
        });
        passF.append(eye);
        if (isNew) {
          body.append(siteF);
        } else {
          const t = el("div", "fm-pw-site");
          const b = el("b");
          b.textContent = host(l.origin);
          t.append(avatar(l.origin), b);
          body.append(t);
        }
        body.append(userF, passF);
        const row = el("div", "fm-pw-actions");
        const save = el("button", "fm-pw-primary");
        save.textContent = T("Сохранить");
        const cancel = el("button", "fm-pw-plain");
        cancel.textContent = T("Отмена");
        row.append(save, cancel);
        body.append(row);
        (isNew ? site : user).focus();
        cancel.addEventListener("click", () => {
          state.edit = null;
          render();
        });
        save.addEventListener("click", async () => {
          if (!pass.value) {
            return pass.focus();
          }
          try {
            if (isNew) {
              const raw = site.value.trim();
              const origin = LoginHelper.getLoginOrigin(/^[a-z]+:\/\//i.test(raw) ? raw : "https://" + raw);
              if (!raw || !origin) {
                return site.focus();
              }
              const li = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(Ci.nsILoginInfo);
              li.init(origin, "", null, user.value, pass.value, "", "");
              const saved = await Services.logins.addLoginAsync(li);
              state = { item: saved.guid, edit: null, del: false, reveal: false };
            } else {
              const nl = l.clone().QueryInterface(Ci.nsILoginInfo);
              nl.username = user.value;
              nl.password = pass.value;
              await Services.logins.modifyLoginAsync(l, nl);
              state.edit = null;
            }
            toast(T("Сохранено"));
          } catch (e) {
            toast(/already exists/i.test(String(e)) ? T("Такой пароль уже есть") : T("Не удалось сохранить"), "warn");
          }
        });
      };

      const renderItem = l => {
        body.append(back());
        const t = el("div", "fm-pw-site");
        const name = el("b");
        name.textContent = host(l.origin);
        const go = btn("fm-pw-go", "Открыть сайт");
        go.addEventListener("click", () => win.openWebLinkIn(l.origin, "tab"));
        t.append(avatar(l.origin), name, go);
        body.append(t);
        const cu = btn("fm-pw-copy", "Копировать");
        cu.addEventListener("click", () => copy(l.username, false, "Логин скопирован"));
        body.append(field("Логин", l.username || T("Без логина"), l.username ? [cu] : []));
        const eye = btn("fm-pw-eye", state.reveal ? "Скрыть пароль" : "Показать пароль");
        eye.toggleAttribute("data-on", state.reveal);
        eye.addEventListener("click", async () => {
          if (state.reveal || await auth("reveal")) {
            state.reveal = !state.reveal;
            render();
          }
        });
        const cp = btn("fm-pw-copy", "Копировать");
        cp.addEventListener("click", () => copyPw(l));
        body.append(field("Пароль", state.reveal ? l.password : "•".repeat(10), [eye, cp], "fm-pw-secret"));
        const when = el("div", "fm-pw-when");
        when.textContent = T("Изменён: {0}", new Date(l.QueryInterface(Ci.nsILoginMetaInfo).timePasswordChanged).toLocaleDateString());
        body.append(when);
        const row = el("div", "fm-pw-actions");
        const edit = el("button", "fm-pw-plain");
        edit.textContent = T("Изменить");
        edit.addEventListener("click", async () => {
          if (await auth("edit")) {
            state.edit = l.guid;
            render();
          }
        });
        const del = el("button", "fm-pw-danger");
        del.textContent = T(state.del ? "Точно удалить?" : "Удалить");
        del.toggleAttribute("data-confirm", state.del);
        del.addEventListener("click", () => {
          if (!state.del) {
            state.del = true;
            return render();
          }
          state = { item: null, edit: null, del: false, reveal: false };
          Services.logins.removeLoginAsync(l).then(() => toast(T("Пароль удалён")));
        });
        row.append(edit, del);
        body.append(row);
      };

      render = () => {
        if (!box) {
          return;
        }
        body.replaceChildren();
        count.textContent = logins.length || "";
        const l = state.item && logins.find(x => x.guid === state.item);
        if (state.item && !l && state.item !== "new" && state.item !== "protect") {
          state.item = null;
        }
        box.toggleAttribute("data-list", !state.item);
        lock.hidden = !token().hasPassword || locked;
        search.hidden = locked;
        add.hidden = locked;
        if (state.item === "protect") {
          renderProtect();
        } else if (state.item === "new") {
          renderEdit(null);
        } else if (l && state.edit) {
          renderEdit(l);
        } else if (l) {
          renderItem(l);
        } else {
          renderList();
        }
      };

      search.addEventListener("input", render);
      search.addEventListener("keydown", e => e.key === "Enter" && body.querySelector(".fm-pw-row")?.click());
      box.addEventListener("keydown", e => {
        if (e.key === "Escape") {
          e.stopPropagation();
          state.item ? body.querySelector(".fm-pw-back")?.click() : close();
        }
      });
      add.addEventListener("click", () => {
        state = { item: "new", edit: null, del: false, reveal: false };
        render();
      });
      gear.addEventListener("click", () => win.openPreferences("privacy-logins"));
      full.addEventListener("click", () => {
        const guid = state.item !== "new" ? state.item : null;
        close();
        LoginHelper.hdOpenTab(win, { ...opts, loginGuid: guid });
      });
      x.addEventListener("click", close);
      lock.addEventListener("click", async () => {
        await token().logout();
        authUntil = 0;
        state = { item: null, edit: null, del: false, reveal: false };
        logins = [];
        locked = true;
        render();
      });
      grip.addEventListener("pointerdown", e => {
        const b = box.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY;
        grip.setPointerCapture(e.pointerId);
        const move = ev => size(b.width + (start ? ev.clientX - sx : sx - ev.clientX), b.height + (bottom ? sy - ev.clientY : ev.clientY - sy));
        const up = () => {
          grip.removeEventListener("pointermove", move);
          Services.prefs.setStringPref(SIZE_PREF, `${parseInt(box.style.width)},${parseInt(box.style.height)}`);
        };
        grip.addEventListener("pointermove", move);
        grip.addEventListener("lostpointercapture", up, { once: true });
      });

      Services.obs.addObserver(onStorage, "passwordmgr-storage-changed");
      load().then(() => !state.item && search.focus());
      return true;
    };
  });

  /* ------- меню без серых углов -------
     Windows 11: Firefox/Floorp подкладывают под каждое меню системный фон Mica
     (серый прямоугольник со своими маленькими скруглениями). Из-за него за нашими
     круглыми углами видны «уши». Выключаем подложку — меню становятся прозрачными
     окнами, и видно только наше скругление. Действует на новые меню (после перезапуска — на все). */
  safe("popup corners", () => {
    const P = "widget.windows.mica.popups";
    if (Services.prefs.getIntPref(P, 2) !== 0) {
      Services.prefs.setIntPref(P, 0);
      log("меню: системная подложка Mica выключена (" + P + " = 0)");
    }
  });

  safe("menu check", () => {
    /* Диагностика меню правой кнопки: один раз за запуск записываем в журнал,
       какие правила CSS реально применились к пункту меню (чтобы понять, почему стиль из Studio не виден). */
    const menu = doc.getElementById("contentAreaContextMenu");
    if (!menu) {
      return;
    }
    let done = false;
    menu.addEventListener("popupshown", () => {
      if (done) {
        return;
      }
      done = true;
      try {
        const item = [...menu.children].find(x => x.localName === "menuitem" && !x.hidden);
        const cs = item && win.getComputedStyle(item);
        const pcs = win.getComputedStyle(menu);
        const info = {
          item: item ? item.id + " parent=" + item.parentNode.localName : T("нет"),
          minHeight: cs?.minHeight, radius: cs?.borderRadius, font: cs?.fontSize, pad: cs?.paddingBlock,
          panelRadius: pcs.getPropertyValue("--panel-border-radius"), panelBg: pcs.getPropertyValue("--panel-background").slice(0, 60),
          studioOk: pcs.getPropertyValue("--fm-studio-ok"), appearance: cs?.appearance,
        };
        const rules = [];
        try {
          const fn = InspectorUtils.getMatchingCSSRules || InspectorUtils.getCSSStyleRules;
          for (const r of fn.call(InspectorUtils, item)) {
            const href = String(r.parentStyleSheet?.href || "inline").slice(0, 40);
            let layer = "";
            for (let p = r.parentRule; p; p = p.parentRule) {
              if (p.name !== undefined && p.constructor?.name?.includes("Layer")) {
                layer = p.name;
              }
            }
            if (/radius|height|font-size/.test(r.style.cssText)) {
              rules.push(`${r.selectorText.slice(0, 70)} | ${href}${layer ? " | layer " + layer : ""} | ${r.style.cssText.slice(0, 90)}`);
            }
          }
        } catch (e) {
          rules.push("InspectorUtils: " + e);
        }
        log("меню: " + JSON.stringify(info));
        const sb = doc.getElementById("sidebar-main");
        if (sb) {
          const scs = win.getComputedStyle(sb);
          log("боковая панель: фон " + scs.backgroundColor + " / " + scs.backgroundImage.slice(0, 80) + ", атрибуты: " + [...sb.attributes].map(a => a.name).join(" "));
        }
        for (const r of rules.slice(-14)) {
          log("меню правило: " + r);
        }
      } catch (e) {
        log("меню: ОШИБКА", e);
      }
    });
  });

  safe("call bar", () => {
    /* ------------- плашка звонка: микрофон / камера заняты в другой вкладке -------------
       Сверху по центру, как «островок» на телефоне: сайт, время звонка,
       выключить микрофон / камеру, перейти к звонку. */
    const gB = win.gBrowser;
    if (!gB) {
      return;
    }
    const CSS = `
      .fm-callbar { position: fixed; left: 50%; top: 10px; z-index: 1002; display: flex; align-items: center; gap: 4px;
        width: max-content; max-width: min(520px, calc(100vw - 40px)); padding: 5px 6px 5px 6px; border-radius: 999px;
        background: var(--fm-bar, #1c1d21); color: var(--fm-ink, #f2f3f5); border: 1px solid var(--fm-line, rgb(255 255 255 / .1));
        box-shadow: 0 10px 30px rgb(0 0 0 / .35); font: 500 13px var(--fm-font, system-ui);
        opacity: 0; translate: -50% -10px; pointer-events: none;
        transition: opacity .25s ease, translate calc(.4s * var(--fm-k, 1)) var(--fm-spring, ease); }
      .fm-callbar[hidden] { display: none; }
      .fm-callbar.fm-in { opacity: 1; translate: -50% 0; pointer-events: auto; }
      .fm-callbar-dot { flex: none; width: 30px; height: 30px; border-radius: 50%; position: relative; background: #2fbf71; display: grid; place-items: center; --i: var(--fm-ic-phone); }
      .fm-callbar-dot::before { content: ""; width: 16px; height: 16px; background: #fff; mask: var(--i) center / 16px no-repeat; }
      .fm-callbar[data-kind="camera"] .fm-callbar-dot { --i: var(--fm-ic-camera); }
      .fm-callbar-dot::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid #2fbf71; animation: fm-call-ring 1.6s ease-out infinite; }
      .fm-callbar[data-mic-off] .fm-callbar-dot { background-color: #e5484d; }
      .fm-callbar[data-mic-off] .fm-callbar-dot::after { border-color: #e5484d; }
      @keyframes fm-call-ring { from { opacity: .8; scale: .9; } to { opacity: 0; scale: 1.5; } }
      .fm-callbar-text { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 0 8px; cursor: pointer; line-height: 1.2; }
      .fm-callbar-site { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
      .fm-callbar-time { font-size: 11.5px; opacity: .7; font-variant-numeric: tabular-nums; }
      .fm-callbar-text:hover .fm-callbar-site { color: var(--fm-accent, AccentColor); }
      .fm-callbar-btn { flex: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; display: grid; place-items: center;
        transition: background-color .2s, scale calc(.3s * var(--fm-k, 1)) var(--fm-spring, ease); }
      .fm-callbar-btn::before { content: ""; width: 17px; height: 17px; background: currentColor; mask: var(--i) center / 17px no-repeat; }
      .fm-callbar-btn:hover { background-color: var(--fm-hover, rgb(128 128 128 / .15)); }
      .fm-callbar-btn:active { scale: .9; }
      .fm-callbar-btn[hidden] { display: none; }
      .fm-callbar-btn[data-off] { background-color: #e5484d; color: #fff; }
      .fm-callbar-mic { --i: var(--fm-ic-mic); }
      .fm-callbar-mic[data-off] { --i: var(--fm-ic-micOff); }
      .fm-callbar-cam { --i: var(--fm-ic-camera); }
      .fm-callbar-cam[data-off] { --i: var(--fm-ic-cameraOff); }
      .fm-callbar-go { --i: var(--fm-ic-external); }
      .fm-callbar-hide { --i: var(--fm-ic-close); }
      .fm-callbar.fm-mini { padding: 4px 12px 4px 4px; }
      .fm-callbar.fm-mini .fm-callbar-btn, .fm-callbar.fm-mini .fm-callbar-site { display: none; }
      .fm-callbar.fm-mini .fm-callbar-dot { width: 24px; height: 24px; background-size: 13px; }
      .fm-callbar.fm-mini .fm-callbar-time { font-size: 12.5px; opacity: 1; font-weight: 600; }
      /* перетаскивание: за кружок или текст; позиция запоминается */
      .fm-callbar[data-moved] { translate: 0 0; transition: opacity .25s ease; }
      .fm-callbar.fm-drag { transition: none !important; cursor: grabbing; box-shadow: 0 18px 40px rgb(0 0 0 / .45); }
      .fm-callbar-dot { cursor: grab; }
      .fm-callbar-btn.fm-callbar-mic:not([data-off]), .fm-callbar-btn.fm-callbar-cam:not([data-off]) { background-color: rgb(128 128 128 / .14); }
    `;
    try {
      win.windowUtils.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(CSS), win.windowUtils.AUTHOR_SHEET);
    } catch (e) {
      log("call bar: стили", e);
    }
    const bar = el("div", "fm-callbar");
    const dot = el("div", "fm-callbar-dot");
    const text = el("div", "fm-callbar-text");
    const site = el("div", "fm-callbar-site");
    const time = el("div", "fm-callbar-time");
    text.append(site, time);
    const mic = el("div", "fm-callbar-btn fm-callbar-mic");
    const cam = el("div", "fm-callbar-btn fm-callbar-cam");
    const go = el("div", "fm-callbar-btn fm-callbar-go");
    const hide = el("div", "fm-callbar-btn fm-callbar-hide");
    mic.title = T("Микрофон: нажмите, чтобы выключить / включить (Alt+Shift+M)");
    cam.title = T("Камера: нажмите, чтобы выключить / включить");
    go.title = T("Перейти к звонку");
    hide.title = T("Скрыть до конца звонка (насовсем — Studio → Показать / скрыть → Плашка звонка)");
    bar.append(dot, text, mic, cam, go, hide);
    bar.hidden = true;
    host.after(bar);
    let hideTimer = 0;
    const setShown = show => {
      win.clearTimeout(hideTimer);
      if (show && !bar.classList.contains("fm-in")) {
        bar.hidden = false;
        place();
        bar.getBoundingClientRect();
        win.requestAnimationFrame(() => bar.classList.add("fm-in"));
      } else if (!show && !bar.hidden) {
        bar.classList.remove("fm-in");
        hideTimer = win.setTimeout(() => (bar.hidden = true), 300);
      }
    };

    const started = new WeakMap();   // вкладка → когда начался звонок
    const lastSeen = new WeakMap();  // вкладка → когда последний раз видели звонок
    const muted = new WeakMap();     // вкладка → { mic, cam } выключены нами
    const dismissed = new WeakSet();
    let current = null;

    // Firefox: 0 — нет, 1 — включено, 2 — выключено (на паузе), но устройство всё ещё у вкладки
    const DISABLED = Ci.nsIMediaManagerService?.STATE_CAPTURE_DISABLED ?? 2;
    // потоки из webrtcUI (то же, что видит индикатор доступа Firefox): там состояние микрофона
    // и камеры есть и тогда, когда атрибут sharing у вкладки показывает только камеру или экран
    let rtcUI = null;
    const streamsOf = tab => {
      try {
        rtcUI = rtcUI || ChromeUtils.importESModule("resource:///modules/webrtcUI.sys.mjs").webrtcUI;
        const b = tab.linkedBrowser;
        return rtcUI.getActiveStreams(true, true, true, true).filter(st => st.browser === b || st.topBrowsingContext === b.browsingContext);
      } catch (e) {
        return [];
      }
    };
    const rtcLogged = new WeakMap();
    const state = tab => {
      const w = tab._sharingState?.webRTC || {};
      const attr = tab.getAttribute("sharing") || "";
      const streams = streamsOf(tab);
      // все известные значения: 1 — включено, 2 — на паузе (выключено), true — «есть» без подробностей
      const vals = key => [w[key], ...streams.map(st => st.types?.[key] ?? st.state?.[key] ?? st[key])].filter(v => v !== undefined && v !== null && v !== 0 && v !== false && v !== "");
      const micVals = vals("microphone");
      const camVals = vals("camera");
      const r = {
        mic: micVals.length > 0 || attr.includes("microphone"),
        cam: camVals.length > 0 || attr.includes("camera"),
        screen: !!w.screen || attr.includes("screen") || streams.some(st => st.types?.screen || st.state?.screen),
        // выключено — только если ВСЕ источники говорят «пауза»; хоть одно «включено» — включено
        micOff: micVals.length > 0 && micVals.every(v => v === DISABLED),
        camOff: camVals.length > 0 && camVals.every(v => v === DISABLED),
      };
      // журнал для отладки плашки: что именно сообщает браузер (пишется при изменении)
      try {
        const raw = JSON.stringify({ w: { microphone: w.microphone, camera: w.camera, screen: w.screen, sharing: w.sharing, paused: w.paused }, attr,
          streams: streams.map(st => ({ mic: st.types?.microphone ?? st.state?.microphone, cam: st.types?.camera ?? st.state?.camera, devices: (st.devices || []).map(d => d.mediaSource || d.type || "").join(",") })) });
        if (rtcLogged.get(tab) !== raw) {
          rtcLogged.set(tab, raw);
          log("call bar: состояние " + raw);
        }
      } catch (e) {}
      return r;
    };
    const host_ = tab => {
      try {
        return tab.linkedBrowser.currentURI.host.replace(/^www\./, "");
      } catch (e) {
        return "";
      }
    };
    const fmt = ms => {
      const t = Math.max(0, Math.floor(ms / 1000));
      const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
      const p = n => String(n).padStart(2, "0");
      return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
    };
    // команды микрофону / камере — тем же способом, что и кнопки Firefox в индикаторе доступа
    const send = (tab, name) => {
      let n = 0;
      try {
        for (const bc of tab.linkedBrowser.browsingContext.getAllBrowsingContextsInSubtree()) {
          const actor = bc.currentWindowGlobal?.getActor("WebRTC");
          if (actor) {
            actor.sendAsyncMessage(name);
            n++;
          }
        }
      } catch (e) {
        log("call bar: " + name, e);
      }
      return n;
    };

    let timer = 0;
    let miniTimer = 0;
    const render = () => {
      const now = Date.now();
      const calls = [...gB.tabs].filter(t => {
        const st = state(t);
        const m = muted.get(t);
        // выключили микрофон/камеру — звонок всё равно идёт, плашку не прячем
        if (st.mic || st.cam || (m && (m.mic || m.cam))) {
          if (!started.has(t)) {
            started.set(t, now);
          }
          lastSeen.set(t, now);
          return true;
        }
        // сайт на миг отпустил микрофон (смена устройства, переподключение) —
        // время звонка не сбрасываем, ждём 30 секунд
        if (started.has(t) && now - (lastSeen.get(t) || 0) < 30000) {
          return false;
        }
        started.delete(t);
        lastSeen.delete(t);
        muted.delete(t);
        dismissed.delete(t);
        return false;
      });
      current = calls.find(t => t === current) || calls[calls.length - 1] || null;
      const show = !!current && current !== gB.selectedTab && !dismissed.has(current);
      setShown(show);
      doc.documentElement.toggleAttribute("fm-callbar", show);
      win.clearInterval(timer);
      if (!current) {
        return;
      }
      const st = state(current);
      const m = muted.get(current) || {};
      // настоящее состояние из браузера важнее нашей памяти (выключили на самом сайте — тоже видно)
      if (!(m.pendUntil > Date.now())) {
        // выключено = браузер поставил на паузу. Если сайт вообще не держит микрофон,
        // считаем его выключенным, только если его выключили отсюда (иначе — «включён», как было)
        m.mic = st.mic ? st.micOff : !!m.micByUs;
        m.cam = !st.cam || st.camOff;
      }
      muted.set(current, m);
      bar.dataset.kind = st.cam ? "camera" : "phone";
      site.textContent = (st.cam ? T("Видеозвонок · ") : T("Звонок · ")) + (host_(current) || current.label);
      site.title = current.label;
      // обе кнопки всегда на месте — микрофон и камера управляются независимо
      mic.hidden = false;
      cam.hidden = false;
      mic.toggleAttribute("data-off", !!m.mic);
      cam.toggleAttribute("data-off", !!m.cam);
      bar.toggleAttribute("data-mic-off", !!m.mic);
      const tick = () => {
        if (current) {
          time.textContent = fmt(Date.now() - (started.get(current) || Date.now())) + (m.mic ? " · " + T("микрофон выкл.") : "") + (m.cam && st.cam !== undefined && bar.dataset.kind === "camera" ? " · " + T("камера выкл.") : "");
        }
      };
      tick();
      if (show) {
        timer = win.setInterval(tick, 1000);
      }
    };
    const scheduleMini = () => {
      win.clearTimeout(miniTimer);
      miniTimer = win.setTimeout(() => {
        if (!bar.matches(":hover")) {
          bar.classList.add("fm-mini");
        }
      }, 6000);
    };
    bar.addEventListener("mouseenter", () => {
      win.clearTimeout(miniTimer);
      bar.classList.remove("fm-mini");
    });
    bar.addEventListener("mouseleave", scheduleMini);

    /* Микрофон и камера — каждый сам по себе.
       1) Устройство уже у сайта → пауза / продолжение средствами Firefox (как в его индикаторе доступа).
       2) Сайт сам выключил устройство (Телемост, Meet, Zoom выключают камеру целиком) →
          просим страницу нажать её собственную кнопку «Включить камеру / микрофон». */
    const pageButton = async (tab, kind, want) => {
      const out = [];
      try {
        for (const bc of tab.linkedBrowser.browsingContext.getAllBrowsingContextsInSubtree()) {
          const actor = bc.currentWindowGlobal?.getActor("FloorpPdfTweaks");
          if (actor) {
            out.push(actor.sendQuery("FM:callbtn", { kind, want }).catch(() => null));
          }
        }
      } catch (e) {
        log("call bar: кнопка сайта", e);
      }
      return (await Promise.all(out)).find(r => r && r.clicked) || null;
    };
    const toggle = async (kind, onMsg, offMsg) => {
      const tab = current;
      if (!tab) {
        return;
      }
      const st = state(tab);
      const m = muted.get(tab) || {};
      const turnOff = !m[kind];
      const shared = kind === "mic" ? st.mic : st.cam;
      let ok = false;
      if (shared) {
        ok = send(tab, turnOff ? onMsg : offMsg) > 0;
      }
      if (!ok) {
        const r = await pageButton(tab, kind, turnOff ? "off" : "on");
        ok = !!r;
        if (r) {
          log(`call bar: нажата кнопка сайта «${r.label}»`);
        }
      }
      if (!ok) {
        toast(kind === "mic" ? T("Микрофон: сайт не даёт переключить его отсюда — открываю звонок") : T("Камера: сайт не даёт переключить её отсюда — открываю звонок"), "warn");
        gB.selectedTab = tab;
        return;
      }
      m[kind] = turnOff;
      if (kind === "mic") {
        m.micByUs = turnOff;
      }
      // пока браузер не подтвердил новое состояние — показываем то, что нажали
      m.pendUntil = Date.now() + (shared ? 1500 : 4000);
      win.setTimeout(render, shared ? 1600 : 4100);
      muted.set(tab, m);
      toast(kind === "mic" ? T(turnOff ? "Микрофон выключен" : "Микрофон включен") : T(turnOff ? "Камера выключена" : "Камера включена"), "info");
      render();
    };
    mic.addEventListener("click", () => toggle("mic", "webrtc:MuteMicrophone", "webrtc:UnmuteMicrophone"));
    cam.addEventListener("click", () => toggle("cam", "webrtc:MuteCamera", "webrtc:UnmuteCamera"));
    const goTo = () => {
      if (current) {
        gB.selectedTab = current;
      }
    };
    go.addEventListener("click", goTo);
    let dragged = false;
    text.addEventListener("click", () => {
      if (!dragged) {
        goTo();
      }
    });

    /* ---- перетаскивание плашки (за кружок или надпись), позиция запоминается.
       Двойной щелчок по кружку — вернуть наверх по центру. */
    const POS = "floorp.modern.callbar.pos";
    const area = () => (doc.getElementById("tabbrowser-tabbox") || doc.getElementById("browser") || doc.documentElement).getBoundingClientRect();
    const place = () => {
      let p = null;
      try {
        p = JSON.parse(Services.prefs.getStringPref(POS, ""));
      } catch (e) {}
      const a = area();
      if (!p) {
        bar.removeAttribute("data-moved");
        bar.style.left = Math.round(a.left + a.width / 2) + "px";
        bar.style.top = Math.round(a.top + 10) + "px";
        return;
      }
      const bw = bar.offsetWidth || 300, bh = bar.offsetHeight || 44;
      bar.setAttribute("data-moved", "");
      bar.style.left = Math.round(a.left + Math.max(6, Math.min(p.x * a.width, a.width - bw - 6))) + "px";
      bar.style.top = Math.round(a.top + Math.max(6, Math.min(p.y * a.height, a.height - bh - 6))) + "px";
    };
    const startDrag = e => {
      if (e.button !== 0) {
        return;
      }
      const pr = area();
      const r = bar.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      const sx = e.clientX, sy = e.clientY;
      dragged = false;
      const move = ev => {
        if (!dragged && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) {
          return;
        }
        if (!dragged) {
          dragged = true;
          bar.classList.add("fm-drag");
          bar.setAttribute("data-moved", "");
        }
        const x = Math.max(6, Math.min(ev.clientX - pr.left - dx, pr.width - r.width - 6));
        const y = Math.max(6, Math.min(ev.clientY - pr.top - dy, pr.height - r.height - 6));
        bar.style.left = pr.left + x + "px";
        bar.style.top = pr.top + y + "px";
      };
      const up = () => {
        win.removeEventListener("mousemove", move, true);
        win.removeEventListener("mouseup", up, true);
        bar.classList.remove("fm-drag");
        if (dragged) {
          const x = (parseFloat(bar.style.left) - pr.left) / pr.width, y = (parseFloat(bar.style.top) - pr.top) / pr.height;
          Services.prefs.setStringPref(POS, JSON.stringify({ x: +x.toFixed(4), y: +y.toFixed(4) }));
          win.setTimeout(() => (dragged = false), 0);
        }
      };
      win.addEventListener("mousemove", move, true);
      win.addEventListener("mouseup", up, true);
    };
    dot.addEventListener("mousedown", startDrag);
    text.addEventListener("mousedown", startDrag);
    dot.addEventListener("dblclick", () => {
      Services.prefs.clearUserPref(POS);
      place();
      toast(T("Плашка звонка — снова сверху по центру"), "info");
    });
    dot.title = T("Перетащите, чтобы передвинуть. Двойной щелчок — вернуть на место");
    win.addEventListener("resize", place);
    place();
    hide.addEventListener("click", () => {
      if (current) {
        dismissed.add(current);
      }
      render();
    });
    // Alt+Shift+M — микрофон в звонке (из любой вкладки)
    win.addEventListener("keydown", e => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && e.code === "KeyM" && current) {
        e.preventDefault();
        e.stopPropagation();
        toggle("mic", "webrtc:MuteMicrophone", "webrtc:UnmuteMicrophone");
      }
    }, true);

    const tc = gB.tabContainer;
    const onAttr = e => {
      const changed = e.detail?.changed || [];
      if (changed.includes("sharing") || changed.includes("label") || changed.includes("busy")) {
        render();
      }
    };
    const onSelect = () => {
      render();
      if (bar.classList.contains("fm-in")) {
        bar.classList.remove("fm-mini");
        scheduleMini();
      }
    };
    tc.addEventListener("TabAttrModified", onAttr);
    tc.addEventListener("TabSelect", onSelect);
    tc.addEventListener("TabClose", () => win.setTimeout(render, 0));
    // запасная проверка: не во всех сборках вкладка сообщает об изменении доступа
    const poll = win.setInterval(render, 4000);
    onUnload.push(() => {
      tc.removeEventListener("TabAttrModified", onAttr);
      tc.removeEventListener("TabSelect", onSelect);
      win.clearInterval(poll);
      win.clearInterval(timer);
    });
    render();
  });

  safe("zoom and mute toasts", () => {
    /* ---------------- масштаб страницы и звук вкладки ---------------- */
    const gB = win.gBrowser;
    if (!gB) {
      return;
    }
    let lastBrowser = gB.selectedBrowser;
    const zoomOf = b => {
      try {
        return Math.round(win.ZoomManager.getZoomForBrowser(b) * 100);
      } catch (e) {
        return 0;
      }
    };
    let lastZoom = zoomOf(lastBrowser);
    let zoomTimer = 0;
    win.addEventListener("FullZoomChange", () => {
      win.clearTimeout(zoomTimer);
      zoomTimer = win.setTimeout(() => {
        const b = gB.selectedBrowser;
        const z = zoomOf(b);
        if (b === lastBrowser && z && z !== lastZoom) {
          toast(T("Масштаб {0}%", z), "info");
        }
        lastBrowser = b;
        lastZoom = z;
      }, 120);
    }, true);
    gB.tabContainer.addEventListener("TabSelect", () => {
      lastBrowser = gB.selectedBrowser;
      lastZoom = zoomOf(lastBrowser);
    });
    gB.tabContainer.addEventListener("TabAttrModified", e => {
      if (e.target === gB.selectedTab && (e.detail?.changed || []).includes("muted")) {
        toast(e.target.hasAttribute("muted") ? T("Звук вкладки выключен") : T("Звук вкладки включён"), "info");
      }
    });
  });

  safe("shortcuts", () => {
    /* ------------ Alt+Shift+D — дубли, Alt+Shift+Z — режим фокуса ------------ */
    win.addEventListener("keydown", e => {
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) {
        return;
      }
      if (e.code === "KeyD") {
        e.preventDefault();
        e.stopPropagation();
        const gB = win.gBrowser;
        const seen = new Set();
        const extra = [];
        // выбранная вкладка остаётся, закрываем её копии
        for (const t of [gB.selectedTab, ...gB.tabs]) {
          if (t.pinned) {
            continue;
          }
          const url = t.linkedBrowser?.currentURI?.spec;
          if (!url || url === "about:blank") {
            continue;
          }
          if (seen.has(url)) {
            if (t !== gB.selectedTab) {
              extra.push(t);
            }
          } else {
            seen.add(url);
          }
        }
        const uniq = [...new Set(extra)];
        if (uniq.length) {
          gB.removeTabs(uniq);
          toast(T("Закрыто одинаковых вкладок: {0}", uniq.length), "ok");
        } else {
          toast(T("Одинаковых вкладок нет"), "info");
        }
      } else if (e.code === "KeyZ") {
        e.preventDefault();
        e.stopPropagation();
        const on = !doc.documentElement.hasAttribute("fm-focus");
        doc.documentElement.toggleAttribute("fm-focus", on);
        toast(on ? T("Режим фокуса: Alt+Shift+Z — выйти") : T("Режим фокуса выключен"), "info");
      }
    }, true);
  });
  safe("external app dialog", () => {
    // запрос «открыть программу»: короткий вопрос, пояснение, «Другое приложение» кнопкой
    const URL = "chrome://mozapps/content/handling/permissionDialog.xhtml";
    const HTML = "http://www.w3.org/1999/xhtml";
    const CSS = `
      :root[hd-ask] :is(#description, #change-app, #remember-label[hd-own]) { display: none; }
      :root[hd-ask] dialog { padding: 20px 14px 14px; }
      .hd-ask-head { display: flex; gap: 14px; align-items: center; margin: 0 4px 14px; }
      .hd-ask-icon { flex: none; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 13px; background: var(--fm-soft, rgb(128 128 128 / .16)); color: var(--fm-accent, AccentColor); }
      .hd-ask-icon svg { width: 22px; height: 22px; }
      .hd-ask-title { margin: 0 0 3px; font: 600 16px var(--fm-font, system-ui); }
      .hd-ask-sub { margin: 0; color: var(--fm-muted, GrayText); font: 13px var(--fm-font, system-ui); }
      .hd-ask-other { appearance: none; align-self: start; margin: 0 4px 2px; padding: 6px 14px; border: 1px solid var(--fm-line, rgb(128 128 128 / .3)); border-radius: 999px; background: none; color: inherit; font: 500 13px var(--fm-font, system-ui); cursor: pointer; }
      .hd-ask-other:hover { background: var(--fm-hover, rgb(128 128 128 / .1)); }
    `;
    const build = doc => {
      const w = Cu.waiveXrays(doc.defaultView.arguments?.[0] || {});
      const p = w.principal;
      if (!p || p.addonPolicy || !doc.getElementById("warning-bar")?.hidden) {
        return;
      }
      const host = p.isContentPrincipal && p.host ? p.host.replace(/^www\./, "") : "";
      const app = w.preferredHandlerName;
      const scheme = w.handler?.type || "";
      const cs = win.getComputedStyle(win.document.documentElement);
      for (const k of cs) {
        if (k.startsWith("--fm-") && !k.startsWith("--fm-ic-")) {
          doc.documentElement.style.setProperty(k, cs.getPropertyValue(k));
        }
      }
      const wu = doc.defaultView.windowUtils;
      wu.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(CSS), wu.AUTHOR_SHEET);
      const el = (cls, text) => {
        const e = doc.createElementNS(HTML, "div");
        e.className = cls;
        if (text) {
          e.textContent = text;
        }
        return e;
      };
      const head = el("hd-ask-head");
      const words = el("");
      const sub = el("hd-ask-sub", app
        ? (host ? T("Сайт {0} хочет открыть программу на компьютере.", host) : T("Ссылка откроется в программе на компьютере."))
        : (host ? T("Сайт {0} хочет открыть ссылку {1}. Для неё нужно выбрать программу.", host, scheme) : T("Для ссылки {0} нужно выбрать программу.", scheme)));
      sub.id = "hd-ask-sub";
      words.append(el("hd-ask-title", app ? T("Открыть «{0}»?", app) : T("Открыть ссылку {0}?", scheme)), sub);
      // значок своим SVG: data:-картинки в этом окне запрещает его CSP
      const icon = el("hd-ask-icon");
      const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      for (const [k, v] of [["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "1.8"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) {
        svg.setAttribute(k, v);
      }
      const path = doc.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4");
      svg.append(path);
      icon.append(svg);
      head.append(icon, words);
      const box = doc.getElementById("description-box");
      box.prepend(head);
      doc.documentElement.setAttribute("aria-describedby", "hd-ask-sub");
      const change = doc.getElementById("change-app");
      if (change && !change.hidden) {
        const b = doc.createElementNS(HTML, "button");
        b.className = "hd-ask-other";
        b.textContent = T("Другое приложение");
        b.addEventListener("click", () => change.click());
        box.append(b);
      }
      const label = doc.getElementById("remember-label");
      if (host && label) {
        label.setAttribute("hd-own", "");
        const own = doc.createElementNS(HTML, "span");
        own.textContent = T("Больше не спрашивать для {0}", host);
        label.after(own);
      }
      const acc = doc.querySelector("dialog")?.getButton("accept");
      if (acc) {
        acc.style.setProperty("background", "var(--fm-accent, AccentColor)", "important");
        acc.style.setProperty("color", "var(--fm-on-accent, AccentColorText)", "important");
        acc.style.setProperty("border-color", "transparent", "important");
      }
      doc.documentElement.setAttribute("hd-ask", "");
    };
    const obs = {
      observe(doc) {
        if (doc.documentURI !== URL || doc.defaultView?.browsingContext?.topChromeWindow !== win) {
          return;
        }
        // окно меряет себя после mozSubdialogReady — к этому времени наши строки уже на месте
        doc.defaultView.addEventListener("DOMContentLoaded", () => {
          doc.mozSubdialogReady = new Promise(done => doc.defaultView.setTimeout(() => {
            try {
              build(doc);
            } catch (e) {
              console.error("[redesigned-fox] external app dialog:", e);
            }
            done();
          }, 0));
        }, { once: true });
      },
    };
    Services.obs.addObserver(obs, "document-element-inserted");
    onUnload.push(() => Services.obs.removeObserver(obs, "document-element-inserted"));
  });
  safe("print window", () => {
    // окно печати в стиле Hand Design: «Все настройки» всегда свёрнуты, ориентация без значков, листалка таблеткой
    const URL = "chrome://global/content/print.html";
    const PAGER = `
      :host { bottom: 20px; }
      .container { gap: 2px; padding: 4px; border: 1px solid var(--fm-line, ThreeDShadow); border-radius: 999px; background: var(--fm-menu, Canvas); box-shadow: var(--fm-pop, 0 6px 18px rgb(0 0 0 / .25)); color: var(--fm-ink, CanvasText); }
      .container::before { display: none; }
      .toolbarButton, .toolbarCenter { min-width: 34px; min-height: 34px; padding: 0; border: 0 !important; border-radius: 999px !important; }
      .toolbarButton::after { fill: currentColor; background-size: 14px; }
      .toolbarButton:hover { background: var(--fm-hover, rgb(128 128 128 / .15)); }
      .toolbarButton:hover:active { background: var(--fm-press, rgb(128 128 128 / .25)); }
      .toolbarButton:disabled { opacity: .35; background: none; }
      .toolbarCenter { padding: 0 14px; font: 600 13px var(--fm-font, system-ui); font-variant-numeric: tabular-nums; }
    `;
    const SIDE = `
      body > hr, .body-container > hr, form > hr { border-color: var(--fm-line, ThreeDShadow) !important; }
      .header-container { padding-block: 18px 12px !important; }
      #page-header { font: 700 20px var(--fm-font, system-ui) !important; }
      #sheet-count { padding: 3px 10px !important; border-radius: 999px; background: var(--fm-hover, rgb(128 128 128 / .12)); color: var(--fm-muted, GrayText) !important; font: 500 12px var(--fm-font, system-ui) !important; }
      .section-block { margin-block: 0 16px !important; }
      .block-label { margin-bottom: 7px !important; color: var(--fm-muted, GrayText) !important; font: 600 12.5px var(--fm-font, system-ui) !important; }
      select, copy-count-input input, #custom-range, input[type="number"], input[type="text"] { min-height: 36px; border: 1px solid var(--fm-line, ThreeDShadow) !important; border-radius: 12px !important; background-color: var(--fm-field, Field) !important; color: var(--fm-ink, FieldText) !important; }
      select:hover { border-color: color-mix(in srgb, var(--fm-accent, AccentColor) 45%, var(--fm-line, ThreeDShadow)) !important; }
      #more-settings > summary { border-radius: 12px; padding: 8px 10px !important; color: var(--fm-ink, CanvasText) !important; font: 600 13px var(--fm-font, system-ui) !important; }
      #more-settings > summary:hover { background: var(--fm-hover, rgb(128 128 128 / .12)); }
      #system-print a { color: var(--fm-muted, GrayText) !important; font: 12.5px var(--fm-font, system-ui) !important; text-decoration: none !important; }
      #system-print a:hover { color: var(--fm-ink, CanvasText) !important; text-decoration: underline !important; }
      #button-container button { min-height: 36px; padding-inline: 20px !important; border-radius: 999px !important; font: 600 13px var(--fm-font, system-ui) !important; }
      #print-button { background: var(--fm-accent, AccentColor) !important; color: var(--fm-on-accent, AccentColorText) !important; border-color: transparent !important; }
    `;
    const pager = () => {
      for (const el of win.document.querySelectorAll("printpreview-pagination")) {
        const root = el.shadowRoot;
        if (!root || el.hasAttribute("hd-styled")) {
          continue;
        }
        const sheet = new win.CSSStyleSheet();
        sheet.replaceSync(PAGER);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        el.setAttribute("hd-styled", "");
      }
    };
    const tidy = doc => {
      pager();
      const cs = win.getComputedStyle(win.document.documentElement);
      for (const k of cs) {
        if (k.startsWith("--fm-") && !k.startsWith("--fm-ic-")) {
          doc.documentElement.style.setProperty(k, cs.getPropertyValue(k));
        }
      }
      const wu = doc.defaultView.windowUtils;
      wu.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(SIDE), wu.AUTHOR_SHEET);
      let tries = 0;
      const step = () => {
        const summary = doc.querySelector("#more-settings > summary");
        const ready = summary && Cu.waiveXrays(summary).label;
        if (!ready) {
          if (++tries < 50) {
            doc.defaultView.setTimeout(step, 100);
          }
          return;
        }
        const details = summary.parentNode;
        if (details.open) {
          details.open = false;
          Cu.waiveXrays(summary).updateSummary?.(false);
        }
        for (const item of doc.querySelectorAll("#orientation-control > moz-segmented-control-item")) {
          item.removeAttribute("iconsrc");
        }
        pager();
      };
      step();
    };
    const obs = {
      observe(doc) {
        if (doc.documentURI === URL && doc.defaultView?.browsingContext?.topChromeWindow === win) {
          doc.defaultView.addEventListener("load", () => tidy(doc), { once: true });
        }
      },
    };
    Services.obs.addObserver(obs, "document-element-inserted");
    onUnload.push(() => Services.obs.removeObserver(obs, "document-element-inserted"));
  });
  safe("camera prompt", () => {
    // запрос камеры и микрофона: пояснение под вопросом и устройства карточками
    const CSS = `
      #webRTC-shareDevices-notification { width: 380px; }
      #webRTC-shareDevices-notification-description { font-size: 14.5px; font-weight: 600; line-height: 1.35; }
      #webRTC-shareDevices-notification-description[hd-sub]::after { content: attr(hd-sub); display: block; margin-top: 5px; color: var(--fm-muted, GrayText); font-size: 12.5px; font-weight: 400; }
      #webRTC-shareDevices-notification :is(#webRTC-selectCamera, #webRTC-selectMicrophone, #webRTC-selectSpeaker) > .webRTC-selectDevice-selector-container { gap: 10px; align-items: center; min-height: 40px; padding: 4px 12px; border-radius: 12px; background: var(--fm-hover, rgb(128 128 128 / .1)); }
      #webRTC-shareDevices-notification .webRTC-selectDevice-icon { fill: var(--fm-accent, AccentColor); }
      #webRTC-shareDevices-notification .popup-notification-bottom-content { margin-top: 6px; }
    `;
    win.windowUtils.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(CSS), win.windowUtils.AUTHOR_SHEET);
    const doc = win.document;
    const shown = id => {
      const e = doc.getElementById(id);
      return !!e && !e.hidden;
    };
    const fill = () => {
      const desc = doc.getElementById("webRTC-shareDevices-notification-description");
      if (!desc) {
        return;
      }
      const cam = shown("webRTC-selectCamera");
      const mic = shown("webRTC-selectMicrophone");
      const what = shown("webRTC-selectWindowOrScreen") ? "" : cam && mic ? T("Сайт будет видеть и слышать вас.") : cam ? T("Сайт будет видеть вас.") : mic ? T("Сайт будет слышать вас.") : "";
      if (what) {
        desc.setAttribute("hd-sub", what + " " + T("Выключить доступ можно значком в адресной строке."));
      } else {
        desc.removeAttribute("hd-sub");
      }
    };
    const panel = win.PopupNotifications?.panel;
    if (panel) {
      const on = () => win.setTimeout(fill, 0);
      panel.addEventListener("popupshowing", on);
      onUnload.push(() => panel.removeEventListener("popupshowing", on));
    }
  });
  safe("share picker", () => {
    /* выбор, что показать: вместо выпадающего списка Firefox — вкладки и карточки.
       Карточки только выбирают пункт в том же списке, превью и разрешение делает сам Firefox. */
    const CSS = `
      #webRTC-shareDevices-notification:has(#webRTC-selectWindowOrScreen[fm-share]:not([hidden])) { width: 640px; max-width: calc(100vw - 32px); }
      #webRTC-selectWindowOrScreen[fm-share] #webRTC-selectWindow-menulist { display: none; }
      .fm-share-tabs { display: flex; gap: 2px; width: fit-content; margin: 6px 0 10px; padding: 3px; border-radius: 999px; background: var(--fm-hover, rgb(128 128 128 / .14)); }
      .fm-share-tabs[hidden] { display: none; }
      .fm-share-tab { appearance: none; border: 0; border-radius: 999px; padding: 6px 14px; background: none; color: inherit; font: 500 13px var(--fm-font, system-ui); opacity: .72; cursor: pointer; }
      .fm-share-tab:hover { opacity: 1; }
      .fm-share-tab[selected] { background: var(--fm-menu, Canvas); opacity: 1; font-weight: 600; }
      .fm-share-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; max-height: 300px; overflow: auto; padding: 2px; }
      .fm-share-card { appearance: none; display: flex; flex-direction: column; gap: 8px; padding: 8px; border: 1px solid var(--fm-line, rgb(128 128 128 / .2)); border-radius: 14px; background: none; color: inherit; text-align: start; font: 500 12.5px var(--fm-font, system-ui); cursor: pointer; }
      .fm-share-card:hover { background: var(--fm-hover, rgb(128 128 128 / .1)); }
      .fm-share-card[selected] { border-color: var(--fm-accent, AccentColor); background: var(--fm-soft, rgb(128 128 128 / .14)); }
      .fm-share-icon { display: grid; place-items: center; aspect-ratio: 16 / 10; border-radius: 10px; background: var(--fm-hover, rgb(128 128 128 / .12)); }
      .fm-share-card[selected] .fm-share-icon { color: var(--fm-accent, AccentColor); }
      .fm-share-icon svg { width: 30px; height: 30px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
      .fm-share-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .fm-share-sub { margin-top: -6px; color: var(--fm-muted, GrayText); font-size: 11.5px; }
      #webRTC-preview-section webrtc-preview { border-radius: 14px; overflow: hidden; }
    `;
    win.windowUtils.loadSheetUsingURIString("data:text/css;charset=utf-8," + encodeURIComponent(CSS), win.windowUtils.AUTHOR_SHEET);
    const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">';
    const ICON = {
      screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
      window: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M6 7h.01M8.5 7h.01"/>',
      browser: '<path d="M3 8.5a2 2 0 0 1 2-2h4.5l2 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      application: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    };
    const TYPES = [["window", T("Окна")], ["screen", T("Экраны")], ["browser", T("Вкладки")], ["application", T("Приложения")]];
    let tab = null;
    let observed = null;

    const build = () => {
      const box = doc.getElementById("webRTC-selectWindowOrScreen");
      const list = doc.getElementById("webRTC-selectWindow-menulist");
      if (!box || !list) {
        return;
      }
      if (observed !== list.menupopup) {
        observed = list.menupopup;
        new win.MutationObserver(() => build()).observe(observed, { childList: true });
      }
      let ui = box.querySelector(".fm-share");
      try {
        const items = [...list.menupopup.children].filter(i => i.localName === "menuitem" && ICON[i.getAttribute("devicetype")]);
        const present = TYPES.filter(([k]) => items.some(i => i.getAttribute("devicetype") === k));
        if (box.hidden || items.length < 2 || !present.length) {
          box.removeAttribute("fm-share");
          if (ui) {
            ui.hidden = true;
          }
          return;
        }
        if (!ui) {
          ui = el("div", "fm-share");
          ui.append(el("div", "fm-share-tabs"), el("div", "fm-share-grid"));
          list.after(ui);
        }
        const sel = list.selectedItem;
        if (sel && present.some(([k]) => k === sel.getAttribute("devicetype"))) {
          tab = sel.getAttribute("devicetype");
        }
        if (!present.some(([k]) => k === tab)) {
          tab = present[0][0];
        }
        const [tabs, grid] = ui.children;
        tabs.textContent = "";
        for (const [k, label] of present) {
          const b = el("button", "fm-share-tab");
          b.textContent = label;
          b.toggleAttribute("selected", k === tab);
          b.addEventListener("click", () => {
            tab = k;
            build();
          });
          tabs.append(b);
        }
        tabs.hidden = present.length < 2;
        grid.textContent = "";
        for (const item of items.filter(i => i.getAttribute("devicetype") === tab)) {
          const card = el("button", "fm-share-card");
          card.toggleAttribute("selected", item === sel);
          card.title = item.getAttribute("label");
          const icon = el("span", "fm-share-icon");
          icon.innerHTML = SVG + ICON[tab] + "</svg>";
          const name = el("span", "fm-share-name");
          name.textContent = item.getAttribute("label");
          card.append(icon, name);
          if (tab === "window" && item.scary) {
            const sub = el("span", "fm-share-sub");
            sub.textContent = Services.appinfo.name;
            card.append(sub);
          }
          card.addEventListener("click", () => {
            list.selectedItem = item;
            item.doCommand();
            build();
          });
          grid.append(card);
        }
        ui.hidden = false;
        box.setAttribute("fm-share", "");
      } catch (e) {
        box.removeAttribute("fm-share");
        if (ui) {
          ui.hidden = true;
        }
        log("share picker", e);
      }
    };
    const popup = doc.getElementById("notification-popup");
    const onShow = () => win.setTimeout(build, 0);
    popup?.addEventListener("popupshowing", onShow);
    onUnload.push(() => popup?.removeEventListener("popupshowing", onShow));
  });
  safe("gpu switch", () => {
    /* ---- переключение видеокарты (встроенная ↔ дискретная) ----
       Windows сбрасывает графику, и открытые PDF остаются с пустыми страницами.
       Ловим сброс и просим все открытые PDF перерисоваться (сейчас и ещё раз чуть позже). */
    const gB = win.gBrowser;
    if (!gB) {
      return;
    }
    const refreshAll = () => {
      for (const tab of gB.tabs) {
        try {
          for (const bc of tab.linkedBrowser.browsingContext.getAllBrowsingContextsInSubtree()) {
            bc.currentWindowGlobal?.getActor("FloorpPdfTweaks")?.sendAsyncMessage("FM:pdf-refresh");
          }
        } catch (e) {}
      }
    };
    let lastReset = 0;
    const observer = {
      observe(subject, topic) {
        const now = Date.now();
        if (now - lastReset < 3000) {
          return;
        }
        lastReset = now;
        log("сброс графики: " + topic);
        win.setTimeout(refreshAll, 1200);
        win.setTimeout(refreshAll, 4000);
      },
    };
    const topics = ["compositor-reinitialized", "graphics-device-reset", "gpu-process-crashed"];
    for (const t of topics) {
      Services.obs.addObserver(observer, t);
    }
    onUnload.push(() => topics.forEach(t => {
      try { Services.obs.removeObserver(observer, t); } catch (e) {}
    }));
  });
})();
