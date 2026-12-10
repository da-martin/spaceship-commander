# Hangar de esfuerzo

Lo que se marca en Commander deja de pagarse al momento: se guarda en el **hangar** de la nave y se aplica cuando el comandante quiera, de uno en uno o todo a la vez. La idea viene de TaskHero, donde los puntos se guardan y se gastan después en la parte de juego.

Requiere haber quitado antes las misiones urgentes y la bonificación de rapidez (docs/plan-sin-urgentes.md). Va después de los tramos de esfuerzo y la barra de material (docs/plan-tramos-material.md): el valor de cada entrada ya viene rebajado por el tramo del día en que se marcó.

## Por qué

Separa el registro de la productividad del juego. Marcar es apuntar lo que has hecho. Aplicar es decidir cuándo le llega a la nave: antes de mejorar un módulo, para cerrar una misión, para repartir el avance entre días…

## La regla

- **Es opcional.** Ajustes › «Hangar de esfuerzo», apagado por defecto. Apagado, todo funciona como ahora.
- **Al marcar** una tarea, un hábito o una acción rápida del Focus, no se paga nada: se guarda una entrada en el hangar con sus puntos de esfuerzo.
- **Al aplicar** una entrada se paga como se paga hoy al marcar: ¢, material del área, méritos, reparación del módulo del área, avance de la misión y esfuerzo del día (cargas holo de VR Training).
- **Todo cuenta el día en que se aplica**, no el día en que se hizo: la misión, Contabilidad, las cargas holo y los rasgos de la misión (la Ventana de lanzamiento mira lo primero que se aplica ese día).
- **De uno en uno o todo:** cada entrada tiene su botón «Aplicar», en el orden que quieras. «Aplicar todo» las aplica todas en el orden en que se marcaron.
- **Lo que vale se fija al marcar:** los puntos de esfuerzo de la entrada no cambian aunque después cambie la dificultad de la tarea o del hábito. Lo que depende de la nave (ventajas de la tripulación, Motores, rasgos) se calcula al aplicar.
- **Sin tope por equilibrio.** Sin misiones con plazo ni bonificación de rapidez, aplicar tres días de golpe da lo mismo que aplicarlos día a día. Mientras no aplicas, la misión no avanza: los impactos de la amenaza siguen llegando cada noche y el rasgo Regenerativo la hace retroceder.

### Lo que no pasa por el hangar

- **Marcar como hecho:** la tarea o el hábito quedan hechos al momento. Las rachas, «Hoy», el desgaste por hábitos sin cumplir o tareas atrasadas y el repaso de ayer miran lo marcado, no lo aplicado. Tener cosas en el hangar no daña la nave.
- **TaskHero y la pareja** (`emit('track', …)`): se avisa al marcar, como ahora. Es productividad, no juego.
- **Hábitos negativos y Tormenta iónica:** el daño de una caída es inmediato. Es un castigo, no esfuerzo.

### Desmarcar

- **Si está en el hangar:** se quita la entrada. No hay nada que devolver.
- **Si ya se aplicó:** se deshace como ahora, restando lo que dio, del día en que se aplicó.

### Hábitos libres

Varios toques del mismo hábito el mismo día forman **una sola entrada** con un contador («Agua ×5»), que se aplica entera. Se aplica como ahora: el primer toque del día da material, méritos, reparación y esfuerzo del día, y cada toque da ¢ y avance de la misión. Si ya se aplicaron toques ese día y se marcan más, la entrada nueva solo trae los toques extra.

−1 quita primero toques pendientes del hangar y, cuando no quedan, deshace los ya aplicados.

### Caducidad

Para que la partida no crezca sin fin (`core/history.js`), las entradas de hace más de `HANGAR_DAYS` días (14) se aplican solas en el cambio de día, y si hay más de `HANGAR_MAX` (200) se aplican solas las más antiguas. Una entrada de la bitácora lo cuenta: «El hangar aplicó solo 6 cosas de hace más de 14 días».

### Apagar el ajuste

Si hay entradas, el interruptor avisa: «Se aplicará lo que hay en el hangar». Al confirmarlo se hace «Aplicar todo».

## Interfaz

