# AGROMATCH — FASE 1.5: ENTORNO GRATUITO DE VALIDACIÓN LOCAL

**Fecha de diagnóstico:** 23 de noviembre de 2026  
**Rama Git y base:** `hardening/sync-market` (commit base `eab61a3`, `35` entradas preservadas en `git status --short`)  
**Modo de ejecución:** **Diagnóstico puro y diseño a coste cero (\$0).** No se instalaron herramientas ni paquetes, no se modificó código de aplicación ni migraciones históricas, no se creó ningún proyecto cloud, no se conectó a Supabase remoto, no se expuso `.env.local` y no se ejecutó ninguna migración ni prueba SQL contra PostgreSQL real.

---

## 1. HERRAMIENTAS DETECTADAS Y RECURSOS DEL EQUIPO

### 1.1 Auditoría de software (comandos de diagnóstico sin instalación)

| Componente | Estado real | Versión / Ruta observada | Coste |
|---|---|---|---|
| **Node.js** | **Instalado** | `v20.20.2` (`nvm` shim) | \$0 |
| **npm / npx** | **Instalado** | `10.8.2` | \$0 |
| **Vitest** | **Instalado en repo** | `^4.1.12` (`package.json` `devDependencies`) | \$0 |
| **winget** | **Instalado** | `C:\Users\maxgu\AppData\Local\Microsoft\WindowsApps\winget.exe` | \$0 |
| **Chocolatey (`choco`)** | **Instalado** | `C:\ProgramData\chocolatey\bin\choco.exe` | \$0 |
| **WSL (`wsl.exe`)** | **Binario presente, subsistema NO instalado** | `wsl --status` responde: *"El Subsistema de Windows para Linux no está instalado. Para instalar, ejecute `wsl.exe --install`."* | \$0 |
| **Docker Desktop / Engine** | **NO instalado** | `docker`, `docker-compose` no encontrados; `Docker Desktop.exe`: `False` | \$0 *(según opción)* |
| **Rancher Desktop / Podman** | **NO instalado** | `podman` no encontrado; carpetas de instalación: `False` | \$0 (Apache 2.0) |
| **Supabase CLI** | **NO instalado ni cacheado** | `supabase` no encontrado; `npx --no-install supabase --version` cancelado (paquete faltante `supabase@3.3.0`); `supabase/config.toml`: `False`; `.supabase/`: `False` | \$0 (MIT) |
| **PostgreSQL / `psql` / `pg_prove`** | **NO instalado** | `psql`, `pg_ctl`, `pg_prove` no encontrados; `C:\Program Files\PostgreSQL`: `False` | \$0 (PostgreSQL) |
| **Playwright** | **NO instalado ni cacheado** | `playwright` no encontrado; `npx --no-install playwright --version` cancelado (paquete faltante `playwright@1.65.1`) | \$0 (Apache 2.0) |
| **Scoop** | **NO instalado** | `scoop` no encontrado | \$0 |

### 1.2 Auditoría de hardware y sistema operativo

| Recurso | Valor observado | Veredicto de capacidad |
|---|---|---|
| **Sistema operativo** | `Microsoft Windows 11 Home Single Language` (`10.0.26200`, Build `26200`, 64 bits) | Compatible mediante backend **WSL 2** (Windows 11 Home no incluye Hyper-V Manager nativo). |
| **Procesador y virtualización** | `AMD Ryzen 7 7435HS` (`8` núcleos físicos / `16` hilos lógicos), `VirtualizationFirmwareEnabled: True`, `HypervisorPresent: True` | **Apto sin bloqueos de BIOS/UEFI.** |
| **Memoria RAM** | `23,69 GB` totales / `8,66 GB` libres al momento del diagnóstico | **Suficiente.** Supera el mínimo recomendado por Supabase (`7 GB` libres para stack completo; `< 2 GB` excluyendo contenedores no esenciales). |
| **Almacenamiento (Unidad `C:`)** | `474,72 GB` totales / **`178,84 GB` libres** | **Amplio margen** frente a los `~8–15 GB` requeridos por WSL 2 + motor de contenedores + imágenes Supabase + opcional Chromium. |

