# AGROMATCH — FASE 1.4: COMPATIBILIDAD SQL CON SUPABASE ADMINISTRADO

**Fecha de ejecución:** 23 de noviembre de 2026  
**Rama Git y base:** `hardening/sync-market` (commit base `eab61a3`, preservando Pizarra Colaborativa y Fases 1, 1.1, 1.2 y 1.3)  
**Restricción remota:** **Cero conexiones a Supabase remoto, cero creación de proyectos, cero ejecución de migraciones y cero instalación de herramientas.** Las migraciones SQL fueron inspeccionadas estáticamente; no se ejecutaron contra PostgreSQL/Supabase real en esta máquina.

---

## 1. RESUMEN DE ESTADOS (`R-01` A `R-04`)

| Hallazgo / Bloqueo | Clasificación oficial | Evidencia local disponible | Verificación pendiente en Staging |
|---|---|---|---|
| **R-01 (`pgcrypto`, `digest()` y privilegios)** | **Corregido localmente** | Instalación segura en `extensions` sin mover extensiones existentes + `SET search_path = public, extensions, pg_temp` + preflight `pg_extension` + `has_schema_privilege` (`USAGE`) y `has_function_privilege` (`EXECUTE` sobre `digest(text, text)`); verificado estáticamente en `securityHardening.test.ts` (`73/73`). | Ejecución real de transición Escrow `completed` y caso pgTAP #20 en PostgreSQL / Supabase Cloud Staging. |
| **R-02 (Privilegios `auth.users` y `storage.*`)** | **Corregido localmente** | Eliminado todo DDL propietario sobre `auth.users` y `storage.buckets`/`storage.objects` dentro de `supabase/migrations/`; extraído a `supabase/privileged/01_*` y `02_*` con procedimiento oficial Dashboard/Auth Hook/Storage UI; `storage.buckets` en `20260827000000` protegido con `has_table_privilege` + `insufficient_privilege`; verificado sin `SET ROLE` en `securityHardening.test.ts`. | Aplicar Etapa 1 (`supabase db push`) + Etapa 2 (`supabase/privileged/*` en Dashboard) en proyecto Staging aislado. |
| **R-03 (`supabase_realtime` en `public.messages`)** | **Corregido localmente** | Inclusión idempotente condicionada a `pg_publication` (`supabase_realtime`) y `pg_publication_tables` (`public.messages`) con captura explícita de `insufficient_privilege`, alineada con `ChatWidget.tsx` (`INSERT`) y RLS SELECT; verificado estáticamente en `securityHardening.test.ts`. | Prueba WebSocket en vivo (`wss://*.supabase.co`) entre comprador y productor en Staging. |
| **R-04 (Prerrequisito `pgTAP` y roles de prueba)** | **Parcialmente corregido** | Agregado `CREATE SCHEMA IF NOT EXISTS extensions;` y prerrequisitos explícitos Etapa 1 + Etapa 2 en `supabase/tests/01_rls_escrow_storage_security.sql`. | Confirmar `USAGE`/`EXECUTE` sobre `extensions` para `anon`/`authenticated` al ejecutar los 22 casos `pgTAP` en Staging. |

---

## 2. ANÁLISIS TÉCNICO DE CAUSA RAÍZ Y CAMBIOS SQL REALIZADOS

