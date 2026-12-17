# AGROMATCH — FASE 1.1: AUDITORÍA ADVERSARIAL POST-HARDENING

**Fecha de auditoría:** 23 de noviembre de 2026  
**Rama y commit base:** `hardening/sync-market` (commit base `eab61a3`, cambios locales sin confirmar de Pizarra Colaborativa + Fase 1)  
**Modo de ejecución:** **Exclusivamente auditoría e inspección.** Cero modificaciones a código fuente (`src/`, `next.config.ts`) ni migraciones SQL (`supabase/migrations/`), cero despliegues y cero escrituras en Supabase remoto.

---

## 1. RESUMEN EJECUTIVO

La auditoría adversarial independiente sobre la Fase 1 confirma que la arquitectura de seguridad local mejoró de manera sustancial en comparación con la línea base (`proxy.ts` nativo en Next.js 16, Server Component `/admin`, endpoints `/api/admin/*`, cookie `HttpOnly` verificada en servidor, eliminación de `update({ role: 'cliente' })` en `Sidebar.tsx`, avatares SVG locales sin PII, corrección de `DROP POLICY` en `20261114000001` y nueva migración `20261123000001`).

**No obstante, la inspección línea por línea detectó 3 hallazgos Críticos/Altos reales que no fueron capturados por Vitest (`63/63`), ESLint, TypeScript ni `next build`**, y que impiden considerar lista la base de migraciones y seguridad para pasar directamente a producción sin saneamiento previo en staging:

1. **CRÍTICO (`H-01` — Base limpia e invocación aislada):** Ni `20261123000001` ni `20261022000000` / `20261114000001` pueden ejecutarse sobre una base de datos limpia (`supabase db reset` / PostgreSQL vacío) porque las 6 tablas fundacionales (`profiles`, `products`, `purchase_orders`, `chats`, `messages`, `official_market_prices`) y los buckets (`product-images`, `avatars`) carecen de migración `CREATE` en el repositorio. Adicionalmente, `20261123000001` falla si se ejecuta sin haber corrido antes `20261114000001` (porque asume existencia previa de `escrow_transactions` y `market_prices_anonymized`).
2. **ALTO (`H-02` — Bypass potencial por políticas heredadas en `storage.objects`):** Mientras `20261123000001` barre dinámicamente `pg_policies` en las 4 tablas públicas, sobre `storage.objects` solo ejecuta `DROP POLICY IF EXISTS "agromatch_storage_*"`. Cualquier política permisiva preexistente creada en Supabase Studio (con nombres como `"Public Access"` o `"Permitir todo"`) sobreviviría combinada mediante `OR` y anularía la restricción de prefijo/propiedad.
3. **ALTO (`H-03` — Bloqueo total de tablas ante ejecución del Rollback):** El bloque de reversión de `20261123000001` (líneas 505–530) elimina todas las políticas nuevas y mantiene los `REVOKE ALL FROM anon` y `REVOKE UPDATE, DELETE` sin restaurar políticas ni privilegios previos, dejando `profiles`, `purchase_orders` y `escrow_transactions` en estado *deny-all* (cierre total de login, panel y dashboard para todos los usuarios).

A esto se suman hallazgos **Medios** de autenticación/autorización real: expiración desincronizada de cookie tras auto-refresh en `/admin` (`H-04`), riesgo condicional en registro si "Confirm email" está activo (`H-05`), `CSP` con `'unsafe-inline'` en `script-src` (`H-06`), falta de verificación `Origin`/CSRF explícita y ausencia de *rate limiting* en `/api/auth/session` y `/api/admin/*` (`H-07`), y límites reales de las pruebas actuales (las pruebas SQL son estáticas por regex y las de `/admin` usan mocks).

**Dictamen de la auditoría:** **Fase 1 APROBADA CON OBSERVACIONES BLOQUEANTES PARA DESPLIEGUE.** No debe aplicarse en Supabase remoto hasta resolver `H-01`–`H-03` en un entorno **staging aislado** y validar allí pruebas reales contra PostgreSQL/GoTrue/Storage.

---

## 2. ARCHIVOS AUDITADOS Y BASE VERIFICADA

