export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

/**
 * Política de Seguridad de Contenidos (CSP) calibrada para Next.js 16, Supabase (HTTPS + WSS),
 * Leaflet/OpenStreetMap y avatares/íconos autoalojados (`'self'` y `data:`).
 *
 * Cambios H-06 (Fase 1.2):
 * - Eliminados los 4 orígenes CDN de terceros en `img-src` tras internalizar los
 *   marcadores Leaflet y la imagen placeholder en `public/`.
 * - Añadidas directivas restrictivas `frame-src 'none'`, `child-src 'none'` y `manifest-src 'self'`.
 *
 * Excepciones explícitas y documentadas (sin retirar sin pruebas de navegador real H-06):
 * - `'unsafe-inline'` en `script-src` y `style-src`: se mantiene hasta validar en Chromium
 *   real (Playwright sobre Staging) nonces por petición en hidratación Next.js, `next/dynamic`
 *   de Leaflet y atributos `style` inline de Leaflet y Recharts.
 * - `'unsafe-eval'` en `script-src`: habilitado exclusivamente fuera de producción (`!isProd`).
 */
export function buildContentSecurityPolicy(isProd: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co https://*.tile.openstreetmap.org",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "object-src 'none'",
    "frame-src 'none'",
    "child-src 'none'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self' https://webpay3gint.transbank.cl https://webpay3g.transbank.cl",
    "frame-ancestors 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/**
 * H-11: Strict-Transport-Security se emite exclusivamente en producción (`isProd`)
 * para no interferir con pruebas locales sobre HTTP (`localhost`).
 */
export function buildSecurityHeaders(isProd: boolean): SecurityHeaderEntry[] {
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(isProd) },
    ...(isProd
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ]
      : []),
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "geolocation=(self), camera=(), microphone=()",
    },
  ];
}
