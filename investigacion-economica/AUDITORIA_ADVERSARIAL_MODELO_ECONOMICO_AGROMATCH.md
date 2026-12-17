# AUDITORÍA ADVERSARIAL INDEPENDIENTE DEL MODELO ECONÓMICO — AGROMATCH

**Objeto auditado:** Estudio de viabilidad económica y financiera de AgroMatch ([INFORME_VIABILIDAD_ECONOMICA_AGROMATCH.md](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/INFORME_VIABILIDAD_ECONOMICA_AGROMATCH.md), [Modelo_Financiero_AgroMatch_36M.xlsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) y [MATRIZ_FUENTES_Y_ENTREVISTAS.md](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/MATRIZ_FUENTES_Y_ENTREVISTAS.md)).  
**Fecha de auditoría y verificación en línea:** 14 de noviembre de 2026.  
**Regla de trazabilidad:** Toda cifra citada se etiqueta explícitamente como `[Dato Oficial]`, `[Estimación]`, `[Supuesto]`, `[Resultado Calculado]` o `[No Comprobada]`. Ningún archivo previo fue modificado ni guardado durante esta auditoría; [Modelo_Financiero_AgroMatch_36M.xlsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx) fue abierto únicamente en modo solo lectura vía Microsoft Excel 16.0 COM (`ReadOnly=True`, recálculo completo y cierre sin guardar).

---

## REPORTE DE INTEGRIDAD Y VERIFICACIÓN INICIAL (`14-11-2026`)

| Verificación Independiente | Resultado Observado | Estado |
|---|---|---|
| **Recálculo integral en Microsoft Excel 16.0 COM** | 7 hojas evaluadas con recálculo completo (`CalculateFull()`); **0 errores de fórmula Excel** y diferencia máxima frente a recálculo Python independiente $\le 7{,}45 \times 10^{-9}$ CLP (`max_diff = 0,00` en 1 % y $\le 7{,}45 \times 10^{-9}$ en Híbrido D) `[Resultado Calculado]`. | Integridad aritmética de celdas verificada; **no valida** los supuestos ni omisiones del modelo. |
| **Preservación de archivos originales (SHA-256)** | Los 3 entregables preexistentes mantienen sus hashes SHA-256 sin modificación. | Cumplido (`solo lectura`). |
| **Fuentes macro y demográficas (`SII`, `INE`, `BCN`, `ODEPA`)** | UF `$41.329,80` (`14-nov-2026`), UTM `$72.440` (`nov-2026`), Dólar `$984,49` (`12-nov-2026`), NIC `.cl` `$9.990`, INE Ñuble `512.289 hab.`, BCN/SII Ñuble `40.386` emp. / `2.838` Sector I / `12.695` Sector G / `7.093` Sector A / `8.341` sin ventas, ODEPA Agro Chillán 2025 (`13.113` reg., `$18.191.001.185` c/IVA, `7,66%` origen Ñuble/Diguillín) y Ñuble total (`3.711` reg., `$7.651.349.978`, `69,31%` a Santiago, `81,67%` zanahoria) verificados en vivo `[Dato Oficial]`. | Mayoría de URLs `HTTP 200 OK`; `F09` en `MATRIZ` no incluye enlace directo y `fintoc.com/cl/pricing` arroja `HTTP 404` (`Fintoc` en `MATRIZ` usa `/cl/industria/ecommerce` y docs). |
| **Validación empírica en terreno (`Entrevistas`)** | `0` entrevistas ejecutadas (`N = 0`), `$0` GMV real en producción, `0` usuarios pagadores, `0%` de pasarela o cobro implementado en código fuente `[Dato Oficial / Inspección Repo]`. | Todos los parámetros comerciales clave permanecen sin validación empírica. |

---

## 1. ERRORES ENCONTRADOS (FACTUALES, MATEMÁTICOS, METODOLÓGICOS Y JURÍDICOS)

1. **Contradicción fatal entre la pasarela modelada (`$434/tx`) y la restricción jurídica asumida (no custodia de fondos):**
   - El informe y las hojas `5`/`6` del Excel calculan la rentabilidad del **Híbrido D Base (`+$13.890.766` EBIT 36M)** usando **Khipu Tarifa Fija (`0,0105 UF + IVA = $433,96` netos/tx `[Dato Oficial]`)** durante los 36 meses.
   - Sin embargo, el tarifario oficial vigente de Khipu (`Contrato del Cobrador`) liquida en **cuenta única del comercio adherido** y **no provee Split Payments nativos multiproveedor**. Usar Khipu cuenta única para recibir pagos de compradores y luego transferir a agricultores viola la propia regla del informe (*"nunca tocar fondos propios ni actuar como cuenta recaudadora"*, línea 179).
   - **Impacto cuantificado `[Resultado Calculado]`:** Al reemplazar **únicamente** Khipu (`$433,96`) por la alternativa con Split nativo recomendada por el propio informe (**Fintoc API Directo `1,00% + IVA = $1.904,00`/tx** sobre `$190.400` bruto), sin empeorar ningún otro supuesto, el EBIT 36M de **Híbrido D Base cae de `+$13.890.766` a `-$1.811.617`**, la caja final M36 cae a **`-$2.086.607`**, **desaparece el break-even acumulado en 36 meses** y el valle de caja se profundiza a **`-$7.935.411` (M20)**. Con **Fintoc Plugins (`1,35% + IVA = $2.570,40`)** la pérdida sube a **`-$8.929.851`**.

2. **Encuadre jurídico inexacto sobre Ley Fintec N.° 21.521 y CMF NCG 502:**
   - El informe afirma (`Fase 1`, línea 44; `Fase 5.2`, línea 179; `Q5`, línea 285) que retener dinero de compradores en un marketplace de productos agrícolas activa la categoría de custodia de la **Ley N.° 21.521** y un piso patrimonial de **`5.000 UF` (`~$206,6M CLP`)**.
   - **Error normativo doble `[Dato Oficial Ley/CMF]`:**
     1. El Art. 3° N° 5 y N° 8 de la Ley N.° 21.521 definen la *custodia de instrumentos financieros* respecto de títulos, contratos o activos financieros y de dinero/divisas que provengan de los flujos o enajenación de dichos **instrumentos financieros** o entregados para adquirirlos —no de compraventas comerciales de hortalizas y frutas físicas—.
     2. La **NCG 502 de la CMF** (Sección V.B, pp. 118–121) **no fija `5.000 UF` como piso universal**: el **Bloque 1** está **exento de patrimonio mínimo**, el **Bloque 2** exige **`1.000 UF`** y el piso **`5.000 UF`** aplica al **Bloque 3** (mayor escala: p.ej. $>5.000$ clientes o $>100.000$ UF promedio diario en custodia).
   - El riesgo regulatorio real de recaudar y retener fondos comerciales de terceros reside en la **Ley N.° 20.950 / Capítulo III.J del Compendio de Normas Financieras del Banco Central** (emisión/operación de medios de pago con provisión de fondos y subadquirencia/PSP), el **Mandato Mercantil y rendición de cuentas** (Código de Comercio), el **Art. 22 del Reglamento del IVA y DTE 43 Liquidación-Factura del SII**, y la **Ley N.° 19.496** frente a mensajes UI que declaran `"custodia protegida"` sin respaldo real.

