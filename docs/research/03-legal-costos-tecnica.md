# 03 — Factibilidad legal, de costos y técnica de SHYFTEX

- **Fecha de verificación de todas las fuentes:** 2026-12-19 (salvo que se indique otra).
- **Alcance:** app móvil mexicana (Expo/React Native + Fastify/PostgreSQL/Prisma) que convierte una lista de súper en un plan de compra multi-tienda con ruta; guarda cuenta, ubicación de casa, vehículo, historial; cobra suscripción con Stripe.
- **Convención:**
  - **[V]** = verificado en la fuente primaria citada (texto de ley, página oficial de precios o documentación del proveedor).
  - **[I]** = inferencia, estimación o lectura propia; requiere validar con abogado, contador o el proveedor.
- **No es asesoría legal ni fiscal.** Los puntos [I] de las secciones 1 y 2 deben revisarlos un abogado de datos personales/propiedad industrial y un contador.

---

## Resumen ejecutivo

| Dimensión | Factibilidad | Motivo principal |
|---|---|---|
| Legal | **Media-alta** | El marco permite la comparación de precios y el tratamiento de datos con aviso de privacidad. Los focos rojos son cómo se obtienen los precios (scraping/derechos sobre bases de datos), las nuevas reglas de cobros recurrentes de la LFPC (DOF 12-12-2025) y las reglas de las tiendas de apps sobre suscripciones digitales. |
| Económica | **Media** | La infraestructura es barata si el ruteo se autoaloja (OSRM/Valhalla) o se usa Mapbox. Google Routes por elemento de matriz escala mal. El costo dominante y desconocido es **conseguir precios confiables**, no los servidores. |
| Técnica | **Media** | El problema es NP-hard, pero con 3–10 tiendas se resuelve exacto o casi exacto en milisegundos. El código actual es un prototipo: el endpoint de optimización devuelve 503, no hay modelo de productos/precios en la BD y el motor tiene errores de modelado (ver §4). |

---

## 1. Legal (México)

### 1.1 Protección de datos personales — LFPDPPP 2025

**Versión vigente y autoridad**

- [V] La LFPDPPP actual es una **ley nueva**. Se publicó en el DOF el 20-03-2025 como Artículo Tercero del decreto que también expidió la LGTAIP y la LGPDPPSO. Su última reforma se publicó en el DOF el 14-11-2025 (homologación con el Código Nacional de Procedimientos Civiles y Familiares). Fuentes: texto vigente de la Cámara de Diputados, https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf, e historial de reformas, https://www.diputados.gob.mx/LeyesBiblio/ref/lfpdppp.htm
- [V] El decreto abrogó la LFPDPPP del 5-07-2010 (Transitorio Segundo, fr. I) y entró en vigor al día siguiente de su publicación (Transitorio Primero). Fuentes: mismo PDF; DOF https://dof.gob.mx/nota_detalle.php?codigo=5752569&fecha=20/03/2025
- [V] La autoridad es la **Secretaría Anticorrupción y Buen Gobierno**. El art. 2 fr. XV define "Secretaría: Secretaría Anticorrupción y Buen Gobierno", y el art. 59 dice que ella sanciona. El INAI se extinguió. Fuentes: PDF citado; https://www.hlc.com/es/publications/mexicos-new-federal-data-protection-law-what-it-means-for-companies
- [V] La ley remite a un **Reglamento** (art. 2 fr. XIII, arts. 17, 41, 49) para varios procedimientos. El Transitorio Décimo Segundo ordenó adecuar reglamentos en 90 días naturales. **No encontré publicado un Reglamento nuevo** de la LFPDPPP 2025. Fuente: PDF citado.
  - [I] Mientras no exista, hay incertidumbre en procedimientos, medidas compensatorias y plazos de detalle.

**Obligaciones que aplican directamente a SHYFTEX**

| Tema | Regla | Fuente |
|---|---|---|
| Consentimiento | [V] Art. 7: puede ser expreso o tácito, y por regla general el tácito es válido. **Los datos financieros o patrimoniales requieren consentimiento expreso**, y el consentimiento es revocable. | PDF LFPDPPP, art. 7 |
| Datos sensibles | [V] Art. 2 fr. VI: son los que afectan la esfera más íntima o pueden generar discriminación (origen, salud, genética, creencias, preferencia sexual…). Art. 8: requieren consentimiento **expreso y por escrito** (firma autógrafa, firma electrónica o mecanismo de autenticación). | PDF LFPDPPP |
| Finalidades nuevas | [V] Art. 11: tratar datos para una finalidad distinta a la del aviso exige un consentimiento nuevo. La excepción de finalidades "compatibles o análogas" de la ley anterior ya no existe. | PDF; https://www.ey.com/es_mx/technical/tax/boletines-fiscales/nueva-ley-federal-proteccion-datos-personal-posesion-particulares |
| Aviso de privacidad (integral) | [V] Art. 15 exige: (I) identidad y domicilio del responsable; (II) datos tratados, identificando los sensibles; (III) finalidades, distinguiendo las que requieren consentimiento; (IV) opciones para limitar uso o divulgación; (V) mecanismos ARCO; (VI) cómo se comunicarán cambios. | PDF LFPDPPP |
| Aviso simplificado | [V] Art. 16 fr. II: si los datos se obtienen por medios electrónicos (una app), se entrega el **aviso simplificado** con las fr. I–IV del art. 15 y la liga al integral. | PDF LFPDPPP |
| Conservación | [V] Art. 10: los datos se suprimen, previo bloqueo, cuando dejan de ser necesarios y concluye el plazo de conservación. | PDF LFPDPPP |
| Seguridad | [V] Art. 18: medidas administrativas, técnicas y físicas. Art. 19: aviso **inmediato** al titular de vulneraciones que afecten significativamente sus derechos. Art. 20: confidencialidad de todo el personal y de terceros. | PDF LFPDPPP |
| ARCO | [V] Art. 31: respuesta en máximo **20 días** y ejecución en los 15 días siguientes. Art. 34: el ejercicio es gratuito. Art. 26 añade oposición a tratamientos automatizados con efectos adversos. | PDF LFPDPPP; HLC |
| Transferencias | [V] Art. 35: al transferir a terceros distintos del encargado, se comunica el aviso, y el aviso lleva una cláusula de aceptación. Art. 36 lista las excepciones (p. ej. contrato en interés del titular, misma sociedad o grupo). | PDF LFPDPPP |
| Sanciones | [V] Art. 59: multa de **100 a 160,000 UMA** (infracciones fr. II–VII) y de **200 a 320,000 UMA** (fr. VIII–XVIII), más una multa adicional por reiteración. En datos sensibles los montos pueden **duplicarse**. Arts. 62–64: delitos de 3 meses a 5 años de prisión, duplicados si hay datos sensibles. | PDF LFPDPPP |

