# Rutina de salto

Durante un salto (docs/plan-viajes.md) no hay misión, así que con el reactor (docs/plan-reactor.md) convenía guardarlo todo y soltarlo al llegar: la primera misión podía salir casi hecha. Ahora lo que se marca en el salto tiene su propio destino, una barra que da beneficios por el camino.

## La regla

- Lo que se marca durante un salto llena la barra **«Rutina de salto»**, con el reactor encendido o apagado. Cuenta al **marcar**, no al liberar.
- Cada **15 puntos** (`WORK_PTS`) dan **un beneficio al momento**, con su relato en la bitácora. Como mucho **4 por salto** (`WORK_MAX`).
- Sale al azar entre los que sirven y **sin repetir**. Si no queda ninguno útil, da material.
- Lo marcado en el salto paga como siempre (¢, material, méritos, reparación), pero **no avanza misiones ni capítulos**, aunque se libere al llegar.
- **Lo que sobra** al llegar, sea una barra a medias o lo que pasa de 60 puntos, da **5 ¢ por punto** (`WORK_LEFT_MC`), con su línea en el informe de llegada y su categoría en Contabilidad.
- **Desmarcar** baja la barra. El beneficio se conserva y ese tramo no vuelve a pagar.
- El repaso de un día anterior a zarpar no cuenta para la barra, y al liberarlo avanza misiones como siempre.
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
- `ship.contract.work = {pts, got}`: puntos marcados en el salto y beneficios dados.
- `jump`: el id del salto, en la entrada del reactor y en lo pagado (`x.grant`, `h.g[día]` y sus toques extra). `addMissionEffort` lo descarta. Los toques de un hábito libre de antes y de durante el salto van en entradas distintas.
- `ship.deal`: estudio del destino sin gastar. `offerMc()` da la paga con él y `onAccepted()` lo gasta.
- Lo que ya estaba en el reactor antes de este cambio no lleva `jump` y avanza misiones como antes.

Tests: `test/shipwork.test.js`.
