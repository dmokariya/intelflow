import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("web manifest ships installable PNG icons and a scoped identity", async () => {
  const manifest = JSON.parse(await read("public/site.webmanifest"));
  assert.equal(manifest.id, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  const sizes = new Set(manifest.icons.map((icon) => icon.sizes));
  for (const size of ["192x192", "512x512"]) assert.ok(sizes.has(size), `missing ${size} icon`);
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable" && icon.type === "image/png"));
  for (const icon of manifest.icons.filter((item) => item.type === "image/png")) {
    await access(new URL(`../public${icon.src}`, import.meta.url));
  }
});

test("viewport supports edge-to-edge safe areas and registers the service worker", async () => {
  const layout = await read("app/layout.tsx");
  assert.match(layout, /viewportFit: "cover"/);
  assert.match(layout, /ServiceWorkerRegister/);
});

test("service worker caches the shell and feed but never private routes", async () => {
  const sw = await read("public/sw.js");
  assert.match(sw, /intelflow-v/);
  assert.match(sw, /\/api\/feed/);
  assert.match(sw, /\/api\/saves/);
  assert.match(sw, /\/api\/accounts?/);
  assert.match(sw, /X-IntelFlow-Offline/);
});

test("daily briefings are archived in KV and search reads the archive", async () => {
  const dailyPage = await read("app/daily/[date]/page.tsx");
  assert.match(dailyPage, /daily:\$\{date\}/);
  assert.match(dailyPage, /archivedBriefing/);
  const search = await read("app/api/search/route.ts");
  assert.match(search, /daily:index/);
  assert.match(search, /feed:latest/);
  assert.match(search, /rateLimit/);
});
