# La cantina y la cocina: gente con la que hablar

**Estado: fases 1 a 3 programadas.** Sus textos: [cantina-madre.md](cantina-madre.md), [cantina-betelgeuse.md](cantina-betelgeuse.md), [cantina-umbral.md](cantina-umbral.md), [cantina-zeta.md](cantina-zeta.md), [cantina-canopo.md](cantina-canopo.md), [cantina-rumores.md](cantina-rumores.md) y [cantina-cocina.md](cantina-cocina.md).

En los juegos de rol clásicos se podía ir a la taberna y escuchar a los locales, sin ganar nada con ello. Aquí el lore llega en informes, capítulos y viajes, y nunca de alguien que te lo cuente. Este plan añade dos sitios donde eso pasa:

- **La cantina**, en el puerto: parroquianos de cada sistema, que cuentan cosas del lugar y, a veces, rumores sobre lo que habéis hecho.
- **La cocina**, en la nave: Tizón, el cocinero, y el resto de la tripulación, cuando estás fuera de puerto.

## Reglas

- **No da nada.** Ni ¢, ni méritos, ni materiales, ni experiencia, ni pistas que hagan falta para algo.
- **Pide una ronda simbólica, y nunca te deja fuera.** En la cantina se paga por tomar algo, poco y una vez al día. Sin ¢, invita la casa. La cocina es gratis.
- **No reclama tu atención.** Sin puntos de aviso, rachas ni contadores de «te faltan 3 historias».
- **No castiga no entrar.** Lo que no has oído sigue pendiente para otro día. Solo se retira lo que la historia ha dejado viejo (ver «Cuándo se puede contar algo»).
- **No adelanta la historia.** Nadie habla de un capítulo que no has vivido.
- **No habla de tus tareas ni de tus hábitos**, ni comenta fracasos: los rumores son de lo que salió bien.
- **Solo sale en la parte del juego** (Spaceship y Starport), nunca en Commander ni en el Protocolo Forster.

## Dónde está cada una

El puerto se cierra en misión y en los saltos, y en Aquerón no hay. Con solo la cantina, habría muchos días sin nadie con quien hablar. Por eso se turnan: **siempre hay un sitio abierto, y solo uno**.

| Situación | Cantina (Starport) | Cocina (Spaceship › Tripulación) |
|---|---|---|
| Atracado en un sistema con puerto | Abierta | No sale |
| Cambiando de casco en un puerto | Abierta | No sale |
| De misión o en un capítulo | Cerrada | Abierta |
| En un salto | Cerrada | Abierta |
| En Aquerón | No hay | Abierta |

La regla ya existe: la cantina abre con `portOpen()` y la cocina, cuando no (`core/missions.js`).

## La cantina

Una cuarta pestaña en Starport: **Astillero · Mercado · Tripulantes · Cantina**. Arriba, una frase de ambiente del sistema. Debajo, la gente que hay hoy y el botón para pedir algo. Al pagar la ronda, hablan.

- **Tres parroquianos fijos por sistema**, con nombre, oficio y forma de hablar. Son siempre los mismos, para que acaben siendo conocidos.
- **Cada día hay dos.** Salen de la fecha y del sistema, así que dos amigos que están en el mismo sitio ven a la misma gente y pueden comentarlo.
- **Cada uno cuenta sus historias en orden**, porque algunas se apoyan en otras de antes. Las que dependen de un capítulo se adelantan (ver «Cuándo se puede contar algo»).
- **Cada uno cuenta una cosa al día**, de 15 a 60 palabras. A cada jugador le toca algo que no haya oído, así que tu amigo y tú podéis oír historias distintas de la misma persona.
- **Algunas historias tienen un «¿Y qué pasó?»**: un botón que añade una segunda parte. No hay más opciones ni respuestas buenas o malas.
- **Cuando ya lo has oído todo**, se repite lo que oíste hace más tiempo.

### La ronda

