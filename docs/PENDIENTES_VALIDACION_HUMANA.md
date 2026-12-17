# PENDIENTES DE VALIDACIÓN HUMANA, EVIDENCIA DE CAMPO Y DECISIONES DEL EQUIPO — AGROMATCH

**Proyecto:** AgroMatch — Informe de Proyecto de Título (`TIHI84`), Ingeniería en Informática, INACAP  
**Fecha de corte:** 23 de noviembre de 2026  
**Propósito:** Delimitar con transparencia académica y ética profesional qué datos primarios, diagramas manuales, verificaciones de entorno y decisiones estratégicas **requieren intervención humana directa del autor/equipo** y no pueden ni deben ser simulados por inteligencia artificial.

---

## 1. ESTADO DE RESOLUCIÓN TÉCNICA: QUÉ YA SE CORRIGIÓ EN EL REPOSITORIO VS. QUÉ SIGUE PENDIENTE DE VALIDACIÓN HUMANA

Durante las **Fases 1 a 1.6** ejecutadas en la rama `hardening/sync-market` el 23 de noviembre de 2026, varios hallazgos técnicos de auditorías previas (`V-07`, `V-09 parcial`, `V-10`, `V-11`) **ya fueron remediados en el código fuente y en las migraciones SQL locales**:
- **Ya resueltos localmente en código y pruebas (`73/73` Vitest + `7/7` HTTP E2E + `0` ESLint/TSC):**
  - Autorización real en servidor para `/admin` y `/api/admin/*` con cookies `HttpOnly`, renovación automática de JWT y protección CSRF (`src/proxy.ts`, `src/lib/serverAuth.ts`, `src/app/api/auth/session/route.ts`, `src/app/admin/page.tsx`).
  - Eliminación del `.update({ role: 'cliente' })` en `src/components/Sidebar.tsx`.
  - Corrección del texto de `src/components/EscrowAgreementModal.tsx` (aclara registro en estado `pending` sin custodia financiera real) y restricción del botón `🛡️ Acuerdo` solo al comprador en `src/components/ChatWidget.tsx` (`canInitiateAgreement`).
  - Eliminación total de `api.dicebear.com`, `unpkg.com/leaflet` y `placehold.co` en `src/`, reemplazados por avatares SVG locales (`src/lib/avatar.ts`) e iconos locales en `public/leaflet/*` y `public/images/no-image.svg`.
  - Implementación de `Content-Security-Policy` (CSP) y `Strict-Transport-Security` (HSTS en producción) en `src/lib/securityHeaders.ts` y `next.config.ts`.
  - Cadena completa de 4 migraciones SQL en `supabase/migrations/` (`20260827000000` -> `20261022000000` -> `20261114000001` -> `20261123000001`) + 2 scripts privilegiados en `supabase/privileged/` (`01_auth_user_profile_trigger.sql` y `02_storage_buckets_and_policies.sql`) + suite de 22 casos `pgTAP` en `supabase/tests/01_rls_escrow_storage_security.sql`.

Por consiguiente, lo que permanece pendiente **no es codificación del MVP**, sino las **6 categorías de validación humana** detalladas a continuación.

---

## 2. ENTREVISTAS DE VALIDACIÓN EN TERRENO (TAREA MANUAL DEL RESPONSABLE DEL PROYECTO — ESTA SEMANA)

> **Estado actual de evidencia:** **`PENDIENTE` ($N = 0$ entrevistas ejecutadas).** Las entrevistas serán realizadas **manualmente por el responsable del proyecto durante esta semana** siguiendo los guiones del repositorio. No se simulan respuestas ni se registran resultados hasta recibir las actas o tabulaciones reales.

