import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("consumer hub includes Ask IntelFlow, Listen, Headlines, Personalize, Library search and share preview", async () => {
  const components = await read("app/consumer-components.tsx");
  for (const marker of ["ASK INTELFLOW", "ask-prompts", "READ ALOUD", "startListening", "headlines-surface", "personalize-surface", "library-search", "share-sheet", "ShareSheet", "updateNotificationPrefs"]) {
    assert.ok(components.includes(marker), `missing ${marker}`);
  }
  assert.match(components, /answerFromStory/);
  assert.match(components, /createShareImage/);
});

test("page navigation exposes five tabs and density/appearance state", async () => {
  const page = await read("app/page.tsx");
  assert.match(page, /const appPages: AppPage\[\] = \["feed", "headlines", "explore", "saved", "personalize"\]/);
  for (const label of ["Feed", "Headlines", "Explore", "Library", "Personalize"]) assert.match(page, new RegExp(label));
  assert.match(page, /intelflow:density/);
  assert.match(page, /updateTopicWeight/);
});

test("Play readiness assets, scripts and documentation exist", async () => {
  await access(new URL("../store/images/icon-512.png", import.meta.url));
  await access(new URL("../store/images/feature-graphic.png", import.meta.url));
  await access(new URL("../store/screenshots/01-feed.png", import.meta.url));
  await access(new URL("../docs/play-store-submission.md", import.meta.url));
  const assetlinks = await read("scripts/make-assetlinks.mjs");
  assert.match(assetlinks, /delegate_permission\/common\.handle_all_urls/);
  const check = await read("scripts/play-readiness-check.mjs");
  assert.match(check, /assetlinks\.json/);
  assert.match(check, /feature-graphic/);
});
