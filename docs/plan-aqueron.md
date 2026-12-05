# Aquerón (boceto)

Un sistema nuevo, de misterio con un punto de terror. No se puede viajar a él desde el principio: hay que reunir cuatro pistas, una en cada sistema, y mientras tanto la ficha de destino se va descubriendo poco a poco.

Este plan es un boceto. Lo marcado **Pendiente** está por decidir.

## La idea

Una **voz** lleva años llamando desde un sistema que no sale en ningún mapa. Aprende a imitar a quien la escucha, y nadie que haya contestado ha vuelto. Al mismo tiempo, una **mano** borra cada rastro de la llamada: el Apagón de Betelgeuse, las zonas en blanco de los mapas de Tamesh, los pulsos cortados del Umbral, Brumal retirada de los mapas del Consorcio. Esa mano es el **Barquero**, que lleva siglos sellando Aquerón para que nadie conteste. Nunca se le ve: solo deja monedas.

La nave queda en medio y no sabe a quién creer. Al final, el jugador decide si el sistema se abre o se queda sellado, y nadie le dice quién tenía razón.

**El nombre.** Nadie sabe cómo se llama de verdad. La tripulación empieza a llamarlo Aquerón por miedo, como el río que cruzan los muertos en los cuentos viejos, y el apodo se queda.

**El tono.** Inquietante, como Zeta Reticuli. El monstruo no aparece nunca. Lo que da miedo son las cosas que están mal: registros que nadie escribió, horas que faltan y voces conocidas donde no deberían estar. Ni siquiera la nave es un lugar seguro.

**La cita.** Propuesta: «Abandonad toda esperanza, los que entráis», de Dante, del canto del Infierno donde aparecen el Aquerón y Caronte.

## Las cuatro pistas (hecho)

Cada pista es un **epílogo**: un capítulo más de la historia de cada sistema, después del final (`epilogue: true`, ver `docs/plan-viajes.md`). Así nunca sale antes de tiempo, y quien ya terminó una historia la recibe como capítulo nuevo. El capítulo final y el casco que desbloquea no cambian.

| Sistema | Capítulo | Pista |
|---|---|---|
| Betelgeuse | 10, «La lista» | La emisión de nombres vuelve, y el último es el de vuestra nave. El núcleo de navegación de la Marea Lenta se enciende solo y marca un rumbo. |
| Canopo | 7, «Lo que dice la arena» | Bajo una zona en blanco de los mapas hay una ruta borrada y una moneda antigua. El nombre que los zahoríes dan a la nave significa «los que ya fueron llamados». |
| Umbral | 6, «La cuenta atrás» | Los pulsos de la Sima nunca pararon: el final que faltaba es una cuenta atrás. El reloj de a bordo pierde un minuto cada noche. |
| Zeta Reticuli | 10, «Los dibujos de Ilse» | Ilse dibuja un sitio que nunca ha visto. El informe sin censurar de la expedición lo describe igual, y se borra solo mientras lo leéis. |

## La revelación, poco a poco

La ficha de destino aparece con la primera pista y crece con cada una. Avanza según **cuántas** pistas tiene el jugador, no según **cuáles**, porque se pueden hacer en cualquier orden; los textos de las etapas 1 a 3 no nombran ninguna pista concreta. Cada etapa deja además una entrada en la bitácora.

1. **Señal sin identificar.** «Algo en los registros de la nave no cuadra. Hay una señal que nadie sabe de dónde viene, y desaparece cada vez que alguien intenta rastrearla.»
2. **«Aquerón»**, entre comillas, porque es un apodo. Aparece la cita. «Nadie sabe quién empezó. Una noche, en la cocina, alguien lo llamó Aquerón, como el río que cruzan los muertos en los cuentos viejos. Era una broma, pero nadie se rió, y desde entonces a bordo nadie lo llama de otra forma.»
3. **Aquerón**, ya sin comillas. «Los rumores ya tienen coordenadas. Cada vez que el ordenador de a bordo las guarda, al día siguiente faltan cifras. Alguien no quiere que lleguéis.»
4. **Ficha completa**, y el salto se puede votar. La descripción ya puede mencionar las cuatro pistas.

**Decidido:**
- Para saltar hacen falta las **cuatro** pistas, para que los textos de Aquerón puedan referirse a cualquiera de ellas.
- En una alianza basta con que **un miembro** tenga las cuatro para proponer el salto. Cada jugador ve la ficha según su propio avance; quien no tiene ninguna pista no la ve en la lista de destinos, pero puede ir con la alianza y llega de golpe, sin preparación.

**Pendiente:**
- Que el Barquero «borre» a veces un trozo de la ficha que ya se veía (opcional, añade trabajo).
- De dónde sale el número de pistas en la partida: probablemente de `state.ship.story`, contando los sistemas con el epílogo hecho, sin datos nuevos.

## Los capítulos de Aquerón

1. **La otra orilla.** Llegáis a un sistema sin luz donde nada responde. En el diario de a bordo hay una entrada de hace tres horas que nadie escribió.
2. **Las naves quietas.** En órbita flota un cementerio de naves intactas, con la comida servida y nadie a bordo. Una de ellas desapareció de Betelgeuse hace años.
3. **La voz.** La señal ya no son pulsos, sino voces humanas: las de los desaparecidos. Os piden que bajéis.
4. **El óbolo.** Aparece una moneda en el puente, así que alguien ha estado a bordo. Hay un mensaje: «No contestéis».
5. **Lo que falta.** Os faltan horas. Las cámaras muestran a un tripulante en la esclusa, hablando con nadie, y él no lo recuerda.
6. **El Barquero.** Encontráis su estación. Os cuenta que lo que llama imita y que los desaparecidos contestaron. Pero ¿es humano todavía?
7. **Una voz conocida.** La voz habla ahora con la de Iria, la capitana de la Marea Lenta. Dice que el Barquero es un carcelero y que al otro lado siguen vivos. Tiene pruebas, y parecen reales.
8. **La decisión.** Sellar Aquerón y abandonar a quien quizá está vivo, o abrirlo y dejar salir lo que haya. Los dos finales terminan con una última línea inquietante: una entrada más en el diario de a bordo, o un «gracias» con la voz de Iria.

**Pendiente:**
- Cómo se elige el final. Ahora las historias son lineales; una opción es que el capítulo 8 tenga dos versiones que se excluyen, y la alianza vota cuál.
- Qué cambia después de cada final, si es que cambia algo (el sistema, el tablón, un casco).
- Los textos completos de cada capítulo (`brief` y `win`).

## La ficha del sistema

**Pendiente**, salvo el nombre y el tono:
- `desc`, `intro` y los fragmentos del salto (`travel`, uno por día).
- Días de salto, mercado y astillero. Idea: lejos (muchos días), mercado pobre y astillero caro o con módulos cerrados, para que se note que es un lugar hostil.
- Roles del tablón de tripulación.
- Las 16 misiones del catálogo, dos por tema, como en los otros sistemas.

## Fases

1. **Las cuatro pistas** como epílogos de cada historia. Hecho.
2. **La ficha que se descubre**: Aquerón como destino oculto, las cuatro etapas con sus entradas de bitácora y el salto con cuatro pistas. Un sistema que no sale entre los destinos hasta tener pistas es nuevo: ahora `canJump` deja ir a cualquiera desde el Sistema Madre.
3. **El sistema**: ficha, catálogo y los ocho capítulos.
4. **Los dos finales**.