### 2.1 Evidencia de Estado Git (`git status` y `git diff`)
- **Rama activa:** `hardening/sync-market` (sin cambios en historial desde `eab61a3`).
- **Modificados (12):** `next.config.ts`, `src/app/admin/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/login/page.tsx`, `src/app/profile/page.tsx`, `src/components/ChatWidget.tsx`, `src/components/EscrowAgreementModal.tsx`, `src/components/MarketPanel.tsx`, `src/components/PricePanel.tsx`, `src/components/Sidebar.tsx`, `src/lib/priceCalculations.ts`, `src/lib/priceCalculations.test.ts`.
- **Nuevos inspeccionados de Fase 1 (11):** `src/proxy.ts`, `src/lib/serverAuth.ts`, `src/lib/avatar.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/products/[id]/route.ts`, `src/components/AdminDashboardClient.tsx`, `src/lib/securityHardening.test.ts`, `src/app/api/admin/adminAuth.test.ts`, `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`, `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql`.
- **Artefactos de compilación verificados:** `.next/routes-manifest.json` y `.next/server/functions-config-manifest.json` tras `npm run build` real.

### 2.2 Distinción Rigurosa de Niveles de Certeza
| Categoría de Certeza | Qué abarca en esta Auditoría |
|---|---|
| **Seguridad demostrada mediante pruebas locales** | Validación de `proxy.ts` (redirects `307`, HTTP `401`/`403` con mocks GoTrue), `serverAuth.ts`, `/api/auth/session`, `/api/admin/*`, sanitización de `avatar.ts`, validación MIME/5 MB en `imageUpload.ts`, compilación real de `.next` con `CSP`/`HSTS` en `routes-manifest.json` y matchers completos (`/_middleware` en Node.js) en `functions-config-manifest.json`, cero `dicebear.com` en `src/`. |
| **Seguridad inferida mediante inspección estática** | Lógica SQL de políticas RLS, triggers (`prevent_profile_role_mutation`, `enforce_purchase_order_owner`, `enforce_escrow_state_machine`), orden de disparo de triggers en PostgreSQL, RPC `transition_escrow_status`, `delete_user_as_admin`, compatibilidad `ON DELETE SET NULL` y escenarios de ataque CSRF/XSS/expiración. |
| **Seguridad pendiente de comprobar en Supabase remoto / staging** | Ejecución real de las 3 migraciones contra PostgreSQL 15/17 y Storage administrado (`supabase_storage_admin`), existencia previa de políticas Studio en `storage.objects`, `products`/`chats`/`messages`, comportamiento de `auth.signUp()` según configuración real de "Confirm email", y operación en navegador real de Leaflet/Realtime bajo `CSP`. |

---

## 3. HALLAZGOS DETALLADOS Y ESCENARIOS DE EXPLOTACIÓN

### 3.1 Hallazgos Críticos

#### `H-01` — Migraciones no ejecutables desde una base limpia ni de forma independiente (`20261022000000`, `20261114000001`, `20261123000001`)
- **Estado:** **Pendiente** *(inferido mediante inspección estática)*.
- **Evidencia:**
  - `20261022000000:22`, `20261114000001:33` referencian `public.products(id)`, y `20261123000001` ejecuta `ALTER TABLE` / `CREATE POLICY` sobre `public.profiles`, `public.purchase_orders`, `public.escrow_transactions` y `public.market_prices_anonymized`.
  - No existe ninguna migración fundacional (`CREATE TABLE profiles`, `products`, `purchase_orders`, `chats`, `messages`, `official_market_prices`) en `supabase/migrations/`.
  - `20261123000001:233-234` requiere que `20261114000001` haya corrido antes (en el remoto actual ambas tablas devuelven `PGRST205`). Además, `20261123000001:455-459` usa `UPDATE storage.buckets` y no `INSERT ... ON CONFLICT DO UPDATE`.
- **Escenario de fallo:** Al ejecutar `supabase db reset` en CI/local o Staging limpio, la migración inicial falla inmediatamente con `ERROR: relation "public.products" does not exist`. Si se aplica `20261123000001` sola sobre el proyecto remoto actual (saltándose `20261114000001`), aborta en línea 233 con `relation "public.escrow_transactions" does not exist`.

---

### 3.2 Hallazgos Altos