### 2.1 `R-01` — Extensión `pgcrypto`, `search_path` y resolución de `digest()` en `SECURITY DEFINER`
- **Causa raíz:** En Supabase administrado (Cloud), `pgcrypto` reside preinstalada en el esquema **`extensions`**, no en `public`. La instrucción `CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;` en `20261114000001` no reubica una extensión ya existente en `extensions`; simultáneamente, `public.disassociate_escrow_to_market_price()` fijaba `SET search_path = public, pg_temp` en `20261114000001` y `20261123000001`, excluyendo `extensions` y exponiendo la transición `completed` al error `42883: function digest(text, text) does not exist`.
- **Solución implementada (5 ejes auditados):**
  1. **Ubicación real de `pgcrypto` y compatibilidad si ya existe en otro esquema (`20261114000001`):** se reemplazó `WITH SCHEMA public` por un bloque idempotente `DO $$` sobre `pg_extension`: si `pgcrypto` ya está instalada en `extensions`, `public` u otro esquema, **no se mueve ni se alteran dependencias existentes** (`ALTER EXTENSION ... SET SCHEMA` prohibido sin comprobar dependencias); si no existe en una base limpia, crea `extensions` e instala `pgcrypto WITH SCHEMA extensions`.
  2. **Resolución de `digest()` y `search_path` seguro (`20261114000001` y `20261123000001`):** `public.disassociate_escrow_to_market_price()` fija `SET search_path = public, extensions, pg_temp` (sin `pg_temp` prioritario y con `SECURITY DEFINER` + `REVOKE ALL FROM PUBLIC`), resolviendo `digest(text, text)` tanto en `extensions` (Supabase Cloud) como en `public`.
  3. **Privilegios necesarios para ejecutar funciones de extensión:** dado que `disassociate_escrow_to_market_price()` es `SECURITY DEFINER`, se ejecuta bajo los privilegios del propietario de la función (`postgres`), no del cliente (`anon`/`authenticated`). Por tanto, `authenticated` no requiere acceso directo al esquema `extensions` para completar un Escrow; basta con que el rol dueño (`current_user` durante la migración) posea `USAGE` sobre el esquema de `pgcrypto` y `EXECUTE` sobre `digest(text, text)`.
  4. **Preflight estricto de esquema y privilegios (`20261123000001`, Sección 0):** antes de ejecutar mutaciones, el bloque `DO $$` comprueba que `pgcrypto` exista en `('public', 'extensions')` y valida `has_schema_privilege(current_user, v_pgcrypto_schema, 'USAGE')` y `has_function_privilege(current_user, format('%I.digest(text, text)', v_pgcrypto_schema), 'EXECUTE')`, abortando limpiamente con `ERRCODE = '55000'` si faltara algún requisito.

### 2.2 `R-02` — Auditoría de privilegios de `postgres` (Supabase CLI), `auth` y `storage`
- **Causa raíz:** En Supabase Cloud, el rol `postgres` empleado por `supabase db push` tiene `rolsuper = false`. Los esquemas internos `auth` y `storage` pertenecen a los roles internos `supabase_auth_admin` y `supabase_storage_admin`. Ejecutar DDL de ownership sobre `auth.users` (`DROP/CREATE TRIGGER`) o políticas/configuración sobre `storage.objects` dentro del mismo `BEGIN...COMMIT` que endurece `public.*` expone a `42501: must be owner of relation ...` y provoca **rollback completo** de las protecciones P0. Dividirlo en otra migración dentro de `supabase/migrations/` tampoco resuelve el ownership porque `supabase db push` corre con el mismo rol `postgres`.
- **Matriz real de roles, permisos, dependencias y riesgo de rollback:**

| Operación auditada | Objeto / Esquema | Rol ejecutor requerido | Permisos necesarios | Posibilidad real en `supabase db push` (`postgres`) | Dependencia Auth / Storage | Riesgo de rollback parcial | Ubicación final |
|---|---|---|---|---|---|---|---|
| Tablas, RLS, `REVOKE`/`GRANT`, índices, funciones y triggers en `public.*` (`profiles`, `purchase_orders`, `products`, `chats`, `messages`, `official_market_prices`, `escrow_transactions`, `market_prices_anonymized`, `transition_escrow_status`) | `public.*` | `postgres` (dueño de `public`) | Ownership de `public` | **Total / Estándar** | Solo FKs de referencia hacia `auth.users(id)` | **Nulo** entre objetos `public.*` | `supabase/migrations/20261123000001_*.sql` |
| Creación de `public.handle_new_auth_user_profile()` | `public` | `postgres` + `GRANT EXECUTE` a `supabase_auth_admin` si existe | Creación de función en `public` | **Total / Estándar** | Se ejecuta luego como cuerpo de trigger o Auth Hook | **Ninguno** (vive en `public`) | `supabase/migrations/20261123000001_*.sql` |
| `public.delete_own_account()` (`20260827000000`) y `public.delete_user_as_admin(UUID)` (`20261123000001`) | `public` (DML `DELETE` sobre `auth.users`) | Creación: `postgres`; runtime Admin API usa GoTrue (`supabaseAdmin.auth.admin.deleteUser`); autodelete usa `postgres` (`GRANT` sobre `auth.users`) | En runtime, `DELETE` sobre `auth.users` y cascades vigentes | **Definición 100% compatible**; DML efectivo depende de permisos y cascades FKs | Requiere `auth.users` y FKs `ON DELETE CASCADE` / `SET NULL` | **Ninguno** en migración | `20260827000000_*.sql` / `20261123000001_*.sql` |
| Semilla inicial idempotente de buckets (`ON CONFLICT DO NOTHING`) | `storage.buckets` | `postgres` con `INSERT` efectivo | `INSERT` + política/bypass RLS en `storage.buckets` | **Condicionada**: protegida con `has_table_privilege` + captura `insufficient_privilege` | Esquema `storage` | **Evitado** (emite `RAISE NOTICE` y continúa) | `supabase/migrations/20260827000000_*.sql` |
| Trigger `trg_auth_user_create_profile` | `auth.users` | `supabase_auth_admin` / Dashboard SQL Editor | Ownership o permiso `TRIGGER` sobre `auth.users` | **Puede fallar (`42501`) en CLI/CI** | Depende de `auth.users` + función en `public` | **Alto si permanecía en `supabase/migrations/`** | `supabase/privileged/01_auth_user_profile_trigger.sql` *(u Auth Hook)* |
| Límites `5 MB`/MIME en `storage.buckets` y políticas `PERMISSIVE` + `AS RESTRICTIVE` en `storage.objects` | `storage.buckets`, `storage.objects` | `supabase_storage_admin` / Dashboard (*SQL Editor* o *Storage UI*) | Ownership o hook `supautils` sobre `storage.*` | **Puede fallar (`42501`) en CLI/CI** | Depende de `storage.buckets` y `storage.objects` | **Alto si permanecía junto a `public.*`** | `supabase/privileged/02_storage_buckets_and_policies.sql` *(o Storage UI)* |

