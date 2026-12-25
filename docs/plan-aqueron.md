# Aquerón (boceto)

Un sistema nuevo, de misterio con un punto de terror. No se puede viajar a él desde el principio: hay que reunir cuatro pistas, una en cada sistema, y mientras tanto la ficha de destino se va descubriendo poco a poco.

Este plan es un boceto. Lo marcado **Pendiente** está por decidir.

## La idea

Una **voz** lleva años llamando desde un sistema que no sale en ningún mapa. Aprende a imitar a quien la escucha, y nadie que haya contestado ha vuelto. Al mismo tiempo, una **mano** borra cada rastro de la llamada: el Apagón de Betelgeuse, las zonas en blanco de los mapas de Tamesh, los pulsos cortados del Umbral, Brumal retirada de los mapas del Consorcio. Esa mano es el **Barquero**, que lleva siglos sellando Aquerón para que nadie conteste. Nunca se le ve del todo, y nunca entra en la nave: vigila desde fuera y mueve las balizas. Sus monedas aparecen a bordo, pero lo que se sugiere es que las trajo el tripulante que perdió las horas.

La nave queda en medio y no sabe a quién creer. Al final, el jugador decide si el sistema se abre o se queda sellado, y nadie le dice quién tenía razón.

**El nombre.** Nadie sabe cómo se llama de verdad. La tripulación empieza a llamarlo Aquerón por miedo, como el río que cruzan los muertos en los cuentos viejos, y el apodo se queda.

**El tono.** Inquietante, como Zeta Reticuli. El monstruo no aparece nunca. Lo que da miedo son las cosas que están mal: registros que nadie escribió, horas que faltan y voces conocidas donde no deberían estar. Ni siquiera la nave es un lugar seguro.

**La cita.** Propuesta: «Abandonad toda esperanza, los que entráis», de Dante, del canto del Infierno donde aparecen el Aquerón y Caronte.

## Las cuatro pistas (hecho)

Cada pista es un **epílogo**: un capítulo más de la historia de cada sistema, después del final (`epilogue: true`, ver `docs/plan-viajes.md`). Así nunca sale antes de tiempo, y quien ya terminó una historia la recibe como capítulo nuevo. El capítulo final y el casco que desbloquea no cambian.

| Sistema | Capítulo | Pista |
|---|---|---|
| Betelgeuse | 10, «La lista» | La emisión de nombres vuelve, y el último es el de vuestra nave. El núcleo de navegación de la Marea Lenta se enciende solo y marca un rumbo. |
| Canopo | 10, «Lo que dice la arena» | Bajo una zona en blanco de los mapas hay una ruta borrada y una moneda antigua. El nombre que los zahoríes dan a la nave significa «los que ya fueron llamados». |
| Umbral | 6, «La cuenta atrás» | Los pulsos de la Sima nunca pararon: el final que faltaba es una cuenta atrás. El reloj de a bordo pierde un minuto cada noche. |
| Zeta Reticuli | 10, «Los dibujos de Ilse» | Ilse dibuja un sitio que nunca ha visto. El informe sin censurar de la expedición lo describe igual, y se borra solo mientras lo leéis. |

## La revelación, poco a poco (hecho)

La ficha de destino aparece con la primera pista y crece con cada una. Avanza según **cuántas** pistas tiene el jugador, no según **cuáles**, porque se pueden hacer en cualquier orden; los textos de las etapas 1 a 3 no nombran ninguna pista concreta. Cada etapa deja además una entrada en la bitácora.

1. **Señal sin identificar.** «Algo en los registros de la nave no cuadra. Hay una señal que nadie sabe de dónde viene, y desaparece cada vez que alguien intenta rastrearla.»
2. **«Aquerón»**, entre comillas, porque es un apodo. «Nadie sabe quién empezó. Una noche, en la cocina, alguien lo llamó Aquerón, como el río que cruzan los muertos en los cuentos viejos. Era una broma, pero nadie se rió, y desde entonces a bordo nadie lo llama de otra forma.»
3. **Aquerón**, ya sin comillas: el nombre ya es de uso común. Aparece la cita. «Los rumores ya tienen coordenadas. Cada vez que el ordenador de a bordo las guarda, al día siguiente faltan cifras. Alguien no quiere que lleguéis.»
4. **Ficha completa**. La descripción ya menciona las cuatro pistas, y la tarjeta dice cuánto dura el salto y tiene el botón para proponerlo: «Las coordenadas están completas y el salto, calculado. Solo falta que alguien se atreva a proponerlo».

