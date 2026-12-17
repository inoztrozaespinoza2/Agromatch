# AUDITORÍA Y RECALIBRACIÓN DEL MODELO DE COMISIONES TRANSACCIONALES — AGROMATCH

**Fecha de emisión:** 23 de noviembre de 2026  
**Tipo de documento:** Auditoría financiera y arquitectónica de modelo de ingresos (Base de Defensa)  
**Fuente numérica exclusiva:** `investigacion-economica/Modelo_Financiero_AgroMatch_36M.xlsx` (lectura directa verificada en Python; archivo original no modificado)  
**Restricciones respetadas:** Sin modificación de código fuente (`src/`), migraciones SQL (`supabase/`), Excel original ni informe principal (`docs/INFORME_PROYECTO_DE_TITULO_AGROMATCH.md`).

---

## 0. DECISIÓN ESTRATÉGICA DEFINITIVA Y ALCANCE

AgroMatch se define estructuralmente como un **marketplace agrícola B2B cuya fuente principal de ingresos es una comisión porcentual sobre cada transacción comercial efectivamente concretada** entre compradores comerciales (HORECA/minoristas frescos) y productores agrícolas de la Región de Ñuble.

- **Modelo de lanzamiento (Base):** Registro gratuito, **sin suscripciones obligatorias (`SaaS = CLP 0`, `servicios complementarios = 0 %`)**, monetización exclusiva vía **comisión porcentual por transacción**, procesamiento sin custodia directa de fondos de terceros (*no-custody*) evaluando **Fintoc Split** y alternativas verificables en Chile.
- **Principio de auditoría:** Cuando un escenario de comisiones resulta deficitario, **no se recomienda sustituir el modelo principal por SaaS**, sino identificar con precisión matemática **qué variables operacionales y tarifarias deben recalibrarse** para que el modelo puramente transaccional sea económicamente sostenible.
- **Evolución futura (fuera del modelo base):** Una membresía empresarial **opcional**, inspirada conceptualmente en *Uber One* (descuento o bonificación parcial de comisiones bajo condiciones de volumen y rentabilidad), se analiza **exclusivamente como escenario de expansión futura**; no forma parte del flujo de caja base ni existe implementada en el código actual.

---

## 1. RECÁLCULO DEL MODELO DE COMISIONES DESDE EL EXCEL ORIGINAL

Se verificó paridad matemática exacta del motor Python contra la hoja `5_Proyeccion_36M_Modelo_1pct` del Excel original (`Cons = -CLP 55.966.437,16`, `Base = -CLP 65.463.346,05`, `Opt = -CLP 80.783.268,81`), y posteriormente se limpiaron dos distorsiones del modelo original:
1. Se fijó `SaaS = CLP 0` y `Servicios = 0 %` (modelo 100 % comisiones de lanzamiento).
2. Se reemplazó Khipu cuenta única (`CLP 433,96/tx`, incompatible con *no-custody* sin orquestación/mandato) por pasarelas reales tarifadas en `3_Costos_y_Pasarelas` (`Fintoc API Directo A2A = 1,00 % + IVA`, `Webpay Plus Mall Débito = 1,49 % + IVA`, `Mercado Pago Split 10d = 2,89 % + IVA`) y la modalidad **Pass-Through PSP** (donde el costo del procesador no recae sobre el margen de AgroMatch).

### 1.1 Parámetros de Volumen del Excel Original (`1_Supuestos_y_Fuentes`)

| Trayectoria de Volumen (Hoja 1) | Compradores Nuevos/Mes (A1/A2/A3) | Churn Compr./Mes | Ticket Neto (CLP) | Frec. (M1 -> M36) | Órdenes 36M | GMV Total 36M (CLP Neto) | GMV Año 3 (% SAM Ñuble `CLP 5.769M`) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Conservador (`Col B`)** | 5 / 7 / 9 | 8,0 % | 110.000 | 1,5 -> 2,0 | 3.678 | 404.606.358 | 3,8 % (`CLP 219,2M`) |
| **Base Transaccional (`Col C`)** | 7 / 12 / 16 | 5,5 % | 160.000 | 1,8 -> 2,6 | 9.179 | 1.468.702.654 | 15,1 % (`CLP 872,5M`) |
| **Tracción Base D (`Col F`)** | 7 / 13 / 19 | 5,0 % | 160.000 | 1,8 -> 2,7 | 10.682 | 1.709.059.790 | 18,3 % (`CLP 1.058,5M`) |
| **Optimista (`Col D`)** | 10 / 20 / 30 | 3,5 % | 220.000 | 2,2 -> 3,5 | 23.467 | 5.162.705.241 | 57,7 % (`CLP 3.330,6M` — requiere macrozona) |

---

## 2. EVALUACIÓN DE TASAS DE COMISIÓN Y ESCENARIOS DE VOLUMEN

### 2.1 Barrido de Tasas de Comisión Pura (`1,0 %` a `7,0 %`) — Escenario Base (`Col C`: `9.179` órdenes, `GMV CLP 1.468,7M`, Nómina Real `CLP 36,96M`, Infra `CLP 7,20M`, CAC `CLP 28,38M`)

