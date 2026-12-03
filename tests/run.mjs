/* Прогон проверок Hand Design в тестовом браузере.
 *   powershell -File tests\start.ps1 -Browser floorp -Reinstall
 *   node tests\run.mjs            — все проверки
 *   node tests\run.mjs DNS        — только те, в названии которых есть «DNS» */
import { connect } from "./marionette.mjs";
import cases from "./cases.mjs";

const filter = process.argv[2] || "";
const list = cases.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()));
const h = await connect();
let failed = 0;
for (const c of list) {
  const t0 = Date.now();
  let r;
  try {
    r = await c.run(h);
  } catch (e) {
    r = { ok: false, info: String(e.message || e) };
  }
  if (!r.ok) failed++;
  const s = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`${r.ok ? "✓" : "✗"} ${c.name} (${s} с)`);
  if (!r.ok) console.log("    " + JSON.stringify(r.info).slice(0, 600));
}
await h.close();
console.log(failed ? `\nНе прошли: ${failed} из ${list.length}` : `\nВсе ${list.length} прошли`);
process.exit(failed ? 1 : 0);