#### `H-02` — Políticas heredadas en `storage.objects` no purgadas pueden anular restricciones de propiedad (`20261123000001:461-498`)
- **Estado:** **Pendiente** *(inferido estáticamente; imposible verificar sin acceso `pg_policies` remoto)*.
- **Evidencia:** `20261123000001:461-464` solo elimina `"agromatch_storage_public_read"`, `"agromatch_storage_auth_upload_own"`, `"agromatch_storage_auth_update_own"` y `"agromatch_storage_auth_delete_own"`. A diferencia de las tablas `public.*` (líneas 46–58, 154–166, 260–273), no limpia políticas creadas manualmente desde Supabase Studio sobre `storage.objects`.
- **Escenario de explotación:** En PostgreSQL, múltiples políticas `PERMISSIVE` del mismo comando se combinan con `OR`. Si el bucket remoto `avatars` o `product-images` tiene actualmente una política Studio como `FOR INSERT TO public WITH CHECK (bucket_id = 'avatars')`, un atacante anónimo o autenticado puede subir archivos bajo cualquier ruta saltándose `agromatch_storage_auth_upload_own`. Adicionalmente, si el ejecutor SQL no posee privilegios de dueño sobre `storage.objects` (`supabase_storage_admin`), líneas 461–498 podrían fallar con `must be owner of table objects` (requiere prueba en staging).

#### `H-03` — El script de Rollback de `20261123000001` produce denegación de servicio total (*deny-all*) (`20261123000001:505-530`)
- **Estado:** **Pendiente** *(inferido estáticamente)*.
- **Evidencia:** Las secciones 2, 3 y 4 de `20261123000001` ejecutan `DROP POLICY` dinámico de **todas** las políticas anteriores y `REVOKE ALL ON ... FROM anon` / `REVOKE UPDATE, DELETE ON public.escrow_transactions FROM authenticated`. El bloque de rollback comentado (`505-530`) solo hace `DROP POLICY` de las nuevas políticas sin recrear políticas de respaldo ni restaurar `GRANT`.
- **Impacto operacional:** Aunque no destruye filas ni elimina tablas preexistentes, ejecutar el rollback ante una falla en producción dejaría `profiles`, `purchase_orders`, `escrow_transactions` y `market_prices_anonymized` con `RLS ENABLED` y `0` políticas -> ningún usuario autenticado podría leer su propio perfil ni publicar órdenes.

#### `H-04` — Desincronización de cookie `HttpOnly` con renovación de sesión JWT y acceso directo a `/admin` (`src/proxy.ts:12-16`, `src/app/api/auth/session/route.ts:43`, `src/components/Sidebar.tsx:39-68`)
- **Estado:** **Pendiente** *(inferido estáticamente; regresión funcional de UX ante expiración de 1 h)*.
- **Evidencia:** La cookie `agromatch_access_token` almacena el JWT de acceso crudo con `maxAge: 3600` y solo se renueva en el cliente cuando `<Sidebar />` está montado (`TOKEN_REFRESHED` o `useEffect`).
- **Escenario de falla:** Si un administrador cierra la pestaña por más de 1 hora (con su *refresh token* aún válido en `localStorage` de `supabase-js`) y abre directamente la URL `https://.../admin` en una nueva pestaña, el navegador no envía cookie válida en esa petición inicial SSR; `src/proxy.ts` ejecuta `verifyAdminFromAccessToken(undefined)` en servidor **antes de que React monte `<Sidebar />`** y redirige a `/login`. Allí, `src/app/login/page.tsx` tampoco detecta sesión activa ni sincroniza la cookie, obligando al administrador a reingresar su contraseña.

#### `H-05` — Registro de usuarios dependiente de configuración remota de "Confirm email" (`src/app/login/page.tsx:40-66` + `20261123000001:61,103-110`)
- **Estado:** **Pendiente de verificación en staging/remoto** *(inferido estáticamente)*.
- **Evidencia:** `login/page.tsx:57` inserta la fila en `public.profiles` **desde el cliente** inmediatamente después de `supabase.auth.signUp()`. Con `REVOKE ALL ON public.profiles FROM anon` y `profiles_insert_own_non_admin TO authenticated` (`20261123000001:61,103-110`), dicha inserción exige un JWT `authenticated`.
- **Escenario de regresión condicional:** Si Supabase Auth tiene activada la verificación obligatoria de correo ("Confirm email"), `signUp()` devuelve `authData.user` con `authData.session = null` (rol efectivo `anon`). La inserción en `profiles` fallará con error de permisos, dejando el usuario creado en `auth.users` **sin fila en `profiles`** (cuando confirme su email e inicie sesión, `/api/auth/session` devolverá `403 'No se pudo verificar el rol del usuario'`). *Recomendación futura:* crear el perfil vía trigger sobre `auth.users` o verificar que la política de confirmación coincida.

