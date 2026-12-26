# La nave insignia de la alianza

> Sustituye al plan de la Base personal (`docs/plan-base.md`, borrado en diciembre de 2026). La idea de fondo era una base **de la alianza**, no de cada jugador; como la alianza ya viaja junta, encaja mejor una nave grande que la acompaña que una estación fija en el Sistema Madre. De aquel plan se aprovechan las salas por niveles, la Academia, el Hangar y el dibujo por niveles.
>
> Sale de la idea 1 de `docs/ideas-gamificacion.md` y cubre el hueco E5 de `docs/pendientes.md`: a partir de unos tres meses no hay en qué gastar.

Una alianza puede **construir** su nave insignia: una nave tan grande que lleva hangares, su propia sala de navegación y salas propias. Primero hay que ahorrar entre todos para construirla, por etapas, hasta botarla. Una vez botada viaja con la alianza, se amplía sala a sala y da comodidades a sus miembros: cambiar de casco fuera del Sistema Madre y más deprisa, formar a la tripulación, acortar los saltos de toda la alianza. Las naves de los miembros vuelan a su lado, escoltándola, y entran en su hangar cuando cambian de casco.

## Qué es y qué no es

**Es:**

- Un objetivo de grupo: construir la nave entre todos y botarla.
- La nave de la alianza, una por alianza. Una vez botada, viaja siempre con ella.
- Cuatro salas independientes en la primera versión. El Hangar y la Astrometría tienen cinco niveles; las demás, tres.
- Una colecta por etapa y por sala: cualquier miembro aporta los ¢ que quiera; cuando se llena, la etapa o la sala avanza al momento.
- Un dibujo muy alargado, en una ventana con scroll, con las naves de los miembros escoltándola.
- Un gasto de ¢ a largo plazo, compartido: 5 000 ¢ construirla y 67 400 ¢ las cuatro salas completas.

**No es:**

- Otro multiplicador de ¢. No da ingresos, ni bonificaciones de paga, ni descuentos de precio.
- Una tarea diaria. No hay producción que recoger, ni temporizadores, ni rachas, ni nada que caduque.
- Una obligación. Nadie tiene que aportar, y quien no aporta recibe las mismas ventajas.
- Una clasificación. No hay tabla de quién ha aportado más (ver «Lo que se ve de cada uno»).
- Una votación. Cada aportación es individual y se confirma en el momento.
- Contenido obligatorio. Una alianza que no la construya sigue jugando exactamente igual.

Las reglas de `docs/ideas-gamificacion.md` se cumplen todas:

- **Los materiales son opcionales.** Todo se paga solo con ¢. La primera versión no pide materiales.
- **Nada obliga a jugar más cada día.** Nada se acumula ni se pierde por no entrar.
- **Nada se bloquea esperando una decisión.** Aportar no espera a nadie. El nombre tiene un valor por defecto.
- **No se comparten tareas ni hábitos, y no hay clasificaciones de esfuerzo.** Se aportan ¢, no esfuerzo, y nadie ve cuánto ha puesto cada uno.

## La construcción

Ninguna alianza empieza con nave insignia.

### El encargo

- **Lo hace el fundador.** Elige uno de los seis cascos (ver «El casco») y pulsa **Encargar la nave**. Sin encargo no hay obra ni colecta.
- **Hasta el encargo, los demás miembros no ven nada:** ni la sección, ni los cascos, ni un aviso de espera. Para ellos, la nave insignia aparece de golpe con el anuncio del chat: «Ana ha encargado una nave insignia de tipo lanza».
- **Cómo se enteran de que existe:** por la novedad que se publica al encender la función, que llega a todos los jugadores y dice que el fundador de cada alianza puede encargarla.
- **El casco no se cambia después**, ni durante la obra ni una vez botada, salvo las naves de cuando solo había tres (ver «La selección»). Si el fundador se va, la nave se queda como está.
- **En una alianza de uno**, el fundador es quien juega: encarga y construye.
- **Una excepción a la regla de no bloquear** (`docs/ideas-gamificacion.md`): sin el fundador no hay nave insignia. Se acepta porque no bloquea nada más del juego, y porque el fundador ya tiene esa última palabra en los viajes. Si un día el cargo pasa a otro miembro cuando el fundador lleva mucho sin entrar, este caso queda cubierto.

### La selección

Las naves encargadas cuando solo había tres cascos pueden cambiar **una vez, gratis y al momento** a cualquiera de los seis (diciembre de 2026).

- **Quién:** solo el fundador, con la nave ya botada (también de camino). Si estaba en obra, la elección le espera a la botadura. Si el cargo pasa a otro miembro, la elección pasa con él.
- **Dónde:** en la pestaña Insignia, una sección **Selección de nave insignia** encima de la nave, con los seis cascos y el actual marcado. Mientras no elija, la pestaña lleva un punto. Los demás miembros no la ven.
- **Quedarse con la actual también es elegir:** la sección desaparece y ya no vuelve. Una hoja lo confirma antes, en los dos casos.
- **Qué se conserva:** el nombre, las salas con sus niveles y sus botes, y el viaje si va de camino. Si el casco cambia, el chat lo cuenta; si no, no.
- **Las que se encarguen después no la tienen:** ya eligen entre los seis.
- **Cómo se enteran:** por la novedad `flagship-hulls-2026-12`, que anuncia los tres cascos nuevos y el cambio.
- **En el servidor:** la columna `repick` de la migración `0019_flagship_repick.sql`, que la pone a 1 en las naves que ya estaban. Sin ella no sale la sección y todo lo demás sigue igual: da igual desplegar antes o después de migrar.

### Las etapas

Se construye en el astillero orbital del Sistema Madre, en cuatro etapas, cada una con su colecta:

| Etapa | Coste | Qué se ve |
|---|---:|---|
| **Quilla** | 800 ¢ | La espina de la nave entre andamios ámbar |
| **Casco** | 1.600 ¢ | Las placas del casco, aún sin luces |
| **Motores** | 1 400 ¢ | Las toberas a popa, apagadas |
| **Sistemas** | 1 200 ¢ | Luces, ventanas y el puente encendidos |
| **Total** | **5 000 ¢** | |

- **Antes de botarla** no hay salas ni ventajas. La sección enseña la nave a medio construir, la etapa en curso y su bote.
- **Dónde se construye:** siempre en el astillero orbital del Sistema Madre, esté donde esté la alianza. Se puede aportar desde cualquier sistema. Así nadie tiene que volver a casa para construirla, y Aquerón, que no tiene astillero, no es un problema.
- **Por qué 5 000 ¢:** tiene que ser un objetivo de semanas, no de meses, también para una alianza de uno. Lo largo viene después, con las salas.
- **Las etapas van en orden**: no se puede aportar a los motores antes de terminar el casco.
- **Si la alianza se disuelve** con la nave a medio construir, la obra se pierde, como la nave botada.

### La botadura y el viaje hasta la alianza

Al llenarse la última etapa, la nave sale del astillero. Lo que pasa después depende de dónde esté la alianza:

- **En el Sistema Madre:** la nave sale del astillero y ya está con vosotros.
- **En otro sistema:** la nave hace el salto desde el Sistema Madre, con la misma duración que el de la alianza (`jumpDays`; por ruta conocida, `knownDays`): a Canopo, 4 días; a Aquerón, 5, o 24 h si la alianza ya conoce la ruta. La Astrometría aún no recorta nada: sus salas se construyen después.
- **Si la alianza está saltando en ese momento:** la nave va al mismo destino y llega cuando llegue lo último de las dos cosas, el salto de la alianza o el suyo.
- **Si la alianza salta mientras la nave va de camino:** la nave cambia de rumbo y llega con la alianza a su nuevo destino. Nunca se queda atrás.

**Mientras viaja:**

- Las salas ya se pueden pagar, pero sus efectos (Hangar, Academia, Astrometría) empiezan cuando llega.
- La sección lo dice: «De camino a Canopo · llega en 2 días 6 h».
- En el dibujo se ve la nave sola, en ruta, sin escolta.

**Dos momentos en la bitácora y el chat:**

- **Al salir del astillero:** «La nave insignia ha salido del astillero del Sistema Madre» (y, si va de camino, «… rumbo a Canopo»). Informe grande en la bitácora de cada miembro.
- **Al llegar a la alianza:** el momento grande. La escolta se forma y la oficial de enlace de cada jugador se presenta (ver «La voz de la nave insignia»). Con la alianza en el Sistema Madre, los dos momentos son uno.

## Las salas

Se abren al botar la nave.

| Sala | Nv. 1 | Nv. 2 | Nv. 3 | Nv. 4 | Nv. 5 | Total |
|---|---:|---:|---:|---:|---:|---:|
| **Hangar** | 1 000 ¢ | 1 800 ¢ | 2 800 ¢ | 4 000 ¢ | 5 400 ¢ | 15 000 ¢ |
| **Academia** | 1 200 ¢ | 3 000 ¢ | 6 000 ¢ | | | 10 200 ¢ |
| **Astrometría** | 1 500 ¢ | 3 500 ¢ | 7 000 ¢ | 11 000 ¢ | 15 000 ¢ | 38 000 ¢ |
| **Puente** | 500 ¢ | 1 200 ¢ | 2 500 ¢ | | | 4 200 ¢ |
| **Total** | | | | | | **67 400 ¢** |

Cada sala tiene los niveles que piden sus efectos: el Hangar sube de 10 en 10 % y la Astrometría de 5 en 5 %, así que tienen cinco, como los módulos; la Academia y el Puente tienen tres, y estirarlas a cinco haría cada paso demasiado pequeño.

Los precios son fijos, sea la alianza de uno o de cinco. Una alianza grande la termina antes, y eso es un motivo para unirse a una. Quien juega solo también la termina, más despacio: es justo el sumidero largo que pide E5. **Pendiente:** afinar los precios con los ingresos reales de un jugador a los tres meses.

### Hangar

Cambiar de casco donde esté la alianza, y más deprisa.

- **Nivel 1:** los cascos se pueden cambiar **en cualquier sistema** en el que esté la alianza, no solo en el Sistema Madre. También en Aquerón, que no tiene puerto: la nave insignia lleva su propio muelle.
- **Tiempo en el muelle:** **−10 % por nivel**, hasta −50 % al nivel 5. Vale para el primer montaje (12 h), los remontajes (4 h) y la vuelta al cancelar. **Sin redondear (al minuto)**: así los niveles bajos no pierden su efecto con tiempos cortos. El mínimo de 15 min de la vuelta no baja.

  | Cambio | Sin Hangar | Nv. 1 | Nv. 2 | Nv. 3 | Nv. 4 | Nv. 5 |
  |---|---:|---:|---:|---:|---:|---:|
  | Primer montaje | 12 h | 10 h 48 min | 9 h 36 min | 8 h 24 min | 7 h 12 min | 6 h |
  | Casco ya llevado | 4 h | 3 h 36 min | 3 h 12 min | 2 h 48 min | 2 h 24 min | 2 h |
  | Vuelta máxima al cancelar | 4 h | 3 h 36 min | 3 h 12 min | 2 h 48 min | 2 h 24 min | 2 h |
  | Vuelta mínima | 15 min | 15 min | 15 min | 15 min | 15 min | 15 min |

- **Precio:** el del Sistema Madre. Fuera de casa, el multiplicador del astillero del sistema no cuenta (el hangar es de la alianza, no del puerto); el descuento del Taller sí. Dentro del Sistema Madre, el precio de siempre.
- **Lo que no cambia:** hace falta no tener misión ni salto en curso (`busy`) y que no haya un viaje en votación (`voting`). El precio del casco, el tiempo de las misiones y los saltos no cambian.
- **En el código:** `refitBlock` deja de devolver `'away'` fuera del Sistema Madre con el Hangar a nivel 1; `hullQuote` usa las horas del Hangar y el precio de casa; `backHours` aplica el recorte a la vuelta. La cuenta es la misma en la tarjeta, en la hoja de montar, en el panel del muelle y en la hoja de cancelar.

### Academia

Forma a la tripulación.

- **Efecto:** al completar una misión, cada tripulante con contrato recibe **+1 / +2 / +3 XP** según el nivel.
- **Cuándo cuenta:** solo al cobrar una misión completa (`frac >= 1`). No cuenta en los capítulos de historia, ni en los saltos, ni en el muelle orbital, ni al abandonar, ni al expirar con la parte hecha.
- **A quién:** a cada tripulante con contrato en ese momento. Quien está sin contrato o con el sueldo pendiente no recibe nada, como con la XP normal.
- **Cuánto:** una cantidad fija por misión, no por día ni por hora.
- **Por qué no da ¢:** la XP acelera ascensos, y ascender cuesta ¢. Es una ventaja de progresión, no de economía.
- **En el código:** `finishContract` (`core/missions.js`) suma `academyXp()` y lo devuelve en `p.academy`; el informe de la misión (`core/ship.js`) añade «Academia de la nave insignia: +2 XP a cada tripulante con contrato».

### Astrometría

Acorta los saltos de toda la alianza. Sirve a todos, también a quien ya tiene los módulos al máximo: los saltos duran días. Se llama Astrometría, y no Navegación, para no confundirla con Navegación, el rol de los tripulantes (los Navegantes), que también acorta los saltos. En el código sigue siendo `nav`.

- **Efecto:** cada salto de la alianza dura **−5 / −10 / −15 / −20 / −25 %** según el nivel.
- **Se suma a los Navegantes** de las naves que zarpan (`NAV_JUMP`, hasta −15 %), con un **tope conjunto del 40 %**. Hoy el tope de los Navegantes solos es `NAV_JUMP_MAX` (15 %) y sigue igual para ellos.
- **Con las rutas conocidas:** primero se aplica la ruta conocida (el salto dura un 10 % del normal) y después el recorte, como ya pasa con los Navegantes.
- **Ejemplos**, con la Astrometría a nivel 5:

  | Salto | Sin nada | Nv. 5 | Nv. 5 y Navegantes al máximo |
  |---|---:|---:|---:|
  | Al Umbral (1 día) | 24 h | 18 h | 14 h 24 min |
  | A Canopo (4 días) | 4 días | 3 días | 2 d 9 h 36 min |
  | A Aquerón (5 días) | 5 días | 3 d 18 h | 3 días |
  | A Aquerón por ruta conocida (24 h) | 24 h | 18 h | 14 h 24 min |