---

## 2. REQUISITOS FALTANTES (INSTALACIÓN GRATUITA BAJO AUTORIZACIÓN)

Para habilitar la validación SQL/pgTAP real en esta estación faltan únicamente **dos prerrequisitos del sistema operativo/contenedores** más la ejecución bajo demanda de **Supabase CLI** (sin añadirla a `package.json`):

1. **Habilitar WSL 2 (Ubuntu):** obligatorio en Windows 11 Home para ejecutar contenedores Linux sin licencia comercial. Requiere permisos de administrador y un reinicio del equipo.
2. **Instalar un motor de contenedores compatible con Docker API (elegir UNA opción gratuita):**
   - **Opción A recomendada (100% Open Source, Apache 2.0, sin restricciones comerciales futuras):** **Rancher Desktop** configurado con motor `dockerd (moby)` sobre WSL 2, o bien **Docker Engine CE** instalado directamente dentro de Ubuntu WSL 2.
   - **Opción B (gratuita para uso personal, académico y pymes):** **Docker Desktop Personal** sobre backend WSL 2.
3. **Supabase CLI bajo demanda (`npx supabase`):** no requiere instalación permanente ni modificación de `package.json`; se descarga temporalmente en caché de `npx` al invocar `npx supabase ...` (o puede instalarse fuera del proyecto con Scoop/binario).
4. **Opcional — Playwright:** solo si se desea ejecutar `tests/e2e/browser-e2e.playwright.mjs` en Chromium real; se puede invocar fuera de `package.json` sin coste, sujeto a la restricción de CSP descrita en la Sección 3.

> **No se requiere instalar PostgreSQL ni `pg_prove` en Windows:** el contenedor oficial `supabase/postgres` incluye PostgreSQL, `pgcrypto`, `pgTAP`, `psql` y `pg_prove`, accesibles mediante `npx supabase test db` o `docker exec`.

---

## 3. COMPATIBILIDAD DEL ENTORNO Y HALLAZGOS CRÍTICOS

1. **Windows 11 Home y virtualización:** `VirtualizationFirmwareEnabled: True` y `HypervisorPresent: True` confirman que el hardware soporta WSL 2 inmediatamente tras `wsl --install`. No existe bloqueo de firmware.
2. **Evaluación de `npx supabase` sin contaminar `package.json`:**
   - Viable y recomendada para coste cero y cero cambios en `package.json`/`package-lock.json`.
   - Confirmado con `npx --no-install` que `supabase` no está cacheado hoy (`supabase@3.3.0` disponible en registro npm oficial). Al autorizarse su ejecución, `npx supabase init` creará `supabase/config.toml` y `npx supabase start` levantará el stack completo local en `127.0.0.1:54321` (API) y `127.0.0.1:54322` (PostgreSQL).
3. **`.gitignore` y artefactos efímeros locales:**
   - Se verificó en `.gitignore` que actualmente **no ignora `/.supabase` ni `/supabase/.temp`**. Antes de ejecutar `npx supabase start`, conviene vigilar `git status` (o añadir dichas rutas cuando se autorice) para evitar incluir archivos temporales de CLI en futuros commits.
4. **Compatibilidad CSP de Next.js con Supabase Local (`src/lib/securityHeaders.ts`):**
   - `buildContentSecurityPolicy()` permite en `connect-src` e `img-src` únicamente `https://*.supabase.co` y `wss://*.supabase.co` (líneas `26` y `28`).
   - **Impacto real:** esto **NO afecta** a PostgreSQL local, `pgTAP`, pruebas REST (`curl`/Node), `Vitest` ni `http-security-e2e.mjs --local-isolated`. **Sí bloqueará** peticiones desde el navegador real (Playwright o pruebas manuales de `ChatWidget`/Storage) si se conecta Next.js a `http://127.0.0.1:54321` sin ampliar temporalmente la CSP local para `http://127.0.0.1:54321 ws://127.0.0.1:54321` (cambio **no realizado** en esta fase por restricción de no tocar código de la aplicación).