- [I] Con una UMA diaria de aproximadamente $113–118 MXN (no verificado el valor 2026 en INEGI), el tope de 320,000 UMA ronda los **$37 millones de pesos**.

**Geolocalización, casa, vehículo e historial (análisis [I])**

- La geolocalización **no aparece** en la lista enunciativa de datos sensibles del art. 2 fr. VI [V]. Aun así, la lista es abierta. La **combinación** de domicilio exacto, rutas habituales e historial de compras permite inferir hábitos y, potencialmente, salud o religión (p. ej. productos sin gluten, kosher, medicamentos de farmacia). Conviene:
  - (a) pedir **consentimiento expreso** con checkbox no premarcado para ubicación precisa e historial;
  - (b) guardar el domicilio redondeado o con geohash, salvo que el usuario elija precisión;
  - (c) no inferir categorías sensibles;
  - (d) dar un borrado real.
- **Historial de compras y monto gastado**: es defendible tratarlo como dato **patrimonial** y aplicarle el consentimiento expreso del art. 7 [I]. Los datos de tarjeta deben quedar en Stripe (el backend no debe tocarlos).
- **Encargados**: Stripe, el hosting y Postgres gestionado, el proveedor de mapas y el proveedor del LLM procesan por cuenta de SHYFTEX. Son "encargados" (remisión), no transferencias, siempre que haya contrato o DPA [I]. Varios están en EE. UU.: hay que revelarlo en el aviso.
- La **LFPC art. 76 Bis fr. I** obliga además a no difundir ni transmitir la información del consumidor "a otros proveedores ajenos a la transacción, salvo autorización expresa" [V, PDF LFPC https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf]. Vender o compartir datos de listas a marcas o tiendas requiere autorización expresa.
- **Requisitos de tienda, que se suman a la ley**:
  - [V] Apple 5.1.1(i): liga a la política de privacidad en App Store Connect y dentro de la app.
  - [V] Apple 5.1.1(v): si hay creación de cuenta, **la app debe permitir borrar la cuenta desde la app**.
  - [V] Apple 5.1.5: pedir consentimiento antes de usar la ubicación.
  - Fuente: https://developer.apple.com/app-store/review/guidelines/

**Estado actual del código frente a esto**

- [V, revisión de código] La opción "Privacidad" del perfil muestra la alerta "Las opciones de privacidad detalladas aún no están disponibles" (`src/app/(tabs)/profile.tsx:200`).
- [V, revisión de código] No hay endpoint para borrar la cuenta. Solo existen `DELETE` de listas, ítems y vehículos (`server/src/routes/*.ts`).
- [V, revisión de código] `UserPreferences` guarda `homeLatitude/homeLongitude` en claro (`server/prisma/schema.prisma:212-213`).
- Conclusión: **hoy no cumple** ni la LFPDPPP (falta el aviso) ni Apple 5.1.1(v).

### 1.2 Protección al consumidor y publicidad comparativa

**¿Se puede decir "en X tienda es más barato"?** Sí, con condiciones.

- [V] LFPC art. 32: la publicidad debe ser "veraz, comprobable, clara" y sin elementos (incluidas "marcas") que induzcan a error. Párrafo 3: "La información o publicidad que compare productos o servicios, sean de una misma marca o de distinta, no podrá ser engañosa o abusiva". Es engañosa la que induce a error por presentarse de forma "inexacta, falsa, exagerada, parcial, artificiosa o tendenciosa". PROFECO puede emitir lineamientos, y el proveedor puede pedir una revisión previa voluntaria (opinión no vinculante). Texto vigente con última reforma DOF 12-12-2025: https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf
- [V] LFPPI art. 386 fr. III: es infracción desprestigiar productos o establecimientos de otro, pero "No estará comprendida en esta disposición, la comparación de productos o servicios que ampare la marca con el propósito de informar al público, siempre que dicha comparación no sea tendenciosa, falsa o exagerada en los términos de la Ley Federal de Protección al Consumidor". Texto vigente (última reforma DOF 13-11-2026): https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPPI.pdf
- [V] LFPPI art. 386 fr. II: también es infracción hacer creer infundadamente que existe una relación, asociación, licencia o autorización con un tercero. Fuente: misma.
- [V] LFPC art. 44: si se usan resultados de PROFECO (p. ej. "Quién es Quién en los Precios") con fines publicitarios, hay que señalar medio y fecha de publicación y presentarlos completos. Fuente: PDF LFPC.

**Implicaciones prácticas [I]**

- Cada precio mostrado debe llevar **fuente, sucursal, fecha y hora de captura**, más la leyenda "precio sujeto a cambio en tienda". Un precio viejo presentado como actual es el caso típico de "inexacto" del art. 32.
- Las comparaciones deben ser de **producto equivalente** (misma presentación y gramaje). Comparar una marca propia contra una marca líder sin decirlo es "parcial o tendenciosa". Esto liga el riesgo legal con la calidad del *matching* (§4.3).
- No usar frases absolutas como "siempre más barato". El "ahorro estimado" contra un baseline debe explicar el baseline. Hoy el motor compara contra "Buying all items at the most expensive store without promotions" (`OptimizationEngine.ts`), que es un baseline inflado: presentado como "ahorras $X" puede considerarse **exagerado**.

**Marcas y logos de Walmart, Soriana, Chedraui, etc. [I]**

- Usar el **nombre** de la tienda en texto, para identificar dónde está el precio, es un uso nominativo o informativo que el art. 386 fr. III tolera si la comparación es veraz.
- Usar **logos** es más riesgoso por tres razones:
  - (a) el logo es la marca en su forma más distintiva;
  - (b) puede sugerir patrocinio o afiliación (art. 386 fr. II);
  - (c) el diseño puede estar protegido por derecho de autor.
  - Recomendación: texto o íconos genéricos, más un descargo visible de "SHYFTEX no está afiliado a…".
