/* Hand Design — проверка обновлений.
 *
 * Репозиторий: github.com/WiWaSu/Hand-Design---browsers-redesign- — все версии Hand Design в одном месте
 * (папки firefox/ и chrome/, релизы Firefox — теги vX.Y.Z, Chromium — chrome-vX.Y.Z).
 * Где ищем новую версию: latest.json в корне репозитория (ветки main, master):
 *   { "version", "date", "sha256": { "exe", "zip" }, "sig" } — sig: подпись Ed25519 закрытым ключом автора
 *   (firefox/tools/sign-release.mjs). Без верной подписи о версии не сообщаем: так подменённый
 *   latest.json не выдаст себя за обновление, даже если кто-то получит доступ к репозиторию.
 * «Скачать» сам качает .exe и кладёт его в «Загрузки», только если SHA-256 совпал с подписанным.
 * Проверка — один раз при каждом запуске браузера (и по кнопке «Проверить»). Сеть делает окно браузера
 * (его fetch и таймеры), модуль хранит результат и общий для всех окон статус.
 */
import { APP_VERSION } from "resource://pdftweaks/FloorpModernStudio.sys.mjs";

export const REPO = "WiWaSu/Hand-Design---browsers-redesign-";
export const PAGE = `https://github.com/${REPO}`;
const P = "floorp.modern.update.";
// открытый ключ подписи релизов (Ed25519, 32 байта)
const PUBLIC_KEY = "g2dOgePR0FBAi9vQZ0gFqLEw8nax9TJIkvaM5544gi8=";
const HEX64 = /^[0-9a-f]{64}$/;

/* сравнить версии «1.18.0» и «1.19.2» */
export function cmp(a, b) {
  const pa = String(a).replace(/^v/, "").split(".").map(n => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, "").split(".").map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) {
      return d > 0 ? 1 : -1;
    }
  }
  return 0;
}
const VER = /^v?(\d{1,3}\.\d{1,3}\.\d{1,3})$/;

export function enabled() {
  try {
    const cfg = JSON.parse(Services.prefs.getStringPref("floorp.modern.studio", "{}"));
    return cfg.checkUpdates !== false;
  } catch (e) {
    return true;
  }
}

/* последний известный результат: { version, zip, notes, page } или null */
export function known() {
  try {
    const r = JSON.parse(Services.prefs.getStringPref(P + "latest", ""));
    if (r?.verified && VER.test(r.version) && cmp(r.version, APP_VERSION) > 0) {
      return r;
    }
  } catch (e) {}
  return null;
}

async function getJSON(win, url) {
  const ctrl = new win.AbortController();
  const t = win.setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await win.fetch(url, { signal: ctrl.signal, cache: "no-store", credentials: "omit", headers: { Accept: "application/json" } });
    if (!r.ok) {
      return null;
    }
    return await r.json();
  } catch (e) {
    return null;
  } finally {
    win.clearTimeout(t);
  }
}

const raw = (branch, path) => `https://raw.githubusercontent.com/${REPO}/${branch}/${path}`;
const blob = (branch, path) => `https://github.com/${REPO}/blob/${branch}/${path}`;
// ссылки «Скачать» и «Что нового» — только на страницы этого репозитория, иначе — на список релизов
const ours = (url, fallback = `${PAGE}/releases`) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.href.startsWith(PAGE + "/") ? u.href : fallback;
  } catch {
    return fallback;
  }
};

