# AGROMATCH — FASE 1.3: PREPARACIÓN DE STAGING Y RECONCILIACIÓN DE MIGRACIONES

**Fecha de diagnóstico:** 23 de noviembre de 2026  
**Rama Git y base:** `hardening/sync-market` (commit base `eab61a3`, cambios locales preservados de Pizarra Colaborativa + Fases 1, 1.1 y 1.2)  
**Modo de ejecución:** **Exclusivamente diagnóstico y preparación.** Cero modificaciones de código o migraciones SQL, cero creación de proyectos, cero ejecución de migraciones y cero escrituras contra Supabase remoto.

---

## 1. ESTADO DE PRESERVACIÓN Y HERRAMIENTAS LOCALES

### 1.1 Estado Git verificado
- **Rama activa:** `hardening/sync-market` (sin cambios al historial ni operaciones destructivas).
- **Trabajo preservado:** 14 archivos modificados con seguimiento + directorios/archivos sin confirmar (`docs/`, `investigacion-economica/`, `public/`, `src/app/api/admin/`, `src/app/api/auth/`, `src/app/api/market-prices/`, `src/components/AdminDashboardClient.tsx`, `src/components/CollaborativePriceBoard.tsx`, `src/lib/`, `src/proxy.ts`, `supabase/migrations/`, `supabase/tests/`, `tests/`).
- **Configuración local:** existe `.env.local` con únicamente 4 nombres de variables configuradas (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ODEPA_RESOURCE_ID`); no contiene variables de un entorno Staging separado ni se inspeccionó/expuso ningún valor secreto.

### 1.2 Estado de herramientas y artefactos Supabase locales

| Componente / Herramienta | Estado real observado | Impacto en Staging |
|---|---|---|
| `node` / `npm` / `npx` | **Disponibles** (`Node v20.20.2`) | Permite compilar Next.js, ejecutar Vitest y el runner E2E HTTP Node (`--base-url`). |
| `supabase` (Supabase CLI) | **NO DISPONIBLE (`NOT FOUND`)** | Impide enlazar proyecto Staging, correr `supabase db push`, `supabase migration list` o `supabase test db`. |
| `docker` / `docker-compose` | **NO DISPONIBLE (`NOT FOUND`)** | Impide levantar el stack PostgreSQL/GoTrue/Storage/Realtime local de Supabase (`supabase start`). |
| `psql` / `pg_dump` | **NO DISPONIBLE (`NOT FOUND`)** | Impide inspección directa CLI, captura DDL read-only y backups lógicos desde esta máquina. |
| `pg_prove` / pgTAP local | **NO DISPONIBLE (`NOT FOUND`)** | Impide ejecutar `supabase/tests/01_rls_escrow_storage_security.sql` localmente. |
| `playwright` | **NO DISPONIBLE (`NOT FOUND`)** | Impide ejecutar `tests/e2e/browser-e2e.playwright.mjs` en Chromium real desde esta máquina. |
| `supabase/config.toml` / `.supabase/` | **AUSENTES (`False`)** | No existe configuración inicializada de Supabase CLI ni proyecto Staging enlazado en el repositorio. |

---

## 2. DIAGNÓSTICO DE MIGRACIONES Y RECONCILIACIÓN DE HISTORIAL

### 2.1 Inventario cronológico y dependencias reales

| Orden | Archivo de migración | Origen | Objetos que crea / modifica | Precondiciones asumidas | Idempotencia si se reejecuta en SQL plano |
|---|---|---|---|---|---|
| **1** | `20260827000000_foundational_core_schema.sql` | Fase 1.2 (retroactiva) | `CREATE TABLE IF NOT EXISTS` para `profiles`, `products`, `purchase_orders`, `chats`, `messages`, `official_market_prices`; buckets `product-images`, `avatars`; `delete_own_account()` | Esquema `auth.users` existente; opcional `storage.buckets` | **Idempotente** (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`, chequeo `pg_proc`). **Advertencia:** omite `ALTER PUBLICATION supabase_realtime ADD TABLE public.messages`. |
| **2** | `20261022000000_market_prices_anonymized_and_escrow.sql` | Commit `5491765` | `escrow_transactions` (`ON DELETE CASCADE`), `market_prices_anonymized`, `disassociate_escrow_to_market_price()`, trigger `AFTER UPDATE`, 4 políticas RLS permisivas iniciales, `GRANT SELECT` a `anon` | Requiere `public.products(id)` y `auth.users(id)` | **NO IDEMPOTENTE.** Carece de `BEGIN/COMMIT` y ejecuta `CREATE POLICY` sin `DROP POLICY IF EXISTS` previo (`42710` al reejecutar). |
| **3** | `20261114000001_collaborative_price_board_privacy.sql` | Fase B (sin commit) | `pgcrypto`, refuerza/crea `escrow_transactions` (`ON DELETE SET NULL`, `commune`, `disassociated_at`, `in_transit`) y `market_prices_anonymized`, elimina políticas previas de `20261022000000`, reemplaza disociación (`BEFORE UPDATE`), RPCs `get_collaborative_market_metrics` y `get_collaborative_price_history` | Requiere `public.products(id)` y `auth.users(id)`; espera `pgcrypto` en `public` | **Parcialmente idempotente**, pero ver riesgo crítico `search_path` / `pgcrypto` (`R-01`) y FKs si `escrow_transactions` ya existía de `20261022000000`. |
| **4** | `20261123000001_security_hardening_rls_escrow_storage.sql` | Fases 1 + 1.2 (sin commit) | Preflight `55000`; `current_user_role()`; `pg_policies` purge en 8 tablas `public.*`; ACL por columna en `profiles`; triggers `trg_auth_user_create_profile` (`auth.users`), `prevent_profile_role_mutation`, `enforce_purchase_order_owner`, `enforce_product_owner`, `enforce_message_sender`, `trg_10_enforce_escrow_state_machine`, `trg_20_disassociate_escrow_market_price`; `transition_escrow_status`; `delete_user_as_admin`; Storage `buckets` + políticas `PERMISSIVE` y `AS RESTRICTIVE` | Requiere **todas** las 8 tablas + `disassociate_escrow_to_market_price()`, privilegios en `auth.users` (`supabase_auth_admin`) y `storage.objects` (`supabase_storage_admin`) | **Idempotente** vía `DROP POLICY IF EXISTS`, bucles `pg_policies`, `CREATE OR REPLACE` y `ON CONFLICT DO UPDATE` — **bajo un único `BEGIN...COMMIT` indivisible**. |

