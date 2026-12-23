# Reactor

Lo que se marca en Commander deja de pagarse al momento: se guarda en el **reactor** de la nave y se libera cuando el comandante quiera, de uno en uno o todo a la vez. La idea viene de TaskHero, donde los puntos se guardan y se gastan después en la parte de juego.

Requiere haber quitado antes las misiones urgentes y la bonificación de rapidez (docs/plan-sin-urgentes.md). Va después de los tramos de esfuerzo y la barra de material (docs/plan-tramos-material.md): el valor de cada entrada ya viene rebajado por el tramo del día en que se marcó.

## Por qué

Separa el registro de la productividad del juego. Marcar es apuntar lo que has hecho. Liberar es decidir cuándo le llega a la nave: antes de mejorar un módulo, para cerrar una misión, para repartir el avance entre días…

## La regla

- **Es opcional.** Ajustes › «Reactor», **encendido por defecto**, también en las partidas de antes, para que todos lo vean. Apagado, todo funciona como antes.
- **Al marcar** una tarea, un hábito o una acción rápida del Focus, no se paga nada: se guarda una entrada en el reactor con sus puntos de esfuerzo.
- **Al liberar** una entrada se paga como se paga hoy al marcar: ¢, material del área, méritos, reparación del módulo del área, avance de la misión y esfuerzo del día (cargas holo de VR Training).
- **Todo cuenta el día en que se libera**, no el día en que se hizo: la misión, Contabilidad, las cargas holo y los rasgos de la misión (la Ventana de lanzamiento mira lo primero que se libera ese día).
- **De uno en uno o todo:** cada entrada tiene su botón «Liberar», en el orden que quieras. «Liberar todo» las libera todas en el orden en que se marcaron.
- **Lo que vale se fija al marcar:** los puntos de esfuerzo de la entrada no cambian aunque después cambie la dificultad de la tarea o del hábito. Lo que depende de la nave (ventajas de la tripulación, Motores, rasgos) se calcula al liberar.
- **Contra reloj y la carrera de Aquerón.** En casi todo, liberar tres días de golpe da lo mismo que liberarlos día a día. Las excepciones son las que dependen del día: con Contra reloj (y sus versiones de historia) cada cosa cuenta según el día en que se marcó, y lo marcado antes de aceptar la misión cuenta ×0,5; en la carrera del final de Aquerón, lo marcado antes de salir no mueve la barra (docs/plan-urgentes.md, punto 3). Mientras no liberas, la misión no avanza: los impactos de la amenaza siguen llegando a mitad de cada tramo y el rasgo Regenerativo la hace retroceder si no avanzas o si caes en un hábito negativo.
- **Lo marcado durante un salto** no avanza misiones al liberarlo: llena la barra «Rutina de salto» al marcarlo (docs/plan-rutina-salto.md). Paga todo lo demás.

### Lo que no pasa por el reactor

- **Marcar como hecho:** la tarea o el hábito quedan hechos al momento. Las rachas, «Hoy», el desgaste por hábitos sin cumplir o tareas atrasadas y el repaso de ayer miran lo marcado, no lo liberado. Tener cosas en el reactor no daña la nave.
- **TaskHero y la pareja** (`emit('track', …)`): se avisa al marcar, como ahora. Es productividad, no juego.
- **Hábitos negativos y Tormenta iónica:** el daño de una caída es inmediato. Es un castigo, no esfuerzo.

### Desmarcar

- **Si está en el reactor:** se quita la entrada. No hay nada que devolver.
- **Si ya se liberó:** se deshace como ahora, restando lo que dio, del día en que se liberó.

### Hábitos libres

Varios toques del mismo hábito el mismo día forman **una sola entrada** con un contador («Agua ×5»), que se libera entera. Se libera como ahora: el primer toque del día da material, méritos, reparación y esfuerzo del día, y cada toque da ¢ y avance de la misión. Si ya se liberaron toques ese día y se marcan más, la entrada nueva solo trae los toques extra.

−1 quita primero toques pendientes del reactor y, cuando no quedan, deshace los ya liberados.

### Caducidad

Para que la partida no crezca sin fin (`core/history.js`), las entradas de hace más de `REACTOR_DAYS` días (7) se liberan solas en el cambio de día, y si hay más de `REACTOR_MAX` (99) se liberan solas las más antiguas. Durante el día se puede pasar de 99 sin perder nada: lo que sobra espera al cambio de día. Una entrada de la bitácora lo cuenta: «El reactor liberó solo 6 cosas de hace más de 7 días».

