# Rutas conocidas: saltos más cortos

Viajar sale caro: ir a Canopo y volver son 8 días sin tablón, mercado ni astillero. Este plan acorta los saltos por las rutas que la alianza ya ha recorrido, para animar a viajar sin quitarle peso al primer viaje, que es el que cuenta la historia del camino.

Sigue a [plan-viajes.md](plan-viajes.md) (los saltos) y a [plan-navegacion.md](plan-navegacion.md) (fase 3: los navegantes acortan el salto).

## La regla

- **Una ruta** une el Sistema Madre con otro sistema: todo salto tiene el Sistema Madre en una punta. La ruta de Canopo es la de Madre → Canopo y la de Canopo → Madre.
- **La primera ida y la primera vuelta duran el salto entero**, como ahora, con todos sus fragmentos en la bitácora.
- **Cuando la alianza ya ha ido y ha vuelto, la ruta es conocida**, y a partir de ahí el salto dura un **10 %** en los dos sentidos.
- **Aquerón es especial:** por ruta conocida dura **24 h**, no un 10 % de sus 5 días.
- **Navegación sigue igual:** el recorte de los navegantes (2-5 % por nave, máximo 15 %) se aplica sobre lo que dura el salto, sea por ruta conocida o no. En Aquerón, también sobre las 24 h.
- **Por ruta conocida, la bitácora cuenta el viaje en dos entradas:** una al zarpar y otra al llegar, en vez de un fragmento cada 24 h. El relato entero sigue en la Crónica.

### Cuándo una ruta es conocida

- **Es de la alianza**, como la historia de cada sistema. El servidor la saca del historial de viajes de la alianza (`alliance_trips`): la ruta de un sistema es conocida si hay un viaje **terminado** (`status = 'done'`) del Sistema Madre a él y otro de él al Sistema Madre, **en cualquier orden**. Una alianza fundada en Canopo que vuelve al Sistema Madre y luego va a Canopo ya la conoce.
- Solo cuentan los viajes de la alianza (`kind = 'trip'`). No cuentan los capítulos, ni el salto por tu cuenta al entrar en una alianza (`joinAlliance`), que no pasa por el servidor.
- **Quien entra en una alianza** salta y viaja con las rutas que ella conoce, aunque no las haya hecho nunca. El relato completo de cada viaje sigue en la Crónica («El viaje», `features/chronicle.js`), que se escribe al llegar a cada sistema por primera vez.
- **Quien funda una alianza** se lleva las rutas que conocía su partida, igual que se lleva su historia y su final (fase 3). Así, quien vota que no y se queda en un sistema no pierde lo recorrido al fundar una alianza para volver.
- **Lo que ya se ha viajado cuenta:** el historial guarda los viajes desde que se abrieron. Una alianza que ya fue y volvió a un sistema tiene esa ruta conocida desde el primer día.
- La ruta se sabe **al zarpar**: lo que dura el salto queda fijado entonces (`arrives_at`), como con Navegación. No cambia nada entre la propuesta y la salida, porque durante una votación no se puede viajar.

### Cuánto dura

Por ruta conocida, `días × KNOWN_ROUTE` (0,1), salvo los sistemas con su propia duración (`knownDays`: Aquerón, 1 día). Después, el recorte de Navegación. Se redondea al minuto, como ahora (`jumpMs`).

| Ruta | Primera ida y primera vuelta | Ruta conocida | Con el tope de Navegación (15 %) |
|---|---|---|---|
| Umbral | 1 día | 2 h 24 min | 2 h 2 min |
| Betelgeuse | 2 días | 4 h 48 min | 4 h 5 min |
| Zeta Reticuli | 3 días | 7 h 12 min | 6 h 7 min |
| Canopo | 4 días | 9 h 36 min | 8 h 10 min |
| Aquerón | 5 días | 24 h | 20 h 24 min |

