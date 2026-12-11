# Navegación: rutas en lugar de ¢

Revisa la pasiva y la habilidad de Navegación (docs/pendientes.md). Sustituye la fila de Navegación de docs/plan-misiones-rutas.md (fase E).

## Por qué

- **La pasiva** (`ROLES.navigator`): +15/25/40/55 % de ¢ al cobrar misiones (`finishContract()`, core/missions.js). Es otro multiplicador de ¢ encima de la Bodega (`cargoMult`), el mismo problema que tenía Buen contrato (docs/plan-anticipo.md).
- **La habilidad** (Rumbo alternativo): +3 puntos de avance, 1 por misión. No pide ninguna decisión: siempre conviene y da casi igual cuándo usarla.
- **Lo que no usa:** las rutas por etapas (tramos, cartas y puntos de ruta), que es justo lo que un navegante debería tocar.

La idea: Navegación deja de dar dinero y pasa a hacer mejores **rutas**. La pasiva abarata los rodeos que dan algo y la habilidad permite cambiar de rumbo a mitad de tramo.

## La pasiva: rodeos más cortos

Yacimiento y Parada técnica miden 1,2 veces un tramo directo (`LEG_KINDS.mult`). Navegación quita parte de ese 20 % de rodeo, según el nivel:

| Nivel | Rodeo que quita (`eff`) | Multiplicador | Tramo de 10 puntos | Además |
|---|---|---|---|---|
| Sin Navegación | — | ×1,2 | 12 | |
| Aprendiz | 25 % | ×1,15 | 11,5 | |
| Veterano | 50 % | ×1,1 | 11 | |
| Oficial | 75 % | ×1,05 | 10,5 | |
| Élite | 75 % | ×1,05 | 10,5 | En cada punto de ruta salen **las cuatro cartas** |

- **Fórmula:** `mult = 1 + (mult − 1) × (1 − perk('navigator'))`, solo en los tipos que alargan (`mult > 1`). La Maniobra arriesgada y el Directo no cambian.
- **No llega a quitar todo el rodeo:** con el rodeo a 0, Yacimiento y Parada técnica no tendrían coste y Directo no se elegiría nunca. El Élite gana otra cosa: hoy salen 3 cartas de 4 tipos (`LEG_CARDS`), y con un Élite salen las 4, así que siempre se puede elegir cualquier tipo.
- **Cuándo cuenta:** al elegir el tramo, como ahora. La medida queda guardada en el tramo (`l.len`), así que contratar o despedir a un navegante no cambia los tramos ya elegidos. Las cartas enseñan la medida con la pasiva (`legLenOf` → `legLen`).
- **Lo que suman o restan los eventos** (`adj`) no cambia.
- **Texto del rol** (`ROLES.navigator.desc`): «Yacimiento y Parada técnica: 25 % menos de rodeo». En el Élite: «… y ves las cuatro cartas».

## La habilidad: Recalcular rumbo

Sustituye a Rumbo alternativo.

- **Efecto:** cambia el tipo del **tramo en curso** por cualquier otro, aunque no saliera en las cartas. Por ejemplo, de Directo a Parada técnica si el próximo impacto te va a pillar con la nave dañada, o a Yacimiento si te falta material.
- **Recarga:** enfriamiento por avance, como Ingeniería o Pilotaje: 30, 25, 20 y 15 puntos según el nivel (`ABILITY_CD`). En una misión media (30 puntos), un aprendiz la usa una vez y un élite, dos. Ya no es «1 por misión».
- **Cómo mide el tramo nuevo:** lo mismo que si se hubiera elegido en las cartas (`legPlan`, con la pasiva):
  - **A Yacimiento o Parada técnica:** el tramo se alarga y la cuota también. Lo hecho en el tramo se conserva.
  - **A Directo:** el tramo se acorta. Si con eso ya se ha llegado al final, el tramo se completa (`checkLegs`) y da lo del tipo nuevo.
  - **A Maniobra arriesgada:** el tramo mide como Directo y suma lo que acorta al avance (`gain`). Con escudo, el próximo impacto será fuerte (`c.heavy`), como al elegirla en las cartas.