| Tasa Comisión | Régimen PSP | CM / Orden (CLP) | Ingresos 36M (CLP) | Costo PSP 36M (CLP) | EBIT 36M (CLP) | Valle Mín. Caja (CLP) | BE Op. | BE Acum. | LTV / CAC Blended | Payback CAC |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **1,0 %** | Fintoc Split absorbido (`1,19 %`) | **-804** | 14.687.027 | 17.477.562 | **-78.957.392** | -79.232.382 | Nunca | Nunca | -0,49x | N/A |
| **2,0 %** | Fintoc Split absorbido | 796 | 29.374.053 | 17.477.562 | -64.270.366 | -64.545.356 | Nunca | Nunca | 0,49x | 37,3 m |
| **3,0 %** | Fintoc Split absorbido | 2.396 | 44.061.080 | 17.477.562 | -49.583.339 | -49.858.329 | Nunca | Nunca | 1,47x | 12,4 m |
| **3,5 %** | Fintoc Split absorbido | 3.196 | 51.404.593 | 17.477.562 | -42.239.826 | -42.514.816 | Nunca | Nunca | 1,96x | 9,3 m |
| **4,0 %** | Fintoc Split absorbido | 3.996 | 58.748.106 | 17.477.562 | -34.896.313 | -35.171.303 | Nunca | Nunca | 2,45x | 7,4 m |
| **5,0 %** | Fintoc Split absorbido | 5.596 | 73.435.133 | 17.477.562 | -20.209.286 | -22.032.089 | M23 | Nunca | 3,43x | 5,3 m |
| **6,0 %** | Fintoc Split absorbido | 7.196 | 88.122.159 | 17.477.562 | -5.522.260 | -10.222.495 | M11 | Nunca | 4,41x | 4,1 m |
| **7,0 %** | Fintoc Split absorbido | 8.796 | 102.809.186 | 17.477.562 | **+9.164.767** | -5.707.969 | M10 | M27 | 5,39x | 3,4 m |
| **1,0 %** | Pass-Through PSP (`CLP 0` AgroMatch) | 1.100 | 14.687.027 | 0 | -61.479.831 | -61.754.821 | Nunca | Nunca | 0,67x | 27,0 m |
| **3,0 %** | Pass-Through PSP | 4.300 | 44.061.080 | 0 | -32.105.778 | -32.380.768 | M35 | Nunca | 2,63x | 6,9 m |
| **3,5 %** | Pass-Through PSP | 5.100 | 51.404.593 | 0 | -24.762.264 | -25.896.292 | M23 | Nunca | **3,12x** | 5,8 m |
| **4,0 %** | Pass-Through PSP | 5.900 | 58.748.106 | 0 | -17.418.751 | -19.663.706 | M11 | Nunca | **3,61x** | 5,0 m |
| **5,0 %** | Pass-Through PSP | 7.500 | 73.435.133 | 0 | -2.731.725 | -8.989.915 | M11 | Nunca | **4,60x** | 4,0 m |
| **5,5 %** | Pass-Through PSP | 8.300 | 80.778.646 | 0 | **+4.611.789** | -6.894.699 | M10 | M35 | **5,09x** | 3,6 m |
| **6,0 %** | Pass-Through PSP | 9.100 | 88.122.159 | 0 | **+11.955.302** | -4.980.619 | M10 | M25 | **5,58x** | 3,3 m |
| **5,0 %** | Webpay Mall Débito absorbido (`1,77 %`) | 4.663 | 73.435.133 | 26.041.567 | -28.773.291 | -29.300.530 | M35 | Nunca | 2,86x | 6,4 m |
| **7,0 %** | Webpay Mall Débito absorbido | 7.863 | 102.809.186 | 26.041.567 | **+600.762** | -8.036.166 | M11 | M36 | 4,82x | 3,8 m |

**Hallazgo central:** Bajo los supuestos rígidos del Excel (`ticket CLP 160k`, `CAC CLP 55k/20k`, `nómina fija CLP 36,96M` desde el Mes 1 sin estar atada a volumen), **1 % destruye valor en todos los casos** (`CM = -CLP 804/orden` con Fintoc absorbido) y una tasa competitiva de `3,5 %–4,5 %` resulta deficitaria **no porque el modelo transaccional sea inviable, sino porque los costos fijos, el CAC, el ticket y la absorción del PSP no están recalibrados** (ver Sección 4.3).

---

## 3. SEPARACIÓN ESTRICTA DE COSTOS: COMISIÓN AGROMATCH, PSP Y COSTOS OPERACIONALES

Para transparencia ante compradores, productores y la comisión evaluadora, los tres bloques de costo deben gestionarse **completamente separados** (nunca mezclados en una "tarifa única opaca").

### 3.1 Descomposición Unitaria por Transacción (`Ticket Neto CLP 160.000` / `Monto Bruto c/IVA CLP 190.400`)

