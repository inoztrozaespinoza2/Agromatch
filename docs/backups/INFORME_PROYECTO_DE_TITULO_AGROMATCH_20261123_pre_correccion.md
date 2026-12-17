# INFORME DE PROYECTO DE TÍTULO

## AGROMATCH: DISEÑO, ARQUITECTURA, VALIDACIÓN TÉCNICO-ECONÓMICA Y PROTOTIPO FUNCIONAL DE UNA PLATAFORMA AGRITECH B2B CON PIZARRA COLABORATIVA DE PRECIOS ANONIMIZADOS PARA LA REGIÓN DE ÑUBLE

---

| Campo Institucional | Detalle |
|---|---|
| **Institución** | Instituto Profesional INACAP — Sede Chillán *(según antecedentes en `AgroMatch_Evaluacion3_INACAP.pptx`)* |
| **Carrera** | Ingeniería en Informática |
| **Título del Proyecto** | AgroMatch — Plataforma Web AgriTech B2B de Comercialización Agrícola Directa e Inteligencia Colaborativa de Precios en la Región de Ñuble |
| **Autor** | Maximiliano Inostroza Daza |
| **Docentes de Referencia en Antecedentes Previos** | Alan Cartes (Proyecto de Integración); Pablo Iván Rodríguez Elgueta (Innovación y Emprendimiento III) — *completar nombre del profesor guía de Proyecto de Título* |
| **Fecha de Corte Técnico-Documental** | 23 de noviembre de 2026 *(fuentes macroeconómicas y tarifarias auditadas al 14 de noviembre de 2026)* |
| **Repositorio Base Auditado** | `agromatch` (rama `hardening/sync-market`, versión `0.1.0`) |
| **Estado del Documento** | Borrador Académico Integral para Revisión y Complementación Previa a Defensa |

---

## RESUMEN EJECUTIVO

El presente informe documenta integralmente la formulación, el diagnóstico territorial, el estudio de factibilidad técnica, económica e implementativa, el diseño arquitectónico, el modelamiento de procesos y datos, los mecanismos de aseguramiento de calidad, la gestión de servicios TI y la planificación del proyecto informático **AgroMatch**, concebido para la Región de Ñuble, Chile. AgroMatch aborda dos fricciones estructurales documentadas en la cadena de comercialización hortofrutícola regional: la elevada intermediación y fuga de oferta hacia mercados extrarregionales —evidenciada en los microdatos oficiales de la Oficina de Estudios y Políticas Agrarias (ODEPA, 2025), donde el 69,31 % del valor de origen Ñuble monitoreado se transa en Santiago y solo el 7,66 % del volumen del Terminal Hortofrutícola Agro Chillán declara origen local— y la asimetría informacional de precios en operaciones directas entre agricultores y compradores comerciales locales (sector HORECA y comercio minorista de productos frescos).

El desarrollo del proyecto transitó por una evolución arquitectónica y comercial verificable a partir de auditorías técnicas y económicas adversariales. En su formulación inicial (Proyecto de Integración), la plataforma dependía de la API pública de ODEPA como fuente principal de precios y planteaba un modelo de monetización basado en una comisión pura del 1 % más un mecanismo de custodia directa (*Escrow*). El contraste empírico y técnico demostró tres correcciones fundamentales: primero, la necesidad de sustituir la dependencia de ODEPA por una **Pizarra Colaborativa de Precios Reales** basada en transacciones completadas con anonimización irreversible, umbral estricto de $k$-anonimato por productor independiente ($k \ge 3$ productores y $\ge 2$ compradores) y redondeo a múltiplos de CLP 10 en alineación preventiva con la Ley N.° 21.719, relegando a ODEPA a una referencia secundaria opcional; segundo, la **inviabilidad económica comprobada de la comisión pura del 1 %** en Chile (relación LTV/CAC de 0,41x y pérdida acumulada a 36 meses entre CLP 28,50 millones y CLP 80,78 millones); y tercero, la necesidad de evitar la custodia directa de dinero en cuentas propias, evaluando un rediseño hacia un **Modelo Híbrido D** (comisión transaccional + suscripción SaaS + servicios) condicionado aún a la resolución del costo de pasarelas *Split Payments* y a la validación empírica en terreno ($N = 0$ entrevistas económicas ejecutadas a la fecha de corte).

Desde el punto de vista del software efectivamente construido, el repositorio de AgroMatch implementa un Producto Mínimo Viable (MVP) sobre Next.js 16.3.0, React 19.2.8, TypeScript 5, TailwindCSS v4, Supabase (PostgreSQL, Auth, Realtime y Storage), Leaflet 1.9.4 y Recharts 3.10.1, respaldado por 49 pruebas unitarias y de integración automatizadas aprobadas en Vitest 4.1.12. Con estricto rigor académico, este documento separa de forma explícita las funcionalidades **implementadas** (autenticación por rol, gestión de perfil con derecho al olvido, catálogo georreferenciado, radar cartográfico, órdenes de compra, chat en tiempo real, endpoint ETL protegido para ODEPA y lógica/API de Pizarra Colaborativa), las **parcialmente implementadas** (migración SQL de privacidad colaborativa pendiente de aplicación remota y modal de acuerdo Escrow que solo persiste registros en estado `pending` sin pasarela financiera real) y las **solo diseñadas o propuestas** (motor geodésico de matching en PostgreSQL, máquina de estados Escrow vía RPC, pasarela de pagos Split, facturación electrónica DTE 43 y planes SaaS).

---

## ÍNDICE DEFINITIVO Y MATRIZ PRELIMINAR DE COBERTURA DE LOS 17 INDICADORES

La Tabla 0.1 establece la estructura definitiva del informe y su correspondencia explícita con los 17 indicadores obligatorios de la rúbrica oficial de defensa.

**Tabla 0.1.** *Índice definitivo del informe y cobertura de los 17 indicadores de la rúbrica oficial.*

| Capítulo | Título del Capítulo | Indicadores de Rúbrica Cubiertos | Naturaleza de la Evidencia Principal |
|---|---|---|---|
| **Cap. 1** | Introducción | Contexto transversal | Síntesis de alcance, evolución y estado real |
| **Cap. 2** | Contextualización y Antecedentes del Proyecto | Contexto transversal | Datos oficiales INE 2024, BCN/SII 2024, ODEPA-CIREN 2024, ODEPA CKAN 2025–2026, PESTAL |
| **Cap. 3** | Planteamiento y Fundamentación del Problema | Contexto transversal | Microdatos ODEPA, brechas documentales y evidencia de auditoría |
| **Cap. 4** | Justificación del Proyecto | Contexto transversal | Argumentación económica, tecnológica, territorial y normativa |
| **Cap. 5** | Objetivos Generales y Específicos | Base para **2.1.6.17** | Formulación coherente y alcance verificado |
| **Cap. 6** | Marco Teórico y Estado del Arte | Base para **2.1.1.1** y **2.1.4.12** | Benchmarking de 5 referentes, fundamentos de arquitectura, privacidad y pagos |
| **Cap. 7** | Estudio de Factibilidad Técnica, Económica e Implementativa | **2.1.1.1** *(dimensión de factibilidad)* | Modelo financiero 36M, pruebas de pasarelas, auditoría adversarial y marco legal |
| **Cap. 8** | Selección y Justificación de Tecnologías y Metodologías | **2.1.1.1**, **2.1.1.2** | Matrices cualitativas/cuantitativas ponderadas e inventario real TI/hardware |
| **Cap. 9** | Requerimientos Funcionales y No Funcionales | Base para **2.1.2.3**, **2.1.2.4**, **2.1.4.11** | Catálogo RF/RNF e historias de usuario con estado real de implementación |
| **Cap. 10** | Modelamiento de Procesos de Negocio (BPMN) | **2.1.2.3** | 4 procesos principales con subprocesos y especificaciones de Figuras 10.1–10.4 |
| **Cap. 11** | Diseño y Arquitectura de la Solución | **2.1.2.4**, **2.1.2.6**, **2.1.2.7**, **2.1.2.8** | Especificaciones UML, topología, infraestructura y arquitectura (Figuras 11.1–11.5) |
| **Cap. 12** | Modelo de Datos y Diccionario de Datos | **2.1.2.5** | Especificación MER (Figura 12.1), diccionario de tablas, RLS, RPC y triggers |
| **Cap. 13** | Indicadores de Desempeño (KPI SMART) y Niveles de Servicio (SLA) | **2.1.3.9**, **2.1.3.10** | 10 KPI SMART (9 campos) y 6 SLA (7 campos), diferenciando meta vs. medido |
| **Cap. 14** | Plan de Pruebas y Aseguramiento de Calidad | **2.1.4.11** | 18 casos estructurados (8 campos): 49 tests Vitest ejecutados + casos diseñados |
| **Cap. 15** | Normas y Estándares Aplicables | **2.1.4.12** | ISO/IEC 25010, ISO/IEC 27001, OWASP, WCAG 2.1, BPMN, UML, ITIL 4 y leyes chilenas |
| **Cap. 16** | Gestión de Servicios TI, Disponibilidad y Continuidad Operacional | **2.1.5.13**, **2.1.5.14** | Arquitectura de disponibilidad, BIA, RTO/RPO, DRP proactivo/reactivo y Figura 16.1 |
| **Cap. 17** | Gestión de Cambios, Configuración, Entregables e Incidentes | **2.1.5.15** | Flujo Git real, migraciones declarativas, RFC, rollback e incidentes SEV-1 a SEV-4 |
| **Cap. 18** | Planificación, Cronograma y Justificación Metodológica | **2.1.6.16**, **2.1.6.17** | Sprints ejecutados y proyectados, especificación Carta Gantt (Figura 18.1) y justificación |
| **Cap. 19** | Resultados, Conclusiones y Trabajo Futuro | Cierre integrador | Balance técnico-económico, conclusiones por objetivo y hoja de ruta pre-producción |
| **Cap. 20** | Bibliografía | Transversal (APA 7) | Referencias consolidadas y verificadas bajo normas APA 7.ª edición |
| **Cap. 21** | Anexos (A, B, C y D) | Trazabilidad total **2.1.1.1–2.1.6.17** | Matriz de trazabilidad, listado de diagramas, vacíos/contradicciones y revisión de coherencia |

---

## CAPÍTULO 1. INTRODUCCIÓN

La transformación digital del sector agroalimentario en regiones eminentemente rurales plantea desafíos que exceden el mero desarrollo de una interfaz de comercio electrónico. En territorios como la Región de Ñuble, donde coexisten una alta proporción de agricultura familiar campesina, estacionalidad pronunciada de la oferta, limitaciones intermitentes de conectividad móvil rural y cadenas de comercialización fuertemente intermediadas, la ingeniería informática debe articular simultáneamente decisiones de arquitectura de software, protección de datos personales, usabilidad en terreno, seguridad transaccional y sostenibilidad económico-financiera.

El proyecto **AgroMatch** surge en este contexto como una iniciativa tecnológica de comercio electrónico negocio a negocio (B2B) orientada a vincular directamente a productores agrícolas de la Región de Ñuble con compradores comerciales locales —principalmente restaurantes, hoteles, casinos (sector HORECA), verdulerías y minimarkets con rotación de productos frescos—, incorporando herramientas de georreferenciación, comunicación directa en tiempo real e inteligencia de precios locales.

A lo largo de su ciclo académico y técnico, la solución experimentó una maduración progresiva documentada en múltiples hitos: la formulación arquitectónica inicial en la asignatura *Proyecto de Integración* (Entregables 1 y 2), la validación de propuestas y análisis estratégico del entorno en *Innovación y Emprendimiento III* (Evaluaciones 2 y 3), la auditoría técnica adversarial de Fase B sobre privacidad y transaccionalidad, la implementación de la Pizarra de Precios Colaborativa en la rama `hardening/sync-market`, el estudio independiente de viabilidad económica a 36 meses y una auditoría adversarial independiente de dicho modelo económico.

En consecuencia, el presente informe de Proyecto de Título no oculta las tensiones, ajustes ni brechas detectadas durante dicha evolución. Por el contrario, adopta un enfoque de transparencia ingenieril: documenta con precisión qué componentes existen y han sido probados en el código fuente, qué componentes se encuentran parcialmente construidos o pendientes de despliegue en infraestructura remota, qué decisiones de negocio originales resultaron inviables tras el modelamiento cuantitativo y qué validaciones empíricas y legales siguen siendo condición obligatoria antes de cualquier operación comercial real. De esta manera, el documento responde de forma integral, verificable y defendible a los 17 indicadores de la rúbrica oficial de titulación.

---

## CAPÍTULO 2. CONTEXTUALIZACIÓN Y ANTECEDENTES DEL PROYECTO

### 2.1 Caracterización Territorial, Demográfica y Agroproductiva de la Región de Ñuble

La Región de Ñuble, conformada por 21 comunas distribuidas en las provincias de Diguillín, Punilla e Itata, constituye un territorio de marcada vocación silvoagropecuaria. Para dimensionar rigurosamente el entorno en que se inserta AgroMatch, la Tabla 2.1 consolida únicamente indicadores verificados en fuentes estadísticas públicas oficiales.

**Tabla 2.1.** *Indicadores demográficos, empresariales y agroproductivos oficiales de la Región de Ñuble.*

| Dimensión | Indicador Oficial | Magnitud Regional (Ñuble) | Magnitud en Chillán / Detalle | Clasificación | Fuente Oficial |
|---|---|---|---|---|---|
| **Demografía** | Población total (Censo 2024) | 512.289 habitantes (234.845 viviendas) | Chillán: 190.382 hab. (37,2 %); Chillán + Chillán Viejo: 223.070 hab. (43,5 %) | Dato oficial | INE (2025) |
| **Economía Sectorial** | PIB silvoagropecuario regional | ~CLP 387.000 millones (~11 % del PIB regional) | Incluye rubros forestales, vitivinícolas, agroindustriales y frescos | Dato oficial | ODEPA (2026a) |
| **Tejido Empresarial** | Empresas registradas en SII (AT 2024) | 40.386 empresas totales (8.341 sin ventas/info = 20,65 %) | Chillán: 15.978 empresas | Dato oficial | BCN / SII (2026) |
| **Oferta Formal** | Empresas Sector A (Agricultura, Silvicultura y Pesca) | 7.093 empresas (38.425 trabajadores dependientes) | Chillán: 938 empresas (13,2 %) | Dato oficial | BCN / SII (2026) |
| **Demanda HORECA** | Empresas Sector I (Alojamiento y Comidas) | 2.838 empresas (6.097 trabajadores; 2,15 trab./emp.) | Chillán: 1.122 empresas (39,5 %) | Dato oficial | BCN / SII (2026) |
| **Comercio General** | Empresas Sector G (Comercio total) | 12.695 empresas (2,685 % del total nacional de 472.798) | Chillán: 5.522 empresas | Dato oficial | BCN / SII (2026) |
| **Estructura Predial** | Unidades Productivas Agropecuarias (UPA) | 12.171 UPA (+ 4.032 UAC autoconsumo; 807.993 ha) | 9.132 UPA < 20 ha (75,0 %); 7.187 UPA < 10 ha; 2.709 UPA hortalizas (4.743 ha) | Dato oficial | INE / ODEPA (2022–2023) |
| **Fruticultura** | Huertos frutales comerciales ($\ge$ 0,5 ha) | 1.049 huertos; 20.619,77 ha; 115.792 ton informadas | Destino: 50,85 % exportación; 40,83 % agroindustria; **8,32 % mercado interno fresco** (~9.637 ton) | Dato oficial | ODEPA–CIREN (2024) |
| **Comercio Mayorista Local** | Terminal Hortofrutícola Agro Chillán (2025) | CLP 18.191.001.185 c/IVA (13.113 registros; 63 productos) | Solo **7,66 %** (CLP 1.393,76 millones) declara origen Ñuble/Diguillín; swing estacional 2,374x | Dato oficial | ODEPA CKAN (2025) |
| **Flujo de Oferta Regional** | Producción origen Ñuble en mercados ODEPA (2025) | CLP 7.651.349.978 c/IVA (3.711 registros) | 69,31 % hacia Santiago (Lo Valledor + Vega Central); 18,22 % Agro Chillán; 81,67 % zanahoria | Dato oficial | ODEPA CKAN (2025) |

