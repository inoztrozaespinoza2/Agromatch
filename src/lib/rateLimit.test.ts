import { describe, it, expect, beforeEach } from 'vitest';
import { checkRateLimit, extractClientIp, resetRateLimitStore } from './rateLimit';

describe('Rate Limiter por ventana deslizante (rateLimit)', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it('permite peticiones dentro del límite y bloquea con retryAfter al excederlo', () => {
    const t0 = 1_700_000_000_000;
    const opts = { limit: 3, windowMs: 60_000 };

    expect(checkRateLimit('pay:1.2.3.4', opts, t0)).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterSeconds: 0,
    });
    expect(checkRateLimit('pay:1.2.3.4', opts, t0 + 1000).allowed).toBe(true);
    expect(checkRateLimit('pay:1.2.3.4', opts, t0 + 2000).remaining).toBe(0);

    const blocked = checkRateLimit('pay:1.2.3.4', opts, t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(57);

    // Tras expirar la ventana, vuelve a permitir
    const afterWindow = checkRateLimit('pay:1.2.3.4', opts, t0 + 61_000);
    expect(afterWindow.allowed).toBe(true);
  });

  it('extrae IP del cliente desde x-forwarded-for o x-real-ip', () => {
    const req1 = new Request('http://localhost:3000/api/test', {
      headers: { 'x-forwarded-for': '200.10.20.30, 10.0.0.1' },
    });
    expect(extractClientIp(req1)).toBe('200.10.20.30');

    const req2 = new Request('http://localhost:3000/api/test', {
      headers: { 'x-real-ip': '190.5.6.7' },
    });
    expect(extractClientIp(req2)).toBe('190.5.6.7');
  });
});