- **A quién:** a todo el salto, porque la alianza salta junta. No depende de quién haya aportado.
- **Lo que no cambia:** los capítulos, las misiones y el muelle orbital. Solo los saltos.
- **Por qué no da ¢:** acorta una espera. No cambia lo que se gana.
- **En el código:** el servidor fija la llegada: `sail` (`src/alliance.js:790`) suma `navCut` de los Navegantes y el nivel de la sala, con el tope conjunto. El cliente repite la cuenta para enseñarla: `navCut` en `core/travel.js` y el ahorro en la tarjeta del viaje (`ui/alliance-view.js`), con una línea «la Astrometría de la nave insignia (−25 %)».

### Puente

Solo exhibición. No da ¢, ni XP, ni ventajas. Es la Sala de trofeos de la Base, pero de la alianza.

- **La historia:** los sistemas cuya historia ha terminado la alianza, con el final que eligió en Aquerón, y las rutas conocidas.
- **La flota:** el casco que lleva cada miembro, con el suyo marcado, y los cascos desbloqueados entre todos.
- **La nave:** cuándo se botó, los niveles de cada sala y lo que costó construirla.
- **Los tres contenidos están siempre**, en texto, desde el nivel 1. Encima va una **escena del interior** (`ui/bridge-art.js`) que gana una pieza y más luz con cada nivel; lo que falta sale en trazos discontinuos, con el nivel que lo trae:
  - **Nivel 1, la mesa de mapas:** los sistemas alrededor del Sistema Madre, con las rutas conocidas, las historias completadas y dónde está la alianza. Un sistema oculto no sale hasta que la alianza lo conoce.
  - **Nivel 2, la pared de pantallas:** hasta seis naves (la tuya y las demás por orden de llegada; hoy en una alianza caben cinco), con lo que hace cada una y su estado medio. La lista de la flota también lo dice.
  - **Nivel 3, el holograma:** la nave insignia, con su casco y sus salas a su nivel.
- **Por fuera**, el nivel 2 pone un módulo con su ventanal encendido y el 3, la cúpula de mando y dos antenas.
- **Al estrenar un nivel**, el cuadro sale desplegado la primera vez que lo ves (se recuerda en cada dispositivo), y el aviso del chat dice qué se estrena y lleva el botón «Ver el Puente».
- No cambia nada fuera de la vista.

### Más adelante: Reclutamiento

No entra en la primera versión. Se añade como una fase aparte cuando las cuatro primeras salas estén probadas.

| Sala | Nv. 1 | Nv. 2 | Nv. 3 | Efecto |
|---|---:|---:|---:|---|
| **Reclutamiento** | 800 ¢ | 2 000 ¢ | 4 000 ¢ | **+1 / +2 / +3 candidatos** en el tablón de tripulantes de la semana |

Da más donde elegir, no mejores candidatos ni más ¢. Ojo con E4 (`docs/pendientes.md`): no tiene que hacer más rentable a ningún rol.

## La colecta

Cada etapa de la construcción y cada sala tienen su bote para el paso siguiente.

- **Aportar:** el botón **Aportar** abre una hoja con cuatro opciones, de menos a más: 50 ¢, 200 ¢, 500 ¢ y «lo que falta». Las que no te llegan salen apagadas, como al reparar a un aliado.
- **Confirmar:** «Aportar 500 ¢ al Hangar (nivel 2: faltan 1 300 ¢)». Botones **Aportar · 500 ¢** y **Ahora no**.
- **Al confirmar:** la partida descuenta los ¢ y los anota en el libro de cuentas como `flagship`. El servidor acepta como mucho lo que falta; la partida devuelve el resto, como `settleAllyRepair`.
- **Cuando se llena:** la etapa o la sala avanza al momento, el bote vuelve a 0 y el chat lo anuncia: «La nave insignia ya tiene casco» o «La nave insignia estrena el Hangar, nivel 2». Cada miembro recibe un informe grande en la bitácora con la botadura y con la primera vez que se construye cada sala, y una entrada normal en lo demás.
- **Al máximo:** no hay botón, solo «Al máximo».
- **Sin alianza o sin conexión:** no se puede aportar. El resto del juego sigue igual.

### Lo que se ve de cada uno

- **Cada uno ve lo suyo:** «Has aportado 2 300 ¢ a la nave insignia». Se guarda en la partida (`state.cmd.stats.flagGiven`), no en el servidor.
- **La alianza ve el total** de cada bote, no quién lo ha puesto. El chat anuncia las etapas y los niveles, no las aportaciones.
- Así nadie compara y nadie se siente obligado a seguir el ritmo de otro.

### Si alguien se va, o la alianza se disuelve

- **Lo aportado no se devuelve.** Se queda en la nave insignia, que es de la alianza. La hoja de salir de la alianza lo avisa: «La nave insignia se queda con la alianza. Dejarás de tener sus ventajas».
- **Al salir, se pierden las ventajas** en cuanto la partida se entera. Un cambio de casco ya empezado fuera del Sistema Madre termina igual.
- **Al disolver la alianza**, la nave insignia desaparece con ella, botada o a medio construir. La hoja de disolver lo dice.
- **Quien entra** recibe las ventajas al momento, sin haber aportado nada, y su nave se une a la escolta.

## El nombre

- Por defecto, «Insignia de» y el nombre de la alianza.
- El fundador la puede rebautizar cuando quiera, también durante la construcción. El chat lo anuncia.
- Mismas reglas que el nombre de la nave de cada jugador (`normShipName`).

## El casco

La nave insignia tiene que parecer una nave capital de verdad, no una estación: muy larga, con masa y con una silueta que se reconozca. Puede inspirarse en las grandes naves de la ciencia ficción, pero la silueta tiene que ser nuestra, no la copia de ninguna.

Todos se ven desde arriba, con la proa a la derecha, como las naves del juego. Los primeros bocetos siguen en `docs/bocetos/` (`insignia-cuna.png`, `insignia-lanza.png` e `insignia-portanaves.png`; se generan con `node docs/bocetos/insignia.mjs`), pero **ya no son los del juego**: en diciembre de 2026 se rediseñaron los tres, eligiendo uno entre tres propuestas para cada uno, y se añadieron otros tres: Goleta, Ariete y Ciudadela (`docs/plan-goleta.md`, `docs/plan-ariete.md` y `docs/plan-ciudadela.md`).

