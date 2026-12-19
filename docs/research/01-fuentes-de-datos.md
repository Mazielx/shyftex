# 01 — Fuentes de datos para SHYFTEX: factibilidad

- **Fecha de verificación:** 2026-12-19. Todo lo marcado como verificado se consultó ese día.
- **Alcance:** precios de súper, precios de gasolina, ubicaciones de tiendas, catálogos de productos, marco legal y proveedores comerciales para una app móvil mexicana que reparte una lista de compras entre tiendas y arma la ruta.
- **Convención:** cada sección separa **Verificado** (consultado en fuente primaria, con URL) de **Inferencia** (mi lectura o estimación sin confirmar). Las muestras descargadas están en `docs/research/muestras/`.

---

## Resumen ejecutivo

| Necesidad | Mejor fuente gratuita | Estado (2026-12-19) | Hueco principal |
|---|---|---|---|
| Precio por tienda y producto | Profeco QQP (CSV, CC BY 4.0) | Vigente, mensual, datos hasta oct 2026 | Desfase de 1 a 5 meses, sin código de barras ni promociones, sin Costco ni Sam's |
| Precio de gasolina por estación | Feed XML CNE (antes CRE) | Vivo, unas 15 mil estaciones | Sin documentación oficial actual que encontrara |
| Ubicación de tiendas | INEGI DENUE (API con token gratuito) | Edición 11/2026 | Requiere mapear la clase SCIAN y el nombre a la cadena |
| Catálogo y código de barras | Open Food Facts (ODbL) | ~19 mil productos con país México | Cobertura parcial; GS1 México cerrado |
| Precio fresco y promociones | Ninguna fuente abierta | — | Hay que generarlo (usuarios o tickets) |
| API de cadenas | Ninguna pública de precios | — | Walmart solo tiene API para vendedores de su marketplace |

---

## 1. Profeco "Quién es Quién en los Precios" (QQP)

### Verificado

**Existe y se publica en dos lugares:**

1. **datos.gob.mx (CKAN 2.11).** Hay un conjunto por año: `programa_quien_es_quien_precios_2024`, `_2025` y `_2026`, publicados por Profeco con licencia **Creative Commons Attribution 4.0**.
   - Fuente: https://www.datos.gob.mx/api/3/action/package_search?q=precios%20profeco
   - El conjunto 2026 (`metadata_modified` 2026-09-22) tiene 9 recursos CSV por quincena: enero (q1 y q2), febrero (q2), mayo, junio y julio (q1 y q2). **El dato más reciente en datos.gob.mx es julio de 2026, segunda quincena.** Faltan febrero q1, marzo y abril.
   - Cada recurso declara `update_frequency: "Mensual"` y `datastore_active: true`.
   - Fuente: https://www.datos.gob.mx/api/3/action/package_show?id=programa_quien_es_quien_precios_2026
2. **Catálogo propio de Profeco.** Ofrece archivos anuales `.rar` de 2015 a 2026, más metadatos y diccionario de datos.
   - Fuente: https://datos.profeco.gob.mx/index.php
   - Según `Metadatos.csv`, la cobertura temporal va de **2015-01-01 a 2026-10-31**, la última modificación es del **25/11/2026** y la actualización es **mensual**.
   - Fuente: https://datos.profeco.gob.mx/docs/qqp/Metadatos.csv (copia en `muestras/qqp_metadatos.csv`)
   - `2026.rar` pesa 74,665,761 bytes, con `Last-Modified: 25 Nov 2026`.
   - Fuente: https://datos.profeco.gob.mx/docs/qqp/2026.rar (solo se revisaron los encabezados HTTP)
   - **Conclusión: el dato más reciente disponible es octubre de 2026,** publicado en el catálogo de Profeco, con un desfase de unas 4 a 8 semanas.

**Formato y esquema.** Es un CSV con 15 columnas:

```
producto, presentacion, marca, categoria, catalogo, precio, fecha_registro,
cadena_comercial, giro, nombre_comercial, direccion, estado, municipio,
latitud, longitud
```

