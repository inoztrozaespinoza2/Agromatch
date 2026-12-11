import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'agromatch_access_token';
export const REFRESH_COOKIE_NAME = 'agromatch_refresh_token';

const ACCESS_COOKIE_MAX_AGE_SECONDS = 60 * 60; // 1 hora
const REFRESH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 días
const MAX_TOKEN_LENGTH = 4096;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token && token.length > 0 && token.length <= MAX_TOKEN_LENGTH ? token : null;
}

export type VerifiedUser = {
  userId: string;
  email: string | null;
  role: string;
};

export type RefreshedSessionTokens = {
  accessToken: string;
  refreshToken?: string | null;
  expiresIn: number;
};

export type AuthCheckResult =
  | {
      ok: true;
      user: VerifiedUser;
      refreshedTokens?: RefreshedSessionTokens;
    }
  | {
      ok: false;
      status: 401 | 403 | 500;
      error: string;
      refreshedTokens?: RefreshedSessionTokens;
      clearCookies?: boolean;
    };

export type OriginCheckResult =
  | { ok: true }
  | { ok: false; status: 403 | 415; error: string };

export function buildAccessTokenCookieOptions(maxAgeSeconds = ACCESS_COOKIE_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function buildRefreshTokenCookieOptions(maxAgeSeconds = REFRESH_COOKIE_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

/**
 * Aplica o limpia de forma centralizada las cookies HttpOnly de acceso y refresh
 * en una respuesta NextResponse.
 */
export function applySessionCookies(
  response: NextResponse,
  options: {
    refreshedTokens?: RefreshedSessionTokens;
    clearCookies?: boolean;
  }
): NextResponse {
  if (options.refreshedTokens) {
    response.cookies.set(
      SESSION_COOKIE_NAME,
      options.refreshedTokens.accessToken,
      buildAccessTokenCookieOptions(options.refreshedTokens.expiresIn)
    );
    if (options.refreshedTokens.refreshToken) {
      response.cookies.set(
        REFRESH_COOKIE_NAME,
        options.refreshedTokens.refreshToken,
        buildRefreshTokenCookieOptions()
      );
    }
  } else if (options.clearCookies) {
    response.cookies.set(SESSION_COOKIE_NAME, '', buildAccessTokenCookieOptions(0));
    response.cookies.set(REFRESH_COOKIE_NAME, '', buildRefreshTokenCookieOptions(0));
  }
  return response;
}

/**
 * Combina o reemplaza cookies de sesión dentro del header Cookie saliente de Proxy
 * para que Server Components en la misma petición SSR lean el token recién refrescado.
 */
export function mergeSessionCookiesHeader(
  rawCookieHeader: string | null,
  updates: Record<string, string>
): string {
  const cookieMap = new Map<string, string>();
  if (rawCookieHeader) {
    for (const part of rawCookieHeader.split(';')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const value = trimmed.slice(eqIdx + 1);
      cookieMap.set(key, value);
    }
  }

  for (const [key, value] of Object.entries(updates)) {
    cookieMap.set(key, value);
  }

  return Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

function getAllowedOriginsForRequest(request: Request): Set<string> {
  const allowed = new Set<string>();

  try {
    allowed.add(new URL(request.url).origin);
  } catch {
    // Ignorar URL malformada
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = request.headers.get('host')?.split(',')[0]?.trim();
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();

  if (forwardedHost && !/\s/.test(forwardedHost)) {
    const proto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : 'https';
    try {
      allowed.add(new URL(`${proto}://${forwardedHost}`).origin);
    } catch {
      // Ignorar host inválido
    }
  }

  if (hostHeader && !/\s/.test(hostHeader)) {
    let defaultProto = 'https';
    try {
      defaultProto = new URL(request.url).protocol.replace(':', '') || 'https';
    } catch {
      defaultProto = forwardedProto === 'http' ? 'http' : 'https';
    }
    const proto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : defaultProto;
    try {
      allowed.add(new URL(`${proto}://${hostHeader}`).origin);
    } catch {
      // Ignorar host inválido
    }
  }

  const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredSite) {
    try {
      allowed.add(new URL(configuredSite).origin);
    } catch {
      // Ignorar variable malformada
    }
  }

  return allowed;
}

/**
 * H-07: Defensa CSRF mediante validación estricta de `Sec-Fetch-Site`, `Origin`,
 * `Referer` y `Content-Type` en endpoints mutadores.
 */
export function validateMutationOrigin(
  request: Request,
  options?: { requireJsonContentType?: boolean }
): OriginCheckResult {
  const fetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (fetchSite === 'cross-site') {
    return {
      ok: false,
      status: 403,
      error: 'Solicitud rechazada: origen cruzado no autorizado.',
    };
  }

  const allowedOrigins = getAllowedOriginsForRequest(request);
  const originHeader = request.headers.get('origin')?.trim();

  if (originHeader !== undefined) {
    if (originHeader === '' || originHeader.toLowerCase() === 'null') {
      return {
        ok: false,
        status: 403,
        error: 'Solicitud rechazada: cabecera Origin inválida.',
      };
    }

    try {
      const parsedOrigin = new URL(originHeader).origin;
      if (!allowedOrigins.has(parsedOrigin)) {
        return {
          ok: false,
          status: 403,
          error: 'Solicitud rechazada: origen no autorizado.',
        };
      }
    } catch {
      return {
        ok: false,
        status: 403,
        error: 'Solicitud rechazada: cabecera Origin malformada.',
      };
    }
  } else {
    const refererHeader = request.headers.get('referer')?.trim();
    if (refererHeader) {
      try {
        const parsedRefererOrigin = new URL(refererHeader).origin;
        if (!allowedOrigins.has(parsedRefererOrigin)) {
          return {
            ok: false,
            status: 403,
            error: 'Solicitud rechazada: Referer no autorizado.',
          };
        }
      } catch {
        return {
          ok: false,
          status: 403,
          error: 'Solicitud rechazada: cabecera Referer malformada.',
        };
      }
    }
  }

  if (options?.requireJsonContentType) {
    const contentType = request.headers.get('content-type');
    if (contentType) {
      const mime = contentType.toLowerCase().split(';')[0].trim();
      if (mime !== 'application/json' && !mime.endsWith('+json')) {
        return {
          ok: false,
          status: 415,
          error: 'Content-Type no soportado: se requiere application/json.',
        };
      }
    }
  }

  return { ok: true };
}

function getSupabaseServerUrl(): string | undefined {
  return process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
}

function getSupabaseServerAnonKey(): string | undefined {
  return process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

function createAnonServerClient(): SupabaseClient | null {
  const url = getSupabaseServerUrl();
  const anonKey = getSupabaseServerAnonKey();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createServiceRoleClient(): SupabaseClient | null {
  const url = getSupabaseServerUrl();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function createUserScopedClient(accessToken: string): SupabaseClient | null {
  const url = getSupabaseServerUrl();
  const anonKey = getSupabaseServerAnonKey();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}

async function resolveProfileRoleForUser(
  userId: string,
  email: string | null,
  accessToken: string
): Promise<AuthCheckResult> {
  const dbClient = createServiceRoleClient() ?? createUserScopedClient(accessToken);
  if (!dbClient) {
    return { ok: false, status: 500, error: 'Configuración de base de datos incompleta.' };
  }

  const { data: profile, error: profileError } = await dbClient
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single();

  if (profileError || !profile?.role) {
    return { ok: false, status: 403, error: 'No se pudo verificar el rol del usuario.' };
  }

  return {
    ok: true,
    user: {
      userId,
      email,
      role: String(profile.role),
    },
  };
}

/**
 * Verifica el JWT contra Supabase Auth (GoTrue) en servidor y obtiene el rol
 * autoritativo desde public.profiles (nunca confía en claims mutables ni en el navegador).
 */
export async function verifyUserFromAccessToken(
  accessToken: string | null | undefined
): Promise<AuthCheckResult> {
  if (!accessToken || accessToken.trim() === '') {
    return { ok: false, status: 401, error: 'Sesión no autenticada.' };
  }

  const anonClient = createAnonServerClient();
  if (!anonClient) {
    return { ok: false, status: 500, error: 'Configuración de autenticación incompleta.' };
  }

  const { data: userData, error: userError } = await anonClient.auth.getUser(accessToken);
  if (userError || !userData?.user) {
    return { ok: false, status: 401, error: 'Token de sesión inválido o expirado.' };
  }

  return resolveProfileRoleForUser(
    userData.user.id,
    userData.user.email ?? null,
    accessToken
  );
}

/**
 * H-04: Valida `accessToken` o, si está ausente/expirado, renueva la sesión mediante
 * el método oficial `anonClient.auth.refreshSession({ refresh_token })` contra GoTrue.
 * Rechaza sesiones revocadas o expiradas y consulta siempre `public.profiles.role` en BD.
 */
export async function verifyUserSessionWithRefresh(
  accessToken: string | null | undefined,
  refreshToken: string | null | undefined
): Promise<AuthCheckResult> {
  if (accessToken && accessToken.trim() !== '') {
    const directCheck = await verifyUserFromAccessToken(accessToken);
    if (directCheck.ok || directCheck.status !== 401) {
      return directCheck;
    }
  }

  const cleanRefresh = typeof refreshToken === 'string' ? refreshToken.trim() : '';
  if (!cleanRefresh || cleanRefresh.length > MAX_TOKEN_LENGTH) {
    return {
      ok: false,
      status: 401,
      error: 'Sesión no autenticada o expirada.',
      clearCookies: Boolean(accessToken),
    };
  }

  const anonClient = createAnonServerClient();
  if (!anonClient) {
    return { ok: false, status: 500, error: 'Configuración de autenticación incompleta.' };
  }

  const { data: refreshData, error: refreshError } = await anonClient.auth.refreshSession({
    refresh_token: cleanRefresh,
  });

  const nextSession = refreshData?.session;
  const nextUser = refreshData?.user ?? nextSession?.user;

  if (refreshError || !nextSession?.access_token || !nextUser?.id) {
    return {
      ok: false,
      status: 401,
      error: 'Sesión expirada o revocada.',
      clearCookies: true,
    };
  }

  const refreshedTokens: RefreshedSessionTokens = {
    accessToken: nextSession.access_token,
    refreshToken: nextSession.refresh_token || cleanRefresh,
    expiresIn:
      typeof nextSession.expires_in === 'number' && nextSession.expires_in > 0
        ? nextSession.expires_in
        : ACCESS_COOKIE_MAX_AGE_SECONDS,
  };

  const roleCheck = await resolveProfileRoleForUser(
    nextUser.id,
    nextUser.email ?? null,
    nextSession.access_token
  );

  if (!roleCheck.ok) {
    return {
      ...roleCheck,
      refreshedTokens,
    };
  }

  return {
    ok: true,
    user: roleCheck.user,
    refreshedTokens,
  };
}

/**
 * Verifica sesión válida y rol estrictamente 'admin' desde el servidor.
 */
export async function verifyAdminFromAccessToken(
  accessToken: string | null | undefined
): Promise<AuthCheckResult> {
  const result = await verifyUserFromAccessToken(accessToken);
  if (!result.ok) return result;

  if (result.user.role !== 'admin') {
    return { ok: false, status: 403, error: 'Acceso denegado: se requiere rol administrador.' };
  }

  return result;
}

export async function verifyAdminSessionWithRefresh(
  accessToken: string | null | undefined,
  refreshToken: string | null | undefined
): Promise<AuthCheckResult> {
  const result = await verifyUserSessionWithRefresh(accessToken, refreshToken);
  if (!result.ok) return result;

  if (result.user.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: 'Acceso denegado: se requiere rol administrador.',
      refreshedTokens: result.refreshedTokens,
    };
  }

  return result;
}

/**
 * Lee las cookies HttpOnly de sesión en Server Components / Route Handlers de Next.js 16.
 */
export async function getServerAccessTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getServerSessionCookies(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
}> {
  const cookieStore = await cookies();
  return {
    accessToken: cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null,
    refreshToken: cookieStore.get(REFRESH_COOKIE_NAME)?.value ?? null,
  };
}

export async function verifyServerAdminSession(): Promise<AuthCheckResult> {
  const { accessToken, refreshToken } = await getServerSessionCookies();
  return verifyAdminSessionWithRefresh(accessToken, refreshToken);
}