3. **Inconsistencia matemática grave entre el SAM por comprador y el GMV por comprador en Año 3 (`SOM`):**
   - En `2_TAM_SAM_SOM_Nuble!C23`, el gasto local sustituible (`42%`) promedio de los `2.408` compradores del SAM es **`$199.649/mes` `[Estimación / Supuesto]`** (`HORECA = $134.400/mes`; `Verdulería/Minimarket = $357.000/mes`).
   - En `6_Proyeccion_36M_Hibrido_D` Año 3 Base, **`258,0` compradores activos (`10,7%` del SAM en cabezas)** generan **`$1.058.481.248` de GMV (`18,35%` del SAM en pesos)**, promediando **`$408.879/mes` en Año 3** (`2_TAM_SAM_SOM_Nuble!C26`), **`$432.000/mes` en régimen (`2,7 × $160.000`)** y **`$515.949/mes` en el Mes 36** `[Resultado Calculado]`.
   - Un comprador promedio de AgroMatch en Año 3 estaría comprando el **`304%–321%` de toda la canasta agrícola local teórica de un negocio HORECA (`$134.400/mes`)**, el **`205%–216%` de la canasta local blended del SAM**, y el **`115%–121%` de la canasta local de una verdulería completa (`$357.000/mes`)**. Dado que el universo TAM es `70,7%` HORECA (`2.838` de `4.014`, promedio SII apenas `2,15` trabajadores), lograr ese volumen promedio exige implícitamente concentrarse casi solo en el segmento más grande de verdulerías y casinos institucionales (donde el supuesto de pago al contado y la base disponible de clientes en Ñuble es mucho más estrecho).

4. **Ocultamiento del CAC en los puntos de equilibrio de Hoja 4 y en la Matriz 2D de Hoja 7:**
   - La hoja `4_Modelos_de_Ingresos` (`H6:I12`) y el informe (`Fase 4.2`, línea 140) afirman que el **Modelo Híbrido D alcanza equilibrio operacional con `136` órdenes/mes (`$21.760.000` GMV/mes)**. Ese cálculo divide `$1.160.029/mes` entre `$8.553,37` **omitiendo íntegramente el CAC mensual de Año 2 (`$855.000/mes`)**. Con `$21.760.000/mes`, el flujo mensual sigue perdiendo `-$855.000/mes`; el equilibrio real con CAC de Año 2 exige **`236` órdenes/mes (`$37.760.000/mes`, `+73,5%` más)** con Khipu, o **`285` órdenes/mes (`$45.600.000/mes`)** con Fintoc Directo, y en **Año 3** (`$2.071.563 + $1.245.000 CAC`) exige **`388` órdenes/mes (`$62.080.000/mes`)** con Khipu o **`468` órdenes/mes (`$74.880.000/mes`)** con Fintoc Directo `[Resultado Calculado]`.
   - De igual forma, la Matriz 2D de `7_Unit_Economics_Sensibilidad!B32:I38` (y el informe, línea 237) omite el CAC de Año 2 (`$780k–$855k/mes`), haciendo aparecer al `1%` como positivo con `$300M/mes` (`+$88.791/mes`) cuando en realidad con CAC pierde **`-$691.209/mes`** (con Khipu) o **`-$3.447.529/mes`** (con Fintoc Split).

5. **Contradicción de cifras en presupuesto legal, CAPEX y porcentaje cloud (`Q18`, `Q21`, `Hoja 3` y `Hoja 7`):**
   - `Q18` (línea 324) declara: *"`$450k` legal + `$175k–$245k/mes` infra/cumplimiento"*. **Falso frente al Excel:** `1_Supuestos_y_Fuentes!C56` fija `CAPEX Mes 0 = $274.990`, **excluyendo** los `$450.000` de `3_Costos_y_Pasarelas!C10`; además, la tabla fija mensual `B15:D20` asigna **`$0/mes` a asesoría legal o cumplimiento Ley 21.719** en los 3 años (los `$200.029` de A2 y `$271.563` de A3 corresponden únicamente a `Vercel + Supabase + Dominio/APIs + Oficina Virtual/Patente + Contabilidad F29/F22`).
   - `Q21` (línea 333) cita `"~$128.172/mes incluyendo contador y patente"` afirmando que *"representa menos del `5%` de los ingresos a partir del Mes 14"*. En realidad: `$128.172` es el subtotal del **Año 1**; en el **Mes 14 (Año 2)** el subtotal equivalente es **`$200.029`**, que representa el **`11,79%` de los ingresos de M14 (`$1.696.647`)**, e incluso aislando solo infraestructura técnica (`Vercel + Supabase + .cl/APIs = $88.992/mes`) equivale al **`5,25%` en M14** (solo cae bajo `5%` desde M15 con `4,40%`).
   - La celda `7_Unit_Economics_Sensibilidad!I27` afirma sobre la variante Lean del `1%`: *"Aun trabajando 3 años gratis sin sueldos ni soporte humano, pierde >`$14M`"*. La fórmula `F27` arroja **`-$28.503.346`** (el doble de `"$14M"`) y **no** elimina el soporte humano variable (`$500/orden = $4.589.696`), sino solo la nómina fija (`$36.960.000`). Incluso quitando esos `$4,59M`, sigue perdiendo **`-$23.913.650`** EBIT.

6. **Omisión de Impuesto de Primera Categoría (`IDPC 12,5%` ProPyme 2025–2027), `PPM` y desfase de `IVA`:**
   - El Excel calcula `Caja Acumulada` usando `EBIT` íntegro sin descontar impuesto a la renta ni `PPM`. Bajo el Régimen **Pro Pyme General (Art. 14 letra D N° 3 LIR)**, la tasa transitoria vigente para los años comerciales **2025–2027 es `12,5%` `[Dato Oficial SII]`** (subiendo a `15%` en 2028 según calendario Ley N.° 21.755). En Híbrido D Base (`EBIT A1 = -$2,80M`, `A2 = +$2,98M`, `A3 = +$13,71M`), tras imputar la pérdida acumulada de Año 1, quedan **`$13,89M`** afectos a `12,5%` (`~$1,74M` de IDPC acumulado `[Resultado Calculado]`), y en **Híbrido D Optimista (`+$154,64M` EBIT 36M)** la omisión tributaria sobreestima la caja en **`~$19,33M` CLP (`12,5%`)**. Tampoco modela retención de IVA digital en servicios cloud extranjeros ni desfase de caja por pago bruto de pasarelas (`+19%` IVA) en meses iniciales con menor débito fiscal.

7. **Diferencia entre *Take Rate* estático reportado (`5,93%`) y *Take Rate* realizado (`5,78%` 36M; `5,64%` en Año 3):**
   - El `5,93%` (`7_Unit_Economics_Sensibilidad!F8`) evalúa un mes promedio estático (`frecuencia = 2,25`), donde el SaaS fijo (`$8.746,50/comprador`) pesa `2,43%` sobre `$360.000` de GMV/comprador. Como la frecuencia crece linealmente de `1,8` a `2,7`, el SaaS se diluye sobre mayor GMV: el *take rate* realizado efectivo cae de **`6,30%` en Año 1 -> `5,93%` en Año 2 -> `5,64%` en Año 3**, promediando **`5,78%`** en los 36 meses (`$98.804.168 / $1.709.059.790`) `[Resultado Calculado]`.

8. **Desacople estructural del lado productor, cohortes fraccionarias y omisión de reembolsos/contracargos:**
   - La columna `Prod. Activos` (F) en Hojas `5` y `6` genera `$30,78M` en CAC en Híbrido D Base, pero **no está vinculada a ninguna fórmula** de órdenes, GMV, quiebres de stock ni cumplimiento de *k-anonimato* (`k >= 3`). Fijar `Nuevos productores = 0` o `churn productores = 99%` no altera en `$1` el GMV proyectado.
   - El modelo usa compradores y órdenes fraccionarios (`19,09` órdenes en M1; `6,4` en M1), sobreestimando levemente la tracción inicial y la suavidad del *payback*. Además, la tabla de pasarelas en Hoja 3 omitió **`Flow Transferencias A2A` (`0,99% + IVA + $100 + IVA`)**, omitió el recargo de tarjetas en **`Fintoc Plugins Tarjetas` (`2,69% + IVA`)**, omitió el costo por **`reembolso`** (`Fintoc = 0,014 UF + IVA = $578,62` netos; `Flow = $202 + IVA`), omitió la fila del soporte (`$500/tx`) dentro del margen por pasarela (`3_Costos!G29:I36`) y usó `CAC = $960k + $175k` en la narrativa de `Q17` (que mezclaba nómina fija Año 2 con CAC de Año 1 cuando la nómina Año 1 es solo `$320k/mes`).

---

## 2. CIFRAS VERIFICADAS (`14-11-2026`)