| | Forma | Dónde van las salas | Qué aporta |
|---|---|---|---|
| **A · Baluarte** (`cuna`) | Una fortaleza con la proa partida en dos, como un rompeolas, y un gran cañón a lo largo del eje | El Puente y la Astrometría, en la terraza de popa; la Academia, en las dos proas; las bahías del Hangar se abren hacia dentro, al abrigo de las proas | Es la que más dice «nave insignia»: masa, amenaza y jerarquía |
| **B · Pica** (`lanza`) | Un casco fino y continuo, con aletas a popa y una proa de raíles | La Academia es un módulo y dos anillos habitables, vistos de canto; el Hangar, dos góndolas; el Puente, casi en la punta | Es la más rápida a la vista, y cada sala se ve crecer |
| **C · Albatros** (`portanaves`) | Un portaviones asimétrico, con la pista en ángulo, las catapultas y los ascensores en la cubierta | El Puente, en una isla a un lado; cuatro bahías de Hangar, dos por banda; la Astrometría, en una plataforma hacia la proa | Cuenta mejor que nada lo del hangar y las naves que entran y salen |
| **D · Goleta** (`goleta`) | Un casco esbelto con tres pares de velas solares y un bauprés | El Puente, en el alcázar de popa; la Academia, entre los palos; el Hangar y la Astrometría, en el castillo de proa | Es la más elegante, y la única con velas |
| **E · Ariete** (`ariete`) | Una proa de martillo, blindada y con un escudo por delante, un cuello de depósitos y dos motores enormes | El Puente, en el centro del martillo, con una bahía de Hangar en cada punta; la Academia, entre los depósitos; la Astrometría, a popa | Pura fuerza: la única con la proa más ancha que el centro |
| **F · Ciudadela** (`ciudadela`) | Un acorazado escalonado, como un zigurat | El Puente, en lo más alto; la Academia, en los primeros pisos; cuatro bahías de Hangar en los costados; la Astrometría, en la cubierta de proa | Es la más maciza: se lee por capas |

**Los seis están en el juego**, y el fundador elige uno al encargar la nave (ver «El encargo»). Todos dan exactamente lo mismo: las salas, los niveles y las ventajas son iguales, y solo cambia el dibujo. Así nadie elige mal.

**Cómo se construyen:** la quilla es una viga con cuadernas; el casco la cubre; los motores ponen también la popa (en la Pica, también las aletas, y en la Goleta, las velas); los sistemas encienden ventanas, luces, torretas y toberas.

**Todos llevan el mismo detalle:** planchas de tonos distintos, cantos con luz y sombra, terrazas, ventanas en racimos, rejillas, zanjas con maquinaria, marcas de peligro y una matrícula pintada.

**Cómo se dibujan sin repetir el trabajo:** las piezas (planchas, toberas, bahías, telescopios, cúpulas…) están una sola vez en `ui/flagship-kit.js`, y cada casco de `ui/flagship-hulls.js` es, sobre todo, unas siluetas y unas coordenadas. Cada pieza tiene su silueta (`shape`), que sirve para lo que falta y para el holograma, y su detalle (`deco`).

**Que vaya ligera:** cada casco se calcula una vez y se guarda; no hay filtros ni desenfoques, y solo se mueven las llamas, la escolta y las estelas del salto. Un test pone tope a los elementos, al peso y a las animaciones.

## El dibujo

### Una ventana con scroll

La nave es demasiado larga para enseñarla entera en un móvil. En lugar de encogerla, se dibuja grande y se enseña en una **ventana cuadrada con scroll horizontal** (maqueta: `docs/bocetos/insignia-ventana.png`).

- **El dibujo:** unas tres veces más ancho que alto (en los bocetos, 1.600 × 520). Dentro de la ventana se ve a la altura de la ventana, así que en un móvil se ve más o menos un tercio de la nave.
- **La ventana:** cuadrada en el móvil (el ancho de la columna); en escritorio, más ancha que alta, y si cabe entera no hay scroll.
- **Al abrir**, la ventana se centra en el hangar.
- **Debajo**, una fila de botones con las salas (Astrometría, Academia, Hangar, Puente). Al tocar uno, la ventana se desplaza hasta esa sala. Tocar la tarjeta de una sala hace lo mismo.
- **Que se note que hay más:** un degradado oscuro en los bordes por los que queda nave, y el texto «Desliza para recorrer la nave» la primera vez.
- **Táctil:** el scroll horizontal no bloquea el vertical de la página (`touch-action: pan-x pan-y`).
- **Teclado:** la ventana se puede enfocar y se mueve con las flechas.
- **Con `prefers-reduced-motion`**, los desplazamientos son instantáneos.

### La nave

- **Durante la construcción:** la nave de la etapa en curso entre andamios ámbar, con lo que falta en trazos discontinuos cian. La etiqueta dice «EN CONSTRUCCIÓN · Casco». Antes de aportar nada, toda la nave en trazos discontinuos: «PROYECTO».
- **Botada:** cada sala se dibuja en su sitio según su nivel. Una sala a nivel 0 se ve en trazos discontinuos.
- **Placa** en una esquina de la ventana, fija, fuera del scroll: el nombre y «Nv. total 5/14».

### Las naves de la alianza

Las naves de los miembros se ven **escoltando** a la nave insignia, con su casco, según la tarjeta que ya publica cada uno (`core/card.js`). Donde estén depende de lo que esté haciendo cada nave:

| Escena de la tarjeta | Dónde se ve |
|---|---|
| `home` | Volando en formación a un lado de la nave insignia, con su nombre |
| `refit` | **Dentro del hangar**, entre los brazos, con el casco a medio cambiar. Así el Hangar se ve trabajar |
| `jump` | En formación cerrada, todas juntas: durante el salto la alianza viaja unida |
| `away` | Su sitio en la formación, vacío, con el nombre y «De misión» |
| `orbit` | Su sitio vacío, con el nombre y «En el capítulo» |
| Sin tarjeta | Su sitio vacío, con el nombre |

- Cada miembro tiene un sitio fijo en la formación, por orden de llegada a la alianza, repartidos a lo largo de la nave por arriba y por abajo.
- **La diferencia de tamaño** entre las naves de los jugadores y la insignia es lo que cuenta lo grande que es. No se escala la escolta para que se vea mejor.
- **Durante la construcción y el viaje**, la nave se ve sola (en el astillero o en ruta). La escolta aparece cuando llega a la alianza.

**Movimiento:** un leve vaivén de la escolta y el brillo de los motores. En el salto, las estelas del túnel cruzan todo el dibujo de proa a popa a velocidad constante: 1,0 s en el eje y hasta 2,5 s, y más cortas, en los bordes. Con `prefers-reduced-motion`, quietos.

**Accesibilidad:** el SVG lleva un `aria-label` con la etapa o los niveles y dónde está cada nave («Nave insignia Albatros: Hangar nivel 2, Academia nivel 1, Astrometría nivel 0, Puente nivel 1; escoltándola, las naves de Ana y Luis; en el hangar, la de Sierra»).

## La vista

### En Spaceship › Alianza

Una sección **Nave insignia**, debajo de los miembros y encima de los viajes. Solo con alianza y con `FLAGSHIP_ON`.

**Antes del encargo (solo el fundador):**

