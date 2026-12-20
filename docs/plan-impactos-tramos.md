# Impactos por tramos, curación por áreas y ayuda entre aliados

Sigue a [plan-misiones.md](plan-misiones.md) (fase B: amenaza y escudo) y a [plan-misiones-rutas.md](plan-misiones-rutas.md) (tramos y habilidades). Cambia cuándo llega el daño de la amenaza, de dónde sale la curación y qué ve la alianza de las demás naves.

## Por qué

Las naves apenas se dañaban. Una misión media normal (40 puntos, 4 tramos) a 10 puntos al día:

- **Noches.** La noche del día en que aceptas no contaba: en 4 días llegaban 2 impactos. Si en un capítulo en grupo un compañero muy activo terminaba en día y medio, 0 o 1.
- **Escudo.** Empezaba cargado y dejaba pasar 2 impactos: de esos 2, uno lo paraba el escudo. Quedaba **1 impacto real por misión** (unos 8 puntos de media).
- **Curación.** Cada punto completado curaba 2 de estado. Lo que no tiene área (y los hábitos nuevos se crean sin área) curaba el módulo general más dañado, justo el que golpea la amenaza: unos **80 puntos** curados contra unos 8 de daño.
- **Ingeniería** reduce todo el desgaste un 25–70 %, también los impactos.

Pasar los impactos a tramos los hace justos (la misma misión, el mismo daño); bajar la curación de los módulos generales hace que se noten. Y con daño de verdad tiene sentido que la alianza vea cómo están las naves de los demás y pueda ayudar a repararlas.

## Decisiones tomadas

1. **Solo tramos** (opción A): un impacto a mitad de cada tramo, sin reloj de noches.
2. **Curación por áreas** (opción ii): un hábito o una tarea solo cura el módulo de su área.
3. En la alianza **se quita la barra de progreso de hoy** y en su lugar va la salud de la nave.
4. **Reparar a un aliado cuesta lo mismo** que repararte a ti.

## Fase 1 · Impactos por tramos (hecha)

### Cuándo llega el impacto

- Un impacto **a mitad de cada tramo**, al cruzarla. Corta, media y larga: 3, 6 y 9 impactos (con los tamaños de 30, 60 y 90; eran 2, 4 y 6 con 20, 40 y 60), vayas rápido o despacio.
- A mitad y no al final: así no coincide con elegir la carta del punto de ruta ni con terminar la misión.
- Con ruta (`c.route`), el impacto k cae a mitad del tramo k con lo que mida en ese momento (un Yacimiento o un evento lo alargan). Sin ruta, la barra se parte en `c.strikes` partes iguales.
- `c.struck` cuenta los impactos ya llegados. Deshacer un hábito no quita el impacto ni lo repite al volver a marcarlo, igual que un tramo completado no se deshace.
- Si un avance cruza varias mitades a la vez (una tarea épica, el repaso de ayer), llegan todos. Si cruza la del último tramo y termina la misión, el impacto llega igual, antes de cobrar.
- La noche ya no trae impacto. `missionNight` se queda para el **Regenerativo** (un día sin avance o con una caída de un hábito negativo hace retroceder la misión, una vez por noche) y para limpiar `c.daily`.
- El daño sigue siendo `HIT` según la dificultad, doble si es fuerte. El siguiente se sortea al llegar cada impacto, para poder avisar.

### Escudo

- `shield: {armed, wait}` y, si está activa, la carga extra del puenteo (`extra: true`). Bloquea el próximo impacto y después deja pasar `SHIELD_GAP` = 3 (antes 2 noches). `wait` cuenta los que faltan; `shieldReady` = sin activar y `wait` a 0.
- Puenteo del escudo (Mantenimiento) ya no pone `wait` a 0: da una carga extra que bloquea la mitad del próximo impacto no bloqueado, sin tocar `wait` ni `armed`. La Parada técnica y los eventos que recargan siguen poniendo `wait` a 0.

### Habilidades

