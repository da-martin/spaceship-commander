# Misiones: rutas por etapas y habilidades de la tripulación

> **Ya no hay misiones urgentes ni bonificación de rapidez** (docs/plan-sin-urgentes.md). Lo que este plan dice sobre ellas queda como historia.

Sigue a [plan-misiones.md](plan-misiones.md), que ya está hecho: misiones sin plazo con distancia fija (fase A), amenaza y escudo (fase B) y rasgos (fase C). Este plan añade dos capas:

- **Fase D · Rutas por etapas** (idea 4): la misión se divide en tramos. Al acabar cada uno eliges por dónde seguir, y a veces hay un evento con una decisión.
- **Fase E · Habilidades de la tripulación** (idea 5): cada rol a bordo tiene una habilidad que se usa durante la misión y luego tarda en recargarse.

Se puede publicar cada fase por separado, y la D en dos partes (D1 sin eventos, D2 con eventos). La E no depende de la D.

## Reglas de fondo

Las mismas que en las fases A, B y C, más dos:

- **Ninguna decisión pide hacer más al día.** Las rutas cambian la distancia y la recompensa, pero la misión sigue sin plazo. Las habilidades se recargan con el tiempo, no con el esfuerzo.
- **Nada se bloquea esperando una decisión.** Mientras no elijas, lo que haces sigue sumando a la misión.

Las misiones que ya estén en marcha siguen como hasta ahora: sin `route`, no hay tramos, y sin habilidades guardadas, no hay enfriamientos.

## Fase D · Rutas por etapas

### Tramos

| Tamaño | Tramos | Decisiones | Tramo base |
|---|---|---|---|
| Corta (20) | 2 | 1 | 10 puntos |
| Media (40) | 4 | 3 | 10 puntos |
| Larga (60) | 6 | 5 | 10 puntos |

- Todos los tramos miden `LEG_PTS` = 10 puntos: hay un tramo por cada 10 de la cuota, como mínimo 2 (`legCount`). Una oferta de antes del cambio (15 o 30) reparte su cuota en tramos que suman justo la cuota (7,5 · 7,5).
- Con más de 4 tramos, la tira solo enseña número y puntos de cada uno, y una línea debajo dice el tramo en curso.

- El primer tramo siempre es directo. Al terminar cada tramo menos el último, llegas a un **punto de ruta** y eliges el siguiente entre **3 cartas** sorteadas.
- La distancia total (`quota`) es la suma de los tramos. Si eliges un tramo más largo, la misión crece. Lo que acorta no encoge el tramo: **suma esos puntos a tu avance** al elegirlo (`gain` en el tramo). Para acabar la misión es lo mismo, pero así lo bueno siempre se ve como «+ avance» y lo malo como «más por hacer». Restar avance por alargar no se hace: al elegir estás justo al principio del tramo y te devolvería al anterior, y perder trabajo hecho se siente como un castigo.
- La bonificación de rapidez sigue contando desde la aceptación con los mismos días. Una maniobra arriesgada ayuda a conseguirla, y un yacimiento o una parada técnica la ponen más difícil: es parte de la decisión.
- Los capítulos de historia no tienen ruta. Son un solo tramo, como ahora. Desde diciembre de 2026 pueden traer sus propias señales, con el formato de estos eventos, en puntos fijos de la barra (docs/plan-viajes.md, «Capítulos jugables»).

### Tipos de tramo

| Tramo | Distancia | Efecto |
|---|---|---|
| Directo | ×1 | Ninguno |
| Maniobra arriesgada | ×1, y +20 % del tramo al avance (+2) | El próximo impacto será fuerte |
| Yacimiento | ×1,4 (+4) | Al completarlo, +1 material a la recompensa |
| Parada técnica | ×1,2 (+2) | Al completarla, repara un 5 % el módulo más dañado y recarga el escudo |
| Travesía de instrucción | ×1,2 (+2) | Al completarla, +5 XP a cada tripulante que trabaja (`LEG_XP`). No se ofrece si no hay tripulación activa |
| Paso de escombros | ×1, y +20 % del tramo al avance (+2) | Al completarlo, un módulo construido pierde un 10 % (`LEG_WEAR`; lo reduce Ingeniería) |

