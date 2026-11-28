# VR Training: Entrenamiento en Holocubierta

Un minijuego de rol dentro de Spaceship, aparte del juego principal. Es un simulador a bordo: lo que pasa dentro no tiene ninguna consecuencia en la nave, el monedero, el rango ni la tripulación. Se alimenta del esfuerzo del día y no devuelve nada.

- **Fase 1: Pasillo de decisiones.** Salas con una situación y 2 o 3 opciones que se resuelven con un dado y el rol del tripulante. 140 eventos en 7 escenarios y 3 personajes de serie.
- **Fase 2: Dados de escuadrón.** Combates por turnos con dados por rol. Los eventos de la fase 1 pasan a ser las salas de evento del mapa.

## Nombres

- Pestaña nueva en Spaceship: **Nave · Alianza · VR Training**.
- Título de la pantalla: **Entrenamiento en Holocubierta**.
- **Viene desactivado.** Se activa en Ajustes con el interruptor **VR Training** (`showVR`, por defecto `false`). Desactivado no hay pestaña ni se calculan cargas; solo se mantiene al día el plantel con la tripulación a bordo. Al volver a activarlo todo sigue donde estaba.
- El interruptor lleva una línea que explica qué es: «Minijuego de rol en un simulador. No afecta a tu nave ni a tus recompensas.»

## Cortafuegos

La regla de oro: **la Holocubierta lee, nunca escribe** fuera de lo suyo.

- Todo su estado va en `state.rpg`. Nada de lo que hace toca `wallet`, `ship`, `cmd`, `tasks`, `habits`, `projects` ni `focus`.
- Lo único que lee: los puntos de esfuerzo del día (`state.ship.activity`) para la energía, y la tripulación para los holoperfiles.
- Borrar la partida de VR Training (botón en su propia pantalla, con confirmación) solo vacía `state.rpg`.
- Viaja con la partida: archivos guardados y nube, como los ajustes.
- Nada de lo que se gana dentro sale fuera: ni ¢, ni méritos, ni materiales, ni mensajes a la alianza. Compartir logros con la alianza queda como idea para más adelante.

## Energía: cargas holo

Cada simulación cuesta **1 carga**.

| | Valor inicial |
|---|---|
| Puntos de esfuerzo por carga | 3 (≈ 3 tareas normales) |
| Cargas que se pueden ganar al día | 3 |
| Cargas guardadas como máximo | 3 |
| Primera simulación | Gratis (tutorial) |

- Las cargas del día se calculan con `state.ship.activity[hoy]`: `min(3, floor(puntos / 3))`. Como ese contador ya resta lo desmarcado, no hace falta escuchar marcas ni desmarcas.
- Se guarda cuántas se han abonado hoy (`credited`). Si el cálculo sube, la diferencia pasa al banco (hasta el máximo). Si baja porque se desmarcó algo, no se quita nada del banco, pero tampoco se vuelve a abonar al marcar de nuevo: el tope del día ya está contado.
- El tope diario es a propósito: la app sigue siendo de productividad con un juego al lado. No compensa inventarse tareas para jugar más.
- Todos los números van en una constante de configuración para ajustarlos tras probar.

## Plantel: holoperfiles

**3 personajes de serie**:

| Nombre | Rol | Papel en la simulación |
|---|---|---|
| Vega Ortiz | Pilotaje | Reflejos, esquivar, vehículos |
| Kofi Brandt | Ingeniería | Sistemas, hackear, reparar |
| Ada Marín | Mantenimiento | Curar, soporte vital |

- Son nivel 1 y siempre están disponibles, también para quien no juega a la nave.
- **El plantel es la tripulación que está a bordo de la nave**, con su nombre, rol y nivel, además de los de serie. Quien se marcha de la nave deja de estar; si estaba en una simulación a medias, sigue en ella hasta que termine. Cada holoperfil va ligado a su tripulante (`c-` + su id): si vuelve alguien con el mismo nombre, es otro.
- Solo la tripulación a bordo **gana experiencia** al terminar una simulación (+2 XP, véase la tripulación en la nave), y solo si tiene el sueldo al día. Los que tienen sueldo pendiente pueden jugar, pero no la ganan. Al elegir escuadrón se ve en dos grupos: «A bordo de la nave», con una etiqueta «+2 XP» o «sin cobrar · sin XP», y «De serie».
- `syncCrew(r, crew)` (`rpg/roster.js`) pone el plantel al día. Se llama al abrir VR Training, al salir de una simulación, al borrar el progreso y con los avisos `crewJoined(m)` y `crewPromoted(m)` de `core/events.js`, que `main.js` escucha también con VR Training desactivado.
- Al elegir escuadrón se propone el último que se usó, si siguen todos en el plantel.

