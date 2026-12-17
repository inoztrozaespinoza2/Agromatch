# ESTUDIO DE VIABILIDAD ECONÓMICA Y FINANCIERA INDEPENDIENTE — AGROMATCH

**Proyecto:** AgroMatch — Marketplace B2B Agrícola e Inteligencia de Precios (Región de Ñuble, Chile)  
**Instancia:** Defensa Académica de Proyecto de Título (Ingeniería en Informática, INACAP)  
**Fecha de corte documental, fuentes y parámetros macroeconómicos:** 14 de noviembre de 2026  
**Modelo financiero editable vinculado:** [Modelo_Financiero_AgroMatch_36M.xlsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) (7 hojas auditadas en Microsoft Excel 16.0 con **0 errores de fórmula**)  
**Matriz de fuentes y guiones de entrevista:** [MATRIZ_FUENTES_Y_ENTREVISTAS.md](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md)

---

## RESUMEN EJECUTIVO Y VEREDICTO TÉCNICO-ECONÓMICO

> **VEREDICTO CENTRAL:**  
> El modelo de negocio planteado originalmente bajo una **comisión pura del `1%`** sobre el valor transado (**GMV**) **NO es económicamente viable ni financieramente sostenible en Chile**, ni siquiera operando con la pasarela bancaria más barata del país (**Khipu**), trasladando el costo de la pasarela al comprador (*pass-through*) o eliminando el 100% de las remuneraciones humanas (*Modo Lean*).  
>  
> No obstante, el proyecto **SÍ puede volverse viable y defendible** si pivota hacia un **Modelo Híbrido D (comisión `3,0%` + Membresía SaaS Compradores Pro `$24.990 CLP/mes` + `0,5%` servicios complementarios, equivalente a un *take rate* efectivo combinado de `5,93%`)**, mantiene arquitectura *asset-light* sin logística ni inventario propio y evita custodiar fondos directamente bajo Ley Fintec N.° 21.521. Aun así, dicha viabilidad exige ejecutar validación empírica en terreno (`N >= 30`) y controlar estrictamente el *churn* (`<= 5,0%/mes`), ya que en el escenario conservador también resulta deficitario.

| Indicador Crítico (Base 36 Meses, CLP Netos sin IVA) | Modelo Propuesto (`1%` Puro Base) | Modelo `1%` + Pass-Through PSP | Modelo `1%` Modo Lean (`$0` Sueldos) | **Modelo Híbrido D Rediseñado (Base)** | Veredicto Económico |
|---|---|---|---|---|---|
| **Take Rate Efectivo Combinado** | `1,00%` | `1,00%` | `1,00%` | **`5,93%`** | `+493 pb` por combinación SaaS+Tx |
| **Pasarela Mínima Viable (Ticket `$160k` neto)** | Khipu fijo `$434` (`0,0105 UF`) | Comprador paga Khipu | Khipu fijo `$434` | Khipu fijo `$434` (o Split Fintoc c/3%) | Con Fintoc/Webpay/Flow el `1%` da pérdida bruta |
| **Margen de Contribución / Orden** | `$666` (`41,6%`) | `$1.100` (`68,8%`) | `$666` (`41,6%`) | **`$8.553` (`90,2%`)** | `12,8x` más margen por pedido |
| **ARPU Mensual por Comprador Activo** | `$3.520` | `$3.520` | `$3.520` | **`$21.347`** | Recurre vía SaaS (`35%` adopción) |
| **LTV Comprador Activo** | `$26.641` | `$44.000` | `$26.641` | **`$384.902`** | `1%` destruye valor (`LTV < CAC`) |
| **CAC Blended (Comprador + Prod. prorrateado)** | `$65.286` | `$65.286` | `$65.286` | **`$65.769`** | Ratio `Prod./Compr.` `0,54x` |
| **Ratio LTV / CAC** (Meta `>= 3,00x`) | **`0,41x`** | **`0,67x`** | **`0,41x`** | **`5,85x`** | Saludable solo en Híbrido D Base/Opt. |
| **Payback de CAC** | `44,6 meses` | `27,0 meses` | `44,6 meses` | **`3,4 meses`** | Recuperación dentro del 1er trimestre |
| **GMV Acumulado 36 Meses** | `$1.468.702.654` | `$1.468.702.654` | `$1.468.702.654` | **`$1.709.059.790`** | `18,35%` del SAM de Ñuble en Año 3 |
| **EBIT Acumulado 36 Meses** | **`($65.463.346)`** | **`($61.479.831)`** | **`($28.503.346)`** | **`+$13.890.766`** | Único positivo en escenario Base |
| **Caja Acumulada Mes 36** | **`($65.738.336)`** | **`($61.754.821)`** | **`($28.778.336)`** | **`+$13.615.776`** | Saldo positivo tras descontar CAPEX |
| **Mes Break-Even Operacional / Caja Acum.** | **NUNCA / NUNCA** | **NUNCA / NUNCA** | **NUNCA / NUNCA** | **`Mes 10 / Mes 25`** | Valle máx. capital Híbrido Base: **`($4.351.805)`** |

**Regla de rigor de este informe:** Ninguna cifra externa ha sido inventada. Todos los datos se clasifican explícitamente como `[Dato Oficial]`, `[Estimación Verificable]`, `[Supuesto]` o `[Escenario Hipotético]`. Las proyecciones de usuario, conversión y costos laborales internos son modelamiento ex-ante pendientes de validación en terreno mediante los guiones incluidos.

---

## FASE 1: AUDITORÍA DE COHERENCIA ENTRE CÓDIGO, DOCUMENTACIÓN Y MODELO DE NEGOCIO