### 2.2 Duplicaciones detectadas entre migraciones
1. **Tablas `escrow_transactions` y `market_prices_anonymized`:** Creadas en `20261022000000` y repetidas con `CREATE TABLE IF NOT EXISTS` + `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` en `20261114000001`. En `20261022000000`, `buyer_id` y `producer_id` tienen `ON DELETE CASCADE NOT NULL`; si `20261022000000` corre primero y luego `20261114000001`, el `CREATE TABLE IF NOT EXISTS` de `20261114000001` no reemplaza las FKs antiguas, por lo que es `20261123000001:515-527` quien efectivamente altera `DROP NOT NULL` y `ON DELETE SET NULL`.
2. **Función `disassociate_escrow_to_market_price()` y su trigger:** Definida en `20261022000000` (`AFTER UPDATE`), reescrita en `20261114000001` (`BEFORE UPDATE` con `trg_disassociate_escrow_market_price`) y reescrita nuevamente en `20261123000001` (`trg_20_disassociate_escrow_market_price`).
3. **Buckets `product-images` y `avatars`:** Insertados sin límites en `20260827000000` (`ON CONFLICT DO NOTHING`) y endurecidos en `20261123000001` (`ON CONFLICT DO UPDATE` con `5242880` y MIME).
4. **Políticas RLS heredadas de `20261022000000`:** Eliminadas nominalmente en `20261114000001` y barridas por completo con SQL dinámico (`pg_policies`) en `20261123000001`.

### 2.3 Respuestas a los 5 puntos críticos de diagnóstico

1. **¿La migración fundacional `20260827000000` representa fielmente el esquema usado por la aplicación?**
   - **Coincidencia de tablas y columnas (`src/`):** Cubre el 100% de las columnas, tipos, joins PostgREST (`products_producer_id_fkey`, `purchase_orders_client_id_fkey`, `chats_producer_id_fkey`, `chats_client_id_fkey`) y clave `upsert` ODEPA (`source, product_name, variety, quality, market, record_date`) consultados en `src/`. Omite correctamente columnas no implementadas de Fase B (`delivery_*`, `business_matches`, `retrieved_at`) y la tabla legacy vacía `transactions`.
   - **Brechas detectadas para una base Staging limpia:**
     1. Falta `ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;` (o inclusión equivalente), indispensable para que `ChatWidget.tsx:167-179` (`postgres_changes`) reciba mensajes en tiempo real en un proyecto Staging recién creado.
     2. En `official_market_prices`, la restricción `UNIQUE (source, product_name, variety, quality, market, record_date)` sin `NULLS NOT DISTINCT` permite filas duplicadas si ODEPA envía registros sin `variety` o `quality` (`null` en `sync-market/route.ts:115-116`).
     3. Si en la base remota actual las FKs preexistentes de `products`, `purchase_orders`, `chats` o `messages` no tuvieran `ON DELETE CASCADE`, `20260827000000` no lo corrige por usar `CREATE TABLE IF NOT EXISTS` (correcto para no sobrescribir, pero exige verificación en remoto).

2. **¿El timestamp retroactivo `20260827000000` genera discrepancias en instalaciones existentes?**
   - **Sí.** Si una base destino ya tiene registrada `20261022000000` (o cualquier versión posterior) en `supabase_migrations.schema_migrations`, Supabase CLI (`supabase db push`) detecta una migración local con versión menor a la última aplicada y **aborta por defecto** exigiendo `--include-all` o reconciliación previa.
   - En la instancia remota actual de AgroMatch, auditorías previas mostraron que `escrow_transactions` y `market_prices_anonymized` devuelven `404 PGRST205` (`0` migraciones aplicadas de las posteriores), aunque podría existir o no registro en `supabase_migrations.schema_migrations`; debe verificarse mediante consulta de solo lectura antes de elegir camino.

