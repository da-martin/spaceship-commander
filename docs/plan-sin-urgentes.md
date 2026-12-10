# Fuera las misiones urgentes y la bonificación de rapidez

Se quitan dos reglas de las misiones: las **misiones urgentes** y la **bonificación de rapidez**. Las pagas de las misiones no cambian.

Es el paso previo al hangar de esfuerzo (docs/plan-hangar.md).

## Por qué

Las dos premian el ritmo, no el esfuerzo:

- **Urgentes:** pagan un 50 % más (`URGENT_BONUS`) por reunir la cuota en 1 o 2 días.
- **Rapidez:** +25 % de ¢ (`SPEED_BONUS`) por terminar dentro de la ventana de la misión (`window`, `bonusAt`). La ventana está calibrada a 10 puntos al día.

Quien marca muchos hábitos triviales llega sin problema a las dos y cobra bastante más que quien juega con normalidad.

Además, con el hangar el esfuerzo cuenta el día en que se aplica. Con plazos o con bonificación de rapidez, guardar varios días y aplicarlo todo justo después de aceptar una misión daría ventaja. Sin ellos, aplicar de golpe o día a día da lo mismo.

## La regla

- Todas las misiones del tablón son **sin plazo** (`kind:'open'`): una distancia fija en puntos según el tamaño, y terminan al reunir la cuota o al abandonarlas.
- **No hay bonificación de rapidez**, tampoco en los capítulos en grupo de la alianza.
- **Pagas sin cambios:** la recompensa base de las misiones sin plazo y de los capítulos se queda como está. Bodega, Navegación y la especialidad del casco siguen aplicándose igual.
- **Motores:** se queda con el +6 % de avance por nivel. Desaparece «urgentes de hasta 1 día más».
- **Reputación:** solo se daña al no poder devolver un Anticipo al abandonar (docs/plan-anticipo.md). Sus efectos no cambian: la señal llega a la mitad. Se quita «y no hay misiones urgentes» de todos los textos.
- **Hoja de servicios:** desaparecen las urgentes fallidas.

## Partidas guardadas

- **Ofertas urgentes en el tablón:** se quitan al cargar (`store.js`). No estaban aceptadas, así que no se pierde nada. El hueco se llena con la señal de siempre.
- **Urgente en curso:** termina con su plazo, su cuota y su paga, pero sin castigo. Si expira, cobra la parte hecha, como cualquier misión `run`, y la reputación no se daña. Para eso basta con que `store.js` le ponga `urgent:false`. El tipo `run` (`hasDeadline`) se mantiene para esa misión y para el salto y el muelle orbital, que también tienen plazo.
- **Misión sin plazo en curso con `bonusAt`:** pierde la bonificación (`store.js` descarta `bonusAt` y `window`). La novedad del juego lo explica.
- **Crónica:** las entradas antiguas con `fast:true` siguen mostrando «a tiempo para la bonificación». Las nuevas ya no lo llevan.
- **`stats.urgentFails`:** se deja de normalizar y se pierde. No se muestra en ningún otro sitio.

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | Fuera `URGENT_P`, `URGENT_TTL`, `URGENT_BONUS`, `SPEED_BONUS`, `STORY_WINDOW` y `STORY_FINAL_WINDOW`. `REP_DAYS` se queda (Anticipo). Descripción de Motores: «+6% de avance en misión por nivel». El comentario de `SIZES` deja de hablar de la bonificación (`days` sigue sirviendo para los materiales en `rollMats`). Novedad del juego `no-urgent-2026-12`. |
| `core/missions.js` | `genOffer()` pasa a ser `genOpenOffer()`; los que llaman a `genOffer` llaman a esta. `pickMission()` pierde el parámetro `urgent`. Fuera `avgDaily()`, que solo calculaba la cuota de las urgentes, y `failUrgent()`; `damageRep()` se queda. `finishContract(frac)` sin `fast`. `genOpenOffer()` y `contractFrom()` dejan de poner `window` y `bonusAt`. `checkContractEnd()` pierde la rama urgente. Las ofertas dejan de llevar `urgent`. |
| `core/ship.js` | `finishIfDone()` sin `fast` ni su línea en la bitácora. Fuera `maxDays()`. |
| `core/chapters.js` | El capítulo en grupo sin `window` ni `fast`. Fuera `chapterWindow()`. |
| `core/travel.js`, `core/refit.js` | Fuera `urgent:false` del contrato. |
| `ui/ship-view.js` | Fuera `URGENT_CHIP`, la línea de la bonificación bajo la barra (`bonusAt`), «+25 % si llegas en N días» en las ofertas, el aviso de fallo de las urgentes, la recompensa «urgente: si falla…» y «urgentes de hasta N días» en los Motores. El texto de la reputación queda en «la señal llega a la mitad». |
| `ui/actions.js` | `abandonContract()` sin la rama urgente. |
| `ui/alliance-view.js` | `quotaTxt()` sin la bonificación. |
| `ui/crew-view.js` | La hoja de servicios sin urgentes fallidas. |
| `store.js` | Quita las ofertas con `urgent:true` del tablón. Pone `urgent:false` al contrato en curso. Descarta `window` y `bonusAt`. `normStats()` sin `urgentFails`. |
| Comentarios | `core/hulls.js` y `core/abilities.js` hablan de urgentes: pasan a hablar de misiones con plazo o desaparecen. |
| `docs/` | `plan-tablon-acumulativo.md` (sección «Misiones urgentes»), `plan-misiones.md` (bonificación de rapidez), `plan-viajes.md`, `plan-naves.md` y `plan-misiones-rutas.md`: una nota que apunte aquí donde hablen de urgentes o de rapidez. |