1. **Cabecera:** «Nave insignia».
2. **Texto de entrada:** «Encarga una nave para toda la alianza. Elige su casco: todos dan lo mismo, solo cambia cómo se ve. No se puede cambiar después.»
3. **Los cascos**, cada uno en su ventana con scroll, con su nombre y una línea («Baluarte: una fortaleza con la proa partida en dos y un gran cañón en medio…»).
4. **Encargar la nave**, con una hoja de confirmación: «Encargar una nave insignia de tipo lanza. El casco no se podrá cambiar.»

Los demás miembros no ven la sección.

**Después del encargo, antes de botarla:**

1. **Cabecera:** el nombre y «En construcción».
2. **La ventana del dibujo**, con la nave a medio construir.
3. **Texto de entrada:** «Una nave para toda la alianza. Construidla entre todos, etapa a etapa. Cuando esté botada os dejará cambiar de casco donde estéis, formará a la tripulación y acortará vuestros saltos.»
4. **Las cuatro etapas** en una fila, con la que está en curso destacada, su barra («900 / 1.600 ¢») y el botón **Aportar**.

**Botada, de camino a la alianza:** como «Botada» (abajo), con «De camino a Canopo · llega en 2 días 6 h» en la cabecera y la nave sola en el dibujo. Las tarjetas de las salas dicen que sus efectos empiezan al llegar.

**Botada:**

1. **Cabecera:** el nombre, el sistema en el que está y el nivel total («Nv. total 5/14»).
2. **La ventana del dibujo**, con la fila de botones de las salas.
3. **Las cuatro salas**, en tarjetas (una columna en el móvil, dos en escritorio):
   - nombre y dibujo pequeño;
   - nivel con pips (cinco en el Hangar, tres en las demás);
   - qué hace ahora y qué hará al nivel siguiente;
   - barra del bote: «1 700 / 2 800 ¢»;
   - botón **Aportar**, o «Al máximo».
4. **El Puente**, plegado salvo al estrenar un nivel: su escena, la historia, la flota y la nave. En el móvil, la escena se desliza, centrada en la mesa.

**Siempre:**

- **Para el fundador:** «Rebautizar».
- **Pie:** «Lo que aportas no se devuelve y nadie ve cuánto has puesto. Las ventajas son para todos los miembros.»
- Sin conexión, la sección dice lo mismo que el resto de la vista de alianza: «No se pudo conectar».

### En Starport › Astillero

- **Fuera del Sistema Madre**, con el Hangar a nivel 1, salen los cascos debajo de los módulos, con la etiqueta «En el hangar de la nave insignia». Sin Hangar, no salen, como ahora.
- **En Aquerón**, con el Hangar a nivel 1, Starport enseña solo los cascos: «Aquí no hay puerto, pero el hangar de la nave insignia está abierto». El mercado y los tripulantes siguen cerrados.
- **En el Sistema Madre**, los cascos salen como siempre y la tarjeta enseña las horas con el Hangar.
- El panel del muelle orbital (`ui/dock-view.js`) dice «Hangar de la nave insignia: −30 % de tiempo» cuando se aplica.

### En la tarjeta del viaje (Spaceship › Alianza)

- La duración del salto ya cuenta la Astrometría, y el ahorro lo dice: «la Astrometría de la nave insignia (−10 %)».

## La voz de la nave insignia

No hay una comandante común a toda la alianza: **cada jugador tiene su propia oficial de enlace** en la nave insignia, con el tono y el nombre que elija. Habla en el chat de la alianza, debajo de los avisos de los momentos grandes, y solo la ve su jugador:

- la llegada de la nave a la alianza (o su botadura, con la alianza en el Sistema Madre): se presenta;
- una sala nueva o un nivel nuevo, y una frase propia cuando una sala llega a su último nivel;
- un miembro nuevo («La nave de Sierra ya tiene su sitio en la formación»);
- el final de la historia de un sistema;
- la llegada a un sistema tras un salto (el aviso `trip_arrive`, nuevo en el servidor).

**Cuatro tonos**, cada uno con un nombre que se propone y se puede cambiar (como mucho 20 caracteres):

| Tono | Nombre propuesto | Ejemplo (un miembro nuevo) |
|---|---|---|
| Sobria y cálida | Irene | «La nave de Sierra ya tiene su sitio en la formación. Que se sienta en casa.» |
| Militar y seca | Ibarra | «Nave de Sierra en formación. Asignación completada.» |
| Con humor seco | Solano | «La nave de Sierra ya tiene sitio en la escolta. Procuren no rayar la pintura.» |
| Solemne | Aldara | «Una nave más se une a la travesía. La de Sierra ocupa su lugar, y así queda escrito.» |

- **El servidor no guarda frases**: guarda el aviso (`kind` y `body`) y cada cliente pinta la de su oficial (`core/liaison.js`). Si cambias de tono, los avisos de antes también cambian de voz.
- **Las frases** salen del id del aviso, así que no cambian al repintar, y dos avisos seguidos del mismo momento no repiten frase.
- **No marcan el género de quien habla**: cada uno pone el nombre que quiere. El tono solemne recuerda un ambiente ritual sin citar ninguna película.
- **Solo habla** con la nave botada y con la alianza, y de lo que pasó desde la botadura.
- **Elegirla**: la primera vez que ves la nave con la alianza se abre sola una hoja con los cuatro tonos (cada uno con su ejemplo) y el nombre. Hasta que la eliges habla la sobria y cálida, y la sección de la nave invita a elegirla. Después, la sección dice quién es y tiene un botón para cambiarla. Se guarda en la partida (`state.ship.liaison`) y se queda contigo aunque cambies de alianza.

## Estado y datos

### En el servidor

Migración `0016_flagship.sql`, solo añade:

```sql
CREATE TABLE alliance_flagship (
  alliance_id TEXT PRIMARY KEY REFERENCES alliances(id) ON DELETE CASCADE,
  hull        TEXT NOT NULL,                 -- 'cuna' | 'lanza' | 'portanaves', elegido al encargarla
  name        TEXT,                          -- NULL: el nombre por defecto
  ordered_at  INTEGER NOT NULL,              -- cuándo la encargó el fundador
  launched_at INTEGER,                       -- NULL: aún sin botar
  arrives_at  INTEGER,                       -- botada y de camino: cuándo llega a la alianza; NULL: ya está con ella (o sin botar)
  bound       TEXT                           -- el sistema al que va: el de la alianza al botarla o al zarpar
);
CREATE TABLE alliance_flagship_rooms (
  alliance_id TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  room        TEXT NOT NULL,                 -- 'build' | 'hangar' | 'academy' | 'nav' | 'bridge'
  lv          INTEGER NOT NULL DEFAULT 0,    -- 'build': etapas hechas, 0–4; salas: 0–3 (el Hangar, 0–5)
  pot         INTEGER NOT NULL DEFAULT 0,    -- ¢ reunidos para el paso siguiente
  PRIMARY KEY (alliance_id, room)
);
```