| Concepto / Dato | Valor Verificado | Clasificación | Fuente Directa Comprobada |
|---|---|---|---|
| **UF / UTM / Dólar / IVA** | `1 UF = $41.329,80` (`14-11`); `1 UTM = $72.440` (`nov-26`); `USD = $984,49` (`12-11`); `IVA = 19%` | `[Dato Oficial]` | SII (`uf2026.htm`, `utm2026.htm`, `dolar2026.htm`), DL 825. |
| **IMM Chile (18–65 años)** | `$553.553 CLP` bruto mensual (vigente desde `01-05-2026`) | `[Dato Oficial]` | DT (`w3-article-60141.html`), Ley N.° 21.830. |
| **Población Ñuble y Chillán** | Ñuble: `512.289 hab.` (`234.845` viv.); Chillán: `190.382 hab.` | `[Dato Oficial]` | INE Censo 2024 PDF regional Ñuble (`pp. 1–27`). |
| **Empresas Ñuble SII (AT 2024)** | Total: `40.386` (`8.341` sin ventas = `20,65%`); Sector A: `7.093` (`938` Chillán); Sector G: `12.695` (`5.522` Chillán; `472.798` país); Sector I HORECA: `2.838` (`1.122` Chillán; `6.097` trab. dep. = `2,15/emp.`) | `[Dato Oficial]` | BCN Reportes Comunales Chillán 2026 (`comunas_v.html?anno=2026&idcom=16101`). |
| **Catastro Frutícola Ñuble 2024** | `1.049` huertos, `20.619,77 ha`, `115.792 ton` (`50,847%` exp., `40,830%` agroind., **`8,323%` mercado interno fresco**) | `[Dato Oficial]` | ODEPA–CIREN Dic 2024 (`Principales_Resultados_Nuble_2024.xlsx`). |
| **Agro Chillán 2025 y 2026 YTD** | 2025: `13.113` reg., `$18.191.001.185` c/IVA (`~$15,29B` netos), pico ene `$2.297,1M` / valle ago `$967,7M` (`2,374x`), **solo `7,66%` (`$1.393,76M`) origen Ñuble/Diguillín**. 2026 YTD al `13-11-2026`: `10.412` reg., `$14.062,56M`. | `[Dato Oficial]` | API CKAN ODEPA (`92353fad...` y `580beca0...`). |
| **Destino oferta Ñuble ODEPA 2025** | `3.711` reg. (`$7.651.349.978`): `69,31%` a Santiago (`Lo Valledor $3.842,5M + Vega Central $1.460,7M`), `18,22%` Agro Chillán; **`81,67%` zanahoria (`$6.249,2M`)** | `[Dato Oficial]` | API CKAN ODEPA (`92353fad...`). |
| **Dominio `.cl` NIC / ProPyme / Ley 21.719** | NIC `.cl = $9.990` exento; ProPyme 14D3 `2025–2027 = 12,5%` IDPC; Ley 21.719 vigencia original `01-12-2026` (con Boletín `18.623-07` aprobado en Senado oct-2026 proponiendo `15-10-2027`) | `[Dato Oficial]` | `nic.cl`, SII/Ley 21.755, BCN `idNorma=1209272`, Senado. |
| **Tarifas pasarelas públicas (`14-11`)** | Khipu (`0,69%+IVA` o `0,0105 UF+IVA`), Fintoc Plugins (`1,35%` A2A / `2,69%` tarj. `+IVA`, reemb. `0,014 UF+IVA`), Transbank (`1,49%`/`2,29%+IVA` con mínimos UF), Flow (`0,99%+$100+IVA` A2A; `2,89%`/`3,19%+IVA` tarj.; reemb. `$202+IVA`), Mercado Pago (`2,89%`/`3,19%+IVA`) | `[Dato Oficial]` | Sitios y PDFs oficiales consultados el `14-11-2026`. |
| **Estado real código AgroMatch** | `0%` cobro de comisiones/SaaS/DTE/pasarela; [EscrowAgreementModal.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/components/EscrowAgreementModal.tsx) inserta `status: 'pending'` en Supabase sin mover dinero | `[Dato Oficial]` | Inspección directa del repositorio (`src/`). |

---

## 3. CIFRAS NO VERIFICADAS O NO COMPROBADAS EN ESTA AUDITORÍA

| Cifra / Afirmación del Estudio Actual | Valor en Estudio | Estado Real de Respaldo | Riesgo |
|---|---|---|---|
| **Almacenes/Verdulerías con sección fresca (`30%` de `3.920`)** | `1.176` locales `[Supuesto]` | `146.000` es una cifra secundaria de prensa/Sercotec sin desglose oficial publicado por comuna/región en esta verificación; `2,685%` asume igual densidad almacenera que todo el comercio formal (Sector G incluye automotrices y retail nacional); `30%` no tiene censo ni muestreo. | `[No Comprobada]` (riesgo de sobreestimar compradores frescos). |
| **Gasto fresco mensual neto HORECA / Verdulería** | `$320k` / `$850k/mes` `[Supuesto]` | `0` boletas/facturas ni encuestas (`N = 0`). Para un HORECA SII de `2,15` trabajadores (que incluye fuentes de soda, cafés, heladerías o albergues en Sector I), `$320k/mes` en frescos es alto y heterogéneo. | `[No Comprobada]`. |
| **Canasta local sustituible (`42%`) y formalidad/contado (`60%`)** | `42%` y `60%` (`SAM $5.769M`) `[Supuesto]` | En Agro Chillán solo **`7,66%`** figura con origen Ñuble/Diguillín, y los productos top del terminal incluyen altos pesos de cebolla (`13,1%`), limón (`7,2%`), plátano (`6,6%`), palta (`5,2%`), naranja (`3,1%`) y tomate de Arica/norte. Ni `42%` ni `60%` están medidos en campo. | `[No Comprobada]` (multiplicador conjunto `0,252` sin cota empírica). |
| **Tarifa Fintoc API Directo (`1,00% + IVA` con Split)** | `1,00% + IVA` `[No Comprobada público]` | `fintoc.com/cl/pricing` arroja `HTTP 404`; el sitio público indica `"desde 1%"` vía **ventas** y las tarifas autoadministradas públicas vigentes en `/plugins` son `1,35% + IVA` (transferencias) y `2,69% + IVA` (tarjetas). | `[No Comprobada]` para startup con GMV Año 1 de apenas `$11,9M/mes`. |
| **Disposición a pagar (`3,0%` + `$24.990` al `35%` + `0,5%` serv.)** | `5,93%` est. (`5,78%` real) `[Supuesto]` | `N = 0` entrevistas ejecutadas. No existe validación de que micro-restaurantes paguen `$24.990/mes` + `1,5%–3%` por pedido ni qué servicios representan `0,5%` del GMV (`$8,55M` en 36M). | `[No Comprobada]` (hipótesis central sin evidencia). |
| **Ticket (`$160k`), Frecuencia (`1,8->2,7`), Churn (`5%/m`) y CAC (`$55k/$20k`)** | `$160k` / `5%` / `$65.769` `[Supuesto]` | `0` transacciones cerradas reales; no mide el efecto *bypass* (WhatsApp en la 2.ª compra) ni considera el costo del tiempo comercial/viáticos si un vendedor solo cierra 3–7 cuentas/mes en terreno. | `[No Comprobada]`. |
| **Presupuesto legal `"$450k + $175k–$245k/mes"` y `"<$14M"` Lean 1%** | Citados en `Q18` y `7_Unit!I27` | Contradichos directamente por el propio libro Excel (`$0` legal en OPEX/CAPEX Base; `-$28,50M` EBIT en `F27`). | **Refutada por el propio modelo**. |
| **Oferta Hortícola Regional en Hoja 2 (`103.992 ton` / `$52.325M`)** | Fila 37 Hoja 2 `[Estimación]` | Solo Fruta (`9.637 ton`, `8,323%`) proviene directo de Cuadro 7 Catastro 2024; Papa (`~2.500 ha × 22`), Tomate (`~180 ha × 55`) y "Otras" (`24.000 ton`) combinan hectáreas estimadas/descontinuadas (`2022–2023`) con supuestos de rinde, merma y precio. | `[Estimación]` con alto margen de error sin respaldo censal anual de Ñuble 2025/2026. |