| ID | Tarea del Responsable del Proyecto | Muestra y Sujetos Objetivo en Ñuble | Instrumento de Recolección Disponible | Evidencia Esperada al Completar | Estado Actual |
|---|---|---|---|---|---|
| **EMP-01** | Ejecutar prueba de usabilidad inicial cronometrada y registrar actas (`Evaluacion3_INACAP.pptx`, Fichas `3.1.2.3` y `3.1.3.4`). | `4` agricultores AFC y `3` compradores locales de Chillán / comunas vecinas. | Ficha de observación cronometrada (`Tiempo de publicación <= 90 s`, comprensión de Pizarra y Matriz CDM). | Actas firmadas o bitácora real de sesiones (`KPI-05` medido en terreno). | **Pendiente (a cargo del responsable esta semana)** |
| **EMP-02** | Realizar entrevistas presenciales/telefónicas sobre Disposición a Pagar (`WTP`), ticket promedio, frecuencia y riesgo de evasión (*bypass* por WhatsApp). | Muestra piloto recomendada esta semana: mínimo `N >= 10` (meta puerta *Go/No-Go* Sprint 7: **$N \ge 30$**, `>= 15` productores + `>= 15` compradores HORECA/verdulerías). | Guiones semiestructurados en `investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md` (12 preguntas productores + 12 preguntas compradores). | Planilla anonimizada con respuestas tabuladas y resumen empírico fechado (o declaración de hipótesis *Go/No-Go* para Sprint 7). | **Pendiente (a cargo del responsable esta semana)** |

---

## 3. CONSTRUCCIÓN E INSERCIÓN MANUAL DE LOS 13 DIAGRAMAS (TAREA DEL RESPONSABLE DEL PROYECTO)

> **Estado actual de evidencia:** **`PENDIENTE` (`0 / 13` diagramas insertados).** Ningún diagrama fue generado por IA. Los **13 diagramas** serán elaborados manualmente por el responsable del proyecto siguiendo exactamente las especificaciones de `docs/GUIA_DIAGRAMAS_MANUALES_AGROMATCH.md` (sin alterar dichas especificaciones):

- [ ] **`DIAG-01` — Figura 2.1:** Diagrama ArchiMate 3.2 / TOGAF de Arquitectura Empresarial y Ecosistema B2B de AgroMatch en Ñuble (Indicadores `1.1.1.1`, `1.1.5.11`, `1.1.5.12` — Cap. 2, Sec. 2.4.2).
- [ ] **`DIAG-02` a `DIAG-05` — Figuras 10.1, 10.2, 10.3 y 10.4:** 4 Diagramas BPMN 2.0 de los procesos principales y subprocesos de negocio (Indicador `2.1.2.3` — Cap. 10, Sec. 10.1–10.4).
- [ ] **`DIAG-06` y `DIAG-07` — Figuras 11.1 y 11.2:** Diagramas UML 2.5.1 de Casos de Uso y de Componentes actualizados al código post-hardening (Indicadores `2.1.2.4`, `1.1.4.9` — Cap. 11, Sec. 11.1–11.2).
- [ ] **`DIAG-08` — Figura 11.3:** Diagrama de Topología de Comunicaciones en 3 anillos con `CSP`/`HSTS` y cookies `HttpOnly` (Indicadores `2.1.2.6`, `1.1.4.9` — Cap. 11, Sec. 11.3).
- [ ] **`DIAG-09` — Figura 11.4:** Diagrama de Diseño de Infraestructura Cloud en 4 niveles (`RPO 24 h` Fase 1 vs. `PITR` escalamiento) (Indicador `2.1.2.7` — Cap. 11, Sec. 11.4).
- [ ] **`DIAG-10` — Figura 11.5:** Diagrama de Arquitectura General (Hardware, Software e Infraestructura TI) (Indicadores `2.1.2.8`, `1.1.4.9`, `1.1.4.10` — Cap. 11, Sec. 11.5).
- [ ] **`DIAG-11` — Figura 12.1:** Diagrama MER *Crow's Foot* con las 8 tablas versionadas + `business_matches` `[Diseñada]` y vínculo discontinuo **sin FK** hacia `market_prices_anonymized` (Indicador `2.1.2.5` — Cap. 12, Sec. 12.1).
- [ ] **`DIAG-12` — Figura 16.1:** Diagrama de Flujo de Continuidad Operacional, DRP y Escalamiento `SEV-1..SEV-4` (Indicadores `2.1.5.14`, `2.1.5.15` — Cap. 16, Sec. 16.2.2).
- [ ] **`DIAG-13` — Figura 18.1:** Carta Gantt de Semanas 1 a 16 con fechas reales (`10 ago` a `23 nov 2026`), línea de corte en Semana 10, ruta crítica y diamante *Go/No-Go* (Indicadores `2.1.6.16`, `1.1.3.8` — Cap. 18, Sec. 18.1).