El análisis de estas cifras oficiales permite descartar visiones simplificadas del mercado agrícola regional. Aunque Ñuble posee una extensa superficie productiva y una fuerte presencia de pequeña agricultura (75,0 % de las UPA tienen menos de 20 hectáreas), la gran mayoría de la fruticultura comercial (91,68 %) se destina a exportación o agroindustria y no al consumo fresco local. Paralelamente, la oferta hortícola trazada por ODEPA con origen Ñuble se concentra mayoritariamente en pocos rubros de volumen (especialmente zanahoria, con CLP 6.249,2 millones en 2025) y se despacha en casi un 70 % hacia la Región Metropolitana, mientras que el principal mercado mayorista local (Agro Chillán) abastece más del 92 % de su valor transado con mercadería proveniente de otras regiones o importaciones (O'Higgins 30,36 %, Maule 16,86 %, Curicó 8,16 %, Ecuador 8,10 %, Arica 7,34 %).

Adicionalmente, el marco de políticas públicas nacionales reconoce las brechas estructurales de los territorios rurales. La Política Nacional de Desarrollo Rural (PNDR), aprobada mediante Decreto Supremo N.° 19 de 2020 del Ministerio del Interior y Seguridad Pública, establece lineamientos de diversificación productiva, encadenamiento comercial y reducción de brechas digitales en el mundo rural (Ministerio del Interior y Seguridad Pública, 2020). En la misma línea, los estudios de ODEPA sobre estrategias para reducir las pérdidas de alimentos a nivel predial en la Agricultura Familiar Campesina y sobre planes de comercialización patrimonial en el Valle del Itata evidencian que la desconexión entre predio y canales comerciales directos agrava tanto la pérdida postcosecha como la captura de valor fuera del territorio (ODEPA, s.f.-a; ODEPA, s.f.-b).

### 2.2 Evolución Histórica y Antecedentes Documentales de AgroMatch

El proyecto AgroMatch no se formuló en un único momento, sino a través de cuatro etapas sucesivas cuya trazabilidad es indispensable para comprender las decisiones técnicas actuales y resolver contradicciones entre entregables previos:

1. **Etapa 1 — Formulación e Integración Inicial (`Entregable 1` y `Entregable 2`, Proyecto de Integración):** Definió el problema de intermediación en Ñuble, levantó las historias de usuario iniciales (`HU01`–`HU05`), diseñó los primeros modelos BPMN/Casos de Uso/MER y justificó el stack Next.js + Supabase + Vercel. En esa fase, el panel de precios dependía primariamente de la API abierta de ODEPA (`/api/sync-market`) y el modelo de negocio contemplaba un MVP gratuito con futura comisión transaccional.
2. **Etapa 2 — Ideación, Validación Conceptual y Entorno (`Evaluacion2` y `Evaluacion3_INACAP`, Innovación y Emprendimiento III):** Incorporó el análisis comparativo de cinco referentes AgriTech/alimentarios (Frubana, Tamed Smart Foods, Smattcom, GoodMeal y Mercados Campesinos INDAP), redefinió el desafío hacia una plataforma privada *Mobile-First* sin dependencia de convenios municipales ni de ODEPA, introdujo el concepto de "Kilómetro Cero", elaboró una matriz PESTAL profundizada y diseñó fichas de planificación de testeo y una Matriz de Cualidades, Debilidades y Mejoras (CDM).
3. **Etapa 3 — Rediseño de Fase B y Endurecimiento Técnico (`AUDITORIA_SEGURIDAD_FASE_B`, `DISEÑO_CORREGIDO_FASE_B` y rama `hardening/sync-market`):** Descartó formalmente a ODEPA como fuente principal del panel de precios debido a desfase temporal y baja cobertura local, reemplazándola por una **Pizarra Colaborativa de Precios Reales** protegida con $k$-anonimato por productor independiente ($k \ge 3$ productores, $\ge 2$ compradores, 1 voto estadístico por productor y redondeo a CLP 10) bajo estándares preventivos de la Ley N.° 21.719. Asimismo, endureció el endpoint `/api/sync-market`, añadió cabeceras de seguridad HTTP, validaciones de entrada y 49 pruebas automatizadas en Vitest.
4. **Etapa 4 — Validación Económica Independiente y Auditoría Adversarial (`investigacion-economica/`):** Modeló financieramente el proyecto a 36 meses en 6 escenarios, probó tarifas reales de pasarelas de pago chilenas (al 14 de noviembre de 2026) y sometió los resultados a una segunda auditoría adversarial. Dicha auditoría confirmó la inviabilidad estructural de la comisión pura del 1 %, expuso la fragilidad del Modelo Híbrido D frente al costo real de pasarelas *Split Payments* legales, corrigió imprecisiones sobre la Ley Fintec N.° 21.521 y evidenció que no existen aún entrevistas comerciales ejecutadas ($N = 0$) ni integración de pagos en el código fuente.

### 2.3 Análisis Estratégico del Entorno (Matriz PESTAL Profundizada)

Integrando la matriz PESTAL documentada en los antecedentes del proyecto (`3_1_4_1_matriz_pestal_profundizada.png`) con las verificaciones normativas y económicas realizadas hasta noviembre de 2026, la Tabla 2.2 resume los factores macroambientales que condicionan a AgroMatch.

**Tabla 2.2.** *Síntesis del análisis PESTAL profundizado para AgroMatch en la Región de Ñuble.*

| Dimensión | Factores Clave del Entorno | Oportunidades para AgroMatch | Amenazas y Restricciones Verificadas |
|---|---|---|---|
| **Político** | Operación como plataforma comercial privada B2B sin dependencia de licitaciones ni convenios municipales o de INDAP. | Agilidad comercial para captar directamente productores y comercios privados en Chillán, San Carlos, Coihueco y Bulnes. | Eventuales cambios tributarios, exigencias de patentes comerciales locales o normativas sobre ferias y comercio minorista. |
| **Económico** | Volatilidad estacional pronunciada (2,374x en Agro Chillán) y alzas bruscas de precios (papa +94 % entre 2025 y 2026 YTD en Chillán; ODEPA, 2026b). Estructura digital *asset-light* sin camiones ni bodegas. | Demanda potencial de transparencia de precios locales y abastecimiento directo con ahorro en márgenes de intermediación. | Alta informalidad comercial (20,65 % de empresas SII sin ventas declaradas; 81 % de almacenes registra en papel), preferencia por crédito informal de 15–30 días y riesgo de elusión (*bypass*) fuera de la app. |
| **Social** | Cultura tradicional de trato cara a cara en el agro de Ñuble; brecha de alfabetización digital en agricultores de mayor edad; necesidad de retención de talento joven rural. | Interfaz web *Mobile-First* sin descarga obligatoria desde tiendas y flujo simple de publicación con GPS. | Desconfianza inicial hacia pagos digitales con contrapartes desconocidas y tecnicismo del término inglés *Escrow* (identificado en Matriz CDM). |
| **Tecnológico** | Masificación de smartphones Android y despliegue heterogéneo de redes 3G/4G LTE en zonas rurales de Diguillín, Punilla e Itata. | Stack Serverless/Edge (Next.js + Supabase) con carga diferida de mapas y bajo peso de transferencia inicial. | Inestabilidad puntual de señal móvil en predios apartados, imprecisión ocasional del receptor GPS y peso excesivo de fotografías capturadas por teléfonos modernos. |
| **Ambiental** | Alta perecibilidad de frutas y hortalizas frescas y vulnerabilidad climática/hídrica en la zona centro-sur. | Enfoque *Kilómetro Cero* que prioriza el contacto por proximidad territorial, con potencial de reducir mermas postcosecha y traslados innecesarios sin operar flota propia. | Sobreoferta simultánea en cosechas de temporada que supera la capacidad local de absorción y escasez severa de oferta local en invierno (valle en agosto). |
| **Legal** | Marco chileno de protección de datos (Ley N.° 21.719), medios de pago con provisión de fondos (Ley N.° 20.950 / CNF Cap. III.J), tributación SII (DTE 43, ProPyme 14 D N.° 3) y protección al consumidor (Ley N.° 19.496). | Diferenciación por privacidad desde el diseño ($k \ge 3$ productores independientes y eliminación autónoma de cuenta). | Riesgo regulatorio y tributario severo si se recaudan fondos de terceros en cuenta propia sin mandato ni PSP autorizado; riesgo legal de declarar "custodia Escrow" en la interfaz sin pasarela real. |

---

## CAPÍTULO 3. PLANTEAMIENTO Y FUNDAMENTACIÓN DEL PROBLEMA

### 3.1 Definición del Problema Central

La comercialización de productos hortofrutícolas frescos producidos en la Región de Ñuble presenta una **desconexión estructural entre la oferta predial regional y la demanda comercial local (HORECA y minoristas frescos)**, agravada por tres fallas interrelacionadas:

1. **Intermediación concentrada y desvío extrarregional de la oferta:** Según los microdatos oficiales de ODEPA (2025), el 69,31 % del valor de los productos hortofrutícolas con origen Ñuble trazados en mercados mayoristas nacionales se comercializa en Santiago (Lo Valledor y Vega Central), mientras que solo el 18,22 % se transa en Agro Chillán. Simultáneamente, el 92,34 % del volumen valorizado en Agro Chillán proviene de fuera de Ñuble. Esta dinámica obliga a muchos agricultores locales a depender de acopiadores o comisionistas y somete a los comercios de Chillán a sobrecostos de flete y reexpedición.
2. **Asimetría e insuficiencia de información local de precios:** Aunque ODEPA publica boletines oficiales gratuitos, su cobertura en Ñuble presenta limitaciones operativas verificadas durante el desarrollo del proyecto: latencia en la publicación respecto de la negociación diaria en terreno, cobertura acotada de productos/calibres locales (donde la zanahoria concentra el 81,67 % del valor origen Ñuble trazado en 2025) y ausencia de diferenciación comunal entre precios publicados, negociados y efectivamente cerrados. Frente a oscilaciones reales como el incremento del 94 % en el precio promedio del saco de papa de 25 kg en Agro Chillán entre 2025 (CLP 5.488) y 2026 YTD (CLP 10.625; ODEPA, 2026b), productores y compradores locales negocian sin referencias granulares confiables.
3. **Desconfianza transaccional y barreras de adopción digital en el entorno rural:** La vinculación directa entre un agricultor rural y un restaurante o verdulería sin relación comercial previa enfrenta dos barreras críticas: la desconfianza respecto del cumplimiento del pago y de la entrega conforme de mercadería perecible, y el rechazo hacia aplicaciones pesadas o complejas en teléfonos de gama media/baja bajo conectividad 3G/4G intermitente.

### 3.2 Delimitación Rigurosa de la Evidencia y Discrepancias Detectadas

En estricto cumplimiento de las reglas de integridad científica, se deja constancia explícita de dos precisiones documentales sobre cifras citadas en etapas previas del proyecto:

- **Brecha de márgenes de intermediación ("150 % a 300 %") y proporción de pequeña agricultura ("81,5 %"):** En los Entregables 1 y 2 de *Proyecto de Integración* se citó un informe de INIA Quilamapu (2021) y el VIII Censo Agropecuario para atribuir un 81,5 % de pequeña agricultura en Ñuble y brechas de precio predio-terminal de 150 % a 300 %. Al contrastar con las fuentes oficiales directamente verificables en noviembre de 2026, el VIII Censo Agropecuario del INE reporta que el **75,0 % de las UPA de Ñuble** (9.132 de 12.171) posee menos de 20 hectáreas (`Dato oficial`), mientras que el porcentaje exacto de "81,5 %" y el rango "150 %–300 %" **no pudieron ser corroborados en un documento primario accesible** en el repositorio ni en línea; por tanto, no se presentan en este informe como estadísticas oficiales comprobadas, sino como antecedentes heredados de los informes previos pendientes de verificación documental.
- **Evidencia empírica de campo en Ñuble:** Si bien en `AgroMatch_Evaluacion3_INACAP.pptx` y las fichas `3_1_2_3_ficha_testeo_inicial.png` y `3_1_3_4_ficha_testeo_iteracion.png` se diseñó un protocolo de testeo con 4 agricultores y 3 comercios locales (junto con una Matriz CDM de cualidades, debilidades y mejoras), no existen actas firmadas, grabaciones ni tabulaciones estadísticas primarias incorporadas al repositorio, y la auditoría económica confirmó $N = 0$ entrevistas comerciales cuantitativas para validar disposición a pagar (WTP). En consecuencia, el problema de estructura de mercado está respaldado por **datos oficiales secundarios (INE, SII/BCN, ODEPA)**, mientras que las tasas de adopción, retención y disposición a pagar constituyen **hipótesis pendientes de validación empírica**.

---

## CAPÍTULO 4. JUSTIFICACIÓN DEL PROYECTO

El desarrollo de AgroMatch se justifica desde cinco perspectivas complementarias:

1. **Justificación Tecnológica e Ingenieril:** Resolver la vinculación comercial agrícola en un territorio con conectividad heterogénea exige una arquitectura web *Mobile-First* ligera basada en renderizado en servidor (SSR), carga diferida de cartografía digital (Leaflet/OpenStreetMap sin costos de licenciamiento por mapa), aislamiento de datos mediante *Row Level Security* (RLS) a nivel de motor PostgreSQL y mecanismos criptográficos de disociación y agregación estadística ($k$-anonimato) que impidan la reidentificación de actores comerciales individuales. El problema posee complejidad ingenieril real que supera el alcance de un sitio informativo o un catálogo estático.
2. **Justificación Económica y Estratégica (Enfoque *Asset-Light*):** El cierre definitivo de referentes regionales con logística pesada e inventario propio —como el caso de Frubana en agosto de 2025 tras levantar más de USD 270 millones (Forbes Colombia, 2025)— demuestra que intentar intermediar físicamente camiones, bodegas y merma agrícola en mercados de márgenes estrechos destruye capital. AgroMatch se justifica económicamente únicamente bajo una arquitectura puramente digital (*asset-light*) de bajo costo fijo en la nube, y mediante la sustitución del modelo inviable de comisión pura del 1 % por un esquema híbrido verificable antes de escalar gasto operacional.
3. **Justificación Territorial y Ambiental (*Kilómetro Cero*):** Facilitar que la oferta hortofrutícola de comunas productoras de Ñuble (como San Carlos, Coihueco, Bulnes, Quillón, Coelemu y San Nicolás) se encuentre digitalmente con compradores de Chillán y comunas aledañas aporta una herramienta concreta para acortar circuitos de comercialización y contribuir a la reducción de pérdidas postcosecha a nivel predial, en sintonía con los objetivos de la PNDR y los estudios de ODEPA sobre pérdidas de alimentos. *(Se aclara que el ahorro efectivo de kilómetros y toneladas de merma no ha sido medido aún en producción y se define como KPI proyectado en el Capítulo 13).*
4. **Justificación Normativa y de Privacidad desde el Diseño:** Con la entrada en vigencia del nuevo régimen chileno de protección de datos personales establecido por la Ley N.° 21.719 (fecha legal original 1 de diciembre de 2026; proyecto de prórroga al 15 de octubre de 2027 en tramitación legislativa según Boletín N.° 18.623-07), las plataformas B2B que construyen inteligencia de precios deben incorporar privacidad por diseño (*Privacy by Design*). AgroMatch demuestra cómo articular consentimiento explícito no bloqueante, derecho de eliminación autónoma de cuenta y agregación con $k$-anonimato por productor independiente.
5. **Justificación Académica:** El proyecto integra de forma coherente las competencias nucleares de la carrera de Ingeniería en Informática: levantamiento de requerimientos, modelamiento BPMN y UML, diseño relacional y seguridad en PostgreSQL, arquitectura cloud/serverless, aseguramiento de calidad automatizado, análisis financiero de proyectos TI y gestión de servicios bajo marcos internacionales (ISO/IEC 25010, ISO/IEC 27001, OWASP e ITIL 4).

---

## CAPÍTULO 5. OBJETIVOS GENERALES Y ESPECÍFICOS

Para mantener coherencia con la evolución técnica y económica auditada, se formulan objetivos alineados al estado real del sistema y al alcance del Proyecto de Título, diferenciando explícitamente los logros del prototipo MVP actual de las especificaciones diseñadas para fases posteriores.

### 5.1 Objetivo General

Diseñar, modelar, evaluar técnico-económicamente y construir el prototipo funcional de **AgroMatch**, una plataforma web AgriTech B2B *Mobile-First* sustentada en Next.js y Supabase (PostgreSQL), orientada a conectar directamente a productores agrícolas y compradores comerciales de la Región de Ñuble mediante catálogo georreferenciado, mensajería en tiempo real y una Pizarra Colaborativa de Precios anonimizados bajo estándares de privacidad de la Ley N.° 21.719, conservando los datos de ODEPA como referencia secundaria opcional.

### 5.2 Objetivos Específicos

1. **OE1 — Diagnóstico y Factibilidad Integral:** Fundamentar la problemática comercial del agro de Ñuble mediante fuentes estadísticas oficiales (INE, BCN/SII y ODEPA) y evaluar rigurosamente la factibilidad técnica, económica, operativa y legal del proyecto, contrastando modelos de monetización, pasarelas de pago chilenas y escenarios de estrés financiero a 36 meses.
2. **OE2 — Selección Tecnológica y Modelamiento de la Solución:** Seleccionar de forma objetiva las metodologías, lenguajes, herramientas, hardware y proveedores TI mediante análisis multicriterio, y formalizar la solución mediante modelos BPMN, diagramas UML (casos de uso y componentes), modelo relacional de datos, topología de comunicaciones, diseño de infraestructura y arquitectura general.
3. **OE3 — Implementación del Prototipo Funcional MVP con Seguridad y Privacidad:** Construir un prototipo web responsivo funcional que integre autenticación por roles, gestión autónoma de perfil y borrado de cuenta, publicación de cosechas con geolocalización GPS, radar cartográfico en Leaflet, registro de órdenes de demanda, chat B2B en tiempo real, sincronización protegida con ODEPA y la arquitectura de Pizarra Colaborativa de Precios con $k$-anonimato ($k \ge 3$ productores independientes).
4. **OE4 — Aseguramiento de Calidad, Gobernanza TI y Planificación:** Establecer indicadores KPI bajo metodología SMART, acuerdos de nivel de servicio (SLA), un plan de pruebas verificable con evidencia de pruebas automatizadas en Vitest, normas y estándares aplicables, procedimientos de disponibilidad, continuidad operacional, gestión de cambios e incidentes, y una planificación adaptativa justificada respecto de los objetivos del proyecto.

### 5.3 Delimitación del Alcance (Implementado vs. Fuera de Alcance del MVP Actual)

- **Dentro del alcance del prototipo MVP actual:** Aplicación web responsiva desplegable en Vercel, autenticación y perfiles (`productor`, `cliente`, `admin`), CRUD de cosechas con imágenes y GPS, mapa interactivo de Ñuble, CRUD de órdenes de compra, emparejamiento básico por producto y precio en cliente, mensajería en tiempo real, registro inicial de acuerdos comerciales (`pending`), Pizarra Colaborativa implementada en frontend/API/lógica pura con migración SQL lista localmente, panel secundario de ODEPA con endpoint cron endurecido y 49 pruebas automatizadas ejecutadas.
- **Fuera del alcance operativo actual (diseñado o proyectado para post-titulación):** Procesamiento real de dinero y dispersión *Split Payments* vía PSP autorizado, custodia financiera directa, emisión automatizada de Documentos Tributarios Electrónicos (`DTE 43` o facturas), ejecución de la migración remota de Fase B en producción sin autorización operacional, logística física de transporte/acopio, y validación comercial de campo con muestra estadística ($N \ge 30$).

---

## CAPÍTULO 6. MARCO TEÓRICO Y ESTADO DEL ARTE

### 6.1 Plataformas AgriTech B2B y Benchmarking de Referentes

El ecosistema AgriTech latinoamericano y chileno exhibe modelos diversos con resultados marcadamente distintos según su intensidad en activos físicos (*asset-heavy* vs. *asset-light*). A partir del levantamiento comparativo documentado en `AgroMatch_Evaluacion2.pptx` y verificado con antecedentes recientes (`Forbes Colombia`, 2025), la Tabla 6.1 contrasta cinco referentes relevantes.

**Tabla 6.1.** *Análisis comparativo del estado del arte (5 referentes frente a AgroMatch).*

| Referente | Modelo de Intermediación | Transparencia de Precios | Uso de Geolocalización | Enfoque de Sostenibilidad | Estructura de Costos y Lección para AgroMatch |
|---|---|---|---|---|---|
| **Frubana** *(Colombia / LatAm; 2018–2025)* | Intermediario B2B centralizado: compraba al agro, almacenaba en bodegas y revendía a restaurantes. | Precios definidos unilateralmente por la plataforma. | Ruteo logístico interno; sin radar visible para usuarios. | Secundario; priorizó crecimiento acelerado. | **Modelo pesado (flota y bodegas):** cerró definitivamente en agosto de 2025 tras levantar >USD 270 millones (Forbes Colombia, 2025). Valida el enfoque *asset-light* de AgroMatch. |
| **Tamed Smart Foods** *(Chile)* | Conexión B2B directa productor–verdulería. | Precios visibles dentro de la aplicación B2B. | Limitada; sin radar geoespacial interactivo abierto. | Alto: reducción de huella de carbono y desperdicio alimentario. | **Costo medio (logística tercerizada):** confirma interés del segmento verdulería en Chile, pero alerta sobre el costo de última milla. |
| **Smattcom** *(México / LatAm)* | Marketplace agropecuario transaccional ligero sin inventario propio. | Precios publicados por oferentes y referencias de mercado. | Básica (zona de origen/despacho). | Secundario frente a comercio seguro. | **Modelo ligero digital:** demuestra viabilidad conceptual de marketplaces sin flota, apoyados en monetización diversificada y pago protegido con socios financieros. |
| **GoodMeal** *(Chile)* | Conexión directa para venta de excedentes/mermas alimentarias con retiro en local. | Precios con descuento visibles en catálogo. | Radar de proximidad como eje central del servicio. | Eje central: combate al desperdicio de alimentos. | **Modelo ligero con retiro por el comprador:** confirma que el usuario adopta el radar de proximidad cuando el modelo no asume transporte propio. |
| **Mercados Campesinos INDAP** *(Chile)* | Venta directa presencial en puntos fijos apoyados estatalmente. | Negociación cara a cara sin trazabilidad histórica digital. | Sin geolocalización digital ni emparejamiento algorítmico. | Alto apoyo social a la Agricultura Familiar Campesina. | **Subsidiado estatalmente:** baja escalabilidad digital y dependencia institucional; AgroMatch busca autonomía comercial privada. |
| **AgroMatch** *(Propuesta en Ñuble)* | Marketplace B2B directo productor–comercio sin inventario ni flota propia. | Pizarra Colaborativa anonimizada ($k \ge 3$) + referencia secundaria ODEPA. | Radar Leaflet interactivo en Ñuble + captura GPS predial. | Enfoque *Kilómetro Cero* (proximidad territorial para acelerar venta fresca). | **Modelo *asset-light* Serverless:** requiere resolver pasarela *Split* sin custodia y validación de disposición a pagar antes de escalar. |

### 6.2 Fundamentos Tecnológicos y Arquitectónicos

- **Arquitectura Serverless, Edge Computing y Renderizado en Servidor (SSR / RSC):** En aplicaciones web modernas construidas sobre Next.js App Router y React Server Components, el servidor resuelve el ensamblaje inicial del HTML y las consultas de datos antes de enviar la respuesta al navegador, reduciendo la carga de JavaScript ejecutada en el terminal cliente (Vercel Inc., 2026). Combinado con redes de distribución perimetral (*Edge Network*) y carga diferida (*lazy loading*) de librerías pesadas como Leaflet, este patrón optimiza métricas de rendimiento percibido en dispositivos móviles rurales con recursos computacionales y ancho de banda acotados.
- **Backend as a Service (BaaS) Relacional y Seguridad a Nivel de Fila (RLS):** A diferencia de bases de datos documentales NoSQL, PostgreSQL ofrece cumplimiento estricto de propiedades ACID (Atomicidad, Consistencia, Aislamiento y Durabilidad), integridad referencial mediante claves foráneas y políticas nativas de *Row Level Security* (RLS). En Supabase, cada petición del cliente porta un *JSON Web Token* (JWT) emitido por el servicio de identidad GoTrue; PostgreSQL evalúa la función `auth.uid()` dentro de cada política RLS antes de devolver o mutar filas, implementando control de acceso obligatorio directamente en la capa de persistencia (PostgreSQL Global Development Group, 2026; Supabase Inc., 2026).
- **Privacidad por Diseño, Disociación Irreversible y $k$-Anonimato:** La publicación de precios transaccionales en mercados geográficamente pequeños expone riesgos severos de reidentificación por cuasi-identificadores (comuna + cultivo + fecha + volumen) y ataques por diferencias (*differencing attacks*) mediante consultas sucesivas. El concepto formal de $k$-anonimato (Sweeney, 2002) exige que cada registro divulgado sea indistinguible respecto de al menos $k - 1$ otros sujetos en la misma clase de equivalencia. En el contexto agrícola B2B de AgroMatch, la auditoría de Fase B determinó que el parámetro $k$ debe aplicarse sobre **productores independientes distintos** ($k \ge 3$) junto con un mínimo de 2 compradores distintos, ponderación equitativa de 1 voto estadístico por productor, pseudónimos salados con rotación mensual y redondeo de salida a múltiplos de CLP 10, alineándose preventivamente con el concepto de anonimización/disociación de la Ley N.° 21.719 (Congreso Nacional de Chile, 2024).
- **Medios de Pago Electrónicos y *Split Payments* en Marketplaces:** En un marketplace multilateral, existen dos patrones operativos de cobro: (a) **recaudación en cuenta única**, donde la plataforma recibe el 100 % del pago y luego transfiere al vendedor —patrón que introduce riesgos de mandato mercantil, confusión patrimonial, tributación sobre el bruto si no se documenta vía Liquidación-Factura `DTE 43`, y eventual calificación regulatoria bajo normas de medios de pago con provisión de fondos—, y (b) ***Split Payments* nativos a través de un Proveedor de Servicios de Pago (PSP) autorizado**, donde el proveedor divide el pago en origen enviando la porción del agricultor directamente a su cuenta bancaria y la comisión neta a la plataforma sin que esta custodie fondos de terceros.

---

## CAPÍTULO 7. ESTUDIO DE FACTIBILIDAD TÉCNICA, ECONÓMICA E IMPLEMENTATIVA

*(Este capítulo contribuye directamente al indicador **2.1.1.1**, evaluando la factibilidad técnica, económica e implementativa que condiciona la selección tecnológica y metodológica profundizada en el Capítulo 8).*

### 7.1 Factibilidad Técnica e Implementativa

Desde la perspectiva técnica, el proyecto es **factible y parcialmente verificado mediante código operativo**. La implementación actual demuestra que es posible construir y ejecutar un marketplace georreferenciado con chat en tiempo real, sincronización protegida con API externa y motor estadístico de privacidad utilizando exclusivamente un ecosistema basado en TypeScript, Next.js 16.3.0 y Supabase, sin requerir infraestructura física propia (*on-premise*) ni licencias propietarias de software de mapas o bases de datos.

No obstante, la auditoría del repositorio revela cuatro condiciones técnicas críticas para la factibilidad implementativa en un escenario productivo real:

1. **Despliegue controlado de migraciones SQL:** La migración `20261114000001_collaborative_price_board_privacy.sql` está validada localmente, pero aún no ha sido aplicada a la instancia remota de Supabase, por lo cual el endpoint `/api/market-prices/collaborative` opera actualmente con manejo seguro de estado `migrationPending` ante el error `PGRST202`.
2. **Corrección de brechas de código detectadas en auditoría:** Persisten ajustes pendientes documentados, tales como la anulación de `revalidate = 300` en `PricePanel.tsx` debido a `export const dynamic = 'force-dynamic'` en `src/app/page.tsx`, la ausencia de una Política de Seguridad de Contenidos (`CSP`) en `next.config.ts`, el carácter meramente en memoria del matching actual en `dashboard/page.tsx`, el comportamiento de `handleLogout` en `Sidebar.tsx` y los textos del modal `EscrowAgreementModal.tsx` que sugieren retención real de fondos sin pasarela conectada.
3. **Problema de arranque en frío (*cold-start*) de la Pizarra Colaborativa:** Debido a la exigencia estricta de $k \ge 3$ productores independientes y $\ge 2$ compradores distintos, la pizarra colaborativa permanecerá vacía hasta que un cultivo alcance masa crítica real de acuerdos completados, razón por la cual se conserva `MarketPanel.tsx` (ODEPA) como referencia secundaria opcional debidamente etiquetada.
4. **Brecha logística y de integración financiera:** El código actual tiene **0 % de implementación de pasarelas de pago, cobro de comisiones, suscripciones SaaS y emisión de DTE**. Su implementación es técnicamente viable mediante APIs REST/webhooks (por ejemplo Fintoc Split Payments o Webpay Plus Mall), pero exige presupuesto de desarrollo adicional y aprobación comercial del PSP.

### 7.2 Factibilidad Operativa y Dimensionamiento de Mercado (TAM / SAM / SOM)

El estudio económico (`Modelo_Financiero_AgroMatch_36M.xlsx`, hoja `2_TAM_SAM_SOM_Nuble`) estimó el mercado potencial de AgroMatch mediante un enfoque *bottom-up* por el lado de la demanda B2B en Ñuble, el cual fue posteriormente sometido a auditoría adversarial independiente. La Tabla 7.1 presenta tanto los cálculos originales como las observaciones críticas de auditoría, separando estrictamente datos oficiales de supuestos.

**Tabla 7.1.** *Recálculo y auditoría crítica del dimensionamiento de mercado (TAM, SAM y SOM en Ñuble).*

| Nivel de Mercado | Fórmula / Composición | Magnitud Calculada (CLP Netos/Año) | Clasificación | Observación Crítica de Auditoría Adversarial |
|---|---|---|---|---|
| **TAM HORECA** | 2.838 emp. Sector I SII × CLP 320.000/mes × 12 | CLP 10.897.920.000 | Dato oficial (N) + Supuesto (gasto) | El tamaño medio SII es de apenas 2,15 trabajadores/empresa (incluye cafeterías, fuentes de soda y alojamientos); CLP 320.000/mes en frescos no está validado en terreno ($N = 0$). |
| **TAM Minorista Fresco** | $\text{ROUND}(146.000 \times \frac{12.695}{472.798}) \times 30\% = 1.176$ locales × CLP 850.000/mes × 12 | CLP 11.995.200.000 | Estimación secundaria + Supuesto | 146.000 proviene de prensa sectorial/Sercotec; la proporción 2,685 % usa Sector G completo (incluye retail y automotrices) y el 30 % de locales frescos no cuenta con censo. |
| **TAM Bruto Ñuble** | 4.014 compradores potenciales totales | **CLP 22.893.120.000** | Estimación + Supuestos | Consistente en orden de magnitud frente a Agro Chillán 2025 (CLP 15.286,6 millones netos), pero Agro Chillán también abastece ferias libres (70 %–80 % del canal fresco; FAO, s.f.) y público general. |
| **SAM Ñuble** | $\text{TAM} \times 42\%$ (canasta local sustituible) $\times 60\%$ (formalidad/pago contado) = 2.408 clientes | **CLP 5.769.066.240** (gasto medio local CLP 199.649/mes) | Supuesto compuesto (`No demostrada`) | En Agro Chillán solo el **7,66 %** declara origen Ñuble/Diguillín (`Dato oficial`). El 42 % local y el 60 % formal/contado carecen de respaldo empírico directo. |
| **SOM Año 1 / 2 / 3 (Híbrido D Base)** | A1: 64 comp. (2,47 % SAM); A2: 154 comp. (8,80 %); A3: 258 comp. (18,35 % SAM) | A1: CLP 142,64M; A2: CLP 507,94M; A3: **CLP 1.058,48M** | Escenario hipotético | **Inconsistencia crítica detectada:** En Año 3 el GMV medio por comprador activo alcanza CLP 408.879–432.000/mes (CLP 515.949 en M36), equivalente a **3,04x–3,21x** la canasta local supuesta para un HORECA (CLP 134.400/mes) y 1,15x–1,21x la de una verdulería completa (CLP 357.000/mes). |

Esta revisión evidencia que, aunque existe una base productiva y comercial real en Ñuble, las cifras de TAM/SAM/SOM constituyen una **estimación paramétrica ex-ante no comprobada empíricamente** y requieren segmentar explícitamente la billetera entre restaurantes pequeños y verdulerías/casinos de mayor volumen mediante entrevistas de campo.

### 7.3 Factibilidad Económica y Financiera

#### 7.3.1 Parámetros Macroeconómicos y Estructura de Costos en Chile (Corte 14 de noviembre de 2026)

El modelo financiero de 36 meses fue auditado en Microsoft Excel 16.0 COM (0 errores de fórmula) y verificado mediante recálculo independiente en Python (diferencia máxima $\le 7,45 \times 10^{-9}$ CLP). Los parámetros macroeconómicos oficiales utilizados al 14 de noviembre de 2026 son: UF = CLP 41.329,80 (SII, 2026a), UTM = CLP 72.440 (SII, 2026b), Dólar Observado = CLP 984,49 al 12 de noviembre de 2026 (SII, 2026c), IVA = 19 % e Ingreso Mínimo Mensual (IMM) = CLP 553.553 bruto vigente desde el 1 de mayo de 2026 bajo Ley N.° 21.830 (Dirección del Trabajo, 2026), lo que implica un costo empleador estimado de ~CLP 680.870/mes por jornada completa mínima (+23 % en leyes sociales).

La Tabla 7.2 resume la inversión inicial (CAPEX Mes 0) y los costos fijos mensuales proyectados en CLP netos sin IVA, incluyendo las observaciones críticas de la auditoría adversarial.

**Tabla 7.2.** *Estructura de CAPEX y costos fijos mensuales operacionales en Chile (CLP netos sin IVA).*

| Rubro / Concepto | Año 1 (Mensual) | Año 2 (Mensual) | Año 3 (Mensual) | Clasificación y Nota de Auditoría |
|---|---|---|---|---|
| **Vercel Pro** (USD 20/mes; obligatorio para uso comercial) | CLP 19.690 | CLP 19.690 | CLP 19.690 | Dato oficial (Vercel Inc., 2026); plan Hobby prohíbe uso comercial. |
| **Supabase Pro** (USD 25 A1 / USD 45 A2 / USD 75 A3) | CLP 24.612 | CLP 44.302 | CLP 73.837 | Dato oficial base + estimación de consumo (*overages*). |
| **Dominio `.cl` amortizado + Email/Monitoreo/APIs** | CLP 15.833 | CLP 25.000 | CLP 35.000 | Dato oficial (NIC Chile CLP 9.990/año exento) + supuesto SaaS. |
| **Oficina virtual Chillán + Patente municipal (1 UTM/año)** | CLP 13.037 | CLP 16.037 | CLP 18.037 | Dato oficial piso patente + estimación domicilio tributario. |
| **Contabilidad Pyme (F29 mensual + provisión F22)** | CLP 55.000 | CLP 95.000 | CLP 125.000 | Estimación de mercado chileno. |
| **Subtotal Infraestructura y Administración (Modo Lean)** | **CLP 128.172** | **CLP 200.029** | **CLP 271.563** | **Alerta auditoría:** Asigna CLP 0/mes a asesoría legal y cumplimiento Ley 21.719. |
| **Nómina comercial terreno + mantención TI (Escenario Base)** | CLP 320.000 | CLP 960.000 | CLP 1.800.000 | Supuesto (A1 part-time; A2 1 FTE + apoyo dev; A3 equipo mínimo). |
| **Total Costo Fijo Mensual (Escenario Base)** | **CLP 448.172** | **CLP 1.160.029** | **CLP 2.071.563** | Total 36 meses: CLP 44.157.161. |

El CAPEX inicial modelado en la celda base del libro Excel asciende a **CLP 274.990** (Constitución SpA + FEA CLP 25.000, Inicio de Actividades SII CLP 0, dominio `agromatch.cl` CLP 9.990 y registro de marca INAPI estimado en CLP 240.000). La auditoría adversarial detectó que una asesoría legal inicial recomendada de CLP 450.000 (que llevaría el CAPEX a CLP 724.990) fue mencionada en las conclusiones del estudio económico previo pero **excluida del flujo de caja base del Excel**, omisión que debe corregirse antes de cualquier búsqueda de financiamiento.

#### 7.3.2 Prueba de Ácido de Pasarelas de Pago Chilenas (Ticket Neto CLP 160.000 / Bruto CLP 190.400)

El análisis unitario de medios de pago vigentes en Chile al 14 de noviembre de 2026 constituye uno de los hallazgos más determinantes de este proyecto (Tabla 7.3).

**Tabla 7.3.** *Evaluación unitaria de pasarelas de pago chilenas sobre pedido tipo (CLP 160.000 neto / CLP 190.400 bruto; UF = CLP 41.329,80).*

| Pasarela / Riel de Pago | Tarifa Pública (+ IVA) | Costo PSP Neto (CLP) | % sobre Venta Neta | Margen con 1 % (CLP 1.600) tras soporte CLP 500 | Margen con 3 % (CLP 4.800) tras soporte CLP 500 | ¿Habilita Split Legal sin Custodia? |
|---|---|---|---|---|---|---|
| **Khipu Tarifa Fija** | 0,0105 UF + IVA | CLP 433,96 | 0,27 % | +CLP 666 | +CLP 3.866 | **NO** (cuenta única del comercio; requiere dispersión manual). |
| **Khipu Porcentual** | 0,69 % + IVA | CLP 1.313,76 | 0,82 % | -CLP 214 (Pérdida) | +CLP 2.986 | **NO** (cuenta única sin split multiproveedor). |
| **Fintoc API Directo A2A** *(cotización comercial)* | Desde 1,00 % + IVA | CLP 1.904,00 | 1,19 % | -CLP 804 (Pérdida) | +CLP 2.396 | **SÍ** (`Split Payments`, sujeto a aprobación comercial). |
| **Flow Transferencias A2A** | 0,99 % + CLP 100 + IVA | CLP 1.984,96 | 1,24 % | -CLP 885 (Pérdida) | +CLP 2.315 | Parcial / No nativo en checkout estándar. |
| **Fintoc Plugins A2A** | 1,35 % + IVA | CLP 2.570,40 | 1,61 % | -CLP 1.470 (Pérdida) | +CLP 1.730 | **NO** (orientado a comercio único). |
| **Transbank Webpay Débito** | 1,49 % + IVA | CLP 2.836,96 | 1,77 % | -CLP 1.737 (Pérdida) | +CLP 1.463 | **SÍ** (vía Webpay Plus Mall para subcomercios). |
| **Transbank Webpay Crédito** | 2,29 % + IVA | CLP 4.360,16 | 2,73 % | -CLP 3.260 (Pérdida) | -CLP 60 (Pérdida) | **SÍ** (Mall), pero da pérdida neta aun con comisión del 3 %. |
| **Flow 3d / Mercado Pago 10d** | 2,89 % + IVA | CLP 5.502,56 | 3,44 % | -CLP 4.403 (Pérdida) | -CLP 1.203 (Pérdida) | MP Split 1:1 (OAuth); pérdida bruta incluso al 3 %. |
| **Flow 1d / Mercado Pago Inst.** | 3,19 % + IVA | CLP 6.073,76 | 3,80 % | -CLP 4.974 (Pérdida) | -CLP 1.774 (Pérdida) | Inviable incluso con comisión del 3 %. |

*Nota:* Todos los costos PSP porcentuales se aplican sobre el monto bruto cobrado al comprador (CLP 190.400 c/IVA), mientras que el ingreso de AgroMatch se calcula sobre el monto neto (CLP 160.000). Fuente: tarifas públicas vigentes al 14-11-2026 (`MATRIZ_FUENTES_Y_ENTREVISTAS.md` y `AUDITORIA_ADVERSARIAL_MODELO_ECONOMICO_AGROMATCH.md`).

#### 7.3.3 Comparativa de Escenarios a 36 Meses, Estrés y Puntos de Quiebre

La Tabla 7.4 sintetiza los resultados consolidados a 36 meses (incorporando la curva empírica de estacionalidad mensual de Agro Chillán 2025: pico enero 1,515x, valle agosto 0,638x) y contrasta los dos veredictos centrales de la auditoría.

**Tabla 7.4.** *Resultados financieros a 36 meses y análisis de estrés adversarial (CLP netos sin IVA).*

| Escenario Evaluado (36 Meses) | Compr. Activos M36 | Órdenes Totales | GMV Acumulado (CLP) | Ingresos Totales (CLP) | EBIT 36M (CLP) | Caja M36 (CLP) | Break-Even Op. / Acum. | Valle Mín. Caja |
|---|---|---|---|---|---|---|---|---|
| **1 % Puro — Conservador** *(Khipu)* | 96,8 | 3.678 | 404.606.358 | 4.046.064 | -55.966.437 | -56.241.427 | Nunca / Nunca | -56.241.427 |
| **1 % Puro — Base** *(Khipu)* | 214,0 | 9.179 | 1.468.702.654 | 14.687.027 | -65.463.346 | -65.738.336 | Nunca / Nunca | -65.738.336 |
| **1 % Puro — Optimista** *(Khipu)* | 470,1 | 23.467 | 5.162.705.240 | 51.627.052 | -80.783.269 | -81.058.259 | Nunca / Nunca | -81.058.259 |
| **1 % Puro — Modo Lean** *($0 nómina fija)* | 214,0 | 9.179 | 1.468.702.654 | 14.687.027 | -28.503.346 | -28.778.336 | Nunca / Nunca | -28.778.336 |
| **Híbrido D — Conservador** *(Khipu)* | 126,5 | 4.578 | 503.598.060 | 28.783.897 | -34.769.100 | -35.044.090 | Nunca / Nunca | -35.044.090 |
| **Híbrido D — Base Original** *(Khipu CLP 434)* | 258,0 | 10.682 | 1.709.059.790 | 98.804.168 | **+13.890.766** | **+13.615.776** | M10 / M25 | -4.351.805 |
| **Híbrido D — Optimista** *(Khipu)* | 470,1 | 23.467 | 5.162.705.240 | 287.478.535 | +154.636.214 | +154.361.224 | M6 / M10 | -2.310.323 |
| **Estrés PSP: Híbrido D Base + Fintoc Split (CLP 1.904)** | 258,0 | 10.682 | 1.709.059.790 | 98.804.168 | **-1.811.617** | **-2.086.607** | M10 / Nunca | -7.935.411 |
| **Estrés SaaS: Híbrido D Base con Adopción 20 %** *(vs. 35 %)* | 258,0 | 10.682 | 1.709.059.790 | 82.095.421 | **-2.817.980** | **-3.092.970** | M11 / Nunca | -9.101.921 |
| **Estrés Churn: Híbrido D Base con Churn 10 %/mes** *(vs. 5 %)* | 126,7* | 7.550 | 1.208.000.000* | 70.090.815 | **-11.897.580** | **-12.172.570** | M11 / Nunca | -13.773.547 |
| **Estrés Combo Realista Adverso** *(Fintoc, SaaS 20 %, Churn 7 %, CAC +50 %, Sop. CLP 1.000)* | — | 9.196 | — | 70.757.177 | **-46.435.295** | **-46.710.285** | Nunca / Nunca | -46.710.285 |

*\*Valores de órdenes, ingresos, EBIT y caja exactos según recálculo auditado en `AUDITORIA_ADVERSARIAL_MODELO_ECONOMICO_AGROMATCH.md`; guiones indican campos no tabulados explícitamente en la tabla resumida de estrés.*

**Síntesis Económica Defendible ante Comisión:**

1. **Inviabilidad confirmada del modelo 1 % puro:** Incluso usando Khipu tarifa fija (CLP 434/tx), el margen unitario tras soporte (CLP 666/orden) arroja un LTV de CLP 26.641 frente a un CAC *blended* de CLP 65.286 (`LTV/CAC = 0,41x`). Para cubrir costos fijos más CAC del Año 3 exigiría 4.672 órdenes/mes (CLP 8.970 millones/año = 155,5 % de todo el SAM de Ñuble). Con cualquier pasarela *Split* legal (costo $\ge$ 1,19 %), pierde dinero desde la primera transacción.
2. **Viabilidad condicional (aún no demostrada) del Modelo Híbrido D (3 % + SaaS CLP 24.990 + 0,5 % servicios):** El escenario Base muestra utilidad (EBIT +CLP 13,89 millones; *take rate* realizado de 5,78 % en 36 meses frente al 5,93 % estático) **únicamente si se cumplen en simultáneo dos condiciones hoy no verificadas**: (a) mantener el costo de pasarela en CLP 434 (Khipu cuenta única, lo que contradice la regla *no-custody*) y (b) materializar en terreno supuestos aún sin entrevistas (`35 %` de adopción SaaS a CLP 24.990/mes, que representa el 39,5 % de los ingresos totales, `churn <= 5 %/mes`, ticket CLP 160.000 neto y CAC *blended* CLP 65.769). Los puntos de quiebre univariables (`EBIT 36M = 0`) revelan holguras estrechas: con Khipu quiebra si la comisión cae bajo **2,19 %**, el SaaS bajo **22,53 %**, el *churn* supera **7,32 %/mes**, el ticket cae bajo **CLP 122.845**, el CAC sube **+45,1 %** o el soporte supera **CLP 1.800/tx**. Al adoptar **Fintoc Split Directo (CLP 1.904/tx)**, la comisión de equilibrio sube a **3,11 %** o la adopción SaaS a **36,63 %**, haciendo que el Híbrido D Base cierre en pérdida (-CLP 1,81 millones).
3. **Ajustes tributarios y de equilibrio operacional omitidos en el Excel original:** Al incluir el CAC mensual omitido en la Hoja 4, el punto de equilibrio mensual real de Año 2 sube de 136 órdenes/mes a **236 órdenes/mes (CLP 37,8M GMV con Khipu)** o **285 órdenes/mes (CLP 45,6M GMV con Fintoc Directo)**, y en Año 3 a **388 / 468 órdenes/mes**. Asimismo, el flujo de caja original no descuenta el Impuesto de Primera Categoría bajo Régimen Pro Pyme General (Art. 14 D N.° 3 LIR, tasa transitoria de **12,5 %** vigente para 2025–2027 según Ley N.° 21.755; SII, 2026), lo que reduciría la caja acumulada en ~CLP 1,74 millones en el escenario Base. Por tanto, el camino de menor riesgo inicial consiste en validar demanda mediante **Modelo C (Suscripción SaaS sin custodia de fondos)** en Fase 0–1 antes de activar cobros transaccionales con *Split Payments* y comisión $\ge$ 3,5 % (o cargo de pasarela separado al comprador).

### 7.4 Factibilidad Legal y Regulatoria

La auditoría adversarial permitió corregir una imprecisión normativa presente en estudios previos y delimitar el marco jurídico efectivamente aplicable en Chile:

- **Corrección sobre Ley Fintec N.° 21.521 y CMF NCG 502:** Los documentos económicos previos afirmaban que custodiar fondos de compraventa de frutas y verduras activa automáticamente el servicio de custodia de la Ley N.° 21.521 con un patrimonio mínimo universal de 5.000 UF. Sin embargo, el artículo 3.° N.° 5 y N.° 8 de la Ley N.° 21.521 regula la *custodia de instrumentos financieros* y de flujos vinculados a dichos instrumentos —no compraventas físicas agrícolas—, y la NCG 502 de la CMF establece bloques escalonados donde el Bloque 1 está exento de patrimonio mínimo, el Bloque 2 exige 1.000 UF y las 5.000 UF aplican al Bloque 3 de mayor escala (CMF, 2024).
- **Marco regulatorio realmente exigible antes de operar cobros:** (1) **Ley N.° 20.950 y Capítulo III.J del Compendio de Normas Financieras del Banco Central**, que restringen la emisión/operación de medios de pago con provisión de fondos y la subadquirencia no autorizada si AgroMatch retuviera saldos de terceros; (2) **Mandato Mercantil (Código de Comercio) y normativa SII sobre Liquidación-Factura (`DTE 43`, Circular N.° 127 de 1977 y Res. Ex. N.° 108 de 2005)** para evitar que la recaudación por cuenta de agricultores tribute como venta propia del 100 % del GMV; (3) **Ley N.° 21.719 de Protección de Datos Personales** (vigencia legal 1 de diciembre de 2026; proyecto de prórroga al 15 de octubre de 2027 aprobado por el Senado en octubre de 2026 en Boletín N.° 18.623-07), cuyas infracciones gravísimas alcanzan 20.000 UTM (~CLP 1.449 millones); y (4) **Ley N.° 19.496 sobre Protección de los Derechos de los Consumidores**, que obliga a eliminar de inmediato de `EscrowAgreementModal.tsx` cualquier mensaje que asegure retención real de fondos mientras no exista pasarela integrada.

---

## CAPÍTULO 8. SELECCIÓN Y JUSTIFICACIÓN DE TECNOLOGÍAS Y METODOLOGÍAS

*(Este capítulo satisface íntegramente los indicadores **2.1.1.1** y **2.1.1.2** de la rúbrica oficial).*

### 8.1 Análisis Comparativo Cualitativo y Cuantitativo de Metodologías de Desarrollo (Indicador 2.1.1.1)

Para conducir el desarrollo de un proyecto AgriTech impulsado por un equipo reducido (desarrollador único con roles consolidados en la etapa académica) y sujeto a descubrimiento iterativo de requisitos comerciales, técnicos y normativos —como quedó demostrado al pivotar desde ODEPA hacia la Pizarra Colaborativa anonimizada—, se evaluaron tres metodologías de gestión de proyectos de software: **Scrum adaptativo**, **Kanban puro** y **Modelo en Cascada (predictivo)**.

La evaluación cuantitativa emplea una escala de 1,0 a 7,0 sobre cinco criterios ponderados conforme a la naturaleza del problema:

$$\text{Puntaje Ponderado} = \sum_{i=1}^{5} w_i \cdot c_i, \quad \sum_{i=1}^{5} w_i = 1{,}00$$

donde $w_1 = 0{,}30$ (adaptabilidad a cambios de alcance y hallazgos de auditoría), $w_2 = 0{,}25$ (entrega temprana de incrementos verificables), $w_3 = 0{,}20$ (control de riesgos técnicos y normativos por iteración), $w_4 = 0{,}15$ (viabilidad de aplicación en equipo unipersonal/reducido) y $w_5 = 0{,}10$ (trazabilidad documental para defensa académica).

**Tabla 8.1.** *Evaluación cualitativa y cuantitativa multicriterio de metodologías de desarrollo.*

| Metodología Evaluada | Adaptabilidad a Cambios (30 %) | Entregas Incrementales (25 %) | Control de Riesgos (20 %) | Viabilidad Equipo Reducido (15 %) | Trazabilidad Académica (10 %) | Puntaje Ponderado | Evaluación Cualitativa |
|---|---|---|---|---|---|---|---|
| **Scrum Adaptativo** *(Sprints quincenales con roles consolidados)* | 6,8 | 6,9 | 6,7 | 6,3 | 6,6 | **6,71 (Seleccionada)** | Permite replanificar tras auditorías (ej. incorporación de privacidad Ley 21.719 en Fase B) manteniendo hitos cerrados y entregables auditables cada dos semanas. |
| **Kanban Puro** *(Flujo continuo sin iteraciones fijas)* | 6,5 | 6,0 | 5,4 | 6,8 | 5,0 | **6,05** | Menor carga ceremonial para un desarrollador único, pero carece de cortes temporales rígidos para revisiones de arquitectura y entrega de hitos académicos. |
| **Cascada (Predictivo)** *(Fases secuenciales cerradas)* | 2,5 | 2,8 | 4,0 | 5,0 | 6,8 | **3,68** | Fuerte en documentación inicial, pero inviable ante descubrimientos tardíos como la insuficiencia de ODEPA en Ñuble o la inviabilidad del 1 %. |

**Justificación de la selección:** Se selecciona **Scrum Adaptativo** con Sprints quincenales y roles consolidados (Product Owner para priorización de valor y validación comercial; Software Engineer para arquitectura y codificación; Analista QA para pruebas Vitest y auditoría RLS). Esta decisión se comprobó adecuada en la práctica al permitir absorber un Sprint adicional de endurecimiento de seguridad (`hardening/sync-market`) sin comprometer la integridad de los incrementos previos.

### 8.2 Análisis Comparativo Cualitativo y Cuantitativo de Tecnologías y Proveedores TI (Indicador 2.1.1.1)

La selección del stack tecnológico se fundamentó en cinco criterios ponderados alineados con las restricciones operativas de la Región de Ñuble y la factibilidad económica demostrada en el Capítulo 7: **Rendimiento en conectividad rural e intermitente** ($w_1 = 0{,}25$), **Soporte geoespacial e integridad transaccional ACID** ($w_2 = 0{,}25$), **Seguridad nativa y aislamiento de datos** ($w_3 = 0{,}20$), **Productividad de desarrollo y mantenibilidad** ($w_4 = 0{,}15$) y **Costo Total de Propiedad (TCO) en fase MVP y comercial inicial** ($w_5 = 0{,}15$).

**Tabla 8.2.** *Matriz cuantitativa multicriterio de selección de tecnologías, plataformas y servicios TI (escala 1,0 a 7,0).*

| Categoría / Alternativa Evaluada | Rendimiento Rural (25 %) | Geoespacial / ACID (25 %) | Seguridad Nativa (20 %) | Productividad / Tipado (15 %) | Costo TCO MVP–A1 (15 %) | Puntaje Ponderado | Decisión |
|---|---|---|---|---|---|---|---|
| **Frontend: Next.js 16 (SSR + App Router)** | 6,8 | 6,7 | 6,8 | 6,9 | 7,0 | **6,82** | **Seleccionado** |
| **Frontend: React SPA Tradicional (Vite)** | 4,5 | 6,0 | 5,0 | 6,2 | 6,8 | 5,58 | Descartado |
| **Frontend: Vue.js 3 SPA** | 4,8 | 5,8 | 5,2 | 6,0 | 6,8 | 5,61 | Descartado |
| **Base de Datos / BaaS: Supabase (PostgreSQL)** | 6,7 | 7,0 | 7,0 | 6,8 | 6,9 | **6,88** | **Seleccionado** |
| **Base de Datos / BaaS: Firebase Firestore** | 6,2 | 4,0 | 6,0 | 6,4 | 6,5 | 5,69 | Descartado |
| **Base de Datos / BaaS: MongoDB Atlas** | 5,8 | 5,2 | 5,5 | 5,8 | 6,0 | 5,62 | Descartado |
| **Hosting / Cloud: Vercel Edge Serverless** | 6,9 | 6,8 | 6,8 | 7,0 | 7,0 | **6,89** | **Seleccionado** |
| **Hosting / Cloud: VPS Tradicional / AWS EC2** | 5,5 | 6,5 | 5,0 | 4,2 | 3,8 | 5,20 | Descartado |
| **Lenguaje: TypeScript 5 (Modo Estricto)** | 6,8 | 6,9 | 6,9 | 7,0 | 7,0 | **6,91** | **Seleccionado** |
| **Lenguaje: JavaScript ES6+ (Dinámico)** | 6,8 | 5,5 | 5,0 | 5,2 | 7,0 | 5,91 | Descartado |
| **Cartografía: Leaflet + OpenStreetMap** | 6,7 | 6,5 | 6,6 | 6,8 | 7,0 | **6,70** | **Seleccionado** |
| **Cartografía: Google Maps Platform** | 6,5 | 6,9 | 6,6 | 6,5 | 4,2 | 6,28 | Descartado |
| **Plataforma Cliente: Web App Responsiva** | 6,8 | 6,6 | 6,7 | 7,0 | 7,0 | **6,80** | **Seleccionado** |
| **Plataforma Cliente: Apps Nativas (Android/iOS)** | 6,5 | 6,8 | 6,7 | 4,0 | 3,5 | 5,79 | Descartado |

*Nota metodológica:* Los cuatro primeros bloques reproducen con verificación aritmética exacta los pesos y puntajes de la Tabla 1 del Entregable 2 de Proyecto de Integración; los bloques de Cartografía y Plataforma Cliente extienden el mismo instrumento multicriterio para formalizar decisiones ya descritas cualitativamente en dicho entregable.

**Justificación cualitativa consolidada por capa:**

- **Next.js 16.3 + React 19.2 frente a SPA tradicionales (Vite/Vue):** Permite renderizar en el servidor el catálogo público (`src/app/page.tsx`) y la Pizarra Colaborativa (`src/components/PricePanel.tsx`), reduciendo el JavaScript inicial en teléfonos rurales, e incorpora rutas de servidor (`API Routes`) en el mismo repositorio para resguardar secretos (`CRON_SECRET` y `SUPABASE_SERVICE_ROLE_KEY`).
- **Supabase (PostgreSQL) frente a Firebase Firestore y MongoDB Atlas:** Un marketplace B2B requiere integridad referencial estricta entre perfiles, cosechas, órdenes de compra, chats y acuerdos transaccionales, además de funciones almacenadas `SECURITY DEFINER`, triggers idempotentes y políticas RLS evaluadas en el motor relacional. Firestore carece de uniones relacionales nativas y su tarificación por lectura encarece paneles analíticos; además, PostgreSQL habilita futura activación de PostGIS para consultas geoespaciales avanzadas.
- **Vercel Serverless Edge frente a VPS / AWS EC2:** Elimina la sobrecarga de administración de sistemas operativos, balanceadores y certificados TLS manuales en un equipo reducido, manteniendo un TCO comercial inicial predecible (USD 20/mes en plan Pro, equivalente a CLP 19.690/mes al corte de noviembre de 2026). *(Se explicita la corrección económica del Capítulo 7: el plan Hobby gratuito sirve únicamente para desarrollo y validación académica; la operación comercial exige plan Pro).*
- **Leaflet + OpenStreetMap frente a Google Maps API:** Elimina costos variables por carga de mapa y evita dependencia de tarjetas de crédito corporativas en etapa MVP, permitiendo carga diferida (`MapRadarWrapper.tsx` con `ssr: false`).
- **Aplicación Web Responsiva (*Mobile-First*) frente a Apps Nativas:** Evita la fricción de descarga en teléfonos rurales con almacenamiento limitado, elimina la mantención de dos bases de código (Kotlin/Swift) y permite desplegar correcciones críticas de seguridad o privacidad de forma instantánea.
- **Evaluación de Pasarelas de Pago (Componente Proyectado):** Aunque no está integrada en el MVP actual, el análisis del Capítulo 7 descarta Webpay Crédito, Flow Tarjetas y Mercado Pago Tarjetas para comisiones $\le 3\%$ por margen negativo, y advierte que Khipu tarifa fija (CLP 434/tx) no ofrece *Split Payments* nativos. En consecuencia, la alternativa arquitectónicamente coherente con el principio *no-custody* para fases futuras es **Fintoc Split Payments (A2A)** o **Webpay Plus Mall Débito**, sujeta a recalibrar el precio del modelo de ingresos (comisión $\ge 3,5\%$ o cargo de pasarela separado).

### 8.3 Descripción de Herramientas, Aplicaciones, Lenguajes, Hardware y Servicios TI Requeridos (Indicador 2.1.1.2)

La Tabla 8.3 detalla de manera exacta y verificada contra `package.json`, `tsconfig.json`, `next.config.ts` y la arquitectura del sistema todos los recursos de software, hardware y servicios TI necesarios para el desarrollo, pruebas y operación de AgroMatch.

**Tabla 8.3.** *Inventario técnico verificado de lenguajes, herramientas, aplicaciones, hardware y servicios TI de AgroMatch.*

| Categoría | Recurso / Tecnología | Versión / Especificación Real | Función Específica en AgroMatch | Estado en Proyecto |
|---|---|---|---|---|
| **Lenguaje Principal** | TypeScript | `^5` (`strict: true`, `target: ES2017`) | Lenguaje único full-stack para frontend, lógica de dominio (`src/lib`), API Routes y pruebas, garantizando tipado estático estricto. | Implementado |
| **Lenguaje de Base de Datos** | SQL / PL/pgSQL | PostgreSQL (vía Supabase Cloud) | Definición de tablas, índices, políticas RLS, triggers de disociación y funciones RPC `SECURITY DEFINER`. | Implementado (parcial en remoto) |
| **Framework Full-Stack** | Next.js + React / React DOM | `next 16.3.0`, `react 19.2.8`, `react-dom 19.2.8` | Enrutamiento App Router, Server Components, Client Components, cabeceras de seguridad HTTP y endpoints API serverless. | Implementado |
| **Estilizado UI** | TailwindCSS + PostCSS | `tailwindcss ^4`, `@tailwindcss/postcss ^4` | Sistema de diseño utilitario *Mobile-First* con hojas CSS atómicas optimizadas en compilación. | Implementado |
| **SDK de Datos y Realtime** | `@supabase/supabase-js` | `^2.112.2` | Cliente unificado para consultas PostgREST, autenticación JWT (GoTrue), Storage de imágenes y canales WebSocket Realtime. | Implementado |
| **Cartografía Digital** | Leaflet + React-Leaflet | `leaflet ^1.9.4`, `react-leaflet ^5.0.0`, `@types/leaflet ^1.9.22` | Renderizado del radar geoespacial de cosechas en Ñuble con teselas de OpenStreetMap y marcadores interactivos. | Implementado |
| **Visualización Analítica** | Recharts | `recharts ^3.10.1` | Gráficos lineales responsivos en SVG para la Pizarra Colaborativa (`CollaborativePriceBoard.tsx`) y referencia ODEPA (`MarketPanel.tsx`). | Implementado |
| **Calidad y Pruebas** | Vitest + ESLint | `vitest ^4.1.12`, `eslint ^9`, `eslint-config-next 16.3.0` | Ejecución de pruebas unitarias/integración (`npm test`) y análisis estático de calidad y reglas Core Web Vitals (`npm run lint`). | Implementado (49 tests) |
| **Entorno de Ejecución** | Node.js + npm | `@types/node ^20` (Node.js 20.x LTS) | Runtime de desarrollo local, compilación (`next build`) y ejecución de funciones serverless en Vercel. | Implementado |
| **Control de Versiones** | Git + Repositorio Remoto | Git CLI (`origin/main`, `hardening/sync-market`, `backup/mapas`) | Control de cambios de código fuente y migraciones SQL declarativas. | Implementado |
| **Servicio Cloud Frontend** | Vercel Cloud (Edge Network) | Plan Hobby (MVP académico) / Plan Pro USD 20/mes (comercial) | Hospedaje, CDN global (nodo `gru1` Sudamérica), TLS 1.3 automático, WAF básico, Serverless Functions y Vercel Cron. | Planificado / Despliegue |
| **Servicio Cloud Backend** | Supabase Cloud (AWS) | Plan Free (MVP) / Plan Pro USD 25+/mes (comercial) | PostgreSQL administrado con SSD NVMe y cifrado AES-256, GoTrue Auth, Kong API Gateway, Supavisor Pooler, Realtime y Storage (buckets `avatars`, `product-images`). | Operativo (MVP) |
| **Servicio Externo de Datos** | API Datos Abiertos ODEPA (CKAN) | REST HTTPS (`datos.odepa.gob.cl/api/3/action/datastore_search`) | Fuente externa secundaria opcional de precios mayoristas nacionales consumida vía `/api/sync-market`. | Implementado (opcional) |
| **Servicio Externo Cartográfico** | OpenStreetMap Tile Server | HTTPS (`tile.openstreetmap.org`) | Provisión de teselas cartográficas base para el componente `MapRadar.tsx`. | Implementado |
| **Hardware de Desarrollo** | Estación de trabajo x86_64 | Mínimo 16 GB RAM, CPU multinúcleo, SSD NVMe, SO Windows/Linux/macOS | Ejecución local de Next.js Turbopack, TypeScript, Vitest, Git y herramientas de modelamiento/auditoría. | Disponible |
| **Hardware Cliente — Productor** | Smartphone rural (Android / iOS) | Arquitectura ARM64, mínimo 2 GB RAM, receptor A-GPS integrado, navegador moderno (Chrome/Safari) | Publicación en terreno de cosechas con foto y coordenadas GPS, consulta de precios y chat B2B en redes 3G/4G. | Requisito de usuario |
| **Hardware Cliente — Comprador** | Smartphone o PC / Laptop comercial | x86_64 o ARM64, mínimo 4 GB RAM, navegador estándar y conexión fija o móvil | Exploración de radar y catálogo, emisión de órdenes de compra, negociación en chat y consulta de pizarra de precios. | Requisito de usuario |
| **Servicios TI Proyectados (Post-MVP)** | Pasarela Split (Fintoc / Webpay Mall) + Email/Monitoreo (Resend/Sentry) + Facturador SII | API REST + Webhooks firmados HMAC | Habilitación de pagos sin custodia, alertas operacionales, observabilidad de errores y respaldo tributario (`DTE 43`). | Diseñado / Pendiente |


---

## CAPÍTULO 9. REQUERIMIENTOS FUNCIONALES Y NO FUNCIONALES

El levantamiento de requerimientos integra las historias de usuario originales del Proyecto de Integración (`HU01`–`HU05`), los requerimientos derivados de los dolores de usuario en Innovación y Emprendimiento III (`Evaluacion2` y `Evaluacion3_INACAP`) y las correcciones de privacidad y seguridad de Fase B. En observancia estricta de la regla de veracidad técnica, cada requerimiento señala su estado real verificado en el repositorio `agromatch`.

### 9.1 Requerimientos Funcionales (RF) e Historias de Usuario

**Tabla 9.1.** *Catálogo de requerimientos funcionales de AgroMatch, trazabilidad a Historias de Usuario y estado real de implementación.*

| ID | Historia de Usuario Asociada | Descripción del Requerimiento Funcional | Evidencia en Repositorio / Especificación | Estado Real |
|---|---|---|---|---|
| **RF-01** | HU06 (Acceso por rol) | El sistema debe permitir el registro e inicio de sesión mediante correo y contraseña con asignación restringida a los roles `productor` o `cliente`, bloqueando la autoasignación de rol `admin`. | `src/app/login/page.tsx`, `src/lib/validations.ts` (`validateSignupRole`), `validations.test.ts`. | **Implementado** |
| **RF-02** | HU06 (Gestión de perfil y privacidad) | El usuario autenticado debe poder editar su nombre, cargar una foto de perfil (JPG/PNG/WEBP $\le$ 5 MB) y eliminar definitivamente su cuenta y datos asociados ("Zona de Peligro", Ley N.° 21.719). | `src/app/profile/page.tsx`, `src/lib/imageUpload.ts`, RPC `delete_own_account`. | **Implementado** |
| **RF-03** | HU03 (Publicación de oferta) | El productor debe poder crear, editar y eliminar lotes de cosecha indicando nombre, descripción, precio por kg, stock disponible en kg, fotografía validada y ubicación GPS predial. | `src/app/dashboard/page.tsx`, `validateProductInput`, `validateImageFile`, bucket `product-images`. | **Implementado** |
| **RF-04** | HU02 (Radar geoespacial) | El sistema debe desplegar un mapa interactivo centrado en la ubicación GPS del usuario (o en Chillán `-36.6066, -72.1034` como respaldo), mostrando pines de cosechas georreferenciadas con acceso directo al chat. | `src/components/MapRadar.tsx`, `src/components/MapRadarWrapper.tsx`, `src/app/page.tsx`. | **Implementado** *(sin filtro por radio km todavía)* |
| **RF-05** | HU03 (Catálogo público) | El sistema debe mostrar un catálogo público actualizado de cosechas disponibles con imagen, stock, precio por kg, indicador "En el mapa" y botón de contacto directo. | `src/app/page.tsx` (Server Component con consulta explícita de columnas en `products`). | **Implementado** |
| **RF-06** | HU04 (Órdenes de demanda) | El comprador debe poder publicar y cancelar órdenes de compra indicando producto buscado, kilos deseados ($\le 1.000.000$ kg) y precio máximo por kg ($\le$ CLP 100.000.000). | `src/app/dashboard/page.tsx`, `validatePurchaseOrder`, tabla `purchase_orders`. | **Implementado** |
| **RF-07** | HU04 (Matching bidireccional básico) | El sistema debe destacar al productor demandas compatibles en su "Radar de Demanda" y al comprador cosechas compatibles en "Ofertas Recomendadas", permitiendo iniciar chat en un clic. | `src/app/dashboard/page.tsx` (cruce en memoria por subcadena de nombre y `price_per_kg <= max_price_per_kg`). | **Implementado (versión básica cliente)** |
| **RF-08** | HU04-B (Matching geodésico backend) | El sistema debe calcular en PostgreSQL un puntaje acotado $[0, 100]$ ponderando distancia Haversine (40 %), precio (40 %) y suficiencia de stock (20 %) usando coordenadas reales de entrega del comprador y persistir matches en `business_matches`. | `DISEÑO_CORREGIDO_FASE_B.md`, `PLAN_MIGRACIONES_FASE_B.md` (`get_b2b_matches_preview`). | **Diseñado / No implementado** |
| **RF-09** | HU07 (Mensajería B2B en tiempo real) | Productores y compradores deben poder mantener conversaciones directas persistentes con actualización instantánea mediante WebSockets, validando longitud máxima de 2.000 caracteres. | `src/components/ChatWidget.tsx`, `validateChatMessage`, tablas `chats` y `messages`, Supabase Realtime. | **Implementado** *(íconos de audio/imagen en UI son solo decorativos)* |
| **RF-10** | HU01-B (Pizarra Colaborativa de Precios) | El sistema debe exhibir promedios, rangos mínimo/máximo y evolución temporal de precios reales locales calculados a partir de acuerdos completados, exigiendo $k \ge 3$ productores independientes (1 voto/productor), $\ge 2$ compradores y redondeo a CLP 10, con filtros por cultivo, ubicación y ventana temporal (`7D`, `30D`, `90D`, `1A`). | `PricePanel.tsx`, `CollaborativePriceBoard.tsx`, `collaborativePriceService.ts`, `priceCalculations.ts`, `/api/market-prices/collaborative`, migración `20261114000001_*.sql`. | **Parcialmente implementado** *(código y tests completos; migración SQL pendiente en Supabase remoto)* |
| **RF-11** | HU01 / HU05 (Referencia secundaria ODEPA) | El sistema debe mantener un endpoint cron protegido para sincronizar precios mayoristas desde ODEPA CKAN hacia `official_market_prices` y mostrarlos en un panel claramente diferenciado como "Referencia Secundaria Opcional". | `src/app/api/sync-market/route.ts` (19 tests aprobados), `src/components/MarketPanel.tsx`. | **Implementado** |
| **RF-12** | HU08 (Acuerdo comercial / Escrow) | El sistema debe permitir formalizar términos de un trato desde el chat con consentimiento explícito voluntario y no bloqueante (`default: false`) para estadísticas anónimas, gestionar la máquina de estados vía RPC y ejecutar pagos protegidos mediante *Split Payments* de un PSP autorizado. | `src/components/EscrowAgreementModal.tsx` (inserta estado `pending`), migraciones locales `escrow_transactions`. | **Parcialmente implementado** *(solo registro `pending`; 0 % pasarela financiera, sin RPC de estados desplegado)* |
| **RF-13** | HU09 (Administración de plataforma) | El administrador debe poder visualizar usuarios registrados y cosechas publicadas y ejecutar su eliminación moderada. | `src/app/admin/page.tsx`, RPC `delete_user_as_admin`. | **Implementado** *(dependiente de endurecimiento RLS/RPC en servidor)* |
| **RF-14** | HU10 (Monetización Híbrida y DTE) | El sistema debe gestionar suscripciones SaaS Comprador Pro, cobro de comisión vía Split PSP y emisión/trazabilidad tributaria (`DTE 43` o factura por comisión). | `INFORME_VIABILIDAD_ECONOMICA_AGROMATCH.md`, `AUDITORIA_ADVERSARIAL_MODELO_ECONOMICO_AGROMATCH.md`. | **Diseñado / No implementado** |

### 9.2 Requerimientos No Funcionales (RNF)

**Tabla 9.2.** *Catálogo de requerimientos no funcionales alineado a la norma ISO/IEC 25010.*

| ID | Categoría (ISO/IEC 25010) | Especificación del Requerimiento No Funcional | Mecanismo Técnico Asociado | Estado Real |
|---|---|---|---|---|
| **RNF-01** | Seguridad (Control de Acceso) | Todo acceso a tablas transaccionales debe estar gobernado por políticas *Row Level Security* (RLS) en PostgreSQL verificando `auth.uid()`, y ningún cliente `anon` o `authenticated` podrá leer filas individuales de `market_prices_anonymized`. | RLS en Supabase; migración `20261114000001_*.sql` (`USING (false)` + acceso exclusivo vía RPC). | **Parcialmente implementado** *(pendiente aplicar migración remota y hardening de `profiles`/`purchase_orders`)* |
| **RNF-02** | Seguridad (Protección de Secretos y API) | El endpoint `/api/sync-market` debe operar bajo esquema *fail-closed* exigiendo `CRON_SECRET` ($\ge 16$ caracteres) validado en tiempo constante (`timingSafeEqual` sobre SHA-256), bloqueando datos *mock* en producción y ocultando detalles internos en errores HTTP 500. | `src/app/api/sync-market/route.ts` verificado con 19 pruebas unitarias en `route.test.ts`. | **Implementado** |
| **RNF-03** | Seguridad (Cabeceras HTTP y Cifrado) | Toda comunicación debe cursar por HTTPS/TLS 1.3 y WSS, incorporando cabeceras defensivas (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y futura `CSP`). | `next.config.ts` (4 cabeceras activas; CSP pendiente de pruebas en navegador). | **Parcialmente implementado** |
| **RNF-04** | Privacidad (Ley N.° 21.719) | Las estadísticas comunitarias deben aplicar $k$-anonimato por productor independiente ($k \ge 3$), $\ge 2$ compradores distintos, ponderación de 1 voto por productor, pseudónimos SHA-256 con sal mensual y redondeo a CLP 10. | `src/lib/priceCalculations.ts`, `20261114000001_*.sql`, `priceCalculations.test.ts` (13 tests). | **Parcialmente implementado** *(lógica probada; migración SQL pendiente en remoto)* |
| **RNF-05** | Eficiencia de Desempeño (Conectividad Rural) | La carga inicial de la página principal debe emplear SSR y diferir el bundle de Leaflet (`ssr: false`), apuntando a un objetivo de *Largest Contentful Paint* (LCP) $\le 2{,}5$ s en 4G rural y payload acotado. | `src/app/page.tsx`, `MapRadarWrapper.tsx`, `MarketPanel.tsx` (`.limit(500)`). | **Parcialmente implementado** *(sin medición Lighthouse/3G real registrada; `force-dynamic` anula `revalidate = 300`)* |
| **RNF-06** | Fiabilidad y Tolerancia a Fallos | Una caída o demora (> 10 s) de la API externa de ODEPA o la ausencia temporal de funciones RPC en la BD no debe interrumpir el catálogo ni provocar pantallas caídas (*graceful degradation*). | `AbortSignal.timeout(10_000)` en `sync-market`, manejo de `PGRST202` en `collaborativePriceService.ts`, fallback en `MarketPanel.tsx`. | **Implementado** |
| **RNF-07** | Usabilidad y Accesibilidad | La aplicación debe adoptar diseño responsivo *Mobile-First* con contraste cromático compatible con WCAG 2.1 AA ($\ge 4{,}5:1$) y controles táctiles de al menos 44×44 px para uso en terreno. | TailwindCSS v4 en componentes `src/components/`. *(Auditoría automatizada WCAG pendiente).* | **Parcialmente implementado** |
| **RNF-08** | Mantenibilidad y Portabilidad | El código fuente debe compilar con TypeScript en modo estricto (`strict: true`), aprobar análisis estático ESLint 9 y mantener separación en capas (`app`, `components`, `lib`, `infrastructure`). | `tsconfig.json`, `eslint.config.mjs`, estructura modular en `src/`. | **Implementado** |
| **RNF-09** | Integridad de Funciones BD | Toda función PL/pgSQL declarada `SECURITY DEFINER` debe fijar explícitamente `SET search_path = public, pg_temp` para prevenir secuestro de ruta de búsqueda (CWE-426). | `20261022000000_*.sql` y `20261114000001_*.sql`. | **Implementado en migraciones locales** |
| **RNF-10** | Veracidad Contractual y Legal (Ley 19.496) | La interfaz no debe mostrar textos que afirmen custodia real de dinero mientras no exista integración productiva con un PSP autorizado. | Pendiente ajuste de copy en `src/components/EscrowAgreementModal.tsx` (líneas 150–156). | **Pendiente (obligatorio pre-producción)** |

---

## CAPÍTULO 10. MODELAMIENTO DE PROCESOS DE NEGOCIO (BPMN)

*(Este capítulo satisface íntegramente el indicador **2.1.2.3**: "Modelamiento y descripción BPMN de al menos tres procesos principales del negocio, con sus respectivos subprocesos").*

En concordancia con la instrucción de diseño del proyecto, los diagramas BPMN no se generan automáticamente en este informe, sino que se proveen las especificaciones técnicas exhaustivas bajo el estándar **BPMN 2.0 (OMG / ISO/IEC 19510)** para su construcción manual por el autor, junto con la descripción académica que acompañará a cada figura. Se modelan **cuatro procesos principales de negocio** (superando el mínimo exigido de tres) con sus respectivos subprocesos internos, eventos, compuertas y flujos de mensajes.

### 10.1 Proceso Principal 1: Registro, Autenticación y Publicación Georreferenciada de Oferta Agrícola

Este proceso cubre la incorporación del agricultor a la plataforma y el ciclo completo de publicación, validación y georreferenciación de un lote de cosecha en la Región de Ñuble, incluyendo el subproceso de verificación multimedia y captura de coordenadas GPS prediales.

**[INSERTAR FIGURA 10.1 — DIAGRAMA BPMN DEL PROCESO DE REGISTRO, AUTENTICACIÓN Y PUBLICACIÓN GEORREFERENCIADA DE OFERTA AGRÍCOLA]**

**Especificación técnica para construcción manual de la Figura 10.1:**

1. **Nombre formal del diagrama:** Figura 10.1. Diagrama BPMN 2.0 del proceso principal de registro, autenticación y publicación georreferenciada de oferta agrícola.
2. **Tipo de notación o estándar:** BPMN 2.0 (Business Process Model and Notation, Object Management Group — ISO/IEC 19510:2013).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.3** (Modelamiento y descripción BPMN de procesos principales y subprocesos).
4. **Capítulo y subsección exacta:** Capítulo 10, Subsección 10.1.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 10.1 y antes de la descripción académica de acompañamiento.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Pools y Lanes:** Pool 1: *Productor Agrícola (Navegador Móvil/Web)*; Pool 2: *Plataforma AgroMatch* con tres lanes (*Interfaz Web Next.js*, *Servicios Supabase Auth/Storage* y *Base de Datos PostgreSQL con RLS*).
   - **Evento de inicio:** Evento de inicio simple ("Agricultor requiere comercializar cosecha disponible").
   - **Subproceso 1.1 (colapsado o expandido): Registro y Autenticación por Rol** — envío de credenciales -> validación de rol permitido (`validateSignupRole`: solo `productor` o `cliente`) -> creación de cuenta en GoTrue Auth -> emisión de token JWT -> inserción en `profiles` -> compuerta exclusiva (XOR) "¿Rol = productor?" (Sí -> redirige a `/dashboard`; No -> redirige a `/`).
   - **Subproceso 1.2 (expandido): Captura de Datos y Georreferenciación Predial** — ingreso de nombre, descripción, precio/kg y stock -> tarea de usuario "Fijar ubicación GPS" -> compuerta exclusiva "¿Permiso GPS concedido y señal válida?" (Sí -> registra latitud/longitud con `enableHighAccuracy`; No -> permite guardar sin pin en mapa y muestra aviso).
   - **Subproceso 1.3 (expandido): Validación y Carga Multimedia** — ejecución de `validateProductInput` (nombre $\le 100$, precio $> 0$, stock $\ge 0$) -> compuerta XOR "¿Foto adjunta?" -> validación MIME/tamaño (`validateImageFile`: JPG/PNG/WEBP $\le 5$ MB) -> compuerta XOR "¿Archivo válido?" (No -> alerta de error y retorno a formulario; Sí -> carga con nombre UUID al bucket `product-images` -> obtención de `publicUrl`).
   - **Actividad de persistencia:** Inserción o actualización en tabla `products` verificando política RLS (`auth.uid() = producer_id`) -> refresco de catálogo y aparición del pin en `MapRadar`.
   - **Eventos de fin:** Evento de fin exitoso ("Lote publicado y visible en catálogo y mapa") y evento de fin alternativo por cancelación/error de validación.
7. **Nivel de detalle esperado:** Nivel analítico/ejecutable (BPMN Nivel 2), con flujos de secuencia continuos intra-pool, flujos de mensajes discontinuos entre pools, compuertas exclusivas etiquetadas y distinción visual entre tareas de usuario y tareas de servicio.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 10.1 modela el flujo operativo desde la incorporación del productor agrícola hasta la publicación efectiva de un lote de cosecha en el catálogo georreferenciado de AgroMatch. Se destaca la separación entre validaciones preventivas ejecutadas en el cliente (`validations.ts` e `imageUpload.ts`), el almacenamiento desacoplado de activos fotográficos en Supabase Storage y el control de integridad y propiedad aplicado en PostgreSQL mediante políticas RLS, garantizando que únicamente el titular autenticado pueda crear o modificar sus registros productivos.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Object Management Group (2011); código verificado en `src/app/login/page.tsx`, `src/app/dashboard/page.tsx`, `src/lib/validations.ts` y `src/lib/imageUpload.ts`.

---

### 10.2 Proceso Principal 2: Registro de Demanda, Exploración en Radar, Emparejamiento (Matching) y Negociación Directa B2B

Este proceso describe la interacción bilateral entre compradores comerciales (HORECA/verdulerías) y productores agrícolas para descubrir oferta o demanda compatible e iniciar la negociación directa en tiempo real sin intermediarios.

**[INSERTAR FIGURA 10.2 — DIAGRAMA BPMN DEL PROCESO DE REGISTRO DE DEMANDA, EXPLORACIÓN EN RADAR, EMPAREJAMIENTO Y NEGOCIACIÓN DIRECTA B2B]**

**Especificación técnica para construcción manual de la Figura 10.2:**

1. **Nombre formal del diagrama:** Figura 10.2. Diagrama BPMN 2.0 del proceso principal de registro de demanda, exploración en radar, emparejamiento y negociación directa B2B.
2. **Tipo de notación o estándar:** BPMN 2.0 (OMG / ISO/IEC 19510:2013).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.3**.
4. **Capítulo y subsección exacta:** Capítulo 10, Subsección 10.2.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 10.2.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Pools y Lanes:** Pool 1: *Comprador Comercial (HORECA / Verdulería)*; Pool 2: *Plataforma AgroMatch* (Lanes: *Catálogo y Radar MapRadar*, *Dashboard y Motor de Matching*, *Mensajería Realtime Supabase*); Pool 3: *Productor Agrícola*.
   - **Evento de inicio:** Comprador necesita abastecerse de productos hortofrutícolas en Ñuble.
   - **Compuerta exclusiva de entrada ("¿Encuentra lote en Catálogo / Mapa?"):**
     - *Rama A (Exploración directa):* Consulta `MapRadar` (geolocalización o fallback Chillán `-36.6066, -72.1034`) y catálogo -> selecciona lote -> presiona "Contactar".
     - *Rama B — Subproceso 2.1: Publicación de Orden de Demanda:* Ingresa producto, kilos deseados y precio máximo/kg -> valida con `validatePurchaseOrder` -> inserta en `purchase_orders` -> aparece en "Radar de Demanda" del productor y en "Ofertas Recomendadas" del comprador.
   - **Subproceso 2.2: Emparejamiento Comercial (Matching):**
     - Mostrar explícitamente en anotación BPMN el estado actual vs. objetivo: *Actual (MVP)*: cruce por nombre (`includes`) y `price_per_kg <= max_price_per_kg`; *Objetivo (Fase B)*: invocación RPC `get_b2b_matches_preview` con distancia Haversine (40 %), precio (40 %) y volumen (20 %).
     - Compuerta XOR "¿Existe coincidencia aceptada por alguna parte?" (No -> espera nueva oferta/demanda; Sí -> acción "¡Hacer Match!" / "Contactar").
   - **Subproceso 2.3: Apertura de Sala y Negociación en Tiempo Real:** Verifica si existe sala previa en `chats` -> compuerta XOR (Existe -> abre `chatId`; No existe -> inserta fila en `chats` verificando `producer_id <> client_id`) -> suscripción a canal WebSocket `postgres_changes` sobre `messages` -> intercambio iterativo de mensajes validados (`validateChatMessage`, $\le 2.000$ caracteres) -> compuerta XOR "¿Acuerdan precio, volumen y entrega?" (No -> cierre sin trato; Sí -> evento intermedio de enlace hacia Proceso 3: Formalización Comercial).
7. **Nivel de detalle esperado:** BPMN Nivel 2 con colaboración multipool, eventos de mensaje entre Comprador y Productor vía plataforma, y anotación de texto diferenciando la regla de matching MVP de la especificación Fase B.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 10.2 ilustra los dos caminos convergentes de descubrimiento comercial en AgroMatch: la exploración espacial directa en el mapa interactivo y la publicación de órdenes de compra que alimentan el emparejamiento bidireccional. Una vez detectada la coincidencia, la plataforma habilita un canal de negociación directa sobre Supabase Realtime que preserva la trazabilidad de la conversación y evita la intervención de acopiadores externos, conduciendo de forma natural a la formalización del acuerdo comercial.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Object Management Group (2011); código real en `src/app/page.tsx`, `src/app/dashboard/page.tsx`, `src/components/MapRadar.tsx` y `src/components/ChatWidget.tsx`; especificación Fase B en `DISEÑO_CORREGIDO_FASE_B.md`.

---

### 10.3 Proceso Principal 3: Formalización de Acuerdo Comercial, Flujo Escrow/Split Pago Objetivo y Disociación Irreversible de Precios

Este proceso representa el núcleo transaccional y de privacidad de la plataforma, distinguiendo claramente los pasos ya implementados en el MVP (registro del acuerdo con consentimiento voluntario) de los pasos diseñados para operación comercial (pago Split vía PSP autorizado, máquina de estados gobernada por RPC y activación del trigger de disociación).

**[INSERTAR FIGURA 10.3 — DIAGRAMA BPMN DEL PROCESO DE FORMALIZACIÓN DE ACUERDO COMERCIAL, FLUJO ESCROW/SPLIT Y DISOCIACIÓN IRREVERSIBLE DE PRECIOS]**

**Especificación técnica para construcción manual de la Figura 10.3:**

1. **Nombre formal del diagrama:** Figura 10.3. Diagrama BPMN 2.0 del proceso principal de formalización de acuerdo comercial, flujo de pago protegido (Split PSP objetivo) y disociación irreversible de precios.
2. **Tipo de notación o estándar:** BPMN 2.0 (OMG / ISO/IEC 19510:2013).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.3**.
4. **Capítulo y subsección exacta:** Capítulo 10, Subsección 10.3.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 10.3.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Pools y Lanes:** Pool 1: *Comprador y Productor (ChatWidget / EscrowAgreementModal)*; Pool 2: *Backend AgroMatch y PostgreSQL* (Lanes: *Gobernanza de Estados RPC*, *Trigger de Disociación Privacidad*); Pool 3: *PSP Externo Autorizado con Split Payments (Proyectado — ej. Fintoc / Webpay Mall)*.
   - **Subproceso 3.1 (Implementado en MVP): Registro de Acuerdo y Consentimiento Ley 21.719** — apertura de `EscrowAgreementModal` desde cabecera del chat -> ingreso de cultivo, calidad, cantidad, precio unitario y unidad -> cálculo automático de `total_amount` -> casilla voluntaria no bloqueante `consent_anonymized_stats` (por defecto `false`) con aviso de irreversibilidad -> inserción en `escrow_transactions` con estado `pending` (`buyer_id <> producer_id`).
   - **Subproceso 3.2 (Diseñado / Proyectado): Pago Split y Máquina de Estados Segura** — redirección a checkout del PSP externo (sin tocar cuentas de AgroMatch) -> webhook verificado actualiza estado `pending -> funds_held` -> productor despacha (`in_transit -> delivered`) -> compuerta exclusiva "¿Comprador confirma recepción conforme?" ->
     - *Rama Disputa:* estado pasa a `disputed` -> mediación administrativa y eventual reembolso.
     - *Rama Conforme:* comprador invoca RPC `complete_escrow_transaction` (con bloqueo `FOR UPDATE`) -> estado pasa a `completed` (estado terminal inmutable) -> PSP ejecuta dispersión *Split* (neto al productor + comisión a AgroMatch).
   - **Subproceso 3.3 (Preparado en Migración Local): Disociación Irreversible de Precios** — activación del trigger `trg_disassociate_escrow_market_price` (`BEFORE UPDATE OF status`) -> compuerta XOR "¿`consent_anonymized_stats = true` y `disassociated_at IS NULL`?" ->
     - *No:* finaliza transacción sin generar registro estadístico.
     - *Sí:* genera sal mensual (`YYYY-MM`), calcula `producer_pseudo_hash` y `buyer_pseudo_hash` con SHA-256 (`pgcrypto`), clasifica `volume_bracket` (`Menor <500`, `Medio 500-2000`, `Mayor >2000`), inserta registro sin FK ni PII en `market_prices_anonymized` y sella `disassociated_at` para idempotencia.
   - **Eventos de fin:** Acuerdo liquidado (con o sin aporte estadístico disociado) o acuerdo cancelado/resuelto en disputa.
7. **Nivel de detalle esperado:** BPMN Nivel 2 con demarcación visual explícita (por ejemplo mediante artefactos de grupo discontinuo) entre el tramo implementado en MVP (`Subproceso 3.1`), el tramo preparado en migración SQL local (`Subproceso 3.3`) y el tramo proyectado post-MVP (`Subproceso 3.2`).
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 10.3 detalla el ciclo de vida transaccional y de privacidad de un acuerdo comercial en AgroMatch. El diseño separa estrictamente la gestión del flujo monetario —delegada en la arquitectura objetivo a un proveedor de pagos autorizado con *Split Payments* para evitar custodia directa de fondos de terceros— del proceso automatizado de disociación en PostgreSQL, el cual solo se ejecuta ante transición idempotente al estado `completed` y consentimiento explícito otorgado conforme a la Ley N.° 21.719.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Object Management Group (2011); `src/components/EscrowAgreementModal.tsx`, `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`, `DISEÑO_CORREGIDO_FASE_B.md` y `AUDITORIA_ADVERSARIAL_MODELO_ECONOMICO_AGROMATCH.md`.

---

### 10.4 Proceso Principal 4: Consulta de Pizarra Colaborativa de Precios Reales y Sincronización Secundaria ODEPA

Este cuarto proceso formaliza los dos canales de inteligencia de mercado de la plataforma, evidenciando la separación arquitectónica obligatoria entre la fuente primaria comunitaria (sujeta a $k$-anonimato) y la referencia secundaria opcional de ODEPA.

**[INSERTAR FIGURA 10.4 — DIAGRAMA BPMN DEL PROCESO DE CONSULTA DE PIZARRA COLABORATIVA DE PRECIOS REALES Y SINCRONIZACIÓN SECUNDARIA ODEPA]**

**Especificación técnica para construcción manual de la Figura 10.4:**

1. **Nombre formal del diagrama:** Figura 10.4. Diagrama BPMN 2.0 del proceso de consulta de Pizarra Colaborativa de Precios Reales y sincronización secundaria opcional ODEPA.
2. **Tipo de notación o estándar:** BPMN 2.0 (OMG / ISO/IEC 19510:2013).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.3**.
4. **Capítulo y subsección exacta:** Capítulo 10, Subsección 10.4.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 10.4.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Flujo A (Pool Usuario + Pool AgroMatch Web/API + Pool PostgreSQL RPC) — Subproceso 4.1: Consulta Protegida de Pizarra Colaborativa:** Usuario ingresa a `/` o cambia filtros (`crop`, `location`, `days` en `{7, 30, 90, 365}`) -> `PricePanel` / `GET /api/market-prices/collaborative` valida y acota filtros (`validateCollaborativeFilters`) -> invoca exclusivamente las RPC `get_collaborative_market_metrics` y `get_collaborative_price_history` (nunca `SELECT` directo a `market_prices_anonymized`) -> en PostgreSQL: promedia primero por productor independiente (1 voto/productor) -> compuerta XOR "¿Cumple $k \ge 3$ productores y $\ge 2$ compradores a nivel Comunal?" (Sí -> redondea a CLP 10 y devuelve ámbito `Comunal`; No -> evalúa fallback `Regional` con mismo umbral; si tampoco cumple -> suprime grupo y UI despliega aviso de privacidad). Incluir compuerta de manejo de error `PGRST202` (`migrationPending`).
   - **Flujo B (Evento de inicio temporizador / Vercel Cron + Pool Endpoint `/api/sync-market` + Pool API Externa ODEPA CKAN) — Subproceso 4.2: Sincronización Secundaria Opcional ODEPA:** Disparo programado con cabecera `Authorization: Bearer <CRON_SECRET>` -> validación *fail-closed* y comparación `timingSafeEqual` -> compuerta XOR "¿Autorizado?" (No -> HTTP 401/503) -> consulta HTTPS a `datos.odepa.gob.cl` con timeout 10 s y límite 100 registros -> validación y normalización (`toPrice`, `toText`, descarte de inválidos) -> `upsert` en `official_market_prices` -> visualización aislada en `MarketPanel.tsx` con etiqueta *"Referencia Secundaria Opcional"*.
7. **Nivel de detalle esperado:** BPMN Nivel 2 con dos subprocesos claramente separados (sin mezcla de datos entre ambos) y evento de inicio de temporizador (*Timer Start Event*) en la rama ODEPA.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 10.4 evidencia la decisión arquitectónica adoptada tras la revisión de Fase B: la Pizarra Colaborativa opera como fuente primaria de referencia comercial mediante agregaciones seguras en base de datos que suprimen automáticamente cualquier grupo bajo el umbral de $k$-anonimato ($k \ge 3$ productores y $\ge 2$ compradores), mientras que la ingesta programada desde ODEPA se mantiene aislada como referencia secundaria opcional protegida contra fallos externos y accesos no autorizados.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Object Management Group (2011); `src/app/api/market-prices/collaborative/route.ts`, `src/lib/collaborativePriceService.ts`, `src/app/api/sync-market/route.ts`, `src/components/CollaborativePriceBoard.tsx`, `src/components/MarketPanel.tsx` y `20261114000001_collaborative_price_board_privacy.sql`.

---

## CAPÍTULO 11. DISEÑO Y ARQUITECTURA DE LA SOLUCIÓN

*(Este capítulo satisface íntegramente los indicadores **2.1.2.4**, **2.1.2.6**, **2.1.2.7** y **2.1.2.8** de la rúbrica oficial).*

### 11.1 Modelamiento UML de Casos de Uso (Indicador 2.1.2.4)

El sistema interactúa con cinco actores claramente diferenciados: **Visitante Anónimo**, **Productor Agrícola**, **Comprador Comercial (HORECA / Minorista)**, **Administrador** y dos actores de sistema externos (**Planificador Vercel Cron / API ODEPA** y **PSP Externo con Split Payments [Proyectado]**).

**[INSERTAR FIGURA 11.1 — DIAGRAMA UML DE CASOS DE USO DEL SISTEMA AGROMATCH]**

**Especificación técnica para construcción manual de la Figura 11.1:**

1. **Nombre formal del diagrama:** Figura 11.1. Diagrama UML de Casos de Uso del sistema AgroMatch.
2. **Tipo de notación o estándar:** UML 2.5.1 (Unified Modeling Language — Diagrama de Casos de Uso, OMG).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.4** (Diagramas UML de casos de uso y componentes).
4. **Capítulo y subsección exacta:** Capítulo 11, Subsección 11.1.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 11.1.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Actores primarios (izquierda):** *Visitante Anónimo*, *Productor Agrícola* (hereda capacidades de consulta pública de Visitante), *Comprador Comercial* (hereda de Visitante), *Administrador*.
   - **Actores secundarios (derecha):** *Planificador Cron (Vercel)*, *API Datos Abiertos ODEPA*, *PSP Externo Split (Proyectado)*.
   - **Límite del sistema (`AgroMatch WebApp`):** Agrupar casos de uso en cinco paquetes visuales o zonas claras:
     - *Gestión de Identidad y Privacidad:* CU-01 Registrarse / Iniciar Sesión; CU-02 Editar Perfil y Avatar; CU-03 Eliminar Cuenta Definitivamente (Zona de Peligro).
     - *Oferta, Catálogo y Radar:* CU-04 Explorar Catálogo Público y Radar Geoespacial; CU-05 Publicar / Editar / Eliminar Cosecha (`<<include>>` CU-05a Validar Datos e Imagen; `<<extend>>` CU-05b Fijar Ubicación GPS).
     - *Demanda, Matching y Comunicación:* CU-06 Publicar / Cancelar Orden de Compra; CU-07 Visualizar Radar de Demanda / Ofertas Recomendadas (Matching); CU-08 Negociar vía Chat Directo en Tiempo Real.
     - *Transacciones y Precios:* CU-09 Formalizar Acuerdo Comercial (`<<extend>>` CU-09a Otorgar Consentimiento Estadístico Ley 21.719; `<<extend>>` CU-09b Ejecutar Pago Split PSP [Proyectado]); CU-10 Consultar Pizarra Colaborativa de Precios Reales; CU-11 Consultar Referencia Secundaria ODEPA; CU-12 Sincronizar Precios ODEPA (`/api/sync-market`).
     - *Moderación:* CU-13 Administrar y Eliminar Usuarios/Cosechas.
   - **Relaciones:** Asociaciones actor–caso de uso, relaciones `<<include>>` y `<<extend>>` correctamente orientadas, y estereotipo visual o nota indicando `[Proyectado]` en CU-09b.
7. **Nivel de detalle esperado:** Nivel de sistema completo cubriendo todos los roles implementados y los límites de alcance del proyecto.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 11.1 representa el alcance funcional completo de AgroMatch desde la perspectiva de sus actores. Se aprecia la asimetría deliberada de capacidades entre productores (orientados a la publicación georreferenciada de cosechas y captura de demanda) y compradores comerciales (orientados a la búsqueda territorial y emisión de órdenes de compra), convergiendo ambos perfiles en la mensajería directa, la formalización de acuerdos con consentimiento voluntario de privacidad y el consumo de inteligencia de precios.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Object Management Group (2017); rutas y componentes verificados en `src/app/` y `src/components/`.

---

### 11.2 Modelamiento UML de Componentes del Sistema (Indicador 2.1.2.4)

La arquitectura modular del código fuente de AgroMatch se organiza en componentes cohesivos con interfaces bien definidas, separando presentación, lógica pura de dominio, rutas backend y persistencia.

**[INSERTAR FIGURA 11.2 — DIAGRAMA UML DE COMPONENTES DEL SISTEMA AGROMATCH]**

**Especificación técnica para construcción manual de la Figura 11.2:**

1. **Nombre formal del diagrama:** Figura 11.2. Diagrama UML de Componentes del sistema AgroMatch.
2. **Tipo de notación o estándar:** UML 2.5.1 (Diagrama de Componentes con interfaces provistas/requeridas y dependencias `<<use>>`, OMG).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.4**.
4. **Capítulo y subsección exacta:** Capítulo 11, Subsección 11.2.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 11.2.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Paquete `Capa de Presentación (Next.js App Router — src/app & src/components)`:**
     - Páginas: `HomePage (page.tsx)`, `DashboardPage (dashboard/page.tsx)`, `LoginPage (login/page.tsx)`, `ProfilePage (profile/page.tsx)`, `AdminDashboard (admin/page.tsx)`.
     - Componentes: `Sidebar`, `AuthButton`, `PricePanel` (RSC) -> `CollaborativePriceBoard`, `MarketPanel`, `MapRadarWrapper` (lazy `ssr:false`) -> `MapRadar`, `ChatWidget`, `EscrowAgreementModal`.
   - **Paquete `Capa de API Backend (Next.js Route Handlers — src/app/api)`:**
     - `CollaborativePriceAPI (/api/market-prices/collaborative/route.ts)`
     - `OdepaSyncAPI (/api/sync-market/route.ts)`
   - **Paquete `Capa de Lógica de Dominio (src/lib)`:**
     - `collaborativePriceService.ts`
     - `priceCalculations.ts` (motor $k$-anonimato, redondeo y filtros)
     - `validations.ts` (reglas de órdenes, productos, roles y chat)
     - `imageUpload.ts` (validación MIME y límite 5 MB)
   - **Paquete `Capa de Infraestructura y Adaptadores (src/infrastructure)`:**
     - `supabaseClient.ts` (cliente público anon/JWT)
     - Cliente administrativo efímero (`service_role` exclusivamente dentro de `OdepaSyncAPI`).
   - **Paquete `Servicios Externos y BaaS`:**
     - `Supabase Platform` (subcomponentes: `GoTrue Auth`, `PostgREST / RPC`, `PostgreSQL + RLS`, `Realtime WSS`, `Storage Buckets`), `ODEPA CKAN API`, `OpenStreetMap Tile Service`, y componente con estereotipo `<<proyectado>>` `PSP Split Payments Gateway`.
   - **Dependencias clave:** `PricePanel` y `CollaborativePriceAPI` usan `collaborativePriceService` -> `priceCalculations` -> `Supabase RPC`; `ChatWidget` instancia `EscrowAgreementModal` y se suscribe a `Realtime WSS`; `DashboardPage` usa `validations` e `imageUpload`; `OdepaSyncAPI` consume `ODEPA CKAN API` y escribe vía `service_role` en `official_market_prices`.
7. **Nivel de detalle esperado:** Nivel detallado fiel a los nombres reales de módulos y archivos del repositorio (`src/`), incluyendo estereotipos `<<Server Component>>`, `<<Client Component>>`, `<<API Route>>` y `<<Proyectado>>`.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 11.2 expone la descomposición modular efectiva del código fuente de AgroMatch. La separación estricta entre la capa de interfaz reactiva, las utilidades puras de dominio en `src/lib` (cubiertas por pruebas unitarias en Vitest) y los endpoints de servidor garantiza que ninguna credencial privilegiada sea empaquetada en el cliente y que la consulta de la Pizarra Colaborativa transite exclusivamente por funciones RPC agregadas en PostgreSQL.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Object Management Group (2017); estructura verificada del repositorio `c:\Users\maxgu\OneDrive\Escritorio\AGROMATCH\agromatch\src`.

---

### 11.3 Topología de Comunicación y Patrones de Red (Indicador 2.1.2.6)

La topología de comunicaciones de AgroMatch se organiza en **tres anillos lógicos de seguridad y transporte cifrado**, diseñados para operar con baja latencia y resiliencia ante conectividad móvil rural 3G/4G LTE en las provincias de Diguillín, Punilla e Itata.

- **Anillo 1 — Acceso Perimetral de Usuarios (Cliente <-> Edge Network):** Los smartphones rurales de productores y equipos de compradores se conectan exclusivamente vía **HTTPS sobre TLS 1.3 (puerto TCP 443)** hacia la red Anycast DNS y el borde de Vercel (nodo regional sudamericano `gru1`, São Paulo), con compresión HTTP automática (Brotli/Gzip) y cabeceras defensivas (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y `Permissions-Policy`). Adicionalmente, el navegador realiza peticiones HTTPS directas de solo lectura a `tile.openstreetmap.org` para teselas cartográficas.
- **Anillo 2 — Comunicación Aplicación <-> BaaS (REST/RPC + WebSockets):** La aplicación Next.js (tanto desde el servidor para SSR/API Routes como desde el cliente autenticado) se comunica con el API Gateway **Kong** de Supabase sobre **HTTPS/TLS (puerto 443)** portando tokens **JWT** emitidos por GoTrue para operaciones CRUD en PostgREST, llamadas RPC (`get_collaborative_market_metrics`, `get_collaborative_price_history`, `delete_own_account`) y subida de imágenes a Storage. En paralelo, `ChatWidget.tsx` mantiene un canal persistente bidireccional sobre **WebSockets Seguros (WSS, puerto 443)** hacia **Supabase Realtime** para propagar eventos `INSERT` de la tabla `messages`.
- **Anillo 3 — Integración Backend Segura y Capa de Datos Interna:** Las operaciones administrativas de sincronización (`/api/sync-market`) se disparan únicamente mediante peticiones HTTPS autorizadas con cabecera `Authorization: Bearer <CRON_SECRET>` desde Vercel Cron (o invocación administrativa autorizada). El endpoint ejecuta una petición saliente **HTTPS GET** (timeout 10 s) hacia `datos.odepa.gob.cl` e inyecta los registros normalizados en PostgreSQL a través de la API administrativa / pooler transaccional **Supavisor (puerto 6543 sobre TLS)** utilizando `SUPABASE_SERVICE_ROLE_KEY`, la cual nunca se expone al navegador. En la arquitectura objetivo, este anillo incorporará además webhooks salientes/entrantes firmados vía HTTPS con el PSP externo de *Split Payments*.

**[INSERTAR FIGURA 11.3 — DIAGRAMA DE TOPOLOGÍA DE COMUNICACIÓN Y PATRONES DE RED DE AGROMATCH]**

**Especificación técnica para construcción manual de la Figura 11.3:**

1. **Nombre formal del diagrama:** Figura 11.3. Diagrama de Topología de Comunicación y Patrones de Red de AgroMatch.
2. **Tipo de notación o estándar:** Diagrama de Topología de Red y Comunicaciones (notación estándar de arquitectura de redes con zonas/anillos de confianza, protocolos, puertos y direcciones de flujo).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.6** (Diagrama y descripción de la topología de comunicación).
4. **Capítulo y subsección exacta:** Capítulo 11, Subsección 11.3.
5. **Ubicación precisa dentro del texto:** Inmediatamente después de la descripción de los tres anillos lógicos de la Subsección 11.3.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Zona Clientes Rurales y Urbanos (Ñuble):** Smartphones 3G/4G LTE (Productores) y Desktop/Móvil (Compradores HORECA/Minoristas).
   - **Anillo 1 (Perímetro Vercel Edge):** Anycast DNS + WAF/DDoS Protection + Vercel Edge Node (`gru1`) + Next.js App Router SSR/Serverless. Flujo entrante rotulado `HTTPS / TLS 1.3 (TCP 443)`. Flujo paralelo desde cliente hacia `OpenStreetMap Tile CDN` (`HTTPS 443`).
   - **Anillo 2 (Servicios Supabase Cloud):** API Gateway `Kong`, `GoTrue Auth (JWT)`, `PostgREST / RPC`, `Supabase Realtime` y `Supabase Storage`. Flujos diferenciados: `HTTPS REST/RPC + JWT (TCP 443)` y `WSS Bidireccional Realtime (TCP 443)`.
   - **Anillo 3 (Integración Backend y Persistencia Privada):** `Vercel Cron -> /api/sync-market` (`Bearer CRON_SECRET`), enlace saliente `HTTPS GET (timeout 10s)` hacia `API CKAN ODEPA (datos.odepa.gob.cl)`, enlace interno `Supavisor Connection Pooler (TCP 6543 / TLS)` hacia `PostgreSQL + RLS`, y bloque punteado `[Proyectado]` `PSP Split Payments (HTTPS REST + Webhooks HMAC)`.
7. **Nivel de detalle esperado:** Nivel técnico de red especificando protocolos (`HTTPS/TLS 1.3`, `WSS`, `TCP 443`, `TCP 6543`), mecanismos de autenticación por enlace (`JWT`, `Bearer CRON_SECRET`, `service_role`, `anon`) y fronteras de confianza.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 11.3 sintetiza la topología de comunicaciones en tres anillos concéntricos de seguridad. Esta segmentación aísla el tráfico público de usuarios rurales —optimizado mediante compresión Edge y transporte cifrado TLS 1.3— respecto de las credenciales privilegiadas del proceso ETL backend y del motor relacional PostgreSQL, mitigando exposiciones de secretos y garantizando mensajería instantánea sobre canales WSS.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** `next.config.ts`, `src/app/api/sync-market/route.ts`, `src/components/ChatWidget.tsx`, `src/components/MapRadar.tsx`, Supabase Inc. (2026) y Vercel Inc. (2026).

---

### 11.4 Diseño de Infraestructura Física y Tecnológica Cloud (Indicador 2.1.2.7)

AgroMatch prescinde de servidores locales físicos (*on-premise*) y adopta una infraestructura elástica 100 % *Cloud-Native* organizada en **cuatro niveles (tiers)** verificables:

1. **Nivel 1 — Terminales Físicos de Usuario Final:** Smartphones de gama de entrada y media en zonas rurales (procesador ARM64, $\ge 2$ GB RAM, receptor A-GPS integrado y navegador compatible con ES2017+/HTML5 Geolocation) y estaciones de trabajo de escritorio/portátiles de compradores comerciales y administradores (x86_64/ARM64, $\ge 4$ GB RAM).
2. **Nivel 2 — Infraestructura de Cómputo Serverless y Distribución CDN (Vercel Cloud):** Red global de nodos Edge para activos estáticos y cabeceras HTTP, combinada con funciones serverless efímeras en runtime Node.js 20.x con escalado horizontal automático según concurrencia y asignación dinámica de memoria (hasta 1.024 MB por función en plan estándar/Pro) para SSR y API Routes.
3. **Nivel 3 — Infraestructura Administrada de Persistencia y Servicios BaaS (Supabase Cloud sobre AWS):** Clúster administrado sobre infraestructura Amazon Web Services equipado con instancias de cómputo dedicadas (arquitectura AWS Graviton ARM64), almacenamiento en estado sólido **SSD NVMe** con cifrado en reposo **AES-256**, respaldos automatizados (diarios / PITR en plan Pro), servicio de identidad GoTrue, pooler Supavisor y almacenamiento de objetos compatible con **AWS S3** para los buckets `avatars` y `product-images`.
4. **Nivel 4 — Infraestructura Institucional y de Terceros Externa:** Servidores públicos del Ministerio de Agricultura de Chile (portal CKAN de ODEPA), infraestructura CDN de teselas de OpenStreetMap y, en fase comercial futura, infraestructura certificada PCI-DSS / bancaria del Proveedor de Servicios de Pago (Fintoc / Transbank Webpay Plus Mall) y plataforma de facturación electrónica del SII.

**[INSERTAR FIGURA 11.4 — DIAGRAMA DE DISEÑO DE INFRAESTRUCTURA FÍSICA Y TECNOLÓGICA CLOUD DE AGROMATCH]**

**Especificación técnica para construcción manual de la Figura 11.4:**

1. **Nombre formal del diagrama:** Figura 11.4. Diagrama de Diseño de Infraestructura Física y Tecnológica Cloud de AgroMatch.
2. **Tipo de notación o estándar:** Diagrama de Despliegue UML 2.5.1 / Diagrama de Infraestructura Cloud (nodos físicos/virtuales, entornos de ejecución y artefactos desplegados).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.7** (Diagrama de diseño de infraestructura).
4. **Capítulo y subsección exacta:** Capítulo 11, Subsección 11.4.
5. **Ubicación precisa dentro del texto:** Inmediatamente después de la enumeración de los cuatro niveles de infraestructura de la Subsección 11.4.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Nivel 1 (Nodos Cliente):** Dispositivo Móvil Productor (`ARM64`, `>= 2 GB RAM`, `Chip A-GPS`, `Navegador Web`) y Estación Comprador/Admin (`x86_64`, `>= 4 GB RAM`, `Navegador Web`).
   - **Nivel 2 (Nube Vercel):** `Edge CDN (Brotli/Gzip, TLS 1.3)` + `Serverless Compute (Node.js 20.x, autoescalado)` alojando el artefacto `Next.js 16.3 Build` + `Vercel Cron Scheduler` + `Encrypted Environment Secrets`.
   - **Nivel 3 (Nube Supabase / AWS):** `Kong API Gateway`, `GoTrue Auth Server`, `Realtime Engine`, `Supavisor Pooler`, `PostgreSQL Instance (AWS Graviton ARM64, SSD NVMe, AES-256, Backups/PITR)` y `Object Storage S3-Compatible (buckets: avatars, product-images)`.
   - **Nivel 4 (Infraestructura Externa):** `Servidores MINAGRI / ODEPA CKAN`, `Servidores Teselas OpenStreetMap` y bloque punteado `[Fase Comercial]` `Infraestructura PSP Split + SII`.
7. **Nivel de detalle esperado:** Nivel de despliegue físico-lógico especificando capacidades de hardware cliente, servicios cloud administrados, cifrado en reposo/tránsito y regiones/componentes de respaldo.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 11.4 detalla la infraestructura elástica en cuatro niveles que soporta la operación de AgroMatch. Delegar el cómputo perimetral en Vercel y la persistencia relacional cifrada en Supabase sobre AWS elimina costos fijos de administración de servidores físicos, asegura alta eficiencia en terminales móviles rurales y permite escalar capacidad vertical y horizontalmente en proporción directa al crecimiento comercial.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** `entregable 2.docx` (Fase II, sección 1.b), `package.json`, Supabase Inc. (2026) y Vercel Inc. (2026).

---

### 11.5 Arquitectura General de la Solución: Infraestructura TI, Software y Hardware (Indicador 2.1.2.8)

Con el fin de integrar en una única vista holística los componentes de **hardware**, **software** e **infraestructura TI**, la arquitectura general de AgroMatch articula cuatro capas lógicas montadas sobre la infraestructura cloud descrita: (1) Capa de Presentación e Interfaz Responsiva, (2) Capa de Lógica de Negocio y Dominio, (3) Capa de Servicios e Integración Backend, y (4) Capa de Persistencia, Privacidad y Seguridad de Datos, conectadas transversalmente con los terminales físicos de usuario y los proveedores externos.

**[INSERTAR FIGURA 11.5 — DIAGRAMA DE ARQUITECTURA GENERAL DE LA SOLUCIÓN AGROMATCH (INFRAESTRUCTURA TI, SOFTWARE Y HARDWARE)]**

**Especificación técnica para construcción manual de la Figura 11.5:**

1. **Nombre formal del diagrama:** Figura 11.5. Diagrama de Arquitectura General de la Solución AgroMatch (especificando componentes de infraestructura TI, software y hardware).
2. **Tipo de notación o estándar:** Diagrama de Arquitectura Multicapa (estilo C4 Contenedores extendido / vista integral Hardware–Infraestructura TI–Software).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.8** (Diagrama de arquitectura, especificando componentes de infraestructura TI, software y hardware).
4. **Capítulo y subsección exacta:** Capítulo 11, Subsección 11.5.
5. **Ubicación precisa dentro del texto:** Inmediatamente después del párrafo introductorio de la Subsección 11.5 y antes de la Subsección 11.6.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Bloque Hardware de Usuario y Desarrollo:** Smartphones rurales ARM64 (GPS + 3G/4G), PCs/Laptops compradores x86_64, Estación de Desarrollo x86_64 (16 GB RAM, Git/Vitest).
   - **Bloque Software — Capa 1 (Presentación):** Next.js 16.3 App Router, React 19.2, TailwindCSS v4 (`HomePage`, `DashboardPage`, `ProfilePage`, `AdminPage`, `PricePanel` / `CollaborativePriceBoard`, `MarketPanel`, `MapRadarWrapper` / `MapRadar` con Leaflet 1.9.4, `ChatWidget`, `EscrowAgreementModal`).
   - **Bloque Software — Capa 2 (Dominio):** `priceCalculations.ts` (regla $k \ge 3$ y redondeo CLP 10), `collaborativePriceService.ts`, `validations.ts`, `imageUpload.ts`, motor de matching (marcar: *básico en cliente actual / geodésico Haversine proyectado Fase B*).
   - **Bloque Software — Capa 3 (Integración y APIs):** `/api/market-prices/collaborative`, `/api/sync-market` (protegido con `CRON_SECRET`), adaptador `supabaseClient.ts`, webhooks PSP `[Proyectado]`.
   - **Bloque Infraestructura TI — Capa 4 (Persistencia, Seguridad y Cloud):** Vercel Edge Network + Serverless Node.js 20.x; Supabase Cloud (AWS Graviton, SSD NVMe AES-256, GoTrue Auth, Kong, Supavisor, Realtime WSS, Storage S3, PostgreSQL con RLS, triggers `SECURITY DEFINER` y RPC agregadas).
   - **Bloque Servicios Externos:** ODEPA CKAN API (referencia secundaria), OpenStreetMap Tiles, y en línea punteada `[Proyectado]` PSP Split (Fintoc/Webpay Mall) + SII (`DTE 43`).
   - **Banda transversal de Calidad, Seguridad y Observabilidad:** TLS 1.3, RLS, TypeScript Strict, Vitest 4.1.12, ESLint 9, GitHub/Git CI-CD.
7. **Nivel de detalle esperado:** Vista arquitectónica integral de alto y medio nivel que haga explícita la correspondencia entre hardware, capas de software e infraestructura TI, diferenciando mediante leyenda visual lo **implementado** de lo **proyectado**.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 11.5 presenta la vista arquitectónica unificada de AgroMatch, integrando los dispositivos de hardware en terreno, las cuatro capas de software implementadas en TypeScript sobre Next.js y la infraestructura TI administrada en Vercel y Supabase. La demarcación explícita entre los componentes operativos del MVP y los módulos proyectados de pagos *Split* y matching geodésico backend proporciona trazabilidad transparente entre el estado actual del prototipo y su hoja de ruta evolutiva.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Inspección directa del repositorio (`package.json`, `src/`, `supabase/migrations/`), `DISEÑO_CORREGIDO_FASE_B.md` y `entregable 2.docx`.

### 11.6 Contraste de Veracidad: Estado Real del Código Fuente vs. Documentación Previa

En cumplimiento estricto de la regla crítica de no confundir diseño con implementación, la Tabla 11.1 documenta las discrepancias detectadas durante la auditoría directa del repositorio frente a descripciones contenidas en entregables académicos anteriores.

**Tabla 11.1.** *Auditoría de contraste entre entregables previos y el código fuente real de AgroMatch.*

| Componente / Afirmación en Documentos Previos | Realidad Verificada en el Repositorio (`src/` y `supabase/`) | Acción Documental Adoptada en este Informe |
|---|---|---|
| `Entregable 2` (Tabla 3): `MarketPanel.tsx` gestiona publicación de lotes, órdenes y algoritmo de matching. | **Inexacto:** `MarketPanel.tsx` renderiza exclusivamente el panel secundario de referencia ODEPA (`official_market_prices`). La gestión de lotes, órdenes y matching reside en `src/app/dashboard/page.tsx`. | Corregido en Capítulos 9, 10 y 11 según el código real. |
| `Evaluacion3_INACAP.pptx`: "Tutorial guiado integrado en la app desde el registro hasta la primera publicación". | **No encontrado en `src/`:** No existe componente de recorrido/tutorial interactivo codificado en el repositorio actual. | Registrado como funcionalidad diseñada/pendiente en Anexo C. |
| `EscrowAgreementModal.tsx` y diapositivas: "Pago protegido / fondos retenidos en custodia Escrow". | **Solo registro `pending`:** Inserta fila en `escrow_transactions` sin pasarela financiera, sin movimiento de dinero y sin RPC de liberación desplegado. | Descrito explícitamente como parcialmente implementado; corrección de texto marcada como obligatoria pre-producción (`RNF-10`). |
| `Entregable 2`: "Extensión PostGIS activa para cálculo de distancias geográficas". | **No activada aún:** Las migraciones locales usan columnas `latitude`/`longitude` numéricas y `MapRadar.tsx` renderiza marcadores Leaflet sin consultas PostGIS; el diseño Fase B propone fórmula Haversine en PL/pgSQL. | Se describe PostGIS como capacidad futura del motor PostgreSQL y no como funcionalidad ya implementada. |
| `Entregable 2`: "LCP < 1,8 s en 4G y respuesta caché < 50 ms". | **Objetivo no medido empíricamente:** No existen reportes de Lighthouse ni trazas de telemetría real en el repositorio; además, `force-dynamic` en `page.tsx` anula `revalidate = 300` de `PricePanel.tsx`. | Reclasificado como meta objetivo de KPI/SLA y no como resultado medido (Capítulo 13). |

---

## CAPÍTULO 12. MODELO DE DATOS Y DICCIONARIO DE DATOS

*(Este capítulo satisface íntegramente el indicador **2.1.2.5**: "Diagrama del modelo de datos y diccionario de datos").*

### 12.1 Modelo Entidad-Relación (MER) y Evolución del Esquema PostgreSQL

El modelo de datos de AgroMatch opera en PostgreSQL (Supabase) y refleja tres estados bien delimitados que deben distinguirse con claridad técnica:

1. **Núcleo relacional operativo (en código y Supabase remoto):** `profiles`, `products`, `purchase_orders`, `chats`, `messages` y `official_market_prices`.
2. **Extensión transaccional y de privacidad preparada localmente (`supabase/migrations/20261022000000_*.sql` y `20261114000001_collaborative_price_board_privacy.sql`):** `escrow_transactions` y `market_prices_anonymized` (sin claves foráneas hacia usuarios ni transacciones para asegurar disociación irreversible).
3. **Evolución diseñada en Fase B (`DISEÑO_CORREGIDO_FASE_B.md`, pendiente de implementación):** extensión geodésica de `purchase_orders` (`delivery_commune`, `delivery_latitude`, `delivery_longitude`), tabla `business_matches` y depuración de la tabla huérfana *legacy* `transactions` (verificada con 0 registros en auditoría previa).

**[INSERTAR FIGURA 12.1 — DIAGRAMA DEL MODELO ENTIDAD-RELACIÓN (MER) DE AGROMATCH]**

**Especificación técnica para construcción manual de la Figura 12.1:**

1. **Nombre formal del diagrama:** Figura 12.1. Diagrama del Modelo Entidad-Relación (MER) en notación Crow's Foot de AgroMatch (PostgreSQL).
2. **Tipo de notación o estándar:** Modelo Entidad-Relación Físico-Lógico en notación Ingeniería de Información (*Crow's Foot*), especificando PK, FK, tipos de datos y cardinalidades.
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.2.5** (Diagrama del modelo de datos y diccionario de datos).
4. **Capítulo y subsección exacta:** Capítulo 12, Subsección 12.1.
5. **Ubicación precisa dentro del texto:** Inmediatamente después de la explicación de los tres estados del esquema en la Subsección 12.1 y antes del Diccionario de Datos (Subsección 12.2).
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Entidades operativas principales:**
     - `auth.users` (esquema Supabase Auth) `1 --- 1` `profiles` (`id PK/FK`, `full_name`, `role`, `avatar_url`, `created_at`).
     - `profiles` `1 --- 0..*` `products` (`id PK`, `producer_id FK`, `name`, `description`, `price_per_kg`, `stock_kg`, `image_url`, `latitude`, `longitude`, `created_at`).
     - `profiles` `1 --- 0..*` `purchase_orders` (`id PK`, `client_id FK`, `product_name`, `desired_kg`, `max_price_per_kg`, `created_at`, + atributos punteados Fase B: `delivery_commune`, `delivery_latitude`, `delivery_longitude`).
     - `profiles` (como `producer_id` y `client_id`) y `products` (`product_id`) `1 --- 0..*` `chats` (`id PK`, `product_id FK`, `producer_id FK`, `client_id FK`, `created_at`).
     - `chats` `1 --- 0..*` `messages` (`id PK`, `chat_id FK`, `sender_id FK`, `content`, `created_at`).
     - Entidad independiente de referencia secundaria: `official_market_prices` (`id PK`, `source`, `source_dataset`, `product_name`, `variety`, `quality`, `market`, `region`, `min_price`, `max_price`, `avg_price`, `unit`, `record_date`, `retrieved_at`).
   - **Entidades de Privacidad y Escrow (migración local preparada):**
     - `escrow_transactions` (`id PK`, `product_id FK`, `buyer_id FK`, `producer_id FK`, `crop_type`, `quality_grade`, `unit`, `quantity_units`, `price_per_unit`, `total_amount GENERATED`, `commune`, `region`, `status`, `consent_anonymized_stats`, `disassociated_at`, `created_at`, `updated_at`, `completed_at`).
     - `market_prices_anonymized` (`id PK`, `crop_type`, `quality_grade`, `price_per_unit`, `volume_bracket`, `unit`, `commune`, `region`, `producer_pseudo_hash`, `buyer_pseudo_hash`, `transaction_date`, `created_at`) — **RELACIÓN EXPLÍCITAMENTE DISCONTINUA SIN CLAVE FORÁNEA** rotulada `<<disociación irreversible vía trigger>>` desde `escrow_transactions`.
   - **Entidad diseñada Fase B (recuadro punteado `[Diseñada]`):**
     - `business_matches` (`id PK`, `order_id FK`, `product_id FK`, `client_id FK`, `producer_id FK`, `score_pct`, `distance_km`, `price_diff_pct`, `status`, `created_at`).
7. **Nivel de detalle esperado:** Nivel físico PostgreSQL completo con cardinalidades exactas, llaves primarias/foráneas y distinción visual (color o línea punteada) entre entidades operativas, migración preparada y diseño Fase B.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 12.1 muestra el modelo relacional normalizado de AgroMatch en PostgreSQL. Destaca como decisión arquitectónica crítica la ruptura deliberada de integridad referencial entre `escrow_transactions` y `market_prices_anonymized`: la ausencia total de claves foráneas o identificadores directos de usuario permite ejecutar la disociación irreversible exigida por la Ley N.° 21.719, mientras que los hashes salados de rotación mensual habilitan el cómputo estricto de $k$-anonimato por productor independiente en funciones RPC.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** `supabase/migrations/20261022000000_market_prices_anonymized_and_escrow.sql`, `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql`, consultas verificadas en `src/` y `DISEÑO_CORREGIDO_FASE_B.md`.

---

### 12.2 Diccionario de Datos (Indicador 2.1.2.5)

Las Tablas 12.1 a 12.9 documentan el diccionario de datos completo de las entidades del sistema, seguido de las políticas RLS, triggers y funciones RPC (Tabla 12.10).

**Tabla 12.1.** *Diccionario de datos — Entidad `public.profiles` (Operativa).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK`, `FK -> auth.users(id)` | Identificador único del usuario sincronizado con Supabase Auth. |
| `full_name` | `TEXT` | `NOT NULL` (validado en app) | Nombre completo del productor, comprador o administrador. |
| `role` | `TEXT` | `'cliente' \| 'productor' \| 'admin'` | Rol funcional; el registro público restringe a `'cliente'` o `'productor'`. |
| `avatar_url` | `TEXT` | Nullable | URL pública en bucket `avatars` o respaldo generado por iniciales. |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Fecha y hora UTC de creación del perfil. |

**Tabla 12.2.** *Diccionario de datos — Entidad `public.products` (Operativa).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador único del lote de cosecha publicado. |
| `producer_id` | `UUID` | `FK -> profiles(id)`, `NOT NULL` | Titular productor propietario del lote. |
| `name` | `TEXT` | `NOT NULL` ($\le 100$ car. en app) | Nombre del cultivo/producto ofrecido. |
| `description` | `TEXT` | Nullable ($\le 1.000$ car. en app) | Detalle comercial del lote (variedad, calibre, cosecha). |
| `price_per_kg` | `NUMERIC` | `> 0` (validado en app) | Precio unitario ofertado en CLP por kilogramo. |
| `stock_kg` | `NUMERIC` | `>= 0` (validado en app) | Volumen disponible en kilogramos. |
| `image_url` | `TEXT` | Nullable | URL pública de imagen validada en bucket `product-images`. |
| `latitude` | `DOUBLE PRECISION` | Nullable | Latitud WGS84 capturada vía GPS predial. |
| `longitude` | `DOUBLE PRECISION` | Nullable | Longitud WGS84 capturada vía GPS predial. |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Marca temporal de publicación del lote. |

**Tabla 12.3.** *Diccionario de datos — Entidad `public.purchase_orders` (Operativa + Extensión Fase B).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador de la orden de demanda publicada por un comprador. |
| `client_id` | `UUID` | `FK -> profiles(id)`, `NOT NULL` | Comprador comercial que emite la solicitud. |
| `product_name` | `TEXT` | `NOT NULL` ($\le 100$ car.) | Cultivo requerido por el comprador. |
| `desired_kg` | `NUMERIC` | `> 0` y $\le 1.000.000$ | Cantidad demandada en kilogramos. |
| `max_price_per_kg` | `NUMERIC` | `> 0` y $\le 100.000.000$ | Precio máximo dispuesto a pagar por kilogramo (CLP). |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Fecha y hora de emisión de la demanda. |
| `delivery_commune` *(Fase B)* | `VARCHAR(100)` | `DEFAULT 'Chillán'` | Comuna de entrega para cálculo geodésico real *(diseñado, no aplicado)*. |
| `delivery_latitude` *(Fase B)* | `NUMERIC(10,7)` | `DEFAULT -36.6066` | Latitud del comprador para matching Haversine *(diseñado, no aplicado)*. |
| `delivery_longitude` *(Fase B)* | `NUMERIC(10,7)` | `DEFAULT -72.1034` | Longitud del comprador para matching Haversine *(diseñado, no aplicado)*. |

**Tabla 12.4.** *Diccionario de datos — Entidades `public.chats` y `public.messages` (Operativas).*

| Tabla | Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|---|
| `chats` | `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador único de la sala de negociación bilateral. |
| `chats` | `product_id` | `UUID` | `FK -> products(id)`, Nullable | Lote de cosecha asociado al origen de la conversación. |
| `chats` | `producer_id` | `UUID` | `FK -> profiles(id)`, `NOT NULL` | Participante vendedor en la sala. |
| `chats` | `client_id` | `UUID` | `FK -> profiles(id)`, `NOT NULL` | Participante comprador en la sala. |
| `chats` | `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Marca temporal de apertura de sala. |
| `messages` | `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador del mensaje individual. |
| `messages` | `chat_id` | `UUID` | `FK -> chats(id)`, `NOT NULL` | Sala de conversación a la que pertenece el mensaje. |
| `messages` | `sender_id` | `UUID` | `FK -> profiles(id)`, `NOT NULL` | Emisor autenticado del mensaje. |
| `messages` | `content` | `TEXT` | `NOT NULL` (1–2.000 car. en app) | Texto sanitizado de negociación comercial. |
| `messages` | `created_at` | `TIMESTAMPTZ` | `DEFAULT now()` | Marca temporal de envío propagada vía Realtime WSS. |

**Tabla 12.5.** *Diccionario de datos — Entidad `public.official_market_prices` (Operativa — Referencia Secundaria ODEPA).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador del registro histórico oficial. |
| `source` | `TEXT` | `NOT NULL`, `UNIQUE` compuesto | Fuente externa (`'ODEPA'`). |
| `source_dataset` | `TEXT` | `NOT NULL` | Dataset de origen (`'mayoristas_frutas_hortalizas'`). |
| `product_name` | `TEXT` | `NOT NULL`, `UNIQUE` compuesto | Nombre normalizado del producto hortofrutícola. |
| `variety` | `TEXT` | Nullable, `UNIQUE` compuesto | Variedad comercial del producto. |
| `quality` | `TEXT` | Nullable, `UNIQUE` compuesto | Calidad declarada en boletín mayorista. |
| `market` | `TEXT` | `NOT NULL`, `UNIQUE` compuesto | Mercado mayorista de registro (ej. Agro Chillán, Lo Valledor). |
| `region` | `TEXT` | `NOT NULL` | Región administrativa del mercado mayorista. |
| `min_price` / `max_price` / `avg_price` | `NUMERIC` | `>= 0`, `NOT NULL` | Precios mínimo, máximo y promedio normalizados. |
| `unit` | `TEXT` | `DEFAULT '$/kg'` | Unidad comercial del registro ($\le 20$ car.). |
| `record_date` | `DATE` | `NOT NULL`, `UNIQUE` compuesto | Fecha oficial del boletín mayorista (`YYYY-MM-DD`). |

*Nota:* La clave de conflicto `upsert` implementada en `src/app/api/sync-market/route.ts` es `(source, product_name, variety, quality, market, record_date)`.

**Tabla 12.6.** *Diccionario de datos — Entidad `public.escrow_transactions` (Migración local `20261114000001_*.sql`).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador del acuerdo comercial registrado. |
| `product_id` | `UUID` | `FK -> products(id) ON DELETE SET NULL` | Lote de referencia (preserva historial si el lote se borra). |
| `buyer_id` | `UUID` | `FK -> auth.users(id) ON DELETE RESTRICT`, `NOT NULL` | Comprador titular del acuerdo (`buyer_id <> producer_id`). |
| `producer_id` | `UUID` | `FK -> auth.users(id) ON DELETE RESTRICT`, `NOT NULL` | Productor titular de la oferta. |
| `crop_type` | `TEXT` | `NOT NULL` | Cultivo acordado. |
| `quality_grade` | `TEXT` | `NOT NULL`, `DEFAULT 'Primera'` | Grado de calidad pactado. |
| `unit` | `TEXT` | `NOT NULL`, `DEFAULT '$/kg'` | Unidad de medida comercial. |
| `quantity_units` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (quantity_units > 0)` | Cantidad comercial acordada. |
| `price_per_unit` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (price_per_unit > 0)` | Precio unitario pactado en CLP. |
| `total_amount` | `NUMERIC(14,2)` | `GENERATED ALWAYS AS (quantity_units * price_per_unit) STORED` | Monto total calculado automáticamente por PostgreSQL. |
| `commune` / `region` | `TEXT` | `NOT NULL`, defaults `'Chillán'` / `'Ñuble'` | Ámbito territorial de la transacción. |
| `status` | `TEXT` | `CHECK IN ('pending','funds_held','in_transit','delivered','completed','cancelled','disputed')` | Estado de la máquina transaccional (`DEFAULT 'pending'`). |
| `consent_anonymized_stats` | `BOOLEAN` | `NOT NULL`, `DEFAULT false` | Consentimiento explícito voluntario para disociación estadística (Ley 21.719). |
| `disassociated_at` | `TIMESTAMPTZ` | Nullable | Sello de idempotencia que impide duplicar inserciones en pizarra anónima. |
| `created_at` / `updated_at` / `completed_at` | `TIMESTAMPTZ` | `DEFAULT timezone('utc', now())` | Trazabilidad temporal de auditoría. |

**Tabla 12.7.** *Diccionario de datos — Entidad `public.market_prices_anonymized` (Almacén interno disociado, migración `20261114000001_*.sql`).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Identificador técnico interno (sin relación con `escrow_transactions`). |
| `crop_type` | `TEXT` | `NOT NULL` | Cultivo normalizado (`TRIM(INITCAP(...))`). |
| `quality_grade` | `TEXT` | `NOT NULL`, `DEFAULT 'Primera'` | Calidad comercial de la operación disociada. |
| `price_per_unit` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (> 0)` | Precio unitario real cerrado (nunca expuesto directamente al cliente). |
| `volume_bracket` | `TEXT` | `NOT NULL` | Tramo de volumen (`'Menor (<500)'`, `'Medio (500-2000)'`, `'Mayor (>2000)'`). |
| `unit` | `TEXT` | `NOT NULL`, `DEFAULT '$/kg'` | Unidad comercial normalizada. |
| `commune` / `region` | `TEXT` | `NOT NULL` | Granularidad territorial (sin coordenadas GPS exactas). |
| `producer_pseudo_hash` | `VARCHAR(64)` | Nullable (SHA-256 hex) | Pseudónimo no reversible con sal mensual para verificar $k \ge 3$ productores distintos. |
| `buyer_pseudo_hash` | `VARCHAR(64)` | Nullable (SHA-256 hex) | Pseudónimo no reversible con sal mensual para verificar $\ge 2$ compradores distintos. |
| `transaction_date` | `DATE` | `NOT NULL`, `DEFAULT CURRENT_DATE` | Fecha de cierre (sin hora exacta para reducir riesgo de reidentificación). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT utc now()` | Marca de inserción interna. |

**Tabla 12.8.** *Diccionario de datos — Entidad `public.business_matches` (Diseñada en Fase B, no implementada aún).*

| Campo | Tipo PostgreSQL | Restricciones | Descripción Funcional |
|---|---|---|---|
| `id` | `UUID` | `PK` | Identificador del emparejamiento persistido. |
| `order_id` / `product_id` | `UUID` | `FK`, `UNIQUE(order_id, product_id)` | Par único orden de compra – cosecha candidata. |
| `client_id` / `producer_id` | `UUID` | `FK -> profiles(id)`, `NOT NULL` | Actores vinculados por la recomendación. |
| `score_pct` | `NUMERIC(5,2)` | `CHECK (0 <= score_pct <= 100)` | Puntaje ponderado Haversine + precio + volumen. |
| `distance_km` / `price_diff_pct` | `NUMERIC` | `NOT NULL` | Distancia geodésica estimada y brecha porcentual de precio. |
| `status` | `VARCHAR(20)` | `CHECK IN ('suggested','viewed','contacted','chat_created','discarded')` | Estado de gestión del match. |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT utc now()` | Fecha de formalización del match. |

*Nota sobre entidad legacy:* La auditoría de Fase B identificó la existencia en Supabase remoto de una tabla huérfana `public.transactions` con 0 registros (`product_id`, `buyer_id`, `total_amount`, `status`, `qr_code_hash`), cuya eliminación controlada figura en el Plan de Migraciones Fase B (`DROP TABLE IF EXISTS public.transactions CASCADE`).

**Tabla 12.9.** *Resumen de políticas RLS, funciones RPC y triggers de base de datos (estado verificado).*

| Objeto SQL | Tipo | Regla / Lógica de Seguridad | Estado |
|---|---|---|---|
| `Sin lectura directa de registros anonimizados` | Política RLS (`market_prices_anonymized`) | `FOR SELECT TO anon, authenticated USING (false)` — bloquea consulta de filas crudas. | Preparada en migración local `20261114000001_*.sql` |
| `Participantes ven sus propios contratos Escrow` | Política RLS (`escrow_transactions`) | `FOR SELECT TO authenticated USING (auth.uid() = buyer_id OR auth.uid() = producer_id)`. | Preparada en migración local |
| `Compradores pueden iniciar contratos Escrow` | Política RLS (`escrow_transactions`) | `FOR INSERT TO authenticated WITH CHECK (auth.uid() = buyer_id AND buyer_id <> producer_id)`. | Preparada en migración local |
| `trg_disassociate_escrow_market_price` | Trigger `BEFORE UPDATE` (`SECURITY DEFINER`) | Fija `search_path = public, pg_temp`; disocia solo si `status` transiciona a `'completed'`, `disassociated_at IS NULL` y `consent_anonymized_stats = true`. | Preparada en migración local |
| `get_collaborative_market_metrics` / `get_collaborative_price_history` | Funciones RPC (`STABLE SECURITY DEFINER`) | Colapsan a 1 voto/productor, exigen $k \ge 3$ productores y $\ge 2$ compradores, redondean a CLP 10 y aplican fallback Comunal -> Regional. | Preparada en migración local (`GRANT EXECUTE` a `anon, authenticated`) |
| `delete_own_account` / `delete_user_as_admin` | Funciones RPC | Eliminación autónoma de cuenta (Ley 21.719) y moderación administrativa invocadas desde `profile/page.tsx` y `admin/page.tsx`. | Invocadas en código operativo |
| `complete_escrow_transaction` / `get_b2b_matches_preview` | Funciones RPC (`SECURITY DEFINER`) | Transición controlada de estado con bloqueo `FOR UPDATE` y previsualización geodésica de solo lectura. | Diseñadas en Fase B (pendiente codificación SQL definitiva) |


---

## CAPÍTULO 13. INDICADORES DE DESEMPEÑO (KPI SMART) Y NIVELES DE SERVICIO (SLA)

*(Este capítulo satisface íntegramente los indicadores **2.1.3.9** y **2.1.3.10** de la rúbrica oficial).*

### 13.1 Indicadores Clave de Desempeño (KPI) bajo Metodología SMART (Indicador 2.1.3.9)

Con el objeto de evaluar objetivamente el desempeño técnico, de privacidad, operacional y económico de AgroMatch, se definen diez Indicadores Clave de Desempeño (*Key Performance Indicators*, KPI) estructurados bajo el criterio **SMART** (*Specific, Measurable, Achievable, Relevant, Time-bound*). En estricto apego al rigor científico, se distingue entre aquellos indicadores cuya línea base existe actualmente en el repositorio (pruebas automatizadas y cobertura de privacidad) y aquellos cuya línea base corresponde a cero o no medido por no existir operación comercial activa en producción.

**Tabla 13.1.** *Matriz de Indicadores Clave de Desempeño (KPI) bajo metodología SMART.*

| ID / Nombre del KPI | Objetivo | Fórmula de Cálculo | Unidad | Línea Base Actual (Real) | Meta SMART (Plazo) | Frecuencia de Medición | Fuente de Datos | Responsable |
|---|---|---|---|---|---|---|---|---|
| **KPI-01: Tasa de Aprobación de Pruebas Automatizadas** | Asegurar integridad continua de validaciones, ETL ODEPA y reglas de privacidad antes de cada despliegue. | $(\text{Tests aprobados} / \text{Tests totales ejecutados}) \times 100$ | % | **100 %** (49/49 tests en Vitest 4.1.12; 23-11-2026) | 100 % en cada *Pull Request* y despliegue a `main`, incorporando $\ge 32$ casos de Fase B en Mes 3. | Por cada commit / CI | Salida automatizada `npm test` (Vitest) y futura suite pgTAP | Tech Lead / Analista QA |
| **KPI-02: Cumplimiento de Supresión por $k$-Anonimato (Ley 21.719)** | Garantizar cero divulgación de precios cuando un grupo no alcance $k \ge 3$ productores independientes y $\ge 2$ compradores. | $(\text{Consultas suprimidas correctamente bajo } k<3 / \text{Total consultas bajo } k<3) \times 100$ | % | **100 % en pruebas unitarias/API mock** (0 % en producción por migración remota pendiente) | 100 % permanente (0 incidentes de reidentificación) desde el Día 1 tras aplicar migración remota. | Mensual y en cada auditoría de privacidad | Logs de pruebas adversariales + consultas RPC `get_collaborative_market_metrics` | Arquitecto de Datos / Oficial de Privacidad |
| **KPI-03: Tiempo de Carga Percibida en Red Rural (LCP Móvil 4G)** | Mantener experiencia fluida para agricultores en sectores rurales de Ñuble con conectividad limitada. | Percentil 75 ($p_{75}$) del *Largest Contentful Paint* en página principal (`/`) bajo perfil móvil 4G simulado/real. | Segundos (s) | **No medida aún** (pendiente ejecución Lighthouse/RUM) | $\le 2{,}5$ s en 4G rural (y $\le 3{,}5$ s en 3G rápido) dentro de los primeros 60 días de despliegue comercial. | Semanal (CI/RUM) | Vercel Speed Insights / Google Lighthouse CI | Ingeniero Frontend |
| **KPI-04: Tasa de Éxito de Sincronización Secundaria ODEPA** | Asegurar actualización confiable y segura del respaldo referencial sin bloquear la plataforma ante fallos externos. | $(\text{Ejecuciones cron HTTP 200 válidas} / \text{Ejecuciones programadas totales}) \times 100$ | % | **No medida en producción** (19 tests locales aprobados) | $\ge 95\%$ mensual (tolerando indisponibilidad externa mediante caché persistente en PostgreSQL). | Diaria / Resumen mensual | Logs de Vercel Functions (`/api/sync-market`) + tabla `official_market_prices` | Ingeniero Backend / DevOps |
| **KPI-05: Tiempo de Publicación de Cosecha con GPS** | Verificar usabilidad en terreno para agricultores de Ñuble sin asistencia técnica presencial. | Mediana de segundos transcurridos desde inicio de formulario en `/dashboard` hasta confirmación `"Cosecha guardada con éxito"`. | Segundos (s) | **No medida empíricamente** *(solo protocolo diseñado en Ficha 3.1.3.4)* | $\le 90$ s para el $\ge 85\%$ de los productores en piloto controlado (Mes 1–2 de validación). | Por sesión de testeo UX / Piloto | Registro cronometrado en pruebas de usabilidad + telemetría de eventos frontend | Product Owner / UX |
| **KPI-06: Tasa de Conversión de Matches a Acuerdos Registrados** | Medir efectividad real del radar y del motor de emparejamiento B2B para cerrar operaciones comerciales. | $(\text{Acuerdos formalizados en } \text{escrow\_transactions} / \text{Chats iniciados desde Radar o Matching}) \times 100$ | % | **0 %** (sin operación comercial activa) | $\ge 20\%$ al cierre del Mes 6 de piloto comercial en Chillán y comunas aledañas. | Mensual | Tablas `chats` y `escrow_transactions` en PostgreSQL | Product Owner / Comercial |
| **KPI-07: Tasa de Retención Mensual de Compradores (Inverso de *Churn*)** | Evitar erosión por evasión (*bypass* vía WhatsApp) manteniendo viabilidad del flujo de caja proyectado. | $[1 - (\text{Compradores activos perdidos en mes } t / \text{Compradores activos mes } t-1)] \times 100$ | % mensual | **No medida** ($N = 0$ clientes pagadores; umbral crítico de auditoría: *churn* $\le 7{,}26\%$) | $\ge 95{,}0\%$ retención (*churn* $\le 5{,}0\%/\text{mes}$) sostenido entre Mes 6 y Mes 12 comercial. | Mensual (análisis de cohortes) | Registros transaccionales y suscripciones en PostgreSQL | Product Owner / Dirección Comercial |
| **KPI-08: Cobertura Territorial de Pizarra Colaborativa Activa** | Medir superación del arranque en frío (*cold-start*) en cultivos hortofrutícolas clave de Ñuble. | Número de pares `(cultivo, ámbito)` que cumplen simultáneamente $k \ge 3$ productores y $\ge 2$ compradores en ventana de 30 días. | Cultivos activos | **0** (migración remota y piloto pendientes) | $\ge 5$ cultivos básicos de Ñuble (ej. papa, tomate, zanahoria, cebolla, lechuga) con precio comunitario activo al Mes 6. | Quincenal | RPC `get_collaborative_market_metrics(days=30)` | Arquitecto de Datos / Comercial |
| **KPI-09: Razón LTV / CAC Realizado y Margen Unitario Neto** | Verificar en operación real la sostenibilidad financiera tras costo efectivo de pasarela *Split* y soporte. | $\text{LTV}_{\text{real}} / \text{CAC}_{\text{blended real}}$, verificando además EBIT mensual acumulado positivo. | Razón (`x`) y CLP | **No medida** *(Híbrido D Base teórico: 5,85x con Khipu; negativo con Fintoc sin ajuste de precio)* | $\text{LTV}/\text{CAC} \ge 3{,}0\text{x}$ y margen de contribución $\ge$ CLP 4.000/orden tras costo PSP Split y soporte al Mes 12 comercial. | Trimestral | Contabilidad SII + conciliación PSP + CRM de adquisición | Administración y Finanzas |
| **KPI-10: Ahorro Territorial Estimado ("Kilómetro Cero")** | Cuantificar el impacto logístico-ambiental del emparejamiento por proximidad frente al circuito mayorista tradicional. | $\text{Distancia promedio circuito tradicional (km)} - \text{Distancia Haversine promedio productor–comprador (km)}$ | km / operación | **No medida** (requiere activar coordenadas de comprador en Fase B) | Reducción $\ge 25\%$ en distancia de abastecimiento respecto de envíos triangulados fuera de la región al Mes 12 comercial. | Trimestral | Tabla `business_matches` (`distance_km`, Fase B) + encuestas a participantes | Product Owner / Sostenibilidad |

---

### 13.2 Niveles de Servicio (SLA) y Resultados Esperados por el Cliente (Indicador 2.1.3.10)

Los Acuerdos de Nivel de Servicio (*Service Level Agreements*, SLA) establecen los compromisos operacionales objetivo que AgroMatch propone entregar a productores agrícolas y compradores comerciales una vez desplegado en entorno productivo comercial (planes **Vercel Pro** y **Supabase Pro**).

> **Advertencia de Veracidad:** A la fecha de corte de este informe (23 de noviembre de 2026), los niveles consignados en la Tabla 13.2 corresponden estrictamente a **objetivos de nivel de servicio propuestos (SLO/SLA de diseño)** alineados a las garantías contractuales de los proveedores cloud subyacentes (Vercel y Supabase). **Ningún porcentaje de disponibilidad productiva ni tiempo de respuesta en producción ha sido medido todavía en operación real**, dado que el sistema se encuentra en fase de prototipo académico sin usuarios comerciales activos ni herramienta de monitoreo sintético (ej. UptimeRobot/Sentry) conectada.

**Tabla 13.2.** *Definición de Acuerdos de Nivel de Servicio (SLA) propuestos y resultados esperados por el cliente.*

| ID / Servicio Cubierto | Nivel de Disponibilidad Propuesto | Tiempo de Respuesta Esperado | Tiempo de Recuperación Objetivo (RTO / RPO) | Horario de Cobertura | Método de Medición | Procedimiento ante Incumplimientos |
|---|---|---|---|---|---|---|
| **SLA-01: Catálogo Web Público y Radar Geoespacial (`/`)** | **99,5 % mensual** *(máx. ~3,6 h de inactividad mensual no programada; alineado a Vercel Pro + Supabase Pro)* | TTFB $\le 600$ ms (Edge `gru1`); LCP $\le 2{,}5$ s en 4G móvil ($p_{75}$). | **RTO:** $\le 1$ hora (rollback inmutable Vercel). **RPO:** $\le 15$ min (PITR Supabase Pro). | 24×7 operación automatizada; soporte técnico humano L–V 08:30–18:30 y sábados 08:30–13:00 (horario agro). | Monitoreo sintético HTTP cada 5 min (Uptime externo) + Vercel Analytics / Speed Insights. | Activación de alerta SEV-1, ejecución de rollback al último *deployment* estable en Vercel, publicación de aviso de estado y emisión de informe post-mortem en $\le 48$ h. En suscriptores SaaS Pro: bonificación proporcional de cuota mensual si disponibilidad cae bajo 99,0 %. |
| **SLA-02: Autenticación, Perfil y Operaciones CRUD (`/login`, `/dashboard`, `/profile`)** | **99,5 % mensual** | Respuesta API PostgREST/Auth $\le 500$ ms ($p_{95}$). | **RTO:** $\le 2$ horas. **RPO:** $\le 15$ min (Supabase Pro PITR) / 24 h (plan Free MVP). | 24×7 operación automatizada; soporte humano en horario comercial agrícola. | Métricas de salud de Supabase (Kong/GoTrue/PostgreSQL) + logs de error Sentry. | Aislamiento del endpoint afectado, verificación de estado de Supabase Status, restauración de respaldo si existe corrupción y notificación directa a usuarios afectados. |
| **SLA-03: Mensajería B2B en Tiempo Real (`ChatWidget` / Supabase Realtime)** | **99,0 % mensual** *(tolerando microcortes de señal móvil rural con reconexión automática)* | Propagación de mensaje por WSS $\le 1{,}0$ s en 4G estable; persistencia HTTP $\le 500$ ms. | **RTO:** $\le 2$ horas (fallback a recarga HTTP de historial en `messages`). **RPO:** 0 mensajes perdidos tras confirmación `INSERT`. | 24×7 automatizado; soporte comercial L–S en horario hábil. | Logs de reconexión WebSocket en cliente + monitoreo de latencia Realtime Supabase. | Degradación controlada a actualización manual/polling HTTP mientras se restablece el canal WSS; revisión de límites de conexiones concurrentes en Supabase. |
| **SLA-04: Pizarra Colaborativa de Precios (`/api/market-prices/collaborative`)** | **99,5 % mensual** | Respuesta JSON de RPC agregada $\le 400$ ms ($p_{95}$). | **RTO:** $\le 1$ hora. **RPO:** $\le 24$ horas (recalculable desde almacén disociado). | 24×7 automatizado. | Pruebas sintéticas periódicas al endpoint + monitoreo de tiempos de ejecución `pg_stat_statements`. | Si RPC no responde o está en mantención, la UI activa degradación controlada sin bloquear el catálogo, conservando visible la referencia secundaria ODEPA cuando corresponda. |
| **SLA-05: Sincronización Secundaria ODEPA (`/api/sync-market`)** | **95,0 % de ejecuciones exitosas** *(dependiente de disponibilidad de servidores externos MINAGRI/ODEPA)* | Ejecución completa del lote ($\le 100$ reg.) $\le 10$ s (timeout duro configurado). | **RTO:** próximo ciclo programado (24 h) o reintento manual autorizado. **RPO:** último boletín válido persistido en `official_market_prices`. | Ejecución programada diaria (07:00 hora Chile, previo a apertura comercial). | Logs de Vercel Cron + conteo de `processed` y `discarded` por corrida. | Mantenimiento automático en caché del último precio válido en PostgreSQL con fecha visible al usuario; alerta al administrador tras 3 fallos consecutivos para revisar cambios de esquema o `ODEPA_RESOURCE_ID`. |
| **SLA-06: Soporte Operacional, Privacidad (Ley 21.719) y Futuras Disputas Comerciales** | Atención efectiva dentro de ventanas comprometidas ($\ge 95\%$ cumplimiento). | Primera respuesta soporte general $\le 4$ h hábiles; incidentes críticos/privacidad $\le 2$ h hábiles. | Resolución incidentes operativos $\le 24$ h hábiles; solicitudes ARCO/eliminación inmediata en "Zona de Peligro" o $\le 5$ días hábiles si requiere mediación. | Lunes a viernes 08:30–18:30; sábados 08:30–13:00 (CLT). | Sistema de tickets / registro de incidentes y tiempos de cierre. | Escalamiento directo a Jefatura de Proyecto / asesoría legal en casos de privacidad o disputas comerciales; aplicación de créditos de servicio en planes SaaS Pro ante incumplimiento reiterado. |

**Resultados esperados por los clientes (Productores y Compradores):**
- **Para el Productor Agrícola:** Publicación ágil desde el predio en menos de 90 segundos, certeza de que sus precios individuales no serán expuestos a competidores ($k \ge 3$), acceso a demanda comercial real sin pagar intermediarios especulativos y disponibilidad continua en horarios tempranos de cosecha y despacho.
- **Para el Comprador HORECA / Minorista:** Consulta rápida de oferta local georreferenciada con stock y precio actualizados, contacto directo confiable en menos de un segundo vía chat, referencia objetiva de precios reales de Ñuble y trazabilidad formal de sus acuerdos comerciales.

---

## CAPÍTULO 14. PLAN DE PRUEBAS Y ASEGURAMIENTO DE CALIDAD

*(Este capítulo satisface íntegramente el indicador **2.1.4.11**: "Plan de pruebas detallado").*

### 14.1 Estrategia de Aseguramiento de Calidad (QA)

El aseguramiento de calidad de AgroMatch combina tres niveles complementarios:

1. **Verificación Estática y de Tipos:** Compilación estricta con TypeScript 5 (`"strict": true` en `tsconfig.json`) y análisis estático mediante ESLint 9 (`eslint-config-next 16.3.0`).
2. **Pruebas Automatizadas Unitarias y de Integración (`Vitest 4.1.12`):** Ejecutadas directamente sobre el repositorio mediante `npm test` (`vitest run`). La corrida real verificada el **23 de noviembre de 2026 a las 01:12:52 (CLT)** arrojó **5 archivos de prueba aprobados y 49 de 49 casos exitosos en 5,39 segundos** (0 fallidos, 0 omitidos):
   - `src/lib/imageUpload.test.ts`: 3 tests aprobados (7 ms).
   - `src/lib/validations.test.ts`: 11 tests aprobados (10 ms).
   - `src/lib/priceCalculations.test.ts`: 13 tests aprobados (14 ms).
   - `src/app/api/market-prices/collaborative/route.test.ts`: 3 tests aprobados (20 ms).
   - `src/app/api/sync-market/route.test.ts`: 19 tests aprobados (46 ms).
3. **Pruebas Adversariales de Base de Datos, Rendimiento y Usabilidad en Terreno (Diseñadas / Pendientes):** Comprenden las 32 pruebas de PostgreSQL/pgTAP especificadas en `PLAN_PRUEBAS_FASE_B.md` (privacidad $k$-anonimato en BD real, bloqueo de bypass de estados Escrow, matching geodésico Haversine y cerrojo RLS/CWE-426), pruebas de rendimiento en redes 3G/4G rurales (Lighthouse), auditoría WCAG 2.1 AA y validación de campo con productores y compradores reales. **No se inventan resultados para ninguna prueba no ejecutada.**

### 14.2 Matriz Detallada del Plan de Pruebas (Indicador 2.1.4.11)

La Tabla 14.1 documenta los 18 casos estructurados del Plan de Pruebas cubriendo los ocho atributos obligatorios, separando explícitamente el **Bloque A (Ejecutado con evidencia real)**, el **Bloque B (Pruebas adversariales Fase B pendientes de migración remota)** y el **Bloque C (Pruebas E2E, rendimiento y usabilidad pendientes)**.

**Tabla 14.1.** *Plan de pruebas detallado de AgroMatch (con evidencia real de ejecución vs. casos pendientes).*

| ID | Funcionalidad Evaluada | Objetivo | Precondiciones | Procedimiento | Resultado Esperado | Resultado Obtenido *(solo si existe evidencia)* | Estado de Ejecución |
|---|---|---|---|---|---|---|---|
| **PRU-01** | Validación de carga de imágenes (`imageUpload.ts`) | Comprobar aceptación de JPG/PNG/WEBP $\le 5$ MB y rechazo de SVG/HTML/ejecutables o exceso de peso. | Entorno Node/Vitest configurado. | Ejecutar `npm test` (`src/lib/imageUpload.test.ts`, 3 casos: MIME válidos, MIME prohibidos, borde exacto `MAX_IMAGE_BYTES` y `+1`). | Derivación segura de extensión por MIME; rechazo con error controlado en formatos prohibidos y archivos $> 5$ MB. | **3/3 tests aprobados** en 7 ms (corrida Vitest `4.1.12`, 23-11-2026). | **Aprobado (Ejecutado)** |
| **PRU-02** | Validación de órdenes de compra (`validatePurchaseOrder`) | Impedir persistencia de nombres vacíos/$>100$ car., kilos o precios $\le 0$, `NaN`, `Infinity` o exorbitantes. | Entorno Node/Vitest configurado. | Ejecutar `validations.test.ts` (4 casos de órdenes, incluyendo coma decimal `"500,5"` y valores límite). | Normalización correcta de entradas válidas y retorno `{ ok: false }` ante entradas inválidas. | **4/4 tests aprobados** dentro de `validations.test.ts` (10 ms totales). | **Aprobado (Ejecutado)** |
| **PRU-03** | Validación de productos, roles de registro y chat (`validations.ts`) | Verificar bloqueo de autoasignación de rol `admin`/`superuser`, límites de producto y longitud de chat ($\le 2.000$ car.). | Entorno Node/Vitest configurado. | Ejecutar `validations.test.ts` (7 casos restantes: `validateProductInput`, `validateSignupRole` y `validateChatMessage`). | Cualquier rol distinto de `'productor'` se sanitiza a `'cliente'`; stock `0` permitido y negativo rechazado; mensajes vacíos o $>2.000$ car. rechazados. | **7/7 tests aprobados** dentro de `validations.test.ts` (11/11 total en archivo). | **Aprobado (Ejecutado)** |
| **PRU-04** | Privacidad $k$-anonimato por productor independiente (`priceCalculations.ts`) | Demostrar que 10 ventas de 1 solo productor se suprimen y que 10 ventas de 1 productor + 2 de otros ponderan 1 voto/productor. | Entorno Node/Vitest configurado. | Ejecutar `priceCalculations.test.ts` (Escenarios 1–5, 8 y 9: $k<3$, 10 ventas mismo productor, 1 voto/productor, registros sin hash, $<2$ compradores). | Supresión total (`[]` o `avgPrice: null`) si hay $<3$ productores distintos o $<2$ compradores; peso equitativo de 1 voto por productor. | **7/7 escenarios aprobados** dentro de `priceCalculations.test.ts`. | **Aprobado (Ejecutado)** |
| **PRU-05** | Mitigación de ataques por diferencias, deduplicación y unidades (`priceCalculations.ts`) | Verificar redondeo a CLP 10, supresión diaria en series históricas, deduplicación por ID y separación `$/kg` vs `$/caja`. | Entorno Node/Vitest configurado. | Ejecutar `priceCalculations.test.ts` (Escenarios 6, 7, 10, 11, 12 y validación de filtros). | Redondeo exacto a múltiplos de CLP 10, descarte de `NaN`/negativos/unidades inválidas y acotamiento de ventanas a `{7, 30, 90, 365}`. | **6/6 escenarios aprobados** (13/13 total en `priceCalculations.test.ts`, 14 ms). | **Aprobado (Ejecutado)** |
| **PRU-06** | Endpoint Pizarra Colaborativa (`GET /api/market-prices/collaborative`) | Comprobar consumo exclusivo de RPC (nunca `.from()`), filtrado defensivo $k<3$ en servidor y manejo seguro de `PGRST202`. | Mocks de `@supabase/supabase-js` activos en Vitest. | Ejecutar `src/app/api/market-prices/collaborative/route.test.ts` (3 casos: RPC sin tabla cruda, acotamiento de `days=1`, error `PGRST202`). | HTTP 200, `fromMock` nunca llamado, filas con `independent_producers < 3` descartadas, `migrationPending: true` ante `PGRST202`. | **3/3 tests aprobados** en 20 ms (corrida Vitest `4.1.12`, 23-11-2026). | **Aprobado (Ejecutado)** |
| **PRU-07** | Seguridad y autorización del ETL ODEPA (`/api/sync-market`) | Validar modo *fail-closed* sin `CRON_SECRET` o secreto $<16$ car., rechazo 401 y no filtración de secretos. | Entorno Vitest con variables simuladas. | Ejecutar bloque `autorizacion` en `src/app/api/sync-market/route.test.ts` (5 casos). | HTTP 503 sin secreto válido; HTTP 401 sin Bearer correcto; cliente admin jamás instanciado; secreto ausente en respuesta. | **5/5 tests aprobados** dentro de `sync-market/route.test.ts`. | **Aprobado (Ejecutado)** |
| **PRU-08** | Bloqueo de mock ODEPA e ingesta normalizada (`/api/sync-market`) | Verificar bloqueo de datos mock en producción, timeout, límite 100 registros, coma decimal y ocultamiento de errores 500. | Mocks de `fetch` y Supabase `upsert`. | Ejecutar bloques `mock de ODEPA` (4 casos) y `respuestas de ODEPA` (10 casos) en `sync-market/route.test.ts`. | HTTP 503 en producción con mock; normalización de `"610,5" -> 610.5`; descarte de inválidos; HTTP 500 genérico sin filtrar detalles internos. | **14/14 tests aprobados** (19/19 total en `sync-market/route.test.ts`, 46 ms). | **Aprobado (Ejecutado)** |
| **PRU-09** | `ADV-01` K-Anonimato en PostgreSQL real (`get_collaborative_market_metrics`) | Confirmar en BD real que 3 acuerdos `completed` del mismo productor en Coelemu no publican precio comunal y 3 productores distintos sí. | Migración `20261114000001_*.sql` aplicada en entorno staging/remoto de Supabase. | Insertar 3 filas `completed` con `PRODUCER_A` y consultar RPC; luego agregar `PRODUCER_B` y `PRODUCER_C` con $\ge 2$ compradores y reconsultar. | 0 filas con 1 productor; métricas redondeadas a CLP 10 con `independent_producers = 3` en el segundo paso. | *Sin ejecución todavía (migración remota pendiente de autorización).* | **Pendiente (Diseñado)** |
| **PRU-10** | `ADV-03` Bloqueo RLS directo sobre `market_prices_anonymized` | Verificar que ni `anon` ni `authenticated` puedan leer registros crudos vía PostgREST. | Migración `20261114000001_*.sql` aplicada en staging/remoto. | Enviar `GET /rest/v1/market_prices_anonymized?select=*` con clave `anon` y con JWT `authenticated`. | Retorno vacío `[]` (0 filas) o HTTP 403 Forbidden. | *Sin ejecución todavía.* | **Pendiente (Diseñado)** |
| **PRU-11** | `ESC-01` y `ESC-03` Máquina de estados e inmutabilidad Escrow | Impedir salto ilegal `pending -> completed`, auto-liberación por productor o alteración de `price_per_unit` en `funds_held`. | Migraciones Fase B (`complete_escrow_transaction` + trigger inmutabilidad) aplicadas. | Ejecutar `PATCH` directo a `escrow_transactions` desde cliente y probar transiciones prohibidas vía RPC. | Rechazo con excepción PL/pgSQL o error RLS; solo comprador puede completar desde estado válido. | *Sin ejecución todavía (RPC de estados aún en diseño Fase B).* | **Pendiente (Diseñado)** |
| **PRU-12** | `ESC-02` Idempotencia del trigger de disociación | Comprobar que actualizaciones posteriores sobre una transacción `completed` no duplican filas en `market_prices_anonymized`. | Migración `20261114000001_*.sql` aplicada en staging. | Completar transacción con `consent = true`, verificar 1 inserción y `disassociated_at IS NOT NULL`, luego ejecutar `UPDATE updated_at`. | Conteo en `market_prices_anonymized` permanece exactamente en 1 (0 duplicados). | *Sin ejecución todavía.* | **Pendiente (Diseñado)** |
| **PRU-13** | `MAT-01` y `MAT-02` Scoring geodésico Haversine $[0, 100]$ | Validar cotas matemáticas $[0, 100]$, prevención de división por cero y priorización de cercanía real respecto a San Carlos. | Migración 4 Fase B (`business_matches`, `get_b2b_matches_preview`) aplicada. | Probar casos borde (0 km, 80 km, 120 km) y comparar productor a 5 km de San Carlos vs. 25 km en Chillán. | Puntaje estrictamente en $[0, 100]$, exclusión $>80$ km y mayor score para productor de San Carlos. | *Sin ejecución todavía (motor backend en diseño Fase B).* | **Pendiente (Diseñado)** |
| **PRU-14** | Auditoría de seguridad PostgreSQL (`search_path` y RLS `profiles`) | Verificar `search_path=public, pg_temp` en `pg_proc` (CWE-426) y bloqueo de lectura anónima de `profiles` de compradores/admins. | Migraciones 1–4 Fase B aplicadas. | Inspeccionar `pg_proc.proconfig` y ejecutar `SELECT` en `profiles` con rol `anon`. | Todas las funciones `SECURITY DEFINER` incluyen `search_path=public, pg_temp`; 0 clientes/admins expuestos a `anon`. | *Sin ejecución todavía.* | **Pendiente (Diseñado)** |
| **PRU-15** | Flujo E2E de registro, publicación GPS, mapa y chat Realtime | Validar integración completa navegador <-> Next.js <-> Supabase Storage/Realtime entre dos sesiones (Productor y Comprador). | Instancia staging conectada a Supabase y dos navegadores/sesiones. | Registrar productor, publicar cosecha con foto y GPS, abrir `/` como comprador, verificar pin en `MapRadar` y enviar mensaje en `ChatWidget`. | Lote persistido, marcador visible en mapa y mensaje recibido en tiempo real sin recargar página. | *Sin registro formal automatizado (validado solo manualmente en desarrollo).* | **Pendiente de formalización E2E** |
| **PRU-16** | Rendimiento en red móvil rural simulada (4G/3G) | Medir LCP, CLS, INP y peso de transferencia inicial bajo estrangulamiento de red móvil. | Build de producción desplegado en Vercel Preview/Prod. | Ejecutar Lighthouse CI y Chrome DevTools con perfil `Fast 3G` y `Regular 4G` sobre `/` y `/dashboard`. | LCP $\le 2{,}5$ s en 4G; carga diferida de Leaflet sin bloqueo del hilo principal; payload inicial acotado. | *Sin evidencia de medición registrada.* | **Pendiente (Diseñado)** |
| **PRU-17** | Accesibilidad web WCAG 2.1 Nivel AA | Verificar contraste cromático ($\ge 4{,}5:1$), navegación por teclado, etiquetas `label`/`alt` y áreas táctiles $\ge 44\times 44$ px. | Despliegue en entorno accesible. | Auditar vistas principales (`/`, `/login`, `/dashboard`, `/profile`) con axe-core / Lighthouse Accessibility y prueba manual de teclado. | 0 errores críticos de accesibilidad y cumplimiento de criterios AA en formularios y pizarra. | *Sin auditoría formal ejecutada.* | **Pendiente (Diseñado)** |
| **PRU-18** | Validación empírica en terreno (Usabilidad y Disposición a Pagar) | Comprobar usabilidad real en predios/locales (Fichas `3.1.2.3`/`3.1.3.4`) y validar WTP económica (`N >= 30`, Guiones en `MATRIZ_FUENTES_Y_ENTREVISTAS.md`). | Prototipo funcional móvil + muestra de $\ge 15$ productores y $\ge 15$ compradores de Ñuble. | Ejecutar sesiones cronometradas de 15–25 min en Chillán, San Carlos, Coihueco y Bulnes, registrando actas, métricas de tiempo y respuestas estructuradas. | $\ge 85\%$ completa publicación $<90$ s; validación o rechazo fundamentado de criterios Go/No-Go económicos. | *Sin actas primarias ni entrevistas cuantitativas ejecutadas (`N = 0` en auditoría económica).* | **Pendiente (Crítico pre-comercial)** |

---

## CAPÍTULO 15. NORMAS Y ESTÁNDARES APLICABLES

*(Este capítulo satisface íntegramente el indicador **2.1.4.12**: "Normas y estándares incorporados, con justificación").*

El diseño, construcción y gobierno de AgroMatch se sustenta en un conjunto coherente de normas técnicas internacionales y cuerpos legales chilenos, diferenciando en cada caso su justificación técnica/regulatoria y el grado real de cumplimiento alcanzado a la fecha de corte.

**Tabla 15.1.** *Normas técnicas internacionales y marco legal chileno aplicables a AgroMatch.*

| Norma / Estándar / Ley | Ámbito de Aplicación | Justificación de Incorporación en AgroMatch | Mecanismo Concreto en el Proyecto | Grado de Cumplimiento Real |
|---|---|---|---|---|
| **ISO/IEC 25010:2023 (SQuaRE)** | Calidad de producto de software | Proporciona criterios objetivos (adecuación funcional, eficiencia de desempeño, usabilidad, fiabilidad, seguridad y mantenibilidad) para evaluar el MVP y orientar los RNF y KPI. | Arquitectura modular en capas (`src/`), TypeScript estricto, degradación controlada ante fallos externos y suite Vitest. | **Parcialmente cumplido** *(mediciones de rendimiento/usabilidad pendientes).* |
| **ISO/IEC 27001:2022 / ISO/IEC 27002** | Seguridad de la información | Establece controles de acceso de mínimo privilegio, gestión de secretos, cifrado en tránsito/reposo y trazabilidad necesarios para resguardar identidades y precios comerciales B2B. | TLS 1.3, AES-256 en almacenamiento Supabase/AWS, secretos fuera de cliente, políticas RLS y comparación en tiempo constante en `/api/sync-market`. | **Parcialmente cumplido** *(pendiente endurecimiento RLS remoto y políticas formales de SGSI).* |
| **OWASP Top 10 (2021)** | Seguridad en aplicaciones web | Mitiga los riesgos críticos más frecuentes en marketplaces web: A01 (*Broken Access Control*), A02 (*Cryptographic Failures*), A03 (*Injection*), A05 (*Security Misconfiguration*) y A09 (*Logging*). | RLS en PostgreSQL, consultas parametrizadas vía SDK, `validations.ts`, cabeceras HTTP en `next.config.ts`, `SET search_path` (CWE-426) y ocultamiento de trazas en errores 500. | **Parcialmente cumplido** *(pendiente definir cabecera `CSP`, aplicar RLS Fase B y RPC de estados Escrow).* |
| **WCAG 2.1 Nivel AA (W3C)** | Accesibilidad web | Garantiza legibilidad a plena luz solar en predios agrícolas y usabilidad para usuarios rurales con diversa alfabetización digital y pantallas pequeñas. | Diseño *Mobile-First* en TailwindCSS v4, etiquetas semánticas `<label>`/`htmlFor` en filtros colaborativos y botones de alto contraste. | **En progreso** *(requiere auditoría automatizada axe-core/Lighthouse).* |
| **BPMN 2.0 (OMG / ISO/IEC 19510)** | Modelamiento de procesos de negocio | Estandariza la representación de flujos multi-actor (Productor, Comprador, Plataforma, ODEPA, PSP) facilitando comunicación entre ingeniería y negocio. | Especificación formal de 4 procesos principales y sus subprocesos (Capítulo 10, Figuras 10.1–10.4). | **Incorporado (especificado)** |
| **UML 2.5.1 (OMG)** | Modelamiento orientado a objetos y arquitectura | Provee notación universal para actores, casos de uso, componentes de software y nodos de despliegue. | Especificación de diagramas de Casos de Uso, Componentes e Infraestructura (Capítulo 11, Figuras 11.1, 11.2 y 11.4). | **Incorporado (especificado)** |
| **ITIL 4** | Gestión de servicios TI | Define prácticas estructuradas para gestión de disponibilidad, cambios, configuración e incidentes que sostienen los SLA propuestos. | Procedimientos de RFC, clasificación de cambios, severidades de incidentes SEV-1 a SEV-4 y post-mortem (Capítulos 16 y 17). | **Incorporado a nivel de diseño/gobierno** |
| **ISO 22301** | Gestión de continuidad del negocio | Orienta el análisis de impacto (BIA), definición de RTO/RPO y planes proactivos/reactivos de recuperación ante desastres (DRP). | Matriz de escenarios de desastre, respaldos PITR, rollbacks inmutables y runbooks de recuperación (Capítulo 16). | **Incorporado a nivel de diseño/plan** |
| **Ley N.° 21.719 (Chile)** *(y Boletín N.° 18.623-07)* | Protección de datos personales | Moderniza el régimen chileno de datos personales (vigencia legal original 01-12-2026; proyecto de prórroga al 15-10-2027 en trámite tras aprobación en Senado en oct-2026), con multas hasta 20.000 UTM por infracciones gravísimas. | Consentimiento voluntario no bloqueante (`default: false`), "Zona de Peligro" (`delete_own_account`), disociación sin FK, $k \ge 3$ productores, $\ge 2$ compradores y redondeo CLP 10. | **Parcialmente cumplido** *(pendiente aplicar migración remota, aviso legal completo y trazabilidad de revocación).* |
| **Ley N.° 20.950 y CNF Cap. III.J (BCCh)** | Medios de pago con provisión de fondos y PSP | Regula la emisión/operación de medios de pago con provisión de fondos y delimita el riesgo real si AgroMatch retuviera saldos de terceros en cuentas propias *(corrigiendo la cita imprecisa a Ley Fintec N.° 21.521 / 5.000 UF)*. | Regla arquitectónica *no-custody*: delegar dispersión en un PSP autorizado con *Split Payments* nativos o monetizar inicialmente vía suscripción SaaS sin tocar fondos de terceros. | **Regla de diseño obligatoria pre-monetización** |
| **D.L. N.° 825, Art. 14 D N.° 3 LIR y SII DTE 43** | Tributación, IVA y Liquidación-Factura | Regula el IVA (19 %), el IDPC ProPyme General (12,5 % transitorio 2025–2027; Ley N.° 21.755) y la emisión de `DTE 43` (Circular 127/1977, Res. Ex. 108/2005) si existe mandato de cobro por cuenta de terceros. | Modelamiento de costos netos/brutos, identificación de impacto IDPC y obligación de asesoría tributaria antes de operar comisiones. | **Exigible antes de operación comercial** |
| **Ley N.° 19.496 (Chile)** | Protección de derechos de los consumidores / veracidad | Prohíbe inducir a error o engaño respecto de características o garantías reales de un servicio digital. | Obliga a modificar textos de `EscrowAgreementModal.tsx` ("Total bajo custodia Escrow") mientras no exista pasarela real operativa. | **Brecha identificada (corrección obligatoria)** |

---

## CAPÍTULO 16. GESTIÓN DE SERVICIOS TI, DISPONIBILIDAD Y CONTINUIDAD OPERACIONAL

*(Este capítulo satisface íntegramente los indicadores **2.1.5.13** y **2.1.5.14** de la rúbrica oficial).*

### 16.1 Servicios TI, Infraestructura, Procesos y Funciones para Cumplir Objetivos de Disponibilidad (Indicador 2.1.5.13)

Para cumplir de manera sostenida los objetivos de disponibilidad definidos en el Capítulo 13 (99,5 % en web/API/Pizarra Colaborativa y 99,0 % en Realtime), AgroMatch articula cuatro pilares operacionales sobre infraestructura cloud administrada:

1. **Redundancia Perimetral y Cómputo Autoescalable (Vercel Edge):** El despliegue en Vercel distribuye activos estáticos y ejecución SSR a través de una red Anycast con enrutamiento automático al nodo sano más cercano (nodo `gru1` para Chile/Sudamérica). Ante picos de tráfico estacional (por ejemplo cosecha de verano en enero, donde la actividad de Agro Chillán alcanza 1,515x el promedio mensual), el escalado horizontal automático de funciones serverless absorbe la concurrencia sin intervención manual ni aprovisionamiento previo de servidores.
2. **Aislamiento de Dependencias Externas y Degradación Controlada (*Graceful Degradation*):** El diseño garantiza que los servicios críticos del negocio (catálogo, radar, chat y Pizarra Colaborativa) no presenten punto único de fallo frente a terceros externos:
   - Una caída o lentitud de la API de ODEPA queda contenida por el timeout duro de 10 segundos en `/api/sync-market`, manteniendo operativos los últimos precios oficiales almacenados en `official_market_prices` (`MarketPanel.tsx`).
   - La ausencia temporal o mantenimiento de funciones RPC de la Pizarra Colaborativa es capturada en `collaborativePriceService.ts` (`PGRST202`), devolviendo un estado informativo controlado sin interrumpir el catálogo público.
   - Si el usuario rechaza o falla el GPS del navegador, `MapRadar.tsx` realiza fallback automático a las coordenadas de Chillán (`-36.6066, -72.1034`).
3. **Gestión de Capacidad de Base de Datos y Agrupación de Conexiones:** En Supabase Cloud (AWS), el servicio **Supavisor** administra un *connection pool* transaccional (puerto 6543) que evita el agotamiento de descriptores de conexión de PostgreSQL generado por funciones serverless efímeras. Asimismo, el esquema incorpora índices dedicados sobre claves de consulta frecuente (`idx_escrow_buyer_id`, `idx_escrow_producer_id`, `idx_escrow_status`, `idx_anonymized_privacy_agg`, `idx_anonymized_region_agg`) y límite de consulta en `MarketPanel.tsx` (`.limit(500)`), debiendo corregirse en pre-producción la anulación de ISR causada por `force-dynamic` en `src/app/page.tsx` para habilitar caché Edge efectivo.
4. **Funciones y Procesos de Operación de Disponibilidad:** Para operación comercial se definen tres funciones mínimas (asumidas por el responsable TI/DevOps en etapa inicial): (a) *Monitoreo Continuo y Alertamiento* (chequeos sintéticos HTTP cada 5 minutos sobre `/`, `/api/market-prices/collaborative` y salud de Supabase, más captura de excepciones en Sentry); (b) *Gestión de Capacidad Mensual* (revisión de consumo de ancho de banda Vercel, tamaño de almacenamiento PostgreSQL/Storage y límite de conexiones concurrentes Realtime antes de superar cuotas); y (c) *Mantenimiento Programado en Ventana de Bajo Tráfico* (domingos entre 01:00 y 04:00 CLT, fuera del horario de compra matinal agrícola).

### 16.2 Procedimientos Proactivos y Reactivos para Continuidad Operacional y Recuperación ante Desastres (Indicador 2.1.5.14)

Alineado con ISO 22301 e ITIL 4, el Plan de Continuidad Operacional y Recuperación ante Desastres (DRP) de AgroMatch diferencia controles preventivos (proactivos) de protocolos de respuesta (reactivos).

#### 16.2.1 Procedimientos Proactivos (Prevención y Preparación)

- **Respaldos Automatizados y Recuperación en un Punto en el Tiempo (PITR):** En fase MVP académica (plan Free), se ejecuta respaldo lógico manual (`pg_dump`) antes de cada cambio de esquema; en operación comercial (**Supabase Pro**), se habilitan respaldos diarios automatizados y **Point-in-Time Recovery (PITR)** con granularidad de minutos sobre almacenamiento cifrado AES-256, más exportación semanal cifrada fuera del proveedor principal (regla de resiliencia ante cierre o bloqueo de cuenta).
- **Inmutabilidad de Despliegues y Migraciones Reversibles:** Cada despliegue en Vercel es inmutable y conservado en historial, permitiendo reversión instantánea en un clic (*Instant Rollback*). Toda migración SQL en `supabase/migrations/` se escribe dentro de transacciones atómicas (`BEGIN; ... COMMIT;`) e incluye explícitamente su sección de procedimiento de reversión manual (como consta en las líneas 411–417 de `20261114000001_collaborative_price_board_privacy.sql`).
- **Higiene de Secretos y Rotación Programada:** `SUPABASE_SERVICE_ROLE_KEY` y `CRON_SECRET` residen únicamente en secretos cifrados del servidor (Vercel Encrypted Secrets), con política de rotación semestral o inmediata ante sospecha de exposición, y validación automatizada *fail-closed* en cada compilación.
- **Simulacros Trimestrales de Restauración:** En operación comercial, restauración trimestral de un respaldo de PostgreSQL en un proyecto Supabase de pruebas (*staging*) verificando integridad de tablas, políticas RLS y ejecución de pruebas automatizadas (`npm test` + checklist SQL).

#### 16.2.2 Matriz de Impacto (BIA) y Procedimientos Reactivos ante Escenarios de Desastre

**Tabla 16.1.** *Análisis de impacto (BIA) y procedimientos reactivos (runbooks) ante escenarios de falla o desastre.*

| Escenario de Desastre / Falla Crítica | Impacto Operacional | RTO / RPO Objetivo | Procedimiento Reactivo Paso a Paso (Runbook) |
|---|---|---|---|
| **D1: Despliegue defectuoso o regresión en Next.js / Vercel** | Caída parcial o total de vistas web o APIs. | **RTO:** $\le 15$ min / **RPO:** 0 (sin pérdida de datos). | 1) Confirmar incidente en logs de Vercel/Sentry. 2) Ejecutar *Instant Rollback* al último *deployment* inmutable verificado. 3) Reproducir falla en rama local, corregir y validar con `npm run build` + `npm test`. 4) Documentar post-mortem. |
| **D2: Indisponibilidad regional de Vercel Edge** | Inaccesibilidad temporal de la capa frontend. | **RTO:** $\le 2$ horas / **RPO:** 0. | 1) Verificar `vercel-status.com`. 2) Si excede 60 min y el incidente es persistente, activar despliegue de contingencia desde repositorio Git hacia proveedor alternativo compatible con Next.js (ej. Cloudflare/Netlify/Render) apuntando a las mismas variables de Supabase y actualizando registro DNS en NIC Chile. |
| **D3: Corrupción lógica de BD o migración SQL fallida en Supabase** | Error en consultas, ruptura de RLS o pérdida lógica de registros. | **RTO:** $\le 2$ horas / **RPO:** $\le 15$ min (PITR Pro). | 1) Activar modo mantenimiento/bloqueo de escrituras. 2) Si falla una migración reciente, ejecutar script de rollback documentado al pie de la migración. 3) Si hay corrupción de datos, ejecutar restauración PITR en Supabase al instante inmediatamente anterior al incidente. 4) Ejecutar checklist post-migración (`pg_proc`, RLS, conteo de tablas). |
| **D4: Fuga o compromiso de `CRON_SECRET` o `SUPABASE_SERVICE_ROLE_KEY`** | Riesgo crítico de acceso irrestricto saltando RLS o inyección de precios falsos. | **RTO:** $\le 30$ min (contención) / **RPO:** auditoría completa. | 1) Rotar inmediatamente `CRON_SECRET` en Vercel y regenerar `service_role` en Supabase Dashboard (cierra acceso en segundos). 2) Auditar registros recientes en `official_market_prices`, `escrow_transactions` y logs de Postgres. 3) Eliminar registros anómalos y notificar conforme a Ley N.° 21.719 si hubo exposición de datos personales. |
| **D5: Caída prolongada de API externa ODEPA o cambio de formato JSON** | Falta de actualización de la referencia secundaria ODEPA. | **RTO:** 24 h (sin impacto en negocio core) / **RPO:** último dato en caché. | 1) La plataforma continúa operando normalmente con Pizarra Colaborativa y caché `official_market_prices`. 2) Revisar logs de `sync-market` (`processed`/`discarded`). 3) Ajustar mapeo de columnas o `ODEPA_RESOURCE_ID` en rama de corrección, validar con `route.test.ts` y desplegar. |
| **D6: Caída de PSP Split Externo (Fase Comercial Proyectada)** | Imposibilidad temporal de procesar pagos en línea. | **RTO:** $\le 4$ horas (o activación de modo catálogo/acuerdo sin cobro) / **RPO:** 0 (idempotencia por webhook). | 1) Desactivar temporalmente botón de checkout mediante *feature flag* mostrando aviso transparente. 2) Mantener activos catálogo, radar y chat. 3) Al restablecerse el PSP, ejecutar reconciliación de webhooks pendientes mediante claves de idempotencia. |

**[INSERTAR FIGURA 16.1 — DIAGRAMA DE FLUJO DE CONTINUIDAD OPERACIONAL, RECUPERACIÓN ANTE DESASTRES Y ESCALAMIENTO DE INCIDENTES]**

**Especificación técnica para construcción manual de la Figura 16.1:**

1. **Nombre formal del diagrama:** Figura 16.1. Diagrama de flujo de continuidad operacional, recuperación ante desastres (DRP) y escalamiento de incidentes.
2. **Tipo de notación o estándar:** Diagrama de Flujo Operacional / BPMN simplificado alineado a ISO 22301 e ITIL 4.
3. **Indicador de la rúbrica que satisface:** Indicadores **2.1.5.14** (continuidad operacional y DRP) y **2.1.5.15** (gestión de incidentes).
4. **Capítulo y subsección exacta:** Capítulo 16, Subsección 16.2.2.
5. **Ubicación precisa dentro del texto:** Inmediatamente después de la Tabla 16.1 al cierre del Capítulo 16.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Carriles:** *Monitoreo / Detección*, *Responsable TI / DevOps*, *Infraestructura Cloud (Vercel/Supabase)* y *Comunicación / Cumplimiento*.
   - **Secuencia:** Detección de anomalía (alerta sintética / Sentry / reporte usuario) -> Clasificación de severidad (`SEV-1` a `SEV-4`) -> Compuerta "¿Afecta seguridad/datos personales (`D4`)?" (Sí -> rotación inmediata de llaves + evaluación notificación Ley 21.719) -> Compuerta "¿Falla en Frontend/App (`D1`) o Base de Datos (`D3`)?" -> *Rama D1:* Instant Rollback en Vercel -> *Rama D3:* Rollback SQL / Restauración PITR -> Verificación de salud (`npm test` + smoke test + verificación RLS) -> Compuerta "¿Servicio restaurado dentro de RTO?" (Sí -> cierre de incidente y post-mortem en $\le 48$ h; No -> activación de contingencia externa `D2`/comunicación a clientes).
7. **Nivel de detalle esperado:** Nivel operativo claro y ejecutable como guía visual rápida de respuesta ante crisis.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 16.1 integra en un flujo de decisión estandarizado los procedimientos reactivos de recuperación ante desastres y gestión de incidentes críticos de AgroMatch. El protocolo prioriza la contención inmediata en incidentes de seguridad o privacidad y aprovecha la inmutabilidad de despliegues en Vercel y la restauración puntual en Supabase para cumplir los tiempos objetivo de recuperación (RTO/RPO).
9. **Referencias o fuentes técnicas que fundamentan su construcción:** ISO 22301:2019; AXELOS (2019); `supabase/migrations/20261114000001_collaborative_price_board_privacy.sql` y `src/app/api/sync-market/route.ts`.

---

## CAPÍTULO 17. GESTIÓN DE CAMBIOS, CONFIGURACIÓN, ENTREGABLES E INCIDENTES

*(Este capítulo satisface íntegramente el indicador **2.1.5.15**: "Procedimientos de gestión de cambios, configuración, entregables e incidentes").*

### 17.1 Gestión de la Configuración y Control de Versiones

La configuración de AgroMatch se gestiona como código bajo **Git** siguiendo una estrategia de ramificación protegida verificada directamente en el repositorio (`git branch -a` y `git log`):

- **Estructura real de ramas observada:**
  - `main`: rama estable de referencia sincronizada con `origin/main` y base para despliegues productivos.
  - `hardening/sync-market`: rama activa de trabajo donde se consolidaron los endurecimientos de seguridad, la suite Vitest, las validaciones, las migraciones de privacidad y la Pizarra Colaborativa (9 commits trazables desde `375209e Initial commit` hasta `eab61a3 Compliance: consentimiento voluntario y no bloqueante...`, más cambios locales de Fase B en revisión).
  - `backup/mapas`: rama de respaldo histórico previa a la integración y refactorización del módulo cartográfico.
- **Ítems de Configuración (CI) bajo control estricto:**
  1. Código fuente de aplicación (`src/`) y configuración del compilador/linter (`package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`).
  2. Esquema de base de datos declarativo y versionado por marca temporal (`supabase/migrations/YYYYMMDDHHMMSS_descripcion.sql`), prohibiendo alteraciones manuales no registradas en producción.
  3. Variables de entorno y secretos (`.env.local` excluido en `.gitignore`; réplica cifrada en Vercel Secrets para Preview y Producción).
  4. Documentación técnica, auditorías y artefactos económicos (`investigacion-economica/`, `docs/`).

### 17.2 Procedimiento Formal de Gestión de Cambios (RFC y Puertas de Calidad)

Todo cambio sobre código, infraestructura o base de datos se clasifica bajo ITIL 4 en tres categorías:
- **Cambio Estándar (bajo riesgo, preaprobado):** Ajustes de estilos CSS, textos informativos no contractuales o ampliación de pruebas unitarias. Requiere verificación local (`lint` + `test`) y fusión mediante *Pull Request*.
- **Cambio Normal (riesgo medio/alto — nuevas funcionalidades, migraciones SQL o cambios de seguridad):** Requiere registro de Solicitud de Cambio (*Request for Change*, RFC) detallando objetivo, archivos/tablas impactadas, análisis de riesgo (privacidad Ley 21.719 y RLS) y plan de reversión (*rollback*) explícito.
- **Cambio de Emergencia (SEV-1 / vulnerabilidad activa):** Autorizado por vía rápida para contención (por ejemplo rotación de secretos o parche de seguridad crítica), con documentación retrospectiva obligatoria en menos de 24 horas.

**Flujo obligatorio de promoción de cambios (Puertas de Calidad):**
1. Creación de rama descriptiva desde `main` (`feature/...`, `fix/...` o `hardening/...`).
2. Desarrollo y escritura/actualización de pruebas automatizadas en Vitest.
3. Ejecución obligatoria de puertas automáticas antes de fusión: `npm run lint` (0 errores), compilación TypeScript/Next (`npm run build`) y `npm test` (100 % pruebas aprobadas).
4. Para cambios en PostgreSQL: revisión explícita de políticas RLS, verificación de `SET search_path = public, pg_temp` en funciones `SECURITY DEFINER`, respaldo previo y autorización expresa antes de ejecutar migración remota.
5. Validación en entorno *Preview* generado automáticamente por Vercel por cada rama -> aprobación y fusión a `main` -> despliegue en producción y verificación *smoke test*.

### 17.3 Gestión de Entregables

Cada iteración (Sprint) y cada hito académico o comercial exige una **Definición de Terminado (*Definition of Done*, DoD)** auditable: (a) código versionado en Git con mensajes de commit semánticos y sin secretos expuestos; (b) pruebas automatizadas aprobadas en Vitest; (c) actualización coherente de la documentación técnica, diccionario de datos y matriz de trazabilidad cuando cambie el esquema o el comportamiento; y (d) validación explícita de que ningún entregable técnico presente funcionalidades simuladas como si fueran productivas.

### 17.4 Procedimiento de Gestión de Incidentes y Escalamiento

El manejo de incidentes sigue el ciclo ITIL 4 (**Detección y Registro -> Clasificación y Priorización -> Diagnóstico Inicial -> Contención/Resolución -> Cierre y Post-Mortem**), empleando la matriz de severidad definida en la Tabla 17.1.

**Tabla 17.1.** *Matriz de clasificación, tiempos objetivo y escalamiento de incidentes de AgroMatch.*

| Nivel de Severidad | Criterio de Clasificación | Ejemplos Concretos en AgroMatch | Tiempo Máx. de Acuse / Respuesta | Tiempo Objetivo de Resolución / Mitigación | Escalamiento y Cierre |
|---|---|---|---|---|---|
| **SEV-1 (Crítico)** | Indisponibilidad total del servicio, brecha de seguridad/privacidad o pérdida de datos. | Caída total de `/` o autenticación; exposición de datos personales o falla en $k$-anonimato; filtración de `CRON_SECRET` / `SERVICE_ROLE_KEY`. | $\le 30$ minutos | $\le 2$ horas (contención $\le 30$ min en brecha de secretos) | Escalamiento inmediato a Responsable TI + Dirección de Proyecto (+ asesor legal si aplica Ley 21.719). Post-mortem obligatorio en $\le 48$ h. |
| **SEV-2 (Alto)** | Degradación grave de una funcionalidad nuclear sin caída total de la plataforma. | Falla en mensajería Realtime (`ChatWidget`), imposibilidad de subir cosechas o caída de `/api/market-prices/collaborative`. | $\le 2$ horas hábiles | $\le 8$ horas hábiles | Escalamiento a Ingeniero Backend/Frontend; creación de registro de Problema si se repite $>2$ veces en 30 días. |
| **SEV-3 (Medio)** | Falla de funcionalidad secundaria o existencia de solución alternativa (*workaround*). | Error en sincronización secundaria ODEPA (`/api/sync-market`), falla de carga de tesela puntual en mapa o error visual en filtro. | $\le 4$ horas hábiles | $\le 48$ horas hábiles | Resolución planificada en el Sprint en curso; actualización de estado en tablero de seguimiento. |
| **SEV-4 (Bajo)** | Incidentes cosméticos, mejoras menores de texto o consultas informativas. | Ajuste tipográfico, sugerencia UX de usuario o consulta de uso del panel. | $\le 24$ horas hábiles | Próximo Sprint programado | Incorporación al Product Backlog para priorización por Product Owner. |


---

## CAPÍTULO 18. PLANIFICACIÓN, CRONOGRAMA Y JUSTIFICACIÓN METODOLÓGICA

*(Este capítulo satisface íntegramente los indicadores **2.1.6.16** y **2.1.6.17** de la rúbrica oficial).*

### 18.1 Planificación por Fases Adaptativas (Scrum) y Carta Gantt (Indicador 2.1.6.16)

El desarrollo de AgroMatch se planificó bajo el marco ágil **Scrum** organizado en iteraciones quincenales (Sprints). Con estricto apego a la trazabilidad real del proyecto, la Tabla 18.1 integra los **cuatro Sprints fundacionales del MVP** (Semanas 1 a 8, documentados en `Entregable 2`), el **Sprint 5 de Endurecimiento de Seguridad, Pizarra Colaborativa y Validación Económica** (Semanas 9 a 10, ejecutado en la rama `hardening/sync-market` e `investigacion-economica/`) y **tres Sprints proyectados post-defensa** (Semanas 11 a 16) necesarios para llevar el MVP desde el estado actual hasta un piloto comercial seguro y legalmente conforme.

**Tabla 18.1.** *Planificación consolidada por fases/Sprints adaptativos de AgroMatch (ejecutado vs. proyectado).*

| Fase / Sprint | Horizonte Temporal | Objetivos y Actividades Principales | Entregable Verificable (Incremento) | Estado Real y Ajustes Aplicados |
|---|---|---|---|---|
| **Sprint 1: Fase Fundacional, Esquema Relacional y Seguridad Base** | Semanas 1–2 | Inicialización Next.js + TypeScript, modelado inicial en Supabase (`profiles`, `products`, `chats`, `messages`, `official_market_prices`), autenticación JWT y vistas `/login` y `/profile`. | Base de datos relacional operativa, autenticación por rol y gestión de perfil con "Zona de Peligro" (`delete_own_account`). | **Completado.** Se incorporó eliminación autónoma de cuenta alineada a derechos de supresión de datos. |
| **Sprint 2: Ingesta ODEPA y Panel Inicial de Precios** | Semanas 3–4 | Construcción de `/api/sync-market`, normalización de registros CKAN y componente gráfico `MarketPanel.tsx` con Recharts. | Endpoint ETL funcional con `upsert` y caché en `official_market_prices`. | **Completado con pivote posterior.** El contraste real con datos de Ñuble demostró cobertura y frecuencia insuficientes de ODEPA, originando la arquitectura colaborativa del Sprint 5. |
| **Sprint 3: Georreferenciación, Radar y Catálogo** | Semanas 5–6 | Integración de `MapRadar.tsx` con Leaflet/OpenStreetMap, contenedor diferido `MapRadarWrapper.tsx` (`ssr: false`), formulario de cosechas con GPS en `/dashboard` y carga de fotos (`product-images`). | Catálogo SSR público (`src/app/page.tsx`) y radar cartográfico interactivo centrado en Ñuble/usuario. | **Completado.** Se separó el mapa en importación dinámica sin SSR para evitar bloqueo del hilo principal en móviles rurales. |
| **Sprint 4: Órdenes de Compra, Matching Básico, Chat Realtime y Modal de Acuerdo** | Semanas 7–8 | CRUD de `purchase_orders`, cruce básico oferta/demanda en `/dashboard`, mensajería instantánea `ChatWidget.tsx` (Supabase Realtime) y registro inicial `EscrowAgreementModal.tsx`. | Prototipo MVP funcional de punta a punta con chat en tiempo real y registro de acuerdos en estado `pending`. | **Completado (con alcance acotado).** Se postergó deliberadamente el cobro real de dinero por restricciones económicas y legales. |
| **Sprint 5: Hardening de Seguridad, Pizarra Colaborativa ($k \ge 3$) y Estudio Económico** | Semanas 9–10 | Auditoría adversarial técnica de Fase B; endurecimiento de `/api/sync-market` (`CRON_SECRET`, `timingSafeEqual`), cabeceras HTTP, `validations.ts`, `imageUpload.ts`; Pizarra Colaborativa (`CollaborativePriceBoard.tsx`, `priceCalculations.ts`, `/api/market-prices/collaborative`, migración `20261114000001_*.sql`); 49 tests Vitest; estudio y auditoría económica 36M. | Rama `hardening/sync-market` con 49/49 tests aprobados, migración SQL lista localmente y dossier económico-adversarial completo. | **Completado en local.** Pendiente fusión a `main` y aplicación autorizada de migración SQL en Supabase remoto. |
| **Sprint 6 *(Proyectado)*: Remediación Pre-Piloto y Migraciones Fase B** | Semanas 11–12 | Ajuste de copy en `EscrowAgreementModal.tsx` (Ley 19.496), corrección de `Sidebar.tsx`, definición de CSP en `next.config.ts`, aplicación controlada de migraciones Fase B (RLS `profiles`/`purchase_orders`, `business_matches`, RPC `get_b2b_matches_preview`, `complete_escrow_transaction`) y ejecución de pruebas pgTAP (`PRU-09` a `PRU-14`). | Instancia Supabase endurecida y verificada con pruebas adversariales de privacidad y seguridad aprobadas. | **Pendiente (Post-Defensa / Pre-Piloto).** |
| **Sprint 7 *(Proyectado)*: Validación Empírica en Terreno y Auditoría UX/Rendimiento** | Semanas 13–14 | Ejecución de 30 entrevistas estructuradas ($N \ge 15$ productores + $N \ge 15$ compradores en Chillán, San Carlos, Coihueco y Bulnes) según guiones de `MATRIZ_FUENTES_Y_ENTREVISTAS.md`, medición Lighthouse 4G/3G y auditoría WCAG 2.1 AA (`PRU-16` a `PRU-18`). | Informe empírico Go/No-Go sobre disposición a pagar (`WTP`), frecuencia real, *churn* y rendimiento móvil medido. | **Pendiente (Condición obligatoria antes de invertir en pagos).** |
| **Sprint 8 *(Proyectado)*: Piloto Comercial Fase 0–1 (SaaS sin Custodia) / Integración Split PSP** | Semanas 15–16 | Si el resultado del Sprint 7 es *GO*: lanzamiento de piloto comercial bajo Modelo C (SaaS sin custodia) o integración de Fintoc Split Payments / Webpay Mall + asesoría legal/tributaria SII (`DTE 43`), monitoreo Uptime/Sentry y planes Vercel/Supabase Pro. | Plataforma en piloto comercial controlado con observabilidad activa y modelo de ingresos validado. | **Pendiente (Sujeto a decisión Go/No-Go del Sprint 7).** |

**[INSERTAR FIGURA 18.1 — CARTA GANTT Y HOJA DE RUTA DE FASES Y SPRINTS ADAPTATIVOS DEL PROYECTO AGROMATCH]**

**Especificación técnica para construcción manual de la Figura 18.1:**

1. **Nombre formal del diagrama:** Figura 18.1. Carta Gantt y hoja de ruta de fases y Sprints adaptativos del proyecto AgroMatch (Semanas 1 a 16).
2. **Tipo de notación o estándar:** Diagrama de Gantt (cronograma de barras horizontales con hitos, dependencias entre tareas y diferenciación cromática entre fases ejecutadas y proyectadas).
3. **Indicador de la rúbrica que satisface:** Indicador **2.1.6.16** (Carta Gantt o fases de desarrollo según la metodología utilizada).
4. **Capítulo y subsección exacta:** Capítulo 18, Subsección 18.1.
5. **Ubicación precisa dentro del texto:** Inmediatamente después de la Tabla 18.1 y antes de la Subsección 18.2.
6. **Elementos, actores, entidades, componentes y relaciones que debe contener:**
   - **Eje horizontal:** Semanas 1 a 16 agrupadas en 8 Sprints quincenales, con línea vertical de corte clara al final de la Semana 10 rotulada `"Corte Actual — Defensa Proyecto de Título (23-11-2026)"`.
   - **Eje vertical (barras por Sprint y tareas clave):**
     - *Sprints 1–4 (Color verde — Ejecutado MVP):* Esquema/Auth -> ETL ODEPA -> Mapa/GPS/Catálogo -> Órdenes/Chat/Modal Escrow.
     - *Sprint 5 (Color azul — Ejecutado Hardening y Auditoría):* Auditoría Fase B -> Pizarra Colaborativa + 49 Tests Vitest -> Estudio y Auditoría Económica 36M.
     - *Sprints 6–8 (Color gris/punteado — Proyectado Post-Defensa):* Remediación y Migraciones Remotas -> Validación Campo $N \ge 30$ + Lighthouse/WCAG (Hito diamante: *Decisión Go/No-Go*) -> Piloto Comercial / Split PSP + SII.
   - **Dependencias (flechas fin-a-inicio):** Sprint 1 -> Sprint 2/3 -> Sprint 4 -> Sprint 5 -> Sprint 6 -> Sprint 7 (Hito Go/No-Go) -> Sprint 8.
7. **Nivel de detalle esperado:** Nivel táctico-ejecutivo con barras por semana, hitos clave, dependencias críticas y separación visual inequívoca entre trabajo completado y trabajo futuro.
8. **Breve descripción académica que acompañará al diagrama:**
   > La Figura 18.1 presenta la evolución cronológica de AgroMatch bajo Scrum adaptativo. La línea de corte en la Semana 10 distingue con transparencia los cinco Sprints ya ejecutados —que culminan en un MVP endurecido con 49 pruebas automatizadas y auditoría técnico-económica— de los tres Sprints proyectados que condicionan cualquier inversión en pasarelas de pago al resultado de la validación empírica en terreno.
9. **Referencias o fuentes técnicas que fundamentan su construcción:** Tabla 5 de `entregable 2.docx`, historial de commits `git log`, `PLAN_MIGRACIONES_FASE_B.md` y `MATRIZ_FUENTES_Y_ENTREVISTAS.md`.

### 18.2 Justificación de la Adecuación del Cronograma respecto de los Objetivos y Funcionalidades (Indicador 2.1.6.17)

La secuencialidad y distribución temporal del cronograma resultan técnicamente adecuadas y coherentes con los cuatro objetivos específicos planteados en el Capítulo 5 por cinco razones fundamentadas en la ejecución real del proyecto:

1. **Priorización de cimientos de datos e identidad antes de la interfaz compleja (Alineación con OE2 y OE3):** Ubicar el modelo relacional, la autenticación JWT y la separación de roles en el Sprint 1 evitó retrabajos estructurales al construir las vistas de publicación, catálogo y mensajería en los Sprints 3 y 4, garantizando desde el inicio la propiedad de registros y el derecho al olvido.
2. **Validación temprana de la fuente de datos externa que permitió pivotar a tiempo (Alineación con OE1 y OE3):** Implementar la ingesta de ODEPA en el Sprint 2 permitió contrastar empíricamente la cobertura y actualización real de sus microdatos para la Región de Ñuble, revelando que solo el 7,66 % del valor de Agro Chillán declara origen local y que ODEPA no provee precios comunitarios granulares en tiempo real. Gracias al enfoque adaptativo Scrum, este hallazgo pudo absorberse ordenadamente en el Sprint 5 mediante la Pizarra Colaborativa con $k$-anonimato, sin descartar el trabajo previo (relegado a referencia secundaria opcional).
3. **Separación entre endurecimiento local y migración productiva remota (Mitigación de riesgo técnico):** Dedicar el Sprint 5 a auditoría adversarial, validaciones de entrada, cabeceras HTTP y 49 pruebas automatizadas antes de ejecutar migraciones destructivas o cambios RLS en producción (diferidos al Sprint 6) evita rupturas silenciosas y garantiza reversibilidad controlada.
4. **Postergación deliberada de la pasarela de pagos real hasta completar validación económica y de campo (Alineación con OE1):** La auditoría económica demostró que implementar precipitadamente una pasarela bajo la comisión original del 1 % habría construido software sobre un modelo con pérdida estructural garantizada. Situar la validación en terreno ($N \ge 30$, Sprint 7) como puerta de decisión *Go/No-Go* previa a la integración de *Split Payments* y `DTE 43` (Sprint 8) protege recursos financieros, tiempo de ingeniería y cumplimiento regulatorio.
5. **Realismo del esfuerzo frente a un desarrollador único:** A diferencia de cronogramas rígidos que prometen en 8 semanas un marketplace completo con pagos custodiados, logística de fletes y modelos de *Machine Learning*, esta planificación acota el horizonte académico (Semanas 1–10) a un MVP funcional, probado y auditado, dejando explícitamente calendarizadas las fases de validación y escalamiento comercial (Semanas 11–16).

---

## CAPÍTULO 19. RESULTADOS, CONCLUSIONES Y TRABAJO FUTURO

### 19.1 Síntesis de Resultados Verificados

El desarrollo del Proyecto de Título AgroMatch produjo resultados verificables en tres dimensiones:

- **Dimensión de Ingeniería de Software:** Se construyó un prototipo web responsivo funcional sobre Next.js 16.3.0, React 19.2.8, TypeScript 5, TailwindCSS v4, Supabase, Leaflet 1.9.4 y Recharts 3.10.1 que implementa autenticación por roles, edición de perfil y borrado definitivo de cuenta, catálogo SSR, publicación de cosechas con GPS e imágenes validadas, radar interactivo de Ñuble, órdenes de demanda, matching básico bidireccional, chat en tiempo real vía WebSockets, endpoint cron ODEPA endurecido y arquitectura de Pizarra Colaborativa con $k$-anonimato ($k \ge 3$ productores independientes, $\ge 2$ compradores, 1 voto/productor y redondeo a CLP 10). La calidad lógica de las utilidades críticas y rutas API se verificó mediante **49 de 49 pruebas automatizadas aprobadas en Vitest 4.1.12** (5,39 s).
- **Dimensión de Privacidad y Seguridad:** La auditoría adversarial de Fase B permitió detectar y corregir en diseño y migraciones locales vulnerabilidades severas (falso $k$-anonimato basado en conteo de filas, riesgo de ataques por diferencias, omisión de `search_path` en funciones `SECURITY DEFINER`, bypass de estados Escrow y falta de coordenadas reales del comprador).
- **Dimensión Económica y Regulatoria:** El modelamiento financiero a 36 meses (0 errores de fórmula en Excel COM, verificado con recálculo independiente en Python) y su auditoría adversarial posterior **refutaron definitivamente la viabilidad de la comisión pura del 1 %** (`LTV/CAC = 0,41x`; pérdida 36M de -CLP 65,46M Base / -CLP 28,50M Lean) y establecieron que el **Modelo Híbrido D** solo resulta viable bajo condiciones estrictas aún no comprobadas empíricamente ($N = 0$), exigiendo además resolver la contradicción entre Khipu cuenta única (CLP 434) y *Split Payments* legales (Fintoc CLP 1.904, que revierte el Híbrido D Base a -CLP 1,81M EBIT sin ajuste de tarifa).

### 19.2 Conclusiones por Objetivo Específico

1. **Respecto a OE1 (Diagnóstico y Factibilidad):** Se comprobó mediante fuentes oficiales (INE 2024, BCN/SII 2024, ODEPA-CIREN 2024 y ODEPA CKAN 2025–2026) que el problema de intermediación y desabastecimiento local en Ñuble es estructural y cuantificable (69,31 % de la oferta origen Ñuble sale a Santiago; 92,34 % del volumen en Agro Chillán viene de otras regiones). Sin embargo, el proyecto solo es factible económicamente si abandona la comisión del 1 %, evita asumir logística propia (lección de Frubana), adopta una monetización híbrida o SaaS inicial sin custodia directa de fondos y valida empíricamente sus supuestos comerciales antes de incurrir en costos fijos de nómina.
2. **Respecto a OE2 (Selección Tecnológica y Modelamiento):** El análisis multicriterio justificó objetivamente la elección de Scrum adaptativo y el stack serverless Next.js + TypeScript + Supabase + Vercel + Leaflet, logrando bajo costo inicial y alta productividad. La formalización de cuatro procesos BPMN, diagramas UML, topología en tres anillos, infraestructura en cuatro niveles, arquitectura multicapa y diccionario de datos completo proporciona una base ingenieril trazable para la defensa y evolución del sistema.
3. **Respecto a OE3 (Prototipo MVP):** El prototipo cumple la totalidad del ciclo básico de conexión B2B directa y sienta la base técnica de la Pizarra Colaborativa de Precios conforme a principios de privacidad de la Ley N.° 21.719, manteniendo transparencia total sobre los módulos que siguen en estado parcial (migración SQL remota pendiente y acuerdo Escrow sin pasarela financiera real).
4. **Respecto a OE4 (Calidad, Gobernanza TI y Planificación):** Se establecieron KPI SMART, SLA realistas diferenciados de métricas medidas, un plan de pruebas con 49 casos automatizados ejecutados y 10 grupos de pruebas pendientes claramente identificados, cumplimiento progresivo de estándares internacionales y procedimientos de continuidad, cambios e incidentes acordes al tamaño del proyecto.

### 19.3 Limitaciones y Trabajo Futuro Obligatorio Pre-Producción

Antes de transitar desde el prototipo académico a una operación comercial abierta en la Región de Ñuble, deberán completarse seis acciones obligatorias en estricto orden de prioridad:

1. **Corregir el texto contractual de `EscrowAgreementModal.tsx`** para eliminar toda afirmación de custodia o retención real de dinero mientras no exista integración con un PSP autorizado (prevención de infracción a Ley N.° 19.496), y corregir las deudas técnicas puntuales (`Sidebar.tsx`, `CSP` en `next.config.ts` y desacoplamiento de `force-dynamic` frente a `revalidate`).
2. **Aplicar de manera controlada y auditada las migraciones de Fase B en Supabase** (`20261114000001_collaborative_price_board_privacy.sql`, hardening RLS de `profiles` y `purchase_orders`, `business_matches`, `get_b2b_matches_preview`, `complete_escrow_transaction` y eliminación de tabla *legacy* `transactions`), ejecutando las 32 pruebas adversariales pgTAP (`PRU-09` a `PRU-14`).
3. **Ejecutar validación empírica en terreno ($N \ge 30$)** con productores y compradores HORECA/verdulerías de Chillán, San Carlos, Coihueco y Bulnes, midiendo disposición a pagar real, billetera local por segmento, frecuencia de compra, resistencia al pago contado y riesgo de evasión por WhatsApp.
4. **Recalibrar el modelo financiero con *Split Payments* reales e impuestos:** Actualizar el modelo Excel incorporando costo real de pasarela Split (ej. Fintoc API Directo CLP 1.904 o *pass-through*), CAC dentro de todos los puntos de equilibrio, vinculación de `Prod. Activos` a la capacidad de oferta, presupuesto legal mensual e IDPC ProPyme (`12,5 %`).
5. **Obtener opinión jurídica y tributaria formal** sobre mandato mercantil, emisión de `DTE 43` (Liquidación-Factura), encuadre bajo Ley N.° 20.950 / CNF Cap. III.J y cumplimiento integral de la Ley N.° 21.719 (incluyendo trazabilidad de revocación y política de privacidad).
6. **Ejecutar auditoría de rendimiento móvil rural (Lighthouse 3G/4G) y accesibilidad WCAG 2.1 AA**, implementar el tutorial interactivo y mejoras UX levantadas en la Matriz CDM (etiqueta retiro/despacho, línea de tiempo visual de estados y notas de voz en chat) y activar telemetría productiva (Vercel Analytics, Sentry y monitoreo Uptime) sobre planes Vercel Pro y Supabase Pro.

---

## CAPÍTULO 20. BIBLIOGRAFÍA (NORMAS APA 7)

AXELOS. (2019). *ITIL Foundation: ITIL 4 edition*. The Stationery Office.

Biblioteca del Congreso Nacional de Chile [BCN]. (2026a). *Reportes comunales: Chillán 2026 y estadísticas de empresas SII (Año Tributario 2024)*. Sistema Integrado de Información Territorial (SIIT). https://www.bcn.cl/siit/reportescomunales/comunas_v.html?anno=2026&idcom=16101

Biblioteca del Congreso Nacional de Chile [BCN]. (2026b). *Nuestro país: Región de Ñuble*. Sistema Integrado de Información Territorial (SIIT). https://www.bcn.cl/siit/nuestropais/region16

Comisión para el Mercado Financiero [CMF]. (2024). *Norma de Carácter General N.° 502: Regula el registro, autorización y obligaciones de los prestadores de servicios financieros de la Ley Fintec*. Gobierno de Chile. https://www.cmfchile.cl/institucional/mercados/ver_archivo.php?archivo=/web/compendio/ncg/ncg_502_2024.pdf

Congreso Nacional de Chile. (1997). *Ley N.° 19.496: Establece normas sobre protección de los derechos de los consumidores*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/

Congreso Nacional de Chile. (2016). *Ley N.° 20.950: Autoriza emisión y operación de medios de pago con provisión de fondos por entidades no bancarias*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/

Congreso Nacional de Chile. (2023). *Ley N.° 21.521: Promueve la competencia e inclusión financiera a través de la innovación y tecnología en la prestación de servicios financieros (Ley Fintec)*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1187323

Congreso Nacional de Chile. (2024). *Ley N.° 21.719: Regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1209272

Dirección del Trabajo. (2026). *Evolución del Ingreso Mínimo Mensual (IMM) vigente desde mayo de 2026 (Ley N.° 21.830)*. Gobierno de Chile. https://www.dt.gob.cl/portal/1626/w3-article-60141.html

División de Gobierno Digital. (2025). *Guía práctica de implementación de la nueva Ley de Protección de Datos Personales (Ley N.° 21.719)*. Ministerio Secretaría General de la Presidencia de Chile. https://wikiguias.digital.gob.cl/datos-personales/guia-practica-implementacion-nueva-ley-datos-personales

Fintoc. (2026a). *Pagos para e-commerce en Chile*. Consultado el 14 de noviembre de 2026. https://www.fintoc.com/cl/industria/ecommerce

Fintoc. (2026b). *Accept split payments: Technical documentation*. Consultado el 14 de noviembre de 2026. https://docs.fintoc.com/guides/payments/accept-a-payment/accept-split-payments

Flow. (2026). *Tarifas vigentes Flow Chile*. Consultado el 14 de noviembre de 2026. https://web.flow.cl/es-cl/tarifas/

Forbes Colombia. (2025, agosto). *Frubana pone fin a sus operaciones*. https://forbes.co/negocios/frubana-pone-fin-a-sus-operaciones

Instituto Nacional de Estadísticas [INE]. (2022). *VIII Censo Nacional Agropecuario y Forestal: Resultados para la Región de Ñuble*. Gobierno de Chile.

Instituto Nacional de Estadísticas [INE]. (2025, marzo). *Presentación regional Censo de Población y Vivienda 2024: Región de Ñuble*. Gobierno de Chile. https://censo2024.ine.gob.cl/wp-content/uploads/2025/03/16_PRESENTACION_REGIONAL-NUBLE.pdf

International Organization for Standardization [ISO]. (2019). *Security and resilience — Business continuity management systems — Requirements* (ISO Standard No. 22301:2019).

International Organization for Standardization [ISO]. (2022). *Information security, cybersecurity and privacy protection — Information security management systems — Requirements* (ISO/IEC Standard No. 27001:2022).

International Organization for Standardization [ISO]. (2023). *Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model* (ISO/IEC Standard No. 25010:2023).

Khipu. (2026). *Tarifas de pagos instantáneos Chile*. Consultado el 14 de noviembre de 2026. https://www.khipu.com/page/tarifas-instantaneos-chile

Mercado Pago Chile. (2026). *Tarifas de Checkout en Chile*. Consultado el 14 de noviembre de 2026. https://www.mercadopago.cl/herramientas-para-vender/check-out

Ministerio del Interior y Seguridad Pública. (2020). *Decreto Supremo N.° 19: Aprueba la Política Nacional de Desarrollo Rural*. Diario Oficial de la República de Chile. https://www.odepa.gob.cl/dpto-desarrollo-rural/politica-nacional-de-desarrollo-rural

NIC Chile. (2026). *Tarifas de inscripción y renovación de dominios .cl*. Universidad de Chile. https://nic.cl/dominios/tarifas.html

Object Management Group [OMG]. (2011). *Business Process Model and Notation (BPMN), Version 2.0* (ISO/IEC 19510:2013). https://www.omg.org/spec/BPMN/2.0/

Object Management Group [OMG]. (2017). *OMG Unified Modeling Language (OMG UML), Version 2.5.1*. https://www.omg.org/spec/UML/2.5.1/

Oficina de Estudios y Políticas Agrarias [ODEPA]. (2025). *Precios mayoristas de frutas y hortalizas 2025 y 2026 YTD* [Conjunto de datos abiertos CKAN, recursos `92353fad-463e-4e85-a3ff-accb0286d0c5` y `580beca0-e87e-4dd4-9e8a-0bd92773f4a6`]. Ministerio de Agricultura de Chile. https://datos.odepa.gob.cl/api/3/action/datastore_search

Oficina de Estudios y Políticas Agrarias [ODEPA]. (2026a). *Ficha regional: Región de Ñuble*. Biblioteca Digital ODEPA, Ministerio de Agricultura de Chile. https://bibliotecadigital.odepa.gob.cl/items/900d1744-d19f-4482-88b6-921f30e22b22

Oficina de Estudios y Políticas Agrarias [ODEPA]. (2026b, octubre). *Boletín de la papa: Octubre 2026*. Ministerio de Agricultura de Chile. https://www.odepa.gob.cl/publicaciones/boletines/boletin-de-la-papa-octubre-2026

Oficina de Estudios y Políticas Agrarias [ODEPA]. (s.f.-a). *Estudio de estrategias para reducir las pérdidas de alimentos a nivel predial en la agricultura familiar campesina*. Ministerio de Agricultura de Chile. https://www.odepa.gob.cl/publicaciones/estudios/estudio-estrategias-para-reducir-las-perdidas-de-alimentos-a-nivel-predial-en-la-agricultura-familiar-campesina

Oficina de Estudios y Políticas Agrarias [ODEPA]. (s.f.-b). *Plan de comercialización de los vinos del Valle del Itata y del Tutuvén a través de la puesta en valor de atributos patrimoniales*. Ministerio de Agricultura de Chile. https://www.odepa.gob.cl/contenidos-rubro/coordinacion-publico-privada/comision-nacional-de-la-vitivinicultura/plan-comercializacion-vinos-valle-itata-y-tutuven

Oficina de Estudios y Políticas Agrarias [ODEPA], & Centro de Información de Recursos Naturales [CIREN]. (2024, diciembre). *Catastro Frutícola Región de Ñuble: Principales resultados 2024*. Biblioteca Digital ODEPA. https://bibliotecadigital.odepa.gob.cl/items/894277da-3715-42f3-9e4b-6b4c773d041e/full

Organización de las Naciones Unidas para la Alimentación y la Agricultura [FAO]. (s.f.). *Ferias libres en Chile: Estructura y rol en el abastecimiento de alimentos frescos*. https://www.fao.org/4/as114s/as114s.pdf

OWASP Foundation. (2021). *OWASP Top 10:2021 — The ten most critical web application security risks*. https://owasp.org/Top10/

PostgreSQL Global Development Group. (2026). *PostgreSQL documentation: Row security policies and PL/pgSQL*. https://www.postgresql.org/docs/

Servicio de Impuestos Internos [SII]. (2026a). *Valores de la Unidad de Fomento (UF) 2026*. Gobierno de Chile. https://www.sii.cl/valores_y_fechas/uf/uf2026.htm

Servicio de Impuestos Internos [SII]. (2026b). *Valores de la UTM y UTA 2026*. Gobierno de Chile. https://www.sii.cl/valores_y_fechas/utm/utm2026.htm

Servicio de Impuestos Internos [SII]. (2026c). *Dólar observado 2026*. Gobierno de Chile. https://www.sii.cl/valores_y_fechas/dolar/dolar2026.htm

Supabase Inc. (2026). *Supabase documentation: Row Level Security, Realtime, Storage and pricing*. Consultado el 14 de noviembre de 2026. https://supabase.com/docs

Sweeney, L. (2002). k-anonymity: A model for protecting privacy. *International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems*, 10(5), 557–570. https://doi.org/10.1142/S0218488502001648

Transbank S.A. (2026). *Tarifas públicas Webpay*. Consultado el 14 de noviembre de 2026. https://publico.transbank.cl/tarifas

Vercel Inc. (2026). *Next.js documentation: App Router, Server Components, Data Fetching and Vercel pricing*. Consultado el 14 de noviembre de 2026. https://nextjs.org/docs

World Wide Web Consortium [W3C]. (2018). *Web Content Accessibility Guidelines (WCAG) 2.1*. https://www.w3.org/TR/WCAG21/

*Nota bibliográfica de integridad documental:* En los entregables previos del proyecto se incluyeron referencias a *INIA (2021), Informativo INIA Quilamapu N.° 45*, *El Mostrador Mercados (2021)* (sobre Tamed Smart Foods), un enlace de prensa en *Radio Favorita (2026)* y un video en YouTube (`Links.txt`). Por no haberse podido acceder al texto completo original o verificar el número/página exacto del ejemplar en esta auditoría, se mantienen consignados como antecedentes heredados en el Anexo C hasta que el autor verifique sus ejemplares originales antes de incorporarlos como fuente primaria definitiva.

---

## CAPÍTULO 21. ANEXOS

### ANEXO A. Matriz de Trazabilidad Completa de los 17 Indicadores de la Rúbrica Oficial

**Tabla A.1.** *Matriz de trazabilidad entre los 17 indicadores de la rúbrica, capítulos del informe, figuras, tablas y fuentes verificadas.*

| Indicador | Descripción Oficial del Indicador | Capítulos / Secciones | Tablas y Figuras Asociadas | Fuentes y Evidencias Verificadas |
|---|---|---|---|---|
| **2.1.1.1** | Análisis comparativo cualitativo y cuantitativo para seleccionar tecnologías y metodologías (factibilidad técnica, económica e implementativa). | Cap. 7 (7.1–7.4) y Cap. 8 (8.1–8.2) | Tablas 7.1–7.4, 8.1, 8.2 | `entregable 2.docx`, `Modelo_Financiero_AgroMatch_36M.xlsx`, `AUDITORIA_ADVERSARIAL_MODELO_ECONOMICO_AGROMATCH.md`, SII/ODEPA/PSP 2026. |
| **2.1.1.2** | Descripción de herramientas, aplicaciones, lenguajes, hardware y servicios TI requeridos. | Cap. 8 (8.3) | Tabla 8.3 | `package.json`, `tsconfig.json`, `next.config.ts`, Supabase/Vercel pricing, `entregable 2.docx`. |
| **2.1.2.3** | Modelamiento y descripción BPMN de al menos tres procesos principales del negocio con sus subprocesos. | Cap. 10 (10.1–10.4) | Figuras 10.1, 10.2, 10.3, 10.4 *(4 procesos)* | OMG BPMN 2.0, `src/app/`, `src/components/`, `src/app/api/`, migración `20261114000001_*.sql`. |
| **2.1.2.4** | Diagramas UML de casos de uso y componentes. | Cap. 11 (11.1–11.2) | Figuras 11.1, 11.2 | OMG UML 2.5.1, estructura real del repositorio `src/`. |
| **2.1.2.5** | Diagrama del modelo de datos y diccionario de datos. | Cap. 12 (12.1–12.2) | Figura 12.1; Tablas 12.1–12.9 | Migraciones `20261022000000_*.sql`, `20261114000001_*.sql`, consultas en `src/`, `DISEÑO_CORREGIDO_FASE_B.md`. |
| **2.1.2.6** | Diagrama y descripción de la topología de comunicación. | Cap. 11 (11.3) | Figura 11.3 | `next.config.ts`, `sync-market/route.ts`, `ChatWidget.tsx`, `MapRadar.tsx`, Supabase/Vercel docs. |
| **2.1.2.7** | Diagrama de diseño de infraestructura. | Cap. 11 (11.4) | Figura 11.4 | `entregable 2.docx`, especificaciones cloud Vercel/Supabase AWS/ODEPA/OSM. |
| **2.1.2.8** | Diagrama de arquitectura especificando infraestructura TI, software y hardware. | Cap. 11 (11.5–11.6) | Figura 11.5; Tabla 11.1 | Repositorio completo `agromatch`, `DISEÑO_CORREGIDO_FASE_B.md`, auditoría de contraste. |
| **2.1.3.9** | Indicadores KPI definidos mediante metodología SMART. | Cap. 13 (13.1) | Tabla 13.1 (10 KPI, 9 atributos c/u) | Salida `npm test`, `priceCalculations.ts`, `MATRIZ_FUENTES_Y_ENTREVISTAS.md`, `3_1_3_4_ficha_testeo_iteracion.png`. |
| **2.1.3.10** | Niveles de servicio SLA y resultados esperados por el cliente. | Cap. 13 (13.2) | Tabla 13.2 (6 SLA, 7 atributos c/u) | Planes comerciales Vercel Pro / Supabase Pro, `sync-market/route.ts`, diferenciación explícita meta vs. medido. |
| **2.1.4.11** | Plan de pruebas detallado. | Cap. 14 (14.1–14.2) | Tabla 14.1 (18 casos, 8 atributos c/u) | Corrida real Vitest `4.1.12` (49/49 tests, 23-11-2026), `PLAN_PRUEBAS_FASE_B.md`. |
| **2.1.4.12** | Normas y estándares incorporados, con justificación. | Cap. 15 | Tabla 15.1 (12 marcos técnicos y legales) | ISO 25010/27001/22301, OWASP, WCAG 2.1, BPMN, UML, ITIL 4, Leyes 21.719, 20.950, 21.521, 19.496, SII. |
| **2.1.5.13** | Servicios TI, infraestructura, procesos y funciones para cumplir objetivos de disponibilidad. | Cap. 16 (16.1) | Sec. 16.1 y vínculo con Tabla 13.2 | Arquitectura Vercel Edge/Supavisor, manejo `PGRST202`, timeout ODEPA, estacionalidad ODEPA 2,374x. |
| **2.1.5.14** | Procedimientos proactivos y reactivos para continuidad operacional y recuperación ante desastres. | Cap. 16 (16.2) | Tabla 16.1; Figura 16.1 | ISO 22301, rollback en `20261114000001_*.sql`, Vercel Instant Rollback, Supabase PITR. |
| **2.1.5.15** | Procedimientos de gestión de cambios, configuración, entregables e incidentes. | Cap. 17 (17.1–17.4) | Tabla 17.1; vínculo con Figura 16.1 | `git branch -a`, `git log` (9 commits), `supabase/migrations/`, ITIL 4. |
| **2.1.6.16** | Carta Gantt o fases de desarrollo según la metodología utilizada. | Cap. 18 (18.1) | Tabla 18.1; Figura 18.1 | `entregable 2.docx` (Tabla 5), historial Git real, hoja de ruta Fase B y validación. |
| **2.1.6.17** | Justificación de la adecuación del cronograma respecto de los objetivos y funcionalidades. | Cap. 18 (18.2) | Sec. 18.2 y trazabilidad a Cap. 5 | Coherencia entre OE1–OE4, pivote ODEPA -> Pizarra Colaborativa y puerta Go/No-Go económica. |

---

### ANEXO B. Listado Consolidado de Diagramas Pendientes de Construcción Manual

En cumplimiento de la instrucción del autor de construir personalmente todos los diagramas, la Tabla B.1 consolida los **12 diagramas especificados** a lo largo del informe (con sus 9 elementos técnicos detallados junto a cada marcador).

**Tabla B.1.** *Inventario consolidado de figuras a construir manualmente por el autor.*

| Figura | Nombre Formal | Notación / Estándar | Indicador(es) | Ubicación Exacta en el Informe |
|---|---|---|---|---|
| **Figura 10.1** | Proceso de Registro, Autenticación y Publicación Georreferenciada de Oferta Agrícola | BPMN 2.0 (OMG) | 2.1.2.3 | Cap. 10, Subsección 10.1 |
| **Figura 10.2** | Proceso de Registro de Demanda, Exploración en Radar, Emparejamiento y Negociación Directa B2B | BPMN 2.0 (OMG) | 2.1.2.3 | Cap. 10, Subsección 10.2 |
| **Figura 10.3** | Proceso de Formalización de Acuerdo Comercial, Flujo Escrow/Split Pago Objetivo y Disociación Irreversible | BPMN 2.0 (OMG) | 2.1.2.3 | Cap. 10, Subsección 10.3 |
| **Figura 10.4** | Proceso de Consulta de Pizarra Colaborativa de Precios Reales y Sincronización Secundaria ODEPA | BPMN 2.0 (OMG) | 2.1.2.3 | Cap. 10, Subsección 10.4 |
| **Figura 11.1** | Diagrama UML de Casos de Uso del Sistema AgroMatch | UML 2.5.1 | 2.1.2.4 | Cap. 11, Subsección 11.1 |
| **Figura 11.2** | Diagrama UML de Componentes del Sistema AgroMatch | UML 2.5.1 | 2.1.2.4 | Cap. 11, Subsección 11.2 |
| **Figura 11.3** | Diagrama de Topología de Comunicación y Patrones de Red | Topología de Red | 2.1.2.6 | Cap. 11, Subsección 11.3 |
| **Figura 11.4** | Diagrama de Diseño de Infraestructura Física y Tecnológica Cloud | UML Despliegue / Cloud | 2.1.2.7 | Cap. 11, Subsección 11.4 |
| **Figura 11.5** | Diagrama de Arquitectura General de la Solución (Infraestructura TI, Software y Hardware) | Arquitectura Multicapa / C4 | 2.1.2.8 | Cap. 11, Subsección 11.5 |
| **Figura 12.1** | Diagrama del Modelo Entidad-Relación (MER) de AgroMatch | MER *Crow's Foot* | 2.1.2.5 | Cap. 12, Subsección 12.1 |
| **Figura 16.1** | Diagrama de Flujo de Continuidad Operacional, Recuperación ante Desastres y Escalamiento de Incidentes | Flujo Operacional / BPMN | 2.1.5.14, 2.1.5.15 | Cap. 16, Subsección 16.2.2 |
| **Figura 18.1** | Carta Gantt y Hoja de Ruta de Fases y Sprints Adaptativos (Semanas 1 a 16) | Diagrama de Gantt | 2.1.6.16 | Cap. 18, Subsección 18.1 |

---

### ANEXO C. Registro de Vacíos de Información, Contradicciones Documentales y Decisiones Pendientes

La Tabla C.1 consolida todos los vacíos de evidencia, contradicciones detectadas entre documentos previos y decisiones que el autor debe confirmar o completar antes de la entrega final y defensa.

**Tabla C.1.** *Lista de vacíos, discrepancias y antecedentes que debe aportar o decidir el autor.*

| ID | Tipo | Descripción Exacta del Vacío o Contradicción | Acción Requerida del Autor antes de la Defensa |
|---|---|---|---|
| **V-01** | Dato institucional faltante | Portada: falta nombre del profesor guía oficial de Proyecto de Título, sección/código de asignatura y fecha exacta de entrega definitiva. | Completar tabla de portada institucional. |
| **V-02** | Contradicción documental | `Entregable 1` y `Entregable 2` citan `81,5 %` de pequeña agricultura y márgenes `150 %–300 %` atribuidos a INIA (2021) / INE, mientras el VIII Censo oficial verificado reporta `75,0 %` de UPA `< 20 ha` y no se cuenta con el PDF del Informativo INIA N.° 45 para corroborar la brecha `150 %–300 %`. | Aportar PDF oficial del Informativo INIA Quilamapu N.° 45 si desea citar esas cifras; en caso contrario, mantener únicamente las cifras oficiales verificadas en este informe. |
| **V-03** | Contradicción código vs. presentación | `AgroMatch_Evaluacion3_INACAP.pptx` y la Matriz PESTAL mencionan un *"tutorial guiado integrado en la app"*, pero dicho componente no existe en `src/`. | Confirmar si se implementará un tutorial interactivo antes de la defensa o si se retirará esa afirmación de las diapositivas de defensa. |
| **V-04** | Evidencia empírica faltante | Las fichas `3_1_2_3` y `3_1_3_4` describen un plan de testeo con 4 agricultores y 3 comercios, pero no existen actas firmadas ni datos primarios en el repositorio; además, el estudio económico registra `N = 0` entrevistas cuantitativas sobre disposición a pagar (`WTP`). | Aportar registros/actas reales si el testeo de I+E III fue ejecutado en terreno, y ejecutar al menos un sondeo piloto preliminar usando los guiones de `MATRIZ_FUENTES_Y_ENTREVISTAS.md` (o defender honestamente que la validación de campo corresponde a la fase de piloto post-MVP). |
| **V-05** | Decisión financiera y de pasarela | En `Modelo_Financiero_AgroMatch_36M.xlsx`, Híbrido D Base usa Khipu cuenta única (`CLP 434`), lo que contradice la regla *no-custody*; al cambiar a Fintoc Split (`CLP 1.904`), el EBIT 36M pasa a `-CLP 1,81M`. Además, falta incluir `CAPEX legal CLP 450k`, presupuesto legal mensual e `IDPC 12,5 %`. | Definir ante comisión si la propuesta comercial de defensa será: **(a)** Fase 0–1 con Modelo C SaaS sin custodia (`CLP 0` comisión transaccional), o **(b)** Híbrido D recalibrado con comisión `3,5 %` o *pass-through* del costo Split al comprador. |
| **V-06** | Deuda técnica de verificación en remoto | La migración `20261114000001_collaborative_price_board_privacy.sql` y las migraciones 1–4 de Fase B aún no están aplicadas en Supabase remoto; `PRU-09` a `PRU-17` siguen pendientes de ejecución real. | Decidir si antes de la defensa se aplicará la migración en un entorno staging/producción para capturar evidencia real de pruebas pgTAP, Lighthouse 4G y WCAG 2.1 AA. |
| **V-07** | Brecha legal UI (`Ley 19.496`) | `src/components/EscrowAgreementModal.tsx` exhibe `"Total bajo custodia Escrow"` sin pasarela real conectada. | Planificar parche de texto antes de cualquier demostración con usuarios reales o salida pública. |
| **V-08** | Fuentes de `Links.txt` pendientes de verificación completa | `Links.txt` incluye un video de YouTube (`W1Y0GHPaWR4`), una nota en `radiofavorita.cl` (04-05-2026) y el estudio ODEPA sobre variación del tipo de cambio que no fueron citados como estadística central al no requerirse para los cálculos principales. | Confirmar si desea incorporar algún testimonio cualitativo de dichas fuentes (con citación APA 7 completa tras revisar el contenido exacto). |

---

### ANEXO D. Revisión de Coherencia Técnica, Económica y Académica (Checklist Pre-Defensa)

1. **Coherencia Problema -> Objetivos -> Solución:** El problema central (intermediación/desvío de oferta hacia Santiago + opacidad de precios locales + desconfianza transaccional) se vincula directamente con los objetivos específicos (`OE1`–`OE4`) y con los módulos reales del MVP (catálogo georreferenciado, chat directo y Pizarra Colaborativa anonimizada con ODEPA como respaldo secundario). **Estado: Coherente.**
2. **Coherencia Diseño vs. Implementación:** Todas las funcionalidades han sido etiquetadas sin ambigüedad como *Implementadas*, *Parcialmente implementadas* o *Diseñadas/Proyectadas*, evitando atribuir al código capacidades inexistentes (pagos reales, PostGIS activo, matching Haversine en BD o tutorial integrado). **Estado: Verificado.**
3. **Coherencia Económica y Legal:** Se abandonó la defensa insostenible de la comisión del 1 %, se corrigió el encuadre inexacto de la Ley Fintec N.° 21.521 / 5.000 UF incorporando el marco real (`Ley 20.950`, `DTE 43`, `Ley 21.719`, `Ley 19.496`) y se expusieron con honestidad los supuestos no comprobados y los puntos de quiebre del Modelo Híbrido D. **Estado: Coherente y defendible.**
4. **Coherencia con la Rúbrica Oficial (17 Indicadores):** Los 17 indicadores (`2.1.1.1` a `2.1.6.17`) cuentan con desarrollo sustantivo dedicado, tablas estructuradas con todos los campos exigidos (9 campos en KPI SMART, 7 en SLA, 8 en Plan de Pruebas) y especificaciones manuales completas para las 12 figuras pendientes. **Estado: 17/17 cubiertos (pendiente únicamente la inserción de las 12 figuras dibujadas manualmente por el autor y el cierre de los vacíos del Anexo C).**