**Rebaja tras jugarlas (dic. 2026):** las cartas eran ×0,7 / ×1,3, el Yacimiento daba 2 materiales y la Parada técnica reparaba un 10 %. Con tramos de 10 puntos y más puntos de ruta pesaban demasiado; se bajaron a ±2 puntos, 1 material y 5 %. Las dos cartas nuevas (dic. 2026) siguen esa misma escala: +5 XP por tripulante y un 10 % de daño a cambio de +2 de avance. Después, el Yacimiento sube a ×1,4 (+4): con la pasiva de Navegación, un tramo de 10 mide 13, 12 o 11 según el nivel (14 sin navegante).

- Las 3 cartas no se repiten. Directo sale siempre, para que nunca falte una opción neutra. Salen de los 6 tipos, así que hay 10 manos posibles (C(5, 2)); la Travesía de instrucción se queda fuera del sorteo si no hay tripulación activa.
- Cada carta dice cuánto mide el tramo en puntos de esfuerzo, lo que da o cuesta respecto a Directo y en cuánto queda la misión (p. ej. «Tramo de 13 puntos · 3 más por hacer · misión de 33» o «Tramo de 10 puntos · +3 de avance · misión de 30»), y aparte lo que hace al completarse. Una línea recuerda que 1 punto = 1 tarea normal. Sin amenaza, la Maniobra arriesgada y la Parada técnica no hablan de impactos ni de escudo.
- Una carta se confirma con un segundo toque, para no elegir rumbo por error: la carta conserva sus datos y añade «Toca otra vez para confirmar». Solo una opción espera confirmación a la vez: tocar otra devuelve la anterior a su estado normal. Mientras hay cartas, la línea de puntos de esfuerzo de debajo de la misión no se repite. En la tira de tramos, el que se está eligiendo sale como «Por elegir» (sus puntos están en las cartas) y los que aún no han llegado, como «Por decidir».
- La distancia de cada tramo se redondea a medio punto (mínimo 1).
- **Si no eliges**, lo hecho sigue sumando al tramo siguiente. Cuando lo eliges, sus efectos se aplican desde ese momento, y lo que ya hiciste cuenta. Si el tramo siguiente se termina sin haber elegido, cuenta como Directo.
- Mientras hay cartas por elegir, el chip de la cabecera parpadea «Tramo», en cian, como la «Señal» de un evento (`pendingLeg`; ui/mode.js, `paintSignalAlert`). La señal pendiente tiene prioridad, al elegir se apaga, y se sigue ocultando en la pestaña Nave, que es donde están las cartas.
- Los efectos de un tramo se dan una sola vez: si deshaces algo y la misión vuelve a un tramo anterior, no se pierden ni se repiten.

### Eventos (D2, hecha)

**Cambio respecto al esbozo:** no hay carta «Señal desconocida». Los eventos llegan al azar, para que sean algo especial.

- Al llegar a un punto de ruta hay un 8 % (`EVENT_P`; antes 10 %) de que llegue un evento, además de las cartas: en una misión corta (1 punto de ruta) 8 %, en una media (3) ≈22 % y en una larga (5) ≈34 %. Dos eventos en la misma misión: ≈2 % en una media y ≈5 % en una larga.
- **Rebaja (dic. 2026):** los efectos bajaron alrededor de un tercio: atajos de −1 a −3 puntos, rodeos de +1 a +2, materiales ±1, ¢ de −20 a +30, reparación y daño del 5 al 15 %. La XP de la tripulación no cambió. Si un avance cruza dos puntos, solo se sortea en el último.
- No se repite un evento en la misma misión. `needs: 'threat'`: solo con amenaza.
- Sale en el panel de la misión, aparte de las cartas. No dice qué hace cada opción: las de rol sin nadie a bordo trabajando salen apagadas, y las de suerte enseñan su probabilidad. Se confirma con un segundo toque.
- **Si el tramo termina sin respuesta, la señal se pierde** sin efecto, con una línea en la bitácora.
- Suerte: probabilidad base + 10 puntos por nivel del mejor del rol indicado (`EVENT_ROLE_BONUS`), hasta el 95 % (`EVENT_P_MAX`).
- `dist` positivo alarga el tramo en curso (`adj` en el tramo, que se mantiene si luego eliges carta) y la cuota. `dist` negativo (un atajo) suma esos puntos al avance, nunca más que el largo del tramo menos 1. Si un atajo deja la misión cumplida, se cobra.
- La novedad de la bitácora dice lo mínimo, para no estropear la sorpresa.

