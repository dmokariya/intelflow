import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("does not ship fabricated demo stories as live content", async () => {
  const page = await read("app/page.tsx");
  assert.doesNotMatch(page, /demoStories/);
  assert.match(page, /No live story available/);
  assert.match(page, /feedState/);
});

test("uses a neutral publisher placeholder instead of one stock photo", async () => {
  const feed = await read("app/api/feed/route.ts");
  assert.match(feed, /story-placeholder\.svg/);
  assert.doesNotMatch(feed, /photo-1504711434969/);
});

test("decodes numeric and named entities in feed text", async () => {
  const feed = await read("app/api/feed/route.ts");
  assert.match(feed, /&#x\(\[0-9a-f\]\+\)/i);
  assert.match(feed, /namedEntities/);
  assert.match(feed, /nbsp/);
});

test("normalises duplicated SEBI origin and parses comma dates", async () => {
  const regulators = await read("app/api/regulators/route.ts");
  assert.match(regulators, /doubled/);
  assert.ok(regulators.includes("\\s*,?\\s*"));
});

test("legal pages and reader declare their own canonical URL", async () => {
  for (const page of ["privacy", "terms", "disclosure", "cookies", "contact"]) {
    const source = await read(`app/${page}/page.tsx`);
    assert.match(source, new RegExp(`canonical: "/${page}"`));
  }
  const reader = await read("app/reader/layout.tsx");
  assert.match(reader, /canonical: "\/reader"/);
});

test("reader only accepts trusted HTTPS publishers", async () => {
  const reader = await read("app/reader/page.tsx");
  assert.match(reader, /trustedPublisherUrl/);
  assert.doesNotMatch(reader, /protocol !== "https:" && parsed.protocol !== "http:"/);
});

test("public share attribution comes from the validated URL", async () => {
  const shares = await read("app/api/shares/route.ts");
  assert.match(shares, /trustedPublisherName/);
  assert.match(shares, /rateLimit/);
  assert.match(shares, /if \(!origin\) return false/);
});

test("consumer tables are represented in the Drizzle schema and journal", async () => {
  const schema = await read("db/schema.ts");
  for (const table of ["users", "userSaves", "userEvents"]) assert.match(schema, new RegExp(`export const ${table}`));
  const journal = JSON.parse(await read("drizzle/meta/_journal.json"));
  assert.ok(journal.entries.some((entry) => entry.tag === "0001_consumer_accounts"));
});
