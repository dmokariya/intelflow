import { env } from "cloudflare:workers";
import { clientIp, rateLimit } from "../../../lib/rate-limit";

export const dynamic = "force-dynamic";

type FeedCategory = "regulation" | "india-markets" | "personal-finance" | "us-markets" | "economy" | "business" | "technology" | "world" | "culture" | "health" | "sports" | "science";
type FeedSource = {
  name: string;
  url: string;
  defaults: string[];
  category: FeedCategory;
  tier: 1 | 2 | 3;
  maxItems?: number;
};

type RawStory = {
  title: string;
  description: string;
  link: string;
  published: string;
  image: string;
  source: FeedSource;
};

const sources: FeedSource[] = [
  { name: "SEBI — Official updates", url: "https://www.sebi.gov.in/sebirss.xml", defaults: ["Regulation", "India", "Markets"], category: "regulation", tier: 3, maxItems: 18 },
  { name: "RBI — Press releases", url: "https://rbi.org.in/pressreleases_rss.xml", defaults: ["Regulation", "India", "Economy"], category: "regulation", tier: 3, maxItems: 18 },
  { name: "RBI — Notifications", url: "https://rbi.org.in/notifications_rss.xml", defaults: ["Regulation", "India", "Economy"], category: "regulation", tier: 3, maxItems: 18 },
  { name: "Economic Times — Markets", url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", defaults: ["Markets", "Business", "India"], category: "india-markets", tier: 2, maxItems: 18 },
  { name: "Economic Times — Economy", url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms", defaults: ["Economy", "Business", "India"], category: "economy", tier: 2, maxItems: 16 },
  { name: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml", defaults: ["Business", "Markets"], category: "business", tier: 2 },
  { name: "BBC Technology", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", defaults: ["Technology"], category: "technology", tier: 2 },
  { name: "BBC Culture", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", defaults: ["Entertainment", "Culture"], category: "culture", tier: 2 },
  { name: "BBC Health", url: "https://feeds.bbci.co.uk/news/health/rss.xml", defaults: ["Health"], category: "health", tier: 2 },
  { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml?edition=uk", defaults: ["Sports"], category: "sports", tier: 2 },
  { name: "BBC India", url: "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml", defaults: ["India", "World"], category: "world", tier: 2 },
  { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", defaults: ["World"], category: "world", tier: 2 },
  { name: "BBC Science", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", defaults: ["Science", "World"], category: "technology", tier: 2 },
  { name: "The Hindu — India", url: "https://www.thehindu.com/news/national/feeder/default.rss", defaults: ["India"], category: "world", tier: 2 },
  { name: "Times of India", url: "https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms", defaults: ["India"], category: "world", tier: 1 },
  { name: "New York Times — Business", url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml", defaults: ["Business", "Markets", "US"], category: "us-markets", tier: 2 },
  { name: "New York Times — Technology", url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml", defaults: ["Technology", "US"], category: "technology", tier: 2 },
  { name: "US Federal Reserve", url: "https://www.federalreserve.gov/feeds/press_all.xml", defaults: ["Regulation", "US", "Economy"], category: "regulation", tier: 3 },
  { name: "US SEC", url: "https://www.sec.gov/news/pressreleases.rss", defaults: ["Regulation", "US", "Markets"], category: "regulation", tier: 3 },
  { name: "NPR — Business", url: "https://feeds.npr.org/1006/rss.xml", defaults: ["Business", "US"], category: "us-markets", tier: 2 },
  { name: "CNBC — Top News", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", defaults: ["Business", "Markets", "US"], category: "us-markets", tier: 2 },
  { name: "NASA", url: "https://www.nasa.gov/news-release/feed/", defaults: ["Science", "Technology"], category: "technology", tier: 3 },
  { name: "Times of India — Entertainment", url: "https://timesofindia.indiatimes.com/rssfeeds/1081479906.cms", defaults: ["Entertainment", "Culture", "India"], category: "culture", tier: 1 },
  { name: "Times of India — Sports", url: "https://timesofindia.indiatimes.com/rssfeeds/4719148.cms", defaults: ["Sports", "India"], category: "sports", tier: 1 },
  { name: "Economic Times — Mutual Funds", url: "https://economictimes.indiatimes.com/mf/rssfeeds/359241701.cms", defaults: ["Personal Finance", "Markets", "India"], category: "personal-finance", tier: 2, maxItems: 14 },
  { name: "Livemint — News", url: "https://www.livemint.com/rss/news", defaults: ["Business", "Markets", "India"], category: "business", tier: 2, maxItems: 14 },
  { name: "Livemint — Markets", url: "https://www.livemint.com/rss/markets", defaults: ["Markets", "Business", "India"], category: "india-markets", tier: 2, maxItems: 14 },
  { name: "The Hindu BusinessLine", url: "https://www.thehindubusinessline.com/feeder/default.rss", defaults: ["Business", "Economy", "India"], category: "business", tier: 2, maxItems: 14 },
  { name: "Hindustan Times — India", url: "https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml", defaults: ["India", "World"], category: "world", tier: 2, maxItems: 14 },
  { name: "NDTV — Top Stories", url: "https://feeds.feedburner.com/ndtvnews-top-stories", defaults: ["India", "World"], category: "world", tier: 1, maxItems: 10 },
];

const tagRules: Record<string, string[]> = {
  AI: ["artificial intelligence", " ai ", "openai", "machine learning", "chatgpt", "gemini", "nvidia", "language model"],
  India: ["india", "indian", "delhi", "mumbai", "bengaluru", "gujarat", "parliament", "rupee"],
  US: ["united states", "u.s.", "american", "america", "washington", "wall street", "federal reserve", "white house"],
  Markets: ["market", "stocks", "shares", "sensex", "nifty", "investor", "inflation", "interest rate"],
  Economy: ["economy", "gdp", "inflation", "employment", "jobs report", "monetary policy", "fiscal", "tariff"],
  Regulation: ["regulator", "regulation", "sebi", "sec ", "federal reserve", "rbi", "circular", "enforcement"],
  "Personal Finance": ["personal finance", "mutual fund", "retirement", "pension", "insurance", "tax", "savings"],
  Energy: ["energy", "oil", "gas", "renewable", "solar", "power sector"],
  Technology: ["technology", "software", "internet", "chip", "smartphone", "cyber", "digital", "app"],
  Business: ["business", "company", "economy", "bank", "revenue", "profit", "trade", "industry"],
  Startups: ["startup", "venture", "funding", "founder", "seed round"],
  World: ["world", "global", "international", "united states", "europe", "china", "ukraine", "russia"],
  Science: ["science", "research", "space", "climate", "nasa", "satellite", "study"],
  Health: ["health", "medical", "hospital", "disease", "doctor", "vaccine", "nutrition"],
  Cricket: ["cricket", "test match", "ipl", "bcci", "wicket", "innings"],
  Sports: ["sport", "football", "tennis", "match", "tournament", "championship"],
  Entertainment: ["film", "cinema", "actor", "music", "bollywood", "television", "streaming"],
  Culture: ["culture", "celebrity", "film", "cinema", "actor", "music", "bollywood", "television", "streaming", "fashion", "art"],
};

const impactKeywords = [
  "monetary policy", "interest rate", "repo rate", "inflation", "gdp", "budget", "tax", "tariff",
  "sebi", "rbi", "federal reserve", "sec ", "circular", "regulation", "mutual fund", "pension",
  "insurance", "nifty", "sensex", "rupee", "bond", "yield", "earnings", "merger", "acquisition",
  "ipo", "liquidity", "oil", "trade deal", "employment", "jobs report",
];

const promotionalPatterns = [
  "should you buy", "buy the dip", "multibagger", "target price", "stocks to buy", "top stocks",
  "before everyone else", "could make you rich", "sure-shot", "guaranteed return",
];

const routineOfficialPatterns = ["auction of", "tender", "monetary penalty on", "holiday under"];
const duplicateStopWords = new Set(["about", "after", "again", "against", "amid", "among", "before", "being", "from", "have", "into", "more", "over", "says", "that", "their", "this", "with", "will", "your", "india", "indian", "latest", "news"]);

const namedEntities: Record<string, string> = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  hellip: "…", bull: "•", middot: "·", copy: "©", reg: "®", trade: "™",
  euro: "€", pound: "£", yen: "¥", cent: "¢", deg: "°", times: "×", divide: "÷",
  laquo: "«", raquo: "»", sect: "§", para: "¶", dagger: "†", Dagger: "‡",
  permil: "‰", prime: "′", Prime: "″", frasl: "⁄", minus: "−", plusmn: "±",
  sup2: "²", sup3: "³", frac12: "½", frac14: "¼", frac34: "¾", micro: "µ",
};

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      try { return String.fromCodePoint(Number.parseInt(hex, 16)); } catch { return " "; }
    })
    .replace(/&#(\d+);/g, (_, code: string) => {
      try { return String.fromCodePoint(Number(code)); } catch { return " "; }
    })
    .replace(/&([a-z][a-z0-9]+);/gi, (match, name: string) => namedEntities[name.toLowerCase()] ?? namedEntities[name] ?? match)
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ").trim();
}

function normaliseHttpUrl(value: string, base: string) {
  try {
    let text = value.trim();
    // A few official feeds (notably SEBI) double-prefix PDF links:
    // https://www.sebi.gov.in/https://www.sebi.gov.in/file.pdf
    const doubled = text.match(/^https?:\/\/[^/]+\/(https?:\/\/.+)$/i);
    if (doubled) text = doubled[1];
    const url = new URL(text, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (url.username || url.password) return "";
    return url.toString();
  } catch {
    return "";
  }
}

function stripFeedChrome(value: string) {
  return value
    .replace(/\s*(Read more|Continue reading|View full article)\s*$/i, "")
    .replace(/\s*The post .{0,180} appeared first on .{0,120}$/i, "")
    .replace(/\s*(Today’s APOD|Today's APOD)\s+Archive\s+Submissions\s+Index\s+Search\s+Calendar\s+RSS\s+Education\s+About[\s\S]*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function field(item: string, name: string) {
  const match = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return match ? decode(match[1]) : "";
}

function attr(item: string, element: string, attribute: string) {
  const match = item.match(new RegExp(`<${element}[^>]*${attribute}=["']([^"']+)["'][^>]*>`, "i"));
  return match?.[1]?.replace(/&amp;/g, "&") ?? "";
}

function summarise(description: string) {
  const words = decode(description).split(" ").filter(Boolean);
  const brief = words.slice(0, 68).join(" ");
  if (!brief) return "Open the original report for the latest details and complete context.";
  return `${brief}${words.length > 68 ? "…" : ""}`;
}

function assignTags(title: string, description: string, defaults: string[]) {
  const text = ` ${title} ${description} `.toLowerCase();
  const matches = Object.entries(tagRules)
    .filter(([, keywords]) => keywords.some((keyword) => text.includes(keyword)))
    .map(([tag]) => tag);
  return Array.from(new Set([...defaults, ...matches])).slice(0, 4);
}

const IST_OFFSET_MS = 330 * 60 * 1000;
const monthIndex: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

function parsePublished(value: string) {
  const text = value.trim();
  if (!text) return Number.NaN;
  // SEBI emits "09 Dec, 2026 +0530", which Date.parse does not handle.
  const sebi = text.match(/^(\d{1,2})\s+([A-Za-z]{3}),?\s+(\d{4})(?:\s+([+-])(\d{2}):?(\d{2}))?$/);
  if (sebi) {
    const day = Number(sebi[1]);
    const month = monthIndex[sebi[2].toLowerCase()];
    const year = Number(sebi[3]);
    if (month !== undefined) {
      const offset = sebi[4] ? (Number(sebi[5]) * 60 + Number(sebi[6] || 0)) * 60_000 * (sebi[4] === "-" ? -1 : 1) : IST_OFFSET_MS;
      return Date.UTC(year, month, day) - offset;
    }
  }
  const parsed = Date.parse(text);
  if (!Number.isFinite(parsed)) return parsed;
  // RSS dates without a zone (notably RBI "Wed, 09 Dec 2026 18:30:00") are
  // rendered by the Worker in UTC. Indian sources mean IST, so parse them as IST
  // instead of relying on the runtime timezone.
  const noZone = text.match(/^(?:[A-Z][a-z]{2},\s+)?(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (noZone) {
    const month = monthIndex[noZone[2].toLowerCase()];
    if (month !== undefined) return Date.UTC(Number(noZone[3]), month, Number(noZone[1]), Number(noZone[4]), Number(noZone[5]), Number(noZone[6])) - IST_OFFSET_MS;
  }
  return parsed;
}

function ageLabel(timestamp: number, now: number) {
  if (!Number.isFinite(timestamp)) return "Date unavailable";
  if (timestamp > now + 15 * 60_000) return "Time unavailable";
  const hours = Math.max(0, Math.round((now - timestamp) / 3_600_000));
  return hours < 1 ? "Just now" : hours < 24 ? `${hours} hr ago` : `${Math.round(hours / 24)}d ago`;
}

function timestampOf(story: RawStory, fallback: number) {
  const timestamp = parsePublished(story.published);
  return Number.isFinite(timestamp) ? timestamp : fallback;
}

function primaryCategory(story: RawStory, tags: string[]): FeedCategory {
  const text = `${story.title} ${story.description}`.toLowerCase();
  if (story.source.category === "regulation" || tags.includes("Regulation")) return "regulation";
  if (tags.includes("Personal Finance") || /mutual fund|retirement|pension|insurance|income tax|savings/.test(text)) return "personal-finance";
  if (story.source.category === "india-markets" || (tags.includes("India") && tags.includes("Markets"))) return "india-markets";
  if (story.source.category === "us-markets" || (tags.includes("US") && tags.includes("Markets"))) return "us-markets";
  return story.source.category;
}

function importanceScore(story: RawStory, tags: string[], now: number) {
  const text = ` ${story.title} ${story.description} `.toLowerCase();
  const ageHours = Math.max(0, (now - timestampOf(story, now - 36 * 3_600_000)) / 3_600_000);
  const freshness = Math.max(0, 54 - ageHours * 1.15);
  const impact = Math.min(30, impactKeywords.filter((keyword) => text.includes(keyword)).length * 5);
  const authority = story.source.tier * 11;
  const categoryBonus: Record<FeedCategory, number> = {
    regulation: 9,
    "india-markets": 7,
    "personal-finance": 6,
    "us-markets": 5,
    economy: 7,
    business: 5,
    technology: 6,
    world: 6,
    culture: 6,
    health: 7,
    sports: 5,
    science: 6,
  };
  const quality = story.description.length > 150 ? 6 : story.description.length > 60 ? 2 : -8;
  const promotionalPenalty = promotionalPatterns.some((pattern) => text.includes(pattern)) ? 24 : 0;
  const routinePenalty = routineOfficialPatterns.some((pattern) => text.includes(pattern)) ? 12 : 0;
  return freshness + impact + authority + categoryBonus[primaryCategory(story, tags)] + quality - promotionalPenalty - routinePenalty;
}

function duplicateTokens(title: string) {
  return new Set(title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((word) => word.length > 3 && !duplicateStopWords.has(word)));
}

function isNearDuplicate(leftTokens: Set<string>, rightTokens: Set<string>) {
  if (!leftTokens.size || !rightTokens.size) return false;
  let overlap = 0;
  leftTokens.forEach((token) => { if (rightTokens.has(token)) overlap += 1; });
  const union = new Set([...leftTokens, ...rightTokens]).size;
  return overlap >= 3 && overlap / union >= 0.58;
}

async function readBounded(response: Response, limit = 4_000_000) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let output = "";
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > limit) {
      await reader.cancel("Feed exceeded size limit");
      return "";
    }
    output += decoder.decode(value, { stream: true });
  }
  return output + decoder.decode();
}

async function collect(source: FeedSource) {
  const startedAt = Date.now();
  try {
    const response = await fetch(source.url, { headers: { Accept: "application/rss+xml, application/xml, text/xml", "User-Agent": "IntelFlow/0.2 (+https://intelflow.in)" }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return { stories: [] as RawStory[], health: { name: source.name, status: `HTTP ${response.status}`, count: 0, responseMs: Date.now() - startedAt } };
    const xml = await readBounded(response);
    if (!xml) return { stories: [] as RawStory[], health: { name: source.name, status: "empty", count: 0, responseMs: Date.now() - startedAt } };
    const rssItems = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)];
    const atomItems = rssItems.length ? [] : [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)];
    const stories = [...rssItems, ...atomItems].slice(0, source.maxItems || 14).map((match) => {
      const item = match[1];
      const title = field(item, "title");
      const description = stripFeedChrome(field(item, "description") || field(item, "summary") || field(item, "content:encoded") || field(item, "content"));
      const link = normaliseHttpUrl(field(item, "link") || attr(item, "atom:link", "href") || attr(item, "link", "href"), source.url);
      const published = field(item, "pubDate") || field(item, "dc:date") || field(item, "published") || field(item, "updated");
      const rawImage = attr(item, "media:content", "url") || attr(item, "media:thumbnail", "url") || attr(item, "enclosure", "url") || item.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] || "";
      const image = normaliseHttpUrl(decode(rawImage), link || source.url);
      return { title, description, link, published, image, source };
    }).filter((story) => story.title && story.link);
    return { stories, health: { name: source.name, status: stories.length ? "live" : "empty", count: stories.length, responseMs: Date.now() - startedAt } };
  } catch (error) {
    const status = error instanceof Error && /timeout/i.test(error.name + error.message) ? "timeout" : "unavailable";
    return { stories: [] as RawStory[], health: { name: source.name, status, count: 0, responseMs: Date.now() - startedAt } };
  }
}

type RelatedStory = { title: string; source: string; sourceUrl: string; published: string };
type RankedStory = RawStory & { tags: string[]; score: number; category: FeedCategory; coverage: number; related: RelatedStory[]; duplicateKey: string; duplicateWords: Set<string> };

function clusterAndRank(stories: RawStory[], now: number) {
  const ranked = stories.filter((story) => {
    const timestamp = parsePublished(story.published);
    return !Number.isFinite(timestamp) || (timestamp > now - 7 * 86_400_000 && timestamp < now + 86_400_000);
  }).map((story): RankedStory => {
    const tags = assignTags(story.title, story.description, story.source.defaults);
    return {
      ...story,
      tags,
      category: primaryCategory(story, tags),
      score: importanceScore(story, tags, now),
      coverage: 1,
      related: [{ title: story.title, source: story.source.name, sourceUrl: story.link, published: story.published }],
      duplicateKey: story.title.toLowerCase().replace(/[^a-z0-9]/g, ""),
      duplicateWords: duplicateTokens(story.title),
    };
  }).sort((a, b) => b.score - a.score);

  const clusters: RankedStory[] = [];
  ranked.forEach((story) => {
    const existing = clusters.find((candidate) => {
      const publishedClose = Math.abs(timestampOf(candidate, now) - timestampOf(story, now)) < 72 * 3_600_000;
      return story.duplicateKey === candidate.duplicateKey || (publishedClose && isNearDuplicate(candidate.duplicateWords, story.duplicateWords));
    });
    if (existing) {
      existing.coverage += 1;
      existing.score += 4;
      existing.related.push({ title: story.title, source: story.source.name, sourceUrl: story.link, published: story.published });
      if (!existing.image && story.image) existing.image = story.image;
      return;
    }
    clusters.push(story);
  });
  return clusters.sort((a, b) => b.score - a.score);
}

function balanceTopStories(stories: RankedStory[], limit = 80) {
  const openingSequence: FeedCategory[] = [
    "world", "technology", "culture", "india-markets", "health", "business",
    "sports", "economy", "science", "personal-finance", "world", "culture",
    "technology", "regulation", "business", "sports", "us-markets", "health",
  ];
  const selected: RankedStory[] = [];
  const used = new Set<string>();
  const sourceCounts = new Map<string, number>();
  const add = (story?: RankedStory) => {
    if (!story || used.has(story.link)) return false;
    selected.push(story);
    used.add(story.link);
    sourceCounts.set(story.source.name, (sourceCounts.get(story.source.name) || 0) + 1);
    return true;
  };

  openingSequence.forEach((category) => {
    const candidate = stories.find((story) => story.category === category && !used.has(story.link) && (sourceCounts.get(story.source.name) || 0) < 3);
    add(candidate);
  });
  stories.forEach((story) => {
    if (selected.length < 20 && (sourceCounts.get(story.source.name) || 0) < 3) add(story);
  });
  stories.forEach((story) => {
    if (selected.length < limit && (sourceCounts.get(story.source.name) || 0) < 4) add(story);
  });
  return selected.slice(0, limit);
}

export async function GET(request: Request) {
  const force = new URL(request.url).searchParams.has("refresh");
  const cacheKey = new Request("https://intelflow.in/__intelflow_cache/feed", { method: "GET" });
  const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  const mutable = (response: Response) => new Response(response.body, { status: response.status, statusText: response.statusText, headers: new Headers(response.headers) });
  if (cache && !force) {
    const cached = await cache.match(cacheKey).catch(() => null);
    if (cached) return mutable(cached);
  }

  const limit = await rateLimit(`feed:${clientIp(request)}`, 60, 60);
  if (!limit.allowed) return Response.json({ error: "Too many feed requests." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const batches = await Promise.all(sources.map(collect));
  const now = Date.now();
  const ranked = clusterAndRank(batches.flatMap((batch) => batch.stories), now);
  const ordered = balanceTopStories(ranked);
  const stories = ordered.map((story) => {
    const timestamp = parsePublished(story.published);
    return {
      id: Math.abs([...story.link].reduce((hash, character) => ((hash << 5) - hash + character.charCodeAt(0)) | 0, 0)),
      title: story.title,
      summary: story.description.trim() && story.description.trim() !== story.title.trim() ? summarise(story.description) : "Read the original report for the full details.",
      source: story.source.name,
      sourceTier: story.source.tier,
      sourceUrl: story.link,
      publishedAt: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : "",
      age: ageLabel(timestamp, now),
      tags: story.tags,
      image: story.image || "/brand/story-placeholder.svg",
      coverage: story.coverage,
      related: story.related.slice(0, 5).map((item) => {
        return { title: item.title, source: item.source, sourceUrl: item.sourceUrl, age: ageLabel(parsePublished(item.published), now) };
      }),
      category: story.category,
      importance: Math.round(story.score),
    };
  });
  const sourceHealth = batches.map((batch) => batch.health);
  const generatedAt = new Date().toISOString();
  const payload = {
    stories,
    sources: sources.length,
    activeSources: sourceHealth.filter((source) => source.status === "live").length,
    contributingSources: new Set(stories.map((story) => story.source)).size,
    sourceHealth,
    generatedAt,
  };
  const kv = (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
  if (kv && stories.length) {
    try { await kv.put("feed:latest", JSON.stringify({ stories, generatedAt }), { expirationTtl: 3600 }); } catch { /* feed.xml can fall back to the daily item */ }
  }
  const response = Response.json(payload, { headers: { "Cache-Control": "public, max-age=20, s-maxage=60, stale-while-revalidate=120" } });
  if (cache && response.ok) { try { await cache.put(cacheKey, response.clone()); } catch { /* cache is best-effort */ } }
  return response;
}
