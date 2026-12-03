#!/usr/bin/env node
/* Подпись релиза Hand Design (Ed25519).
 *
 *   node firefox/tools/sign-release.mjs keygen   — один раз: создать ключ вне репозитория и показать открытый ключ
 *   node firefox/tools/sign-release.mjs sign     — при выпуске: подписать latest.json (версия, дата, SHA-256 exe и zip)
 *
 * Закрытый ключ лежит в %USERPROFILE%\.hand-design\release-signing-key.pem и в репозиторий не попадает.
 * Открытый ключ вписан в firefox/files/pdf-tweaks/FloorpModernUpdate.sys.mjs (PUBLIC_KEY): браузер проверяет им подпись. */
import { createHash, createPrivateKey, generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const keyDir = path.join(os.homedir(), ".hand-design");
const keyFile = path.join(keyDir, "release-signing-key.pem");

// подписываемый текст: тот же собирает браузер при проверке
export const message = j => ["hand-design-release", j.version, j.date, j.sha256?.exe || "", j.sha256?.zip || ""].join("\n");

const cmd = process.argv[2];
if (cmd === "keygen") {
  if (fs.existsSync(keyFile)) {
    console.error("Ключ уже есть: " + keyFile + ". Новый ключ сделает старые подписи недействительными — удалите файл вручную, если это нужно.");
    process.exit(1);
  }
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  fs.mkdirSync(keyDir, { recursive: true });
  fs.writeFileSync(keyFile, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
  const raw = publicKey.export({ type: "spki", format: "der" }).subarray(-32);
  console.log("Закрытый ключ: " + keyFile + " (сделайте резервную копию, в репозиторий не кладите)");
  console.log("PUBLIC_KEY = " + raw.toString("base64"));
} else if (cmd === "sign") {
  const key = createPrivateKey(fs.readFileSync(keyFile));
  const file = path.join(root, "latest.json");
  const j = JSON.parse(fs.readFileSync(file, "utf8"));
  const rel = path.join(root, "releases", "firefox");
  const sum = name => createHash("sha256").update(fs.readFileSync(path.join(rel, name))).digest("hex");
  j.sha256 = { exe: sum(`Hand-Design-Setup-v${j.version}.exe`), zip: sum(`Hand-Design-v${j.version}.zip`) };
  j.sig = sign(null, Buffer.from(message(j), "utf8"), key).toString("base64");
  fs.writeFileSync(file, JSON.stringify(j, null, 2) + "\n");
  console.log(`latest.json подписан: ${j.version}, exe ${j.sha256.exe.slice(0, 12)}…`);
} else {
  console.error("node sign-release.mjs keygen | sign");
  process.exit(1);
}
