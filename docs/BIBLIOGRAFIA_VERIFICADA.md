# BIBLIOGRAFÍA VERIFICADA Y METODOLOGÍA DE SELECCIÓN DOCUMENTAL (NORMA APA 7.ª EDICIÓN)

**Proyecto:** AgroMatch — Informe de Proyecto de Título (`TIHI84`), Ingeniería en Informática, INACAP  
**Indicador directo respaldado:** **`1.1.2.4`** (*"Realiza un proceso de búsqueda, análisis y selección de fuentes bibliográficas que sustenten la propuesta de solución"*, `4,8 pts`) y **`2.1.4.12`** (*"Normas y estándares incorporados"*, `3,6 pts`).  
**Regla de integridad aplicada:** Ningún autor, año, título, DOI o enlace ha sido inventado. Se distingue explícitamente entre evidencia científica revisada por pares, estadísticas oficiales del Estado de Chile, cuerpos legales vigentes, estándares técnicos internacionales y referencias heredadas pendientes de verificación física por el autor. ODEPA se utiliza exclusivamente como fuente estadística territorial e insumo secundario, nunca como única base del análisis de mercado.

---

## 1. PROCESO METODOLÓGICO DE BÚSQUEDA, ANÁLISIS Y SELECCIÓN BIBLIOGRÁFICA (INDICADOR `1.1.2.4`)

Para sustentar el diagnóstico del problema en la Región de Ñuble, el marco teórico y las decisiones arquitectónicas, financieras y legales de AgroMatch, se ejecutó un protocolo sistemático en tres etapas:

### 1.1 Etapa de Búsqueda y Motores/Repositorios Consultados
1. **Bases científicas y estándares de ingeniería:** IEEE/ACM/World Scientific (`DOI` verificados para privacidad y $k$-anonimato), catálogos oficiales de **ISO/IEC** (`25010:2023`, `27001:2022`, `27002:2022`, `22301:2019`), **Object Management Group (OMG)** (`BPMN 2.0`, `UML 2.5.1`), **OWASP Foundation** (`Top 10:2021`), **W3C** (`WCAG 2.1`) y **AXELOS** (`ITIL 4`).
2. **Fuentes estadísticas e institucionales públicas chilenas:** **Instituto Nacional de Estadísticas (INE)** (VIII Censo Nacional Agropecuario y Forestal 2021/2022 y Censo de Población y Vivienda 2024), **Biblioteca del Congreso Nacional de Chile (BCN / SIIT)** (estadísticas comunales y empresas SII Año Tributario 2024), **CIREN**, **FAO**, **Ministerio del Interior (PNDR)** y **ODEPA** (Catastro Frutícola, estudios de pérdida predial en AFC y microdatos mayoristas CKAN 2025–2026).
3. **Repositorio jurídico y regulatorio nacional:** **Ley Chile (BCN)** (`Leyes N.° 21.719, 20.950, 21.521, 19.496, 21.755, 21.830` y `D.L. N.° 825`), **Comisión para el Mercado Financiero (CMF)** (`NCG N.° 502`), **Banco Central de Chile** (`CNF Capítulo III.J`), **Servicio de Impuestos Internos (SII)** (`Circular N.° 127/1977`, `Res. Ex. N.° 108/2005` sobre `DTE 43` e indicadores UF/UTM/Dólar 2026) y **División de Gobierno Digital**.
4. **Documentación técnica primaria de plataformas y PSP:** Documentación oficial de **Next.js / Vercel**, **Supabase**, **PostgreSQL**, **OpenStreetMap Foundation** y tarifarios públicos chilenos de **Fintoc**, **Transbank**, **Khipu**, **Flow**, **Mercado Pago Chile** y **NIC Chile** auditados en noviembre de 2026.

### 1.2 Criterios de Inclusión y Exclusión Aplicados

