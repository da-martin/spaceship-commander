# Tramos de esfuerzo diario y barra de material

Dos cambios para que marcar muchas cosas triviales deje de multiplicar las recompensas del juego:

1. **Tramos:** a partir de 10 puntos de esfuerzo en un día, cada punto vale menos.
2. **Barra de material:** el material sale de los puntos de esfuerzo, no de cada cosa marcada.

Las pagas de las misiones no cambian.

## Por qué

Hoy todo crece sin límite con el número de cosas marcadas, y el material crece aunque no haya esfuerzo. Un hábito micro (0,1 pts) no da ¢ (`payRound` redondea hacia abajo), pero da 1 material, que en el Mercado se vende por unos 16 ¢ de media (el 60 % de un precio que ronda los 27 ¢):

| Dificultad | Puntos | ¢ directos | Material | Total en ¢ |
|---|---|---|---|---|
| Micro | 0,1 | 0 | 1 (~16 ¢) | ~16 ¢ |
| Fácil | 0,5 | 2 | 1 (~16 ¢) | ~18 ¢ |
| Normal | 1 | 5 | 1 (~16 ¢) | ~21 ¢ |
| Difícil | 2 | 10 | 1 (~16 ¢) | ~26 ¢ |
| Épica | 3 | 15 | 1 (~16 ¢) | ~31 ¢ |

Diez hábitos micro valen más que cinco tareas épicas.

## 1. Tramos de esfuerzo diario

### La regla

Cada día se cuentan los puntos de esfuerzo **marcados**. Cada tramo de 10 puntos vale un 20 % menos que el anterior, sin bajar del 20 %:

| Puntos marcados ese día | Cada punto vale |
|---|---|
| 0–10 | 100 % |
| 10–20 | 80 % |
| 20–30 | 60 % |
| 30–40 | 40 % |
| Más de 40 | 20 % |

Cuánto vale un día entero:

| Puntos marcados | Valen | Sin tramos |
|---|---|---|
| 8 | 8 | 8 |
| 15 | 14 | 15 |
| 20 | 18 | 20 |
| 30 | 24 | 30 |
| 40 | 28 | 40 |
| 60 | 32 | 60 |

- Las misiones están calibradas a 10 puntos al día (`SIZES`), así que quien juega a ese ritmo no nota nada.
- **Una cosa que cruza un tramo se reparte.** Una tarea difícil (2 pts) marcada con 9 puntos ya en el día cuenta 1 punto al 100 % y 1 al 80 %: vale 1,8. Así el orden en que marcas casi no importa.
- **El día es el día marcado.** Lo del repaso de ayer cuenta en el tramo de ayer. Con el reactor (docs/plan-reactor.md), el valor se fija al marcar, no al liberar: liberar de golpe o poco a poco da lo mismo.
- **Hábitos libres:** cada toque suma sus puntos al día y se rebaja por su tramo, también los toques extra que solo dan ¢ y avance de la misión.

### A qué afecta

El **valor rebajado** sustituye a los puntos de esfuerzo en todo lo que paga el juego:

- ¢ (`EF_MC`) y ¢ de los toques de hábitos libres (`FREE_MC`);
- méritos (`EF_XP`), y con ellos los ascensos de rango;
- reparación del módulo del área (`healFor`);
- avance de la misión, antes de Motores y rasgos;
- esfuerzo del día (`ship.activity`), y con él las cargas holo de VR Training;
- la barra de material (más abajo).

No afecta a marcar como hecho, las rachas, «Hoy», el desgaste, TaskHero ni la pareja: siguen viendo lo marcado tal cual. Tampoco a los hábitos negativos.

### Desmarcar

- Se devuelve exactamente lo que se dio, que ya queda guardado en `g`. Los puntos sin rebajar se restan del contador del día, así que lo que marques después vuelve al tramo que toca.
- Lo marcado después **no se recalcula**. Si desmarcas una tarea de la mañana, las de la tarde siguen valiendo lo que valían. Es una pequeña injusticia, pero recalcular el día entero complicaría deshacer sin ganar mucho.

### Datos

- `cmd.marked = {'2026-12-10': 14.5, …}`: puntos sin rebajar marcados cada día. Se guardan los últimos 7 días (el repaso de ayer y deshacer solo miran hoy y ayer). Lo normaliza `store.js`: números finitos ≥ 0 con dos decimales.
- En lo que se guarda al pagar (`x.grant`, `h.g[k]`, las entradas de `more`), además de `ef` (los puntos sin rebajar), `v`: el valor rebajado. Lo que se dio se calcula con `v`; deshacer resta `v` de lo que se dio y `ef` de `cmd.marked`.
- Lo guardado antes del cambio no tiene `v`: se toma `v = ef`.

