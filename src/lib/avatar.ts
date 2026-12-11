// Generador local de avatares SVG con iniciales sin transmitir datos personales (full_name)
// a servicios externos de terceros (alineado con minimización de datos - Ley 21.719).

const AVATAR_PALETTES: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: '#dcfce7', fg: '#166534' }, // verde agro
  { bg: '#e2e8f0', fg: '#334155' }, // pizarra neutra
  { bg: '#fef3c7', fg: '#92400e' }, // trigo cálido
  { bg: '#dbeafe', fg: '#1e40af' }, // azul agua
  { bg: '#f3e8ff', fg: '#6b21a8' }, // uva Itata
];

function extractInitials(name?: string | null): string {
  const cleaned = (name ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'U';

  const parts = cleaned.split(' ').filter(Boolean);
  const raw =
    parts.length >= 2
      ? `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`
      : cleaned.slice(0, 2);

  // Solo caracteres alfanuméricos Unicode seguros para SVG
  const safe = raw.toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÜÑ]/g, '');
  return safe.slice(0, 2) || 'U';
}

function pickPalette(seed: string): { bg: string; fg: string } {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

export function getLocalInitialsAvatar(name?: string | null): string {
  const initials = extractInitials(name);
  const { bg, fg } = pickPalette(initials);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Avatar">` +
    `<rect width="64" height="64" rx="32" fill="${bg}"/>` +
    `<text x="50%" y="52%" dominant-baseline="central" text-anchor="middle" ` +
    `font-family="system-ui,-apple-system,sans-serif" font-size="24" font-weight="700" fill="${fg}">${initials}</text>` +
    `</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