**Navegación:** el tope del 15 % se puso para que el recorte nunca llegara a un día entero y no se perdiera ningún fragmento (plan-navegacion.md, fase 3). Por ruta conocida no hay fragmentos diarios, así que eso no cambia nada. El porcentaje y el tope se quedan igual. En ruta conocida ahorra minutos y no horas, pero sigue contando lo mismo para todos.

### El rodeo

Quien entra en una alianza que está en otro sistema salta hasta ella por su cuenta, y si hace falta da el rodeo por el Sistema Madre (`jumpRoute` con `via`). Con las rutas de la alianza:

- **Si las dos rutas del rodeo son conocidas**, cada tramo dura lo suyo por ruta conocida y se suman: de Zeta Reticuli a Canopo, 7 h 12 min + 9 h 36 min = 16 h 48 min. Dos entradas en la bitácora, como cualquier salto por ruta conocida.
- **Si alguna no lo es**, el rodeo dura lo de ahora, con todos sus fragmentos. Es un caso raro, y mezclar un tramo corto con uno de fragmentos diarios descuadraría los fragmentos.
- El salto por tu cuenta no enseña ninguna ruta a la alianza, porque no pasa por el servidor.

## Los mensajes

Por ruta conocida, el contrato del salto lleva `known: true`, y la bitácora cambia:

**Al zarpar**, una entrada grande, como ahora:
- Título: «Salto a Canopo · ruta conocida».
- Relato: el resumen del viaje (`known.go` del destino; para volver, el del Sistema Madre). Sustituye a los fragmentos.
- Líneas: las de ahora (misión cancelada, rodeo, Navegación) y «Ruta conocida: llegada en 9 h 36 min. Durante el salto no hay tablón, mercado ni astillero.»

**Durante el salto**, nada más.

**Al llegar**, una entrada grande, como ahora:
- Título: «Llegada a Canopo».
- La cita del sistema, como siempre: es una línea y es la firma del sistema.
- Relato: una llegada corta (`known.arrive`) en vez del relato de llegada (`intro`), que ya se leyó la primera vez. En Aquerón, con un final, la de ese final (`after.sellar.known.arrive` o `after.abrir.known.arrive`).
- Líneas: las de ahora (quién desembarca).

La Crónica no cambia: apunta la llegada a cada sistema una sola vez y enseña siempre los fragmentos enteros.

### Textos

Una propuesta, para revisar. Cada uno resume los fragmentos del viaje o el relato de llegada, sin contar nada nuevo de la historia.

| Sistema | Al zarpar (`known.go`) | Al llegar (`known.arrive`) |
|---|---|---|
| Sistema Madre (la vuelta) | La nave salta de vuelta al Sistema Madre por una ruta que ya se sabe de memoria. Alguien pone en el puente la canción de los muelles antes de que nadie la pida. | Las balizas del Sistema Madre os reciben con su parpadeo de siempre. Los muelles, el astillero y el tablón siguen donde los dejasteis. |
| Umbral | La nave cruza el Paso por la ruta de siempre. Esta vez nadie se agarra a la consola cuando el espacio se dobla. | La Sima sigue girando en el centro de todo, con su anillo de luz ocupando media pantalla. En la estación Raíz ya os conocen, y lo primero que preguntan es si traéis biomasa. |
| Betelgeuse | Rumbo a Betelgeuse por la ruta conocida. El resplandor rojo vuelve a llenar la pantalla delantera, y alguien baja el brillo sin que nadie se lo pida. | Hollín asoma bajo sus nubes, con las torres encendidas y la lluvia de siempre. La estrella sigue ahí. Por ahora. |
| Zeta Reticuli | Salto a Zeta Reticuli por la ruta del Consorcio. La tripulación duerme el viaje entero y esta vez ninguna alarma la despierta antes de tiempo. O eso dice el registro. | Los dos soles pálidos y, entre ellos, las luces de las refinerías, como un faro en la niebla. Más allá, Brumal sigue girando entre sus tormentas. |
| Canopo | La nave salta hacia Canopo con las cartas de Tamesh ya cargadas. Siguen teniendo las mismas zonas en blanco, y la nota sigue pegada sobre el grifo de la cocina. | Tamesh brilla del color del pan tostado, sin una nube. Los pilotos de Canopo repiten sus normas de entrada, y la tripulación ya se las sabe de memoria. |
| Aquerón | La nave salta hacia Aquerón. El rumbo ya está guardado, pero el ordenador de a bordo vuelve a pedir confirmación tres veces. Nadie pregunta por qué. | Ninguna baliza saluda. El hueco sigue en el centro y el río gira despacio a su alrededor. Las luces del pasillo se quedan encendidas. |
| Aquerón, sellado | | El río sigue quieto y la radio, muda. En la orilla, delante de cada nave, sigue habiendo una moneda. |
| Aquerón, abierto | | La orilla sigue llena de luces y la radio no calla. Alguna voz vuelve a decir vuestro nombre. |

