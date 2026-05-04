/**
 * Sliding-window rate limiter (in-memory).
 *
 * Suitable for single-instance dev/prod. For multi-instance deployments,
 * swap the `store` for Redis / Upstash. The public API stays the same.
 */

type Entry = { times: number[] };
const store = new Map<string, Entry>();

// Periodic cleanup of expired entries to bound memory
const CLEANUP_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanup(now: number) {
  if (now - lastCleanup < CLEANUP_MS) return;
  lastCleanup = now;
  for (const [k, v] of store.entries()) {
    if (v.times.length === 0 || now - v.times[v.times.length - 1] > 60 * 60 * 1000) {
      store.delete(k);
    }
  }
}

export interface RateLimitResult {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: number; // unix ms when the next slot frees
  retryAfterSec: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  cleanup(now);

  const entry = store.get(key) ?? { times: [] };
  // Drop timestamps outside the window
  const cutoff = now - windowMs;
  entry.times = entry.times.filter((t) => t > cutoff);

  if (entry.times.length >= limit) {
    const oldest = entry.times[0];
    const resetAt = oldest + windowMs;
    store.set(key, entry);
    return {
      ok: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  entry.times.push(now);
  store.set(key, entry);
  return {
    ok: true,
    limit,
    remaining: limit - entry.times.length,
    resetAt: now + windowMs,
    retryAfterSec: 0,
  };
}

/** Extract the best-guess client IP from request headers. */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Build standard rate-limit response headers. */
export function rateLimitHeaders(r: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(r.limit),
    "X-RateLimit-Remaining": String(r.remaining),
    "X-RateLimit-Reset": String(Math.floor(r.resetAt / 1000)),
    ...(r.ok ? {} : { "Retry-After": String(r.retryAfterSec) }),
  };
}

/** Helper to short-circuit a route with a 429 if the limit is exceeded. */
export function tooManyRequests(r: RateLimitResult) {
  return new Response(
    JSON.stringify({ error: `Too many requests. Try again in ${r.retryAfterSec}s.` }),
    {
      status: 429,
      headers: { "Content-Type": "application/json", ...rateLimitHeaders(r) },
    }
  );
}