5. **Aviso de Node.js 20 en `@supabase/supabase-js`:**
   - Node `v20.20.2` es funcional hoy (`Vitest 73/73`, `next build` y `HTTP E2E 7/7` aprueban), aunque `@supabase/supabase-js` emite advertencia de deprecación para Node 20. Como ya existe `nvm`, migrar más adelante a Node 22 LTS tiene coste \$0.
6. **Diferencia clave de privilegios entre Supabase Local (Docker) y Supabase Cloud:**
   - En el contenedor local de Supabase, el rol `postgres` suele poseer privilegios de superusuario/dueño más amplios que el rol `postgres` de Supabase Cloud (`rolsuper = false`).
   - Por ello, la validación local confirma **sintaxis SQL real, orden de migraciones, `pgcrypto`/`digest()`, RLS con `SET LOCAL ROLE anon/authenticated`, triggers Escrow, políticas Storage y los 22 casos `pgTAP`**, pero **no sustituye** la prueba final de ownership de `supabase db push` contra un proyecto Supabase Cloud gratuito (cuando corresponda pasar a Staging).

---

## 4. ARQUITECTURA LOCAL PROPUESTA (AISLADA Y COSTE \$0)

```text
+-----------------------------------------------------------------------+
|  ESTACIÓN LOCAL WINDOWS 11 HOME (100% OFFLINE RESPECTO A PRODUCCIÓN)  |
|                                                                       |
|  [WSL 2 + Rancher Desktop (dockerd) o Docker Desktop Personal]        |
|   ├── supabase_db (PostgreSQL + pgcrypto + pgTAP + psql/pg_prove)     |
|   │     Puerto local: 127.0.0.1:54322 (solo loopback)                 |
|   ├── supabase_kong + postgrest (REST API) : 127.0.0.1:54321          |
|   ├── supabase_auth (GoTrue local)                                    |
|   ├── supabase_storage (Storage API local)                            |
|   └── supabase_realtime (WebSocket local, publicación public.messages)|
|       (Opcional: -x studio,logflare,vector,imgproxy,edge-runtime)     |
|                                                                       |
|  [Host Windows — Node v20.20.2]                                       |
|   ├── npx supabase (orquestador CLI temporal, fuera de package.json)  |
|   ├── npm test (Vitest 7/7, 73/73)                                    |
|   ├── node tests/e2e/http-security-e2e.mjs --local-isolated (7/7)     |
|   └── (Opcional) Playwright Chromium contra Next.js con env efímero   |
+-----------------------------------------------------------------------+
          X  CERO conexión a .env.local ni a Supabase remoto  X
```

- **Aislamiento total de credenciales:** `.env.local` **no se lee ni se modifica**. Las pruebas contra Supabase local utilizan exclusivamente las llaves efímeras determinísticas generadas localmente por `npx supabase status` en variables de entorno de sesión (`$env:NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321"`, etc.).

---

## 5. COMPATIBILIDAD DE MIGRACIONES Y MATRIZ DE VALIDACIÓN (10 PUNTOS)

### 5.1 Qué se prueba localmente vs qué requiere intervención manual