#### `H-06` — `Content-Security-Policy` conserva `'unsafe-inline'` en `script-src` y `style-src` + 4 CDNs externos en `img-src` (`next.config.ts:14-26`)
- **Estado:** **Parcialmente mitigado / Aceptado con excepción documentada en Fase 1** *(demostrado en `.next/routes-manifest.json`)*.
- **Evidencia:** `next.config.ts:16`: `script-src 'self' 'unsafe-inline'`.
- **Escenario de explotación:** Ante cualquier futura vulnerabilidad XSS en renderizado HTML (aunque actualmente React escapa JSX y `avatar.ts` sanitiza a 2 alfanuméricos), `'unsafe-inline'` permite ejecutar etiquetas `<script>` o manejadores inline inyectados. Además, las fuentes externas de íconos (`unpkg.com`, `raw.githubusercontent.com`, `cdnjs.cloudflare.com`, `placehold.co`) siguen expuestas ante caída o compromiso de terceros hasta internalizarse en `public/`.

---

### 3.3 Hallazgos Medios

#### `H-07` — Ausencia de verificación `Origin` (Login CSRF en `POST /api/auth/session`) y ausencia de *rate limiting* (`src/app/api/auth/session/route.ts`, `src/app/api/admin/*`)
- **Estado:** **Pendiente** *(inferido estáticamente)*.
- **Evidencia:** `POST /api/auth/session` (`route.ts:14-47`) no valida cabecera `Origin`/`Sec-Fetch-Site` ni exige `Content-Type: application/json` estricto antes de ejecutar `request.json()`. Ninguna ruta (`/api/auth/session`, `/api/admin/users/[id]`, `/api/admin/products/[id]`) aplica *rate limiting*.
- **Escenario de explotación:** Un sitio malicioso puede enviar un `<form method="POST" enctype="text/plain">` con un campo JSON manipulado conteniendo un `access_token` válido del atacante (`cliente`), provocando **Login CSRF / fijación de cookie** de `agromatch_access_token` (`SameSite=Lax` acepta `Set-Cookie` en navegación POST). No permite escalar privilegios (porque `serverAuth.ts` consulta el rol del token recibido), pero desincroniza la cookie del navegador respecto a `localStorage` o permite inundar llamadas a GoTrue/BD sin límite de tasa. En `DELETE /api/admin/*`, el método `DELETE` exige preflight CORS, mitigando CSRF clásico desde `<form>`, pero falta validar `Origin` como defensa en profundidad.

#### `H-08` — Exposición de filas autorizadas a nivel completo de registro en `profiles` y falta de RLS hardening explícita en `products`/`chats`/`messages` (`20261123000001:65-100`)
- **Estado:** **Parcial / No verificable en remoto**.
- **Evidencia:** `profiles_select_authenticated_scoped` permite leer las 5 columnas actuales (`id, full_name, role, created_at, avatar_url`) de productores con cosechas (para cualquier usuario autenticado) y de compradores con órdenes (para cualquier `productor`). No existe `REVOKE SELECT ... GRANT SELECT (id, full_name, avatar_url)` a nivel de columna; si en el futuro se añaden columnas sensibles (`email`, `rut`, `phone`) a `profiles`, quedarían expuestas a consultas directas PostgREST de terceros autenticados. Asimismo, `products`, `chats`, `messages` y `official_market_prices` conservaron sus políticas previas (sus políticas `INSERT`/`UPDATE`/`DELETE` remotas no son verificables sin acceso SQL).

