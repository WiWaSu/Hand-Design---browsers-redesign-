/* Минимальный клиент Marionette (порт 2828) и помощники для проверок Hand Design. */
import net from "node:net";

export async function connect() {
  const sock = net.connect(2828, "127.0.0.1");
  let buf = Buffer.alloc(0);
  const waiters = [];
  sock.on("data", d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      const colon = buf.indexOf(58);
      if (colon < 0) return;
      const len = parseInt(buf.subarray(0, colon).toString(), 10);
      if (buf.length < colon + 1 + len) return;
      const msg = JSON.parse(buf.subarray(colon + 1, colon + 1 + len).toString("utf8"));
      buf = buf.subarray(colon + 1 + len);
      waiters.shift()(msg);
    }
  });
  const next = () => new Promise(r => waiters.push(r));
  let id = 0;
  const cmd = async (name, params = {}) => {
    const p = next();
    const body = Buffer.from(JSON.stringify([0, ++id, name, params]), "utf8");
    sock.write(body.length + ":");
    sock.write(body);
    const [, , err, res] = await p;
    if (err) throw new Error(name + ": " + JSON.stringify(err).slice(0, 300));
    return res;
  };
  await next();
  await cmd("WebDriver:NewSession", { capabilities: {} });
  const h = {
    cmd,
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    chrome: () => cmd("Marionette:SetContext", { value: "chrome" }),
    content: () => cmd("Marionette:SetContext", { value: "content" }),
    js: (script, args = []) => cmd("WebDriver:ExecuteScript", { script, args }).then(r => r.value),
    close: async () => {
      await cmd("WebDriver:DeleteSession").catch(() => {});
      sock.end();
    },
  };
  return h;
}

// оставить только эти вкладки
export async function onlyTabs(h, urls, wait = 3000) {
  await h.chrome();
  await h.js(`
    const keep = [];
    for (const u of arguments[0]) keep.push(gBrowser.addTrustedTab(u));
    for (const x of [...gBrowser.tabs]) if (!keep.includes(x)) gBrowser.removeTab(x);
    gBrowser.selectedTab = keep.at(-1);
  `, [urls]);
  await h.sleep(wait);
}

// перейти в содержимое выбранной вкладки
export async function toContent(h) {
  await h.content();
  const hs = await h.cmd("WebDriver:GetWindowHandles");
  await h.chrome();
  const cur = await h.js(`return gBrowser.tabs.indexOf(gBrowser.selectedTab);`);
  await h.content();
  await h.cmd("WebDriver:SwitchToWindow", { handle: hs[cur], focus: true });
}

// положить свой виджет в профиль и открыть новую вкладку Hand Design с ним
export async function withWidget(h, items, files) {
  await h.chrome();
  await h.js(`return (async () => {
    const dir = PathUtils.join(PathUtils.profileDir, "hd-widgets");
    await IOUtils.makeDirectory(dir, { ignoreExisting: true });
    for (const [id, code] of Object.entries(arguments[0])) await IOUtils.writeUTF8(PathUtils.join(dir, id + ".html"), code);
    Services.prefs.setStringPref("floorp.modern.widgets", JSON.stringify({ grid: true, items: arguments[1] }));
  })();`, [files, items]);
  await h.sleep(400);
  await onlyTabs(h, ["resource://handdesign/newtab.html"]);
}

// имена в кэше DNS браузера, содержащие метку
export async function dnsNames(h, mark) {
  await h.chrome();
  return h.js(`return new Promise(res => Cc["@mozilla.org/network/dashboard;1"].getService(Ci.nsIDashboard).requestDNSInfo(d => res([...new Set((d.entries || []).map(e => e.hostname).filter(x => x.includes(arguments[0])))])));`, [mark]);
}

// HTTP-запросы браузера, адрес которых содержит метку (ловим с момента вызова start)
export async function watchHttp(h, mark) {
  await h.chrome();
  await h.js(`const mark = arguments[0]; window.__hdHits = []; if (window.__hdObs) Services.obs.removeObserver(window.__hdObs, "http-on-modify-request");
    window.__hdObs = { observe(s) { try { const u = s.QueryInterface(Ci.nsIChannel).URI.spec; if (u.includes(mark)) window.__hdHits.push(u); } catch (e) {} } };
    Services.obs.addObserver(window.__hdObs, "http-on-modify-request");`, [mark]);
  return async () => {
    await h.chrome();
    return h.js(`return [...new Set(window.__hdHits)].sort();`);
  };
}