| Tipo de operación | Archivos involucrados | ¿Se prueba localmente en Docker? | Comportamiento en Supabase Local vs Cloud |
|---|---|---|---|
| **Migraciones ordinarias (`public.*`)** | `20260827000000` → `20261022000000` → `20261114000001` → `20261123000001` | **Sí (100% automático vía `npx supabase db reset`)** | En local `db reset` recrea la BD desde cero y aplica las 4 en orden estricto. |
| **Script privilegiado Auth (`auth.users`)** | `supabase/privileged/01_auth_user_profile_trigger.sql` | **Sí (manual/scriptable vía `docker exec ... psql`)** | **Requiere paso explícito tras `db reset`** porque está fuera de `supabase/migrations/`. En Cloud se ejecuta en *Dashboard > SQL Editor* (o Auth Hook). |
| **Script privilegiado Storage (`storage.*`)** | `supabase/privileged/02_storage_buckets_and_policies.sql` | **Sí (manual/scriptable vía `docker exec ... psql`)** | **Requiere paso explícito tras `db reset`**. En Cloud se ejecuta en *Dashboard > SQL Editor* o *Storage UI*. |
| **Suite de 22 pruebas `pgTAP`** | `supabase/tests/01_rls_escrow_storage_security.sql` | **Sí (100% real tras aplicar Etapa 1 + Etapa 2)** | Corre dentro de `BEGIN ... ROLLBACK` dejando la BD limpia. |
| **Restricción de ownership `rolsuper = false` de `supabase db push`** | Todas las migraciones | **Parcial (requiere simular rol no-superuser o validar luego en Staging Cloud)** | El contenedor local usa `postgres` superusuario; para simular Cloud localmente se puede verificar además con un rol restringido de prueba sin superusuario. |

### 5.2 Cobertura de los 10 objetivos de validación

1. **Instalación desde base de datos limpia:** cubierta por `npx supabase db reset` (destruye y reconstruye la BD local en cero).
2. **Secuencia completa de migraciones (`20260827000000 → 20261022000000 → 20261114000001 → 20261123000001`):** ejecutada automáticamente por `db reset` sin modificar timestamps históricos ni reejecutar `20261022000000` dos veces.
3. **Migraciones privilegiadas de Auth y Storage:** aplicadas inmediatamente después mediante `docker exec -i <db_container> psql -U postgres -d postgres -v ON_ERROR_STOP=1` sobre `01_auth_user_profile_trigger.sql` y `02_storage_buckets_and_policies.sql`.
4. **Resolución de `pgcrypto` y `digest()`:** verificada en el preflight de `20261123000001` (`extensions` / `public`, `USAGE`, `EXECUTE`) y en ejecución real durante la transición `delivered -> completed` (caso `pgTAP #20`).
5. **Inclusión de `public.messages` en `supabase_realtime`:** verificada consultando `pg_publication_tables` (`pubname = 'supabase_realtime'`, `tablename = 'messages'`) y comprobando idempotencia si se reejecuta el bloque de `20260827000000`.
6. **Políticas RLS con roles `anon` y `authenticated`:** verificadas en vivo mediante `SET LOCAL ROLE anon` y `SET LOCAL ROLE authenticated` (casos `pgTAP #4–#14` y `#16–#22`) y consultas directas a `pg_policies` / `information_schema.column_privileges`.
7. **Transiciones de estado de Escrow:** verificadas mediante `public.transition_escrow_status(...)` (rechazo de `pending -> completed`, bloqueo de `UPDATE` directo, bloqueo de `funds_held` para comprador, orden `trg_10` antes de `trg_20` y hash no nulo tras `DELETE FROM auth.users`).
8. **Permisos de Storage:** verificados mediante inspección de `storage.buckets` (`5242880`, MIME `image/jpeg`, `image/png`, `image/webp`), casos `pgTAP #8` (bloqueo `anon`) y `#19` (path traversal / `.svg`), más prueba HTTP contra `http://127.0.0.1:54321/storage/v1/...`.
9. **Integridad de tablas y restricciones:** verificada consultando `information_schema.tables`, `pg_constraint` (`ON DELETE CASCADE` / `ON DELETE SET NULL`, `CHECK` de estados Escrow), `pg_trigger` y `pg_proc` (`prosecdef`, `proconfig`).
10. **Ejecución de las 22 pruebas `pgTAP`:** ejecutadas directamente contra PostgreSQL local con salida TAP `1..22` y código de retorno `0`.

---

## 6. PROCEDIMIENTO DE EJECUCIÓN Y COMANDOS REPRODUCIBLES (SOLO GUÍA — NO EJECUTADOS)

> **Advertencia:** Ninguno de los comandos de instalación o ejecución Docker/Supabase mostrados a continuación ha sido ejecutado todavía. Deben correrse únicamente cuando decidas autorizarlos.

