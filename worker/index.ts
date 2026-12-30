/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { sendDueNotifications } from "../lib/push";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  SHARE_IMAGES: KVNamespace;
  IMAGES?: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const contentSecurityPolicy = [
  "default-src 'self'",
  "img-src 'self' https: data: blob:",
  "script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.googletagmanager.com https://www.google-analytics.com",
  "connect-src 'self' https://www.google-analytics.com https://oauth2.googleapis.com https://accounts.google.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "frame-src https:",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function withSecurityHeaders(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Content-Security-Policy-Report-Only", contentSecurityPolicy);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const worker = {
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(sendDueNotifications(env));
  },
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    const isIntelFlowDomain = url.hostname === "intelflow.in" || url.hostname === "www.intelflow.in";
    if (isIntelFlowDomain && (url.protocol !== "https:" || url.hostname !== "intelflow.in")) {
      url.protocol = "https:";
      url.hostname = "intelflow.in";
      url.port = "";
      return withSecurityHeaders(Response.redirect(url.toString(), 308));
    }

    if (url.pathname === "/sw.js") {
      const response = await handler.fetch(request, env, ctx);
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
      headers.set("Service-Worker-Allowed", "/");
      headers.set("Content-Type", "application/javascript; charset=utf-8");
      return withSecurityHeaders(new Response(response.body, { status: response.status, statusText: response.statusText, headers }));
    }

    if (url.pathname === "/_vinext/image") {
      const images = env.IMAGES;
      if (!images) return withSecurityHeaders(new Response("Image optimization is not configured.", { status: 404 }));
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      const response = await handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await images.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
      return withSecurityHeaders(response);
    }

    try {
      const response = await handler.fetch(request, env, ctx);
      return withSecurityHeaders(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ level: "error", kind: "worker_unhandled", message, path: url.pathname }));
      try {
        const db = (env as unknown as { DB?: D1Database }).DB;
        if (db) {
          await db.prepare("INSERT INTO client_errors (source, severity, message, stack, route, release, platform, context, occurred_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind("worker", "fatal", message.slice(0, 500), (error instanceof Error ? error.stack || "" : "").slice(0, 4000), url.pathname.slice(0, 180), "worker", "worker", JSON.stringify({ kind: "worker_unhandled" }), Date.now()).run();
        }
      } catch { /* logging must never mask the original error */ }
      return withSecurityHeaders(new Response("Service temporarily unavailable.", { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } }));
    }
  },
};

export default worker;
