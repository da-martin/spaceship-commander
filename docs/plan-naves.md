# Diseños de nave

> **Los once cascos se volvieron a dibujar en diciembre de 2026** (docs/plan-cascos-rediseno.md, con sus bocetos en `docs/bocetos/rediseno/`). El lienzo «Diseños de nave» del que habla este plan es el de los dibujos anteriores.

> **Ya no hay misiones urgentes ni bonificación de rapidez** (docs/plan-sin-urgentes.md). Lo que este plan dice sobre ellas queda como historia.

El jugador podrá cambiar el aspecto de su nave por otros cascos. Un casco cambia el dibujo, el carácter de los textos y da una especialidad pequeña (ver «Qué hace diferente a cada casco»): la nave sigue teniendo los mismos módulos (puente, motores, bodega, comunicaciones, camarotes y las cuatro cápsulas), y cada módulo sigue creciendo con su nivel y apagándose con su estado como ahora en `shipArt()` (`public/js/ui/ship-view.js`).

Los bocetos están en el lienzo «Diseños de nave»: https://claude.ai/artifact/Y2Pk3crcCFAMcabgQKXw7t. Todos usan la paleta de la nave actual (casco azul marino, bordes `#4fd0e8`).

El casco con el que empieza todo comandante se llama **Faro**. Es el nombre del modelo, no el de la nave: el nombre propio que el jugador pone en Ajustes (`state.ship.name`, «Tu nave» por defecto) no cambia con el casco.

Cada casco tiene su carácter (sus propias frases en la bitácora) y una especialidad: es algo mejor en un tipo de misión, y fuera de ella funciona igual que el Faro. Ningún casco es mejor en todo.

## Cascos que se desbloquean

| Casco | Se desbloquea | Dónde se comprueba |
|---|---|---|
| Halo | Al acabar la historia del Umbral (`umbral`, homenaje a Interstellar) | Último capítulo de `story[]` del sistema |
| Bastión | Al acabar la historia de Canopo (`canopo`, homenaje a Dune) | Último capítulo de `story[]` del sistema |
| Tridente | Al acabar la historia de Betelgeuse (`betelgeuse`, homenaje a Blade Runner) | Último capítulo de `story[]` del sistema |
| Arca | Al acabar la historia de Zeta Reticuli (`zeta`, homenaje a Alien) | Último capítulo de `story[]` del sistema |
| Halcón | Al llegar a Capitán de fragata (1500 XP en `RANKS`, `config.js`) | Rango del comandante |
| Sombra | Igual que el Halcón | Rango del comandante |

Las historias son de toda la alianza (docs/plan-viajes.md), así que acabar una desbloquea su casco a cada miembro que la haya completado.

## Bocetos sin asignar

Están en el lienzo pero todavía no tienen forma de conseguirse: Ballena, Mantarraya, Aguja, Luciérnaga y las dos variantes, Gusano (del Bastión) y Peregrino (del Halo).

## Qué hace diferente a cada casco

Dos cosas: el **carácter**, que solo cambia los textos, y la **especialidad**, que da una ventaja pequeña en un tipo de misión. No hay eventos exclusivos de cada casco ni animaciones propias en el dibujo.

### Carácter

Cada casco tiene una ficha que sirve de base para escribir todos sus textos. En los ejemplos, `{m}` es el módulo dañado, como en `THREATS`. Los textos son originales: recuerdan el ambiente de cada homenaje sin citar nombres, personajes ni frases de las películas.

**Faro**: la nave de serie.
- **Cómo es:** fiable y sin adornos; nunca falla.
- **Personalidad:** la constancia, estar en casa.
- **Tono:** cercano y tranquilo.
- **Frases:**
  - Al zarpar: «El Faro suelta amarras. No es la nave más rápida, pero nunca ha fallado.»
  - Al volver: «Las luces del Sistema Madre brillan en el casco del Faro. Ya estamos aquí.» (era «En casa.», pero la nave también vuelve a otros sistemas)
  - Impacto: «El golpe alcanza {m}. El Faro lo encaja; ha pasado por cosas peores.»
  - Informe final: «Otra misión cumplida, sin ruido.»

**Halcón**: alas en flecha y siete motores.
- **Personalidad:** prisa, orgullo y un poco de chulería.
- **Tono:** frases cortas y con energía.
- **Frases:**
  - Al zarpar: «Siete motores a la vez. El Halcón ya está fuera antes de que se cierre la compuerta.»
  - Al volver: «El Halcón frena en el último segundo, como siempre.»
  - Impacto: «Un disparo alcanza {m}. El piloto jura que el próximo lo esquiva.»
  - Informe final: «Ida y vuelta en lo que otros tardan en trazar la ruta.»

