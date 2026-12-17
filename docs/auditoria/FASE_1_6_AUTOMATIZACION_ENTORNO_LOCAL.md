# AGROMATCH — FASE 1.6: AUTOMATIZACIÓN DEL ENTORNO GRATUITO

**Fecha de ejecución:** 23 de noviembre de 2026  
**Rama Git y base:** `hardening/sync-market` (commit base `eab61a3`, historial y cambios previos preservados)  
**Presupuesto:** **\$0** (exclusivamente herramientas gratuitas y open source).  
**Política de seguridad aplicada:** cero conexiones a Supabase remoto, cero ejecuciones de `supabase db push`, cero modificaciones en producción, cero exposición de `.env.local`, cero commits/push y **cero instalaciones ejecutadas sin privilegios de Administrador ni autorización explícita**.

---

## 1. ESTADO INSPECCIONADO EN ETAPA 1 Y BLOQUEO DETECTADO

| Verificación en tiempo real | Resultado observado | Impacto en automatización |
|---|---|---|
| Privilegios de la sesión PowerShell | `IsAdministrator: False` | Impide ejecutar `wsl --install -d Ubuntu` e instaladores MSI de alcance máquina sin elevación UAC del usuario. |
| **WSL 2 (`wsl --status` / `wsl --list -v`)** | **NO instalado** (*"El Subsistema de Windows para Linux no está instalado. Para instalar, ejecute `wsl.exe --install`."*) | **Bloqueo directo Etapa 1:** requiere PowerShell como Administrador y **reinicio de Windows**. |
| **Rancher Desktop (`rdctl`, `docker`, `nerdctl`, rutas de instalación)** | **NO instalado** (`ProgramFiles: False`, `LocalAppData: False`) | **Requiere autorización explícita previa** del usuario antes de ejecutar `winget install --id SUSE.RancherDesktop -e`. |
| **Catálogo `winget` (`SUSE.RancherDesktop`)** | **Verificado en solo lectura:** `SUSE.RancherDesktop v1.25.0` (publicado `2026-11-05`, licencia **Apache-2.0**, MSI WiX, dependencia explícita `Microsoft.WSL`, soporte `rdctl start --wait`) | Paquete oficial gratuito confirmado y listo para instalar tras WSL 2 y autorización. |
| **Docker Desktop** | **NO instalado** (`False`) | No requerido al priorizar Rancher Desktop (`moby`) 100% Apache-2.0. |
| **Supabase CLI y `supabase/config.toml`** | `supabase`: `NOT FOUND`; `supabase/config.toml`: `False` | No se inicializó todavía para esperar a que Docker Moby esté operativo (Etapa 2). |

---

## 2. INSTALACIONES REALIZADAS E INTERVENCIONES MANUALES NECESARIAS

### 2.1 Instalaciones realizadas en esta ejecución
- **Ninguna (`0` instalaciones ejecutadas).** La automatización se detuvo exactamente en el punto de control definido por las reglas de la Etapa 1 (privilegios administrativos, reinicio obligatorio de WSL 2 y solicitud de autorización antes de ejecutar `winget install --id SUSE.RancherDesktop -e`).

### 2.2 Intervenciones manuales y autorizaciones requeridas para destrabar Etapas 1–3
1. **Intervención manual obligatoria #1 (Administrador + reinicio — WSL 2):** abrir una consola de **PowerShell como Administrador** y ejecutar:
   ```powershell
   wsl --install -d Ubuntu
   ```
   Luego **reiniciar Windows**, completar la creación del usuario inicial de Ubuntu cuando se abra la ventana de WSL y confirmar con `wsl --status` y `wsl --list -v` que `Ubuntu` corre en `VERSION 2`.
2. **Autorización explícita requerida #2 (instalación gratuita de Rancher Desktop):** tras confirmar WSL 2 operativo, autorizar la ejecución de:
   ```powershell
   winget install --id SUSE.RancherDesktop -e
   ```
   *(Aceptar el aviso UAC de Windows del instalador MSI `Rancher.Desktop.Setup.1.25.0.msi` si el sistema lo solicita).*