---

## 4. AUDITORÍA DE MERCADO Y RECALCULO DEL MODELO FINANCIERO (FÓRMULAS Y MESES MUESTRA)

### 4.1 Recálculo independiente de TAM, SAM y SOM

$$\text{TAM} = (2.838 \times \$320.000 \times 12) + (\text{ROUND}(146.000 \times \tfrac{12.695}{472.798}) \times 0{,}30 \times \$850.000 \times 12)$$
- `TAM HORECA = $10.897.920.000` (`47,6%`) `[Supuesto + Dato Oficial]`.
- `Retail Total Est. = ROUND(3.920,39) = 3.920` -> `30% = 1.176` -> `TAM Minorista = $11.995.200.000` (`52,4%`) `[Supuesto + Estimación]`.
- `TAM Bruto = $22.893.120.000 CLP/año` (`4.014` negocios; gasto promedio `$475.277/mes`).
- `Filtro Local (42%) = $9.615.110.400` `[Supuesto]`; `Filtro Formal/Contado (60%)`: **`SAM = $5.769.066.240 CLP/año`** y **`2.408` compradores** (`$199.649/mes` promedio local por comprador) `[Resultado Calculado sobre Supuestos]`.
- **Problema de doble conteo y consistencia:** La triangulación con Agro Chillán (`$18.191M` c/IVA = `$15.286,6M` netos `[Dato Oficial]`) no descuenta que Agro Chillán abastece a **ferias libres** (`70%–80%` del abasto fresco minorista, FAO), público general y comerciantes de fuera de Ñuble, ni justifica cómo un comprador promedio activo de AgroMatch gastará **`$408.879–$432.000/mes`** en Año 3 si el 70,7% del universo objetivo son HORECA con canasta local estimada de apenas **`$134.400/mes`**.

### 4.2 Recálculo manual de fórmulas y meses de muestra (`Excel COM vs Python`)

Fórmulas auditadas exactas de Hojas `5` y `6`:
- `Activos_C(t) = Activos_C(t-1) * (1 - Churn_C) + Nuevos_C(t)` (sin enlace a `Prod. Activos`).
- `Frec(t) = Frec_M1 + (Frec_M36 - Frec_M1) * ((t - 1) / 35)`.
- `Órdenes(t) = Activos_C(t) * Frec(t) * Indice_Estacional(mod(t-1, 12) + 1)`.
- `GMV(t) = Órdenes(t) * Ticket_Neto`.
- `Ingresos(t) = GMV(t) * (Comm% + Serv%) + Activos_C(t) * Adopción_SaaS * Precio_SaaS`.
- `Costos_Var(t) = Órdenes(t) * (PSP_Khipu + $500)`.
- `EBIT(t) = Ingresos(t) - Costos_Var(t) - Costos_Fijos(t) - (Nuevos_C*CAC_C + Nuevos_P*CAC_P)`.
- `Caja(1) = -CAPEX + EBIT(1)` (`CAPEX = $274.990`), `Caja(t) = Caja(t-1) + EBIT(t)`.

**Meses de muestra recalculados manualmente y verificados al peso contra `Modelo_Financiero_AgroMatch_36M.xlsx` `[Resultado Calculado]`:**

| Escenario / Mes | Compr. Activos | Órdenes | GMV Neto (CLP) | Ingresos Totales | Costos Var. | Costos Fijos | CAC Total | EBIT Mensual | Caja Acumulada |
|---|---|---|---|---|---|---|---|---|---|
| **1% Base — M01** (`idx=1,5153`) | `7,00` | `19,09` | `$3.054.887` | `$30.549` | `$17.832` | `$448.172` | `$465.000` | **`-$900.455`** | `-$1.175.445` |
| **1% Base — M12** (`idx=1,1943`) | `62,72` | `153,67` | `$24.586.862` | `$245.869` | `$143.520` | `$448.172` | `$465.000` | **`-$810.823`** | `-$10.655.974` |
| **1% Base — M18** (`idx=0,7330`) | `107,46` | `172,39` | `$27.581.856` | `$275.819` | `$161.003` | `$1.160.029` | `$780.000` | **`-$1.825.213`** | `-$21.534.002` |
| **1% Base — M36** (`idx=1,1943`) | `214,03` | `664,61` | `$106.337.778` | `$1.063.378` | `$620.722` | `$2.071.563` | `$1.040.000` | **`-$2.668.908`** | **`-$65.738.336`** |
| **Híbrido D Cons. — M18** | `67,21` | `88,25` | `$9.707.816` | `$656.254` | `$82.425` | `$920.029` | `$700.000` | **`-$1.046.200`** | `-$14.598.863` |
| **Híbrido D Cons. — M36** | `126,45` | `317,16` | `$34.887.427` | `$1.783.241` | `$296.214` | `$1.471.563` | `$950.000` | **`-$934.537`** | **`-$35.044.090`** |
| **Híbrido D Base — M01** | `7,00` | `19,09` | `$3.054.887` | `$168.147` | `$17.832` | `$448.172` | `$465.000` | **`-$762.857`** | `-$1.037.847` |
| **Híbrido D Base — M10** (`idx=1,0006`) | `56,18` | `114,19` | `$18.270.918` | `$1.130.833` | `$106.652` | `$448.172` | `$465.000` | **`+$111.009`** *(BE Op)* | `-$3.861.434` |
| **Híbrido D Base — M18** (`valle`) | `116,18` | `190,50` | `$30.480.286` | `$2.082.969` | `$177.922` | `$1.160.029` | `$855.000` | **`-$109.981`** | **`-$4.351.805`** *(Valle)* |
| **Híbrido D Base — M25** (`idx=1,5153`) | `165,56` | `606,42` | `$97.027.281` | `$4.844.064` | `$566.374` | `$2.071.563` | `$1.245.000` | **`+$961.126`** | **`+$865.069`** *(BE Ac)* |
| **Híbrido D Base — M36** | `258,03` | `832,06` | `$133.129.866` | `$6.916.396` | `$777.115` | `$2.071.563` | `$1.245.000` | **`+$2.822.718`** | **`+$13.615.776`** |
| **Híbrido D Opt. — M10** | `85,63` | `217,16` | `$47.775.393` | `$2.842.726` | `$202.820` | `$678.172` | `$558.000` | **`+$1.403.734`** | **`+$1.062.562`** *(BE Ac)* |
| **Híbrido D Opt. — M36** | `470,08` | `1.965,02` | `$432.305.019` | `$22.066.730` | `$1.835.258` | `$3.471.563` | `$1.638.000` | **`+$15.121.908`** | **`+$154.361.224`** |

*Desglose ingresos Híbrido D Base 36M (`$98.804.168`):* Comisiones `3%` = **`$51.271.794` (`51,9%`)**; SaaS Pro = **`$38.987.075` (`39,5%`)**; Servicios `0,5%` = **`$8.545.299` (`8,6%`)**. Nótese que el **48,1%** de los ingresos totales y más de **3,4x** del EBIT (`$13,89M`) dependen de SaaS + Servicios, ninguno con validación comercial.

---

## 5. AUDITORÍA DE MEDIOS DE PAGO (`14-11-2026`, TICKET `$160.000` NETO / `$190.400` BRUTO, UF `$41.329,80`)