Pagar convierte «abrir una pestaña» en «ir a tomar algo». El precio es simbólico a propósito: si se notara en el monedero, habría que calcular si compensa, y como la cantina no da nada, nunca compensaría.

- **Una ronda al día**, que vale para las dos personas. Lo que cuentan se puede releer hasta el día siguiente sin volver a pagar.
- **Antes de pagar se ve quién está**, con su nombre y su oficio, y el precio en el botón: «Pedir un café · 5 ¢».
- **Si no te llega, invita la casa.** El botón pasa a «Hoy invita la casa», no se cobra nada y no queda deuda.
- **No se paga por historia**, los rumores no cuestan más y ninguna bebida da ventajas.
- **Se apunta en Contabilidad** como un gasto propio, «Cantina». Como los demás gastos, sale a partir del día siguiente, en lo gastado los últimos 7 días.
- **Es por sistema y día:** si llegas a otro puerto el mismo día, allí se paga otra ronda y se habla con otra gente.

| Sistema | Qué se toma | Precio |
|---|---|---|
| Sistema Madre | El café de Nela | 5 ¢ |
| Umbral | Achicoria, sin azúcar | 5 ¢ |
| Zeta Reticuli | Lo que salga de la máquina del muelle | 5 ¢ |
| Betelgeuse | Algo caliente, que llueve | 5 ¢ |
| Canopo | Un vaso de agua | **15 ¢**; **gratis** después del capítulo 9 |

5 ¢ es lo que da un punto de esfuerzo, es decir, una tarea normal (`EF_MC`).

**Canopo** cuenta su historia también con el precio: el agua es cara hasta que Ilara Vedran la reparte gratis en los muelles, al final del capítulo 9. Cuenta el capítulo que has vivido tú (tu crónica, como `from`), para que el precio no te destripe el final si entras en una alianza que va por delante.

### Rumores

Un día cualquiera, uno de los dos puede contar un rumor en vez de una historia. Como mucho hay **uno al día**, y solo si ha pasado algo en los **últimos 7 días**. Cada hecho se comenta una sola vez. Lo que pasa menos (todo lo que no son misiones) se comenta antes que las misiones, que si no lo taparían. De Aquerón no sale ningún rumor, ni de los epílogos, que son sus pistas.

| De qué hablan | De dónde sale |
|---|---|
| Una misión completada, según su tipo (Rescate, Minería…) | Se apunta al completarla |
| Un capítulo terminado, y con quién fuiste | Se apunta al terminarlo, con los compañeros que siguieron hasta el final |
| La llegada a un sistema por primera vez | Se apunta al llegar, si la crónica no lo tenía. Solo se oye en ese sistema |
| El casco nuevo | Se apunta al terminar el cambio. Solo si aún lo llevas |
| La nave insignia, recién botada | Se apunta cuando la copia de la partida (`state.ship.flag`) pasa a botada |

Todo sale de tu propia partida, así que funciona sin conexión. Los rumores sobre las misiones que hizo tu amigo **por su cuenta** necesitarían los avisos del chat de la alianza, y se dejan para la fase 5.

## La cocina

Una tarjeta en Spaceship › Tripulación, encima de la tripulación a bordo, con el botón «Pasarse por la cocina». Lo que se dice sale al pulsarlo, para no dar por oído algo que no se ha leído. Los textos del juego ya hablan de «la cocina», así que se queda con ese nombre.

- **Cada día habla una persona.** Lo que dice depende de dónde estáis: de misión, en un salto o en Aquerón.
- **La nave nunca está vacía.** Los textos del juego ya cuentan con más gente a bordo que la contratada («quien estaba de guardia no ha vuelto a dormir»), así que sin tripulantes contratados la cocina funciona igual.
- **Las frases de los contratados no marcan el género** de quien habla, porque tienen nombres al azar y se pueden cambiar. Es la misma regla que la de la oficial de enlace.
- **No sustituye a los relatos del viaje.** Los fragmentos del salto siguen en la bitácora; esto es lo que se comenta después.
- **No cuenta rumores.** Esos son de los locales, al volver a puerto.