**Decidido:**
- Para saltar hacen falta las **cuatro** pistas, para que los textos de Aquerón puedan referirse a cualquiera de ellas.
- Las pistas son de la **alianza**: la historia de cada sistema es suya, y al entrar en una tu partida toma la de la alianza (`core/chapters.js`). Así que basta con que la alianza haya hecho los epílogos, aunque no fueras tú.

**Cómo funciona:**
- Las pistas se cuentan de `state.ship.story`: un sistema con el epílogo hecho es una pista (`clueCount` en `core/aqueron.js`). Los textos de cada etapa están en `public/js/systems/aqueron.js`, que en la fase 3 tendrá también la ficha del sistema.
- La tarjeta sale en la lista de destinos de la alianza (`ui/alliance-view.js`), después de los demás sistemas, en cualquier sistema menos en el propio Aquerón (`signalFrom` en `core/aqueron.js`): las pistas llegan siempre lejos del Sistema Madre, y la bitácora anuncia la entrada nueva en ese momento. Fuera del Sistema Madre, el único desde el que se salta a otro sistema, lleva una nota («Desde aquí el escáner la capta, pero el salto solo sale del Sistema Madre») y nunca tiene botón; tampoco sale durante un salto, porque entonces el panel de viajes solo cuenta el salto en curso. Muestra el código, si el salto está calculado (solo en la cuarta etapa) y el nombre; debajo, siempre en el mismo sitio, lo que lee el escáner; después, la cita desde la tercera etapa y la descripción. No tiene botón para proponer.
- El escáner lee la **señal** (sin origen, intermitente, intermitente, constante) y las **coordenadas**: cuatro grupos de cifras (`417 293 801 066`) que se leen según la etapa (ninguno, uno, tres y los cuatro). Así se ve el avance sin decir «2 de 4». En la tercera etapa, a cada grupo leído le falta una cifra, distinta cada día: quien mira la tarjeta dos días seguidos ve que alguien las borra. Salen de la fecha, sin guardar nada (`coords` en `core/aqueron.js`).
- El dibujo del holograma también se forma con las pistas (`ui/holo-art.js`): en la primera etapa solo hay interferencia, en la segunda se entrevé un hueco sin estrella, en la tercera aparece el río y en la cuarta, las naves quietas en la orilla.
- Al llegar a una etapa, una entrada grande en la bitácora, después del capítulo que trae la pista (`noteClues`). Si llegan varias de golpe, una por etapa, en orden. `state.ship.clues` guarda las ya anunciadas, para que no se repitan si la historia baja al cambiar de alianza.

**Descartado:** que el Barquero «borre» a veces un trozo de la ficha que ya se veía. Las cifras de la tercera etapa, que cambian cada día, ya cumplen esa función.

**El salto (fase 3):** con las cuatro pistas, la tarjeta se propone como cualquier destino desde el Sistema Madre (`signal().jump` en `core/aqueron.js`). El servidor lo comprueba con la historia de la alianza: sin los cuatro epílogos, `/trip` a Aquerón responde `no_clues` (`clueCount` en `src/alliance.js`). Aquerón no sale en `destinations()` (`hidden` en `systems.js`), pero la ruta existe: quien entra en una alianza que está allí salta hasta ella.

## Los capítulos de Aquerón

Escritos en `public/js/systems/aqueron.js`: del 1 al 7 en `story` y el final, en dos versiones, en `endings`. Del 1 al 7 se juegan desde la fase 3, y el final, desde la fase 4 (`SYSTEM_CHAPTERS` y `SYSTEM_FINALE` son 8). Lo que revela cada uno no puede salir antes en el catálogo, que está en el tablón desde la llegada.

