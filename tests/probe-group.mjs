/* Заголовок обычной группы в вертикальных вкладках: какая часть ряда нажимается. */
import { connect, onlyTabs } from "./marionette.mjs";
const h = await connect();
await h.chrome();
await h.js(`Services.prefs.setBoolPref("sidebar.revamp", true); Services.prefs.setBoolPref("sidebar.verticalTabs", true); SidebarController._state && (SidebarController._state.launcherExpanded = true);`);
await h.sleep(1500);
await onlyTabs(h, ["https://example.com/", "https://example.org/", "https://example.net/"]);
await h.chrome();
const r = await h.js(`
  const t = gBrowser.tabs.slice(1);
  const g = gBrowser.addTabGroup(t, { id: "plain-test", label: "Ai", color: "purple" });
  return new Promise(res => setTimeout(() => {
    const row = g.querySelector(".tab-group-label-hover-highlight"), label = g.querySelector(".tab-group-label");
    const b = row.getBoundingClientRect(), l = label.getBoundingClientRect();
    let ok = 0, miss = 0;
    for (let fx = 0.03; fx < 1; fx += 0.05) { const el = document.elementFromPoint(b.left + b.width * fx, b.top + b.height / 2); if (el === label || label.contains(el)) ok++; else miss++; }
    res({ row: [b.left, b.width].map(Math.round), label: [l.left, l.width].map(Math.round), ok, miss });
  }, 800));`);
console.log(JSON.stringify(r));
await h.close();
