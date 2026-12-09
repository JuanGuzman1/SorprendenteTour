# Sorprendente Tour

Aplicación React para tours, paquetes con hotel y rutas 4x4 en la Huasteca Potosina. Los ajustes de la auditoría se implementaron en el proyecto local; la publicación y los accesos a servicios externos se gestionan por separado.

## Desarrollo y validación

Requiere Node.js, las dependencias del proyecto y `src/aws-exports.js` generado para el entorno de Amplify correspondiente.

```sh
npm ci
npm start
npm test -- --watchAll=false --runInBand
npm run build
npm run preview
```

La vista de producción queda en http://127.0.0.1:4173. En PowerShell, usa `npm.cmd` si el wrapper `npm.ps1` no transmite los argumentos después de `--`.

`npm run build` compila React, prerenderiza las 39 URLs públicas y verifica encabezados, títulos únicos, canónicas, enlaces internos, imágenes y sitemap. `npm run verify:build` permite repetir la verificación. El prerender usa los mismos componentes de React y no consulta la API ni incorpora información de usuarios.

## Cambios implementados

- Parallax suave en portada y Xilitla 4x4, con intensidad reducida en móvil y desactivado al preferir movimiento reducido. Los contadores se animan una sola vez al entrar en pantalla y conservan cifras legibles sin JavaScript.
- Portada con fotografía del proyecto en WebP y variantes de 800/1600 px. Video de YouTube bajo interacción, sin reproducción automática. PayPal se carga en el carrito; ArtiBot deja de cargarse globalmente.
- Catálogos con destino, nombre comercial, ciudad de salida, duración y forma de cotizar. Se conservan las URLs existentes.
- Consulta de disponibilidad junto al encabezado de cada ficha; mensajes de WhatsApp con recorrido, ciudad, fecha y viajeros. Se conserva el teléfono principal del proyecto: +52 444 189 0212.
- Menú controlado con React, cierre al navegar o pulsar Escape, etiquetas accesibles y acceso directo al contenido. WhatsApp flotante con botón ampliado y globo de consulta, adaptado a móvil y escritorio.
- Diseños fluidos para tarjetas, fichas, galerías, tablas de paquetes, cotizadores, contacto y carrito.
- Cotizadores con totales identificados en MXN y por persona o vehículo, actualización inmutable del carrito y recuperación cuando no hay tarifa. Los paquetes no duplican el cargo por alimentos que sus inclusiones ya contemplan. La cotización cancela la actualización de respuestas antiguas al cambiar de opción.
- Formulario de contacto con etiquetas, validación nativa, bloqueo de envíos duplicados y mensajes de éxito/error.
- Tres guías originales basadas en el catálogo existente: elegir ciudad de hospedaje, un plan de tres días y cascadas en familia. Minas Viejas ya figura en el Tour Bocoles; no se creó una oferta de Café 1950 sin datos de operación.
- HTML inicial por URL con contenido, un H1, idioma es-MX, título, descripción, canónica, Open Graph, organización y migas de pan. Sitemap y página 404.
- Se retiraron los testimonios sin fuente enlazada. A petición del negocio se recuperaron los contadores de Facebook (30,000+), Instagram (14,000+) y TikTok (3,000+) con las cifras anteriores del proyecto; no son datos en vivo y se editan en src/data/socialStats.js. Las tarifas estáticas antiguas de las fichas remiten a cotización; las tarifas dinámicas siguen viniendo de la API.

## Hosting y estados HTTP

### Vista previa independiente en Cloudflare Workers

URL de revisión: https://sorprendente-tour-revision-20261204.dev-sa.workers.dev

`npm run build:preview` genera `build-preview` con `REACT_APP_PREVIEW=true`; no sustituye el directorio `build` de producción. `npm run deploy:preview` compila esa versión y publica exclusivamente el Worker definido en `wrangler.preview.jsonc`, sin rutas de dominio personalizadas ni cambios en AWS. Requiere una sesión de Wrangler autorizada en Cloudflare.

El Worker consulta las tarifas del catálogo de AWS configurado en `src/aws-exports.js`. Gruta de Xilo y Travesía del Café usan sus tarifas publicadas. Los cotizadores y el carrito preparan solicitudes para WhatsApp. El formulario en línea, PayPal, las cotizaciones PDF y el acceso administrativo se sirven con la compilación de producción y requieren sus servicios de AWS. El Worker excluye Analytics/Ads, los mapas de código y la indexación. Su política CSP permite conexiones al mismo origen y al origen exacto del catálogo.

