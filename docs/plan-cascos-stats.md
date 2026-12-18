# Stats de casco: blindaje y maniobrabilidad con contrapartida

Propuesta para que los cascos dejen de sentirse iguales. Sigue a [plan-naves.md](plan-naves.md) (cascos, especialidad y carácter) y a [plan-impactos-tramos.md](plan-impactos-tramos.md) (impactos, escudo y reparaciones). Estado: **propuesta**, sin implementar. Los números son de primera pasada y hay que calibrarlos.

## Por qué

Hoy un casco es:

- sus textos (`core/voice.js`),
- el nombre de su reactor (solo estética),
- una especialidad de +8 % ¢ en un tipo de misión (`HULL_SPEC`).

En la práctica dos cascos se juegan igual; la especialidad tarda unos 100 días en pagar el Halcón (docs/pendientes.md, E5) y el jugador cambia de casco pocas veces. Añadir stats propios da una diferencia que se nota en cada misión, no solo al cobrar.

Restricciones que hay que conservar:

- **Ningún casco es mejor en todo**: el Faro (0 / 0) es el fiable sin contrapartida; los demás ganan en una cosa y pierden en otra, salvo Halo (`+1 / 0`) y Tridente (`0 / +5 %`), las dos excepciones sin penalización.
- **No se sube `HIT`** (6 / 9 / 12). El daño esperado de una misión normal ya es ~19,5 % de la paga en reparaciones (ver «Números»). Si el blindaje pesa poco, se toca el blindaje, no el daño base.
- Los números tienen que leerse en pantalla: sobre enteros (impactos de 6–24 puntos, módulos de 0 a 100), un ±5 % se redondea a nada.

## Decisiones propuestas

1. **Dos stats por casco**: `Blindaje` y `Maniobra`. El Faro queda en 0 / 0; Halo y Tridente son las dos excepciones sin penalización (`+1 / 0` y `0 / +5 %`) y el resto lleva + en uno y − en el otro. La especialidad +8 % y el carácter no se tocan.
2. **Blindaje en puntos enteros por impacto**, no en %: `daño = max(1, golpe − blindaje)`, restado después de multiplicar por fuerte (`hitOf(c, heavy)`). Un blindaje negativo (casco frágil) suma. No cambia el desgaste de hábitos fallados ni de tareas atrasadas (`wear()` sigue igual); solo afecta a los impactos.
3. **Maniobra en % de avance** en las misiones con cuota (las que ya usan `enginePush()`): `avance = ef × enginePush() × (1 + maniobra / 100) × traitMult(...)`. Se apila con Motores, no los sustituye. No cambia el número de impactos (son uno por tramo): una misión maniobrable termina antes en días, con los mismos golpes.
4. **Se ve en tres sitios**:
   - Astillero y Muelle orbital (`ui/dock-view.js`): `Blindaje +2`, `Maniobra −10 %` junto a la especialidad, para poder comparar.
   - Panel de misión (`ui/ship-view.js`): `+10 % de avance por Maniobrabilidad` al lado de `+X % de avance por Motores`.
   - Bitácora del impacto (`core/strikes.js`): línea `Blindaje: absorbe 2 puntos (9 → 7)` o `Casco frágil: +2 puntos (9 → 11)`.
5. **Sin migración**: las stats salen de `HULLS[id]`; un casco desconocido o una partida vieja dan 0 / 0. No se guarda nada nuevo en la partida.