**Sombra**: un casco enorme de facetas angulosas y luces mínimas.
- **Personalidad:** silenciosa, desconfiada y vigilante.
- **Tono:** frases secas, como un informe de inteligencia.
- **Frases:**
  - Al zarpar: «La Sombra sale con las luces apagadas. Nadie la ve irse.»
  - Al volver: «Vuelve como se fue: sin avisar.»
  - Impacto: «Alguien ha tocado {m}. La Sombra lo anota; no se le escapará dos veces.»
  - Informe final: «Misión cerrada. Sin testigos.»

**Halo**: un anillo habitable que gira alrededor de un eje, hecho para viajes largos.
- **Personalidad:** contemplativa y científica, con nostalgia de los que esperan en casa.
- **Tono:** frases largas y pausadas.
- **Frases:**
  - Al zarpar: «El anillo del Halo empieza a girar. Allí fuera, cada día pesa más.»
  - Al volver: «Al volver, siempre parece que hemos estado fuera más tiempo del que marca el reloj.»
  - Impacto: «La tormenta atraviesa el anillo. El blindaje del eje protege {m} todo lo que puede.»
  - Informe final: «Datos nuevos para el archivo. Alguien, algún día, los necesitará.»

**Bastión**: un cilindro blindado de placas, con la boca encendida en la proa entre dos cuernos y cuatro cápsulas hexagonales.
- **Personalidad:** pesado, terco y paciente; aguanta lo que le echen.
- **Acorazado y nave de chárter.** Además de ir blindado, se dedica a llevar pasaje y carga de otros, sobre todo en chárter. Está inspirado en las naves de la Cofradía de navegantes de Dune: un transportista antiguo, discreto y de fiar, con rutas y costumbres propias, que cobra por llevar a otros a salvo por el espacio.
  - En los textos puede salir esta idea: pasajeros importantes que viajan en silencio, contratos que se cumplen al pie de la letra, el viaje como un servicio casi sagrado.
  - Como en todos los cascos, sin citar nombres ni frases de la saga: nada de «Cofradía», «especia» ni «navegantes» tal cual.
- **Tono:** voz grave y sobria, casi ceremonial.
- **Frases:**
  - Al zarpar: «El Bastión se despega del muelle despacio, placa a placa.»
  - Al volver: «El Bastión vuelve con arena de otros mundos entre los remaches.»
  - Impacto: «Las placas sobre {m} se doblan, pero aguantan.»
  - Informe final: «Resistimos. Es lo que hace el Bastión.»

**Tridente**: una proa central y dos laterales unidas por un travesaño.
- **Personalidad:** nocturno, de neón y lluvia; melancólico y muy humano, cuida de los demás.
- **Tono:** imágenes de ciudad de noche.
- **Frases:**
  - Al zarpar: «Las tres proas del Tridente cortan la niebla del muelle.»
  - Al volver: «Desde el puente, el Sistema Madre parece una ciudad bajo la lluvia.»
  - Impacto: «Un mamparo cede junto a {m}. El travesaño reparte el golpe entre las tres proas.»
  - Informe final: «Otra tripulación que vuelve a casa gracias a nosotros.»

**Arca**: un cuerpo largo y estrecho, con cuatro módulos propulsores al final de sus brazos (son los «pontones» de sus frases).
- **Personalidad:** carguero obrero, práctico y cansado, con humor de turno de noche. Tiene pasillos largos y algún ruido que nadie explica.
- **Tono:** frases de currante con un punto inquietante.
- **Frases:**
  - Al zarpar: «Los cuatro pontones del Arca van llenos. Por delante, días de pasillos oscuros.»
  - Al volver: «El Arca atraca y la tripulación cuenta las horas extra.»
  - Impacto: «Algo golpea el casco cerca de {m}. En el Arca nadie quiere ir a mirar solo.»
  - Informe final: «Carga entregada. Nadie pregunta qué había dentro.»

**Dónde salen estos textos:**
- **Impactos y bloqueos del escudo:** cada casco tiene sus propias frases para cada amenaza (`THREATS[…].hits` y `blocks`). Si un casco no tiene frase para una amenaza, sale la de siempre.
- **Bitácora:** una frase al zarpar y otra al volver al Sistema Madre.
- **Informe final:** una línea propia en el informe de cada misión.

### Especialidad

Cada casco gana algo solo en las misiones de su tipo. En las demás funciona igual que el Faro. Como cambiar de casco tarda horas, elegir uno es elegir qué misiones prefieres.

