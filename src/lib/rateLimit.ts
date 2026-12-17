// Limitador de tasa (Rate Limiter) en memoria por ventana deslizante para rutas API críticas.
// Protege contra abuso de creación de tokens Webpay, fuerza bruta de sesión y scraping masivo.
// Incluye poda automática de entradas expiradas para evitar crecimiento indefinido de memoria.

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_BUCKETS = 2000;
const buckets = new Map<string, number[]>();

function pruneExpiredBuckets(now: number, maxWindowMs: number) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, timestamps] of buckets.entries()) {
    const fresh = timestamps.filter((ts) => now - ts < maxWindowMs);
    if (fresh.length === 0) {
      buckets.delete(key);
    } else {
      buckets.set(key, fresh);
    }
  }
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local-client';
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
  now = Date.now()
): RateLimitResult {
  const { limit, windowMs } = options;
  pruneExpiredBuckets(now, windowMs);

  const existing = buckets.get(key) ?? [];
  const withinWindow = existing.filter((ts) => now - ts < windowMs);

  if (withinWindow.length >= limit) {
    const oldest = withinWindow[0] ?? now;
    const retryAfterMs = Math.max(1000, windowMs - (now - oldest));
    buckets.set(key, withinWindow);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  withinWindow.push(now);
  buckets.set(key, withinWindow);

  return {
    allowed: true,
    remaining: Math.max(0, limit - withinWindow.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStore() {
  buckets.clear();
}