- Fuente: https://datos.profeco.gob.mx/docs/qqp/QQP_diccionario_dataset.csv (copia en `muestras/qqp_diccionario.csv`)
- **No hay columna de código de barras (GTIN/EAN), ni de promoción, ni de disponibilidad.** El producto se identifica con texto libre: producto, presentación y marca.

**API.**

- No existe una API dedicada de QQP. Sí funciona la **API Datastore de CKAN** de datos.gob.mx sobre cada recurso: `datastore_search` admite filtros, búsqueda de texto, `distinct` y paginación.
- `datastore_search_sql` está deshabilitado y responde `"Action name not known"`.
- Ejemplo: https://www.datos.gob.mx/api/3/action/datastore_search?resource_id=40f64926-bd6b-4642-8e04-e767d9775d4d&limit=5
- La descarga directa de los CSV en `repodatos.atdt.gob.mx` devolvió **HTTP 403 (Akamai "Access Denied")** a `curl`, aun con cabeceras de navegador. El Datastore sí respondió.
- El portal de consulta https://qqp.profeco.gob.mx/ es una SPA. Su bundle JS llama a `https://qqp.profeco.gob.mx/api/producto`, una API interna **no documentada** y sin términos de uso publicados. No conviene depender de ella.

**Cobertura medida en el recurso "julio 2026, segunda parte"** (`resource_id 40f64926-…`, consultado vía Datastore):

| Métrica | Valor |
|---|---|
| Registros | 744,623 |
| Fechas de captura | 15 (2026-07-16 a 2026-07-31) |
| Productos genéricos (`producto`) | 766 |
| Combinaciones producto + presentación + marca | 3,869 |
| Cadenas comerciales | 199 |
| Giros | 14 |
| Estados | 29 |
| Municipios | 66 |
| Establecimientos distintos por coordenada | 1,721 |
| Categorías / catálogos | 43 / 10 |

**Registros por cadena en ese recurso**, según la búsqueda de texto del Datastore sobre `cadena_comercial`:

| Cadena | Registros |
|---|---|
| Wal-mart + Wal-mart Express | 139,590 (de ellos, "Wal-mart" exacto: 105,703) |
| Soriana (Hiper, Mega, Mercado) | 179,013 + 14,385 (de ellos, "Mega Soriana" exacto: 41,639) |
| Bodega Aurrera + Express | 76,909 |
| Chedraui | 66,514 |
| La Comer + Fresko | 22,360 |
| H.E.B. (nombre en el dataset: "H.e.b.") | 14,038 |
| Ley | 14,240 |
| Oxxo | 6,596 |
| Alsuper | 4,005 |
| City Market | 2,719 |
| Neto | 844 |
| **Costco, Sam's Club** | **0** (no aparecen) |

- Los catálogos que aparecen en una muestra de Walmart son: Básicos, Frutas y Legumbres, Medicamentos, Electrodomésticos, Pescados y Mariscos, Útiles Escolares y **PACIC**.
- La descripción oficial habla de alimentos, bebidas, higiene, medicamentos, electrodomésticos y productos de temporada.
- Fuente: https://www.datos.gob.mx/api/3/action/package_show?id=programa_quien_es_quien_precios_2026

**Muestras guardadas:**

- `muestras/qqp_2026-07_q2_muestra200.json`: primeros 200 registros del Datastore, central de abasto de Aguascalientes.
- `muestras/qqp_2026-07-q2_walmart_muestra.csv`: 150 registros, "Walmart Sucursal Plaza Galerias", Aguascalientes, 2026-07-21.
- `muestras/qqp_2026-07-q2_soriana_muestra.csv`: 150 registros, "Mega Soriana Sucursal Aguascalientes", 2026-07-20.

Ejemplo de registro:

```
Aceite | Botella 946 Ml. Canola | Canoil | Aceites y Grasas Veg. Comestibles | Básicos | 39.0 | 2026-07-21 | Wal-mart | Supermercado / Tienda de Autoservicio | Walmart Sucursal Plaza Galerias | Independencia 2351 ... Cp. 20128 | Aguascalientes | Aguascalientes | 21.922922 | -102.297692
```

### Inferencia