- El art. 175 LFPPI [V] lista los límites del derecho de marca: buena fe previa, agotamiento y nombre propio. No contiene una excepción expresa de "uso nominativo", así que la defensa descansa en el art. 386 fr. III y en la LFPC.

**Suscripciones: reforma LFPC DOF 12-12-2025 (crítica para el modelo de negocio)**

- [V] El art. 76 Bis (transacciones electrónicas) ahora obliga a:
  - fr. VIII: informar de forma clara y destacada los **cobros automáticos recurrentes**, con su periodicidad, monto y fecha. Esos cobros "requerirán consentimiento expreso e informado". Si hay renovación automática, se debe **notificar al menos con cinco días naturales de anticipación**, permitiendo cancelar sin penalización.
  - fr. IX: dar un mecanismo para **cancelar el servicio, suscripción o membresía de manera inmediata**.
  - fr. III: dar domicilio físico, teléfonos y medios de reclamación antes de contratar.
  - Fuente: PDF LFPC, fracciones adicionadas y reformadas DOF 12-12-2025.
- [I] Para una suscripción mensual, el aviso previo de 5 días aplica en cada renovación. Hay que implementar el correo o push de aviso y la cancelación en un toque. El checkout actual de Stripe no lo hace.

**Fuente de precios — el riesgo legal más grande [I]**

- El README promete precios y promociones de múltiples tiendas, pero no existe una fuente oficial con API.
  - PROFECO publica "Quién es Quién en los Precios" en qqp.profeco.gob.mx. No encontré una API o dataset abierto vigente: https://www.elimparcial.com/dinero/2025/03/05/profeco-lanza-nuevo-sitio-web-para-comparar-precios-de-productos-basicos-y-ahorrar-dinero/
  - Las cadenas no ofrecen APIs públicas de precios (no verificado; ninguna documentada en la búsqueda).
- Hacer *scraping* de los e-commerce de las cadenas puede violar sus términos de uso. También choca con la protección de compilaciones o bases de datos de la Ley Federal del Derecho de Autor y con normas técnicas anti-bot. Requiere opinión legal.
- Alternativas de menor riesgo:
  - *crowdsourcing* de tickets de los propios usuarios (con consentimiento);
  - datos PROFECO citados conforme al art. 44 LFPC;
  - convenios con cadenas o proveedores de datos de retail.
- **Ubicación de tiendas**: el DENUE de INEGI ofrece por API la identificación, ubicación y actividad de más de 5 millones de establecimientos, con búsqueda por coordenada y radio de hasta 5 km, y requiere token [V]: https://www.inegi.org.mx/servicios/api_denue.html. La página no especifica costo ni términos [V]. Es la alternativa natural a Google Places y evita sus restricciones de caché (§3.1).

### 1.3 Marca "SHYFTEX" ante el IMPI

- [V parcial] La búsqueda web no encontró marcas "SHYFTEX" registradas.
  - El homófono más cercano es **SHIFTEX** en la USPTO (EE. UU.), serie 99513707, presentada el 24-11-2025, con *Notice of Allowance* emitida, para **telas y tejidos de microfibra**: https://www.trademarkelite.com/trademark/trademark-detail/99513707/SHIFTEX
  - [I] Es otra clase (textiles) y otra jurisdicción, por lo que el riesgo de confusión en México para clases de software y servicios es bajo.
- **No consulté MARCia/Acervo de Marcas del IMPI** (aplicación JS que no se puede leer con las herramientas usadas). **Pendiente obligatorio** antes de invertir en branding: búsqueda fonética de "SHYFTEX", "SHIFTEX", "SHIFTEXX", "SHYFT", "SHIFT" en https://acervomarcas.impi.gob.mx/ o en https://marcia.impi.gob.mx/
  - [I] "SHIFT" es un término común en apps. Es probable que existan marcas "SHIFT…" en clases 9, 35 y 42.
- **Clases sugeridas [I]**: 9 (software y app descargable), 35 (servicios de comparación de precios, información comercial al consumidor) y 42 (SaaS, plataforma en línea).
- **Costo**:
  - [V parcial] El 2026 la tarifa del IMPI se modificó (acuerdo de la Junta de Gobierno 04/2026/3ª E). La reforma visible tocó arts. 1 f, 1 g, 1 h, 16, 32, 34 y otros, no el 14a según el extracto: https://sidof.segob.gob.mx/notas/5803630
  - La última cifra oficial localizada para el "estudio de solicitud de registro de marca" es **$2,695.18 + IVA = $3,126.41 MXN por clase** (descuento por trámite en línea). Fuentes secundarias reportan alrededor de $2,813 MXN en línea en 2026: https://www.noticiasgobierno.com/como-registrar-marca-impi-2026/ ; https://www.gob.mx/cms/uploads/attachment/file/824879/Acuerdo.Tarifa.12.05.23.pdf
  - [I] Presupuesto: **~$2,800–3,200 MXN por clase**, es decir **~$8,500–9,500 MXN por 3 clases**, sin honorarios de abogado. Hay declaración de uso a los 3 años y renovación cada 10 años.
- [V] El nuevo Reglamento de la LFPPI se publicó el 28-04-2026: https://idconline.mx/corporativo/2026/04/30/nuevo-reglamento-de-propiedad-industrial-el-impacto-en-tus-marcas-y-patentes

### 1.4 Obligaciones fiscales para cobrar suscripciones

**Personas físicas — RESICO**

- [V] Art. 113-E LISR (reformado DOF 13-11-2026): pueden optar las personas físicas con **únicamente** actividades empresariales, profesionales o arrendamiento, cuyos ingresos del año anterior **no excedan $5,000,000** (antes $3.5 M).
- [V] Tasa mensual sobre ingresos cobrados sin IVA y **sin deducciones**: 1.00 % (hasta $25k/mes), 1.10 % (hasta $50k), 1.50 % (hasta $83,333), 2.00 % (hasta $208,333) y 2.50 % (hasta $5 M). Pago el día 17.
- Fuente: https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf

**Personas morales — RESICO**