/* подпись latest.json: версия, дата и SHA-256 файлов, подписанные ключом автора */
async function signed(win, j) {
  try {
    const subtle = win.crypto.subtle;
    const key = await subtle.importKey("raw", Uint8Array.fromBase64(PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
    const msg = new TextEncoder().encode(["hand-design-release", j.version, j.date, j.sha256?.exe || "", j.sha256?.zip || ""].join("\n"));
    return await subtle.verify({ name: "Ed25519" }, key, Uint8Array.fromBase64(String(j.sig || "")), msg);
  } catch (e) {
    return false;
  }
}

async function lookup(win) {
  let unsigned = false;
  for (const branch of ["main", "master"]) {
    const j = await getJSON(win, raw(branch, "latest.json"));
    if (!j || !VER.test(String(j.version || ""))) {
      continue;
    }
    if (!HEX64.test(String(j.sha256?.exe || "")) || !(await signed(win, j))) {
      unsigned = true;
      continue;
    }
    const v = String(j.version).replace(/^v/, "");
    return {
      version: v,
      date: String(j.date || ""),
      exe: `${PAGE}/releases/download/v${v}/Hand-Design-Setup-v${v}.exe`,
      sha256: String(j.sha256.exe),
      zip: ours(`${PAGE}/releases/tag/v${v}`),
      notes: ours(/^https:\/\//.test(j.notes || "") ? j.notes : blob(branch, `release-notes/firefox/v${v}.md`)),
      page: PAGE,
      source: "latest.json",
      verified: true,
    };
  }
  return unsigned ? { unsigned: true } : null;
}

/* скачать .exe новой версии и проверить SHA-256 по только что проверенной подписи; в «Загрузки» — только совпавший */
export async function download(win) {
  const r = await lookup(win);
  if (!r?.verified) {
    return { error: r?.unsigned ? "подпись обновления не прошла проверку" : "нет ответа от GitHub" };
  }
  if (cmp(r.version, APP_VERSION) <= 0) {
    return { error: "новой версии нет" };
  }
  const ctrl = new win.AbortController();
  const t = win.setTimeout(() => ctrl.abort(), 120000);
  try {
    const res = await win.fetch(r.exe, { signal: ctrl.signal, cache: "no-store", credentials: "omit" });
    if (!res.ok) {
      return { error: "не удалось скачать: " + res.status };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > 50 * 1024 * 1024) {
      return { error: "файл слишком большой" };
    }
    const sum = [...new Uint8Array(await win.crypto.subtle.digest("SHA-256", bytes))].map(b => b.toString(16).padStart(2, "0")).join("");
    if (sum !== r.sha256) {
      return { error: "файл не совпал с подписанной контрольной суммой — он не сохранён" };
    }
    const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
    const path = PathUtils.join(await Downloads.getPreferredDownloadsDirectory(), `Hand-Design-Setup-v${r.version}.exe`);
    await IOUtils.write(path, bytes);
    try {
      const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
      f.initWithPath(path);
      f.reveal();
    } catch (e) {}
    return { ok: true, path, version: r.version };
  } catch (e) {
    return { error: String(e) };
  } finally {
    win.clearTimeout(t);
  }
}

let running = null;
let checked = false;
/* проверить. force — даже если в этом запуске браузера уже проверяли. Возвращает { latest, newer, error } */
export function check(win, { force = false } = {}) {
  if (running) {
    return running;
  }
  const now = Math.floor(Date.now() / 1000);
  if (!force) {
    if (!enabled()) {
      return Promise.resolve({ latest: null, newer: false, skipped: true });
    }
    if (checked) {
      const k = known();
      return Promise.resolve({ latest: k, newer: !!k, cached: true });
    }
  }
  running = (async () => {
    try {
      const r = await lookup(win);
      checked = true;
      Services.prefs.setIntPref(P + "lastCheck", now);
      if (!r) {
        return { latest: null, newer: false, error: "нет ответа от GitHub" };
      }
      if (r.unsigned) {
        return { latest: null, newer: false, error: "подпись обновления не прошла проверку" };
      }
      Services.prefs.setStringPref(P + "latest", JSON.stringify(r));
      return { latest: r, newer: cmp(r.version, APP_VERSION) > 0 };
    } catch (e) {
      return { latest: null, newer: false, error: String(e) };
    } finally {
      running = null;
    }
  })();
  return running;
}

/* «не напоминать об этой версии» */
export function skip(version) {
  Services.prefs.setStringPref(P + "skip", String(version));
}
export function skipped(version) {
  try {
    return Services.prefs.getStringPref(P + "skip", "") === String(version);
  } catch (e) {
    return false;
  }
}

export { APP_VERSION };