En el rodeo, el resumen al zarpar es el del destino; la línea del rodeo ya dice que pasa por el Sistema Madre.

## Experiencia de la tripulación

Hoy cada salto da al llegar al menos un día de experiencia (`missionCrewXp`, `core/crew.js`: `Math.max(1, Math.ceil(días))`). Con saltos de pocas horas, una alianza de uno podría ir y volver del Umbral varias veces al día solo para ganarla.

- **Por ruta conocida, los días se redondean:** `Math.round(días)`, sin mínimo. Un salto de menos de 12 h no da experiencia: el Umbral, Betelgeuse, Zeta Reticuli y Canopo conocidos no dan. Aquerón conocido (de 20 h 24 min a 24 h) da un día.
- Durante el salto se sigue contando por días enteros (`Math.floor`), como ahora.
- La primera ida y la primera vuelta no cambian.

## El tope del mercado

Desde el arreglo del mercado (docs/plan-urgentes.md), en cada sistema se compran como mucho `MARKET_BUY_DAY` (10) unidades de cada material al día. La partida solo recuerda lo comprado **en el último sistema** (`state.ship.market = {day, sys, bought}`): al comprar en otro, lo del anterior se olvida. Con saltos de días no importaba, porque ni el viaje más corto (ida y vuelta al Umbral con el tope de Navegación, unas 41 h) cabe en un día. Con rutas conocidas sí: compras 10 en el Sistema Madre, saltas al Umbral (2 h), compras una unidad y vuelves (2 h), y el Sistema Madre vuelve a dejarte comprar 10. El tope dejaría de funcionar.

- **Lo comprado hoy se guarda por sistema:** `state.ship.market = {day, bought: {madre: {bio: 10}, umbral: {ale: 1}}}`. Volver a un sistema el mismo día no devuelve lo que ya compraste allí. Al cambiar de día se empieza de cero, como ahora.
- **Partidas de antes:** `normMarket` convierte `{day, sys, bought}` en `{day, bought: {[sys]: bought}}`, así que lo comprado hoy se conserva.
- `buyLeft` y `buyMat` (`core/shipyard.js`) leen y escriben el apartado del sistema en el que estás. La tarjeta del mercado no cambia.

## Interfaz

En la vista de alianza (`ui/alliance-view.js`):

- **Tarjetas de destino:** «salto de 4 días» o, si la ruta es conocida, «ruta conocida · 9 h 36 min». También en la tarjeta de Aquerón (`signalCard`) y en la del Sistema Madre, desde cualquier otro sistema.
- **Texto del panel «Viajar»:** una frase más: «La primera ida y la primera vuelta de cada ruta duran el salto entero; después, la ruta es conocida y el salto dura una décima parte.»
- **Propuesta abierta:** «salto de 4 días» o «ruta conocida · 9 h 36 min».
- **Línea de Navegación** de la propuesta y del salto en curso: lo que se ahorra sobre lo que dura el salto por ruta conocida (`navSaved`, `jumpSaved`).
- **Salto en curso:** «Llegada el jueves 17» lleva la hora cuando el salto es por ruta conocida: «Llegada hoy a las 18:40».
- **Aviso al entrar en una alianza** (`routeText`): «Salto al Umbral por ruta conocida: 2 h 24 min.» En el rodeo, con los dos tramos: «… y, por rutas conocidas, dura 16 h 48 min (7 h 12 min hasta el Sistema Madre y 9 h 36 min más hasta Canopo).»