| | Capítulo | Tema | Lo que revela |
|---|---|---|---|
| 1 | La otra orilla | Transporte | Una entrada del diario que nadie escribió: «Hemos llegado. Ya nos han visto». |
| 2 | Las naves quietas | Exploración | El cementerio de naves de la orilla; una es de la lista de Betelgeuse. |
| 3 | La voz | Reconocimiento | La señal son voces: las tripulaciones de la orilla, que piden que bajéis. |
| 4 | El óbolo | Patrulla | Monedas a bordo y el aviso «No contestéis». |
| 5 | Lo que falta | Reconocimiento | Horas perdidas; un tripulante habla en la esclusa con alguien, y en su taquilla están las monedas y el «No contestéis». Se sugiere, sin decirlo, que fue él. |
| 6 | El Barquero | Exploración | Su estación, y su versión: la voz imita, y quien contestó se quedó quieto. |
| 7 | Una voz conocida | Rescate | La voz de Iria y la baliza de la Marea Lenta: el Barquero sería un carcelero. |
| 8 | Sellar la orilla | Escolta | Final: la voz calla. Última línea en el diario: «Hemos salido». |
| 8 | Abrir el paso | Rescate | Final: las naves quietas despiertan. Última línea: «Gracias», con la voz de Iria. |

### Cómo se elige el final: una carrera

No se vota: cada jugador elige lo que haría, y gana el grupo que antes lo consigue.

1. **La elección.** Cualquier miembro propone el final y se abre un plazo de 3 días, como en las votaciones de viaje. Cada miembro elige «Sellar», «Abrir» o no ir. Elegir no saca a nadie de la alianza.
2. **La salida.** Al cerrarse el plazo salen los dos grupos a la vez, cada uno a su capítulo, con la cuota del capítulo final por cada miembro del grupo (`STORY_FINAL_PTS`, hoy 90), sin plazo y con el tope de la experiencia del capítulo final (`STORY_FINAL_WINDOW`, hoy 9 días). Si todos eligen lo mismo, no hay carrera: sale un solo grupo y ese es el final. Si nadie elige, no hay final y se puede volver a proponer.
3. **La carrera.** El primer grupo que reúne su cuota decide el final, y el capítulo del otro se cancela. Como la cuota es por persona, un grupo grande no tiene ventaja: gana el que más avanza por persona.
   Desde diciembre de 2026, cada versión trae dos reglas de historia y dos señales (docs/plan-viajes.md, «Capítulos jugables»), con el mismo efecto en las dos, para que ninguna salga con ventaja.
4. **Quien pierde cobra la parte hecha**, como al cancelar una misión, sin daño a la reputación. Antes del final recibe un texto propio:
   - Si gana sellar, quien iba a abrir: «Estabais a mitad del río cuando las voces se apagaron de golpe, todas a la vez. La radio se quedó en silencio y el polvo dejó de moverse bajo la nave. Alguien había llegado antes.»
   - Si gana abrir, quien iba a sellar: «Quedaban monedas en la barca cuando las naves de la orilla encendieron sus luces, una tras otra. El Barquero dejó de remar y no dijo nada. Cuando volvisteis a mirar, la barca estaba vacía.»
5. **El aviso.** En el chat de la alianza sale un hito con el final y quiénes lo consiguieron, por ejemplo «Ana y Bea han sellado Aquerón». Todos los miembros, también quien no fue o perdió, reciben en la bitácora el texto completo del final que ganó.
6. **La historia de la alianza guarda qué final ganó**, además del capítulo. De él dependen la tarjeta de la señal, la llegada a Aquerón y el evento de ruta de cada final (ver «Lo que cambia cada final»).

