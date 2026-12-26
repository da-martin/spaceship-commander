# Despliegue y acceso

La app pasó de ser un `index.html` suelto en GitHub Pages a un Worker de
Cloudflare que sirve `public/` y expone `/api/*` para cuentas y partidas.

## Puesta en marcha

### 1. Base de datos

```bash
npx wrangler login
npx wrangler d1 create spaceship-commander
```

Copia el `database_id` que devuelve y pégalo en `wrangler.jsonc`. Luego aplica
el esquema:

```bash
npm run db:local    # para desarrollo
npm run db:remote   # para producción
```

### 2. Desarrollo y despliegue

```bash
npm run dev      # http://localhost:8787
npm run deploy
```

El único secreto es `SECRETS_KEY`, la clave con la que se cifran las URL de
los calendarios y las claves de TaskHero (ver [Secretos de los
usuarios](#secretos-de-los-usuarios)). Sin él, todo funciona igual pero esos
datos se guardan en claro. Las únicas salidas a internet son los calendarios
iCal que conecte cada usuario (ver [Calendarios iCal](#calendarios-ical)) y
TaskHero, solo para quien lo use con su clave (ver
[TaskHero](#taskhero-importar-y-sincronizar)).

Tras el primer despliegue, desactiva GitHub Pages (Settings → Pages) para que
no quede sirviéndose una versión vieja en paralelo.

## Cuentas

Cualquiera puede crearse una cuenta desde **Menú → Entrar → Crear cuenta**, con
un nombre (3–24 caracteres) y una contraseña (mínimo 8). No hace falta pasar
por ti. El nombre es a la vez el usuario y el nombre visible, y no distingue
mayúsculas: «Ana» y «ana» son la misma cuenta.

El navegador recuerda la sesión 90 días. Desde su cuenta, cada persona puede
cambiar la contraseña, y al hacerlo se cierran sus otros dispositivos.

Para ver quién tiene cuenta:

```bash
npm run reset-password -- --list
```

### Las cuentas de antes, con clave de acceso

Quien recibió una clave `sc_…` de `invite.mjs` la escribe **como contraseña**,
junto a su nombre. La app le pide entonces que elija una contraseña de verdad,
y a partir de ahí la clave deja de valer. No tienes que hacer nada. En
`--list` aparecen como «aún entra con su clave de antes» hasta que lo hagan.

### Si alguien olvida su contraseña

No hay correo con el que mandar un enlace, así que la recuperación pasa por ti:

```bash
npm run reset-password -- "Ana"          # producción
npm run reset-password:local -- "Ana"    # base local
```

Le pone una contraseña temporal, que se imprime **una sola vez**, cierra sus
sesiones y **no toca su partida**. Mándasela en privado: entra con ella y la
cambia en Menú → su nombre → Cambiar contraseña.

### Cómo se guardan las contraseñas

Con **PBKDF2-SHA256 de Web Crypto, 10.000 iteraciones y una sal aleatoria por
usuario** (`src/password.js`). Es nativo en Workers, así que no hay
dependencias.

OWASP recomienda 600.000 iteraciones, pero el plan gratis de Workers da 10 ms de
CPU por petición. Empezamos con 30.000, que en un Mac costaban ~3,3 ms, pero
en producción el login medía 8–15 ms: en Cloudflare cada iteración es más del
doble de lenta, y el resto de la petición se lleva otros 2–3 ms. Con 10.000
cabe incluso cambiar la contraseña, que hace dos hashes (verificar la actual y
guardar la nueva).

Las iteraciones van dentro del hash (`pbkdf2$10000$sal$hash`), así que se
pueden cambiar sin romper nada: cada contraseña se rehashea a la cifra actual
la próxima vez que su dueño entra. Con el plan de pago se pueden subir.

Para medirlo, deja corriendo `npx wrangler tail spaceship-commander --format json`
mientras alguien entra: cada petición trae su `cpuTime` en milisegundos. No
sirve medir en local, porque allí va mucho más rápido.

Contra quien prueba contraseñas desde fuera, el límite está en el número de
intentos, que se cuenta en D1 **antes** de hashear para que nadie pueda gastar
nuestra CPU:

| Qué           | Límite                                  |
| ------------- | --------------------------------------- |
| Login fallido | 10 por usuario y 30 por IP cada 15 min  |
| Registro      | 10 por IP cada hora                     |

Tanto si el usuario no existe como si la contraseña está mal, la respuesta es
la misma.

**Lo que no cubre:** no hay *pepper* (un secreto del Worker mezclado con cada
contraseña). Por eso, si alguien se llevara una copia de la base D1, podría
probar contraseñas por su cuenta, y las débiles caerían rápido con 10.000
iteraciones. Añadirlo cuesta un `wrangler secret put` y obliga a no perder
nunca ese secreto.

Las contraseñas viajan siempre en el cuerpo de la petición, nunca en la URL,
para que no acaben en el historial del navegador ni en los registros del
servidor.

## Secretos de los usuarios

Las URL privadas de los calendarios y las claves de TaskHero se guardan en D1
cifradas con **AES-GCM** y una clave de 32 bytes que solo tiene el Worker
(`src/lib/secrets.js`). Una copia de la base no sirve sin ella.

No es como las contraseñas: aquí no hay PBKDF2 ni iteraciones, porque esos
datos hay que poder leerlos para llamar a Google o a TaskHero, y la clave ya es
aleatoria. Cifrar o descifrar unos cientos de bytes con AES-GCM cuesta
microsegundos, muy lejos de los 10 ms de CPU del plan gratis.

Para activarlo, una sola vez:

```bash
openssl rand -base64 32                 # genera la clave; guárdala en tu gestor de contraseñas
npx wrangler secret put SECRETS_KEY     # pégala cuando la pida
SECRETS_KEY=... npm run seal-secrets    # cifra lo que ya estaba guardado
```

- **Lo de antes se cifra solo** cuando se usa (al descargar el calendario o
  enviar a TaskHero). `seal-secrets` cifra de una vez el de quien no ha vuelto;
  se puede repetir y solo toca lo que sigue en claro. Para comprobarlo:
  `SELECT COUNT(*) FROM calendars WHERE url NOT LIKE 'aes1$%'`.
- **No pierdas la clave.** Sin ella (o con otra) no se puede descifrar nada: cada
  usuario tendría que volver a conectar sus calendarios y TaskHero. No hay más
  consecuencias: las partidas no van cifradas.
- **En local**, sin clave se guarda en claro. Para probar el cifrado, pon
  `SECRETS_KEY=...` en `.dev.vars` (está en `.gitignore`).

## Cómo funciona la sincronización

El servidor **solo almacena**: la economía se sigue calculando en el cliente.

- `localStorage` sigue siendo la fuente inmediata, así que sin cuenta o sin
  conexión la app se comporta igual que siempre.
- `save()` escribe en local y programa un envío agrupado (1,5 s) a
  `PUT /api/state`. Ninguna de las ~43 llamadas a `save()` tuvo que cambiar.
- Cada escritura sube `saves.rev`. Si dos dispositivos escriben desde el mismo
  `rev`, el segundo recibe un `409` con la copia del servidor y la app pregunta
  cuál conservar, reutilizando `summary()` y `applySave()`.
- **La partida tiene un tope de 1 MB.** Para que no llegue, cada cambio de día
  poda el historial que ya nadie lee (`public/js/core/history.js`): las tareas
  hechas hace más de 40 días, lo que guarda cada hábito para deshacer pasado ese
  tiempo y los días de cada hábito de hace más de 400. Lo que se cuenta (tareas
  completadas, días cumplidos, el avance de cada proyecto) pasa a contadores.
  Una partida intensa se queda en unos 170 KB.
- `spaceship-commander:cloud` guarda `{user, rev}` en cada dispositivo. Sirve
  para distinguir «este dispositivo ya estaba al día» de «es la primera vez que
  entro aquí», y así solo preguntar cuando el conflicto es real.

## Versiones nuevas en una app abierta

Al abrir la app, los módulos llegan de la red (`public/sw.js`), pero una app que
ya estaba abierta, o en segundo plano en el móvil, sigue con el código que
cargó aunque se despliegue otro. Eso deja textos viejos en la bitácora, que
copia cada texto al anotarlo, y un cliente viejo hablando con rutas nuevas del
servidor.

- `GET /api/version` da `{v}`, el id de la versión desplegada del Worker
  (binding `CF_VERSION_METADATA` de `wrangler.jsonc`). Cambia con cada
  despliegue, también si solo cambia `public/`. Sin el binding da `null` y la
  app no hace nada.
- Al arrancar, la app apunta la versión del código que ha cargado
  (`spaceship-commander:version` en `localStorage`). Si arranca sin conexión,
  los módulos salen de la caché y vale la que se apuntó la última vez.
- Al volver a la app (y cada media hora si sigue a la vista; como mucho una
  vez por minuto) pregunta otra vez. Si ha cambiado:
  - **se recarga sola** si ha estado al menos 10 minutos en segundo plano y no
    hay nada a medias: ningún toque desde que volviste, ninguna ventana abierta,
    ningún campo con el cursor ni el selector de partidas esperando;
  - si no, sale arriba el aviso **«Hay una versión nueva · Recargar»**. Cerrado,
    no vuelve a salir para esa versión, aunque la recarga sola sigue valiendo.
- Antes de recargar sube a la nube lo pendiente; la partida ya está en el
  dispositivo. Si al subir sale el selector de partidas, no recarga.
- El código: la regla en `public/js/lib/version.js` y el aviso y los relojes en
  `public/js/sync/version.js`.

## Calendarios iCal

Desde **Menú → Ajustes → Calendarios**, quien tenga cuenta puede conectar
hasta 10 calendarios `.ics`. Sus eventos salen en «Próximas 13 semanas»,
junto a los proyectos.

Al desplegar esta versión hay que aplicar la migración `0004_calendars.sql`
**antes** de `npm run deploy`:

```bash
npm run db:remote
npm run deploy
```

- **Las URL se guardan cifradas en D1** (ver [Secretos de los
  usuarios](#secretos-de-los-usuarios)), en la tabla `calendars`, por cuenta y
  nunca en la partida. Son un secreto de quien las pega: la «dirección secreta»
  de Google da lectura del calendario entero. La API nunca las devuelve.
- **El Worker ahora hace peticiones salientes** a esas URL: una al dar de alta
  el calendario (para validarlo y sacar el nombre de `X-WR-CALNAME`) y otra cada
  vez que un dispositivo refresca, como mucho una vez por hora. Corta a los 8 s,
  rechaza más de 2 MB cuando el servidor anuncia el tamaño (Google no lo hace)
  y solo acepta `https:` (`webcal:` se reescribe).
- **El Worker no parsea el `.ics`:** lo pide sin comprimir y lo pasa tal cual,
  sin que lo toque JavaScript; el cliente lo parsea y lo convierte a su zona
  horaria. Parsear aquí hasta 10 calendarios se pasaría
  de los 10 ms de CPU del plan gratis. Para comprobarlo, mira el `cpuTime` de
  `/api/calendars/:id/ics` con `wrangler tail`.
- Los eventos parseados se guardan en `spaceship-commander:ical`, en cada
  dispositivo, y se borran al cerrar sesión.
- Los eventos que se repiten (`RRULE`) se ignoran por ahora. Las zonas con
  nombre de Windows (Outlook) se leen como hora local.

| Qué               | Límite                      |
| ----------------- | --------------------------- |
| Altas             | 20 por cuenta cada hora     |
| Descargas de .ics | 120 por cuenta cada hora    |

## TaskHero: importar y sincronizar

Al desplegar esta versión hay que aplicar la migración `0005_taskhero.sql`. El
despliegue automático desde GitHub **no aplica migraciones**, así que hay que
lanzarla a mano una vez:

```bash
npm run db:remote
```

Mientras falte, el resto de la app funciona igual; solo Ajustes › Integración
con TaskHero avisa de que falta preparar la base de datos: se puede importar,
pero no conectar, y no se envía nada.

Importar y conectar viven juntos en **Menú → Ajustes → Integración con
TaskHero**: dos botones, **Importar** y **Conectar**, y cada uno abre un modal
que pide la clave de API.

### Importar

Con **Importar**, quien tenga cuenta revisa lo leído y elige qué importar. Sin
TaskHero conectado, pega su clave para esa lectura (no se guarda, salvo que
marque «Conectar también»); conectado, el modal no pide clave y lee
directamente con la guardada. «Deshacer última carga», en Guardar / cargar
partida, también deshace una importación. Lo importado lleva `src: 'taskhero:<id>'`: evita duplicar al volver a
importar y deja el elemento enlazado.

Qué se trae (la conversión vive en `public/js/lib/taskhero-map.js`):

- **Dificultad**, en hábitos y tareas: micro → Micro, small → Fácil, normal →
  Normal, hard → Difícil, epic → Épica. Una que no conozcamos queda en Normal y
  se apunta en las notas.
- **Tipo de hábito**, solo cuando tiene equivalente, todos con objetivo de una
  vez al día: semanal con todos los días → Diario, con algunos → Semanal,
  mensual → Mensual. Lo demás (varias veces al día, objetivo 0, anual, cada X
  días) no lo tiene, y la API de TaskHero **no dice si un hábito es negativo**:
  la vista previa pide elegir Libre o Negativo, con Libre marcado. Un negativo
  no se sincroniza.
- **Lo ya importado** no se duplica. Si la dificultad o la frecuencia han
  cambiado (o se importó con una versión que aún no las traía), sale en «Ya
  importados con cambios», sin marcar: se pone al día solo lo que se marque, y
  nunca el nombre ni las notas. Con historial, un hábito no cambia de positivo a
  negativo ni al revés.
- Los días añadidos y quitados (`scheduleOverrides`), la lista y la frecuencia
  original van a las notas.

### Sincronizar

Con **Conectar** (o con la casilla del importador) se guarda la clave en la
cuenta. Desde entonces, lo que se completa aquí llega a TaskHero:

- **Enlazado** (importado, o con el mismo nombre que un hábito o una tarea
  pendiente de allí): se completa allí con `POST /tasks/{id}/complete`. El enlace
  por nombre se guarda en `src` la primera vez, así que sobrevive a cambios de
  nombre. Cada elemento se puede desenlazar (`thOff`). Un id de TaskHero se
  enlaza a un solo elemento; los hábitos negativos nunca.
- **Lo demás:** su esfuerzo como tracker points (`POST /tracker-points`, Micro
  0,1 · Fácil 0,5 · Normal 1 · Difícil 2 · Épica 3).
- **Cola con 15 s de margen,** en `localStorage['spaceship-commander:thq']` de cada
  dispositivo: marcar y desmarcar dentro del margen no envía nada. Desmarcar
  después descompleta lo enlazado (`/uncomplete`); los puntos ya enviados se
  quedan, porque la API no permite retirarlos. Cada dispositivo envía solo lo que
  se marca en él, así que la sincronización de partidas no duplica nada.
- `complete` y `tracker-points` van con `idempotencyKey`, así que reintentar
  tras un corte no duplica. `uncomplete` no la admite: solo se reintenta si no
  llegó a salir.

### En el servidor

- **La clave se guarda cifrada en D1**, en `taskhero_links`, por cuenta y nunca
  en la partida, como las URL de calendarios. Da escritura en la cuenta de
  TaskHero de quien la pega. Al conectar se prueba con `GET /me`; la API solo
  dice si hay una conectada, nunca la devuelve.
- **De paso, sin parsear** (CPU del plan gratis): `/api/taskhero/tasks`, `lists`,
  `tasks/:id/complete`, `tasks/:id/uncomplete` y `tracker-points` reenvían a
  `https://api.taskhero.app/api/v1` y devuelven el cuerpo tal cual. Las lecturas
  usan la cabecera `Authorization` si llega (importar sin conectar) y si no, la
  clave guardada; los envíos, siempre la guardada. Cuerpos de 4 KB como mucho;
  corta a los 10 s.

| Qué                         | Límite                          |
| --------------------------- | ------------------------------- |
| Lecturas de TaskHero        | 60 páginas por cuenta cada hora |
| Envíos a TaskHero           | 300 por cuenta cada hora        |
| Intentos de conectar        | 10 por cuenta cada hora         |

## Viajes de la alianza

La votación de viajes (docs/plan-viajes.md, fase 4) necesita la migración
`0009_alliance_trips.sql`, y los capítulos de historia en grupo (fase 6), la
`0010_alliance_chapters.sql`. Como el despliegue desde GitHub **no aplica
migraciones**, hay que lanzarlas a mano:

```bash
npm run db:remote
```

Mientras falte alguna de las dos, las alianzas funcionan igual que antes
(todas en el Sistema Madre) y las rutas de viajes y capítulos responden
`503 not_ready`, así que da igual desplegar antes o después de migrar.

Los viajes siguen cerrados: las rutas `/api/alliance/trip*` y
`/api/alliance/chapter*` responden 404
mientras el Worker no tenga la variable `TRAVEL_ON` con el valor `"1"`. Para
abrirlos, además de `TRAVEL_ON` en `public/js/config.js`, se añade en
`wrangler.jsonc`:

```jsonc
"vars": { "TRAVEL_ON": "1" }
```

## Nave insignia de la alianza

La nave insignia (docs/plan-nave-insignia.md) necesita la migración
`0016_flagship.sql`, además de las de viajes, y se aplica igual, a mano:

```bash
npm run db:remote
```

Mientras falte, la foto de la alianza no trae la nave y las rutas
`/api/alliance/flagship/*` responden `503 not_ready`; da igual desplegar antes o
después de migrar. Está abierta desde diciembre de 2026: `FLAGSHIP_ON` vale `"1"`
en el bloque `vars` de `wrangler.jsonc` (junto a `TRAVEL_ON`, que también
necesita) y `true` en `public/js/config.js`. Para cerrarla, se ponen las dos a
`"0"` y `false`: las rutas vuelven a responder 404 y la foto deja de traer la
nave, pero sus datos se quedan en la base.

La migración `0019_flagship_repick.sql` deja que las naves encargadas antes de aplicarla
cambien de casco una vez, gratis. Se aplica igual, y también da igual hacerlo antes o
después de desplegar: sin ella solo falta esa sección.

## Notificaciones push de la alianza

Avisan en el móvil o en el ordenador, con la app cerrada, cuando alguien escribe
en el chat de la alianza o propone un viaje o un capítulo (detalle en
docs/plan-notificaciones.md). Necesitan la migración `0012_push.sql` y un par de
claves VAPID, que identifican al Worker ante los servicios de avisos de Google,
Apple y Mozilla. Una sola vez:

```bash
npm run db:remote
node scripts/vapid-keys.mjs              # imprime las dos claves; guarda la privada en tu gestor de contraseñas
npx wrangler secret put VAPID_PRIVATE_KEY
```

y en `wrangler.jsonc`, dentro del bloque `vars` que ya existe (un segundo
`vars` pisaría al primero y se perdería `TRAVEL_ON`):

```jsonc
"vars": { "TRAVEL_ON": "1", "VAPID_PUBLIC_KEY": "B…", "VAPID_SUBJECT": "mailto:tu-correo@ejemplo.com" }
```

`VAPID_SUBJECT` es un contacto que exigen los servicios de avisos por si el
envío les da problemas: un `mailto:` o una URL `https`. Como el repo es
público, va la URL de la web en lugar de un correo.

- **Mientras falte algo** (la migración, el secret o las variables), las rutas
  `/api/push/*` responden `503 not_ready`, la app no ofrece los avisos y el chat
  funciona igual. Da igual desplegar antes o después.
- **Cada dispositivo se activa por separado**, desde la tarjeta bajo el chat o
  Menú → Ajustes → Alianza. En iPhone solo funciona con la app añadida a la
  pantalla de inicio (iOS 16.4 o posterior). El APK de Android los recibe por
  Firebase (abajo).
- **El texto va cifrado de extremo a extremo** (RFC 8291): Google o Apple lo
  llevan, pero no lo pueden leer. Cada aviso cuesta una subpetición y unos
  milisegundos de CPU por dispositivo; con 5 miembros como mucho, lejos de los
  límites del plan gratis.
- **No cambies las claves** sin motivo: las suscripciones de todos dejan de
  valer. La app se vuelve a suscribir sola al abrirse si el permiso sigue
  concedido.
- En local, pon las tres variables en `.dev.vars`.

### En el APK de Android (Firebase)

El APK no tiene Web Push: recibe los avisos por Firebase Cloud Messaging
(docs/plan-notificaciones.md, fase 2). Necesita la migración `0017_push_fcm.sql`,
el secret con la clave de la cuenta de servicio de Firebase y un APK nuevo. Una
sola vez, tras crear el proyecto de Firebase (docs/apk-android.md):

```bash
npm run db:remote
npx wrangler secret put FCM_SERVICE_ACCOUNT < clave-cuenta-de-servicio.json
```

El secret es el JSON entero que descarga Firebase (Configuración del proyecto ›
Cuentas de servicio › Generar nueva clave privada). Después, `npm run apk` con
`android/app/google-services.json` en su sitio, e instalar el APK nuevo en cada
teléfono.

- **Mientras falte algo** (la migración o el secret), `/api/push/fcm` responde
  `503 not_ready` y el APK no ofrece los avisos. Los navegadores siguen igual.
  Da igual desplegar antes o después.
- **El texto no va cifrado de extremo a extremo:** Google lo ve. Ajustes lo
  dice en el APK.
- **Con el APK viejo** (sin el plugin), Ajustes dice que esa versión no los
  admite.

## Reparar la nave de un aliado

Reparar la nave de otro miembro de la alianza (docs/plan-impactos-tramos.md,
fase 5) necesita la migración `0013_alliance_repairs.sql`. Como el despliegue
desde GitHub **no aplica migraciones**, hay que lanzarla a mano:

```bash
npm run db:remote
```

Mientras falte, la foto de la alianza trae `repairs: []` y las rutas
`/api/alliance/repair*` responden `503 not_ready`: el botón Reparar avisa de
que aún no está preparado y devuelve el dinero. Da igual desplegar antes o
después de migrar.

## Límites conocidos

1. **El progreso es falsificable.** Cualquiera puede editar `localStorage` o
   importar una partida a mano. Además hay huecos en el cliente: `tapFree` paga
   2 ¢ por toque sin tope diario y `focusProgress` vuelve a pagar en cada
   repetición. Antes de hacer un ranking entre amigos hay que mover la economía
   al servidor.
2. **Cada dispositivo simula el tiempo por su cuenta.** `dailyTick()` aplica
   decay y nómina localmente; dos dispositivos pueden aplicar el mismo día dos
   veces. Al hidratar desde la nube el tick se ejecuta *después*, lo que reduce
   el problema pero no lo elimina.
3. **El reloj es el del dispositivo.** `todayStr()` usa hora local sin zona
   horaria, y de ahí salen precios de mercado, caducidad de misiones y rachas.
4. **Tailwind sigue por CDN**, que avisa en consola que no es para producción.
5. **El registro es abierto y sin captcha.** El límite por IP frena a un bot
   sencillo, pero no a uno que cambie de IP. Si aparecen cuentas basura, el
   siguiente paso es Turnstile (el captcha gratuito de Cloudflare) en
   `/api/auth/signup`.
