# Navegación: rutas en lugar de ¢

> **Rutas conocidas (diciembre de 2026):** el recorte de los navegantes se aplica igual sobre los saltos por ruta conocida, que duran un 10 % (Aquerón, 24 h). Ver docs/plan-rutas-conocidas.md.

Revisa la pasiva y la habilidad de Navegación (docs/pendientes.md). Sustituye la fila de Navegación de docs/plan-misiones-rutas.md (fase E).

## Por qué

- **La pasiva** (`ROLES.navigator`): +15/25/40/55 % de ¢ al cobrar misiones (`finishContract()`, core/missions.js). Es otro multiplicador de ¢ encima de la Bodega (`cargoMult`), el mismo problema que tenía Buen contrato (docs/plan-anticipo.md).
- **La habilidad** (Rumbo alternativo): +3 puntos de avance, 1 por misión. No pide ninguna decisión: siempre conviene y da casi igual cuándo usarla.
- **Lo que no usa:** las rutas por etapas (tramos, cartas y puntos de ruta), que es justo lo que un navegante debería tocar.

La idea: Navegación deja de dar dinero y pasa a hacer mejores **rutas**. La pasiva abarata el rodeo del Yacimiento y la habilidad permite cambiar de rumbo a mitad de tramo. Además, los navegantes de la alianza acortan un poco los saltos (fase 3).

## La pasiva: Yacimientos más cortos

El Yacimiento mide 1,4 veces un tramo directo y la Parada técnica 1,2 (`LEG_KINDS.mult`). Navegación quita parte de ese 40 % de rodeo **solo en el Yacimiento**, según el nivel:

| Nivel | Rodeo que quita (`eff`) | Multiplicador del Yacimiento | Yacimiento de 10 puntos | Además |
|---|---|---|---|---|
| Sin Navegación | — | ×1,4 | 14 | |
| Aprendiz | 25 % | ×1,3 | 13 | |
| Veterano | 50 % | ×1,2 | 12 | |
| Oficial | 75 % | ×1,1 | 11 | |
| Élite | 75 % | ×1,1 | 11 | En cada punto de ruta salen **todas las cartas** |

- **Fórmula:** `mult = 1 + (mult − 1) × (1 − perk('navigator'))`, solo en el Yacimiento. Directo, Maniobra arriesgada, Parada técnica, Travesía de instrucción y Paso de escombros no cambian.
- **Por qué la Parada técnica no:** recarga el escudo al completarse, y hay un impacto a mitad de cada tramo. Con el rodeo a 0,5 puntos, encadenar Paradas técnicas y armar el escudo cada vez bloquearía casi todos los impactos por unos 2,5 puntos en una misión media: la amenaza dejaría de importar, y Navegación pisaría a Mantenimiento (Puenteo del escudo). Así la pasiva va de material y tiempo, no de defensa.
- **No llega a quitar todo el rodeo:** con el rodeo a 0, el Yacimiento no tendría coste y siempre ganaría a Directo. El Élite gana otra cosa: hoy salen 3 cartas de 6 tipos (`LEG_CARDS`), y con un Élite salen todas las que pueden hacer algo, así que siempre se puede elegir cualquier tipo disponible.
- **Cuándo cuenta:** al elegir el tramo, como ahora. La medida queda guardada en el tramo (`l.len`), así que contratar o despedir a un navegante no cambia los tramos ya elegidos. Las cartas enseñan la medida con la pasiva (`legLenOf` → `legLen`).
- **Lo que suman o restan los eventos** (`adj`) no cambia.
- **Texto del rol** (`ROLES.navigator.desc`): «Yacimiento: 25 % menos de rodeo». En el Élite: «… y ves todas las cartas».
- **Cuánto vale** (misión media normal: 60 puntos, 720 ¢, 12 ¢ por punto; un material, unos 27 ¢ en el mercado): el tiempo ahorrado en los Yacimientos que salen (unos 3 de 5 puntos de ruta; los 5 con un Élite) son unos 20 / 40 / 60 / 90 ¢ por misión, de Aprendiz a Élite. Con la pasiva de ahora son 108 / 180 / 288 / 396 ¢. Es mucho más débil en ¢, como se decidió: lo completan Recalcular rumbo y el salto (fase 3).

