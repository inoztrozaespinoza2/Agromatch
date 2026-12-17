# PENDIENTES EXCLUSIVOS DEL AUTOR ANTES DE LA ENTREGA FINAL Y DEFENSA

**Proyecto:** AgroMatch — Informe de Proyecto de Título  
**Fecha de corte:** 23 de noviembre de 2026  

Este documento concentra **únicamente** las acciones, evidencias y decisiones que **no pueden ser resueltas de forma documental** y que requieren intervención directa del autor antes de entregar la versión definitiva del informe y enfrentar la comisión evaluadora.

---

## 1. Prioridad Crítica — Bloqueantes para Calificación y Entrega Final

### 1.1 Construcción e Inserción Manual de los 12 Diagramas (Impacta 24,0 / 60,0 pts directos + 6,6 pts de apoyo)

Cada marcador `[INSERTAR FIGURA ...]` en `docs/INFORME_PROYECTO_DE_TITULO_AGROMATCH.md` contiene su especificación técnica corregida (9 campos) lista para dibujar en Draw.io / Lucidchart / Visio / Enterprise Architect:

- [ ] **Figura 10.1** (BPMN 2.0 — Indicador `2.1.2.3`, `4,8 pts`): Registro, Autenticación y Publicación Georreferenciada de Oferta Agrícola.
- [ ] **Figura 10.2** (BPMN 2.0 — Indicador `2.1.2.3`): Registro de Demanda, Exploración en Radar, Emparejamiento y Negociación Directa B2B.
- [ ] **Figura 10.3** (BPMN 2.0 — Indicador `2.1.2.3`): Formalización de Acuerdo Comercial, Flujo Escrow/Split Pago Objetivo y Disociación Irreversible *(verificar campos reales: `cropName` solo lectura, `quantity`, `pricePerUnit` y desajuste UI productor)*.
- [ ] **Figura 10.4** (BPMN 2.0 — Indicador `2.1.2.3`): Consulta de Pizarra Colaborativa de Precios Reales y Sincronización Secundaria ODEPA.
- [ ] **Figura 11.1** (UML 2.5.1 Casos de Uso — Indicador `2.1.2.4`, `3,0 pts`): Distinguir *Visitante Anónimo* y actor abstracto *Usuario Autenticado* (heredado por *Productor*, *Comprador Comercial* y *Administrador*).
- [ ] **Figura 11.2** (UML 2.5.1 Componentes — Indicador `2.1.2.4`): Incluir anotación de `AuthButton.tsx` (no montado) y orígenes externos (CDNs Leaflet y `api.dicebear.com`).
- [ ] **Figura 11.3** (Topología de Red — Indicador `2.1.2.6`, `3,0 pts`): Mostrar tráfico `HTTPS 443 -> Kong -> PostgREST` (Supavisor interno detrás de PostgREST) y los 6 orígenes externos del navegador.
- [ ] **Figura 11.4** (Infraestructura Cloud — Indicador `2.1.2.7`, `3,0 pts`): Diferenciar Fase 1 financiada (Supabase Pro base `RPO 24 h`) de escalamiento (PITR `+USD 100/mes`, excluye Storage).
- [ ] **Figura 11.5** (Arquitectura General — Indicador `2.1.2.8`, `3,0 pts`): Coherente con la topología y capas corregidas.
- [ ] **Figura 12.1** (MER *Crow's Foot* — Indicador `2.1.2.5`, `4,8 pts`): Incluir nota del desajuste `auth.users(id)` vs. `profiles(id)` y columna `retrieved_at` en `official_market_prices`.
- [ ] **Figura 16.1** (Flujo DRP e Incidentes — Indicadores `2.1.5.14` y `2.1.5.15`, `6,6 pts` apoyo): Incluir respaldo diario `RPO 24 h`, respaldo independiente de Storage y rollback parcial de `20261114000001`.
- [ ] **Figura 18.1** (Carta Gantt — Indicador `2.1.6.16`, `2,4 pts`): Fechas calendario reales (`10 ago` a `23 nov 2026`), línea de corte en Semana 10, **ruta crítica destacada** e hito diamante *Go/No-Go* en Sprint 7.

### 1.2 Datos Institucionales de Portada (`V-01`)

- [ ] Completar en la portada del informe: **nombre del profesor guía oficial** de Proyecto de Título, código/sección de la asignatura y fecha oficial de entrega final.

---

## 2. Prioridad Alta — Decisiones Estratégicas para la Defensa Oral

### 2.1 Definición Única de Propuesta Comercial (`V-05`)

La comisión detectará inmediatamente la tensión entre Khipu cuenta única (`CLP 434`, viola regla *no-custody*) y Fintoc Split (`CLP 1.904`, vuelve negativo el EBIT 36M de Híbrido D Base a `-CLP 1,81M`). El autor debe **elegir explícitamente una postura única** para su defensa:
- [ ] **Opción A (Recomendada para Fase 0–1):** Defender lanzamiento comercial inicial con **Modelo C (SaaS sin custodia, `CLP 0` comisión transaccional)** mientras se valida tracción, difiriendo *Split Payments* a una segunda etapa.
- [ ] **Opción B:** Defender **Híbrido D recalibrado** subiendo la comisión a `>= 3,5 %` o traspasando el costo de Fintoc Split al comprador (*pass-through*) y actualizando posteriormente `Modelo_Financiero_AgroMatch_36M.xlsx` (incluyendo además `CAPEX legal CLP 450k`, presupuesto legal mensual e `IDPC 12,5 %`).

### 2.2 Alineación de Diapositivas de Defensa con el Código Real (`V-02`, `V-03`, `V-08`)

- [ ] **Tutorial guiado (`V-03`):** Retirar de las diapositivas de defensa la afirmación de que existe un *"tutorial guiado integrado en la app"* (salvo que decida implementarlo antes de la defensa).
- [ ] **Cifras heredadas (`V-02`):** No citar en la defensa `81,5 %` de pequeña agricultura ni márgenes `150 %–300 %` salvo que aporte el PDF original del *Informativo INIA Quilamapu N.° 45*. Usar exclusivamente los datos oficiales verificados (`75,0 %` UPA `< 20 ha`, `69,31 %` fuga a Santiago, `7,66 %` origen Ñuble en Agro Chillán).
- [ ] **Fuentes de `Links.txt` (`V-08`):** Decidir si descartar definitivamente el video de YouTube y la nota de `radiofavorita.cl` o revisarlos para citarlos formalmente.

### 2.3 Evidencia Empírica de Terreno (`V-04`)

- [ ] Si las pruebas con 4 agricultores y 3 comercios de *Innovación y Emprendimiento III* (`3_1_2_3` y `3_1_3_4`) se ejecutaron realmente, **adjuntar actas, fotos o tabulación real** como anexo.
- [ ] Si no existen registros primarios, mantener la postura honesta del informe (`N = 0` entrevistas económicas ejecutadas) y, opcionalmente antes de la defensa, realizar un sondeo piloto preliminar usando los guiones ya listos en `investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md`.

---

## 3. Prioridad Media-Alta — Verificaciones Técnicas Opcionales Pre-Defensa (Obligatorias Pre-Piloto)

Estas acciones **no son obligatorias para entregar el documento teórico**, pero ejecutarlas en un parche separado (autorizado por el autor) fortalecería considerablemente la demostración en vivo frente a la comisión:

- [ ] **Inspeccionar Supabase remoto (`V-09`, `V-12`):** Revisar en el dashboard de Supabase (a) la política `UPDATE` vigente sobre `profiles` para confirmar si `profiles.role` está protegida o expuesta, y (b) la **región AWS real** del proyecto para registrarla exactamente en Tabla 8.3 y Cap. 16.
- [ ] **Corregir texto legal de UI (`V-07`):** Cambiar `"Total bajo custodia Escrow"` en `src/components/EscrowAgreementModal.tsx` a un texto que refleje fielmente el registro de intención sin custodia financiera real, y ocultar el botón `Escrow` a productores en `ChatWidget.tsx`.
- [ ] **Corregir migración SQL local antes de aplicarla en remoto (`V-10`):** Antes de ejecutar `20261114000001_collaborative_price_board_privacy.sql` en staging/producción, agregar `DROP POLICY` sobre la política `UPDATE` permisiva de `20261022000000`, resolver el conflicto de `ON DELETE RESTRICT` con `delete_own_account` y completar el script de *rollback*.
- [ ] **Privacidad y resiliencia frontend (`V-11`, `V-12`):** Reemplazar `api.dicebear.com` por avatares locales SVG sin transmitir `full_name`, mover íconos de Leaflet a `public/`, configurar `vercel.json` + filtro regional en `/api/sync-market`, remover el `update({ role: 'cliente' })` de `Sidebar.tsx`, configurar `CSP` en `next.config.ts` y crear `.github/workflows/`.
- [ ] **Evidencia de pruebas en entorno staging (`V-06`):** Si desea elevar la evidencia del indicador `2.1.4.11`, aplicar la migración corregida en un proyecto staging y capturar resultados reales de `PRU-09..14` (pgTAP), `PRU-16` (Lighthouse 4G) y `PRU-17` (axe-core WCAG 2.1 AA).