**Cómo funciona (fase 4):**
- **La migración 0014** añade `ending` a `alliance_trips` (la versión de cada grupo) y a `alliance_trip_votes` (la que eligió cada uno), y `endings` a `alliances` (el final que ganó, `{"aqueron": "sellar"}`). Sin ella todo sigue igual, salvo el final, que responde `not_ready`.
- **Proponer** (`/chapter` con `ending`) ya es elegir: sin versión válida, `bad_ending`. Al votar, decir que sí exige versión (`/trip/vote` con `ending`); decir que no es no ir. Las versiones salen de `ENDINGS` en `src/alliance.js`, que un test compara con las del cliente.
- **La salida** (`startRace`): un grupo por versión elegida. El primero aprovecha la fila de la propuesta; el otro es una fila nueva en `alliance_trips`, con su tripulación, su cuota (`STORY_FINAL_PTS` por persona) y su aviso «Sale el grupo de…». Sin veto del fundador: sale al responder todos o al cerrarse el plazo, con que uno haya elegido.
- **La carrera** (`chapterTick`): mira cada grupo en curso. El que llega a su cuota solo se da por terminado si no hay ya otro terminado (una condición en el mismo `UPDATE`, así que no puede haber dos ganadores). Al ganar, guarda el final en `alliances.endings`, avanza la historia y deja al otro grupo en `'lost'`. El hito del chat lleva la versión y los nombres.
- **La foto de la alianza** manda `chapters` (los dos grupos; `chapter` es el tuyo) y `endings`. En la partida (`core/chapters.js`), con `'lost'` se cobra la parte hecha y se lee el texto de quien llega tarde (`lose`); después, `noteEnding` cuenta el final que ganó a quien no lo jugó y lo copia a `state.ship.endings`. La Crónica guarda las dos cosas.
- **Quien sale de la alianza y funda otra** se lleva el final, como la historia, pero solo si la terminó.
- **Las pantallas** (`ui/alliance-view.js`): el capítulo 8 se propone con un botón por versión («Proponer y elegir «Sellar»»); la elección muestra qué ha elegido cada uno; en curso, un panel por grupo («La carrera del final»).

### Lo que cambia cada final

Además de su relato y su última línea, cada final deja dos huellas. Ninguno es claramente mejor: abrir trae ayuda y peligro; sellar es más tranquilo, pero mantenerlo cerrado cuesta. Las ve toda la alianza, también quien no fue o perdió la carrera: se vive con lo que eligieron otros.

**1. Aquerón cambia.**

| | Sellado | Abierto |
|---|---|---|
| Tarjeta de la señal en Madre | Coordenadas fijas, sin cifras que cambien cada día. «La señal se apagó. Nadie en el puerto la ha vuelto a oír.» | Coordenadas completas, que siguen cambiando cada día. «La señal ya no susurra: llama.» |
| Llegada al sistema | El río inmóvil, la radio muda, el polvo quieto bajo la nave. | Las naves de la orilla con las luces encendidas; la barca, vacía y amarrada. |

Se puede seguir saltando a Aquerón con cualquiera de los dos finales.

**2. Un evento de ruta en todo el juego.** Uno por final, en el catálogo de eventos de los puntos de ruta (`route-events.js`). Solo sale en las alianzas con ese final, en cualquier sistema, y mucho menos que los demás para que sorprenda: por ejemplo, con la mitad de peso al sortear y, como todos, como mucho una vez por misión.

- **Abierto: «Una nave de la orilla».** Una nave sin luces aparece en el radar y se coloca a vuestro lado.
  - *Seguirla*: acorta el tramo, pero a veces daña un módulo.
  - *Contestar a su llamada* (el cuaderno decía «No contestéis»): una apuesta; bien, materiales; mal, daño y algún tripulante tocado.
  - *No contestar*: se aleja despacio, y la seguís viendo en el radar mucho rato.
- **Sellado: «Grietas en el silencio».** La radio capta un susurro muy débil, como algo que empuja desde el otro lado.
  - *Reforzar el sello*: cuesta ¢ o alarga el tramo, y da algo de XP a la tripulación.
  - *Ignorarlo*: sin efecto, solo una frase inquietante en la bitácora.

**Descartado:** un casco distinto para cada final y misiones nuevas en el tablón de Aquerón según el final.

**Cómo funciona (fase 4):** el final de la alianza está en `state.ship.endings` (lo trae su foto).
- **Tarjeta y llegada:** `after` en `systems/aqueron.js`. Con las cuatro pistas y un final, `signal()` usa su `senal` y su `desc`. Con `drift` (abierto), a cada grupo de las coordenadas le cambia una cifra cada día (`coords`). `arrive()` (`core/travel.js`) cuenta su `intro` en vez de la de siempre.
- **Eventos:** `after: ['aqueron', 'abrir']` en `route-events.js` limita el evento a ese final (`fits` en `core/route.js`). Al sortear pesa `EVENT_RARE_W` (0,5) frente al 1 de los demás. «Una nave de la orilla» (`shore-ship`) y «Grietas en el silencio» (`seal-cracks`). Como no hay un efecto que toque a un tripulante, en «Contestar a su llamada» el mal resultado es daño al casco, y lo del tripulante solo se cuenta. «Reforzar el sello» tiene dos opciones: pagar (−15 ¢ de la recompensa) o parar (+2 al tramo); las dos dan 25 XP.