**La regla y la progresión.** «Ningún casco es mejor en todo» se lee como *ningún casco domina a otro*, no como *todos valen igual*: las fortalezas pueden y deben ser grandes (`+3` de blindaje se ve en cada impacto), porque se pagan con debilidades reales; lo que no puede es un casco hacer todo lo del otro y más. La progresión vertical («me he hecho más fuerte») la llevan los módulos, la tripulación y los rangos; el casco es una clase que se elige y se conserva (se remonta por 150 ¢), y su desbloqueo es un hito. Los valores de la tabla están pensados para que la diferencia se note; no se rebajan para «igualar», se equilibran con la debilidad. Si tras probarlo se echa en menos un carril de progreso con ¢, la pieza sería una **puesta a punto del casco** (niveles acotados de blindaje/maniobra comprados en el Astillero, comunes a todos): queda fuera de esta primera fase, pero encaja con el E5 de docs/pendientes.md (sumidero de ¢ a largo plazo sin volver obsoleto ningún casco).

## Valores iniciales (propuesta)

| Casco | Blindaje | Maniobra | Motivo |
|---|---|---|---|
| Faro | 0 | 0 | Neutro, fiable |
| Halcón | −2 | +10 % | Siete motores; rápido y frágil |
| Sombra | −1 | +5 % | Ligera |
| Halo | +1 | 0 % | Anillo blindado, sin lastre |
| Bastión | +3 | −10 % | Acorazado y lento |
| Tridente | 0 | +5 % | Tres proas ligeras; rápido y sin blindaje |
| Arca | +2 | −5 % | Carguero enorme |
| Mantis | −1 | +5 % | Nave de ataque ligera |
| Dardo | −1 | +5 % | Medias, sin ser tan frágil como el Halcón |
| Mula | +2 | −10 % | Carguero lento |
| Yunque | +3 | −5 % | Pesado; ayuda a aguantar las misiones difíciles |

La Maniobra negativa no puede dejar por debajo de 0 el factor (`1 + maniobra/100`): con −10 % queda en 0,9.

Invariante que se prueba: **el Faro es 0 / 0; Halo (`+1 / 0`) y Tridente (`0 / +5 %`) son las dos excepciones sin penalización; el resto de cascos gana en una cosa y pierde en otra**.

## Números de partida

Con 10 puntos de esfuerzo al día, sin Ingeniería ni Medicina, escudo usado para bloquear:

| Misión normal | Impactos | Bloqueados | Golpes | Daño esperado | Reparación | % de la paga |
|---|---|---|---|---|---|---|
| Corta (30 pts, 240 ¢) | 3 | 1 | 2 | 23,4 | 47 ¢ | 19,5 % |
| Media (60 pts, 480 ¢) | 6 | 2 | 4 | 46,8 | 94 ¢ | 19,5 % |
| Larga (90 pts, 720 ¢) | 9 | 3 | 6 | 70,2 | 140 ¢ | 19,5 % |

- **Blindaje +1** ahorra ~1 punto por golpe (unos 8 ¢ en una media) y conserva más el estado de los módulos. **+3** ahorra unos 24 ¢ en una media (~5 % de la paga) y un 25–33 % por impacto. El valor del blindaje baja con Medic (carga extra a media potencia) y Pilot («Maniobra evasiva»), así que ±1,7 % por punto es el techo sin habilidades.
- **Maniobra +10 %** ahorra ~9 % del esfuerzo para la misma paga, pero solo se convierte en más ¢/día si el tablón no es el cuello de botella (ofertas al día).
- Por eso los dos lados no están «al cambio» exacto: se calibra con partida real. Si el blindaje se queda corto, la palanca es que reste el doble en los impactos fuertes, no subir `HIT`.

## Código