### Qué significa cada rol en la simulación

| Rol | Se usa para |
|---|---|
| Ingeniería | Hackear, reparar, desactivar |
| Mantenimiento | Curar, soporte vital, estabilizar |
| Navegación | Orientarse, elegir rutas, evitar trampas |
| Pilotaje | Esquivar, reflejos, manejar vehículos |
| Comercio | Negociar, regatear, convencer |
| Prospección | Escanear, detectar, encontrar botín |
| Intendencia | Gestionar suministros, improvisar |
| Instrucción | Liderar, calmar, inspirar al escuadrón |

## Una simulación

1. Se elige **escenario** (los bloqueados salen con candado).
2. Se elige **escuadrón**: 3 holoperfiles.
3. Se juegan **10 salas**: 8 eventos al azar del escenario (sin repetir), 1 sala de descanso fija (la 5) y 1 jefe (la 10).
4. Al final, resumen y desbloqueos.

Se puede salir en cualquier momento: la simulación se guarda y se retoma donde estaba. **Abandonarla** la termina sin devolver la carga.

### Recursos de la partida

Duran solo esa simulación.

- **Vida**: 3 por tripulante. A 0 queda **desconectado** y ya no puede hacer tiradas. Con los 3 desconectados, la simulación falla.
- **Suministros**: se empieza con 2. Gastar 1 permite **repetir una tirada** que haya salido mal. Las opciones seguras que cuestan suministros no se pueden elegir sin ellos.
- **Holoobjetos**: hasta 3 a la vez. Caen en algunos eventos. Son 12; la lista está en [holocubierta-estacion.md](holocubierta-estacion.md).

### La tirada

- Al elegir una opción con tirada, se elige qué tripulante la hace. Viene marcado el que más bono tiene.
- **Dos dados de 6 caras (2d6) + bono** contra la dificultad de la sala. Con un solo dado, cada punto de bono valía siempre un 17 %, un +1 a veces no servía de nada y un +6 ganaba siempre; con dos dados los resultados se agrupan alrededor del 7, cada bono se nota y hay recorrido hasta +5 o +6 sin llegar al 100 %.
- Bono: **+2** si el rol del tripulante es uno de los de la opción, **+0/+1/+2/+3** según el nivel del holoperfil (Aprendiz/Veterano/Oficial/Élite).
- Resultado:
  - **Éxito**: igual o mayor que la dificultad.
  - **Éxito con coste**: falla por 1. Se consigue, pero con el coste que diga el evento.
  - **Fallo**: lo demás.
- **Los dobles siempre son éxito** (1-1, 2-2… 6-6), aunque no lleguen a la dificultad: 1 de cada 6 tiradas. Así ninguna tirada es imposible. El dado trucado saca dobles.
- La dificultad depende del escenario y del tramo de salas (ver *Escenarios y eventos*). Se ajusta con el test de equilibrio.
- Antes de tirar se ve la probabilidad de éxito de cada tripulante (y la de éxito con coste), y si tiene a mano un holoobjeto que la mejora, con cuánto quedaría.
- Algunas opciones son **seguras**: no hay tirada y tienen un coste fijo (p. ej. «Retroceder: −1 suministro»).

### Sala de descanso

Elegir una: curar 1 de vida a todos, ganar 2 suministros o un holoobjeto al azar.

### Jefe

Tres pasos, cada uno con su texto y sus roles. **Hay que superar los 3.** Un éxito con coste supera el paso pero cuesta 1 de vida; un fallo cuesta 1 de vida a quien tiró y **se repite el paso**. Si el escuadrón entero cae, la simulación falla.

Así la vida con la que se llega al jefe es el margen para equivocarse, y lo que pasa en las salas cuenta. (La primera propuesta, «superar 2 de 3», hacía que las salas no importaran: todas las derrotas eran en el jefe y no dependían de cómo se llegaba.)

## Escenarios y eventos

