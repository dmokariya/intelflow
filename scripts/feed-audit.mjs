#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import {
  CHROME_PATTERNS,
  isFillerTitle,
  isIndiaRelevant,
  isSummarySentenceEnd,
} from "../lib/feed-quality.mjs";

const LIVE_FEED_URL = "https://intelflow.in/api/feed";
const STALE_HOURS = 36;

function storyText(story) {
  return [story.title, story.summary, ...(Array.isArray(story.tags) ? story.tags : [])].filter(Boolean).join(" ");
}

function matchesChrome(story) {
  const text = `${story.title || ""} ${story.summary || ""}`;
  return CHROME_PATTERNS.some((pattern) => pattern.test(text));
}

function ageHoursOf(story, nowMs) {
  const published = Date.parse(story.publishedAt || "");
  if (!Number.isFinite(published)) return null;
  return (nowMs - published) / 3_600_000;
}

function countBy(items, keyFn) {
  const counts = {};
  items.forEach((item) => {
    const key = keyFn(item) || "unknown";
    counts[key] = (counts[key] || 0) + 1;
  });
  return Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1]));
}

function maxEntry(counts) {
  const entries = Object.entries(counts);
  if (!entries.length) return { name: "", count: 0 };
  const [name, count] = entries.sort((a, b) => b[1] - a[1])[0];
  return { name, count };
}

export function computeMetrics(payload) {
  const stories = Array.isArray(payload?.stories) ? payload.stories : [];
  const sourceHealth = Array.isArray(payload?.sourceHealth) ? payload.sourceHealth : [];
  const top10 = stories.slice(0, 10);
  const top20 = stories.slice(0, 20);
  const nowMs = Number.isFinite(Date.parse(payload?.generatedAt || "")) ? Date.parse(payload.generatedAt) : Date.now();

  const liveSources = Number.isFinite(payload?.activeSources)
    ? payload.activeSources
    : sourceHealth.filter((source) => source.status === "live").length;
  const totalSources = Number.isFinite(payload?.sources) ? payload.sources : sourceHealth.length;
  const contributingSources = Number.isFinite(payload?.contributingSources)
    ? payload.contributingSources
    : new Set(stories.map((story) => story.source)).size;

  const chromeHits = stories.map((story, index) => ({ story, index })).filter(({ story }) => matchesChrome(story));
  const fillerHits = stories.map((story, index) => ({ story, index })).filter(({ story }) => isFillerTitle(story.title));
  const staleTop20 = top20.filter((story) => {
    const age = ageHoursOf(story, nowMs);
    return age !== null && age > STALE_HOURS;
  });
  const missingDatesTop20 = top20.filter((story) => ageHoursOf(story, nowMs) === null);

  const sentenceEnded = stories.filter((story) => isSummarySentenceEnd(story.summary));
  const sentenceEndedTop10 = top10.filter((story) => isSummarySentenceEnd(story.summary));
  const placeholderStories = stories.filter((story) => !story.image || /story-placeholder\.svg/i.test(story.image));
  const placeholderTop10 = top10.filter((story) => !story.image || /story-placeholder\.svg/i.test(story.image));

  const coverageOf = (story) => (Number.isFinite(story.coverage) && story.coverage >= 1 ? Math.floor(story.coverage) : 1);
  const clusteredStories = stories.filter((story) => coverageOf(story) >= 2);
  const totalReports = stories.reduce((sum, story) => sum + coverageOf(story), 0);
  const maxCoverage = stories.reduce((max, story) => Math.max(max, coverageOf(story)), 0);
  const relatedWithLinks = stories.reduce((sum, story) => {
    if (!Array.isArray(story.related)) return sum;
    return sum + story.related.filter((item) => item && item.sourceUrl).length;
  }, 0);

  const indiaRelevantTop10 = top10.filter((story) => isIndiaRelevant(storyText(story), story.source, story.tags));
  const indiaRelevantTop20 = top20.filter((story) => isIndiaRelevant(storyText(story), story.source, story.tags));
  const categoriesTop10 = countBy(top10, (story) => story.category);
  const categoriesTop20 = countBy(top20, (story) => story.category);
  const sourcesTop10 = countBy(top10, (story) => story.source);
  const sourcesTop20 = countBy(top20, (story) => story.source);

  const ratio = (part, whole) => (whole ? Number((part / whole).toFixed(3)) : 0);

  return {
    generatedAt: payload?.generatedAt || "",
    sources: { live: liveSources, total: totalSources, liveRatio: ratio(liveSources, totalSources) },
    contributingSources,
    stories: {
      total: stories.length,
      top10: top10.length,
      top20: top20.length,
      coverage: {
        clusteredStories: clusteredStories.length,
        publisherOnlyStories: stories.length - clusteredStories.length,
        clusterRate: ratio(clusteredStories.length, stories.length),
        totalReports,
        maxCoverage,
        relatedWithLinks,
      },
    },
    indiaShare: {
      top10: { count: indiaRelevantTop10.length, ratio: ratio(indiaRelevantTop10.length, top10.length) },
      top20: { count: indiaRelevantTop20.length, ratio: ratio(indiaRelevantTop20.length, top20.length) },
    },
    categories: {
      top10: categoriesTop10,
      top10Distinct: Object.keys(categoriesTop10).length,
      top20: categoriesTop20,
    },
    sourceConcentration: {
      top10: maxEntry(sourcesTop10),
      top20: maxEntry(sourcesTop20),
      top10Counts: sourcesTop10,
      top20Counts: sourcesTop20,
    },
    chromeLeaks: {
      top10: top10.filter(matchesChrome).length,
      top20: top20.filter(matchesChrome).length,
      total: chromeHits.length,
      examples: chromeHits.slice(0, 5).map(({ story, index }) => ({ index, source: story.source, title: story.title })),
    },
    fillerHits: {
      top10: top10.filter((story) => isFillerTitle(story.title)).length,
      top20: top20.filter((story) => isFillerTitle(story.title)).length,
      total: fillerHits.length,
      examples: fillerHits.slice(0, 5).map(({ story, index }) => ({ index, source: story.source, title: story.title })),
    },
    stale: {
      thresholdHours: STALE_HOURS,
      top20OlderThan36h: staleTop20.length,
      top20MissingDate: missingDatesTop20.length,
      examples: staleTop20.slice(0, 5).map((story) => ({ source: story.source, title: story.title, publishedAt: story.publishedAt, age: story.age })),
    },
    summaryQuality: {
      sentenceBoundaryRatio: ratio(sentenceEnded.length, stories.length),
      sentenceBoundaryCount: sentenceEnded.length,
      top10SentenceBoundaryRatio: ratio(sentenceEndedTop10.length, top10.length),
    },
    placeholders: {
      total: placeholderStories.length,
      top10: placeholderTop10.length,
      rate: ratio(placeholderStories.length, stories.length),
    },
  };
}

