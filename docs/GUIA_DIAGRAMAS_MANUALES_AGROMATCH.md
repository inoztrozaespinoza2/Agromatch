# GUÍA DE CONSTRUCCIÓN DE DIAGRAMAS MANUALES — PROYECTO DE TÍTULO AGROMATCH

**Proyecto:** AgroMatch — Plataforma Web AgriTech B2B de Comercialización Agrícola Directa e Inteligencia Colaborativa de Precios en la Región de Ñuble  
**Asignatura:** Proyecto de Título (`TIHI84`) — Ingeniería en Informática, INACAP  
**Regla cumplida:** **Cero dibujos, imágenes, gráficos Mermaid o arte ASCII generados por IA.** Este documento contiene exclusivamente las especificaciones técnicas, de notación, contenido, relaciones y ubicación exacta para que el autor elabore manualmente cada diagrama en herramientas de modelamiento estándar (*Draw.io / diagrams.net*, *Camunda Modeler*, *Bizagi*, *Lucidchart*, *Enterprise Architect* o *Microsoft Visio*).

---

## 1. INVENTARIO MAESTRO Y TRAZABILIDAD DE LOS 13 DIAGRAMAS MANUALES

| N.° de Figura | Marcador Exacto en el Informe (`docs/INFORME_PROYECTO_DE_TITULO_AGROMATCH.md`) | Tipo y Notación Oficial | Indicadores de Rúbrica 1 y Rúbrica 2 que Respalda | Capítulo, Sección y Subsección de Inserción | Prioridad / Oleada Recomendada |
|---|---|---|---|---|---|
| **Figura 2.1** | `[INSERTAR DIAGRAMA ARCHIMATE 3.2 / TOGAF — ARQUITECTURA EMPRESARIAL Y ECOSISTEMA B2B DE AGROMATCH EN ÑUBLE]` | Arquitectura Empresarial (ArchiMate 3.2 / TOGAF en 3 capas: Negocio, Aplicación y Tecnología) | **1.1.1.1** (`3,6 pts`), **1.1.5.11** (`3,0 pts`), **1.1.5.12** (`3,6 pts`) | Cap. 2, Sección 2.4, al finalizar la Tabla 2.4 | Oleada 4 (Estratégico) |
| **Figura 10.1** | `[INSERTAR DIAGRAMA BPMN 2.0 — PROCESO 1: REGISTRO, AUTENTICACIÓN Y PUBLICACIÓN GEORREFERENCIADA DE OFERTA AGRÍCOLA]` | BPMN 2.0 (OMG / ISO/IEC 19510:2013) | **2.1.2.3** (`4,8 pts` compartido entre 10.1–10.4) | Cap. 10, Subsección 10.1 | Oleada 2 (BPMN) |
| **Figura 10.2** | `[INSERTAR DIAGRAMA BPMN 2.0 — PROCESO 2: REGISTRO DE DEMANDA, EXPLORACIÓN EN RADAR, EMPAREJAMIENTO Y NEGOCIACIÓN DIRECTA B2B]` | BPMN 2.0 (OMG / ISO/IEC 19510:2013) | **2.1.2.3** (`4,8 pts` compartido) | Cap. 10, Subsección 10.2 | Oleada 2 (BPMN) |
| **Figura 10.3** | `[INSERTAR DIAGRAMA BPMN 2.0 — PROCESO 3: FORMALIZACIÓN DE ACUERDO COMERCIAL, MÁQUINA DE ESTADOS ESCROW/SPLIT Y DISOCIACIÓN IRREVERSIBLE]` | BPMN 2.0 (OMG / ISO/IEC 19510:2013) | **2.1.2.3** (`4,8 pts` compartido) | Cap. 10, Subsección 10.3 | Oleada 2 (BPMN) |
| **Figura 10.4** | `[INSERTAR DIAGRAMA BPMN 2.0 — PROCESO 4: CONSULTA DE PIZARRA COLABORATIVA DE PRECIOS REALES Y SINCRONIZACIÓN SECUNDARIA ODEPA]` | BPMN 2.0 (OMG / ISO/IEC 19510:2013) | **2.1.2.3** (`4,8 pts` compartido) | Cap. 10, Subsección 10.4 | Oleada 2 (BPMN) |
| **Figura 11.1** | `[INSERTAR DIAGRAMA UML 2.5.1 DE CASOS DE USO — SISTEMA AGROMATCH]` | UML 2.5.1 — Diagrama de Casos de Uso (OMG) | **2.1.2.4** (`3,0 pts` compartido), **1.1.1.3** (`4,8 pts` apoyo) | Cap. 11, Subsección 11.1 | Oleada 3 (UML/Red) |
| **Figura 11.2** | `[INSERTAR DIAGRAMA UML 2.5.1 DE COMPONENTES — ARQUITECTURA MODULAR DE AGROMATCH]` | UML 2.5.1 — Diagrama de Componentes (OMG) | **2.1.2.4** (`3,0 pts` compartido), **1.1.4.9** (`3,6 pts`) | Cap. 11, Subsección 11.2 | Oleada 3 (UML/Red) |
| **Figura 11.3** | `[INSERTAR DIAGRAMA DE TOPOLOGÍA DE COMUNICACIONES Y PATRONES DE RED — AGROMATCH]` | Diagrama de Topología de Comunicaciones y Anillos de Red | **2.1.2.6** (`3,0 pts`), **1.1.4.9** (`3,6 pts`) | Cap. 11, Subsección 11.3 | Oleada 3 (UML/Red) |
| **Figura 11.4** | `[INSERTAR DIAGRAMA DE DISEÑO DE INFRAESTRUCTURA FÍSICA Y TECNOLÓGICA CLOUD — AGROMATCH]` | UML 2.5.1 de Despliegue / Infraestructura Cloud en 4 Niveles | **2.1.2.7** (`3,0 pts`) | Cap. 11, Subsección 11.4 | Oleada 3 (UML/Red) |
| **Figura 11.5** | `[INSERTAR DIAGRAMA DE ARQUITECTURA GENERAL DE LA SOLUCIÓN — INFRAESTRUCTURA TI, SOFTWARE Y HARDWARE]` | Diagrama de Arquitectura Multicapa / C4 Contenedores Extendido | **2.1.2.8** (`3,0 pts`), **1.1.4.9** (`3,6 pts`), **1.1.4.10** (`3,6 pts`) | Cap. 11, Subsección 11.5 | Oleada 4 (Integración) |
| **Figura 12.1** | `[INSERTAR DIAGRAMA DEL MODELO ENTIDAD-RELACIÓN (MER CROW'S FOOT) — BASE DE DATOS POSTGRESQL AGROMATCH]` | Modelo Entidad-Relación Físico-Lógico en notación *Crow's Foot* | **2.1.2.5** (`4,8 pts`) | Cap. 12, Subsección 12.1 | Oleada 1 (Base) |
| **Figura 16.1** | `[INSERTAR DIAGRAMA DE FLUJO DE CONTINUIDAD OPERACIONAL, RECUPERACIÓN ANTE DESASTRES (DRP) Y ESCALAMIENTO DE INCIDENTES]` | Diagrama de Flujo Operacional / BPMN simplificado (ISO 22301 + ITIL 4) | **2.1.5.14** (`3,6 pts`), **2.1.5.15** (`3,0 pts`) | Cap. 16, Subsección 16.2.2 | Oleada 4 (Integración) |
| **Figura 18.1** | `[INSERTAR CARTA GANTT Y HOJA DE RUTA DE FASES Y SPRINTS ADAPTATIVOS — PROYECTO AGROMATCH (SEMANAS 1 A 16)]` | Carta Gantt con fases Scrum, línea de corte y ruta crítica | **2.1.6.16** (`2,4 pts`), **1.1.3.8** (`3,0 pts`) | Cap. 18, Subsección 18.1 | Oleada 1 (Base) |

