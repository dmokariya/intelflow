import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { computeMetrics } from "../scripts/feed-audit.mjs";
import {
  SUMMARY_FALLBACK,
  isFillerTitle,
  isIndiaRelevant,
  isNearDuplicate,
  isUsDomestic,
  storyFingerprint,
  stripFeedChrome,
  summarise,
} from "../lib/feed-quality.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const readJson = async (path) => JSON.parse(await read(path));

test("audit metrics expose the old feed failures deterministically", async () => {
  const before = await readJson("tests/fixtures/feed/live-2026-12-24-before.json");
  const metrics = computeMetrics(before);
  assert.ok(metrics.chromeLeaks.total > 0, "old snapshot should contain chrome leaks");
  assert.ok(metrics.fillerHits.total > 0, "old snapshot should contain routine filler");
  assert.ok(metrics.indiaShare.top10.ratio < 0.7, "old snapshot was not India-first in top 10");
  assert.ok(metrics.summaryQuality.sentenceBoundaryRatio < 0.9, "old excerpts were cut mid-sentence");
  assert.ok(metrics.stories.coverage.clusteredStories <= 9);
});

test("clean snapshot meets the editorial rubric thresholds", async () => {
  const after = await readJson("tests/fixtures/feed/live-2026-12-24-after.json");
  const metrics = computeMetrics(after);
  assert.ok(metrics.sources.total >= 30 && metrics.sources.total <= 40, "source count should be 30–40");
  assert.ok(metrics.sources.live >= 28, "at least 28 sources must be live");
  assert.equal(metrics.chromeLeaks.top10, 0);
  assert.equal(metrics.chromeLeaks.top20, 0);
  assert.equal(metrics.fillerHits.top10, 0);
  assert.equal(metrics.fillerHits.top20, 0);
  assert.equal(metrics.stale.top20OlderThan36h, 0);
  assert.ok(metrics.indiaShare.top10.ratio >= 0.7, "top 10 should be at least 70% India-relevant");
  assert.ok(metrics.categories.top10Distinct >= 5, "top 10 should span at least 5 categories");
  assert.ok(metrics.sourceConcentration.top20.count <= 3, "no source may exceed 3 stories in top 20");
  assert.ok(metrics.summaryQuality.sentenceBoundaryRatio >= 0.9);
  assert.ok(metrics.stories.coverage.clusteredStories >= 5, "clustering should merge cross-publisher duplicates");
  assert.ok(metrics.stories.coverage.relatedWithLinks >= metrics.stories.total);
  assert.ok(metrics.placeholders.rate <= 0.25);
  assert.equal(metrics.stories.total, 80);
});

test("clean snapshot keeps the compatible payload shape and source roles", async () => {
  const after = await readJson("tests/fixtures/feed/live-2026-12-24-after.json");
  for (const key of ["stories", "sources", "activeSources", "contributingSources", "sourceHealth", "generatedAt"]) {
    assert.ok(key in after, `payload should keep ${key}`);
  }
  assert.equal(after.sourceHealth.length, after.sources);
  for (const health of after.sourceHealth) {
    assert.match(health.name, /\S/);
    assert.ok(["essential", "specialist", "light"].includes(health.role), `role missing for ${health.name}`);
  }
  for (const story of after.stories) {
    for (const key of ["id", "title", "summary", "source", "sourceTier", "sourceUrl", "publishedAt", "age", "tags", "image", "coverage", "related", "category", "importance"]) {
      assert.ok(key in story, `story should keep ${key}`);
    }
    assert.ok(story.coverage >= 1);
    assert.ok(Array.isArray(story.related) && story.related[0].sourceUrl);
    assert.doesNotMatch(story.summary, /\bAPOD\b|Read more|Submissions/);
  }
});

test("route uses the India-first source list and ranking/clustering v2 floors", async () => {
  const feed = await read("app/api/feed/route.ts");
  assert.doesNotMatch(feed, /openingSequence/);
  assert.match(feed, /role: "(?:essential|specialist|light)"/);
  assert.match(feed, /TOP20_MAX_AGE_HOURS = 36/);
  assert.match(feed, /TOP20_SOURCE_CAP = 3/);
  assert.match(feed, /OVERALL_SOURCE_CAP = 4/);
  assert.match(feed, /TOP20_MIN_SCORE/);
  assert.match(feed, /isNearDuplicate/);
  assert.match(feed, /storyFingerprint/);
  assert.match(feed, /publisherKey/);
  assert.match(feed, /distinctPublisher/);
  assert.match(feed, /coverage \+= 1/);
  assert.match(feed, /NASA_NON_NEWS/);
  assert.match(feed, /isFillerStory/);
  const urls = feed.match(/url: "https:\/\/[^"]+"/g) || [];
  assert.ok(urls.length >= 30 && urls.length <= 40, `expected 30–40 sources, found ${urls.length}`);
  const bbcFeeds = urls.filter((url) => /bbci\.co\.uk/.test(url));
  assert.ok(bbcFeeds.length >= 3 && bbcFeeds.length <= 4, `BBC should be 3–4 feeds, found ${bbcFeeds.length}`);
  for (const required of ["sebi.gov.in", "rbi.org.in", "pib.gov.in", "trai.gov.in", "economictimes.indiatimes.com", "livemint.com", "thehindubusinessline.com", "thehindu.com", "hindustantimes.com", "indianexpress.com", "inc42.com", "entrackr.com", "espncricinfo.com", "nasa.gov"]) {
    assert.ok(feed.includes(required), `missing source ${required}`);
  }
});