- Se recargan con **tu avance en la misión**, no con las horas: `ABILITY_CD` = 30 / 25 / 20 / 15 puntos según el nivel (3 / 2,5 / 2 / 1,5 tramos). A 10 puntos al día equivale a las 72 / 60 / 48 / 36 h de antes.
- `c.cd[rol]` guarda el avance (`c.progress`) con el que vuelve a estar lista. En grupo es tu avance, no la barra compartida: tu tripulación trabaja cuando trabajas tú.
- **Moral alta** anula el rasgo durante un tramo: hasta que tu avance sube `MORALE_PTS` = 10 puntos (`c.suppress.until`). El Regenerativo también lo mira.
- Siguen por días, porque van justo de eso: el Regenerativo, la Ventana de lanzamiento y la bonificación de rapidez.

### En la pantalla

- El panel de la misión dice a cuántos puntos está el próximo impacto (`nextStrike`), en qué tramo y si será fuerte. Con el escudo recargando, cuántos impactos faltan.
- Las habilidades en recarga dicen cuántos puntos de avance les faltan.
- La oferta del tablón dice «un impacto a mitad de cada tramo».
- Una novedad en la bitácora (`missions-strikes-2026-12`).

### Código

- `core/strikes.js` (nuevo): `strikeCount`, `strikeAt`, `nextStrike` y `checkStrikes`. Lo llama `checkLegs` (core/route.js) después de marcar los tramos, también en las misiones sin ruta, así que vale para todo lo que sube la barra: tareas y hábitos, Rumbo alternativo, cartas y eventos.
- `core/missions.js`: `missionNight` solo con el Regenerativo (también con una caída de un hábito negativo); `shieldReady` y `armShield` con `wait`; `suppressed` y `traitOn` miran el avance, no la hora.
- `core/abilities.js`: `cooldownPts` en lugar de `cooldownH`; `abilitiesFor` da `left` (puntos que faltan) en lugar de `readyAt`.

### Partidas guardadas

- El escudo de antes (`readyOn`, una fecha) queda listo.
- Las recargas y el rasgo anulado de antes eran una hora en milisegundos: quedan más lejos que la recarga más larga y se descartan, así que todo queda listo.
- Una misión en curso sin `struck` cuenta como llegados los impactos que ya quedaron atrás, sin daño (ya recibió los de sus noches), al primer avance.

## Fase 2 · Capítulos en grupo (hecha)

- Los tramos se cuentan sobre la **barra compartida** (`missionTotal`), pero el número de impactos sale de la **cuota de una persona**: `c.strikes = legCount(chapterPts)`, 6 en un capítulo y 9 en el final (5 y 8 en los que salieron antes de los 60 / 90 por persona), seáis los que seáis.
- Si los impactos dependieran de lo que aporta cada uno, se castigaría al más activo. Así la flota cruza la misma tormenta, y quien aporta menos también se lleva golpes: ahí entra la ayuda de los aliados (fase 5).
- `followChapter` llama a `checkStrikes` cada vez que llega la foto de la alianza. Quien estaba desconectado recibe los suyos al volver. Al terminar el capítulo llegan los que falten, antes de cobrar.
- Un capítulo de antes sin `strikes` los calcula con la cuota entre los que van.

## Fase 3 · Curación por áreas y números (hecha)

- `healFor`: un hábito o una tarea cura **solo el módulo de su área**, y solo si está construido. Sin área, o con el módulo de su área sin construir, no cura nada.
- Los módulos generales se arreglan en el astillero, con la Reparación de emergencia, la Enfermería, la Parada técnica, los eventos y los aliados.
- `HIT` pasa a 6 / 9 / 12 (antes 4 / 6 / 8). Daño esperado sin Ingeniería ni Medicina, con el escudo bien usado:

| Misión | Impactos | Bloqueados | Daño medio | Reparar (2 ¢/punto) | Paga |
|---|---|---|---|---|---|
| Corta normal | 2 | 1 | ~12 | ~24 ¢ | 240 ¢ |
| Media normal | 4 | 1 | ~35 | ~70 ¢ | 480 ¢ |
| Larga difícil | 6 | 2 | ~62–72 | ~125–145 ¢ | 936 ¢ |