- **QQP sirve como "precio de referencia" por cadena y ciudad, no como precio vigente en la tienda.** El desfase es de 1 a 2 meses en el catálogo de Profeco y de unos 5 meses en datos.gob.mx. Además, no trae promociones.
- **Cada establecimiento se muestrea en uno o pocos días de la quincena.** En las dos muestras, una sola fecha por tienda.
- **Cobertura geográfica:** 66 municipios cubren las ciudades principales, pero no el país completo. Fuera de esas zonas no hay dato.
- **Costco y Sam's no aparecen.** Tampoco hay GTIN, así que el cruce con el catálogo de la app exige *matching* por texto.
- **Licencia:** CC BY 4.0 permite uso comercial con atribución. Es la base legal más limpia disponible.

---

## 2. Precios de gasolina (CRE → CNE)

### Verificado

**Contexto institucional.** La Comisión Nacional de Energía (CNE) publica hoy los datos que antes publicaba la CRE. Los permisos recientes llevan el formato `CNE/PL/…/EXP/ES/2026`, visible en el feed XML (ver abajo). Los conjuntos en datos.gob.mx están a nombre de la "Comisión Nacional de Energía (CNE)".

**A) Feed XML en tiempo casi real, vivo el 2026-12-19:**

- https://publicacionexterna.azurewebsites.net/publicaciones/prices: 15,373 nodos `<place>`, cada uno con `<gas_price type="regular|premium|diesel">`. Tamaño de unos 2.4 MB.
- https://publicacionexterna.azurewebsites.net/publicaciones/places: 15,057 estaciones, con `name`, `cre_id` (número de permiso) y `location` (x = longitud, y = latitud). Tamaño de unos 3.2 MB.
- Se unen por `place_id`.
- Muestras: `muestras/gasolina_cne_prices_muestra.xml` y `muestras/gasolina_cne_places_muestra.xml` (truncadas).
- No encontré en un sitio gob.mx actual una página que documente oficialmente este feed ni su licencia. Una búsqueda web no devolvió referencias.

**B) Datos abiertos mensuales en datos.gob.mx**, conjunto "Petrolíferos" de la CNE, CC BY 4.0, `metadata_modified` 2026-11-13:

- "Precios promedio diarios de gasolinas y diésel reportados por los permisionarios de estaciones de servicio de expendio al público". Hay un CSV por mes; el más reciente es **septiembre de 2026**, publicado el 2026-11-02.
- Ejemplo: https://repodatos.atdt.gob.mx/api_update/cne/petroliferos/pl_exp_pre_dia_sep26.csv
- También hay un histórico anual de 2017 a 07/2025 y precios en terminales de almacenamiento.
- Fuente: https://www.datos.gob.mx/api/3/action/package_show?id=petroliferos

### Inferencia

- Para la app, **basta el feed XML (A)**, actualizado diariamente o más seguido, o incluso un **precio promedio por estado o ciudad**. El costo de gasolina de una ruta urbana de compras es pequeño y sensible sobre todo a los km recorridos, no al precio exacto de cada estación.
- Riesgo: el feed (A) es un endpoint en Azure **sin contrato de servicio ni licencia explícita** que haya podido verificar. Conviene tener de respaldo el CSV mensual (B, CC BY 4.0) o un parámetro configurable.

---

## 3. APIs, afiliados y términos de uso de las cadenas

### Verificado

**APIs públicas de precios: no encontré ninguna.**

- **Walmart:** tiene un portal de desarrolladores para México, pero es solo para **vendedores del marketplace**, que gestionan sus propios artículos, precios y promociones con OAuth. No sirve para leer precios de tienda. Para usar las APIs hay que estar dado de alta como vendedor en México.
  - Fuentes: https://developer.walmart.com/mx/ y https://developer.walmart.com/mx-marketplace/docs
- **Afiliados de Walmart México:** solo encontré fichas de terceros (FlexOffers, shopper.com, joinotto) con comisiones contradictorias y sin página oficial. **No verificado.**
  - Fuentes: https://www.flexoffers.com/affiliate-programs/walmart-mexico-affiliate-program y https://shopper.com/partnerships/walmart-com-mx-affiliate-program

**robots.txt** (consultados el 2026-12-19):