## La ficha del sistema

Aquerón no es un sitio donde se vive, sino un sitio al que se va. No hay nadie más.

**Decidido:**
- **Salto de 5 días**, uno más que el más largo (Canopo, 4).
- **Las mismas reglas que en misión**, todo el tiempo que se esté allí:
  - Sin mercado y sin tablón de tripulación.
  - Sin mejoras en el astillero, pero se puede reparar pagando, desde el esquema de la nave.
  - La tripulación sigue a bordo y cobrando. Si se le acaba el contrato, se queda sin contrato hasta volver; despedir a alguien es «despedir al volver».

  **Cómo funciona (fase 3):** la ficha lleva `port: false`. `inPort()` (`core/missions.js`) es estar atracado en un sistema con muelles: lo piden el mercado, el astillero y contratar o despedir; el tablón solo pide estar atracado (`docked()`). Sin muelles, quien termina contrato queda sin contrato a bordo y nadie desembarca (`returnHome`) hasta llegar al Sistema Madre; los textos de «al volver» lo nombran (`portPrep`). En la pantalla, el panel del sistema solo enseña el tablón, con una nota que explica por qué, y la ficha de un módulo dice que para mejorarlo hay que volver al Sistema Madre. El fondo de la nave es el hueco, con el río de polvo (`PLANETS` en `ui/scene-art.js`).
- **16 misiones sin gente**: nada de pasajeros, piratas ni nadie a quien entregar algo. Son trabajos que la nave hace por su cuenta, y lo único que se mueve es lo que no debería moverse.

Escritas en `public/js/systems/aqueron.js` y **aprobadas**. Salen en el tablón desde la llegada, así que ninguna adelanta lo que revelan los capítulos: un test busca las palabras que lo harían (el diario, las naves de la orilla, las voces, las monedas, el Barquero, las balizas, Iria…). Tres son sin plazo: el río, el polvo y la guardia en el punto de salto.

| Tipo | Misiones |
|---|---|
| Exploración | el curso del río, el borde del hueco, hasta dónde llega la oscuridad |
| Minería | metal del polvo del río, una roca caliente que gira sola, hielo de una luna que no refleja la luz |
| Reconocimiento | ecos de radar que llegan antes de tiempo, el frío del casco, los tres rumbos del salto de vuelta |
| Patrulla | guardia en el punto de salto, el polvo que se acerca a la nave |
| Rescate | una sonda que vuelve con imágenes de la nave desde fuera, vuestra lanzadera sin motor |
| Transporte | apartar los restos que arrastra el río, esconder una reserva de combustible |
| Escolta | acompañar a vuestra sonda río arriba, con una tercera luz detrás |
| Chárter | ninguna |

Los demás sistemas tienen dos por tipo (lo comprueba `test/systems.test.js`); Aquerón es la excepción (lo comprueba `test/aqueron.test.js`). Los cascos especializados en Transporte, Chárter o Escolta aprovecharán menos su especialidad allí.

**Escrito** (en `public/js/systems/aqueron.js`): `desc`, `intro` y los cinco fragmentos del salto (`travel`, uno por día). La cita es la de la señal.

## Fases

1. **Las cuatro pistas** como epílogos de cada historia. Hecho.
2. **La señal que se descubre**: la tarjeta con las cuatro etapas y sus entradas de bitácora. Hecho.
3. **El sistema**: ficha, catálogo y los capítulos 1 a 7, sus reglas sin muelles, y el salto con cuatro pistas (cliente y servidor). Hecho.
4. **Los dos finales**: la elección, la carrera entre los dos grupos, el pago de quien pierde, los avisos, el final guardado en la historia de la alianza, y lo que cambia cada final (la tarjeta, la llegada y su evento de ruta). Hecho.