| Criterio | Regla de Inclusión | Regla de Exclusión |
|---|---|---|
| **Pertinencia territorial y sectorial** | Estadísticas desagregadas para la **Región de Ñuble / Chillán** o normativa aplicable en Chile. | Estudios agrícolas genéricos de otros países sin equivalencia con la AFC chilena. |
| **Verificabilidad primaria** | Presencia de identificador oficial (Ley/Norma, DOI, URL institucional activa o microdato reproducible). | Citas de segunda mano cuyo documento original no pudo verificarse (relegadas a la Sección 3 de este documento). |
| **Diversidad de fuentes (No-monopolio de ODEPA)** | Triangulación obligatoria entre **INE + BCN/SII + FAO/Sercotec + Literatura Científica + Tarifarios PSP**, manteniendo a ODEPA solo como fuente complementaria. | Uso de ODEPA como única fuente de precios o dimensionamiento comercial. |
| **Actualidad tecnológica y legal** | Normas vigentes al corte de noviembre de 2026 (incluyendo Ley N.° 21.719, NCG 502 CMF, ISO/IEC 25010:2023 y Next.js 16 / React 19). | Versiones obsoletas de estándares o supuestos regulatorios refutados. |

---

## 2. LISTADO COMPLETO DE REFERENCIAS VERIFICADAS EN FORMATO APA 7 (51 FUENTES)

### 2.1 Literatura Científica, Estándares Internacionales de Ingeniería y Marcos de Gobernanza TI

AXELOS. (2019). *ITIL Foundation: ITIL 4 edition*. The Stationery Office.
- *Cita en texto:* `(AXELOS, 2019)` | *Tipo:* Marco internacional de gestión de servicios TI | *Uso en informe:* Capítulos 15, 16 y 17.

International Organization for Standardization. (2019). *Security and resilience — Business continuity management systems — Requirements* (ISO Standard No. 22301:2019). https://www.iso.org/standard/75106.html
- *Cita en texto:* `(International Organization for Standardization [ISO], 2019)` / `(ISO, 2019)` | *Tipo:* Estándar internacional | *Uso en informe:* Capítulos 15 y 16 (BIA y DRP).

International Organization for Standardization. (2022a). *Information security, cybersecurity and privacy protection — Information security management systems — Requirements* (ISO/IEC Standard No. 27001:2022). https://www.iso.org/standard/27001
- *Cita en texto:* `(ISO, 2022a)` | *Tipo:* Estándar internacional de seguridad | *Uso en informe:* Capítulos 15 y 16.

International Organization for Standardization. (2022b). *Information security, cybersecurity and privacy protection — Information security controls* (ISO/IEC Standard No. 27002:2022). https://www.iso.org/standard/75652.html
- *Cita en texto:* `(ISO, 2022b)` | *Tipo:* Estándar internacional de controles de seguridad | *Uso en informe:* Capítulo 15.

International Organization for Standardization. (2023). *Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model* (ISO/IEC Standard No. 25010:2023). https://www.iso.org/standard/78176.html
- *Cita en texto:* `(ISO, 2023)` | *Tipo:* Estándar internacional de calidad de software | *Uso en informe:* Capítulos 9 y 15.

Object Management Group. (2011). *Business Process Model and Notation (BPMN), Version 2.0* (ISO/IEC 19510:2013). https://www.omg.org/spec/BPMN/2.0/
- *Cita en texto:* `(Object Management Group [OMG], 2011)` / `(OMG, 2011)` | *Tipo:* Estándar de modelamiento de procesos | *Uso en informe:* Capítulos 10 y 15.

Object Management Group. (2017). *OMG Unified Modeling Language (OMG UML), Version 2.5.1*. https://www.omg.org/spec/UML/2.5.1/
- *Cita en texto:* `(OMG, 2017)` | *Tipo:* Estándar de modelamiento de software | *Uso en informe:* Capítulos 11 y 15.

OWASP Foundation. (2021). *OWASP Top 10:2021 — The ten most critical web application security risks*. https://owasp.org/Top10/
- *Cita en texto:* `(OWASP Foundation, 2021)` | *Tipo:* Estándar de seguridad de aplicaciones web | *Uso en informe:* Capítulos 14 y 15.

Sweeney, L. (2002). k-anonymity: A model for protecting privacy. *International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems*, 10(5), 557–570. https://doi.org/10.1142/S0218488502001648
- *Cita en texto:* `(Sweeney, 2002)` | *Tipo:* **Artículo científico revisado por pares** | *Uso en informe:* Capítulos 6, 9, 12 y 15 (fundamento matemático del $k$-anonimato en la Pizarra Colaborativa).