| Concepto Financiero | Naturaleza | Base de Cálculo (`3_Costos_y_Pasarelas`) | Monto Neto por Orden (CLP) | % sobre Venta Neta (`CLP 160k`) | ¿Quién Recibe el Flujo? |
|---|---|---|---:|---:|---|
| **1. Comisión AgroMatch** *(ejemplo `4,0 %`)* | Ingreso neto plataforma | `% Comisión × Ticket Neto` (factura propia afecta a IVA 19 %) | **6.400** | **4,00 %** | AgroMatch SpA |
| **2. Costo PSP — Fintoc API Directo A2A** | Costo de procesamiento | `1,00 % + IVA` sobre monto bruto cobrado (`CLP 190.400`) | **1.904** *(bruto `2.266`)* | **1,19 %** | Fintoc (PSP externo) |
| **2b. Costo PSP — Webpay Mall Débito** *(ref.)* | Costo de procesamiento | `1,49 % + IVA` sobre bruto (mín. `0,00226 UF`) | **2.837** *(bruto `3.376`)* | **1,77 %** | Transbank S.A. |
| **2c. Costo PSP — Mercado Pago Split 10d** *(ref.)* | Costo de procesamiento | `2,89 % + IVA` sobre bruto | **5.503** *(bruto `6.548`)* | **3,44 %** | Mercado Pago Chile |
| **3. Costo Variable Operacional AgroMatch** | Soporte, conciliación y disputas | `1_Supuestos_y_Fuentes!C47` (manual) \| recalibrado con webhooks | **500** *(o `250` auto)* | **0,31 %** *(o `0,16 %`)* | Gasto interno AgroMatch |
| **4. Margen de Contribución (`CM`)** | Remanente para cubrir Fijos + CAC | `Comisión - PSP_AgroMatch - Soporte` | **`5.900`** *(Pass-Through)* / **`3.996`** *(Absorbido)* | **`92,2 %`** / **`62,4 %`** del ingreso | AgroMatch SpA |

### 3.2 Estructura de Costos No-Transaccionales en 36 Meses (Excel Original `Col C` Base)

| Bloque de Costo (36 Meses) | Año 1 (CLP) | Año 2 (CLP) | Año 3 (CLP) | Total 36M (CLP) | Observación de Auditoría |
|---|---:|---:|---:|---:|---|
| **Infraestructura Cloud + Contabilidad + Patente/NIC** | 1.538.061 | 2.400.342 | 3.258.759 | **7.197.161** | Costo fijo real mínimo (`CLP 128k -> 200k -> 272k/mes`). |
| **Nómina / Soporte Comercial (`1_Supuestos!C53:C55`)** | 3.840.000 | 11.520.000 | 21.600.000 | **36.960.000** | Representa el **83,7 %** de los costos fijos; en el Excel es rígida aunque no haya volumen. |
| **CAC Adquisición Compradores + Productores (`C48:C49`)** | 5.580.000 | 9.360.000 | 13.440.000 | **28.380.000** | En Base (`7/12/16` comp. × `$55k` + `4/6/8` prod. × `$20k`). |
| **Soporte Variable por Orden (`9.179 × CLP 500`)** | 433.216 | 1.430.517 | 2.725.959 | **4.589.692** | Reducible a `50 %` automatizando conciliación vía webhooks Split. |
| **CAPEX Inicial Mes 0 (`C56` vs. `3_Costos!C11`)** | 274.990 *(724.990 c/legal)* | 0 | 0 | **274.990** *(724.990)* | Falta incorporar `CLP 450.000` legales en Mes 0 + provisión legal anual + `IDPC 12,5 %`. |

---

## 4. PUNTO DE EQUILIBRIO, COMISIÓN MÍNIMA SOSTENIBLE Y RECALIBRACIÓN DEL MODELO TRANSACCIONAL

### 4.1 Comisión Mínima Sostenible Exacta (`EBIT 36M = CLP 0`, 100 % Comisión Pura, Cero SaaS)

| Escenario de Volumen y Estructura de Costos (Excel Original) | Fintoc Split Absorbido (`1,19 %`) | **Pass-Through PSP (`0 %` a AgroMatch)** | Webpay Mall Débito Absorbido (`1,77 %`) | Mercado Pago 10d Absorbido (`3,44 %`) |
|---|---:|---:|---:|---:|
| **Base `Col C` — Nómina Real (`CLP 44,2M` fijos + `CLP 28,4M` CAC)** | **6,38 %** | **5,19 %** | 6,96 % | 8,63 % |
| **Base `Col C` — Modo Lean (`$0` nómina; `CLP 7,2M` fijos + `CLP 28,4M` CAC)** | **3,86 %** | **2,67 %** | 4,44 % | 6,11 % |
| **Tracción Base D `Col F` — Nómina Real (`GMV CLP 1.709M`)** | **5,89 %** | **4,70 %** | 6,47 % | 8,14 % |
| **Tracción Base D `Col F` — Modo Lean (`$0` nómina)** | **3,72 %** | **2,53 %** | 4,31 % | 5,97 % |
| **Optimista `Col D` — Nómina Real (`GMV CLP 5.163M`, Ticket `CLP 220k`)** | **3,56 %** | **2,37 %** | 4,14 % | 5,81 % |
| **Conservador `Col B` — Nómina Real (`GMV CLP 405M`, Ticket `CLP 110k`)** | 15,63 % *(inviable)* | 14,44 % *(inviable)* | 16,21 % | 17,88 % |
| **Conservador `Col B` — Modo Lean (`$0` nómina)** | 8,98 % | 7,79 % | 9,57 % | 11,23 % |

