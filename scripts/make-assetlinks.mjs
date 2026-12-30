#!/usr/bin/env node
// Writes public/.well-known/assetlinks.json for Android App Links / TWA verification.
// Usage:
//   node scripts/make-assetlinks.mjs in.intelflow.app "AA:BB:CC:..." ["11:22:..."]
import { mkdir, writeFile } from "node:fs/promises";

const [, , packageName, ...fingerprints] = process.argv;
if (!packageName || !fingerprints.length) {
  console.error('Usage: node scripts/make-assetlinks.mjs <package-name> "<SHA256 fingerprint>" [...]');
  process.exit(1);
}

const normalise = (value) => {
  const clean = value.trim().toUpperCase();
  const compact = clean.replace(/:/g, "");
  if (!/^[0-9A-F]{64}$/.test(compact)) throw new Error(`Invalid SHA-256 fingerprint: ${value}`);
  return compact.match(/.{2}/g).join(":");
};

const sha256 = fingerprints.map(normalise);
const target = {
  relation: ["delegate_permission/common.handle_all_urls"],
  target: { namespace: "android_app", package_name: packageName, sha256_cert_fingerprints: sha256 },
};
await mkdir("public/.well-known", { recursive: true });
await writeFile("public/.well-known/assetlinks.json", `${JSON.stringify([target], null, 2)}\n`);
console.log(`Wrote public/.well-known/assetlinks.json for ${packageName}`);
console.log(`Fingerprints (${sha256.length}): ${sha256.join(", ")}`);