3. **¿Cómo reconciliar una instalación limpia con otra existente?**
   - **Instalación limpia (Staging desde cero):** Ejecutar en orden estricto `20260827000000 -> 20261022000000 -> 20261114000001 -> 20261123000001` (previa corrección de los bloqueos SQL descritos en la Sección 3).
   - **Instalación existente (clon del esquema actual o Staging con historial parcial):** Inspeccionar primero `supabase_migrations.schema_migrations`, tablas existentes y FKs sin asumir ni marcar nada aplicado por suposición. Si las 6 tablas base ya existen sin registro en `schema_migrations` y no existe `20261022000000`, `20260827000000` es segura por usar `IF NOT EXISTS` / `ON CONFLICT DO NOTHING` y puede aplicarse explícitamente (`--include-all` o secuencia controlada) o registrarse mediante `supabase migration repair --status applied 20260827000000` **únicamente después** de verificar coincidencia exacta de esquema y FKs con un diff read-only.

4. **¿Hacen falta migraciones correctivas nuevas o una estrategia de baseline?**
   - **Sí hacen falta correcciones antes de ejecutar Staging:** no por falta de tablas, sino por **4 defectos reales de ejecución en Supabase administrado** detallados en la Sección 3 (`pgcrypto` en esquema `extensions`, acoplamiento transaccional con `auth.users` y `storage.objects`, ausencia de publicación Realtime en `messages` y compatibilidad de roles en la suite pgTAP).

5. **¿Cómo evitar ejecutar dos veces operaciones no idempotentes?**
   - No reejecutar `20261022000000` en SQL Editor fuera de `supabase_migrations.schema_migrations`.
   - En cualquier nueva migración correctiva (`forward-fix`), exigir `BEGIN; ... COMMIT;`, `IF NOT EXISTS`, `DROP POLICY IF EXISTS` y `DROP TRIGGER IF EXISTS` antes de crear objetos, y verificar primero `SELECT version FROM supabase_migrations.schema_migrations;`.

---

## 3. RIESGOS DE COMPATIBILIDAD Y HALLAZGOS CRÍTICOS EN SUPABASE ADMINISTRADO

Durante la inspección línea por línea de la Fase 1.3 se detectaron **riesgos técnicos bloqueantes** que ocurrirían al intentar aplicar las migraciones actuales sobre un entorno Supabase real (Staging o Producción):

### `R-01` (BLOQUEANTE): `pgcrypto` reside en esquema `extensions` y `digest(...)` fallará con `42883`
- **Evidencia:** `20261114000001:25` ejecuta `CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;`. En Supabase administrado, `pgcrypto` ya viene instalada por defecto en el esquema **`extensions`**, por lo que `CREATE EXTENSION IF NOT EXISTS` no la mueve a `public`.
- **Falla real:** tanto `20261114000001:150` como `20261123000001:654` declaran `SET search_path = public, pg_temp` en `disassociate_escrow_to_market_price()` e invocan `digest(...)` sin calificar. Al completar un acuerdo Escrow (`trg_20_disassociate_escrow_market_price`) o ejecutar la prueba pgTAP #20, PostgreSQL lanzará **`ERROR: 42883: function digest(text, unknown) does not exist`**.
- **Remediación requerida antes de Staging:** actualizar `SET search_path = public, extensions, pg_temp` (y resolver dinámicamente o calificar `extensions.digest` / asegurar `CREATE SCHEMA IF NOT EXISTS extensions`).

### `R-02` (BLOQUEANTE): Acoplamiento transaccional con privilegios de `auth.users` y `storage.objects` (`42501`)
- **Evidencia:** `20261123000001` ejecuta dentro de un único `BEGIN ... COMMIT`:
  - `CREATE TRIGGER trg_auth_user_create_profile ... ON auth.users` (línea 231, tabla propiedad de `supabase_auth_admin`).
  - `INSERT INTO storage.buckets ...` y `DROP/CREATE POLICY ... ON storage.objects` (líneas 848–1013, tabla propiedad de `supabase_storage_admin`).
- **Falla real:** si el rol conectado mediante `supabase db push` o pooler (`postgres`, sin superusuario completo en Cloud) carece de ownership sobre `storage.objects` o permiso `TRIGGER` sobre `auth.users`, PostgreSQL abortará con `ERROR: 42501: must be owner of table objects` / `users` y **revertirá toda la migración**, dejando sin aplicar los bloqueos críticos sobre `profiles`, `purchase_orders`, `chats`, `messages` y `escrow_transactions`.
- **Remediación requerida antes de Staging:** separar en Staging (o probar bajo rol `supabase_admin` / Dashboard SQL Editor vs CLI) si `supabase db push` soporta dichas sentencias, y desacoplar el hardening `public.*` de DDL sobre esquemas administrados (`auth`, `storage`) en migraciones independientes o documentar su ejecución privilegiada separada.