- **Reglas de privilegios y diseño cumplidas:**
  - Ninguna migración emplea `SET ROLE` para asumir privilegios no demostrados.
  - No se emplea `SECURITY DEFINER` como bypass genérico de permisos: cada función `SECURITY DEFINER` tiene `SET search_path` explícito con `pg_temp`, `REVOKE ALL FROM PUBLIC` y validación estricta de rol/propiedad/actor.
  - En `02_storage_buckets_and_policies.sql` no se ejecuta `ALTER TABLE storage.objects` (RLS ya viene activo en Supabase Cloud y `ALTER TABLE` dispara `42501`).
  - Se documentan las dos vías oficiales compatibles en Supabase Cloud: **Dashboard > SQL Editor** (Etapa 2) o **Auth Hooks / Storage > Buckets & Policies UI**.

### 2.3 `R-03` — Inclusión idempotente de `public.messages` en `supabase_realtime`
- **Correspondencia con `ChatWidget.tsx` (`src/components/ChatWidget.tsx:167-179`):**
  - El widget crea el canal `` `chat_${currentChatId}` `` suscrito a `postgres_changes` con `{ event: 'INSERT', schema: 'public', table: 'messages', filter: \`chat_id=eq.${currentChatId}\` }`.
  - Al suscribirse exclusivamente a `INSERT` (y filtrar por `chat_id` recibido en el registro nuevo), el `REPLICA IDENTITY DEFAULT` de PostgreSQL entrega la fila completa sin requerir `REPLICA IDENTITY FULL`.
  - En runtime, Supabase Realtime evalúa la política `SELECT` RLS `"messages_select_chat_participants"` definida en `20261123000001`, entregando eventos únicamente a comprador o productor participantes de la sala.
- **Solución idempotente implementada (`20260827000000`, Sección 9):**
  1. Comprueba `EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')` (en instalaciones limpias sin servicio Realtime o motores sin esa publicación, no falla).
  2. Comprueba `NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages')` (si ya está incluida, no duplica ni lanza `42710`).
  3. Ejecuta `ALTER PUBLICATION supabase_realtime ADD TABLE public.messages` únicamente cuando falta — sin `SET TABLE` (no elimina otras tablas existentes) ni `OWNER TO`.
  4. Captura `insufficient_privilege` mediante `RAISE NOTICE` instructivo (habilitar desde Dashboard > Database > Publications si una instancia restringida impide `ALTER PUBLICATION`).

---

## 3. ARCHIVOS MODIFICADOS Y CREADOS EN FASE 1.4