140 eventos: **7 escenarios × 20 eventos**, más 7 jefes aparte.

Cada escenario se juega de una forma distinta y da protagonismo a roles distintos:

| # | Escenario | Tema | Cómo se juega | Roles que más brillan |
|---|---|---|---|---|
| 1 | Estación abandonada | Sistemas averiados, drones, salas a oscuras | Tecnología: arreglar, hackear, desactivar | Ingeniería, Mantenimiento |
| 2 | Mundo selvático | Fauna, clima, ruinas antiguas | Exploración: orientarse, descubrir, no perderse | Navegación, Prospección |
| 3 | Puerto franco | Ciudad mercado en un asteroide: contrabandistas, subastas, sobornos, apuestas, una facción que te quiere engañar | Social: se resuelve hablando más que esquivando | Comercio, Instrucción, Intendencia |
| 4 | Cinturón de asteroides | Persecución entre rocas, minería, piratas, averías en marcha | Acción y vehículos: reflejos y decisiones rápidas | Pilotaje, Navegación, Prospección |
| 5 | Luna helada | Ventiscas, cuevas bajo el hielo, una base científica sepultada | Supervivencia: frío, rescates y, sobre todo, suministros | Intendencia, Mantenimiento |
| 6 | Planeta desértico | Entrenamiento de supervivencia en Qaraz: calor, tormentas de arena, pozos secos, nómadas | Resistencia: el agua lo es todo y hay que seguir andando | Prospección, Intendencia, Navegación |
| 7 | Peligro biológico | Una criatura muy hostil ha subido a vuestra propia nave | Terror: ruidos, puertas y sombras; decidir si ir a mirar sin saber si será nada o será ella | Prospección, Ingeniería, Instrucción |

- Se desbloquean en ese orden: vencer al jefe de uno abre el siguiente. Peligro biológico es el último y el más duro.
- Para que el desierto no se parezca a la Luna: en la Luna el frío obliga a resguardarse; en el desierto hay que seguir andando mientras el sol gasta el agua. Los suministros son agua.
- Peligro biológico es de terror, pero para todos los públicos: sustos, ruidos y sombras, nunca sangre ni detalles. Muchos eventos son un ruido o una puerta, y a veces no es nada (un cable, el robot de cocina). El jugador no sabe nunca cuál de las dos será.
- Los dos son originales: la criatura es «el espécimen» y el planeta, Qaraz. No se usan nombres ni elementos propios de películas o novelas.
- Para que la Luna helada no se parezca a la selva: en la selva se explora y se descubre; en la luna el peligro es quedarse sin nada. Más eventos que gastan o piden suministros, y más opciones seguras con coste alto.
- Al jugar 8 de 20 eventos por simulación, cada partida es distinta.
- **Cada escenario tiene su dificultad** (salas 1–3 · 4–6 · 7–9 · jefe), para que cada uno sea algo más difícil que el anterior:

| Escenario | Dificultad | Victorias del jugador automático con el escuadrón de serie |
|---|---|---|
| Estación abandonada | 10 · 10 · 11 · 11 | ~78 % |
| Mundo selvático | 10 · 12 · 12 · 11 | ~68 % (~72 % con Navegación y Prospección; ~54 % con un escuadrón mal elegido) |
| Puerto franco | 11 · 12 · 13 · 12 | ~61 % (~64 % con Comercio, Instrucción e Intendencia; ~54 % con uno mal elegido) |
| Cinturón de asteroides | 10 · 12 · 13 · 12 | ~52 % (~58 % con Navegación, Prospección y Pilotaje; ~33 % con uno mal elegido) |
| Luna helada | 11 · 12 · 12 · 12 | ~47 % (~47 % con Intendencia, Ingeniería y Mantenimiento; ~32 % con uno mal elegido) |
| Planeta desértico | 10 · 12 · 12 · 13 | ~42 % (~46 % con Intendencia, Navegación y Prospección; ~33 % con uno mal elegido) |
| Peligro biológico | 11 · 12 · 12 · 13 | ~36 % (~41 % con Instrucción, Prospección y Pilotaje; ~32 % con uno mal elegido) |