---

## 2. CONVENCIONES VISUALES TRANSVERSALES PARA TODOS LOS DIAGRAMAS

Para que la comisión evaluadora perciba rigor arquitectónico y cero contradicciones entre código e informe, aplica la misma leyenda visual en las 13 figuras:
1. **Borde continuo y relleno sólido (verde o azul institucional):** Componente, proceso o tabla **implementado y verificado localmente en el repositorio** (`src/` y `supabase/migrations/`).
2. **Borde discontinuo naranja/ámbar con etiqueta `[Preparado en SQL Local / Pendiente Aplicar en Remoto]`:** Migraciones SQL `20260827000000`, `20261114000001`, `20261123000001` y scripts `supabase/privileged/01_*` y `02_*` (listos y validados estáticamente en local, pendientes de ejecución en motor PostgreSQL real y en Supabase remoto).
3. **Borde punteado gris con etiqueta `[Diseñado / Proyectado Post-MVP]`:** Componentes planeados para fases posteriores y **no implementados hoy** (`PSP Split Payments / Fintoc`, `Facturación SII DTE 43`, `Matching Geodésico Haversine / business_matches`, `Vercel Cron vercel.json`, `GitHub Actions CI/CD`, `Supabase PITR +USD 100/mes`).
4. **Resolución de exportación:** Exportar cada figura en `PNG` a `300 dpi` (o `SVG`/`PDF` vectorial) con tipografía `Sans-Serif` ($\ge 9\text{ pt}$) legible en hoja tamaño Carta/A4 sin hacer zoom.

---

## 3. INSTRUCCIONES DETALLADAS DE CONSTRUCCIÓN POR DIAGRAMA

### 3.1 FIGURA 2.1 — Arquitectura Empresarial y Ecosistema B2B de AgroMatch en Ñuble
- **Indicadores que cubre:** `1.1.1.1` (3,6 pts), `1.1.5.11` (3,0 pts) y `1.1.5.12` (3,6 pts).
- **Ubicación:** Capítulo 2, Sección 2.4, inmediatamente después de la Tabla 2.4.
- **Notación:** ArchiMate 3.2 / Marco TOGAF dividido en **3 bandas horizontales** (*Capa de Negocio y Organización*, *Capa de Aplicación y Datos*, *Capa de Tecnología*).
- **Elementos obligatorios a dibujar:**
  1. **Banda Superior — Capa de Negocio y Estructura Organizacional:**
     - **Organización Operadora:** *AgroMatch SpA* (Sociedad por Acciones, microempresa tecnológica *asset-light* en Chillán, Región de Ñuble; estructura ágil con 3 roles consolidados: *Product Owner / Gestión Comercial*, *Software Engineer / Operaciones Cloud*, *Analista QA / Cumplimiento Ley 21.719*).
     - **Actores Organizacionales Externos (Ecosistema B2B Ñuble):**
       - *Unidades Productivas Agropecuarias (AFC / UPA < 20 ha, Sector A SII — 7.093 empresas en Ñuble)*: operación predial familiar, decisión unipersonal, smartphone rural con GPS, sin ERP propio.
       - *Compradores Comerciales HORECA (Sector I SII — 2.838 empresas; restaurantes, hoteles, casinos)* y *Comercio Minorista Fresco (verdulerías y minimarkets)*: compras recurrentes de abastecimiento fresco, operación en efectivo/transferencia, registro predominantemente manual/papel.
     - **Servicios de Negocio que entrega AgroMatch:** *Descubrimiento Georreferenciado Kilómetro Cero*, *Inteligencia Colaborativa de Precios Anonimizados ($k \ge 3$)*, *Negociación Directa B2B en Tiempo Real* y *Formalización de Acuerdos Comerciales (modelo base: registro gratuito, comisión del 1 % por transacción concretada, sin suscripciones mensuales obligatorias)*.
  2. **Banda Media — Capa de Aplicación y Datos:**
     - Componentes lógicos: *Portal Web Mobile-First Next.js 16.3 (SSR)*, *Radar Cartográfico Leaflet*, *Pizarra Colaborativa ($k$-Anonimato)*, *Motor de Matching y Chat Realtime*, *Módulo de Administración SSR Protegido (`proxy.ts` + `serverAuth.ts`)* y * Conector Secundario ODEPA*.
     - Objetos de Datos clave: *Perfil y Rol (`profiles`)*, *Lote Georreferenciado (`products`)*, *Orden de Demanda (`purchase_orders`)*, *Acuerdo Comercial (`escrow_transactions`)* y *Métrica Estadística Disociada (`market_prices_anonymized`, sin FK ni PII)*.
  3. **Banda Inferior — Capa de Tecnología:**
     - *Vercel Edge / Serverless Node.js 20.x*, *Supabase Cloud sobre AWS (PostgreSQL + RLS + GoTrue + Realtime + Storage S3)*, *Redes Móviles 3G/4G LTE Rurales en Diguillín, Punilla e Itata* y *API Abierta ODEPA CKAN*.
- **Relaciones que deben trazarse:** Relaciones de *realización* (flecha punteada con punta triangular hueca) desde la Capa Tecnológica hacia Aplicación y desde Aplicación hacia los Servicios de Negocio; relaciones de *servicio* (`serving`) hacia Productores AFC y Compradores HORECA/Minoristas.
- **Errores a evitar:** No dibujar bodegas físicas, camiones propios ni sistemas ERP complejos en los predios agrícolas (contradiría la arquitectura empresarial *asset-light* y la realidad rural de Ñuble).

---

### 3.2 FIGURA 10.1 — BPMN 2.0 Proceso 1: Registro, Autenticación y Publicación Georreferenciada de Oferta Agrícola
- **Indicador que cubre:** `2.1.2.3` (4,8 pts compartido con 10.2, 10.3 y 10.4).
- **Ubicación:** Capítulo 10, Subsección 10.1.
- **Notación:** BPMN 2.0 (OMG / ISO/IEC 19510:2013).
- **Pools y Lanes obligatorios:**
  - **Pool 1:** *Productor Agrícola (Smartphone / Navegador Web)*.
  - **Pool 2:** *Plataforma AgroMatch* dividido en **3 Lanes**:
    - Lane 2.1: *Interfaz y Servidor Next.js 16.3 (`/login`, `/dashboard`, `/api/auth/session`)*.
    - Lane 2.2: *Supabase GoTrue Auth y Storage (`product-images`, `avatars`)*.
    - Lane 2.3: *PostgreSQL + RLS + Triggers (`profiles`, `products`)*.