Para actualizar la URL de revisión, repetir `npm run deploy:preview`. El frontend de producción se sigue compilando con `npm run build`, sin activar `REACT_APP_PREVIEW`.

### Hosting de producción

Publica **todo el directorio `build`**, incluyendo los directorios de rutas, `sitemap.xml`, `robots.txt`, `client.html` y `404.html`.

Para HostGator, ejecuta `npm run build` seguido de `npm run package:hostgator` en Windows. El ZIP `tmp/sorprendente-tour-hostgator.zip` ya coloca `index.html`, los recursos y `.htaccess` en la raíz del archivo. En cPanel, abre **Domains** para confirmar el directorio raíz del dominio y respalda el contenido actual. Sube y extrae el ZIP desde **File Manager** en ese directorio. Si el `.htaccess` actual contiene reglas de cPanel o de otro servicio, consérvalas y sustituye solo las reglas de rutas de la aplicación. Apache sirve las fichas prerenderizadas, el carrito y el 404 con el estado correcto. [File Manager de HostGator](https://www.hostgator.com/help/article/file-manager-getting-started)

Para Amplify Hosting, el build genera `build/amplify-redirects.json` con la propuesta de reglas. Deben aplicarse en la configuración de **Rewrites and redirects** del hosting, sustituyendo la regla universal que enviaba cualquier URL a `index.html`. El archivo por sí mismo no modifica la consola de AWS.

Las reglas propuestas:

1. Redirigen el dominio sin www a https://www.sorprendentetour.com.
2. Normalizan la barra final de las URLs públicas.
3. Sirven cada URL pública desde su propio HTML con estado 200.
4. El carrito usa client.html con noindex. Las antiguas rutas de cuenta redirigen al carrito con 301.
5. Devuelven estado 404 con `404.html` para rutas inexistentes, conservando los archivos estáticos existentes.

Si se usa el servidor Node incluido, estas rutas ya están implementadas. En producción puede habilitarse `CANONICAL_REDIRECT=true` detrás del proxy HTTPS y configurar `HOST`/`PORT`. La comprobación del protocolo usa `X-Forwarded-Proto`; configúralo en el proxy.

Comprobar tras publicar, sin asumir que la configuración del hosting se ha aplicado:

- Una ficha pública: 200 y su propio contenido sin JavaScript.
- `/sitemap.xml`: 200 y `application/xml`; `/robots.txt`: referencia al sitemap.
- Dominio alternativo y barras finales: 301 hacia la URL equivalente, con los parámetros de campaña conservados.
- Una ruta inventada y una ciudad inexistente: 404.
- Carrito: noindex y fuera del sitemap. Los enlaces antiguos de cuenta llevan al checkout sin registro.

Referencias de implementación: [Google: SEO con JavaScript](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) y [AWS: Amplify Hosting](https://docs.aws.amazon.com/amplify/hosting/userguide/welcome.html).

## Medición

Se conserva la etiqueta de Google Ads y su identificador de conversión existente. Solo un clic explícito en WhatsApp envía `conversion`; la navegación deja de contarse como conversión.

Cada clic también envía `whatsapp_click` con `tour_id`, `page_path` y `placement`. El clic no se registra como una reserva confirmada. Las consultas, cotizaciones y anticipos deben contrastarse con el registro comercial.

Para conectar GA4, define `REACT_APP_GA4_MEASUREMENT_ID=G-...` antes de compilar. Se envía un `page_view` por cambio de ruta y se conserva la atribución normal de la etiqueta. No se inventó un identificador de GA4.

## Validación y pendientes externos

Las pruebas de componentes cubren SEO, WhatsApp, navegación móvil, errores de contacto, cotización de tours, paquetes y vehículos y actualización del carrito. La revisión en Chrome comprobó 44 rutas a 320, 390, 768, 1024, 1440 y 1920 px (264 combinaciones), con un H1, sin desbordamiento horizontal ni excepciones de JavaScript.

La revisión visual incluye portada, Acamayas, Trinidad, paquetes y contacto. Las comprobaciones de interfaz y fallos de red se ejecutaron sin enviar formularios reales, mensajes ni pagos.

Antes de publicar, el negocio debe confirmar las tarifas en la API, teléfono, horarios, itinerarios, requisitos para menores, ocupación, políticas y permisos de las fotografías existentes. Para reincorporar reseñas, hacen falta sus fuentes y autorización.

Quedan para el entorno publicado: aplicar reglas del hosting y dominio, enviar el sitemap e inspeccionar URLs en Search Console, configurar GA4, validar Ads con Tag Assistant, confirmar la recepción del formulario y realizar una prueba de PayPal en sandbox con éxito, cancelación y error. El prerender y la vista local no acreditan indexación ni reservas reales.

Las mediciones locales de rendimiento no equivalen al percentil 75 de usuarios reales. Verificar LCP, INP y CLS con datos de campo tras la publicación; no existe una línea base de Search Console o GA4 disponible en este repositorio.

Medición de laboratorio del 1 de diciembre de 2026: portada en Chrome headless a 390 × 844 px, localhost, sin limitación de CPU/red y con terceros bloqueados: LCP 592 ms y CLS 0. Es una muestra local sin comparación previa; no representa rendimiento de usuarios reales ni mide INP.

## Cotizaciones PDF y administración

Cada cotizador de tours, paquetes y vehículos permite generar un PDF siguiendo la estructura del formato de cotización proporcionado: folio, emisión, vigencia, cliente y viaje, servicios, total, anticipo, inclusiones y condiciones. Reutiliza recorrido, ciudad, personas/unidades, vehículo, alimentos y tarifa seleccionados. Solicita nombre, correo, celular, fechas, punto de salida y edades de menores; los paquetes permiten indicar hospedaje y habitaciones. Los datos operativos sin confirmar no se inventan.

La vigencia es de cinco días exactos desde la emisión en servidor. Reenviar o descargar conserva el folio, los importes, el PDF y la fecha originales. La cotización pública no acepta descuentos ni servicios con precio libre y su PDF no muestra descuento. Se recalculan las tarifas con las mismas tablas del checkout. Una cotización no confirma disponibilidad, reserva ni pago.

El módulo `/admin/cotizaciones` incluye acceso del personal, cotizaciones con varios tours, fechas por recorrido, tarifas automáticas, servicios adicionales, descuento por porcentaje o monto, anticipo, condiciones e historial paginado con descarga y reintento de correo. No utiliza el campo histórico `User.role` como autorización: el backend verifica firma, emisor, app client, vencimiento y grupo `QuotationAdmins` de un ID token de Cognito usando `aws-jwt-verify`. No existe registro público de administradores. El token se transmite por HTTPS en los argumentos administrativos, nunca en enlaces ni dentro del PDF o registro de la cotización; no habilitar logs que capturen argumentos completos.

Los registros se guardan en `QuotesTable`, privada, cifrada y retenida en el stack CapturePayment, sin CRUD público de AppSync. Los enlaces de acceso no llevan datos personales. Las operaciones públicas de reintento requieren el token aleatorio de esa solicitud, que el servidor almacena como hash. Los límites por destinatario controlan nuevas solicitudes públicas. Los contadores de frecuencia expiran; los documentos no se eliminan cuando vence su tarifa.

El mismo PDF almacenado se descarga y se adjunta a dos correos independientes mediante SES `SendRawEmail`: cliente y empresa configurada. Cada canal conserva su estado y evita repetir entregas registradas como enviadas. Si falla un correo, el documento permanece disponible y se puede reintentar. Un fallo entre aceptación por SES y guardado del estado puede producir un aviso duplicado; el folio permanece igual. Los errores de reintento se registran por folio y canal, sin datos del cliente.

Antes de activar en AWS: sincronizar los módulos con `npm run sync:quotes`; revisar `QuoteUserPoolId` y `QuoteClientId` en el template de CapturePayment para el entorno; desplegar esquema y función actualizados; completar la configuración SES del secreto de checkout con remitente verificado y acceso de producción cuando corresponda. El stack crea el grupo `QuotationAdmins`; asignar únicamente a los usuarios del personal desde Cognito. No se crearon usuarios ni se cambiaron permisos de producción durante esta implementación.

`npm run test:quotes` comprueba precios, vigencia, descuentos, permisos, identidad Cognito, PDF adjunto y reintentos. El prebuild sincroniza la plantilla PDF y la validación con el backend mediante `scripts/sync-quote-shared.cjs`. El 7 de diciembre de 2026, la API configurada admitía la lectura del catálogo y aún carecía de las operaciones de pedidos y cotizaciones. Despliega el esquema y los recursos de AWS antes de activar esos flujos en el dominio.

Referencias: [verificación de Cognito](https://github.com/awslabs/aws-jwt-verify), [adjuntos en SES](https://docs.aws.amazon.com/ses/latest/dg/attachments.html).

## Pedidos y notificaciones

El cliente compra con correo y celular; el nombre es opcional. La navegación ya no ofrece cuenta, registro ni reservaciones con sesión. Los recursos históricos de Cognito se conservan y dejan de participar en la tienda.

CapturePayment prepara y confirma pedidos de invitado. Recalcula tarifas desde Tour, Bundle y Tour4x4; el navegador envía identificadores, ciudad, cantidad y opciones. Si cambia el total, el cliente debe revisarlo antes de pagar. El catálogo permite lectura pública y requiere IAM para escribir; Order y User históricos requieren IAM.

Los pedidos nuevos se almacenan en una tabla DynamoDB privada del stack CapturePayment, con cifrado, recuperación a un punto en el tiempo y retención al eliminar el stack. No se exponen mediante los CRUD públicos de AppSync. Cada checkout usa un token aleatorio de 256 bits, guardado como hash en servidor, para leer y confirmar solo ese pedido. El navegador conserva carrito y checkout pendiente en sessionStorage de esa pestaña; no se envían tokens en URLs.

PayPal recibe un identificador estable para evitar duplicar la captura en reintentos. Se verifica moneda MXN, importe, referencia, pedido y captura COMPLETED antes de marcar APPROVED. Si falla la confirmación después del cobro, se conserva el checkout y se ofrece Comprobar pago. Los pedidos pagados conservan su registro; solo los pendientes caducan mediante TTL.

OrderNotifications procesa la transición a APPROVED mediante DynamoDB Streams. Envía dos correos independientes: cliente y empresa. La plantilla contiene número de pedido, contacto, recorridos, ciudad, cantidad, total y referencia de PayPal. Los estados y referencias de proveedor se guardan por canal; un canal fallido se reintenta sin volver a enviar los que registraron SENT. La aceptación de SES/Meta no equivale a entrega final en bandeja o dispositivo. Un fallo entre la aceptación externa y el guardado del estado puede repetir un aviso; el número de pedido permite identificarlo.

WhatsApp automático queda deshabilitado porque la empresa todavía no tiene Business API. Después del pago se ofrece un enlace con el resumen listo para enviar manualmente al +52 444 189 0212. La pantalla no afirma que ese aviso haya sido enviado automáticamente.

### Configuración necesaria antes de activar las compras

Estos cambios requieren despliegue de backend y configuración de servicios; las pruebas locales usan dobles de API, SES, Meta y PayPal.

El lanzamiento en paralelo usa el stack `sorprendente-tour-checkout-staging` en `us-east-1`. Su API de AppSync recibe pedidos y cotizaciones, y sus funciones consultan el catálogo existente. La web actual conserva su API de catálogo y sus operaciones históricas. `node scripts/build-parallel-checkout.cjs` genera la plantilla raíz y las plantillas de las dos funciones para ese despliegue.

Para compilar el frontend nuevo con este stack, configura `REACT_APP_CHECKOUT_GRAPHQL_URL` con el output `CheckoutGraphqlUrl` y `REACT_APP_CHECKOUT_API_KEY` con la clave de la API de checkout. Esos dos valores son públicos en el frontend. `src/aws-exports.js` sigue apuntando al catálogo y a Cognito. El output `CheckoutSettingsSecretArn` del stack paralelo identifica el secreto privado donde se configuran PayPal y SES.

1. Compilar el esquema con `npx --yes --package=@aws-amplify/cli@14.6.0 -- amplify api gql-compile` y revisar los cambios antes de `amplify push`. La versión 14.6.0 compiló el esquema local con las operaciones nuevas.
2. Revisar CatalogApiId en el template de CapturePayment: identifica la API existente cuyas tablas contienen las tarifas. Cambiarlo para otro entorno/API. Las tablas se resuelven como Tour-APIID-env, Bundle-APIID-env y Tour4x4-APIID-env.
3. Tras crear los recursos, localizar CheckoutSettingsSecretArn en los outputs del stack CapturePayment. Completar ese secreto en AWS Secrets Manager con la estructura de checkout-settings.example.json. No poner secretos en variables REACT_APP ni subirlos a Git.
4. Configurar paypal.clientId, paypal.secret y paypal.baseUrl, empezando en https://api-m.sandbox.paypal.com. El frontend obtiene únicamente el client ID público del pedido preparado; no depende de un ID fijo de producción.
5. Configurar `email.sender` y `email.company` en el secreto según el apartado siguiente. El ejemplo usa `info@sorprendentetour.com` para el remitente y la copia de la empresa.
6. Probar un pedido con PayPal sandbox: aprobación, cancelación, error, reintento y recepción de ambos correos. No se enviaron mensajes ni cobros reales durante las pruebas locales.
7. Publicar frontend y backend actualizado y aplicar las reglas de hosting generadas. El frontend nuevo necesita prepareGuestOrder, completeGuestOrder y guestOrderStatus.

Para validar la estructura de un archivo privado, partir del ejemplo, guardarlo como checkout-settings.local.json (ignorado por Git) y ejecutar npm run check:checkout-config -- checkout-settings.local.json. Solo se muestran nombres de campos faltantes.

### Envío desde info@sorprendentetour.com

1. En Amazon SES, selecciona la región de las funciones de Amplify. El proyecto apunta actualmente a `us-east-1`. Crea la identidad de dominio `sorprendentetour.com` con Easy DKIM de 2048 bits.
2. En HostGator, abre cPanel → Zone Editor → Manage para el dominio y agrega los tres CNAME que genera SES. Conserva el MX del dominio que entrega correo a HostGator. Espera a que SES muestre la identidad verificada y DKIM correcto. [Identidades de SES](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html) · [Editor DNS de HostGator](https://www.hostgator.com/help/article/how-to-change-dns-zones-mx-cname-and-a-records)
3. Si la región sigue en sandbox, solicita acceso de producción en el panel de SES con tipo `Transactional` y el sitio `https://www.sorprendentetour.com`. Describe las confirmaciones de pedidos y los PDFs solicitados por los clientes, así como el proceso real de gestión de rebotes y quejas. Mientras se aprueba, usa destinatarios verificados para las pruebas. [Acceso de producción de SES](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)
4. En CloudFormation, abre los outputs de `sorprendente-tour-checkout-staging` para el despliegue paralelo y copia `CheckoutSettingsSecretArn`. Si el checkout se publicó dentro del backend de Amplify, el mismo output está en el stack anidado de `CapturePayment`. Abre el secreto en AWS Secrets Manager y edita su valor JSON. Usa `info@sorprendentetour.com` en `email.sender` y en `email.company` para que la copia interna llegue al mismo buzón. Las funciones usan SES mediante sus roles IAM. [Editar un secreto](https://docs.aws.amazon.com/secretsmanager/latest/userguide/manage_update-secret-value.html)
5. Genera una cotización con un correo que controles y comprueba las dos copias y el PDF. Comprueba después la notificación de compra con PayPal Sandbox. Para activar cobros reales, cambia juntos `paypal.clientId`, `paypal.secret` y `paypal.baseUrl` a las credenciales Live y `https://api-m.paypal.com`. [Paso a producción de PayPal](https://developer.paypal.com/api/rest/production/)

El formulario general de contacto usa `SES_EMAIL` en la función `contactformsubmitter`. Para migrarlo al mismo remitente, verifica la variable y el permiso `ses:SendEmail` de esa función en el entorno de destino.

### Activar WhatsApp cuando la empresa tenga Business API

Completar whatsapp.enabled, recipient, phoneNumberId, accessToken, apiVersion, templateName y language en el mismo secreto. El destinatario es el número de empresa que recibirá los avisos; configurar un destinatario compatible con el remitente de Cloud API.

La plantilla debe estar aprobada por Meta y usar cinco parámetros de cuerpo, en orden: número de pedido, correo del cliente, celular del cliente, total en MXN y resumen de recorridos. Mantener whatsapp.enabled=false hasta que esté lista. Los correos funcionan de forma independiente.

Los fallos persistentes dejan metadata en NotificationFailureQueue y un registro por número de pedido/canal en CloudWatch. Para reintentar un pedido pagado, invocar internamente OrderNotifications con un evento {"orderId":"ID_DEL_PEDIDO"}. No es un endpoint público; no ejecuta otro cobro y omite canales ya enviados. Sus propias actualizaciones de estados no vuelven a activar el procesamiento de compra.

### Validación del checkout

npm run test:checkout valida precios de servidor, tokens, confirmación idempotente, discrepancias de importe/moneda, pagos pendientes, recuperación tras fallos, envío por canal y permisos. npm test incluye el formulario invitado, revisión de tarifas, cancelación, recuperación y confirmación sin cuenta.

Referencias: [PayPal: Orders v2](https://developer.paypal.com/api/orders/v2), [PayPal: idempotencia](https://developer.paypal.com/api/make-api-requests/), [SES: SendEmail](https://docs.aws.amazon.com/ses/latest/APIReference/API_SendEmail.html), [Lambda: fallos parciales](https://docs.aws.amazon.com/lambda/latest/dg/services-ddb-batchfailurereporting.html) y [Meta: plantillas](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview).