| Pasarela / Riel (`14-11-2026`) `[Dato Oficial]` | Tarifa Pública + Condición Operativa Real | Costo PSP Neto (`Bruto`) | `% s/ Neto` | Margen `1%` (`$1.600`) **s/ Sop.** -> **c/ Sop. `$500`** | Margen `3%` (`$4.800`) **s/ Sop.** -> **c/ Sop. `$500`** | ¿Permite Split Escrow Legal sin Custodia? |
|---|---|---|---|---|---|---|
| **Khipu Fijo** | `0,0105 UF + IVA` (contrato excluyente c/ `%`; conviene `>$52.851` neto) | `$433,96` (`$516,42`) | `0,27%` | `+$1.166` -> **`+$666`** | `+$4.366` -> **`+$3.866`** | **NO.** Contrato del Cobrador en cuenta única; obliga dispersión manual y expone custodia/mandato. |
| **Khipu Porcentual** | `0,69% + IVA` (conviene `<$52.851` neto) | `$1.313,76` (`$1.563,37`) | `0,82%` | `+$286` -> **`-$214`** | `+$3.486` -> **`+$2.986`** | **NO.** Cuenta única; sin split nativo de marketplace. |
| **Fintoc API Directo A2A** *(no público; cotización comercial)* | `desde 1,00% + IVA` (`/cl/pricing` `404`); reembolso **`0,014 UF + IVA` (`$578,62` netos)** | `$1.904,00` (`$2.265,76`) | `1,19%` | `-$304` -> **`-$804`** | `+$2.896` -> **`+$2.396`** | **SÍ** (`Split Payments /v1/recipients`), sujeto a aprobación comercial. |
| **Flow A2A** *(omitida en Excel)* | `0,99% + IVA + $100 + IVA`, abono `T+3` hábiles; reembolso `$202 + IVA` | `$1.984,96` (`$2.362,10`) | `1,24%` | `-$385` -> **`-$885`** | `+$2.815` -> **`+$2.315`** | **Parcial / No nativo** en checkout estándar (requiere flujo API multipago/acuerdo). |
| **Fintoc Plugins A2A** | `1,35% + IVA` (tarifa pública plugins) | `$2.570,40` (`$3.058,78`) | `1,61%` | `-$970` -> **`-$1.470`** | `+$2.230` -> **`+$1.730`** | **NO en plugins Woo/Shopify** (diseñados para 1 comercio). |
| **Webpay Débito/Prepago** | `1,49% + IVA`, mín. `0,002260 UF` (`<$5.268` neto) | `$2.836,96` (`$3.375,98`) | `1,77%` | `-$1.237` -> **`-$1.737`** | `+$1.963` -> **`+$1.463`** | **SÍ**, vía **Webpay Plus Mall** (subcomercios). |
| **Webpay Crédito** | `2,29% + IVA`, mín. `0,003515 UF` (`<$5.331` neto); riesgo contracargo `>0,02%` | `$4.360,16` (`$5.188,59`) | `2,73%` | `-$2.760` -> **`-$3.260`** | **`+$440` -> `-$60` PÉRDIDA** | **SÍ (Mall)**, pero **da pérdida neta aún con `3%`** tras restar `$500` de soporte. |
| **Fintoc Plugins Tarjetas** *(omitida)* | `2,69% + IVA` | `$5.121,76` (`$6.094,89`) | `3,20%` | `-$3.522` -> **`-$4.022`** | `-$322` -> **`-$822`** | No para split multiproveedor; inviable incluso al `3%`. |
| **Flow / MP 10d Tarj.** | `2,89% + IVA` (Flow `3d` / MP `10d`) | `$5.502,56` (`$6.548,05`) | `3,44%` | `-$3.903` -> **`-$4.403`** | `-$703` -> **`-$1.203`** | **MP Split 1:1 (OAuth)**; `1:N` exige cartera administrada. Pérdida bruta al `3%`. |
| **Flow / MP Inst. Tarj.** | `3,19% + IVA` (Flow `1d` / MP Inst.) | `$6.073,76` (`$7.227,77`) | `3,80%` | `-$4.474` -> **`-$4.974`** | `-$1.274` -> **`-$1.774`** | Inviable incluso con `3%`. |

**Conclusión de Medios de Pago `[Resultado Calculado]`:** Cambiar **exclusivamente** la pasarela dentro de Híbrido D Base (manteniendo todo lo demás igual) muestra que:
- **Khipu Porcentual (`$1.314`)** reduce EBIT 36M de `+$13,89M` a **`+$4,49M`** (`BE Acum. = Mes 35`).
- **Fintoc Split Directo (`$1.904`)** lleva EBIT 36M a **`-$1,81M`** (`Caja M36 = -$2,09M`, sin BE acumulado).
- **Flow A2A (`$1.985`)** da **`-$2,68M` EBIT**; **Webpay Débito Mall (`$2.837`)** da **`-$11,78M` EBIT**; **Webpay Crédito (`$4.360`)** da **`-$28,05M` EBIT**.

---

## 6. ESCENARIOS DE ESTRÉS ADVERSOS Y PUNTOS DE QUIEBRE EXACTOS (`HÍBRIDO D BASE`)

Simulación ejecutada sobre el motor exacto de `6_Proyeccion_36M_Hibrido_D` manteniendo intactos los parámetros base salvo el factor estresado (`UF = $41.329,80`, `10.682` órdenes base):

| Escenario de Estrés Probado `[Resultado Calculado]` | Órdenes 36M | Ingresos 36M | EBIT 36M | Caja M36 | BE Op. / Acum. | Valle Caja | LTV / CAC | Payback |
|---|---|---|---|---|---|---|---|---|
| **0. Base Híbrido D Original (Khipu `$434`, `0` imp., `0` legal)** | `10.682` | `$98.804.168` | **`+$13.890.766`** | **`+$13.615.776`** | `M10 / M25` | `-$4.351.805` | `5,85x` | `3,4m` *(real A1 ~4,1m)* |
| **1a. Comisión `2,0%` (en vez de `3,0%`, Khipu `$434`)** | `10.682` | `$81.713.570` | **`-$3.199.832`** | **`-$3.474.822`** | `M11 / NUNCA` | `-$8.279.187` | `4,76x` | `4,2m` |
| **1b. Comisión `2,0%` + Fintoc Split `$1.904`** | `10.682` | `$81.713.570` | **`-$18.902.215`** | **`-$19.177.205`** | `M23 / NUNCA` | `-$19.769.400` | `3,75x` | `5,3m` |
| **2a. Adopción SaaS `20%` (vs `35%`)** | `10.682` | `$82.095.421` | **`-$2.817.980`** | **`-$3.092.970`** | `M11 / NUNCA` | `-$9.101.921` | `4,71x` | `4,2m` |
| **2b. Adopción SaaS `10%` (vs `35%`)** | `10.682` | `$70.956.257` | **`-$13.957.145`** | **`-$14.232.135`** | `M11 / NUNCA` | `-$17.287.642` | `3,95x` | `5,1m` |
| **2c. Adopción SaaS `0%` (solo `3% + 0,5%`)** | `10.682` | `$59.817.093` | **`-$25.096.309`** | **`-$25.371.299`** | `M23 / NUNCA` | `-$26.829.971` | `3,19x` | `6,3m` |
| **2d. Precio SaaS `$19.990` (adopción `35%`)** | `10.682` | `$91.003.632` | `+$6.090.231` | `+$5.815.241` | `M10 / M34` | `-$6.429.074` | `5,32x` | `3,8m` |
| **2e. Precio SaaS `$14.990` + Adopción `20%`** | `10.682` | `$73.180.524` | **`-$11.732.878`** | **`-$12.007.868`** | `M11 / NUNCA` | `-$15.439.866` | `4,10x` | `4,9m` |
| **3a. Churn comprador `7,0%/mes` (vs `5,0%`)** | `9.196` | `$85.201.145` | `+$1.675.102` | `+$1.400.112` | `M10 / M36` | `-$6.331.899` | `4,18x` | `3,4m` |
| **3b. Churn comprador `10,0%/mes` (vs `5,0%`)** | `7.550` | `$70.090.815` | **`-$11.897.580`** | **`-$12.172.570`** | `M11 / NUNCA` | `-$13.773.547` | `2,93x` | `3,4m` |
| **4a. Ticket neto `-20%` (`$128.000`)** | `10.682` | `$86.840.749` | `+$1.927.347` | `+$1.652.357` | `M11 / M36` | `-$7.040.782` | `5,09x` | `3,9m` |
| **4b. Ticket neto `-30%` (`$112.000`)** | `10.682` | `$80.859.040` | **`-$4.054.362`** | **`-$4.329.352`** | `M11 / NUNCA` | `-$8.504.730` | `4,70x` | `4,3m` |
| **5a. CAC `+50%` (`$98.654` blended)** | `10.682` | `$98.804.168` | **`-$1.499.234`** | **`-$1.774.224`** | `M11 / NUNCA` | `-$10.405.820` | `3,90x` | `5,1m` |
| **5b. CAC `+100%` (`$131.538` blended)** | `10.682` | `$98.804.168` | **`-$16.889.234`** | **`-$17.164.224`** | `M23 / NUNCA` | `-$21.198.411` | `2,93x` | `6,8m` |
| **6. Frecuencia recompra `-30%` (`1,8->1,26`; `2,7->1,89`)** | `7.477` | `$80.859.040` | **`-$1.061.490`** | **`-$1.336.480`** | `M11 / NUNCA` | `-$7.755.927` | `4,89x` | `4,1m` |
| **7a. Servicios complementarios `0%` (vs `0,5%`)** | `10.682` | `$90.258.869` | `+$5.345.467` | `+$5.070.477` | `M10 / M34` | `-$6.222.923` | `5,30x` | `3,8m` |
| **7b. Servicios `0%` + Fintoc Split `$1.904`** | `10.682` | `$90.258.869` | **`-$10.356.916`** | **`-$10.631.906`** | `M11 / NUNCA` | `-$12.998.523` | `4,30x` | `4,7m` |
| **8a. Soporte `$1.500/tx` + CAC `+50%`** | `10.682` | `$98.804.168` | **`-$12.180.858`** | **`-$12.455.848`** | `M12 / NUNCA` | `-$16.018.717` | `3,45x` | `5,8m` |
| **8b. Soporte `$2.000/tx` + CAC `+100%` + Fintoc Split** | `10.682` | `$98.804.168` | **`-$48.614.053`** | **`-$48.889.043`** | `NUNCA / NUNCA` | `-$48.889.043` | `1,91x` | `10,5m` |
| **8c. Ajuste Fiscal+Legal (`+$450k` CAPEX, `+$100k/m` legal, `12,5%` IDPC s/util. mensual positiva)** | `10.682` | `$98.804.168` | `+$10.290.766` | `+$7.458.831` | `M10 / M33` | `-$6.710.963` | `5,85x` | `3,4m` |
| **8d. Combo Realista Adverso** (`Fintoc $1.904`, SaaS `20%`, Churn `7%`, CAC `+50%`, Sop. `$1.000`, `3%` reemb.) | `9.196` | `$70.757.177` | **`-$46.435.295`** | **`-$46.710.285`** | `NUNCA / NUNCA` | `-$46.710.285` | `1,60x` | `8,9m` |
| **8e. Combo Severo** (`Fintoc $1.904`, SaaS `10%`, Churn `10%`, Tkt `-20%`, CAC `+50%`) | `7.550` | `$41.769.371` | **`-$66.707.509`** | **`-$66.982.499`** | `NUNCA / NUNCA` | `-$66.982.499` | `0,73x` | `13,8m` |

