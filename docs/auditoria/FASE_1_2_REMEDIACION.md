# AGROMATCH — FASE 1.2: REMEDIACIÓN DE HALLAZGOS BLOQUEANTES (`H-01` A `H-11`)

**Fecha de ejecución:** 23 de noviembre de 2026  
**Rama Git:** `hardening/sync-market` (base commit `eab61a3`, preservando íntegramente Fase 1, Fase 1.1 y Pizarra Colaborativa; sin commits, push, instalaciones ni eliminación de archivos/migraciones previas)  
**Restricción remota:** **Cero conexiones de escritura, migraciones o despliegues contra Supabase remoto.** Todas las comprobaciones ejecutadas fueron estrictamente locales o contra un stub HTTP loopback aislado (`127.0.0.1`).

---

## 1. RESUMEN EJECUTIVO Y TABLA DE ESTADOS (`H-01` A `H-11`)

Se remediaron los hallazgos `H-01` a `H-11` detectados en `FASE_1_1_AUDITORIA_ADVERSARIAL.md`, manteniendo intactos los flujos funcionales del marketplace y sin introducir dependencias nuevas ni limitadores ficticios.

| ID | Hallazgo original | Estado post Fase 1.2 | Alcance verificado / Bloqueo restante |
|---|---|---|---|
| **H-01** | Migraciones no ejecutables desde base limpia ni en secuencia autónoma | **Corregido localmente** | Creada migración fundacional idempotente (`20260827000000`) + preflight en `20261123000001`; **pendiente ejecución SQL real en PostgreSQL/Staging**. |
| **H-02** | Políticas preexistentes en `storage.objects` podían sobrevivir mediante `OR` y falta de análisis de privilegios administrados | **Corregido localmente** | Políticas `AS RESTRICTIVE` acotadas a `'product-images'`/`'avatars'` sin eliminar políticas ajenas + diagnóstico `pg_policies` + nota `supabase_storage_admin`; **pendiente ejecución real en Storage Staging**. |
| **H-03** | Bloque de reversión en `20261123000001` provocaba estado *deny-all* sin restaurar permisos previos | **Corregido localmente** | Eliminado rollback destructivo; `20261114000001` y `20261123000001` documentadas como `FORWARD-ONLY` con snapshot DDL previo + PITR + `forward-fix`. |
| **H-04** | Expiración de `agromatch_access_token` (1 h) expulsaba al admin al abrir `/admin` directamente | **Corregido y probado en entorno aislado** | Cookie `agromatch_refresh_token` (`HttpOnly`) + `refreshSession()` en servidor (`proxy.ts`, `/api/auth/session`, `/api/admin/*`) y reenvío de cookie SSR en la misma petición; probado en Vitest y E2E HTTP aislado sobre `next start`. |
| **H-05** | Registro (`signUp`) fallaba en cliente bajo `REVOKE anon` si "Confirm email" está activo (`session = null`) | **Corregido localmente** | Trigger `trg_auth_user_create_profile` en `auth.users` con `ON CONFLICT (id) DO NOTHING` y `role` restringido (`cliente`/`productor`), más manejo de `session = null` en `login/page.tsx`; **pendiente prueba en Auth/GoTrue real de Staging**. |
| **H-06** | `CSP` conservaba 4 CDNs en `img-src` y `'unsafe-inline'` en `script-src`/`style-src` | **Parcialmente corregido** | Retirados los 4 CDNs (`unpkg`, `raw.githubusercontent`, `cdnjs`, `placehold.co`) al internalizar activos en `public/leaflet/` y `public/images/`; `'unsafe-inline'` se mantiene documentado hasta validar nonces en Chromium/Playwright real. |
| **H-07** | Ausencia de validación `Origin`/CSRF y *rate limiting* en `/api/auth/session` y `/api/admin/*` | **Parcialmente corregido** | Validación CSRF (`Origin`, `Sec-Fetch-Site`, `Referer`, `Content-Type`) implementada y probada en Vitest + E2E HTTP aislado (`403`/`415`). *Rate limiting* distribuido queda como dependencia de infraestructura (`Upstash Redis` / `Vercel WAF`). |
| **H-08** | Permisos de columna amplios en `profiles` y políticas de `products`/`chats`/`messages`/`official_market_prices` sin hardening explícito | **Corregido localmente** | `GRANT` explícito por columna en `profiles` y RLS + triggers de ownership en `products`, `chats`, `messages` y `official_market_prices` verificados contra todos sus consumidores en `src/`; **pendiente prueba en PostgreSQL Staging**. |
| **H-09** | Cobertura anterior limitada a regex estáticos SQL y mocks sin suites PostgreSQL/E2E reales | **Parcialmente corregido** | Preparada suite pgTAP `supabase/tests/01_rls_escrow_storage_security.sql`, suite HTTP E2E `tests/e2e/http-security-e2e.mjs` (**ejecutada `7/7` en entorno aislado**) y plantilla Playwright `tests/e2e/browser-e2e.playwright.mjs`; **pendiente ejecución real en Staging**. |
| **H-10** | Orden alfabético inverso de triggers en `escrow_transactions` y `digest(NULL)` tras borrado de cuenta | **Corregido localmente** | Triggers renombrados `trg_10_enforce_escrow_state_machine` -> `trg_20_disassociate_escrow_market_price` + respaldo `COALESCE(..., 'deleted_...')` en `20261114000001` y `20261123000001`; **pendiente ejecución real en PostgreSQL Staging**. |
| **H-11** | `/admin` sin límite ni errores visibles, `deleteUser` 500 genérico, etiqueta `"Comprador"` en `/profile`, HSTS en dev y `LIKE` sin `ESCAPE` | **Corregido localmente** | Límite `200` y banners de error en `/admin`, mapeo `404`/`409` en `/api/admin/users/[id]`, etiqueta `'Administrador'` + limpieza de cookie en `/profile`, `HSTS` solo en producción y `LIKE ... ESCAPE '\'` + regex en Storage. |