### Quién habla

| Quién | Cuándo | Cómo es |
|---|---|---|
| **Tizón**, el cocinero | Siempre, tengas o no tripulación contratada | Personaje fijo, el conocido de tu nave. Se entera de todo porque todos pasan por la cocina |
| **Gente sin nombre**: la guardia de noche, alguien de máquinas, el último en embarcar… | De vez en cuando | Solo se dice su puesto. Una frase y se van |
| **Tripulación contratada** | Si la hay, más o menos la mitad de los días | Con su nombre y su rol |
| **El ordenador de a bordo** | Muy de vez en cuando, sobre todo en saltos y en Aquerón | Al ser raro, llama más la atención |

**Tizón** es un mote, para que no se confunda con un tripulante contratado: quemó la primera cena que hizo a bordo y nadie lo ha dejado correr. No ocupa litera, no cobra, no sale en Tripulantes y no se puede despedir ni renombrar. Sigue en la nave aunque cambies de casco o de tripulación.

### Si cambias de situación el mismo día

Un día puede empezar en puerto y acabar en pleno salto. Cada sitio lleva su propia cuenta:

- **Zarpas después de tomar algo:** la cocina tiene su frase de ese día, aunque ya hayas oído a los de la cantina.
- **Pasas de misión a salto, o llegas a Aquerón:** hay una frase nueva. Hay una al día por situación (misión, salto y Aquerón), y en Aquerón cuenta como una sola, estéis en misión o no.
- **Repites situación**, por ejemplo con dos misiones en un día: sigue la misma frase.
- **Vuelves a un puerto donde ya pagaste ese día:** la ronda sigue pagada y se relee lo que contaron, también si entre medias has pasado por otro sistema.

## Cuándo se puede contar algo

Cada historia puede llevar dos límites, con el número de capítulo de su sistema:

- `from: 3`: solo después de terminar el capítulo 3.
- `to: 3`: solo hasta terminar el capítulo 3. Después ya no sería verdad.

Hay dos cosas que mirar, porque la historia es de la alianza y puedes entrar en una que vaya por delante de ti:

- **`from` mira tu crónica**: lo que has vivido tú. Así no te destripan nada.
- **`to` mira la historia de la alianza** (`state.ship.story`): cómo está el mundo ahora.

Quien entra en una alianza avanzada oye solo las historias que valen siempre, hasta que se ponga al día.

**En qué orden:** cada persona se presenta primero (la primera de su lista, que nunca lleva límites), después cuenta lo que tiene que ver con los capítulos y luego lo demás. Así se comenta lo que acabáis de hacer, y lo que caduca no se pierde esperando su turno.

Sobre Aquerón, **en las cantinas nadie saca el tema**. La señal es cosa de a bordo, y que nadie en los puertos la mencione da más miedo. Se puede preguntar por ella, pero nadie sabe nada de verdad (ver «La señal»).

## La señal

Entre la primera pista de Aquerón y el viaje, la señal se puede comentar. Los textos están en [cantina-senal.md](cantina-senal.md).

**Cuándo:** desde que la bitácora anuncia la primera pista (`state.ship.clues` mayor que 0) hasta que zarpas hacia Aquerón. Tampoco sale si tu crónica ya tiene la llegada, ni si la alianza ha empezado esa historia (`state.ship.story.aqueron`).

**En la cantina, pregunta el jugador:**

- Con la ronda pagada, cada vecino lleva un botón: «¿Te suena una señal que no sale en ningún mapa?». Si ya le has preguntado otro día, pone «¿Has averiguado algo de la señal?».
- **Una pregunta al día**, a uno de los dos, contando todos los puertos. No cuesta nada más, y la respuesta se puede releer hasta el día siguiente.
- Cada vecino tiene tres respuestas, siempre en el mismo orden: la primera vez que se lo preguntas, lo que pasa cuando pregunta por ti y cómo lo deja. No se repiten: cuando las ha dado todas, su botón desaparece.
- **Nadie averigua nada.** De los quince, seis vuelven con las manos vacías, tres se topan con burlas, tres creen que es una avería de la nave y tres encuentran a alguien incómodo, como mucho uno por sistema: con más, parecería una conspiración.