- **Cuándo no se puede** (el botón sale apagado con el motivo, como las demás):
  - La misión no tiene tramos (capítulos de historia y misiones antiguas): «Esta misión no tiene tramos».
  - Hay cartas por elegir en un punto de ruta: «Antes, elige el tramo en las cartas».
  - El tramo en curso es una Maniobra arriesgada: «La maniobra ya está en marcha». Sus puntos ya se han sumado al avance y quitarlos sería raro.
- **Da 5 XP** a quien la usa, como todas.
- **Puede terminar la misión:** si el tramo pasa a Directo en el último tramo y ya se ha llegado a la cuota nueva. Quien llama usa `finishIfDone()`, como ahora con Rumbo alternativo.

### Interfaz

- **Tarjeta de Navegación** en «Tripulación en misión»: con la habilidad lista, un botón por cada tipo distinto del actual, como los de Moral alta con dos rasgos. Cada uno dice lo que deja: «Parada técnica · el tramo pasa de 10 a 11 pts», «Maniobra arriesgada · +2 de avance · el próximo impacto será fuerte». Segundo toque para confirmar (`wireConfirm`).
- **Bitácora:** «Ana Ruiz usa Recalcular rumbo: el tramo 2 pasa de Directo a Parada técnica (11 pts)».
- **Tira de tramos:** el tramo cambia de nombre y de medida, sin nada más.
- **Recompensa del panel:** se quita «+X % ¢ por Navegación» (ship-view.js, línea de la recompensa).
- **Novedad del juego** en la bitácora (`navigation-2026-12`): Navegación ya no sube los ¢; acorta los rodeos y cambia el rumbo del tramo en curso.

## De paso: el último tramo no da lo suyo

Lo he comprobado con una misión de 3 tramos y Yacimiento en el tercero: la misión termina sin el material ni la entrada «Tramo 3 de 3 completado». `checkLegs()` solo completa tramos mientras `r.at < legs.length − 1`, y al cobrar nadie llama a `legDone()` del último. Con Parada técnica pasa lo mismo por el mismo motivo: no repara.

Hoy elegir Yacimiento o Parada técnica en el último punto de ruta solo alarga la misión. Con esta revisión pesa más, porque la pasiva y la habilidad empujan hacia esos tramos.

- **Arreglo:** en `finishIfDone()` (core/ship.js), antes de `finishContract(1)`, se completa el último tramo con `legDone()`. Solo al completar la misión: al cancelarla cobrando la parte hecha (salto, salida a un capítulo) no se completa. El material entra en la recompensa y la reparación se aplica antes del informe final.
- **Prueba:** misión de 3 tramos con Yacimiento en el último: la recompensa trae el material y la bitácora, «Tramo 3 de 3 completado».

## Qué se pierde

- **Los ¢ de Navegación:** quien tenga un navegante cobra un 15–55 % menos por misión. En una misión media de 360 ¢ base, sin contar la Bodega, son 54, 90, 144 o 198 ¢ según el nivel.
- **Rumbo alternativo en los capítulos en grupo:** hoy suma 3 puntos a lo que aportas. Los capítulos no tienen tramos, así que Recalcular rumbo no se puede usar en ellos. Navegación sigue teniendo opciones propias en los eventos y señales de cada sistema (`role:'navigator'`, sobre todo con `dist`).

## Datos

- Ningún campo nuevo. El tramo ya guarda `kind`, `len` y `gain`, y la recarga va en `c.cd.navigator`, como las demás.
- **Partidas en marcha:** `normAbilities()` (store.js) solo conserva en `used` las habilidades con `once`. Al quitarle `once` a Navegación, un `used: ['navigator']` antiguo se descarta y la habilidad sale lista. Los tramos ya elegidos conservan su medida.
- No hace falta migración ni tocar el servidor.

## Cambios en el código