- **La construcción es una fila más** (`room = 'build'`), con las etapas como niveles. Así la colecta es la misma para todo. Las salas solo aceptan aportaciones con `build` a 4.
- Una fila por sala, para que dos aportaciones a la vez no se pisen: el `UPDATE` suma al bote y sube el nivel en la misma sentencia.
- No se guarda quién aportó qué.
- Las filas se crean la primera vez que alguien aporta; sin filas, todo está a 0.
- Los precios viven también en el servidor (`FLAGSHIP_ROOMS` en `src/alliance.js`), como `SYSTEM_DAYS`. Un test comprueba que coinciden con los de `config.js`.
- Sin la migración, la foto no trae `flagship` y sus rutas responden 503, como las reparaciones (`repairsReady`).

**Rutas nuevas** en `src/alliance.js`, todas `POST` y solo para miembros:

- `/flagship/give` `{room, mc}`: suma al bote como mucho lo que falta; responde la foto con `given`, lo aceptado. Si llena el bote, sube el nivel y deja el aviso en el chat; si es la última etapa, fija `launched_at` y, si la alianza no está en el Sistema Madre o está saltando, `arrives_at`.
- `/flagship/order` `{hull}`: el encargo. Solo el fundador y solo una vez: crea la fila de `alliance_flagship` y deja el anuncio en el chat. Antes del encargo, `give` responde 409.
- `/flagship/name` `{name}`: solo el fundador.
- `/flagship/repick` `{hull}`: solo el fundador, con la nave botada y una sola vez (ver «La selección»). La foto trae `repick: true` mientras le quede.

**El viaje en el servidor:**

- `sail` (`src/alliance.js`): si la nave va de camino cuando la alianza zarpa, `arrives_at` pasa a ser la llegada de la alianza.
- La llegada se anuncia sin temporizadores, como se resuelven las votaciones: la foto mira si `arrives_at` ya ha pasado; si es así, deja el aviso en el chat y pone `arrives_at` a `NULL`, una sola vez aunque lleguen dos fotos a la vez.
- La Astrometría solo recorta un salto si la nave ya está con la alianza al zarpar.

**La foto** de `GET /api/alliance` añade `alliance.flagship`: `{hull, name, launchedAt, arrivesAt, rooms: {build: {lv, pot}, hangar: {lv, pot}, …}}`, o `null` sin encargo. El fundador sabe que puede encargarla porque la foto ya trae `alliance.founderId`; los demás, con `null`, no pintan nada.

### En la partida

La alianza no se guarda en la partida, pero los efectos tienen que funcionar sin conexión. Por eso la partida guarda **una copia de los niveles**:

```js
state.ship.flag = { built: false, arrivesAt: null, lv: { hangar: 0, academy: 0, nav: 0, bridge: 0 } };   // null sin alianza
```

- Se actualiza con cada foto de la alianza y se pone a `null` cuando la foto dice que no hay alianza.
- Los efectos (`core/flagship.js`) solo leen esta copia, y solo con `built` y la nave ya con la alianza (`arrivesAt` vacío o pasado). Así se activan a su hora aunque no haya conexión.
- **`normFlag`** (`store.js`): niveles enteros dentro de su tope, claves desconocidas fuera; las partidas antiguas empiezan con `null`.
- **Libro de cuentas:** `BOOKS.out.flagship` = «Nave insignia». Lo devuelto se quita con `unspend`.
- **Bitácora:** `LOG_KINDS` incluye `flagship`, y `LOG_KIND_TXT` lo pinta como «INSIGNIA».
- **Estadística:** `state.cmd.stats.flagGiven`, lo que has aportado tú.

## Dónde va en el código

- **`migrations/0016_flagship.sql`**: las dos tablas.
- **`wrangler.jsonc`**: la variable `FLAGSHIP_ON` (sin `"1"` hasta la fase 7), con su comentario junto al de `TRAVEL_ON`.
- **`src/alliance.js`**: `FLAGSHIP_ROOMS`, `flagshipReady`, las rutas, `flagship` en la foto y la Astrometría en `sail`.
- **`public/js/config.js`**
  - `FLAGSHIP_ON` (falso durante las fases).
  - `FLAGSHIP_BUILD`: las cuatro etapas con su nombre y su coste.
  - `FLAGSHIP_ROOMS`: nombre, artículo, precios por nivel y efecto (`cut`, `xp`, `jump`).
  - `FLAGSHIP_GIVE = [50, 200, 500]`.
  - `BOOKS.out.flagship`.
- **`public/js/store.js`**: `normFlag`, `flag` dentro de `normShip`, `LOG_KINDS` con `flagship`.
- **`public/js/core/flagship.js`** (nuevo, sin DOM)
  - `flagBuilt(now)`, `flagLv(room, now)`, `flagTotal()`, `flagFrom(flagship)`, `adoptFlag(snapshot)` (fase 2).
  - `hangarCut()`, `hangarHours(h)`, `hangarAway()`, `academyXp()`, `navFlagCut()` (fase 3).
  - `flagCost(room, lv)`, `flagMissing(flagship, room)`, `giveOpts(missing)`, `payGive(mc)`, `settleGive(mc, got)` (fase 2).
- **`public/js/core/hulls.js`**: `refitBlock`, `hullQuote` y el precio de casa fuera del Sistema Madre.
- **`public/js/core/refit.js`**: `backHours` con el Hangar.
- **`public/js/core/missions.js`**: la Academia en `finishContract`. `portClosed` no cambia: en Aquerón el mercado y la tripulación siguen cerrados, y la vista (fase 5) enseña el hangar de la nave insignia aparte (`hangarAway`).
- **`public/js/core/travel.js`**: `navCut` con la Astrometría y el tope conjunto.
- **`public/js/core/ship.js`**: la línea de la Academia en el informe.
- **`public/js/sync/alliance.js`**: `orderFlag`, `giveFlag` y `nameFlag`.
- **`public/js/features/alliance-share.js`**: `syncFlag`, que llama a `adoptFlag` con cada foto (y `ui/alliance-view.js` tras cada acción, para que salir o disolver borre la copia).
- **`public/js/ui/flagship-view.js`** (nuevo): la sección, la ventana con scroll, las etapas, las tarjetas, las hojas y el Puente.
- **`public/js/ui/flagship-art.js`** (nuevo): `flagshipArt(hull)`, que monta el casco según la obra: las etapas, las salas por nivel y la escolta con las naves de `ui/hull-art.js`; `roomThumb(room, lv)`. Ids de degradado con sufijo. Los tres cascos van en **`public/js/ui/flagship-hulls.js`** y sus piezas, en **`public/js/ui/flagship-kit.js`**.
- **`public/js/ui/alliance-view.js`**: llama a la sección, en su propia pestaña de la vista, «Insignia» (`ui/alliance-tabs.js`), que solo sale si hay algo que ver (`flagSection`); los avisos de salir y disolver.
- **`public/js/ui/starport-view.js`** y **`ui/dock-view.js`**: los cascos fuera de casa y en Aquerón.
- **`public/js/ui/alliance-chat.js`**: pinta los mensajes nuevos (etapa, nivel, nombre, la llegada de un salto) y, debajo, lo que dice tu oficial de enlace.
- **`public/js/core/liaison.js`** (nuevo, sin DOM): la oficial de enlace, sus frases (`LIAISON_LINES`) y qué dice debajo de cada aviso (`liaisonSays`). `LIAISON_TONES` en `config.js` y `normLiaison` en `store.js`.
- **`public/js/features/log.js`**: `LOG_KIND_TXT.flagship`.
- **`public/tailwind.css`**: `npm run build:css` tras las clases nuevas.