- Reparar cuesta alrededor del 15 % de la paga. Los hábitos fallados sin área también desgastan los módulos generales y ahora nada los cura solo: revisar los números tras una o dos semanas de juego. Si se pasa, lo primero que se baja es `HIT`.
- Novedad en la bitácora (`heal-areas-2026-12`) que explica el cambio y recomienda ponerles un área a los hábitos.
- Pruebas en `test/heal.test.js`.

## Fase 4 · La salud en la alianza (hecha)

- Se quita la barra de «progreso de hoy» de cada miembro. En su lugar, la **salud**: el estado medio de los módulos construidos (`cardHealth`, en core/card.js), con los colores del esquema de la nave (verde desde 70, ámbar desde 35, rojo por debajo). Solo la media: el estado de cada módulo de la nave de otro no se enseña, es demasiado detalle. En la nave dañada de otro, tocar la salud abre la reparación (fase 5).
- La tarjeta de la nave ya llevaba el estado de cada módulo: no ha hecho falta tocar el servidor. Se publica tras cada guardado (features/alliance-share.js), así que la alianza ve el daño de cada impacto.
- Desaparece el ajuste «Compartir mi progreso del día» (`settings.allyProgress`) y la partida deja de enviar el porcentaje. Si el servidor aún guarda el tuyo, la partida lo borra una vez con `POST /api/alliance/progress {day: null}`.
- Las columnas `progress_day` y `progress_pct` y la ruta `/progress` se quedan en el servidor, sin usar más que para borrar: quitarlas pediría una migración y no aporta nada.
- Novedad en la bitácora (`alliance-health-2026-12`). Pruebas en `test/card.test.js`.

## Fase 5 · Reparar a un aliado (hecha)

- En cada miembro con la nave dañada, **tocar su salud** («Salud ▬ 72 % Reparar ›») abre las cantidades (10, 25 y 50 ¢, y «todo» lo que le falta según su tarjeta), al precio de reparación con el descuento de **tu** Taller (`REPAIR_MC` × `yardMult()`), lo mismo que repararte a ti. Tocar una paga y la envía (core/allyrepair.js, ui/alliance-view.js).
- Se paga antes de enviar. El servidor acepta como mucho lo que le falta según su última tarjeta, menos lo que ya tiene pendiente, y responde cuántos puntos acepta (`repaired`): la partida devuelve los ¢ de lo que no, o todo si falla. En el libro de cuentas va como Reparaciones.
- **Servidor**: migración 0013 (`alliance_repairs`: de quién, con su nombre, para quién, puntos y cuándo). `POST /api/alliance/repair {to, pts}` y `POST /api/alliance/repair/ack {ids}`. La foto de la alianza trae siempre las reparaciones pendientes de quien pregunta (`repairs`), esté o no en una alianza: lo pagado llega aunque salga. Sin la migración, la foto trae `[]` y las rutas responden 503.
- La partida que las recibe las aplica a sus módulos más dañados, del peor al siguiente (`applyAllyRepairs`), las apunta en la bitácora («Ana ha reparado tu nave») y las confirma, y el servidor las borra. `ship.allyRepairs` guarda las ya aplicadas para no aplicarlas dos veces desde otro dispositivo. Lo que sobra si la nave ya está mejor se pierde.
- Un aviso en el chat de la alianza («Ana ha reparado la nave de Luis · +12 puntos»), que además hace que la partida de quien la recibe pida la foto y la aplique. Aviso al móvil solo a quien la recibe (`t: 'repair'`, con su propia etiqueta).
- Se puede reparar aunque cualquiera de los dos esté en misión.
- No da méritos, para que no se puedan comprar con ¢: solo la estadística `cmd.stats.allyRepaired`.
- Pruebas en `test/allyrepair.test.js`, `test/alliance.test.js` y `test/push.test.js`.