- **Flujo y Subprocesos obligatorios:**
  1. **Evento de inicio:** *"Agricultor requiere publicar lote de cosecha disponible"*.
  2. **Subproceso 1.1: Registro, Autenticación y Sincronización de Sesión Segura:**
     - Envío de formulario en `/login` -> `validateSignupRole` sanitiza cualquier rol distinto de `'productor'` a `'cliente'` (bloquea `'admin'`).
     - En Supabase Auth (`signUp`): pasa `options.data: { full_name, role }`.
     - **Trigger en BD (`handle_new_auth_user_profile` `[Preparado en SQL Local]`):** crea fila en `public.profiles` con `ON CONFLICT (id) DO NOTHING` (compatible tanto con `Confirm email = OFF` como `Confirm email = ON`).
     - Compuerta XOR *"¿Sesión activa inmediata (`authData.session`)?"*:
       - *No (Confirmación de correo pendiente):* muestra aviso informativo y espera confirmación.
       - *Sí:* invoca `POST /api/auth/session` (valida origen CSRF + `Content-Type: application/json`) -> emite cookies `HttpOnly` (`agromatch_access_token` + `agromatch_refresh_token`) -> Compuerta XOR *"¿Rol = productor?"* (*Sí:* redirige a `/dashboard`; *No:* redirige a `/`).
  3. **Subproceso 1.2: Captura de Datos de Cosecha y Georreferenciación Predial:**
     - Productor ingresa nombre, descripción, precio/kg y stock en kg -> presiona *"Fijar ubicación GPS"* (`navigator.geolocation.getCurrentPosition` con `enableHighAccuracy: true`).
     - Compuerta XOR *"¿Permiso GPS concedido y coordenada válida?"* (*Sí:* adjunta `latitude` y `longitude`; *No:* muestra aviso y continúa sin coordenadas para no bloquear al agricultor).
  4. **Subproceso 1.3: Validación Preventiva y Carga de Imagen en Storage:**
     - Ejecuta `validateProductInput` (nombre $\le 100$ car., precio $> 0$, stock $\ge 0$).
     - Compuerta XOR *"¿Adjunta fotografía?"* -> *Sí:* ejecuta `validateImageFile` (solo `image/jpeg`, `image/png`, `image/webp` y tamaño $\le 5\text{ MB}$ = `5.242.880` bytes; rechaza `.svg`, `.html`, etc.).
     - Carga a bucket `product-images` bajo ruta estricta `cosechas/<auth.uid()>_<uuid>.<ext>` (verificada por política RLS `PERMISSIVE` + `AS RESTRICTIVE` en `storage.objects`).
  5. **Tarea de Persistencia y Fin:** `INSERT / UPDATE` en `public.products` (validado por RLS `products_insert_producer_only` y trigger `trg_enforce_product_owner` que fuerza `NEW.producer_id := auth.uid()`) -> **Evento de fin exitoso:** *"Lote publicado en catálogo y visible en MapRadar"*.
- **Errores a evitar:** (1) Usar flechas continuas entre Pools (entre Pool 1 y Pool 2 deben ser **flujos de mensaje discontinuos**); (2) Omitir la rama cuando el GPS es rechazado; (3) Dibujar compresión de imágenes en cliente (no existe en código).

---

### 3.3 FIGURA 10.2 — BPMN 2.0 Proceso 2: Registro de Demanda, Exploración en Radar, Emparejamiento y Negociación Directa B2B
- **Indicador que cubre:** `2.1.2.3`.
- **Ubicación:** Capítulo 10, Subsección 10.2.
- **Notación:** BPMN 2.0.
- **Pools y Lanes obligatorios:**
  - **Pool 1:** *Comprador Comercial (HORECA / Verdulería)*.
  - **Pool 2:** *Plataforma AgroMatch* (Lanes: *Catálogo y MapRadar*, *Dashboard y Motor de Matching*, *Mensajería Realtime y PostgreSQL RLS*).
  - **Pool 3:** *Productor Agrícola*.
- **Flujo y Subprocesos obligatorios:**
  1. **Evento de inicio:** *"Comprador requiere abastecimiento hortofrutícola en Ñuble"*.
  2. **Compuerta XOR inicial *"¿Explora oferta existente o publica orden de demanda?"*:**
     - *Rama A (Exploración espacial directa):* Consulta catálogo SSR (`/`) y `MapRadar.tsx` (centrado en GPS del usuario o fallback Chillán `-36.6066, -72.1034`, usando iconos locales `/leaflet/*` y teselas OSM) -> selecciona lote -> presiona *"Contactar"*.
     - *Rama B — Subproceso 2.1: Publicación de Orden de Demanda:* Comprador en `/dashboard` ingresa producto, kilos deseados ($\le 1.000.000$) y precio máximo/kg ($\le 100.000.000$) -> valida con `validatePurchaseOrder` -> `INSERT` en `public.purchase_orders` (RLS `purchase_orders_insert_buyer_only` exige `role = 'cliente'` y trigger `trg_enforce_purchase_order_owner` fuerza `NEW.client_id := auth.uid()`).
  3. **Subproceso 2.2: Emparejamiento Comercial Bidireccional (Matching):**
     - Incluir **Anotación de Texto BPMN** que distinga:
       - *Implementado en MVP (`dashboard/page.tsx`):* Cruce en memoria por coincidencia de nombre (`toLowerCase().includes(...)`) y `price_per_kg <= max_price_per_kg`, mostrando *"Ofertas Recomendadas"* al comprador y *"Radar de Demanda"* al productor.
       - *Diseñado Fase B `[Proyectado]`:* Función RPC `get_b2b_matches_preview` en PostgreSQL con distancia geodésica Haversine (40 %), precio (40 %) y volumen (20 %) sobre tabla `business_matches`.
     - Tanto el Comprador (desde catálogo/recomendadas) como el Productor (desde *"Radar de Demanda"*) pueden iniciar el contacto.
  4. **Subproceso 2.3: Creación de Sala y Mensajería en Tiempo Real:**
     - Consulta si existe sala previa en `public.chats` -> Compuerta XOR *"¿Sala existente?"* (*No:* `INSERT` en `public.chats` validando RLS `chats_insert_participant_validated`: `client_id <> producer_id`, participante autenticado y coherencia `product_id`/`producer_id`).
     - `ChatWidget.tsx` abre canal WebSocket `chat_<chatId>` suscrito a `postgres_changes` (`event: 'INSERT'`, `schema: 'public'`, `table: 'messages'`, `filter: chat_id=eq.<chatId>`), respaldado por la publicación `supabase_realtime` (`R-03`) y la política `SELECT` `messages_select_chat_participants`.
     - Envío de mensajes validados por `validateChatMessage` ($1\text{ a }2.000$ caracteres) y trigger `trg_enforce_message_sender` (`NEW.sender_id := auth.uid()`).
     - Compuerta XOR *"¿Acuerdan condiciones comerciales?"* -> *Sí:* **Evento intermedio de enlace** hacia la **Figura 10.3**.
- **Errores a evitar:** (1) Presentar el matching Haversine `40/40/20` como ya implementado en código; (2) Omitir que el productor también puede abrir chat desde una orden de compra (`product_id IS NULL`).

---

### 3.4 FIGURA 10.3 — BPMN 2.0 Proceso 3: Formalización de Acuerdo Comercial, Máquina de Estados Escrow/Split y Disociación Irreversible
- **Indicador que cubre:** `2.1.2.3`.
- **Ubicación:** Capítulo 10, Subsección 10.3.
- **Notación:** BPMN 2.0 con **3 Grupos Discontinuos (Artifact Groups)** que demarquen el estado real de cada subproceso.
- **Pools y Lanes obligatorios:**
  - **Pool 1:** *Comprador Comercial y Productor Agrícola (`ChatWidget.tsx` / `EscrowAgreementModal.tsx`)*.
  - **Pool 2:** *PostgreSQL / Supabase (`escrow_transactions`, RPC `transition_escrow_status`, Triggers `trg_10` y `trg_20`, `market_prices_anonymized`)*.
  - **Pool 3 (Borde punteado `[Proyectado Post-MVP]`):** *Proveedor de Servicios de Pago (PSP) con Split Payments (ej. Fintoc Split A2A)*.
