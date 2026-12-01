# Diseños de nave

El jugador podrá cambiar el aspecto de su nave por otros cascos. Un casco solo cambia el dibujo: la nave sigue teniendo los mismos módulos (puente, motores, bodega, comunicaciones, camarotes y las cuatro cápsulas), y cada módulo sigue creciendo con su nivel y apagándose con su estado como ahora en `shipArt()` (`public/js/ui/ship-view.js`).

Los bocetos están en el lienzo «Diseños de nave»: https://claude.ai/artifact/Y2Pk3crcCFAMcabgQKXw7t. Todos usan la paleta de la nave actual (casco azul marino, bordes `#4fd0e8`).

El casco con el que empieza todo comandante se llama **Faro**. Es el nombre del modelo, no el de la nave: el nombre propio que el jugador pone en Ajustes (`state.ship.name`, «Tu nave» por defecto) no cambia con el casco.

Los cascos no tienen ventajas ni desventajas: todos funcionan igual que el Faro.

## Cascos que se desbloquean

| Casco | Se desbloquea | Dónde se comprueba |
|---|---|---|
| Halo | Al acabar la historia del Umbral (`umbral`, homenaje a Interstellar) | Último capítulo de `story[]` del sistema |
| Bastión | Al acabar la historia de Canopo (`canopo`, homenaje a Dune) | Último capítulo de `story[]` del sistema |
| Tridente | Al acabar la historia de Betelgeuse (`betelgeuse`, homenaje a Blade Runner) | Último capítulo de `story[]` del sistema |
| Arca | Al acabar la historia de Zeta Reticuli (`zeta`, homenaje a Alien) | Último capítulo de `story[]` del sistema |
| Halcón | Al superar el rango de Capitán de fragata, es decir, al llegar a Capitán de navío (2400 XP en `RANKS`, `config.js`) | Rango del comandante |
| Sombra | Igual que el Halcón | Rango del comandante |

Las historias son de toda la alianza (docs/plan-viajes.md), así que acabar una desbloquea su casco a cada miembro que la haya completado.

## Bocetos sin asignar

Están en el lienzo pero todavía no tienen forma de conseguirse: Ballena, Mantarraya, Aguja, Luciérnaga y las dos variantes, Gusano (del Bastión) y Peregrino (del Halo).

## Cambiar de casco

### Dónde y cuándo

- Solo en el **Sistema Madre**, en el astillero.
- No se puede empezar durante una misión, un salto ni fuera del Sistema Madre.
- Tampoco mientras la alianza tenga un viaje en votación: así la alianza nunca zarpa con la nave en el muelle orbital.

### Cuánto tarda: el muelle orbital

El cambio no es inmediato. La nave pasa unos días en el **muelle orbital**, para crear anticipación y que el casco nuevo se sienta como un logro.

- Funciona como un salto: un contrato de reacondicionamiento sin cuota que dura los días del cambio (tabla de abajo).
- Cada día llega a la bitácora un fragmento («Día 1: los técnicos retiran las placas del casco…»), como los `travel[]` de los saltos (docs/plan-viajes.md). Al terminar llega un informe grande que enseña la nave con el casco nuevo por primera vez.
- Mientras dura no se pueden aceptar misiones ni viajar. Las tareas y los hábitos siguen dando ¢, y la tripulación sigue cobrando su sueldo (el aviso de impago de Contabilidad lo tiene en cuenta como cualquier otro día).
- La tripulación y los módulos se conservan con su nivel y su estado.
- **Se puede cancelar** en cualquier momento, también al volver a un casco que ya has llevado. Volver a montar el casco anterior tarda **lo mismo que llevaba el cambio, en horas completas, con un mínimo de 1 hora y un máximo de 8**:
  - Las horas que llevaba se redondean hacia arriba: a los 20 minutos, tardas 1 hora; a las 7 h 30 min, tardas 8.
  - Nunca menos de 1 hora (aunque se cancele en el mismo minuto) ni más de 8: a las 20 horas, tardas 8.
  - Es decir, `min(8, max(1, ceil(horas que llevaba)))`.
  - Antes de cancelar sale una confirmación con ese tiempo: «Tardaremos 3 h en volver a montar tu casco anterior. No se devuelven los ¢: el casco nuevo queda pagado».
  - Mientras se vuelve, la nave sigue en el muelle orbital: no se pueden aceptar misiones ni viajar. Al terminar llega una entrada a la bitácora.
  - No se devuelve nada de lo pagado, pero un casco nuevo queda comprado: más adelante se puede montar sin volver a pagarlo (tabla de abajo).

### Qué se ve en la nave: despiece en el anillo

Mientras dura el cambio, el dibujo de la nave (`shipArt()` en `public/js/ui/ship-view.js`) pasa a una escena propia del muelle orbital. Es la propuesta 5 del lienzo «Escena del dique seco»: https://claude.ai/artifact/B1bEPENwmD2rhYk9kUTU7b#artboard-Combinada

- **Fondo:** el del Sistema Madre en el sistema (`homeBackdrop`), con el planeta en la esquina.
- **Anillo de atraque** alrededor de la nave. Se va llenando en el sentido del reloj, desde arriba, en cian: es el progreso del cambio (horas que llevas / horas que dura).
- **Nave desmontada:** el casco nuevo en el centro y los módulos de siempre separados de él. Las cuatro cápsulas las sostienen cuatro brazos que salen del anillo; el puente y los motores flotan solos, moviéndose un poco. Cada módulo va unido a su sitio en el casco con una línea discontinua.
- **Tres drones** recorren el anillo con una luz que parpadea.
- Luces bajas y motores apagados, como en el sistema.
- **Al cancelar** todo pasa a ámbar y va al revés:
  - En el centro vuelve el casco anterior, y del nuevo solo queda un contorno tenue.
  - Los brazos empujan las cápsulas hacia el casco.
  - El arco cian se apaga y un arco ámbar avanza contra el reloj con el progreso de la vuelta.
  - Los drones giran en sentido contrario.
- Al lado de la nave, la etiqueta de estado (`shipStatus`) dice «Muelle orbital · Faro → Halcón · faltan 19 h» durante el cambio y «Cancelando · vuelta al Faro · faltan 2 h» al cancelar.
- Con `prefers-reduced-motion`, nada se mueve: el anillo sigue marcando el progreso.

### Cuánto cuesta

| Cambio | Precio | Tiempo |
|---|---|---|
| Halcón o Sombra (por rango), la primera vez | 800 ¢ | 2 días |
| Halo, Bastión, Tridente o Arca (por historia), la primera vez | 1500 ¢ | 2 días |
| Montar un casco ya pagado que aún no has llevado (porque cancelaste su primer montaje) | 150 ¢ | 2 días |
| Volver a un casco que ya has llevado (el Faro incluido) | 150 ¢ | 1 día |

- Desbloquear un casco no basta: hay que pagarlo la primera vez que se monta. Desde entonces es tuyo.
- **El primer montaje de un casco siempre tarda 2 días**, aunque ya esté pagado. El cambio de 1 día solo vale para cascos que ya has llevado. Así cancelar nunca sirve de atajo: empezar un cambio, cancelarlo y volver a pedirlo nunca es más rápido que esperar los 2 días.
- Los de historia cuestan más porque piden acabar un sistema concreto; 1500 ¢ es más que el último nivel de un módulo (1000 ¢).
- Es un gasto de astillero: lo abarata el Taller (`yardMult`) y se anota en el libro de cuentas como `yard`.