- Cada paso de cada jefe pide un rol de serie y alguno de los protagonistas de su escenario: así el escuadrón temático puede en los 3 pasos y rinde al menos como el de serie.
- Con dos dados el jefe pesa mucho: subirle un punto al del Puerto lo baja al ~42 %. Por eso la progresión es algo más suave que con un dado.
- La Luna helada tiene dificultades parecidas a las del Cinturón y aun así es la más dura: lo que la hace difícil es lo que se pierde por el camino (opciones seguras de −2 suministros o −1 de vida a todos), no las tiradas. Con el jefe a 13 bajaba al ~27 %.
- Los eventos salen al azar y en cualquier orden, así que ninguno puede dar por hecho que va antes o después de otro, y lo que pasa en un evento se queda en esa sala: solo pasan a la siguiente la vida, los suministros y los holoobjetos.
- Dos o tres eventos de cada escenario anuncian al jefe, y alguno da una pista para uno de sus pasos.

- Contenido de cada escenario: [Estación](holocubierta-estacion.md) · [Selva](holocubierta-selva.md) · [Puerto](holocubierta-puerto.md) · [Cinturón](holocubierta-cinturon.md) · [Luna](holocubierta-luna.md) · [Desierto](holocubierta-desierto.md) · [Peligro biológico](holocubierta-peligro-biologico.md).

### Formato

En `public/js/rpg/data.js`:

```js
{
  id: 'est-01', esc: 'estacion',
  title: 'Dron de seguridad',
  text: 'Un dron bloquea el pasillo. Su luz roja barre el suelo, cada vez más cerca.',
  opts: [
    { label: 'Hackearlo', roles: ['engineer'],
      ok:   { text: 'El dron se apaga y te abre paso.', item: 'chip' },
      part: { text: 'Se apaga, pero suelta una descarga.', hp: -1 },
      ko:   { text: 'Te detecta y dispara.', hp: -2 } },
    { label: 'Esquivarlo', roles: ['pilot', 'navigator'],
      ok:   { text: 'Pasas por debajo sin que te vea.' },
      part: { text: 'Pasas, pero pierdes material.', sup: -1 },
      ko:   { text: 'Te roza un disparo.', hp: -1 } },
    { label: 'Retroceder', safe: true,
      res:  { text: 'Das un rodeo largo.', sup: -1 } }
  ]
}
```

- Efectos posibles: `hp` (al que tiró), `hpAll` (a todo el escuadrón), `sup`, `item` (uno concreto o `'random'`). Nada más en la fase 1.
- Los eventos de cada escenario se escriben primero en un documento para revisarlos (el de la fase 1a: [holocubierta-estacion.md](holocubierta-estacion.md)) y después se pasan a `data.js`.
- 2 o 3 opciones por evento; como mucho una segura.

### Guía para escribirlos

- Texto de la situación: 280 caracteres como mucho. Textos de resultado: 160.
- Tono: ciencia ficción **seria en la mayoría de eventos**; el humor queda para unos pocos por escenario (en la Estación, más o menos 1 de cada 4). En segunda persona y en el mismo español que el resto de la app.
- Jefes: el de la Estación (CUSTOD-IA) es humorístico como prueba. Según cómo funcione, se decide si los demás jefes también lo son o van en serio.
- **Cada rol aparece en al menos 20 de los 140 eventos**, para que ningún tripulante sobre. Los de serie (Pilotaje, Ingeniería, Mantenimiento) no pueden ser los únicos que sirven en ningún escenario.
- Al revés también: **con solo los 3 de serie se tiene que poder ganar cualquier escenario**, aunque cueste más. Importa sobre todo en el Puerto franco, que es de roles que ellos no tienen. Por eso todo evento tiene al menos una opción con un rol de serie o una opción segura.
- Equilibrio: en cada escenario, la suma de lo que se puede perder en un fallo tiene que dejar ganar la simulación con algo de suerte y buenas decisiones. Se comprueba con un test que simula partidas.

## Registro de simulación

En la pantalla de entrada:

- Simulaciones jugadas, completadas y mejor sala alcanzada.
- Eventos descubiertos por escenario (p. ej. «Estación: 14/20»).
- Jefes vencidos.
- **Medallas** solo de la Holocubierta. Son de adorno y no salen de aquí. Se miran al acabar cada simulación y salen en la pantalla final:

| Medalla | Cómo se gana |
|---|---|
| Primera victoria | Completa una simulación. |
| Sin bajas | Completa una simulación sin que nadie se desconecte. |
| Sin red | Completa una simulación sin repetir ninguna tirada. |
| Tripulación propia | Completa una simulación sin personajes de serie. |
| Cartógrafo | Descubre los 20 eventos de un escenario. |
| Encuesta cancelada | Vence a CUSTOD-IA. |
| Extracción en el valle | Vence a la Madre del Valle. |
| Salvoconducto | Vence a la Síndica. |
| Bandera arriada | Vence a la capitana Vara Kessel. |
| Después de la tormenta | Vence a la Tormenta Blanca. |
| Ni una gota de más | Vence al Cazador de Arena. |
| Amenaza contenida | Vence al espécimen. |

## Pantallas

Pensadas para el móvil y para jugar con una mano.

1. **Entrada (VR Training)**: título «Entrenamiento en Holocubierta», cargas (●●○), escenarios, botón **Iniciar simulación** (o **Continuar** si hay una a medias) y registro.
2. **Escuadrón**: un recuadro «Roles más útiles en este escenario» con los 4 roles que más se piden, contando los eventos y el jefe, sin números. No se dice qué pide cada paso del jefe: se descubre al enfrentarse a él, y quien pierde tiene que acordarse para la próxima vez. Debajo, los holoperfiles con nombre, rol y nivel, en dos grupos: la tripulación a bordo (con si gana experiencia) y los de serie. Se eligen 3.
3. **Sala**: arriba, sala n/10, vida de cada tripulante, suministros y holoobjetos. En medio, la tarjeta del evento. Abajo, las opciones como botones, con los roles que dan bono. Al elegir: quién tira → dado animado (corto) → texto del resultado y sus efectos → **Continuar**.
4. **Fin**: completada o fallida, salas superadas, eventos nuevos, medallas y desbloqueos.

Sin cargas, el botón dice cuántos puntos de esfuerzo faltan para la próxima: «Te faltan 1,5 puntos de esfuerzo para la próxima carga».

## Código

- `public/js/rpg/`: lógica pura, sin DOM, como `core/`.
  - `config.js`: números de energía, dificultades, vida y suministros.
  - `data.js`: escenarios, eventos, jefes, holoobjetos y personajes de serie.
  - `energy.js`: cálculo de cargas a partir de `state.ship.activity`.
  - `run.js`: crear la simulación, resolver tiradas (con el azar inyectable para los tests), aplicar efectos, objetos, descanso y jefe.
  - `roster.js`: holoperfiles de la tripulación a bordo.
  - `state.js`: `normRpg()` para la partida y las partidas guardadas.
- Ningún archivo de `rpg/` importa `store.js` ni `core/`: reciben `state.rpg` y lo que leen como argumentos. `test/architecture.test.js` lo comprueba.
- `public/js/ui/vr-view.js`: las pantallas.
- `store.js`: `st.rpg = normRpg(s?.rpg)` en `normState()` y en `freshState()`.
- `ui/mode.js` e `index.html`: la pestaña `data-stab="vr"`.
- `ui/settings.js`: el interruptor `showVR` en `normSettings()`.

### `state.rpg`

```js
{
  energy: { bank: 1, day: '2026-11-18', credited: 0, freeUsed: false },
  roster: [ { id, name, role, lv, src: 'serie' | 'crew' } ],
  unlocked: ['estacion'],
  run: null | { esc, squad: [{ id, hp }], sup, items: [], rooms: [...ids], i, pending },
  seen: { 'est-01': true, ... },
  stats: { runs: 0, wins: 0, best: 0, bosses: {} },
  medals: ['primera', ...],
  lastSquad: ['s-vega', 's-kofi', 's-ada']
}
```

## Tests