#### `H-09` — Cobertura limitada de las pruebas de seguridad: pruebas SQL son análisis estático por regex y `/admin` usa mocks (`src/lib/securityHardening.test.ts`, `src/app/api/admin/adminAuth.test.ts`)
- **Estado:** **Corregido parcialmente en suite unitaria/integración con mocks; pruebas reales contra BD PENDIENTES**.
- **Evidencia:** `securityHardening.test.ts` líneas 38–126 ejecuta `expect(mig3).toMatch(...)` sobre cadenas de texto `.sql`; `adminAuth.test.ts` líneas 8–44 reemplaza `@supabase/supabase-js` y `next/headers` con `vi.fn()`.
- **Limitación demostrada:** Esas pruebas no detectaron `H-01`, `H-02`, `H-03` ni el orden alfabético real de triggers en PostgreSQL (`'trg_disassociate...'` < `'trg_enforce...'`).

#### `H-10` — Orden alfabético de triggers en `escrow_transactions` y nulabilidad al borrar cuenta (`20261114000001:161,208` y `20261123000001:351`)
- **Estado:** **Aprobado con observación menor** *(inferido estáticamente)*.
- **Evidencia:** En PostgreSQL, los triggers `BEFORE UPDATE` ejecutan por orden alfabético: `trg_disassociate_escrow_market_price` (`20261114000001:208`) dispara **antes** que `trg_enforce_escrow_state_machine` (`20261123000001:351`). Si se intenta una transición inválida hacia `completed`, la excepción del segundo trigger revierte atómicamente la transacción (sin corromper datos), pero es mejor práctica validar antes de ejecutar el trigger estadístico. Además, si una cuenta participante se elimina antes de completar un acuerdo (`ON DELETE SET NULL`), `digest(NULL || salt, 'sha256')` devuelve `NULL`, haciendo que la RPC agrupe distintos usuarios borrados bajo `__unhashed_producer__` (preserva anonimato, reduce ligeramente el conteo $k$).

---

### 3.4 Hallazgos Bajos

#### `H-11` — Detalles menores en `/admin`, `/profile`, `Strict-Transport-Security` y `LIKE` en Storage
1. **`src/app/admin/page.tsx:24-33`:** Las consultas de administración no tienen `.limit(...)` y descartan `error` (si falla la consulta DB muestra "No hay usuarios/cosechas" en lugar de mensaje de error).
2. **`src/app/api/admin/users/[id]/route.ts:51` vs. SQL `delete_user_as_admin`:** La ruta API usa `supabaseAdmin.auth.admin.deleteUser(id)` (GoTrue Admin) mientras `20261123000001` endurece la RPC SQL `delete_user_as_admin`. Si existen FKs en `products`/`chats`/`messages` sin `ON DELETE CASCADE` en el esquema remoto o archivos en `storage.objects`, `deleteUser` devolverá `500` genérico; además un `target_user_id` inexistente también devuelve `500` en vez de `404`.
3. **`src/app/profile/page.tsx:39`:** `profile.role === 'productor' ? 'Productor' : 'Comprador'` etiqueta visualmente al `admin` como `"Comprador"` (preexistente; no rompe guardado ni altera rol en BD).
4. **`next.config.ts:34-37`:** `Strict-Transport-Security` se emite también fuera de producción (`isProd` solo condiciona `'unsafe-eval'` y `upgrade-insecure-requests`).
5. **`20261123000001:480-481`:** `name LIKE 'cosechas/' || auth.uid()::text || '_%'` usa `_` sin escapar (`ESCAPE '\'`), por lo que `_` actúa como comodín de 1 carácter después del UUID de 36 caracteres (impacto despreciable al seguir exigiendo coincidencia exacta del UUID).

---

## 4. VERIFICACIÓN PUNTO POR PUNTO DE SQL/RLS Y AUTENTICACIÓN

