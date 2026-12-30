"use client";

export type PushPrefs = {
  daily: boolean; topics: boolean; breaking: boolean; streak: boolean;
  dailyTime: string; quietStart: string; quietEnd: string;
};

export type PushStatus = "loading" | "enabled" | "off" | "blocked" | "unsupported" | "unconfigured" | "error";

function base64UrlToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function anonymousId() {
  try {
    let value = localStorage.getItem("intelflow:anonymous-id");
    if (!value) { value = crypto.randomUUID(); localStorage.setItem("intelflow:anonymous-id", value); }
    return value;
  } catch { return ""; }
}

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function getPushConfig() {
  const response = await fetch("/api/notifications/config", { cache: "no-store" });
  if (!response.ok) throw new Error("Push config unavailable");
  return await response.json() as { configured: boolean; publicKey: string };
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  try {
    const config = await getPushConfig();
    if (!config.configured) return "unconfigured";
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    const subscription = await registration?.pushManager.getSubscription();
    return subscription && Notification.permission === "granted" ? "enabled" : "off";
  } catch {
    return "error";
  }
}

async function postSubscription(subscription: PushSubscription, prefs: PushPrefs) {
  const payload = {
    subscription: subscription.toJSON(),
    prefs: { ...prefs, platform: /Android/i.test(navigator.userAgent) ? "android" : "web", tzOffsetMinutes: -new Date().getTimezoneOffset() },
    anonymousId: anonymousId(),
  };
  const response = await fetch("/api/notifications/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!response.ok) throw new Error("Subscription could not be saved");
}

export async function enablePush(prefs: PushPrefs): Promise<PushStatus> {
  if (!pushSupported()) return "unsupported";
  const config = await getPushConfig().catch(() => null);
  if (!config?.configured) return "unconfigured";
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "off";
  try {
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(config.publicKey) });
    }
    await postSubscription(subscription, prefs);
    return "enabled";
  } catch {
    return "error";
  }
}

export async function syncPushPrefs(prefs: PushPrefs) {
  if (!pushSupported() || Notification.permission !== "granted") return;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) await postSubscription(subscription, prefs);
  } catch { /* preferences remain local if sync fails */ }
}

export async function disablePush() {
  if (!pushSupported()) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/notifications/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: subscription.endpoint }) }).catch(() => undefined);
      await subscription.unsubscribe().catch(() => undefined);
    }
  } catch { /* ignore */ }
}