### `R-03` (ALTO): Falta publicación `supabase_realtime` en base limpia (`messages`)
- **Evidencia:** `ChatWidget.tsx:167-179` depende de `postgres_changes` sobre `public.messages`, pero `20260827000000_foundational_core_schema.sql` no incluye `public.messages` en la publicación `supabase_realtime`.
- **Impacto en Staging limpio:** el envío de mensajes persistirá en BD, pero la entrega en tiempo real entre pestañas comprador/productor fallará silenciosamente.

### `R-04` (MEDIO-ALTO): Riesgo de permisos sobre esquema `extensions` y `storage.objects` en `01_rls_escrow_storage_security.sql`
- **Evidencia:** `supabase/tests/01_rls_escrow_storage_security.sql` invoca `extensions.throws_ok(...)`, `extensions.lives_ok(...)`, `extensions.is(...)` **después** de ejecutar `SET LOCAL ROLE anon;` / `SET LOCAL ROLE authenticated;` (líneas 98–256), e intenta `INSERT INTO storage.objects (bucket_id, name, owner)` como `anon`/`authenticated`.
- **Riesgo:** en Supabase CLI / Staging, si `anon` no tiene `USAGE` en `extensions` o si `INSERT` como `authenticated` requiere columnas adicionales (`owner_id` u otras introducidas por Storage v2+), las pruebas pgTAP pueden fallar por privilegios de schema o `NOT NULL` distinto al error `42501` esperado. Asimismo, si en `01_rls_escrow_storage_security.sql` falta `CREATE SCHEMA IF NOT EXISTS extensions;` en Postgres estándar sin preconfiguración Supabase, fallará la línea 11.

### `R-05` (MEDIO): No idempotencia de `20261022000000` e inconsistencias posibles en esquema remoto heredado
- `20261022000000` falla con `42710` si se pega manualmente más de una vez.
- En el remoto heredado no se han verificado aún: presencia real de `public.transactions`, `ON DELETE CASCADE` efectivo en `products`/`purchase_orders`/`chats`/`messages`, código real de `public.delete_own_account()` ni definición real del índice `UNIQUE` en `official_market_prices` (`NULLS NOT DISTINCT` para ODEPA) y `chats (product_id, client_id)`.

---

## 4. ESTRATEGIA DE BASELINE Y RECONCILIACIÓN PROPUESTA

No modificar timestamps históricos ni registrar versiones en `supabase_migrations.schema_migrations` sin verificación previa. El procedimiento seguro sigue dos ramas según lo que devuelva la inspección read-only inicial:

1. **Escenario A — Base Staging Limpia (obligatorio como primera prueba de validación):**
   - Proyecto Staging nuevo y vacío (sin tablas en `public` ni historial en `schema_migrations`).
   - Aplicar primero los ajustes correctivos locales previos a Staging (`search_path` con `extensions` para `digest`, inclusión idempotente de `messages` en `supabase_realtime` y validación de permisos `storage`/`auth` en migración separada si CLI los rechaza).
   - Ejecutar la secuencia completa en orden: `20260827000000 -> 20261022000000 -> 20261114000001 -> 20261123000001` (+ `forward-fix` si corresponde).
   - Confirmar que los 4 archivos quedan registrados en `supabase_migrations.schema_migrations`.

2. **Escenario B — Staging con Clon de Esquema Anterior (simulación fiel de Producción actual):**
   - Crear un segundo esquema/proyecto Staging clonando **únicamente el DDL** del proyecto actual (datos 100% sintéticos, nunca datos reales de clientes).
   - Consultar `supabase_migrations.schema_migrations` antes de tocar nada.
   - Ejecutar `20260827000000` (`CREATE TABLE IF NOT EXISTS` verifica no duplicación) o aplicar baseline verificada:
     - Si `schema_migrations` está vacía (`0` filas): aplicar la secuencia ordenada completa `20260827000000 -> ... -> 20261123000001` (con `--include-all` solo si existieran versiones posteriores).
     - Si `20261022000000` ya estuviera aplicada en `schema_migrations`: comparar DDL real vs `20260827000000`; solo tras verificar igualdad estructural se repara `20260827000000` como baseline y se aplican `20261114000001` y `20261123000001`.
   - Verificar si existen FKs sin `ON DELETE CASCADE`, políticas Studio heredadas en `storage.objects` o tablas legacy (`transactions`) que impidan `delete_own_account` / `deleteUser`.

---

## 5. ARQUITECTURA PROPUESTA PARA STAGING Y CONFIGURACIÓN (SIN SECRETOS)