- **Cortafuegos**: se juega una simulación completa con azar fijo y todo el estado salvo `state.rpg` queda idéntico (`deepEqual` con una copia de antes).
- **Arquitectura**: `rpg/` no toca el DOM ni importa de `ui/`. `core/` no importa nada de `rpg/`. `rpg/` no usa `addW`, `subW`, `addXP` ni escribe en `state.wallet`, `state.ship` ni `state.cmd`.
- **Energía**: cargas con 0, 2,9, 3, 6, 9 y 12 puntos; tope diario; tope del banco; desmarcar y volver a marcar no da cargas extra; cambio de día.
- **Tiradas**: bono por rol y nivel; éxito, éxito con coste y fallo en los límites; tripulante desconectado no puede tirar.
- **Eventos**: todos tienen el formato correcto; cada rol aparece en al menos 20; ids únicos; 20 por escenario; cada evento tiene una opción de rol de serie o una segura.
- **Equilibrio**: 1.500 simulaciones con un jugador automático razonable (`test/rpg-policy.js`). Con el escuadrón de serie: Estación entre el 67 % y el 87 %, Selva entre el 58 % y el 78 %, Puerto entre el 50 % y el 70 %, Cinturón entre el 42 % y el 62 %, Luna entre el 36 % y el 56 %, Desierto entre el 32 % y el 52 %, Peligro biológico entre el 26 % y el 46 %, y cada uno por debajo del anterior. En la Selva y del Puerto en adelante, con todos los tripulantes a nivel 1, el escuadrón temático gana al menos como el de serie y uno mal elegido gana claramente menos. Una persona gana algo menos que el jugador automático.
- **Holoperfiles y medallas**: el plantel sigue a la tripulación a bordo (entra, asciende y sale, salvo a media simulación), último escuadrón, desbloqueos en cadena y cada medalla una sola vez.
- **Partidas guardadas**: `normRpg()` con `undefined`, con basura y con una simulación a medias.

## Fases

### Fase 1a: lo mínimo jugable

**Hecha.** Programada en `public/js/rpg/`, `public/js/ui/vr-view.js` y `test/rpg.test.js`.

- Motor, energía, 3 personajes de serie, pantallas y tests.
- Solo el escenario **Estación abandonada**: 20 eventos y su jefe.
- Interruptor en Ajustes (desactivado por defecto).
- Objetivo: que tu amigo lo pruebe y ajustar números.

### Fase 1b: más escenarios y holoperfiles

**Hecha.** Contenido en [holocubierta-selva.md](holocubierta-selva.md) y [holocubierta-puerto.md](holocubierta-puerto.md).

- **Mundo selvático** y **Puerto franco** (40 eventos y 2 jefes).
- Holoperfiles de la tripulación (`crewJoined`): el Puerto franco los pide, porque es donde más se nota tener Comercio o Instrucción.
- Registro de simulación y medallas.

### Fase 1c: completar

**Hecha.** Contenido en [holocubierta-cinturon.md](holocubierta-cinturon.md) y [holocubierta-luna.md](holocubierta-luna.md).

- **Cinturón de asteroides** y **Luna helada** (40 eventos y 2 jefes: la capitana Vara Kessel y la Tormenta Blanca).

### Fase 1d: dos escenarios más

**Hecha.** Contenido en [holocubierta-desierto.md](holocubierta-desierto.md) y [holocubierta-peligro-biologico.md](holocubierta-peligro-biologico.md).

- **Planeta desértico** y **Peligro biológico** (40 eventos y 2 jefes: el Cazador de Arena y el espécimen).
- En Peligro biológico, Ingeniería salía en 15 de los 20 eventos y el escuadrón de serie ganaba a cualquier otro. Se pasaron 5 opciones a otros roles.

### Fase 2: Dados de escuadrón

Solo esbozo; se planifica aparte.

- Cada holoperfil aporta 2 dados cuyas caras dependen de su rol.
- Combates por turnos: se tiran los dados del escuadrón y se asignan a acciones. Los enemigos anuncian lo que harán el turno siguiente.
- Mapa ramificado: combate, evento (los de la fase 1), descanso y taller.
- Entre partidas: caras de dado mejoradas y reliquias de holocubierta.

## Decidido

- Personajes de serie: Vega Ortiz, Kofi Brandt y Ada Marín.
- VR Training viene desactivado por defecto.
- Hasta 3 simulaciones al día (3 cargas diarias, 3 guardadas como máximo).
- Escenarios (7, 140 eventos): Estación abandonada, Mundo selvático, Puerto franco, Cinturón de asteroides, Luna helada, Planeta desértico y Peligro biológico. Nave fantasma se descarta por parecerse demasiado a la Estación.

## Por decidir

- Ajustar los puntos de esfuerzo por carga (3) después de probarlo.
- Si más adelante habrá un ajuste general **Nivel de juego** (solo productividad / nave / nave + VR Training). Si existe, VR Training se oculta junto con Spaceship.
