import { env } from "cloudflare:workers";
import { clientIp, rateLimit } from "../../../lib/rate-limit";
import {
  IMPACT_KEYWORDS,
  SUMMARY_FALLBACK,
  containsKeyword,
  hasGlobalMaterial,
  isFillerStory,
  isIndiaRelevant,
  isLightContent,
  isNearDuplicate,
  isUsDomestic,
  publisherKey,
  storyFingerprint,
  stripFeedChrome,
  summarise,
} from "../../../lib/feed-quality.mjs";

export const dynamic = "force-dynamic";

type FeedCategory = "regulation" | "india-markets" | "personal-finance" | "us-markets" | "economy" | "business" | "technology" | "world" | "culture" | "health" | "sports" | "science";
type FeedRole = "essential" | "specialist" | "light";
type FeedSource = {
  name: string;
  url: string;
  defaults: string[];
  category: FeedCategory;
  tier: 1 | 2 | 3;
  maxItems?: number;
  role: FeedRole;
  ua?: "browser";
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
  // India policy and regulators
  { name: "SEBI — Official updates", url: "https://www.sebi.gov.in/sebirss.xml", defaults: ["Regulation", "India", "Markets"], category: "regulation", tier: 3, maxItems: 15, role: "essential" },
  { name: "RBI — Press releases", url: "https://rbi.org.in/pressreleases_rss.xml", defaults: ["Regulation", "India", "Economy"], category: "regulation", tier: 3, maxItems: 12, role: "essential" },
  { name: "RBI — Notifications", url: "https://rbi.org.in/notifications_rss.xml", defaults: ["Regulation", "India", "Economy"], category: "regulation", tier: 3, maxItems: 12, role: "essential" },
  { name: "PIB — Press releases", url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3&reg=3", defaults: ["India", "Policy", "Government"], category: "regulation", tier: 3, maxItems: 12, role: "essential", ua: "browser" },
  { name: "TRAI — Press releases", url: "https://www.trai.gov.in/rss.xml", defaults: ["Regulation", "India", "Technology"], category: "regulation", tier: 3, maxItems: 8, role: "specialist" },

  // India national news
  { name: "The Hindu — India", url: "https://www.thehindu.com/news/national/feeder/default.rss", defaults: ["India"], category: "world", tier: 2, maxItems: 12, role: "essential" },
  { name: "Hindustan Times — India", url: "https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml", defaults: ["India"], category: "world", tier: 2, maxItems: 12, role: "essential" },
  { name: "The Indian Express — India", url: "https://indianexpress.com/section/india/feed/", defaults: ["India"], category: "world", tier: 2, maxItems: 12, role: "essential" },
  { name: "Times of India — India", url: "https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms", defaults: ["India"], category: "world", tier: 1, maxItems: 12, role: "essential" },
  { name: "NDTV — Top Stories", url: "https://feeds.feedburner.com/ndtvnews-top-stories", defaults: ["India", "World"], category: "world", tier: 1, maxItems: 10, role: "essential" },
  { name: "Deccan Herald — India", url: "https://www.deccanherald.com/feed", defaults: ["India"], category: "world", tier: 2, maxItems: 8, role: "specialist" },
  { name: "The Federal", url: "https://thefederal.com/feed", defaults: ["India", "Politics"], category: "world", tier: 2, maxItems: 10, role: "specialist" },
  { name: "BBC India", url: "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml", defaults: ["India", "World"], category: "world", tier: 2, maxItems: 10, role: "essential" },

  // Markets, economy and business
  { name: "Economic Times — Markets", url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", defaults: ["Markets", "Business", "India"], category: "india-markets", tier: 2, maxItems: 12, role: "essential" },
  { name: "Economic Times — Economy", url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms", defaults: ["Economy", "Business", "India"], category: "economy", tier: 2, maxItems: 12, role: "essential" },
  { name: "Livemint — News", url: "https://www.livemint.com/rss/news", defaults: ["Business", "Markets", "India"], category: "business", tier: 2, maxItems: 12, role: "essential" },
  { name: "Livemint — Markets", url: "https://www.livemint.com/rss/markets", defaults: ["Markets", "Business", "India"], category: "india-markets", tier: 2, maxItems: 12, role: "essential" },
  { name: "The Hindu BusinessLine", url: "https://www.thehindubusinessline.com/feeder/default.rss", defaults: ["Business", "Economy", "India"], category: "business", tier: 2, maxItems: 12, role: "essential" },
  { name: "Business Standard — Top Stories", url: "https://www.business-standard.com/rss/home_page_top_stories.rss", defaults: ["Business", "Markets", "India"], category: "business", tier: 2, maxItems: 12, role: "essential", ua: "browser" },
  { name: "The Hindu — Business", url: "https://www.thehindu.com/business/feeder/default.rss", defaults: ["Business", "Markets", "India"], category: "business", tier: 2, maxItems: 10, role: "specialist" },
  { name: "The Indian Express — Business", url: "https://indianexpress.com/section/business/feed/", defaults: ["Business", "Economy", "India"], category: "business", tier: 2, maxItems: 10, role: "specialist" },
  { name: "Business Today", url: "https://www.businesstoday.in/rss/home", defaults: ["Business", "Markets", "India"], category: "business", tier: 2, maxItems: 10, role: "specialist" },

  // Technology and startups
  { name: "Economic Times — Tech", url: "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms", defaults: ["Technology", "India"], category: "technology", tier: 2, maxItems: 10, role: "specialist" },
  { name: "Livemint — Technology", url: "https://www.livemint.com/rss/technology", defaults: ["Technology", "India"], category: "technology", tier: 2, maxItems: 10, role: "specialist" },
  { name: "Inc42", url: "https://inc42.com/feed/", defaults: ["Technology", "Startups", "India"], category: "technology", tier: 2, maxItems: 10, role: "specialist" },
  { name: "Entrackr", url: "https://entrackr.com/rss", defaults: ["Technology", "Startups", "India"], category: "technology", tier: 2, maxItems: 10, role: "specialist" },
  { name: "YourStory", url: "https://yourstory.com/feed", defaults: ["Technology", "Startups", "India"], category: "technology", tier: 2, maxItems: 10, role: "specialist" },
  { name: "BBC Technology", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", defaults: ["Technology"], category: "technology", tier: 2, maxItems: 10, role: "specialist" },

  // Curated world and global business
  { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", defaults: ["World"], category: "world", tier: 2, maxItems: 10, role: "essential" },
  { name: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml", defaults: ["Business", "Markets"], category: "business", tier: 2, maxItems: 10, role: "specialist" },
  { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", defaults: ["World"], category: "world", tier: 2, maxItems: 10, role: "specialist" },
  { name: "The Guardian — World", url: "https://www.theguardian.com/world/rss", defaults: ["World"], category: "world", tier: 2, maxItems: 10, role: "specialist" },

  // Science and health
  { name: "NASA — News", url: "https://www.nasa.gov/news-release/feed/", defaults: ["Science", "Space", "Technology"], category: "science", tier: 3, maxItems: 8, role: "specialist" },
  { name: "The Hindu — Sci-Tech", url: "https://www.thehindu.com/sci-tech/feeder/default.rss", defaults: ["Science", "Technology", "India"], category: "science", tier: 2, maxItems: 10, role: "specialist" },
  { name: "The Indian Express — Health", url: "https://indianexpress.com/section/health-wellness/feed/", defaults: ["Health", "India"], category: "health", tier: 2, maxItems: 8, role: "specialist" },

  // Sport and culture (light sources still obey the same cleanliness floor)
  { name: "ESPNcricinfo", url: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml", defaults: ["Sports", "Cricket"], category: "sports", tier: 2, maxItems: 12, role: "specialist" },
  { name: "The Hindu — Sport", url: "https://www.thehindu.com/sport/feeder/default.rss", defaults: ["Sports", "India"], category: "sports", tier: 2, maxItems: 10, role: "light" },
  { name: "Times of India — Sports", url: "https://timesofindia.indiatimes.com/rssfeeds/4719148.cms", defaults: ["Sports", "India"], category: "sports", tier: 1, maxItems: 10, role: "light" },
  { name: "Hindustan Times — Entertainment", url: "https://www.hindustantimes.com/feeds/rss/entertainment/rssfeed.xml", defaults: ["Entertainment", "Culture", "India"], category: "culture", tier: 2, maxItems: 10, role: "light" },
  { name: "Times of India — Entertainment", url: "https://timesofindia.indiatimes.com/rssfeeds/1081479906.cms", defaults: ["Entertainment", "Culture", "India"], category: "culture", tier: 1, maxItems: 10, role: "light" },
];

const tagRules: Record<string, string[]> = {
  AI: ["artificial intelligence", " ai ", "openai", "machine learning", "chatgpt", "gemini", "nvidia", "language model"],
  India: ["india", "indian", "delhi", "mumbai", "bengaluru", "gujarat", "parliament", "rupee"],
  US: ["united states", "u.s.", "american", "america", "washington", "wall street", "federal reserve", "white house"],
  Markets: ["market", "stocks", "shares", "sensex", "nifty", "investor", "inflation", "interest rate"],
  Economy: ["economy", "gdp", "inflation", "employment", "jobs report", "monetary policy", "fiscal", "tariff"],
  Regulation: ["regulator", "regulation", "sebi", "sec ", "federal reserve", "rbi", "trai", "pib", "circular", "enforcement"],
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
  Entertainment: ["film", "cinema", "movie", "actor", "actress", "director", "music", "song", "album", "bollywood", "television", "streaming", "trailer", "web series", "box office", "ott", "celebrity"],
  Culture: ["culture", "celebrity", "film", "cinema", "movie", "actor", "music", "bollywood", "television", "streaming", "fashion", "art", "review", "festival"],
};

const impactKeywords = IMPACT_KEYWORDS;

const promotionalPatterns = [
  "should you buy", "buy the dip", "multibagger", "target price", "target of rs", "stocks to buy", "top stocks",
  "before everyone else", "could make you rich", "sure-shot", "guaranteed return", "you won't believe",
  "you won’t believe", "goes viral", "viral video", "what happened next",
];

const routineOfficialPatterns = ["auction of", "tender", "monetary penalty on", "holiday under", "recruitment", "vacancies", "corrigendum", "addendum"];

const NASA_NON_NEWS = /\b(?:APOD|Astronomy Picture of the Day|photo of the day|image of the day|posted this image|Curiosity Blog)\b/i;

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
    if (url.protocol === "http:" && /(?:^|\.)(?:trai\.gov\.in|pib\.gov\.in|sebi\.gov\.in|rbi\.org\.in)$/i.test(url.hostname)) url.protocol = "https:";
    return url.toString();
  } catch {
    return "";
  }
}

function field(item: string, name: string) {
  const match = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return match ? decode(match[1]) : "";
}

function attr(item: string, element: string, attribute: string) {
  const match = item.match(new RegExp(`<${element}[^>]*${attribute}=["']([^"']+)["'][^>]*>`, "i"));
  return match?.[1]?.replace(/&amp;/g, "&") ?? "";
}

function assignTags(title: string, description: string, defaults: string[]) {
  const text = ` ${title} ${description} `.toLowerCase();
  const matches = Object.entries(tagRules)
    .filter(([, keywords]) => keywords.some((keyword) => containsKeyword(text, keyword)))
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
  if (["culture", "sports", "science", "health"].includes(story.source.category)) return story.source.category;
  if (tags.includes("Personal Finance") || /mutual fund|retirement|pension|insurance|income tax|savings/.test(text)) return "personal-finance";
  if (story.source.category === "india-markets" || (tags.includes("India") && tags.includes("Markets"))) return "india-markets";
  if (story.source.category === "us-markets" || (tags.includes("US") && tags.includes("Markets"))) return "us-markets";
  if (story.source.category === "world") {
    if (tags.includes("Cricket") || tags.includes("Sports")) return "sports";
    if (tags.includes("Entertainment") || tags.includes("Culture")) return "culture";
  }
  return story.source.category;
}

function importanceScore(story: RawStory, tags: string[], now: number) {
  const text = ` ${story.title} ${story.description} `.toLowerCase();
  const timestamp = parsePublished(story.published);
  const ageHours = Number.isFinite(timestamp) ? Math.max(0, (now - timestamp) / 3_600_000) : 20;
  const freshness = Math.max(0, 36 - ageHours * 1.25);
  const indiaRelevant = isIndiaRelevant(text, story.source.name, tags);
  const indiaBoost = indiaRelevant ? 22 : 0;
  const impact = Math.min(24, impactKeywords.filter((keyword) => containsKeyword(text, keyword)).length * 4);
  const authority = story.source.tier * 8;
  const roleBonus = story.source.role === "essential" ? 3 : story.source.role === "light" ? -6 : 0;
  const categoryBonus: Record<FeedCategory, number> = {
    regulation: 8,
    "india-markets": 8,
    "personal-finance": 6,
    "us-markets": 2,
    economy: 7,
    business: 5,
    technology: 6,
    world: 5,
    culture: 3,
    health: 7,
    sports: 3,
    science: 6,
  };
  const description = story.description.trim();
  const quality = description.length > 140 ? 5 : description.length > 60 ? 2 : -16;
  const promotionalPenalty = promotionalPatterns.some((pattern) => containsKeyword(text, pattern)) ? 30 : 0;
  const titleLower = story.title.toLowerCase();
  const routinePenalty = routineOfficialPatterns.some((pattern) => containsKeyword(titleLower, pattern)) ? 20 : 0;
  const usDomesticPenalty = isUsDomestic(text, indiaRelevant) ? 22 : 0;
  const globalMaterialBoost = !indiaRelevant && hasGlobalMaterial(text) ? 5 : 0;
  const missingDatePenalty = Number.isFinite(timestamp) ? 0 : 10;
  const lightPenalty = isLightContent(text) ? 9 : 0;
  return freshness + indiaBoost + impact + authority + roleBonus + categoryBonus[primaryCategory(story, tags)]
    + quality + globalMaterialBoost - promotionalPenalty - routinePenalty - usDomesticPenalty - missingDatePenalty - lightPenalty;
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

const FEED_USER_AGENT = "IntelFlow/0.2 (+https://intelflow.in)";
const BROWSER_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

async function collect(source: FeedSource) {
  const startedAt = Date.now();
  try {
    const response = await fetch(source.url, {
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml",
        "User-Agent": source.ua === "browser" ? BROWSER_USER_AGENT : FEED_USER_AGENT,
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return { stories: [] as RawStory[], health: { name: source.name, role: source.role, status: `HTTP ${response.status}`, count: 0, responseMs: Date.now() - startedAt } };
    const xml = await readBounded(response);
    if (!xml) return { stories: [] as RawStory[], health: { name: source.name, role: source.role, status: "empty", count: 0, responseMs: Date.now() - startedAt } };
    const rssItems = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)];
    const atomItems = rssItems.length ? [] : [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)];
    const stories = [...rssItems, ...atomItems].slice(0, source.maxItems || 14).map((match) => {
      const item = match[1];
      const title = stripFeedChrome(field(item, "title"), source.name);
      const rawDescription = field(item, "description") || field(item, "summary") || field(item, "content:encoded") || field(item, "content");
      let description = stripFeedChrome(rawDescription, source.name);
      if (description.toLowerCase() === title.toLowerCase()) description = "";
      const link = normaliseHttpUrl(field(item, "link") || attr(item, "atom:link", "href") || attr(item, "link", "href"), source.url);
      const published = field(item, "pubDate") || field(item, "dc:date") || field(item, "published") || field(item, "updated");
      const rawImage = attr(item, "media:content", "url") || attr(item, "media:thumbnail", "url") || attr(item, "enclosure", "url") || item.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] || "";
      const image = normaliseHttpUrl(decode(rawImage), link || source.url);
      return { title, description, link, published, image, source };
    }).filter((story) => {
      if (!story.title || !story.link) return false;
      if (source.name.startsWith("NASA") && NASA_NON_NEWS.test(`${story.title} ${story.description}`)) return false;
      return !isFillerStory(story);
    });
    return { stories, health: { name: source.name, role: source.role, status: stories.length ? "live" : "empty", count: stories.length, responseMs: Date.now() - startedAt } };
  } catch (error) {
    const status = error instanceof Error && /timeout/i.test(error.name + error.message) ? "timeout" : "unavailable";
    return { stories: [] as RawStory[], health: { name: source.name, role: source.role, status, count: 0, responseMs: Date.now() - startedAt } };
  }
}

type RelatedStory = { title: string; source: string; sourceUrl: string; published: string };
type RankedStory = RawStory & {
  tags: string[];
  score: number;
  category: FeedCategory;
  coverage: number;
  related: RelatedStory[];
  fingerprint: ReturnType<typeof storyFingerprint>;
};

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
      fingerprint: storyFingerprint(story.title, story.description),
    };
  }).sort((a, b) => b.score - a.score);

  const clusters: RankedStory[] = [];
  const seenLinks = new Set<string>();
  ranked.forEach((story) => {
    if (seenLinks.has(story.link)) return;
    seenLinks.add(story.link);
    const storyTimestamp = timestampOf(story, now);
    const existing = clusters.find((candidate) => {
      const publishedClose = Math.abs(timestampOf(candidate, now) - storyTimestamp) <= 48 * 3_600_000;
      return publishedClose && isNearDuplicate(candidate.fingerprint, story.fingerprint);
    });
    if (existing) {
      const distinctPublisher = publisherKey(existing.source.name) !== publisherKey(story.source.name);
      const duplicateLink = existing.related.some((item) => item.sourceUrl === story.link);
      if (distinctPublisher && !duplicateLink && !existing.related.some((item) => item.source === story.source.name)) {
        existing.coverage += 1;
        existing.related.push({ title: story.title, source: story.source.name, sourceUrl: story.link, published: story.published });
        if (!existing.image && story.image) existing.image = story.image;
      }
      // Same-publisher repeats are treated as a single report and dropped.
      return;
    }
    clusters.push(story);
  });
  clusters.forEach((story) => {
    if (story.coverage > 1) story.score += Math.min(15, (story.coverage - 1) * 5);
  });
  return clusters.sort((a, b) => b.score - a.score);
}

const TOP20_LIMIT = 20;
const TOP20_MAX_AGE_HOURS = 36;
const TOP20_MIN_SCORE = 38;
const TOP20_SOURCE_CAP = 3;
const TOP20_PUBLISHER_CAP = 4;
const TOP20_CATEGORY_CAP = 4;
const OVERALL_SOURCE_CAP = 4;
const OVERALL_PUBLISHER_CAP = 6;

function balanceTopStories(stories: RankedStory[], now: number, limit = 80) {
  const selected: RankedStory[] = [];
  const used = new Set<string>();
  const sourceCounts = new Map<string, number>();
  const publisherCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();

  const add = (story: RankedStory) => {
    if (used.has(story.link)) return false;
    selected.push(story);
    used.add(story.link);
    sourceCounts.set(story.source.name, (sourceCounts.get(story.source.name) || 0) + 1);
    const publisher = publisherKey(story.source.name);
    publisherCounts.set(publisher, (publisherCounts.get(publisher) || 0) + 1);
    categoryCounts.set(story.category, (categoryCounts.get(story.category) || 0) + 1);
    return true;
  };

  const isFreshForTop20 = (story: RankedStory) => {
    const timestamp = parsePublished(story.published);
    if (!Number.isFinite(timestamp)) return false;
    const ageHours = (now - timestamp) / 3_600_000;
    return ageHours <= TOP20_MAX_AGE_HOURS;
  };

  // Threshold-based greedy selection: diversity nudges only help stories that
  // already clear the quality floor; no category is forced into the top 20.
  while (selected.length < TOP20_LIMIT) {
    let best: RankedStory | null = null;
    let bestEffective = -Infinity;
    for (const story of stories) {
      if (used.has(story.link)) continue;
      if (!isFreshForTop20(story)) continue;
      if (story.score < TOP20_MIN_SCORE) continue;
      if ((sourceCounts.get(story.source.name) || 0) >= TOP20_SOURCE_CAP) continue;
      if ((publisherCounts.get(publisherKey(story.source.name)) || 0) >= TOP20_PUBLISHER_CAP) continue;
      const categoryCount = categoryCounts.get(story.category) || 0;
      if (categoryCount >= TOP20_CATEGORY_CAP) continue;
      let effective = story.score;
      if (categoryCount === 0) effective += 6;
      else effective -= (categoryCount - 1) * 5;
      if (selected.length < 10 && categoryCount >= 2) effective -= 6;
      if (effective > bestEffective) {
        best = story;
        bestEffective = effective;
      }
    }
    if (!best) break;
    add(best);
  }

  // If fewer than 20 fresh candidates cleared the floor, top up only with fresh
  // stories that still respect the source caps (never stale filler).
  for (const story of stories) {
    if (selected.length >= TOP20_LIMIT) break;
    if (!isFreshForTop20(story)) continue;
    if ((sourceCounts.get(story.source.name) || 0) >= TOP20_SOURCE_CAP) continue;
    if ((publisherCounts.get(publisherKey(story.source.name)) || 0) >= TOP20_PUBLISHER_CAP) continue;
    add(story);
  }

  for (const story of stories) {
    if (selected.length >= limit) break;
    if ((sourceCounts.get(story.source.name) || 0) >= OVERALL_SOURCE_CAP) continue;
    if ((publisherCounts.get(publisherKey(story.source.name)) || 0) >= OVERALL_PUBLISHER_CAP) continue;
    add(story);
  }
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
  const ordered = balanceTopStories(ranked, now);
  const stories = ordered.map((story) => {
    const timestamp = parsePublished(story.published);
    const cleanedDescription = story.description.trim();
    const hasDescription = Boolean(cleanedDescription) && cleanedDescription.toLowerCase() !== story.title.trim().toLowerCase();
    const summary = hasDescription ? summarise(cleanedDescription) : SUMMARY_FALLBACK;
    return {
      id: Math.abs([...story.link].reduce((hash, character) => ((hash << 5) - hash + character.charCodeAt(0)) | 0, 0)),
      title: story.title,
      summary,
      summaryOrigin: hasDescription ? "publisher-excerpt" : "neutral-fallback",
      source: story.source.name,
      sourceRole: story.source.role,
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
    const istDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    const snapshot = JSON.stringify({ stories, generatedAt, date: istDate });
    try { await kv.put("feed:latest", snapshot, { expirationTtl: 3600 }); } catch { /* feed.xml can fall back to the daily item */ }
    try {
      await kv.put(`daily:${istDate}`, snapshot);
      const rawIndex = await kv.get("daily:index");
      const parsedIndex = rawIndex ? JSON.parse(rawIndex) : [];
      const index: string[] = Array.isArray(parsedIndex) ? parsedIndex.filter((item): item is string => typeof item === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item)) : [];
      const nextIndex = Array.from(new Set([istDate, ...index])).sort().reverse().slice(0, 60);
      await kv.put("daily:index", JSON.stringify(nextIndex));
    } catch { /* archive storage is best-effort; the live feed still renders */ }
  }
  const response = Response.json(payload, { headers: { "Cache-Control": "public, max-age=20, s-maxage=60, stale-while-revalidate=120" } });
  if (cache && response.ok) { try { await cache.put(cacheKey, response.clone()); } catch { /* cache is best-effort */ } }
  return response;
}