- **Modificados (sin alterar timestamps históricos ni tocar `20261022000000`):**
  - `supabase/migrations/20260827000000_foundational_core_schema.sql` (resguardo `has_table_privilege` + `EXCEPTION WHEN insufficient_privilege` en `storage.buckets` + publicación `supabase_realtime` idempotente `R-03`)
  - `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql` (`pgcrypto` seguro en `extensions` sin mover existentes + `SET search_path = public, extensions, pg_temp` `R-01`)
  - `supabase/migrations/20261123000001_security_hardening_rls_escrow_storage.sql` (preflight `pgcrypto` con verificación `USAGE`/`EXECUTE`, `search_path = public, extensions, pg_temp`, desacoplamiento total de DDL sobre `auth.users` y `storage.*`, `GRANT EXECUTE` seguro a `supabase_auth_admin` condicional)
  - `supabase/tests/01_rls_escrow_storage_security.sql` (`CREATE SCHEMA IF NOT EXISTS extensions;` y prerrequisito Etapa 1 + Etapa 2)
  - `src/lib/securityHardening.test.ts` (pruebas estáticas adicionales verificando `R-01`, `R-02` sin `SET ROLE`/DDL propietario en `supabase/migrations/` y `R-03`)
- **Creados:**
  - `supabase/privileged/01_auth_user_profile_trigger.sql`
  - `supabase/privileged/02_storage_buckets_and_policies.sql`
  - `docs/auditoria/FASE_1_4_COMPATIBILIDAD_SUPABASE.md`

---

## 4. REVISIÓN INTEGRAL DE LA SECUENCIA COMPLETA Y DESPLIEGUE SUPABASE CLOUD

### 4.1 Auditoría de la cadena `20260827000000 → 20261022000000 → 20261114000001 → 20261123000001`
- **Dependencias y orden de creación:** `20260827000000` crea las 6 tablas base en orden topológico (`profiles -> products -> purchase_orders -> chats -> messages` y `official_market_prices`). `20261022000000` y `20261114000001` crean/extienden `escrow_transactions` (referenciando `products` y `auth.users`) y `market_prices_anonymized`, más `disassociate_escrow_to_market_price()` y RPCs colaborativas. `20261123000001` valida en Sección 0 la existencia previa de las 8 tablas, `disassociate_escrow_to_market_price()` y `pgcrypto` antes de aplicar políticas y triggers ordenados (`trg_10_enforce_escrow_state_machine` antes de `trg_20_disassociate_escrow_market_price`).
- **Idempotencia real:** `20260827000000`, `20261114000001` y `20261123000001` son idempotentes vía `IF NOT EXISTS`, `ON CONFLICT DO NOTHING`, comprobación de `pg_proc`/`pg_extension`/`pg_publication_tables`, purga dinámica de `pg_policies`, `DROP TRIGGER IF EXISTS` y `CREATE OR REPLACE FUNCTION`. La excepción sigue siendo `20261022000000` (histórica, sin `DROP POLICY IF EXISTS`), la cual nunca debe pegarse dos veces fuera de `schema_migrations`.
- **Compatibilidad PostgreSQL / Supabase Cloud / Auth / Realtime / Storage:** Migraciones ordinarias en `supabase/migrations/` operan exclusivamente sobre `public.*` (propiedad de `postgres`, con guards en `storage.buckets` y `supabase_realtime`); los artefactos propietarios de `auth.users` y `storage.objects` residen en `supabase/privileged/` (Etapa 2).
- **Ausencia de operaciones destructivas:** Sin `DROP TABLE`, `TRUNCATE`, `DELETE` masivos ni alteración de timestamps históricos; políticas antiguas se purgan para reemplazarlas de forma cerrada dentro de `BEGIN...COMMIT`, clasificadas como `FORWARD-ONLY`.
- **Instalaciones limpias vs existentes:** Base limpia ejecuta Etapa 1 completa en secuencia y luego Etapa 2. Base existente requiere consulta previa read-only de `supabase_migrations.schema_migrations` y snapshot DDL antes de reparar o aplicar versiones pendientes (sin marcar versiones aplicadas a ciegas).

### 4.2 Secuencia final recomendada para Staging
1. **Etapa 1 — Migraciones ordinarias (`supabase db push` bajo rol `postgres`):**
   - `20260827000000_foundational_core_schema.sql`
   - `20261022000000_market_prices_anonymized_and_escrow.sql` *(solo si la BD es nueva o falta en `schema_migrations`)*
   - `20261114000001_collaborative_price_board_privacy.sql`
   - `20261123000001_security_hardening_rls_escrow_storage.sql`
2. **Etapa 2 — Scripts privilegiados oficiales (`Supabase Dashboard > SQL Editor` o Storage UI / Auth Hooks):**
   - `supabase/privileged/01_auth_user_profile_trigger.sql` *(o Auth Hook/Database Webhook equivalente)*
   - `supabase/privileged/02_storage_buckets_and_policies.sql` *(o configuración manual equivalente en Storage > Buckets/Policies)*