---

## 4. VALIDACIONES TÉCNICAS: AUTOMATIZABLES SIN INTERVENCIÓN HUMANA VS. PENDIENTES CON INTERVENCIÓN HUMANA

### 4.1 Validaciones técnicas ejecutables sin intervención humana (Comandos exactos)

Estas 5 verificaciones locales no requieren permisos de Administrador, Docker ni acceso a Supabase remoto; ya fueron ejecutadas en `hardening/sync-market` y pueden re-ejecutarse en cualquier momento con los siguientes comandos en PowerShell desde la raíz del proyecto:

```powershell
# 1. Suite unitaria y de integración (Vitest: 7 archivos, 73 pruebas)
npm test

# 2. Análisis estático (ESLint 9)
npm run lint

# 3. Verificación estricta de tipos (TypeScript 5)
npx tsc --noEmit

# 4. Compilación de producción (Next.js 16.3.0 Turbopack)
npm run build

# 5. Suite E2E HTTP de seguridad aislada contra loopback 127.0.0.1 (7 verificaciones HTTP, 0 llamadas remotas)
node tests/e2e/http-security-e2e.mjs --local-isolated
```

### 4.2 Validaciones técnicas que requieren intervención humana (Administrador, consola remota o navegador)

| ID | Verificación Técnica Pendiente | Por Qué Requiere Intervención Humana | Comandos e Instrucciones Exactas para el Responsable | Estado Actual |
|---|---|---|---|---|
| **TEC-01 (`Fase 1.6`)** | Ejecución real de las **4 migraciones SQL**, los **2 scripts privilegiados** (idempotentes) y las **22 pruebas `pgTAP`** (`supabase/tests/01_rls_escrow_storage_security.sql`) contra PostgreSQL local (`$0`). | La sesión estándar carece de privilegios de Administrador (`IsAdministrator: False`), **WSL 2 no está instalado** (requiere reinicio de Windows), `supabase/config.toml` aún no existe (`Test-Path` = `False`) y **Rancher Desktop (`SUSE.RancherDesktop v1.25.0`)** requiere autorización UAC. | Ver **Sección 4.3 (`Procedimiento TEC-01 definitivo`)** más abajo. *(Ambos scripts de `supabase/privileged/` son idempotentes y seguros para re-ejecución mediante `DROP TRIGGER IF EXISTS`, `ON CONFLICT DO UPDATE` y `DROP POLICY IF EXISTS`).* | **Preparada en SQL / No ejecutada aún (`0/22` `pgTAP`)** |
| **TEC-02 (`V-09 / V-12`)** | Inspección de **solo lectura** de la instancia Supabase remota actual (políticas RLS activas en `public.profiles` y región AWS efectiva). | Las reglas de preservación prohíben conectarse o modificar la base de datos remota desde el entorno automatizado. | Ingresar al panel web de Supabase Dashboard (modo lectura): (1) anotar la región física AWS (ej. `sa-east-1` o `us-east-1`) para la Tabla 8.3; (2) revisar las políticas RLS activas de `public.profiles` y `supabase_migrations.schema_migrations`. | **Pendiente** |
| **TEC-03 (`PRU-15 / 16 / 17`)** | Medición empírica de **Lighthouse 4G**, accesibilidad **WCAG 2.1 AA (`axe-core`)** y suite Playwright de navegador (`tests/e2e/browser-e2e.playwright.mjs`). | Requiere navegador Chromium con perfil de red simulado o `@playwright/test` instalado en Staging (no incluido en `package.json` para preservar dependencias). | En Chrome DevTools sobre `npm run build; npm run start` (o URL de Staging), ejecutar auditoría Lighthouse (Mobile, Performance + Accessibility) sobre `/` y `/dashboard` y exportar reporte JSON/HTML. Para Staging con Playwright: `npx playwright install chromium` y ejecutar `tests/e2e/browser-e2e.playwright.mjs`. | **Pendiente (No ejecutada aún)** |

