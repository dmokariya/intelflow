import { env } from "cloudflare:workers";

type Bucket = { count: number; resetAt: number };
const memoryBuckets = new Map<string, Bucket>();

function memoryRateLimit(key: string, limit: number, windowSeconds: number) {
  const now = Date.now();
  if (memoryBuckets.size > 5000) {
    for (const [candidate, bucket] of memoryBuckets) if (bucket.resetAt <= now) memoryBuckets.delete(candidate);
  }
  const bucket = memoryBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: Math.max(0, limit - 1) };
  }
  if (bucket.count >= limit) return { allowed: false, remaining: 0 };
  bucket.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - bucket.count) };
}

/**
 * Best-effort fixed-window rate limit. KV is eventually consistent, so this is
 * an abuse speed bump, not a billing-grade quota. Local development falls back
 * to an isolate-local map.
 */
export async function rateLimit(key: string, limit: number, windowSeconds = 60) {
  const window = Math.floor(Date.now() / (windowSeconds * 1000));
  const composite = `rate:${key}:${window}`;
  const kv = (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
  if (!kv) return memoryRateLimit(composite, limit, windowSeconds);
  try {
    const current = Number(await kv.get(composite)) || 0;
    if (current >= limit) return { allowed: false, remaining: 0 };
    await kv.put(composite, String(current + 1), { expirationTtl: Math.max(60, windowSeconds * 2) });
    return { allowed: true, remaining: Math.max(0, limit - current - 1) };
  } catch {
    return memoryRateLimit(composite, limit, windowSeconds);
  }
}

export function clientIp(request: Request) {
  return request.headers.get("cf-connecting-ip")
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "local";
}