### 4.1 Lista de Chequeo SQL/RLS (Puntos 1 al 10 de Sección 2)
| Criterio Auditado | Resultado | Estado de Certeza |
|---|---|---|
| 1. Eliminación de políticas anteriores (sin `OR` residual) | **Cumple en `public.*`** (`DROP` explícito + bucle dinámico `pg_policies` en `20261123000001`); **NO cumple en `storage.objects`** (`H-02`). | Inferido estáticamente (`storage` requiere revisión remota). |
| 2. Bloqueo `anon` en `profiles` y `purchase_orders` | **Cumple en diseño local** (`REVOKE ALL FROM anon`, `TO authenticated`). En remoto sigue abierto (`11/11` y `2/2`) hasta desplegar. | Local: estático / Remoto: confirmado **expuesto**. |
| 3. Imposibilidad de mutar `profiles.role` | **Cumple** (política `UPDATE` `role = current_user_role()` + trigger `BEFORE UPDATE` con `ERRCODE 42501` + eliminación en `Sidebar.tsx`). | Código: demostrado / SQL: estático. |
| 4. Comprador no modifica órdenes ajenas | **Cumple** (`purchase_orders_update_owner_only` y `delete_owner_only` exigen `auth.uid() = client_id`; trigger asigna `NEW.client_id := auth.uid()`). | Estático SQL. |
| 5. Productor no altera órdenes fuera de permisos | **Cumple** (productor solo tiene `SELECT`; `INSERT` exige `current_user_role() = 'cliente'`). | Estático SQL. |
| 6. Escrow: auto-negociación, estados y `UPDATE` directo | **Cumple** (`buyer_id <> producer_id`, `status = 'pending'`, `REVOKE UPDATE/DELETE`, `trg_enforce_escrow_state_machine`, RPC `transition_escrow_status` impide falsificar `funds_held`). | Estático SQL (`transition_escrow_status` sin UI aún). |
| 7. `SECURITY DEFINER`, `search_path` y RPCs | **Cumple** (`SET search_path = public, pg_temp` en `current_user_role`, `prevent_profile_role_mutation`, `enforce_purchase_order_owner`, `enforce_escrow_state_machine`, `transition_escrow_status`, y `public, auth, pg_temp` en `delete_user_as_admin`; `REVOKE ALL FROM PUBLIC`). | Estático SQL. *(Nota: faltan inspeccionar `delete_own_account` y privilegios de RPCs heredadas en remoto).* |
| 8. Storage: propietario, ruta, MIME y tamaño | **Parcial (`H-02`)** — límites `5 MB` y MIME en `storage.buckets` + prefijo UUID en `storage.objects`, pero sin purga de políticas Studio preexistentes en `storage.objects`. | Estático SQL. |
| 9. Ejecutabilidad en base limpia vs. existente | **NO cumple en base limpia (`H-01`)** — faltan migraciones `CREATE` de las 6 tablas base y buckets; y `20261123000001` depende de `20261114000001` (no es autónoma si `escrow_transactions` no existe). | **Demostrado por inspección completa de `supabase/migrations/`**. |
| 10. Rollback seguro sin destruir datos ni romper BD | **Parcial (`H-03`)** — no destruye filas, pero deja tablas críticas sin políticas (`deny-all`). | Estático SQL. |

### 4.2 Verificación de Autenticación y Panel Administrativo (Sección 3)
| Aspecto Evaluado | Resultado Real |
|---|---|
| Validación real del JWT contra Supabase | **Aprobado:** `serverAuth.ts:76` llama `anonClient.auth.getUser(accessToken)` y no decodifica JWT manualmente ni confía en firma local sin verificación GoTrue. |
| Imposibilidad de falsificar rol desde cliente | **Aprobado:** `POST /api/auth/session` ignora cualquier campo `role` del body y `verifyUserFromAccessToken` lee `role` directamente de `public.profiles` usando `service_role`. |
| Cookies `HttpOnly`, `SameSite`, `Secure` | **Aprobado con observación (`H-04`, `H-07`):** `httpOnly: true`, `sameSite: 'lax'`, `secure: NODE_ENV === 'production'`. Falta mecanismo de refresh previo a carga SSR y verificación `Origin`. |
| Sesiones expiradas o revocadas | **Aprobado:** `getUser(token)` rechaza JWT expirados o sesiones revocadas en `signOut()`. |
| Autorización independiente en cada endpoint | **Aprobado:** `proxy.ts`, `AdminPage` y ambos handlers `/api/admin/users/[id]` y `/api/admin/products/[id]` llaman independientemente a `verifyAdminFromAccessToken` / `verifyServerAdminSession`. |
| Protección IDOR y fuga en respuestas de error | **Aprobado:** Valida UUID estricto, impide auto-eliminación admin, redirige (`307`) o retorna `401`/`403` sin payload administrativo en usuarios no autorizados. |
| Errores de red / respuestas inesperadas | **Aprobado:** Falla cerrado (`fail-closed` con `401`/`403` o `redirect('/')`), aunque errores de Supabase en `AdminPage` muestran listas vacías silenciosas (`H-11`). |

