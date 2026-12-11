/**
 * H-09: Suite E2E HTTP real para Next.js 16 (proxy.ts, /admin, /api/admin/*, /api/auth/session y CSP).
 *
 * Modos de ejecución:
 *   1) Contra servidor Next.js local compilado (`next start`) conectado a un stub HTTP loopback
 *      de Supabase/GoTrue en 127.0.0.1 (CERO conexión a Supabase remoto):
 *        node tests/e2e/http-security-e2e.mjs --local-isolated
 *
 *   2) Contra entorno Staging / Preview real desplegado:
 *        node tests/e2e/http-security-e2e.mjs --base-url https://tu-staging.vercel.app
 *      (Opcional: STAGING_ADMIN_EMAIL / STAGING_ADMIN_PASSWORD para probar login/refresh E2E en Staging)
 */

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const CLIENT_ID = '22222222-2222-4222-8222-222222222222';
const TARGET_ID = '33333333-3333-4333-8333-333333333333';

function parseArgs(argv) {
  const args = { localIsolated: false, baseUrl: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--local-isolated') args.localIsolated = true;
    if (argv[i] === '--base-url' && argv[i + 1]) args.baseUrl = argv[++i];
  }
  return args;
}

function getSetCookies(headers) {
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie();
  }
  const raw = headers.get('set-cookie');
  return raw ? [raw] : [];
}

function cookiePairFromSetCookies(setCookies, name) {
  for (const entry of setCookies) {
    if (entry.startsWith(`${name}=`)) {
      return entry.split(';')[0];
    }
  }
  return null;
}

function startLoopbackSupabaseStub() {
  return new Promise((resolve, reject) => {
    const state = { userCalls: 0, refreshCalls: 0, deleteCalls: 0 };
    const server = createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      let rawBody = '';
      for await (const chunk of req) rawBody += chunk;

      // GoTrue GET /auth/v1/user
      if (url.pathname === '/auth/v1/user' && req.method === 'GET') {
        state.userCalls += 1;
        const auth = req.headers.authorization || '';
        if (auth === 'Bearer valid-admin-jwt' || auth === 'Bearer rotated-admin-jwt') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ id: ADMIN_ID, email: 'admin@agromatch.local' }));
        }
        if (auth === 'Bearer valid-client-jwt' || auth === 'Bearer rotated-client-jwt') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ id: CLIENT_ID, email: 'cliente@agromatch.local' }));
        }
        res.writeHead(401, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'invalid_token', message: 'JWT expired' }));
      }

      // GoTrue POST /auth/v1/token?grant_type=refresh_token
      if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token') {
        state.refreshCalls += 1;
        const parsed = rawBody ? JSON.parse(rawBody) : {};
        if (parsed.refresh_token === 'valid-admin-rt') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(
            JSON.stringify({
              access_token: 'rotated-admin-jwt',
              refresh_token: 'rotated-admin-rt',
              expires_in: 3600,
              token_type: 'bearer',
              user: { id: ADMIN_ID, email: 'admin@agromatch.local' },
            })
          );
        }
        if (parsed.refresh_token === 'valid-client-rt') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(
            JSON.stringify({
              access_token: 'rotated-client-jwt',
              refresh_token: 'rotated-client-rt',
              expires_in: 3600,
              token_type: 'bearer',
              user: { id: CLIENT_ID, email: 'cliente@agromatch.local' },
            })
          );
        }
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'invalid_grant', error_description: 'Revoked refresh token' }));
      }

      // PostgREST /rest/v1/profiles
      if (url.pathname === '/rest/v1/profiles' && req.method === 'GET') {
        const idFilter = url.searchParams.get('id');
        if (idFilter === `eq.${ADMIN_ID}`) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ role: 'admin' }));
        }
        if (idFilter === `eq.${CLIENT_ID}`) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ role: 'cliente' }));
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify([]));
      }

      // PostgREST /rest/v1/products
      if (url.pathname === '/rest/v1/products' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify([]));
      }

      // PostgREST /rest/v1/rpc/*
      if (url.pathname.startsWith('/rest/v1/rpc/')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify([]));
      }

      // PostgREST /rest/v1/official_market_prices
      if (url.pathname === '/rest/v1/official_market_prices') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify([]));
      }

      // GoTrue Admin DELETE /auth/v1/admin/users/:id
      if (url.pathname.startsWith('/auth/v1/admin/users/') && req.method === 'DELETE') {
        state.deleteCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({}));
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not stubbed', path: url.pathname }));
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, state });
    });
  });
}

