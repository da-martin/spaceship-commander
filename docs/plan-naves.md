# Diseños de nave

El jugador podrá cambiar el aspecto de su nave por otros cascos. Un casco solo cambia el dibujo: la nave sigue teniendo los mismos módulos (puente, motores, bodega, comunicaciones, camarotes y las cuatro cápsulas), y cada módulo sigue creciendo con su nivel y apagándose con su estado como ahora en `shipArt()` (`public/js/ui/ship-view.js`).

Los bocetos están en el lienzo «Diseños de nave»: https://claude.ai/artifact/Y2Pk3crcCFAMcabgQKXw7t. Todos usan la paleta de la nave actual (casco azul marino, bordes `#4fd0e8`).

El casco con el que empieza todo comandante se llama **Faro**. Es el nombre del modelo, no el de la nave: el nombre propio que el jugador pone en Ajustes (`state.ship.name`, «Tu nave» por defecto) no cambia con el casco.

Por ahora los cascos no tienen ventajas ni desventajas: todos funcionan igual que el Faro (ver «Por decidir»).

## Cascos que se desbloquean

| Casco | Se desbloquea | Dónde se comprueba |
|---|---|---|
| Halo | Al acabar la historia del Umbral (`umbral`, homenaje a Interstellar) | Último capítulo de `story[]` del sistema |
| Bastión | Al acabar la historia de Canopo (`canopo`, homenaje a Dune) | Último capítulo de `story[]` del sistema |
| Tridente | Al acabar la historia de Betelgeuse (`betelgeuse`, homenaje a Blade Runner) | Último capítulo de `story[]` del sistema |
| Arca | Al acabar la historia de Zeta Reticuli (`zeta`, homenaje a Alien) | Último capítulo de `story[]` del sistema |
| Halcón | Al superar el rango de Capitán de fragata, es decir, al llegar a Capitán de navío (2400 XP en `RANKS`, `config.js`) | Rango del comandante |
| Fantasma | Igual que el Halcón | Rango del comandante |

Las historias son de toda la alianza (docs/plan-viajes.md), así que acabar una desbloquea su casco a cada miembro que la haya completado.

## Bocetos sin asignar

Están en el lienzo pero todavía no tienen forma de conseguirse: Ballena, Mantarraya, Aguja, Luciérnaga y las dos variantes, Gusano (del Bastión) y Peregrino (del Halo).

## Cambiar de casco

### Dónde y cuándo

- Solo en el **Sistema Madre**, en el astillero.
- No se puede empezar durante una misión, un salto ni fuera del Sistema Madre.

### Cuánto tarda: el reacondicionamiento

El cambio no es inmediato. La nave pasa unos días en dique seco, para crear anticipación y que el casco nuevo se sienta como un logro.

- Funciona como un salto: un contrato de reacondicionamiento sin cuota que dura los días del cambio (tabla de abajo).
- Cada día llega a la bitácora un fragmento («Día 1: los técnicos retiran las placas del casco…»), como los `travel[]` de los saltos (docs/plan-viajes.md). Al terminar llega un informe grande que enseña la nave con el casco nuevo por primera vez.
- Mientras dura no se pueden aceptar misiones ni viajar. Las tareas y los hábitos siguen dando ¢, y la tripulación sigue cobrando su sueldo (el aviso de impago de Contabilidad lo tiene en cuenta como cualquier otro día).
- La tripulación y los módulos se conservan con su nivel y su estado.

### Cuánto cuesta

| Cambio | Precio | Tiempo |
|---|---|---|
| Halcón o Fantasma (por rango), la primera vez | 800 ¢ | 2 días |
| Halo, Bastión, Tridente o Arca (por historia), la primera vez | 1500 ¢ | 2 días |
| Volver a un casco que ya tienes (el Faro incluido) | 150 ¢ | 1 día |

- Desbloquear un casco no basta: hay que pagarlo la primera vez que se monta. Desde entonces es tuyo.
- Los de historia cuestan más porque piden acabar un sistema concreto; 1500 ¢ es más que el último nivel de un módulo (1000 ¢).
- Es un gasto de astillero: lo abarata el Taller (`yardMult`) y se anota en el libro de cuentas como `yard`.

## Por decidir

- **Ventajas y desventajas de cada casco.** Se propuso que cada uno tuviera una ventaja pequeña con su precio (más o menos lo que da un nivel de módulo, sin ninguno mejor en todo) y se dejó para pensarlo mejor. Una idea para las desventajas: que un casco apague un módulo mientras se lleva, sin perder su nivel (nunca los Camarotes, por la tripulación). Quitar módulos de verdad al cambiar se descartó: castigaría el progreso hecho.
- **Viajes de la alianza durante el reacondicionamiento:** qué pasa si la alianza zarpa con tu nave en dique seco. Propuesta: no dejar empezar el cambio mientras haya un viaje en votación.
- Si se puede cancelar el reacondicionamiento a medias y si se devuelve algo.
- Qué hacer con los bocetos sin asignar (otros logros, el mercado de algún sistema o quitarlos).