### 4.2 Punto de Equilibrio Mensual en Órdenes y % del SAM Regional (`Ticket CLP 160.000`, `Soporte CLP 500/orden`)

| Tasa y Régimen PSP | CM / Orden (CLP) | BE Año 1 Lean (`CLP 128k/m`) | BE Año 1 Op. (`CLP 448k/m`) | BE Año 2 Op. (`CLP 1.160k/m`) | BE Año 2 Op. + CAC (`CLP 1.940k/m`) |
|---|---:|---:|---:|---:|---:|
| **1,0 % Fintoc absorbido** | -804 | **Inviable** | **Inviable** | **Inviable** | **Inviable** |
| **3,0 % Fintoc absorbido** | 2.396 | 54 órd./m | 188 órd./m | 485 órd./m (`16,1 %` SAM) | 810 órd./m (`27,0 %` SAM) |
| **4,0 % Fintoc absorbido** | 3.996 | 33 órd./m | 113 órd./m | 291 órd./m (`9,7 %` SAM) | 486 órd./m (`16,2 %` SAM) |
| **5,0 % Fintoc absorbido** | 5.596 | 23 órd./m | 81 órd./m | 208 órd./m (`6,9 %` SAM) | 347 órd./m (`11,5 %` SAM) |
| **3,5 % Pass-Through PSP** | 5.100 | 26 órd./m | 88 órd./m | 228 órd./m (`7,6 %` SAM) | 381 órd./m (`12,7 %` SAM) |
| **4,0 % Pass-Through PSP** | 5.900 | **22 órd./m** | **76 órd./m** | **197 órd./m (`6,6 %` SAM)** | **329 órd./m (`10,9 %` SAM)** |
| **5,0 % Pass-Through PSP** | 7.500 | 18 órd./m | 60 órd./m | 155 órd./m (`5,2 %` SAM) | 259 órd./m (`8,6 %` SAM) |

### 4.3 Variables que Deben Recalibrarse para Hacer Sostenible una Comisión Competitiva (`3,5 %–4,5 %`) SIN Cambiar a SaaS

El diagnóstico matemático demuestra **exactamente cinco palancas operacionales** capaces de volver rentable el modelo 100 % transaccional manteniendo tasas competitivas en el agro de Ñuble (`3,5 %–4,5 %`):

1. **Palanca 1 — No absorber el PSP (Pass-Through explícito vía `charge_processing_fee: true` en Fintoc Split):** Libera `CLP 17,48M` en 36M (`+1,19 pp` de margen directo por orden) y baja la tasa de equilibrio Base de `6,38 %` a `5,19 %`.
2. **Palanca 2 — Enfoque en pedidos B2B consolidados (`Ticket promedio CLP 160k -> CLP 200k` neto):** Fijar pedido mínimo comercial (ej. `CLP 80k–100k`) y canastas semanales para restaurantes/verdulerías eleva el GMV 36M de `CLP 1.469M` a `CLP 1.836M` (+25 %) sin subir el CAC ni el costo fijo.
3. **Palanca 3 — Reducción de CAC (`-35 %`: comprador `CLP 55k -> 35,75k`; productor `CLP 20k -> 13k`):** Sustituir ventas puerta a puerta individuales por alianzas con asociaciones gremiales, redes de abastecimiento de Chillán y referidos cruzados (cada productor invita a sus compradores habituales).
4. **Palanca 4 — Nómina condicionada a hitos de GMV (`$0` Año 1 Lean -> `$680k/m` Año 2 -> `$1.360k/m` Año 3) + automatización de soporte (`CLP 500 -> CLP 250/orden`):** Elimina la quema prematura de caja en el Año 1 y usa webhooks automáticos de Fintoc Split para eliminar la conciliación manual.
5. **Palanca 5 — Mejora de retención (`Churn 5,5 % -> 4,5 %/mes`):** Retener al comprador mediante reposición recurrente y utilidad diaria de la Pizarra Colaborativa amplía el `LTV` y reduce la reposición de CAC.

**Impacto comprobado de las palancas sobre el modelo 100 % comisión pura (CERO SaaS, CERO servicios adicionales):**