La auditoría estricta de solo lectura sobre el repositorio en `Next.js 16.3.0 / React 19.2.8 / TypeScript 5 / Supabase JS 2.112.2 / Recharts 3.10.1 / Leaflet 1.9.4` ([package.json](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/package.json#L12-L32)) y los tres entregables académicos previos (`Entregable1.docx`, `Entregable2_v2.docx` y `AgroMatch_Evaluacion2.pptx`) evidencia una brecha crítica entre lo construido en software, lo redactado académicamente y las exigencias de un marketplace transaccional monetizado:

| Dimensión del Negocio | Implementado Realmente en Código / Migraciones | Documentado en Entregables Académicos / Especificaciones | Faltante o Riesgo Estructural para Operar el Negocio |
|---|---|---|---|
| **Monetización y Cobro de Comisión (`1%` u otra)** | **No implementado (`0%`).** No existe cálculo de comisión, planes SaaS, facturación SII ni tabla de cobros/liquidaciones. | Entregables 1 y 2 no fijan ni modelan la tasa del `1%`: solo mencionan MVP gratuito y futura comisión transaccional + analítica *premium*. | Toda la tesis comercial del `1%` carece de código, pasarela contratada y respaldo unitario en los entregables previos. |
| **Escrow / Pago Protegido** | [EscrowAgreementModal.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/components/EscrowAgreementModal.tsx#L17-L82) solo inserta una fila en `escrow_transactions` con `status: 'pending'` y `consent_anonymized_stats` desde [ChatWidget.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/components/ChatWidget.tsx#L250-L304). **No captura dinero, no integra pasarela ni libera fondos.** | Presentado en UI y diapositivas como "custodia protegida". | Custodiar o intermediar dinero directamente en cuentas propias activa exigencias de la **Ley Fintec N.° 21.521** y **CMF NCG 502** (giro exclusivo y patrimonio mínimo referencial desde `5.000 UF` ≈ `$206,6M CLP`). |
| **Pizarra de Precios Colaborativa e Inteligencia de Mercado** | Implementada arquitectura técnica en [CollaborativePriceBoard.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/components/CollaborativePriceBoard.tsx#L1-L100), servicio y migración `20261114000001_collaborative_price_board_privacy.sql` separados de ODEPA. | Especificación Fase B prioriza precios comunitarios anonimizados de Ñuble y relega ODEPA a referencia secundaria opcional (`sync-market/route.ts` exige `CRON_SECRET` y bloquea mocks en producción). | Riesgo de **arranque en frío (*cold-start*)**: sin transacciones completadas suficientes que alcancen umbral de *k-anonimato* (`k >= 3` productores independientes), la pizarra local queda vacía los primeros meses. |
| **Matching B2B y Mapa Georreferenciado** | En [dashboard/page.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/app/dashboard/page.tsx#L557-L562) el matching sigue siendo un `.filter()` en memoria cliente entre catálogo y órdenes de compra; mapa en `MapRadar.tsx`. | Descrito en el informe técnico como pilar diferenciador B2B con trazabilidad comercial. | Escala bien para MVP (<500 publicaciones), pero carece aún de alertas automáticas, SLA logístico, cálculo de flete y retención anti-evasión. |
| **Seguridad y Gobernanza Operacional** | Persiste deuda puntual observada en [Sidebar.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/components/Sidebar.tsx#L39-L46) (`handleLogout` intenta bajar rol `admin` a `cliente`) y el rol `admin` no está endurecido para backoffice comercial/conciliación. | En informes previos se declara arquitectura segura con RLS y cumplimiento de privacidad. | Sin conciliación administrativa real, soporte de disputas ni revocación de consentimientos operativa para **Ley N.° 21.719** (vigencia plena `01-dic-2026`), no es posible cobrar comisiones escalables sin riesgo legal/operacional. |

**Conclusión de Fase 1:** AgroMatch dispone hoy de un **MVP funcional de catálogo, chat en tiempo real, registro de acuerdos y base arquitectónica de pizarra colaborativa**, pero **no tiene infraestructura financiera ni modelo de ingresos validado**. Esto convierte el rediseño financiero en una decisión oportuna antes de escribir integraciones de pago irreversibles.

---

## FASE 2: DIMENSIONAMIENTO DE MERCADO EN LA REGIÓN DE ÑUBLE (TAM / SAM / SOM)

### 2.1 Rigor Metodológico: Desagregación Estricta y Doble Contraste

Para resistir escrutinio académico, este estudio **rechaza** asignar un porcentaje arbitrario del PIB silvoagropecuario regional de Ñuble (`~$387 mil millones CLP`, `~11%` del PIB regional `[Dato Oficial ODEPA 2026]`) porque dicho agregado incluye forestal, vitivinicultura industrial, cereales de bodega, leche/carne y berries de agroexportación que **no transan en un marketplace fresco HORECA/verdulería**. Asimismo, **evita** usar el total bruto del Sector G SII (`12.695` empresas) por incluir ferreterías, automotrices y vestuario, y separa estrictamente UPAs censales de empresas tributarias SII:

| Universo Territorial Medido (Región de Ñuble, 21 Comunas) | Magnitud | En Chillán | Clasificación y Fuente Oficial | Advertencia contra Doble Conteo / Error Frecuente |
|---|---|---|---|---|
| **Población Regional (Censo 2024)** | `512.289 hab.` | `190.382` (`37,2%`) | `[Dato Oficial]` INE Censo 2024 (`234.845` viviendas) | Base de demanda final; Chillán + Chillán Viejo suman `223.070 hab.` (`43,5%`). |
| **Unidades Productivas Agropecuarias (UPA)** | `12.171 UPA` | N/D | `[Dato Oficial]` INE VIII Censo Agropecuario (`9.132 < 20 ha = 75%`) | Incluye `+4.032 UAC` de autoconsumo (`16.203` totales). No son compradores ni todas tienen oferta comercial continua. |
| **Empresas Formales Sector A (SII 2024)** | `7.093 emp.` | `938` (`13,2%`) | `[Dato Oficial]` BCN / SII 2024 (`38.425` trab. dep.) | Incluye ganadería, silvicultura y cultivos extensivos (trigo/avena/remolacha). |
| **UPAs de Hortalizas, Hongos y Aromáticas** | `2.709 UPA` | N/D | `[Dato Oficial]` INE VIII Censo (`4.743 ha`) | Base real de horticultores; encuesta anual monitorea `2.142 ha` (excl. papa `~2.500 ha`). |
| **Huertos Frutales Comerciales (`>= 0,5 ha`)** | `1.049 huertos` | Ver Catastro | `[Dato Oficial]` Catastro Frutícola ODEPA–CIREN Dic 2024 | `20.619,77 ha`, pero **el `91,677%` (`50,847%` exp. + `40,830%` agroind.) NO va al mercado fresco interno.** |
| **Empresas Formales HORECA (SII Sector I)** | **`2.838 emp.`** | **`1.122` (`39,5%`)** | `[Dato Oficial]` BCN / SII 2024 (`6.097` trab. dep. = `2,15 trab./emp.`) | Universo objetivo limpio 1 (restaurantes, hoteles, casinos, cafeterías). |
| **Almacenes / Minimarkets / Verdulerías Est.** | `~3.920 loc.` | `~1.705` | `[Estimación Verificable]` Sercotec `146.000` Chile × `2,685%` Sector G Ñuble | `81%` usa registros en papel; solo un subconjunto rota frutas/verduras frescas relevantes. |
| **Minoristas c/ Sección Fresca Relevante (`30%`)** | **`1.176 loc.`** | **`512`** | `[Supuesto]` Subconjunto sobre `3.920` establecimientos | Universo objetivo limpio 2 (verdulerías y minimarkets con abasto fresco semanal). |

### 2.2 Cálculo Bottom-Up: TAM (Lente Demanda B2B) -> SAM -> SOM Años 1–3

Calculado y auditado dinámicamente en la hoja [2_TAM_SAM_SOM_Nuble](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx):

1. **TAM Regional (Demanda Anual de Frutas y Verduras Frescas B2B en Ñuble, Netos sin IVA):**
   - **Segmento HORECA Formal (`2.838` empresas SII Sector I):** con tamaño promedio oficial de `2,15` trabajadores dependientes/empresa (`[Dato Oficial BCN/SII]`), asumiendo compra neta de frescos de `$320.000 CLP/mes` (`~20` días/mes × `$16.000/día`, `[Supuesto]`) = **`$10.897.920.000 CLP/año`**.
   - **Segmento Verdulerías y Minimarkets Frescos (`1.176` locales estimados):** asumiendo abasto mayorista neto de `$850.000 CLP/mes` (`~$212k/semana`, `[Supuesto]`) = **`$11.995.200.000 CLP/año`**.
   - **TAM Total Demanda B2B Fresca Ñuble (`4.014` compradores totales):** **`$22.893.120.000 CLP/año`** (`~$22,89 mil millones CLP`, `[Estimación Verificable + Supuesto]`).
   - *Prueba de cordura externa (Triangulación ODEPA):* Los microdatos oficiales de ODEPA 2025 para el **Terminal Hortofrutícola Agro Chillán** (`13.113` registros) registran un volumen transado de **`$18.191.001.185 CLP` c/IVA (`$15,29 mil millones` netos)**, sin contar ventas extraprediales ni ferias libres (que en Chile canalizan `70%–80%` de la venta minorista final `[Dato Oficial FAO]`). La cota TAM de `$22,89 mil millones` es totalmente consistente con la escala real observada en Agro Chillán.

2. **SAM Regional (Mercado Servible Accesible por AgroMatch en Ñuble):**
   - **Filtro 1 — Canasta sustituible por oferta de Ñuble (`42,0%` `[Supuesto Empírico]`):** Un restaurante o verdulería no puede reemplazar con agricultores de Ñuble productos sin producción local continua en invierno o tropicales (plátano, palta de zona central/norte, cítricos, mango, tomate invernadero norte). De hecho, los microdatos ODEPA 2025 muestran que en Agro Chillán solo el `7,66%` (`$1.393,8M` de `$18.191,0M`) ingresó formalmente con origen declarado Ñuble/Diguillín (`[Dato Oficial ODEPA CKAN]`), mientras el `92,34%` vino de otras regiones o importación. Aun sustituyendo parte del rodeo hacia Lo Valledor, el tope técnico real de canasta regional está en torno a `35%–45%`. Aplicando `42%` al TAM queda una demanda localizable de **`$9.615.110.400 CLP/año`**.
   - **Filtro 2 — Formalidad tributaria, pago electrónico y no exigencia de crédito a 30 días (`60,0%` `[Supuesto]`):** En Ñuble el `20,6%` de las empresas SII (`8.341` de `40.386`) figuran "sin ventas/sin información" (`[Dato Oficial BCN/SII]`), y el canal minorista tradicional opera fuertemente en efectivo y crédito informal de casero. Aplicando `60%`, resultan **`2.408` compradores alcanzables** y un **SAM Ñuble = `$5.769.066.240 CLP/año` (`~$5,77 mil millones CLP`)**.

3. **Contrastación por Lente Oferta Agrícola de Ñuble:**
   - Sumando la fracción destinada a **mercado interno fresco** de los principales rubros regionales —Fruta comercial (`8,323%` de `115.792 ton` = `9.637 ton` `[Dato Oficial Catastro 2024]`), Papa (`~55.000 ton × 85%`), Zanahoria (`~18.800 ton × 90%`), Tomate consumo fresco (`~9.900 ton × 90%`), Espárrago (`25%` fresco vs agroindustria) y otras hortalizas (`~24.000 ton × 85%`)— Ñuble produce unas **`103.992 ton/año`** valorizadas mayoristamente en **`~$52.325 millones CLP/año`** (`[Estimación Verificable]` en hoja `2_TAM_SAM_SOM_Nuble` fila 37).
   - Sin embargo, el seguimiento oficial de ODEPA 2025 confirma que la oferta de origen Ñuble colocada en mercados mayoristas monitoreados (`$7.651,35M` en `3.711` observaciones) se concentra en **Zanahoria (`$6.249,2M`)** y se despacha en **`69,3%` a Santiago (Lo Valledor `$3.842,5M` + Vega Central `$1.460,7M`)**, quedando solo **`18,2%` (`$1.393,8M`) en Agro Chillán** (`[Dato Oficial ODEPA CKAN]`). En consecuencia, **la oferta existe físicamente para sostener el SAM (`$5,77B`), pero está capturada por intermediarios y fletes hacia la RM**; el cuello de botella real de AgroMatch no es falta de producción agrícola en Ñuble, sino **logística fraccionada y estacionalidad**.

4. **SOM Proyectado (Participación Capturable bajo Modelo Híbrido D Base en Ñuble):**
   - **SOM Año 1:** `64` compradores activos fin de período (`GMV = $142.635.425 CLP`), equivalente al **`2,47%` del SAM Ñuble** (`[Escenario Hipotético]`).
   - **SOM Año 2:** `154` compradores activos (`GMV = $507.943.117 CLP`), **`8,80%` del SAM Ñuble**.
   - **SOM Año 3:** `258` compradores activos (`GMV = $1.058.481.248 CLP`), **`18,35%` del SAM Ñuble** (concentrado en Chillán, San Carlos, Coihueco, Bulnes y Quillón).

---

## FASE 3: EVIDENCIA DEL PROBLEMA, PROPUESTA DE VALOR Y VALIDACIÓN DE CAMPO

### 3.1 Separación Estricta: Evidencia Verificada vs. Hipótesis No Validadas

| Afirmación del Proyecto AgroMatch | Evidencia Documental / Oficial Real (`2025–2026`) | Hipótesis Comercial Pendiente de Validar en Terreno |
|---|---|---|
| **Intermediación encarece y concentra márgenes en Santiago** | **Parcialmente respaldada `[Dato Oficial]`:** El `69,3%` del valor mayorista origen Ñuble monitoreado por ODEPA se transa en Lo Valledor/Vega Central y no localmente; simultáneamente el `92,34%` del volumen en Agro Chillán viene de fuera de Ñuble. | No está validado qué % real de restaurantes/verdulerías de Chillán está dispuesto a reemplazar su casero de Agro Chillán por compra digital directa (donde el productor puede no tener despacho propio). |
| **Volatilidad de precios y opacidad de ODEPA** | **Fuertemente respaldada `[Dato Oficial]`:** En Agro Chillán el saco de papa 25 kg subió `+94%` interanual (de `$5.488` prom. 2025 a `$10.625` prom. YTD 2026, tocando `$20.522` nacional en sep-2026 según Boletín de la Papa ODEPA Oct 2026); el agro regional oscila `2,37x` entre enero (`$2.297,1M`) y agosto (`$967,7M`). | No está comprobado aún que esa opacidad genere **disposición a pagar (`WTP`)** mensual de `$24.990 CLP` por alertas e histórico de precios en microempresas HORECA/almacenes. |
| **Demanda digital latente del canal B2B local** | **Solo parcial `[Dato Secundario]`:** El `81%` de los almacenes de barrio aún registra en papel (Sercotec), mostrando baja madurez digital administrativa (`2,15` trab./empresa HORECA SII). | No existe tasa empírica de adopción ni de retención en Ñuble (`N = 0` entrevistas ejecutadas a la fecha del informe). El `churn <= 5%/mes` y la frecuencia `2,25x/mes` son supuestos a testear. |
| **Pago protegido (Escrow) como palanca anti-riesgo** | **No respaldada operacionalmente `[Auditoría Código]`:** El flujo actual solo guarda estado `'pending'` sin dinero real y la custodia financiera directa es ilegal sin licencia Fintec (Ley 21.521). | Falta validar si el comprador HORECA exige crédito 15–30 días o acepta transferencia A2A anticipada/contra entrega (tipo Khipu). |

Para cerrar estas cuatro brechas antes de lanzar comercialmente, en [MATRIZ_FUENTES_Y_ENTREVISTAS.md](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md) se diseñaron **dos guiones semiestructurados (`N >= 15` productores + `N >= 15` compradores HORECA/verdulerías)** con umbrales cuantitativos *Go / No-Go*.

---

## FASE 4: AUDITORÍA DE MODELOS DE INGRESO, ESTRUCTURA DE QUIÉN PAGA Y PASARELAS CHILE

### 4.1 Prueba de Ácido de Pasarelas de Pago en Chile (`Noviembre 2026`)

Se probaron matemáticamente las tarifas públicas reales vigentes en Chile (con `UF = $41.329,80` e `IVA = 19%`) sobre el **pedido neto base de `$160.000 CLP`** (`$190.400 CLP` bruto cobrado por la pasarela), según consta en la hoja [3_Costos_y_Pasarelas](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx):

| Pasarela / Riel de Pago Chile | Tarifa Pública (`+ IVA`) `[Dato Oficial]` | Costo Neto Pasarela / Tx (CLP) | `%` sobre Venta Neta (`$160k`) | Margen Neto PSP con `1%` (`$1.600`) | Margen Neto PSP con `2%` (`$3.200`) | Margen Neto PSP con `3%` (`$4.800`) |
|---|---|---|---|---|---|---|
| **Khipu — Tarifa Fija** | `0,0105 UF + IVA` | **`$434`** (`$516` bruto) | **`0,27%`** | **`+$1.166`** | **`+$2.766`** | **`+$4.366`** |
| **Khipu — Tarifa Porcentual** | `0,69% + IVA` | `$1.314` (`$1.563` bruto) | `0,82%` | `+$286` | `+$1.886` | `+$3.486` |
| **Fintoc — API Directo A2A (c/ Split)** | `1,00% + IVA` | `$1.904` (`$2.266` bruto) | `1,19%` | **`($304)` PÉRDIDA** | `+$1.296` | `+$2.896` |
| **Fintoc — Plugins E-commerce** | `1,35% + IVA` | `$2.570` (`$3.059` bruto) | `1,61%` | **`($970)` PÉRDIDA** | `+$630` | `+$2.230` |
| **Transbank Webpay Débito** | `1,49% + IVA` | `$2.837` (`$3.376` bruto) | `1,77%` | **`($1.237)` PÉRDIDA** | `+$363` | `+$1.963` |
| **Transbank Webpay Crédito** | `2,29% + IVA` | `$4.360` (`$5.189` bruto) | `2,73%` | **`($2.760)` PÉRDIDA** | **`($1.160)` PÉRDIDA** | `+$440` |
| **Flow 3d / Mercado Pago 10d** | `2,89% + IVA` | `$5.503` (`$6.548` bruto) | `3,44%` | **`($3.903)` PÉRDIDA** | **`($2.303)` PÉRDIDA** | **`($703)` PÉRDIDA** |
| **Flow 1d / Mercado Pago Inst.** | `3,19% + IVA` | `$6.074` (`$7.228` bruto) | `3,80%` | **`($4.474)` PÉRDIDA** | **`($2.874)` PÉRDIDA** | **`($1.274)` PÉRDIDA** |

> **Hallazgo clave para la defensa:** Con cualquier pasarela de tarjetas (`Webpay`, `Flow`, `Mercado Pago`) e incluso con `Fintoc API Directo (1,00% + IVA = 1,19% bruto sobre el monto con IVA)`, cobrar una comisión del **`1%` absorbiendo el pago electrónico arroja margen bruto negativo desde la primera transacción (`-$304` a `-$4.474` CLP por orden)**. La única vía con margen bruto positivo al `1%` es **Khipu tarifa fija (`0,0105 UF = $434 CLP` netos)**, cuyo spread residual (`$1.166`) queda reducido a apenas **`$666` CLP** al restar `$500/orden` de soporte y conciliación.

### 4.2 Comparativa de los 5 Modelos de Monetización (`Año 2 Base: $1.160.029/mes` Fijo Op.)

Evaluación extraída de la hoja [4_Modelos_de_Ingresos](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) (soporte `$500/tx`, Khipu óptimo `$434/tx`, ticket `$160.000` neto):

| Modelo Evaluado | ¿Quién Paga? | Ingreso Neto / Orden | Costo Var. / Orden | Margen Contrib. / Orden (`%`) | Órdenes / Mes Break-Even Op. | GMV Mensual Break-Even Op. | Diagnóstico |
|---|---|---|---|---|---|---|---|
| **A1. Comisión `1%` Puro (c/ Fintoc `1%+IVA`)** | Productor / Split | `$1.600` | `$2.404` | **`($804)` (`-50,3%`)** | **NUNCA** | **INVIABLE** | Destruye caja en cada venta |
| **A2. Comisión `1%` Puro (c/ Khipu Fijo)** | Productor / Split | `$1.600` | `$934` | `$666` (`41,6%`) | `1.742 órd./mes` | `$278.720.000 / mes` | Exige ~60% del SAM regional solo para empatar |
| **A3. Comisión `1%` + Pass-Through PSP** | Comprador paga PSP | `$1.600` | `$500` | `$1.100` (`68,8%`) | `1.055 órd./mes` | `$168.800.000 / mes` | Sigue dando `LTV/CAC = 0,67x < 1,0x` |
| **B. Comisión `2%` Puro (c/ Khipu Fijo)** | Split `1% + 1%` | `$3.200` | `$934` | `$2.266` (`70,8%`) | `512 órd./mes` | `$81.920.000 / mes` | Exigente sin SaaS recurrente |
| **C. Solo Suscripción SaaS (`$29.990/mes`)** | Comprador Pro (`$0` tx) | `$13.329` *(prorr. 2,25 órd.)* | `$250` | `$13.079` (`98,1%`) | `89 órd./mes` *(~40 suscriptores)* | `$14.240.000 / mes` | **Cero riesgo Fintec 21.521; ideal Fase 0–1** |
| **D. HÍBRIDO RECOMENDADO (`3,0%` + SaaS `$24.990` + `0,5%`)** | Mixto (Split `1,5%+1,5%` + Comp. Pro `35%`) | **`$9.487`** | `$934` | **`$8.553` (`90,2%`)** | **`136 órd./mes`** | **`$21.760.000 / mes`** | **Óptimo sostenible (`Mes 10` BE Op.)** |
| **E. Servicios Desagregados (Analítica / Flete)** | Compradores / Agroind. | `$2.400` (`1,5%` eq.) | `$500` | `$1.900` (`79,2%`) | `611 órd./mes` | `$97.760.000 / mes` | Complemento útil dentro de C o D |

### 4.3 Análisis de Quién Paga la Comisión (Incidencia Económica)

1. **Cobrar `100%` al productor:** Pequeños agricultores comparan directamente contra pago en efectivo en predio (`0%`). Provoca **altísima tentación de elusión (*bypass*)** en el segundo pedido.
2. **Cobrar `100%` al comprador (fee + SaaS):** Reduce drásticamente la resistencia del productor (que entra gratis como oferta) y entrega **factura electrónica deducible de impuestos** al restaurante/verdulería, aunque limita adopción en almacenes informales sensibles al precio.
3. **Esquema Mixto / Split Transparente (`1,5%` comprador + `1,5%` productor o SaaS Pro comprador):** Minimiza fricción unilateral y ancla al comprador mediante herramientas de gestión e inteligencia de precios, mientras ofrece al productor flujo de demanda formal y respaldo de cobro vía split autorizado (Fintoc/Khipu cuando escale, o suscripción pura Fase 0–1).

---

## FASE 5: ESTRUCTURA REAL DE COSTOS EN CHILE (`NOVIEMBRE 2026`) Y RESTRICCIONES LEGALES

Modelada íntegramente en [3_Costos_y_Pasarelas](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) con parámetros oficiales (`USD = $984,49`, `UTM = $72.440`, `IMM = $553.553`, factor empleador `1,23x ≈ $680.870 CLP/mes` por jornada completa mínima):

### 5.1 CAPEX Inicial Pre-Operativo (Mes 0) y Costos Fijos Mensuales

| Rubro / Concepto (CLP Netos sin IVA) | Modo Lean MVP | Base Modelo / Formal | Fuente / Respaldo |
|---|---|---|---|
| Constitución SpA (Tu Empresa en un Día) + FEA / Notaría | `$1.000` | `$25.000` | `[Dato Oficial]` Plataforma digital gratuita; costo de firma/protocolo |
| Inicio de Actividades SII + Facturador Electrónico MiPyme | `$0` | `$0` | `[Dato Oficial]` sii.cl |
| Dominio `agromatch.cl` (NIC Chile, exento IVA, 1 año) | `$9.990` | `$9.990` | `[Dato Oficial]` nic.cl/dominios/tarifas.html |
| Registro de Marca INAPI (1 clase: tasas + Diario Oficial) | `$0` | `$240.000` | `[Estimación Verificable]` ~3 UTM + publicación |
| Asesoría Legal Base (T&C, Mandato, Ley 21.719) | `$0` *(Mes 0)* | `$450.000` *(rec.)* | `[Supuesto]` Base usa `$274.990` en Mes 0; legal externo considerado en Año 2–3 |
| **Total CAPEX Mes 0** | **`$10.990`** | **`$274.990`** *(Base)* / **`$724.990`** *(Rec.)* | Exacto en `3_Costos_y_Pasarelas` fila 11 |

| Costo Fijo Mensual (CLP Netos) | Año 1 | Año 2 | Año 3 | Sustento |
|---|---|---|---|---|
| **Vercel Pro** (obligatorio uso comercial: `$20 USD/mes`) | `$19.690` | `$19.690` | `$19.690` | `[Dato Oficial]` vercel.com/pricing (plan Hobby prohíbe uso comercial) |
| **Supabase Pro** (`$25` A1 / `$45` A2 / `$75 USD` A3 c/ overages) | `$24.612` | `$44.302` | `$73.837` | `[Dato Oficial / Est.]` supabase.com/pricing |
| **Dominio amort. + Email transaccional + Monitoreo/APIs** | `$15.833` | `$25.000` | `$35.000` | `[Oficial + Supuesto]` `$9.990/12` + Resend/Sentry/Workspace |
| **Oficina Virtual Chillán + Patente Municipal (1 UTM/año)** | `$13.037` | `$16.037` | `$18.037` | `[Dato Oficial / Est.]` Piso legal patente `1 UTM/año` + domicilio |
| **Contabilidad Pyme (F29 mensual + provisión F22 anual)** | `$55.000` | `$95.000` | `$125.000` | `[Estimación Verificable]` Tarifa mercado chileno Pyme c/ o s/ nómina |
| **SUBTOTAL MODO LEAN (`$0` SUELDOS)** | **`$128.172`** | **`$200.029`** | **`$271.563`** | **Referencia técnica mínima; irreal para operar ventas B2B sin equipo** |
| **Nómina / Soporte Comercial Terreno + Mantención TI** | `$320.000` | `$960.000` | `$1.800.000` | `[Supuesto + IMM]` A1: part-time; A2: 1 FTE (`~$681k` IMM c/leyes) + dev; A3: equipo mín. |
| **TOTAL COSTO FIJO OPERACIONAL REAL** | **`$448.172`** | **`$1.160.029`** | **`$2.071.563`** | **Usado en Proyección 36M Base (Conservador: `$320k/$720k/$1,2M`; Opt.: `$550k/$1,6M/$3,2M` nómina)** |

### 5.2 Restricciones Regulatorias no Modeladas en los Entregables Previos

1. **Ley N.° 21.521 (Ley Fintec) y CMF NCG 502 (Riesgo Crítico de Escrow):** Mantener dinero de terceros en cuentas de AgroMatch SpA esperando confirmación de entrega ("custodia o enrutamiento directo de fondos") constituye un servicio regulado por la CMF que exige **giro exclusivo**, inscripción en el **RPSF** y patrimonio mínimo referencial desde **`5.000 UF` (`~$206,6 millones CLP`)**, monto completamente prohibitivo para una startup regional. *Solución viable:* nunca tocar fondos propios ni actuar como cuenta recaudadora; operar inicialmente vía modelo **SaaS sin custodia (Modelo C)** o integrar un **PSP autorizado con *Split Payments* nativos** (como Fintoc/Mercado Pago cuando el *take rate* sea `>= 3%`).
2. **Ley N.° 21.719 de Protección de Datos Personales (Vigencia plena `01-dic-2026`):** El incumplimiento en consentimiento específico, trazabilidad y revocación acarrea multas gravísimas de hasta **`20.000 UTM` (`~$1.449 millones CLP`)**. La arquitectura de la Pizarra Colaborativa (`k >= 3` productores independientes y anonimización irreversible antes de publicar estadísticas agregadas) está bien encaminada para excluir las estadísticas agregadas del ámbito de dato personal, pero requiere completar la gestión real de revocación y aviso de privacidad antes del despliegue productivo.

---

## FASE 6: PROYECCIÓN FINANCIERA A 36 MESES (`MODELO 1%` VS. `MODELO HÍBRIDO D`)

Todas las proyecciones incorporan mes a mes la **curva empírica de estacionalidad de precios y volúmenes del Terminal Hortofrutícola Agro Chillán 2025** (`[Dato Oficial ODEPA CKAN]`, base promedio mensual = `1,000`, pico **enero = `1,515`**, valle **agosto = `0,638`**, oscilación de **`2,37x`**) y modelan retención mensual por cohortes (`Activos(t) = Activos(t-1)*(1 - Churn) + Nuevos(t)`).

### 6.1 Comparativa Consolidada 36 Meses (`6` Combinaciones Modelo × Escenario)

Resultados exactos auditados en Microsoft Excel desde [5_Proyeccion_36M_Modelo_1pct](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) y [6_Proyeccion_36M_Hibrido_D](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx):

| Modelo y Escenario | Compr. Activos M36 | Prod. Activos M36 | Órdenes Totales 36M | GMV Total 36M (CLP Netos) | Ingresos Totales 36M | Margen Contrib. 36M | Costos Fijos 36M | CAC Total 36M | EBIT Acumulado 36M | Caja Final M36 | Mes BE Op. / Acum. | Valle Mín. Caja |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **1% Conservador** | `96,8` | `73,9` | `3.678` | `$404.606.358` | `$4.046.064` | `$610.724` | `$34.077.161` | `$22.500.000` | **`($55.966.437)`** | **`($56.241.427)`** | NUNCA / NUNCA | `($56.241.427)` |
| **1% Base** | `214,0` | `135,3` | `9.179` | `$1.468.702.654` | `$14.687.027` | `$6.113.815` | `$44.157.161` | `$27.420.000` | **`($65.463.346)`** | **`($65.738.336)`** | NUNCA / NUNCA | `($65.738.336)` |
| **1% Optimista** | `470,1` | `268,8` | `23.467` | `$5.162.705.240` | `$51.627.052` | `$29.709.893` | `$71.397.161` | `$39.096.000` | **`($80.783.269)`** | **`($81.058.259)`** | NUNCA / NUNCA | `($81.058.259)` |
| **Híbrido D Conservador** | `126,5` | `78,3` | `4.578` | `$503.598.060` | `$28.783.897` | `$24.508.062` | `$34.077.161` | `$25.200.000` | **`($34.769.100)`** | **`($35.044.090)`** | NUNCA / NUNCA | `($35.044.090)` |
| **Híbrido D Base** | **`258,0`** | **`171,3`** | **`10.682`** | **`$1.709.059.790`** | **`$98.804.168`** | **`$88.827.927`** | **`$44.157.161`** | **`$30.780.000`** | **`+$13.890.766`** | **`+$13.615.776`** | **`M10 / M25`** | **`($4.351.805)`** |
| **Híbrido D Optimista** | `470,1` | `287,0` | `23.467` | `$5.162.705.240` | `$287.478.535` | `$265.561.375` | `$71.397.161` | `$39.528.000` | **`+$154.636.214`** | **`+$154.361.224`** | **`M6 / M10`** | `($2.310.323)` |

### 6.2 Desglose Anual y Evolución Mensual Crítica (`Modelo 1% Base` vs. `Híbrido D Base`)

- **Patología del Modelo `1% Base`:** En el Año 1 pierde `($10.380.984)` (`GMV $138,6M`); en el Año 2 pierde `($21.375.449)` (`GMV $457,6M`); en el Año 3 pierde `($33.706.913)` (`GMV $872,5M`). Incluso en el escenario **Optimista** (`$5,16B` de GMV acumulado —casi igual a todo el SAM anual de Ñuble—), la pérdida crece hasta **`($80.783.269)`**. Es un modelo **anti-escala**: crecer con nómina y CAC comercial acelera la quema de caja.
- **Dinámica Realista del `Híbrido D Base`:**
  - **Año 1 (`M1–M12`):** Recauda `$8.992.520`, alcanza equilibrio operacional mensual por primera vez en **Mes 10 (`+$111.009` EBIT)** gracias al repunte de primavera (`octubre = 1,001`) y cierra M12 con `64,3` compradores y caja acumulada `($3.073.132)`.
  - **Valle de Caja / Capital de Trabajo (`Mes 18`):** Al subir en Año 2 el gasto fijo operacional por contratación (`$448k -> $1.160k/mes`) junto al valle invernal de junio (`0,733`), la caja acumulada toca su punto mínimo histórico en **Mes 18 (`-$4.351.805 CLP`)**. Con un fondo inicial tipo Capital Semilla / CORFO Semilla Inicia (~`$5M–$15M CLP`) el negocio supera el valle sin insolvencia.
  - **Año 2 y Recuperación (`M13–M25`):** Logra resistir incluso el peor mes estacional del año (**Mes 20, agosto, índice `0,638`**) ya en EBIT positivo (`+$11.332`), cierra Año 2 con **`+$2.977.074` de EBIT anual** y apenas **`-$96.057`** de caja acumulada en M24, cruzando **break-even acumulado definitivo en el Mes 25 (`+$865.069`)**.
  - **Año 3 (`M25–M36`):** Escala hasta **`$1.058.481.248` de GMV anual** (`258,0` compradores y `171,3` productores activos), genera **`$59.689.231` de ingresos**, **`+$13.711.833` de EBIT anual** y finaliza con **`+$13.615.776 CLP` en caja** libre de deuda.
- **Advertencia Honesta sobre `Híbrido D Conservador`:** Si el ticket cae a `$110.000`, la adopción SaaS baja a `25%` (`$19.990`), el *churn* sube a `7,0%/mes` y los compradores finales llegan solo a `126,5`, **también acumula déficit (`-$34.769.100` EBIT 36M)** si se mantienen costos fijos de `$11,0M–$17,7M/año`. En escenario conservador debe congelarse la expansión de nómina hasta superar los `140` compradores activos.

---

## FASE 7: LOS 12 KPIs DE UNIT ECONOMICS Y ANÁLISIS DE SENSIBILIDAD 2D

Calculados en la hoja [7_Unit_Economics_Sensibilidad](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) (todos `[Escenario Hipotético]` excepto componentes tarifarios oficiales):

| # | KPI de Unit Economics | `1%` Conserv. | **`1%` Base** | `1%` Optim. | Híbrido D Cons. | **Híbrido D Base** | Híbrido D Opt. | Benchmark Saludable B2B |
|---|---|---|---|---|---|---|---|---|
| **1** | **GMV Anual Año 3** | `$219,2M` | `$872,5M` | `$3.330,6M` | `$290,4M` | **`$1.058,5M`** | `$3.330,6M` | Referencia SAM `$5.769M` |
| **2** | **Ticket Neto / Orden** | `$110.000` | `$160.000` | `$220.000` | `$110.000` | **`$160.000`** | `$220.000` | `$90k–$220k` local |
| **3** | **Frecuencia Promedio (M18)** | `1,75` | `2,20` | `2,85` | `1,80` | **`2,25`** | `2,85` | `2,0–4,0 órd./mes` |
| **4** | **Take Rate Efectivo** | `1,00%` | **`1,00%`** | `1,00%` | `5,82%` | **`5,93%`** | `5,71%` | `3%–10%` asset-light |
| **5** | **ARPU Mensual Comprador** | `$1.925` | `$3.520` | `$6.270` | `$11.532` | **`$21.347`** | `$35.822` | `> $15.000/mes` |
| **6** | **Margen Contribución / Orden (`%`)** | `$166` (`15,1%`) | **`$666` (`41,6%`)** | `$1.266` (`57,5%`) | `$5.472` (`85,4%`) | **`$8.553` (`90,2%`)** | `$11.635` (`92,6%`) | `> 70%` |
| **7** | **Churn Mensual Compradores** | `8,0%` | `5,5%` | `3,5%` | `7,0%` | **`5,0%`** | `3,5%` | `<= 5,0%/mes` |
| **8** | **Retención Anual Cohorte (12M)** | `36,8%` | `50,7%` | `65,2%` | `41,9%` | **`54,0%`** | `65,2%` | `> 50% a 12 meses` |
| **9** | **CAC Blended** *(Compr.+Prod.)* | `$89.286` | `$65.286` | `$54.300` | `$87.500` | **`$65.769`** | `$54.900` | `<= $75.000` |
| **10** | **LTV Comprador Activo** | `$3.632` | **`$26.641`** | `$103.092` | `$140.720` | **`$384.902`** | `$947.434` | `>= 3x CAC` |
| **11** | **Ratio LTV / CAC** | **`0,04x`** | **`0,41x`** | `1,90x` | `1,61x` | **`5,85x`** | `17,26x` | **`>= 3,00x`** |
| **12** | **Payback de CAC / Break-Even** | `307,3m` / NUNCA | `44,6m` / NUNCA | `15,0m` / NUNCA | `8,9m` / NUNCA | **`3,4m` / M10 Op.** | `1,7m` / M6 Op. | `<= 6–9 meses` |

> *Observación metodológica sobre métricas observadas vs. proyectadas:* A la fecha del estudio (`14-nov-2026`), los **12 KPIs anteriores tienen `0` observaciones empíricas reales en producción** (`GMV` real observado = `$0`, usuarios pagadores = `0`). Deben presentarse ante la comisión estrictamente como metas y umbrales matemáticos de diseño del modelo financiero.

### 7.1 Sensibilidad 2D: ¿Qué Escala o Precio Se Necesita Realmente?

1. **Matriz 1 — *Take Rate Efectivo* vs. *GMV Mensual* (EBIT mensual sobre costo fijo Año 2 `$1.160.029/mes`):**
   - Con **`1,0%`** de *take rate*, AgroMatch sigue en pérdida mensual incluso vendiendo **`$200.000.000 CLP/mes`** (`EBIT = -$327.482/mes`), logrando apenas **`+$88.791/mes`** al llegar a **`$300.000.000/mes`** (`$3,6B/año` = `62%` de todo el SAM de Ñuble!).
   - Con **`2,0%`**, recién cruza cero entre `$80M` (`-$27k`) y `$100M/mes` (`+$256k`).
   - Con **`3,0%`**, ya es rentable desde `$60M/mes` (`+$289.735/mes`), y con el *take rate* efectivo de **`~5,9%` del Híbrido D**, es rentable operacionalmente incluso con menos de **`$25M/mes`** (`~$21,8M/mes` según Sheet 4).
2. **Matriz 2 — *Ticket Neto* vs. *Churn Mensual* (`Ratio LTV/CAC` en Híbrido D Base):**
   - Gracias al componente SaaS fijo (`$24.990 × 35%`), el modelo **resiste tickets desde `$80.000 CLP` manteniendo `LTV/CAC >= 3,28x` mientras el churn mensual sea `<= 6,0%`**.
   - Por el contrario, si el **churn supera el `9,0%/mes`** (alta evasión/bypass tras el 1er contacto), el modelo colapsa por debajo de `3,00x` para todo ticket `<= $140.000`, confirmando que **retener al comprador dentro de la plataforma es el riesgo operativo #1**.

---

## FASE 8: ANÁLISIS DE RIESGOS ESTRUCTURALES Y SOSTENIBILIDAD

| Riesgo Crítico | Magnitud Cuantitativa Verificada | Estrategia de Mitigación Realista y Viable |
|---|---|---|
| **1. Estacionalidad Agrícola Extrema** | En Agro Chillán (ODEPA 2025), agosto (`$967,7M`) mueve solo el **`42,1%`** del volumen de enero (`$2.297,1M`) —una oscilación de `2,37x`— generando el valle de caja en el Mes 18 (`-$4,35M`). | El componente SaaS mensual estabiliza flujo de caja en invierno; sumar cultivos almacenables invernales (papa, cebolla, zapallo, legumbres) y alianzas con invernaderos del Biobío/Maule. |
| **2. Elusión / Desintermediación (*Bypass*)** | Si el productor y el restaurante cierran por WhatsApp desde el 2.° pedido, el *churn* efectivo salta a `>10%/mes` y destruye el `LTV/CAC`. | Anclar retención en valor no replicable por WhatsApp: **emisión/gestión centralizada de OC y factura SII**, Pizarra de Precios con alertas semanales incluidas en SaaS Pro, historial reputacional y cobro del SaaS al comprador en lugar de gravar solo al productor. |
| **3. Arranque en Frío (*Cold-Start*) y Regla `k >= 3`** | La privacidad exige `>= 3` productores independientes por cultivo/comuna para publicar métricas colaborativas; sin ellos, los gráficos quedan vacíos y se dispara el churn inicial. | Arrancar focalizado en **1 micro-corredor de alta densidad** (Chillán + Chillán Viejo + Coihueco + San Carlos) y **4 rubros ancla** (papa, zanahoria, tomate, lechuga) antes de abrir todas las 21 comunas; mostrar referencia ODEPA explícitamente etiquetada como secundaria cuando `k < 3`. |
| **4. Concentración de Oferta Local y Fuga a Santiago** | `92,34%` del volumen en Agro Chillán es externo a Ñuble, `69,3%` de la oferta local trazada por ODEPA va a Santiago y la zanahoria explica `$6.249M` de `$7.651M` (`81,7%`). | No pretender abastecer el `100%` de la verdulería desde Ñuble; posicionar AgroMatch como **complemento fresco directo de temporada** y habilitar oferta regional del Biobío y Maule Sur para continuidad. |
| **5. Riesgo de Repetir Errores Tipo Frubana (`2018–2025`)** | Frubana quemó `>US$270M` y cerró en ago-2025 al asumir inventario perecible, flota propia y crédito comercial con márgenes brutos bajos. | Regla inviolable: **cero inventario propio, cero camiones propios, cero factoring propio** en los primeros 36 meses. Referir transportistas independientes locales sin asumir merma ni balance logístico. |
| **6. Escalamiento Interregional (Ñuble -> Gran Concepción / Maule)** | Ñuble por sí sola (`$5,77B` SAM) alcanza un techo cercano a `$1B–$1,5B` de GMV realista; expandir a Gran Concepción y Talca triplica el SAM sin multiplicar costos de plataforma cloud (`Supabase + Vercel`). | Diseñar estructura comercial replicable por polo mayorista (Vega Monumental Concepción + Macroferia Talca) recién tras validar `churn <= 5%` y payback `<= 6 meses` en Chillán. |

---

## FASE 9: CONCLUSIONES ESTRATÉGICAS PARA LA DEFENSA DE PROYECTO DE TÍTULO

1. **Qué refuta este estudio con total rigor:** Refuta la hipótesis inicial del **`1%` de comisión transaccional pura**. En Chile, frente al costo real de pasarelas (`0,82%` a `3,80%` bruto), el IVA sobre costos, soporte mínimo y sueldos legales (`IMM $553.553` bruto ≈ `$681k` empleador), el `1%` destruye valor (`LTV/CAC = 0,41x`) y arroja **`-$65,46M` de EBIT en 36 meses** (y aún `-$28,50M` trabajando gratis). Sostener esa cifra ante una comisión con perfil financiero sería un error fatal de defensa.
2. **Qué valida y propone este estudio:** Valida que AgroMatch **sí tiene un diseño técnico *asset-light* viable** (Vercel + Supabase por `<$150k/mes` al inicio), un dolor documentado por ODEPA en opacidad/volatilidad de precios (`+94%` en papa Agro Chillán 2025–2026) y un mercado regional suficiente (`SAM $5,77B`), **siempre que adopte el Modelo Híbrido D (`3,0%` + SaaS Pro `$24.990/mes` + `0,5%` serv.)** usando **Khipu tarifa fija (`0,0105 UF`)** o arrancando en **Fase 0–1 solo con SaaS (`Modelo C`)** para eludir barreras CMF/Ley Fintec 21.521.
3. **Hoja de Ruta Pre-Lanzamiento Obligatoria (90 Días):**
   - **Días 1–30:** Ejecutar las **30 entrevistas en terreno** ([Guiones en MATRIZ_FUENTES_Y_ENTREVISTAS.md](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md)) y ajustar supuestos en Sheet 1 del Excel si la *WTP* real difiere de `$24.990/3,0%`.
   - **Días 31–60:** Corregir deuda crítica en código (eliminar rol `admin` en logout de `Sidebar.tsx`, cambiar texto/flujo de "custodia protegida" en `EscrowAgreementModal.tsx` mientras no haya split autorizado CMF, e implementar módulo de facturación SaaS / revocación Ley 21.719).
   - **Días 61–90:** Piloto controlado con `15` restaurantes/verdulerías y `10` productores en Chillán/Coihueco validando retención de 2.ª y 3.ª recompra dentro de la plataforma antes de contratar nómina fija Año 2.

---

## FASE 10: BANCO DE 22 PREGUNTAS DIFÍCILES DE COMISIÓN EVALUADORA Y RESPUESTAS CON DATOS

1. **¿Por qué proponen en su informe un modelo que ustedes mismos demuestran que con `1%` pierde `$65 millones` en 3 años?**  
   *Respuesta:* Precisamente el objetivo de una auditoría financiera seria de Ingeniería en Informática no es forzar los números para justificar un supuesto inicial, sino **demostrar cuantitativamente dónde falla y corregirlo antes de invertir**. Probamos que el `1%` pierde `-$65,46M` en Base y `-$80,78M` incluso en Optimista porque con pasarelas estándar (`1,19%–3,80%` bruto) el margen es negativo, y con Khipu (`$434`) deja solo `$666` por orden. Por eso proponemos el **Modelo Híbrido D (`3,0% + SaaS $24.990 + 0,5%`)**, que convierte `LTV/CAC` de `0,41x` a `5,85x` y alcanza break-even operacional en el Mes 10.

2. **¿Por qué su cálculo de `1%` no usa simplemente Webpay o Mercado Pago si son los más conocidos en Chile?**  
   *Respuesta:* Porque las tarifas públicas vigentes a noviembre de 2026 muestran que **Transbank Webpay** cobra `1,49% + IVA` (`1,77%` bruto) en débito y `2,29% + IVA` (`2,73%`) en crédito, y **Mercado Pago / Flow** cobran `2,89%–3,19% + IVA` (`3,44%–3,80%` bruto). Si AgroMatch cobrara `1%` (`$1.600` netos sobre `$160k`) y pagara Webpay Crédito (`$4.360`), perdería **`$2.760 CLP` en cada venta** antes de pagar servidores o soporte. La única pasarela chilena compatible con márgenes B2B bajos es **Khipu tarifa fija (`0,0105 UF + IVA = $434` netos)**.

3. **¿Y si al principio los fundadores trabajan gratis (`$0` sueldo) mientras validan?**  
   *Respuesta:* Modelamos exactamente esa prueba de estrés en la hoja `7_Unit_Economics_Sensibilidad` (fila 27). Eliminando el 100% de las remuneraciones durante los 36 meses (`$36,96M` ahorrados), el `1%` Base **sigue acumulando pérdida de `-$28.503.346 CLP`** (`-$28,78M` en caja), porque su margen de contribución total en 3 años (`$6,11M`) ni siquiera alcanza a cubrir cloud + contador (`$7,20M`) y costo de adquisición (`$27,42M`).

4. **¿Y si el comprador paga aparte la pasarela (*pass-through*) como cargo por servicio?**  
   *Respuesta:* También se testeó (hoja 7, fila 26): aun trasladando `$434` de Khipu al comprador, el margen sube de `$666` a `$1.100/tx` y el LTV sube a `$44.000`, pero sigue siendo menor al CAC (`$65.286`), dando **`LTV/CAC = 0,67x < 1,0x`** y pérdida 36M de **`-$61,48M CLP`**. Además, encarece el checkout sin resolver el incentivo de evadir la plataforma al 2.° pedido.

5. **En su código ya existe `EscrowAgreementModal.tsx`. ¿Significa eso que AgroMatch puede retener pagos de agricultores hasta la entrega sin problemas?**  
   *Respuesta:* No, y es vital aclararlo con transparencia técnica: al auditar el código fuente confirmamos que `EscrowAgreementModal` hoy **solo inserta un registro en PostgreSQL (`status = 'pending'`)** sin movimiento de dinero. Implementar una cuenta escrow propia custodiando fondos ajenos obligaría a constituir giro exclusivo ante la CMF bajo la **Ley Fintec N.° 21.521 (NCG 502)** con requerimientos patrimoniales desde referencia `5.000 UF` (`~$206,6M`). La ruta legal realista es usar **Split Payments nativos de un PSP regulado** (ej. Fintoc/Mercado Pago) o partir solo con **suscripción SaaS sin tocar fondos transaccionales**.

6. **Si un productor rural de Coihueco o San Carlos vende informalmente en efectivo, ¿cómo justifican cobrar `3%` o `$24.990/mes`?**  
   *Respuesta:* Porque nuestro segmento objetivo en el **SAM (`60%` de `4.014` negocios = `2.408` compradores)** excluye expresamente la economía informal de efectivo puro. Un restaurante, hotel o casino formal en SII necesita **Factura Electrónica** para descontar crédito fiscal IVA (19%) y respaldar gastos en renta; al agricultor formal, el SaaS/plataforma le entrega compradores recurrentes con orden de compra trazable y sin pagar el margen de `20%–35%` de un comisionista en Lo Valledor o Agro Chillán.

7. **¿Por qué su TAM es `$22,89 mil millones` y no un porcentaje del PIB silvoagropecuario regional de `$387 mil millones`?**  
   *Respuesta:* Porque usar el `10%` del PIB silvoagropecuario habría inflado el TAM artificialmente a `$38,7 mil millones` mezclando celulosa/forestal, viñas, trigo industrial y arándanos/avellanos de exportación. Nuestro TAM está construido *bottom-up* con el universo real SII de Ñuble Sector I (`2.838` empresas HORECA) más los almacenes/verdulerías con sección fresca (`1.176`), validado contra las ventas mayoristas reales registradas por ODEPA en Agro Chillán (`$18.191M` con IVA = `$15,29B` netos).

8. **Sus cifras dicen que el Catastro Frutícola ODEPA 2024 tiene `20.620 ha` en Ñuble. ¿Cómo aprovecha AgroMatch esa enorme producción frutícola?**  
   *Respuesta:* El Cuadro 7 oficial del Catastro Frutícola ODEPA–CIREN Ñuble Diciembre 2024 revela un dato clave que muchos pasan por alto: de `115.792 ton` informadas, **`50,847%` va a exportación y `40,830%` a agroindustria**. **Solo el `8,323%` (`~9.637 ton`) llega al mercado interno fresco** (principalmente descartes o fruta de mesa local). Por tanto, el motor del volumen diario de AgroMatch son las **hortalizas y papa** (`2.709 UPAs`, zanahoria, papa, tomate, lechuga), no los huertos de avellano europeo (`8.850 ha`) o arándano exportable.

9. **¿De dónde sacaron el filtro de que solo el `42%` de la canasta comprada por restaurantes/verdulerías es sustituible por oferta de Ñuble?**  
   *Respuesta:* Es un supuesto empírico acotado hacia arriba que contrasta directamente con los microdatos ODEPA 2025: en el Terminal Agro Chillán, **`92,34%` del valor vendido provino de fuera de la región** (plátano de Ecuador, palta de la zona central, tomate invernadero del norte) y solo `7,66%` entró declarado origen Ñuble/Diguillín. Incluso si el comercio directo saca ventas que antes daban la vuelta por Lo Valledor, existe un techo físico climático/tropical de `~42%` sustituible localmente.

10. **¿Qué pasa con el IVA en su modelo financiero? ¿Sus comisiones y tickets incluyen o excluyen IVA?**  
    *Respuesta:* Todo el modelo en Excel trabaja **en pesos netos sin IVA** siguiendo estándar financiero contable chileno, aplicando explícitamente el `19%` solo donde afecta caja o tarifas de terceros: por ejemplo, en el cálculo real de pasarelas (`Khipu 0,69%`, `Fintoc 1,00%`, `Webpay 1,49%`), dichas tasas se aplican **sobre el monto bruto con IVA (`$160.000 × 1,19 = $190.400`)**, porque la pasarela procesa la boleta/factura total. Ese `19%` extra sobre la base aumenta en casi un quinto el costo real de la pasarela respecto del ingreso neto del marketplace.

11. **¿Cómo evitan que un productor y un restaurante se contacten en AgroMatch y hagan el segundo pedido por WhatsApp sin pagar `3%` (*desintermediación / bypass*)?**  
    *Respuesta:* El riesgo existe y por eso modelamos explícitamente el impacto del *churn* en la Sensibilidad 2D (si el churn sube sobre `9%/mes`, `LTV/CAC` cae bajo `3x`). La defensa anti-bypass tiene tres pilares: (1) el productor **no paga la carga pesada** si es el comprador quien paga la suscripción SaaS Pro (`$24.990/mes`), eliminando el incentivo de evadir comisión por orden en suscriptores; (2) el comprador recibe **emisión ordenada de OC/respaldo contable y alertas semanales de precio**, y (3) al escalar hacia pago integrado, el split libera historial y reputación que exige mantener trazabilidad en plataforma.

12. **¿Por qué su `Híbrido D Conservador` sigue dando pérdida (`-$35M`)? ¿Eso significa que si las ventas son más lentas el proyecto igual fracasa?**  
    *Respuesta:* Significa exactamente que la viabilidad **no es incondicional**. Si los compradores activos llegan solo a `126` al Año 3 con ticket `$110k` y churn `7%/mes`, mantener una estructura fija que sube a `$11M` en Año 2 y `$17,7M` en Año 3 destruye caja. Por eso el modelo recomienda **gating financiero**: mantener costos fijos en modo validación (`~$448k/mes`) y **no contratar nómina comercial de `$960k/mes`** mientras la base no cruce `135–140` compradores recurrentes con `churn <= 5,5%`.

13. **¿Cómo financian el valle de caja negativo del Mes 18 (`-$4.351.805 CLP`) en el escenario Base?**  
    *Respuesta:* Un déficit máximo acumulado de **`$4,35 millones CLP`** en 18 meses es altamente financiable a nivel pre-semilla sin ronda VC: equivale a menos de un tercio de un fondo público **CORFO Semilla Inicia / Capital Semilla SERCOTEC o aporte propio escalonado entre socios** (a diferencia de los `$65,7M` que quemaba el modelo del `1%`).

14. **¿Qué ocurrió con Frubana y por qué AgroMatch no correría la misma suerte?**  
    *Respuesta:* Según documentó Forbes Colombia en agosto de 2025, **Frubana cerró definitivamente tras levantar >US$270 millones** porque intentó capturar todo el margen mayorista operando **bodegas propias (*dark stores*), camiones de reparto propios, inventario perecible y crédito a restaurantes**, lo que disparó mermas y costos fijos logísticos. AgroMatch es **estrictamente *asset-light* (`0` inventario, `0` flota)**: coordina oferta local existente y deja que el margen contribuya en software/datos (`90,2%` margen contribución en Híbrido D) en lugar de absorber merma física.

15. **Si el precio de la papa subió `+94%` en Agro Chillán entre 2025 y 2026, ¿no infla eso artificialmente el GMV o destruye demanda?**  
    *Respuesta:* En B2B agrícola, las alzas de precio nominal por escasez reducen kilos comprados por unidad o fuerzan sustitución, mientras que una baja brusca de sobreoferta (como ocurre en enero-febrero) hunde el ticket en CLP. Por eso nuestro modelo usa un **ticket neto conservador de `$160.000`** fijo en pesos reales constantes e incluye una **curva de estacionalidad oficial 2025 (`0,638` a `1,515`)** y sensibilidad de tickets desde `$80.000` hasta `$250.000` (donde incluso a `$80k` el Modelo D logra `LTV/CAC = 3,94x` con `5%` de churn).

16. **Su pizarra de precios exige `k >= 3` productores independientes por privacidad. Al inicio, ¿cómo garantizan que la pizarra no aparezca vacía?**  
    *Respuesta:* Es un riesgo técnico-comercial real (*cold-start*). La mitigación es doble: (1) concentrar el onboarding inicial en **4 cultivos ancla y 3–4 comunas contiguas** (Chillán, Coihueco, San Carlos) en vez de diluir 10 productores en 21 comunas × 15 cultivos, y (2) mantener visibles las **series oficiales de ODEPA como referencia secundaria explícitamente separada**, tal como ya contempla la arquitectura implementada en `CollaborativePriceBoard.tsx`, activando los promedios colaborativos a medida que cada celda supera el umbral `k >= 3`.

17. **¿Por qué asumen un `CAC` de `$55.000` por comprador y `$20.000` por productor? ¿No es demasiado barato o demasiado caro para Ñuble?**  
    *Respuesta:* Es un supuesto de ventas B2B presenciales en terreno (*door-to-door* en Chillán centro + visitas a predios/cooperativas INDAP), no de pauta digital B2C. Si un ejecutivo comercial con costo total de `$960k/mes` convierte `12–13` restaurantes al mes apoyado por `~$150k–$200k` de viáticos/promoción, el CAC marginal ronda `$55k–$75k`. Como no ha sido medido en campo todavía, lo etiquetamos `[Supuesto]` y probamos que a `$87.500` de CAC blended en Conservador requiere ajustar nómina.

18. **¿Qué costo tiene cumplir con la Ley N.° 21.719 de Datos Personales desde diciembre de 2026 para una startup universitaria?**  
    *Respuesta:* El mayor riesgo económico no es la licencia técnica, sino **una multa hasta `20.000 UTM` (`~$1.449M CLP`)** por publicar precios trazables sin consentimiento o sin anonimización irreversible. Al publicar únicamente **agregados estadísticos irreversibles (`k >= 3`)**, la estadística pública queda fuera del ámbito de dato personal identificable. El presupuesto asigna asesoría jurídica externa e infraestructura de auditoría creciente en Año 2–3 (`$450k` legal + `$175k–$245k/mes` infra/cumplimiento).

19. **¿Por qué las ferias libres, que venden el `70%–80%` de frutas y verduras según la FAO, no son el cliente principal del modelo Base?**  
    *Respuesta:* Porque gran parte de los puestos de ferias libres (`>163.000` en Chile) trabajan en régimen de renta presunta / contabilidad simplificada, compran directamente en la madrugada en Agro Chillán o Lo Valledor en efectivo y poseen redes propias de abastecimiento con márgenes muy estrechos. El segmento **HORECA formal y verdulerías establecidas con SII 1.ª categoría** valora más la factura electrónica, trazabilidad de precios y ahorro de tiempo, soportando mejor un SaaS de `$24.990/mes`.

20. **¿No es optimista asumir que el `35%` de los compradores activos pagará `$24.990/mes` de suscripción Pro?**  
    *Respuesta:* Es justamente la hipótesis más crítica a validar en terreno (`Guion 2, Pregunta 8` de [MATRIZ_FUENTES_Y_ENTREVISTAS.md](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md)). Si las `15+` entrevistas revelan que solo `15%–20%` paga `$24.990` o que prefieren `0` suscripción fija y `3,5%` por transacción, el modelo puede recalibrarse de inmediato en la hoja `1_Supuestos_y_Fuentes` (por ejemplo `4,0%` transaccional + `15%` SaaS), manteniendo la viabilidad siempre que el **Take Rate Efectivo Combinado permanezca `>= 4,5%–5,5%`**.

21. **¿Tiene sentido usar Next.js + Vercel + Supabase desde el punto de vista de costos para un proyecto en Ñuble?**  
    *Respuesta:* Sí. En etapa comercial (`Vercel Pro US$20` + `Supabase Pro US$25` + `.cl` + email = `~$128.172/mes` incluyendo contador y patente), el costo de arquitectura cloud representa menos del **`5%` de los ingresos a partir del Mes 14**, permite soporte nativo de PostgreSQL con políticas RLS estrictas para privacidad Ley 21.719 y escala hacia Biobío y Maule sin cambiar de infraestructura ni contratar servidores dedicados.

22. **En una sola frase frente a la comisión: si aprueban el proyecto hoy, ¿qué debe cambiar sí o sí antes de lanzar al mercado?**  
    *Respuesta:* **Abandonar la comisión del `1%` (inviable con cualquier pasarela en Chile), no custodiar fondos propios hasta integrar Split Payments CMF-autorizados o iniciar en SaaS puro (`Modelo C -> Híbrido D`), y ejecutar las 30 entrevistas de validación en Chillán/Ñuble antes de comprometer nómina fija.**