---

## 5. REGRESIONES FUNCIONALES Y COMPATIBILIDAD REAL

| Flujo Analizado | Estado tras Fase 1 | Evidencia / Condición |
|---|---|---|
| **Login (`cliente`, `productor`, `admin`)** | **Sin regresión en flujo interactivo** | `login/page.tsx:73-96` sincroniza `/api/auth/session` y redirige según rol verificado (`/admin`, `/dashboard`, `/`). |
| **Logout (`Sidebar.tsx`)** | **Corregido (mejora)** | Elimina cookie HttpOnly (`DELETE /api/auth/session`) y cierra sesión GoTrue sin degradar `profiles.role`. |
| **Acceso directo por URL a `/admin` tras >1h** | **Regresión funcional menor (`H-04`)** | Redirige a `/login` si la cookie de 1 h expiró mientras la pestaña estuvo cerrada, aunque exista *refresh token* en `localStorage`. |
| **Registro de usuarios (`signUp`)** | **Sin regresión si Confirm Email = OFF; ROTO si Confirm Email = ON (`H-05`)** | `login/page.tsx:57` inserta en `profiles` desde cliente; `REVOKE anon` bloquea la inserción si `signUp` no entrega sesión inmediata. *(Pendiente verificar config Auth en remoto).* |
| **Edición de perfiles (`/profile`)** | **Sin regresión funcional** | `update({ full_name, avatar_url })` no toca `role` -> compatible con `profiles_update_own_without_role_change` y trigger. *(Bug visual preexistente: etiqueta a `admin` como `'Comprador'`).* |
| **Catálogo público (`/`) y Publicación de productos** | **Sin regresión en código** | `page.tsx:15-18` no consulta `profiles`; `MapRadar.tsx` conservó CDNs externos compatibles con `img-src` de `CSP`. |
| **Órdenes de compra (`/dashboard`)** | **Sin regresión esperada en BD hardened** | Compradores leen/crean/borran sus propias órdenes; productores leen órdenes y perfil (`full_name`, `avatar_url`) del comprador (`profiles_select_authenticated_scoped` cláusula d). **Falta validar en staging.** |
| **Chat en tiempo real (`ChatWidget.tsx`)** | **Sin regresión esperada** | `wss://*.supabase.co` permitido en `CSP` `connect-src`; participantes del chat leen sus perfiles mutuos (`profiles_select_authenticated_scoped` cláusula c). **Falta prueba navegador en vivo.** |
| **Avatares (`avatar.ts`)** | **Aprobado sin regresión** | SVG `data:image/svg+xml` permitido por `CSP` `img-src data:`; probado contra XSS/caracteres especiales (`63/63`). |
| **Panel administrativo (`/admin`)** | **Arquitectura corregida; pendiente prueba con usuario real en staging** | Server Component + `AdminDashboardClient` + `/api/admin/*`. Falla cerrado si falta `SUPABASE_SERVICE_ROLE_KEY`. |
| **Escrow (`EscrowAgreementModal.tsx`)** | **Sin regresión en formulario; roto en remoto actual (`PGRST205`)** | Oculto correctamente al productor; `INSERT` cumple `WITH CHECK`; sigue bloqueado en remoto porque `20261114000001`/`20261123000001` no están desplegadas y no existe UI de transición de estados. |

---

## 6. RESULTADO DE VERIFICACIONES REPETIDAS EN FASE 1.1 (`23-11-2026`)

