import { NextResponse } from 'next/server';
import { fetchCollaborativeBoardData } from '../../../../lib/collaborativePriceService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const crop = searchParams.get('crop');
  const location = searchParams.get('location');
  const days = searchParams.get('days');

  const payload = await fetchCollaborativeBoardData({ crop, location, days });

  const status = payload.error && !payload.migrationPending ? 500 : 200;
  return NextResponse.json(payload, { status });
}