| Sitio | Reglas relevantes |
|---|---|
| walmart.com.mx | `Disallow: /search*`, `/cart*`, `/checkout*`… (las páginas de producto no están vetadas). https://www.walmart.com.mx/robots.txt |
| bodegaaurrera.com.mx | Igual que Walmart. https://www.bodegaaurrera.com.mx/robots.txt |
| sams.com.mx | `Disallow: /productos/*` y `/search*`. https://www.sams.com.mx/robots.txt |
| soriana.com | Veta parámetros de filtro, carrito y cuenta. https://www.soriana.com/robots.txt |
| chedraui.com.mx | Veta `/search?*` y muchas rutas de departamento. https://www.chedraui.com.mx/robots.txt |
| lacomer.com.mx | **`User-agent: * Disallow: /`**; solo permite buscadores nombrados (Googlebot, Bingbot…). https://www.lacomer.com.mx/robots.txt |
| heb.com.mx | `Disallow: /api/`. https://www.heb.com.mx/robots.txt |
| costco.com.mx | No sirve robots.txt (devuelve la SPA). |

**Protección anti-bots observada:**

- walmart.com.mx y sams.com.mx cargan **PerimeterX (HUMAN)** (`_pxAppId`) y Akamai.
- La página de términos de bodegaaurrera.com.mx devolvió un reto "Mantén presionado el botón para confirmar que no eres un robot" (`px-captcha`).
- lacomer.com.mx responde detrás de Cloudflare.

**Cláusulas de términos de uso** (citas textuales):

- **HEB México** (última actualización 25/08/2025), https://www.heb.com.mx/terminos-y-condiciones, sección II.i:
  - ix: *"Abstenerte de obtener o extraer, de manera directa o indirecta, cualquier información contenida en HEB.COM.MX."*
  - viii: *"Abstenerte de copiar, reenviar, reproducir, reutilizar, vender, transmitir, distribuir, descargar, otorgar licencia, modificar, publicar o usar de alguna otra manera el contenido de HEB.COM.MX para fines públicos o comerciales."*
  - vii: *"Abstenerte de utilizar HEB.COM.MX para revender productos o servicios o hacer uso comercial del mismo, o de sus contenidos."*
- **Soriana**, https://www.soriana.com/static-pages/terminos-y-condiciones.html:
  - *"…está prohibido utilizar o intentar utilizar cualquier otra máquina, software, herramienta, agente u otro dispositivo o mecanismo (incluyendo sin limitación navegadores, spiders, robots, agentes inteligentes) para navegar o buscar en este SITIO, cuando la finalidad sea ilegitima o no haya motivo para su uso…"*
  - También prohíbe *"Copiar para uso en servidores espejo, reproducir, distribuir, descargar, y/o transmitir cualquier contenido del SITIO…"*
- **Chedraui** (última actualización 12 de mayo de 2025), https://www.chedraui.com.mx/terminos-y-condiciones/plataformas-digitales:
  - Sección 2: *"La reimpresión, republicación, distribución, asignación, sublicencia, venta, reproducción electrónica […] le está expresamente prohibido al Usuario, a menos que Chedraui le haya otorgado su autorización previamente y por escrito."*
  - Sección 3: *"el Usuario se obliga a no utilizar ningún dispositivo o software para interferir o atentar con el uso correcto del Sitio"*.
- **Walmart, Bodega Aurrera, Sam's, Costco y La Comer:** **no pude leer el texto de sus términos.** Las páginas son SPA o están detrás del reto anti-bot, y no hubo navegador disponible en esta sesión. **Pendiente de verificar manualmente.**

### Inferencia

