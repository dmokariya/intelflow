#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";

const results = [];
const pass = (name, detail = "") => results.push({ level: "PASS", name, detail });
const warn = (name, detail = "") => results.push({ level: "WARN", name, detail });
const fail = (name, detail = "") => results.push({ level: "FAIL", name, detail });

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function imageAtLeast(path, minW, minH, label) {
  if (!(await exists(path))) { fail(label, `${path} is missing`); return; }
  const size = pngSize(await readFile(path));
  if (!size) { fail(label, `${path} is not a PNG`); return; }
  if (size.width < minW || size.height < minH) fail(label, `${path} is ${size.width}x${size.height}, needs >= ${minW}x${minH}`);
  else pass(label, `${size.width}x${size.height}`);
}

function jpegInfo(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xFF || buffer[1] !== 0xD8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xFF) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    if (marker === 0xFF) { offset += 1; continue; }
    if (marker === 0xD8 || marker === 0xD9 || (marker >= 0xD0 && marker <= 0xD7)) { offset += 2; continue; }
    const length = buffer.readUInt16BE(offset + 2);
    const isSof = marker >= 0xC0 && marker <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(marker);
    if (isSof) return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7), components: buffer[offset + 9] };
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

async function opaqueExactPng(path, width, height, maxBytes, label) {
  if (!(await exists(path))) { fail(label, `${path} is missing`); return; }
  const buffer = await readFile(path);
  const info = buffer.length >= 26 && buffer.toString("ascii", 1, 4) === "PNG"
    ? { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), bitDepth: buffer[24], colorType: buffer[25] }
    : null;
  if (!info) { fail(label, `${path} is not a PNG`); return; }
  const rgb = info.bitDepth === 8 && info.colorType === 2; // 24-bit RGB, no alpha channel
  if (info.width !== width || info.height !== height) fail(label, `${path} is ${info.width}x${info.height}, needs exactly ${width}x${height}`);
  else if (!rgb) fail(label, `${path} is not opaque 24-bit RGB (bit depth ${info.bitDepth}, colour type ${info.colorType})`);
  else if (buffer.length > maxBytes) fail(label, `${path} is ${(buffer.length / 1024).toFixed(0)} KB, limit ${maxBytes / 1024} KB`);
  else pass(label, `${info.width}x${info.height} 24-bit RGB PNG · ${(buffer.length / 1024).toFixed(1)} KB`);
}

async function opaqueExactJpeg(path, width, height, maxBytes, label) {
  if (!(await exists(path))) { fail(label, `${path} is missing`); return; }
  const buffer = await readFile(path);
  const info = jpegInfo(buffer);
  if (!info) { fail(label, `${path} is not a JPEG`); return; }
  if (info.width !== width || info.height !== height) fail(label, `${path} is ${info.width}x${info.height}, needs exactly ${width}x${height}`);
  else if (info.components !== 3) fail(label, `${path} has ${info.components} components, expected 3 (no alpha)`);
  else if (buffer.length > maxBytes) fail(label, `${path} is ${(buffer.length / 1024).toFixed(0)} KB, limit ${maxBytes / 1024} KB`);
  else pass(label, `${info.width}x${info.height} JPEG · ${(buffer.length / 1024).toFixed(1)} KB`);
}

// 1. Installable PWA metadata
try {
  const manifest = JSON.parse(await readFile("public/site.webmanifest", "utf8"));
  if (manifest.id === "/" && manifest.scope === "/" && manifest.display === "standalone") pass("Manifest identity/scope/display");
  else fail("Manifest identity/scope/display");
  const pngIcons = (manifest.icons || []).filter((icon) => icon.type === "image/png");
  const has = (size) => pngIcons.some((icon) => icon.sizes === size);
  if (has("192x192") && has("512x512")) pass("Manifest PNG icons 192 + 512");
  else fail("Manifest PNG icons 192 + 512");
  if (pngIcons.some((icon) => icon.purpose === "maskable")) pass("Manifest maskable icon");
  else warn("Manifest maskable icon", "not marked maskable");
} catch (error) {
  fail("Manifest readable", String(error));
}