En la nave (`ui/ship-view.js`), lo que queda del salto ya sale de `endsAt` (`missionLeftTxt`): no cambia.

**Novedad** en la bitácora (`UPDATES`, `kind: 'travel'`), «Novedad: rutas conocidas»:
- La primera ida y la primera vuelta de cada ruta duran el salto entero. Cuando la alianza ya ha ido y ha vuelto, la ruta es conocida y el salto dura una décima parte: el Umbral, 2 h 24 min; Canopo, 9 h 36 min. (Sin nombrar Aquerón: las novedades no lo destripan, lo comprueba un test.)
- Por ruta conocida, la bitácora cuenta el viaje en dos entradas, al zarpar y al llegar. El relato entero sigue en la Crónica.
- Navegación sigue acortando el salto con su porcentaje.
- Si tu alianza ya había ido y vuelto a un sistema, esa ruta ya es conocida.
- Los saltos de menos de 12 h no dan experiencia a la tripulación.
- El tope de compra del mercado cuenta lo comprado hoy en cada sistema, aunque te vayas y vuelvas el mismo día.
- (Fase 3) Si fundas una alianza, te llevas las rutas que conocías.

## Datos

**Cliente:**
- `config.js`: `KNOWN_ROUTE = 0.1`.
- Ficha de cada sistema (`systems/<id>.js` y la del Sistema Madre en `systems.js`): `known: {go, arrive}` con los textos. Aquerón, además, `knownDays: 1` y `known.arrive` en cada final de `after`. `makeSystem` los copia.
- Contrato de salto: `known: true` si va por ruta conocida. `days` sigue siendo lo que dura la ruta entera (lo usan los textos y la Crónica). `normState` lo conserva como booleano. Los saltos que ya estén en marcha no lo llevan y siguen como hasta ahora.
- `state.ship.routes` (fase 3): las rutas que conoce tu alianza, `['umbral', 'canopo']`. Se copia de la foto de la alianza, como `story`. `normState` deja solo sistemas que existen y no son el Sistema Madre.

**Servidor**, migración `0015_known_routes.sql` (solo añade):
- `alliance_trips.known INTEGER`: 1 si el salto fue por ruta conocida.
- `alliances.routes TEXT`: las rutas que trajo quien la fundó, `["umbral"]` (fase 3). NULL: ninguna.

**Constantes duplicadas**, con un test que comprueba que coinciden (como `SYSTEM_DAYS` y `NAV_JUMP`): `KNOWN_ROUTE` y `KNOWN_DAYS = {aqueron: 1}` en `src/alliance.js`, frente a `KNOWN_ROUTE` y los `knownDays` de las fichas.

## Cambios en el código

### Servidor (`src/alliance.js`)

1. **`knownReady(env)`**, como `perReady`: sin la migración 0015, los saltos duran lo de ahora y la foto no lleva rutas. Da igual desplegar antes o después de migrar.
2. **Funciones puras** (exportadas, para los tests):
   - `routeOf(from, to)`: el sistema de la ruta, el que no es el Sistema Madre.
   - `knownDays(id)`: `KNOWN_DAYS[id] ?? SYSTEM_DAYS[id] * KNOWN_ROUTE`.
   - `knownRoutes(trips, seeded = [])`: de una lista de viajes terminados `[{from, to}]`, los sistemas con ida y vuelta, más los de `seeded`, sin repetir.
