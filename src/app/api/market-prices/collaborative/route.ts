import { NextResponse } from 'next/server';
import { fetchCollaborativeBoardData } from '../../../../lib/collaborativePriceService';
import { checkRateLimit, extractClientIp } from '../../../../lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const ip = extractClientIp(request);
  const rl = checkRateLimit(`collab-prices:${ip}`, { limit: 60, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Demasiadas consultas en poco tiempo. Intenta nuevamente en unos segundos.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const crop = searchParams.get('crop');
  const location = searchParams.get('location');
  const days = searchParams.get('days');

  const payload = await fetchCollaborativeBoardData({ crop, location, days });

  const status = payload.error && !payload.migrationPending ? 500 : 200;
  return NextResponse.json(payload, { status });
}
