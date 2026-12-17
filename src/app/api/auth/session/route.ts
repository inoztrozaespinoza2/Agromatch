import { NextResponse } from 'next/server';
import {
  applySessionCookies,
  extractBearerToken,
  getServerSessionCookies,
  validateMutationOrigin,
  verifyUserFromAccessToken,
  verifyUserSessionWithRefresh,
} from '../../../../lib/serverAuth';
import { checkRateLimit, extractClientIp } from '../../../../lib/rateLimit';

export const dynamic = 'force-dynamic';

/**
 * NOTA DE ARQUITECTURA SOBRE RATE LIMITING (H-07):
 * Este endpoint se ejecuta en un runtime serverless/stateless sin almacén distribuido
 * (Redis/Upstash/Vercel KV ni WAF configurado en el repositorio). No se implementa un
 * limitador falso en memoria (`Map` local) porque no comparte estado entre instancias.
 * Dependencia documentada para Staging/Producción: configurar Vercel Firewall / Rate Limit
 * o Upstash Redis sobre `/api/auth/session` y `/api/admin/*`, en complemento al rate limit
 * nativo de Supabase Auth (GoTrue).
 */

/**
 * Verifica/refresca en servidor la sesión actual desde cookies HttpOnly sin exponer tokens
 * crudos al JavaScript del navegador.
 */
export async function GET() {
  const { accessToken, refreshToken } = await getServerSessionCookies();
  const check = await verifyUserSessionWithRefresh(accessToken, refreshToken);

  if (!check.ok) {
    return applySessionCookies(
      NextResponse.json({ authenticated: false, error: check.error }, { status: check.status }),
      check
    );
  }

  return applySessionCookies(
    NextResponse.json({
      authenticated: true,
      user: {
        userId: check.user.userId,
        email: check.user.email,
        role: check.user.role,
      },
    }),
    check
  );
}

/**
 * Establece cookies HttpOnly de sesión verificadas contra Supabase GoTrue.
 * Protegido contra Login CSRF mediante validación estricta de Origin y Content-Type (H-07).
 * Nunca acepta ni modifica roles enviados desde el cliente.
 */
export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const rl = checkRateLimit(`auth-session:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: 'Demasiados intentos de sesión. Intenta nuevamente en unos segundos.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const bearerToken = extractBearerToken(request.headers.get('authorization'));
  const originCheck = validateMutationOrigin(request, {
    requireJsonContentType: !bearerToken,
  });
  if (!originCheck.ok) {
    return NextResponse.json(
      { success: false, error: originCheck.error },
      { status: originCheck.status }
    );
  }

  let token = bearerToken;
  let refreshToken: string | null = null;

  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      const body = JSON.parse(text) as { access_token?: unknown; refresh_token?: unknown };
      if (!token && typeof body?.access_token === 'string') {
        token = body.access_token.trim();
      }
      if (typeof body?.refresh_token === 'string') {
        const trimmedRefresh = body.refresh_token.trim();
        if (trimmedRefresh.length > 0 && trimmedRefresh.length <= 4096) {
          refreshToken = trimmedRefresh;
        }
      }
    }
  } catch {
    if (!token) {
      return NextResponse.json({ success: false, error: 'Solicitud inválida.' }, { status: 400 });
    }
  }

  const check = await verifyUserFromAccessToken(token);
  if (!check.ok) {
    return NextResponse.json({ success: false, error: check.error }, { status: check.status });
  }

  const response = NextResponse.json({
    success: true,
    role: check.user.role,
  });

  return applySessionCookies(response, {
    refreshedTokens: {
      accessToken: token!,
      refreshToken,
      expiresIn: 60 * 60,
    },
  });
}

/**
 * Cierra únicamente las cookies HttpOnly de sesión en el servidor.
 * NUNCA altera profiles.role ni ejecuta escrituras en base de datos.
 */
export async function DELETE(request?: Request) {
  if (request) {
    const originCheck = validateMutationOrigin(request);
    if (!originCheck.ok) {
      return NextResponse.json(
        { success: false, error: originCheck.error },
        { status: originCheck.status }
      );
    }
  }

  return applySessionCookies(NextResponse.json({ success: true }), {
    clearCookies: true,
  });
}