3. **`sail()`**: lee los viajes terminados de la alianza, mira si `routeOf(trip.from, trip.to)` es conocida y fija `arrives_at = salida + jumpMs(knownDays(ruta), cut)` en vez de `jumpMs(jumpDays(…), cut)`. Guarda `known = 1`.
4. **La foto** (`tripQueries`, `overview`):
   - `alliance.routes`: `knownRoutes` con los viajes terminados de la alianza (y, en la fase 3, `alliances.routes`).
   - `alliance.jump.known`: `true` si el último salto fue por ruta conocida.
5. **Fase 3, `create()`**: guarda en `alliances.routes` las que manda la partida (`body.routes`), solo sistemas que existen, sin el Sistema Madre ni repetidos. Es la misma confianza que con `story`.

### Cliente

1. **`systems.js`**: `knownDays(sys)` y `jumpRoute(from, to, routes = [])`, que devuelve también `known` (en el rodeo, solo si los dos tramos lo son) y lo que dura sin Navegación (`ms`, y `legMs` en el rodeo). `routeText` y la duración en texto («2 h 24 min», «24 h»), `durTxt`, salen de ahí.
2. **`core/travel.js`**:
   - `startJump(to, now, {invite, ends, known, routes})`: con la hora del servidor (`ends`), `known` viene de la foto (`jump.known`); por tu cuenta, de `jumpRoute` con las rutas de la alianza. La llegada, `now + ms` menos lo que recorta tu navegante; ya no se suman días con `setDate`.
   - `tellJump`: por ruta conocida, solo la entrada al zarpar (`told` pasa a 1 y no hay más); sin `known`, como ahora.
   - `arrive()`: por ruta conocida, la llegada corta. La Crónica, igual.
   - `followJump(j)` pasa `known: !!j.known`; `joinAlliance(a)` pasa `routes: a.routes`.
   - `navSaved` y `jumpSaved` trabajan con lo que dura el salto (ms), no con días.
3. **`core/crew.js`**, `missionCrewXp`: al llegar de un salto por ruta conocida, `Math.round(días)` en vez de `Math.max(1, Math.ceil(días))`.
4. **`ui/alliance-view.js`**: los textos de «Interfaz».
5. **`core/shipyard.js` y `store.js`**: lo comprado hoy, por sistema (ver «El tope del mercado»).
6. **Fase 3**: `follow()` en `core/chapters.js` copia `a.routes` a `state.ship.routes`, como `story`; al fundar, la partida manda `routes` con `story` y `endings`; `normState` en `store.js`.
7. **Docs**: una nota al principio de plan-viajes.md y de plan-navegacion.md que remita a este plan, como las de «Ya no hay misiones urgentes».

## Pruebas

**`test/trips.test.js`** (servidor):
- `knownRoutes`: ida y vuelta en cualquier orden; solo la ida o solo la vuelta no basta; solo cuentan los viajes terminados; los capítulos no cuentan; con `seeded`, la unión sin repetir.
- Una alianza que ya fue y volvió al Umbral zarpa por ruta conocida: llega a las 2 h 24 min, y la foto trae `jump.known` y `routes: ['umbral']`.
- La primera ida y la primera vuelta duran lo de siempre.
- Aquerón conocido: 24 h; con navegantes, 24 h menos su recorte.
- Navegación y ruta conocida a la vez: 9 h 36 min × (1 − recorte), redondeado al minuto.
- Sin la migración 0015, los saltos duran lo de ahora y la foto no lleva rutas.
- `KNOWN_ROUTE` y `KNOWN_DAYS` coinciden con los del juego.
- Fase 3: al fundar, la alianza conoce las rutas que mandó la partida, sin las que no existen ni el Sistema Madre.

