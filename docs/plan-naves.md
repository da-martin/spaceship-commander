# Diseños de nave

El jugador podrá cambiar el aspecto de su nave por otros cascos. Un casco solo cambia el dibujo: la nave sigue teniendo los mismos módulos (puente, motores, bodega, comunicaciones, camarotes y las cuatro cápsulas), y cada módulo sigue creciendo con su nivel y apagándose con su estado como ahora en `shipArt()` (`public/js/ui/ship-view.js`).

Los bocetos están en el lienzo «Diseños de nave»: https://claude.ai/artifact/Y2Pk3crcCFAMcabgQKXw7t. Todos usan la paleta de la nave actual (casco azul marino, bordes `#4fd0e8`).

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

## Por decidir

- **Cómo** se cambia de nave: dónde está la opción (astillero, ajustes, ficha de la nave) y si se puede volver a un casco ya usado.
- **Cuándo** se puede cambiar: en cualquier momento, solo en el sistema o solo en el Sistema Madre, y si se puede durante una misión o un salto.
- **Por cuántos créditos** (¢): si desbloquear un casco basta para tenerlo o además hay que comprarlo, cuánto cuesta cada uno y cuánto cuesta cambiar entre cascos ya comprados.
- Qué hacer con los bocetos sin asignar (otros logros, el mercado de algún sistema o quitarlos).