| Casco | Especialidad | Ventaja en esas misiones |
|---|---|---|
| Faro | Ninguna | — |
| Halcón | Misiones cortas | +8 % ¢ |
| Arca | Misiones largas | +8 % ¢ |
| Halo | Exploración y Minería | +8 % ¢ |
| Sombra | Reconocimiento y Patrulla | +8 % ¢ |
| Bastión | Transporte y Chárter | +8 % ¢ |
| Tridente | Rescate y Escolta | +8 % ¢ |

- **Todas dan lo mismo: +8 % de ¢** en las misiones de su especialidad. Se nota siempre al cobrar. Ningún casco cambia el daño, el escudo ni los materiales.
- **Solo en las misiones sin plazo.** No cuenta en las urgentes, igual que el tamaño del Halcón y del Arca.
- **Por qué el mismo % para todos:** quien se fija en la especialidad elige sus misiones en el tablón, y la marca «Ideal para tu…» le empuja a eso. Con un tablón de 4 misiones, cada casco dedica más o menos la misma parte de su esfuerzo a su especialidad:
  - Halcón: hay una corta el 82 % de las veces, pero son pequeñas. Le va un ~66 % del esfuerzo.
  - Halo, Sombra, Bastión y Tridente: hay una misión de sus temas el 68 % de las veces. Les va un ~68 %.
  - Arca: hay una larga el 59 % de las veces, pero le dura el triple. Le va un ~73 %.

  Con más huecos en el tablón (Puente), se igualan todavía más. Para quien acepta misiones sin mirar, la diferencia es pequeña: unos 7 ¢ por misión del tablón el Halcón, 9 ¢ los de temas y 12 ¢ el Arca.
- **Fuera del Sistema Madre** cada sistema tiene sus propios temas, y la parte que toca a cada casco de temas cambia un poco: Halo 18–24 %, Sombra 23–28 %, Bastión 20–29 %, Tridente 24–32 %. Es una diferencia pequeña y solo dura los viajes, así que no se compensa.
- **Dónde va en el código:** el % se aplica al cobrar, junto a `cargoMult()` (`core/missions.js`), mirando el tamaño (`size`) o el tema (`topic`) del contrato.
- **En la pestaña Muelle:** cada tarjeta y cada fila muestran la especialidad en una línea, por ejemplo «Exploración y Minería · +8 % ¢».
- **En el tablón:** las misiones de la especialidad del casco que llevas salen con la marca «Ideal para tu Halo».
- **Faro:** se queda sin especialidad.

## Cambiar de casco

### Dónde y cuándo

- Solo en el **Sistema Madre**, en la pestaña **Muelle** (ver abajo).
- No se puede empezar durante una misión, un salto ni fuera del Sistema Madre.
- Tampoco mientras la alianza tenga un viaje en votación: así la alianza nunca zarpa con la nave en el muelle orbital.

### Cuánto tarda: el muelle orbital

El cambio no es inmediato. La nave pasa un tiempo en el **muelle orbital**, para crear anticipación y que el casco nuevo se sienta como un logro.

- Funciona como un salto: un contrato de reacondicionamiento sin cuota que dura lo que diga la tabla de abajo.
- Al empezar llega a la bitácora un informe grande («los técnicos retiran las placas del casco…») y no hay fragmentos intermedios. Al terminar llega otro informe grande que enseña la nave con el casco nuevo por primera vez.
- Mientras dura no se pueden aceptar misiones ni viajar. Las tareas y los hábitos siguen dando ¢, y la tripulación sigue cobrando su sueldo (el aviso de impago de Contabilidad lo tiene en cuenta como cualquier otro día).
- La tripulación y los módulos se conservan con su nivel y su estado.
- **Se puede cancelar** en cualquier momento, también al volver a un casco que ya has llevado. Volver a montar el casco anterior tarda **la mitad de lo que llevaba el cambio, con un mínimo de 15 minutos y un máximo de 4 horas**:
  - La mitad de lo trabajado se redondea al minuto: a los 20 minutos, tardas 15 minutos (el mínimo); a 1 hora, tardas 30 minutos; a 2 h 40 min, tardas 1 h 20 min; a 10 horas, tardas 4 horas (el máximo).
  - Nunca menos de 15 minutos (aunque se cancele en el mismo minuto) ni más de 4 horas: a las 20 horas, tardas 4.
  - Es decir, `min(4, max(0.25, (horas que llevaba) / 2))`, redondeado al minuto y con el Hangar aplicado al máximo (el mínimo de 15 min no baja).
  - Antes de cancelar sale una confirmación con ese tiempo: «Tardaremos 1 h 20 min en volver a montar tu casco anterior. No se devuelven los ¢: el casco nuevo queda pagado».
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
| Halcón o Sombra (por rango), la primera vez | 1000 ¢ | 12 h |
| Halo, Bastión, Tridente o Arca (por historia), la primera vez | 2000 ¢ | 12 h |
| Montar un casco ya pagado que aún no has llevado (porque cancelaste su primer montaje) | 150 ¢ | 12 h |
| Volver a un casco que ya has llevado (el Faro incluido) | 150 ¢ | 4 h |