World Wide Web Consortium. (2018). *Web Content Accessibility Guidelines (WCAG) 2.1*. https://www.w3.org/TR/WCAG21/
- *Cita en texto:* `(World Wide Web Consortium [W3C], 2018)` / `(W3C, 2018)` | *Tipo:* Estándar de accesibilidad web | *Uso en informe:* Capítulos 9, 14 y 15.

---

### 2.2 Fuentes Estadísticas, Demográficas y Sectoriales Oficiales (Chile y Región de Ñuble)

Biblioteca del Congreso Nacional de Chile. (2026a). *Reportes comunales: Chillán 2026 y estadísticas de empresas SII (Año Tributario 2024)*. Sistema Integrado de Información Territorial (SIIT). https://www.bcn.cl/siit/reportescomunales/comunas_v.html?anno=2026&idcom=16101
- *Cita en texto:* `(Biblioteca del Congreso Nacional de Chile [BCN], 2026a)` / `(BCN, 2026a)` | *Tipo:* Estadística oficial SII/BCN | *Uso en informe:* Capítulos 2, 3 y 7 (40.386 empresas en Ñuble; 7.093 Sector A; 2.838 Sector I HORECA; 12.695 Sector G).

Biblioteca del Congreso Nacional de Chile. (2026b). *Nuestro país: Región de Ñuble*. Sistema Integrado de Información Territorial (SIIT). https://www.bcn.cl/siit/nuestropais/region16
- *Cita en texto:* `(BCN, 2026b)` | *Tipo:* Información territorial oficial | *Uso en informe:* Capítulo 2 (21 comunas y 3 provincias: Diguillín, Punilla e Itata).

El Diario Inmobiliario. (s.f.). *Almacenes de barrio: Hay 146 mil en Chile y el 53 % se ubica en el hogar del propietario* [Nota sobre Estudio Nacional de Almacenes de Barrio de Sercotec]. Recuperado el 14 de noviembre de 2026, de https://eldiarioinmobiliario.cl/noticias/almacenes-de-barrio-hay-146-mil-en-chile-y-el-53-se-ubica-en-el-hogar-del-propietario/
- *Cita en texto:* `(El Diario Inmobiliario, s.f.)` | *Tipo:* Fuente secundaria sobre estudio institucional Sercotec | *Uso en informe:* Capítulo 7 (estimación de comercio minorista de barrio).

Forbes Colombia. (2025, agosto). *Frubana pone fin a sus operaciones*. https://forbes.co/negocios/frubana-pone-fin-a-sus-operaciones
- *Cita en texto:* `(Forbes Colombia, 2025)` | *Tipo:* Prensa económica especializada | *Uso en informe:* Capítulos 4 y 6 (evidencia empírica del fracaso de modelos B2B *asset-heavy* con flota y bodegas propias).

Instituto Nacional de Estadísticas. (2022). *VIII Censo Nacional Agropecuario y Forestal: Resultados para la Región de Ñuble*. Gobierno de Chile. https://www.ine.gob.cl/estadisticas/economia/agricultura-agroindustria-y-pesca/censos-agropecuarios
- *Cita en texto:* `(Instituto Nacional de Estadísticas [INE], 2022)` / `(INE, 2022)` | *Tipo:* Estadística censal oficial | *Uso en informe:* Capítulos 2 y 3 (12.171 UPA en Ñuble; 9.132 UPA $< 20\text{ ha}$ = `75,0 %`).

Instituto Nacional de Estadísticas. (2025, marzo). *Presentación regional Censo de Población y Vivienda 2024: Región de Ñuble*. Gobierno de Chile. https://censo2024.ine.gob.cl/wp-content/uploads/2025/03/16_PRESENTACION_REGIONAL-NUBLE.pdf
- *Cita en texto:* `(INE, 2025)` | *Tipo:* Estadística censal oficial | *Uso en informe:* Capítulo 2 (512.289 habitantes en Ñuble; 190.382 en Chillán).

Ministerio del Interior y Seguridad Pública. (2020). *Decreto Supremo N.° 19: Aprueba la Política Nacional de Desarrollo Rural*. Diario Oficial de la República de Chile. https://www.odepa.gob.cl/dpto-desarrollo-rural/politica-nacional-de-desarrollo-rural
- *Cita en texto:* `(Ministerio del Interior y Seguridad Pública, 2020)` | *Tipo:* Política pública oficial | *Uso en informe:* Capítulos 2 y 4.