## La habilidad: Recalcular rumbo

Sustituye a Rumbo alternativo.

- **Efecto:** cambia el tipo del **tramo en curso** por cualquier otro, aunque no saliera en las cartas. Por ejemplo, de Directo a Parada técnica si el próximo impacto te va a pillar con la nave dañada, o a Yacimiento si te falta material.
- **Recarga:** enfriamiento por avance, como Ingeniería o Pilotaje: 30, 25, 20 y 15 puntos según el nivel (`ABILITY_CD`). En una misión media (60 puntos), un aprendiz la usa dos veces y un élite, cuatro. Ya no es «1 por misión».
- **Cómo mide el tramo nuevo:** lo mismo que si se hubiera elegido en las cartas (`legPlan`, con la pasiva):
  - **A Yacimiento, Parada técnica o Travesía de instrucción:** el tramo se alarga y la cuota también (Yacimiento, según el nivel del navegante; Parada técnica y Travesía, siempre 2 puntos de cada 10). Lo hecho en el tramo se conserva.
  - **A Directo:** el tramo se acorta. Si con eso ya se ha llegado al final, el tramo se completa (`checkLegs`) y da lo del tipo nuevo.
  - **A Maniobra arriesgada o Paso de escombros:** el tramo mide como Directo y suma lo que acorta al avance (`gain`). La Maniobra arriesgada, con escudo, hace fuerte el próximo impacto (`c.heavy`); el Paso de escombros, al completarse, daña un módulo un 10 %, como al elegirlas en las cartas.
- **Cuándo no se puede** (el botón sale apagado con el motivo, como las demás):
  - La misión no tiene tramos (capítulos de historia y misiones antiguas): «Esta misión no tiene tramos».
  - Hay cartas por elegir en un punto de ruta: «Antes, elige el tramo en las cartas».
  - El tramo en curso es una Maniobra arriesgada: «La maniobra ya está en marcha». Sus puntos ya se han sumado al avance y quitarlos sería raro.
- **No da XP**, como ninguna habilidad.
- **Puede terminar la misión:** si el tramo pasa a Directo en el último tramo y ya se ha llegado a la cuota nueva. Quien llama usa `finishIfDone()`, como ahora con Rumbo alternativo.

### Interfaz

- **Tarjeta de Navegación** en «Tripulación en misión»: con la habilidad lista, un botón por cada tipo distinto del actual, como los de Moral alta con dos rasgos. Cada uno dice lo que deja: «Parada técnica · el tramo pasa de 10 a 12 pts», «Maniobra arriesgada · +2 de avance · el próximo impacto será fuerte». Segundo toque para confirmar (`wireConfirm`).
- **Bitácora:** «Ana Ruiz usa Recalcular rumbo: el tramo 2 pasa de Directo a Parada técnica (12 pts)».
- **Tira de tramos:** el tramo cambia de nombre y de medida, sin nada más.
- **Recompensa del panel:** se quita «+X % ¢ por Navegación» (ship-view.js, línea de la recompensa).
- **Novedad del juego** en la bitácora (`navigation-2026-12`): Navegación ya no sube los ¢; acorta el rodeo del Yacimiento y cambia el rumbo del tramo en curso.

## De paso: el último tramo no da lo suyo

Lo he comprobado con una misión de 3 tramos y Yacimiento en el tercero: la misión termina sin el material ni la entrada «Tramo 3 de 3 completado». `checkLegs()` solo completa tramos mientras `r.at < legs.length − 1`, y al cobrar nadie llama a `legDone()` del último. Con Parada técnica pasa lo mismo por el mismo motivo: no repara.

Hoy elegir Yacimiento o Parada técnica en el último punto de ruta solo alarga la misión. Con esta revisión pesa más, porque la pasiva empuja hacia el Yacimiento y la habilidad deja cambiar a cualquiera de los dos.

- **Arreglo:** en `finishIfDone()` (core/ship.js), antes de `finishContract(1)`, se completa el último tramo con `legDone()`. Solo al completar la misión: al cancelarla cobrando la parte hecha (salto, salida a un capítulo) no se completa. El material entra en la recompensa y la reparación se aplica antes del informe final.
- **Prueba:** misión de 3 tramos con Yacimiento en el último: la recompensa trae el material y la bitácora, «Tramo 3 de 3 completado».