- Desbloquear un casco no basta: hay que pagarlo la primera vez que se monta. Desde entonces es tuyo.
- **El primer montaje de un casco siempre tarda 12 h**, aunque ya esté pagado. El cambio de 4 h solo vale para cascos que ya has llevado. Así cancelar nunca sirve de atajo: empezar un cambio, cancelarlo y volver a pedirlo nunca es más rápido que esperar 12 h (y la vuelta cuesta la mitad de lo trabajado, de 15 min a 4 h).
- Los de historia cuestan más porque piden acabar un sistema concreto; 2000 ¢ es más que el último nivel de un módulo (1000 ¢).
- Es un gasto de astillero: lo abarata el Taller (`yardMult`) y se anota en el libro de cuentas como `yard`.

## La pestaña Muelle

Una pestaña nueva del panel del sistema, **Muelle**, junto a Astillero, Mercado, Misiones y Tripulantes. Solo sale en el Sistema Madre. Con cinco pestañas, en el móvil la barra pasa de dos a tres columnas.

Es la propuesta D del lienzo, página «Tienda»: https://claude.ai/artifact/B1bEPENwmD2rhYk9kUTU7b#artboard-Agrupada. Los tres momentos del cambio están en https://claude.ai/artifact/B1bEPENwmD2rhYk9kUTU7b#artboard-Estados.

### Qué hay en la pestaña

De arriba abajo:

1. **Texto de entrada:** «Cambia el casco de tu nave. Los módulos y la tripulación se quedan como están. El cambio se hace en el muelle orbital y tarda 12 h, o 4 h si vuelves a un casco que ya has llevado.»
2. **Colección de cascos:** cuántos tienes de los 7 («3 de 7»), con una barra, y el saldo de ¢. Cuentan los cascos pagados, el Faro incluido.
3. **Tu flota:** los cascos que ya tienes, en tarjetas de dos columnas con el dibujo grande.
   - El que llevas: borde verde y marca «EN USO», sin botón.
   - Uno que ya has llevado: «150 ¢ · 4 h» y **Montar**.
   - Uno pagado que aún no has llevado (porque cancelaste su primer montaje): «Sin estrenar», «150 ¢ · 12 h» y **Montar**.
4. **Por conseguir:** los demás, en filas con una miniatura a la izquierda, en dos grupos:
   - **Por rango:** Halcón y Sombra.
   - **Por historia:** Halo, Bastión, Tridente y Arca.

   Cada fila, según su estado:
   - **Desbloqueado:** dibujo en color, «Desbloqueado», el precio y el tiempo («1000 ¢ · 12 h») y **Montar**. Si no llega el saldo, en lugar del botón: «Faltan 580 ¢».
   - **Bloqueado:** dibujo en silueta oscura, borde discontinuo, un candado con lo que falta («Acaba la historia de Canopo» o «Llega a Capitán de fragata · te faltan 340 méritos») y el precio en gris, para saber cuánto ahorrar.

Las miniaturas son siluetas sencillas de los dibujos de cada casco (`HULL_THUMB`, en `ui/hull-art.js`).

Cada tarjeta y cada fila llevan debajo del nombre la especialidad del casco, por ejemplo «Misiones cortas · +8 % ¢» (ver «Especialidad»). En el Faro dice «Todoterreno».

### Montar un casco

Al pulsar **Montar** sale una hoja de confirmación (como la ficha de un módulo en el móvil):

- «Montar el Sombra», con el casco actual → el nuevo.
- Coste, saldo después, tiempo y cuándo estará listo («jue 3, 14:20»).
- «Mientras la nave esté en el muelle orbital no podrás aceptar misiones ni viajar. Las tareas y los hábitos siguen dando ¢ y la tripulación sigue cobrando.»
- Botones **Montar · 1000 ¢** y **Ahora no**.

### Con la nave en el muelle

Arriba de la pestaña sale una tarjeta cian «En el muelle orbital»:

- El casco actual → el nuevo, «Faltan 19 h» y una barra de progreso.
- «Listo el jue 3, 14:20 · sin misiones ni viajes hasta entonces».
- El botón **Cancelar el cambio**, con borde ámbar.

El resto de la pestaña se ve apagado, con los botones desactivados y la nota «No puedes montar otro casco hasta que termine este cambio».

### Cancelar

Al pulsar **Cancelar el cambio** sale otra hoja, en ámbar:

- «¿Volver al Faro?», con el casco nuevo → el anterior.
- Cuánto llevas («2 h 40 min»), cuánto tarda la vuelta («1 h 20 min», con la regla de «Cuánto tarda») y lo que se devuelve («0 ¢»).
- «Tardaremos 1 h 20 min en volver a montar tu casco anterior. No se devuelven los ¢: el Sombra queda pagado y podrás montarlo más adelante por 150 ¢ (12 h).»
- Botones **Cancelar el cambio** y **Seguir con el Sombra**.

Mientras se vuelve, la tarjeta de arriba pasa a ámbar: «Volviendo al Faro · faltan 3 h», sin botón de cancelar.

### Cuando no se puede montar

Si la alianza tiene un viaje en votación, los botones **Montar** se desactivan y arriba sale un aviso: «Hay un viaje de la alianza en votación. Podrás cambiar de casco cuando se decida.»


## Fases de implementación

Todo va detrás de un interruptor, `HULLS_ON` en `config.js`, igual que `TRAVEL_ON` con los viajes. Mientras esté apagado, el jugador no ve nada: ni pestaña, ni cascos, ni especialidades. Se enciende al acabar la fase 7, con todo hecho: dibujos, escena del muelle, especialidades y carácter. Cada fase lleva sus tests (`npm test`) y termina en un commit.

### Fase 1 — Catálogo y partida (hecha)

- **`HULLS` en `config.js`:** los cascos del catálogo (siete al principio; hoy, once). Cada uno lleva:
  - el nombre;
  - cómo se desbloquea: por rango (Capitán de fragata) o por historia (el sistema cuya historia hay que acabar);
  - el precio del primer montaje (1000 o 2000 ¢);
  - la especialidad: un tamaño (`short`/`long`) o dos temas.
- **Partida (`normShip`, `store.js`):**
  - `ship.hull`: el casco que llevas, `'faro'` por defecto.
  - `ship.hulls`: los cascos que tienes, con `{paid, worn}`.
  - Las partidas antiguas empiezan con el Faro pagado y llevado.
- **`core/hulls.js`, sin vista:**
  - si un casco está desbloqueado (`rankIdx`, `state.ship.story` y el número de capítulos de `SYSTEMS[…].story`);
  - qué cuesta y cuánto tarda montarlo, con `yardMult`;
  - si se puede empezar el cambio y, si no, por qué: fuera del Sistema Madre, con un contrato en curso, o con un viaje de la alianza en votación (este último dato lo pasa la vista, porque el núcleo no lee la alianza).

### Fase 2 — El muelle orbital (hecha)

- **Contrato nuevo `kind:'refit'`** en `CONTRACT_KINDS`: fuera del sistema, sin cuota y con hora de fin, como el salto.
- **Empezar el cambio:**
  - cobra el precio, lo anota como `yard` en el libro de cuentas y marca el casco como pagado;
  - crea el contrato con las horas de la tabla de precios.
- **Mientras dura:**
  - sin fragmentos intermedios: `told` solo marca que el informe del principio ya se contó;
  - al terminar, el informe grande y el casco nuevo puesto y marcado como llevado;
  - se engancha en `checkContractEnd`, igual que `arrive()`.
- **Cancelar:**
  - pasa el contrato a vuelta, con `min(4, max(1, ceil(horas)))` horas;
  - el casco nuevo queda pagado;
  - al terminar la vuelta, una entrada en la bitácora.
- **Que las misiones ignoren el contrato de cambio:** el avance, `finishIfDone` y el tablón tratan ya aparte los saltos (`c.kind==='jump'`). Hay que tratar igual este contrato.

Cómo ha quedado (`core/refit.js`, tests en `test/refit.test.js`):

- **Los contratos sin cuota** (el salto y el cambio de casco) llevan `quota:false` en `CONTRACT_KINDS`, y `hasQuota()` sustituye a las comprobaciones de `kind==='jump'`. En ellos:
  - no se suma avance;
  - no hay habilidades;
  - no se pueden abandonar;
  - el tablón se queda congelado.
- **El casco de antes** sigue puesto (`ship.hull`) hasta que acaba el cambio. Si se cancela, nunca llega a cambiar.
- **La tripulación** no gana experiencia en el muelle, porque no es una misión. Al salir, desembarcan los que tenían el contrato terminado, igual que al volver de una misión.
- **Bitácora:** las entradas son de un tipo nuevo, `refit` («MUELLE», «Informe del muelle»).
  - Al empezar: el informe grande.
  - Al terminar: «Casco nuevo: Halcón» o, si ya lo habías llevado, «De nuevo con el Faro». El relato acaba con una frase del casco nuevo (`aboard` en `core/voice.js`).
  - Al cancelar: «Cambio cancelado: vuelta al Faro».
  - Al acabar la vuelta: «Vuelta al Faro terminada».