**En la cocina, lo comentan ellos:** 10 frases, 5 de misión y 5 de salto. Mientras quede alguna sin oír, sale más o menos uno de cada tres días, para que no se pierda entre las demás.

**Sin spoilers:**

- El nombre de Aquerón no sale nunca, aunque a bordo ya lo usen.
- Nadie propone qué puede ser la señal, salvo una avería, ni se aclara si quien se incomoda sabe algo. Los temas prohibidos están en el documento de los textos, y un test buscará esas palabras.
- **No se anuncia como novedad:** revelaría que hay una señal a quien aún no la ha descubierto.

**En la partida:** la pregunta del día se guarda en la ronda de su sistema (`rounds`, en `ask`), y lo oído, en `heard`, como lo demás. Las reglas están en `core/cantina.js` (`signalOpen`, `signalAsk` y `askSignal`) y las respuestas, en `cantina/senal.js`. No hace falta tocar el servidor.

## Muestras

### Sistema Madre · los muelles

**Nela**, dueña de la cantina. Seca, rápida y con buena memoria para las deudas.

> «Todos dicen que mi café es malo. Todos repiten. Yo no saco conclusiones, solo cobro.»

Cuando no te llega para la ronda:

> «Hoy invito yo. Lo apunto, pero invito yo.»

**Julián**, estibador jubilado. Sigue viniendo a la hora a la que empezaba su turno.

> «¿Ves la grúa tres? Lleva parada desde antes de que yo entrara a trabajar. Cada año viene alguien a desmontarla, la mira un rato y se va.»
>
> *¿Y qué pasó?*
>
> «Un año pregunté. Me dijeron que en los planos no hay ninguna grúa tres. Desde entonces le doy los buenos días, por si acaso.»

**Pía**, mensajera. Se sabe los horarios de todas las naves y nunca ha salido del puerto.

> «Reparto en los once muelles y nunca he subido a una nave en marcha. Algún día. Hoy no, que llevo tres paquetes y uno gotea.»

### Canopo · Puerto Ceniza

**Naira**, aguadora. Mide el agua a ojo y no se equivoca nunca.

> «El primer trago siempre es mío. No es por sed: si el agua está mala, que se entere antes quien la vende.»

Hasta el capítulo 3:

> «Durante décadas mandó la Casa Morcai, y en esta barra se brindaba por Morcai. Ahora manda la Casa Vedran. El vaso es el mismo y el agua cuesta lo mismo. Cuando cambie algo, te aviso.»

Entre el capítulo 3 y el 9:

> «Baja la voz. El de la mesa del fondo lleva dos horas con el mismo vaso. En esta ciudad nadie hace durar tanto el agua si no le pagan por estar sentado.»

Después del capítulo 9:

> «¿Que cuánto me debes? Nada. Llevo toda la vida cobrando el agua por gotas, y todavía me tiembla la mano cuando la regalo.»

### Umbral · la estación Raíz

**Maren**, que lleva la cantina en un rincón del invernadero.

Hasta el capítulo 5:

> «El café es de achicoria y el azúcar es una promesa. El día que encontremos un sitio donde quedarnos, la primera cosecha de remolacha lleva mi nombre.»

Después del capítulo 1:

> «Os guardé la mesa. Para vosotros habrán sido unas horas. Aquí ya le he dado dos capas de barniz.»

Después del capítulo 5:

> «Me ofrecieron sitio en vuestro último viaje a Querencia. Dije que alguien tenía que quedarse a encender las luces. La verdad es que no me fío de un sitio sin techo.»

### Zeta Reticuli · los muelles de carga

