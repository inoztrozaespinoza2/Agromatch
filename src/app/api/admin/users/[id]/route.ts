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
      NextResponse.json({ success: false, error: 'Identificador de usuario inválido.' }, { status: 400 }),
      adminCheck
    );
  }

  if (id === adminCheck.user.userId) {
    return applySessionCookies(
      NextResponse.json(
        { success: false, error: 'No puedes eliminar tu propia cuenta desde el panel administrativo.' },
        { status: 400 }
      ),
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

  const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
  if (error) {
    const errStatus = (error as { status?: number }).status;
    const msgLower = error.message.toLowerCase();
    console.error('admin/users DELETE error:', error.message);

    if (errStatus === 404 || msgLower.includes('not found')) {
      return applySessionCookies(
        NextResponse.json({ success: false, error: 'Usuario no encontrado.' }, { status: 404 }),
        adminCheck
      );
    }

    if (msgLower.includes('constraint') || msgLower.includes('foreign key')) {
      return applySessionCookies(
        NextResponse.json(
          { success: false, error: 'No fue posible eliminar el usuario porque conserva registros vinculados.' },
          { status: 409 }
        ),
        adminCheck
      );
    }

    return applySessionCookies(
      NextResponse.json({ success: false, error: 'No fue posible eliminar el usuario.' }, { status: 500 }),
      adminCheck
    );
  }

  return applySessionCookies(NextResponse.json({ success: true }), adminCheck);
}