## 2. Barra de material

### La regla

- Cada material (Ecos, Nexos, Ale, Bio) tiene una **barra** que se llena de 0 a 1.
- Cada cosa marcada con área llena la barra del material de su área con su **valor rebajado**. Si tiene varias áreas, lo reparte a partes iguales entre ellas (hoy se elige una al azar).
- Cuando una barra llega a 1, ganas 1 material y la barra se queda con lo que sobra. Una tarea épica (3 pts) da 3 materiales de una vez.
- Sin área, no hay material, como ahora.
- **Hábitos libres:** solo el primer toque del día llena la barra, como ahora solo el primero da material.

| Dificultad | Material ahora | Con la barra (en el tramo del 100 %) |
|---|---|---|
| Micro | 1 | 0,1 |
| Fácil | 1 | 0,5 |
| Normal | 1 | 1 |
| Difícil | 1 | 2 |
| Épica | 1 | 3 |

Con 10 puntos al día de cosas normales se siguen ganando unos 10 materiales. Las tareas difíciles y épicas dan más que ahora, y las micro y fáciles, menos.

### Prospección

Hoy da una probabilidad de 1 material extra por cosa marcada (15 / 25 / 35 / 45 % según el nivel). Pasa a **llenar más la barra**: +15 / 25 / 35 / 45 %. La descripción del rol pasa a «+N % de material». La media es parecida a la de ahora para quien marca cosas normales, pero sin depender de la suerte.

### Desmarcar

Se guarda en `g` cuánto llenó cada barra (`g.fill = {ecos: 0.5}`) y cuántos materiales salieron (`g.mats = {ecos: 1}`). Al deshacer, para cada material:

1. `barra = barra − fill + mats` y se restan los `mats` del monedero.
2. Si la barra queda por debajo de 0, porque lo marcado después completó un material con ayuda de esto, se suma 1 a la barra y se resta 1 material, hasta que deje de ser negativa.

Si el material ya se gastó, el monedero se queda en 0, como pasa ahora al desmarcar (`subW`).

### Datos

- `ship.fill = {ecos: 0.6, nexos: 0, ale: 0.25, bio: 0.9}`: números en [0, 1) con dos decimales. Lo normaliza `store.js`; en las partidas guardadas empieza vacío.
- `g.res` y `g.bonus` (el material de ahora) dejan de escribirse. Al deshacer algo marcado antes del cambio se siguen leyendo, para devolver ese material como hoy.

## Interfaz

- **Commander**, junto al progreso de «Hoy»: «12 pts hoy · lo siguiente cuenta al 80 %». Por debajo de 10 puntos, solo «6 pts hoy». Se muestra cuando la nave está desbloqueada, como el resto del juego.
- **Toast al marcar:** el valor rebajado cuando no es el 100 %, y el material si sale.
  - «+5 ¢ · +1 ◈ Ecos» (como ahora, si se completa un material).
  - «+4 ¢ · 0,8 pts al 80 % · Ecos 0,6/1» (si no se completa).
  - Con el reactor: «Al reactor · 0,8 pts al 80 %».
- **Pestaña Nave, monedero:** cada material con su barra: «◈ Ecos 3 ▰▰▰▱▱».
- **Tripulación:** la descripción nueva de Prospección.
- **Ayuda de los puntos de esfuerzo** (la línea «Puntos de esfuerzo: fácil 0,5 · normal 1 · difícil 2» de la misión): añadir «· de 10 en 10 al día valen un 20 % menos».

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `TIER_PTS = 10`, `TIER_STEP = 0.2`, `TIER_MIN = 0.2`. Descripción de Prospección. Novedad del juego `tiers-material-2026-12`. |
| `core/tiers.js` (nuevo) | `tierOf(raw)`: el factor de un día con `raw` puntos. `valueOf(before, ef)`: lo que valen `ef` puntos marcados cuando ya había `before`, repartidos entre tramos. `markDay(day, ef)` y `unmarkDay(day, ef)` sobre `cmd.marked`. Sin DOM. |
| `core/material.js` (nuevo) | `fillMaterial(areas, v)`: llena las barras, suma los materiales completos y devuelve `{fill, mats}`. `unfillMaterial(g)`: lo deshace como se describe arriba. Aplica Prospección. |
| `core/rewards.js` | `grantTask`, `checkHabit` y `tapFree` calculan `v` con `valueOf` y pagan con `v` en lugar de `ef`. El material, con `fillMaterial` en lugar de `pickAreaRes`. `gainText` con el valor rebajado y la barra. Deshacer con `v`, `unmarkDay` y `unfillMaterial`. |
| `core/ship.js` | `onComplete()` y `addEffort()` reciben `v`. Fuera el material extra de Prospección (pasa a `core/material.js`). |
| `core/history.js` o `core/day.js` | Podar `cmd.marked` a 7 días. |
| `ui/commander.js` | La línea de puntos y tramo junto a «Hoy». |
| `ui/ship-view.js` | Las barras en el monedero y la línea de ayuda de la misión. |
| `ui/crew-view.js` | Nada, si la descripción sale de `ROLES.prospector.desc`. |
| `store.js` | `cmd.marked` y `ship.fill`. |
| `docs/plan-reactor.md` | La entrada guarda `v` además de `ef`, fijado al marcar. |