Oficina de Estudios y Políticas Agrarias. (2025). *Precios mayoristas de frutas y hortalizas 2025 y 2026 YTD* [Conjunto de datos abiertos CKAN, recursos `92353fad-463e-4e85-a3ff-accb0286d0c5` y `580beca0-e87e-4dd4-9e8a-0bd92773f4a6`]. Ministerio de Agricultura de Chile. https://datos.odepa.gob.cl/api/3/action/datastore_search
- *Cita en texto:* `(Oficina de Estudios y Políticas Agrarias [ODEPA], 2025)` / `(ODEPA, 2025)` | *Tipo:* Microdatos públicos oficiales (usados para diagnóstico de flujos y referencia secundaria, no como fuente única de precios) | *Uso en informe:* Capítulos 2, 3 y 7.

Oficina de Estudios y Políticas Agrarias. (2026a). *Ficha regional: Región de Ñuble*. Biblioteca Digital ODEPA, Ministerio de Agricultura de Chile. https://bibliotecadigital.odepa.gob.cl/items/900d1744-d19f-4482-88b6-921f30e22b22
- *Cita en texto:* `(ODEPA, 2026a)` | *Tipo:* Informe institucional oficial | *Uso en informe:* Capítulo 2 (PIB silvoagropecuario regional).

Oficina de Estudios y Políticas Agrarias. (2026b, octubre). *Boletín de la papa: Octubre 2026*. Ministerio de Agricultura de Chile. https://www.odepa.gob.cl/publicaciones/boletines/boletin-de-la-papa-octubre-2026
- *Cita en texto:* `(ODEPA, 2026b)` | *Tipo:* Boletín estadístico sectorial | *Uso en informe:* Capítulos 2 y 3 (volatilidad real del precio de la papa en Chillán).

Oficina de Estudios y Políticas Agrarias. (s.f.-a). *Estudio de estrategias para reducir las pérdidas de alimentos a nivel predial en la agricultura familiar campesina*. Ministerio de Agricultura de Chile. https://www.odepa.gob.cl/publicaciones/estudios/estudio-estrategias-para-reducir-las-perdidas-de-alimentos-a-nivel-predial-en-la-agricultura-familiar-campesina
- *Cita en texto:* `(ODEPA, s.f.-a)` | *Tipo:* Estudio institucional | *Uso en informe:* Capítulos 2 y 4.

Oficina de Estudios y Políticas Agrarias. (s.f.-b). *Plan de comercialización de los vinos del Valle del Itata y del Tutuvén a través de la puesta en valor de atributos patrimoniales*. Ministerio de Agricultura de Chile. https://www.odepa.gob.cl/contenidos-rubro/coordinacion-publico-privada/comision-nacional-de-la-vitivinicultura/plan-comercializacion-vinos-valle-itata-y-tutuven
- *Cita en texto:* `(ODEPA, s.f.-b)` | *Tipo:* Estudio institucional territorial | *Uso en informe:* Capítulo 2.

Oficina de Estudios y Políticas Agrarias y Centro de Información de Recursos Naturales. (2024, diciembre). *Catastro Frutícola Región de Ñuble: Principales resultados 2024*. Biblioteca Digital ODEPA. https://bibliotecadigital.odepa.gob.cl/items/894277da-3715-42f3-9e4b-6b4c773d041e/full
- *Cita en texto:* `(ODEPA y CIREN, 2024)` | *Tipo:* Catastro estadístico oficial | *Uso en informe:* Capítulo 2 (`8,32 %` destino mercado interno fresco).

Organización de las Naciones Unidas para la Alimentación y la Agricultura. (s.f.). *Ferias libres en Chile: Estructura y rol en el abastecimiento de alimentos frescos*. https://www.fao.org/4/as114s/as114s.pdf
- *Cita en texto:* `(Organización de las Naciones Unidas para la Alimentación y la Agricultura [FAO], s.f.)` / `(FAO, s.f.)` | *Tipo:* Organismo internacional | *Uso en informe:* Capítulo 7 (participación del canal tradicional de ferias libres en Chile).