## Fases

Cada fase termina con `npm test` y un commit. Todo va detrás de dos interruptores, apagados hasta la última fase:

- **En el cliente**, `FLAGSHIP_ON` en `config.js`. Para verla antes, el truco de siempre: `localStorage.setItem('spaceship-commander:flagship','1')` y recargar.
- **En el servidor**, la variable `FLAGSHIP_ON` de `wrangler.jsonc`, como `TRAVEL_ON` con los viajes: sin `"1"`, las rutas `/flagship/*` responden 404 y la foto no trae `flagship`. Así las rutas no quedan abiertas en producción antes de tiempo, aunque la migración ya esté aplicada.

**El orden:** el dibujo de los tres cascos («En paralelo») no bloquea las fases 1 a 3, que no dependen de él. Tiene que estar antes de la fase 4.

### En paralelo — Los tres cascos

- Pasar los tres bocetos a dibujos completos: las cuatro etapas de construcción, el sitio de cada sala y los de la escolta. Hecho en la fase 4, con los tres.

### Fase 1 — Servidor

- Migración 0016, `FLAGSHIP_ROOMS` y `flagshipReady`.
- Las rutas `order`, `give` y `name`, `flagship` en la foto, la llegada a la alianza y el cambio de rumbo en `sail`.
- Tests: solo el fundador encarga, una vez y con un casco que existe; antes del encargo la foto trae `null` y `give` responde 409; aportar suma al bote; no pasa de lo que falta; las etapas van en orden; las salas no aceptan nada antes de botar; la última etapa fija `launched_at`; con la alianza en el Sistema Madre llega al momento, y en otro sistema tarda su salto (también por ruta conocida); con la alianza saltando, llega con lo último; si la alianza zarpa con la nave de camino, llega con ella; la llegada se anuncia una sola vez; llenar sube el nivel y deja el aviso; dos aportaciones seguidas no se pisan; el Hangar llega a 5 y las demás a 3; solo miembros; el nombre solo el fundador; sin la migración, 503.

### Fase 2 — Datos y reglas en el cliente

- `config.js`, `normFlag`, `state.ship.flag`, `BOOKS.out.flagship` y `LOG_KINDS`.
- `core/flagship.js` y las llamadas de `sync/alliance.js`.
- Tests: partida nueva y antigua; la copia se adopta de la foto y se borra sin alianza; sin botar o de camino no hay efectos, y empiezan a la hora de llegada sin conexión; pagar y devolver lo no aceptado; libro de cuentas.

### Fase 3 — Los efectos

- Hangar en `refitBlock`, `hullQuote` y `backHours`; Academia en `finishContract`; Astrometría en `sail` y en `core/travel.js`.
- Lo que ve el jugador de cada efecto (los cascos fuera de casa en Starport y en el muelle, `dockOn` en `ui/dock-view.js`) va en la fase 5. En esta fase solo cambian las reglas, la línea de la Academia en el informe de la misión y la de la Astrometría en la tarjeta del viaje.
- Tests: cascos fuera del Sistema Madre y en Aquerón con el Hangar a 1, no a 0; las horas de la tabla con los cinco niveles; el precio de casa fuera; XP solo en misión completa y normal; los saltos con −5/−10/−15/−20/−25 %, sumados a los Navegantes y con el tope del 40 %, también por ruta conocida; el servidor y el cliente dan la misma llegada; nada de esto sin alianza ni sin botar.

### Fase 4 — El dibujo

- `ui/flagship-art.js`: el casco elegido, las cuatro etapas, las salas por nivel y la escolta. Los tres cascos (al principio, los de los bocetos; desde el rediseño de diciembre de 2026, los de `ui/flagship-hulls.js`) van partidos en piezas: la quilla, el casco, los motores y los sistemas para la obra; y, para cada sala, una pieza por nivel (lo que falta, en trazos discontinuos, y el nivel en puntitos bajo su etiqueta).
- La placa con el nombre y el nivel total va fuera del scroll: la pone la vista (fase 5). El movimiento (clases `fs-esc` y `fs-glow`), también.
- Tests de arte: SVG para cada etapa, cada sala en cada nivel y cada escena de la escolta; sin `undefined`; ids únicos; trazos discontinuos en lo que falta.

### Fase 5 — La vista

- La sección en Spaceship › Alianza, con la ventana con scroll y los botones de las salas; los cascos en Starport; la Astrometría en la tarjeta del viaje.
- Las hojas de aportar y de nombre; los avisos de salir y disolver.
- Los mensajes nuevos del chat.
- `npm run build:css`.
- Tests: antes del encargo, la sección solo sale al fundador; la sección no sale sin alianza ni con `FLAGSHIP_ON` apagado; el estado vacío no rompe; antes de botar solo salen las etapas; los cascos salen fuera de casa solo con Hangar.
- **Hecho** (`ui/flagship-view.js`, tests en `test/flagship-view.test.js`):
  - Qué parte ve cada uno lo decide `flagSection` (`core/flagship.js`). Los textos de las salas (`roomNow`, `roomNext`) y los avisos del chat (`flagNotice`) también están en el núcleo, para poder probarlos.
  - Al elegir casco, cada ventana enseña la nave terminada, con las salas al máximo: el proyecto en trazos discontinuos se veía muy poco en una ventana pequeña.
  - Los botones de las salas van en el orden en que salen en el dibujo, de popa a proa.
  - Starport: `hullsHere` (`core/hulls.js`) dice dónde se ven los cascos. En Aquerón, con el Hangar, sale solo la sección de cascos.
  - La Academia y la Astrometría se parecían (cúpulas y antenas: círculos cian los dos). La Astrometría son ahora telescopios que apuntan a proa, con un panel de sensores, y la Academia, módulos con ventanas de luz cálida (en la Pica, sus anillos llevan esas ventanas). Es la única sala con luz cálida. Las miniaturas de las tarjetas, igual: un telescopio y un módulo con ventanas.
  - **Falta en el Puente:** «los cascos desbloqueados entre todos». La tarjeta de cada nave (`core/card.js`) no dice qué cascos tiene cada uno; por ahora, la flota enseña el casco que lleva cada miembro.

### Fase 6 — La voz

- La oficial de enlace de cada jugador y sus frases. Tests como los de `voice.test.js`.
- **Hecho** (`core/liaison.js`, tests en `test/liaison.test.js`):
  - Cuatro tonos con seis momentos cada uno (presentación, sala nueva, sala al máximo, miembro nuevo, final de una historia y llegada de un salto).
  - El servidor avisa de la llegada de un salto (`trip_arrive`) una sola vez, al poner los viajes al día (`settleTrips`).
  - La hoja para elegirla en la sección de la nave insignia (no en el Puente: su cuadro solo sale con el Puente a nivel 1).

