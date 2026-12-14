# Notificaciones push del chat de la alianza

**Estado:** fase 1 (Web Push) hecha. Falta activarla en producción (ver [Para activarla](#fases)) y la fase 2 (APK), solo si hace falta.

Cuando alguien escribe en el chat de la alianza, los demás miembros reciben una notificación en el móvil o en el ordenador aunque no tengan la app abierta. Al tocarla se abre la app en la vista de alianza.

Ahora el chat va por consulta (`alliance-chat.js` pide lo nuevo cada 4 s con la pestaña Chat de la vista abierta y `alliance-view.js` mira cada 30 s si hay mensajes sin leer). Con la app cerrada nadie se entera hasta que la abre.

## Dónde funciona

| Dónde | Cómo | Fase |
|---|---|---|
| Chrome, Edge y Firefox (Android, escritorio) | Web Push con el service worker (`public/sw.js`) | 1 |
| Safari en macOS | Web Push | 1 |
| iPhone/iPad (iOS 16.4 o posterior) | Web Push, **solo con la app añadida a la pantalla de inicio** | 1 |
| APK de Android (Capacitor) | El WebView de Android no admite Web Push: hace falta Firebase Cloud Messaging (FCM) y el plugin `@capacitor/push-notifications` | 2 |

La fase 1 no necesita cuentas ni servicios nuevos: el Worker firma y cifra los avisos con WebCrypto, sin dependencias. La fase 2 necesita un proyecto de Firebase y volver a generar el APK.

## Reglas

- **Lo que avisa:** los mensajes escritos (`kind: 'text'`) de los demás miembros, y las propuestas que piden tu voto (`trip_propose`, `chapter_propose`; solo existen con `TRAVEL_ON`). Las entradas, salidas, ascensos y misiones no avisan: ya se ven al abrir el chat.
- **Nunca se avisa a quien escribe.**
- **No se avisa a quien está mirando el chat.** El servidor apunta la hora de la última consulta del chat de cada miembro (`chat_seen_at`, al pedir `GET /messages`). Si fue hace menos de 20 s, ese miembro no recibe el aviso. Se decide en el servidor porque Safari obliga a enseñar una notificación por cada aviso que llega: el service worker no puede callarse.
- **Una de mensajes y otra de votaciones por dispositivo.** Los mensajes usan la etiqueta `alianza`, así que cada uno sustituye al anterior y el service worker suma los que se juntan: «Lina: ¿quién se apunta? · y 2 mensajes más». Las votaciones van con la suya (`alianza-voto`), para que un mensaje posterior no las tape.
- **Por dispositivo.** Se activan en cada móvil u ordenador por separado. Un jugador puede tenerlas en varios.
- **Siguen a la sesión.** Cada suscripción guarda la sesión con la que se creó. Si se cierra la sesión (o caduca a los 90 días, o se cambia la contraseña desde otro dispositivo), ese dispositivo deja de recibir avisos sin hacer nada más. Al abrir la app con permiso concedido, el cliente vuelve a enviar su suscripción con la sesión actual.
- **Sin límite de frecuencia propio.** Una alianza tiene como mucho 5 miembros: cada mensaje manda como mucho 4 avisos por dispositivo suscrito. La etiqueta y la cabecera `Topic` evitan que se acumulen.

## Contenido de la notificación

- **Título:** el nombre de la alianza.
- **Texto:** `Nombre: mensaje`, en una línea y recortado a 120 caracteres. Las propuestas: «Lina propone viajar a Zeta Reticuli · tienes 3 días para votar» y «Lina propone el capítulo 3 de la historia del Umbral · tienes 3 días para votar» (el servidor no sabe la zona horaria de cada uno, así que no dice el día). Los nombres de los sistemas están en `SYSTEM_NAMES` (`src/alliance.js`); un test los compara con `systems.js`.
- **Icono:** `/icons/icon-192.png`.
- **Al tocarla:** se abre la pestaña Chat de la vista de alianza (`showAllyTab('chat')` en `main.js`; una votación sale encima de todas las pestañas). Si hay una ventana de la app abierta, se enfoca y pasa a la vista de alianza (`postMessage` al cliente → `setMode('alliance')`). Si no la hay, abre `/?vista=alianza`, y `main.js` lee el parámetro al arrancar.
- **Al leer el chat** en un dispositivo, se cierran sus notificaciones con `registration.getNotifications({tag: 'alianza'})`. En los demás dispositivos se quedan hasta que se toquen o se descarten.

El texto del mensaje viaja cifrado de extremo a extremo (RFC 8291): el servicio de avisos del navegador (Google, Apple, Mozilla) no lo puede leer.

## Fase 1 · Web Push

### Claves VAPID

- Un par de claves P-256 identifica al servidor ante los servicios de avisos.
- `scripts/vapid-keys.mjs` las genera con WebCrypto y escribe:
  - la pública (65 bytes sin comprimir, base64url) para `vars.VAPID_PUBLIC_KEY` en `wrangler.jsonc`;
  - la privada (el `d` de la clave, 32 bytes en base64url, el mismo formato que las librerías de web-push) para `wrangler secret put VAPID_PRIVATE_KEY`;
  - `VAPID_SUBJECT`, un `mailto:` o una URL de contacto que exigen los servicios de avisos. Se elige al desplegar y no va en el repo.
- Sin las tres variables, las rutas de `/api/push/*` responden `503 not_ready` y la app no ofrece activar avisos. Se documenta en `docs/despliegue.md`, como `SECRETS_KEY`.

### Base de datos: migración `0012_push.sql`

```sql
CREATE TABLE push_subscriptions (
  endpoint   TEXT PRIMARY KEY,            -- URL del servicio de avisos
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,               -- sesiones.id; sin sesión válida no se avisa
  p256dh     TEXT NOT NULL,               -- clave pública del navegador
  auth       TEXT NOT NULL,               -- secreto de autenticación del navegador
  created_at INTEGER NOT NULL,
  last_ok_at INTEGER                      -- último aviso aceptado
);
CREATE INDEX idx_push_user ON push_subscriptions(user_id);

ALTER TABLE alliance_members ADD COLUMN chat_seen_at INTEGER NOT NULL DEFAULT 0;
```

- `endpoint` es la clave: si otro jugador entra en el mismo navegador, la suscripción pasa a ser suya.
- `p256dh` y `auth` no son secretos del jugador (solo sirven para cifrar avisos a ese navegador), así que no se cifran con `SECRETS_KEY`.
- El `session_id` no lleva `REFERENCES`: las sesiones se borran al caducar, y la consulta de envío ya filtra con un `JOIN` a `sessions` válidas. Las filas huérfanas se borran en la misma limpieza que borra las sesiones caducadas (`createSession`).

### Servidor

| Archivo | Qué |
|---|---|
| `src/lib/webpush.js` | `vapidJwt(env, audience)`: JWT ES256 con `aud` (origen del endpoint), `exp` (12 h) y `sub`; se guarda en memoria por origen mientras le queden más de 10 min. `encrypt(sub, payload)`: cifrado `aes128gcm` de RFC 8291 (ECDH P-256 con clave efímera, HKDF-SHA-256, AES-128-GCM, un solo registro). `sendPush(env, sub, payload, {topic, ttl, urgency})`: `POST` al endpoint con `TTL: 86400`, `Topic` y `Authorization: vapid t=…, k=…`. Devuelve `ok`, `gone` (404/410) o `error`. Los mensajes van con `Topic: alianza` y `Urgency: normal`; las votaciones, con `Topic: voto` y `Urgency: high`. |
| `src/push.js` | Rutas `GET /api/push/key` (la clave pública), `POST /api/push/subscribe` (`{endpoint, keys: {p256dh, auth}}`; valida que el endpoint sea `https`, tamaños y base64url; inserta o actualiza con el usuario y la sesión actuales; como mucho 10 dispositivos por cuenta) y `POST /api/push/unsubscribe` (`{endpoint}`; solo borra si es del usuario). `notifyAlliance(env, allianceId, fromUserId, payload)`: busca las suscripciones de los demás miembros con sesión válida y `chat_seen_at` de hace más de 20 s, envía los avisos en paralelo, borra las `gone` y apunta `last_ok_at`. Nunca lanza. `chatSeen()` apunta `chat_seen_at` como mucho cada 8 s. |
| `src/index.js` | `fetch(request, env, ctx)`: pasa `ctx` a las rutas para usar `ctx.waitUntil`. Enruta `/api/push/*`. La limpieza de `createSession` borra también las suscripciones sin sesión, y `logout` las de la sesión que cierra. |
| `src/alliance.js` | `postMessage` responde como antes y después llama a `ctx.waitUntil(notifyAlliance(…))`: escribir no espera a los avisos. Lo mismo al proponer un viaje (`/trip`) o un capítulo (`/chapter`). Votar no avisa. `messages()` actualiza `chat_seen_at`. |

Cada aviso cuesta una subpetición y unos pocos milisegundos de CPU (una clave efímera, un ECDH, un AES-GCM; la firma VAPID se reutiliza). Con 4 destinatarios y un par de dispositivos cada uno, queda lejos de los límites del Worker.

### Service worker (`public/sw.js`)

- `push`: lee el JSON (`{t: 'chat' | 'vote', title, body, url}`). Un mensaje busca la notificación abierta con la etiqueta `alianza`; si la hay, suma uno a su contador (`data.n`) y muestra el texto nuevo con «y N mensajes más». Una votación va con `alianza-voto` y no se suma. Después, `showNotification` con `renotify: true`.
- `notificationclick`: cierra la notificación; si hay un cliente, `focus()` y `postMessage({open: 'alliance'})`; si no, `clients.openWindow('/?vista=alianza')`.
- `pushsubscriptionchange`: vuelve a suscribirse con la misma clave y manda la nueva a `/api/push/subscribe` (la cookie de sesión va en la petición porque es del mismo origen).
- Sube `CACHE` a `commander-v6`.

### Cliente

| Archivo | Qué |
|---|---|
| `public/js/sync/push.js` | `push.status`: `'unknown'`, `'unsupported'`, `'apk'` (la app de Capacitor), `'ios-install'` (iPhone sin añadir a la pantalla de inicio), `'not_ready'` (servidor sin claves), `'denied'`, `'off'` u `'on'`. `enablePush()`: pide permiso (siempre tras un toque), `pushManager.subscribe({userVisibleOnly: true, applicationServerKey})` y lo manda al servidor. `disablePush()`: `unsubscribe()` en el navegador y en el servidor. `refreshPush()`: al arrancar y al cambiar de cuenta (cuelga de `refreshAlliance()`), mira el estado y, si hay suscripción, la reenvía (renueva la sesión ligada); si cambiaron las claves del servidor, se vuelve a suscribir. `clearPushNotes()`: cierra las dos etiquetas. |
| `public/js/ui/settings.js` + `index.html` | Interruptor «Avisos en este dispositivo», solo con cuenta y servidor preparado, con una línea que dice qué avisa o por qué no se puede: permiso bloqueado, iPhone sin instalar, navegador sin soporte o APK. |
| `public/js/ui/alliance-view.js` | Una tarjeta bajo el chat, en la pestaña Chat, una sola vez por dispositivo: «¿Te aviso en este dispositivo cuando escriban en la alianza (o haya una votación)?» [Activar] [Ahora no]. «Ahora no» la oculta (`localStorage`). En un iPhone sin instalar, explica cómo añadirla a la pantalla de inicio. |
| `public/js/ui/alliance-chat.js` | Al ver el chat, cierra las notificaciones de la alianza (mensajes y votaciones). |
| `public/js/sync/cloud.js` | En `logout()`, `disablePush()` antes de la llamada de salida (si falla, la sesión ligada ya corta los avisos). |
| `public/js/main.js` | Lee `?vista=alianza` al arrancar y escucha el `postMessage({open: 'alliance'})` del service worker. |

Los avisos no van en la partida (`state`): son del dispositivo, no del jugador.

### Pruebas (`test/push.test.js`)

- `encrypt`: se descifra en el test con la clave privada del «navegador» y sale el mismo texto. Además, el vector de prueba del apéndice A de RFC 8291.
- `vapidJwt`: la firma se verifica con la clave pública y `aud`/`exp`/`sub` son los esperados; se reutiliza dentro del plazo.
- `notifyAlliance` con `fetch` simulado: no avisa a quien escribe, ni a quien tiene `chat_seen_at` reciente, ni a una suscripción con la sesión caducada o borrada; borra las que responden 410; avisa a todos los dispositivos de los demás.
- Rutas: suscribirse sin sesión → 401; endpoint `http:` o claves mal formadas → 400; desuscribir el endpoint de otro jugador no borra nada; el mismo endpoint con otro usuario cambia de dueño.
- Sin `VAPID_*`: las rutas responden 503 y `postMessage` funciona igual.
- A mano: Chrome en Android, Chrome de escritorio, Safari en iPhone instalado en la pantalla de inicio. Con la app abierta en el chat no llega nada; con otra vista abierta, sí.

## Fase 2 · APK de Android (FCM)

Solo si alguien usa el APK en lugar de la PWA. Con la PWA instalada desde Chrome (Añadir a pantalla de inicio) en Android ya funciona la fase 1.

- Un proyecto de Firebase con la app `com.spaceshipcommander.app`. Su `google-services.json` va en `android/app/` (`build.gradle` ya aplica el plugin si existe) y no se versiona.
- `npm i @capacitor/push-notifications`, `npx cap sync` y volver a generar el APK (`docs/apk-android.md`). Android 13 o posterior pide el permiso `POST_NOTIFICATIONS`.
- Cliente: si `window.Capacitor?.isNativePlatform()`, `sync/push.js` usa `Capacitor.Plugins.PushNotifications` (`requestPermissions`, `register`, evento `registration` con el token) en lugar de Web Push. Como la app carga la web desplegada, el mismo código sirve en los dos sitios.
- Servidor: `push_subscriptions` gana `kind` (`'web'` o `'fcm'`); en las de FCM, `endpoint` guarda el token. `src/lib/fcm.js` pide un token de acceso de Google con la cuenta de servicio (JWT RS256 firmado con WebCrypto, guardado en memoria una hora) y envía con la API HTTP v1 (`messages:send`, `android.notification.tag: 'alianza'`). La clave de la cuenta de servicio va en el secret `FCM_SERVICE_ACCOUNT`. Un token rechazado con `UNREGISTERED` se borra.
- El texto de FCM no va cifrado de extremo a extremo: Google lo ve. Se avisa en la línea de Ajustes del APK.

## Fases

1. ~~**Fase 1a · Servidor:** migración `0012`, `webpush.js`, `push.js`, `ctx.waitUntil` y tests.~~ Hecha.
2. ~~**Fase 1b · Cliente:** service worker, `sync/push.js`, Ajustes, tarjeta en la alianza y abrir la vista al tocar.~~ Hecha. Falta la novedad en la bitácora, que conviene añadir cuando las claves estén puestas en producción.
3. **Fase 2 · APK:** FCM, solo si hace falta.

Para activarla: aplicar `0012` (`npm run db:remote`), generar las claves con `node scripts/vapid-keys.mjs`, guardar el secret y las variables, y desplegar (ver docs/despliegue.md). Mientras falte algo, la app no ofrece los avisos.

Probado a mano en Chromium (con el servicio de avisos simulado, porque no se llega a Google desde el entorno de pruebas): la tarjeta, el interruptor de Ajustes, `?vista=alianza`, el envío cifrado desde workerd, el agrupado del service worker y que se limpian al ver el chat. Falta probarlo con un móvil de verdad: Chrome en Android y Safari en iPhone instalado en la pantalla de inicio.

## Por decidir

- **Horas de silencio:** no avisar de noche (por ejemplo, de 23:00 a 8:00 en la hora del dispositivo). El servidor no conoce la zona horaria: el cliente tendría que mandarla con la suscripción.
- **Menciones:** avisar siempre con `@Nombre`, aunque el resto del chat esté silenciado. Encaja con un ajuste «solo menciones y votaciones».
- **Más tipos de aviso** (por orden de utilidad). Cada uno con su interruptor si llegan a ser muchos:
  - **Te invitan a una alianza.** Quien recibe la invitación aún no está dentro y no tiene motivo para abrir la vista: hoy solo lo ve por el punto de la pestaña. Sale en `invite()` y va solo al invitado.
  - **La votación se cierra pronto y no has votado.** Importa porque, en un viaje, quien no vota se queda fuera de la alianza al zarpar. Hace falta un Cron Trigger del Worker (las votaciones se resuelven sin relojes, al pedir la foto): por ejemplo, cada hora, avisar a quien no ha votado de las que cierran en menos de 12 h, una sola vez.
  - **Resultado de la votación:** la alianza zarpa (y te has quedado fuera), o el capítulo sale con quien dijo que sí. Se resuelve en `settle`, que corre dentro de cualquier petición: habría que pasarle `ctx`.
  - **Capítulo completado** y **final de la historia**: un hito de todos, se reúne la cuota aunque tú no estés mirando.
  - **El salto llega a su destino.** Es por reloj (`arrives_at`): también necesita el Cron Trigger.
  - **Te expulsan o se disuelve la alianza.**
- **¿Hay alguien con el APK?** Decide si la fase 2 hace falta.