Catálogo en `public/js/route-events.js`: 15 eventos (Baliza de socorro, Anomalía gravitatoria, Contrabandistas, Avería en el reactor, Pecio a la deriva, Lluvia de micrometeoritos, Corriente de plasma, Patrulla aduanera, Colonos sin suministros, Estación abandonada, Emboscada, Mercader ambulante y tres de misterio: Transmisión sin origen, Lo que os acompaña y Siete minutos), y dos más que solo salen tras cada final de Aquerón (ver `docs/plan-aqueron.md`). Los 8 roles salen al menos una vez.

| Efecto | Qué hace |
|---|---|
| `dist` | + alarga el tramo en curso · − suma ese avance |
| `mats` | ± materiales a la recompensa |
| `mc` | ± ¢ a la recompensa (nunca baja de 0) |
| `repair` / `damage` | + estado al módulo más dañado / − a un módulo (con `wear()`) |
| `shield` | El escudo vuelve a estar listo |
| `heavy` | El próximo impacto será fuerte (`true`) o normal (`false`) |
| `crewXp` | Experiencia para la tripulación que trabaja |

### Datos

El contrato guarda `route`:

```js
route: {
  legs: [{kind:'direct', len:10, done:true}, {kind:'mine', len:13, done:false}, …],
  at: 1,                  // tramo en curso
  pick: ['direct','short','station'] | null,   // cartas del punto de ruta pendiente
  event: {id, at} | null,                      // evento pendiente y su tramo (D2)
  seen: ['beacon', …]                          // eventos ya salidos en la misión (D2)
}
```

`quota` sigue siendo el total, para no tocar la barra, el panel ni el cobro.

### Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `LEG_PTS = 10` (tramos de 10 puntos), `LEG_KINDS` (nombre, ×distancia, efecto, peso), `LEG_XP = 5` y `LEG_WEAR = 10`. |
| `core/route.js` (nuevo) | `newRoute(c)`, `legEnd(r, i)`, `checkLegs(c)` (marca tramos hechos, aplica sus efectos y prepara las cartas), `pickLeg(i)` y, en D2, `resolveEvent(opt)`. |
| `core/missions.js` | `contractFrom()` crea la ruta. `missionNight()` aplica el «próximo impacto fuerte» de la maniobra arriesgada. |
| `core/ship.js` | `addEffort()` llama a `checkLegs()` después de sumar. La parte de «misión completada» pasa a `finishIfDone()`, que también se usa al elegir un tramo más corto. |
| `store.js` | Normaliza `route`: tramos válidos y `quota` igual a su suma. |
| `ui/ship-view.js` | Tira de tramos en el panel de misión (hechos, actual y por venir) y la tarjeta del punto de ruta con las 3 cartas. |
| `ui/actions.js` | `chooseLeg()` y, en D2, `chooseEvent()`. |
| `ui/mode.js` | `paintSignalAlert()`: el chip «Tramo» cuando `pendingLeg()` tiene cartas esperando (en cian; la señal pendiente manda). |
| `public/js/route-events.js` (D2) | Catálogo de eventos, solo datos, como `missions.js`. |

## Fase E · Habilidades de la tripulación

Hoy la tripulación da bonos fijos (`perk()`): se contrata, cobra y ya. Con las habilidades, en misión hay algo que decidir con ella: cuándo gastar cada una.

### Cuándo hay habilidades

- Solo en las **misiones sin plazo** (`c.size`, sin `endsAt`), en curso. Ni en las urgentes, ni en el salto, ni atracado.
- Los **capítulos en grupo** también las tienen todas. Doble turno y Rumbo alternativo cambian tu avance, que es lo que envías al servidor, como ya hacen los Motores y los rasgos. Ninguna toca la cuota, que es de toda la alianza.
- Cada **rol** con alguien a bordo trabajando (`working()`: con contrato y el sueldo al día) tiene su habilidad. Si hay dos del mismo rol, la usa el de más nivel (con el mismo nivel, el que más XP tenga).
- Quien no cobra o está sin contrato aparece en el bloque, apagado: «Lina Okafor no cobra: sin habilidad».

### Recarga

- **Enfriamiento**: en horas reales desde que se usa. El nivel de quien la usa lo acorta: Aprendiz 72 h, Veterano 60 h, Oficial 48 h, Élite 36 h. Desde [plan-impactos-tramos.md](plan-impactos-tramos.md) se recarga con tu avance en la misión: 30, 25, 20 y 15 puntos. Se guarda por rol, así que despedir a alguien y contratar a otro del mismo rol no la recarga.
- **1 por misión**: se gasta hasta la misión siguiente.
- Todo se guarda en el contrato: al terminar la misión, todo vuelve a estar listo para la siguiente.
- Usar una habilidad no da XP: la experiencia de la tripulación solo llega por los días de misión y VR Training.

