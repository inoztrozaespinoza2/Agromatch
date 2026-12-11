import { NextResponse } from 'next/server';
import {
  applySessionCookies,
  createServiceRoleClient,
  extractBearerToken,
  getServerSessionCookies,
  isValidUuid,
  validateMutationOrigin,
  verifyAdminSessionWithRefresh,
} from '../../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = validateMutationOrigin(request);
  if (!originCheck.ok) {
    return NextResponse.json(
      { success: false, error: originCheck.error },
      { status: originCheck.status }
    );
  }

  const bearerToken = extractBearerToken(request.headers.get('authorization'));
  const cookieSession = await getServerSessionCookies();
  const accessToken = bearerToken ?? cookieSession.accessToken;
  const refreshToken = bearerToken ? null : cookieSession.refreshToken;

  const adminCheck = await verifyAdminSessionWithRefresh(accessToken, refreshToken);
  if (!adminCheck.ok) {
    return applySessionCookies(
      NextResponse.json({ success: false, error: adminCheck.error }, { status: adminCheck.status }),
      adminCheck
    );
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return applySessionCookies(
      NextResponse.json({ success: false, error: 'Identificador de cosecha inválido.' }, { status: 400 }),
      adminCheck
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return applySessionCookies(
      NextResponse.json({ success: false, error: 'Servicio administrativo no disponible.' }, { status: 503 }),
      adminCheck
    );
  }

  const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
  if (error) {
    console.error('admin/products DELETE error:', error.message);
    return applySessionCookies(
      NextResponse.json({ success: false, error: 'No fue posible eliminar la cosecha.' }, { status: 500 }),
      adminCheck
    );
  }

  return applySessionCookies(NextResponse.json({ success: true }), adminCheck);
}