| Archivo | Cambio |
|---|---|
| `public/js/config.js` | `armor` y `maneuver` en cada entrada de `HULLS` (por defecto 0 si faltan); comentario de qué hace cada uno. `HIT` no se toca. |
| `public/js/core/hulls.js` | `hullArmor(id)`, `hullManeuver(id)` y textos para la vista (`Blindaje +2`, `Maniobra −10 %`), con 0 por defecto para cascos desconocidos. |
| `public/js/core/strikes.js` | En `strike()`: `hit = Math.max(1, hitOf(c, heavy) - hullArmor())`; pasar ese `hit` a `wear()`; añadir la línea de blindaje/casco frágil al informe. `hullArmor()` lee el casco actual (`state.ship.hull`): mientras hay misión no se puede cambiar el casco (`refitBlock` lo bloquea con `busy`). |
| `public/js/core/ship.js` | En `addMissionEffort`: multiplicar por `1 + hullManeuver()/100` en la rama `c.size` (junto a `enginePush()`). `g.cef` ya guarda lo que contó, así que deshacer sigue restando exacto. Cuidado con importes circulares: leer `HULLS[state.ship.hull]?.maneuver` desde `config.js` o desde `hulls.js` si el test de arquitectura lo permite. |
| `public/js/ui/dock-view.js` | Mostrar Blindaje y Maniobra en las fichas del casco actual y de los del catálogo, con signo y color (verde el +, ámbar el −), junto a la especialidad. |
| `public/js/ui/ship-view.js` | Línea de avance por Maniobrabilidad junto a la de Motores en el panel de misión (la que ya dice `+X % de avance por Motores`). |
| `docs/plan-naves.md` | Nueva sección «Stats de casco»: tabla de valores y reglas. |

Novedad del juego al implementarlo: una entrada en `UPDATES` (nombre y texto en español, como las demás) que explique que cada casco tiene blindaje y maniobra y que el Faro es neutro; no reescribir novedades antiguas.

## Pruebas

- `test/hulls.test.js`:
  - el Faro es 0 / 0; Halo (`+1 / 0`) y Tridente (`0 / +5 %`) son las excepciones sin penalización;
  - todo casco distinto del Faro, salvo Halo y Tridente, tiene al menos un stat a favor y uno en contra (la invariante de «ningún casco es mejor en todo»);
  - valores enteros y dentro de rangos razonables (Blindaje −3..+3, Maniobra −10..+10);
  - un casco desconocido da 0 / 0.
- Test nuevo (`test/hull-stats.test.js` o dentro de `test/threats.test.js`):
  - `Blindaje +2`: impacto normal 9 → 7; fuerte 18 → 16; suelo en 1 (`Blindaje 99` sobre impacto de 6 → 1);
  - `Blindaje −2`: 9 → 11;
  - el desgaste del módulo usa el daño ya reducido y la bitácora lo dice;
  - `Maniobra +10 %`: el avance de una misión media sube ×1,10 (×1,06 con Motores, etc.), con el redondeo a dos decimales;
  - deshacer devuelve exactamente lo sumado (`cef`);
  - los hábitos fallados y las tareas atrasadas no cambian por el blindaje.
- `npm test`. Manual: ponerse el Bastión y una misión normal con impactos y ver las líneas «absorbe N puntos»; ponerse el Halcón y ver la línea de avance en el panel; cambiar de casco con una partida vieja cargada y comprobar que no hay que migrar nada.

## Comprobación de equilibrio tras implementar

- Medir en una o dos semanas: daño medio por misión y gasto en reparaciones con Faro, Halcón y Bastión, y días por misión con Faro y Halcón.
- Si el Halcón termina pagando de más pese a su blindaje negativo, bajar Maniobra a +5 %; si el Bastión se queda como un Faro lento, darle más blindaje o que reste el doble en los impactos fuertes.
- La referencia para no pasarse: las reparaciones no deben bajar de ~10 % de la paga ni subir de ~30 %.

## Fuera de alcance

- Subir `HIT` o el daño de los impactos fuertes (`HEAVY_P`).
- Cambiar la especialidad +8 %, los precios, los tiempos del muelle orbital ni el número de cascos.
- Que los cascos se paguen solos (docs/pendientes.md, E5): esto busca que se jueguen distintos, no que sean una inversión rápida.
- La puesta a punto del casco (mejoras acotadas de blindaje/maniobra con ¢): solo si tras probar los stats base se echa en falta un carril vertical; no entra en esta fase.
- El desgaste por hábitos o tareas atrasadas: el blindaje solo mira impactos.
