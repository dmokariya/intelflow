/* IntelFlow service worker: offline shell and last-good briefing cache. */
const VERSION = "intelflow-v3";
const SHELL_CACHE = `${VERSION}-shell`;
const FEED_CACHE = `${VERSION}-feed`;
const SHELL_ASSETS = [
  "/",
  "/site.webmanifest",
  "/favicon.svg",
  "/brand/intelflow-mark.svg",
  "/brand/story-placeholder.svg",
  "/icons/icon-192.png",
  "/fonts/inter-latin-var.woff2",
  "/fonts/newsreader-latin-var.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isPrivate(pathname) {
  return pathname.startsWith("/api/auth/")
    || pathname === "/api/auth/google"
    || pathname.startsWith("/api/account")
    || pathname.startsWith("/api/saves")
    || pathname.startsWith("/api/shares")
    || pathname === "/api/events"
    || pathname.startsWith("/api/admin")
    || pathname.startsWith("/reader");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isPrivate(url.pathname)) return;

  if (url.pathname === "/api/feed") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(FEED_CACHE).then((cache) => cache.put("/api/feed", copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match("/api/feed");
          if (cached) {
            const headers = new Headers(cached.headers);
            headers.set("X-IntelFlow-Offline", "1");
            return new Response(cached.body, { status: 200, headers });
          }
          return new Response(JSON.stringify({ error: "Offline and no saved briefing is available." }), {
            status: 503,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          });
        })
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/")) || new Response("You are offline. Reconnect to load IntelFlow.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }))
    );
    return;
  }

  if (url.pathname.startsWith("/_next/") || url.pathname.startsWith("/assets/") || /\.(?:svg|png|jpg|jpeg|webp|ico|css|js|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached || Response.error());
        return cached || network;
      })
    );
  }
});

/* Web Push: daily briefing notifications and click-to-open. */
self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const title = payload.title || "IntelFlow";
  const options = {
    body: payload.body || "Your Daily 7 is ready.",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-96.png",
    tag: payload.tag || "intelflow-daily",
    data: { url: payload.url || "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target);
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
