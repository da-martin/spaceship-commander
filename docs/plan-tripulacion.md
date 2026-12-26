# Tripulación: una pestaña propia en Spaceship

**Estado: fases 1 y 2 programadas; la 3, pendiente.**

La pestaña Nave es demasiado larga. La tripulación y la cocina se mudan a una pestaña nueva, **Tripulación**, y las Cuentas pasan a vivir dentro de ella.

## El problema, medido

Alto de Nave en un móvil de 390 × 844, con una partida de ejemplo (3 tripulantes, 4 literas, 3 misiones en el tablón):

| Bloque | En puerto | En misión |
|---|---|---|
| Monedero y reactor | 245 px | 245 px |
| Esquema de la nave | 513 | 513 |
| Situación táctica | 1389 | 626 |
| Tripulación | 1272 | 1272 |
| Cocina | no sale | 165 |
| Hoja de servicios (plegada) | 111 | 111 |
| **Total, con márgenes** | **3874 (4,6 pantallas)** | **3297 (3,9)** |

Sin tripulación ni cocina, Nave quedaría en unos 2580 px en puerto y unos 1820 en misión. Medido al terminar las fases 1 y 2, con una partida igual: unos 2460 en puerto y entre 1660 y 1800 en misión, según las misiones que salgan y si la tripulación está cansada.

## Cómo queda

**Spaceship: Nave · Tripulación · Alianza · VR Training**

- **Nave:** monedero, reactor, esquema, situación táctica y hoja de servicios.
- **Tripulación**, con dos subpestañas como las de Starport:
  - **A bordo:** la cocina (cuando toque), la fatiga y las horas extra, los avisos de sueldo y los tripulantes.
  - **Cuentas:** la Contabilidad de ahora, sin cambios por dentro.
- **Starport:** igual. Los candidatos siguen allí, con el enlace desde «Litera libre».

Detalles:

- La pestaña Tripulación está siempre, también con la tripulación aún bloqueada: enseña la pista de ahora.
- La cocina va arriba. Cambia cada día, y debajo de las tarjetas no se vería.
- Con Contabilidad apagada en Ajustes no hay subpestañas: se ve A bordo directamente. El ajuste no cambia y sigue apagado por defecto.
- Se recuerda la última subpestaña abierta.

### Por qué las Cuentas no van a Starport

- Starport se cierra en misión, en un salto y en Aquerón, y los sueldos se siguen cobrando.
- Los gastos que prevé son solo sueldos, y las deudas se pagan en la tarjeta del tripulante.

### Por qué no cinco pestañas

A 360 px de ancho, cada una se queda en unos 63 px, y Nave aún tiene que llevar el chip «Señal» o el contador del reactor. Con cuatro se quedan en 82, como ahora.

En el móvil, cada pestaña mide según su texto, VR Training se llama **VR** y los puntos de Tripulación y Alianza van detrás del texto, en la misma línea. Así no se montan sobre las letras ni a 320 px con el chip «Señal».

## En misión

La pestaña está en el mismo sitio en puerto, en misión, en un salto y en Aquerón. Lo que se usa durante la misión se queda en Nave.

| | Nave | Tripulación › A bordo |
|---|---|---|
| **En puerto** | Tablón de misiones | Fatiga, avisos de sueldo, tripulantes y «Litera libre · ver candidatos» |
| **En misión** | Progreso, amenazas, señales y habilidades, con su botón «Usar» | La cocina, fatiga, avisos de sueldo y tripulantes |

Las reglas no cambian: fuera del puerto no se contrata ni se despide, pero sí se cancela un contrato, se paga una deuda o se pagan horas extra.

**Tripulación cansada:** las habilidades dejan de funcionar y el botón que lo arregla queda en otra pestaña. Por eso, solo en ese caso, sale una línea junto a las habilidades, en Nave: «Tripulación cansada · Pagar horas extra (33 ¢)». Sin ¢ suficientes, el botón sale desactivado y dice cuántos faltan. Hace lo mismo que el de A bordo.

## Avisos

Hoy el aviso de impago se ve en Nave, y el punto rojo solo sale con Contabilidad encendida. Al salir de Nave hace falta un punto que no dependa del ajuste:

| Qué pasa | Pestaña Tripulación | Botón Spaceship |
|---|---|---|
| Un sueldo no va a llegar | Rojo | Rojo |
| Un sueldo llega solo si ganas lo de siempre | Ámbar | No |
| Tripulación cansada | Ámbar | No |

