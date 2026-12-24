// Pure editorial-quality helpers shared by the feed route, the audit script
// and fixture tests. No network access and no side effects.

export const SUMMARY_FALLBACK = "Read the original report for the latest details and complete context.";
export const MAX_SUMMARY_WORDS = 68;

// Patterns that identify raw feed/site chrome leaking into titles or summaries.
export const CHROME_PATTERNS = [
  /\bAPOD\b/i,
  /Today['’]s APOD/i,
  /\bArchive\s+Submissions\s+(?:Index\s+)?Search\s+Calendar\s+RSS\b/i,
  /\b(?:Submissions\s+Search\s+APOD\s+Calendar\s+RSS)\b/i,
  /\bRead more\b/i,
  /\bContinue reading\b/i,
  /\bView full article\b/i,
  /\bThe post .{0,200} appeared first on\b/i,
  /\bClick here\b/i,
  /\[\s*(?:…|\.\.\.|&hellip;)\s*\]/i,
  /\bFollow us on\b/i,
];

// Title patterns for non-news/routine items that should never rank as news.
export const FILLER_TITLE_PATTERNS = [
  /^\s*APOD\b/i,
  /\bAstronomy Picture of the Day\b/i,
  /\b(?:photo|picture|image) of the day\b/i,
  /\bdaily (?:photo|picture|image|feature)\b/i,
  /\btop[- ]?10 (?:stock |portfolio |equity )?holdings?\b/i,
  /\btop[- ]?10\b.*\bholdings?\b/i,
  /\bmutual fund\b.*\bholdings?\b/i,
  /\bportfolio holdings?\b/i,
  /\bmonthly holdings?\b/i,
  /\b(?:buy|sell|reduce|accumulate|hold)\s+[^;]{1,70};\s*target of rs\b/i,
  /\btarget of rs\.?\s*[\d,.]+/i,
  /\bstocks to buy\b/i,
  /\btop stocks\b/i,
  /\bshould you buy\b/i,
  /\bbuy the dip\b/i,
  /\bmultibagger\b/i,
  /\bsure[- ]shot\b/i,
  /\bguaranteed returns?\b/i,
  /\bauction of\b/i,
  /\bmonetary penalty on\b/i,
  /\bholiday under\b/i,
  /\b(?:request for proposal|expression of interest|tender notice|corrigendum|addendum to)\b/i,
  /\b(?:recruitment|vacancies|direct recruitment)\b/i,
  /\bextension of last date\b/i,
  /^Money Market Operations\b/i,
  /^Reserve Money\b/i,
  /\b(?:Government Stock|Treasury Bills?|State Development Loans?)\b.*\b(?:Auction|Result|Sale)\b/i,
  /\b(?:Full|Underwriting)?\s*Auction Results?\b/i,
  /\bScheme for (?:writing books?|essay|award|scholarship|research)\b/i,
  /\binvites? (?:applications|entries)\b/i,
  /\b(?:Panel of|List of|Schedule of|Calendar of)\b.*\b(?:holidays|auctions|meetings)\b/i,
  /\b(?:Sectoral Deployment of Bank Credit|Aggregate Deposits|Money Supply for the fortnight)\b/i,
  /^Result of\s+(?:Underwriting\s+)?Auction\b/i,
  /\bconducted on\b.*\bAuction\b/i,
];

const TRAILING_FRAGMENT_WORDS = /\s+(?:and|or|but|with|for|to|of|in|on|at|by|from|as|the|a|an|is|are|was|were|will|be|has|have|had|that|which|who|after|before|amid|over|under|into|than|about|while|when|where|its|their|his|her|our|your)\s*$/i;

export function stripTrailingFragment(value) {
  let text = String(value || "").trim();
  for (let pass = 0; pass < 3; pass += 1) {
    const before = text;
    text = text
      .replace(/[\s,;:–—-]+$/g, "")
      .replace(TRAILING_FRAGMENT_WORDS, "")
      .replace(/\s+/g, " ")
      .trim();
    if (text === before) break;
  }
  return text;
}

export function stripFeedChrome(value, sourceName = "") {
  let text = String(value || "").replace(/\u00a0/g, " ");
  // APOD feeds prepend a navigation block before the actual explanation.
  text = text.replace(/^APOD\s+Science\s+APOD[\s\S]*?(?=Astronomy Picture of the Day)/i, "");
  text = text.replace(/\s*Today['’]s APOD\s+Archive\s+Submissions[\s\S]*$/i, "");
  text = text.replace(/^APOD\s+Science\s+APOD[\s\S]*$/i, "");
  text = text.replace(/\s*\bAPOD\s*:\s*[^–-]{0,80}[–-][\s\S]*?Archive\s+Submissions[\s\S]*$/i, "");
  text = text.replace(/\s*The post .{0,220} appeared first on .{0,160}$/i, "");
  text = text.replace(/\s*(?:Read more|Continue reading|View full article|Read the full (?:story|article)|Full story|Click here)\s*[:.]?\s*$/i, "");
  text = text.replace(/\s*(?:Also read|Read also|Related stories?|Related)\s*:[\s\S]*$/i, "");
  text = text.replace(/\s*(?:Follow us on|Subscribe to (?:our|the) newsletter|Download (?:the|our) app|Join our (?:WhatsApp|Telegram) channel)[\s\S]*$/i, "");
  text = text.replace(/\s*\+?\s*\[\s*(?:…|\.\.\.|&hellip;)\s*\]\s*$/i, "");
  text = text.replace(/\s*(?:…|\.\.\.)\s*$/i, "");
  if (sourceName && /press information bureau/i.test(sourceName)) {
    text = text.replace(/^\s*Press Information Bureau\s*[:|-]?\s*/i, "");
  }
  if (sourceName && /\bTRAI\b/i.test(sourceName)) {
    text = text.replace(/\s*Contact person\b[\s\S]*$/i, "");
    text = text.replace(/\s*Event Category\b[\s\S]*$/i, "");
    text = text.replace(/\s*[a-z]{2,}\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s+\d{2}\/\d{2}\/\d{4}[\s\S]*$/i, "");
    text = text.replace(/\s*(?:File\s+)?Press Release No\.[\s\S]*$/i, "");
    text = text.replace(/\s*Date\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),[\s\S]*$/i, "");
  }
  if (sourceName && /\b(?:RBI|Reserve Bank of India)\b/i.test(sourceName)) {
    text = text.replace(/\s*\([A-Z][^)]{1,60}\)\s*(?:Chief General Manager|Deputy General Manager|General Manager|Director|Executive Director)[\s\S]*$/i, "");
    text = text.replace(/\s*Press Release:\s*[\d/-]+[\s\S]*$/i, "");
  }
  if (sourceName && /\bSEBI\b/i.test(sourceName)) {
    text = text.replace(/\s*Press Release:\s*[\d/-]+[\s\S]*$/i, "");
  }
  return text.replace(/\s+/g, " ").replace(/[,\s]+$/g, "").trim();
}

export function isFillerTitle(title) {
  const value = String(title || "").trim();
  if (!value) return true;
  return FILLER_TITLE_PATTERNS.some((pattern) => pattern.test(value));
}

export function isFillerStory(story) {
  if (!story) return true;
  const title = String(story.title || "");
  if (isFillerTitle(title)) return true;
  const link = String(story.link || story.sourceUrl || "");
  const source = String(story.source?.name || story.source || "");
  if (source && title.toLowerCase() === source.toLowerCase()) return true;
  if (/\b(?:logo|homepage)\b$/i.test(title)) return true;
  try {
    const url = new URL(link);
    if (url.pathname === "/" || url.pathname === "") return true;
  } catch {
    if (!link) return false;
  }
  return false;
}

function isAbbreviation(token) {
  return /^(?:mr|mrs|ms|dr|prof|rs|no|st|inc|ltd|co|corp|govt|vs|etc|u\.s|u\.k|u\.n|e\.g|i\.e|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.$/i.test(token);
}

export function findLastSentenceEnd(text) {
  const matches = [...String(text || "").matchAll(/[.!?](?:["'”’)\]]+)?(?=\s|$)/g)];
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    const end = match.index + match[0].length;
    const before = text.slice(0, end).trim();
    const words = before.split(/\s+/).filter(Boolean);
    if (words.length < 5) continue;
    const token = words[words.length - 1].replace(/(["'”’)\]]+)$/, "");
    if (isAbbreviation(token)) continue;
    // Skip a decimal/version-like token preceded by a single letter ("U.S.").
    if (/^(?:[a-z]\.)+[a-z]\.$/i.test(token)) continue;
    return end;
  }
  return -1;
}

export function summarise(description) {
  const clean = stripFeedChrome(decodeForSummary(description)).trim();
  if (!clean) return SUMMARY_FALLBACK;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= MAX_SUMMARY_WORDS) {
    if (/[.!?](?:["'”’)\]]*)$/.test(clean)) return clean;
    const stripped = stripTrailingFragment(clean);
    if (!stripped) return SUMMARY_FALLBACK;
    // Feeds often drop the terminal period; normalising it keeps the excerpt
    // on a clean sentence boundary without changing any words.
    return /[…]$/.test(stripped) ? stripped : `${stripped}.`;
  }
  const budget = words.slice(0, MAX_SUMMARY_WORDS).join(" ");
  const sentenceEnd = findLastSentenceEnd(budget);
  if (sentenceEnd > 0) {
    const sentence = budget.slice(0, sentenceEnd).trim();
    if (sentence.split(/\s+/).length >= 5) return sentence;
  }
  const clauseMatches = [...budget.matchAll(/[,;:—–]\s+/g)];
  for (let index = clauseMatches.length - 1; index >= 0; index -= 1) {
    const at = clauseMatches[index].index;
    const clause = stripTrailingFragment(budget.slice(0, at));
    if (clause.split(/\s+/).length >= 8) return `${clause}…`;
  }
  const fallback = stripTrailingFragment(budget);
  return fallback ? `${fallback}…` : SUMMARY_FALLBACK;
}

function decodeForSummary(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => { try { return String.fromCodePoint(Number.parseInt(hex, 16)); } catch { return " "; } })
    .replace(/&#(\d+);/g, (_, code) => { try { return String.fromCodePoint(Number(code)); } catch { return " "; } })
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#x2019;|&rsquo;/gi, "’").replace(/&#x2018;|&lsquo;/gi, "‘")
    .replace(/&#x201c;|&ldquo;/gi, "“").replace(/&#x201d;|&rdquo;/gi, "”")
    .replace(/&mdash;/gi, "—").replace(/&ndash;/gi, "–").replace(/&hellip;/gi, "…")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

const keywordRegexCache = new Map();
export function containsKeyword(text, keyword) {
  const value = String(keyword || "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!value) return false;
  let pattern = keywordRegexCache.get(value);
  if (!pattern) {
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    keywordRegexCache.set(value, pattern);
  }
  return pattern.test(String(text || ""));
}

export const INDIA_KEYWORDS = [
  "india", "indian", "delhi", "new delhi", "mumbai", "bengaluru", "bangalore", "chennai",
  "kolkata", "hyderabad", "pune", "ahmedabad", "gujarat", "maharashtra", "kerala", "karnataka",
  "tamil nadu", "telangana", "andhra pradesh", "punjab", "haryana", "rajasthan", "uttar pradesh",
  "madhya pradesh", "bihar", "odisha", "assam", "west bengal", "goa", "jammu", "kashmir",
  "modi", "parliament", "lok sabha", "rajya sabha", "rupee", "rbi", "sebi", "trai", "pib",
  "nifty", "sensex", "isro", "gst", "aadhaar", "upi", "bjp", "supreme court of india",
  "central government", "union government", "chief minister", "indian rupee",
];

export const INDIA_SOURCE_PATTERN = /(?:^|\b)(?:SEBI|RBI|PIB|TRAI|Economic Times|Livemint|Mint|BusinessLine|The Hindu|Hindustan Times|Times of India|NDTV|Deccan Herald|The Federal|Indian Express|Inc42|Entrackr|YourStory|Business Standard|Business Today|BBC India)(?:\b|$)/i;

export function isIndiaRelevant(text, sourceName = "", tags = []) {
  const value = ` ${String(text || "")} `.toLowerCase();
  if (INDIA_KEYWORDS.some((keyword) => containsKeyword(value, keyword))) return true;
  if (Array.isArray(tags) && tags.includes("India")) return true;
  return INDIA_SOURCE_PATTERN.test(String(sourceName || ""));
}

export const IMPACT_KEYWORDS = [
  "monetary policy", "interest rate", "repo rate", "inflation", "gdp", "budget", "tax",
  "tariff", "sebi", "rbi", "trai", "gst", "circular", "regulation", "mutual fund", "pension",
  "insurance", "nifty", "sensex", "rupee", "bond", "yield", "earnings", "merger", "acquisition",
  "ipo", "liquidity", "oil", "trade deal", "employment", "jobs report", "cabinet approves",
  "parliament", "bill passed", "supreme court", "data protection", "semiconductor", "tariff",
  "federal reserve", "big tech", "electric vehicle", "subsidy", "scheme", "npa", "exports",
  "imports", "manufacturing", "startup funding", "layoffs", "rate cut", "rate hike",
];

const GLOBAL_MATERIAL_KEYWORDS = [
  "federal reserve", "fed ", "interest rate", "tariff", "trade deal", "trade war", "sanctions",
  "nvidia", "apple", "google", "alphabet", "microsoft", "amazon", "meta", "openai", "tesla",
  "big tech", "semiconductor", "chips", "crude oil", "opec", "dollar", "treasury yield",
  "global economy", "imf", "world bank", "wto", "g20", "united nations", "ukraine", "russia",
  "china", "taiwan", "middle east", "israel", "gaza", "red sea", "strait of hormuz",
];

export function hasGlobalMaterial(text) {
  const value = ` ${String(text || "")} `.toLowerCase();
  return GLOBAL_MATERIAL_KEYWORDS.some((keyword) => containsKeyword(value, keyword));
}

const US_DOMESTIC_KEYWORDS = [
  "white house", "congress", "senate", "house of representatives", "capitol hill", "washington",
  "donald trump", "trump administration", "supreme court of the united states", "supreme court justices",
  "fbi", "cia", "pentagon", "u.s. economy", "us economy", "american workers", "american families",
  "republican", "democrat", "governor", "mayor", "state legislature", "medicaid", "medicare",
  "social security", "ice ", "immigration enforcement", "school board", "sheriff",
];

export function isUsDomestic(text, indiaRelevant = false) {
  if (indiaRelevant) return false;
  const value = ` ${String(text || "")} `.toLowerCase();
  if (hasGlobalMaterial(value)) return false;
  return US_DOMESTIC_KEYWORDS.some((keyword) => containsKeyword(value, keyword));
}

export function publisherKey(sourceName) {
  return String(sourceName || "")
    .split(/\s+[—–-]\s+/)[0]
    .replace(/\s*\(.*?\)\s*/g, "")
    .trim()
    .toLowerCase();
}

const DUPLICATE_STOP_WORDS = new Set([
  "about", "after", "again", "against", "amid", "among", "before", "being", "from", "have",
  "into", "more", "over", "says", "said", "that", "their", "this", "with", "will", "your",
  "india", "indian", "latest", "news", "today", "live", "updates", "update", "report", "reports",
  "new", "may", "also", "than", "then", "them", "they", "were", "what", "when", "where", "which",
  "while", "who", "why", "how", "its", "his", "her", "our", "out", "off", "per", "via", "not",
  "but", "and", "the", "are", "was", "has", "had", "can", "could", "would", "should", "been",
  "for", "to", "of", "in", "on", "at", "by", "as", "an", "or", "be", "it", "is", "he", "she",
  "we", "you", "us", "all", "one", "two", "three", "four", "five", "amid", "ahead", "under",
]);

const SHORT_KEEP = new Set(["ai", "us", "uk", "fy", "q1", "q2", "q3", "q4", "ipo", "npa", "gst"]);

export function normaliseTokens(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && (word.length > 2 || SHORT_KEEP.has(word)) && !DUPLICATE_STOP_WORDS.has(word));
}

export function duplicateTokens(text) {
  return new Set(normaliseTokens(text));
}

export function extractNumbers(text) {
  const matches = String(text || "").match(/\d+(?:[.,]\d+)*%?/g) || [];
  return new Set(matches.map((value) => value.replace(/,/g, "").replace(/%$/, "")).filter((value) => value.length > 0));
}

export function extractEntities(title) {
  const words = String(title || "").match(/[A-Za-z][A-Za-z0-9&.'-]*/g) || [];
  const entities = new Set();
  words.forEach((word, index) => {
    const cleaned = word.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
    if (cleaned.length < 2 || DUPLICATE_STOP_WORDS.has(cleaned)) return;
    const letters = word.replace(/[^A-Za-z]/g, "");
    const isAcronym = letters.length >= 2 && letters === letters.toUpperCase();
    const isCapitalised = index > 0 && /^[A-Z]/.test(word);
    if (isAcronym || isCapitalised) entities.add(cleaned);
  });
  return entities;
}

export function normalisedTitleKey(title) {
  return String(title || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}

const POSITIVE_DIRECTION = new Set(["jump", "jumps", "jumped", "rise", "rises", "rose", "rally", "rallies", "gain", "gains", "gained", "surge", "surges", "climb", "climbs", "climbed", "higher", "advance", "advances", "boost", "boosts", "soar", "soars", "recover", "recovers", "rebound", "rebounds"]);
const NEGATIVE_DIRECTION = new Set(["drop", "drops", "dropped", "fall", "falls", "fell", "slump", "slumps", "slumped", "tank", "tanks", "tanked", "decline", "declines", "declined", "lower", "loss", "losses", "slide", "slides", "slid", "plunge", "plunges", "plunged", "sink", "sinks", "sank", "dip", "dips", "dipped", "weaken", "weakens", "weakened", "slip", "slips", "slipped", "cut", "cuts", "down"]);
export function directionOf(text) {
  const tokens = normaliseTokens(text);
  let positive = false;
  let negative = false;
  tokens.forEach((token) => {
    if (POSITIVE_DIRECTION.has(token)) positive = true;
    if (NEGATIVE_DIRECTION.has(token)) negative = true;
  });
  if (positive && !negative) return "positive";
  if (negative && !positive) return "negative";
  return null;
}

export function storyFingerprint(title, description = "") {
  const titleTokens = duplicateTokens(title);
  return {
    titleKey: normalisedTitleKey(title),
    titleTokens,
    descriptionTokens: duplicateTokens(description),
    numbers: extractNumbers(`${title} ${description}`),
    titleNumbers: extractNumbers(title),
    entities: extractEntities(title),
    direction: directionOf(title),
  };
}

function intersectionSize(left, right) {
  if (!left || !right || !left.size || !right.size) return 0;
  let overlap = 0;
  const [small, large] = left.size <= right.size ? [left, right] : [right, left];
  small.forEach((token) => { if (large.has(token)) overlap += 1; });
  return overlap;
}

export function isNearDuplicate(left, right) {
  if (!left || !right) return false;
  if (left.titleKey && right.titleKey && left.titleKey === right.titleKey) return true;
  if (left.direction && right.direction && left.direction !== right.direction) return false;
  const lt = left.titleTokens || new Set();
  const rt = right.titleTokens || new Set();
  if (!lt.size || !rt.size) return false;
  const overlap = intersectionSize(lt, rt);
  if (!overlap) return false;
  const union = new Set([...lt, ...rt]).size;
  const jaccard = overlap / union;
  const containment = overlap / Math.min(lt.size, rt.size);

  const ln = left.numbers || new Set();
  const rn = right.numbers || new Set();
  const sharedNumbers = intersectionSize(ln, rn);
  if (ln.size && rn.size && sharedNumbers === 0 && jaccard < 0.78) return false;

  const le = left.entities || new Set();
  const re = right.entities || new Set();
  const sharedEntities = intersectionSize(le, re);
  if (le.size && re.size && sharedEntities === 0 && overlap < 4 && jaccard < 0.65) return false;

  const ld = left.descriptionTokens || new Set();
  const rd = right.descriptionTokens || new Set();
  const descOverlap = intersectionSize(ld, rd);
  const descUnion = new Set([...ld, ...rd]).size;
  const descJaccard = descUnion ? descOverlap / descUnion : 0;
  if (descOverlap && descUnion >= 6 && descJaccard >= 0.5 && overlap >= 2 && (sharedNumbers + sharedEntities) >= 1) return true;
  if (overlap >= 4 && jaccard >= 0.5 && (sharedNumbers + sharedEntities) >= 1) return true;
  if (overlap >= 5 && jaccard >= 0.38 && (sharedNumbers + sharedEntities) >= 1) return true;
  if (overlap >= 6 && jaccard >= 0.35 && (sharedNumbers + sharedEntities) >= 1) return true;
  if (overlap >= 2 && sharedEntities >= 3) return true;
  if (overlap >= 3 && jaccard >= 0.62) return true;
  if (overlap >= 3 && containment >= 0.75 && (sharedNumbers + sharedEntities) >= 1) return true;
  if (overlap >= 2 && jaccard >= 0.4 && (sharedNumbers + sharedEntities) >= 2) return true;
  if (descJaccard >= 0.62 && descOverlap >= 6 && overlap >= 2) return true;
  return false;
}

export function isSummarySentenceEnd(summary) {
  const value = String(summary || "").trim();
  if (!value) return false;
  return /[.!?](?:["'”’)\]]*)$/.test(value);
}

export const LIGHT_CONTENT_PATTERNS = [
  "movie review", "film review", "box office", "celebrity", "fashion", "recipe", "horoscope",
  "festival wishes", "fans create", "fan moment", "in pics", "red carpet", "airport look",
  "style statement", "photos:", "web series review", "song review", "sleeper hit", "sleeper hits",
];

export function isLightContent(text) {
  const value = ` ${String(text || "").toLowerCase()} `;
  return LIGHT_CONTENT_PATTERNS.some((pattern) => value.includes(pattern));
}

// Exported for audit/tests without duplicating the keyword list.
export const AUDIT_FILLER_PATTERNS = FILLER_TITLE_PATTERNS;
