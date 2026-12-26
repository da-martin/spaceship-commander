# Aligerar el tablón de misiones

**Estado: programado.** Es la fase 3 de [plan-tripulacion.md](plan-tripulacion.md).

Con la tripulación en su pestaña, el tablón es lo más largo de Nave en puerto. Cada misión enseña de entrada todo lo que tiene, y encima hay un párrafo de ayuda que siempre dice lo mismo. Este plan deja a la vista lo que sirve para comparar misiones y guarda el resto a un toque.

Solo cambia la vista: ni las reglas, ni la paga, ni la señal, ni la partida.

## El problema, medido

Alto del panel «Situación táctica» en puerto, ahora y con un prototipo de las tarjetas plegadas. Son las mismas misiones de ejemplo, con un rasgo cada una:

| Pantalla | Misiones | Ahora | Prototipo | Página de Nave, ahora → prototipo |
|---|---|---|---|---|
| Móvil de 390 px | 3 | 1326 px | 734 | 2519 → 1927 |
| Móvil de 390 px | 5 | 1857 | 1012 | 3050 → 2205 |
| Móvil de 390 px | 8 (Puente al máximo) | 2653 | 1418 | 3846 → 2611 |
| Móvil de 320 px | 3 | 1540 | 890 | 2715 → 2065 |
| Escritorio de 1280 px | 8 | 1169 | 820 | 2147 → 1798 |

A 390 px, cada misión baja de entre 223 y 284 px a 127, y el párrafo de ayuda, de 169 a 44. Ya programado, a 390 px el panel mide 726, 1004 y 1396 px con 3, 5 y 8 misiones, y a 320 px, unos 930 con 3. El tablón crece con el Puente, así que quien más lo ha mejorado es quien más gana.

## La tarjeta plegada

```
[MINERÍA] [DIFÍCIL]          caduca en 2 días ▸
Marcar una concesión minera
[Regenerativo] [Punto débil]
30 puntos              585 ¢ + 1 ⬡ + 1 ∿ + 1 ❀
```

Se queda lo que hace falta para elegir:

- **Tema y dificultad**, como ahora.
- **Caducidad**, en ámbar si es hoy.
- **La frase** de la misión.
- **Los rasgos, solo con su nombre** y el color de la misión en curso: verde los buenos, gris los neutros, ámbar los adversos.
- **Los puntos de esfuerzo y la paga**, que ya incluye los bonus.

## La tarjeta abierta

Al tocarla se abre en el sitio, debajo de lo anterior:

- Tamaño y tramos: «Corta · 3 tramos».
- La amenaza y el daño de sus impactos.
- Qué hace cada rasgo.
- De dónde salen los bonus de la paga: espera, especialidad del casco y «Estudio del destino».
- Los botones **Aceptar y zarpar** y **Descartar**.

Reglas:

- **Solo hay una abierta a la vez.** Abrir otra cierra la anterior.
- **Se abre toda la cabecera**, no solo la flecha: es un botón con `aria-expanded`, de más de 44 px de alto.
- **Sigue abierta al repintarse** la vista y conserva el foco. No se recuerda al recargar.
- **Si la misión abierta caduca o se descarta**, no se abre otra sola.
- **Con deuda del Anticipo**, se pueden abrir y leer, y el botón dice «Deuda pendiente», como ahora.

### Los toques para aceptar

Hoy son dos en el mismo botón: «Aceptar y zarpar» y «¿Zarpar? Confirmar». Con la tarjeta plegada serían tres.

Por eso **aceptar ya no pide confirmación**. Abrir la tarjeta ya es el primer toque, y el botón está en otro sitio, así que siguen siendo dos y no se zarpa por un toque suelto. **Descartar sí conserva la suya**, porque la misión se pierde.

## Los textos de ayuda

- **«Cómo funciona el tablón»:** el párrafo de ahora pasa a un desplegable cerrado. Sale abierto hasta completar la primera misión (`stats.missions`), para quien empieza.
- **Señal:** la línea fija se queda en «2 misiones al día». Lo que hace el barrido se explica en la ayuda.
- **La ayuda ya no dice «cuanto más esperan, más pagan»:** solo subía la paga de las misiones con plazo, que ya no llegan.
- **Aquerón:** la nota de que no hay puerto se queda a la vista. No es ayuda general: dice qué no se puede hacer allí.

## Lo que no cambia

- Las tarjetas de historia de la alianza, con su botón «Ir a la alianza».
- La misión en curso, que ya pliega sus detalles.
- Los avisos: reputación dañada, deuda del Anticipo y tablón lleno siguen a la vista.
- El orden de las misiones.
- En escritorio, las dos columnas. Al abrir una tarjeta, la de al lado no se estira.

## En el código

- **`ui/offer-card.js`** (nuevo): el HTML de una tarjeta, plegada o abierta, a partir de datos ya calculados. Sin DOM ni partida, para probarlo con `node --test`, como `ui/alliance-tabs.js`.
- **`ui/ship-view.js`:** `renderShip` calcula los datos y pinta las tarjetas. Guarda cuál está abierta y devuelve el foco tras repintar.
- **`ui/actions.js`:** `acceptOffer` deja de pedir el segundo toque y desaparece `offerSailing`. `discardOffer` no cambia.
- **`public/index.html`:** el párrafo de ayuda pasa a un `<details>`. Las clases nuevas obligan a regenerar `public/tailwind.css` (`npm run build:css`).
- **`config.js`:** una novedad muy breve: las misiones se abren al tocarlas.

## Cómo se comprueba

- **Tarjeta plegada:** tiene tema, dificultad, caducidad, frase, rasgos, puntos y paga, y no tiene botón de aceptar.
- **Tarjeta abierta:** tiene la amenaza, el texto de cada rasgo, los bonus que toquen y los dos botones.
- **Casos raros:** sin rasgos, con varios, que caduca hoy, con deuda, y capítulos de historia o misiones con plazo de partidas antiguas.
- **Aceptar** zarpa al primer toque del botón y **descartar** pide el segundo.
- **En el navegador:** a 320, 360, 390 y 1280 px, con 3 y 8 misiones. Con teclado: abrir, aceptar y que el foco no se pierda. Volver a medir la tabla de arriba.
- `npm test` entero.

## Decidido

1. **Confirmación al aceptar.** Se quita. Mantenerla eran tres toques.
2. **Rasgos en la tarjeta plegada.** Se quedan, con su nombre, porque cambian qué misión te conviene. Quitarlos ahorraría una línea más, pero obligaría a abrir cada misión para comparar.