El indicador `open` de las misiones del catálogo (`missions.js`, `systems/`) solo servía para elegir las urgentes. Se queda sin uso. Se puede quitar más adelante, sin prisa: el contenido no cambia.

## Novedad del juego

`no-urgent-2026-12`, tipo `mission`:

- «Ya no hay misiones urgentes. Todas las misiones del tablón son sin plazo.»
- «Se acaba la bonificación de rapidez, también en los capítulos en grupo. Las pagas no cambian.»
- «Los Motores siguen dando +6 % de avance por nivel.»
- «Si tienes una urgente en curso, termina con su plazo, pero si expira cobras la parte hecha y la reputación no se daña.»

## Pruebas

- `test/missions.test.js`: el tablón nunca genera urgentes, tampoco con buena reputación ni con el barrido. Ninguna oferta lleva `window` y ningún contrato lleva `bonusAt`.
- `test/open.test.js`: completar una misión sin plazo cobra lo mismo tarde o pronto, sin `fast` en la recompensa ni en la bitácora. Se quitan o adaptan los casos de la bonificación.
- `test/group-chapters.test.js`: el capítulo en grupo no lleva `window` y paga lo mismo tarde o pronto.
- `test/store.test.js`: una partida con una oferta urgente en el tablón la pierde. Una urgente en curso queda con `urgent:false` y, al expirar, cobra la parte hecha sin dañar la reputación. Se descartan `bonusAt` y `window`.
- `test/abilities.test.js`, `test/threats.test.js`, `test/jump.test.js`, `test/hulls.test.js`, `test/crew.test.js`, `test/route.test.js`, `test/traits.test.js`: adaptar donde usen `urgent`, `bonusAt` o `SPEED_BONUS`.
- `npm test` completo.

## Decisiones tomadas

1. **Las pagas no se tocan.** Los ingresos por misiones bajan sobre todo para quien llegaba siempre a la bonificación o hacía urgentes.
2. **Se quita también la rapidez de los capítulos en grupo**, por coherencia.
3. **La urgente en curso termina sin castigo**, en lugar de quitarla al cargar.

## Por decidir

- **Motores:** pierde la mitad de su ventaja. Se puede dejar así, subir el avance por nivel (por ejemplo, del 6 % al 8 %) o darle otra ventaja. Este plan lo deja como está.