3. **Automatización inmediata posterior (Etapas 1b, 2 y 3 — ejecutable por el agente tras los puntos 1 y 2):**
   - Configurar Rancher Desktop con motor `moby` (`dockerd`) y Kubernetes desactivado (`rdctl set --container-engine.name moby --kubernetes.enabled=false` + `rdctl start --wait`).
   - Verificar `docker --version` y `docker info`.
   - Inicializar y levantar Supabase local vía `npx supabase` sin modificar `package.json`, aplicar las 4 migraciones + los 2 scripts de `supabase/privileged/` y correr los 22 casos de `supabase/tests/01_rls_escrow_storage_security.sql`.

---

## 3. CONFIGURACIÓN DE DOCKER Y SUPABASE (PENDIENTE — NO EJECUTADA)

- **Docker / Rancher Desktop (`moby`, K8s desactivado):** **PENDIENTE** (no instalado; `docker` no disponible).
- **Supabase local (`npx supabase`):** **PENDIENTE** (`supabase/config.toml` no creado aún; ningún contenedor levantado).
- **Perfil previsto al desbloquearse (Etapa 2):**
  - `npx supabase init` (sin enlazar proyecto remoto).
  - `npx supabase start -x studio,logflare,vector,imgproxy,edge-runtime,mailpit` (levanta únicamente PostgreSQL, Kong/PostgREST, GoTrue Auth, Storage y Realtime, evitando servicios opcionales).

---

## 4. MIGRACIONES EJECUTADAS Y RESULTADOS `pgTAP` (ETAPA 3 — NO EJECUTADA)

> **Declaración explícita de rigor:** **NINGUNA migración SQL, script privilegiado ni caso `pgTAP` fue ejecutado contra PostgreSQL real en esta sesión**, al no existir aún motor Docker/PostgreSQL local operativo.

| Elemento Etapa 3 | Estado actual | Evidencia |
|---|---|---|
| Migración `20260827000000_foundational_core_schema.sql` (base limpia + Realtime `messages`) | **NO EJECUTADA** | Bloqueada por ausencia de WSL 2 y Docker Moby. |
| Migración `20261022000000_market_prices_anonymized_and_escrow.sql` | **NO EJECUTADA** | Preservada intacta; pendiente de `npx supabase db reset`. |
| Migración `20261114000001_collaborative_price_board_privacy.sql` (`pgcrypto` + `digest()`) | **NO EJECUTADA** | Pendiente de ejecución en PostgreSQL real. |
| Migración `20261123000001_security_hardening_rls_escrow_storage.sql` (RLS + Escrow) | **NO EJECUTADA** | Pendiente de ejecución en PostgreSQL real. |
| `supabase/privileged/01_auth_user_profile_trigger.sql` | **NO EJECUTADA** | Pendiente de aplicación vía `docker exec ... psql`. |
| `supabase/privileged/02_storage_buckets_and_policies.sql` | **NO EJECUTADA** | Pendiente de aplicación vía `docker exec ... psql`. |
| Verificación en vivo de RLS (`anon`/`authenticated`), Escrow, Storage y `supabase_realtime` | **NO EJECUTADA** | Pendiente de contenedor PostgreSQL local. |
| Suite de **22 pruebas `pgTAP`** (`supabase/tests/01_rls_escrow_storage_security.sql`) | **NO EJECUTADA (`0/22`)** | Pendiente de Etapa 2 + Etapa 3. |

---

## 5. RESULTADOS DE VALIDACIÓN DE LA APLICACIÓN (ETAPA 4 — EJECUTADA REALMENTE)

Todas las validaciones locales independientes de Docker se ejecutaron íntegramente en esta sesión sobre la rama `hardening/sync-market`, sin modificar código ni funcionalidades:

