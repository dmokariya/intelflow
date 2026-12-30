export type GoogleIdentity = {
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

function analyticsAllowed() {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem("intelflow:analytics-consent") === "granted"; } catch { return false; }
}

export function trackEvent(name: string, parameters: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined" || !analyticsAllowed()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...parameters });
}

export function productEvent(event: string, details: { storyId?: string | number; topic?: string; properties?: Record<string, unknown> } = {}) {
  if (typeof window === "undefined" || !analyticsAllowed()) return;
  try {
    const getId = (key: string) => { let value = sessionStorage.getItem(key); if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(key, value); } return value; };
    let anonymousId = localStorage.getItem("intelflow:anonymous-id"); if (!anonymousId) { anonymousId = crypto.randomUUID(); localStorage.setItem("intelflow:anonymous-id", anonymousId); }
    void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, body: JSON.stringify({ event, anonymousId, sessionId: getId("intelflow:session-id"), storyId: details.storyId, topic: details.topic, properties: { platform: "web", ...(details.properties || {}) } }) }).catch(() => undefined);
  } catch {
    // Storage can be unavailable in private browsing; analytics must not break the app.
  }
}

export type Story = {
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
  summaryOrigin?: string;
  role?: "essential" | "specialist" | "light" | string;
  sourceRole?: "essential" | "specialist" | "light" | string;
  related?: Array<{ title: string; source: string; sourceUrl: string; age: string }>;
};

const categoryLabels: Record<string, string> = {
  regulation: "Policy",
  "india-markets": "Markets",
  "personal-finance": "Money",
  "us-markets": "Global markets",
  economy: "Economy",
  business: "Business",
  technology: "Tech",
  world: "World",
  culture: "Culture",
  health: "Health",
  sports: "Sport",
  science: "Science",
};

export function storyCategoryLabel(story: Pick<Story, "category" | "tags">): string {
  if (story.category === "world" && story.tags.includes("India")) return "India";
  if (story.category && categoryLabels[story.category]) return categoryLabels[story.category];
  return story.tags[0] || "Briefing";
}

export function publisherShortName(source: string): string {
  const short = String(source || "").split(/\s+[—–-]\s+/)[0]?.trim();
  return short || String(source || "the publisher").trim();
}

export const onboardingPersonas = [
  { id: "markets", label: "Markets & Money", blurb: "Markets, economy, policy and personal finance", icon: "↗", tags: ["Markets", "Economy", "Regulation", "Personal Finance", "Business", "India"] },
  { id: "policy", label: "Policy & World", blurb: "Regulation, governance and global affairs", icon: "§", tags: ["Regulation", "India", "World", "Economy", "US"] },
  { id: "tech", label: "Tech & Science", blurb: "AI, startups, science and health", icon: "✦", tags: ["AI", "Technology", "Startups", "Science", "Health"] },
  { id: "culture", label: "Culture & Sport", blurb: "Entertainment, cricket, sport and ideas", icon: "▷", tags: ["Entertainment", "Culture", "Cricket", "Sports", "World"] },
  { id: "headlines", label: "Just the Headlines", blurb: "A broad scan of what matters today", icon: "▤", tags: ["India", "World", "Markets", "Technology", "Health", "Sports"] },
] as const;

export type SourceHealth = { name: string; status: string; count: number; responseMs: number };
export type FeedMood = "for-you" | "light" | "surprise" | "daily-seven";
export type StoryPreference = "more" | "less" | "hidden";
export type FeedPreferences = { stories: Record<string, StoryPreference>; sources: Record<string, "hidden">; tags: Record<string, number> };
export const emptyFeedPreferences: FeedPreferences = { stories: {}, sources: {}, tags: {} };

export type AppPage = "feed" | "headlines" | "explore" | "saved" | "personalize";

export type ShareTheme = "midnight" | "paper" | "saffron" | "emerald";

export const SHARE_THEMES: Array<{ id: ShareTheme; label: string; blurb: string; swatch: string }> = [
  { id: "midnight", label: "Midnight", blurb: "Ink, cream and gold", swatch: "linear-gradient(135deg,#071012 0%,#17332f 55%,#d8b65c 100%)" },
  { id: "paper", label: "Paper", blurb: "Warm newsprint and emerald", swatch: "linear-gradient(135deg,#f6f1e6 0%,#efe8d8 55%,#1f7a5c 100%)" },
  { id: "saffron", label: "Saffron", blurb: "Deep maroon and amber", swatch: "linear-gradient(135deg,#2b1208 0%,#6b3414 55%,#ffb15c 100%)" },
  { id: "emerald", label: "Emerald", blurb: "Forest green and lime", swatch: "linear-gradient(135deg,#06231b 0%,#0e4636 55%,#c8f229 100%)" },
];

export type PersonalProfile = { name: string; title: string; photo: string; email: string; googleSub: string; interests?: string[]; shareTheme?: ShareTheme };
export const defaultPersonalProfile: PersonalProfile = { name: "", title: "", photo: "", email: "", googleSub: "", shareTheme: "midnight" };

export const CATEGORY_COLORS: Record<string, string> = {
  regulation: "#7c5cdb",
  "india-markets": "#178a68",
  "personal-finance": "#c08022",
  "us-markets": "#3376c9",
  economy: "#3d7fa8",
  business: "#b85c32",
  technology: "#2f6bff",
  world: "#16829b",
  culture: "#bd3f7a",
  health: "#2f8f57",
  sports: "#d17c22",
  science: "#8255d6",
};

export function categoryColor(story: Pick<Story, "category" | "tags">): string {
  if (story.category && CATEGORY_COLORS[story.category]) return CATEGORY_COLORS[story.category];
  const first = story.tags?.[0]?.toLowerCase() || "";
  return CATEGORY_COLORS[first] || "#5f6f69";
}

export function readingTime(summary: string): string {
  const words = String(summary || "").split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

export const interests = [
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

export const storage = {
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

export function resizePhoto(file: File) {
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

export function publishedLabel(value?: string) {
  if (!value) return "";
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "";
  return new Date(timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