---

## 2. DETALLE TÉCNICO DE REMEDIACIÓN (`H-01` A `H-11`)

### `H-01` — Integridad y orden de migraciones (CRÍTICO)
1. **Hallazgo original:** Faltaban las migraciones `CREATE` de las 6 tablas base (`profiles`, `products`, `purchase_orders`, `chats`, `messages`, `official_market_prices`) y de los buckets (`product-images`, `avatars`), impidiendo ejecutar una base limpia y provocando fallo si `20261123000001` se ejecutaba antes de `20261114000001`.
2. **Causa raíz confirmada:** Al inspeccionar todo el historial Git (`375209e`–`eab61a3`) y `supabase/migrations/`, las tablas fundacionales y RPCs iniciales (`delete_own_account`) se crearon directamente en Supabase Studio antes de versionar migraciones en commit `5491765`. Además, `20261123000001` asumía que `20261114000001` ya había creado `escrow_transactions` y `market_prices_anonymized`.
3. **Archivos modificados/creados:**
   - Creado: `supabase/migrations/20260827000000_foundational_core_schema.sql`
   - Modificado: `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`
4. **Solución implementada:**
   - `20260827000000_foundational_core_schema.sql` reconstruye exclusivamente las 6 tablas, columnas, FKs verificadas en `src/` (`products_producer_id_fkey`, `purchase_orders_client_id_fkey`, `chats_producer_id_fkey`, `chats_client_id_fkey`, `uq_official_market_prices_key`) mediante `CREATE TABLE IF NOT EXISTS`, crea los buckets vía `INSERT ... ON CONFLICT (id) DO NOTHING` e incluye `delete_own_account()` solo si no existe en `pg_proc`. No duplica tablas ni sobrescribe estructuras ni `retrieved_at` (no consumida en `src/`).
   - Orden estricto de dependencias documentado y verificado por preflight en `20261123000001`: `20260827000000` -> `20261022000000` -> `20261114000001` -> `20261123000001`. Si falta cualquier dependencia, `20261123000001` aborta inmediatamente con código `55000`.
5. **Pruebas ejecutadas y resultados:** Verificación estática en `src/lib/securityHardening.test.ts` (`PASS`); sin ejecución PostgreSQL real por ausencia local de Docker/CLI (`No verificable en runtime BD` hasta Staging).
6. **Riesgos residuales:** Posibles diferencias menores de nombres de restricciones o FKs preexistentes en remoto si alguna tabla fue alterada manualmente en Studio sin `ON DELETE CASCADE` (verificado en `H-11`).
7. **Dependencias de staging:** Ejecutar la cadena completa `20260827000000 -> 20261022000000 -> 20261114000001 -> 20261123000001` tanto en un Staging limpio (`supabase db reset`) como en un clon con esquema remoto previo.
8. **Estado:** **Corregido localmente**.