test("feed chrome, boilerplate and filler are removed or filtered", () => {
  const apod = "APOD Science APOD APOD: 2026 December 24 – A Christmas Tree Star Cluster in X-Rays Today’s APOD Archive Submissions Search APOD Calendar RSS Education About Discuss APOD";
  assert.equal(stripFeedChrome(apod), "");
  assert.equal(stripFeedChrome("The post Example appeared first on Publisher"), "");
  assert.equal(stripFeedChrome("A real sentence. Read more"), "A real sentence.");
  assert.doesNotMatch(stripFeedChrome("A real sentence. Continue reading"), /Continue reading/i);
  assert.equal(stripFeedChrome("TRAI update. nitinkumar Thu, 12/24/2026 - 16:10 File Press Release No. 176", "TRAI — Press releases"), "TRAI update.");
  assert.match(stripFeedChrome("RBI kept rates unchanged. Press Release: 2026-2027/123", "RBI — Press releases"), /RBI kept rates unchanged\./);

  assert.equal(isFillerTitle("APOD: 2026 December 24 – A Christmas Tree Star Cluster"), true);
  assert.equal(isFillerTitle("HDFC Mutual Fund: Eternal, SBI, Bharti Airtel among top 10 stock holdings in Nov"), true);
  assert.equal(isFillerTitle("Buy HDFC Bank; target of Rs 1,850: ICICI Securities"), true);
  assert.equal(isFillerTitle("Money Market Operations as on December 23, 2026"), true);
  assert.equal(isFillerTitle("Result of Underwriting Auction conducted on December 24, 2026"), true);
  assert.equal(isFillerTitle("India bonds post first weekly loss in three on oil spike"), false);
  assert.equal(isFillerTitle("Government clears new semiconductor manufacturing policy"), false);
});

test("summaries cut at sentence or clause boundaries and decode entities", () => {
  assert.equal(summarise(""), SUMMARY_FALLBACK);
  assert.equal(summarise("   "), SUMMARY_FALLBACK);
  assert.equal(summarise("Sensex rises &#8377;500 &amp; Nifty ends higher."), "Sensex rises ₹500 & Nifty ends higher.");
  assert.equal(summarise("A complete sentence without a final period"), "A complete sentence without a final period.");
  const filler = Array.from({ length: 80 }, (_, index) => `filler${index}`).join(" ");
  const long = `The first sentence is complete and useful. ${filler}.`;
  const summary = summarise(long);
  assert.equal(summary, "The first sentence is complete and useful.");
  const clause = summarise(`The first clause is here, and then ${filler}`);
  assert.match(clause, /…$/);
  assert.ok(!/\s$/.test(clause));
  assert.ok(clause.split(" ").length <= 68);
});

test("relevance and duplicate helpers behave conservatively", () => {
  assert.equal(isIndiaRelevant("Rupee falls 21 paise against US dollar", "Global Wire"), true);
  assert.equal(isIndiaRelevant("Winter weather update", "Hindustan Times — India"), true);
  assert.equal(isIndiaRelevant("Winter weather update", "BBC World"), false);
  assert.equal(isUsDomestic("White House announces new farm subsidy rules", false), true);
  assert.equal(isUsDomestic("Federal Reserve holds interest rates steady", false), false);
  assert.equal(isUsDomestic("White House backs India trade deal", true), false);

  const a = storyFingerprint("Parliament passes GST amendment bill after debate", "Lok Sabha cleared the GST amendment bill on Thursday.");
  const b = storyFingerprint("Lok Sabha clears GST amendment bill after debate", "The GST amendment bill was passed by Lok Sabha on Thursday.");
  assert.equal(isNearDuplicate(a, b), true);
  const unrelated = storyFingerprint("Rupee falls against dollar on oil spike", "The rupee weakened in early trade.");
  assert.equal(isNearDuplicate(a, unrelated), false);
  const scoreA = storyFingerprint("Sensex jumps 500 points as banks rally", "");
  const scoreB = storyFingerprint("Sensex drops 500 points as banks slump", "");
  assert.equal(isNearDuplicate(scoreA, scoreB), false);
});