## Qué se pierde

- **Los ¢ de Navegación:** quien tenga un navegante cobra un 15–55 % menos por misión. En una misión media normal de 720 ¢ base, sin contar la Bodega, son 108, 180, 288 o 396 ¢ según el nivel. **Decidido: no se compensa.** Lo que se pierde en ¢ se gana en tiempo: Yacimientos más cortos y saltos más cortos.
- **Rumbo alternativo en los capítulos en grupo:** hoy suma 3 puntos a lo que aportas. Los capítulos no tienen tramos, así que Recalcular rumbo no se puede usar en ellos. **Decidido: los capítulos se quedan sin habilidad de Navegación.** Navegación sigue teniendo opciones propias en los eventos y señales de cada sistema (`role:'navigator'`, sobre todo con `dist`).

## Datos

- Ningún campo nuevo. El tramo ya guarda `kind`, `len` y `gain`, y la recarga va en `c.cd.navigator`, como las demás.
- **Partidas en marcha:** `normAbilities()` (store.js) solo conserva en `used` las habilidades con `once`. Al quitarle `once` a Navegación, un `used: ['navigator']` antiguo se descarta y la habilidad sale lista. Los tramos ya elegidos conservan su medida.
- No hace falta migración ni tocar el servidor.

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `ROLES.navigator`: `eff: [.25, .5, .75, .75]` y el texto nuevo. `NAV_ALL_CARDS_LV = 4`. `ABILITIES.navigator`: `{name:'Recalcular rumbo', desc:'Cambia el tipo del tramo en curso'}`, sin `once`. Se quita `ALT_ROUTE_PTS`. Novedad `navigation-2026-12`. |
| `core/route.js` | `legLen()` aplica la pasiva solo al Yacimiento. `legCards()` da todos los tipos disponibles con un Élite de Navegación trabajando. `relegLeg(c, kind)`: cambia el tramo en curso con la misma lógica que `pickLeg()` (las dos usan un helper común), recalcula la cuota y llama a `checkLegs()`. `finishLeg(c)` para el último tramo. |
| `core/abilities.js` | `why('navigator')`: sin ruta, con cartas por elegir o con Maniobra arriesgada en curso. `EFFECTS.navigator(c, kind)` llama a `relegLeg()` y devuelve el texto para la bitácora. Un helper `relegOpts(c)` da, para cada tipo, `{kind, len, gain}` para los botones. |
| `core/missions.js` | `finishContract()`: se quita `perk('navigator')` de la paga. |
| `core/ship.js` | `finishIfDone()`: `finishLeg(c)` antes de `finishContract(1)`. |
| `ui/ship-view.js` | Botones de la tarjeta de Navegación con `data-opt` = tipo, como Moral alta. Se quita «+X % ¢ por Navegación» de la recompensa. |
| `ui/crew-view.js` | El texto del Élite («… y ves todas las cartas»). |
| `docs/plan-misiones-rutas.md` | La fila de Navegación y su detalle apuntan aquí. |
| `docs/plan-anticipo.md` | Quitar «Navegación» de lo que se aplica a la recompensa. |
| `docs/pendientes.md` | Al terminar, se borra «Revisar las habilidades de Navegación». |

## Pruebas

**`test/route.test.js`**
- Con un navegante de cada nivel, un Yacimiento de 10 mide 13 / 12 / 11 / 11. Sin navegante, 14. Directo, Maniobra arriesgada y Parada técnica (12) no cambian con ningún nivel.
- El navegante que no cobra no cuenta (`crewActive`).
- Un tramo elegido conserva su medida al despedir al navegante.
- Con un Élite, `legCards()` da todos los tipos disponibles (sin tripulación activa, todos menos la Travesía de instrucción); con un Oficial, tres.
- El último tramo da lo suyo al terminar: material con Yacimiento y reparación con Parada técnica.