### 4.3 Procedimiento `TEC-01` Definitivo (PowerShell + WSL 2 + Rancher Desktop Moby)

> **Nota de verificación previa:** `Test-Path supabase\config.toml` arrojó `False` (proyecto aún no inicializado con Supabase CLI), por lo que el bloque incluye comprobación condicional antes de `npx supabase init`. Además, `npm run build` fue verificado el `24-11-2026` (`exit code 0`, `Next.js 16.3.0 Turbopack`, compilación `7,4 s`, TypeScript `2,6 s`, `6/6` páginas estáticas en `905 ms`, `11` rutas).

**Etapa 1 — Requiere PowerShell como Administrador (luego reiniciar Windows):**
```powershell
wsl --install -d Ubuntu
```
*(Reiniciar Windows al finalizar; al abrirse la consola de Ubuntu, crear el usuario/contraseña UNIX y verificar en PowerShell normal con `wsl --status` y `wsl --list -v` que `Ubuntu` esté en versión `2`).*

**Etapa 2 — Instalación de Rancher Desktop (PowerShell normal; aceptará aviso UAC de Windows):**
```powershell
winget install --id SUSE.RancherDesktop -e
```

**Etapa 3 — Configuración de Moby, arranque de Supabase local, scripts privilegiados y `22` pruebas `pgTAP` (en una nueva ventana de PowerShell normal en la raíz del proyecto):**
```powershell
# 1. Configurar Rancher Desktop con motor Docker Moby (sin Kubernetes) y esperar arranque
rdctl set --container-engine.name moby --kubernetes.enabled=false
rdctl start --wait
docker info --format "{{.ServerVersion}}"

# 2. Inicializar Supabase CLI solo si aún no existe supabase/config.toml
if (-not (Test-Path "supabase\config.toml")) { npx supabase init }

# 3. Levantar servicios esenciales de Supabase local y aplicar las 4 migraciones
npx supabase start -x studio,logflare,vector,imgproxy,edge-runtime,mailpit
npx supabase db reset

# 4. Detectar automáticamente el contenedor PostgreSQL real (sin marcador manual)
$dbContainer = (docker ps --filter "name=^supabase_db_" --format "{{.Names}}" | Select-Object -First 1).Trim()
if (-not $dbContainer) { throw "No se encontró contenedor PostgreSQL activo (supabase_db_*)." }
Write-Host "Contenedor PostgreSQL detectado: $dbContainer"

# 5. Aplicar los 2 scripts privilegiados (idempotentes, preservando UTF-8 sin re-codificación PowerShell)
cmd /c "docker exec -i $dbContainer psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase\privileged\01_auth_user_profile_trigger.sql"
cmd /c "docker exec -i $dbContainer psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase\privileged\02_storage_buckets_and_policies.sql"

# 6. Ejecutar la suite de 22 pruebas pgTAP
npx supabase test db
```

---

## 5. REFERENCIAS Y AFIRMACIONES PENDIENTES DE VERIFICACIÓN DOCUMENTAL

