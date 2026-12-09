"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: { client_id: string; callback: (response: { credential: string }) => void | Promise<void> }) => void;
      prompt: () => void;
    };
  };
};

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    google?: GoogleIdentity;
  }
}

const googleClientId = "530840408871-o2dq3b2bfo4346n5at0i44f7oa526h44.apps.googleusercontent.com";
const consumerResetVersion = 4;

function analyticsAllowed() {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem("intelflow:analytics-consent") === "granted"; } catch { return false; }
}

function trackEvent(name: string, parameters: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined" || !analyticsAllowed()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...parameters });
}

function productEvent(event: string, details: { storyId?: string | number; topic?: string; properties?: Record<string, unknown> } = {}) {
  if (typeof window === "undefined" || !analyticsAllowed()) return;
  try {
    const getId = (key: string) => { let value = sessionStorage.getItem(key); if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(key, value); } return value; };
    let anonymousId = localStorage.getItem("intelflow:anonymous-id"); if (!anonymousId) { anonymousId = crypto.randomUUID(); localStorage.setItem("intelflow:anonymous-id", anonymousId); }
    void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, body: JSON.stringify({ event, anonymousId, sessionId: getId("intelflow:session-id"), storyId: details.storyId, topic: details.topic, properties: { platform: "web", ...(details.properties || {}) } }) }).catch(() => undefined);
  } catch {
    // Storage can be unavailable in private browsing; analytics must not break the app.
  }
}

type Story = {
  id: number;
  title: string;
  summary: string;
  source: string;
  sourceUrl: string;
  age: string;
  publishedAt?: string;
  tags: string[];
  image: string;
  coverage: number;
  sourceTier?: number;
  category?: string;
  importance?: number;
  related?: Array<{ title: string; source: string; sourceUrl: string; age: string }>;
};

type SourceHealth = { name: string; status: string; count: number; responseMs: number };
type FeedMood = "for-you" | "light" | "surprise" | "daily-seven";
type StoryPreference = "more" | "less" | "hidden";
type FeedPreferences = { stories: Record<string, StoryPreference>; sources: Record<string, "hidden">; tags: Record<string, number> };
const emptyFeedPreferences: FeedPreferences = { stories: {}, sources: {}, tags: {} };

type AppPage = "feed" | "explore" | "saved" | "pro";
type ProTab = "desk" | "studio" | "regulators" | "profile";
type StudioTool = "note" | "image";

const appPages: AppPage[] = ["feed", "explore", "saved", "pro"];
const proTabs: ProTab[] = ["desk", "studio", "regulators", "profile"];

type DistributorProfile = {
  name: string;
  arn: string;
  euin: string;
  phone: string;
  disclaimer: string;
  brandColor: string;
  logo: string;
};
type PersonalProfile = { name: string; title: string; photo: string; email: string; googleSub: string; interests?: string[] };
const defaultPersonalProfile: PersonalProfile = { name: "", title: "", photo: "", email: "", googleSub: "" };

type TrialState = { startedAt: number; actions: number };
type ShareStats = { views: number; sourceClicks: number; contactClicks: number; expiresAt: number; revokedAt: number | null };
type OwnedShare = { id: string; url: string; ownerToken: string; title: string; createdAt: number; expiresAt: number; stats?: ShareStats };
type CompanyProfile = { ticker: string; name: string; sector: string; aliases: string[] };
type CompanyImpact = {
  ticker: string;
  name: string;
  direction: "Potentially positive" | "Potentially negative" | "Mixed / conditional" | "Uncertain";
  confidence: "Direct mention" | "Thematic mention";
  directness: "Direct mention" | "Sector read-through" | "Manually attached";
  mechanism: string;
  verify: string;
  posture: "Watchlist" | "Wait for proof" | "Re-underwrite";
};
type ManualCompanyLinks = Record<string, string[]>;
type RegulatorUpdate = {
  id: string;
  authority: "SEBI" | "AMFI" | "RBI" | "IRDAI" | "PFRDA";
  title: string;
  url: string;
  publishedAt: string;
  documentType: "PDF" | "Official page";
  category: string;
  audience: string;
  brief: string;
};
type RegulatorHealth = { authority: RegulatorUpdate["authority"]; status: string; count: number; responseMs: number; url: string };
type DocumentBrief = {
  method: string;
  extractionStatus: string;
  category: string;
  affectedAudience: string[];
  effectiveDate: string;
  keyPoints: string[];
  action: string;
  disclaimer: string;
  error?: string;
};
const trialDays = 7;
const trialActions = 10;
const trialStorageKey = "intelflow:pro-trial";
const ownedSharesStorageKey = "intelflow:owned-shares";
const companyWatchlistStorageKey = "intelflow:company-watchlist";
const manualCompanyLinksStorageKey = "intelflow:manual-company-links";

function getTrialStatus(trial: TrialState | null) {
  if (!trial) return { locked: false, day: 0, daysRemaining: trialDays, actionsRemaining: trialActions };
  const elapsedDays = Math.max(0, Math.floor((Date.now() - trial.startedAt) / 86_400_000));
  return {
    locked: elapsedDays >= trialDays || trial.actions >= trialActions,
    day: Math.min(trialDays, elapsedDays + 1),
    daysRemaining: Math.max(0, trialDays - elapsedDays),
    actionsRemaining: Math.max(0, trialActions - trial.actions),
  };
}

const defaultDistributorProfile: DistributorProfile = {
  name: "",
  arn: "",
  euin: "",
  phone: "",
  disclaimer: "Mutual fund investments are subject to market risks. Read all scheme-related documents carefully.",
  brandColor: "#5b4df5",
  logo: "",
};