**`test/abilities.test.js`** (sustituye a las pruebas de Rumbo alternativo)
- De Directo a Parada técnica: el tramo y la cuota crecen 2 puntos con cualquier nivel; a Yacimiento, según el nivel; el avance no cambia y la recarga queda en `cd.navigator`.
- A Maniobra arriesgada: suma lo que acorta al avance y, con escudo, pone `heavy`.
- De Yacimiento a Directo con el avance ya pasado del final nuevo: el tramo se completa sin material.
- En el último tramo puede dejar la misión cumplida: `finishIfDone()` la cobra.
- Apagada con el motivo: sin ruta (capítulo), con cartas por elegir y con Maniobra arriesgada en curso.
- Un `used: ['navigator']` antiguo se descarta al normalizar y la habilidad sale lista.

**`test/missions.test.js`**
- La paga no cambia con un navegante a bordo.

## Fases

1. **El último tramo** da lo suyo. Es un error de ahora y se puede publicar solo. Hecha: `finishLeg()` en core/route.js, llamada desde `finishIfDone()`, y sus pruebas en test/route.test.js.
2. **La pasiva y Recalcular rumbo**, juntas y con la novedad. Juntas para que nadie vea solo que el navegante ha dejado de dar ¢. Hecha: el rodeo va en `legLen()` con `nav: true` en el Yacimiento (`LEG_KINDS`); todas las cartas en `legCards()` (`NAV_ALL_CARDS_LV`); el cambio de tramo en `relegLeg()`, `relegWhy()` y `relegOpts()` (core/route.js), con `setLeg()` compartido con `pickLeg()`. El texto del rol recibe el nivel (`desc(v, lv)`). Novedad `navigation-2026-12`. Pruebas en test/route.test.js, test/abilities.test.js y test/missions.test.js.
3. **Los saltos**: el mejor navegante de cada nave acorta un poco el salto de toda la alianza (abajo). Toca el cliente y el Worker; se puede publicar antes o después de la fase 2. Hecha: `nav` en la tarjeta (`shipCard`, `cleanCard`, `cleanShip`); `navCut()` y `jumpMs()` en src/alliance.js, que `sail()` aplica con las tarjetas de los que zarpan; `navCut()`, `navSaved()`, `jumpSaved()` y `savedTxt()` en core/travel.js; `bestLv()` en core/rewards.js. Los textos, en la propuesta de viaje y en el panel del salto (ui/alliance-view.js) y en el informe al zarpar. La novedad va en el mismo anuncio de la fase 2 (`navigation-2026-12`). Pruebas en test/trips.test.js, test/alliance.test.js, test/card.test.js y test/jump.test.js.

## Fase 3: los navegantes acortan el salto

### Cómo está ahora

- Un salto dura los días del sistema (`SYSTEM_DAYS`): Umbral 1, Betelgeuse 2, Zeta 3, Canopo 4 y Aquerón 5. Volver al Sistema Madre dura los del sistema que se deja.
- **El salto de la alianza:** la llegada la fija el servidor al zarpar (`sail()` en src/alliance.js: `arrives_at = salida + días`). Todos los que van la siguen con `followJump()`, así que llegan a la vez.
- **El salto por tu cuenta** (al entrar en una alianza que está en otro sistema, `joinAlliance()`): lo calcula la partida con sus propios días (`startJump()`).
- El servidor no sabe nada de la tripulación: solo ve la tarjeta de la nave que cada uno publica tras guardar (core/card.js).

### La regla

- **Cada nave que zarpa** aporta según su **mejor navegante trabajando** (con contrato y el sueldo al día, `crewActive`): un **2, 3, 4 o 5 %** del salto, de Aprendiz a Élite (`NAV_JUMP`).
- **Se suma** lo de todas las naves que zarpan, con un **tope del 15 %** (`NAV_JUMP_MAX`). Una alianza tiene como mucho 5 naves (`ALLIANCE_MAX`): tres Élites ya llegan al tope.
- **El salto se acorta igual para todos:** todos siguen llegando juntos.
- **Solo cuentan los que zarpan** (los que dijeron que sí). Los demás se quedan fuera de la alianza al zarpar.
- **Se fija al zarpar.** Contratar o ascender a un navegante con el salto en marcha no lo acorta.
- **Por qué el tope:** «un poco», y el recorte nunca llega a un día entero (un 15 % de 5 días son 18 h). Así no se pierde ningún fragmento de la bitácora, que llega uno cada 24 h (`tellJump`), y el salto sigue durando «3 días» en los textos.