- [ ] **`V-02` (Cifras heredadas `81,5 %` pequeña agricultura y `150 %–300 %` márgenes de intermediación — INIA Quilamapu N.° 45, 2021):** Confirmar si el equipo posee el ejemplar PDF original del *Informativo INIA Quilamapu N.° 45*. Si no se posee el PDF primario, **no utilizar esas dos cifras en las diapositivas de la defensa oral** y emplear exclusivamente los datos oficiales verificados en este informe: **`75,0 %` de UPA $< 20\text{ ha}$** (INE, 2022), **`69,31 %` de valor origen Ñuble transado en Santiago** y **`7,66 %` de origen local declarado en Agro Chillán** (ODEPA, 2025).
- [ ] **`V-03` (Tutorial guiado en diapositivas `Evaluacion3_INACAP.pptx`):** Retirar de las láminas de presentación la afirmación de que el MVP actual incluye un *"tutorial guiado integrado"*, ya que no existe en `src/`. Presentarlo honestamente como mejora UX proyectada para el Sprint 8.
- [ ] **`V-08` (Enlaces secundarios en `Links.txt`):** Confirmar que el video de YouTube y la nota de `radiofavorita.cl` quedan descartados de la bibliografía formal (las 51 fuentes APA 7 de `docs/BIBLIOGRAFIA_VERIFICADA.md` ya cubren el 100 % de las citas del informe).

---

## 6. DECISIONES INSTITUCIONALES Y DEL EQUIPO ANTES DE LA ENTREGA

1. **Completar datos administrativos de portada (`V-01`):**
   - Nombre y apellidos del **Académico Guía oficial** de la asignatura *Proyecto de Título (`TIHI84`)*.
   - **Sección** exacta de la asignatura y confirmación de si la entrega se presenta de forma unipersonal (*Maximiliano Inostroza Daza*, con rotación/consolidación de los 3 roles del equipo) o si deben registrarse otros integrantes en la portada oficial de la plantilla ABPro Unidad 2.
   - **Fecha oficial de entrega** en plataforma AAI (antes de las 23:00 hrs del día agendado).
2. **Alineación del discurso sobre el Modelo de Negocio (Comisión del 1 % y Sostenibilidad Transaccional — `V-05`):**
   - Conforme a la definición del proyecto, AgroMatch es un **marketplace B2B de registro gratuito y sin suscripciones mensuales obligatorias**, cuya formulación base plantea una **comisión del 1 % por transacción** (y contempla una eventual suscripción empresarial opcional tipo *Uber One* solo como posibilidad futura, no como funcionalidad ni ingreso actual).
   - Para defender este punto con máximo rigor ante la comisión evaluadora, el equipo debe exponer con transparencia los dos niveles demostrados en el Capítulo 7 y en `docs/auditoria/MODELO_COMISIONES_AGROMATCH.md`:
     1. **Nivel de Formulación Base (1 % sin suscripciones obligatorias):** Elimina toda barrera de entrada para agricultores AFC y comercios locales en Ñuble y evita la custodia directa de fondos. Si el costo del procesador de pagos (*Split PSP*) se separa mediante *Pass-Through* al comprador (`charge_processing_fee: true` en Fintoc Split), la comisión del 1 % genera un margen de contribución positivo de `+CLP 1.100/orden` tras soporte (`CLP 1.600 - CLP 500`), mientras que si AgroMatch absorbiera Fintoc Split (`CLP 1.904/orden`) tendría un margen unitario negativo de `-CLP 804/orden`.
     2. **Nivel de Sostenibilidad y Escalamiento a 36 Meses (5 Palancas Transaccionales, 0 % SaaS obligatorio):** Para cubrir costos fijos de infraestructura y operación a 36 meses sin introducir suscripciones obligatorias, el estudio financiero identifica con precisión las 5 palancas de calibración transaccional (*Pass-Through* del PSP, consolidación de pedido B2B hacia `CLP 200.000`, adquisición vía alianzas gremiales `-35 % CAC`, nómina escalonada por hitos de GMV y ajuste gradual del *take rate* transaccional hacia `3,5 %–4,0 %` cuando exista liquidez comprobada).
3. **Declaración de Uso Transparente de Inteligencia Artificial:**
   - Revisar y firmar la declaración incluida en el Anexo E de `docs/INFORME_PROYECTO_DE_TITULO_AGROMATCH.md`, verificando que cada integrante domine a profundidad el código fuente (`src/`), las 4 migraciones SQL (`supabase/migrations/`), los cálculos financieros y las respuestas a posibles preguntas individuales de la comisión evaluadora.