| Escenario Recalibrado (100 % Comisión Pura) | GMV 36M (CLP) | SOM Año 3 (% SAM) | Ingresos 36M (CLP) | Costo PSP 36M (CLP) | EBIT 36M (CLP) | Valle Mín. Caja (CLP) | BE Op. / Acum. | LTV / CAC |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **R0. Base `Col C` sin recalibrar @ `4,0 %` (Fintoc abs.)** | 1.468.702.654 | 15,1 % | 58.748.106 | 17.477.562 | **-34.896.313** | -35.171.303 | Nunca / Nunca | 2,45x |
| **R1. Solo Palanca 1 (Pass-Through) @ `4,0 %`** | 1.468.702.654 | 15,1 % | 58.748.106 | 0 | -17.418.751 | -19.663.706 | M11 / Nunca | 3,61x |
| **R2. Palancas 1 + 2 (Pass-Through + Ticket `$200k`) @ `4,0 %`** | 1.835.878.317 | 18,9 % | 73.435.133 | 0 | -2.731.725 | -8.989.915 | M11 / Nunca | 4,60x |
| **R6. Combo 5 Palancas @ `3,5 %` + Pass-Through PSP** | 1.990.653.207 | 20,8 % | 69.672.862 | 0 | **+17.684.384** | **-1.265.895** | **M7 / M12** | **7,78x** |
| **R7. Combo 5 Palancas @ `4,0 %` + Pass-Through PSP** | 1.990.653.207 | 20,8 % | 79.626.128 | 0 | **+27.637.650** | **-1.030.098** | **M7 / M11** | **8,93x** |
| **R5. Combo 5 Palancas @ `4,5 %` (Fintoc Split ABSORBIDO)** | 1.990.653.207 | 20,8 % | 89.579.394 | 23.688.773 | **+13.902.143** | **-1.388.466** | **M7 / M12** | **7,34x** |

*Conclusión financiera clave:* El modelo **100 % por comisiones es plenamente sostenible** a tasas entre **`3,5 %` y `4,0 %` con Pass-Through del PSP** (o **`4,5 %` absorbiendo Fintoc Split**) con un valle máximo de caja inferior a `CLP 1,4M` (financiable con capital semilla), **siempre que se apliquen las 5 palancas de recalibración y se valide empíricamente la disposición a pagar en terreno (`N >= 30`)**.

---

## 5. EVALUACIÓN DE QUIÉN DEBE ASUMIR LOS COSTOS DEL PROCESAMIENTO DE PAGOS (PSP)

Usando Fintoc API Directo (`CLP 1.904` neto / `1,19 %` sobre ticket neto `CLP 160.000`; `CLP 2.266` bruto con IVA) y la capacidad documentada de Fintoc Split (`charge_processing_fee: true` asignable a uno o más receptores):

| Esquema de Asignación del Costo PSP (`CLP 1.904` neto) | CM AgroMatch @ `4,0 %` | Impacto en Comprador | Impacto en Productor | Riesgo de Evasión (*Bypass*) | Evaluación Estratégica |
|---|---:|---|---|---|---|
| **A. 100 % Absorbido por AgroMatch** | `CLP 3.996` (`62,4 %`) | Cero recargo visible | Cero descuento PSP | Bajo-Medio | **Desaconsejado bajo `4,5 %`:** consume el `29,8 %` de la comisión bruta de AgroMatch y obliga a subir la comisión a `>= 4,5 %–6,4 %`. |
| **B. 100 % Pass-Through al Comprador** *(cargo desglosado "Procesamiento bancario A2A 1,0 % + IVA")* | **`CLP 5.900` (`92,2 %`)** | Paga `+CLP 1.904` neto (`+1,19 %`) en checkout | Recibe íntegro su precio pactado (menos comisión si aplica) | **Bajo** | **Recomendado principal:** transparente en checkout (similar a cargo de transferencia/procesamiento), protege al agricultor y preserva el `92,2 %` de margen de contribución. |
| **C. Split 50/50 Comprador y Productor** (`CLP 952` cada uno) | **`CLP 5.900` (`92,2 %`)** | `+CLP 952` (`+0,60 %`) | `-CLP 952` (`-0,60 %`) | Bajo-Medio | **Alternativa válida** si el comprador rechaza asumir el `1,19 %` completo; soportada técnicamente por Fintoc Split (`charge_processing_fee` múltiple). |
| **D. 100 % Descontado al Productor** | `CLP 5.900` (`92,2 %`) | Cero recargo | Sufre comisión + PSP (`-5,19 %` total) | **Muy Alto** | **Descartado:** los pequeños productores de Ñuble comparan contra pago en efectivo en predio y migran a WhatsApp en la 2.ª compra. |

**Recomendación sobre comisión + PSP en el lanzamiento:** Desglosar en el resumen del pedido **(1) Comisión AgroMatch (`3,5 %–4,0 %` sobre subtotal neto — idealmente distribuida `2,0 %` comprador + `1,5 %–2,0 %` productor o cargada al comprador como *fee* de abastecimiento)** y **(2) Costo de procesamiento bancario A2A (`1,0 % + IVA` de Fintoc, asumido por el comprador o dividido 50/50)**, manteniendo siempre **cero custodia en cuentas de AgroMatch**.

---

## 6. ANÁLISIS DE ALTERNATIVAS AL SPLIT PAYMENTS EN CHILE (SIN INVENTAR INTEGRACIONES)

Ninguna pasarela de pagos está integrada hoy en `src/` (`0 %` implementado). A continuación se evalúan únicamente alternativas reales y verificables en Chile:

| Alternativa de Procesamiento / Distribución | ¿Evita Custodia de Fondos (*No-Custody*)? | Costo Neto / Tx (`$160k` neto) | Requisitos Reales Verificados en Chile | Viabilidad para AgroMatch |
|---|---|---|---|---|
| **1. Fintoc Split Payments (A2A)** *(Opción primaria objetivo)* | **Sí (nativo):** dispersión directa desde checkout/Payment Intent hacia cuentas bancarias de `settlement_recipient` (`POST /v2/entities`). | **`CLP 1.904`** (`1,00 % + IVA` API Directo) | Cuenta organización live habilitada explícitamente para *Split* por Fintoc; onboarding simplificado `settlement_recipient` (RUT + cuenta bancaria, sin KYC societario complejo); desarrollo API a medida. | **ALTA (opción técnica recomendada para integración real).** Menor costo legalmente compatible con *no-custody* y menor fricción para agricultores rurales. |
| **2. Transbank Webpay Plus Mall** | **Sí (nativo):** liquidación directa a códigos de sub-comercio (*Child Accounts*). | **`CLP 2.837`** débito (`1,49 % + IVA`) / `CLP 4.360` crédito (`2,29 % + IVA`) | Evaluación comercial previa de Transbank; **cada productor debe tener Inicio de Actividades en SII** y código de sub-comercio; integración API a medida. | **MEDIA-BAJA en Fase 1:** costo `+49 %` mayor que Fintoc en débito y la exigencia de sub-comercio individual excluye a productores no formalizados. Útil solo como opción secundaria en etapa madura. |
| **3. Mercado Pago Marketplace Split (`1:1` / `1:N`)** | **Sí (nativo):** divide pago con `application_fee` vía Checkout Pro / API. | **`CLP 5.503`–`6.074`** (`2,89 %–3,19 % + IVA`) | Cada agricultor debe tener cuenta vendedor Mercado Pago, validación **KYC nivel 6**, app móvil instalada y vincularse por **OAuth**. | **BAJA / DESCARTADA como riel principal:** el costo (`3,44 %–3,80 %` neto) vuelve inviable cualquier comisión `< 6 %` si se absorbe, y la fricción KYC 6 + OAuth frena adopción rural. |
| **4. Khipu / Flow estándar** | **NO nativo:** recaudan en cuenta única del comercio. | `CLP 434` (Khipu fijo) / `CLP 5.503` (Flow) | No ofrecen dispersión automática a sub-comercios sin capa externa o recaudación propia -> activa riesgo SII (`DTE 43` / doble tributación) y Ley N.° 20.950. | **DESCARTADA para recaudación de fondos de terceros.** Khipu podría usarse **únicamente** para que un usuario pague directamente una **factura de comisión propia de AgroMatch** (ver Alternativa 5). |
| **5. Alternativa Sin Pasarela Intermedia (Puente Piloto): Transferencia Directa Comprador -> Productor + Facturación Post-Transacción de Comisión por AgroMatch** | **Sí (100 % *no-custody*):** el dinero de la cosecha nunca pasa por AgroMatch. | **`CLP 0` sobre la cosecha** *(solo costo mínimo si la factura mensual de comisión se paga vía Khipu/TEF)* | Contrato electrónico de comisión aceptado al registro; emisión de Factura Electrónica Afecta (SII MiPyme gratis) por comisiones acumuladas del mes; control de mora (suspensión de cuenta). | **VIABLE COMO PUENTE ACOTADO DE PILOTO (antes de habilitar Fintoc Split):** cero desarrollo de pasarela y cero riesgo regulatorio financiero, **pero con riesgo alto de subdeclaración y cobranza/morosidad** si no existe incentivo fuerte para cerrar el acuerdo dentro de la app. |

---

## 7. ESCENARIO DE EXPANSIÓN FUTURA: MEMBRESÍA EMPRESARIAL OPCIONAL (INSPIRADA EN *UBER ONE*)

> **Declaración explícita de alcance:** Esta membresía **NO forma parte del modelo financiero base**, **NO sustituye la comisión transaccional** y **NO está implementada en el código fuente**. Se documenta estrictamente como palanca futura de fidelización para cuentas de alto volumen una vez alcanzada masa crítica y rentabilidad en el modelo base.

### 7.1 Diseño Conceptual y Reglas de Rentabilidad (*Guardrails*)

Inspirada en *Uber One* (donde el marketplace sigue cobrando comisiones por orden y ofrece a usuarios intensivos una membresía opcional que rebaja tarifas a cambio de recurrencia):
- **Público objetivo:** Compradores comerciales de alta frecuencia (restaurantes consolidados, casinos, hoteles y verdulerías medianas con $\ge 6$ pedidos mensuales).
- **Mecánica propuesta (solo escenario futuro):** Cuota mensual opcional (ej. `CLP 24.990/mes` netos) que otorga una **bonificación parcial de `-1,5 pp` sobre la comisión estándar** (ej. baja de `4,0 %` a `2,5 %`, **nunca `0 %`**) más prioridad operativa/alertas de oferta, **siempre sujeta a un tope mensual de GMV bonificado (`CLP 1.600.000/mes`)** y manteniendo intacto el *pass-through* del PSP.