| Verificación Etapa 4 | Comando ejecutado | Resultado real observado |
|---|---|---|
| **Pruebas unitarias y estáticas (Vitest)** | `npm test` | **APROBADO:** `7/7` archivos, **`73/73` pruebas** (`5.38 s`, `exit 0`) |
| **Linter (ESLint)** | `npm run lint` | **APROBADO:** `0` errores (`exit 0`) |
| **Comprobación de tipos (TypeScript)** | `npx tsc --noEmit` | **APROBADO:** `0` errores (`exit 0`) |
| **Build de producción (Next.js 16.3.0 Turbopack)** | `npm run build` | **APROBADO:** compilación `6.5 s`, TS `2.5 s`, `6/6` páginas estáticas en `851 ms` (`exit 0`) |
| **Suite HTTP E2E de seguridad aislada** | `node tests/e2e/http-security-e2e.mjs --local-isolated` | **APROBADO:** **`7/7` verificaciones HTTP** sobre `next start` + stub loopback `127.0.0.1` (`userCalls=6, refreshCalls=4`, **0 llamadas a Supabase remoto**, `exit 0`) |

---

## 6. ERRORES PENDIENTES Y CONTROL DE COSTES

### 6.1 Bloqueos y puntos pendientes
1. **Bloqueo principal (sistema/permisos):** `IsAdministrator: False` + WSL 2 no instalado + falta de autorización de instalación para `SUSE.RancherDesktop`.
2. **Validación SQL/pgTAP pendiente:** las 4 migraciones, los 2 scripts privilegiados y los 22 casos `pgTAP` siguen pendientes de ejecución real en PostgreSQL local.
3. **Advertencia informativa de Node 20:** `@supabase/supabase-js` continúa mostrando advertencia de deprecación para Node `v20.20.2` (no bloqueante; actualizable gratis a Node 22 LTS vía `nvm`).

### 6.2 Coste total verificado
- **Coste acumulado y proyectado:** **\$0**.
- **Stack seleccionado:** Windows WSL 2 + Ubuntu (\$0), Rancher Desktop `1.25.0` con Docker Engine Moby (Apache-2.0, \$0), Supabase CLI vía `npx supabase` (MIT, \$0), imágenes `supabase/postgres` con `pgTAP` (\$0) y Vitest (MIT, \$0). Cero servicios pagos, cero suscripciones y cero dependencias comerciales.

---

## 7. DIFERENCIAS ENTRE VALIDACIÓN LOCAL Y SUPABASE CLOUD

1. **Privilegios de `postgres`:** en Docker local `postgres` opera habitualmente con privilegios de superusuario/dueño más amplios que en Supabase Cloud (`rolsuper = false`). Por ello, validar en local demuestra corrección de SQL, `pgcrypto`/`digest()`, RLS (`anon`/`authenticated`), máquina de estados Escrow, políticas Storage y los 22 casos `pgTAP`, pero la comprobación definitiva de ownership de `supabase db push` corresponde a un proyecto Supabase Cloud aislado (Staging).
2. **Aplicación de scripts privilegiados:** en local se ejecutan con `docker exec -i <db_container> psql -U postgres`; en Supabase Cloud se ejecutan en *Dashboard > SQL Editor* (o mediante Auth Hooks / Storage UI).
3. **Red, TLS y CSP:** el entorno local opera sobre `127.0.0.1` en HTTP/WS sin WAF ni *rate limiting* distribuido (`H-07`), y la CSP de `src/lib/securityHeaders.ts` restringe el navegador a `https://*.supabase.co` y `wss://*.supabase.co`.

---

## 8. DICTAMEN FINAL

**`BLOQUEADO POR PERMISOS O REQUISITOS DEL SISTEMA`**

La Etapa 4 (aplicación: `Vitest 73/73`, `ESLint 0`, `TypeScript 0`, `next build` OK y `HTTP E2E 7/7` aislado) fue validada con éxito, pero las Etapas 1, 2 y 3 (WSL 2, Rancher Desktop/Docker Moby, Supabase local, migraciones y `22` pruebas `pgTAP`) permanecen bloqueadas porque esta sesión carece de privilegios de Administrador (`IsAdministrator: False`), WSL 2 requiere instalación administrativa y reinicio de Windows, y la instalación de `SUSE.RancherDesktop` requiere tu autorización expresa.
