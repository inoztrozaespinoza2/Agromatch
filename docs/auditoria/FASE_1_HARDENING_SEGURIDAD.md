# AGROMATCH — INFORME DE FASE 1: HARDENING DE SEGURIDAD E INTEGRIDAD TRANSACCIONAL

**Fecha de ejecución:** 23 de noviembre de 2026  
**Rama Git:** `hardening/sync-market` (base commit `eab61a3`, sin cambios destructivos ni modificación de historial)  
**Alcance estricto:** Saneamiento técnico local (`src/`, `next.config.ts`, `supabase/migrations/`). **Ninguna migración ni escritura SQL fue ejecutada contra Supabase remoto ni producción.**

---

## 1. ESTADO INICIAL

Antes de iniciar la Fase 1 (según la auditoría integral del `23-11-2026` y verificación directa de `git status`):
- **Rama y trabajo previo preservado:** `hardening/sync-market` con cambios previos no confirmados en `MarketPanel.tsx`, `PricePanel.tsx`, `priceCalculations.ts`, `priceCalculations.test.ts`, `CollaborativePriceBoard.tsx`, `collaborativePriceService.ts`, `/api/market-prices/collaborative`, `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`, `docs/` e `investigacion-economica/`. Todo el trabajo previo fue conservado intacto.
- **Línea base QA inicial:** Vitest `49/49` (5 archivos), ESLint `0` errores, `0` pruebas de autorización servidor `/admin` ni validación estática/política de RLS/Storage.
- **Riesgos críticos abiertos:** Exposición anónima comprobada en vivo de `profiles` (`11/11`) y `purchase_orders` (`2/2`), degradación de rol admin desde `Sidebar.tsx:41-46`, `/admin` autorizado únicamente en navegador, defecto de nombres en `DROP POLICY` de `20261114000001` respecto a `20261022000000`, conflicto `ON DELETE RESTRICT` vs. `delete_own_account`, Storage sin límites MIME/tamaño en servidor, fuga de `full_name` a `api.dicebear.com`, texto de custodia engañosa en `EscrowAgreementModal.tsx` y ausencia de `CSP`/`HSTS`.

---

## 2. VULNERABILIDADES IDENTIFICADAS Y TABLA DE TRAZABILIDAD