### Apagar el ajuste

Si hay entradas, el interruptor avisa: «Se liberará lo que hay en el reactor». Al confirmarlo se hace «Liberar todo».

## Interfaz

- **Commander:** al marcar, el toast dice «Al reactor · 1,5 pts» en lugar de «+18 ¢ …». La fila queda hecha como siempre. Lo recién marcado sigue a la vista el mismo tiempo que ahora (`rows.js` mira `x.grant.at`: con la entrada pendiente, mira su `at`).
- **Focus:** igual, «Al reactor · 1 pt».
- **Repaso de ayer:** «4 cosas al reactor · 5,5 pts».
- **Navegación:** un contador en el botón de Spaceship con el número de entradas pendientes, solo con el reactor y el contador encendidos y si hay alguna.
- **Pestaña Nave, tarjeta «Reactor»**, encima de la misión:
  - Cabecera: la etiqueta pequeña «REACTOR», debajo el **nombre del reactor de tu casco** («Llama Piloto») con «7 cosas · 9,5 pts», y el botón «Liberar todo».
  - **Cada casco tiene su reactor** (`HULLS[k].reactor` en `config.js`). Solo cambia el nombre de la tarjeta: los botones y avisos siguen diciendo «Liberar» y «Al reactor», y lo acumulado se queda al cambiar de casco.

    | Casco | Reactor | Por qué |
    |---|---|---|
    | Faro | Llama Piloto | La llama pequeña que nunca se apaga, como un faro. |
    | Halcón | Postquemador | Velocidad y chulería. |
    | Sombra | Núcleo Eidolon | Un fantasma: se intuye, no se ve. |
    | Halo | Corazón del Eje | El anillo gira alrededor de él. |
    | Bastión | Cámara de Trance | Los pilotos que guían la nave en trance (homenaje a Dune, sin citar nombres). |
    | Tridente | Núcleo de Neón | La ciudad de noche en una palabra. |
    | Arca | Sala de Calderas | Trabajo de currante y pasillos oscuros. |

    Un casco sin `reactor` (por ejemplo, uno nuevo) muestra solo «Reactor».
  - **Estado del reactor**, en una línea bajo la cabecera, según los puntos acumulados. El borde de la tarjeta y el texto del estado toman su color:

    | Puntos acumulados | Estado | Color |
    |---|---|---|
    | 0 | «En reposo» | gris (slate) |
    | Más de 0, hasta 10 | «Estable» | cian |
    | Más de 10, hasta 30 | «Cargado» | ámbar |
    | Más de 30 | «A plena potencia» | naranja, con un brillo suave en el borde |

    Es solo decoración: no premia ni castiga nada. Por eso no hay palabras como «sobrecarga», que sugerirían que hay que liberar por obligación. Los umbrales van en `config.js` (`REACTOR_STATES`).
  - **Una sola lista**, sin separar por días, de la más antigua a la más reciente. Cada fila: título, tipo (tarea, hábito, acción rápida), dificultad, área, «hoy», «ayer» o la fecha, «×N» en los hábitos libres, los puntos que se pagarán (sin hablar del tramo: ni «de 2» ni porcentaje) y el botón «Liberar».
  - **Altura fija**: se ven tres filas enteras y asoma la cuarta, con un degradado abajo que indica que hay más. El resto se ve con scroll dentro de la tarjeta. Con tres entradas o menos, la lista ocupa solo lo que necesita.
  - Sin entradas: «Reactor vacío. Lo que marques en Commander se guarda aquí hasta que lo liberes.»
  - Con una misión en curso, una línea: «Liberar todo: +9,5 pts a la misión» (antes de Motores y rasgos).
- **Al liberar:** el toast de siempre (`gainText`). Con «Liberar todo», uno con la suma: «+84 ¢ · +3 material · +9,5 pts a la misión». La misión completada, el ascenso de rango y el resto de avisos salen como siempre.
- **Bitácora:** liberar no escribe nada, para no llenarla. Sí escribe la caducidad.
- **Ajustes:** interruptor «Reactor» con la explicación «Lo que marques se guarda en la nave y lo liberas cuando quieras. Cuenta el día en que lo liberas.» Debajo, solo con el reactor encendido, el interruptor «Contador en el botón de Spaceship» («Cuántas cosas esperan en el reactor»), encendido por defecto.

## Datos

Una lista nueva en la nave:

```js
ship.reactor: [
  {id, ref, kind:'task'|'acc'|'habit'|'free', key:'2026-12-10', at:1765400000000,
   ef:1.5, v:1.2, diff:'normal', areas:['Spirit'], title:'Correr 30 min', n:1}
]
```

- `v`: el valor rebajado por el tramo del día marcado (docs/plan-tramos-material.md), fijado al marcar. Es lo que se paga al liberar. En un hábito libre es una lista, un valor por toque.

- `ref`: el id de la tarea, el hábito o la línea del Focus. `key`: el día marcado; en los hábitos, el día de `h.log` y `h.g`. `at`: cuándo se marcó.
- `ef`, `diff`, `areas` y `title` son una copia al marcar. Si la tarea se borra o se poda del historial antes de liberarla, la entrada se sigue pudiendo liberar: se paga con la copia y, sin nada donde guardar lo pagado, ya no se puede deshacer.
- `n`: toques de un hábito libre (1 en lo demás).
- Al liberar se guarda lo pagado donde se guarda hoy (`x.grant`, `h.g[key]`), con `g.day` = el día en que se libera.
- `store.js` normaliza la lista: entradas bien formadas, `ef` finito ≥ 0, `n` entero ≥ 1, sin ids repetidos, como mucho `REACTOR_KEEP` (500), un tope de seguridad. No recorta a `REACTOR_MAX`, para no tirar sin pagar lo que pasa de 99 durante el día: eso se libera en el cambio de día. Y `settings.reactor` y `settings.reactorCount` (booleanos, `true` por defecto, también en las partidas de antes).

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `REACTOR_DAYS = 7`, `REACTOR_MAX = 99`, `REACTOR_KEEP = 500`. `REACTOR_STATES`: los umbrales, nombres y colores del estado. `reactor` en cada casco de `HULLS`. Novedad del juego `reactor-2026-12`. |
| `core/rewards.js` | Separar en cada función lo que es **marcar** (fecha, `emit('track')`) de lo que es **pagar** (`addW`, `earn`, `onComplete`). `grantTask`, `checkHabit` y `tapFree` llaman a las dos con el reactor apagado, y solo a marcar con él encendido. `uncheckHabit` y `untapFree` pasan a usar `g.day` en `unearn` (hoy usan el día marcado `k`, que ya no tiene por qué coincidir). |
| `core/reactor.js` (nuevo) | `stow(x, kind, key)`, `unstow(ref, key)`, `releaseEntry(id)`, `releaseAll()` y `expireReactor(t)`. Sin DOM ni imports de `ui/`, como el resto de `core/`. |
| `core/day.js` | `processDays()` llama a `expireReactor(t)`. |
| `ui/actions.js` | `completeTask()` y el marcado de hábitos: toast «Al reactor» si se guardó. Acciones `releaseReactor(id)` y `releaseReactorAll()`. |
| `ui/rows.js` | `taskFolded()` y el tiempo a la vista miran también el `at` de la entrada pendiente. |
| `features/focus.js`, `features/review.js` | El toast cuando va al reactor. |
| `ui/ship-view.js` | La tarjeta «Reactor», con el nombre del reactor del casco y su estado. |
| `ui/settings.js`, `index.html` | El interruptor, con el aviso al apagarlo, y el del contador. |
| `ui/mode.js`, `index.html` | El contador en el botón de Spaceship y en la pestaña Nave, siempre que haya cosas y no haya una señal esperando (con señal manda «Señal»): `reactorBadge()` y `reactorBadgeShown()` en `core/reactor.js`. |
| `store.js` | `ship.reactor` y `settings.reactor`. |

## Novedad del juego

`reactor-2026-12`, tipo `settings`:

- «Nuevo: el reactor. Con él, lo que marcas en Commander se guarda en la nave y lo liberas cuando quieras, de uno en uno o todo a la vez.»
- «Si prefieres cobrar al marcar, como antes, apágalo en Ajustes › Reactor.»

## Pruebas (`test/reactor.test.js`)