### Fase 7 — Encender

- `FLAGSHIP_ON = true` en `config.js`, `"FLAGSHIP_ON": "1"` en `wrangler.jsonc` y la migración en producción (`docs/despliegue.md`).
- Novedad `flagship-2026-12` en `UPDATES`, que dice que el fundador de cada alianza puede encargar la nave insignia.
- Repaso de textos, tildes y precios.
- Actualizar `docs/ideas-gamificacion.md` (la idea 1 pasa a hecha) y `docs/pendientes.md` (E5).
- **Hecho:**
  - `FLAGSHIP_ON = true` y `"FLAGSHIP_ON": "1"`. La migración `0016_flagship.sql` ya está aplicada en producción. El atajo de `localStorage` para verla antes sigue, por si un día se vuelve a apagar.
  - La novedad `flagship-2026-12`: el encargo, la obra, las salas y la oficial de enlace, sin nombrar Aquerón.
  - Repaso de textos: «los navegantes» en minúscula, como en el resto del juego. Los precios no cambian: se afinan a los tres meses (ver «Pendiente de decidir»).
  - El encargo, rehecho para el fundador: un texto que explica qué es la nave y cuánto cuesta, una pestaña por casco y un solo visor con el casco entero (en el móvil se desliza; en escritorio cabe). El botón dice «Firmar el contrato de construcción · nave insignia · tipo Baluarte», y la hoja de confirmación es un contrato del astillero orbital del Sistema Madre: quién encarga, el objeto, la obra y las condiciones. En el chat: «Ana ha firmado el contrato de construcción de una nave insignia de tipo Baluarte».
  - Los cascos se llamaban Cuña, Lanza y Portanaves; pasan a Baluarte, Pica y Albatros. Los códigos (`cuna`, `lanza`, `portanaves`) no cambian, así que las naves encargadas y los avisos del chat salen con el nombre nuevo.

### Fase 8 — Opcional: Reclutamiento

La sala de «Más adelante», cuando las cuatro primeras estén probadas.

## Tests

- **`test/flagship.test.js`** (nuevo): las fases 2 y 3.
- **`test/flagship-server.test.js`** (nuevo, o dentro de los tests de alianza): la fase 1 y que los precios coinciden con `config.js`.
- **`test/flagship-art.test.js`** (nuevo): la fase 4.
- **`test/flagship-view.test.js`** (nuevo): la fase 5.
- **`test/bridge-art.test.js`**: el interior del Puente en cada nivel, la mesa de mapas, las pantallas, el holograma y sus piezas por fuera.
- **`test/liaison.test.js`** (nuevo): la fase 6. La llegada de un salto en el chat, en **`test/trips.test.js`**.
- **`test/refit.test.js`** y **`test/hulls.test.js`**: las horas y el precio con Hangar, y los cascos fuera de casa.
- **`test/starport.test.js`**: los cascos en Aquerón con Hangar.
- **`test/store.test.js`**: `normFlag` y partidas antiguas.
- **`test/books.test.js`**: todo `subW('mc')` va con `spend`/`unspend`.
- **`test/architecture.test.js`**: `core/flagship.js` no importa `ui/` ni toca el DOM.

## Ideas para después

- **Adornos con materiales.** Los de la Base (biblioteca, drones, jardín y baliza) eran de una estación. Si se recuperan, como cosas de una nave: el emblema de la alianza pintado en el casco, luces de navegación, una bahía hidropónica, un enjambre de drones de mantenimiento. Darían un uso a los materiales cuando los módulos están al máximo, sin ninguna ventaja.
- **Una reforma de pago** para cambiar de casco, si alguna alianza lo pide.
- **Mejorar módulos donde hoy no se puede** (los cerrados del sistema, en Aquerón, durante los saltos), como el Hangar hace con los cascos. Se descartó para la primera versión porque solo ayuda a quien aún no tiene los módulos al máximo, y la nave insignia es sobre todo para quien ya los tiene.
- **Escolta en los capítulos en grupo.** La nave insignia pararía el primer impacto de cada participante. Toca el combate: antes hay que revisar el equilibrio de `core/strikes.js`.
- **Operaciones de alianza** (idea 2 de `docs/ideas-gamificacion.md`). La nave insignia es la protagonista natural cuando un acorazado bloquee el sistema. Una sala de armas podría ser su punto de partida.
- **Cambiar de casco durante el salto**, dentro del hangar. Hoy la nave solo puede tener un contrato a la vez (el salto o el muelle), así que pide repensar los contratos.
- **La nave insignia en el fondo** del dibujo de cada nave, junto al planeta del sistema, para verla sin abrir la alianza.
- **Estandartes de alianza** de la idea «Logros y premios de adorno».

## Decisiones cerradas

- Nombre: **nave insignia**. Una por alianza.
- **Hay que construirla**: cuatro etapas en orden, 5 000 ¢ en total, y la botadura como momento grande. Sin botar no hay salas ni ventajas.
- Vive en el servidor; la partida guarda una copia de los niveles para los efectos.
- Cuatro salas en la primera versión (Hangar, Academia, Astrometría, Puente), solo con ¢, por colecta.
- Precios fijos, sea cual sea el tamaño de la alianza.
- Lo aportado no se devuelve. Nadie ve cuánto ha puesto cada uno; el chat anuncia las etapas y los niveles, no las aportaciones.
- Hangar: **cinco niveles de −10 %**; cascos en cualquier sistema (también Aquerón) desde el nivel 1, al precio de casa.
- Academia: +1/+2/+3 XP por misión completa, solo a tripulantes con contrato.
- Astrometría: **cinco niveles de −5 %** (−5/−10/−15/−20/−25 %), sumados a los Navegantes, con un tope conjunto del 40 %.
- **Sin Dique:** reparar ya se puede en cualquier sitio, así que no aportaba nada.
- Puente: solo exhibición. El nivel cambia lo que se ve dentro y por fuera, no da ventajas.
- **Sin adornos ni estilos de núcleo** en la primera versión.
- **Tres cascos de nave capital** (cuña, lanza y portanaves), con el detalle industrial de las naves de los jugadores y sin diferencias de juego.
- **El fundador encarga la nave** eligiendo el casco; sin encargo no hay obra. El casco no se cambia después, salvo una vez las naves de cuando solo había tres.
- **Antes del encargo, los demás miembros no ven nada.**
- **El dibujo**, muy alargado, en una ventana con scroll horizontal y botones para ir a cada sala.
- **Las naves de los miembros escoltan** a la nave insignia y entran en su hangar cuando cambian de casco.
- El nombre lo cambia el fundador.
- La interfaz: una sección en Spaceship › Alianza, y los cascos en el Astillero de Starport donde esté la alianza.

## Pendiente de decidir

- **Los precios**, con los ingresos reales a los tres meses.
- **Reclutamiento:** si entra y con qué números.
