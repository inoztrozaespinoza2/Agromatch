import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn();
const mockRefreshSession = vi.fn();
const mockProfileSingle = vi.fn();
const mockDeleteAuthUser = vi.fn();
const mockDeleteProductEq = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
      refreshSession: mockRefreshSession,
      admin: {
        deleteUser: mockDeleteAuthUser,
      },
    },
    from: (table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: mockProfileSingle,
            }),
          }),
        };
      }
      if (table === 'products') {
        return {
          delete: () => ({
            eq: mockDeleteProductEq,
          }),
        };
      }
      throw new Error(`Tabla inesperada en prueba: ${table}`);
    },
  })),
}));

const mockCookieGet = vi.fn();
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: mockCookieGet,
  })),
}));

import { proxy } from '../../../proxy';
import {
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifyAdminFromAccessToken,
} from '../../../lib/serverAuth';
import {
  GET as sessionGet,
  POST as sessionPost,
  DELETE as sessionDelete,
} from '../auth/session/route';
import { DELETE as deleteAdminUser } from './users/[id]/route';
import { DELETE as deleteAdminProduct } from './products/[id]/route';

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const CLIENT_ID = '22222222-2222-4222-8222-222222222222';
const TARGET_ID = '33333333-3333-4333-8333-333333333333';