---

### 2.3 Marco Legal, Regulatorio, Laboral y Tributario Chileno

Banco Central de Chile. (s.f.). *Compendio de Normas Financieras: Capítulo III.J (Sistemas de pago a través de tarjetas y otros medios electrónicos)*. https://www.bcentral.cl/
- *Cita en texto:* `(Banco Central de Chile, s.f.)` | *Tipo:* Regulación financiera oficial | *Uso en informe:* Capítulos 2, 7 y 15.

Comisión para el Mercado Financiero. (2024). *Norma de Carácter General N.° 502: Regula el registro, autorización y obligaciones de los prestadores de servicios financieros de la Ley Fintec*. Gobierno de Chile. https://www.cmfchile.cl/institucional/mercados/ver_archivo.php?archivo=/web/compendio/ncg/ncg_502_2024.pdf
- *Cita en texto:* `(Comisión para el Mercado Financiero [CMF], 2024)` / `(CMF, 2024)` | *Tipo:* Norma regulatoria oficial | *Uso en informe:* Capítulos 7 y 15.

Congreso Nacional de Chile. (1997). *Ley N.° 19.496: Establece normas sobre protección de los derechos de los consumidores*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=61438
- *Cita en texto:* `(Congreso Nacional de Chile, 1997)` | *Tipo:* Ley de la República | *Uso en informe:* Capítulos 7, 9 y 15.

Congreso Nacional de Chile. (2016). *Ley N.° 20.950: Autoriza emisión y operación de medios de pago con provisión de fondos por entidades no bancarias*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1096097
- *Cita en texto:* `(Congreso Nacional de Chile, 2016)` | *Tipo:* Ley de la República | *Uso en informe:* Capítulos 2, 7 y 15.

Congreso Nacional de Chile. (2023). *Ley N.° 21.521: Promueve la competencia e inclusión financiera a través de la innovación y tecnología en la prestación de servicios financieros (Ley Fintec)*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1187323
- *Cita en texto:* `(Congreso Nacional de Chile, 2023)` | *Tipo:* Ley de la República | *Uso en informe:* Capítulos 2, 7 y 15.

Congreso Nacional de Chile. (2024). *Ley N.° 21.719: Regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1209272
- *Cita en texto:* `(Congreso Nacional de Chile, 2024)` | *Tipo:* Ley de la República | *Uso en informe:* Capítulos 1, 2, 4, 6, 7, 9, 10, 12, 13, 15 y 16.

Congreso Nacional de Chile. (2025). *Ley N.° 21.755: Modifica diversos cuerpos legales con el objeto de simplificar y agilizar la regulación de permisos sectoriales y establece normas tributarias transitorias para Pymes*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1214890
- *Cita en texto:* `(Congreso Nacional de Chile, 2025)` | *Tipo:* Ley de la República | *Uso en informe:* Capítulos 7 y 15 (tasa transitoria IDPC ProPyme 12,5 %).

Congreso Nacional de Chile. (2026). *Ley N.° 21.830: Reajusta el monto del ingreso mínimo mensual y otros beneficios que indica*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1225354
- *Cita en texto:* `(Congreso Nacional de Chile, 2026)` | *Tipo:* Ley de la República | *Uso en informe:* Capítulo 7 (IMM CLP 553.553).

Dirección del Trabajo. (2026). *Evolución del Ingreso Mínimo Mensual (IMM) vigente desde mayo de 2026 (Ley N.° 21.830)*. Gobierno de Chile. https://www.dt.gob.cl/portal/1626/w3-article-60141.html
- *Cita en texto:* `(Dirección del Trabajo, 2026)` | *Tipo:* Fuente laboral oficial | *Uso en informe:* Capítulo 7.

División de Gobierno Digital. (2025). *Guía práctica de implementación de la nueva Ley de Protección de Datos Personales (Ley N.° 21.719)*. Ministerio Secretaría General de la Presidencia de Chile. https://wikiguias.digital.gob.cl/datos-personales/guia-practica-implementacion-nueva-ley-datos-personales
- *Cita en texto:* `(División de Gobierno Digital, 2025)` | *Tipo:* Guía técnica gubernamental | *Uso en informe:* Capítulos 7 y 15.