- **Apagado:** marcar paga como siempre y el reactor sigue vacío.
- **Encendido, tarea:** marcar no cambia monedero, méritos, módulos, misión ni actividad, pero la tarea queda hecha y sale el aviso `track`. Liberar paga lo mismo que pagaría marcar ese día y guarda `x.grant` con `g.day` = hoy.
- **Cuenta al liberar:** una tarea marcada ayer y liberada hoy suma a la actividad de hoy, al libro de hoy y a la misión de hoy.
- **Ef fijado al marcar:** cambiar la dificultad después no cambia los puntos de la entrada.
- **Desmarcar pendiente:** quita la entrada y no toca nada más. **Desmarcar liberada:** devuelve lo pagado, del día en que se liberó.
- **Hábito:** marcar y liberar, desmarcar antes y después de liberar, con el `unearn` del día en que se liberó.
- **Hábito libre:** varios toques forman una entrada con `n`. Liberarla da lo mismo que esos toques ahora. Toques después de liberar forman otra entrada de extras. −1 quita primero los pendientes.
- **Hábito negativo:** el daño es inmediato y no pasa por el reactor.
- **Rasgos:** «Ruta de hábitos» y «Ruta de encargos» usan el tipo de la entrada; la Ventana de lanzamiento, lo primero que se libera ese día.
- **Liberar todo:** en orden de marcado. Si la misión se completa a mitad, lo que queda sigue pagando ¢, material y méritos sin avance.
- **Elemento borrado:** la entrada se libera con la copia.
- **Caducidad:** las de más de `REACTOR_DAYS` y las que pasan de `REACTOR_MAX` se liberan solas en el cambio de día, con su entrada en la bitácora. Al cargar la partida no se recorta a `REACTOR_MAX`.
- **Contador:** `reactorBadge()` da 0 con el reactor o el contador apagados, y `reactorBadgeShown()` lo esconde en los botones de Spaceship y en la pestaña Nave cuando hay una señal esperando.
- **Nombre del reactor:** la tarjeta muestra el del casco montado; al cambiar de casco cambia el nombre y las entradas siguen ahí. Un casco sin `reactor` muestra «Reactor».
- **Estado del reactor:** «En reposo» con 0 pts, «Estable» hasta 10, «Cargado» hasta 30 y «A plena potencia» desde ahí, con su color.
- **Apagar el ajuste:** libera todo.
- **Desgaste:** un hábito marcado y pendiente no cuenta como fallado en `decayDay`.
- **`store.js`:** descarta entradas mal formadas y normaliza `settings.reactor`.
- `npm test` completo.

## Al implementarlo

- **Con los tramos** (docs/plan-tramos-material.md): el tramo se cuenta al marcar, en el día marcado (`cmd.marked`), y la entrada guarda su valor `v`. Al liberar se paga con ese `v`. La barra de material se llena al liberar. Al deshacer algo liberado, el tramo se resta del día marcado (`g.mk`) y lo demás del día en que se liberó (`g.day`).
- **Pagar** son funciones aparte en `core/rewards.js`: `payTask`, `payHabit`, `payFreeFirst` y `payFreeExtra`. Marcar (`grantTask`, `checkHabit`, `tapFree`) llama a una de ellas o a `stow`/`stowTap` según el ajuste.
- **Toques extra liberados otro día:** guardan ese día en `more[i].day`, para que −1 reste del libro y de la misión del día correcto.
- **Acciones rápidas del Focus:** la línea guarda `doneOn` al marcar (lo conserva `store.js`), para no pagarla dos veces si sigue en el reactor.
- **La bitácora** tiene un tipo nuevo, `reactor`, para la caducidad. Si se libera por pasar de `REACTOR_MAX`, el título dice «de las más antiguas».
- **Apagar el ajuste** pide un segundo toque en el mismo interruptor (8 s), con el aviso debajo, y entonces lo libera todo.
- **Los totales** de la tarjeta van con una décima; cada fila, con dos (0,08 pts).

## Decisiones tomadas

1. **Cuenta el día en que se libera**, no el día en que se hizo: es más fácil de entender.
2. **De uno en uno**, con «Liberar todo» como opción.
3. **Sin tope por equilibrio:** no hace falta sin urgentes ni rapidez (docs/plan-sin-urgentes.md). El tope y la caducidad son solo para el tamaño de la partida. Contra reloj y la carrera de Aquerón sí miran el día en que se marcó (punto 3 de docs/plan-urgentes.md).
4. **Marcar sigue siendo marcar:** rachas, desgaste, TaskHero y la pareja no esperan al reactor.
5. **Se guardan 7 días y como mucho 99 entradas** (`REACTOR_DAYS`, `REACTOR_MAX`; antes eran 14 y 200). Lo que pasa de ahí se libera en el cambio de día.
6. **El contador del botón de Spaceship** se puede apagar en Ajustes; viene encendido.