**Renko**, remolcador del Consorcio Varga. Ha pasado media vida dormido.

> «He cruzado este sistema once veces y no lo he visto nunca. Te duermes en un muelle y te despiertas en otro, con la barba más larga. Si quieres, te describo el techo de mi cápsula.»

Hasta el capítulo 9:

> «En los mapas del Consorcio, Brumal sale en gris. Una vez pregunté qué significaba el gris. Me cambiaron de turno.»

Después del capítulo 9:

> «Han sacado mapas nuevos. Donde estaba Brumal ya no hay ni gris. Han aprovechado el hueco para poner el logotipo.»

### Betelgeuse · Altamar

**Rin**, camarera del turno de noche. En Hollín, el turno de noche es el único que se distingue por algo: llueve igual, pero con más anuncios.

> «Aquí no se pide el escáner en la puerta. Quien paga, bebe y se queja de la lluvia, para mí es una persona. Y he conocido a personas que no llegaban a las tres cosas.»

Entre el capítulo 5 y el 7:

> «¿Ese vaso boca abajo? Es por el carguero que se puso delante de la llamarada. Nadie de aquí conocía a su tripulación. Tampoco lo ha tocado nadie.»

### Rumores

Tras una misión de Rescate:

> «Han pasado dos preguntando por vosotros. Tranquilos, no eran cobradores. Querían daros las gracias.»

Tras una misión de Minería:

> «Huele a perforadora desde que habéis entrado. No es una queja. Bueno, un poco.»

Con un casco recién cambiado:

> «Así que ahora voláis con {casco}. Mi cuñado dice que es mala elección. Mi cuñado no ha pisado una nave en su vida.»

Tras un capítulo con otro jugador:

> «Lo que hicisteis {quien} y tú ya se cuenta en tres mesas. En la mía erais dos naves. En la del fondo vais por una flota entera.»

### La cocina

**Tizón**, cocinero. Mide cómo va la nave por lo que vuelve en los platos.

> «Una cena. Quemé una cena. He servido miles desde entonces, y mira cómo me llaman.»

De misión:

> «Sé cómo va la misión por lo que dejan en el plato. Hoy han repetido todos. Vamos bien.»

En Aquerón:

> «He puesto un plato de más. No me he dado cuenta hasta que estábamos cenando. Lo raro es que nadie ha dicho nada.»

> «Esta noche no he apagado el fogón. No hace frío. Es que me gusta ver que algo sigue encendido.»

**La guardia de noche**, en un salto:

> «A las cuatro de la mañana la nave suena distinto. No peor. Distinto. Me hago un té y le hago compañía.»

**Alguien de máquinas**, de misión, después del capítulo 5 de Zeta Reticuli:

> «La gata duerme siempre encima del mismo conducto. He pensado en mirar qué hay dentro. Luego he pensado en la refinería y he fregado los platos.»

**Tripulante contratado de Ingeniería**, de misión:

> «La nevera hace un ruido nuevo. Lo he apuntado en la lista de ruidos. La lista ya va por la segunda página.»

**Tripulante contratado, de cualquier rol**, en un salto:

> «He puesto el reloj de la cocina con la hora del destino. Ahora desayunamos de noche, pero llegaremos con el sueño hecho.»

**El ordenador de a bordo**, en un salto:

> Son las cinco y no hay nadie en la cocina. El ordenador de a bordo ha encendido la cafetera igualmente. En el registro ha escrito el motivo: costumbre.

## Cuánto texto hace falta

| Qué | Cantidad | Para qué da |
|---|---|---|
| Historias de parroquianos | 15 por cada uno (3 de ellas, de trasfondo) y 12 en el Sistema Madre, **216** en total | Unos 22 días de puerto en cada sistema sin repetir, y 18 en el Sistema Madre |
| Rumores | 3 por cada tipo de misión (8 tipos), 4 de capítulos y 3 por cada uno de los otros tres hechos, **37** | Uno al día, como mucho |
| La señal | 3 respuestas por parroquiano, **45**, y 10 frases de la cocina | Mientras dura la espera hasta el viaje |
| Frases de la cocina, sin contar las de la señal | **81**: 46 de misión, 18 de salto y 17 de Aquerón. Por quién habla: 31 de Tizón, 21 de gente sin nombre, 21 de contratados y 8 del ordenador | Unas seis semanas de misión, y de dos a tres en salto y en Aquerón. Sin contratados quedan 60, algo menos |