### `H-02` — Políticas de Storage y privilegios en Supabase administrado (ALTO)
1. **Hallazgo original:** `20261123000001` solo eliminaba `agromatch_storage_*`, permitiendo que políticas permisivas heredadas de Supabase Studio sobrevivieran combinadas con `OR`; tampoco contemplaba privilegios de propietario en `storage.objects`.
2. **Causa raíz confirmada:** `storage.objects` es una tabla compartida entre buckets del proyecto; borrar ciegamente toda `pg_policies` podría destruir reglas de otros buckets ajenos, mientras que dejar políticas `PERMISSIVE` previas permite bypass por `OR`. Además, en Supabase administrado la tabla `storage.objects` pertenece a `supabase_storage_admin`.
3. **Archivos modificados:** `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`.
4. **Solución implementada:**
   - Diagnóstico sin borrado ciego: un bloque `DO $$` emite `RAISE NOTICE` con nombre, comando, roles y expresiones de toda política previa no perteneciente a `agromatch_storage_%`.
   - Barrera **`AS RESTRICTIVE`** para `INSERT`, `UPDATE` y `DELETE` (`agromatch_storage_restrict_*`): obliga por `AND` que cualquier operación en `'product-images'` o `'avatars'` cumpla `current_user = 'authenticated'`, `auth.uid() IS NOT NULL`, prefijo exacto (`cosechas/<uid>_...` o `perfiles/<uid>_...`), extensión válida y `owner = auth.uid()` en `UPDATE`/`DELETE`, manteniendo intactos (`bucket_id NOT IN (...)`) otros buckets ajenos.
   - `INSERT INTO storage.buckets ... ON CONFLICT (id) DO UPDATE` fija `5242880` bytes y MIME `image/jpeg`, `image/png`, `image/webp`.
   - Documentado explícitamente el requisito de privilegios (`supabase_storage_admin` o `postgres` con ownership/SQL Editor) ante posible error `must be owner of table objects` (`42501`).
5. **Pruebas ejecutadas y resultados:** Validado estáticamente en `securityHardening.test.ts`; escenario Storage incluido en `supabase/tests/01_rls_escrow_storage_security.sql`.
6. **Riesgos residuales:** Si el usuario SQL ejecutor en CI no posee ownership sobre `storage.objects`, esa sección fallará y deberá aplicarse desde SQL Editor / rol dueño.
7. **Dependencias de staging:** Inspeccionar `pg_policies` de `storage.objects` y probar carga real como `anon`, usuario ajeno y dueño válido en Storage administrado.
8. **Estado:** **Corregido localmente**.

### `H-03` — Rollback seguro y clasificación Forward-Only (ALTO)
1. **Hallazgo original:** El bloque de reversión de `20261123000001` eliminaba las políticas nuevas sin restaurar las anteriores ni los `GRANT`, dejando las tablas críticas en *deny-all*.
2. **Causa raíz confirmada:** Las políticas, privilegios `GRANT/REVOKE` y triggers previos creados manualmente en Supabase remoto no están versionados en el repositorio, por lo que no existe evidencia para reconstruir el estado previo sin suposiciones.
3. **Archivos modificados:** `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`, `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`.
4. **Solución implementada:** Se eliminó el bloque destructivo de `DROP POLICY` y se clasificaron formalmente ambas migraciones como **`FORWARD-ONLY`**. Se incluyó un procedimiento de recuperación seguro basado en: (1) consulta DDL read-only previa para capturar snapshot de `pg_policies`, `role_table_grants` y `pg_proc`; (2) respaldo PITR/`pg_dump`; y (3) restauración vía PITR/snapshot o parche `forward-fix`.
5. **Pruebas ejecutadas y resultados:** Verificado en `securityHardening.test.ts` (`PASS`).
6. **Riesgos residuales:** Ninguno en código local; exige disciplina operacional previa en Staging/Producción.
7. **Dependencias de staging:** Ejecutar la captura de snapshot DDL antes de aplicar `20261123000001` en Staging y validar el procedimiento de restauración PITR.
8. **Estado:** **Corregido localmente**.