### Puntos de quiebre exactos de una sola variable (`EBIT 36M = $0` / `Caja M36 = $0`) `[Resultado Calculado]`

| Variable Crítica de Híbrido D Base | Valor Base en Excel | **Punto de Quiebre (`EBIT 36M = 0`)** | **Punto de Quiebre (`Caja M36 = 0`)** | Holgura Real antes de Pérdida 36M |
|---|---|---|---|---|
| **Comisión Transaccional (con Khipu `$434`)** | `3,00%` | **`2,19%`** | **`2,20%`** | Solo `-80 pb` de margen. |
| **Comisión Transaccional (con Fintoc Split `$1.904`)** | `3,00%` | **`3,11%`** | **`3,12%`** | **Por debajo de `3,00%` ya pierde dinero (`-11 pb` déficit).** |
| **Adopción SaaS `$24.990` (con Khipu `$434`)** | `35,0%` | **`22,53%`** | **`22,78%`** | Quiebra si adopción `<22,8%`. |
| **Adopción SaaS `$24.990` (con Fintoc Split `$1.904`)** | `35,0%` | **`36,63%`** | **`36,88%`** | **El `35,0%` base ya es insuficiente con Fintoc Split.** |
| **Churn Mensual de Compradores** | `5,00%/mes` | **`7,32%/mes`** | **`7,26%/mes`** | Tolerancia de apenas `+2,3 pp/mes`. |
| **Ticket Promedio Neto** | `$160.000` | **`$122.845` (`-23,2%`)** | **`$123.590` (`-22,8%`)** | Se vuelve negativo bajo `$124k`. |
| **Multiplicador de CAC Blended** | `1,00x` (`$65.769`) | **`1,451x` (`$95.450`, `+45,1%`)** | **`1,442x` (`$94.860`, `+44,2%`)** | `+45%` de CAC destruye todo el EBIT. |
| **Frecuencia de Recompra** | `1,80 -> 2,70` (`2,25`) | **`0,721x` (`-27,9%`)** | **`0,727x` (`-27,3%`)** | Cae a pérdida si frecuencia media `< 1,63`. |
| **Costo Variable Soporte/Disputas/Tx** | `$500/orden` | **`$1.800/orden`** | **`$1.775/orden`** | Absorber conciliación manual `>$1.775/tx` quema caja. |

**Hallazgo central de sensibilidad:** El escenario favorable `Híbrido D Base` es **altamente frágil**. No solo se vuelve negativo bajo un combo realista adverso (`8d: -$46,7M`), sino que **pierde dinero con una sola desviación moderada** en cualquiera de sus supuestos no medidos: usar Fintoc Split (`-$1,81M`), comisión `2,0%` (`-$3,20M`), SaaS `20%` (`-$2,82M`), CAC `+50%` (`-$1,50M`), frecuencia `-30%` (`-$1,06M`) o ticket `-30%` (`-$4,05M`). Asimismo, obsérvese una paradoja matemática clave: **`LTV/CAC >= 3,0x` engaña en escenarios de estrés** (ej. en `1b`, `2c`, `4b`, `5a`, `6` y `7b`, `LTV/CAC` sigue entre **`3,19x` y `4,89x`**, **pero la empresa igual acumula pérdida de `-$1,3M` a `-$25,4M` a 36 meses**) porque un `LTV/CAC` de cohorte ignorando escala fija (`$44,2M` en 3 años) no garantiza equilibrio de estado de resultados.

---

## 7. SUPUESTOS QUE CAMBIAN EL RESULTADO Y CORRECCIONES NECESARIAS

### Cinco supuestos decisivos que voltean el resultado del proyecto `[Resultado Calculado]`
1. **Riel de pago real (`$434` vs `$1.904+`)** — diferencia de **`-$15,70M`** solo por adoptar Split legal; **voltea Híbrido D Base de utilidad a pérdida**.
2. **Adopción y precio de SaaS Pro (`35% × $24.990` -> `$38,99M`)** — bajar de `35%` a `<=22,5%` revierte todo el EBIT a negativo (`$38,99M` es `2,8x` el EBIT total).
3. **Churn mensual comprador (`5,0%` vs `>7,3%`)** — la diferencia entre `5%` y `10%` es **`-$25,79M`** en EBIT (de `+$13,89M` a `-$11,90M`) debido a evasión por WhatsApp.
4. **CAC real y estructura de nómina comercial (`$65.769` vs `+50%`)** — `+45,1%` en CAC anula todo el EBIT; en Año 1, asumir `7` compradores + `4` productores/mes con `$320k/mes` de nómina y `$465k` de CAC requiere validar productividad real en visitas rurales y Chillán.
5. **Billetera y frecuencia por comprador (`$432k/mes` en M36 vs `$134k` local HORECA)** — reducir `-28%` la frecuencia (`2,25 -> 1,62`) o `-23%` el ticket (`$160k -> $123k`) destruye el punto de equilibrio.