| Dónde | Qué |
|---|---|
| `config.js` | `ROLES.navigator`: `eff: [.25, .5, .75, .75]` y el texto nuevo. `NAV_ALL_CARDS_LV = 4`. `ABILITIES.navigator`: `{name:'Recalcular rumbo', desc:'Cambia el tipo del tramo en curso'}`, sin `once`. Se quita `ALT_ROUTE_PTS`. Novedad `navigation-2026-12`. |
| `core/route.js` | `legLen()` aplica la pasiva a los tipos que alargan. `legCards()` da los cuatro tipos con un Élite de Navegación trabajando. `relegLeg(c, kind)`: cambia el tramo en curso con la misma lógica que `pickLeg()` (las dos usan un helper común), recalcula la cuota y llama a `checkLegs()`. `finishLeg(c)` para el último tramo. |
| `core/abilities.js` | `why('navigator')`: sin ruta, con cartas por elegir o con Maniobra arriesgada en curso. `EFFECTS.navigator(c, kind)` llama a `relegLeg()` y devuelve el texto para la bitácora. Un helper `relegOpts(c)` da, para cada tipo, `{kind, len, gain}` para los botones. |
| `core/missions.js` | `finishContract()`: se quita `perk('navigator')` de la paga. |
| `core/ship.js` | `finishIfDone()`: `finishLeg(c)` antes de `finishContract(1)`. |
| `ui/ship-view.js` | Botones de la tarjeta de Navegación con `data-opt` = tipo, como Moral alta. Se quita «+X % ¢ por Navegación» de la recompensa. |
| `ui/crew-view.js` | El texto del Élite («… y ves las cuatro cartas»). |
| `docs/plan-misiones-rutas.md` | La fila de Navegación y su detalle apuntan aquí. |
| `docs/plan-anticipo.md` | Quitar «Navegación» de lo que se aplica a la recompensa. |
| `docs/pendientes.md` | Al terminar, se borra «Revisar las habilidades de Navegación». |

## Pruebas

**`test/route.test.js`**
- Con un navegante de cada nivel, un Yacimiento de 10 mide 11,5 / 11 / 10,5 / 10,5. Sin navegante, 12. Directo y Maniobra arriesgada no cambian.
- El navegante que no cobra no cuenta (`crewActive`).
- Un tramo elegido conserva su medida al despedir al navegante.
- Con un Élite, `legCards()` da los cuatro tipos; con un Oficial, tres.
- El último tramo da lo suyo al terminar: material con Yacimiento y reparación con Parada técnica.

**`test/abilities.test.js`** (sustituye a las pruebas de Rumbo alternativo)
- De Directo a Parada técnica: el tramo y la cuota crecen 1 o 2 puntos según el nivel, el avance no cambia y la recarga queda en `cd.navigator`.
- A Maniobra arriesgada: suma lo que acorta al avance y, con escudo, pone `heavy`.
- De Yacimiento a Directo con el avance ya pasado del final nuevo: el tramo se completa sin material.
- En el último tramo puede dejar la misión cumplida: `finishIfDone()` la cobra.
- Apagada con el motivo: sin ruta (capítulo), con cartas por elegir y con Maniobra arriesgada en curso.
- Un `used: ['navigator']` antiguo se descarta al normalizar y la habilidad sale lista.

**`test/missions.test.js`**
- La paga no cambia con un navegante a bordo.

## Fases

1. **El último tramo** da lo suyo. Es un error de ahora y se puede publicar solo. Hecha: `finishLeg()` en core/route.js, llamada desde `finishIfDone()`, y sus pruebas en test/route.test.js.
2. **La pasiva y Recalcular rumbo**, juntas y con la novedad. Juntas para que nadie vea solo que el navegante ha dejado de dar ¢.
3. **Los saltos** (se planifica aparte): Navegación acorta el salto. El salto es de toda la alianza y su llegada la fija el servidor (`arrives_at`), así que habría que decidir de quién cuenta el navegante (por ejemplo, el mejor de los que viajan) y tocar el Worker.

## Por decidir

- **¿Compensar la pérdida de ¢?** Por ejemplo, bajando el sueldo de Navegación. Sin compensar, el navegante pasa a pagarse por lo que ahorra en tramos y no por lo que cobra.
- **Los capítulos en grupo:** con este plan, Navegación no tiene habilidad en ellos. Se podría dejar Rumbo alternativo (+3) solo en los capítulos, pero serían dos habilidades distintas para un rol.
- **Los números:** 25/50/75/75 % de rodeo y las cuatro cartas del Élite son una propuesta.