Ministerio de Hacienda. (1974). *Decreto Ley N.° 825: Ley sobre Impuesto a las Ventas y Servicios*. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?i=1210921
- *Cita en texto:* `(Ministerio de Hacienda, 1974)` | *Tipo:* Cuerpo legal tributario | *Uso en informe:* Capítulos 7 y 15 (IVA 19 %).

Servicio de Impuestos Internos. (1977). *Circular N.° 127: Imparte instrucciones sobre emisión de liquidaciones-facturas por comisionistas, consignatarios y otros mandatarios*. Gobierno de Chile. https://www.sii.cl/
- *Cita en texto:* `(Servicio de Impuestos Internos [SII], 1977)` / `(SII, 1977)` | *Tipo:* Normativa tributaria oficial | *Uso en informe:* Capítulos 7 y 15.

Servicio de Impuestos Internos. (2005, 24 de octubre). *Resolución Exenta SII N.° 108: Establece normas y procedimientos de operación referentes a la emisión de liquidaciones-facturas electrónicas (DTE Tipo 43)*. Gobierno de Chile. https://www.sii.cl/
- *Cita en texto:* `(SII, 2005)` | *Tipo:* Normativa tributaria oficial | *Uso en informe:* Capítulos 7 y 15.

Servicio de Impuestos Internos. (2026a). *Valores de la Unidad de Fomento (UF) 2026*. Gobierno de Chile. Recuperado el 14 de noviembre de 2026, de https://www.sii.cl/valores_y_fechas/uf/uf2026.htm
- *Cita en texto:* `(SII, 2026a)` | *Tipo:* Indicador financiero oficial | *Uso en informe:* Capítulo 7 (`UF = CLP 41.329,80`).

Servicio de Impuestos Internos. (2026b). *Valores de la UTM y UTA 2026*. Gobierno de Chile. Recuperado el 14 de noviembre de 2026, de https://www.sii.cl/valores_y_fechas/utm/utm2026.htm
- *Cita en texto:* `(SII, 2026b)` | *Tipo:* Indicador tributario oficial | *Uso en informe:* Capítulo 7 (`UTM = CLP 72.440`).

Servicio de Impuestos Internos. (2026c). *Dólar observado 2026*. Gobierno de Chile. Recuperado el 14 de noviembre de 2026, de https://www.sii.cl/valores_y_fechas/dolar/dolar2026.htm
- *Cita en texto:* `(SII, 2026c)` | *Tipo:* Indicador cambiario oficial | *Uso en informe:* Capítulo 7 (`USD = CLP 984,49`).

---

### 2.4 Documentación Técnica Primaria de Plataformas TI y Tarifarios Oficiales de Servicios / PSP

Fintoc. (2026a). *Pagos para e-commerce en Chile*. Recuperado el 14 de noviembre de 2026, de https://www.fintoc.com/cl/industria/ecommerce
- *Cita en texto:* `(Fintoc, 2026a)` | *Tipo:* Documentación comercial PSP | *Uso en informe:* Capítulo 7 (Tabla 7.3).

Fintoc. (2026b). *Accept split payments: Technical documentation*. Recuperado el 14 de noviembre de 2026, de https://docs.fintoc.com/guides/payments/accept-a-payment/accept-split-payments
- *Cita en texto:* `(Fintoc, 2026b)` | *Tipo:* Documentación técnica API PSP | *Uso en informe:* Capítulos 6 y 7 (`settlement_recipient` y `charge_processing_fee`).

Flow. (2026). *Tarifas vigentes Flow Chile*. Recuperado el 14 de noviembre de 2026, de https://web.flow.cl/es-cl/tarifas/
- *Cita en texto:* `(Flow, 2026)` | *Tipo:* Tarifario público PSP | *Uso en informe:* Capítulo 7 (Tabla 7.3).

Khipu. (2026). *Tarifas de pagos instantáneos Chile*. Recuperado el 14 de noviembre de 2026, de https://www.khipu.com/page/tarifas-instantaneos-chile
- *Cita en texto:* `(Khipu, 2026)` | *Tipo:* Tarifario público PSP | *Uso en informe:* Capítulo 7 (Tabla 7.3).