### `H-04` — Renovación transparente de sesión de servidor en `/admin` (ALTO)
1. **Hallazgo original:** Si un administrador abría directamente `/admin` tras expirar la cookie `agromatch_access_token` (`maxAge: 3600`), `proxy.ts` lo redirigía a `/login` antes de montar `<Sidebar />` en cliente.
2. **Causa raíz confirmada:** `POST /api/auth/session` guardaba únicamente el JWT de acceso de corta duración (`1 h`) y carecía de flujo de renovación oficial en servidor cuando el navegador solicitaba rutas SSR tras vencimiento del JWT.
3. **Archivos modificados:** `src/lib/serverAuth.ts`, `src/app/api/auth/session/route.ts`, `src/proxy.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/products/[id]/route.ts`, `src/components/Sidebar.tsx`, `src/app/login/page.tsx`, `src/app/profile/page.tsx`.
4. **Solución implementada:**
   - Se incorporó la cookie `agromatch_refresh_token` (`HttpOnly`, `SameSite=Lax`, `Secure` en producción, `maxAge: 30d`).
   - Se implementó `verifyUserSessionWithRefresh` / `verifyAdminSessionWithRefresh` usando `anonClient.auth.refreshSession({ refresh_token })` contra GoTrue, revalidando siempre `public.profiles.role` en BD.
   - En `src/proxy.ts`, cuando `access_token` falta o expira (`401`) y existe `refresh_token` válido para un `admin`, se rotan ambas cookies en la respuesta (`Set-Cookie`) **y** se inyecta la nueva cookie en el header `cookie` reenviado al Server Component `AdminPage` (`NextResponse.next({ request: { headers } })`), evitando redirecciones o bucles.
   - Si GoTrue rechaza el `refresh_token` (sesión revocada, expirada o reusada), se limpian ambas cookies (`Max-Age=0`) y se redirige a `/login` (ruta fuera del matcher de `proxy.ts`, sin bucles).
   - Si el usuario autenticado es `cliente`/`productor`, se preservan sus cookies rotadas al redirigir a `/` o devolver `403`.
   - `GET /api/auth/session` permite a `Sidebar` consultar el estado autenticado sin exponer tokens crudos al JS del cliente si la cookie se rotó en servidor. Además, `profile/page.tsx` limpia `/api/auth/session` tras `delete_own_account()`.
   - En `serverAuth.ts`, las URLs servidor admiten `SUPABASE_URL`/`SUPABASE_ANON_KEY` en tiempo de ejecución como prioridad sobre las variables `NEXT_PUBLIC_*` inlined en compilación.