// 2. Offline shell and safe service worker
if (await exists("public/sw.js")) {
  const sw = await readFile("public/sw.js", "utf8");
  if (/\/api\/feed/.test(sw) && /\/api\/saves/.test(sw) && /\/api\/auth\//.test(sw)) pass("Service worker caches feed, skips private APIs");
  else fail("Service worker cache/private-route rules");
} else fail("public/sw.js", "missing");

// 3. Play compliance pages
for (const [path, label] of [["app/privacy/page.tsx", "Privacy policy page"], ["app/terms/page.tsx", "Terms page"], ["app/delete-account/page.tsx", "Public account deletion page"], ["app/api/account/route.ts", "In-app account deletion API"], ["app/disclosure/page.tsx", "Disclosure page"], ["app/contact/page.tsx", "Contact page"]]) {
  if (await exists(path)) pass(label); else fail(label, `${path} missing`);
}
try {
  const privacy = await readFile("app/privacy/page.tsx", "utf8");
  if (privacy.includes("/delete-account")) pass("Privacy links to /delete-account"); else warn("Privacy links to /delete-account", "not linked");
} catch { /* handled above */ }

// 4. Digital Asset Links (needed before production TWA verification)
if (await exists("public/.well-known/assetlinks.json")) {
  try {
    const links = JSON.parse(await readFile("public/.well-known/assetlinks.json", "utf8"));
    const ok = Array.isArray(links) && links.some((item) => item?.target?.namespace === "android_app" && /^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/.test(item?.target?.sha256_cert_fingerprints?.[0] || ""));
    if (ok) pass("assetlinks.json valid"); else fail("assetlinks.json", "invalid target/fingerprint");
  } catch (error) {
    fail("assetlinks.json valid", String(error));
  }
} else {
  warn("assetlinks.json", "not generated yet — run scripts/make-assetlinks.mjs after keystore/Play App Signing fingerprint");
}

// 5. Store listing assets
await imageAtLeast("store/images/icon-512.png", 512, 512, "Play icon 512x512");
await imageAtLeast("store/images/feature-graphic.png", 1024, 500, "Play feature graphic 1024x500");
await opaqueExactPng("store/images/developer-icon-512.png", 512, 512, 1024 * 1024, "Play developer icon 512x512 opaque");
await opaqueExactJpeg("store/images/developer-header-4096x2304.jpg", 4096, 2304, 2 * 1024 * 1024, "Play developer header 4096x2304 opaque");
const screenshotFiles = ["01-feed.png", "02-quick-read-ask.png", "03-headlines.png", "04-share-card.png", "05-personalize.png", "06-feed-dark.png"];
let screenshotOk = 0;
for (const file of screenshotFiles) {
  if (await exists(`store/screenshots/${file}`)) {
    const size = pngSize(await readFile(`store/screenshots/${file}`));
    if (size && size.width >= 1080 && size.height >= 1920) screenshotOk += 1;
  }
}
if (screenshotOk >= 2) pass("Phone screenshots", `${screenshotOk} valid 1080x1920+ PNGs`);
else fail("Phone screenshots", "need at least 2 phone screenshots >= 1080x1920");

const promoFiles = ["01-briefing.png", "02-ask.png", "03-top20.png", "04-share.png", "05-personalize.png", "06-dark.png"];
let promoOk = 0;
for (const file of promoFiles) {
  if (await exists(`store/promo/${file}`)) {
    const size = pngSize(await readFile(`store/promo/${file}`));
    if (size && size.width === 1080 && size.height === 1920) promoOk += 1;
  }
}
if (promoOk >= 2) pass("Promo device-frame graphics", `${promoOk} valid 1080x1920 PNGs`);
else warn("Promo device-frame graphics", "store/promo marketing graphics missing");

// 6. Submission docs
if (await exists("docs/play-store-submission.md")) pass("Play submission checklist"); else warn("Play submission checklist", "docs/play-store-submission.md missing");

for (const row of results) console.log(`${row.level.padEnd(4)} ${row.name}${row.detail ? ` — ${row.detail}` : ""}`);
const failures = results.filter((row) => row.level === "FAIL");
console.log(`\n${results.filter((row) => row.level === "PASS").length} passed, ${results.filter((row) => row.level === "WARN").length} warnings, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