- **Flujo y Subprocesos obligatorios:**
  1. **Grupo 1 — Subproceso 3.1 `[Implementado y Verificado en MVP]`: Formalización de Términos y Consentimiento Ley 21.719:**
     - En `ChatWidget.tsx`, la condición `canInitiateAgreement` (`userId === buyerId && buyerId !== producerId`) habilita el botón **`🛡️ Acuerdo`** exclusivamente para el **Comprador** (para el Productor muestra etiqueta informativa *"Solo el comprador inicia acuerdo"*).
     - En `EscrowAgreementModal.tsx` (titulado *"Formalizar Acuerdo Comercial"* con aviso explícito de que registra términos en estado `pending` **sin custodia financiera ni cobro en línea actual**): muestra cultivo en solo lectura (`cropName`), fija `quality_grade = 'Primera'` y `unit = '$/kg'`, y el comprador ingresa `quantity` (kg) y `pricePerUnit` (`$/kg`).
     - Casilla voluntaria no bloqueante `consent_anonymized_stats` (`default: false`) para aportar el precio a estadísticas anónimas bajo la Ley N.° 21.719.
     - `INSERT` en `public.escrow_transactions` (`status = 'pending'`, validado por RLS `escrow_insert_buyer_no_self_deal`: `auth.uid() = buyer_id AND buyer_id <> producer_id`).
  2. **Grupo 2 — Subproceso 3.2 `[Máquina de Estados en SQL Local / Pasarela PSP Proyectada]`: Ejecución y Gobernanza de Estados:**
     - En PostgreSQL (`20261123000001`), los usuarios `authenticated` tienen **`REVOKE UPDATE, DELETE`** directo sobre `escrow_transactions`; toda transición pasa por la RPC `public.transition_escrow_status(p_escrow_id, p_next_status)` (`FOR UPDATE`) y es validada primero por el trigger **`trg_10_enforce_escrow_state_machine`** (que además garantiza inmutabilidad de términos económicos `price_per_unit`, `quantity_units`, `buyer_id`, `producer_id`).
     - Flujo proyectado con PSP Split (sin custodia por AgroMatch): `pending -> funds_held` (solo `service_role`/webhook PSP) -> Productor reporta `in_transit -> delivered` -> Compuerta XOR *"¿Recepción conforme del Comprador?"*:
       - *Disputa:* `disputed` -> resolución a `cancelled` o `completed`.
       - *Conforme:* Comprador invoca transición `delivered -> completed` -> PSP dispersa fondos en origen (pago al productor y comisión del 1 % en formulación base / tasa recalibrada a AgroMatch).
  3. **Grupo 3 — Subproceso 3.3 `[Preparado en Migración SQL Local 20261114000001 / 20261123000001]`: Disociación Irreversible:**
     - Tras validar la transición en `trg_10`, se dispara en orden alfabético **`trg_20_disassociate_escrow_market_price`** (`BEFORE UPDATE OF status`, `SECURITY DEFINER`, `SET search_path = public, extensions, pg_temp`).
     - Compuerta XOR *"¿`NEW.status = 'completed'` AND `OLD.status <> 'completed'` AND `NEW.disassociated_at IS NULL` AND `NEW.consent_anonymized_stats = true`?"*:
       - *No:* termina sin escribir en pizarra anónima.
       - *Sí:* genera sal mensual (`to_char(CURRENT_DATE, 'YYYY-MM') || '_AGROMATCH_PRIVACY_SALT'`), calcula `producer_pseudo_hash` y `buyer_pseudo_hash` mediante `encode(digest(COALESCE(producer_id::text, 'deleted_producer_' || id::text) || v_monthly_salt, 'sha256'), 'hex')` (resolviendo `digest()` desde esquema `extensions` con respaldo no nulo si un usuario eliminó su cuenta antes), clasifica `volume_bracket` (`Menor (<500)`, `Medio (500-2000)`, `Mayor (>2000)`), inserta en `public.market_prices_anonymized` **sin FK ni IDs reales** y sella `NEW.disassociated_at := now()`.
- **Errores a evitar:** (1) Dibujar dinero entrando a una cuenta bancaria de AgroMatch; (2) Omitir el orden determinístico `trg_10` -> `trg_20`; (3) Mostrar `UPDATE` directo del cliente sobre `escrow_transactions`.

---

### 3.5 FIGURA 10.4 — BPMN 2.0 Proceso 4: Consulta de Pizarra Colaborativa de Precios Reales y Sincronización Secundaria ODEPA
- **Indicador que cubre:** `2.1.2.3`.
- **Ubicación:** Capítulo 10, Subsección 10.4.
- **Notación:** BPMN 2.0 con **dos flujos paralelos y aislados** dentro del diagrama (Flujo A: Pizarra Colaborativa Primaria; Flujo B: Sincronización Secundaria ODEPA).
- **Elementos obligatorios:**
  1. **Flujo A — Subproceso 4.1: Consulta Protegida de Pizarra Colaborativa ($k \ge 3$):**
     - Actor *Usuario (Visitante, Productor o Comprador)* carga `/` (`PricePanel.tsx` Server Component) o filtra en `CollaborativePriceBoard.tsx` (`crop`, `location`, `days` $\in \{7, 30, 90, 365\}$) -> llama a `GET /api/market-prices/collaborative`.
     - `collaborativePriceService.ts` valida parámetros con `validateCollaborativeFilters` e invoca **exclusivamente** las funciones RPC `get_collaborative_market_metrics` y `get_collaborative_price_history` (el acceso `SELECT` directo a `market_prices_anonymized` está bloqueado con `REVOKE ALL` y política RLS `USING (false)`).
     - Compuerta XOR *"¿Responde error `PGRST202` (migración remota aún no aplicada)?"* -> *Sí:* activa degradación elegante (`migrationPending: true`) mostrando aviso controlado sin romper la página.
     - *No:* En PostgreSQL, la RPC colapsa múltiples ventas de un mismo productor en **1 voto estadístico por productor independiente** (`AVG(price_per_unit) GROUP BY p_hash`) -> Compuerta XOR *"¿Cumple $k \ge 3$ productores distintos Y $\ge 2$ compradores distintos a nivel Comunal?"*:
       - *Sí:* redondea `min_price`, `max_price` y `avg_price` al múltiplo de **CLP 10** más cercano (`ROUND(val / 10.0) * 10`) y retorna `scope = 'Comunal'`.
       - *No:* evalúa fallback `Regional` (Ñuble) con la misma regla $k \ge 3$ y $\ge 2$ compradores -> *Si cumple:* retorna `scope = 'Regional'` redondeado a CLP 10; *Si no cumple:* **suprime el grupo** y el servidor aplica además filtro defensivo (`independent_producers >= 3`).
  2. **Flujo B — Subproceso 4.2: Sincronización Secundaria Opcional ODEPA:**
     - **Evento de inicio de temporizador (*Timer Start Event*):** Disparo programado o invocación administrativa (`vercel.json` `[Pendiente]`) hacia `GET/POST /api/sync-market` con cabecera `Authorization: Bearer <CRON_SECRET>`.
     - Validación *fail-closed* (`CRON_SECRET` $\ge 16$ caracteres) y comparación en tiempo constante `timingSafeEqual` sobre digests SHA-256 -> Compuerta XOR *"¿Autorizado?"* (*No:* retorna `HTTP 401` o `HTTP 503` sin instanciar cliente admin).
     - *Sí:* `fetch` HTTPS hacia `datos.odepa.gob.cl/api/3/action/datastore_search` con `AbortSignal.timeout(10_000)` y `MAX_RECORDS = 100` (bloqueando datos mock en producción).
     - Normalización (`toPrice`, `toText`, coma decimal) -> `upsert` mediante cliente `service_role` sobre `public.official_market_prices` -> visualización separada en `MarketPanel.tsx` bajo etiqueta *"Referencia Secundaria Opcional"*.
- **Errores a evitar:** Nunca conectar ni mezclar las tablas `official_market_prices` y `market_prices_anonymized`.

---