export function formatMetrics(metrics) {
  const lines = [];
  lines.push(`IntelFlow feed audit (${metrics.generatedAt || "no generatedAt"})`);
  lines.push(`Sources live / total: ${metrics.sources.live} / ${metrics.sources.total} (${Math.round(metrics.sources.liveRatio * 100)}%)`);
  lines.push(`Contributing sources: ${metrics.contributingSources}`);
  lines.push(`Stories total: ${metrics.stories.total} (top 10: ${metrics.stories.top10}, top 20: ${metrics.stories.top20})`);
  lines.push(`India-relevant share top 10: ${metrics.indiaShare.top10.count}/${metrics.stories.top10} (${Math.round(metrics.indiaShare.top10.ratio * 100)}%)`);
  lines.push(`India-relevant share top 20: ${metrics.indiaShare.top20.count}/${metrics.stories.top20} (${Math.round(metrics.indiaShare.top20.ratio * 100)}%)`);
  lines.push(`Category mix top 10 (${metrics.categories.top10Distinct} categories): ${Object.entries(metrics.categories.top10).map(([key, value]) => `${key}=${value}`).join(", ") || "none"}`);
  lines.push(`Max stories from one source top 20: ${metrics.sourceConcentration.top20.count} (${metrics.sourceConcentration.top20.name || "none"}); top 10: ${metrics.sourceConcentration.top10.count}`);
  lines.push(`Chrome-leak hits: top 10=${metrics.chromeLeaks.top10}, top 20=${metrics.chromeLeaks.top20}, all=${metrics.chromeLeaks.total}`);
  lines.push(`Filler hits: top 10=${metrics.fillerHits.top10}, top 20=${metrics.fillerHits.top20}, all=${metrics.fillerHits.total}`);
  lines.push(`Stories older than ${metrics.stale.thresholdHours}h in top 20: ${metrics.stale.top20OlderThan36h} (missing date: ${metrics.stale.top20MissingDate})`);
  lines.push(`Summary sentence-boundary ratio: ${Math.round(metrics.summaryQuality.sentenceBoundaryRatio * 100)}% (${metrics.summaryQuality.sentenceBoundaryCount}/${metrics.stories.total}); top 10: ${Math.round(metrics.summaryQuality.top10SentenceBoundaryRatio * 100)}%`);
  lines.push(`Placeholder images: all=${metrics.placeholders.total}/${metrics.stories.total} (${Math.round(metrics.placeholders.rate * 100)}%), top 10=${metrics.placeholders.top10}/${metrics.stories.top10}`);
  lines.push(`Coverage: clustered stories=${metrics.stories.coverage.clusteredStories}, publisher-only=${metrics.stories.coverage.publisherOnlyStories}, total reports=${metrics.stories.coverage.totalReports}, max coverage=${metrics.stories.coverage.maxCoverage}, related links=${metrics.stories.coverage.relatedWithLinks}`);
  return lines.join("\n");
}

async function loadPayload(args) {
  let filePath = "";
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--file") {
      filePath = args[index + 1] || "";
      index += 1;
    } else if (!arg.startsWith("--")) {
      filePath = arg;
    }
  }
  if (filePath) {
    return JSON.parse(await readFile(filePath, "utf8"));
  }
  const response = await fetch(LIVE_FEED_URL, { headers: { Accept: "application/json", "User-Agent": "IntelFlow-Audit/0.2 (+https://intelflow.in)" } });
  if (!response.ok) throw new Error(`Feed request failed: HTTP ${response.status}`);
  return response.json();
}

async function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");
  const saveIndex = args.indexOf("--save");
  const savePath = saveIndex >= 0 ? args[saveIndex + 1] : "";
  const payload = await loadPayload(args);
  if (savePath) await writeFile(savePath, `${JSON.stringify(payload, null, 2)}\n`);
  const metrics = computeMetrics(payload);
  if (asJson) console.log(JSON.stringify(metrics, null, 2));
  else console.log(formatMetrics(metrics));
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