Mercado Pago Chile. (2026). *Tarifas de Checkout en Chile*. Recuperado el 14 de noviembre de 2026, de https://www.mercadopago.cl/herramientas-para-vender/check-out
- *Cita en texto:* `(Mercado Pago Chile, 2026)` | *Tipo:* Tarifario público PSP | *Uso en informe:* Capítulo 7 (Tabla 7.3).

NIC Chile. (2026). *Tarifas de inscripción y renovación de dominios .cl*. Universidad de Chile. Recuperado el 14 de noviembre de 2026, de https://nic.cl/dominios/tarifas.html
- *Cita en texto:* `(NIC Chile, 2026)` | *Tipo:* Tarifario oficial registro de dominios | *Uso en informe:* Capítulo 7 (Tabla 7.2).

OpenStreetMap Foundation. (s.f.). *Tile usage policy*. Operations Working Group. Recuperado el 23 de noviembre de 2026, de https://operations.osmfoundation.org/policies/tiles/
- *Cita en texto:* `(OpenStreetMap Foundation, s.f.)` | *Tipo:* Política técnica oficial de infraestructura cartográfica | *Uso en informe:* Capítulos 8, 11 y 16.

PostgreSQL Global Development Group. (2026). *PostgreSQL documentation: Row security policies and PL/pgSQL*. https://www.postgresql.org/docs/
- *Cita en texto:* `(PostgreSQL Global Development Group, 2026)` | *Tipo:* Documentación técnica oficial de motor de base de datos | *Uso en informe:* Capítulos 6, 8 y 12.

Supabase Inc. (2026). *Supabase documentation: Row Level Security, Realtime, Storage, backups and pricing*. Recuperado el 14 de noviembre de 2026, de https://supabase.com/docs
- *Cita en texto:* `(Supabase Inc., 2026)` | *Tipo:* Documentación técnica y tarifaria oficial BaaS | *Uso en informe:* Capítulos 6, 7, 8, 11, 12, 13 y 16.

Transbank S.A. (2026). *Tarifas públicas Webpay*. Recuperado el 14 de noviembre de 2026, de https://publico.transbank.cl/tarifas
- *Cita en texto:* `(Transbank S.A., 2026)` | *Tipo:* Tarifario público PSP | *Uso en informe:* Capítulo 7 (Tabla 7.3).

Vercel Inc. (2026). *Next.js documentation: App Router, Server Components, Data Fetching and Vercel pricing*. Recuperado el 14 de noviembre de 2026, de https://nextjs.org/docs
- *Cita en texto:* `(Vercel Inc., 2026)` | *Tipo:* Documentación técnica y tarifaria oficial framework/cloud | *Uso en informe:* Capítulos 6, 7, 8, 11 y 16.

---

## 3. REFERENCIAS HEREDADAS PENDIENTES DE VERIFICACIÓN FÍSICA POR EL AUTOR (EXCLUIDAS COMO EVIDENCIA PRIMARIA)

En cumplimiento de la regla de no presentar fuentes no verificadas como evidencia comprobada, las siguientes cuatro referencias mencionadas en borradores tempranos (`Entregable 1`, `Entregable 2` y `Links.txt`) **NO se utilizan para sostener estadísticas oficiales del informe** hasta que el autor verifique sus ejemplares originales:

1. **Informativo INIA Quilamapu N.° 45 (2021):** Citado en `Entregable 1/2` para afirmar `81,5 %` de pequeña agricultura y márgenes de intermediación de `150 % a 300 %`. *Estado:* Sin PDF primario en el repositorio; el informe utiliza en su lugar el dato censal oficial del **INE (2022)** (`75,0 %` de UPA `< 20 ha`).
2. **El Mostrador Mercados (2021):** Citado en `Evaluacion2` como referencia periodística sobre *Tamed Smart Foods*. *Estado:* Pendiente verificar URL exacta del artículo si se desea incluir en bibliografía definitiva.
3. **Nota en Radio Favorita (`radiofavorita.cl`, 04-05-2026) y video de YouTube (`W1Y0GHPaWR4`) en `Links.txt`:** *Estado:* Material audiovisual/prensa local opcional; no requerido para sostener los cálculos técnicos ni financieros del informe.