| Verificación Ejecutada | Resultado Real Observado | Alcance y Honestidad Metodológica |
|---|---|---|
| `npm test` (`Vitest 4.1.12`) | **APROBADO: 7/7 archivos, 63/63 pruebas (`866 ms`)** | `37` unitarias/análisis estático + `26` integración con mocks. No prueba PostgreSQL/RLS/Auth real. |
| `npm run lint` (`ESLint 9.39.5`) | **APROBADO: 0 errores (`exit 0`)** | Cobertura completa de archivos `.ts`/`.tsx`. |
| `npx tsc --noEmit` | **APROBADO: 0 errores (`exit 0`)** | Verificación estricta de tipos TypeScript `5.9.3`. |
| `npm run build` (`Next.js 16.3.0` Turbopack) | **APROBADO (`1,3 s` compilación + `3,6 s` TS + `1,5 s` páginas)** | Genera `/_middleware` (Node.js Proxy en `/admin/:path*`, `/api/admin/:path*`), `/admin` dinámico y cabeceras `CSP`/`HSTS` en `.next/routes-manifest.json`. |
| Inspección herramientas locales (`supabase`, `docker`, `psql`) | **NO DISPONIBLES localmente** | No existe instancia local PostgreSQL/Docker en la máquina; valida por qué las pruebas BD reales están pendientes en staging. |

---

## 7. CONSOLIDADO DE ESTADO POR HALLAZGO Y RIESGOS QUE REQUIEREN STAGING

| ID | Hallazgo | Severidad | Estado Post-Auditoría | Requiere Staging / SQL Real |
|---|---|---|---|---|
| **H-01** | Migraciones no ejecutables desde base limpia / dependencia estricta entre `20261114000001` y `20261123000001` | **Crítico** | **Pendiente** | **Sí** (crear migración base + probar orden completo) |
| **H-02** | Políticas heredadas en `storage.objects` no purgadas por Studio/legacy | **Alto** | **Pendiente** | **Sí** (inspeccionar `pg_policies` de `storage.objects` + permisos `supabase_storage_admin`) |
| **H-03** | Rollback de `20261123000001` deja tablas en modo *deny-all* sin políticas previas | **Alto** | **Pendiente** | **Sí** (ensayar rollback seguro con snapshot de respaldo) |
| **H-04** | Cookie `agromatch_access_token` expira sin auto-refresh previo a acceso directo SSR `/admin` | **Alto** | **Pendiente** | No (prueba navegador E2E en staging/Preview) |
| **H-05** | `signUp` en `/login` puede fallar al insertar en `profiles` si "Confirm email" está activo | **Alto (condicional)** | **Pendiente / No verificable** | **Sí** (verificar ajuste Auth + flujo registro real) |
| **H-06** | `CSP` con `'unsafe-inline'` en `script-src`/`style-src` + 4 CDNs externos en `img-src` | **Medio-Alto** | **Corregido localmente (parcial)** | Sí (verificar Leaflet + Realtime en navegador bajo `CSP`) |
| **H-07** | Falta validación `Origin` (Login CSRF en `/api/auth/session`) y *rate limiting* | **Medio** | **Pendiente** | No |
| **H-08** | Lectura de fila completa `profiles` (sin restricción por columna) y políticas remotas de `products`/`chats`/`messages` sin auditar | **Medio / No verificable** | **Pendiente / No verificable** | **Sí** (inspección `pg_policies` remota) |
| **H-09** | Pruebas actuales no ejecutan PostgreSQL/RLS ni navegador E2E real | **Medio** | **Pendiente** | **Sí** (ejecutar suite pgTAP/SQL + Playwright en staging) |
| **H-10** | Orden alfabético de triggers en `escrow_transactions` + `NULL` hash tras borrado de cuenta | **Medio-Bajo** | **Aprobado con observación** | **Sí** |
| **H-11** | Error silencioso/sin límite en `/admin`, `deleteUser` vs. FKs remotas, etiqueta `"Comprador"` en `/profile`, HSTS fuera de prod, `LIKE` sin `ESCAPE` | **Bajo** | **Pendiente** | Parcial (`deleteUser` en staging) |

---

## 8. RECOMENDACIÓN INMEDIATA ANTES DE CONTINUAR

Antes de iniciar cualquier nueva fase funcional o aplicar migraciones en producción:
1. Resolver **`H-01`, `H-02`, `H-03`** en SQL y **`H-04`, `H-05`, `H-07`** en backend/auth en una **Fase 1.2 de remediación acotada**; e
2. Implementar y validar en un **proyecto Supabase Staging aislado** la secuencia completa de migraciones junto con inspección real de `pg_policies`, `storage.objects`, `auth.signUp`, Chat Realtime y Leaflet bajo la `CSP`.