- **Commander:** al marcar, el toast dice «Al hangar · 1,5 pts» en lugar de «+18 ¢ …». La fila queda hecha como siempre. Lo recién marcado sigue a la vista el mismo tiempo que ahora (`rows.js` mira `x.grant.at`: con la entrada pendiente, mira su `at`).
- **Focus:** igual, «Al hangar · 1 pt».
- **Repaso de ayer:** «4 cosas al hangar · 5,5 pts».
- **Navegación:** un contador en el botón de Spaceship con el número de entradas pendientes, solo con el ajuste encendido y si hay alguna.
- **Pestaña Nave, tarjeta «Hangar»**, encima de la misión:
  - Cabecera: «Hangar · 7 cosas · 9,5 pts» y el botón «Aplicar todo».
  - **Una sola lista**, sin separar por días, de la más antigua a la más reciente. Cada fila: título, tipo (tarea, hábito, acción rápida), dificultad, área, «hoy», «ayer» o la fecha, «×N» en los hábitos libres, los puntos (con «de 2 · al 80 %» si el tramo los rebajó) y el botón «Aplicar».
  - **Altura fija**: se ven tres filas enteras y asoma la cuarta, con un degradado abajo que indica que hay más. El resto se ve con scroll dentro de la tarjeta. Con tres entradas o menos, la lista ocupa solo lo que necesita.
  - Sin entradas: «Hangar vacío. Lo que marques en Commander se guarda aquí hasta que lo apliques.»
  - Con una misión en curso, una línea: «Aplicar todo: +9,5 pts a la misión» (antes de Motores y rasgos).
- **Al aplicar:** el toast de siempre (`gainText`). Con «Aplicar todo», uno con la suma: «+84 ¢ · +3 material · +9,5 pts a la misión». La misión completada, el ascenso de rango y el resto de avisos salen como siempre.
- **Bitácora:** aplicar no escribe nada, para no llenarla. Sí escribe la caducidad.
- **Ajustes:** interruptor «Hangar de esfuerzo» con la explicación «Lo que marques se guarda en la nave y lo aplicas cuando quieras. Cuenta el día en que lo aplicas.»

## Datos

Una lista nueva en la nave:

```js
ship.hangar: [
  {id, ref, kind:'task'|'acc'|'habit'|'free', key:'2026-12-10', at:1765400000000,
   ef:1.5, v:1.2, diff:'normal', areas:['Spirit'], title:'Correr 30 min', n:1}
]
```

- `v`: el valor rebajado por el tramo del día marcado (docs/plan-tramos-material.md), fijado al marcar. Es lo que se paga al aplicar. En un hábito libre es una lista, un valor por toque.

- `ref`: el id de la tarea, el hábito o la línea del Focus. `key`: el día marcado; en los hábitos, el día de `h.log` y `h.g`. `at`: cuándo se marcó.
- `ef`, `diff`, `areas` y `title` son una copia al marcar. Si la tarea se borra o se poda del historial antes de aplicarla, la entrada se sigue pudiendo aplicar: se paga con la copia y, sin nada donde guardar lo pagado, ya no se puede deshacer.
- `n`: toques de un hábito libre (1 en lo demás).
- Al aplicar se guarda lo pagado donde se guarda hoy (`x.grant`, `h.g[key]`), con `g.day` = el día en que se aplica.
- `store.js` normaliza la lista: entradas bien formadas, `ef` finito ≥ 0, `n` entero ≥ 1, sin ids repetidos, como mucho `HANGAR_MAX`. Y `settings.hangar` (booleano, `false` por defecto).

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `HANGAR_DAYS = 14`, `HANGAR_MAX = 200`. Novedad del juego `hangar-2026-12`. |
| `core/rewards.js` | Separar en cada función lo que es **marcar** (fecha, `emit('track')`) de lo que es **pagar** (`addW`, `earn`, `onComplete`). `grantTask`, `checkHabit` y `tapFree` llaman a las dos con el hangar apagado, y solo a marcar con él encendido. `uncheckHabit` y `untapFree` pasan a usar `g.day` en `unearn` (hoy usan el día marcado `k`, que ya no tiene por qué coincidir). |
| `core/hangar.js` (nuevo) | `stow(x, kind, key)`, `unstow(ref, key)`, `applyEntry(id)`, `applyAll()` y `expireHangar(t)`. Sin DOM ni imports de `ui/`, como el resto de `core/`. |
| `core/day.js` | `processDays()` llama a `expireHangar(t)`. |
| `ui/actions.js` | `completeTask()` y el marcado de hábitos: toast «Al hangar» si se guardó. Acciones `applyHangar(id)` y `applyHangarAll()`. |
| `ui/rows.js` | `taskFolded()` y el tiempo a la vista miran también el `at` de la entrada pendiente. |
| `features/focus.js`, `features/review.js` | El toast cuando va al hangar. |
| `ui/ship-view.js` | La tarjeta «Hangar». |
| `ui/settings.js`, `index.html` | El interruptor, con el aviso al apagarlo. |
| `ui/mode.js`, `index.html` | El contador en el botón de Spaceship. |
| `store.js` | `ship.hangar` y `settings.hangar`. |