Las historias con límites de capítulo no están disponibles todas a la vez, así que en la práctica los días serán algo menos.

**El trasfondo:** en los cuatro sistemas con homenaje, tres historias de cada vecino explican cómo es ese mundo y cómo llegó a ser así, contadas desde su oficio y sin nombres, frases ni escenas de la obra original. Van repartidas entre las demás, así que salen a veces. Lo que se deja fijado: los pioneros del Umbral se fueron porque fallaban las cosechas y nadie sabe de dónde salió el Paso; en Betelgeuse, los animales de verdad son un lujo; en las cuadrillas del Consorcio va alguien que quizá no sea humano (solo se insinúa); y en Canopo el mineral tiene que ver con los saltos, sin decir cómo, y el gobierno lo reparte alguien de fuera.

**Cómo se escriben:** borradores con un LLM a partir de la ficha del personaje y del lore del sistema, y después **una persona los revisa todos**. Como en la holocubierta, el texto se aprueba primero en un documento (`docs/cantina-<sistema>.md`) y luego se pasa al código. El juego no llama a ningún LLM.

## Cómo está hecho

- **Contenido:** `public/js/cantina/<sistema>.js`, `rumores.js` y `cocina.js`. Solo datos: `{id, who, text, more, from, to}`, y en cada sistema, su bebida y su precio. Los límites los mira `canTell` (`core/cantina.js`).
- **Reglas:** `public/js/core/cantina.js`, sin DOM: quién hay hoy, qué cuesta la ronda, qué cuenta cada uno y qué rumor toca. La gente del día sale de `hash01` (`util.js`), que ya se usa para los precios del mercado.
- **Partida:** `state.ship.cantina = {heard, day, rounds, galley, events}`: lo ya oído; de hoy, las rondas pagadas (`rounds`, por sistema, con lo que contaron) y las frases de la cocina (`galley`, por situación), para que nada cambie al recargar ni se cobre dos veces; y los hechos recientes para los rumores. Al cambiar de día se vacían `rounds` y `galley`. Se normaliza en `store.js`. Una partida antigua empieza vacía.
- **El cobro:** sale del monedero y se apunta con `spend` (`core/books.js`) en una categoría de gasto nueva de `BOOKS` (`config.js`), «Cantina».
- **Misiones completadas:** se apuntan en `finishIfDone` (`core/ship.js`). Los capítulos en grupo, que los termina el servidor, en `finish` (`core/chapters.js`).
- **Vista:** `public/js/ui/cantina-view.js`, con la pestaña en `starport-view.js` y la tarjeta en `crew-view.js`. Los botones, en `actions.js` (`orderDrink`, `askAboutSignal` y `goToGalley`). En el móvil, las pestañas de Starport pasan de una fila de tres a dos filas de dos.
- **Nombres de jugadores y tripulantes:** siempre con `escapeHtml`.
- **Servidor:** no se toca. No hay migraciones.

### Tests (`test/cantina.test.js`)