- **Alianza:** con la nave en el muelle no se puede proponer un viaje ni un capítulo, ni aceptar una invitación que obligue a saltar.
  - Si otro miembro abre una votación y la alianza zarpa, tu nave la sigue al salir del muelle.
  - Un capítulo en grupo que salga mientras tanto también te espera: te unes al salir, si sigue en marcha.
- **Partida guardada:** un cambio en curso se guarda con la partida. Si no cuadra, se descarta: por ejemplo, si `from` no es tu casco o `to` no existe.

### Fase 3 — La pestaña Muelle (hecha)

- **La pestaña** se añade a `HOME_TABS` y a `index.html`. Solo sale en el Sistema Madre; en el móvil, la barra pasa a tres columnas.
- **El contenido de la propuesta D:**
  - la colección de cascos;
  - Tu flota;
  - Por conseguir, separado en «por rango» y «por historia».
- **Las hojas:** la de montar y la de cancelar.
- **La tarjeta de arriba:** en cian con la nave en el muelle y en ámbar mientras vuelve.
- **El aviso de votación.**
- **Las miniaturas:** se pasan a SVG en la vista las siluetas del componente `Casco` del lienzo de la tienda.
- **La etiqueta de estado** (`statusTxt`/`chipTxt`): «Muelle orbital · Faro → Halcón · faltan 19 h».

Cómo ha quedado (`ui/dock-view.js`):

- **Para verla antes de encender `HULLS_ON`:** en la consola del navegador, `localStorage.setItem('spaceship-commander:hulls','1')` y recargar. Para quitarla, `removeItem`. Ya no hace falta, porque `HULLS_ON` está encendido, pero sigue sirviendo si algún día se apaga.
- **Con la nave en el muelle** es como estar fuera del sistema, así que las pestañas se ocultan, igual que en un salto. En su lugar sale el panel del muelle:
  - los dos cascos, el de antes y el nuevo;
  - «quedan 19 h · hasta jue 3 dic, 14:20», con la misma forma que en el salto y en las misiones;
  - la barra de progreso;
  - **Cancelar el cambio**.

  Mientras vuelve al casco de antes, el panel pasa a ámbar: «Volviendo al Faro». No hay una lista de cascos apagada debajo, porque la pestaña Muelle no se ve.
- **La etiqueta de estado** dice «▶ Muelle orbital · Faro → Halcón · quedan 19 h» durante el cambio y «▶ Cancelando · vuelta al Faro · quedan 2 h» al cancelar. Dice «quedan», como en el resto del juego, en vez de «faltan».
- **Los títulos llevan el artículo de cada casco:** «Montar la Sombra», «¿Volver al Faro?», «Seguir con la Sombra».
- **El aviso de votación** sale solo con los viajes encendidos (`TRAVEL_ON`), porque sin ellos no hay votaciones.

### Fase 4 — Los dibujos de los cascos (hecha)

- `shipArt()` dibuja el casco que llevas a partir de los bocetos del lienzo «Diseños de nave».
- **Lo que hay en cada casco:** su silueta y dónde van sus módulos (puente, motores, bodega, antena, camarotes y las cuatro cápsulas).
- **Lo que no cambia:** cada módulo crece con su nivel y se apaga con su estado, igual que en el Faro.
- **Escenas:** el sistema, la órbita, la misión y el salto funcionan con todos los cascos.
- Es la fase más grande: siete dibujos (hoy, once), que se pueden hacer de uno en uno.

Cómo ha quedado, con el rediseño de diciembre de 2026 (`ui/hull-art.js`, con las piezas de `ui/hull-kit.js`; tests en `test/hull-art.test.js`):

- **Cada casco** dice dónde y cómo van sus piezas:
  - lo que va debajo de los motores (el anillo del Halo y las mandíbulas de la Mantis);
  - los motores y sus llamas;
  - el casco;
  - el puente, la antena, los camarotes, la bodega y las cuatro cápsulas.

  `shipArt()` las monta en ese orden y les aplica el estado de cada módulo, como antes.
- **Las piezas** son las de los bocetos y crecen igual en todos:
  - el plato de la antena se ensancha;
  - la bodega se alarga;
  - los camarotes tienen una ventana por litera, en dos columnas (tres en la Mantis y cuatro en la Mula);
  - las luces de las cápsulas crecen.