### Habilidades

| Rol | Habilidad | Efecto | Recarga | Se puede usar si… |
|---|---|---|---|---|
| Ingeniería | Reparación de emergencia | +15 % de estado al módulo construido más dañado | Enfriamiento | Hay algún módulo por debajo del 100 % |
| Mantenimiento | Puenteo del escudo | Una carga extra del escudo que bloquea la mitad del próximo impacto, sin tocar la recarga normal | 1 por misión | La misión tiene escudo y está recargando |
| Pilotaje | Maniobra evasiva | El próximo impacto, que es fuerte, pasa a normal | Enfriamiento | El próximo impacto es fuerte |
| Navegación | Recalcular rumbo (antes Rumbo alternativo, ver docs/plan-navegacion.md) | Cambia el tipo del tramo en curso por cualquier otro | Enfriamiento | La misión tiene tramos, no hay cartas por elegir y el tramo no es una Maniobra arriesgada |
| Intendencia | Doble turno | Lo próximo que completes cuenta ×2 para la misión | Enfriamiento | No hay otro Doble turno esperando |
| Instrucción | Moral alta | Un rasgo adverso deja de contar durante 24 h | Enfriamiento | La misión tiene algún rasgo adverso |
| Prospección | Sondeo | +1 material a la recompensa | 1 por misión | Siempre |
| Comercio | Anticipo (antes Buen contrato, ver docs/plan-anticipo.md) | Cobras ya el 30 % de los ¢; al cobrar se descuenta con un 20 % más | 1 por misión | Siempre |

Cuando no se cumple la condición, el botón sale apagado con el motivo («Todos los módulos al 100 %», «El escudo ya está listo», «El próximo impacto ya es normal»…), y la habilidad no se gasta.

**Cambio respecto al esbozo:** Rumbo alternativo iba a sacar 2 cartas nuevas en un punto de ruta. Con 4 tipos de tramo y 3 cartas, de las que una siempre es Directo, solo queda una carta por enseñar. Por eso pasa a sumar avance, con ruta o sin ella, y la fase E deja de depender de la D.

**Cambio después de publicarla:** Rumbo alternativo quitaba el 10 % de lo que quedaba (mínimo 0,5) acortando la cuota, y por eso no valía en los capítulos en grupo. Ahora suma 3 puntos fijos a tu avance: se entiende mejor, vale lo mismo en cualquier momento de la misión y funciona en grupo.

**Cambio en diciembre de 2026:** Rumbo alternativo se sustituye por **Recalcular rumbo**, y la pasiva de Navegación deja de sumar ¢ (docs/plan-navegacion.md). El detalle de Rumbo alternativo de abajo queda como historia.

### Detalle de cada efecto

- **Reparación de emergencia** y la Parada técnica reparan igual: el módulo construido con menos estado, sin pasar de 100. Se saca `repairWorst(n)` a `core/ship.js` y lo usan las dos.
- **Puenteo del escudo** (antes Refuerzo del escudo): `c.shield.extra = true`. Bloquea la mitad del próximo impacto no bloqueado por el escudo normal (9 → 5, 18 → 9), sin tocar `wait` ni `armed`; cuenta como impacto recibido. Si el escudo normal está armado, bloquea primero él entero y la carga extra queda para el siguiente. Solo se puede usar si el escudo está recargando (`wait > 0`).
- **Maniobra evasiva**: `c.heavy = false`. Anula también el impacto fuerte de una Maniobra arriesgada. Esa noche el siguiente impacto se sortea como siempre (con Artillería pesada, la mitad de las veces fuerte).
- **Rumbo alternativo**: `c.progress += 3` (`ALT_ROUTE_PTS`). Ni la cuota ni la recompensa cambian.
  - Después, `checkLegs()` (los tramos que se completen dan lo suyo) y `finishIfDone()`: si con eso se llega a la cuota, la misión termina.
  - No cuenta como avance del día (`daily`): no evita el retroceso del Regenerativo ni gasta la Ventana de lanzamiento.
  - En un capítulo en grupo los 3 puntos se envían con el resto de tu avance (`pointsToSend`).
