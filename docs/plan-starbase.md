# Starbase: el puerto como tercer modo

> La pestaña Spaceship tenía demasiadas cosas. Lo que solo se usa atracado en un puerto se muda a un modo propio, **Starbase**, junto a Commander y Spaceship.

## Qué cambia

### Tres modos en la navegación

- **Commander**: el día (hábitos, tareas, Protocolo Forster).
- **Spaceship**: la nave. Pestañas Nave, Alianza, VR Training y Contabilidad, como antes.
- **Starbase**: el puerto del sistema en el que está la nave.

El botón está en la cabecera (sm+) y en la barra inferior del móvil. La app recuerda Starbase como última vista al abrir, y el ajuste «Empezar siempre en Commander» también la cubre.

### Qué hay en Starbase

Tres pestañas. Se recuerda la última abierta.

1. **Astillero**: los módulos (construir y mejorar) y, debajo, los **cascos**. El Muelle ya no es una pestaña aparte: cuando todos los módulos estén al máximo, el Astillero sigue sirviendo para cambiar de casco.
2. **Mercado**: igual que antes.
3. **Tripulantes**: los candidatos de la semana, con las literas ocupadas («Literas ocupadas: 1/3»), para saber si cabe alguien sin cambiar de modo.

Encima va el monedero, como en Spaceship. Sin dibujo: llegará con la Base.

### Qué queda en Spaceship › Nave

- El reactor, el esquema de la nave (con la reparación en la ficha de cada módulo) y la situación táctica.
- La **situación táctica** ya no tiene pestañas: es el tablón de misiones o la misión en curso (o el salto, o el cambio de casco).
- La tripulación a bordo y la hoja de servicios.

Los enlaces que llevaban a las pestañas de antes llevan ahora a Starbase: «Mejorar en el astillero» en la ficha de un módulo, y «Litera libre · ver candidatos».

## Cuándo está abierto el puerto

| Situación | Starbase | Astillero | Mercado y tripulantes |
|---|---|---|---|
| Atracado en un sistema con puerto | Abierta | Sí | Sí |
| **Cambiando de casco** | Abierta | No | **Sí** |
| De misión | «Estás fuera del puerto…» | No | No |
| En un salto | «Estás fuera del puerto…» | No | No |
| En Aquerón (sin puerto), también de misión | «Aquí no hay puerto…» | No | No |

Los cascos solo salen en el Sistema Madre, como antes.

### Cambio de regla: el puerto sigue abierto mientras se cambia de casco

Antes, el cambio de casco contaba como estar fuera: no había mercado, astillero ni tripulantes nuevos. Ahora la nave está en el muelle orbital del propio sistema y el puerto sigue abierto para el **mercado** y la **tripulación**, para que haya algo que hacer mientras se espera:

- Se puede comprar y vender, contratar y despedir.
- Quien termina un contrato cancelado se marcha como si la nave estuviera atracada (antes se quedaba a bordo sin contrato hasta el final del cambio).
- El **astillero** sigue cerrado: los módulos se mejoran cuando la nave sale del muelle. El tablón también sigue congelado y no se aceptan misiones ni viajes.

En el código:

- `CONTRACT_KINDS.refit.port = true` y `portKept(c)` en `config.js`.
- `portOpen()` en `core/missions.js`: mercado y tripulación. `inPort()` sigue siendo el astillero y el tablón.
- `portClosed()` en `core/missions.js`: por qué Starbase no se puede usar (`'away'`, `'noport'` o `null`).
- `crewPayroll` (`core/crew.js`) usa `portKept` para decidir si quien acaba contrato se marcha.

## Dónde está el código

- `public/js/ui/starbase-view.js`: la vista, sus pestañas, el astillero y el mercado.
- `public/js/ui/crew-view.js`: `renderCrew` (a bordo, en Spaceship) y `renderCands` (candidatos, en Starbase).
- `public/js/ui/dock-view.js`: los cascos, dentro del Astillero, y el panel del muelle orbital en la situación táctica.
- `public/js/ui/mode.js`: el modo `'starbase'`.
- `test/starbase.test.js` y los tests del final de `test/refit.test.js`.

## Partidas y preferencias de antes

- La partida no cambia: Starbase solo reordena la vista.
- La pestaña del panel del Sistema Madre que se recordaba (`spaceship-commander:home`) sirve para elegir la de Starbase la primera vez. `dock` pasa a Astillero y `missions`, que se queda en Spaceship, también.
- Una novedad (`starbase-2026-12`) lo explica en la bitácora.

## Pendiente

- Revisar `docs/plan-base.md` con Starbase: la Base iría como una pestaña más de Starbase, solo en el Sistema Madre, y no como sexta pestaña del panel del Sistema Madre, que ya no existe.
- Un aviso en el botón Starbase (candidatos nuevos, el cambio de casco terminado), si hace falta.