const companyUniverse: CompanyProfile[] = [
  { ticker: "RELIANCE", name: "Reliance Industries", sector: "Energy & diversified", aliases: ["reliance industries", "reliance industries limited", "ril"] },
  { ticker: "ONGC", name: "ONGC", sector: "Oil & gas", aliases: ["oil and natural gas corporation", "ongc"] },
  { ticker: "IOC", name: "Indian Oil", sector: "Oil marketing", aliases: ["indian oil corporation", "indian oil", "ioc"] },
  { ticker: "INTERGLOBE", name: "InterGlobe Aviation", sector: "Aviation", aliases: ["interglobe aviation", "indigo airlines"] },
  { ticker: "ASIANPAINT", name: "Asian Paints", sector: "Paints", aliases: ["asian paints"] },
  { ticker: "GLENMARK", name: "Glenmark Pharmaceuticals", sector: "Pharma", aliases: ["glenmark pharmaceuticals", "glenmark pharma", "glenmark"] },
  { ticker: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma", aliases: ["sun pharmaceutical", "sun pharma"] },
  { ticker: "DRREDDY", name: "Dr. Reddy's Laboratories", sector: "Pharma", aliases: ["dr. reddy's", "dr reddy's", "dr reddys", "drreddy"] },
  { ticker: "CIPLA", name: "Cipla", sector: "Pharma", aliases: ["cipla"] },
  { ticker: "LUPIN", name: "Lupin", sector: "Pharma", aliases: ["lupin"] },
  { ticker: "TCS", name: "Tata Consultancy Services", sector: "IT services", aliases: ["tata consultancy services", "tcs"] },
  { ticker: "INFY", name: "Infosys", sector: "IT services", aliases: ["infosys", "infy"] },
  { ticker: "HCLTECH", name: "HCLTech", sector: "IT services", aliases: ["hcl technologies", "hcltech", "hcl tech"] },
  { ticker: "WIPRO", name: "Wipro", sector: "IT services", aliases: ["wipro"] },
  { ticker: "HDFCBANK", name: "HDFC Bank", sector: "Banking", aliases: ["hdfc bank"] },
  { ticker: "ICICIBANK", name: "ICICI Bank", sector: "Banking", aliases: ["icici bank"] },
  { ticker: "SBIN", name: "State Bank of India", sector: "Banking", aliases: ["state bank of india", "sbi"] },
  { ticker: "BAJFINANCE", name: "Bajaj Finance", sector: "Consumer finance", aliases: ["bajaj finance"] },
  { ticker: "TATAMOTORS", name: "Tata Motors", sector: "Automobiles", aliases: ["tata motors"] },
  { ticker: "MARUTI", name: "Maruti Suzuki", sector: "Automobiles", aliases: ["maruti suzuki", "maruti"] },
  { ticker: "M&M", name: "Mahindra & Mahindra", sector: "Automobiles", aliases: ["mahindra & mahindra", "mahindra and mahindra"] },
  { ticker: "TATAPOWER", name: "Tata Power", sector: "Power", aliases: ["tata power"] },
  { ticker: "NTPC", name: "NTPC", sector: "Power", aliases: ["ntpc"] },
  { ticker: "HDFCLIFE", name: "HDFC Life", sector: "Insurance", aliases: ["hdfc life"] },
  { ticker: "SBILIFE", name: "SBI Life", sector: "Insurance", aliases: ["sbi life"] },
];

function companyByTicker(ticker: string) {
  return companyUniverse.find((company) => company.ticker === ticker);
}

function companyImpact(company: CompanyProfile, values: Omit<CompanyImpact, "ticker" | "name">): CompanyImpact {
  return { ticker: company.ticker, name: company.name, ...values };
}

function getCompanyImpacts(story: Story, manualTickers: string[] = []) {
  const text = `${story.title} ${story.summary}`.toLowerCase();
  const impacts: CompanyImpact[] = [];
  const add = (impact: CompanyImpact) => {
    if (!impacts.some((item) => item.ticker === impact.ticker)) impacts.push(impact);
  };
  const containsAny = (...terms: string[]) => terms.some((term) => text.includes(term));
  const containsAlias = (alias: string) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
  };

  companyUniverse.forEach((company) => {
    if (!company.aliases.some(containsAlias)) return;
    const pharmaRegulatory = company.sector === "Pharma" && containsAny("usfda", "u.s. fda", "fda approval", "regulatory approval", "drug approval", "gets nod");
    add(companyImpact(company, pharmaRegulatory ? {
      direction: "Potentially positive", confidence: "Direct mention", directness: "Direct mention",
      mechanism: "The reported regulatory milestone may support a product opportunity, subject to launch timing and commercial significance.",
      verify: "Confirm the exact product, entity, market size, competition and launch status in the company or exchange filing.", posture: "Wait for proof",
    } : {
      direction: "Uncertain", confidence: "Direct mention", directness: "Direct mention",
      mechanism: "The company is named directly, but the earnings or valuation effect cannot be established from the headline alone.",
      verify: "Check the original filing, affected financial line item, management commentary and whether the market has already reacted.", posture: "Re-underwrite",
    }));
  });

  if (containsAny("crude oil", "oil price", "brent", "opec")) {
    const reliance = companyByTicker("RELIANCE");
    const ongc = companyByTicker("ONGC");
    const interglobe = companyByTicker("INTERGLOBE");
    if (reliance) add(companyImpact(reliance, { direction: "Mixed / conditional", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Upstream realisations, refining margins and petrochemical spreads can move in different directions.", verify: "Check crude direction, refining and product spreads, inventory effects and management commentary.", posture: "Watchlist" }));
    if (ongc) add(companyImpact(ongc, { direction: "Potentially positive", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Sustained higher crude can support upstream realisations, subject to policy and production variables.", verify: "Check realised prices, production, windfall taxes or subsidy exposure and the duration of the move.", posture: "Watchlist" }));
    if (interglobe) add(companyImpact(interglobe, { direction: "Potentially negative", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Aviation turbine fuel is a material operating cost, although fares, hedging and demand can offset part of the pressure.", verify: "Check ATF prices, fare environment, capacity, hedging and management guidance.", posture: "Watchlist" }));
  }

  if (containsAny("repo rate", "interest rate", "rate cut", "rate hike", "liquidity", "rbi policy")) {
    ["HDFCBANK", "BAJFINANCE"].forEach((ticker) => { const company = companyByTicker(ticker); if (company) add(companyImpact(company, { direction: "Mixed / conditional", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Funding costs, loan growth, deposit competition and margins can respond differently to a rate or liquidity change.", verify: "Check the official policy, transmission timing, asset-liability mix and management margin guidance.", posture: "Watchlist" })); });
  }

  if (containsAny("rupee", "dollar", "currency", "us technology spending", "global technology spending", "it spending")) {
    ["TCS", "INFY"].forEach((ticker) => { const company = companyByTicker(ticker); if (company) add(companyImpact(company, { direction: "Mixed / conditional", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Export revenue translation may benefit from currency moves, while client budgets and hedging determine the operating effect.", verify: "Check constant-currency growth, deal commentary, cross-currency impact and hedging disclosures.", posture: "Watchlist" })); });
  }

  if (containsAny("electric vehicle", "ev sales", "vehicle demand", "auto sales", "emission norms")) {
    ["TATAMOTORS", "M&M"].forEach((ticker) => { const company = companyByTicker(ticker); if (company) add(companyImpact(company, { direction: "Mixed / conditional", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Demand, product mix, incentives and transition costs may affect volumes and margins differently.", verify: "Check model-level volumes, incentives, battery costs, market share and margin guidance.", posture: "Watchlist" })); });
  }

  if (containsAny("renewable energy", "power demand", "electricity demand", "solar capacity", "power tariff")) {
    ["NTPC", "TATAPOWER"].forEach((ticker) => { const company = companyByTicker(ticker); if (company) add(companyImpact(company, { direction: "Mixed / conditional", confidence: "Thematic mention", directness: "Sector read-through", mechanism: "Capacity additions, utilisation, tariffs and financing costs determine whether the theme becomes an earnings driver.", verify: "Check commissioned capacity, project returns, tariff orders, fuel availability and debt funding.", posture: "Watchlist" })); });
  }

  manualTickers.forEach((ticker) => {
    const company = companyByTicker(ticker);
    if (company && !impacts.some((impact) => impact.ticker === ticker)) add(companyImpact(company, {
      direction: "Uncertain", confidence: "Thematic mention", directness: "Manually attached",
      mechanism: "A distributor attached this company for further research; IntelFlow has not inferred a directional effect.",
      verify: "Document the transmission channel and verify it against an official company or exchange disclosure.", posture: "Wait for proof",
    }));
  });

  return impacts.sort((a, b) => Number(b.confidence === "Direct mention") - Number(a.confidence === "Direct mention")).slice(0, 4);
}

function impactSummary(impact: CompanyImpact) {
  return `${impact.name} (${impact.ticker}) — ${impact.direction}. ${impact.mechanism}`;
}

type DailyDeskAction = { id: string; title: string; reason: string; newsTriggered?: boolean };

function buildDailyDeskActions(stories: Story[]) {
  const text = stories.map((story) => `${story.title} ${story.summary}`).join(" ").toLowerCase();
  const actions: DailyDeskAction[] = [
    { id: "morning-five", title: "Read the Morning 5", reason: "Start with the five most relevant market, business and regulatory signals." },
    { id: "company-impact", title: "Review Company Impact", reason: "Check the transmission channel and verification requirement before drawing a conclusion." },
    { id: "regulator-watch", title: "Check official regulator updates", reason: "Use the authority’s own circular or notice as the source of truth." },
    { id: "client-update", title: "Prepare one useful client update", reason: "Keep the client action short, neutral and connected to their existing plan." },
  ];
  const add = (action: DailyDeskAction) => { if (!actions.some((item) => item.id === action.id)) actions.push(action); };
  if (stories.some((story) => story.tags.includes("Regulation"))) add({ id: "news-regulation", title: "Verify today’s regulatory headline", reason: "Confirm the official circular, effective date and affected category before communicating it.", newsTriggered: true });
  if (/(crude oil|oil price|brent|opec)/.test(text)) add({ id: "news-oil", title: "Review crude-sensitive company links", reason: "Separate upstream, refining and input-cost effects instead of applying one direction to every company.", newsTriggered: true });
  if (/(repo rate|interest rate|rate cut|rate hike|rbi policy|liquidity)/.test(text)) add({ id: "news-rates", title: "Check rate and liquidity transmission", reason: "Review funding costs, margins, credit demand and the timing of policy transmission.", newsTriggered: true });
  if (stories.some((story) => story.tags.includes("US"))) add({ id: "news-us", title: "Note the India link from US news", reason: "Identify whether the channel is currency, rates, demand, technology spending or sentiment.", newsTriggered: true });
  if (/(usfda|u\.s\. fda|fda approval|drug approval|gets nod)/.test(text)) add({ id: "news-pharma", title: "Confirm the pharma filing", reason: "Verify the product, company entity, launch status, market opportunity and competition.", newsTriggered: true });
  if (stories.some((story) => getCompanyImpacts(story).some((impact) => impact.confidence === "Direct mention"))) add({ id: "news-company", title: "Verify direct company references", reason: "Check the exchange filing and identify the first financial line item that could change.", newsTriggered: true });
  return actions.slice(0, 9);
}

const interests = [
  ["AI", "Artificial Intelligence", "✦"],
  ["India", "India", "IN"],
  ["US", "United States", "US"],
  ["Markets", "Markets", "↗"],
  ["Economy", "Economy", "◒"],
  ["Regulation", "Policy & Regulation", "§"],
  ["Personal Finance", "Personal Finance", "₹"],
  ["Technology", "Technology", "◫"],
  ["Business", "Business", "₹"],
  ["Startups", "Startups", "◌"],
  ["World", "World", "◎"],
  ["Science", "Science", "⌁"],
  ["Energy", "Energy", "◉"],
  ["Health", "Health", "+"],
  ["Cricket", "Cricket", "●"],
  ["Sports", "Sports", "◆"],
  ["Entertainment", "Entertainment", "▷"],
] as const;

const emptyStory: Story = {
  id: 0,
  title: "No live story available",
  summary: "The live feed is unavailable. Retry the feed before creating or sharing content.",
  source: "IntelFlow",
  sourceUrl: "https://intelflow.in/",
  age: "Unavailable",
  tags: [],
  image: "/brand/story-placeholder.svg",
  coverage: 0,
  sourceTier: 0,
};

const storage = {
  get<T>(key: string, fallback: T): T {
    if (typeof window === "undefined") return fallback;
    try {
      const value = localStorage.getItem(key);
      return value ? (JSON.parse(value) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};

function resizePhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    if (!file.type.startsWith("image/")) { reject(new Error("Choose an image file.")); return; }
    if (file.size > 8 * 1024 * 1024) { reject(new Error("Choose an image smaller than 8 MB.")); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("The image could not be decoded."));
      image.onload = () => {
        const max = 512;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) { reject(new Error("The image could not be resized.")); return; }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function imageFrom(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => { const image = new Image(); image.crossOrigin = "anonymous"; image.onload = () => resolve(image); image.onerror = reject; image.src = url; });
}

async function createShareImage(story: Story, profile: PersonalProfile) {
  const canvas = document.createElement("canvas"); canvas.width = 1080; canvas.height = 1350;
  const context = canvas.getContext("2d"); if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#f4f6f8"; context.fillRect(0, 0, 1080, 1350);
  context.fillStyle = "#ffffff"; context.fillRect(42, 42, 996, 1266);
  context.fillStyle = "#111827"; context.beginPath(); context.roundRect(76, 76, 64, 64, 15); context.fill();
  context.fillStyle = "#22c55e"; context.beginPath(); context.roundRect(91, 91, 13, 34, 6); context.fill();
  context.fillStyle = "#c8f229"; context.beginPath(); context.moveTo(111, 91); context.lineTo(127, 91); context.lineTo(111, 124); context.closePath(); context.fill();
  context.fillStyle = "#111827"; context.font = "800 34px Arial"; context.fillText("IntelFlow", 160, 118);
  context.fillStyle = "#2563eb"; context.font = "800 18px Arial"; context.fillText((story.tags[0] || "TOP STORY").toUpperCase(), 78, 218);
  const titleSize = story.title.length > 105 ? 55 : story.title.length > 70 ? 62 : 70;
  context.fillStyle = "#111827"; context.font = `800 ${titleSize}px Arial`;
  const titleBottom = wrapCanvasText(context, story.title, 78, 302, 924, titleSize * 1.13, 6);
  context.fillStyle = "#596273"; context.font = "500 27px Arial";
  const summaryBottom = wrapCanvasText(context, story.summary, 78, titleBottom + 30, 924, 39, 4);
  const sourceY = Math.min(890, summaryBottom + 38);
  context.fillStyle = "#eef4ff"; context.beginPath(); context.roundRect(78, sourceY, 924, 62, 12); context.fill();
  context.fillStyle = "#2563eb"; context.font = "800 20px Arial"; context.fillText(`SOURCE · ${story.source.toUpperCase().slice(0, 66)}`, 102, sourceY + 39);
  const identityY = 1004;
  context.fillStyle = "#111827"; context.beginPath(); context.roundRect(78, identityY, 924, 240, 20); context.fill();
  try {
    const photo = await imageFrom(profile.photo);
    context.save(); context.beginPath(); context.roundRect(98, identityY + 20, 200, 200, 16); context.clip();
    const scale = Math.max(200 / photo.width, 200 / photo.height);
    context.drawImage(photo, 98 + (200 - photo.width * scale) / 2, identityY + 20 + (200 - photo.height * scale) / 2, photo.width * scale, photo.height * scale); context.restore();
  } catch {
    context.fillStyle = "#2563eb"; context.beginPath(); context.roundRect(98, identityY + 20, 200, 200, 16); context.fill();
    context.fillStyle = "#fff"; context.font = "800 82px Arial"; context.textAlign = "center"; context.fillText(profile.name.slice(0, 1).toUpperCase(), 198, identityY + 146); context.textAlign = "left";
  }
  context.fillStyle = "#fff"; context.font = "800 40px Arial"; wrapCanvasText(context, profile.name, 330, identityY + 84, 620, 48, 2);
  context.fillStyle = "#aeb8c7"; context.font = "600 25px Arial"; wrapCanvasText(context, profile.title || "Sharing what matters", 330, identityY + 160, 620, 34, 2);
  context.fillStyle = "#667085"; context.font = "700 18px Arial";
  let sourceHost = "intelflow.in";
  try { sourceHost = new URL(story.sourceUrl).hostname.replace(/^www\./, ""); } catch { sourceHost = "intelflow.in"; }
  context.fillText(`PUBLISHER EXCERPT · ${sourceHost.toUpperCase().slice(0, 36)} · INTELFLOW.IN`, 78, 1282);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Image creation failed")), "image/png"));
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [selected, setSelected] = useState<string[]>(["India", "World", "Entertainment", "Technology", "Sports", "Health"]);
  const [activeTag, setActiveTag] = useState("For you");
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [page, setPage] = useState<AppPage>("feed");
  const [proTab, setProTab] = useState<ProTab>("desk");
  const [studioTool, setStudioTool] = useState<StudioTool>("note");
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedStories, setFeedStories] = useState<Story[]>([]);
  const [feedState, setFeedState] = useState<"loading" | "live" | "error">("loading");
  const [feedError, setFeedError] = useState("");
  const [savedSnapshots, setSavedSnapshots] = useState<Story[]>(() => storage.get("intelflow:saved-stories", []));
  const [trial, setTrial] = useState<TrialState | null>(null);
  const [profile, setProfile] = useState<DistributorProfile>(defaultDistributorProfile);
  const [personalProfile, setPersonalProfile] = useState<PersonalProfile>(defaultPersonalProfile);
  const [personalOpen, setPersonalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [viewedStories, setViewedStories] = useState<string[]>([]);
  const [feedMood, setFeedMood] = useState<FeedMood>("for-you");
  const [feedPreferences, setFeedPreferences] = useState<FeedPreferences>(emptyFeedPreferences);
  const [feedSessionSeed, setFeedSessionSeed] = useState(1);
  const [explainStory, setExplainStory] = useState<Story | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [activeSources, setActiveSources] = useState(0);
  const [contributingSources, setContributingSources] = useState(0);
  const [sourceHealth, setSourceHealth] = useState<SourceHealth[]>([]);
  const [sourceCount, setSourceCount] = useState(0);
  const [companyWatchlist, setCompanyWatchlist] = useState<string[]>([]);
  const [manualCompanyLinks, setManualCompanyLinks] = useState<ManualCompanyLinks>({});

  useEffect(() => {
    const appliedResetVersion = storage.get("intelflow:consumer-reset-version", 0);
    if (appliedResetVersion < consumerResetVersion) {
      Object.keys(localStorage)
        .filter((key) => key.startsWith("intelflow:"))
        .forEach((key) => localStorage.removeItem(key));
      sessionStorage.removeItem("intelflow:session-id");
      storage.set("intelflow:consumer-reset-version", consumerResetVersion);
      setSavedSnapshots([]);
    }
    setOnboarded(storage.get("intelflow:onboarded", false));
    const freshInterests = ["India", "World", "Entertainment", "Technology", "Sports", "Health"];
    const interestVersion = storage.get("intelflow:interest-version", 0);
    setSelected(interestVersion < 2 ? freshInterests : storage.get("intelflow:interests", freshInterests));
    if (interestVersion < 2) storage.set("intelflow:interest-version", 2);
    setBookmarks(storage.get("intelflow:bookmarks", []));
    setCompanyWatchlist(storage.get(companyWatchlistStorageKey, []));
    setManualCompanyLinks(storage.get(manualCompanyLinksStorageKey, {}));
    const savedTrial = storage.get<TrialState | null>(trialStorageKey, null);
    if (savedTrial) setTrial(savedTrial);
    else if (storage.get("intelflow:pro-demo", false)) {
      const migratedTrial = { startedAt: Date.now(), actions: 0 };
      storage.set(trialStorageKey, migratedTrial);
      setTrial(migratedTrial);
    }
    setProfile({ ...defaultDistributorProfile, ...storage.get("intelflow:distributor-profile", defaultDistributorProfile) });
    setPersonalProfile({ ...defaultPersonalProfile, ...storage.get("intelflow:personal-profile", defaultPersonalProfile) });
    setViewedStories(storage.get("intelflow:viewed-stories", []));
    setFeedPreferences(storage.get("intelflow:feed-preferences", emptyFeedPreferences));
    setDarkMode(storage.get("intelflow:dark-mode", false));
    const applyUrlState = () => {
      const parameters = new URLSearchParams(window.location.search);
      const requestedPage = parameters.get("view") as AppPage | null;
      const requestedTab = parameters.get("tab");
      const nextPage = requestedPage && appPages.includes(requestedPage) ? requestedPage : "feed";
      const legacyStudioTab = requestedTab === "social" || requestedTab === "notes";
      const nextTab = legacyStudioTab ? "studio" : requestedTab && proTabs.includes(requestedTab as ProTab) ? requestedTab as ProTab : "desk";
      const requestedTool = parameters.get("tool");
      setPage(nextPage);
      setProTab(nextTab);
      setStudioTool(requestedTool === "image" || requestedTab === "social" ? "image" : "note");
      setActiveTag(parameters.get("topic") || "For you");
      if (legacyStudioTab) {
        const canonicalUrl = new URL(window.location.href);
        canonicalUrl.searchParams.set("tab", "studio");
        canonicalUrl.searchParams.set("tool", requestedTab === "social" ? "image" : "note");
        window.history.replaceState({}, "", `${canonicalUrl.pathname}${canonicalUrl.search}${canonicalUrl.hash}`);
      }
    };
    applyUrlState();
    window.addEventListener("popstate", applyUrlState);
    setReady(true);
    productEvent("session_started");
    loadFeed();
    return () => window.removeEventListener("popstate", applyUrlState);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    storage.set("intelflow:dark-mode", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const script = document.createElement("script"); script.src = "https://accounts.google.com/gsi/client"; script.async = true;
    script.onload = () => window.google?.accounts.id.initialize({ client_id: googleClientId, callback: async ({ credential }: { credential: string }) => {
      const response = await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
      if (!response.ok) return;
      const result = await response.json() as { profile: PersonalProfile };
      applyServerProfile(result.profile);
      void loadPersistentSaves();
      productEvent("signed_in", { properties: { provider: "google" } });
      setPersonalOpen(true); trackEvent("google_sign_in", { method: "google" });
    }});
    document.head.appendChild(script); return () => { script.remove(); };
  }, []);

  useEffect(() => {
    fetch("/api/auth/google", { cache: "no-store" }).then((response) => response.ok ? response.json() as Promise<{ profile?: PersonalProfile }> : null).then((result: { profile?: PersonalProfile } | null) => {
      if (!result?.profile) return;
      applyServerProfile(result.profile);
      void loadPersistentSaves();
    }).catch(() => undefined);
  }, []);

  function applyServerProfile(serverProfile: PersonalProfile) {
    setPersonalProfile((current) => {
      const next = { ...serverProfile, title: current.title || serverProfile.title, photo: current.photo || serverProfile.photo };
      storage.set("intelflow:personal-profile", next);
      return next;
    });
    if (Array.isArray(serverProfile.interests) && serverProfile.interests.length) {
      setSelected(serverProfile.interests);
      storage.set("intelflow:interests", serverProfile.interests);
      storage.set("intelflow:interest-version", 2);
    }
  }

  async function loadPersistentSaves() {
    const response = await fetch("/api/saves", { cache: "no-store" });
    if (!response.ok) return;
    const result = await response.json() as { stories?: Story[] };
    const stories = result.stories || [];
    if (!stories.length) return;
    const ids = stories.map((story) => story.id);
    setBookmarks((current) => { const next = Array.from(new Set([...current, ...ids])); storage.set("intelflow:bookmarks", next); return next; });
    setSavedSnapshots((current) => {
      const known = new Set(current.map((story) => String(story.id)));
      const next = [...current, ...stories.filter((story) => !known.has(String(story.id)))];
      storage.set("intelflow:saved-stories", next);
      return next;
    });
  }

  useEffect(() => {
    const storyId = new URLSearchParams(window.location.search).get("story");
    if (!storyId) {
      setExplainStory(null);
      return;
    }
    const linkedStory = feedStories.find((story) => String(story.id) === storyId);
    if (linkedStory) setExplainStory(linkedStory);
  }, [feedStories, page, proTab]);

  function loadFeed(force = false) {
    setRefreshing(true);
    setFeedState((current) => current === "live" ? "live" : "loading");
    setFeedError("");
    fetch(`/api/feed${force ? `?refresh=${Date.now()}` : ""}`, { cache: force ? "no-store" : "default" })
      .then((response) => response.ok ? response.json() as Promise<{ stories?: Story[]; generatedAt?: string; activeSources?: number; contributingSources?: number; sourceHealth?: SourceHealth[]; sources?: number }> : Promise.reject(new Error("Feed unavailable")))
      .then((data: { stories?: Story[]; generatedAt?: string; activeSources?: number; contributingSources?: number; sourceHealth?: SourceHealth[]; sources?: number }) => {
        if (!Array.isArray(data.stories)) throw new Error("Feed response was incomplete");
        setFeedStories(data.stories);
        if (Array.isArray(data.sourceHealth)) setSourceHealth(data.sourceHealth);
        setFeedState(data.stories.length === 0 && (data.activeSources || 0) === 0 ? "error" : "live");
        if (!data.stories.length && (data.activeSources || 0) === 0) setFeedError("No news source responded. Try again in a moment.");
        if (force) setFeedSessionSeed((value) => value + 1);
        if (data.generatedAt) setLastUpdated(new Date(data.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        if (typeof data.activeSources === "number") setActiveSources(data.activeSources);
        if (typeof data.contributingSources === "number") setContributingSources(data.contributingSources);
        if (typeof data.sources === "number") setSourceCount(data.sources);
      })
      .catch((error: unknown) => {
        setFeedState("error");
        setFeedError(error instanceof Error ? error.message : "Feed unavailable");
      })
      .finally(() => setRefreshing(false));
  }

  const rankedStories = useMemo(() => {
    const visible = feedStories.filter((story) => feedPreferences.stories[String(story.id)] !== "hidden" && feedPreferences.sources[story.source] !== "hidden");
    const base = activeTag === "For you" ? visible : visible.filter((story) => story.tags.includes(activeTag));
    const unseen = base.filter((story) => !viewedStories.includes(String(story.id)));
    const pool = unseen.length >= 5 ? unseen : base;
    const stableDiscovery = (story: Story) => Math.abs((story.id * 9301 + feedSessionSeed * 49297) % 233280) / 233280;
    const score = (story: Story) => {
      const learned = story.tags.reduce((sum, tag) => sum + (feedPreferences.tags[tag] || 0), 0);
      const explicit = feedPreferences.stories[String(story.id)] === "more" ? 25 : feedPreferences.stories[String(story.id)] === "less" ? -35 : 0;
      if (feedMood === "light") return (story.tags.some((tag) => ["Entertainment", "Culture", "Sports", "Cricket", "Science", "Technology"].includes(tag)) ? 25 : -5) + learned + stableDiscovery(story) * 8;
      if (feedMood === "surprise") return stableDiscovery(story) * 70 + (story.coverage > 1 ? 5 : 0);
      return story.tags.filter((tag) => selected.includes(tag)).length * 12 + learned + explicit + (story.importance || 0) * .08 + stableDiscovery(story) * 5;
    };
    const ordered = [...pool].sort((a, b) => score(b) - score(a));
    return feedMood === "daily-seven" ? ordered.slice(0, 7) : ordered;
  }, [activeTag, selected, feedStories, viewedStories, feedMood, feedPreferences, feedSessionSeed]);

  function recordStoryPreference(story: Story, preference: StoryPreference | "hide-source") {
    setFeedPreferences((current) => {
      const next: FeedPreferences = { stories: { ...current.stories }, sources: { ...current.sources }, tags: { ...current.tags } };
      if (preference === "hide-source") next.sources[story.source] = "hidden";
      else {
        next.stories[String(story.id)] = preference;
        const change = preference === "more" ? 3 : preference === "less" ? -3 : -1;
        story.tags.forEach((tag) => { next.tags[tag] = Math.max(-12, Math.min(12, (next.tags[tag] || 0) + change)); });
      }
      storage.set("intelflow:feed-preferences", next);
      return next;
    });
    productEvent("story_feedback", { storyId: story.id, topic: story.tags[0], properties: { preference, source: story.source } });
  }

  function toggleInterest(tag: string) {
    setSelected((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  }

  function updateInterests(next: string[]) {
    setSelected(next);
    storage.set("intelflow:interests", next);
    storage.set("intelflow:interest-version", 2);
    productEvent("interests_updated", { properties: { interests: next, interest_count: next.length } });
    if (personalProfile.googleSub) {
      void fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ interests: next }) }).catch(() => undefined);
    }
  }

  function finishOnboarding() {
    if (selected.length < 3) return;
    storage.set("intelflow:onboarded", true);
    storage.set("intelflow:interests", selected);
    trackEvent("onboarding_completed", { interest_count: selected.length });
    setOnboarded(true);
    navigate("feed");
  }

  function skipOnboarding() {
    storage.set("intelflow:onboarded", true);
    storage.set("intelflow:interests", selected);
    trackEvent("onboarding_skipped", { interest_count: selected.length });
    setOnboarded(true);
    navigate("feed");
  }

  function toggleBookmark(id: number) {
    const isSaved = bookmarks.includes(id);
    const story = feedStories.find((item) => item.id === id) || savedSnapshots.find((item) => item.id === id);
    const next = isSaved ? bookmarks.filter((item) => item !== id) : [...bookmarks, id];
    setBookmarks(next);
    storage.set("intelflow:bookmarks", next);
    setSavedSnapshots((current) => {
      const nextSnapshots = isSaved
        ? current.filter((item) => item.id !== id)
        : story && !current.some((item) => item.id === id) ? [...current, story] : current;
      storage.set("intelflow:saved-stories", nextSnapshots);
      return nextSnapshots;
    });
    if (!isSaved) trackEvent("story_bookmarked", { item_id: String(id) });
    productEvent(isSaved ? "story_unsaved" : "story_saved", { storyId: id, topic: story?.tags[0] });
    if (personalProfile.googleSub && story) {
      void fetch(`/api/saves${isSaved ? `?storyId=${id}` : ""}`, {
        method: isSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: isSaved ? undefined : JSON.stringify({ story }),
      }).catch(() => undefined);
    }
  }

  function toggleCompanyWatch(ticker: string) {
    setCompanyWatchlist((current) => {
      const next = current.includes(ticker) ? current.filter((item) => item !== ticker) : [...current, ticker];
      storage.set(companyWatchlistStorageKey, next);
      trackEvent("company_watchlist_updated", { ticker, following: next.includes(ticker) });
      return next;
    });
  }

  function attachCompanyToStory(storyId: number, ticker: string) {
    if (!ticker) return;
    setManualCompanyLinks((current) => {
      const key = String(storyId);
      const nextForStory = Array.from(new Set([...(current[key] || []), ticker]));
      const next = { ...current, [key]: nextForStory };
      storage.set(manualCompanyLinksStorageKey, next);
      trackEvent("company_attached_to_story", { item_id: key, ticker });
      return next;
    });
  }

  function writeAppUrl(nextPage: AppPage, options: { tab?: ProTab; story?: Story | null; topic?: string; tool?: StudioTool } = {}) {
    const url = new URL(window.location.href);
    url.searchParams.set("view", nextPage);
    url.searchParams.delete("limit");
    if (nextPage === "pro") {
      url.searchParams.set("tab", options.tab || proTab);
      if (options.story) url.searchParams.set("story", String(options.story.id));
      else url.searchParams.delete("story");
      if ((options.tab || proTab) === "studio") url.searchParams.set("tool", options.tool || studioTool);
      else url.searchParams.delete("tool");
      if ((options.tab || proTab) !== "desk") url.searchParams.delete("impact");
      url.searchParams.delete("topic");
    } else {
      url.searchParams.delete("tab");
      url.searchParams.delete("story");
      url.searchParams.delete("tool");
      url.searchParams.delete("impact");
      const topic = options.topic ?? (nextPage === "feed" ? activeTag : "For you");
      if (nextPage === "feed" && topic !== "For you") url.searchParams.set("topic", topic);
      else url.searchParams.delete("topic");
    }
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function navigate(next: AppPage) {
    setPage(next);
    setMenuOpen(false);
    writeAppUrl(next);
  }

  function navigatePro(nextTab: ProTab, story: Story | null = null, tool: StudioTool = studioTool) {
    setProTab(nextTab);
    setStudioTool(tool);
    setPage("pro");
    setMenuOpen(false);
    setExplainStory(story);
    writeAppUrl("pro", { tab: nextTab, story, tool });
  }

  function chooseTopic(topic: string) {
    setActiveTag(topic);
    setPage("feed");
    writeAppUrl("feed", { topic });
    productEvent("topic_opened", { topic });
  }

  function openStory(story: Story, callback: () => void) { const next=Array.from(new Set([...viewedStories,String(story.id)])).slice(-300); setViewedStories(next); storage.set("intelflow:viewed-stories",next); productEvent("story_viewed",{storyId:story.id,topic:story.tags[0]}); callback(); }

  async function shareStory(story: Story) {
    if (!personalProfile.name) { setPersonalOpen(true); productEvent("share_started", { storyId: story.id, topic: story.tags[0], properties: { login_required: true } }); return; }
    productEvent("share_started", { storyId: story.id, topic: story.tags[0] });
    try {
      const image = await createShareImage(story, personalProfile);
      const file = new File([image], "intelflow-story.png", { type: "image/png" });
      trackEvent("story_image_created", { item_id: String(story.id) });
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: story.title, text: `${story.title} · ${story.source}\n${story.sourceUrl}` });
        productEvent("share_completed", { storyId: story.id, topic: story.tags[0] });
        return;
      }
      const link = document.createElement("a"); link.href = URL.createObjectURL(image); link.download = "intelflow-story.png"; link.click(); window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      productEvent("share_downloaded", { storyId: story.id, topic: story.tags[0] });
    } catch {
      window.alert("The share image could not be created. Please try again.");
    }
  }

  function openGoogleLogin() { window.google?.accounts.id.prompt(); }
  function savePersonalProfile(next: PersonalProfile) { setPersonalProfile(next); storage.set("intelflow:personal-profile", next); if(next.googleSub)void fetch("/api/account",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...next,interests:selected})}).then((response)=>{if(!response.ok)window.alert("Your profile was saved on this device, but the account copy could not be updated. The photo may be too large.");}).catch(()=>undefined); productEvent("profile_updated"); }
  async function signOut(){await fetch("/api/auth/google",{method:"DELETE"});setPersonalProfile(defaultPersonalProfile);storage.set("intelflow:personal-profile",defaultPersonalProfile);setBookmarks([]);setSavedSnapshots([]);storage.set("intelflow:bookmarks",[]);storage.set("intelflow:saved-stories",[]);productEvent("signed_out");setPersonalOpen(false);}
  async function deleteAccount(){if(!window.confirm("Delete your IntelFlow account, saved stories and personal profile?"))return;productEvent("account_deleted");await fetch("/api/account",{method:"DELETE"});setPersonalProfile(defaultPersonalProfile);setBookmarks([]);setSavedSnapshots([]);storage.set("intelflow:personal-profile",defaultPersonalProfile);storage.set("intelflow:bookmarks",[]);storage.set("intelflow:saved-stories",[]);setPersonalOpen(false);}

  if (!ready) return (
    <main className="loading-shell" aria-label="Loading IntelFlow">
      <section className="loading-hero">
        <span>YOUR DAILY SIGNAL</span>
        <h1>A daily briefing from thirty public feeds</h1>
        <p>Regulators, business press, world news, science and sport — clustered, attributed and linked back to the publisher.</p>
        <p className="loading-byline">By Dinesh Mokariya · <a href="https://www.mokariya.com">mokariya.com</a></p>
      </section>
    </main>
  );

  if (!onboarded) {
    return (
      <main className="onboarding-shell">
        <header className="onboarding-brand"><Brand /></header>
        <section className="onboarding-copy">
          <span className="eyebrow">YOUR DAILY BRIEF</span>
          <h1>What are you<br />curious about?</h1>
          <p>Pick a few things you want to understand. Your feed will get smarter from there.</p>
        </section>
        <section className="interest-grid" aria-label="Choose your interests">
          {interests.map(([tag, label, icon]) => {
            const isSelected = selected.includes(tag);
            return (
              <button
                key={tag}
                className={`interest-card ${isSelected ? "selected" : ""}`}
                onClick={() => toggleInterest(tag)}
                aria-pressed={isSelected}
              >
                <span className="interest-icon">{icon}</span>
                <span>{label}</span>
                <span className="interest-check">{isSelected ? "✓" : "+"}</span>
              </button>
            );
          })}
        </section>
        <footer className="onboarding-footer">
          <span>{selected.length} selected</span>
          <div>
            <button type="button" className="onboarding-skip" onClick={skipOnboarding}>Skip for now</button>
            <button disabled={selected.length < 3} onClick={finishOnboarding}>Start my brief <span>→</span></button>
          </div>
        </footer>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Brand />
        <span className="distributor-badge">YOUR DAILY SIGNAL</span>
        <div className="top-actions">
          <button className="theme-toggle" aria-label={darkMode ? "Use light mode" : "Use dark mode"} aria-pressed={darkMode} onClick={() => setDarkMode((value) => !value)}><span>{darkMode ? "☀" : "☾"}</span></button>
          <Link className="support-link" href="/contact">Contact</Link>
          {personalProfile.googleSub ? <button className="avatar-button" aria-label="Open account and site menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>{personalProfile.photo ? <img src={personalProfile.photo} alt="" referrerPolicy="no-referrer" /> : personalProfile.name?.trim().charAt(0).toUpperCase()}</button> : <button className="top-google-login" onClick={openGoogleLogin}><b>G</b><span className="google-label-full">Sign in with Google</span><span className="google-label-short">Sign in</span></button>}
        </div>
        {menuOpen && (
          <div className="profile-menu">
            <span className="profile-menu-label">YOUR INTELFLOW</span>
            <strong>{personalProfile.name || "Your IntelFlow"}</strong>
            <span>Personal details and your public sharing profile.</span>
            <button onClick={() => { setMenuOpen(false); setPersonalOpen(true); }}>Personal details</button>
            <button onClick={() => { setFeedPreferences(emptyFeedPreferences); storage.set("intelflow:feed-preferences", emptyFeedPreferences); setMenuOpen(false); }}>Reset hidden stories</button>
            <div className="profile-menu-links">
              <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/disclosure">Disclosure</Link><Link href="/contact">Contact</Link>
            </div>
          </div>
        )}
      </header>

      <nav className="primary-nav" aria-label="Primary navigation">
        <button className={page === "feed" ? "active" : ""} onClick={() => navigate("feed")}><span>▤</span><b>Feed</b></button>
        <button className={page === "explore" ? "active" : ""} onClick={() => navigate("explore")}><span>◌</span><b>Explore</b></button>
        <button className={page === "saved" ? "active" : ""} onClick={() => navigate("saved")}><span>☆</span><b>Library</b></button>
      </nav>

      <div className="app-main">

      {page !== "pro" && (
        <div className={`feed-status ${feedState} ${refreshing ? "refreshing" : ""}`} role="status" title={sourceHealth.filter((source) => source.status !== "live").map((source) => `${source.name}: ${source.status}`).join("\n") || undefined}>
          <span>
            {feedState === "loading" ? "Loading live sources…" : feedState === "error" ? (feedStories.length ? `Refresh failed. Showing the last successful briefing${lastUpdated ? ` from ${lastUpdated}` : ""}.` : "Live feed unavailable. Headlines below are not shown until a source responds.") : `${activeSources || 0} of ${sourceCount || 30} sources live${contributingSources ? ` · ${contributingSources} contributing` : ""}${sourceHealth.some((source) => source.status !== "live") ? ` · ${sourceHealth.filter((source) => source.status !== "live").length} failed` : ""}${lastUpdated ? ` · updated ${lastUpdated}` : ""}`}
          </span>
          {feedState === "error" && <button type="button" onClick={() => loadFeed(true)}>Retry</button>}
        </div>
      )}

      {(page === "feed" || page === "explore" || page === "saved") && (
        <ConsumerHub
          page={page}
          stories={rankedStories}
          savedStories={Array.from(new Map([...savedSnapshots, ...feedStories.filter((story) => bookmarks.includes(Number(story.id)))].map((story) => [String(story.id), story])).values())}
          bookmarks={bookmarks}
          interests={selected}
          activeTopic={activeTag}
          refreshing={refreshing}
          lastUpdated={lastUpdated}
          feedState={feedState}
          feedError={feedError}
          activeSources={activeSources}
          contributingSources={contributingSources}
          sourceCount={sourceCount}
          onRefresh={() => { productEvent("feed_refreshed", { properties: { viewed_count: viewedStories.length } }); loadFeed(true); }}
          onNavigate={navigate}
          onChooseTopic={chooseTopic}
          onToggleBookmark={toggleBookmark}
          onShare={shareStory}
          onOpenStory={openStory}
          feedMood={feedMood}
          onMoodChange={setFeedMood}
          onStoryPreference={recordStoryPreference}
          onUpdateInterests={updateInterests}
        />
      )}

      {page === "pro" && <DistributorPro stories={feedStories} trial={trial} setTrial={setTrial} profile={profile} setProfile={setProfile} initialStory={explainStory} tab={proTab} tool={studioTool} navigateTab={navigatePro} companyWatchlist={companyWatchlist} manualCompanyLinks={manualCompanyLinks} toggleCompanyWatch={toggleCompanyWatch} attachCompanyToStory={attachCompanyToStory} />}


      </div>
      {personalOpen && <PersonalDetails profile={personalProfile} onClose={() => setPersonalOpen(false)} onSave={savePersonalProfile} onGoogleLogin={openGoogleLogin} onSignOut={signOut} onDelete={deleteAccount} />}
    </main>
  );
}

function ConsumerHub({ page, stories, savedStories, bookmarks, interests, activeTopic, refreshing, lastUpdated, feedState, feedError, activeSources, contributingSources, sourceCount, feedMood, onRefresh, onNavigate, onChooseTopic, onToggleBookmark, onShare, onOpenStory, onMoodChange, onStoryPreference, onUpdateInterests }: {
  page: AppPage;
  stories: Story[];
  savedStories: Story[];
  bookmarks: number[];
  interests: string[];
  activeTopic: string;
  refreshing: boolean;
  lastUpdated: string;
  feedState: "loading" | "live" | "error";
  feedError: string;
  activeSources: number;
  contributingSources: number;
  sourceCount: number;
  onRefresh: () => void;
  onNavigate: (page: AppPage) => void;
  onChooseTopic: (topic: string) => void;
  onToggleBookmark: (id: number) => void;
  onShare: (story: Story) => Promise<void>;
  onOpenStory: (story: Story, callback: () => void) => void;
  feedMood: FeedMood;
  onMoodChange: (mood: FeedMood) => void;
  onStoryPreference: (story: Story, preference: StoryPreference | "hide-source") => void;
  onUpdateInterests: (interests: string[]) => void;
}) {
  const [storyArc, setStoryArc] = useState<Story | null>(null);
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(() => storage.get("intelflow:stop-feedback", false));
  const currentStories = page === "saved" ? savedStories : stories;
  const topicGroups = interests.map((topic) => ({ topic, stories: stories.filter((story) => story.tags.includes(topic)).slice(0, 3) })).filter((group) => group.stories.length);
  const openStoryArc = (story: Story) => onOpenStory(story, () => { productEvent("storyarc_opened", { storyId: story.id, topic: story.tags[0] }); setStoryArc(story); });
  const submitFeedback = (reason: string) => { productEvent("scroll_feedback", { properties: { reason } }); storage.set("intelflow:stop-feedback", true); setFeedbackSent(true); };

  if (page === "explore") return <section className="consumer-surface explore-surface">
    <header className="consumer-heading"><span>EXPLORE</span><h1>Follow your curiosity.</h1><p>Choose a lane when you want it. Your main feed stays uncluttered.</p></header>
    <div className="topic-pills" aria-label="Topics you follow">{interests.map((topic) => <button key={topic} className={activeTopic === topic ? "active" : ""} onClick={() => onChooseTopic(topic)}>{topic}</button>)}</div>
    {!topicGroups.length && <div className="consumer-empty"><span>◌</span><h2>{feedState === "loading" ? "Checking live sources…" : "No topic stories yet."}</h2><p>Try another interest or open your main feed.</p><button onClick={() => onNavigate("feed")}>Go to your flow</button></div>}
    <div className="topic-hubs">{topicGroups.map(({ topic, stories: groupStories }) => <section key={topic} className="topic-hub"><div><span>{topic}</span><button onClick={() => onChooseTopic(topic)}>Open →</button></div>{groupStories.map((story) => <MiniStory key={story.id} story={story} saved={bookmarks.includes(story.id)} onSave={() => onToggleBookmark(story.id)} onOpen={() => openStoryArc(story)} />)}</section>)}</div>
    {storyArc && <StoryArc story={storyArc} onClose={() => setStoryArc(null)} onShare={onShare} />}
  </section>;

  return <section className="consumer-surface">
    {page === "feed" && <header className="feed-heading"><div><span>{activeTopic === "For you" ? "YOUR FLOW" : activeTopic.toUpperCase()}</span><h1>Keep scrolling.<br />Keep up.</h1><p>{lastUpdated ? `Updated ${lastUpdated} · ${activeSources || 0}/${sourceCount || 30} sources live${contributingSources ? ` · ${contributingSources} contributing` : ""}` : "Fresh stories, with the noise turned down."}</p><p className="feed-byline">By <a href="https://www.mokariya.com">Dinesh Mokariya</a></p></div><button className={refreshing ? "is-refreshing" : ""} onClick={onRefresh} disabled={refreshing} aria-label="Refresh stories">↻</button></header>}
    {page === "saved" && <header className="feed-heading"><div><span>YOUR LIBRARY</span><h1>Worth keeping.</h1><p>Stories you saved to return to.</p></div></header>}
    {page === "feed" && <div className="feed-mode-row"><div className="feed-moods" aria-label="Choose feed mode">{([["for-you","For You"],["light","Light & Trending"],["surprise","Surprise Me"],["daily-seven","Daily 7"]] as Array<[FeedMood,string]>).map(([value,label]) => <button key={value} className={feedMood === value ? "active" : ""} onClick={() => { onMoodChange(value); productEvent("feed_mode_changed", { properties: { mode: value } }); }}>{label}</button>)}</div><button className="edit-interests" onClick={() => setInterestsOpen(true)}>＋ Edit interests</button></div>}
    {page === "feed" && feedMood === "daily-seven" && <div className="daily-seven-progress"><strong>Your Daily 7</strong><span>Seven worthwhile stories. A clear finish.</span></div>}
    {!currentStories.length ? <div className="consumer-empty"><span>☆</span><h2>{feedState === "loading" ? "Checking live sources…" : feedState === "error" ? "The live feed is unavailable." : page === "saved" ? "Nothing saved yet." : "No stories match this view."}</h2><p>{feedState === "error" ? feedError || "The publishers did not respond. Try again in a moment." : page === "saved" ? "Save a story and it will appear here, even after it leaves the daily feed." : "Choose another topic or refresh the briefing."}</p>{feedState === "error" ? <button onClick={onRefresh}>Retry</button> : <button onClick={() => onNavigate("feed")}>Go to your flow</button>}</div> : <div className="consumer-feed">{currentStories.map((story, index) => <ConsumerStory key={story.id} story={story} index={index} saved={bookmarks.includes(story.id)} onSave={() => onToggleBookmark(story.id)} onOpen={() => openStoryArc(story)} onShare={() => void onShare(story)} onPreference={(preference) => onStoryPreference(story, preference)} />)}</div>}
    {page === "feed" && feedMood === "daily-seven" && currentStories.length > 0 && <div className="daily-seven-finish"><span>✓</span><strong>You’re caught up.</strong><p>Come back later for a fresh seven.</p></div>}
    {page !== "saved" && <button className="discover-more" onClick={() => onNavigate("explore")}>Explore your topics <span>→</span></button>}
    {page === "feed" && !feedbackSent && <aside className="scroll-feedback"><div><span>ONE QUICK QUESTION</span><strong>What made you stop scrolling?</strong></div><div>{[["useful_story","Found something useful"],["caught_up","I’m caught up"],["repetitive","Too repetitive"],["not_relevant","Not relevant"]].map(([value,label]) => <button key={value} onClick={() => submitFeedback(value)}>{label}</button>)}</div></aside>}
    {storyArc && <StoryArc story={storyArc} onClose={() => setStoryArc(null)} onShare={onShare} />}
    {interestsOpen && <InterestEditor selected={interests} onClose={() => setInterestsOpen(false)} onSave={(next) => { onUpdateInterests(next); setInterestsOpen(false); }} />}
  </section>;
}

function InterestEditor({ selected, onClose, onSave }: { selected: string[]; onClose: () => void; onSave: (interests: string[]) => void }) {
  const [draft, setDraft] = useState(selected);
  const toggle = (tag: string) => setDraft((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="interest-editor" role="dialog" aria-modal="true" aria-label="Edit your interests"><header><div><span>PERSONALISE YOUR FEED</span><h2>What are you curious about?</h2><p>Choose at least three. You can change these whenever you like.</p></div><button className="arc-close" onClick={onClose} aria-label="Close interest editor">×</button></header><div className="interest-editor-grid">{interests.map(([tag,label,icon]) => <button key={tag} className={draft.includes(tag) ? "selected" : ""} onClick={() => toggle(tag)} aria-pressed={draft.includes(tag)}><span>{icon}</span><strong>{label}</strong><i>{draft.includes(tag) ? "✓" : "+"}</i></button>)}</div><footer><span>{draft.length} selected</span><button disabled={draft.length < 3} onClick={() => onSave(draft)}>Save interests</button></footer></aside></div>;
}

function ConsumerStory({ story, index, saved, onSave, onOpen, onShare, onPreference }: { story: Story; index: number; saved: boolean; onSave: () => void; onOpen: () => void; onShare: () => void; onPreference: (preference: StoryPreference | "hide-source") => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <article className={`consumer-story ${index === 0 ? "featured" : ""}`}>
    <button className="story-media" onClick={onOpen} aria-label={`Understand ${story.title}`}><img src={story.image} alt={story.title} loading={index > 2 ? "lazy" : "eager"} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span>{story.tags[0] || "Now"}</span></button>
    <div className="consumer-copy"><div className="consumer-meta"><span>{story.source}{story.sourceTier === 3 ? " · Official" : ""}</span><i /><span title={story.publishedAt || undefined}>{story.age}{story.publishedAt ? ` · ${publishedLabel(story.publishedAt)}` : ""}</span>{story.coverage > 1 && <span>{story.coverage} reports</span>}<div className="story-controls"><button onClick={onSave} aria-label={saved ? "Remove saved story" : "Save story"}>{saved ? "★" : "☆"}</button><button onClick={() => setMenuOpen((value) => !value)} aria-label="Tune this story" aria-expanded={menuOpen}>•••</button>{menuOpen && <div className="story-preference-menu">{[["more","More like this"],["less","Less like this"],["hidden","Hide story"],["hide-source",`Hide ${story.source}`]].map(([value,label]) => <button key={value} onClick={() => { onPreference(value as StoryPreference | "hide-source"); setMenuOpen(false); }}>{label}</button>)}</div>}</div></div><h2><Link onClick={() => productEvent("source_opened", { storyId: story.id, topic: story.tags[0], properties: { placement: "headline" } })} href={`/reader?url=${encodeURIComponent(story.sourceUrl)}&title=${encodeURIComponent(story.title)}&source=${encodeURIComponent(story.source)}`}>{story.title}</Link></h2><p>{story.summary}</p><footer><button onClick={onOpen}>Catch me up <span>+</span></button><a onClick={() => productEvent("source_opened", { storyId: story.id, topic: story.tags[0] })} href={`/reader?url=${encodeURIComponent(story.sourceUrl)}&title=${encodeURIComponent(story.title)}&source=${encodeURIComponent(story.source)}`}>Read source ↗</a><button onClick={onShare} aria-label={`Create and send a story image for ${story.title}`}>Send ↗</button></footer></div>
  </article>;
}

function MiniStory({ story, saved, onSave, onOpen }: { story: Story; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <article className="mini-story"><button onClick={onOpen}><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span>{story.title}</span></button><button onClick={onSave} aria-label={saved ? "Remove saved story" : "Save story"}>{saved ? "★" : "☆"}</button></article>;
}

function StoryArc({ story, onClose, onShare }: { story: Story; onClose: () => void; onShare: (story: Story) => Promise<void> }) {
  const readerUrl = `/reader?url=${encodeURIComponent(story.sourceUrl)}&title=${encodeURIComponent(story.title)}&source=${encodeURIComponent(story.source)}`;
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="story-arc" role="dialog" aria-modal="true" aria-label="Catch me up"><header><div><span>CATCH ME UP · {story.tags.slice(0, 2).join(" · ")}</span><small>{story.coverage > 1 ? `${story.coverage} reports grouped` : story.source} · {story.age}{story.publishedAt ? ` · ${publishedLabel(story.publishedAt)}` : ""}</small></div><button className="arc-close" onClick={onClose} aria-label="Close story context">×</button></header><div className="arc-layout"><div className="arc-lead"><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><h2>{story.title}</h2><p className="arc-summary">{story.summary}</p></div><section className="arc-insight"><div><span>COVERAGE</span><p>{story.related?.length ? story.related.map((item) => `${item.source}: ${item.title}`).join(" · ") : `${story.source} is the attributed publisher for the information currently available.`}</p></div><div><span>WHAT REMAINS OPEN</span><p>Details may change as responses and primary documents emerge. Use the original coverage before treating the development as settled.</p></div></section></div><footer><Link href={readerUrl}>Read the full source ↗</Link><button onClick={() => void onShare(story)}>Send as image</button></footer></aside></div>;
}

function PersonalDetails({ profile, onClose, onSave, onGoogleLogin, onSignOut, onDelete }: { profile: PersonalProfile; onClose: () => void; onSave: (profile: PersonalProfile) => void; onGoogleLogin: () => void; onSignOut: () => void; onDelete: () => void }) {
  const [draft, setDraft] = useState(profile);
  const uploadPhoto = (file?: File) => {
    if (!file) return;
    void resizePhoto(file)
      .then((photo) => setDraft((current) => ({ ...current, photo })))
      .catch((error: unknown) => window.alert(error instanceof Error ? error.message : "The image could not be used."));
  };
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="personal-details" role="dialog" aria-modal="true" aria-label="Personal details"><button className="arc-close" onClick={onClose} aria-label="Close personal details">×</button><span>YOUR SHARING PROFILE</span><h2>Put your name on the story.</h2><p>Use your Google photo or upload one. It appears prominently on images you share.</p>{!profile.googleSub && <button className="google-login" onClick={onGoogleLogin}><b>G</b> Continue with Google</button>}<label className="profile-photo-upload">{draft.photo ? <img src={draft.photo} alt="Your profile" /> : <strong>{draft.name.slice(0, 1) || "+"}</strong>}<input type="file" accept="image/*" onChange={(event) => uploadPhoto(event.target.files?.[0])} /><span>Change photo</span></label><label>Full name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Your name" /></label><label>Title or role<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Curious citizen" /></label><button className="profile-save" disabled={!draft.name.trim()} onClick={() => { onSave(draft); onClose(); }}>Save personal details</button>{profile.googleSub&&<div className="account-actions"><button onClick={onSignOut}>Sign out</button><button onClick={onDelete}>Delete account</button></div>}</aside></div>;
}

function Brand() {
  return <Link className="brand editorial-brand" href="/" aria-label="IntelFlow home"><img className="brand-mark" src="/brand/intelflow-mark.svg" alt="" /><span className="brand-lockup"><span className="wordmark">Intel<strong>Flow</strong></span><small>NEWS THAT MOVES</small></span></Link>;
}

function selectMorningFive(stories: Story[]) {
  const selected: Story[] = [];
  const used = new Set<number>();
  const lanes = [
    (story: Story) => story.tags.includes("Regulation"),
    (story: Story) => story.tags.includes("Personal Finance"),
    (story: Story) => story.tags.includes("India") && story.tags.some((tag) => ["Markets", "Business", "Economy"].includes(tag)),
    (story: Story) => story.tags.includes("US") && story.tags.some((tag) => ["Markets", "Business", "Economy"].includes(tag)),
    (story: Story) => story.tags.some((tag) => ["Economy", "Business"].includes(tag)),
  ];
  lanes.forEach((matches) => {
    const story = stories.find((candidate) => !used.has(candidate.id) && matches(candidate));
    if (story) { selected.push(story); used.add(story.id); }
  });
  stories.forEach((story) => {
    if (selected.length < 5 && !used.has(story.id) && story.tags.some((tag) => ["Markets", "Regulation", "Personal Finance", "US", "Economy", "Business"].includes(tag))) {
      selected.push(story);
      used.add(story.id);
    }
  });
  return selected.slice(0, 5);
}

function DistributorPro({ stories, trial, setTrial, profile, setProfile, initialStory, tab, tool, navigateTab, companyWatchlist, manualCompanyLinks, toggleCompanyWatch, attachCompanyToStory }: {
  stories: Story[];
  trial: TrialState | null;
  setTrial: (value: TrialState | null | ((current: TrialState | null) => TrialState | null)) => void;
  profile: DistributorProfile;
  setProfile: (value: DistributorProfile) => void;
  initialStory: Story | null;
  tab: ProTab;
  tool: StudioTool;
  navigateTab: (tab: ProTab, story?: Story | null, tool?: StudioTool) => void;
  companyWatchlist: string[];
  manualCompanyLinks: ManualCompanyLinks;
  toggleCompanyWatch: (ticker: string) => void;
  attachCompanyToStory: (storyId: number, ticker: string) => void;
}) {
  const [studioStory, setStudioStory] = useState<Story | null>(initialStory);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState("");
  const [ownedShares, setOwnedShares] = useState<OwnedShare[]>(() => storage.get(ownedSharesStorageKey, []));
  const [shareExpiry, setShareExpiry] = useState(30);
  const [noteShareStatus, setNoteShareStatus] = useState("");
  const [includeCompanyImpact, setIncludeCompanyImpact] = useState(false);
  const [regulatorUpdates, setRegulatorUpdates] = useState<RegulatorUpdate[]>([]);
  const [regulatorHealth, setRegulatorHealth] = useState<RegulatorHealth[]>([]);
  const [regulatorLoading, setRegulatorLoading] = useState(true);
  const [quickDrawer, setQuickDrawer] = useState<{ story: Story; tool: StudioTool } | null>(null);
  const [quickDraft, setQuickDraft] = useState("");
  const [quickStatus, setQuickStatus] = useState("");
  const [attachStoryId, setAttachStoryId] = useState(String(stories[0]?.id || ""));
  const [attachTicker, setAttachTicker] = useState(companyUniverse[0].ticker);
  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const [completedDeskActions, setCompletedDeskActions] = useState<string[]>(() => storage.get(`intelflow:daily-desk:${todayKey}`, []));
  const contextCache = useRef(new Map<string, string>());
  const [articleContext, setArticleContext] = useState<{ storyId: number; text: string; status: "loading" | "article" | "fallback" }>({
    storyId: initialStory?.id || 0,
    text: initialStory ? shortStoryContext(initialStory) : "",
    status: "fallback",
  });
  const morningFive = selectMorningFive(stories);
  const practiceStories = stories.filter((story) => story.tags.some((tag) => ["Markets", "Regulation", "Personal Finance", "US", "Economy"].includes(tag))).slice(0, 6);
  const activeStudioStory = studioStory || stories[0] || emptyStory;
  const activeCompanyImpact = getCompanyImpacts(activeStudioStory, manualCompanyLinks[String(activeStudioStory.id)])[0] || null;
  const resolvedArticleContext = articleContext.storyId === activeStudioStory.id ? articleContext.text : shortStoryContext(activeStudioStory);
  const articleContextStatus = articleContext.storyId === activeStudioStory.id ? articleContext.status : "loading";
  const studioStoryOptions = [activeStudioStory, ...stories.filter((story) => story.id !== activeStudioStory.id)].slice(0, 40);
  const trialStatus = getTrialStatus(trial);
  const dailyDeskActions = buildDailyDeskActions(stories);
  const requestedImpactId = typeof window !== "undefined" ? Number(new URLSearchParams(window.location.search).get("impact") || 0) : 0;
  const impactQueue = stories
    .map((story) => ({ story, impacts: getCompanyImpacts(story, manualCompanyLinks[String(story.id)]) }))
    .filter((item) => item.impacts.length)
    .sort((a, b) => {
      const requested = Number(b.story.id === requestedImpactId) - Number(a.story.id === requestedImpactId);
      if (requested) return requested;
      const watched = Number(b.impacts.some((impact) => companyWatchlist.includes(impact.ticker))) - Number(a.impacts.some((impact) => companyWatchlist.includes(impact.ticker)));
      if (watched) return watched;
      return Number(b.impacts[0].confidence === "Direct mention") - Number(a.impacts[0].confidence === "Direct mention");
    })
    .slice(0, 6);
  const trialProgress = trialStatus.locked ? "Trial complete" : [trialStatus.daysRemaining ? `${trialStatus.daysRemaining} day${trialStatus.daysRemaining === 1 ? "" : "s"} left` : "Time requirement complete", trialStatus.actionsRemaining ? `${trialStatus.actionsRemaining} output${trialStatus.actionsRemaining === 1 ? "" : "s"} left` : "Output allowance used"].join(" · ");
  useEffect(() => {
    if (initialStory) setStudioStory(initialStory);
  }, [initialStory]);

  useEffect(() => {
    if (!quickDrawer) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setQuickDrawer(null); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [quickDrawer]);

  function loadRegulators(force = false) {
    setRegulatorLoading(true);
    void fetch(`/api/regulators${force ? `?refresh=${Date.now()}` : ""}`, { cache: force ? "no-store" : "default" })
      .then((response) => response.ok ? response.json() as Promise<{ updates?: RegulatorUpdate[]; sourceHealth?: RegulatorHealth[] }> : Promise.reject(new Error("Official inbox unavailable")))
      .then((result) => {
        setRegulatorUpdates(result.updates || []);
        setRegulatorHealth(result.sourceHealth || []);
      })
      .catch(() => undefined)
      .finally(() => setRegulatorLoading(false));
  }

  useEffect(() => {
    loadRegulators();
  }, []);

  useEffect(() => {
    if (tab !== "studio") return;
    const fallback = shortStoryContext(activeStudioStory);
    const cached = contextCache.current.get(activeStudioStory.sourceUrl);
    if (cached) {
      setArticleContext({ storyId: activeStudioStory.id, text: cached, status: "article" });
      return;
    }
    setArticleContext({ storyId: activeStudioStory.id, text: fallback, status: "loading" });
    const controller = new AbortController();
    void fetch(`/api/article-context?url=${encodeURIComponent(activeStudioStory.sourceUrl)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ context?: string; method?: string }> : { context: "", method: "unavailable" })
      .then((result) => {
        const text = result.context?.trim();
        if (text) {
          contextCache.current.set(activeStudioStory.sourceUrl, text);
          setArticleContext({ storyId: activeStudioStory.id, text, status: "article" });
          trackEvent("article_context_loaded", { item_id: String(activeStudioStory.id), method: result.method || "article" });
        } else {
          setArticleContext({ storyId: activeStudioStory.id, text: fallback, status: "fallback" });
        }
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setArticleContext({ storyId: activeStudioStory.id, text: fallback, status: "fallback" });
      });
    return () => controller.abort();
  }, [tab, activeStudioStory]);

  function startTrial() {
    const nextTrial = trial || { startedAt: Date.now(), actions: 0 };
    storage.set(trialStorageKey, nextTrial);
    storage.set("intelflow:pro-demo", true);
    trackEvent("pro_trial_started", { trial_days: trialDays, included_actions: trialActions });
    setTrial(nextTrial);
  }

  function allowOutput() {
    if (activeStudioStory.id === 0) {
      trackEvent("pro_output_blocked_no_story", {});
      return false;
    }
    if (!trialStatus.locked) return true;
    trackEvent("pro_trial_limit_reached", { actions_used: trial?.actions || 0, trial_day: trialStatus.day });
    return false;
  }

  function recordTrialAction(action: string) {
    setTrial((current) => {
      const next = current ? { ...current, actions: current.actions + 1 } : { startedAt: Date.now(), actions: 1 };
      storage.set(trialStorageKey, next);
      storage.set("intelflow:pro-demo", true);
      return next;
    });
    trackEvent("pro_trial_action", { action, action_number: (trial?.actions || 0) + 1 });
  }

  function saveProfile(next: DistributorProfile) {
    setProfile(next);
    storage.set("intelflow:distributor-profile", next);
  }

  function saveOwnedShare(share: OwnedShare) {
    setOwnedShares((current) => {
      const next = [share, ...current.filter((item) => item.id !== share.id)];
      storage.set(ownedSharesStorageKey, next);
      return next;
    });
  }

  function replaceOwnedShares(next: OwnedShare[]) {
    setOwnedShares(next);
    storage.set(ownedSharesStorageKey, next);
  }

  useEffect(() => {
    setDraft(buildClientNote(activeStudioStory, profile, resolvedArticleContext, includeCompanyImpact ? activeCompanyImpact : null));
  // The ticker is the stable key; the full object is rebuilt on each render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStudioStory, profile, resolvedArticleContext, includeCompanyImpact, activeCompanyImpact?.ticker]);

  async function copyNote() {
    if (!allowOutput()) return;
    await navigator.clipboard?.writeText(draft);
    trackEvent("client_note_copied", { item_id: String(activeStudioStory.id), format: "written" });
    recordTrialAction("client_note_copied");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function createNoteShare() {
    if (!allowOutput()) return;
    setNoteShareStatus("Creating your branded link…");
    productEvent("share_started", { storyId: activeStudioStory.id, topic: activeStudioStory.tags[0], properties: { format: "hosted_link" } });
    try {
      const canvas = document.createElement("canvas");
      const template: SocialTemplate = activeStudioStory.tags.includes("Regulation") ? "regulatory" : activeStudioStory.tags.includes("Markets") ? "market" : "signal";
      await renderSocialCard(canvas, { story: activeStudioStory, headline: activeStudioStory.title, context: resolvedArticleContext, profile, format: "square", template, impact: includeCompanyImpact ? activeCompanyImpact : null });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Preview image could not be created.");
      const shareContext = includeCompanyImpact && activeCompanyImpact ? `${resolvedArticleContext} Market read-through: ${impactSummary(activeCompanyImpact)}` : resolvedArticleContext;
      const share = await publishHostedShare(activeStudioStory, shareContext, profile, blob, shareExpiry);
      saveOwnedShare(share);
      recordTrialAction("share_link_created");
      productEvent("share_completed", { storyId: activeStudioStory.id, topic: activeStudioStory.tags[0], properties: { format: "hosted_link" } });
      trackEvent("share_link_created", { item_id: String(activeStudioStory.id), expires_in_days: shareExpiry, format: "written" });
      setNoteShareStatus("Branded link created. Copy or open it below.");
    } catch (error) {
      setNoteShareStatus(error instanceof Error ? error.message : "The share link could not be created.");
    }
  }

  function openSocialCard(story: Story, entryPoint: string) {
    trackEvent("social_studio_opened", { item_id: String(story.id), entry_point: entryPoint });
    setStudioStory(story);
    navigateTab("studio", story, "image");
  }

  function openQuickDrawer(story: Story, nextTool: StudioTool) {
    setStudioStory(story);
    setQuickDrawer({ story, tool: nextTool });
    setQuickDraft(buildClientNote(story, profile, shortStoryContext(story), getCompanyImpacts(story, manualCompanyLinks[String(story.id)])[0] || null));
    setQuickStatus("");
    trackEvent("dashboard_quick_action_opened", { item_id: String(story.id), tool: nextTool });
  }

  async function copyQuickNote() {
    if (!quickDrawer || !allowOutput()) return;
    await navigator.clipboard?.writeText(quickDraft);
    recordTrialAction("dashboard_quick_note");
    setQuickStatus("Client note copied.");
  }

  async function shareQuickImage() {
    if (!quickDrawer || quickDrawer.story.id === 0 || !allowOutput()) return;
    setQuickStatus("Preparing image…");
    try {
      const canvas = document.createElement("canvas");
      const story = quickDrawer.story;
      const template: SocialTemplate = story.tags.includes("Regulation") ? "regulatory" : story.tags.includes("Markets") ? "market" : "signal";
      await renderSocialCard(canvas, { story, headline: story.title, context: shortStoryContext(story), profile, format: "square", template, impact: getCompanyImpacts(story, manualCompanyLinks[String(story.id)])[0] || null });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) { setQuickStatus("Image could not be prepared."); return; }
      const file = new File([blob], `intelflow-${story.id}.png`, { type: "image/png" });
      const canNativeShare = typeof navigator.share === "function" && Boolean(navigator.canShare?.({ files: [file] }));
      if (canNativeShare) await navigator.share({ files: [file], title: story.title });
      else downloadSocialCard(blob, file.name);
      recordTrialAction("dashboard_quick_image");
      setQuickStatus(canNativeShare ? "Share sheet opened." : "Image downloaded.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") setQuickStatus("");
      else setQuickStatus("Could not prepare the share image. Please use the full studio.");
    }
  }

  function toggleDeskAction(actionId: string) {
    setCompletedDeskActions((current) => {
      const next = current.includes(actionId) ? current.filter((item) => item !== actionId) : [...current, actionId];
      storage.set(`intelflow:daily-desk:${todayKey}`, next);
      trackEvent("daily_desk_action_updated", { action_id: actionId, completed: next.includes(actionId) });
      return next;
    });
  }

  return (
    <section className="pro-workspace">
      <header className="pro-workspace-head">
        <div><span className="pro-kicker">INTELFLOW DASHBOARD · {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }).toUpperCase()}</span><h1>{tab === "desk" ? `Good morning${profile.name ? `, ${profile.name.split(" ")[0]}` : ""}.` : tab === "studio" ? "Create client-ready content." : tab === "regulators" ? "Compliance intelligence." : "Distributor settings."}</h1><p>{tab === "desk" ? "Three priorities, five essential stories and your next client action." : tab === "studio" ? "One source-backed workspace for notes, images and share links." : tab === "regulators" ? "Official updates, document briefs and verified reminders." : "Identity and disclaimers stored only on this device."}</p></div>
        <div className="workspace-head-actions">{!trial && <button type="button" onClick={startTrial}>Activate 7-day trial</button>}<span className={`pro-status ${trialStatus.locked ? "locked" : ""}`}>{!trial ? "TRIAL READY" : trialStatus.locked ? "TRIAL COMPLETE" : `TRIAL DAY ${trialStatus.day}`}</span></div>
      </header>
      {!stories.length && <div className="feed-status error"><span>No live stories are available, so Pro output is disabled. Open the feed, refresh it, then return here.</span><Link href="/?view=feed">Open feed</Link></div>}
      {trial && <div className={`trial-meter ${trialStatus.locked ? "locked" : ""}`}><div><span>LOCAL TRIAL</span><strong>{trialProgress}</strong></div><p>Usage is stored only on this browser. News and official regulator access remain free.</p></div>}
      {trialStatus.locked && <section className="trial-upgrade-banner"><div><span>CONTINUE WITH INTELFLOW PRO</span><h2>Your trial is complete.</h2><p>Client-content copying, image generation and exports are paused. The briefing and regulator sources remain available.</p></div><div><strong>₹399<small>/month</small></strong><a href="mailto:hello@swarnimcapital.com?subject=IntelFlow%20Pro%20early%20access" onClick={() => trackEvent("pro_upgrade_clicked", { placement: "trial_gate" })}>Request Pro access →</a><small>Early-access request only. No payment is collected here.</small></div></section>}
      {tab === "desk" && <div className="unified-desk dashboard-home">
        <section className="mfd-overview" aria-label="Today at a glance">
          <div className="mfd-overview-copy"><span><i /> LIVE DISTRIBUTOR DESK</span><h2>Your workday, already prioritised.</h2><p>Start with the five developments most useful for client conversations. Act only where there is a clear reason.</p></div>
          <div className="mfd-overview-metrics">
            <article><i className="metric-news">01</i><div><strong>{morningFive.length || Math.min(stories.length, 5)}</strong><span>ranked signals</span><small>Selected for this morning</small></div></article>
            <article><i className="metric-regulator">02</i><div><strong>{regulatorUpdates.length}</strong><span>regulator updates</span><small>{regulatorHealth.filter((source) => source.status === "live").length}/5 official sources live</small></div></article>
            <article><i className="metric-action">03</i><div><strong>{dailyDeskActions.length - completedDeskActions.filter((id) => dailyDeskActions.some((action) => action.id === id)).length}</strong><span>actions remaining</span><small>{completedDeskActions.filter((id) => dailyDeskActions.some((action) => action.id === id)).length} completed today</small></div></article>
          </div>
        </section>

        <div className="mfd-workspace">
          <section className="mfd-implications">
            <header><div><span className="pro-kicker">YOUR MORNING 5</span><h2>Today’s ranked briefing</h2><p>Publisher excerpts, source links and the safest useful client response. Ranking is a keyword/freshness heuristic, not editorial judgement.</p></div><Link href="/?view=feed">View all news →</Link></header>
            <div className="implication-head" aria-hidden="true"><span>Priority</span><span>Development and context</span><span>Client response</span></div>
            <div>{(morningFive.length ? morningFive : stories.slice(0, 5)).map((story, index) => {
              const impact = getCompanyImpacts(story, manualCompanyLinks[String(story.id)])[0];
              return <article key={story.id} className={index === 0 ? "priority-lead" : ""}>
                <div className="implication-rank"><strong>{String(index + 1).padStart(2, "0")}</strong><span>{story.tags[0] || "News"}</span></div>
                <div className="implication-story"><small>{story.source} · {story.age}</small><h3>{story.title}</h3><p>{shortStoryContext(story)}</p><footer>{impact && <a href={`/?view=pro&tab=desk&impact=${story.id}#company-impact`} className="impact-chip">{impact.ticker} · {impact.direction}</a>}<a href={story.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a></footer></div>
                <div className="implication-action"><p><strong>Do:</strong> Keep clients aligned with their agreed goals and review only if this affects their circumstances.</p><p><strong>Avoid:</strong> Acting on one headline alone.</p><button type="button" onClick={() => openQuickDrawer(story, "note")}>Create client update</button></div>
              </article>;
            })}</div>
          </section>

          <aside className="mfd-action-column">
            <section className="mfd-primary-action"><span className="pro-kicker">NEXT BEST ACTION</span><i>✎</i><h2>Prepare one useful client update.</h2><p>The lead story is selected. Write a short note first; switch to an image inside the same workspace if needed.</p><button type="button" onClick={() => openQuickDrawer(morningFive[0] || stories[0] || emptyStory, "note")}>Create client update <span>→</span></button></section>

            <DailyClientDigest stories={morningFive.length ? morningFive : stories.slice(0, 5)} updates={regulatorUpdates} profile={profile} locked={trialStatus.locked} onOutput={recordTrialAction} />

            <section className="mfd-watch"><header><span className="pro-kicker">WATCHLIST</span><strong>Needs a quick check</strong></header><Link href="/?view=pro&tab=regulators"><i>✓</i><span><b>Compliance inbox</b><small>{regulatorUpdates.length} official updates</small></span><strong>→</strong></Link><a href="#company-impact"><i>↗</i><span><b>Company Impact</b><small>{impactQueue.length} relevant connections</small></span><strong>↓</strong></a></section>

            <details className="dashboard-checklist"><summary><div><span className="pro-kicker">TODAY’S CHECKLIST</span><strong>{completedDeskActions.filter((id) => dailyDeskActions.some((action) => action.id === id)).length}/{dailyDeskActions.length} complete</strong></div><i>Open ＋</i></summary><div>{dailyDeskActions.map((action) => <button type="button" key={action.id} className={`${completedDeskActions.includes(action.id) ? "done" : ""} ${action.newsTriggered ? "news-triggered" : ""}`} onClick={() => toggleDeskAction(action.id)}><i>{completedDeskActions.includes(action.id) ? "✓" : ""}</i><span><strong>{action.title}</strong><small>{action.reason}</small></span></button>)}</div></details>
          </aside>
        </div>

        <details className="dashboard-deep-dive" id="company-impact">
          <summary><div><span className="pro-kicker">RESEARCH WORKSPACE</span><strong>Company Impact and manual connections</strong><small>Open only when you need the full transmission analysis.</small></div><i>Open research tools ＋</i></summary>
          <section className="company-impact-hub">
            <header className="impact-hub-hero"><div><span className="pro-kicker">NEWS-TO-COMPANY RESEARCH</span><h2>Company Impact</h2><p>Keyword-based research prompts, not analysis or recommendations. “Direct mention” means the name appears in the headline or excerpt; “thematic mention” means a sector theme matched. Verify every connection against a primary filing.</p></div><div><strong>{impactQueue.length}</strong><span>live connections</span><small>{companyWatchlist.length} watched locally</small></div></header>
            <div className="impact-attach-bar"><div><strong>Attach an article manually</strong><span>Add a company only when you can explain the connection.</span></div><select aria-label="Article to attach" value={attachStoryId} onChange={(event) => setAttachStoryId(event.target.value)}>{stories.slice(0, 40).map((story) => <option key={story.id} value={story.id}>{story.title}</option>)}</select><select aria-label="Company to attach" value={attachTicker} onChange={(event) => setAttachTicker(event.target.value)}>{companyUniverse.map((company) => <option key={company.ticker} value={company.ticker}>{company.ticker} · {company.name}</option>)}</select><button type="button" onClick={() => attachCompanyToStory(Number(attachStoryId), attachTicker)}>Attach</button></div>
            <div className="impact-queue"><div className="impact-queue-label"><span>TODAY’S RESEARCH QUEUE</span><small>Direct/thematic mention, watchlist relevance and verification</small></div>{impactQueue.length ? impactQueue.map(({ story, impacts }) => <article key={story.id} className={story.id === requestedImpactId ? "requested" : ""}><div className="impact-story-line"><div><small>{story.source} · {story.age}</small><h3>{story.title}</h3></div><a href={story.sourceUrl} target="_blank" rel="noreferrer">Verify source ↗</a></div><div className="impact-company-grid">{impacts.map((impact) => <div className="impact-company" key={impact.ticker}><div className="impact-company-title"><span>{impact.ticker}</span><i className={impact.direction.includes("positive") ? "positive" : impact.direction.includes("negative") ? "negative" : "mixed"}>{impact.direction}</i><button type="button" className={companyWatchlist.includes(impact.ticker) ? "watched" : ""} onClick={() => toggleCompanyWatch(impact.ticker)}>{companyWatchlist.includes(impact.ticker) ? "★ Watching" : "☆ Watch"}</button></div><strong>{impact.name}</strong><p>{impact.mechanism}</p><dl><div><dt>Connection</dt><dd>{impact.directness} · {impact.confidence}</dd></div><div><dt>What to verify</dt><dd>{impact.verify}</dd></div><div><dt>Posture</dt><dd>{impact.posture}</dd></div></dl><button type="button" className="impact-studio-link" onClick={() => { setStudioStory(story); setIncludeCompanyImpact(true); openQuickDrawer(story, "note"); }}>Add to client content →</button></div>)}</div></article>) : <p className="impact-empty">No reliable company connections are available yet.</p>}</div>
          </section>
        </details>

        <details className="dashboard-secondary-tools"><summary><div><span className="pro-kicker">MORE INTELLIGENCE</span><strong>Conversation cues and verified social sources</strong></div><i>Open ＋</i></summary><div className="pro-tools-grid"><section className="practice-feed"><div className="pro-section-title"><div><span>LIVE RSS · PRACTICE EDGE</span><h2>Conversation cues</h2></div><i className="live-dot">LIVE</i></div>{(practiceStories.length ? practiceStories : stories.slice(0, 6)).map((story) => <article key={story.id}><div><small>{story.source} · {story.age}</small><h3>{story.title}</h3></div><p><strong>Try this:</strong> {conversationCue(story)}</p><div><a href={story.sourceUrl} target="_blank" rel="noreferrer">Open source ↗</a><button onClick={() => openQuickDrawer(story, "note")}>Use story →</button></div></article>)}</section><aside className="x-source-watch"><span className="pro-kicker">VERIFIED SOCIAL SOURCES</span><h2>Useful source channels.</h2><p>Fast awareness only. Verify regulatory information on the authority’s website.</p><a href="https://x.com/SEBI_updates" target="_blank" rel="noreferrer"><strong>@SEBI_updates</strong><span>Regulations and circulars ↗</span></a><a href="https://x.com/RBI" target="_blank" rel="noreferrer"><strong>@RBI</strong><span>Reserve Bank updates ↗</span></a><a href="https://x.com/MFSahiHai" target="_blank" rel="noreferrer"><strong>@MFSahiHai</strong><span>Mutual fund education ↗</span></a></aside></div></details>

        {quickDrawer && <div className="quick-drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuickDrawer(null); }}><aside className="quick-drawer" role="dialog" aria-modal="true" aria-label="Quick create"><header><div><span className="pro-kicker">QUICK CREATE</span><strong>{quickDrawer.story.title}</strong><small>{quickDrawer.story.source} · {quickDrawer.story.age}</small></div><button type="button" onClick={() => setQuickDrawer(null)} aria-label="Close quick create">×</button></header><nav><button type="button" className={quickDrawer.tool === "note" ? "active" : ""} onClick={() => setQuickDrawer({ ...quickDrawer, tool: "note" })}>Written note</button><button type="button" className={quickDrawer.tool === "image" ? "active" : ""} onClick={() => setQuickDrawer({ ...quickDrawer, tool: "image" })}>Social image</button></nav>{quickDrawer.tool === "note" ? <div className="quick-note"><label>Editable client note<textarea value={quickDraft} onChange={(event) => setQuickDraft(event.target.value)} /></label><button type="button" className="primary quick-single-action" disabled={trialStatus.locked} onClick={() => void copyQuickNote()}>Copy client note</button></div> : <div className="quick-image"><div><span>{quickDrawer.story.tags.slice(0, 2).join(" · ")}</span><strong>{quickDrawer.story.title}</strong><p>{shortStoryContext(quickDrawer.story)}</p><small>CLIENT ACTION · STAY WITH THE AGREED PLAN</small></div><button type="button" className="primary" disabled={trialStatus.locked} onClick={() => void shareQuickImage()}>Share image</button></div>}{quickStatus && <p className="quick-status" role="status">{quickStatus}</p>}<footer>Source attribution and your local distributor disclaimer remain included. Review before sharing.</footer></aside></div>}
      </div>}

      {tab === "studio" && <section className="client-content-studio">
        <header className="content-studio-hero">
          <div><span className="pro-kicker">ONE HEADLINE · THREE READY OUTPUTS</span><h2>Turn news into client-ready content.</h2><p>Write a neutral note, create a social image, or publish an expiring branded link to the original source. No client data is collected.</p></div>
          <strong>NO PAID AI</strong>
        </header>
        <div className="content-studio-toolbar">
          <label><span>Selected headline</span><select value={activeStudioStory.id} onChange={(event) => { const next = studioStoryOptions.find((story) => String(story.id) === event.target.value); if (next) { setStudioStory(next); navigateTab("studio", next, tool); } }}>{studioStoryOptions.map((story) => <option key={story.id} value={story.id}>{story.title}</option>)}</select></label>
          <div className="content-mode-switch" role="tablist" aria-label="Choose client content format">
            <button role="tab" aria-selected={tool === "note"} className={tool === "note" ? "active" : ""} onClick={() => navigateTab("studio", activeStudioStory, "note")}><span>✎</span><strong>Written note</strong><small>Copy and send</small></button>
            <button role="tab" aria-selected={tool === "image"} className={tool === "image" ? "active" : ""} onClick={() => navigateTab("studio", activeStudioStory, "image")}><span>▣</span><strong>Social image</strong><small>Design and share</small></button>
          </div>
        </div>
        <label className={`impact-inclusion-control ${includeCompanyImpact && activeCompanyImpact ? "active" : ""}`}>
          <input type="checkbox" checked={includeCompanyImpact} disabled={!activeCompanyImpact} onChange={(event) => setIncludeCompanyImpact(event.target.checked)} />
          <span><strong>{activeCompanyImpact ? `Include ${activeCompanyImpact.ticker} Company Impact` : "No direct company connection"}</strong><small>{activeCompanyImpact ? `${activeCompanyImpact.direction} · ${activeCompanyImpact.posture} · added as neutral research context` : "Choose another headline or attach a company in Today’s research queue."}</small></span>
          <i>{includeCompanyImpact && activeCompanyImpact ? "INCLUDED" : "OPTIONAL"}</i>
        </label>

        {tool === "note" ? <div className="content-note-workspace">
          <aside className="content-story-brief">
            <div className="content-story-image"><img src={activeStudioStory.image} alt={activeStudioStory.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span>{activeStudioStory.tags.slice(0, 2).join(" · ")}</span></div>
            <div><small>{activeStudioStory.source} · {activeStudioStory.age}</small><h3>{activeStudioStory.title}</h3><p>{resolvedArticleContext}</p><small className={`context-origin ${articleContextStatus}`}>{articleContextStatus === "loading" ? "Checking original article…" : articleContextStatus === "article" ? "Context checked against original article" : "Using publisher feed excerpt"}</small><a href={activeStudioStory.sourceUrl} target="_blank" rel="noreferrer">Verify original source ↗</a></div>
          </aside>
          <div className="content-note-compose">
            <div className="content-note-head"><div><span className="pro-kicker">SHORT · ATTRIBUTED · NEUTRAL</span><h3>Editable client note</h3></div><button className="copy-note" disabled={trialStatus.locked} onClick={() => void copyNote()}>{trialStatus.locked ? "Trial complete" : copied ? "Copied ✓" : "Copy note"}</button></div>
            <textarea className="editable-note" aria-label="Editable client message" value={draft} onChange={(event) => setDraft(event.target.value)} />
            <div className="hosted-share-creator"><div><span>BRANDED SOURCE LINK</span><strong>Publish this context as an expiring IntelFlow page.</strong><small>Your selected profile details, disclaimer and preview image become public on the link. No client details are collected.</small></div><label>Expires<select value={shareExpiry} onChange={(event) => setShareExpiry(Number(event.target.value))}><option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option></select></label><button type="button" disabled={trialStatus.locked} onClick={() => void createNoteShare()}>{trialStatus.locked ? "Trial complete" : "Create share link"}</button></div>
            {noteShareStatus && <p className="studio-status" role="status">{noteShareStatus}</p>}
            <p className="compliance-note"><strong>Before sending:</strong> review accuracy, suitability, source context and your organisation’s compliance policy. IntelFlow does not approve communications or provide investment advice.</p>
          </div>
        </div> : <SocialPostStudio stories={stories} profile={profile} saveProfile={saveProfile} initialStory={activeStudioStory} initialContext={resolvedArticleContext} impact={includeCompanyImpact ? activeCompanyImpact : null} embedded trialLocked={trialStatus.locked} onTrialAction={recordTrialAction} onStoryChange={(story) => { setStudioStory(story); navigateTab("studio", story, "image"); }} />}
        <ShareLinkDashboard links={ownedShares} onChange={replaceOwnedShares} />
      </section>}

      {tab === "regulators" && <section className="regulator-page regulator-watch">
        <RegulatorInbox updates={regulatorUpdates} health={regulatorHealth} loading={regulatorLoading} onRefresh={() => loadRegulators(true)} onShare={(story) => openSocialCard(story, "regulator_inbox")} />
      </section>}

      {tab === "profile" && <form className="profile-editor" onSubmit={(event) => event.preventDefault()}>
        <div><span className="pro-kicker">DISTRIBUTOR IDENTITY</span><h2>Your client-note footer.</h2><p>Saved in this browser. The displayed identity is published only when you deliberately create a branded share link. Do not enter client data.</p></div>
        <label>Registered name<input value={profile.name} onChange={(event) => saveProfile({ ...profile, name: event.target.value })} placeholder="Your registered distributor name" /></label>
        <div className="profile-row"><label>ARN<input value={profile.arn} onChange={(event) => saveProfile({ ...profile, arn: event.target.value })} placeholder="ARN-000000" /></label><label>EUIN<input value={profile.euin} onChange={(event) => saveProfile({ ...profile, euin: event.target.value })} placeholder="E000000" /></label></div>
        <label>Business phone<input value={profile.phone} onChange={(event) => saveProfile({ ...profile, phone: event.target.value })} placeholder="Optional" /></label>
        <label>Standard disclaimer<textarea value={profile.disclaimer} onChange={(event) => saveProfile({ ...profile, disclaimer: event.target.value })} rows={4} /></label>
        <p className="saved-locally">✓ Changes save automatically on this device.</p>
      </form>}
    </section>
  );
}

type SocialFormat = "square" | "portrait";
type SocialTemplate = "signal" | "market" | "regulatory" | "festival";

function SocialPostStudio({ stories, profile, saveProfile, initialStory, initialContext, impact, onStoryChange, onTrialAction, trialLocked = false, embedded = false }: {
  stories: Story[];
  profile: DistributorProfile;
  saveProfile: (next: DistributorProfile) => void;
  initialStory: Story | null;
  initialContext: string;
  impact: CompanyImpact | null;
  onStoryChange: (story: Story) => void;
  onTrialAction: (action: string) => void;
  trialLocked?: boolean;
  embedded?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const firstStory = initialStory || stories[0] || emptyStory;
  const [story, setStory] = useState<Story>(firstStory);
  const [headline, setHeadline] = useState(firstStory.title);
  const [context, setContext] = useState(shortStoryContext(firstStory));
  const [status, setStatus] = useState("");
  const format: SocialFormat = "square";
  const template: SocialTemplate = story.tags.includes("Regulation") ? "regulatory" : story.tags.includes("Markets") ? "market" : "signal";

  useEffect(() => {
    if (!initialStory) return;
    setStory(initialStory);
    setHeadline(initialStory.title);
  }, [initialStory]);

  useEffect(() => {
    setContext(initialContext || shortStoryContext(story));
  }, [initialContext, story]);

  useEffect(() => {
    if (!canvasRef.current) return;
    void renderSocialCard(canvasRef.current, { story, headline, context, profile, format, template, impact });
  }, [story, headline, context, profile, format, template, impact]);

  function chooseStory(next: Story) {
    setStory(next);
    setHeadline(next.title);
    setContext(shortStoryContext(next));
    setStatus("");
    onStoryChange(next);
  }

  function uploadLogo(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_000_000) {
      setStatus("Use a PNG or JPG logo smaller than 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      saveProfile({ ...profile, logo: String(reader.result || "") });
      setStatus("Logo saved on this device.");
    };
    reader.readAsDataURL(file);
  }

  function buildCaption() {
    const identity = [profile.name, profile.arn, profile.euin].filter(Boolean).join(" · ");
    const guidance = clientActionGuidance(story);
    const marketReadThrough = impact ? `\n\nCompany Impact: ${impactSummary(impact)}\nResearch posture: ${impact.posture}. Verify: ${impact.verify}` : "";
    return `${headline}\n\n${context}${marketReadThrough}\n\nWhat you can do: ${guidance.do}\nWhat to avoid: ${guidance.dont}\n\nSource: ${story.source}\n${story.sourceUrl}\n\nFor information only. No buy/sell view or research recommendation. One headline alone does not call for an immediate portfolio change.${identity ? `\n\n${identity}` : ""}\n\n${profile.disclaimer}`;
  }

  async function makeBlob() {
    if (!canvasRef.current) return null;
    await renderSocialCard(canvasRef.current, { story, headline, context, profile, format, template, impact });
    return new Promise<Blob | null>((resolve) => canvasRef.current?.toBlob(resolve, "image/png"));
  }

  async function shareCard() {
    if (trialLocked) return;
    if (story.id === 0) { setStatus("No live story is selected. Refresh the feed first."); return; }
    const blob = await makeBlob();
    if (!blob) return;
    const file = new File([blob], `intelflow-${story.id}-${format}.png`, { type: "image/png" });
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: headline, text: buildCaption() });
        trackEvent("social_card_shared", { item_id: String(story.id), format, template });
        onTrialAction("social_card_shared");
        setStatus("Share sheet opened—choose WhatsApp or another app.");
        return;
      }
      downloadSocialCard(blob, file.name);
      trackEvent("social_card_downloaded", { item_id: String(story.id), format, fallback: true });
      onTrialAction("social_card_downloaded");
      setStatus("Image downloaded and ready to attach in WhatsApp.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus("Sharing is unavailable here. Please try again from a supported browser.");
    }
  }

  return <section className="social-studio">
    {!embedded && <header className="studio-intro"><div><span className="pro-kicker">NO-AI · LOCAL CREATION</span><h2>Social Post Studio</h2><p>Create a branded, attributed card on this device. Review every post before sharing.</p></div><strong>PRO TOOL</strong></header>}
    <div className="studio-layout">
      <div className="studio-controls">
        {!embedded && <label>Story<select value={story.id} onChange={(event) => { const next = stories.find((item) => String(item.id) === event.target.value); if (next) chooseStory(next); }}>{stories.slice(0, 20).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
        <label>Headline<textarea value={headline} maxLength={130} rows={3} onChange={(event) => setHeadline(event.target.value)} /></label>
        <label>Short context<textarea value={context} maxLength={220} rows={4} onChange={(event) => setContext(event.target.value)} /></label>
        <div className="studio-branding"><span className="pro-kicker">YOUR BRANDING</span><label>Brand colour<input type="color" value={profile.brandColor || "#5b4df5"} onChange={(event) => saveProfile({ ...profile, brandColor: event.target.value })} /></label><label className="logo-upload">Logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => uploadLogo(event.target.files?.[0])} /><span>{profile.logo ? "Replace logo" : "Upload logo"}</span></label>{profile.logo && <button type="button" onClick={() => saveProfile({ ...profile, logo: "" })}>Remove logo</button>}<small>Name, ARN and EUIN come from your local Distributor Profile.</small></div>
      </div>
      <div className="studio-preview">
        <div className={`canvas-frame ${format}`}><canvas ref={canvasRef} aria-label="Generated social post preview" /></div>
        <div className="studio-actions single-action"><button type="button" className="primary" disabled={trialLocked} onClick={() => void shareCard()}>{trialLocked ? "Trial complete" : "Share image"}</button></div>
        {status && <p className="studio-status" role="status">{status}</p>}
        <p className="studio-disclaimer">The image is created locally with source attribution, your saved branding and compliance disclaimer. Review it before sharing.</p>
      </div>
    </div>
  </section>;
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Preview image could not be prepared."));
    reader.readAsDataURL(blob);
  });
}

async function publishHostedShare(story: Story, context: string, profile: DistributorProfile, image: Blob, expiresInDays: number) {
  if (story.id === 0) throw new Error("No live story is selected. Refresh the feed before creating a share link.");
  const guidance = clientActionGuidance(story);
  const response = await fetch("/api/shares", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      story: { title: story.title, context, actionDo: guidance.do, actionDont: guidance.dont, sourceName: story.source, sourceUrl: story.sourceUrl },
      profile: { name: profile.name, arn: profile.arn, euin: profile.euin, phone: profile.phone, disclaimer: profile.disclaimer, brandColor: profile.brandColor },
      expiresInDays,
      previewImageData: await blobToDataUrl(image),
    }),
  });
  const result = await response.json() as { share?: OwnedShare; error?: string };
  if (!response.ok || !result.share) throw new Error(result.error || "The share link could not be created.");
  return result.share;
}

function ShareLinkDashboard({ links, onChange }: { links: OwnedShare[]; onChange: (next: OwnedShare[]) => void }) {
  const [confirmId, setConfirmId] = useState("");
  const [status, setStatus] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const linkIds = links.map((link) => link.id).join(",");

  async function refreshStats() {
    if (!links.length) return;
    const next = await Promise.all(links.map(async (link) => {
      try {
        const response = await fetch(`/api/shares/${link.id}/stats`, { headers: { Authorization: `Bearer ${link.ownerToken}` }, cache: "no-store" });
        if (!response.ok) return link;
        const result = await response.json() as { stats?: ShareStats };
        return result.stats ? { ...link, stats: result.stats } : link;
      } catch {
        return link;
      }
    }));
    onChange(next);
  }

  useEffect(() => {
    void refreshStats();
    // Stats are refreshed when the set of link IDs changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkIds]);

  async function revokeLink(link: OwnedShare) {
    if (confirmId !== link.id) {
      setConfirmId(link.id);
      setStatus("Press Confirm revoke to withdraw this public link.");
      return;
    }
    const response = await fetch(`/api/shares/${link.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${link.ownerToken}` } });
    if (!response.ok) {
      setStatus("The link could not be revoked from this device.");
      return;
    }
    onChange(links.map((item) => item.id === link.id ? { ...item, stats: { views: item.stats?.views || 0, sourceClicks: item.stats?.sourceClicks || 0, contactClicks: item.stats?.contactClicks || 0, expiresAt: item.expiresAt, revokedAt: Date.now() } } : item));
    setConfirmId("");
    setStatus("Share link revoked. Its public page and preview image are no longer available.");
    trackEvent("share_link_revoked", { share_id: link.id });
  }

  async function shareLink(link: OwnedShare) {
    if (navigator.share) {
      try {
        await navigator.share({ title: link.title, url: link.url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await navigator.clipboard?.writeText(link.url);
    setStatus("Share link copied.");
  }

  const activeLinks = links.filter((link) => !link.stats?.revokedAt && link.expiresAt > now);
  const totals = activeLinks.reduce((sum, link) => ({ views: sum.views + (link.stats?.views || 0), clicks: sum.clicks + (link.stats?.sourceClicks || 0), contacts: sum.contacts + (link.stats?.contactClicks || 0) }), { views: 0, clicks: 0, contacts: 0 });
  return <section className="share-link-dashboard">
    <div className="share-dashboard-head"><div><span className="pro-kicker">PUBLIC · EXPIRING · REVOCABLE</span><h3>Recent share links</h3><p>Only aggregate actions are counted. IntelFlow does not store visitor identities, messages or client details.</p></div><button type="button" onClick={() => void refreshStats()}>Refresh activity</button></div>
    <div className="share-metrics"><div><strong>{activeLinks.length}</strong><span>Active links</span></div><div><strong>{totals.views}</strong><span>Page views</span></div><div><strong>{totals.clicks}</strong><span>Source opens</span></div><div><strong>{totals.contacts}</strong><span>Discuss clicks</span></div></div>
    {!links.length ? <p className="share-empty">Create a branded source link from the written-note or social-image workspace. Its private owner key stays only in this browser.</p> : <div className="owned-share-list">{links.slice(0, 8).map((link) => {
      const revoked = Boolean(link.stats?.revokedAt);
      const expired = link.expiresAt <= now;
      return <article key={link.id} className={revoked || expired ? "inactive" : ""}><div><span>{revoked ? "REVOKED" : expired ? "EXPIRED" : `ACTIVE · ${new Date(link.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}</span><strong>{link.title}</strong><small>{link.stats?.views || 0} views · {link.stats?.sourceClicks || 0} source opens · {link.stats?.contactClicks || 0} discuss clicks</small></div><div>{!revoked && !expired && <><a href={link.url} target="_blank" rel="noreferrer">Open</a><button type="button" onClick={() => void shareLink(link)}>Share</button><button type="button" className={confirmId === link.id ? "confirm" : "revoke"} onClick={() => void revokeLink(link)}>{confirmId === link.id ? "Confirm revoke" : "Revoke"}</button></>}</div></article>;
    })}</div>}
    {status && <p className="studio-status" role="status">{status}</p>}
  </section>;
}

function publishedLabel(value?: string) {
  if (!value) return "";
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "";
  return new Date(timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function shortStoryContext(story: Story) {
  const summary = typeof story.summary === "string" ? story.summary : "";
  const sentence = summary.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() || summary;
  if (!sentence) return "The publisher did not provide a description for this report.";
  return sentence.length > 210 ? `${sentence.slice(0, 207).trimEnd()}…` : sentence;
}

function downloadSocialCard(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function wrapCanvasText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth || !line) line = candidate;
    else { lines.push(line); line = word; }
  });
  if (line) lines.push(line);
  const clipped = lines.length > maxLines;
  const visible = lines.slice(0, maxLines);
  if (clipped && visible.length) {
    while (context.measureText(`${visible[visible.length - 1]}…`).width > maxWidth) visible[visible.length - 1] = visible[visible.length - 1].split(" ").slice(0, -1).join(" ");
    visible[visible.length - 1] += "…";
  }
  visible.forEach((item, index) => context.fillText(item, x, y + index * lineHeight));
  return y + visible.length * lineHeight;
}

function loadCanvasImage(source: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (!source) { resolve(null); return; }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = source;
  });
}

async function renderSocialCard(canvas: HTMLCanvasElement, options: { story: Story; headline: string; context: string; profile: DistributorProfile; format: SocialFormat; template: SocialTemplate; impact?: CompanyImpact | null }) {
  const { story, headline, context: summary, profile, format, template, impact } = options;
  const width = 1080;
  const height = format === "portrait" ? 1350 : 1080;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  const accent = profile.brandColor || "#5b4df5";
  const guidance = clientActionGuidance(story);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = .8;
  context.strokeStyle = "#edf0f6";
  context.lineWidth = 1;
  for (let x = 0; x < width; x += 72) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke(); }
  for (let y = 0; y < height; y += 72) { context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke(); }
  context.globalAlpha = .08;
  context.fillStyle = accent;
  context.beginPath(); context.arc(width - 40, 60, 260, 0, Math.PI * 2); context.fill();
  context.beginPath(); context.arc(30, height - 50, 180, 0, Math.PI * 2); context.fill();
  context.restore();

  const margin = 76;
  const logo = await loadCanvasImage(profile.logo);
  if (logo) {
    context.save();
    context.beginPath();
    context.roundRect(margin, 62, 88, 88, 18);
    context.clip();
    const scale = Math.max(88 / logo.width, 88 / logo.height);
    context.drawImage(logo, margin + (88 - logo.width * scale) / 2, 62 + (88 - logo.height * scale) / 2, logo.width * scale, logo.height * scale);
    context.restore();
  } else {
    context.fillStyle = accent;
    context.beginPath(); context.roundRect(margin, 62, 88, 88, 22); context.fill();
    context.fillStyle = "#ffffff";
    context.font = "700 30px Arial, sans-serif";
    context.textAlign = "center";
    context.fillText("IF", margin + 44, 117);
    context.textAlign = "left";
  }
  context.fillStyle = "#141722";
  context.font = "700 32px Arial, sans-serif";
  context.fillText(profile.name || "IntelFlow Pro", margin + 112, 99);
  context.fillStyle = accent;
  context.font = "700 15px Arial, sans-serif";
  context.fillText("DISTRIBUTOR INTELLIGENCE", margin + 112, 128);

  const category = template === "regulatory" ? "REGULATORY WATCH" : template === "market" ? "MARKET CONTEXT" : template === "festival" ? "COMMUNITY GREETING" : "DAILY SIGNAL";
  context.fillStyle = accent;
  context.font = "700 18px Arial, sans-serif";
  context.fillText(template === "festival" ? category : `${category}  ·  ${story.tags.slice(0, 2).join(" + ").toUpperCase()}`, margin, 235);
  context.fillStyle = "#111521";
  context.font = `700 ${format === "portrait" ? 70 : 64}px Arial, sans-serif`;
  const headlineLines = impact ? (format === "portrait" ? 4 : 3) : (format === "portrait" ? 5 : 4);
  let cursor = wrapCanvasText(context, headline, margin, 320, width - margin * 2, format === "portrait" ? 82 : 78, headlineLines);
  cursor += 28;
  context.fillStyle = "#5f6675";
  context.font = "400 28px Arial, sans-serif";
  wrapCanvasText(context, summary, margin, cursor, width - margin * 2, 42, impact ? 1 : format === "portrait" ? 4 : 2);

  const sourceY = height - 390;
  context.fillStyle = "#f6f7fb";
  context.roundRect(margin, sourceY, width - margin * 2, 265, 18);
  context.fill();
  let panelY = sourceY + 34;
  if (impact && template !== "festival") {
    context.fillStyle = accent;
    context.font = "700 16px Arial, sans-serif";
    context.fillText("COMPANY IMPACT · RESEARCH CONTEXT", margin + 24, panelY);
    context.fillStyle = "#151925";
    context.font = "700 18px Arial, sans-serif";
    context.fillText(`${impact.ticker} · ${impact.direction.toUpperCase()} · ${impact.posture.toUpperCase()}`, margin + 24, panelY + 32);
    context.fillStyle = "#687080";
    context.font = "400 15px Arial, sans-serif";
    wrapCanvasText(context, impact.mechanism, margin + 24, panelY + 57, width - margin * 2 - 48, 19, 2);
    panelY += 92;
  }
  context.fillStyle = accent;
  context.font = "700 16px Arial, sans-serif";
  if (template === "festival") {
    context.fillText("A NOTE FOR OUR COMMUNITY", margin + 24, panelY);
    context.fillStyle = "#202430";
    context.font = "400 21px Georgia, serif";
    wrapCanvasText(context, "Relationships grow through useful updates, steady guidance and thoughtful conversations.", margin + 24, panelY + 42, width - margin * 2 - 48, 28, 3);
    context.fillStyle = "#737b89";
    context.font = "600 14px Arial, sans-serif";
    context.fillText("Created locally with IntelFlow Community Pack", margin + 24, sourceY + 221);
  } else {
    context.fillText("CLIENT ACTION PLAN", margin + 24, panelY);
    context.font = "700 15px Arial, sans-serif";
    context.fillText("DO", margin + 24, panelY + 34);
    context.fillStyle = "#202430";
    context.font = "400 16px Arial, sans-serif";
    wrapCanvasText(context, guidance.do, margin + 70, panelY + 34, width - margin * 2 - 100, 20, 1);
    context.fillStyle = "#ee725c";
    context.font = "700 15px Arial, sans-serif";
    context.fillText("AVOID", margin + 24, panelY + 67);
    context.fillStyle = "#202430";
    context.font = "400 16px Arial, sans-serif";
    wrapCanvasText(context, guidance.dont, margin + 90, panelY + 67, width - margin * 2 - 120, 20, 1);
    context.fillStyle = "#737b89";
    context.font = "600 14px Arial, sans-serif";
    context.fillText(`Source: ${story.source.slice(0, 62)}`, margin + 24, sourceY + 221);
  }
  const disclaimer = profile.disclaimer.length > 112 ? `${profile.disclaimer.slice(0, 109).trimEnd()}…` : profile.disclaimer;
  context.fillStyle = "#8a91a0";
  context.font = "400 13px Arial, sans-serif";
  context.fillText(disclaimer, margin + 24, sourceY + 247);

  context.strokeStyle = accent;
  context.globalAlpha = .65;
  context.beginPath(); context.moveTo(margin, height - 92); context.lineTo(width - margin, height - 92); context.stroke();
  context.globalAlpha = 1;
  const identity = [profile.arn, profile.euin].filter(Boolean).join("  ·  ");
  context.fillStyle = "#1c202b";
  context.font = "600 17px Arial, sans-serif";
  context.fillText(identity || "IntelFlow · Distributor Pro", margin, height - 55);
  context.textAlign = "right";
  context.fillStyle = "#7d8593";
  context.font = "400 14px Arial, sans-serif";
  context.fillText(template === "festival" ? "Created for community sharing" : "For information only · Verify the original source", width - margin, height - 55);
  context.textAlign = "left";
}

function clientActionGuidance(story: Story) {
  if (story.tags.includes("Regulation")) return { do: "Continue with your current plan while we confirm whether the official change applies to you.", dont: "Stop, switch or add an investment only because of this headline." };
  if (story.tags.includes("Personal Finance")) return { do: "Check whether your goal, time horizon or liquidity need has actually changed.", dont: "Choose a product or make a portfolio change from one news update." };
  if (story.tags.includes("US")) return { do: "Treat this as global context and stay aligned with your agreed goals and time horizon.", dont: "Assume every US headline requires an immediate change to your India investments." };
  if (story.tags.includes("Markets") || story.tags.includes("Economy")) return { do: "Stay with your agreed plan and tell us if your goals, horizon or cash needs have changed.", dont: "React to a single market session or headline by buying, selling or switching." };
  return { do: "Use this update as context and continue with the plan built around your goals.", dont: "Make an immediate financial decision from this headline alone." };
}

function buildClientNote(story: Story, profile: DistributorProfile, context: string, impact: CompanyImpact | null = null) {
  const identity = [profile.name, profile.arn, profile.euin].filter(Boolean).join(" · ");
  const guidance = clientActionGuidance(story);
  const marketReadThrough = impact ? `\n\nCompany Impact — ${impact.ticker}: ${impact.direction}. ${impact.mechanism}\nResearch posture: ${impact.posture}. What to verify: ${impact.verify}` : "";
  return `Hello,\n\n${story.title}\n\nIn short: ${context}${marketReadThrough}\n\nWhat you can do: ${guidance.do}\nWhat to avoid: ${guidance.dont}\n\nSource: ${story.source}\n${story.sourceUrl}\n\nFor information only. This is not a research recommendation or a buy/sell view. One headline alone does not call for an immediate portfolio change.${identity ? `\n\n${identity}` : ""}${profile.phone ? `\n${profile.phone}` : ""}\n\nDisclaimer: ${profile.disclaimer}`;
}

function conversationCue(story: Story) {
  if (story.tags.includes("Regulation")) return "Check the official circular, effective date and who is affected before discussing it.";
  if (story.tags.includes("US")) return "Explain the possible India link through rates, currency or sentiment—without assuming a direct portfolio impact.";
  if (story.tags.includes("Personal Finance")) return "Connect the topic to goals, time horizon and liquidity needs instead of presenting a product answer.";
  if (story.tags.includes("Economy")) return "Separate the economic signal from the client decision; explain what changed and what has not.";
  return "Use this as context for a calm check-in, not as a reason to recommend an immediate change.";
}

function readableDate(value: string, fallback = "Date not extracted") {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : fallback;
}

function regulatorStory(update: RegulatorUpdate): Story {
  const numericId = Math.abs([...update.id].reduce((hash, character) => ((hash << 5) - hash + character.charCodeAt(0)) | 0, 0));
  return {
    id: numericId,
    title: update.title,
    summary: update.brief,
    source: `${update.authority} — Official update`,
    sourceUrl: update.url,
    age: readableDate(update.publishedAt, "Latest official listing"),
    tags: ["Regulation", "India", update.category],
    image: "/brand/story-placeholder.svg",
    coverage: 1,
    sourceTier: 3,
  };
}

function RegulatorInbox({ updates, health, loading, onRefresh, onShare }: { updates: RegulatorUpdate[]; health: RegulatorHealth[]; loading: boolean; onRefresh: () => void; onShare: (story: Story) => void }) {
  const [filter, setFilter] = useState("All");
  const [briefs, setBriefs] = useState<Record<string, DocumentBrief>>({});
  const [briefLoading, setBriefLoading] = useState("");
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDate, setReminderDate] = useState("");
  const [reminders, setReminders] = useState<Array<{ id: string; title: string; date: string }>>(() => storage.get("intelflow:compliance-reminders", []));
  const filters = ["All", "SEBI", "AMFI", "RBI", "IRDAI", "PFRDA", "Expense ratio / TER"];
  const visible = updates.filter((update) => filter === "All" || update.authority === filter || update.category === filter).slice(0, 18);
  const liveSources = health.filter((source) => source.status === "live").length;

  async function scanDocument(update: RegulatorUpdate) {
    if (briefs[update.id]) return setBriefs((current) => { const next = { ...current }; delete next[update.id]; return next; });
    setBriefLoading(update.id);
    try {
      const response = await fetch(`/api/regulator-document?url=${encodeURIComponent(update.url)}&title=${encodeURIComponent(update.title)}`);
      const result = await response.json() as DocumentBrief;
      setBriefs((current) => ({ ...current, [update.id]: result }));
      trackEvent("regulator_document_scanned", { authority: update.authority, method: result.method || "error", category: update.category });
    } catch {
      setBriefs((current) => ({ ...current, [update.id]: { method: "unavailable", extractionStatus: "Scan unavailable", category: update.category, affectedAudience: [], effectiveDate: "Not extracted", keyPoints: [], action: "Open and verify the official document.", disclaimer: "The document could not be scanned.", error: "The document could not be scanned." } }));
    } finally {
      setBriefLoading("");
    }
  }

  function addReminder(event: FormEvent) {
    event.preventDefault();
    if (!reminderTitle.trim() || !reminderDate) return;
    const next = [...reminders, { id: `${Date.now()}`, title: reminderTitle.trim(), date: reminderDate }].sort((a, b) => a.date.localeCompare(b.date));
    setReminders(next);
    storage.set("intelflow:compliance-reminders", next);
    setReminderTitle("");
    setReminderDate("");
    trackEvent("compliance_reminder_added", { reminder_date: reminderDate });
  }

  function removeReminder(id: string) {
    const next = reminders.filter((reminder) => reminder.id !== id);
    setReminders(next);
    storage.set("intelflow:compliance-reminders", next);
  }

  return <>
    <header className="regulator-inbox-hero"><div><span className="pro-kicker">LIVE OFFICIAL INBOX</span><h2>Regulator Watch</h2><p>Latest machine-readable updates from official SEBI, AMFI, RBI, IRDAI and PFRDA sources, with transparent document scans.</p></div><div><strong>{updates.length}</strong><span>updates found</span><small>{liveSources}/{health.length || 5} sources live</small><button type="button" onClick={onRefresh} disabled={loading}>{loading ? "Checking…" : "Refresh inbox"}</button></div></header>
    <p className="watch-disclaimer"><strong>Verify before acting.</strong> Briefs are automated text extraction, not legal or compliance advice. Tables, annexures and scanned PDF pages may be missed.</p>
    <nav className="regulator-filters" aria-label="Filter regulator updates">{filters.map((item) => <button type="button" key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</nav>
    <div className="regulator-source-health">{health.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.authority} className={source.status === "live" ? "live" : "limited"}><i />{source.authority}<span>{source.status === "live" ? `${source.count} live` : source.status}</span></a>)}</div>
    <div className="regulator-update-list">
      {loading && !updates.length ? <p className="regulator-empty">Checking official sources…</p> : visible.length ? visible.map((update) => {
        const brief = briefs[update.id];
        return <article key={update.id} className={update.category === "Expense ratio / TER" ? "expense-ratio" : ""}>
          <div className="regulator-card-head"><span>{update.authority}</span><small>{update.documentType} · {readableDate(update.publishedAt, "Latest listing")}</small><i>{update.category}</i></div>
          <h3>{update.title}</h3><p>{update.brief}</p>
          <div className="regulator-card-actions"><a href={update.url} target="_blank" rel="noreferrer" onClick={() => trackEvent("regulator_source_opened", { authority: update.authority, category: update.category })}>Official source ↗</a><button type="button" onClick={() => void scanDocument(update)}>{briefLoading === update.id ? "Scanning…" : brief ? "Hide brief" : "Simplify document"}</button><button type="button" className="share-update" onClick={() => onShare(regulatorStory(update))}>Share with community →</button></div>
          {brief && <div className={`document-brief ${brief.error ? "error" : ""}`}>
            <header><div><span>{brief.category}</span><strong>{brief.extractionStatus}</strong></div><i>{brief.method}</i></header>
            {brief.error ? <p>{brief.error} Open the official source to review it manually.</p> : <><dl><div><dt>Affected</dt><dd>{brief.affectedAudience.join(" · ")}</dd></div><div><dt>Effective date</dt><dd>{brief.effectiveDate}</dd></div></dl><strong>What to know</strong><ul>{brief.keyPoints.map((point, index) => <li key={index}>{point}</li>)}</ul><p><b>Next check:</b> {brief.action}</p></>}
            <small>{brief.disclaimer}</small>
          </div>}
        </article>;
      }) : <p className="regulator-empty">No machine-readable items matched this filter. Use the official links below.</p>}
    </div>
    <section className="compliance-calendar">
      <header><div><span className="pro-kicker">LOCAL WORKFLOW CALENDAR</span><h3>Compliance calendar</h3><p>Add your organisation’s verified dates. IntelFlow does not invent statutory deadlines.</p></div><strong>{reminders.length}</strong></header>
      <div className="compliance-radar"><article><span>DAILY</span><strong>Official circular scan</strong><small>SEBI · AMFI · RBI · IRDAI · PFRDA</small></article><article><span>MONTHLY</span><strong>Expense-ratio radar</strong><small>{updates.filter((update) => update.category === "Expense ratio / TER").length} current item(s) detected</small></article><article><span>VERIFY</span><strong>ARN, EUIN, DSC and disclosure checks</strong><small>Set dates from your official records and policy.</small></article></div>
      {reminders.length > 0 && <div className="compliance-reminders">{reminders.map((reminder) => <article key={reminder.id}><time dateTime={reminder.date}>{readableDate(reminder.date)}</time><strong>{reminder.title}</strong><button type="button" onClick={() => removeReminder(reminder.id)} aria-label={`Remove ${reminder.title}`}>×</button></article>)}</div>}
      <details><summary>Add a verified reminder</summary><form onSubmit={addReminder}><input aria-label="Reminder title" value={reminderTitle} onChange={(event) => setReminderTitle(event.target.value)} placeholder="e.g. Annual DSC submission" /><input aria-label="Reminder date" type="date" value={reminderDate} onChange={(event) => setReminderDate(event.target.value)} /><button type="submit">Save locally</button></form></details>
    </section>
    <OfficialRegulatorLinks />
  </>;
}

function buildDailyDigest(stories: Story[], updates: RegulatorUpdate[], profile: DistributorProfile) {
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const storyLines = stories.slice(0, 5).flatMap((story, index) => [`${index + 1}. ${story.title}`, `   ${shortStoryContext(story)}`, `   Source: ${story.source} - ${story.sourceUrl}`, ""]);
  const regulatorLines = updates.slice(0, 3).flatMap((update) => [`- ${update.authority}: ${update.title}`, `  ${update.url}`]);
  const identity = [profile.name, profile.arn, profile.euin].filter(Boolean).join(" | ");
  return [
    "INTELFLOW DAILY CLIENT DIGEST", date, "",
    "TODAY IN FIVE", ...storyLines,
    "REGULATOR WATCH", ...(regulatorLines.length ? regulatorLines : ["No machine-readable official item was available when this digest was created. Verify the regulator websites directly."]), "",
    "CLIENT ACTION", "What you can do: Stay aligned with your agreed goals and raise any change in time horizon, cash needs or risk comfort.", "What to avoid: Do not buy, sell or switch only because of one headline.", "",
    "IMPORTANT", "This digest is for information only. It is not investment advice, a research recommendation or a buy/sell view. One headline does not require an immediate portfolio change. Verify each original source before relying on it.",
    profile.disclaimer ? `Disclaimer: ${profile.disclaimer}` : "", identity ? `Shared by: ${identity}` : "", profile.phone ? `Contact: ${profile.phone}` : "",
  ].filter((line) => line !== "").join("\n");
}

function pdfSafe(value: string) {
  return value.normalize("NFKD").replace(/₹/g, "Rs ").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E\n]/g, "");
}

function wrapDigestLines(value: string, width = 86) {
  return pdfSafe(value).split("\n").flatMap((paragraph) => {
    if (!paragraph.trim()) return [""];
    const words = paragraph.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    words.forEach((word) => {
      if (!line || `${line} ${word}`.length <= width) line = line ? `${line} ${word}` : word;
      else { lines.push(line); line = word; }
    });
    if (line) lines.push(line);
    return lines;
  });
}

function createDigestPdf(value: string) {
  const lines = wrapDigestLines(value);
  const pages = Array.from({ length: Math.max(1, Math.ceil(lines.length / 46)) }, (_, index) => lines.slice(index * 46, (index + 1) * 46));
  const pageIds = pages.map((_, index) => 3 + index);
  const contentIds = pages.map((_, index) => 3 + pages.length + index);
  const fontId = 3 + pages.length * 2;
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  pages.forEach((page, index) => {
    objects[pageIds[index]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentIds[index]} 0 R >>`;
    const commands = page.map((line, lineIndex) => {
      const escaped = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      const size = lineIndex === 0 && index === 0 ? 16 : /^[A-Z][A-Z ]+$/.test(line) ? 12 : 9;
      return `/F1 ${size} Tf (${escaped}) Tj T*`;
    }).join("\n");
    const stream = `BT\n50 798 Td\n14 TL\n${commands}\nET`;
    objects[contentIds[index]] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  objects[fontId] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  let output = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id <= fontId; id += 1) { offsets[id] = output.length; output += `${id} 0 obj\n${objects[id]}\nendobj\n`; }
  const xref = output.length;
  output += `xref\n0 ${fontId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= fontId; id += 1) output += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  output += `trailer\n<< /Size ${fontId + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([output], { type: "application/pdf" });
}

function downloadBlob(blob: Blob, name: string) {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DailyClientDigest({ stories, updates, profile, locked, onOutput }: { stories: Story[]; updates: RegulatorUpdate[]; profile: DistributorProfile; locked: boolean; onOutput: (action: string) => void }) {
  const [status, setStatus] = useState("");
  const digest = buildDailyDigest(stories, updates, profile);
  const dateKey = new Date().toISOString().slice(0, 10);
  function record(action: string, message: string) { onOutput(action); setStatus(message); trackEvent("daily_digest_exported", { format: action.replace("daily_digest_", "") }); }
  async function copyDigest() { if (locked) return; await navigator.clipboard?.writeText(digest); record("daily_digest_copy", "Client digest copied."); }
  function downloadText() { if (locked) return; downloadBlob(new Blob([digest], { type: "text/plain;charset=utf-8" }), `intelflow-client-digest-${dateKey}.txt`); record("daily_digest_text", "Text digest downloaded."); }
  function downloadPdf() { if (locked) return; downloadBlob(createDigestPdf(digest), `intelflow-client-digest-${dateKey}.pdf`); record("daily_digest_pdf", "PDF digest downloaded."); }
  return <section className="daily-client-digest"><div><span className="pro-kicker">DAILY CLIENT DIGEST</span><h2>Five stories. One calm brief.</h2><p>Source-backed news, regulator watch and a neutral client action.</p></div><div className="digest-preview"><span>{stories.length} STORIES</span><strong>{updates.slice(0, 3).length} official updates</strong><small>{new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small></div><button type="button" className="digest-primary" disabled={locked} onClick={downloadPdf}>Download PDF <span>↓</span></button><details className="digest-more"><summary>Other formats</summary><div><button type="button" disabled={locked} onClick={() => void copyDigest()}>Copy text</button><button type="button" disabled={locked} onClick={downloadText}>Download .txt</button></div></details>{status && <p role="status">{status}</p>}</section>;
}

function OfficialRegulatorLinks() {
  const regulators = [
    ["SEBI circulars", "https://www.sebi.gov.in/legal/circulars.html"],
    ["AMFI", "https://www.amfiindia.com/"],
    ["RBI", "https://www.rbi.org.in/"],
    ["IRDAI", "https://irdai.gov.in/circulars"],
    ["PFRDA", "https://www.pfrda.org.in/"],
  ];
  return <div className="official-links">{regulators.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" onClick={() => trackEvent("regulator_link_opened", { regulator: name })}>{name} ↗</a>)}</div>;
}