| Salto | 1 Aprendiz (2 %) | Élite + Veterano (8 %) | Tope (15 %) |
|---|---|---|---|
| Umbral (1 día) | −29 min | −1,9 h | −3,6 h |
| Zeta (3 días) | −1,4 h | −5,8 h | −10,8 h |
| Aquerón (5 días) | −2,4 h | −9,6 h | −18 h |

- **El salto por tu cuenta:** solo cuenta tu navegante, con el mismo porcentaje. Todo en el cliente.

### Cómo se hace

1. **La tarjeta lleva `nav`:** `shipCard()` (core/card.js) añade `nav`, el nivel del mejor navegante trabajando (1 a 4); sin navegante, no va. La tarjeta ya se publica tras cada guardado (features/alliance-share.js), así que contratar o ascender a un navegante lo actualiza solo.
2. **El servidor lo guarda:** `cleanShip()` acepta `nav` si es un entero de 1 a 4. La tarjeta va como JSON en `alliance_members.ship`: **no hace falta migración**. Las versiones antiguas del juego no lo envían y cuentan como nave sin navegante.
3. **Al zarpar:** `depart()` pasa a `sail()` quiénes van. `sail()` lee sus tarjetas, suma `NAV_JUMP[nav − 1]` de cada una, aplica el tope y fija `arrives_at = salida + días × DAY × (1 − recorte)`, redondeado al minuto.
4. **Las mismas cifras en los dos lados:** `NAV_JUMP = [.02, .03, .04, .05]` y `NAV_JUMP_MAX = .15` en config.js y en src/alliance.js. Un test comprueba que coinciden, como ya se hace con `SYSTEM_DAYS` (test/trips.test.js). La suma va en una función pura, `navCut(navs)`, igual en los dos lados.
5. **Llegar antes no pide cambios en el cliente:** `followJump()` ya usa la llegada del servidor (`arrivesAt`). `tellJump()` y `arrive()` funcionan con cualquier `endsAt`.
6. **El salto por tu cuenta:** `startJump()` acorta `endsAt` con `navCut([tu nivel])` cuando no trae la hora del servidor (`ends`).

### Interfaz

- **Propuesta de viaje** (ui/alliance-view.js), antes de votar, con las tarjetas de los miembros: «Si zarpáis todos, llegaréis 5,8 h antes: Ana Ruiz (Élite) y Bea Sanz (Veterano)». Sin navegantes, no sale nada.
- **Informe al zarpar** (`tellJump`): «Llegada en 3 días, 5,8 h antes por Navegación». Las horas salen de comparar `endsAt` con los días del salto: no se guarda nada más.
- **Aviso del chat** (`trip_sail`): sin cambios. Para poner los nombres, el aviso tendría que guardarlos en el servidor.
- **Novedad del juego:** una línea en la de la fase 2, o una propia si sale antes.

### Riesgos

- `nav` lo manda el cliente, como los puntos de los capítulos: la misma confianza que hoy.
- La tarjeta puede ir un poco retrasada: si despides al navegante justo antes de zarpar, puede contar en ese salto.

### Pruebas

- **`test/card.test.js`:** `nav` con el mejor navegante trabajando; sin él (o sin cobrar), no va. `cleanShip()` acepta de 1 a 4 y descarta lo demás.
- **`test/trips.test.js`:** `navCut()` suma y aplica el tope; las cifras de config.js y de src/alliance.js coinciden. Un viaje que zarpa con dos navegantes llega antes; uno sin navegantes, como siempre; quien no zarpa no cuenta; una tarjeta sin `nav` cuenta como 0.
- **`test/jump.test.js`:** el salto por tu cuenta se acorta con tu navegante; con la hora del servidor (`ends`), no se toca. Un salto acortado cuenta todos sus fragmentos.

## Decidido

- **La pasiva acorta solo el Yacimiento:** 25 / 50 / 75 / 75 % de su rodeo, y el Élite ve todas las cartas. La Parada técnica no tiene descuento, para que la amenaza siga importando.
- **No se compensa la pérdida de ¢:** se gana en tiempo.
- **Los capítulos en grupo** se quedan sin habilidad de Navegación.
- **El salto:** el mejor navegante de cada nave que zarpa acorta el salto de toda la alianza un 2 / 3 / 4 / 5 %, con un tope del 15 % (fase 3).