- El rojo manda sobre el ámbar.
- El ámbar no sale en el botón Spaceship: cansarse es normal un día de mucho esfuerzo, y no debe reclamar atención desde Commander.
- El punto de la pestaña se esconde dentro de Tripulación, y el del botón, dentro de Spaceship, como ahora.
- El color no va solo: la pestaña lleva también un texto para el lector de pantalla.
- La cocina no enciende ningún punto. Es una regla de [plan-cantina.md](plan-cantina.md).

## Fases

1. **Pestaña Tripulación:** A bordo, la cocina, los puntos de aviso y la línea de tripulación cansada en Nave.
2. **Cuentas** como subpestaña. Desaparece la pestaña Contabilidad.
3. **Aligerar el tablón**, que pasa a ser lo más largo de Nave: plegar los textos de ayuda fijos y dejar cada misión en título, esfuerzo, pago y etiquetas, con el detalle al tocarla.

Las fases 1 y 2 van en el mismo PR, para no mover las cosas de sitio dos veces. La 3 va aparte, con su propio diseño ([plan-tablon-ligero.md](plan-tablon-ligero.md)), porque cambia cómo se eligen las misiones.

## En el código (fases 1 y 2)

- **`public/index.html`:** botón `data-stab="crew"` en `#shipTabs`, en lugar de `#booksTab`, y `<main id="crew-view">` con las dos subpestañas. Se mudan allí la sección de la tripulación, `#galleyPanel` y `#booksBody`, con los mismos ids.
- **`ui/mode.js`:** la vista `'crew'` en `SHIP_TABS`, en la pestaña recordada (`STABKEY`) y en `setMode`. `setMode('books')` pasa a abrir Tripulación › Cuentas, o A bordo si el ajuste está apagado.
- **`store.js`:** `'crew'` en `GAME_VIEWS`. `'books'` se queda, porque puede estar guardada como última vista.
- **`ui/crew-tabs.js`:** las subpestañas y qué punto sale en cada sitio, sin DOM. `core/forecast.js` (`crewAlert`) decide el color.
- **`ui/crew-view.js`:** pinta la vista y sus subpestañas, con el teclado de `ui/tabkeys.js`. `renderCrew` y `renderGalley` salen de `renderShip` (`ui/ship-view.js`), que solo pinta Nave.
- **`ui/books-view.js`:** `renderBooks` pinta si la subpestaña está abierta. `paintDots` pasa a `ui/crew-view.js` (`paintCrewDots`) y deja de depender de `showLedger`.
- **`ui/ship-view.js`:** la línea de tripulación cansada, junto a `abilityCards`.
- **`ui/settings.js`:** al apagar Contabilidad con Cuentas abierta, se vuelve a A bordo.
- **Textos:** «Se paga en Nave › Tripulación» (`books-view.js`) pasa a «Tripulación › A bordo».
- **`config.js`:** una novedad en `UPDATES` que explique dónde está cada cosa. Las novedades antiguas no se tocan.
- **Otros planes:** poner al día `plan-starport.md`, `plan-contabilidad.md` y `plan-cantina.md`.

### Partidas y preferencias de antes

La partida no cambia. Quien tuviera Contabilidad como última vista o última pestaña abre Tripulación › Cuentas.

## Cómo se comprueba

- **HTML:** `crewList`, `galleyPanel` y `booksBody` están en `crew-view` y no en `spaceship-view`. El test de `starport.test.js` que espera `crewList` en Spaceship se ajusta.
- **Vistas:** `'crew'` es parte del juego, se recuerda al abrir y vuelve a Commander con «Empezar siempre en Commander» (`store.test.js`, `starport.test.js`).
- **Última vista `'books'`:** abre Cuentas con el ajuste encendido y A bordo con el ajuste apagado.
- **Puntos:** rojo, ámbar y ninguno, con Contabilidad encendida y apagada.
- **Tripulación cansada:** la línea sale en misión solo si está cansada, y desaparece al pagar.
- **En el navegador:** a 320, 360, 390 y 1280 px, en puerto, en misión y en un salto. Volver a medir el alto de Nave.
- `npm test` entero.

## Decidido

- La segunda subpestaña se llama **Cuentas** en todos los tamaños. En Ajustes, el interruptor sigue siendo Contabilidad.