3. **Etapa 3 — Verificación `pgTAP` y Plan `A–J` en Staging aislado:**
   - Ejecutar `supabase/tests/01_rls_escrow_storage_security.sql` y las pruebas de extremo a extremo A–J definidas en `FASE_1_3_PREPARACION_STAGING.md`.

---

## 5. PRUEBAS EJECUTADAS Y RESULTADOS LOCALES (`23-11-2026`)

| Verificación | Resultado observado (última corrida tras ediciones finales) | Alcance real y limitaciones |
|---|---|---|
| `npm test` (`Vitest 4.1.12`) | **APROBADO: `7/7` archivos, `73/73` pruebas (`1.05 s`, `exit 0`)** | Supera referencia base `71/71` (`16` pruebas en `securityHardening.test.ts` cubriendo `R-01`/`R-02`/`R-03`, `8/8` casos con mocks en `adminAuth.test.ts`, más suites de dominio/rutas). |
| `npm run lint` (`ESLint`) | **APROBADO: `0` errores (`exit 0`)** | Análisis estático sobre todo el código fuente aplicable. |
| `npx tsc --noEmit` (`TypeScript`) | **APROBADO: `0` errores (`exit 0`)** | Verificación estricta de tipos sin emisión. |
| `npm run build` (`Next.js 16.3.0` Turbopack) | **APROBADO (`1321 ms` compilación, `3.7 s` TS, páginas estáticas `6/6` en `1542 ms`, `exit 0`)** | Compilación de producción completa (`11` rutas `Route (app)`). |
| `node tests/e2e/http-security-e2e.mjs --local-isolated` | **APROBADO: `7/7` comprobaciones HTTP reales (`exit 0`)** | Ejecutado sobre `next start` con stub loopback `127.0.0.1` (`userCalls=6, refreshCalls=4`, **0 llamadas a Supabase remoto**). |
| Ejecución PostgreSQL / `pgTAP` / Supabase Cloud | **NO EJECUTADA (No verificable en esta máquina)** | No hay `supabase`, `docker`, `psql`, `pg_prove` ni proyecto Staging creado. **Las migraciones SQL no han sido ejecutadas todavía contra PostgreSQL real ni Supabase Cloud.** |

---

## 6. RIESGOS RESIDUALES Y PROCEDIMIENTOS QUE REQUIEREN STAGING

1. **Dependencia operacional de Etapa 2 (`supabase/privileged/*`):** si en Staging o Producción se ejecuta únicamente `supabase db push` sin aplicar los scripts de Dashboard (o Auth Hook / Storage UI), el registro con `Confirm email = ON` carecerá del trigger en `auth.users` y Storage no contará con el límite de `5 MB`/MIME ni las políticas `AS RESTRICTIVE`.
2. **Idempotencia histórica de `20261022000000`:** no debe reejecutarse manualmente fuera de `supabase_migrations.schema_migrations`.
3. **Permisos reales de `extensions`, `auth.users` (`delete_own_account`), `storage` y `supabase_realtime` en Cloud:** deben verificarse en vivo ejecutando los 22 casos de `supabase/tests/01_rls_escrow_storage_security.sql` (`R-04`) y el Plan A–J (`FASE_1_3_PREPARACION_STAGING.md`) sobre Staging aislado con datos sintéticos.
4. **Inspección read-only previa en remoto de Producción (solo bajo autorización futura):** consultar `schema_migrations`, claves foráneas `ON DELETE CASCADE`, presencia de tablas heredadas (`transactions`) e implementación actual de `delete_own_account` antes de promover desde Staging.

---

## 7. DICTAMEN DE PREPARACIÓN PARA CONFIGURACIÓN DE STAGING

**`TÉCNICAMENTE PREPARADO PARA INICIAR LA CONFIGURACIÓN DE STAGING`**

Los bloqueos SQL identificados en Fase 1.3 (`R-01` `pgcrypto`/`search_path`/privilegios de extensión, `R-02` separación entre `supabase/migrations/` en `public.*` y DDL propietario de `auth.users`/`storage.*` en `supabase/privileged/`, y `R-03` publicación idempotente de `public.messages` en `supabase_realtime`) quedaron corregidos y revisados integralmente en local, sin tocar timestamps históricos y manteniendo verde toda la suite local (`73/73` Vitest, `0` ESLint, `0` TSC, `next build` OK, `7/7` HTTP E2E aislado). La validación en motor PostgreSQL real y Supabase Cloud (`pgTAP` + Plan A–J) queda lista para ejecutarse en el proyecto Staging aislado cuando lo autorices.