5. **Pruebas ejecutadas y resultados:** Probado en Vitest (`adminAuth.test.ts` #H-04, mocks GoTrue) **y en E2E HTTP real (`tests/e2e/http-security-e2e.mjs --local-isolated`, pruebas 4, 5, 6 y 7 sobre `next start` + stub HTTP loopback `127.0.0.1`: `PASS`)**.
6. **Riesgos residuales:** Si cliente `localStorage` permanece >10 s desincronizado tras rotación en servidor y luego intenta refrescar independientemente en navegador, GoTrue puede revocar la familia de tokens (`reuse interval`); `Sidebar` mitiga la falsa desautenticación visual consultando `GET /api/auth/session` solo ante fallo, pero la unificación total a SSR cookies (`@supabase/ssr`) queda como mejora futura si se requiere en toda la app.
7. **Dependencias de staging:** Validar en Staging real contra GoTrue con expiración corta/sesión real que `proxy.ts` -> `AdminPage` rota sin rechazos.
8. **Estado:** **Corregido y probado en entorno aislado**.

### `H-05` — Registro compatible con confirmación de correo ON/OFF (ALTO CONDICIONAL)
1. **Hallazgo original:** `login/page.tsx` insertaba en `public.profiles` desde el cliente inmediatamente tras `supabase.auth.signUp()`, lo que falla con `REVOKE ALL FROM anon` cuando "Confirm email" está habilitado (`session === null`).
2. **Causa raíz confirmada:** La creación del perfil dependía de una sesión cliente inmediata tras `signUp()` en vez de realizarse atómicamente en base de datos al crearse `auth.users`.
3. **Archivos modificados:** `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`, `src/app/login/page.tsx`.
4. **Solución implementada:**
   - BD (`20261123000001`): función `public.handle_new_auth_user_profile()` (`SECURITY DEFINER`, `SET search_path = public, auth, pg_temp`) y trigger `trg_auth_user_create_profile` (`AFTER INSERT ON auth.users`). Lee `raw_user_meta_data`, fuerza estrictamente `role` a `'productor'` o `'cliente'` (nunca `'admin'`) e inserta con `ON CONFLICT (id) DO NOTHING`.
   - Frontend (`login/page.tsx`): valida nombre y rol *antes* de invocar `signUp()`; envía `options.data = { full_name, role }`; si `!authData.session`, muestra mensaje informativo para confirmar correo sin ejecutar `INSERT` como `anon`; maneja correo ya confirmado (`identities.length === 0`); y si hay sesión inmediata ("Confirm email = OFF"), comprueba si el perfil ya fue creado por el trigger antes de insertar (ignorando `23505`).
5. **Pruebas ejecutadas y resultados:** Verificado en `securityHardening.test.ts` (trigger SQL + flujo `login/page.tsx`), compilación Next.js y ESLint; caso SQL en `01_rls_escrow_storage_security.sql`. **Dependencia remota documentada:** la activación real de "Confirm email" en Auth es externa al código y debe validarse en Staging.
6. **Riesgos residuales:** Requiere que el rol ejecutor de `20261123000001` pueda crear triggers sobre `auth.users` en Supabase administrado.
7. **Dependencias de staging:** Probar registro real en Staging con "Confirm email = ON" y "Confirm email = OFF", verificando que no queden usuarios huérfanos sin fila en `profiles`.
8. **Estado:** **Corregido localmente**.

### `H-06` — Endurecimiento de Content-Security-Policy (MEDIO-ALTO)
1. **Hallazgo original:** `CSP` permitía 4 CDNs externos en `img-src` (`unpkg.com`, `raw.githubusercontent.com`, `cdnjs.cloudflare.com`, `placehold.co`) y conservaba `'unsafe-inline'` en `script-src`/`style-src`.
2. **Causa raíz confirmada:** Los íconos de Leaflet y placeholders de catálogo se cargaban desde CDNs de terceros, y Next.js/Recharts/Leaflet carecen de prueba Chromium real con nonces por petición en este entorno.
3. **Archivos modificados/creados:**
   - Creados: `public/leaflet/marker-icon.png`, `public/leaflet/marker-icon-2x.png`, `public/leaflet/marker-shadow.png`, `public/leaflet/marker-icon-red.svg`, `public/images/no-image.svg`, `src/lib/securityHeaders.ts`.
   - Modificados: `next.config.ts`, `src/components/MapRadar.tsx`, `src/app/page.tsx`, `src/app/dashboard/page.tsx`.
4. **Solución implementada:**
   - Internalización al 100% en `public/` de marcadores Leaflet y placeholder `"Sin Imagen"`, eliminando los 4 CDNs de `CSP img-src` (reducido a `'self' data: blob: https://*.supabase.co https://*.tile.openstreetmap.org`).
   - Agregadas directivas `frame-src 'none'`, `child-src 'none'` y `manifest-src 'self'`.
   - Respetando *"No retirar directivas necesarias sin pruebas"*, se mantiene explícitamente documentado `'unsafe-inline'` en `script-src`/`style-src` para no romper hidratación Next.js, `next/dynamic` de Leaflet ni estilos inline de Recharts/Leaflet hasta ejecutar `browser-e2e.playwright.mjs` en Chromium real.
5. **Pruebas ejecutadas y resultados:** `securityHardening.test.ts`, compilación real en `.next/routes-manifest.json` y verificación HTTP real en `http-security-e2e.mjs` prueba #1 (`PASS`).
6. **Riesgos residuales:** `'unsafe-inline'` residual en `script-src`/`style-src` hasta habilitar nonces/SRI validados con Playwright en navegador real.
7. **Dependencias de staging:** Ejecutar `tests/e2e/browser-e2e.playwright.mjs` en Staging para verificar Leaflet, Recharts y Realtime sin errores de consola y evaluar paso futuro a nonces en `script-src`.
8. **Estado:** **Parcialmente corregido**.

### `H-07` — Protección CSRF / Origin y Rate Limiting (MEDIO)
1. **Hallazgo original:** `POST /api/auth/session` carecía de verificación `Origin`/`Content-Type` (exposición a Login CSRF vía `<form enctype="text/plain">`) y ningún endpoint aplicaba *rate limiting*.
2. **Causa raíz confirmada:** Ausencia de validación explícita de cabeceras de origen en handlers mutadores y ausencia de almacén distribuido para límite de tasa en un proyecto Next.js serverless sin Redis/WAF.
3. **Archivos modificados:** `src/lib/serverAuth.ts`, `src/app/api/auth/session/route.ts`, `src/proxy.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/products/[id]/route.ts`.
4. **Solución implementada:**
   - Implementada `validateMutationOrigin()` rechazando `Sec-Fetch-Site: cross-site` (`403`), `Origin: null` o distinto al host permitido (`403`), `Referer` cruzado en ausencia de `Origin` (`403`), y `Content-Type` no JSON en `POST /api/auth/session` (`415`), protegiendo también `DELETE /api/auth/session` y `/api/admin/*`.
   - Para *rate limiting*, siguiendo la regla explícita de no construir un limitador ficticio en memoria local sin estado compartido entre instancias serverless, se dejó documentada la dependencia de infraestructura externa (`Vercel Firewall Rate Limiting` / `Upstash Redis`) sobre `/api/auth/session` y `/api/admin/*`.
5. **Pruebas ejecutadas y resultados:** Probado en Vitest (`adminAuth.test.ts`) y en E2E HTTP real (`tests/e2e/http-security-e2e.mjs` prueba #3 sobre `next start`: `403` cross-origin y `415` `text/plain` -> `PASS`).
6. **Riesgos residuales:** Endpoints `/api/auth/session`, `/api/admin/*` y `/api/market-prices/collaborative` siguen expuestos a ráfagas HTTP en capa Next.js mientras no se active WAF / Redis en Vercel/Staging.
7. **Dependencias de staging:** Activar reglas de rate limiting en Vercel Firewall / Upstash en el despliegue Staging/Producción.
8. **Estado:** **Parcialmente corregido**.

### `H-08` — Permisos por columna en `profiles` y RLS en `products`/`chats`/`messages` (MEDIO / NO VERIFICABLE EN REMOTO)
1. **Hallazgo original:** `profiles` otorgaba lectura a nivel de fila completa y `products`, `chats`, `messages`, `official_market_prices` mantenían sus políticas remotas sin hardening explícito en migraciones.
2. **Causa raíz confirmada:** `20261123000001` no incluía políticas para el resto de las tablas operativas ni `GRANT` granular por columna en `profiles`.
3. **Archivos modificados:** `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`.
4. **Solución implementada:**
   - `profiles`: `REVOKE ALL` y `GRANT` explícito por columna (`SELECT (id, full_name, role, avatar_url, created_at)`, `INSERT (id, full_name, role, avatar_url)`, `UPDATE (full_name, avatar_url)`), protegiendo columnas sensibles futuras sin romper `Sidebar`, `/profile`, `/dashboard` ni joins en `ChatWidget`.
   - Análisis de consumidores y políticas estrictas + triggers en:
     - `products`: lectura pública (`SELECT TO anon, authenticated`); `INSERT`/`UPDATE`/`DELETE` solo `productor` dueño + trigger `trg_enforce_product_owner`.
     - `chats`: `SELECT`/`INSERT` solo participantes (`client_id <> producer_id`, soportando comprador contactando desde `/` o productor iniciando match desde `/dashboard`, validando vínculo con `product_id` si existe); sin `UPDATE`/`DELETE` cliente.
     - `messages`: `SELECT`/`INSERT` (1–2000 car.) solo participantes del chat + trigger `trg_enforce_message_sender`.
     - `official_market_prices`: lectura pública y bloqueo de escritura cliente.
5. **Pruebas ejecutadas y resultados:** Verificado estáticamente en `securityHardening.test.ts`; cobertura funcional/adversarial incluida en `supabase/tests/01_rls_escrow_storage_security.sql`.
6. **Riesgos residuales:** Las políticas actualmente activas en el proyecto remoto siguen sin poder inspeccionarse hasta ejecutar migración o consulta SQL controlada.
7. **Dependencias de staging:** Correr `01_rls_escrow_storage_security.sql` en Staging y probar catálogo público, chat Realtime, match desde `/dashboard` y edición/borrado de productos en navegador.
8. **Estado:** **Corregido localmente**.

### `H-09` — Preparación de pruebas reales PostgreSQL/pgTAP y E2E (MEDIO)
1. **Hallazgo original:** Todas las pruebas previas validaban SQL con expresiones regulares y autenticación con mocks.
2. **Causa raíz confirmada:** El entorno local carece de Docker, PostgreSQL, Supabase CLI y Playwright.
3. **Archivos creados/modificados:** `supabase/tests/01_rls_escrow_storage_security.sql` (22 pruebas pgTAP transaccionales reales), `tests/e2e/http-security-e2e.mjs` (runner HTTP real Next.js), `tests/e2e/browser-e2e.playwright.mjs` (plantilla Playwright Chromium), `src/lib/securityHardening.test.ts` y `src/app/api/admin/adminAuth.test.ts`.
4. **Solución implementada:** Suite pgTAP lista para `supabase test db`/`psql` en Staging (cubre `anon`, escalación, `auth.users` signup, `chats`/`messages`, máquina de estados Escrow, Storage traversal y `delete_user_as_admin`), más runner E2E HTTP Node sin dependencias externas que sí puede ejecutarse localmente contra `next start` con stub loopback `127.0.0.1` (y contra `--base-url` en Staging).
5. **Pruebas ejecutadas y resultados:** `http-security-e2e.mjs --local-isolated` ejecutado con éxito (`7/7` verificaciones HTTP reales); `01_rls_escrow_storage_security.sql` y `browser-e2e.playwright.mjs` no ejecutados por falta de PostgreSQL/Docker/Supabase CLI/Playwright en la estación local.
6. **Riesgos residuales:** Validación SQL en motor PostgreSQL real y renderizado en Chromium aún no comprobados en vivo.
7. **Dependencias de staging:** Ejecutar `supabase test db` (`01_rls_escrow_storage_security.sql`) y `playwright` (`browser-e2e.playwright.mjs`) en proyecto Staging aislado.
8. **Estado:** **Parcialmente corregido**.

### `H-10` — Orden de triggers en `escrow_transactions` y nulabilidad de `digest` (MEDIO-BAJO)
1. **Hallazgo original:** `trg_disassociate_escrow_market_price` disparaba alfabéticamente antes que `trg_enforce_escrow_state_machine`; además `digest(NULL || salt)` generaba `NULL` si un usuario se borraba antes de completar el acuerdo (`ON DELETE SET NULL`).
2. **Causa raíz confirmada:** Nombres alfabéticos sin prefijo numérico en PostgreSQL y concatenación sin `COALESCE` en `disassociate_escrow_to_market_price()`.
3. **Archivos modificados:** `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`, `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`.
4. **Solución implementada:** Triggers renombrados a `trg_10_enforce_escrow_state_machine` (también bloquea mutación de términos económicos y partes) y `trg_20_disassociate_escrow_market_price`, y hash con `COALESCE(NEW.producer_id::text, 'deleted_producer_' || NEW.id::text)` y `COALESCE(NEW.buyer_id::text, 'deleted_buyer_' || NEW.id::text)`.
5. **Pruebas ejecutadas y resultados:** Verificado en `securityHardening.test.ts` y cubierto en prueba #20 de `01_rls_escrow_storage_security.sql`.
6. **Riesgos residuales:** Pendiente de ejecución contra PostgreSQL real.
7. **Dependencias de staging:** Validar transición y hash post-eliminación en Staging.
8. **Estado:** **Corregido localmente**.

### `H-11` — Errores silenciados en `/admin`, manejo `deleteUser`, rol en `/profile`, `HSTS` y `LIKE` Storage (BAJO)
1. **Hallazgo original:** `/admin` omitía `.limit()` y errores de consulta; `deleteUser` devolvía siempre `500`; `/profile` etiquetaba al admin como `"Comprador"`; `HSTS` se emitía fuera de producción; y `LIKE` en Storage no escapaba `_`.
2. **Causa raíz confirmada:** Omisiones puntuales de manejo de errores, mapeo UI y escapado SQL.
3. **Archivos modificados:** `src/app/admin/page.tsx`, `src/components/AdminDashboardClient.tsx`, `src/app/api/admin/users/[id]/route.ts`, `src/app/profile/page.tsx`, `src/lib/securityHeaders.ts`, `next.config.ts`, `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`.
4. **Solución implementada:** Límite `200` + alertas de error en `AdminDashboardClient`; mapeo `404` y `409` en `DELETE /api/admin/users/[id]`; etiqueta `'Administrador'` y limpieza de cookie en `/profile`; `HSTS` restringido a `NODE_ENV === 'production'`; y `LIKE ... ESCAPE '\'` + regex sin traversal en Storage.
5. **Pruebas ejecutadas y resultados:** `404`/`409` y `HSTS` prod/dev probados en Vitest (`adminAuth.test.ts`, `securityHardening.test.ts`); E2E HTTP verificó `HSTS` en producción; parte Storage SQL pendiente de Staging.
6. **Riesgos residuales:** Si en el esquema remoto actual `products`/`chats`/`messages` carecieran de `ON DELETE CASCADE`, `auth.admin.deleteUser` devolvería `409` hasta reconciliar FKs remotas (no ocurrió con `20260827000000`).
7. **Dependencias de staging:** Probar eliminación real de usuarios en Staging con cosechas/chats activos.
8. **Estado:** **Corregido localmente**.

---

## 3. ARCHIVOS MODIFICADOS Y CREADOS EN FASE 1.2

- **Nuevos:**
  - `supabase/migrations/20260827000000_foundational_core_schema.sql`
  - `src/lib/securityHeaders.ts`
  - `public/leaflet/marker-icon.png`, `public/leaflet/marker-icon-2x.png`, `public/leaflet/marker-shadow.png`, `public/leaflet/marker-icon-red.svg`, `public/images/no-image.svg`
  - `supabase/tests/01_rls_escrow_storage_security.sql`
  - `tests/e2e/http-security-e2e.mjs`
  - `tests/e2e/browser-e2e.playwright.mjs`
  - `docs/auditoria/FASE_1_2_REMEDIACION.md`
- **Modificados:**
  - `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`
  - `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`
  - `src/lib/serverAuth.ts`, `src/proxy.ts`, `src/app/api/auth/session/route.ts`
  - `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/products/[id]/route.ts`
  - `src/app/admin/page.tsx`, `src/components/AdminDashboardClient.tsx`
  - `src/components/Sidebar.tsx`, `src/app/login/page.tsx`, `src/app/profile/page.tsx`
  - `src/components/MapRadar.tsx`, `src/app/page.tsx`, `src/app/dashboard/page.tsx`, `next.config.ts`
  - `src/lib/securityHardening.test.ts`, `src/app/api/admin/adminAuth.test.ts`

---

## 4. RESULTADO DE VALIDACIONES EJECUTADAS (`23-11-2026`)

### Referencia histórica (línea base Fase 1 / Fase 1.1)
- `63/63` pruebas Vitest (`7/7` archivos), ESLint sin errores, TypeScript sin errores, Build Next.js 16.3.0 exitoso.

### Validaciones actuales post Fase 1.2
| Verificación | Resultado real observado | Notas de alcance y honestidad |
|---|---|---|
| `npm test` (`Vitest 4.1.12`) | **APROBADO: `7/7` archivos, `71/71` pruebas (`967 ms`, exit `0`)** | Incluye unitarias, análisis estático de migraciones/headers e integración Next.js con mocks GoTrue (`+8` casos nuevos respecto a `63/63`). |
| `npm run lint` (`ESLint`) | **APROBADO: `0` errores (`exit 0`)** | Todo el código `.ts`/`.tsx`/`.mjs` aplicable. |
| `npx tsc --noEmit` (`TypeScript`) | **APROBADO: `0` errores (`exit 0`)** | Verificación estricta de tipos. |
| `npm run build` (`Next.js 16.3.0` Turbopack) | **APROBADO (`1,8 s` compilación, `4,0 s` TS, `1,2 s` páginas `6/6`, exit `0`)** | Verificado `.next/routes-manifest.json` sin CDNs externos, sin `'unsafe-eval'` y con HSTS en producción. |
| `node tests/e2e/http-security-e2e.mjs --local-isolated` | **APROBADO: `7/7` pruebas HTTP reales (`exit 0`)** | Ejecutado sobre servidor `next start` real en `127.0.0.1` + stub loopback (`userCalls=6`, `refreshCalls=4`, **0 llamadas a Supabase remoto**). Prueba redirecciones, CSRF `403`/`415`, cookies `HttpOnly`, refresh directo en `/admin` y revocación. |
| Herramientas locales (`supabase`, `docker`, `psql`, `pg_prove`, `playwright`) | **NO DISPONIBLES localmente (`NOT FOUND`)** | Impide ejecutar `01_rls_escrow_storage_security.sql` y `browser-e2e.playwright.mjs` en esta máquina. |

---

## 5. RIESGOS RESIDUALES Y DEPENDENCIAS BLOQUEANTES DE STAGING

1. **Bloqueante principal (sin entorno Staging/PostgreSQL ejecutado aún):** Las migraciones `20260827000000`, `20261022000000`, `20261114000001` y `20261123000001`, así como la suite pgTAP `01_rls_escrow_storage_security.sql`, no se han ejecutado todavía contra un motor PostgreSQL/Supabase real; la inspección estática y pruebas locales **no sustituyen la validación en base de datos real**.
2. **Remoto sin parchear hasta aprobación:** Supabase remoto continúa en su estado previo (exposiciones `anon` y ausencia de límites Storage) hasta completar Staging y autorizar despliegue.
3. **Configuración externa requerida en Staging/Producción:**
   - Verificar política de `"Confirm email"` en Supabase Auth y privilegios sobre `storage.objects` (`supabase_storage_admin`) y `auth.users`.
   - Configurar *rate limiting* distribuido en infraestructura (`Vercel Firewall` / `Upstash Redis`) para `/api/auth/session` y `/api/admin/*`.
   - Ejecutar `tests/e2e/browser-e2e.playwright.mjs` en Chromium sobre Staging antes de considerar retirar `'unsafe-inline'` mediante nonces en CSP.