describe('Fase 1 + 1.2 Hardening — Autorización Servidor /admin, Refresh JWT, CSRF y Sesión HttpOnly', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-test-key',
      SUPABASE_SERVICE_ROLE_KEY: 'service-test-key',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('4a. Usuario anónimo (sin token) es redirigido a /login en /admin y recibe 401 en /api/admin', async () => {
    const pageReq = new NextRequest('http://localhost:3000/admin');
    const pageRes = await proxy(pageReq);
    expect(pageRes.status).toBe(307);
    expect(pageRes.headers.get('location')).toBe('http://localhost:3000/login');

    const apiReq = new NextRequest(`http://localhost:3000/api/admin/users/${TARGET_ID}`, {
      method: 'DELETE',
    });
    const apiRes = await proxy(apiReq);
    expect(apiRes.status).toBe(401);
  });

  it('4b. Usuario cliente autenticado NO puede acceder a /admin ni a /api/admin/*', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: CLIENT_ID, email: 'cliente@test.cl' } },
      error: null,
    });
    mockProfileSingle.mockResolvedValue({
      data: { role: 'cliente' },
      error: null,
    });

    const authResult = await verifyAdminFromAccessToken('valid-client-jwt');
    expect(authResult.ok).toBe(false);
    if (!authResult.ok) expect(authResult.status).toBe(403);

    const pageReq = new NextRequest('http://localhost:3000/admin', {
      headers: { cookie: `${SESSION_COOKIE_NAME}=valid-client-jwt` },
    });
    const pageRes = await proxy(pageReq);
    expect(pageRes.status).toBe(307);
    expect(pageRes.headers.get('location')).toBe('http://localhost:3000/');

    mockCookieGet.mockImplementation((name: string) =>
      name === SESSION_COOKIE_NAME ? { value: 'valid-client-jwt' } : undefined
    );
    const delUserRes = await deleteAdminUser(
      new Request(`http://localhost:3000/api/admin/users/${TARGET_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) }
    );
    expect(delUserRes.status).toBe(403);
    expect(mockDeleteAuthUser).not.toHaveBeenCalled();

    const delProdRes = await deleteAdminProduct(
      new Request(`http://localhost:3000/api/admin/products/${TARGET_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) }
    );
    expect(delProdRes.status).toBe(403);
    expect(mockDeleteProductEq).not.toHaveBeenCalled();
  });

  it('5. Usuario administrador legítimo conserva acceso a /admin y endpoints administrativos', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: ADMIN_ID, email: 'admin@agromatch.cl' } },
      error: null,
    });
    mockProfileSingle.mockResolvedValue({
      data: { role: 'admin' },
      error: null,
    });
    mockDeleteAuthUser.mockResolvedValue({ error: null });
    mockDeleteProductEq.mockResolvedValue({ error: null });

    const pageReq = new NextRequest('http://localhost:3000/admin', {
      headers: { cookie: `${SESSION_COOKIE_NAME}=valid-admin-jwt` },
    });
    const pageRes = await proxy(pageReq);
    expect(pageRes.status).toBe(200);

    mockCookieGet.mockImplementation((name: string) =>
      name === SESSION_COOKIE_NAME ? { value: 'valid-admin-jwt' } : undefined
    );
    const delUserRes = await deleteAdminUser(
      new Request(`http://localhost:3000/api/admin/users/${TARGET_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) }
    );
    expect(delUserRes.status).toBe(200);
    expect(mockDeleteAuthUser).toHaveBeenCalledWith(TARGET_ID);

    const selfDelRes = await deleteAdminUser(
      new Request(`http://localhost:3000/api/admin/users/${ADMIN_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: ADMIN_ID }) }
    );
    expect(selfDelRes.status).toBe(400);

    const delProdRes = await deleteAdminProduct(
      new Request(`http://localhost:3000/api/admin/products/${TARGET_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) }
    );
    expect(delProdRes.status).toBe(200);
    expect(mockDeleteProductEq).toHaveBeenCalledWith('id', TARGET_ID);
  });

  it('6. POST/DELETE /api/auth/session valida JWT en servidor, guarda access+refresh HttpOnly y cierra sesión sin alterar roles', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: ADMIN_ID, email: 'admin@agromatch.cl' } },
      error: null,
    });
    mockProfileSingle.mockResolvedValue({
      data: { role: 'admin' },
      error: null,
    });

    const postRes = await sessionPost(
      new Request('http://localhost:3000/api/auth/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          access_token: 'valid-admin-jwt',
          refresh_token: 'valid-admin-rt',
          role: 'cliente',
        }),
      })
    );
    expect(postRes.status).toBe(200);
    const json = (await postRes.json()) as { success: boolean; role: string };
    expect(json.role).toBe('admin');

    const setCookies = postRes.headers.getSetCookie();
    expect(setCookies.some((c) => c.includes(`${SESSION_COOKIE_NAME}=valid-admin-jwt`))).toBe(true);
    expect(setCookies.some((c) => c.includes(`${REFRESH_COOKIE_NAME}=valid-admin-rt`))).toBe(true);
    expect(setCookies.every((c) => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c))).toBe(true);

    const delRes = await sessionDelete(
      new Request('http://localhost:3000/api/auth/session', {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      })
    );
    expect(delRes.status).toBe(200);
    const delCookies = delRes.headers.getSetCookie();
    expect(delCookies.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`) && /Max-Age=0/i.test(c))).toBe(true);
    expect(delCookies.some((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`) && /Max-Age=0/i.test(c))).toBe(true);
    expect(mockDeleteAuthUser).not.toHaveBeenCalled();
  });

  it('H-04: Acceso directo a /admin tras >1h (access expirado + refresh válido) renueva sesión en GoTrue, actualiza cookies y propaga header upstream', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'JWT expired' },
    });
    mockRefreshSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'new-admin-jwt',
          refresh_token: 'new-admin-rt',
          expires_in: 3600,
          user: { id: ADMIN_ID, email: 'admin@agromatch.cl' },
        },
        user: { id: ADMIN_ID, email: 'admin@agromatch.cl' },
      },
      error: null,
    });
    mockProfileSingle.mockResolvedValue({
      data: { role: 'admin' },
      error: null,
    });

    const pageReq = new NextRequest('http://localhost:3000/admin', {
      headers: {
        cookie: `${REFRESH_COOKIE_NAME}=old-admin-rt; other_cookie=1`,
      },
    });
    const pageRes = await proxy(pageReq);

    expect(pageRes.status).toBe(200);
    expect(mockRefreshSession).toHaveBeenCalledWith({ refresh_token: 'old-admin-rt' });

    const setCookies = pageRes.headers.getSetCookie();
    expect(setCookies.some((c) => c.includes(`${SESSION_COOKIE_NAME}=new-admin-jwt`))).toBe(true);
    expect(setCookies.some((c) => c.includes(`${REFRESH_COOKIE_NAME}=new-admin-rt`))).toBe(true);

    // NextResponse.next({ request: { headers } }) expone x-middleware-request-cookie para SSR
    const forwardedCookie = pageRes.headers.get('x-middleware-request-cookie') || '';
    expect(forwardedCookie).toContain(`${SESSION_COOKIE_NAME}=new-admin-jwt`);
    expect(forwardedCookie).toContain('other_cookie=1');
  });

  it('H-04: Refresh revocado o expirado redirige a /login y limpia cookies sin bucles; cliente con refresh válido es rechazado (307 / y 403)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'expired' } });
    mockRefreshSession.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: 'Invalid Refresh Token: Already Used' },
    });

    const revokedRes = await proxy(
      new NextRequest('http://localhost:3000/admin', {
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=old; ${REFRESH_COOKIE_NAME}=revoked-rt`,
        },
      })
    );
    expect(revokedRes.status).toBe(307);
    expect(revokedRes.headers.get('location')).toBe('http://localhost:3000/login');
    const cleared = revokedRes.headers.getSetCookie();
    expect(cleared.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`) && /Max-Age=0/i.test(c))).toBe(true);
    expect(cleared.some((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`) && /Max-Age=0/i.test(c))).toBe(true);

    // Ahora un cliente válido cuyo access expiró y tiene refresh válido: se rotan cookies pero NO entra a /admin
    mockRefreshSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: 'new-client-jwt',
          refresh_token: 'new-client-rt',
          expires_in: 3600,
          user: { id: CLIENT_ID, email: 'cliente@test.cl' },
        },
        user: { id: CLIENT_ID, email: 'cliente@test.cl' },
      },
      error: null,
    });
    mockProfileSingle.mockResolvedValueOnce({ data: { role: 'cliente' }, error: null });

    const clientRedirectRes = await proxy(
      new NextRequest('http://localhost:3000/admin', {
        headers: { cookie: `${REFRESH_COOKIE_NAME}=client-rt` },
      })
    );
    expect(clientRedirectRes.status).toBe(307);
    expect(clientRedirectRes.headers.get('location')).toBe('http://localhost:3000/');

    // GET /api/auth/session verifica y refresca sin exponer tokens crudos en JSON
    mockCookieGet.mockImplementation((name: string) =>
      name === REFRESH_COOKIE_NAME ? { value: 'valid-rt-get' } : undefined
    );
    mockRefreshSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: 'fresh-jwt',
          refresh_token: 'fresh-rt',
          expires_in: 3600,
          user: { id: ADMIN_ID, email: 'admin@agromatch.cl' },
        },
        user: { id: ADMIN_ID, email: 'admin@agromatch.cl' },
      },
      error: null,
    });
    mockProfileSingle.mockResolvedValueOnce({ data: { role: 'admin' }, error: null });

    const getRes = await sessionGet();
    expect(getRes.status).toBe(200);
    const getBody = (await getRes.json()) as Record<string, unknown>;
    expect(getBody.authenticated).toBe(true);
    expect(JSON.stringify(getBody)).not.toContain('fresh-jwt');
    expect(JSON.stringify(getBody)).not.toContain('fresh-rt');
  });

  it('H-07: Protege contra Login CSRF y peticiones cross-site en /api/auth/session y /api/admin/*', async () => {
    const crossOriginRes = await sessionPost(
      new Request('http://localhost:3000/api/auth/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.attacker',
          'Sec-Fetch-Site': 'cross-site',
        },
        body: JSON.stringify({ access_token: 'valid-admin-jwt' }),
      })
    );
    expect(crossOriginRes.status).toBe(403);

    const nullOriginRes = await sessionPost(
      new Request('http://localhost:3000/api/auth/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'null',
        },
        body: JSON.stringify({ access_token: 'valid-admin-jwt' }),
      })
    );
    expect(nullOriginRes.status).toBe(403);

    const textPlainFormRes = await sessionPost(
      new Request('http://localhost:3000/api/auth/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          Origin: 'http://localhost:3000',
        },
        body: '{"access_token":"valid-admin-jwt"}',
      })
    );
    expect(textPlainFormRes.status).toBe(415);

    const adminCrossOriginRes = await proxy(
      new NextRequest(`http://localhost:3000/api/admin/users/${TARGET_ID}`, {
        method: 'DELETE',
        headers: {
          Origin: 'https://evil.attacker',
          cookie: `${SESSION_COOKIE_NAME}=valid-admin-jwt`,
        },
      })
    );
    expect(adminCrossOriginRes.status).toBe(403);
  });

  it('H-11: DELETE /api/admin/users/[id] mapea 404 y 409 en lugar de 500 genérico', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: ADMIN_ID, email: 'admin@agromatch.cl' } },
      error: null,
    });
    mockProfileSingle.mockResolvedValue({ data: { role: 'admin' }, error: null });
    mockCookieGet.mockImplementation((name: string) =>
      name === SESSION_COOKIE_NAME ? { value: 'valid-admin-jwt' } : undefined
    );

    mockDeleteAuthUser.mockResolvedValueOnce({
      error: { message: 'User not found', status: 404 },
    });
    const notFoundRes = await deleteAdminUser(
      new Request(`http://localhost:3000/api/admin/users/${TARGET_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) }
    );
    expect(notFoundRes.status).toBe(404);

    mockDeleteAuthUser.mockResolvedValueOnce({
      error: { message: 'update or delete violates foreign key constraint', status: 500 },
    });
    const conflictRes = await deleteAdminUser(
      new Request(`http://localhost:3000/api/admin/users/${TARGET_ID}`, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) }
    );
    expect(conflictRes.status).toBe(409);
  });
});