### Paso 1 — Instalar prerrequisitos gratuitos en Windows 11 Home (PowerShell como Administrador)

```powershell
# 1. Instalar WSL 2 con Ubuntu (100% gratuito, incluido en Windows 11)
wsl --install -d Ubuntu
# IMPORTANTE: Reiniciar Windows tras finalizar este comando.
```

Tras reiniciar y completar el usuario inicial de Ubuntu en WSL 2, elegir **UNA** de estas dos opciones gratuitas para contenedores:

```powershell
# OPCIÓN A (100% Open Source Apache 2.0, sin límite comercial): Rancher Desktop
winget install --id SUSE.RancherDesktop -e
# Al abrir Rancher Desktop por primera vez:
#   - Container Engine: seleccionar "dockerd (moby)" (NO containerd)
#   - Kubernetes: DESACTIVAR (ahorra >1,5 GB RAM)

# OPCIÓN B (Gratuita para uso personal/académico/pyme): Docker Desktop Personal
# winget install --id Docker.DockerDesktop -e
```

Verificar que Docker responde en PowerShell normal:

```powershell
docker --version
docker info
```

### Paso 2 — Inicializar y levantar Supabase local (perfil liviano, sin tocar `package.json` ni `.env.local`)

```powershell
# Desde la raíz del repositorio (rama hardening/sync-market)
# 1. Generar supabase/config.toml sin enlazar ningún proyecto remoto
npx supabase init

# 2. Levantar el stack local excluyendo servicios prescindibles para ahorrar RAM
#    (mantiene Postgres, PostgREST, GoTrue Auth, Storage y Realtime)
npx supabase start -x studio,logflare,vector,imgproxy,edge-runtime,mailpit

# 3. Ver endpoints y llaves EFÍMERAS locales (no usar ni tocar .env.local)
npx supabase status
```

### Paso 3 — Validar base limpia, las 4 migraciones y los 2 scripts privilegiados

```powershell
# 1. Recrear BD limpia y aplicar en orden 20260827000000 -> 20261022000000 -> 20261114000001 -> 20261123000001
npx supabase db reset --no-seed

# 2. Identificar el contenedor PostgreSQL local
$DB_CONTAINER = (docker ps --filter "name=supabase_db_" --format "{{.Names}}" | Select-Object -First 1)
Write-Output "Contenedor DB local: $DB_CONTAINER"

# 3. Aplicar Etapa 2 (scripts privilegiados Auth y Storage) con detención inmediata ante error
Get-Content -Raw supabase\privileged\01_auth_user_profile_trigger.sql | docker exec -i $DB_CONTAINER psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content -Raw supabase\privileged\02_storage_buckets_and_policies.sql | docker exec -i $DB_CONTAINER psql -U postgres -d postgres -v ON_ERROR_STOP=1
```

### Paso 4 — Inspeccionar Realtime, `pgcrypto`, RLS, ACL por columna y buckets

```powershell
$AUDIT_SQL = @"
SELECT e.extname, n.nspname AS schema_name
FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace
WHERE e.extname IN ('pgcrypto', 'pgtap');

SELECT pubname, schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime';

SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('product-images', 'avatars');

SELECT schemaname, tablename, policyname, permissive, cmd, roles
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY 1, 2, 3;

SELECT grantee, table_name, column_name, privilege_type
FROM information_schema.column_privileges
WHERE table_schema = 'public' AND table_name = 'profiles'
  AND grantee IN ('anon', 'authenticated')
ORDER BY 1, 3, 4;
"@
$AUDIT_SQL | docker exec -i $DB_CONTAINER psql -U postgres -d postgres -v ON_ERROR_STOP=1
```

### Paso 5 — Ejecutar las 22 pruebas reales de seguridad `pgTAP`