- Siempre está abierta la cantina o la cocina, y nunca las dos.
- Dos partidas distintas ven a la misma gente el mismo día en el mismo sistema.
- No se repite una historia mientras quede alguna por oír, y recargar no cambia la de hoy.
- `from` y `to` se respetan, también al entrar en una alianza que va por delante.
- No hay dos `id` iguales. Cada `from` y `to` apunta a un capítulo que existe.
- Las historias sin `from` no contienen palabras que destripen capítulos, y las de la cantina no nombran Aquerón. Ya hay un test parecido en `test/aqueron.test.js`.
- Hay como mucho un rumor al día, y ninguno se repite.
- Sin tripulación contratada, la cocina siempre tiene a alguien que hable, y nunca sale una frase de contratado.
- Tizón no cuenta como tripulante: ni litera, ni sueldo, ni VR Training.
- La cocina da una frase al día por situación: cambia al pasar de misión a salto o al llegar a Aquerón, y no con una segunda misión el mismo día.
- Al volver el mismo día a un puerto ya pagado no se cobra otra vez, aunque se haya pasado por otro sistema.
- La ronda se cobra una vez por sistema y día, también al recargar, y sale en Contabilidad.
- Sin ¢ suficientes no se cobra nada, el monedero no baja de cero y se oye lo mismo.
- En Canopo cuesta 15 ¢, y nada con el capítulo 9 en tu crónica.
- Aparte de la ronda, oír una historia no cambia el monedero, los méritos ni la nave. La cocina no cobra nunca.

## Fases

1. **Hecha. Prueba con un sistema y una cocina pequeña.** La cantina del Sistema Madre, con sus tres parroquianos, la ronda y los rumores de misiones, y la cocina con unas **15 frases**: 10 de misión y 5 de salto (6 de Tizón, 4 de gente sin nombre, 4 de contratados y 1 del ordenador). Sin la cocina, la prueba no sería justa: buena parte del tiempo se pasa fuera de puerto. Sirve para ver si engancha antes de escribir lo demás.
2. **Hecha. La cocina entera**, hasta las 60 frases, con Aquerón. Las de Aquerón no adelantan capítulos y valen con cualquiera de los dos finales. La frase de la gata, que depende del capítulo 5 de Zeta Reticuli, llegó en la fase 3, con su cantina, y hace la número 61. Después se añadieron 20 más de misión.
3. **Hecha. Los otros cuatro sistemas**, uno por PR, y los demás rumores. Con ella llega la novedad en la bitácora.
4. **Hecha. La señal:** preguntar por ella en las cantinas y comentarios en la cocina.
5. **Si gusta:** rumores sobre las misiones de los aliados y un apartado en la Crónica para releer lo oído.

## Fuera de este plan

- **Charla libre con un LLM.** Se podría añadir después con estos mismos personajes, que ya tendrían voz y lore. Necesita servidor, conexión, un tope de gasto y cuidado para que no destripe la historia ni invente lore.
- **Conversaciones con varias opciones** y personajes que recuerdan lo que les dijiste.
- **Encargos en la cantina.** Las misiones siguen en el tablón: en cuanto alguien dé algo a cambio, hablar pasa a ser una tarea.

## Decidido

- **Dos personas al día**, no tres: hay algo menos de ambiente, pero las historias duran más.
- **Por la señal se pregunta una vez al día**, y nadie averigua nada. Se descartaron las leyendas de marinero: quitaban misterio, y contradecían al vecino que otro día decía no saber nada.
- **La cantina se paga**, con una ronda simbólica al día. La cocina, no.
- **El cocinero se llama Tizón**, y en la cocina habla también gente sin nombre, no solo la tripulación contratada.

- **Los nombres van con su sistema:** cortos y de calle en Betelgeuse (Rin, Niko, Dren), nórdicos en el Umbral (Maren, Tove, Halvard), por el apellido en Zeta Reticuli (Renko, Sorel, Kovac), suaves y antiguos en Canopo (Naira, Levan, Samir) y corrientes en el Sistema Madre (Nela, Julián, Pía). Los códigos de las historias conservan el nombre anterior (`macario-01` es de Samir): si cambiaran, se volvería a contar lo ya oído.

## Por decidir

1. **¿Se puede desactivar en Ajustes**, como VR Training? Propuesta: no hace falta, porque nunca avisa de nada.
2. **¿Gustan los nombres y las voces de las muestras?** Conviene decidirlo antes de escribir las 180 historias.