### 3.6 FIGURA 11.1 — Diagrama UML 2.5.1 de Casos de Uso del Sistema AgroMatch
- **Indicadores que cubre:** `2.1.2.4` (3,0 pts compartido con 11.2) y apoyo a `1.1.1.3`.
- **Ubicación:** Capítulo 11, Subsección 11.1.
- **Notación:** UML 2.5.1 (Diagrama de Casos de Uso).
- **Actores y Jerarquía obligatoria:**
  - **Izquierda (Actores Primarios Humanos):**
    1. *Visitante Anónimo*: asociado a `CU-01` (Registrarse / Iniciar Sesión), `CU-04` (Explorar Catálogo y Radar), `CU-10` (Consultar Pizarra Colaborativa) y `CU-11` (Consultar Referencia ODEPA).
    2. *Usuario Autenticado `{abstract}`*: asociado a `CU-02` (Editar Perfil y Avatar) y `CU-03` (Eliminar Cuenta Definitivamente — Zona de Peligro).
    3. Tres actores especializados que **heredan** (flecha de generalización UML con triángulo hueco) desde *Usuario Autenticado*:
       - *Productor Agrícola*: `CU-05` (Publicar / Editar / Eliminar Cosecha), `CU-07` (Consultar Radar de Demanda / Matching), `CU-08` (Negociar en Chat Realtime), `CU-09` (Participar en Acuerdo Comercial).
       - *Comprador Comercial (HORECA / Minorista)*: `CU-06` (Publicar / Cancelar Orden de Compra), `CU-07` (Consultar Ofertas Recomendadas / Matching), `CU-08` (Negociar en Chat Realtime), `CU-09` (Iniciar y Formalizar Acuerdo Comercial).
       - *Administrador*: `CU-13` (Auditar y Eliminar Usuarios o Cosechas en Panel `/admin` Protegido en Servidor).
  - **Derecha (Actores Secundarios / Sistemas Externos):**
    - *Planificador Cron / Operador Admin* -> `CU-12`.
    - *API Datos Abiertos ODEPA (CKAN)* -> `CU-12`.
    - *PSP Externo Split Payments `[Proyectado]`* -> `CU-09b`.
- **Relaciones internas obligatorias dentro del límite `AgroMatch WebApp`:**
  - `CU-05` `--<<include>>-->` `CU-05a (Validar Datos e Imagen <= 5 MB)`.
  - `CU-05b (Fijar Coordenadas GPS Prediales)` `--<<extend>>-->` `CU-05`.
  - `CU-09a (Otorgar Consentimiento Estadístico Voluntario Ley 21.719)` `--<<extend>>-->` `CU-09`.
  - `CU-09b (Ejecutar Pago Split Sin Custodia [Proyectado])` `--<<extend>>-->` `CU-09`.
  - `CU-13` `--<<include>>-->` `CU-13a (Verificar Sesión HttpOnly y Rol Admin en Servidor + Refresh JWT)`.
- **Errores a evitar:** (1) No hacer heredar a *Productor* o *Comprador* desde *Visitante Anónimo*; (2) Recordar que la flecha `<<extend>>` apunta **hacia el caso base** (`CU-05`, `CU-09`), mientras `<<include>>` apunta **hacia el caso incluido**.

---

### 3.7 FIGURA 11.2 — Diagrama UML 2.5.1 de Componentes del Sistema AgroMatch
- **Indicadores que cubre:** `2.1.2.4` (3,0 pts compartido) y `1.1.4.9` (3,6 pts).
- **Ubicación:** Capítulo 11, Subsección 11.2.
- **Notación:** UML 2.5.1 (Diagrama de Componentes con paquetes, estereotipos y relaciones `<<use>>` / interfaces).
- **Paquetes y Componentes exactos verificados en `src/` (post-hardening):**
  1. **Paquete `Capa de Presentación y Páginas SSR/CSR (src/app & src/components)`:**
     - `HomePage (src/app/page.tsx)` `<<Server Component, revalidate=60>>`
     - `DashboardPage (src/app/dashboard/page.tsx)` `<<Client Component>>`
     - `LoginPage (src/app/login/page.tsx)` `<<Client Component>>`
     - `ProfilePage (src/app/profile/page.tsx)` `<<Client Component>>`
     - `AdminPage (src/app/admin/page.tsx)` `<<Server Component Guard>>` -> monta `AdminDashboardClient.tsx` `<<Client Component>>`
     - `PricePanel.tsx` `<<Server Component>>` -> `CollaborativePriceBoard.tsx` `<<Client Component>>`
     - `MarketPanel.tsx` `<<Client Component>>`
     - `MapRadarWrapper.tsx` (`ssr: false`) -> `MapRadar.tsx` `<<Client Component>>` (consume iconos locales `/public/leaflet/*`)
     - `ChatWidget.tsx` -> `EscrowAgreementModal.tsx`
     - `Sidebar.tsx` y `AuthButton.tsx` *(anotar: implementado, no montado en rutas activas)*.
  2. **Paquete `Capa de Seguridad Perimetral y API Backend (src/proxy.ts & src/app/api)`:**
     - `NextProxy (src/proxy.ts)` `<<Middleware / Proxy SSR>>` (protege `/admin` y `/api/admin/*`)
     - `SessionAPI (src/app/api/auth/session/route.ts)` `<<API Route>>` (cookies `HttpOnly` + CSRF)
     - `AdminUsersAPI (src/app/api/admin/users/[id]/route.ts)` `<<API Route>>`
     - `AdminProductsAPI (src/app/api/admin/products/[id]/route.ts)` `<<API Route>>`
     - `CollaborativePriceAPI (src/app/api/market-prices/collaborative/route.ts)` `<<API Route>>`
     - `OdepaSyncAPI (src/app/api/sync-market/route.ts)` `<<API Route>>`
  3. **Paquete `Capa de Dominio y Utilidades Puras (src/lib)`:**
     - `serverAuth.ts` (verificación JWT en GoTrue, refresh automático de sesión, validación CSRF y cliente `service_role` de servidor)
     - `collaborativePriceService.ts`
     - `priceCalculations.ts` ($k \ge 3$, $\ge 2$ compradores, redondeo CLP 10)
     - `validations.ts`
     - `imageUpload.ts`
     - `avatar.ts` (generador local de avatares SVG `data:image/svg+xml` sin llamadas externas)
     - `securityHeaders.ts` (generador de `CSP` y `HSTS`).
  4. **Paquete `Capa de Adaptadores y Activos Locales (src/infrastructure & public)`:**
     - `supabaseClient.ts` (cliente público anon/JWT)
     - `public/leaflet/*` y `public/images/no-image.svg`.
  5. **Paquete `Servicios Externos y BaaS`:**
     - `Supabase Platform` (`Kong`, `GoTrue Auth`, `PostgREST / RPC`, `Supavisor interno`, `PostgreSQL + RLS`, `Realtime WSS`, `Storage Buckets`), `ODEPA CKAN API`, `OpenStreetMap Tile Server` y `PSP Split Gateway <<Proyectado>>`.
- **Errores a evitar:** No incluir `api.dicebear.com`, `unpkg.com` ni `placehold.co` como dependencias activas (fueron eliminadas en Fase 1 y reemplazadas por `avatar.ts` y `public/leaflet/*`, verificado por `securityHardening.test.ts`).

---