```powershell
# Opción 1 (directa vía psql dentro del contenedor, sin requerir pg_prove en host Windows)
Get-Content -Raw supabase\tests\01_rls_escrow_storage_security.sql | docker exec -i $DB_CONTAINER psql -U postgres -d postgres -v ON_ERROR_STOP=1

# Opción 2 (vía runner oficial de Supabase CLI)
npx supabase test db
```

### Paso 6 — Ejecutar pruebas de aplicación ya disponibles y apagar el entorno local

```powershell
# Pruebas locales existentes (Vitest + HTTP E2E aislado contra stub loopback)
npm test
node tests/e2e/http-security-e2e.mjs --local-isolated

# Opcional (solo si se autoriza prueba de navegador Playwright y ajuste CSP local):
# npx playwright install chromium
# $env:STAGING_BASE_URL = "http://127.0.0.1:3000"
# node -e "import('./tests/e2e/browser-e2e.playwright.mjs').then(m => m.runPlaywrightSecuritySuite())"

# Detener contenedores y liberar RAM (sin borrar volúmenes) o con --no-backup para limpiar todo
npx supabase stop --no-backup
```

---

## 7. CONTROL DE COSTES, LÍMITES Y ALTERNATIVAS GRATUITAS

### 7.1 Matriz de costes y consumo estimado

| Herramienta / Componente | Coste | Licencia / Condición | Disco estimado | RAM estimada |
|---|---|---|---|---|
| **WSL 2 + Ubuntu** | **\$0** | Incluido en Windows 11 Home | `~2–3 GB` | `~0,5–1 GB` |
| **Rancher Desktop (`dockerd`, sin K8s)** *(o Docker Engine en WSL 2)* | **\$0** | Apache 2.0 (libre para academia y uso comercial) | `~1,5–2 GB` | `~0,5–1 GB` |
| **Docker Desktop Personal** *(alternativa)* | **\$0** | Gratuita para uso personal, educación y empresas `< 250` empleados y `< US$10M` | `~2–3 GB` | `~1–1,5 GB` |
| **Supabase CLI (`npx supabase`)** | **\$0** | MIT / Open Source | `~80–120 MB` (caché npm) | `< 100 MB` |
| **Imágenes Docker Supabase (perfil `-x`)** | **\$0** | Apache 2.0 / PostgreSQL / MIT | `~3,5–5 GB` (`~6–8 GB` stack completo) | `~1,5–2,5 GB` (`~4–6 GB` stack completo) |
| **Vitest (`package.json`)** | **\$0** | MIT (ya instalado) | `0 MB` adicionales | `< 300 MB` |
| **Playwright + Chromium (opcional)** | **\$0** | Apache 2.0 | `~450–600 MB` | `~300–600 MB` |
| **TOTAL MÁXIMO ESTIMADO** | **\$0** | **100% gratuito** | **`~8–14 GB`** *(hay `178,84 GB` libres)* | **`~2,5–4,5 GB`** *(perfil `-x`, hay `8,66 GB` libres)* |

### 7.2 Límites técnicos del entorno local gratuito
- Funciona únicamente mientras el equipo local esté encendido y con WSL 2 + motor de contenedores activos.
- No replica automáticamente límites de red cloud, certificados TLS reales, WAF ni *rate limiting* distribuido (`H-07`).
- No reproduce con exactitud `rolsuper = false` de `postgres` en Supabase Cloud a menos que se agregue una prueba adicional bajo un rol no superusuario.

### 7.3 Servicios que podrían generar costes inesperados (EVITAR)
- **Supabase Pro / Team / add-ons cloud:** compute dedicado, PITR, exceso de proyectos activos más allá de los 2 proyectos del Free Tier, custom domains o exceso de egresos.
- **Docker Pro / Team / Business:** si se adoptara Docker Desktop en una organización comercial por encima de los umbrales de Docker Personal (por eso se recomienda **Rancher Desktop** o **Docker Engine CE en WSL 2**).
- **Vercel Pro, Upstash Redis pago, Cloudflare paid add-ons o servicios cloud con tarjeta vinculada sin tope de \$0.**

