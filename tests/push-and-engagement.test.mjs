import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("push notification pipeline is wired end to end", async () => {
  const schema = await read("db/schema.ts");
  assert.match(schema, /pushSubscriptions/);
  assert.match(schema, /push_subscriptions/);
  const migration = await read("drizzle/0003_push_subscriptions.sql");
  assert.match(migration, /CREATE TABLE (?:IF NOT EXISTS )?`push_subscriptions`/);
  const journal = JSON.parse(await read("drizzle/meta/_journal.json"));
  assert.ok(journal.entries.some((entry) => entry.tag === "0003_push_subscriptions"));
  assert.match(await read("app/api/notifications/config/route.ts"), /VAPID_SERVER_PUBLIC_KEY/);
  const subscribe = await read("app/api/notifications/subscribe/route.ts");
  assert.match(subscribe, /push_subscriptions/);
  assert.match(subscribe, /rateLimit/);
  const send = await read("lib/push.ts");
  assert.match(send, /buildPushPayload/);
  assert.match(send, /last_daily_date/);
  assert.match(send, /inQuietHours/);
  assert.match(await read("worker/index.ts"), /async scheduled/);
  assert.match(await read("vite.config.ts"), /crons/);
  const sw = await read("public/sw.js");
  assert.match(sw, /addEventListener\("push"/);
  assert.match(sw, /notificationclick/);
  const client = await read("lib/push-client.ts");
  assert.match(client, /requestPermission/);
  assert.match(client, /pushManager\.subscribe/);
  await access(new URL("../scripts/generate-vapid-keys.mjs", import.meta.url));
});

test("engagement features exist in the consumer app", async () => {
  const components = await read("app/consumer-components.tsx");
  for (const marker of ["function BiteMode", "bite-mode", "read-more-toggle", "follow-pills", "lighter-read", "createRecapImage", "Device notifications", "share_theme_changed"]) {
    assert.ok(components.includes(marker), `missing ${marker}`);
  }
  const card = await read("lib/share-card.ts");
  assert.match(card, /export async function createRecapImage/);
  const page = await read("app/page.tsx");
  assert.match(page, /shareRecap/);
  assert.match(page, /createRecapImage/);
  const privacy = await read("app/privacy/page.tsx");
  assert.match(privacy, /Notifications/);
});