- **Doble turno**: `c.boost = true`. `addEffort()` lo gasta en lo próximo que sume a la misión: multiplica `cef` por 2, guarda `g.boost = true` y pone `c.boost = false`. Si se deshace eso, `onUndo()` devuelve `c.boost = true`. Cuenta lo que llega del repaso de ayer. Se suma a la Ventana de lanzamiento (×2 × ×2) y a los Motores. El panel avisa de que lo próximo cuenta doble, también si es Micro: elegir cuándo usarlo es parte del juego.
- **Moral alta**: `c.suppress = {trait, until}`, con `until` = ahora + 24 h. Si hay dos rasgos adversos, se elige cuál con dos botones. Un helper nuevo, `traitOn(c, k, at)` en `core/missions.js`, sustituye a `hasTrait` en los rasgos adversos:
  - `armored`: en `traitMult()`, con `at` = cuándo se hizo (ahora, o el inicio del día si llega del repaso de ayer, como en `finishIfDone`).
  - `regen`, `looters` y `artillery`: en `missionNight(day)` y en `heavyP()`, con `at` = la medianoche que cierra `day`. Así da lo mismo que la noche se procese a la mañana siguiente o días después.
  - `storm`: en `stormLoss(h, day)`, con `at` = cuándo se marca la caída.
  - El chip del rasgo anulado sale tachado: «anulado hasta el jue 14:00».
- **Sondeo**: +1 material al azar (`pick(MATS)`) en `c.reward.mats`.
- **Anticipo** (sustituye a Buen contrato, que hacía `c.reward.mc = round(c.reward.mc × 1,1)`): ver docs/plan-anticipo.md.

Cada uso escribe una línea en la bitácora (`kind: 'mission'`, `tone: 'info'`): «Ana Ruiz usa Reparación de emergencia: Motores +15 %». También sale un toast.

### Datos

Campos nuevos en el contrato, solo en las misiones sin plazo ya aceptadas:

```js
cd: {engineer: 1764432000000, …},   // rol → cuándo vuelve a estar lista (ms)
used: ['medic', 'trader'],          // las de 1 por misión ya gastadas
boost: true,                        // Doble turno esperando
suppress: {trait: 'armored', until: 1764432000000}
```

`store.js` (`sized()`) los normaliza:
- `cd`: solo roles de `ABILITIES`, con número finito, y nunca más allá de ahora + 72 h.
- `used`: solo roles de `ABILITIES` que sean de 1 por misión, sin repetir.
- `boost`: booleano.
- `suppress`: solo con un rasgo adverso que tenga la misión y un `until` finito; si no, fuera.

Las misiones que ya estén en marcha no traen nada: todo listo.

### Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `ABILITIES`: rol → `{name, desc, once}`. `ABILITY_CD = [72, 60, 48, 36]` (horas por nivel), `EMERGENCY_REPAIR = 15`, `ALT_ROUTE_PTS = 3`, `MORALE_H = 24`, `GOOD_DEAL = 0.1`. |
| `core/abilities.js` (nuevo) | `abilitiesFor(c, now)`: por cada rol con alguien a bordo, `{role, m, state, why, readyAt}`, donde `state` es `'ready'`, `'cooldown'`, `'used'`, `'blocked'` (no hace falta ahora, con `why`) o `'off'` (nadie trabajando). `useAbility(role, opt)`: comprueba, aplica el efecto, pone el enfriamiento o lo marca usado y escribe en la bitácora. Devuelve `{ok, text}` o `null`. Un efecto por rol, en una tabla. |
| `core/ship.js` | `repairWorst(n)`. `addEffort()` gasta `boost`; `onUndo()` lo devuelve. |
| `core/route.js` | La Parada técnica usa `repairWorst()`. |
| `core/missions.js` | `traitOn()`. `traitMult()`, `missionNight()`, `heavyP()` y `stormLoss()` lo usan. |
| `store.js` | Normaliza `cd`, `used`, `boost` y `suppress`. |
| `ui/ship-view.js` | Bloque «Tripulación en misión» en el panel, después de la amenaza: una tarjeta por rol con código, habilidad, quién la usa y su nivel, efecto, estado («Lista», «Recargando · lista el jue 14:00», «Usada en esta misión» o el motivo) y botón «Usar». Moral alta con dos rasgos: un botón por rasgo. La línea de Doble turno esperando bajo la barra. El chip tachado de Moral alta en `traitList()`. |
| `ui/actions.js` | `useAbility(role, opt)`: segundo toque para confirmar en 3 s, como «Abandonar misión» (se saca `wireConfirm()` de `wireAbandon()`). Si es Rumbo alternativo, después `finishIfDone()`. Después `save()`, `render()` y el toast. |
| `ui/crew-view.js` | En la tarjeta de cada tripulante y de cada candidato, una línea «En misión: Reparación de emergencia · recarga 60 h», para que se sepa antes de contratar. |
| Bitácora | Novedad del juego explicando las habilidades. |