**`test/jump.test.js`** (cliente):
- Por ruta conocida, dos entradas en la bitácora: al zarpar, con el resumen y «llegada en 9 h 36 min», y al llegar, con la cita y la llegada corta. Ningún fragmento diario, aunque la app esté cerrada todo el salto.
- La vuelta al Sistema Madre por ruta conocida usa los textos del Sistema Madre.
- Aquerón con un final: la llegada corta de ese final.
- `followJump` toma `known` y la llegada del servidor, y no recorta otra vez.
- `joinAlliance`: con la ruta conocida por la alianza, salto corto; sin ella, como ahora. El rodeo, corto solo si las dos rutas son conocidas.
- Un salto en marcha sin `known` (de antes del cambio) cuenta sus fragmentos como ahora; `normState` conserva `known`.
- Experiencia: un salto conocido de 9 h 36 min no da; Aquerón conocido da un día; la primera ida, como ahora.

**`test/market.test.js`**:
- Compras 10 en el Sistema Madre, compras una en el Umbral y vuelves el mismo día: en el Sistema Madre no quedan compras de ese material; en el Umbral te quedan 9.
- Al día siguiente, 10 en cada sistema.
- Una partida con el formato de antes (`{day, sys, bought}`) conserva lo comprado hoy en ese sistema.

**`test/systems.test.js`**: todos los sistemas, también el Sistema Madre, tienen `known.go` y `known.arrive`, y Aquerón tiene `known.arrive` en cada final.

## Despliegue

Aplicar la migración `0015_known_routes.sql` (`npm run db:remote`). Gracias a `knownReady`, da igual hacerlo antes o después de desplegar: sin ella todo sigue como ahora. El Worker y el cliente salen en el mismo despliegue (`npm run deploy`).

## Riesgos

- **Más llegadas, más transmisiones:** cada llegada trae una oferta al momento al tablón. Ir y volver para renovar el tablón cuesta horas y cancela la misión en curso, y barrer el tablón ya cuesta 15 ¢. Se acepta.
- **Comprar en un sistema y vender en otro** sale más a cuenta con saltos cortos. Ya tiene tope de compra por sistema y día; con lo comprado guardado por sistema, el tope sigue funcionando aunque se vaya y vuelva en el mismo día.
- **`routes` al fundar** la manda el cliente, con la misma confianza que la historia.

## Fases

1. **Textos.** `known.go` y `known.arrive` en cada ficha y en los finales de Aquerón, con su test. Solo contenido: no cambia nada en el juego. Hecha.
2. **Rutas conocidas.** Migración, servidor, cliente, experiencia, tope del mercado por sistema, interfaz, novedad y tests. Hecha. Además, las invitaciones traen las rutas de su alianza (`invites[].routes`), para que el aviso de «Unirme y zarpar» diga lo que durará el salto.
3. **Fundar con tus rutas.** `state.ship.routes`, `alliances.routes` y `create()`. Hecha. La partida copia las rutas de cada foto y las guarda; una foto sin rutas (servidor sin la migración 0015) no borra las que tenías. Sin la migración, fundar con rutas funciona y no las guarda.

## Decidido

- La primera ida y la primera vuelta duran el salto entero. Después, la ruta es conocida y dura un 10 %.
- Las rutas conocidas son de la alianza y salen de su historial de viajes. Quien entra en una alianza viaja con las suyas; quien funda una se lleva las de su partida.
- Aquerón por ruta conocida: 24 h de base, y Navegación las recorta como cualquier salto.
- Navegación no cambia: el mismo porcentaje y el mismo tope sobre lo que dure el salto.
- Por ruta conocida, dos entradas en la bitácora (al zarpar y al llegar) en vez de los fragmentos diarios.
- La experiencia de la tripulación en saltos por ruta conocida va por días redondeados: menos de 12 h no da.
- Comprar en un sistema y vender en otro: se mantiene el tope de compra por sistema y día (docs/plan-urgentes.md), guardando lo comprado en cada sistema para que ir y volver el mismo día no lo reinicie.