## Novedad del juego

`tiers-material-2026-12`, tipo `market` (el material es lo que más cambia):

- «El esfuerzo de cada día se cuenta por tramos de 10 puntos. Los primeros 10 valen entero; cada tramo siguiente vale un 20 % menos, hasta un 20 %. Afecta a los ¢, los méritos, las reparaciones, el avance de la misión y el material.»
- «El material ya no sale de cada cosa marcada: cada punto de esfuerzo llena la barra del material de su área, y al llenarla ganas uno. Lo difícil da más material que antes y lo fácil, menos.»
- «Prospección ya no da material extra al azar: llena más la barra.»
- «Marcar, las rachas y el desgaste no cambian.»

## Pruebas

`test/tiers.test.js`:

- `tierOf`: 100 % hasta 10 pts, 80 % hasta 20, 60, 40 y 20 % desde 40, sin bajar de ahí.
- `valueOf`: una tarea de 2 pts con 9 ya marcados vale 1,8; con 0, 2; con 45, 0,4.
- Un día de 40 pts de tareas normales da los ¢, méritos y avance de 28 pts.
- Los ¢ de los toques de hábitos libres se rebajan por tramo.
- Desmarcar devuelve exactamente lo dado y resta del contador del día; lo marcado después no cambia.
- El repaso de ayer cuenta en el tramo de ayer.
- Las rachas, el desgaste y el aviso `track` no cambian.
- Algo marcado antes del cambio (sin `v`) se deshace como antes.

`test/material.test.js`:

- Una tarea normal con área da 1 material; una fácil llena la barra a 0,5 y no da; dos fáciles dan 1.
- Una épica da 3 de golpe. Una con dos áreas reparte entre las dos barras.
- La barra usa el valor rebajado por el tramo.
- Prospección llena más la barra.
- Desmarcar devuelve lo llenado y los materiales; si lo de después completó un material con su ayuda, se devuelve también ese.
- Sin área no hay material.
- Algo marcado antes del cambio (`g.res`, `g.bonus`) devuelve su material como hoy.

`test/store.test.js`: normaliza `cmd.marked` y `ship.fill`.

Adaptar `test/economy.test.js` y los demás que comprueben el material o los ¢ de una cosa marcada. `npm test` completo.

## Orden con los otros planes

1. docs/plan-sin-urgentes.md
2. Este plan
3. docs/plan-reactor.md, que guarda el valor ya rebajado

Este va antes del reactor porque los dos tocan cómo se paga lo marcado (`core/rewards.js`), y el reactor solo tiene que separar el «cuándo».

## Al implementarlo

- **Desmarcar también corrige hacia el otro lado.** Si sin lo desmarcado la barra habría completado un material más con lo marcado después, ese material se da al deshacer (la barra no se queda en 1 o más). Así el monedero y la barra quedan como si nunca se hubiera marcado.
- **Una barra vacía no se guarda** en `ship.fill`: desmarcar deja la partida igual que estaba.
- **La actividad del día** (`ship.activity`) pasa a guardar centésimas, como el valor rebajado (0,8 × 0,1 = 0,08).
- **El Progreso del Focus** (0,1 pts, sin deshacer) no cuenta en los tramos: no se marca nada.
- **Los toques extra de los hábitos libres** guardan sus ¢ en `more` (`mc`), y el libro de cuentas los suma al rehacer un día.
- **La línea de «Hoy»** se muestra en cuanto hay puntos marcados ese día; la nave está siempre disponible.

## Decisiones tomadas

1. **Tramos de 10 puntos que bajan un 20 % cada uno, hasta un 20 %.**
2. **El tramo se calcula con lo marcado cada día**, no con lo liberado.
3. **Material por barra de área**, con el valor rebajado.
4. **Prospección llena más la barra**, sin azar.

## Por decidir

- **La línea de «Hoy» en Commander:** si a quien no usa la nave le molesta, se puede mostrar solo a partir de 10 puntos.
- **Precio de mercado:** las tareas difíciles y épicas dan más material. Si el material sobra, se puede bajar el precio de venta (`sellOf`, ahora al 60 %).
