# Rutina de salto

Durante un salto (docs/plan-viajes.md) no hay misión, así que con el reactor (docs/plan-reactor.md) convenía guardarlo todo y soltarlo al llegar: la primera misión podía salir casi hecha. Ahora lo que se marca en el salto tiene su propio destino, una barra que da beneficios por el camino.

## La regla

- Funciona como una misión: lo que se **libera** del reactor durante el salto llena la barra **«Rutina de salto»**. Con el reactor apagado, se llena al marcar. También cuenta lo guardado antes de zarpar, si se libera durante el salto.
- Cada **15 puntos** (`WORK_PTS`) dan **un beneficio al momento**, con su relato en la bitácora. Como mucho **4 por salto** (`WORK_MAX`).
- Sale al azar entre los que sirven y **sin repetir**. Si no queda ninguno útil, da material.
- **Al llegar se libera solo lo marcado durante el salto**: paga lo normal, llena la barra y da los beneficios que toquen. Lo que haces en el salto se queda en el salto. En el reactor solo sigue lo de antes de zarpar, que avanza misiones como siempre.
- Esa liberación **no cansa a la tripulación** (la fatiga salta a los 15 puntos pagados en un día), porque no la elige el jugador.
- El repaso de un día de salto hecho al abrir la app, ya cumplido el plazo, también se queda en el salto.
- **Lo que sobra** al llegar, sea una barra a medias o lo que pasa de 60 puntos, da **5 ¢ por punto** (`WORK_LEFT_MC`), con su línea en el informe de llegada y su categoría en Contabilidad.
- **Deshacer** algo pagado baja la barra. El beneficio se conserva y ese tramo no vuelve a pagar.
- Va por puntos y no por días: un salto por ruta conocida, más corto, da menos.

## Los beneficios

| Beneficio | Da | Cuándo sirve |
|---|---|---|
| Material | +2 del más caro en el destino (al azar si empatan, como en el Sistema Madre) | Siempre |
| Puesta a punto | +10 % de estado al módulo más dañado | Con algún módulo dañado |
| Estudio del destino | +10 % de paga en la primera misión del tablón que se acepte. Los capítulos no lo usan ni lo gastan | Con Antena y sin otro pendiente |
| Tripulación | +10 XP a cada tripulante con contrato | Con alguien trabajando |

Son 2 unidades de material porque una misión corta normal da unas 2 por 30 puntos.

## Datos y código

- `core/shipwork.js`: la barra, los beneficios y sus textos. Los números, en `config.js`.
- `ship.contract.work = {pts, got}`: puntos pagados en el salto y beneficios dados. `addMissionEffort` llama a `workFill` cuando el contrato es un salto, y `undoMissionEffort` resta.
- `releaseJump()` elige lo marcado durante el salto por la hora de la entrada (`at`) y lo libera con `calm`, que no toca la fatiga. Los toques de un hábito libre de antes y de durante el salto van en entradas distintas.
- `ship.deal`: estudio del destino sin gastar. `offerMc()` da la paga con él y `onAccepted()` lo gasta.
- **Primera versión** (unas horas del 23 de diciembre de 2026): la barra se llenaba al marcar, y lo marcado llevaba `jump`, el id del salto. Lo que quede así ya contó: al liberarlo paga, pero ni llena la barra otra vez ni avanza misiones. Las entradas caducan a los 7 días; después se puede quitar.

Tests: `test/shipwork.test.js`.
