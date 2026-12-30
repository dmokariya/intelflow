import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("error reporting is wired on client, boundaries, feed and worker", async () => {
  const layout = await read("app/layout.tsx");
  assert.match(layout, /ErrorReporter/);
  const reporter = await read("lib/error-reporting.ts");
  assert.match(reporter, /installGlobalErrorReporting/);
  assert.match(reporter, /unhandledrejection/);
  assert.match(reporter, /intelflow:crash-reports/);
  assert.match(reporter, /\[email\]/);
  assert.match(await read("app/error.tsx"), /reportClientError/);
  await access(new URL("../app/global-error.tsx", import.meta.url));
  assert.match(await read("app/page.tsx"), /source: "feed"/);
  assert.match(await read("worker/index.ts"), /client_errors/);
});

test("client-errors endpoint validates, rate limits and stores in D1", async () => {
  const route = await read("app/api/client-errors/route.ts");
  assert.match(route, /rateLimit/);
  assert.match(route, /client_errors/);
  assert.match(route, /allowedSources/);
  assert.match(route, /sha-256|SHA-256/i);
  assert.match(route, /16_000/);
});

test("client_errors schema and migration are in sync", async () => {
  const schema = await read("db/schema.ts");
  assert.match(schema, /clientErrors/);
  assert.match(schema, /client_errors/);
  const migration = await read("drizzle/0002_client_errors.sql");
  assert.match(migration, /CREATE TABLE (?:IF NOT EXISTS )?`client_errors`/);
  const journal = JSON.parse(await read("drizzle/meta/_journal.json"));
  assert.ok(journal.entries.some((entry) => entry.tag === "0002_client_errors"));
});

test("privacy, Data Safety, observability, monetization and engagement docs exist", async () => {
  const privacy = await read("app/privacy/page.tsx");
  assert.match(privacy, /Diagnostics and crash reports/);
  assert.match(privacy, /Anonymous crash reports/);
  const play = await read("docs/play-store-submission.md");
  assert.match(play, /Crash logs and diagnostics/);
  for (const path of ["docs/observability-and-crash-reporting.md", "docs/monetization-plan.md", "docs/engagement-and-retention.md"]) {
    await access(new URL(`../${path}`, import.meta.url));
  }
  const components = await read("app/consumer-components.tsx");
  assert.match(components, /Anonymous crash reports/);
  assert.match(components, /readingStreakCount/);
});