### 5.1 Requisitos mínimos del entorno Staging
- **Proyecto Supabase independiente (`agromatch-staging`):** organización/instancia separada de Producción, sin acceso a usuarios ni registros reales.
- **Servicios activos:** Auth (Email/Password), PostgreSQL 15/17 con extensiones `pgcrypto` y `pgtap`, Storage (`product-images`, `avatars`), Realtime habilitado para `public.messages`.
- **Datos 100% sintéticos:** 4 identidades sintéticas (`anon` sin sesión, `buyer@agromatch-staging.local` rol `cliente`, `producer@agromatch-staging.local` rol `productor`, `admin@agromatch-staging.local` rol `admin` promovido vía SQL/Dashboard), mínimo 3 productores y 2 compradores sintéticos adicionales para validar umbrales $k \ge 3$ de la pizarra colaborativa sin datos de producción.
- **Configuración Auth documentada:** realizar dos pasadas de registro (`Confirm email = OFF` y `Confirm email = ON` en *Authentication -> Providers -> Email*).
- **Observabilidad SQL:** acceso de lectura a `pg_policies`, `information_schema.role_table_grants`, `information_schema.column_privileges`, `pg_trigger`, `pg_proc` y `pg_constraint`.
- **App Hosting Staging (Vercel Preview o `next build && next start` local apuntando al proyecto Staging):** nunca apuntando a Producción.

### 5.2 Variables de entorno y configuraciones necesarias (nombres únicamente, sin valores)

| Entorno | Variable / Ajuste | Uso |
|---|---|---|
| Next.js Staging (pública) | `NEXT_PUBLIC_SUPABASE_URL` | URL pública del proyecto **Staging** (diferente a producción). |
| Next.js Staging (pública) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Llave anónima del proyecto Staging. |
| Next.js Staging (solo servidor) | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Sobrescritura en tiempo de ejecución para `serverAuth.ts` (evita inlining estático). |
| Next.js Staging (solo servidor) | `SUPABASE_SERVICE_ROLE_KEY` | Lectura de rol admin en `/admin` y borrado vía GoTrue Admin. |
| Next.js Staging (solo servidor) | `CRON_SECRET`, `ODEPA_RESOURCE_ID` | Sincronización controlada de mercado. |
| Next.js Staging (opcional) | `NEXT_PUBLIC_SITE_URL` | Origen canónico para validación CSRF `validateMutationOrigin`. |
| Runner pgTAP / Staging | `STAGING_DB_URL` | Cadena Postgres del proyecto Staging (solo usada por operador/CI). |
| Runner E2E HTTP / Playwright | `STAGING_BASE_URL` | URL base del despliegue Staging (`https://...` o `http://127.0.0.1:3000`). |
| Infraestructura Staging/Prod | WAF / Upstash Redis (externo) | Dependencia pendiente para *rate limiting* distribuido (`H-07`). |

---

## 6. PLAN DE VALIDACIÓN REPRODUCIBLE EN STAGING (`A` A `J`)

### Prueba A — Aplicar migraciones desde una base vacía
- **Preparación:** Proyecto Staging nuevo o instancia Postgres Docker limpia (`supabase start`); `supabase/config.toml` inicializado; respaldo de comandos listos.
- **Acción:** Ejecutar secuencia de migraciones en orden (`supabase db reset` o `supabase db push` contra Staging vacío) y revisar códigos de retorno.
- **Resultado esperado:** Cero errores SQL (`0`); creación de las 6 tablas base, `escrow_transactions`, `market_prices_anonymized`, 2 buckets, extensiones, triggers y funciones RPC; `schema_migrations` con las versiones aplicadas.
- **Evidencia que debe conservarse:** Log completo de salida CLI/psql (incluyendo mensajes `RAISE NOTICE`), listado de `supabase_migrations.schema_migrations` y `\dt public.*`.
- **Condición de aprobación:** 100% de las migraciones ejecutan en la primera pasada sin parches manuales fuera de archivos versionados.

### Prueba B — Validar una instalación que ya tenga el esquema anterior
- **Preparación:** Segundo entorno Staging con el esquema base pre-migración (simulando las 6 tablas, buckets y políticas previas creadas en Studio + datos sintéticos).
- **Acción:** Capturar snapshot DDL previo (ver Sección 7), evaluar historial con `supabase migration list` y aplicar migraciones pendientes de forma controlada.
- **Resultado esperado:** Ninguna tabla se duplica ni pierde filas sintéticas existentes; políticas legacy quedan neutralizadas o reemplazadas; la segunda ejecución o `migration list` muestra sincronía total entre local y remoto.
- **Evidencia que debe conservarse:** Snapshot DDL antes y después (`pg_policies`, `pg_constraint`, `pg_trigger`, conteo de filas sintéticas).
- **Condición de aprobación:** Cero pérdida de datos sintéticos, cero errores en DDL y convergencia exacta de esquema respecto a la Prueba A.

