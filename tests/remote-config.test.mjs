import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("app config defaults cover announcement, contact and feature flags", async () => {
  const shared = await read("lib/app-config-shared.ts");
  for (const marker of ["DEFAULT_APP_CONFIG", "announcement", "contact", "features", "ask", "listen", "shareCards", "biteMode", "notifications", "normalizeAppConfig"]) {
    assert.ok(shared.includes(marker), `missing ${marker}`);
  }
  assert.match(shared, /hello@swarnimcapital\.com/);
  assert.match(shared, /safeHref/, "links must be validated before rendering");
});

test("public config endpoint is read-only and admin endpoint is admin-guarded", async () => {
  const pub = await read("app/api/app-config/route.ts");
  assert.match(pub, /export async function GET/);
  assert.doesNotMatch(pub, /export async function (PUT|POST|DELETE)/);
  assert.match(pub, /Cache-Control.*no-store/);
  const admin = await read("app/api/admin/config/route.ts");
  assert.match(admin, /currentUser\(request\)/);
  assert.match(admin, /isAdmin\(user\)/);
  assert.match(admin, /export async function PUT/);
});

test("app fetches remote config on open/resume and exposes feature switches", async () => {
  const page = await read("app/page.tsx");
  assert.match(page, /\/api\/app-config/);
  assert.match(page, /visibilitychange/);
  assert.match(page, /data-flag-ask/);
  assert.match(page, /data-flag-listen/);
  assert.match(page, /data-flag-share/);
  assert.match(page, /data-flag-bite/);
  assert.match(page, /app-announcement/);
  const css = await read("app/redesign.css");
  assert.match(css, /data-flag-ask="off"/);
  assert.match(css, /\.app-announcement/);
});

test("contact and delete-account pages render dynamic contact config", async () => {
  const contact = await read("app/contact/page.tsx");
  assert.match(contact, /readAppConfig/);
  assert.match(contact, /force-dynamic/);
  const deletion = await read("app/delete-account/page.tsx");
  assert.match(deletion, /readAppConfig/);
  const admin = await read("app/admin/page.tsx");
  assert.match(admin, /\/api\/admin\/config/);
  assert.match(admin, /Save live config/);
});