### Pruebas (`test/abilities.test.js`)

- Solo salen los roles a bordo. Quien no cobra o no tiene contrato sale como `'off'`. Con dos del mismo rol cuenta el de más nivel, y con el mismo nivel, el de más XP.
- No hay habilidades en las misiones urgentes, en el salto ni atracado. En un capítulo en grupo, Rumbo alternativo suma a tu avance y no termina el capítulo (lo termina el servidor).
- Enfriamiento según el nivel: 72, 60, 48 y 36 h. Las de 1 por misión se gastan y vuelven en la misión siguiente. Despedir y volver a contratar el rol no recarga.
- Cada efecto:
  - Reparación de emergencia, en el módulo más dañado y sin pasar de 100.
  - Puenteo del escudo, solo si está recargando: carga extra que bloquea la mitad del próximo impacto.
  - Maniobra evasiva, solo con impacto fuerte.
  - Rumbo alternativo: +3 de avance sin tocar cuota ni recompensa; completa tramos y puede terminar la misión; no evita el Regenerativo.
  - Sondeo, en la recompensa. Anticipo: ver docs/plan-anticipo.md.
- Una habilidad que no hace falta (`'blocked'`) no se gasta.
- Doble turno: cuenta ×2 una sola vez; deshacer lo devuelve; con la Ventana de lanzamiento, ×4.
- Moral alta:
  - Blindado no reduce en esas 24 h y vuelve a reducir después.
  - Regenerativo, Saqueadores y Artillería pesada miran la medianoche de esa noche, aunque se procese días después.
  - Tormenta iónica no resta mientras dura.
  - No se puede anular un rasgo favorable ni uno que la misión no tenga.
- Usar una habilidad no da XP ni provoca el aviso de ascenso.
- `normShip`: basura en `cd`, `used`, `boost` y `suppress`; un `cd` a un año vista se recorta a 72 h; las misiones de antes siguen igual.

## Orden propuesto

1. **D1** (hecha): rutas y cartas, sin eventos.
2. **E** (hecha): habilidades de la tripulación, en `core/abilities.js` y `test/abilities.test.js`.
3. **D2** (hecha): eventos, en `public/js/route-events.js` y `test/route-events.test.js`. El catálogo se puede ir ampliando poco a poco.

Cada parte con sus pruebas, su novedad en la bitácora y su PR.

## Pruebas

D1:
- El número de tramos por tamaño; `quota` es la suma de los tramos.
- Cada tipo de tramo cambia la distancia y aplica su efecto una sola vez, aunque se deshaga y se rehaga.
- Sin elegir, lo hecho sigue contando y el tramo cuenta como Directo.
- Cruzar dos puntos de ruta con un solo avance grande.
- Las misiones sin `route` y los capítulos de historia siguen como antes.
- Travesía de instrucción: +2 puntos de rodeo y +5 XP a cada tripulante activo al completarla; no sale sin tripulación activa; funciona en el último tramo.
- Paso de escombros: mide como Directo, suma +2 de avance al elegirla y al completarla un módulo pierde un 10 %; funciona sin amenaza y en el último tramo.
- Con un navegante Élite salen todas las cartas (también las nuevas). Recalcular rumbo puede cambiar a cualquiera de los dos tipos nuevos.

D2:
- Las opciones con rol solo están disponibles con ese rol a bordo.
- Cada efecto del catálogo; probabilidades con semilla fija.
- Todos los eventos del catálogo tienen opciones válidas.

## Decisiones tomadas

- **Abandonar no cobra nada**, como hasta ahora, aunque haya tramos completados. Así no compensa abandonar justo al acabar un tramo.
- **Sin energía**: las habilidades solo se recargan con el tiempo. Una barra que se carga con hábitos volvería a premiar hacer más al día.
- **Sin módulo Escudos** por ahora: Mantenimiento ya permite recargar el escudo.
- **El nivel solo acorta los enfriamientos.** Las habilidades de 1 por misión hacen lo mismo con cualquier nivel.
- **Sin XP por uso:** usar una habilidad no da experiencia; la tripulación la gana por días de misión y VR Training.
