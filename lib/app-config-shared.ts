export type AppConfig = {
  announcement: { enabled: boolean; text: string; label: string; href: string };
  contact: { email: string; phone: string; website: string; responseTime: string };
  features: { ask: boolean; listen: boolean; shareCards: boolean; biteMode: boolean; notifications: boolean };
};

export const DEFAULT_APP_CONFIG: AppConfig = {
  announcement: { enabled: false, text: "", label: "Read more", href: "" },
  contact: {
    email: "hello@swarnimcapital.com",
    phone: "",
    website: "https://intelflow.in",
    responseTime: "We usually reply within 2 working days.",
  },
  features: { ask: true, listen: true, shareCards: true, biteMode: true, notifications: true },
};

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function text(value: unknown, fallback: string, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : fallback;
}

function safeHref(value: unknown, fallback: string, max = 300) {
  const raw = text(value, fallback, max);
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  if (/^https:\/\//i.test(raw)) return raw;
  if (/^mailto:/i.test(raw)) return raw;
  if (/^tel:/i.test(raw)) return raw;
  return fallback;
}

function flag(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

export function normalizeAppConfig(input: unknown): AppConfig {
  const source = (input && typeof input === "object" ? input : {}) as {
    announcement?: Partial<AppConfig["announcement"]>;
    contact?: Partial<AppConfig["contact"]>;
    features?: Partial<AppConfig["features"]>;
  };
  const base = DEFAULT_APP_CONFIG;
  const email = text(source.contact?.email, base.contact.email, 160);
  const phone = text(source.contact?.phone, base.contact.phone, 40);
  const website = text(source.contact?.website, base.contact.website, 200);
  return {
    announcement: {
      enabled: flag(source.announcement?.enabled, base.announcement.enabled),
      text: text(source.announcement?.text, base.announcement.text, 240),
      label: text(source.announcement?.label, base.announcement.label, 40) || "Open",
      href: safeHref(source.announcement?.href, base.announcement.href),
    },
    contact: {
      email: EMAIL.test(email) ? email : base.contact.email,
      phone: /^[0-9+()\-.\s]{4,30}$/.test(phone) ? phone : "",
      website: /^https:\/\//i.test(website) ? website : base.contact.website,
      responseTime: text(source.contact?.responseTime, base.contact.responseTime, 160),
    },
    features: {
      ask: flag(source.features?.ask, base.features.ask),
      listen: flag(source.features?.listen, base.features.listen),
      shareCards: flag(source.features?.shareCards, base.features.shareCards),
      biteMode: flag(source.features?.biteMode, base.features.biteMode),
      notifications: flag(source.features?.notifications, base.features.notifications),
    },
  };
}
