import { NextResponse, type NextRequest } from 'next/server';
import {
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  applySessionCookies,
  extractBearerToken,
  mergeSessionCookiesHeader,
  validateMutationOrigin,
  verifyAdminSessionWithRefresh,
} from './lib/serverAuth';

// Next.js 16 Proxy (reemplaza middleware.ts deprecado):
// Protege en servidor /admin y /api/admin antes de entregar cualquier respuesta o dato,
// e incluye renovación transparente y segura de sesión vía Supabase Auth (H-04).
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/api/admin') &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method.toUpperCase())
  ) {
    const originCheck = validateMutationOrigin(request);
    if (!originCheck.ok) {
      return NextResponse.json(
        { success: false, error: originCheck.error },
        { status: originCheck.status }
      );
    }
  }

  const bearerToken = extractBearerToken(request.headers.get('authorization'));
  const accessToken =
    request.cookies.get(SESSION_COOKIE_NAME)?.value ?? bearerToken;
  const refreshToken = bearerToken
    ? null
    : (request.cookies.get(REFRESH_COOKIE_NAME)?.value ?? null);

  const authCheck = await verifyAdminSessionWithRefresh(accessToken, refreshToken);

  if (!authCheck.ok) {
    const response = pathname.startsWith('/api/admin')
      ? NextResponse.json(
          { success: false, error: authCheck.error },
          { status: authCheck.status }
        )
      : NextResponse.redirect(
          new URL(authCheck.status === 401 ? '/login' : '/', request.url)
        );

    return applySessionCookies(response, authCheck);
  }

  if (authCheck.refreshedTokens) {
    const requestHeaders = new Headers(request.headers);
    const updatedCookies: Record<string, string> = {
      [SESSION_COOKIE_NAME]: authCheck.refreshedTokens.accessToken,
    };
    if (authCheck.refreshedTokens.refreshToken) {
      updatedCookies[REFRESH_COOKIE_NAME] = authCheck.refreshedTokens.refreshToken;
    }
    requestHeaders.set(
      'cookie',
      mergeSessionCookiesHeader(request.headers.get('cookie'), updatedCookies)
    );

    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    return applySessionCookies(response, authCheck);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