- [V] Art. 206 LISR (reformado DOF 13-11-2026): personas morales constituidas **únicamente por personas físicas**, con ingresos de **hasta $50,000,000**. Fuente: misma.
- [I] Una S.A.P.I./S.A.S. limita la responsabilidad personal, que es relevante dado el riesgo de multas de la LFPDPPP. Además, Apple exige **entidad legal + D-U-N-S** para cuenta de organización [V, https://developer.apple.com/programs/enroll/], y publicar como persona física expone el nombre del desarrollador en la tienda.
- **Recomendación [I]**: validar la idea como persona física RESICO. Constituir S.A.S./S.A.P.I. antes de lanzar con pagos o de levantar capital.

**Obligaciones RESICO PF (art. 113-G) [V]**

- RFC, e.firma y buzón tributario activos.
- **CFDI por la totalidad de ingresos**.
- Si el cliente no pide factura, **CFDI global** por operaciones con el público en general.
- Fuente: LISR art. 113-G.

**IVA**

- [V] Tasa general 16 % (LIVA art. 1). La última reforma de la LIVA en el PDF de Diputados es del 12-11-2021: https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf
- [V] Arts. 18-B a 18-J: régimen de **servicios digitales**.
  - El art. 18-D obliga a los **residentes en el extranjero** sin establecimiento en México a cobrar y enterar IVA 16 %.
  - El art. 1o.-A BIS cubre a los residentes en México que prestan servicios digitales.
  - [I] Para SHYFTEX, como residente mexicano que cobra directo con Stripe, aplica el IVA ordinario del 16 % sobre la suscripción: $149 MXN con IVA incluido equivalen a $128.45 + $20.55 de IVA.

**Venta a través de App Store / Google Play [I]**

- El "comerciante" frente al usuario es Apple o Google, que retienen la comisión y manejan el impuesto al consumidor final. El ingreso del desarrollador es un pago de una empresa extranjera.
- El tratamiento de IVA (¿exportación de servicios a tasa 0 %?) y de ISR (¿retenciones por plataformas tecnológicas, LISR Título IV Cap. II Sección III?) de ese ingreso **no lo verifiqué**. Es un punto obligatorio para el contador.

**Stripe y CFDI [I]**

- Stripe no emite CFDI. Se necesita un PAC (p. ej. Facturapi, Facturama) integrado al webhook `invoice.paid`, más un portal de autofactura para quien la pida. El resto va al CFDI global.

---

## 2. Pagos

### 2.1 Stripe en México

| Concepto | Tarifa | Fuente |
|---|---|---|
| Tarjeta nacional | [V] **3.6 % + MXN 3.00** por cargo exitoso | https://stripe.com/mx/pricing |
| OXXO | [V] **4 % + MXN 3.00** | https://stripe.com/mx/pricing |
| Transferencia bancaria | [V] MXN 7.00 + IVA por transacción | https://stripe.com/mx/pricing |
| Stripe Billing (suscripciones) | [V] **0.7 %** del volumen de suscripción | https://stripe.com/mx/pricing |

- [I] La página no aclara si se suma IVA a las comisiones de tarjeta y OXXO. Sobre $149 MXN: 3.6 % + $3 + 0.7 % ≈ **$9.41 MXN (6.3 %)**, antes de un posible IVA sobre comisiones.

**OXXO no sirve para suscripciones**

- [V] Según la documentación oficial:
  - "Recurring payments: ✗ Not supported"; Billing: "✗ Subscriptions".
  - Sin reembolsos ni disputas; vouchers de 1–7 días; monto de MXN 10 a 10,000; liquidación hasta T+4.
  - Fuente: https://docs.stripe.com/payments/oxxo
- [I] OXXO solo serviría para **planes prepago** (p. ej. 3 o 12 meses) cobrados como pago único que extiende el acceso.
- [V] OXXO **prohíbe el MCC 6538 "Software"** y el 5968 "Marketing directo: suscripciones" (misma página). Según el MCC que Stripe asigne a SHYFTEX, OXXO podría no estar disponible. Hay que confirmarlo con Stripe.

**Estado actual del código [V, revisión de código]**

- `server/src/services/subscription.ts` crea Checkout en `mode: 'subscription'`, `payment_method_types: ['card']`, $149.00 MXN/mes, con `price_data` inline.
- La verificación de webhook está bien hecha: no concede PRO sin firma.
- Faltan el aviso de 5 días antes de la renovación (LFPC 76 Bis VIII) y el CFDI.

### 2.2 Reglas de App Store y Google Play

**Apple**

- [V] **3.1.1**: desbloquear funciones o funcionalidad, "subscriptions" incluidas, **debe usar In-App Purchase**.
- [V] **3.1.1(a)**: los botones o ligas a otros métodos de compra son libres **solo en el storefront de EE. UU.**. En los demás (México incluido) se prohíben, salvo los *entitlements* específicos.
- [V] **3.1.3(e)**: las compras de bienes físicos o servicios consumidos **fuera de la app** deben usar métodos distintos a IAP. SHYFTEX no encaja: la suscripción paga una funcionalidad digital (optimización), no los productos del súper.
- Fuente: https://developer.apple.com/app-store/review/guidelines/

**Comisión de Apple**

- [V] Small Business Program: **15 %** si los ingresos del año anterior fueron ≤ USD 1 M: https://developer.apple.com/app-store/small-business-program/
- [V] Fuera del programa, las suscripciones pagan 30 % el primer año y **85 % neto (15 % de comisión) después de un año** de servicio pagado: https://developer.apple.com/app-store/subscriptions/

**Google Play**

- [V] Las suscripciones digitales deben usar **Google Play Billing**, salvo bienes o servicios físicos, o programas de facturación alternativa en "países elegibles": https://support.google.com/googleplay/android-developer/answer/9858738
- [V] Comisión de suscripciones en "otros mercados" (México): **15 %**: https://support.google.com/googleplay/android-developer/answer/112622
- [V] *User choice billing* está disponible en Australia, Brasil, Indonesia, Japón, Sudáfrica, Reino Unido, EEE, Corea del Sur, India y EE. UU. **México no está**: https://support.google.com/googleplay/android-developer/answer/13821247

**Regulación de competencia en México**

- [V parcial] Existen investigaciones de competencia sobre tiendas de apps en México (COFECE/IFT), sin resolución localizada: https://nortonrosefulbright.com/en-gb/knowledge/publications/e92ff2fe/app-stores-under-antitrust-investigation-in-mexico
- En contraste, Apple abrió pagos alternativos en Brasil el 18-06-2026: https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/

**Conclusión práctica [I]**

- Dentro de las apps nativas (México) hay que usar **IAP / Play Billing con 15 %**.
- Stripe queda para:
  - (a) la **web** (`app.html`/Expo web), que la app no puede enlazar en iOS México;
  - (b) Android y iOS, solo si la app actúa como "reader" sin compra interna. La app no califica como reader: 3.1.3(a) se limita a revistas, libros, música y video.
- El flujo actual (Checkout de Stripe dentro de la app) **sería rechazado en revisión de App Store**.
- Una capa como RevenueCat (no investigada aquí) unifica IAP, Play y Stripe web.

---

## 3. Costos de operar

### 3.1 Mapas y ruteo

**Google Maps Platform**

- [V] Desde el 01-03-2025 no hay crédito de $200. Hay **cupos gratis por SKU**: Essentials 10,000/mes, Pro 5,000/mes, Enterprise 1,000/mes: https://developers.google.com/maps/billing-and-pricing/pricing-categories

| SKU | Gratis/mes | USD por 1,000 (tramo 0–100k) |
|---|---|---|
| Geocoding | 10,000 | $5.00 |
| Routes: Compute Routes Essentials / Pro | 10,000 / 5,000 | $5.00 / $10.00 |
| Routes: Compute Route Matrix Essentials / Pro | 10,000 / 5,000 | $5.00 / $10.00 |
| Distance Matrix (Legacy) / Directions (Legacy) | 10,000 | $5.00 |
| Places Text Search Pro | 5,000 | $32.00 |
| Place Details Essentials | 10,000 | $5.00 |
| Autocomplete (Places New) | 10,000 | $2.83 |
| Dynamic Maps (web) | 10,000 | $7.00 |
| Maps SDK (móvil) | ilimitado | — |

- Fuente de la tabla [V]: https://developers.google.com/maps/billing-and-pricing/pricing
- [I] Google Route Matrix se factura por **elemento** (origen × destino). La página lo define explícitamente solo para Distance Matrix Legacy. Hay que confirmarlo.

**Restricciones contractuales de Google [V]**

- Routes, Places y Geocoding solo permiten cachear lat/lng hasta **30 días**. `place_id` sí se puede cachear.
- Su contenido **no puede usarse con un mapa que no sea de Google**.
- Fuente: https://cloud.google.com/maps-platform/terms/maps-service-terms (§6.2–6.3, §15.2–15.3, §20.2–20.3, §A.3)
- [I] No se puede construir con Google una tabla propia permanente de distancias entre tiendas.

**Mapbox [V]**

| Producto | Gratis/mes | Siguiente tramo |
|---|---|---|
| Directions | 100,000 solicitudes | $2.00 por 1,000 |
| Matrix | 100,000 elementos | $2.00 por 1,000 |
| Optimization | 100,000 solicitudes | $2.00 por 1,000 |
| Geocoding (temporal) | 100,000 | $0.75 por 1,000 |
| Maps SDK móvil | 25,000 MAU | $4.00 por 1,000 MAU |

- Fuente: https://www.mapbox.com/pricing
- No verifiqué los términos de caché de Mapbox.

**OpenRouteService (HeiGIT)**

- [V parcial] La llave Standard gratuita tiene límites diarios de **Directions 2,000 (40/min)** y **Matrix 500 (40/min)**: https://openrouteservice.org/plans/
- No confirmé si permite uso comercial.
- [I] Sirve solo para prototipo.

**OSRM / Valhalla autoalojado sobre OpenStreetMap [I]**

- Sin costo por solicitud. Requiere atribución ODbL de OSM.
- Con el extracto de México, OSRM (perfil car) necesita del orden de 8–16 GB de RAM para preprocesar y servir. Valhalla necesita menos RAM.
- En Railway, 16 GB + 2 vCPU ≈ 16 × $10 + 2 × $20 = **$200/mes** [V tarifas Railway: $10/GB-RAM-mes, $20/vCPU-mes, https://railway.com/pricing]. Un VPS dedicado suele costar menos.
- Permite **precomputar la matriz tienda↔tienda** por ciudad, sin restricciones de caché.
- No tiene tráfico en tiempo real: hay que añadir factores por hora del día.

### 3.2 Hosting y base de datos

| Proveedor | Tier gratis | Pago | Fuente |
|---|---|---|---|
| Vercel | [V] Hobby: 1M invocaciones, 4 h de CPU activa, 100 GB de transferencia. No se compra uso adicional y el equipo se puede **pausar** al exceder. | [V] Pro $20/mes por asiento con $20 de crédito; $0.60/M invocaciones; CPU desde $0.128/h | https://vercel.com/pricing ; https://vercel.com/docs/limits/fair-use-guidelines |
| Railway | [V] Free: $5/mes de uso | [V] Hobby $5 (incluye $5); Pro $20 (incluye $20). RAM ~$10/GB-mes, vCPU ~$20/mes, egress $0.05/GB, volumen $0.15/GB-mes | https://railway.com/pricing |
| Render | [V] Free web: se **duerme tras 15 min** sin tráfico; 750 h/mes. **Postgres free expira a los 30 días.** | [V] Web desde $7/mes (0.5 CPU/512 MB); Postgres desde $6/mes; workspace Pro $25/mes + cómputo | https://render.com/docs/free ; https://render.com/pricing |
| Neon | [V] 100 CU-h/proyecto/mes, 1 GB por proyecto, suspende tras 5 min | [V] Launch $0.106/CU-h, Scale $0.222/CU-h, almacenamiento $0.35/GB-mes, sin mínimo | https://neon.com/pricing |
| Supabase | [V] 500 MB de BD, 50k MAU, **pausa tras 1 semana** de inactividad | [V] Pro desde $25/mes ($10 de crédito de cómputo, 8 GB, 100k MAU; $0.00325/MAU extra) | https://supabase.com/pricing |

- [I] El repo ya trae `railway.json`, `render.yaml` y `server/vercel.json`.
- [I] Fastify con Prisma y conexiones largas encaja mejor en Railway o Render (proceso persistente) que en funciones de Vercel.

### 3.3 LLM / OCR para listas y tickets

**Precios [V]** (https://platform.claude.com/docs/en/about-claude/pricing)

| Modelo | Entrada (USD/MTok) | Salida (USD/MTok) | Notas |
|---|---|---|---|
| Claude Haiku 5.5 | $0.10 | $0.50 | prompts ≤100k tokens |
| Claude Sonnet 5.5 | $2 | $10 | — |
| Claude Opus 5.5 | $4 | $20 | — |

- [V] Batch API: −50 %.
- [V] Google Cloud Vision OCR (Text/Document Text Detection): 1,000 unidades gratis al mes y luego **$1.50/1,000** imágenes: https://cloud.google.com/vision/pricing

**Costo por llamada [I]**

- **Parsear una lista** de ~20 renglones, con ~2,000 tokens de entrada (incluye instrucciones y catálogo de categorías) y ~800 de salida en JSON:
  - Haiku 5.5: 2,000 × $0.10/M + 800 × $0.50/M ≈ **$0.0006**.
  - Sonnet 5.5: ≈ **$0.012**.
- **Ticket por foto** con visión (imagen de ~1,500 tokens + instrucciones; ~1,000 de salida):
  - Haiku 5.5: ≈ **$0.001**.
  - Sonnet 5.5: ≈ **$0.017**.
  - Vision OCR + Haiku para estructurar: ≈ $0.0015 + $0.0005.
- Regla del propio motor ("AI/LLM is NEVER used for calculations, only for explanations"): bien. El LLM solo normaliza texto.

### 3.4 Cuentas de desarrollador

- [V] Apple Developer Program: **USD 99/año**. Una organización requiere D-U-N-S y sitio web propio: https://developer.apple.com/programs/enroll/
- [V] Google Play: **USD 25 pago único**: https://support.google.com/googleplay/android-developer/answer/6112435
- [V] Las cuentas personales nuevas deben correr una prueba cerrada con **≥12 testers durante 14 días** antes de producción: https://support.google.com/googleplay/android-developer/answer/14151465

### 3.5 Tabla de costo mensual estimado (USD) [I]

**Supuestos**

- MAU = usuarios activos al mes; 4 optimizaciones por usuario al mes; 2 tickets por usuario al mes.
- Por optimización, prefiltro con Haversine a ≤4 tiendas candidatas y una matriz de 1 × 4 (casa→tiendas) + 4 × 4 (tiendas) = **20 elementos**, más 1 ruta final.
- Tiendas tomadas del DENUE (sin costo de Places).
- Geocodificación del domicilio una vez por usuario nuevo (~20 % de MAU nuevos al mes).
- LLM: Haiku 5.5.
- Tipo de cambio de referencia: ~18.5 MXN/USD (no verificado).
- **No incluye la adquisición de datos de precios** (ver Riesgos), ni salarios, abogado o contador.

| Rubro | 1k MAU | 10k MAU | 100k MAU |
|---|---|---|---|
| Optimizaciones/mes | 4,000 | 40,000 | 400,000 |
| **Opción A — Google Routes (Matrix + Routes Essentials)** | 80k elem → ~$350; rutas: $0 (≤10k gratis) | 800k elem → ~$3,000–3,950 (con descuento por volumen); rutas ~$150 | 8 M elem → **~$15k–40k** (inviable) |
| **Opción B — Mapbox Matrix + Directions** | $0 (≤100k gratis) | ~$800–1,400 | ~$10k–16k |
| **Opción C — OSRM/Valhalla autoalojado** | $0–20 (usar ORS o Mapbox en la fase gratis) | ~$50–200 | ~$200–400 (2 réplicas) |
| Geocodificación (casa) | $0 | $0 | ~$50 (Google) / $0 (Mapbox ≤100k) |
| Mapa en app | $0 (Google Maps SDK móvil ilimitado; Mapbox ≤25k MAU) | $0 | $0 (Google) / ~$300 (Mapbox, 75k MAU extra) |
| LLM listas + tickets (Haiku 5.5) | ~$5 | ~$45 | ~$450 (Sonnet 5.5: ~$9,000) |
| Backend (Railway/Render) | $5–25 | $50–150 | $300–700 |
| Postgres (Neon/Supabase) | $0–25 | $25–80 | $200–600 |
| Apple ($99/año) + Google ($25 único) | ~$8 | ~$8 | ~$8 |
| **Total con Opción C (recomendada)** | **~$20–80** | **~$180–480** | **~$1,200–2,200** |
| Total con Opción A (Google) | ~$370–410 | ~$3,300–4,300 | ~$16k–42k |

**Ingresos de referencia (para contexto) [I]**

- Con 5 % de conversión a $149 MXN/mes:
  - 1k MAU → 50 suscriptores ≈ $7,450 MXN (~$400 USD);
  - 10k → ~$4,000 USD;
  - 100k → ~$40,000 USD.
- Menos 15 % (IAP/Play) o ~6.3 % (Stripe web), IVA e ISR RESICO (1–2.5 %).
- Con la Opción C, la infraestructura cuesta ~3–12 % del ingreso. Con Google Routes se come casi todo el margen o lo supera.

---

## 4. Técnica

### 4.1 Estado del código existente (revisión 2026-12-19)

**Lo que está bien [V, revisión de código]**

- Arquitectura limpia (domain / optimization / infrastructure), `Money` en centavos enteros (D005), Fastify 5 + Prisma 7.
- JWT con validación de secreto (≥32 caracteres, sin valor por defecto), `@fastify/rate-limit`, CORS.
- Política de contraseñas y webhook de Stripe con verificación estricta.
- `npx jest src/__tests__/optimization` → **44/44 pruebas pasan** (ejecutado hoy). Hay 21 archivos de prueba en total en `src/__tests__`.

**Brechas que impiden producción [V, revisión de código]**

1. **El endpoint central no funciona.** `POST /api/v1/optimize` (`server/src/routes/optimize.ts`) verifica la lista y luego lanza `AppError('DATA_UNAVAILABLE', … 503)`, porque "aún no hay integración verificada con tiendas para consultar precios".
2. **No hay modelo de datos de catálogo.** `schema.prisma` tiene 11 modelos (User, ShoppingList, ShoppingItem, Store, Mission, MissionItem, Purchase, Savings, Vehicle, UserPreferences, Subscription), pero **no hay Product, StoreProduct, Price, Promotion ni Inventory** en la BD. Solo existen como entidades de dominio en el cliente, alimentadas por `MockRetailDataProvider`, `MockMapProvider` y `MockAIProvider`.
3. **El parser de listas es por reglas** (`server/src/routes/parse.ts`: diccionarios de marcas y categorías con regex). Sirve para demo, no para el español real de las listas: abreviaturas, faltas de ortografía, "un kilo de…", "jabón para trastes".
4. **Errores de modelado en `OptimizationEngine.ts`:**
   - **Doble compra en planes multi-tienda.** Cada parada incluye *todos* los `availableItems` de esa tienda (`storeScoreToStrategy` → `buildStoreStop`). Si dos tiendas venden leche, el plan la compra en ambas y suma el costo dos veces. No hay asignación producto→tienda.
   - **La ruta no es un recorrido.** La distancia y el costo de transporte de cada tienda se calculan como **ida y vuelta casa↔tienda** (`distance * 2`) y se suman (topología estrella). `buildRoute` usa la distancia casa→tienda como "distanceFromPreviousKm" de cada parada. No hay orden óptimo de visitas.
   - **Búsqueda muy limitada.** Genera a lo sumo 3 estrategias: la mejor tienda sola, el top-2 por score y el top-2 por costo. Aunque `maxStores` admite 3, nunca arma combinaciones de 3. No explora el espacio de subconjuntos.
   - **Distancia Haversine a 30 km/h fijos y gasolina fija en $24.50/L** (`estimateTransportCost`, `estimateDriveTime`), en lugar de distancias viales y precio de combustible por región y fecha.
   - Asume que `prices[0]` es el mejor precio sin ordenar.
   - "Stale data warning" devuelve `false` ("Simplified").
   - El baseline de ahorro es "la tienda más cara sin promociones", lo que infla el ahorro (riesgo LFPC, §1.2).
5. **Cumplimiento:** falta el aviso de privacidad, el borrado de cuenta (Apple 5.1.1(v)), IAP/Play Billing, el aviso de renovación de 5 días y el CFDI.
6. Plataforma: Expo SDK 57, RN 0.86, React 19.2 y TypeScript 6.0 son versiones recientes. El repo de la app no es un repositorio git.

**Distancia a producción [I]**

- La capa de cuentas, listas y suscripción está aproximadamente al 60–70 %.
- El **núcleo de valor** (datos de precios + matching + optimizador correcto + ruteo vial) está al **10–20 %**.
- Estimación gruesa para un MVP honesto en una ciudad: **3–5 meses-persona** de ingeniería, más el esfuerzo continuo de datos.

### 4.2 Complejidad del problema de optimización

**Qué problema es**

- [V] Elegir en qué tiendas comprar cada producto y en qué orden visitarlas, minimizando compra + traslado, es el **Traveling Purchaser Problem (TPP)**, una generalización del TSP. Fuente: Manerba, Mansini y Riera-Ledesma, *The Traveling Purchaser Problem and its variants*, EJOR 259(1):1–18, 2017, DOI 10.1016/j.ejor.2016.12.017: https://ideas.repec.org/a/eee/ejores/v259y2017i1p1-18.html (preprint: https://or-dii.unibs.it/doc/tr/OR@DII-2016-01.pdf)
- [I] Por contener al TSP como caso particular (cada producto en una sola tienda), es NP-hard.
- Variantes relevantes del survey:
  - TPP con presupuesto (*budget-constrained*);
  - con número máximo de tiendas visitadas;
  - con descuentos por cantidad (2×1, 3×2);
  - con disponibilidad limitada.
- [V] También hay trabajo reciente con aprendizaje por refuerzo: https://arxiv.org/pdf/2404.02476

**Enfoques prácticos para 3–10 tiendas [I]**

- **Prefiltro**: tiendas dentro de un radio o desvío máximo y con cobertura mínima de la lista. Con 10 candidatas hay 2¹⁰ − 1 = 1,023 subconjuntos; con `maxStores ≤ 4`, son ≤ 385.
- **Enumeración exacta** de subconjuntos S con |S| ≤ k:
  1. **Asignación de compra:** cada producto va a la tienda de S con menor precio efectivo. Es separable por producto, salvo las promociones por canasta y los umbrales de monto.
  2. **Ruta:** TSP exacto casa → S → casa, con k ≤ 4–5 (24–120 permutaciones o DP de Held-Karp O(2ᵏ·k²)).
  3. Función objetivo: precio + gasolina + valor del tiempo + penalización por faltantes.
  - Para 10 tiendas y k ≤ 4, esto son unos cientos de subconjuntos × ≤24 permutaciones: **milisegundos en JS**. Es la recomendación: exacto, determinista y explicable.
- **Promociones de canasta** (p. ej. "$100 de descuento en compras de $800"): convierten la asignación en un problema acoplado. Opciones:
  - MILP pequeño (con `glpk.js` o `highs-js` en el servidor);
  - búsqueda local sobre la asignación.
- **Frente de Pareto** (costo vs. tiempo vs. número de tiendas) en vez de un único score ponderado. Encaja con los "3 planes" que ya devuelve la UI.
- **Más de 15 tiendas o muchas restricciones**: heurísticas del survey (inserción/eliminación de tiendas tipo *add/drop*, búsqueda tabú, VNS) o MILP con branch-and-cut. Exceden lo necesario para un súper urbano.
- Las distancias deben ser **viales** (matriz OSRM/Mapbox/Google), no Haversine. El tiempo debe incluir un tiempo de compra por tienda (el código ya usa 5 min + 2 min por ítem).

### 4.3 Normalización y *matching* de productos entre tiendas

**Por qué es difícil [I]**

- Cada cadena nombra distinto: "Leche Lala Entera 1L" vs. "LALA LECHE ENT 1 LT".
- Las presentaciones difieren (1 L vs. 1.5 L vs. paquete de 6).
- Hay marcas propias (Great Value, Aurrera, Soriana…) que no tienen equivalente exacto.
- Los productos a granel (jitomate por kg) y las variantes (deslactosada, light) complican la comparación.
- Los tickets usan abreviaturas truncadas.
- Un error de matching produce una comparación "inexacta" ante la LFPC (§1.2).

**Enfoques**

- **Llave fuerte: el código de barras GTIN/EAN-13** cuando la fuente lo trae (e-commerce, ticket con SKU). Es la forma más confiable [I]. Construir un catálogo canónico `Product(GTIN, marca, contenido_neto, unidad)` y `StoreProduct(tienda, sku, gtin?)`.
- **Matching entre fuentes sin GTIN**: es el problema clásico de *entity matching*.
  - [V] Ditto (Li et al., PVLDB 14(1):50–60, 2021) trata el matching como clasificación de pares con modelos de lenguaje preentrenados. Reporta hasta +29 % de F1 sobre el estado del arte previo y se evalúa con el benchmark WDC de productos: https://www.vldb.org/pvldb/vol14/p50-li.pdf ; código: https://github.com/megagonlabs/ditto
- **Pipeline recomendado [I]**:
  1. Normalización determinista: unidades, contenido neto y marca, con diccionarios. Parte de esto ya existe en `parse.ts`.
  2. *Blocking* por marca, categoría y contenido neto.
  3. Similitud léxica (trigramas o BM25) más *embeddings*.
  4. Un LLM barato (Haiku 5.5) solo para los casos ambiguos, con salida estructurada.
  5. Revisión humana de matches de baja confianza y una tabla de equivalencias aprendida.
  6. Comparación por **precio unitario** ($/L, $/kg) y equivalencias explícitas ("marca propia equivalente"), mostradas al usuario.
- Del lado del usuario, el objetivo no es "el mismo producto" sino "lo que el usuario acepta": el código ya modela `MatchLevel` y `ACCEPTABLE_SUBSTITUTE`, que es el concepto correcto.

---

## 5. Riesgos principales

| # | Riesgo | Tipo | Severidad | Mitigación |
|---|---|---|---|---|
| 1 | **No hay fuente lícita y sostenible de precios y promociones** (sin APIs públicas; el scraping choca con términos de uso y derechos sobre bases de datos) | Legal + técnico + económico | **Crítica** | Crowdsourcing de tickets, datos PROFECO citados (art. 44 LFPC), convenios con cadenas o proveedores; opinión legal antes de scrapear |
| 2 | Precios desactualizados o mal emparejados que generan comparaciones "inexactas o exageradas" (LFPC art. 32) y quejas o sanciones de PROFECO | Legal | Alta | Sello de fecha y fuente, precio unitario, baseline honesto, umbral de confianza, descargos |
| 3 | Rechazo en App Store/Play por cobrar la suscripción con Stripe dentro de la app (Apple 3.1.1, Play Payments) | Negocio | Alta | IAP / Play Billing (15 %) en móvil; Stripe solo en web |
| 4 | Incumplir la LFPC 76 Bis VIII–IX (DOF 12-12-2025): falta de consentimiento expreso del cobro recurrente, aviso de 5 días o cancelación inmediata | Legal | Alta | Implementar antes del lanzamiento; IAP lo cubre parcialmente, la web no |
| 5 | Aviso de privacidad ausente, falta de consentimiento expreso para historial y ubicación, sin borrado de cuenta; multas de hasta 320,000 UMA | Legal | Alta | Aviso integral y simplificado, borrado en la app, minimización de la ubicación de casa, DPA con encargados |
| 6 | Costos de Google Routes que escalan por elemento, más prohibiciones de caché y de mapa no-Google | Económico | Media-alta | OSRM/Valhalla con OSM, o Mapbox; DENUE para tiendas |
| 7 | Motor actual incorrecto (doble compra, ruta estrella, solo 2 tiendas) | Técnico | Alta (fácil de corregir) | Reescribir con enumeración exacta + TSP (§4.2) y pruebas de propiedades |
| 8 | Conflicto de marca "SHYFTEX/SHIFT…" no descartado en el IMPI | Legal | Media | Búsqueda fonética en MARCia antes del branding; registrar clases 9, 35 y 42 |
| 9 | Tratamiento fiscal de los ingresos vía Apple/Google y CFDI de Stripe no resuelto | Fiscal | Media | Contador; integrar un PAC |
| 10 | Uso de logos de cadenas que sugiere afiliación (LFPPI 386 II) | Legal | Media-baja | Solo nombres en texto y descargo de no afiliación |
| 11 | Reglamento de la LFPDPPP 2025 aún no localizado, con incertidumbre procedimental | Legal | Baja-media | Monitorear el DOF y la Secretaría Anticorrupción y Buen Gobierno |

---

## 6. Conclusión de factibilidad

**Factibilidad legal: MEDIA-ALTA**

- Comparar precios entre tiendas y nombrarlas está expresamente permitido si la comparación es veraz y no tendenciosa (LFPC art. 32; LFPPI art. 386 fr. III).
- Tratar ubicación, vehículo e historial es lícito con aviso de privacidad y consentimiento (expreso para lo patrimonial).
- Los puntos que la bajan de "alta":
  - el origen de los datos de precios, si se pretende scrapear;
  - las nuevas obligaciones de suscripción de la LFPC (DOF 12-12-2025);
  - el cumplimiento de las reglas de pago de las tiendas de apps.
- Todo es resoluble con diseño y asesoría. Nada es un impedimento estructural.

**Factibilidad económica: MEDIA**

- Con ruteo autoalojado o Mapbox y un LLM barato, la infraestructura cuesta ~$20–80 USD/mes a 1k MAU y ~$1.2–2.2k a 100k MAU. Es compatible con una suscripción de $149 MXN y conversión modesta.
- Con Google Routes por elemento, los costos se vuelven inviables a escala.
- La incógnita que define la economía real es el **costo de obtener y mantener precios** (personal, convenios o incentivos de crowdsourcing) y la **disposición a pagar**. Ninguno de los dos está cuantificado aquí.

**Factibilidad técnica: MEDIA**

- El problema algorítmico está bien entendido (TPP) y es trivialmente resoluble de forma exacta para 3–10 tiendas.
- La base del proyecto (arquitectura, cuentas, Stripe, pruebas) es sólida.
- Pero el núcleo de valor no existe aún:
  - no hay datos ni catálogo en la BD;
  - el endpoint devuelve 503;
  - el motor tiene errores de modelado;
  - el matching de productos entre cadenas es un problema difícil y continuo.
- Recomendación: piloto en **una ciudad, 3–5 cadenas, top 300 productos con GTIN**, antes de escalar.

---

### Anexo: notas de método

- Los textos de LFPDPPP, LFPC, LFPPI, LISR, LIVA y CFF se descargaron del portal de la Cámara de Diputados el 2026-12-19, se convirtieron a texto con `pdftotext` y se citaron por artículo. Fechas de última reforma impresas en cada PDF:
  - LFPDPPP: 14-11-2025
  - LFPC: 12-12-2025
  - LFPPI: 13-11-2026
  - LISR: 13-11-2026
  - LIVA: 12-11-2021
  - CFF: 09-04-2026
- No se consultaron (pendientes): MARCia/Acervo IMPI, el monto vigente del art. 14a de la Tarifa IMPI, el valor UMA 2026, el tipo de cambio Banxico, los términos de caché de Mapbox, el uso comercial de la llave gratuita de ORS, los costos de Expo EAS ni el tratamiento fiscal de los pagos de Apple/Google.