### 7.4 Alternativas gratuitas si algún componente no pudiera ejecutarse localmente
1. **Si WSL 2 o Docker fallaran por restricciones del equipo (Plan B local — alcance parcial):** instalar **PostgreSQL 15/16 nativo en Windows** (`winget install PostgreSQL.PostgreSQL.15`, \$0), crear esquemas mínimos stub `auth` y `storage` y probar las migraciones `public.*`. *Limitación:* no incluye GoTrue, Storage API, PostgREST ni Realtime reales, y compilar `pgTAP` nativamente en Windows es más complejo que usar la imagen Linux de Supabase.
2. **Si no se desea instalar contenedores en Windows (Plan C CI gratuito — alcance SQL completo):** ejecutar el mismo flujo `supabase start` + `db reset` + `supabase/privileged/*` + `01_rls_escrow_storage_security.sql` dentro de un workflow gratuito de **GitHub Actions (`ubuntu-latest`)**, que ya trae Docker preinstalado sin coste (2.000 minutos/mes gratis en repositorios privados; sin coste en públicos) y totalmente aislado de producción.

---

## 8. RIESGOS, LIMITACIONES Y PRÓXIMOS PASOS

### 8.1 Riesgos y limitaciones vigentes
1. **Ninguna migración SQL ni caso `pgTAP` ha sido ejecutado todavía contra PostgreSQL real:** el estado actual de las migraciones y de `01_rls_escrow_storage_security.sql` sigue siendo **verificado únicamente de forma estática** hasta instalar WSL 2 + contenedor y correr el Paso 3–5.
2. **Riesgo de permisos `extensions` en `pgTAP` (`R-04`):** al ejecutar los 22 casos `pgTAP` localmente se podrá comprobar por primera vez si `SET LOCAL ROLE anon` dispone de `USAGE ON SCHEMA extensions` en la imagen `supabase/postgres`.
3. **CSP local para pruebas de navegador:** mientras `src/lib/securityHeaders.ts` no incluya `http://127.0.0.1:54321` / `ws://127.0.0.1:54321` en modo no-producción, las pruebas de navegador real contra Supabase local verán bloqueos CSP en `connect-src`/`img-src` (no afecta pruebas SQL, `pgTAP`, `Vitest` ni `http-security-e2e.mjs --local-isolated`).
4. **Limpieza de Git tras `supabase init`:** verificar que `.supabase/` y archivos temporales no queden preparados para commit.

### 8.2 Próximos pasos ordenados
1. Autorizar e instalar **WSL 2 (`wsl --install -d Ubuntu`)** y reiniciar Windows.
2. Instalar **Rancher Desktop** (modo `dockerd (moby)`, Kubernetes desactivado) o **Docker Desktop Personal** (coste \$0).
3. Autorizar la ejecución local de `npx supabase init`, `npx supabase start -x studio,logflare,vector,imgproxy,edge-runtime,mailpit`, `npx supabase db reset --no-seed`, los 2 scripts de `supabase/privileged/` y `supabase/tests/01_rls_escrow_storage_security.sql`.
4. Registrar la evidencia real (`22/22 pgTAP` + consultas de catálogo) en una fase de ejecución antes de plantear cualquier paso hacia Staging remoto.

---

## 9. DICTAMEN FINAL

**`LISTO CON REQUISITOS PENDIENTES`**

El equipo cuenta con hardware holgado (`AMD Ryzen 7 7435HS`, virtualización activa, `23,69 GB` RAM, `178,84 GB` libres en `C:`), `Node v20.20.2`/`npm`/`npx`, `winget`, `choco` y un procedimiento reproducible **100% gratuito (\$0)** y aislado de producción para validar PostgreSQL, las 4 migraciones, los 2 scripts privilegiados y los 22 casos `pgTAP`. Sin embargo, la ejecución real queda detenida por ausencia de **WSL 2** y un **motor de contenedores compatible con Docker** (Rancher Desktop o Docker Desktop Personal), los cuales no fueron instalados por respeto a las restricciones de esta fase. No se avanza a staging remoto ni a producción.