| Vulnerabilidad | Estado inicial | Corrección local | Prueba | Estado remoto |
|---|---|---|---|---|
| **P0-1a: Exposición anónima de `public.profiles` (`11/11` filas PII/roles)** | Activa en vivo (`HTTP 206` con clave `anon`) | **CORREGIDO LOCALMENTE** (`20261123000001`: limpieza dinámica `pg_policies`, `REVOKE ALL FROM anon`, `SELECT` acotado a `authenticated` propio/contraparte) | `securityHardening.test.ts` #1 (unitaria/estática SQL) | **PENDIENTE** *(migración no ejecutada en remoto)* |
| **P0-1b: Exposición anónima de `public.purchase_orders` (`2/2` filas)** | Activa en vivo (`HTTP 206` con clave `anon`) | **CORREGIDO LOCALMENTE** (`20261123000001`: `REVOKE ALL FROM anon`, `SELECT` solo dueño o `productor`, `UPDATE`/`DELETE` solo dueño + trigger `enforce_purchase_order_owner`) | `securityHardening.test.ts` #2 y #7 | **PENDIENTE** *(migración no ejecutada en remoto)* |
| **P0-2a: Degradación de `profiles.role` en logout (`Sidebar.tsx`)** | Activa en código (`Sidebar.tsx:41-46`) | **CORREGIDO LOCALMENTE** (eliminado `profiles.update({ role: 'cliente' })`; logout solo invoca `DELETE /api/auth/session` + `auth.signOut()`) | `securityHardening.test.ts` #3 y #6 + `adminAuth.test.ts` #6 | **PENDIENTE** *(requiere despliegue app)* |
| **P0-2b: Riesgo de auto-escalación en `profiles.role` (`INSERT`/`UPDATE`)** | Condicionado a RLS remota | **CORREGIDO LOCALMENTE** (`20261123000001`: `INSERT` solo `cliente`/`productor`, `UPDATE` exige `role = current_user_role()` + trigger `trg_prevent_profile_role_mutation` error `42501`) | `securityHardening.test.ts` #3 | **PENDIENTE** *(migración no ejecutada en remoto)* |
| **P0-3: `/admin` autorizado únicamente en navegador (sin servidor)** | Activa en código (`admin/page.tsx` client-only, sin `proxy.ts`) | **CORREGIDO LOCALMENTE** (`src/proxy.ts` Next.js 16 + `src/lib/serverAuth.ts` + `src/app/admin/page.tsx` Server Component + endpoints protegidos `DELETE /api/admin/users/[id]` y `/products/[id]` + cookie `HttpOnly` en `/api/auth/session` + hardening `delete_user_as_admin` en SQL) | `adminAuth.test.ts` #4a, #4b, #5, #6 (integración con mocks) | **PENDIENTE** *(requiere despliegue app + migración SQL)* |
| **P0-4a: Desajuste de nombres `DROP POLICY` en `20261114000001` (bypass `OR` en `market_prices_anonymized` y `escrow_transactions`)** | Bug P0 en migración local `20261114000001:92-113` | **CORREGIDO LOCALMENTE** (nombres exactos corregidos en `20261114000001` + limpieza dinámica total por `pg_policies` y `REVOKE` en `20261123000001`) | `securityHardening.test.ts` #8 y #9 (verifica paridad exacta contra `20261022000000`) | **PENDIENTE** *(ninguna migración Escrow/Privacidad existe aún en remoto)* |
| **P0-4b: Ausencia de máquina de estados Escrow, auto-negociación y conflicto `ON DELETE RESTRICT` vs. `delete_own_account`** | Brecha de diseño en migraciones locales + UI `ChatWidget`/`EscrowAgreementModal` | **CORREGIDO LOCALMENTE** (trigger `trg_enforce_escrow_state_machine`, RPC `transition_escrow_status`, `REVOKE UPDATE/DELETE`, `buyer_id <> producer_id`, `ON DELETE SET NULL`, botón oculto a productores y copy honesto sin falsa custodia) | `securityHardening.test.ts` #8 | **PENDIENTE** *(migración no ejecutada en remoto)* |
| **P1-1: Storage sin límites de tamaño (`null`) ni tipos MIME (`null`) en servidor** | Confirmado en vivo (`GET /storage/v1/bucket`) | **CORREGIDO LOCALMENTE** (`20261123000001`: `file_size_limit = 5242880`, `allowed_mime_types = ['image/jpeg','image/png','image/webp']`, RLS `storage.objects` por prefijo `auth.uid()` y ownership) | `securityHardening.test.ts` #10 + `imageUpload.test.ts` | **PENDIENTE** *(migración no ejecutada en remoto)* |
| **P1-2: Fuga de PII (`full_name`) hacia `api.dicebear.com`** | Activa en 5 componentes de `src/` | **CORREGIDO LOCALMENTE** (nuevo `src/lib/avatar.ts` SVG offline; `0` referencias a `dicebear.com` en `src/` y bloqueado en CSP) | `securityHardening.test.ts` (escaneo de todo `src/` + test XSS SVG) | **PENDIENTE** *(requiere despliegue app)* |
| **P1-3: Ausencia de `CSP` y `HSTS` en `next.config.ts`** | Sin `CSP` ni `HSTS` | **CORREGIDO LOCALMENTE** (`next.config.ts` con `CSP` calibrada, `HSTS`, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`) | `securityHardening.test.ts` (validación directa de `nextConfig.headers()`) | **PENDIENTE** *(requiere despliegue app)* |

---

## 3. ARCHIVOS MODIFICADOS Y CREADOS

### Archivos nuevos creados
- `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql` — Migración correctiva integral y reversible (RLS `profiles`/`purchase_orders`/`escrow_transactions`/`market_prices_anonymized`, triggers de rol y máquina de estados, RPC `transition_escrow_status`, hardening `delete_user_as_admin` y Storage).
- `src/lib/serverAuth.ts` — Verificación de JWT contra GoTrue en servidor, resolución autoritativa de rol desde BD y gestión de cookie `HttpOnly` (`agromatch_access_token`).
- `src/lib/avatar.ts` — Generador local de avatares SVG con iniciales sin transmisión de PII a terceros.
- `src/proxy.ts` — Proxy nativo de Next.js 16 (reemplaza `middleware.ts` deprecado) protegiendo `/admin/:path*` y `/api/admin/:path*` en servidor.
- `src/app/api/auth/session/route.ts` — Sincronización (`POST`) y revocación (`DELETE`) de cookie `HttpOnly` verificada en servidor, sin mutar roles.
- `src/app/api/admin/users/[id]/route.ts` — Endpoint servidor `DELETE` protegido por verificación admin + UUID + prevención de auto-eliminación.
- `src/app/api/admin/products/[id]/route.ts` — Endpoint servidor `DELETE` protegido por verificación admin + UUID.
- `src/components/AdminDashboardClient.tsx` — Vista interactiva cliente aislada del panel administrativo (consume solo endpoints `/api/admin/*`).
- `src/lib/securityHardening.test.ts` — 10 pruebas unitarias/estáticas de seguridad SQL/RLS, Storage, avatares y cabeceras HTTP.
- `src/app/api/admin/adminAuth.test.ts` — 4 pruebas de integración de `proxy.ts`, `serverAuth.ts`, `/api/auth/session` y `/api/admin/*`.

### Archivos existentes modificados (sin instalar dependencias nuevas)
- `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql` — Corregidos nombres exactos de `DROP POLICY` heredados de `20261022000000`, agregado `REVOKE` explícito, reconciliado `CHECK` de `status` (`in_transit`) y cambiado `ON DELETE RESTRICT` a `ON DELETE SET NULL`.
- `src/app/admin/page.tsx` — Convertido de Client Component a **Server Component protegido** que valida sesión y rol en servidor antes de consultar o renderizar datos.
- `src/components/Sidebar.tsx` — Eliminado `profiles.update({ role: 'cliente' })`, sincronizada cookie `HttpOnly` en sesión/logout y sustituido `api.dicebear.com` por `getLocalInitialsAvatar`.
- `src/app/login/page.tsx` — Sincronización de cookie `HttpOnly` verificada (`POST /api/auth/session`) antes de rutear por rol (`/admin`, `/dashboard`, `/`).
- `src/app/profile/page.tsx` — Eliminado `api.dicebear.com` (usa `getLocalInitialsAvatar`).
- `src/app/dashboard/page.tsx` — Eliminadas las 3 referencias a `api.dicebear.com` (usa `getLocalInitialsAvatar`).
- `src/components/ChatWidget.tsx` — Eliminado `api.dicebear.com` y restringido el botón de acuerdo comercial únicamente al comprador autenticado (`userId === buyerId && buyerId !== producerId`).
- `src/components/EscrowAgreementModal.tsx` — Validación `buyerId !== producerId` y corrección de textos para eliminar falsa promesa de retención/custodia financiera (Ley N.° 19.496).
- `next.config.ts` — Implementación de `Content-Security-Policy` y `Strict-Transport-Security` junto a las cabeceras existentes.

---

## 4. REVISIÓN DE MIGRACIONES ESCROW Y PRIVACIDAD (RECONSTRUCCIÓN DE POLÍTICAS)

Al ejecutar `20261022000000` -> `20261114000001` -> `20261123000001` en cualquier orden válido:
1. **Políticas residuales eliminadas:**
   - En `market_prices_anonymized`: `"Lectura publica de precios anonimizados de mercado"` (`USING (true)` de `20261022000000:142`) y `"Lectura publica de precios anonimizados"` son eliminadas explícitamente en `20261114000001` y barridas dinámicamente en `20261123000001`. Sobrevive **únicamente** `"market_prices_anonymized_deny_direct_select"` (`USING (false)`) + `REVOKE ALL` para `PUBLIC, anon, authenticated`.
   - En `escrow_transactions`: las 3 políticas heredadas de `20261022000000` (incluyendo `"Los participantes pueden actualizar el estado de su escrow"` y el `INSERT` sin `buyer_id <> producer_id`) son eliminadas explícitamente y barridas dinámicamente. Sobreviven **únicamente** `escrow_select_participants_only` (`SELECT`) y `escrow_insert_buyer_no_self_deal` (`INSERT` estricto `status='pending'`, `buyer_id <> producer_id`), con `REVOKE UPDATE, DELETE` para `authenticated`.
2. **Máquina de estados y control por actor:** `trg_enforce_escrow_state_machine` bloquea transiciones ilegales y congela `completed`/`cancelled`; `transition_escrow_status` impide que comprador o productor marquen `funds_held` (reservado a `service_role`/webhook PSP).
3. **Eliminación de cuentas (`delete_own_account`):** `buyer_id`/`producer_id` pasan a `ON DELETE SET NULL`, evitando bloqueos por clave foránea al ejercer derecho de supresión (Ley N.° 21.719) mientras las nuevas operaciones exigen `NOT NULL` y `buyer_id <> producer_id`.

---

## 5. DECISIONES DE ARQUITECTURA Y EXCEPCIONES CSP

- **Zero dependencias adicionales:** Se utilizó `src/proxy.ts` (convención nativa de Next.js 16.3.0 documentada en `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`), Server Components y Route Handlers nativos con cookie `HttpOnly` verificada contra GoTrue, evitando añadir paquetes externos.
- **Defensa en profundidad en `/admin`:** La autorización se valida **tres veces**: (1) en `src/proxy.ts` antes de alcanzar la ruta, (2) en `src/app/admin/page.tsx` y en cada Route Handler `/api/admin/*`, y (3) en PostgreSQL (`delete_user_as_admin`).
- **Excepciones CSP documentadas (`next.config.ts`):**
  - `'unsafe-inline'` en `script-src`/`style-src`: necesario para hidratación sin nonce dinámico por petición y estilos en línea de Leaflet y Recharts.
  - `'unsafe-eval'` en `script-src`: habilitado **exclusivamente en `NODE_ENV !== 'production'`**.
  - Orígenes de imagen explícitos: `data:` (avatares SVG locales), `blob:` (previsualización local `URL.createObjectURL` en `/profile`), `https://*.supabase.co`, `https://*.tile.openstreetmap.org`, `https://unpkg.com`, `https://raw.githubusercontent.com`, `https://cdnjs.cloudflare.com`, `https://placehold.co`. **`api.dicebear.com` fue eliminado.**

---

## 6. PRUEBAS EJECUTADAS Y RESULTADOS (23-11-2026)

| Suite / Verificación | Categoría | Resultado | Detalle |
|---|---|---|---|
| `src/lib/imageUpload.test.ts` (3) | Unitaria | **3/3 OK** | Validación MIME/tamaño cliente |
| `src/lib/validations.test.ts` (11) | Unitaria | **11/11 OK** | Reglas de órdenes, productos, roles y chat |
| `src/lib/priceCalculations.test.ts` (13) | Unitaria | **13/13 OK** | Motor $k$-anonimato ($k \ge 3$) y redondeo CLP 10 |
| `src/lib/securityHardening.test.ts` (10) | Unitaria + Análisis estático SQL/Código | **10/10 OK** | Cubre escenarios obligatorios #1, #2, #3, #6, #7, #8, #9, #10 + cero DiceBear + CSP/HSTS |
| `src/app/api/market-prices/collaborative/route.test.ts` (3) | Integración (mocks) | **3/3 OK** | Solo RPCs agregadas, manejo `PGRST202` |
| `src/app/api/sync-market/route.test.ts` (19) | Integración (mocks) | **19/19 OK** | `CRON_SECRET`, `timingSafeEqual`, *fail-closed*, normalización |
| `src/app/api/admin/adminAuth.test.ts` (4) | Integración (mocks) | **4/4 OK** | Cubre escenarios #4, #5, #6 (`proxy.ts`, `serverAuth`, `/api/auth/session`, `/api/admin/*`) |
| **Total Vitest (`npm test`)** | Unitarias (37) + Integración mocks (26) | **63/63 OK** (`7/7` archivos, `907 ms`) | Sin regresiones respecto a `49/49` |
| **ESLint (`npm run lint`)** | Análisis estático | **0 errores** | Código de salida `0` |
| **TypeScript (`npx tsc --noEmit`)** | Verificación de tipos | **0 errores** | Código de salida `0` |
| **Build de producción (`npm run build`)** | Compilación Next.js 16.3.0 (Turbopack) | **OK (`11,1 s`)** | `ƒ /admin`, `ƒ /api/admin/*`, `ƒ /api/auth/session` y `ƒ Proxy (Middleware)` compilados sin errores |
| **Pruebas de seguridad real en PostgreSQL (pgTAP / staging)** | Seguridad BD real | **0 ejecutadas (PENDIENTE)** | Requiere instancia PostgreSQL/Supabase staging aislada (prohibido tocar producción) |

---

## 7. RIESGOS RESIDUALES

1. **Producción/remoto sigue sin parchear hasta autorización de despliegue:** Las exposiciones anónimas comprobadas en `profiles` (`11/11`) y `purchase_orders` (`2/2`) y la falta de límites en Storage permanecen activas en Supabase remoto hasta aplicar las migraciones.
2. **CSP con `'unsafe-inline'`:** Mientras existan estilos inline de Leaflet/Recharts y rutas sin nonce por petición, la mitigación XSS vía CSP es parcial (no estricta con nonce).
3. **Íconos de Leaflet en CDNs externos (`unpkg`, `githubusercontent`, `cdnjs`) y teselas comunitarias OSM:** Siguen pendientes de internalización a `public/` / proveedor comercial en fase posterior (no modificado en Fase 1 para no alterar mapa).
4. **Sesión JWT cliente aún almacenada en `localStorage` por `supabase-js`:** El cliente navegador continúa usando `supabaseClient.ts` para flujos existentes (`dashboard`, `chat`, `profile`), mientras que `/admin` y `/api/admin/*` verifican ahora la cookie `HttpOnly` en servidor.

---

## 8. DEPENDENCIAS PARA DESPLIEGUE FUTURO Y DIFERENCIAS LOCAL VS. REMOTO

| Dimensión | Estado Local (post Fase 1) | Estado Remoto Real (`23-11-2026`) | Acción Previa al Despliegue |
|---|---|---|---|
| **Migraciones SQL** | 3 migraciones coherentes (`20261022000000`, `20261114000001` corregida, `20261123000001` nueva) | `0/3` aplicadas (`escrow_transactions` y `market_prices_anonymized` devuelven `404 PGRST205`) | Probar secuencia completa en proyecto Supabase staging aislado antes de producción |
| **RLS `profiles` y `purchase_orders`** | `REVOKE anon` + políticas estrictas + triggers anti-escalación/ownership | Expuestas a `anon` (`11/11` y `2/2`) | Aplicar `20261123000001` y re-ejecutar sondeo `GET` anónimo (debe retornar `0`/`401`) |
| **Storage buckets** | `5 MB` + `image/jpeg,png,webp` + RLS por prefijo `auth.uid()` | `file_size_limit: null`, `allowed_mime_types: null` | Aplicar `20261123000001` y probar carga rechazada de `.svg`/`.html` |
| **Aplicación Next.js (`/admin`, `proxy.ts`, CSP, avatares)** | Implementado, probado (`63/63`) y compilado | Versión previa sin `proxy.ts`, con `Sidebar` downgrade y DiceBear | Desplegar en Vercel Preview tras verificar `SUPABASE_SERVICE_ROLE_KEY` en variables de servidor |

---

## 9. CRITERIOS PENDIENTES DE VALIDACIÓN

- [ ] Aplicación y prueba real de las 3 migraciones SQL en una instancia PostgreSQL/Supabase **staging aislada** (pruebas pgTAP reales de no-lectura `anon`, no-escalación `role`, no-edición de órdenes por productores, máquina de estados Escrow y rechazo MIME en Storage).
- [ ] Prueba manual en navegador tras despliegue en Preview verificando que el mapa Leaflet, Supabase Realtime (`ChatWidget`), carga de fotos (`/dashboard`, `/profile`) y login/admin (`/login` -> `/admin`) operan sin bloqueos de la nueva `CSP`.
- [ ] Aprobación explícita del autor antes de aplicar migraciones o desplegar en producción.
