/* Где на вкладках щелчок не попадает во вкладку: проход по сетке точек над каждой вкладкой. */
import { connect, onlyTabs } from "./marionette.mjs";

const h = await connect();
const mode = process.argv[2] || "";
await h.chrome();
if (mode) { await h.js(`Services.prefs.setBoolPref("sidebar.revamp", true); Services.prefs.setBoolPref("sidebar.verticalTabs", true);`); await h.sleep(2000); if (mode === "narrow") { await h.js(`SidebarController._state.launcherExpanded = false;`); await h.sleep(1000); } } else { await h.js(`Services.prefs.setBoolPref("sidebar.verticalTabs", false);`); await h.sleep(1500); }
await onlyTabs(h, ["https://example.com/", "https://example.org/", "resource://handdesign/notes.html", "chrome://fmstudio/content/studio.html"]);
await h.chrome();
const r = await h.js(`
  const out = [];
  for (const tab of gBrowser.tabs) {
    const b = tab.getBoundingClientRect();
    const misses = {};
    let total = 0, miss = 0;
    for (let fy = 0.05; fy < 1; fy += 0.1) for (let fx = 0.02; fx < 1; fx += 0.04) {
      const x = b.left + b.width * fx, y = b.top + b.height * fy;
      const el = document.elementFromPoint(x, y);
      total++;
      const hit = el && (el === tab || tab.contains(el) || el.closest?.(".tabbrowser-tab") === tab);
      if (!hit) { miss++; const k = (el ? el.localName + "." + String(el.className).split(" ")[0] : "null"); misses[k] = (misses[k] || 0) + 1; }
    }
    out.push({ tab: tab.label.slice(0, 16), rect: [b.left, b.top, b.width, b.height].map(Math.round), group: !!tab.group, miss: miss + "/" + total, misses });
  }
  return { vertical: gBrowser.tabContainer.getAttribute("orient"), out };`);
console.log(JSON.stringify(r, null, 1));
await h.close();