## Novedad del juego

`hangar-2026-12`, tipo `settings`:

- «Nuevo: el hangar de esfuerzo. Con él, lo que marcas en Commander se guarda en la nave y lo aplicas cuando quieras, de uno en uno o todo a la vez.»
- «Cuenta el día en que lo aplicas. Mientras está en el hangar, la misión no avanza.»
- «Viene apagado. Actívalo en Ajustes › Hangar de esfuerzo.»

## Pruebas (`test/hangar.test.js`)

- **Apagado:** marcar paga como siempre y el hangar sigue vacío.
- **Encendido, tarea:** marcar no cambia monedero, méritos, módulos, misión ni actividad, pero la tarea queda hecha y sale el aviso `track`. Aplicar paga lo mismo que pagaría marcar ese día y guarda `x.grant` con `g.day` = hoy.
- **Cuenta al aplicar:** una tarea marcada ayer y aplicada hoy suma a la actividad de hoy, al libro de hoy y a la misión de hoy.
- **Ef fijado al marcar:** cambiar la dificultad después no cambia los puntos de la entrada.
- **Desmarcar pendiente:** quita la entrada y no toca nada más. **Desmarcar aplicada:** devuelve lo pagado, del día en que se aplicó.
- **Hábito:** marcar y aplicar, desmarcar antes y después de aplicar, con el `unearn` del día en que se aplicó.
- **Hábito libre:** varios toques forman una entrada con `n`. Aplicarla da lo mismo que esos toques ahora. Toques después de aplicar forman otra entrada de extras. −1 quita primero los pendientes.
- **Hábito negativo:** el daño es inmediato y no pasa por el hangar.
- **Rasgos:** «Ruta de hábitos» y «Ruta de encargos» usan el tipo de la entrada; la Ventana de lanzamiento, lo primero que se aplica ese día.
- **Aplicar todo:** en orden de marcado. Si la misión se completa a mitad, lo que queda sigue pagando ¢, material y méritos sin avance.
- **Elemento borrado:** la entrada se aplica con la copia.
- **Caducidad:** las de más de `HANGAR_DAYS` y las que pasan de `HANGAR_MAX` se aplican solas en el cambio de día, con su entrada en la bitácora.
- **Apagar el ajuste:** aplica todo.
- **Desgaste:** un hábito marcado y pendiente no cuenta como fallado en `decayDay`.
- **`store.js`:** descarta entradas mal formadas y normaliza `settings.hangar`.
- `npm test` completo.

## Decisiones tomadas

1. **Cuenta el día en que se aplica**, no el día en que se hizo: es más fácil de entender.
2. **De uno en uno**, con «Aplicar todo» como opción.
3. **Sin tope por equilibrio:** no hace falta sin urgentes ni rapidez (docs/plan-sin-urgentes.md). El tope y la caducidad son solo para el tamaño de la partida.
4. **Marcar sigue siendo marcar:** rachas, desgaste, TaskHero y la pareja no esperan al hangar.

## Por decidir

- **`HANGAR_DAYS` y `HANGAR_MAX`:** 14 días y 200 entradas son una propuesta.
- **Contador en Spaceship:** si molesta a quien no quiere aplicar a menudo, se puede quitar o llevar a Ajustes.