async function waitForServer(baseUrl, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/login`, { redirect: 'manual' });
      if (res.status >= 200 && res.status < 500) return;
    } catch {
      // esperar arranque
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Servidor Next.js no respondió en ${timeoutMs}ms`);
}

function startNextProdServer(port, supabaseUrl) {
  const child = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'],
    {
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        NODE_ENV: 'production',
        SUPABASE_URL: supabaseUrl,
        SUPABASE_ANON_KEY: 'stub-anon-key',
        NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'stub-anon-key',
        SUPABASE_SERVICE_ROLE_KEY: 'stub-service-key',
      },
    }
  );
  return child;
}

async function runHttpChecks(baseUrl, isLocalIsolated) {
  const results = [];
  const check = async (name, fn) => {
    await fn();
    results.push(name);
    console.log(`PASS: ${name}`);
  };

  await check('1. Cabeceras CSP/HSTS en producción sin CDNs externos (H-06/H-11)', async () => {
    const res = await fetch(`${baseUrl}/login`);
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("default-src 'self'"));
    assert.ok(!csp.includes('unpkg.com'));
    assert.ok(!csp.includes('cdnjs.cloudflare.com'));
    assert.ok(!csp.includes('raw.githubusercontent.com'));
    assert.ok(!csp.includes('placehold.co'));
    assert.ok(!csp.includes('dicebear.com'));
    if (isLocalIsolated) {
      const hsts = res.headers.get('strict-transport-security') || '';
      assert.ok(hsts.includes('max-age=63072000'));
    }
  });

  await check('2. Acceso anónimo a /admin redirige a /login sin bucle y /api/admin responde 401', async () => {
    const pageRes = await fetch(`${baseUrl}/admin`, { redirect: 'manual' });
    assert.equal(pageRes.status, 307);
    const location = pageRes.headers.get('location') || '';
    assert.ok(location.endsWith('/login'), `Location inesperado: ${location}`);

    const loginRes = await fetch(`${baseUrl}/login`, { redirect: 'manual' });
    assert.equal(loginRes.status, 200);

    const apiRes = await fetch(`${baseUrl}/api/admin/users/${TARGET_ID}`, {
      method: 'DELETE',
      redirect: 'manual',
    });
    assert.equal(apiRes.status, 401);
  });

  await check('3. Login CSRF en POST /api/auth/session rechaza Origin cruzado (403) y form text/plain (415) (H-07)', async () => {
    const crossRes = await fetch(`${baseUrl}/api/auth/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://atacante.example',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({ access_token: 'valid-admin-jwt' }),
    });
    assert.equal(crossRes.status, 403);

    const formRes = await fetch(`${baseUrl}/api/auth/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        Origin: baseUrl,
      },
      body: '{"access_token":"valid-admin-jwt"}',
    });
    assert.equal(formRes.status, 415);
  });

  if (isLocalIsolated) {
    await check('4. Sesión admin HttpOnly establece access + refresh cookies verificadas en servidor', async () => {
      const res = await fetch(`${baseUrl}/api/auth/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseUrl,
        },
        body: JSON.stringify({
          access_token: 'valid-admin-jwt',
          refresh_token: 'valid-admin-rt',
          role: 'cliente',
        }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.role, 'admin');
      const setCookies = getSetCookies(res.headers);
      assert.ok(cookiePairFromSetCookies(setCookies, 'agromatch_access_token'));
      assert.ok(cookiePairFromSetCookies(setCookies, 'agromatch_refresh_token'));
      assert.ok(setCookies.every((c) => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c)));
    });

    await check('5. H-04: Acceso directo SSR a /admin tras >1h (access expirado + refresh válido) renueva y entrega 200 OK', async () => {
      const res = await fetch(`${baseUrl}/admin`, {
        redirect: 'manual',
        headers: {
          Cookie: 'agromatch_access_token=expired-jwt; agromatch_refresh_token=valid-admin-rt',
        },
      });
      assert.equal(res.status, 200);
      const setCookies = getSetCookies(res.headers);
      assert.equal(
        cookiePairFromSetCookies(setCookies, 'agromatch_access_token'),
        'agromatch_access_token=rotated-admin-jwt'
      );
      assert.equal(
        cookiePairFromSetCookies(setCookies, 'agromatch_refresh_token'),
        'agromatch_refresh_token=rotated-admin-rt'
      );
      const html = await res.text();
      assert.ok(html.includes('Panel de Administración'));
    });

    await check('6. H-04: Sesión revocada en /admin redirige a /login y limpia ambas cookies (Max-Age=0)', async () => {
      const res = await fetch(`${baseUrl}/admin`, {
        redirect: 'manual',
        headers: {
          Cookie: 'agromatch_access_token=expired-jwt; agromatch_refresh_token=revoked-rt',
        },
      });
      assert.equal(res.status, 307);
      assert.ok((res.headers.get('location') || '').endsWith('/login'));
      const setCookies = getSetCookies(res.headers);
      assert.ok(setCookies.some((c) => c.startsWith('agromatch_access_token=;') && /Max-Age=0/i.test(c)));
      assert.ok(setCookies.some((c) => c.startsWith('agromatch_refresh_token=;') && /Max-Age=0/i.test(c)));
    });

    await check('7. H-04: Usuario cliente con refresh válido es bloqueado en /admin (307 /) y /api/admin (403)', async () => {
      const pageRes = await fetch(`${baseUrl}/admin`, {
        redirect: 'manual',
        headers: {
          Cookie: 'agromatch_access_token=expired-jwt; agromatch_refresh_token=valid-client-rt',
        },
      });
      assert.equal(pageRes.status, 307);
      assert.ok((pageRes.headers.get('location') || '').endsWith('/'));

      const apiRes = await fetch(`${baseUrl}/api/admin/users/${TARGET_ID}`, {
        method: 'DELETE',
        headers: {
          Origin: baseUrl,
          Cookie: 'agromatch_access_token=expired-jwt; agromatch_refresh_token=valid-client-rt',
        },
      });
      assert.equal(apiRes.status, 403);
    });
  }

  console.log(`\nE2E HTTP Completado: ${results.length}/${results.length} verificaciones exitosas.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.localIsolated && !args.baseUrl) {
    console.error('Uso: node tests/e2e/http-security-e2e.mjs --local-isolated | --base-url <url>');
    process.exit(1);
  }

  if (args.baseUrl) {
    await runHttpChecks(args.baseUrl.replace(/\/$/, ''), false);
    return;
  }

  const stub = await startLoopbackSupabaseStub();
  const nextPort = 3210 + Math.floor(Math.random() * 500);
  const nextUrl = `http://127.0.0.1:${nextPort}`;
  const child = startNextProdServer(nextPort, `http://127.0.0.1:${stub.port}`);

  let stderrLog = '';
  child.stderr.on('data', (d) => {
    stderrLog += d.toString();
  });

  try {
    await waitForServer(nextUrl);
    await runHttpChecks(nextUrl, true);
    assert.ok(stub.state.userCalls >= 1, 'Stub loopback debe recibir llamadas GET /auth/v1/user');
    assert.ok(stub.state.refreshCalls >= 2, 'Stub loopback debe recibir llamadas POST /auth/v1/token');
    console.log(
      `Aislamiento verificado: stub 127.0.0.1 atendió userCalls=${stub.state.userCalls}, refreshCalls=${stub.state.refreshCalls}`
    );
  } catch (err) {
    console.error('Error en E2E HTTP:', err);
    if (stderrLog) console.error('Next.js stderr:', stderrLog);
    process.exitCode = 1;
  } finally {
    child.kill();
    await new Promise((resolve) => stub.server.close(resolve));
  }
}

await main();