### Prueba C — Ejecutar los 22 casos pgTAP
- **Preparación:** Base Staging migrada con éxito (`A` o `B`) y extensión `pgtap` verificada.
- **Acción:** Ejecutar `supabase/tests/01_rls_escrow_storage_security.sql` dentro de transacción `BEGIN ... ROLLBACK`.
- **Resultado esperado:** `1..22` casos `ok` sin fallos de permisos en esquema `extensions` ni en `storage.objects` ni `42883` en `digest()`.
- **Evidencia que debe conservarse:** Salida íntegra TAP (`22/22 ok`) con marca de fecha y versión Postgres.
- **Condición de aprobación:** `22/22` aserciones aprobadas (`exit code 0`) y rollback limpio sin fixtures residuales.

### Prueba D — Inspeccionar `pg_policies`, GRANT, REVOKE, triggers, funciones y restricciones
- **Preparación:** Sesión SQL de solo lectura sobre Staging post-migración.
- **Acción:** Ejecutar consultas de catálogo sobre `pg_policies`, `role_table_grants`, `column_privileges`, `pg_trigger`, `pg_proc` (`prosecdef`, `proconfig` `search_path`) y `pg_constraint`.
- **Resultado esperado:**
  - `anon` con `0` privilegios en `profiles`, `purchase_orders`, `chats`, `messages`, `escrow_transactions`, `market_prices_anonymized`.
  - `authenticated` con `GRANT` explícito por columna en `profiles` y sin `UPDATE`/`DELETE` en `escrow_transactions`, `chats`, `messages`.
  - Triggers ordenados `trg_10_enforce_escrow_state_machine` < `trg_20_disassociate_escrow_market_price`.
  - Todas las funciones `SECURITY DEFINER` con `SET search_path` fijo (`pg_temp` incluido).
  - Ninguna política Studio `PERMISSIVE` sin neutralizar por `AS RESTRICTIVE` en `storage.objects`.
- **Evidencia que debe conservarse:** Reporte tabular de salida de las consultas del catálogo del sistema.
- **Condición de aprobación:** 100% de privilegios, triggers y `search_path` coinciden con el diseño de Fase 1.2.

### Prueba E — Probar aislamiento entre compradores y productores (REST / PostgREST + Auth real)
- **Preparación:** JWT reales emitidos por Auth Staging para `buyer1` (`cliente`), `producer1` (`productor`), `producer2` (`productor`) y clave `anon`.
- **Acción:** Ejecutar peticiones REST reales contra PostgREST/RPC:
  1. `anon` leyendo `/rest/v1/profiles` y `/rest/v1/purchase_orders` -> esperado `401`/`42501`.
  2. `buyer1` intentando `PATCH /rest/v1/profiles?id=eq.<buyer1>` con `{ "role": "admin" }` -> esperado error `42501`.
  3. `producer2` intentando leer/escribir `messages` del chat `buyer1<->producer1` o modificar `purchase_orders` de `buyer1` -> esperado `0` filas / error.
  4. `buyer1` intentando `POST /rest/v1/escrow_transactions` con `buyer_id = producer_id` o `status = 'completed'` -> esperado rechazo RLS.
- **Resultado esperado:** Cada intento no autorizado falla cerrado; las operaciones legítimas (`buyer1` crea orden, `producer1` crea producto, ambos chatean y consultan RPC colaborativa) responden `200`/`201`.
- **Evidencia que debe conservarse:** Peticiones `curl`/script HTTP con códigos de estado y cuerpos redactados (sin tokens).
- **Condición de aprobación:** Cero fugas horizontales/verticales entre roles y 100% de operaciones legítimas operativas.

### Prueba F — Verificar Storage: propiedad, rutas, MIME, tamaño y acceso anónimo
- **Preparación:** Buckets `product-images` y `avatars` en Staging con límite `5242880` y MIME permitidos; archivos de prueba sintéticos (PNG 100 KB, SVG malicioso, HTML disfrazado, JPG > 5 MB).
- **Acción:**
  1. Subida como `anon` a `avatars/perfiles/anon.png` -> rechazo obligatorio.
  2. Subida como `buyer1` de `.svg`, `file.html` o imagen > 5 MB -> rechazo obligatorio en API Storage.
  3. Subida como `buyer1` bajo prefijo ajeno `perfiles/<producer1>_test.png` o ruta con traversal `../` -> rechazo RLS (`42501`/403).
  4. Subida válida `perfiles/<buyer1>_<uuid>.png` -> éxito (`200`) y lectura pública URL funciona; intento de `DELETE` de ese archivo por `producer1` -> rechazo.
- **Resultado esperado:** Solo el propietario en su ruta exacta y con imagen JPEG/PNG/WEBP $\le 5\text{ MB}$ puede escribir/modificar/borrar.
- **Evidencia que debe conservarse:** Respuestas HTTP Storage API (`400`/`403`/`413`/`415`/`200`) y verificación de política `AS RESTRICTIVE`.
- **Condición de aprobación:** 100% de vectores no autorizados rechazados y carga legítima en `/profile` y `/dashboard` exitosa.