### Correcciones necesarias antes de defensa y de operación real
1. **Corregir la coherencia pasarela–legal–Excel:** Si no se tocará dinero de terceros, **reemplazar Khipu `$434` en Hoja `1`, `3`, `4`, `6` y `7` por `Fintoc Directo $1.904` (o `Plugins $2.570`)** o asumir formalmente **modelo de mandato + transferencia + `DTE 43` con pasarela autorizada** y recalcular el precio objetivo (con Fintoc `$1.904`, la comisión mínima de equilibrio sube a `3,5%` o SaaS `>= 37%` / `$29.990`). Si se opta por *pass-through* del PSP al cliente (`fee tecnológico separado`), modelar explícitamente su efecto en conversión.
2. **Corregir las fórmulas de break-even en Hojas `4` y `7`:** Incluir **CAC mensual y escalamiento Año 3** en los órdenes de equilibrio (`236` con Khipu / `285` con Fintoc en A2; `388` / `468` en A3) y corregir `7_Unit!I27` (`-$28,5M`, aclarando que incluye `$4,59M` de soporte variable).
3. **Vincular `Prod. Activos` a la capacidad de oferta y al umbral de privacidad `k >= 3`:** Modelar restricción de oferta (`órdenes <= productores activos × capacidad despacho`) y quiebre por estacionalidad invernal.
4. **Incorporar presupuesto legal real (`$450k` CAPEX + `$75k–$150k/mes` asesoría/DTE), reembolsos/contracargos e impuesto IDPC `12,5%` (`Art. 14 D3 LIR`) + `PPM`.**
5. **Corregir el texto y flujo engañoso de [EscrowAgreementModal.tsx](file:///c:/Users/maxgu/OneDrive/Escritorio/AGROMATCH/agromatch/src/components/EscrowAgreementModal.tsx#L150-L156):** Eliminar toda mención a *"Total bajo custodia Escrow"* / *"fondos quedan retenidos"* mientras no exista pasarela integrada (riesgo Ley N.° 19.496 de información veraz al consumidor/usuario), rotulándolo como *Acuerdo / Orden de Compra Registrada* o integrando Split/Checkout externo real.
6. **Reconciliar la unidad de comprador en SOM:** Segmentar explícitamente el modelo entre **HORECA (`$120k–$150k/mes` local)** y **Verdulerías (`$350k+/mes`)** en lugar de asignar `$432k/mes` homogéneos a `258` clientes en Año 3.

### Breve síntesis jurídica aplicable (corrigiendo Fase 5.2 del estudio anterior)
En términos de auditoría legal preventiva (**que requiere opinión jurídica formal de abogado especialista antes de operar cobros**):
- **Qué NO aplica por sí solo:** Custodiar fondos de compraventa agrícola física **no convierte automáticamente** a AgroMatch en custodio de *instrumentos financieros* bajo `Art. 3° N° 5/8 Ley N.° 21.521`, ni `NCG 502` impone `5.000 UF` como piso universal (Bloque 1 es exento; Bloque 2 es `1.000 UF`).
- **Qué SÍ requiere opinión legal y arquitectura contractual formal:** (a) **Ley N.° 20.950 y Cap. III.J del CNF del Banco Central** si AgroMatch capta o mantiene fondos propios/prepagos o actúa como subadquirente no autorizado; (b) **Mandato Mercantil (Cód. de Comercio)** y **SII DTE 43 Liquidación-Factura / Art. 22 Regl. IVA / Circular 127 / Res. Ex. 108** si recauda por cuenta de agricultores (evitando facturar como venta propia el `100%` del GMV); (c) **Ley N.° 21.719** (`01-12-2026` vigente legal actual vs Boletín `18.623-07` en trámite hacia `15-10-2027`) para consentimiento granular, revocación operativa y anonimización; y (d) **Ley N.° 19.496** respecto de la promesa UI en `EscrowAgreementModal.tsx`.

---

## 8. VEREDICTO INDEPENDIENTE SOBRE LA COMISIÓN DEL `1%`

**Veredicto: `Confirmada` su inviabilidad económica para el segmento y arquitectura planteados (`HORECA/verdulerías locales, ticket ~$160.000`, `5,5%` churn, nómina legal Chile).**  
- Con **pasarelas con Split nativo (`Fintoc >=1,00% + IVA = 1,19%` neto; `Webpay 1,49%–2,29% + IVA`; `Mercado Pago / Flow 2,89%–3,19% + IVA`)**, el margen por orden es **estructuralmente negativo para cualquier volumen y cualquier ticket** (`-0,19% * Ticket - $500 < 0`).
- Incluso con **Khipu Tarifa Fija (`$434` netos, sin split nativo)**, el margen de `$666/orden` arroja `LTV/CAC = 0,41x`, exige **`4.672` órdenes/mes (`$8.970M/año` = `155,5%` de todo el SAM de Ñuble)** para cubrir costos fijos + CAC de Año 3, y necesitaría un ticket mínimo de **`$583.039` netos por orden (`3,64x` el actual)** solo para alcanzar `LTV/CAC = 3,00x`.
- Incluso operando con **`$0` sueldos (`Modo Lean`, `$28,50M` pérdida)** o trasladando Khipu al comprador (`$1.100/orden`, `LTV/CAC = 0,67x`), **sigue destruyendo caja (`-$61,48M`)**.  
*(Matiz honesto de auditoría: aunque el informe original acierta en el veredicto de rechazo del `1%`, exageró al atribuir la imposibilidad de un split a `5.000 UF` universales Fintec y subestimó la pérdida real de la tabla `1%` en Hoja 7 por omitir CAC).*

---

## 9. VEREDICTO INDEPENDIENTE SOBRE EL MODELO HÍBRIDO D (`3% + SaaS $24.990 + 0,5%`)

**Veredicto: `No demostrada` su viabilidad sostenible tal como está modelado hoy (`Confirmada con condiciones` solo como hipótesis matemática preliminar dependiente de supuestos no validados y de una contradicción de pasarela).**  
1. **No está demostrado empíricamente:** Tiene `0` entrevistas (`N = 0`), `0` pilotos pagados y `0%` de código transaccional implementado. Ninguno de los 4 pilares que sostienen la ganancia (`35%` adopción de `$24.990/mes`, `3,0%` aceptación de comisión, `5,0%` churn, `$432k/mes` GMV por comprador en M36) ha sido comprobado en Chillán/Ñuble.
2. **Contradicción técnica interna sin resolver:** En cuanto el modelo adopta **cualquier pasarela real compatible con Split Payments legales** (`Fintoc API Directo $1.904`, `Fintoc Plugins $2.570` o `Webpay Mall $2.837+`), **Híbrido D Base deja de ser rentable en 36 meses (`-$1,81M` a `-$11,78M` EBIT)** si no sube comisión sobre **`3,11%–3,50%`**, o cobra el costo de pasarela por separado al comprador, o eleva la adopción/precio SaaS.
3. **Margen de seguridad extremadamente estrecho:** Con Khipu `$434`, el escenario **Conservador ya pierde `-$34,77M`** y el escenario **Base** revierte a pérdida ante un desvío moderado aislado en cualquiera de sus supuestos clave (SaaS `<22,5%`, churn `>7,3%`, CAC `+45%`, ticket `-23%` o frecuencia `-28%`). En suma, **Híbrido D es una dirección de rediseño mucho más racional que el `1%`, pero presentarlo hoy como "viable y defendible" sin haber resuelto el Split PSP ni validado `WTP` sería sobrevender el modelo ante una comisión rigurosa**.

---

## 10. CINCO PREGUNTAS DIFÍCILES DE COMISIÓN QUE EL ESTUDIO ACTUAL TODAVÍA NO PUEDE RESPONDER

1. **Contradicción de pasarela y rentabilidad:** *"Si el informe prohíbe recaudar en cuenta propia por mandato/riesgo regulatorio y recomienda Fintoc Split (`1,00% + IVA`), ¿por qué toda la proyección a 36 meses del Híbrido D Base usa Khipu cuenta única (`$434`), sabiendo que cambiar solo esa celda a Fintoc vuelve negativo el EBIT a 36 meses (`-$1,81M`)?"* *(El estudio actual no tiene respuesta coherente ni escenario base modelado con Split real).*
2. **Coherencia entre gasto por comprador y tamaño micro de HORECA:** *"Su TAM dice que el `70,7%` de los clientes son HORECA (promedio `2,15` trabajadores) con apenas `$134.400/mes` de canasta agrícola local sustituible. ¿De dónde salen los `$432.000–$516.000/mes` por comprador activo en el Mes 36 (`3,2x` una canasta local completa de restaurante y `1,2x` una verdulería completa)?"* *(Sin segmentación ni encuestas, el estudio no puede defenderlo).*
3. **Disposición a pagar (`WTP`) y tasa de evasión real (`Bypass`):** *"Con `N = 0` entrevistas realizadas y `81%` de almacenes operando en papel, ¿qué evidencia empírica demuestra que `35%` pagará `$24.990/mes` + `3%` en órdenes en lugar de hacer solo el primer trato y pasar a WhatsApp/efectivo con `churn >10%` (donde el modelo pierde `-$11,9M`)?"* *(No respondible hasta ejecutar las 30 entrevistas y un piloto).*
4. **Productividad física y logística de los productores activos (`Col. F` desacoplada):** *"En su Excel, los `171` productores activos no están conectados a ninguna fórmula de oferta ni de inventario; además `69,3%` de la oferta de Ñuble sale hacia Santiago y el `81,7%` trazado en ODEPA es zanahoria. ¿Quién garantiza flete fraccionado de `20–50 kg` entre Coihueco/San Carlos y Chillán sin subir costos sobre `$160k` y sin desabastecimiento en invierno (`agosto = 0,638x`)?"* *(No modelado ni validado con transportistas o productores).*
5. **Brecha entre promesa de código (`Escrow` y datos) y operación tributaria real:** *"Hoy `EscrowAgreementModal.tsx` declara en pantalla 'Total bajo custodia Escrow: fondos retenidos hasta entrega conforme', sin pasarela ni facturación. ¿Cómo operará exactamente la emisión tributaria ante el SII (`DTE 43` Liquidación-Factura vs factura directa del agricultor con o sin inicio en 1.ª categoría), el reembolso ante mermas y la asesoría legal continua si el presupuesto Base fija `$0/mes` en el OPEX?"* *(Sin diseño tributario-operacional ni presupuesto legal asignado).*

---

## TABLA FINAL DE CLASIFICACIÓN DE CONCLUSIONES DEL ESTUDIO

| Conclusión / Afirmación del Estudio Original | Etiqueta de Auditoría | Evidencia y Fundamento Cuantitativo / Normativo |
|---|---|---|
| **1. La comisión pura del `1%` es inviable financiera y unitariamente en Ñuble.** | **`Confirmada`** *(con corrección de magnitud en tabla 2D y Lean)* | `LTV/CAC = 0,41x` (`$26,6k/$65,3k`) `[Resultado Calculado]`; pérdida 36M `-$65,46M` Base / `-$80,78M` Opt. / `-$28,50M` sin nómina fija; `>= 155,5%` del SAM para cubrir Año 3. Con Split PSP (`>=1,19%`) da pérdida bruta por orden en todo volumen. |
| **2. El recálculo aritmético de los 6 escenarios del archivo Excel es consistente y libre de errores de fórmula.** | **`Confirmada`** | Excel 16.0 COM (`0` errores de fórmula) y Python independiente (`max_diff <= 7,45e-9 CLP` sobre 36 meses × 6 escenarios `[Resultado Calculado]`). |
| **3. Las cifras censales base de Ñuble (`512.289 hab.`, `2.838 HORECA`, `20.620 ha`, `8,32%` fruta fresca) y estacionalidad ODEPA Chillán (`2,374x`, `7,66%` origen local) son reales.** | **`Confirmada`** | Verificadas directamente en INE PDF 2024, BCN/SII 2024, ODEPA-CIREN 2024 y API CKAN ODEPA 2025–2026 (`13.113` reg. = `$18.191M`; `$7.651M` Ñuble total) `[Dato Oficial]`. |
| **4. El TAM (`$22,89B`) y SAM (`$5,77B`, `2.408` clientes) son magnitudes empíricamente comprobadas en Ñuble.** | **`No demostrada`** | Cadena de 5 supuestos sin encuesta (`30%` de `3.920` minoristas = `1.176`; `$320k`/`$850k`; `42%` local frente a `7,66%` observado; `60%` formal/contado; `0` ajuste por `20,65%` SII sin ventas ni ferias libres). |
| **5. El Modelo Híbrido D Base es viable, logra equilibrio en Mes 10/25 con valle `-$4,35M` y resiste escrutinio real con pasarela legal.** | **`Confirmada con condiciones` / `No demostrada` como caso Base actual** | Solo da `+$13,89M` si se cumplen **simultáneamente** supuestos no probados (`N = 0`: `35%` SaaS a `$24.990`, `5%` churn, `$432k/mes` gasto comprador A3) **y** si cobra por Khipu cuenta única (`$434`). Al usar Fintoc Split (`$1.904`) o perder `+23%` a `-30%` en SaaS/ticket/churn/CAC, cae en pérdida 36M. |
| **6. El equilibrio operacional en Hoja 4 (`136` órd/mes = `$21,8M/mes`) y la Matriz 2D de Hoja 7 reflejan el punto de equilibrio mensual real.** | **`Incorrecta`** | Ambos omiten el CAC mensual (`$780k–$855k` A2; `$1,04M–$1,25M` A3). El BE con CAC A2 es `236` órd/mes (`$37,8M`, Khipu) o `285` órd/mes (`$45,6M`, Fintoc); al `1%` con `$300M/mes` sigue perdiendo `-$691k/mes` (Khipu) o `-$3,45M/mes` (Fintoc). |
| **7. Custodiar dinero de compraventa de frutas/verduras activa custodia de Ley Fintec `21.521` con piso patrimonial universal de `5.000 UF`.** | **`Incorrecta`** | `Art. 3° N° 5/8 Ley 21.521` refiere a *instrumentos financieros* y sus flujos; `NCG 502` exime a Bloque 1 y fija `1.000 UF` a Bloque 2 (`5.000 UF` es Bloque 3). El marco de riesgo real para pagos comerciales de terceros involucra `Ley 20.950 / CNF III.J`, Mandato Mercantil, `DTE 43 SII`, `Ley 21.719` y `Ley 19.496`. |
| **8. El presupuesto asigna `"$450k legal + $175k–$245k/mes infra/cumplimiento"` (`Q18`), el Lean `1%` pierde `">$14M"` (`I27`) sin soporte humano, y el costo cloud cae `<5%` desde M14 sobre `$128k` (`Q21`).** | **`Incorrecta`** | CAPEX base (`$274.990`) excluyó los `$450k`; OPEX tiene `$0` legal (`$200k/$272k` son solo cloud+oficina+contabilidad); Lean `1%` (`F27`) pierde `-$28,50M` incluyendo `$4,59M` de soporte; en M14 la base fija es `$200k` (`11,79%` de ingresos; cloud solo = `5,25%`). |
| **9. El código fuente tiene `0%` de monetización operativa y `EscrowAgreementModal.tsx` no custodia fondos reales.** | **`Confirmada`** | Verificado directamente en `src/components/EscrowAgreementModal.tsx` (`insert` con `status: 'pending'` sin pasarela, comisión, SaaS ni DTE) `[Dato Oficial]`. |
| **10. La ausencia de inventario y flota propia (*asset-light*) mitiga el riesgo que causó el cierre de Frubana (`2025`).** | **`Confirmada con condiciones`** | `Forbes Colombia` (`ago-2025`) confirma cierre de Frubana (`>US$270M` levantados) `[Dato Oficial prensa]`. Mitiga quemar caja en merma y camiones, pero transfiere el riesgo de no entrega y consolidación de cargas fraccionadas a productores rurales sin flota ni garantía logística resuelta. |