- **Las toberas** (`jets`) son las de cada boceto: 7 en el Halcón; 5 en el Arca y el Yunque; 4 en el Tridente; 3 en el Faro, el Halo, el Bastión, la Mantis y la Mula; 2 en la Sombra, y 1 en el Dardo. Con los motores encendidos (en misión, en órbita y en el salto), la boca es blanca y sale una llama en punta, que se alarga con el nivel de Motores y más en el salto, siempre hacia popa. Apagados (en el sistema y en el muelle), la boca es oscura y no hay llama.
- **El Faro** también cambió con el rediseño: ahora es una lanzadera con alas en delta.

### Fase 5 — La escena del muelle (hecha)

- Cuando el contrato es de cambio, `shipScene()` devuelve `'refit'` y se dibuja la propuesta 5:
  - el anillo con el progreso;
  - el casco nuevo desmontado;
  - los drones.
- **Al cancelar:** la variante en ámbar, que va al revés.
- **Con `prefers-reduced-motion`:** sin animaciones.

Cómo ha quedado (`ui/dock-art.js`):

- **Vale para todos los cascos:** cada casco dice en `ui/hull-art.js` dónde están sus cápsulas y cuál es su silueta. La escena:
  - separa las cápsulas hacia fuera, sujetas por los brazos;
  - separa la antena hacia un lado (la línea sale del pie de su mástil: `antAt`, en cada casco);
  - deja el puente y los motores montados en el casco nuevo (diciembre de 2026: un puente flotando se veía raro).

  Los brazos salen del anillo en la dirección de cada cápsula, así que se adaptan al casco.
- **Mientras se cambia:**
  - las piezas esperan fuera;
  - la antena flota: sube y baja unos 10 puntos y se inclina un poco;
  - cada cápsula se desliza hacia fuera y hacia dentro a lo largo de su brazo, sin soltarse;
  - las líneas discontinuas de cada pieza a su sitio corren hacia el casco nuevo;
  - el arco cian se llena en el sentido del reloj;
  - los drones giran en 30 s y sueldan: cada 5 s uno dispara un láser de 1,2 s al pasar por la proa o por la popa (donde todos los cascos tienen chapa) y saltan chispas donde toca.
- **Al cancelar:**
  - las piezas se van acercando a su sitio según avanza la vuelta;
  - del casco nuevo queda el contorno en ámbar discontinuo;
  - del cambio queda un arco cian tenue donde se quedó;
  - un arco ámbar avanza contra el reloj;
  - los anclajes de los brazos parpadean;
  - los drones giran al revés en 20 s.
- **El progreso** se calcula en centésimas y el dibujo se repinta cada minuto, solo si ha cambiado. Así las animaciones no se reinician a cada momento.
- **Las animaciones** son clases de CSS (`dk-bob`, `dk-slide`, `dk-flow`, `dk-drones`, `dk-blink` y, para las soldaduras, `dk-weld`, `dk-beam`, `dk-glow`, `dk-spark`) y se paran con `prefers-reduced-motion`. El anillo sigue marcando el progreso.

### Fase 6 — Especialidades (hecha)

- **Al cobrar:** +8 % de ¢ si la misión sin plazo es del tamaño o de los temas del casco que llevas (`core/missions.js`, junto a `cargoMult()`).
- **En el tablón:** la marca «Ideal para tu Halcón».
- **En la pestaña Muelle:** la línea de la especialidad en cada tarjeta y en cada fila.

Cómo ha quedado (`core/hulls.js`: `specFits`, `specMult`, `specTxt`; tests en `test/hulls.test.js`):

- **Al cobrar** (`finishContract`), los ¢ se multiplican por 1,08 si la misión es sin plazo y de la especialidad del casco que llevas. Las urgentes y los capítulos de historia no cuentan.
  - También cuenta en el cobro parcial cuando un salto o un capítulo cancela la misión.
  - El informe de la misión lo dice en una línea: «Especialidad del Halo: +8 % de ¢».
- **En el tablón:**
  - la paga de las misiones de tu especialidad ya incluye el 8 %;
  - debajo sale «Ideal para tu Halo · +8 % ¢».
- **En la misión en curso:** la recompensa incluye el 8 %, con «+8 % ¢ por el Halo» al lado, como la Navegación.
- **En la pestaña Muelle:** cada tarjeta y cada fila llevan la especialidad debajo del nombre: «Misiones cortas · +8 % ¢», «Exploración y Minería · +8 % ¢» o «Todoterreno» en el Faro.

### Fase 7 — Carácter (hecha)

- **Frases de cada casco:**
  - impactos y bloqueos del escudo, para cada amenaza;
  - al zarpar y al volver al Sistema Madre;
  - en el informe final.
- **Lo que hay que escribir:** las frases de cada casco, a partir de sus fichas. Si un casco no tiene la suya, sale la de siempre.