- **Ninguna cadena ofrece hoy un canal legítimo y programático para leer precios.** Hacer *scraping* de sus sitios choca con términos explícitos (HEB, Soriana, Chedraui), con robots.txt (La Comer) y con defensas técnicas (Walmart y Sam's con PerimeterX). No es una base sostenible para un MVP.
- **Vía realista a mediano plazo:** acuerdos B2B (feeds de ofertas o folletos) cuando la app tenga usuarios que ofrecer, por ejemplo como canal de retail media.

---

## 4. Marco legal del *scraping*

### Verificado — México

**Ley Federal del Derecho de Autor** (texto vigente, última reforma DOF 14-05-2026), https://www.diputados.gob.mx/LeyesBiblio/pdf/LFDA.pdf:

- **Art. 107:** las bases de datos *"que por razones de selección y disposición de su contenido constituyan creaciones intelectuales, quedarán protegidas como compilaciones. Dicha protección no se extenderá a los datos y materiales en sí mismos."*
- **Art. 108:** *"Las bases de datos que no sean originales quedan, sin embargo, protegidas en su uso exclusivo por quien las haya elaborado, durante un lapso de 5 años."*
- **Art. 110:** el titular puede autorizar o prohibir la *"reproducción permanente o temporal, total o parcial"*, la reordenación y la distribución de la base, *"respecto de la forma de expresión de la estructura de dicha base"*.
- **Art. 14, fr. I:** no son objeto de protección *"Las ideas en sí mismas, las fórmulas, soluciones, conceptos, métodos, sistemas…"*.

**Código Penal Federal** (última reforma DOF 13-11-2026), https://www.diputados.gob.mx/LeyesBiblio/pdf/CPF.pdf:

- **Art. 211 bis 1, segundo párrafo:** *"Al que sin autorización conozca o copie información contenida en sistemas o equipos de informática protegidos por algún mecanismo de seguridad, se le impondrán de tres meses a un año de prisión…"*

**Jurisprudencia:** no encontré tesis de la SCJN sobre *web scraping*. Una búsqueda en scjn.gob.mx solo devolvió resoluciones de transparencia. **Sin precedente mexicano identificado.**

### Verificado — Internacional (referencia, no aplicable directamente en México)

- **EE. UU., *Van Buren v. United States*** (SCOTUS, 2021): interpretación restrictiva de "exceeds authorized access" en la CFAA. https://www.supremecourt.gov/opinions/20pdf/19-783_k53l.pdf
- **EE. UU., *hiQ Labs v. LinkedIn*** (9.º Circuito, 2022): el acceso a datos públicos sin autenticación probablemente no es "sin autorización" según la CFAA. https://cdn.ca9.uscourts.gov/datastore/opinions/2022/04/18/17-16783.pdf
- **EE. UU., *Meta v. Bright Data*** (N.D. Cal., 23-01-2024): el *scraping* sin sesión iniciada de datos públicos no violó los términos de Meta. Meta desistió después. Fuente secundaria: https://techcrunch.com/2024/01/24/court-rules-in-favor-of-a-web-scraper-bright-data-which-meta-had-used-and-then-sued
- **UE, Directiva 96/9/CE** (derecho *sui generis* sobre bases de datos): https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:31996L0009
- **UE, TJUE C-30/14 *Ryanair v PR Aviation*** (2015): una base no protegida por la Directiva puede restringirse por contrato (términos de uso). https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:62014CJ0030

### Inferencia (no es asesoría legal)

- **Un precio individual es un dato y no está protegido por el art. 107.** Pero el catálogo completo de una cadena podría estar protegido como compilación (art. 107) o, si no es original, por 5 años de uso exclusivo (art. 108). Este art. 108 es más amplio que en EE. UU. y se parece al derecho *sui generis* europeo. **Extraer el catálogo de forma masiva y sistemática es el escenario de mayor riesgo.**
- **Saltarse PerimeterX, Cloudflare o un CAPTCHA** podría encuadrarse en el art. 211 bis 1 ("protegidos por algún mecanismo de seguridad"). Es un riesgo penal, no solo civil.
- **Los términos de uso** funcionan como contrato de adhesión. Su incumplimiento da pie a acciones civiles y al bloqueo. La exigibilidad frente a quien solo navega (*browsewrap*) es discutible, pero no conviene ser el caso de prueba.
- **Recomendación:** pedir opinión a un abogado de propiedad intelectual mexicano antes de cualquier extracción de sitios de cadenas.

---

## 5. Proveedores comerciales de datos de precios

### Verificado

- **NielsenIQ México:** mide el canal moderno con datos de las cadenas (Scantrack) y el canal tradicional con auditoría de tiendas (Retail Index). Es medición agregada de ventas por punto de venta para fabricantes y cadenas. **No publica precios de lista.**
  - Fuentes: https://develop.nielseniq.com/global/en/wp-content/uploads/sites/4/2025/03/SMB-Mexico.pdf y https://nielseniq.com/global/es/products/retail-measurement-services-rms/
- **Datasembly:** su Grocery Price Index cubre más de 150,000 tiendas en EE. UU. **No encontré cobertura de México.** https://datasembly.com/grocery-price-index/faq/
- **Bright Data** (precios públicos, pago por uso):
  - Scraper API desde **USD 1.50 / 1K registros**
  - Web Unlocker desde USD 1.50 / 1K solicitudes
  - Dataset Marketplace desde USD 2.50 / 1K registros
  - Proxies residenciales desde USD 2.50–5.00 / GB
  - Nivel gratuito de 5,000 créditos al mes
  - Fuente: https://brightdata.com/pricing
- **Apify:** planes Free (USD 0, USD 5 de uso), Starter (USD 19 al mes), Scale (USD 199) y Business (USD 999). https://apify.com/pricing
- **Kantar Worldpanel y Circana en México:** no pude verificar su oferta ni su precio en esta sesión.

### Inferencia

- **NielsenIQ, Kantar y Circana** venden medición de mercado (ventas, participación, panel de hogares) a fabricantes. No venden "precio vigente por sucursal" como API para apps de consumo. Sus contratos suelen ser de decenas o cientos de miles de USD al año, sin lista pública. **Orden de magnitud no verificado.**
- **Scraping como servicio** (Bright Data, Apify): abarata la parte técnica. Por ejemplo, 100K productos × 4 cadenas × 1 vez por semana ≈ 1.6M registros al mes ≈ USD 2–4K al mes a USD 1.50/1K, más desarrollo. **Pero no elimina el riesgo legal y contractual de la sección 4:** lo traslada.

---

## 6. Alternativas: crowdsourcing, tickets y catálogos

### Verificado

**Open Food Facts:**

- La búsqueda `countries_tags=en:mexico` devuelve **19,105 productos**.
- Licencias: base de datos ODbL 1.0, contenido DbCL 1.0, imágenes CC BY-SA 3.0. https://world.openfoodfacts.org/terms-of-use
- Consulta usada: https://world.openfoodfacts.org/api/v2/search?countries_tags=en:mexico&page_size=1&fields=code
- Prueba puntual: el EAN `7501000111206` (Bimbo, pan blanco 620 g) **sí** está; el `7501055300846` **no**.
- La facet de países y la búsqueda vía `mx.` piden ahora sesión de usuario: respondieron "Page accessible to users with an Open Food Facts account".
- **Open Prices** (precios colaborativos de OFF): **344 precios en MXN** en total. Es una base casi vacía para México. https://prices.openfoodfacts.org/api/v1/prices?currency=MXN&size=1

**GS1 México:**

- Operan el catálogo electrónico Syncfonía y la app Infocode. El acceso es para empresas asociadas.
- **No encontré API pública ni precio de acceso.** Fuentes secundarias: https://marketing4ecommerce.mx/codigo-detras-del-comercio-gs1/ y https://www.milenio.com/negocios/stibo-systems-gs1-mexico-colaboraran-administrar-datos
- El acceso a "Verified by GS1" no se pudo verificar: gs1.org respondió 403.

**CFDI (facturas):**

- El CFDI 4.0 (Anexo 20 del SAT) incluye por concepto: clave de producto o servicio, clave de unidad, cantidad, descripción, valor unitario, importe e impuestos.
- Guía SAT: https://www.sat.gob.mx/minisitio/Factura/documentos/Guia_llenadoCFDI_DPA.pdf

### Inferencia

**Crowdsourcing** (modelo tipo GasBuddy):

- Es la única fuente de **precio fresco y promociones**. Es legalmente limpio: el usuario aporta lo que ve.
- Problema de arranque en frío: Open Prices muestra que, sin incentivos, en México casi nadie aporta.
- Requiere incentivos (ahorro visible, puntos), validación (consenso, caducidad del precio) y foco geográfico (una ciudad).

**OCR de tickets:**

- Los tickets de súper mexicanos son térmicos, con descripciones abreviadas y truncadas (por ejemplo, "LECHE LALA ENT 1L") y a veces sin EAN impreso.
- El OCR captura bien el precio y el total, pero el *matching* al producto canónico es el problema difícil. Requiere un diccionario por cadena (abreviatura → producto), que se puede construir con los propios tickets.
- **Ventaja:** el ticket trae tienda, fecha y precio pagado, con descuentos aplicados. Es la mejor señal de "precio real".
- Hacer pruebas con tickets reales de 4 o 5 cadenas antes de comprometerse.

**CFDI XML:**

- Da líneas estructuradas (descripción, valor unitario) y es mejor que el OCR.
- Pero pocos consumidores facturan el súper, y la descarga masiva del SAT exige e.firma.
- Sirve como fuente secundaria opcional para usuarios que ya facturan.

**Catálogo canónico:**

- Arrancar con los genéricos de QQP (766 productos y 3,869 variantes producto + presentación + marca) más el EAN de Open Food Facts cuando exista.
- Enriquecer con los EAN que lleguen de escaneos y tickets de usuarios.

---

## 7. Ubicaciones de tiendas

### Verificado

**INEGI DENUE:**

- La edición **11/2026** (25-nov-2026) registra 6,148,247 establecimientos. La próxima publicación es el 20-may-2027.
  - Fuente: https://inegi.org.mx/contenidos/saladeprensa/boletines/2026/denue/DENUE2026_11.pdf
- API con métodos `Buscar` (radio máximo de 5,000 m), `Ficha`, `Nombre`, `BuscarEntidad`, `BuscarAreaAct`, `BuscarAreaActEstr` y `Cuantificar`. Requiere **token por registro**; la página no menciona costo.
- Devuelve: latitud y longitud, clase de actividad, nombre, razón social, estrato y dirección.
  - Fuente: https://www.inegi.org.mx/servicios/api_denue.html
- **Licencia: "Términos de Libre Uso" de INEGI.** El usuario *"Puede explotar comercialmente la información, utilizándola como insumo para generar otros productos o servicios"* y *"Debe otorgar los créditos correspondientes al INEGI"*. https://www.inegi.org.mx/inegi/terminos.html

**OpenStreetMap:**

- Licencia ODbL (atribución y *share-alike* de la base derivada).
- Consulta Overpass del 2026-12-19: **1,793 elementos** `shop=supermarket` con `brand` que coincide con Walmart, Bodega Aurrera, Soriana, Chedraui, La Comer, HEB, Costco o Sam's en México. El conteo total de supermercados no se pudo obtener porque el servidor estaba saturado.
- El servidor público de Overpass advierte que es para uso humano; para uso automatizado recomienda una instancia propia.
- Fuente: https://overpass-api.de/api/interpreter

**Google Maps Platform:**

Precios por 1,000 eventos en el primer tramo, con el tope gratuito mensual por SKU. Fuente: https://developers.google.com/maps/billing-and-pricing/pricing

| SKU | Gratis al mes | Precio |
|---|---|---|
| Places Text Search / Nearby Search Pro | 5,000 | USD 32 |
| Place Details Essentials | 10,000 | USD 5 |
| Place Details Pro | 5,000 | USD 17 |
| Routes Compute Routes / Route Matrix Essentials | 10,000 | USD 5 |

Restricciones de los términos de servicio (https://cloud.google.com/maps-platform/terms/maps-service-terms):

- Solo se puede guardar `place_id`. La latitud y longitud de Places se pueden cachear *"for up to 30 consecutive calendar days"*.
- *"Customer must not use Google Maps Content from the Places API in conjunction with a non-Google map."*

### Inferencia

- **DENUE es la base maestra de tiendas:** gratuita, con uso comercial permitido y oficial. Se filtra por clase SCIAN de supermercados, minisupers y tiendas departamentales y por nombre de cadena, y se normaliza a "cadena → sucursal". Se refresca dos veces al año.
- **OSM** complementa con horarios y marcas.
- **Google Places** solo para casos puntuales (horario vigente, sucursal nueva). Sus términos impiden construir un directorio propio persistente a partir de él.
- **Para rutas y tiempos**, la matriz de rutas con Google (USD 5/1K, 10K gratis al mes) o un motor propio con OSRM o Valhalla sobre OSM son ambos viables en un MVP.

---

## Conclusión de factibilidad de datos: **MEDIA**

**Por qué no es baja:**

- Hay una base oficial y abierta (QQP, CC BY 4.0) con precios por sucursal, geolocalizada, de las cadenas objetivo salvo Costco y Sam's, en 29 estados y 66 municipios, actualizada cada mes.
- La gasolina (CNE) y las ubicaciones (DENUE, OSM) están resueltas con fuentes abiertas.
- El cálculo de ruta, distancia y gasolina es totalmente factible.

**Por qué no es alta:**

- **No existe ninguna fuente legítima de precio vigente ni de promociones.** QQP llega con 1 a 5 meses de retraso y sin ofertas.
- Las cadenas prohíben la extracción en sus términos y la bloquean técnicamente.
- No hay GTIN en QQP.
- La disponibilidad (stock) no está en ninguna fuente.
- Lo que hace valiosa a la app ("hoy, aquí, con esta promoción") depende de datos que habrá que **generar** (usuarios o tickets) o **negociar** (cadenas).

## Estrategia de datos recomendada para el MVP

1. **Base de precios = QQP.**
   - Ingesta mensual desde el catálogo de Profeco (`datos.profeco.gob.mx/docs/qqp/AAAA.rar`, el más fresco) con respaldo en el Datastore de datos.gob.mx.
   - Guardar historial y calcular por cadena y ciudad un **precio de referencia** (mediana de las últimas N capturas).
   - Mostrar siempre la fecha de captura y la atribución a "Fuente: Profeco, QQP (CC BY 4.0)".
2. **Lanzar en 1 o 2 ciudades con buena cobertura QQP** (por ejemplo, las zonas metropolitanas con más sucursales en el dataset), no a nivel nacional.
3. **Tiendas = DENUE** (normalizado a cadena y sucursal), cruzado con las coordenadas de QQP para unir precio y sucursal. **Rutas** con Google Routes Essentials u OSRM.
4. **Gasolina = feed XML de la CNE**, con *fallback* al promedio estatal del CSV mensual o a un valor configurable por el usuario (rendimiento km/l).
5. **Capa de frescura generada por usuarios desde el día 1:**
   - Escaneo de **tickets con OCR** como gesto principal: precio real, tienda, fecha y descuentos.
   - Corrección o confirmación rápida de un precio en la tienda.
   - Cada precio de usuario lleva caducidad y peso de confianza, y reemplaza a QQP cuando es más reciente.
6. **Catálogo canónico** a partir de los genéricos de QQP, con el EAN de Open Food Facts cuando exista. Devolver a OFF y Open Prices los EAN y precios que aporten los usuarios (ODbL) solo si se acepta el *share-alike* sobre esa parte.
7. **Promociones:** en el MVP, solo las que reporten los usuarios o los tickets. **Disponibilidad:** no prometerla; usar el lenguaje "precio de referencia" y "último visto".
8. **No hacer *scraping* de sitios de cadenas en el MVP.** Revisar manualmente los términos de Walmart, Bodega Aurrera, Sam's, Costco y La Comer (pendiente) y obtener opinión legal antes de considerarlo. A mediano plazo, buscar **acuerdos B2B** (feeds de folletos u ofertas) con una cadena regional como piloto.

## Pendientes y vacíos de esta investigación

- Leer los términos de uso de Walmart, Bodega Aurrera, Sam's, Costco y La Comer. Están bloqueados por anti-bot o SPA; hace falta un navegador manual.
- Abrir `2026.rar` de Profeco y confirmar cobertura de oct-2026 (no se descargó, 75 MB).
- Oferta y precio de Kantar Worldpanel, Circana y "Verified by GS1" en México.
- Conteo total de `shop=supermarket` en OSM para México (Overpass saturado).
- Prueba empírica de OCR con tickets reales de 4 o 5 cadenas.