### 3.8 FIGURA 11.3 — Diagrama de Topología de Comunicaciones y Patrones de Red
- **Indicadores que cubre:** `2.1.2.6` (3,0 pts) y `1.1.4.9` (3,6 pts).
- **Ubicación:** Capítulo 11, Subsección 11.3.
- **Notación:** Diagrama de Topología de Red en **Zona Clientes + 3 Anillos Concéntricos de Confianza**.
- **Elementos, protocolos y enlaces que debe mostrar:**
  1. **Zona Clientes (Región de Ñuble):** Smartphones Rurales 3G/4G LTE (`ARM64`, A-GPS) y Equipos Compradores/Admin (`x86_64`).
  2. **Anillo 1 — Perímetro Vercel Edge y Servidor Next.js 16.3:**
     - Enlace Cliente <-> Vercel: `HTTPS / TLS 1.3 (TCP 443)`, compresión Brotli/Gzip, cabeceras `CSP` (`default-src 'self'`, `frame-ancestors 'none'`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co`), `HSTS` (en producción), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` y cookies `HttpOnly; SameSite=Lax` (`agromatch_access_token`, `agromatch_refresh_token`).
     - Enlace paralelo de solo lectura desde Navegador -> `https://*.tile.openstreetmap.org (HTTPS 443)` únicamente para teselas cartográficas (todos los iconos Leaflet y avatares SVG se sirven desde `'self'` / `data:`).
  3. **Anillo 2 — Servicios BaaS Supabase Cloud (`*.supabase.co`):**
     - `HTTPS REST/RPC + JWT (TCP 443)` -> `Kong API Gateway` -> `GoTrue Auth`, `PostgREST / RPC` y `Supabase Storage`.
     - `WSS Bidireccional (TCP 443)` -> `Supabase Realtime` (publicación `supabase_realtime` sobre `public.messages`).
  4. **Anillo 3 — Integración Backend Segura y Capa Interna de Datos:**
     - `Cron / Operador` -> `HTTPS + Authorization: Bearer <CRON_SECRET>` -> `/api/sync-market` -> `HTTPS GET (timeout 10 s)` hacia `datos.odepa.gob.cl`.
     - `/api/sync-market` y `/api/admin/*` (`serverAuth.ts`) -> `HTTPS REST + SUPABASE_SERVICE_ROLE_KEY / GoTrue Admin API (TCP 443)` -> `Kong`.
     - Enlace **interno** dentro de Supabase Cloud: `PostgREST -> Supavisor (Pooler interno) -> PostgreSQL 15/17 (RLS + Triggers + Esquema extensions con pgcrypto)`.
     - Bloque punteado `[Proyectado]`: `PSP Split Payments (HTTPS REST + Webhooks firmados HMAC)`.
- **Errores a evitar:** No conectar `supabase-js` directamente al puerto `TCP 6543` desde Next.js (todo el tráfico de `@supabase/supabase-js` va por `HTTPS/WSS 443` hacia `Kong`).

---

### 3.9 FIGURA 11.4 — Diagrama de Diseño de Infraestructura Física y Tecnológica Cloud
- **Indicador que cubre:** `2.1.2.7` (3,0 pts).
- **Ubicación:** Capítulo 11, Subsección 11.4.
- **Notación:** Diagrama de Despliegue UML 2.5.1 / Infraestructura Cloud en **4 Niveles (Tiers)**.
- **Nodos obligatorios por Nivel:**
  - **Nivel 1 (Terminales Físicos Cliente y Estación Dev/QA):**
    - *Nodo Móvil Productor Rural*: `ARM64`, $\ge 2\text{ GB RAM}$, Chip A-GPS, Chrome/Safari sobre 3G/4G LTE.
    - *Nodo Comprador / Administrador*: `x86_64 / ARM64`, $\ge 4\text{ GB RAM}$, Navegador Web.
    - *Nodo Estación Dev/QA Local (Auditado en Fase 1.5/1.6)*: `Windows 11 Home 64 bits`, `AMD Ryzen 7 7435HS (8C/16T)`, `23,69 GB RAM`, `Node.js v20.20.2`, `Vitest 4.1.12` (+ entorno gratuito proyectado `WSL 2 + Rancher Desktop Moby + npx supabase`).
  - **Nivel 2 (Nube Vercel — Cómputo y CDN):**
    - `Vercel Anycast Edge Network (TLS 1.3, Brotli, Activos estáticos /public/leaflet/*)`
    - `Vercel Serverless Compute (Runtime Node.js 20.x, Next.js 16.3.0 App Router + Proxy SSR)`
    - `Vercel Encrypted Secrets (CRON_SECRET, SUPABASE_SERVICE_ROLE_KEY)`
    - `[Pendiente]` `Vercel Cron Scheduler (vercel.json)`.
  - **Nivel 3 (Nube Supabase sobre AWS — Región objetivo `sa-east-1` São Paulo):**
    - `Kong API Gateway`, `GoTrue Auth`, `PostgREST`, `Realtime Engine`, `Supavisor Pooler interno`.
    - `PostgreSQL Administrado (Cifrado en reposo AES-256; extensiones pgcrypto en esquema extensions)`:
      - Recuadro interno A: *Fase 1 Financiada (Plan Pro Base USD 25/mes): Respaldos Diarios Automatizados (`RPO = 24 h`)*.
      - Recuadro interno B punteado: *Fase Escalamiento (`+USD 100/mes` + Compute Small): Point-in-Time Recovery (`PITR`, `RPO <= 15 min`)*.
    - `Object Storage S3-Compatible (buckets públicos con escritura restringida <= 5 MB: product-images, avatars; respaldo semanal independiente — excluido de PITR)`.
  - **Nivel 4 (Infraestructura Externa):**
    - `Servidores MINAGRI / Portal CKAN ODEPA`
    - `Servidores de Teselas OpenStreetMap (a migrar a proveedor comercial de teselas en escalamiento)`
    - `[Proyectado Fase Comercial]` `Infraestructura PSP Split (Fintoc / Webpay Mall) + Facturación SII (DTE 43)`.
- **Errores a evitar:** No presentar `PITR` como incluido en los `USD 25/mes` del Plan Pro base ni olvidar que `PITR` no respalda `Supabase Storage`.

---

### 3.10 FIGURA 11.5 — Diagrama de Arquitectura General de la Solución (Infraestructura TI, Software y Hardware)
- **Indicadores que cubre:** `2.1.2.8` (3,0 pts), `1.1.4.9` (3,6 pts) y `1.1.4.10` (3,6 pts).
- **Ubicación:** Capítulo 11, Subsección 11.5.
- **Notación:** Diagrama de Arquitectura Multicapa (Hardware + 4 Capas de Software/TI + Servicios Externos + Banda Transversal de Seguridad/Calidad).
- **Estructura obligatoria en 6 bloques:**
  1. **Bloque Hardware (Izquierda/Superior):** Smartphones rurales `ARM64` (GPS + 3G/4G), PCs compradores `x86_64` y Estación de Desarrollo (`Ryzen 7 7435HS`, `24 GB RAM`).
  2. **Capa 1 de Software — Presentación e Interfaz (`Next.js 16.3.0`, `React 19.2.8`, `TailwindCSS v4`):** Vistas SSR/CSR (`HomePage`, `DashboardPage`, `LoginPage`, `ProfilePage`, `AdminPage` + `AdminDashboardClient`), `CollaborativePriceBoard` (`Recharts 3.10.1`), `MarketPanel`, `MapRadarWrapper`/`MapRadar` (`Leaflet 1.9.4` + activos locales `/public/leaflet/*`), `ChatWidget` y `EscrowAgreementModal`.
  3. **Capa 2 de Software — Seguridad Perimetral y Lógica de Dominio (`src/proxy.ts` & `src/lib`):** `proxy.ts` + `serverAuth.ts` (guardia SSR `/admin`, refresh JWT, cookies `HttpOnly`, anti-CSRF), `priceCalculations.ts` ($k \ge 3$ productores, $\ge 2$ compradores, redondeo CLP 10), `collaborativePriceService.ts`, `validations.ts`, `imageUpload.ts`, `avatar.ts` (SVG local) y `securityHeaders.ts` (`CSP` + `HSTS`).
  4. **Capa 3 de Software — Integración y APIs Serverless (`src/app/api`):** `/api/auth/session`, `/api/admin/users/[id]`, `/api/admin/products/[id]`, `/api/market-prices/collaborative`, `/api/sync-market` (`CRON_SECRET` + `timingSafeEqual`) y `[Proyectado]` receptor de webhooks HMAC del PSP Split.
  5. **Capa 4 de Infraestructura TI — BaaS y Persistencia (`Vercel Cloud` + `Supabase AWS`):** `Vercel Edge/Node 20`, `Kong`, `GoTrue`, `PostgREST`, `Supavisor`, `Realtime WSS`, `Storage S3`, `PostgreSQL AES-256` (8 tablas + RLS + ACL por columna en `profiles` + triggers `trg_10`/`trg_20` + RPCs `SECURITY DEFINER` + `pgcrypto` en `extensions` + backups diarios `RPO 24 h`).
  6. **Banda Transversal Inferior — Gobierno, Calidad y Seguridad:** `TLS 1.3`, `CSP/HSTS`, `TypeScript 5 Strict`, `ESLint 9 (0 errores)`, `Vitest 4.1.12 (73/73 tests)`, `HTTP E2E Aislado (7/7)`, `Suite pgTAP (22 casos preparados en SQL)` y `Git (SemVer)`.
- **Errores a evitar:** No omitir la distinción visual entre módulos implementados, migraciones SQL locales preparadas y módulos proyectados.

---

### 3.11 FIGURA 12.1 — Diagrama del Modelo Entidad-Relación (MER *Crow's Foot*)
- **Indicador que cubre:** `2.1.2.5` (4,8 pts).
- **Ubicación:** Capítulo 12, Subsección 12.1.
- **Notación:** MER Físico-Lógico en notación Ingeniería de Información (*Crow's Foot*).
- **Entidades, atributos clave y relaciones exactas a dibujar (alineadas con `20260827000000` -> `20261123000001`):**
  1. **`auth.users` (Esquema interno Supabase Auth):** `id (UUID PK)`, `email`, `raw_user_meta_data`.
     - Relación `1 --- 0..1` con `public.profiles` (`ON DELETE CASCADE`, sincronizada por trigger `trg_auth_user_create_profile` -> `public.handle_new_auth_user_profile()`).
  2. **`public.profiles`:** `id (UUID PK, FK -> auth.users.id)`, `full_name (TEXT)`, `role (TEXT CHECK IN ('cliente','productor','admin') DEFAULT 'cliente')`, `avatar_url (TEXT)`, `created_at (TIMESTAMPTZ)`. *(Anotar en la caja: ACL por columna para `authenticated` + trigger `trg_prevent_profile_role_mutation`)*.
  3. **`public.products`:** `id (UUID PK)`, `producer_id (UUID FK -> profiles.id ON DELETE CASCADE NOT NULL)`, `name (TEXT NOT NULL)`, `description (TEXT)`, `price_per_kg (NUMERIC CHECK > 0)`, `stock_kg (NUMERIC CHECK >= 0)`, `image_url (TEXT)`, `latitude (DOUBLE PRECISION)`, `longitude (DOUBLE PRECISION)`, `created_at (TIMESTAMPTZ)`.
     - Relación: `profiles (1) --- (0..*) products`.
  4. **`public.purchase_orders`:** `id (UUID PK)`, `client_id (UUID FK -> profiles.id ON DELETE CASCADE NOT NULL)`, `product_name (TEXT NOT NULL)`, `desired_kg (NUMERIC CHECK > 0)`, `max_price_per_kg (NUMERIC CHECK > 0)`, `created_at (TIMESTAMPTZ)` (+ 3 atributos punteados `[Fase B Proyectada]`: `delivery_commune`, `delivery_latitude`, `delivery_longitude`).
     - Relación: `profiles (1) --- (0..*) purchase_orders`.
  5. **`public.chats`:** `id (UUID PK)`, `product_id (UUID FK -> products.id ON DELETE SET NULL, nullable)`, `producer_id (UUID FK -> profiles.id ON DELETE CASCADE NOT NULL)`, `client_id (UUID FK -> profiles.id ON DELETE CASCADE NOT NULL)`, `created_at (TIMESTAMPTZ)`.
     - Relaciones: `profiles (1) --- (0..*) chats` (doble rol: como `producer_id` y como `client_id`) y `products (0..1) --- (0..*) chats`.
  6. **`public.messages`:** `id (UUID PK)`, `chat_id (UUID FK -> chats.id ON DELETE CASCADE NOT NULL)`, `sender_id (UUID FK -> profiles.id ON DELETE CASCADE NOT NULL)`, `content (TEXT NOT NULL)`, `created_at (TIMESTAMPTZ)`. *(Anotar: incluida en publicación `supabase_realtime`)*.
     - Relaciones: `chats (1) --- (0..*) messages` y `profiles (1) --- (0..*) messages`.
  7. **`public.official_market_prices` (Entidad independiente — Referencia Secundaria ODEPA):** `id (UUID PK)`, `source`, `source_dataset`, `product_name`, `variety`, `quality`, `market`, `region`, `min_price`, `max_price`, `avg_price`, `unit`, `record_date`, `created_at` (`UNIQUE (source, product_name, variety, quality, market, record_date)`).
  8. **`public.escrow_transactions` (`[Migración Local Preparada]`):** `id (UUID PK)`, `product_id (UUID FK -> products.id ON DELETE SET NULL)`, `buyer_id (UUID FK -> auth.users.id ON DELETE SET NULL, nullable post-borrado)`, `producer_id (UUID FK -> auth.users.id ON DELETE SET NULL, nullable post-borrado)`, `crop_type`, `quality_grade`, `unit`, `quantity_units (> 0)`, `price_per_unit (> 0)`, `total_amount (NUMERIC GENERATED ALWAYS AS (quantity_units * price_per_unit) STORED)`, `commune`, `region`, `status (CHECK IN ('pending','funds_held','in_transit','delivered','completed','cancelled','disputed'))`, `consent_anonymized_stats (BOOLEAN DEFAULT false)`, `disassociated_at (TIMESTAMPTZ)`, `created_at`, `updated_at`, `completed_at`.
     - Relaciones: `auth.users (0..1) --- (0..*) escrow_transactions` (como `buyer_id` y `producer_id`, `ON DELETE SET NULL` para no bloquear `delete_own_account`) y `products (0..1) --- (0..*) escrow_transactions`.
  9. **`public.market_prices_anonymized` (`[Almacén Disociado Interno — Sin SELECT directo]`):** `id (UUID PK)`, `crop_type`, `quality_grade`, `price_per_unit (> 0)`, `volume_bracket`, `unit`, `commune`, `region`, `producer_pseudo_hash (VARCHAR(64))`, `buyer_pseudo_hash (VARCHAR(64))`, `transaction_date (DATE)`, `created_at`.
     - **Vínculo especial:** Trazar una **flecha punteada SIN pata de gallo ni FK** desde `escrow_transactions` hacia `market_prices_anonymized` rotulada: **`<<Disociación irreversible vía trigger trg_20 (SIN Foreign Key — Ley N.° 21.719)>>`**.
  10. **`public.business_matches` (Recuadro punteado gris `[Diseñada Fase B — No implementada]`):** `id (UUID PK)`, `order_id (FK)`, `product_id (FK)`, `client_id (FK)`, `producer_id (FK)`, `score_pct`, `distance_km`, `price_diff_pct`, `status`, `created_at`.
- **Errores a evitar:** **Jamás dibujar una línea de Foreign Key (FK) hacia `market_prices_anonymized`** ni dejar `ON DELETE RESTRICT` en `escrow_transactions` (fue corregido a `ON DELETE SET NULL` en Fase 1.2).

---

### 3.12 FIGURA 16.1 — Diagrama de Flujo de Continuidad Operacional, Recuperación ante Desastres (DRP) y Escalamiento de Incidentes
- **Indicadores que cubre:** `2.1.5.14` (3,6 pts) y `2.1.5.15` (3,0 pts).
- **Ubicación:** Capítulo 16, Subsección 16.2.2, inmediatamente después de la Tabla 16.1.
- **Notación:** Diagrama de Flujo Operacional / BPMN simplificado con **4 Carriles (Lanes)**.
- **Carriles y secuencia obligatoria:**
  - Carriles: (1) *Monitoreo y Detección*, (2) *Responsable TI / Software Engineer*, (3) *Plataformas Cloud (Vercel / Supabase)*, (4) *Comunicación y Cumplimiento Legal*.
  - Secuencia:
    1. Detección de incidente (alerta HTTP sintética, fallo de build/test o reporte de usuario) -> Clasificación en matriz **`SEV-1` a `SEV-4`** (Tabla 17.1).
    2. Compuerta XOR *"¿Compromete secretos (`CRON_SECRET`, `SERVICE_ROLE_KEY`), sesiones o datos personales (`Escenario D4`)?"*:
       - *Sí:* Contención en $\le 30\text{ min}$: rotar llaves en Vercel/Supabase Dashboard + invalidar sesiones + auditar tablas + evaluar notificación conforme a Ley N.° 21.719.
    3. Compuerta XOR *"¿El incidente radica en Frontend/SSR (`D1`/`D2`), Base de Datos/Migración (`D3`) o Fuente Externa (`D5`/`D6`)?"*:
       - *Rama `D1/D2` (Frontend/Vercel):* Ejecutar *Instant Rollback* en Vercel (`RTO <= 15 min`, `RPO = 0`) o despliegue de contingencia si cae la región Edge.
       - *Rama `D3` (Base de Datos/Migración):* Dado que las migraciones `20261114000001` y `20261123000001` son **`FORWARD-ONLY`**, aplicar *snapshot* DDL previo / migración correctiva *forward-fix* o restaurar **Respaldo Diario Automatizado de Supabase Pro Base (`RPO <= 24 h` financiado en Fase 1)** —o `PITR (RPO <= 15 min)` en Fase de Escalamiento— más restauración del respaldo semanal independiente de **Supabase Storage** (`product-images`, `avatars`).
       - *Rama `D5/D6` (ODEPA / PSP Externo):* Mantener degradación controlada (caché `official_market_prices`, estado `migrationPending` o desactivación temporal de checkout).
    4. Verificación de salud post-recuperación: ejecutar `npm run lint`, `npx tsc --noEmit`, `npm test` (`73/73`), `http-security-e2e.mjs` (`7/7`) y suite `pgTAP` (`22/22`).
    5. Compuerta XOR *"¿Servicio restablecido dentro del RTO comprometido?"* (*Sí:* cierre formal y documento Post-Mortem en $\le 48\text{ h}$; *No:* escalamiento y aviso a usuarios afectados).
- **Errores a evitar:** No presentar un script de `DROP POLICY` vacío como rollback automático (dejaría las tablas en estado `deny-all`; nuestras migraciones son `FORWARD-ONLY` con restauración desde snapshot DDL o backup).

---

### 3.13 FIGURA 18.1 — Carta Gantt y Hoja de Ruta de Fases y Sprints Adaptativos (Semanas 1 a 16)
- **Indicadores que cubre:** `2.1.6.16` (2,4 pts) y `1.1.3.8` (3,0 pts).
- **Ubicación:** Capítulo 18, Subsección 18.1, inmediatamente después de la Tabla 18.1.
- **Notación:** Diagrama de Gantt con barras horizontales por Sprint, dependencias Fin-a-Inicio (`FS`), **Ruta Crítica resaltada en rojo/naranja**, **Línea Vertical de Corte en Semana 10 (`23-11-2026`)** e **Hito Diamante *Go/No-Go* en Sprint 7**.
- **Barras y fechas exactas que deben figurar:**
  - **Bloque Ejecutado MVP (Barras Verdes — Semanas 1 a 8):**
    - *Sprint 1 (`S1–S2`, `10 ago – 23 ago 2026`, `18 SP / 36 h`):* Inicialización Next.js 16 + esquema base Supabase + Auth por rol + `/profile` con `delete_own_account`.
    - *Sprint 2 (`S3–S4`, `24 ago – 06 sep 2026`, `15 SP / 32 h`):* ETL `/api/sync-market` + ingesta ODEPA CKAN + `MarketPanel.tsx`.
    - *Sprint 3 (`S5–S6`, `07 sep – 19 oct 2026`, `20 SP / 40 h`):* `MapRadar.tsx` (Leaflet/OSM, `ssr: false`) + publicación de cosechas con GPS e imágenes.
    - *Sprint 4 (`S7–S8`, `20 oct – 26 oct 2026`, `21 SP / 44 h`):* `purchase_orders` + matching básico + `ChatWidget.tsx` (Realtime) + `EscrowAgreementModal.tsx` (`pending`).
  - **Bloque Ejecutado Hardening, Privacidad y Factibilidad (Barra Azul — Semanas 9 a 10):**
    - *Sprint 5 (`S9–S10`, `27 oct – 23 nov 2026`, `32 SP / 64 h`):* Pizarra Colaborativa ($k \ge 3$) + estudio financiero 36M y auditoría de comisiones + **Hardening Fases 1 a 1.6** (`/admin` SSR + `HttpOnly` + refresh JWT, `CSP`/`HSTS`, avatares SVG e iconos locales, 4 migraciones SQL + 2 scripts privilegiados + 22 tests `pgTAP` preparados, `73/73` tests Vitest y `7/7` HTTP E2E aprobados).
  - **Línea Vertical Roja en fin de Semana 10:** **`"CORTE ACTUAL — ENTREGA Y DEFENSA PROYECTO DE TÍTULO (23-11-2026)"`**.
  - **Bloque Proyectado Post-Defensa (Barras Grises Punteadas — Semanas 11 a 16):**
    - *Sprint 6 (`S11–S12`, Post-Defensa, `21 SP / 44 h`):* Instalación WSL 2 + Rancher Desktop Moby -> ejecución local real de las `22` pruebas `pgTAP` -> despliegue en Staging aislado -> `.github/workflows` + `vercel.json` + filtro regional ODEPA.
    - *Sprint 7 (`S13–S14`, Post-Defensa, `18 SP / 38 h`):* Validación empírica en terreno en Ñuble ($N \ge 30$: 15 productores + 15 compradores) + auditoría Lighthouse 4G/3G y WCAG 2.1 AA -> **Diamante Hito: `Decisión Go/No-Go Comercial`**.
    - *Sprint 8 (`S15–S16`, Post-Defensa, `21 SP / 44 h`):* Piloto comercial en Ñuble + integración `Fintoc Split Payments` sin custodia + facturación electrónica SII + monitoreo productivo.
  - **Ruta Crítica (destacada con contorno grueso rojo):** `Sprint 1 -> Sprint 3 -> Sprint 4 -> Sprint 5 -> Sprint 6 -> Sprint 7 (Go/No-Go) -> Sprint 8` (mostrando `Sprint 2` como rama convergente hacia `Sprint 5`).
- **Errores a evitar:** No mostrar los Sprints 6, 7 u 8 como completados ni omitir la línea vertical de corte al `23-11-2026`.