Cómo ha quedado (`core/voice.js`, tests en `test/voice.test.js`):

- **Frases por casco**, sacadas de las fichas:
  - dos al zarpar, dos al volver y dos para el informe;
  - en los seis cascos nuevos, además, una frase de impacto y otra de bloqueo para cada una de las cinco amenazas.

  El Faro usa las frases de impacto de siempre.
- **Dónde salen:**
  - **Al zarpar** en una misión, una entrada en la bitácora sin aviso, porque el botón ya avisa: «Zarpas: misión Rescate» y la frase.
  - **En el informe** de una misión cumplida, una línea del casco. En los capítulos de historia no sale, porque tienen su propio relato.
  - **Al llegar a bordo**, al terminar un cambio de casco: el informe final acaba con una de las dos frases `aboard` del casco nuevo.
  - **Al volver al sistema**, después de «De vuelta en…», al cumplir, al expirar o al acabar un capítulo.
  - **En los impactos y bloqueos**, la mitad de las veces la frase del casco y la otra mitad una de las de siempre. Así el casco se nota sin perder variedad.
- **Las frases al volver** no dan por hecho el Sistema Madre: usan el sistema en el que está la nave («las luces de Canopo», «vuelve al Umbral»).
- **El Bastión** lleva su idea de nave de chárter: pasajeros, contratos que se cumplen al pie de la letra. Ninguna frase cita nombres ni palabras de las películas, y un test lo comprueba.

**`HULLS_ON` está encendido.** Las partidas que ya existían reciben la novedad «Novedad: el Muelle y los cascos». Las nuevas empiezan ya con ella vista, como las demás novedades.

### Decidido para la fase 2

- **Con la nave en el muelle es como estar fuera del sistema** (`isAway`): se cierran el astillero, el mercado y el tablón, que se congela como en un salto.
- **Con la nave en el muelle no se puede abrir una votación de viaje de la alianza.** Esto, junto con no poder empezar un cambio con una votación abierta, impide que la alianza zarpe con la nave en el muelle.

## La nave en la alianza

En la vista de alianza, cada fila de **Miembros** enseña la nave de ese miembro tal como la ve él. Es la propuesta B' del lienzo, página «Alianza»: https://claude.ai/artifact/B1bEPENwmD2rhYk9kUTU7b#artboard-MiembrosNave

**Qué lleva cada fila:**
- la miniatura con el dibujo de la nave (76 px), con la escena en la que está: en el sistema, en misión, en un capítulo, saltando o en el muelle orbital;
- el nombre del miembro con sus etiquetas (FUNDADOR, TÚ);
- el nombre de la nave, si tiene, y el casco: «Rocinante · Halcón». En el muelle sale el cambio: «Faro → Sombra»;
- dónde está, con un punto de color y sin cifras: «En el Sistema Madre», «En misión», «En un capítulo de la historia», «Saltando a Canopo» o «En el muelle orbital»;
- la barra del porcentaje del día, que ya existía. Se comparte aparte y tiene su propio interruptor.

**Lo que no lleva:** ni el tema de la misión, ni cuotas, ni horas o fechas, ni nivel. Tocar la nave no hace nada.

**Cómo funciona:**
- **La tarjeta de la nave** (`core/card.js`, `shipCard`) es lo único que se comparte:
  - el nombre de la nave y el casco;
  - el nivel y el estado de cada módulo, y las literas;
  - el sistema y la escena;
  - del salto, adónde va;
  - del muelle, de qué casco a cuál y cuánto lleva, de 5 en 5 %, solo para dibujar el anillo.

  Se comparte siempre, sin interruptor.
- **El juego la publica** cuando cambia (`features/alliance-share.js`, `syncShip`), junto con el progreso del día, en `POST /api/alliance/ship`.
- **El servidor** la valida (`cleanShip` en `src/alliance.js`), guarda solo las claves esperadas en `alliance_members.ship` (migración `0011_alliance_ship.sql`) y la devuelve con cada miembro.
- **El dibujo:** `shipArt()` dibuja a partir de una tarjeta. Sin argumentos, la de tu partida, con el muelle en centésimas. `shipArtFor(tarjeta, sufijo)` dibuja la de otro miembro, con los id de sus degradados propios para que varias naves convivan en la página. Antes de dibujarla, `cleanCard` limpia lo que llega del servidor.
- **Tu propia fila** sale de tu partida, no de lo publicado, así que siempre está al día.
- **Tests:** `test/card.test.js` y los de la nave en `test/alliance.test.js`.

**Despliegue:** hay que aplicar la migración `0011_alliance_ship.sql` (`npm run db:remote`) **antes** de desplegar el Worker. Sin la columna `ship`, la consulta de la alianza falla.