### 7.2 Prueba Matemática Anti-Canibalización (`Ticket CLP 200.000`, Base `4,0 %` + Pass-Through, Rebaja `-1,5 pp`, Fee `CLP 24.990/mes`)

| Pedidos / Mes del Comprador | GMV Mensual (CLP) | Ingreso AgroMatch SIN Membresía (`4,0 %`) | Ingreso CON Membresía **SIN Tope** (`$24.990 + 2,5 %`) | Impacto Neto **SIN Tope** | Ingreso CON Membresía **CON Tope GMV `CLP 1,6M`** | Impacto Neto **CON Tope** |
|---:|---:|---:|---:|---:|---:|---:|
| 3 | 600.000 | 24.000 | 39.990 | `+15.990` | 39.990 | **`+15.990`** |
| 6 | 1.200.000 | 48.000 | 54.990 | `+6.990` | 54.990 | **`+6.990`** |
| **8** *(umbral tope)* | **1.600.000** | **64.000** | **64.990** | **`+990`** | **64.990** | **`+990`** |
| 10 | 2.000.000 | 80.000 | 74.990 | **`-5.010` *(canibaliza)*** | 80.990 | **`+990` *(protegido)*** |
| 15 | 3.000.000 | 120.000 | 99.990 | **`-20.010` *(canibaliza)*** | 120.990 | **`+990` *(protegido)*** |
| 20 | 4.000.000 | 160.000 | 124.990 | **`-35.010` *(canibaliza)*** | 160.990 | **`+990` *(protegido)*** |

**Condiciones obligatorias para activar esta expansión en el futuro:** (1) Tasa neta bonificada estrictamente mayor al costo variable + soporte; (2) **tope mensual de GMV bonificado** (`Tope = Cuota / Descuento %`, aquí `24.990 / 0,015 = CLP 1.666.000`) para impedir destrucción de margen en cuentas gigantes; (3) activación solo tras comprobar retención y *churn* real `< 4,5 %` en operación comercial.

---

## 8. MATRIZ DE CONTRADICCIONES ENTRE INFORME, DIAPOSITIVAS Y EXCEL

En cumplimiento estricto de identificar contradicciones sin ocultarlas ni alterar los archivos originales en esta fase:

| N.° | Tema | Qué dice el Excel (`Modelo_Financiero_36M.xlsx`) | Qué dice el Informe (`INFORME_PROYECTO_DE_TITULO_AGROMATCH.md`) | Qué dicen las Diapositivas (`Evaluacion2` y `Evaluacion3_INACAP.pptx`) | Contradicción Exacta y Qué Alinear en la Defensa |
|---|---|---|---|---|---|
| **C-01** | **Fuente principal de ingresos** | Descarta `1 %` y propone **Híbrido D** (`3,0 %` comisión + `35 %` SaaS `$24.990` + `0,5 %` serv.), donde el `48,1 %` del ingreso 36M (`CLP 47,5M` de `CLP 98,8M`) proviene de SaaS+servicios. | Sigue al Excel recomendando Híbrido D (y menciona en Anexo C `V-05` la alternativa de Modelo C SaaS inicial; al igual que el borrador previo `PLAN_CIERRE_5_DIAS.md`). | `Evaluacion3` Slide 7 indica **"Comisión transaccional + Planes destacados opcionales"** (sin SaaS obligatorio). | **Contradicción estratégica:** El Excel/Informe dependen casi en un 50 % de SaaS, mientras las diapositivas y la decisión definitiva fijan **comisión transaccional pura como eje principal**. *En defensa:* presentar esta auditoría (`MODELO_COMISIONES_AGROMATCH.md`) explicando las 5 palancas que hacen viable `3,5 %–4,0 %` + Pass-Through sin depender de SaaS. |
| **C-02** | **Pasarela de pagos vs. *No-Custody*** | Hoja 6 (`Híbrido D Base`) usa **Khipu tarifa fija (`CLP 433,96/tx`)** para proyectar `+CLP 13,89M` EBIT. | Reconoce la contradicción en Cap. 7.2/Tabla 7.4 (con Fintoc Split `CLP 1.904` el EBIT de D cae a `-CLP 1,81M`) y afirma principio *no-custody*. | `Evaluacion2` (Slides 7, 12, 13) y `Evaluacion3` (Slides 3, 5, 6) prometen **"Pago en custodia (Escrow) integrado"** sin aclarar que no hay pasarela real. | **Doble contradicción:** (a) Khipu fija en el Excel contradice *no-custody*; (b) las diapositivas presentan *Escrow* como ya integrado/operativo, cuando en código solo inserta filas `pending` sin dinero real. *En defensa:* corregir diapositivas a *"acuerdo registrado en estado `pending`; dispersión vía Fintoc Split sin custodia proyectada para Fase comercial"*. |
| **C-03** | **Tutorial guiado y estado de la Pizarra** | No modela costos de soporte/onboarding diferenciados por tutorial. | Transparenta que **no existe tutorial guiado en `src/`** y que la migración SQL `20261114000001` está pendiente en remoto (`PGRST202`). | `Evaluacion3` Slides 3, 5 y 6 afirman un **"tutorial guiado integrado"** y una Pizarra **"alimentada 100 % por transacciones Escrow completadas"** como MVP ya en producción. | **Contradicción directa con el código:** retirar de las láminas el tutorial inexistente y aclarar que la Pizarra Colaborativa está implementada en frontend/API/SQL local, pendiente de migración remota y masa crítica ($k \ge 3$). |
| **C-04** | **Cifras de mercado y testeo empírico** | Usa `75,0 %` UPA `< 20 ha` (INE), `N = 0` entrevistas económicas; incluye `CAPEX legal CLP 450k` en Hoja 3 pero **no lo carga en Mes 0** (`CLP 275k`). | Adopta `75,0 %`, `69,31 %` y `7,66 %` verificados, declara `N = 0` entrevistas WTP y documenta ausencia de actas firmadas de I+E III. | `Evaluacion3` Slide 4 presenta la ficha de testeo (`4` agricultores + `3` comercios) como validación en terreno; `Entregable 1/2` citan `81,5 %` y `150–300 %`. | **Contradicción de evidencia:** no mezclar en la defensa cifras sin respaldo primario (`81,5 %`, `150–300 %`) ni presentar un plan de testeo sin actas como validación estadística de WTP. |
| **C-05** | **Nómina fija y costos omitidos en Excel** | Hoja 5/6 impone nómina fija (`CLP 320k -> 960k -> 1.800k/m`) desde Mes 1 sin vincularla a volumen, y omite `IDPC 12,5 %` y presupuesto legal mensual. | Documenta estas omisiones en Cap. 7.2 y Anexo C `V-05`, pero el Excel base no fue recalculado con nómina escalonada. | `Evaluacion3` Slide 7 describe "bajo costo de infraestructura cloud" sin reflejar los `CLP 36,96M` de nómina ni `CLP 28,38M` de CAC del Excel. | **Contradicción de escala de costos:** la defensa debe mostrar explícitamente la diferencia entre costo técnico cloud (`CLP 128k/m` Año 1) y costo total con nómina y CAC, justificando por qué la nómina debe activarse por hitos de GMV (Palanca 4). |
| **C-06** | **Vigencia de recomendación previa en `PLAN_CIERRE_5_DIAS.md`** | Hoja 4 calcula Modelo C asumiendo `100 %` conversión pagada. | Anexo C `V-05` dejaba abiertas dos opciones (`Modelo C` vs. `Híbrido D recalibrado`). | `Evaluacion3` Slide 7 se alinea a **comisión transaccional**. | **Nota de control documental:** Con la decisión estratégica definitiva adoptada aquí (marketplace 100 % por comisiones), la recomendación previa de usar Modelo C como fase inicial en `docs/PLAN_CIERRE_5_DIAS.md` queda **reemplazada en la estrategia comercial de defensa** por el **Modelo Transaccional Recalibrado (`3,5 %–4,0 %` + Pass-Through Fintoc Split)** documentado en la Sección 4.3 de este informe. |

---

## 9. SÍNTESIS EJECUTIVA PARA LA DEFENSA ORAL

1. **Qué descartamos con evidencia:** La comisión pura del **1 %** es matemáticamente inviable en Chile (`CM = -CLP 804/orden` con Fintoc; pérdida `-CLP 78,96M` en 36M), y recaudar fondos en cuenta única (Khipu fijo) contradice el principio *no-custody*.
2. **Por qué NO cambiamos el negocio a SaaS:** AgroMatch es un marketplace transaccional de entrada gratuita; el déficit en `3 %–4 %` bajo los parámetros sin calibrar del Excel se explica por absorción del PSP (`-CLP 17,48M`), nómina fija prematura (`CLP 36,96M`), CAC sin canal gremial (`CLP 28,38M`) y ticket bajo (`CLP 160k`).
3. **Configuración transaccional sostenible recomendada para lanzamiento:** **Registro gratuito + comisión de `3,5 %` a `4,0 %` sobre subtotal neto + Pass-Through transparente de Fintoc Split (`1,0 % + IVA` al comprador o 50/50)**, operando con nómina escalonada a hitos, foco en ticket consolidado (`CLP 200k`), captación gremial (`CAC -35 %`) y conciliación automatizada por webhooks -> **`EBIT 36M = +CLP 17,68M` a `+CLP 27,64M`**, **`BE = Mes 7` operacional / `Mes 11–12` acumulado**, **`Valle de caja <= CLP 1,27M`** y **`LTV/CAC = 7,78x–8,93x`**. *(Como puente transitorio antes de activar Fintoc Split, solo es admisible facturación directa de comisión sin tocar dinero de cosechas, asumiendo riesgo acotado de cobranza).*
4. **Expansión futura opcional (fuera del modelo base):** Membresía empresarial estilo *Uber One* (`CLP 24.990/mes`, `-1,5 pp` con tope mensual de `CLP 1,6M` GMV bonificado) únicamente en etapa madura para fidelizar compradores intensivos sin canibalizar margen.
