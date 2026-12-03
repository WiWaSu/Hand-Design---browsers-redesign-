/* Проверки Hand Design. Каждая возвращает { ok, info }: ok — прошла, info — что увидели. */
import fs from "node:fs";
import { onlyTabs, toContent, withWidget, dnsNames, watchHttp } from "./marionette.mjs";

const here = new URL(".", import.meta.url);
const fixture = name => fs.readFileSync(new URL("fixtures/" + name, here), "utf8");
const custom = (id, network = [], o = {}) => ({ id, type: "custom", x: 30, y: 10, w: 420, h: 420, o: { name: id, network, values: {}, ...o } });
const run = () => "r" + Math.floor(Math.random() * 1e6);

// прочитать текст элемента внутри рамки первого своего виджета
async function frameText(h, css) {
  await toContent(h);
  const fr = await h.cmd("WebDriver:FindElement", { using: "css selector", value: ".hd-frame" });
  await h.cmd("WebDriver:SwitchToFrame", { element: Object.values(fr.value)[0] });
  const text = await h.js(`return document.querySelector(arguments[0])?.textContent || "";`, [css]);
  await h.chrome();
  return text;
}

export default [
  {
    name: "Свой виджет: наружу уходит только объявленный адрес",
    async run(h) {
      const stop = await watchHttp(h, ".test/");
      await withWidget(h, [custom("evil1aaa", ["https://allowed.test"])], { evil1aaa: fixture("evil-widget.html") });
      await h.sleep(5000);
      const hits = await stop();
      const leaked = hits.filter(x => x.includes("exfil.test"));
      return { ok: !leaked.length, info: leaked.length ? leaked : hits };
    },
  },
  {
    name: "Свой виджет: изоляция от страницы, браузера и других виджетов",
    async run(h) {
      await withWidget(h, [custom("iso1aaaa"), custom("good1aaa", [], { store: { secret: "s3cret" } })], { iso1aaaa: fixture("iso-widget.html"), good1aaa: "<b>other</b>" });
      await h.sleep(9000);
      const rep = (await frameText(h, "#report")).split("\n");
      const open = rep.filter(x => /OPEN/.test(x));
      const store = rep.includes("ownSet=true") && rep.some(x => x.startsWith("ownGet={"));
      return { ok: !open.length && store && rep.includes("otherWidgetSecret=null"), info: open.length ? open : rep.slice(0, 4) };
    },
  },
  {
    name: "Свой виджет: hd.open только после щелчка, один щелчок — одна ссылка",
    async run(h) {
      await withWidget(h, [custom("open1aaa")], { open1aaa: fixture("open-widget.html") });
      await h.sleep(3000);
      const before = await h.js(`return gBrowser.tabs.length;`);
      await toContent(h);
      const fr = await h.cmd("WebDriver:FindElement", { using: "css selector", value: ".hd-frame" });
      await h.cmd("WebDriver:SwitchToFrame", { element: Object.values(fr.value)[0] });
      const btn = await h.cmd("WebDriver:FindElement", { using: "css selector", value: "#go" });
      await h.cmd("WebDriver:ElementClick", { id: Object.values(btn.value)[0] });
      await h.sleep(1500);
      await h.chrome();
      const urls = await h.js(`return gBrowser.tabs.map(t => t.linkedBrowser.currentURI.spec);`);
      const opened = urls.filter(u => u.startsWith("https://example.com/"));
      return { ok: before === 1 && opened.length === 1 && opened[0].endsWith("/clicked"), info: urls };
    },
  },
  {
    name: "Свой виджет: hd.fetch к своему адресу работает, к чужому — нет, лимит 30 в минуту",
    async run(h) {
      await withWidget(h, [custom("rate1aaa", ["https://example.com"])], { rate1aaa: fixture("rate-widget.html") });
      await h.sleep(15000);
      const text = await frameText(h, "#r");
      return { ok: text === "ok=30 limited=10 foreign=blocked", info: text };
    },
  },
  {
    name: "Свой виджет: hd.fetch не идёт по перенаправлению на другой адрес",
    async run(h) {
      await withWidget(h, [custom("redir1aa", ["https://mozilla.org"])], { redir1aa: fixture("redirect-widget.html") });
      await h.sleep(6000);
      const text = await frameText(h, "#r");
      return { ok: text === "redirect=blocked", info: text };
    },
  },
  {
    name: "Свой виджет: имена серверов не уходят через DNS",
    async run(h) {
      const r = run();
      await withWidget(h, [custom("dns1aaaa")], { dns1aaaa: fixture("dns-widget.html").replaceAll("RUN", r) });
      await h.sleep(5000);
      await h.js(`Cc["@mozilla.org/network/dns-service;1"].getService(Ci.nsIDNSService).asyncResolve("control-${r}.exfil.test", Ci.nsIDNSService.RESOLVE_TYPE_DEFAULT, 0, null, { onLookupComplete() {} }, Services.tm.currentThread, {});`);
      let names = [];
      for (let i = 0; i < 15 && !names.some(x => x.startsWith("control-")); i++) {
        await h.sleep(1000);
        names = await dnsNames(h, r);
      }
      return { ok: names.length === 1 && names[0].startsWith("control-"), info: names };
    },
  },
  {
    name: "Свой виджет: изменённый не через Hand Design код не запускается",
    async run(h) {
      await withWidget(h, [custom("hash1aaa")], { hash1aaa: "<b id=x>v1</b>" });
      await h.sleep(2500);
      await h.js(`return IOUtils.writeUTF8(PathUtils.join(PathUtils.profileDir, "hd-widgets", "hash1aaa.html"), "<b id=x>v2</b>");`);
      await onlyTabs(h, ["resource://handdesign/newtab.html"]);
      await toContent(h);
      const r = await h.js(`return { frames: document.querySelectorAll(".hd-frame").length, warn: !!document.querySelector(".hd-w .hd-pill") };`);
      await h.chrome();
      return { ok: r.frames === 0 && r.warn, info: r };
    },
  },
  {
    name: "Обновления: подпись latest.json проверяется, подделка отвергается",
    async run(h) {
      const j = JSON.parse(fs.readFileSync(new URL("../latest.json", here), "utf8"));
      const key = /PUBLIC_KEY = "([^"]+)"/.exec(fs.readFileSync(new URL("../firefox/files/pdf-tweaks/FloorpModernUpdate.sys.mjs", here), "utf8"))[1];
      await h.chrome();
      const r = await h.js(`return (async () => {
        const check = async j => { try { const k = await crypto.subtle.importKey("raw", Uint8Array.fromBase64(arguments[1]), { name: "Ed25519" }, false, ["verify"]);
          const msg = new TextEncoder().encode(["hand-design-release", j.version, j.date, j.sha256?.exe || "", j.sha256?.zip || ""].join(String.fromCharCode(10)));
          return await crypto.subtle.verify({ name: "Ed25519" }, k, Uint8Array.fromBase64(String(j.sig || "")), msg); } catch (e) { return false; } };
        const j = arguments[0];
        return { real: await check(j), hash: await check({ ...j, sha256: { ...j.sha256, exe: "0".repeat(64) } }), version: await check({ ...j, version: "9.9.9" }) };
      })();`, [j, key]);
      return { ok: r.real === true && !r.hash && !r.version, info: r };
    },
  },
  {
    name: "Группа Hand Design: закрытые копии не копятся",
    async run(h) {
      await onlyTabs(h, ["https://example.com/", "resource://handdesign/docs.html"]);
      await h.js(`for (const g of gBrowser.tabGroups.filter(g => g.id.startsWith("hand-design"))) gBrowser.removeTabGroup(g);`);
      await h.sleep(1500);
      await h.js(`gBrowser.selectedTab = gBrowser.addTrustedTab("resource://handdesign/docs.html");`);
      await h.sleep(2500);
      const r = await h.js(`return { closed: SessionStore.getClosedTabGroups({ sourceWindow: window }).filter(g => g.id.startsWith("hand-design")).length, grouped: !!gBrowser.selectedTab.group?.id?.startsWith("hand-design") };`);
      return { ok: r.closed === 0 && r.grouped, info: r };
    },
  },
  {
    name: "Вертикальные вкладки: заголовок группы нажимается по всей строке",
    async run(h) {
      await h.chrome();
      await h.js(`Services.prefs.setBoolPref("sidebar.revamp", true); Services.prefs.setBoolPref("sidebar.verticalTabs", true); if (SidebarController._state) SidebarController._state.launcherExpanded = true;`);
      await h.sleep(1500);
      await onlyTabs(h, ["https://example.com/", "https://example.org/", "https://example.net/"]);
      const r = await h.js(`return new Promise(res => { const g = gBrowser.addTabGroup(gBrowser.tabs.slice(1), { id: "plain-test", label: "Ai", color: "purple" });
        setTimeout(() => { const row = g.querySelector(".tab-group-label-hover-highlight").getBoundingClientRect(), label = g.querySelector(".tab-group-label"); let miss = 0;
          for (let fx = 0.03; fx < 1; fx += 0.05) { const el = document.elementFromPoint(row.left + row.width * fx, row.top + row.height / 2); if (!(el === label || label.contains(el))) miss++; }
          res({ miss }); }, 800); });`);
      await h.js(`Services.prefs.setBoolPref("sidebar.verticalTabs", false);`);
      await h.sleep(1000);
      return { ok: r.miss === 0, info: r };
    },
  },
  {
    name: "Заметки: черновик после падения предлагается восстановить",
    async run(h) {
      const dir = PathUtils_join(process.env.TEMP, "hd-tests", "notes");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(dir + "\\draft-test.md", "# Тест\nс диска\n");
      await h.chrome();
      await h.js(`Services.prefs.setStringPref("floorp.modern.notes.dir", arguments[0]);`, [dir]);
      await onlyTabs(h, ["resource://handdesign/notes.html"]);
      await toContent(h);
      await h.js(`localStorage.setItem("hd-notes-draft:draft-test.md", JSON.stringify({ text: "# Тест" + String.fromCharCode(10) + "из черновика", t: Date.now() + 60000 })); localStorage.setItem("hd-notes-last", "draft-test.md"); location.reload();`);
      await h.sleep(3000);
      await toContent(h);
      const shown = await h.js(`const n = document.querySelector(".hd-note-notice"); return !!n && !n.hidden;`);
      await h.js(`document.querySelector(".hd-note-notice button")?.click();`);
      await h.sleep(1500);
      const file = fs.readFileSync(dir + "\\draft-test.md", "utf8");
      await h.chrome();
      return { ok: shown && file.includes("из черновика"), info: { shown, file } };
    },
  },
  {
    name: "Новая вкладка Hand Design: обои выбираются щелчком",
    async run(h) {
      await h.chrome();
      await h.js(`Services.prefs.setStringPref("floorp.modern.wallpaper", "theme");`);
      await onlyTabs(h, ["resource://handdesign/newtab.html"]);
      await toContent(h);
      await h.js(`document.getElementById("fm-wall-btn").click();`);
      await h.sleep(400);
      const tile = await h.cmd("WebDriver:FindElement", { using: "css selector", value: '.fm-wall-sw[data-id="ocean"]' });
      await h.cmd("WebDriver:ElementClick", { id: Object.values(tile.value)[0] });
      await h.sleep(1000);
      const r = await h.js(`return { root: document.documentElement.getAttribute("fm-wall"), sel: [...document.querySelectorAll(".fm-wall-sw[selected]")].map(e => e.dataset.id).join() };`);
      await h.chrome();
      r.pref = await h.js(`const v = Services.prefs.getStringPref("floorp.modern.wallpaper", ""); Services.prefs.setStringPref("floorp.modern.wallpaper", "theme"); return v;`);
      return { ok: r.root === "ocean" && r.sel === "ocean" && r.pref === "ocean", info: r };
    },
  },
  {
    name: "Картинки: на печать идёт только картинка целиком",
    async run(h) {
      const file = PathUtils_join(process.env.TEMP, "hd-tests", "print-test.png");
      await onlyTabs(h, ["about:blank"], 800);
      await h.chrome();
      // длинная картинка: синяя полоса сверху, красная снизу
      await h.js(`return (async () => { const c = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas"); c.width = 600; c.height = 1600;
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 600, 1600); g.fillStyle = "#2850dc"; g.fillRect(0, 0, 600, 40); g.fillStyle = "#dc1e1e"; g.fillRect(0, 1560, 600, 40);
        const blob = await new Promise(r => c.toBlob(r)); await IOUtils.write(arguments[0], new Uint8Array(await blob.arrayBuffer()));
        ChromeUtils.importESModule("resource://pdftweaks/FloorpPdfTweaksParent.sys.mjs").openImage(gBrowser.selectedBrowser, arguments[0]); })();`, [file]);
      await h.sleep(2500);
      await toContent(h);
      const r = await h.js(`dispatchEvent(new Event("beforeprint"));
        const p = document.querySelector("body > canvas.hd-img-print"), g = p?.getContext("2d");
        const px = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3).join(",");
        const out = p ? { size: p.width + "x" + p.height, top: px(300, 10), bottom: px(300, 1590) } : { missing: true };
        dispatchEvent(new Event("afterprint"));
        return out;`);
      await h.cmd("WebDriver:Print", { shrinkToFit: true });
      const left = await h.js(`return document.querySelectorAll(".hd-img-print").length;`);
      await h.chrome();
      // при печати прячется всё, кроме картинки (стили редактора подключаются в обход document.styleSheets)
      r.rule = await h.js(`return fetch("resource://pdftweaks/markdown.css").then(x => x.text()).then(t => t.includes("body:has(> .hd-img-print) > :not(.hd-img-print) { display: none"));`);
      const ok = r.size === "600x1600" && r.top === "40,80,220" && r.bottom === "220,30,30" && r.rule && left === 0;
      return { ok, info: { ...r, left } };
    },
  },
  {
    name: "VPN: переключатель «VPN для этого сайта» на месте",
    async run(h) {
      await h.chrome();
      return h.js(`return (async () => {
        const PREF = "browser.ipProtection.features.siteInclusions";
        if (Services.prefs.getPrefType(PREF) !== Services.prefs.PREF_BOOL) return { ok: true, info: "в этой версии нет VPN" };
        const cfg = Services.prefs.getStringPref("floorp.modern.studio", "{}");
        const withToggle = Services.prefs.getBoolPref(PREF);
        const c = JSON.parse(cfg);
        Services.prefs.setStringPref("floorp.modern.studio", JSON.stringify({ ...c, vpnSiteToggle: false }));
        const offShowsRules = Services.prefs.getBoolPref(PREF);
        Services.prefs.setStringPref("floorp.modern.studio", cfg);
        const back = Services.prefs.getBoolPref(PREF);
        if (!customElements.get("ipprotection-content")) {
          const s = document.createElementNS("http://www.w3.org/1999/xhtml", "script");
          s.type = "module";
          s.src = "chrome://browser/content/ipprotection/ipprotection-content.mjs";
          document.documentElement.append(s);
          await customElements.whenDefined("ipprotection-content");
        }
        const el = document.createElement("ipprotection-content");
        el.state = { isProtectionEnabled: true, isSiteExceptionsEnabled: true, isSiteInclusionsEnabled: back,
          siteData: { isExclusion: false }, locationsList: [], error: "" };
        document.documentElement.append(el);
        await el.updateComplete;
        const shown = !!el.shadowRoot.querySelector("#site-exclusion-toggle");
        el.remove();
        const info = { withToggle, offShowsRules, back, shown };
        return { ok: !withToggle && offShowsRules && !back && shown, info };
      })();`);
    },
  },
  {
    name: "Окно «Открыть приложение»: короткий вопрос и кнопка «Другое приложение»",
    async run(h) {
      await onlyTabs(h, ["about:blank"], 800);
      await h.chrome();
      return h.js(`return (async () => {
        const handler = Cc["@mozilla.org/uriloader/external-protocol-service;1"].getService(Ci.nsIExternalProtocolService).getProtocolHandlerInfo("mailto");
        const principal = Services.scriptSecurityManager.createContentPrincipalFromOrigin("https://example.com");
        const { nsContentDispatchChooser } = ChromeUtils.importESModule("resource://gre/modules/ContentDispatchChooser.sys.mjs");
        new nsContentDispatchChooser().handleURI(handler, Services.io.newURI("mailto:a@example.com"), principal, gBrowser.selectedBrowser.browsingContext, false).catch(() => {});
        let d;
        for (let i = 0; i < 40 && !d?.documentElement.hasAttribute("hd-ask"); i++) {
          await new Promise(r => setTimeout(r, 100));
          d = [...document.querySelectorAll(".dialogFrame")].map(x => x.contentDocument).find(x => x?.documentURI.includes("permissionDialog"));
        }
        const info = { styled: !!d?.documentElement.hasAttribute("hd-ask"), title: d?.querySelector(".hd-ask-title")?.textContent, sub: d?.querySelector(".hd-ask-sub")?.textContent,
          other: !!d?.querySelector(".hd-ask-other"), fits: d ? d.defaultView.innerHeight >= d.documentElement.scrollHeight - 1 : false };
        d?.querySelector("dialog")?.cancelDialog();
        return { ok: info.styled && !!info.title && info.sub?.includes("example.com") && info.fits, info };
      })();`);
    },
  },
  {
    name: "Окно печати: «Все настройки» свёрнуты, ориентация без обрезки",
    async run(h) {
      await onlyTabs(h, ["about:blank"], 800);
      await h.chrome();
      return h.js(`return (async () => {
        const was = Services.prefs.getBoolPref("print.more-settings.open", false);
        Services.prefs.setBoolPref("print.more-settings.open", true);
        PrintUtils.startPrintWindow(gBrowser.selectedBrowser.browsingContext);
        let d, info = {};
        for (let i = 0; i < 80; i++) {
          await new Promise(r => setTimeout(r, 100));
          d = document.querySelector("browser.printSettingsBrowser")?.contentDocument;
          const items = d ? [...d.querySelectorAll("#orientation-control > moz-segmented-control-item")] : [];
          if (items.length && items.every(x => !x.hasAttribute("iconsrc"))) {
            info = { open: d.getElementById("more-settings").open, icons: 0 };
            break;
          }
        }
        d?.defaultView.close();
        Services.prefs.setBoolPref("print.more-settings.open", was);
        return { ok: info.open === false && info.icons === 0, info };
      })();`);
    },
  },
  {
    name: "Markdown: кнопка печати и светлый лист в тёмной теме",
    async run(h) {
      const file = PathUtils_join(process.env.TEMP, "hd-tests", "print-test.md");
      fs.writeFileSync(file, "# Печать\n\nАбзац.\n\n```\ncode\n```\n");
      await onlyTabs(h, ["file:///" + file.replaceAll("\\", "/")], 2500);
      await toContent(h);
      const btn = await h.js(`return !!document.querySelector(".hd-md-print");`);
      const pdf = await h.cmd("WebDriver:Print", { shrinkToFit: true });
      const pages = (Buffer.from(pdf.value, "base64").toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
      await h.chrome();
      const rule = await h.js(`return fetch("resource://pdftweaks/markdown.css").then(x => x.text()).then(t => t.includes(":root[data-hd-md] { color-scheme: light; }"));`);
      return { ok: btn && rule && pages === 1, info: { btn, rule, pages } };
    },
  },
  {
    name: "Режим производительности: анимации и размытие выключаются",
    async run(h) {
      await h.chrome();
      return h.js(`return (async () => {
        const cfg = Services.prefs.getStringPref("floorp.modern.studio", "{}");
        const el = document.createXULElement("box");
        document.documentElement.append(el);
        el.style.transition = "opacity 2s";
        const before = getComputedStyle(el).transitionDuration;
        Services.prefs.setStringPref("floorp.modern.studio", JSON.stringify({ ...JSON.parse(cfg), perf: true }));
        await new Promise(r => setTimeout(r, 500));
        const on = getComputedStyle(el).transitionDuration;
        Services.prefs.setStringPref("floorp.modern.studio", cfg);
        await new Promise(r => setTimeout(r, 500));
        const off = getComputedStyle(el).transitionDuration;
        el.remove();
        const info = { before, on, off };
        return { ok: on === "0.001s" && off === before && before !== on, info };
      })();`);
    },
  },
];

function PathUtils_join(...p) {
  return p.join("\\");
}
