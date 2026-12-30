// Lightweight, privacy-conscious client error reporter. No third-party SDK.
// Sends only diagnostic fields; never query strings, cookies, emails or story content.

export type ClientErrorInput = {
  message: string;
  stack?: string;
  source?: "web" | "web-boundary" | "global-boundary" | "feed" | "android" | "worker" | "api";
  severity?: "warning" | "error" | "fatal";
  componentStack?: string;
  context?: Record<string, unknown>;
};

const RELEASE = "web-0.3.0";
const seen = new Set<string>();
let installed = false;

function reportingEnabled() {
  if (typeof window === "undefined") return false;
  try { return JSON.parse(localStorage.getItem("intelflow:crash-reports") ?? "true") !== false; } catch { return true; }
}

function sessionValue(key: string) {
  try {
    let value = sessionStorage.getItem(key);
    if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(key, value); }
    return value;
  } catch { return ""; }
}

function anonymousId() {
  try {
    let value = localStorage.getItem("intelflow:anonymous-id");
    if (!value) { value = crypto.randomUUID(); localStorage.setItem("intelflow:anonymous-id", value); }
    return value;
  } catch { return ""; }
}

function cleanMessage(value: unknown) {
  return String(value || "Unknown error").replace(/\s+/g, " ").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]").slice(0, 500);
}

export function reportClientError(input: ClientErrorInput) {
  if (!reportingEnabled()) return;
  const message = cleanMessage(input.message);
  const source = input.source || "web";
  const route = typeof window !== "undefined" ? window.location.pathname.replace(/\/share\/[^/]+/, "/share/[id]").slice(0, 180) : "";
  const key = `${source}:${message}:${route}`;
  if (seen.has(key)) return;
  if (seen.size > 40) return;
  seen.add(key);
  const payload = {
    source,
    severity: input.severity || "error",
    message,
    stack: String(input.stack || "").slice(0, 4000),
    componentStack: String(input.componentStack || "").slice(0, 2000),
    route,
    release: RELEASE,
    platform: /Android/i.test(typeof navigator !== "undefined" ? navigator.userAgent : "") ? "android" : "web",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 300) : "",
    anonymousId: anonymousId(),
    sessionId: sessionValue("intelflow:session-id"),
    context: input.context && typeof input.context === "object" ? input.context : {},
  };
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/client-errors", blob)) return;
    }
    void fetch("/api/client-errors", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  } catch {
    // Reporting must never break the app.
  }
}

export function installGlobalErrorReporting() {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  window.addEventListener("error", (event) => {
    reportClientError({
      message: event.message || "Script error",
      stack: event.error instanceof Error ? event.error.stack : "",
      source: "web",
      context: { filename: String(event.filename || "").replace(/^https?:\/\/[^/]+/, "").slice(0, 160), line: event.lineno, column: event.colno },
    });
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    reportClientError({
      message: reason instanceof Error ? reason.message : String(reason || "Unhandled promise rejection"),
      stack: reason instanceof Error ? reason.stack : "",
      source: "web",
      context: { kind: "unhandledrejection" },
    });
  });
}