### Prueba G — Probar registro con confirmación de correo activada y desactivada
- **Preparación:** App Next.js conectada a Staging; cuentas de correo sintéticas de prueba.
- **Acción:**
  1. Con **Confirm email = OFF**: registrar usuario `cliente` y usuario `productor` desde `/login`. Verificar sesión inmediata, existencia de fila única en `public.profiles` con el rol correcto y acceso a `/dashboard` o `/`.
  2. Con **Confirm email = ON**: registrar usuario desde `/login`. Verificar mensaje informativo sin error RLS, confirmar correo vía enlace Staging y luego iniciar sesión en `/login`.
  3. Intentar registro malicioso por API `/auth/v1/signup` enviando `options.data.role = 'admin'`.
- **Resultado esperado:** En ambos modos existe exactamente 1 fila en `profiles` sin errores duplicados (`23505`) ni usuarios huérfanos; el intento con metadata `role='admin'` crea `role='cliente'`.
- **Evidencia que debe conservarse:** Capturas/logs de red `/login` (`200`), fila resultante en `auth.users` y `public.profiles`.
- **Condición de aprobación:** Flujo limpio en ambos ajustes de Auth y degradación obligatoria de `admin` en metadata.

### Prueba H — Probar renovación de sesión y autorización administrativa
- **Preparación:** App apuntando a Staging con `SUPABASE_SERVICE_ROLE_KEY`; usuario `admin` y usuario `cliente` sintéticos.
- **Acción:**
  1. Abrir `/admin` sin sesión -> debe redirigir `307 -> /login` sin bucles.
  2. Iniciar sesión como `cliente` e intentar acceder a `/admin` y `DELETE /api/admin/users/<id>` -> debe redirigir `/` y devolver `403`.
  3. Iniciar sesión como `admin`, validar `/admin` y cookies `HttpOnly` (`agromatch_access_token` + `agromatch_refresh_token`).
  4. Simular vencimiento de JWT (`>1 h` o JWT expirado en cookie conservando `agromatch_refresh_token` válido) y navegar directamente a `GET /admin`.
  5. Revocar sesión (logout en GoTrue) y reintentar `GET /admin` con cookies viejas; también probar `POST /api/auth/session` con `Origin` externo y `text/plain`.
- **Resultado esperado:** Paso 4 renueva sesión en GoTrue, actualiza ambas cookies y renderiza `/admin` (`200 OK`) sin pasar por `/login`; paso 5 rechaza (`307 -> /login`), limpia cookies (`Max-Age=0`) y bloquea CSRF (`403`/`415`).
- **Evidencia que debe conservarse:** Cabeceras HTTP `Set-Cookie` (ofuscando valores de token), códigos de estado, y ejecución exitosa de `http-security-e2e.mjs --base-url <STAGING_URL>`.
- **Condición de aprobación:** Cero accesos no admin, renovación SSR transparente en `/admin` y rechazo determinístico tras revocación/CSRF.

### Prueba I — Validar CSP, Leaflet, Recharts y Supabase Realtime en navegador real
- **Preparación:** Playwright instalado en entorno CI/Staging (`browser-e2e.playwright.mjs` ampliado) apuntando a `STAGING_BASE_URL`.
- **Acción:** Abrir Chromium real con inspección de consola y red (`console.error`, `securitypolicyviolation`, `requestfailed`) recorriendo:
  1. `/` (Pizarra Colaborativa Recharts, `MarketPanel` Recharts, mapa `MapRadar` Leaflet con tiles OSM e iconos locales `/leaflet/*`).
  2. `/dashboard` + `ChatWidget` enviando y recibiendo mensajes entre 2 sesiones en vivo vía `wss://*.supabase.co`.
  3. `/profile` subiendo avatar e invocando previsualización `blob:`.
- **Resultado esperado:** Render completo de mapa, gráficos y chat en tiempo real con **0 errores CSP**, **0 peticiones a CDNs retirados** (`dicebear`, `unpkg`, `cdnjs`, `raw.githubusercontent`, `placehold.co`) y **0 errores de hidratación**.
- **Evidencia que debe conservarse:** Reporte Playwright, log cero violaciones CSP y capturas opcionales sin datos sensibles.
- **Condición de aprobación:** Todas las vistas clave operativas sin bloqueos CSP ni fallos de WebSocket/Leaflet.

### Prueba J — Comprobar que los resultados no dependen de datos reales de producción
- **Preparación:** Inventario de variables del Staging y consulta de conteo/identificadores de filas.
- **Acción:** Verificar que `NEXT_PUBLIC_SUPABASE_URL` y `STAGING_DB_URL` difieren de Producción, y que todos los correos (`*.local`), nombres y productos de prueba corresponden exclusivamente al seed sintético. Confirmar adicionalmente que la Pizarra Colaborativa ($k \ge 3$ productores, $\ge 2$ compradores) suprime grupos si hay $< 3$ productores sintéticos y publica al completar 3 acuerdos sintéticos consentidos.
- **Resultado esperado:** Aislamiento total de infraestructura y datos respecto a Producción.
- **Evidencia que debe conservarse:** Declaración de host Staging distinto al de Producción y conteo de registros sintéticos.
- **Condición de aprobación:** Cero referencias, usuarios, correos o filas reales de Producción en Staging.

---

## 7. COMANDOS DE REFERENCIA POSTERIORES (SOLO DOCUMENTACIÓN — NO EJECUTAR AÚN)

> **Advertencia:** Estos comandos son guía para el operador cuando exista proyecto Staging, herramientas instaladas y autorización expresa. **No fueron ejecutados en Fase 1.3.**

```powershell
# 1. Instalar/verificar herramientas en estación de Staging/CI (fuera de fase actual)
# supabase --version ; psql --version ; docker --version ; npx playwright --version

# 2. Inicializar configuración CLI local preservando migrations/ y tests/
# supabase init

# 3. Enlazar ÚNICAMENTE contra el proyecto STAGING (nunca contra producción)
# supabase link --project-ref <STAGING_PROJECT_REF>

# 4. Snapshot DDL read-only previo en Staging B (clon) y Producción antes de cualquier cambio
# psql "$TARGET_DB_URL" -c "SELECT version FROM supabase_migrations.schema_migrations ORDER BY version;"
# psql "$TARGET_DB_URL" -c "SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check FROM pg_policies WHERE schemaname IN ('public','storage') ORDER BY 1,2,3;"
# psql "$TARGET_DB_URL" -c "SELECT grantee, table_schema, table_name, privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND grantee IN ('anon','authenticated') ORDER BY 3,1;"

# 5. Aplicar migraciones en Staging (tras corregir R-01, R-02 y R-03) y correr pgTAP
# supabase db push
# supabase test db
# o: psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/01_rls_escrow_storage_security.sql

# 6. Ejecutar validaciones HTTP E2E y navegador Chromium contra STAGING_BASE_URL
# node tests/e2e/http-security-e2e.mjs --base-url "$env:STAGING_BASE_URL"
```

---

## 8. BLOQUEOS QUE REQUIEREN INTERVENCIÓN O AUTORIZACIÓN PREVIA

1. **Bloqueo de entorno y CLI:** instalar Supabase CLI / `psql` (y Playwright para prueba navegador `I`) y crear/autorizar un proyecto Supabase **Staging independiente** (`<STAGING_PROJECT_REF>`) y su despliegue App Preview.
2. **Bloqueo técnico SQL (requiere fase de ajuste previo antes de Staging):**
   - Corregir `R-01` (`search_path = public, extensions, pg_temp` para `digest()` en `20261114000001` y `20261123000001`).
   - Resolver `R-02` (desacoplar o verificar ejecución privilegiada de `auth.users` y `storage.objects` fuera de la transacción `public.*`).
   - Resolver `R-03` (habilitar publicación `supabase_realtime` para `public.messages` en base limpia).
   - Revisar `R-04` (compatibilidad de `extensions.throws_ok` bajo `SET LOCAL ROLE anon/authenticated` e inserción de prueba en `storage.objects`).
3. **Bloqueo de inspección remota:** autorización futura del autor para ejecutar consultas read-only de diagnóstico en la BD remota actual (`schema_migrations`, `pg_policies`, `pg_constraint` FKs, `pg_proc delete_own_account`, presencia de tabla huérfana `transactions` y ajuste "Confirm email").
4. **Bloqueo de infraestructura HTTP:** habilitar *rate limiting* distribuido (`Vercel Firewall` o `Upstash Redis`) para `H-07`.

---

## 9. DECISIÓN EXPLÍCITA DE PREPARACIÓN

### **VEREDICTO: `NO LISTO PARA STAGING`**

**Justificación basada en evidencia directa observada:**
1. **Inexistencia de entorno y herramientas de ejecución:** en la estación actual faltan `supabase`, `docker`, `psql`, `pg_prove` y `playwright` (`NOT FOUND`), no existe `supabase/config.toml` y no hay ningún proyecto Supabase Staging independiente definido ni enlazado.
2. **Fallos SQL bloqueantes identificados en Fase 1.3 antes de correr en Supabase administrado:**
   - **Fallo seguro en Escrow/pgTAP (`R-01`):** `disassociate_escrow_to_market_price()` fija `SET search_path = public, pg_temp`, excluyendo al esquema `extensions` donde Supabase aloja `pgcrypto`, lo que causaría `42883: function digest(...) does not exist`.
   - **Riesgo de rollback total por privilegios (`R-02`):** `20261123000001` acopla DDL sobre `public.*` con DDL sobre `auth.users` y `storage.objects` dentro de la misma transacción `BEGIN ... COMMIT`.
   - **Realtime sin publicación en Staging limpio (`R-03`):** `20260827000000` no agrega `public.messages` a `supabase_realtime`.
3. **Condición exacta para pasar a `LISTO PARA STAGING`:** implementar los 3–4 ajustes SQL puntuales (`R-01` a `R-04`) sin alterar los flujos de aplicación, inicializar `supabase/config.toml`, disponer del proyecto `agromatch-staging` y aprobar la ejecución controlada del Plan A–J.
