# Equilibrio de módulos, tripulación y economía

Propuesta con recomendaciones. Estado: **propuesta, sin implementar**; las cifras son del código actual (diciembre de 2026) y se recalibran después de la implementación. Sale de la consulta de diseño [2026-12-17-cascos-stats](design-consult/consults/2026-12-17-cascos-stats.md), del repaso de [pendientes.md](pendientes.md) (E3, E4, E5) y de las simulaciones hechas sobre el código. **Decisiones tomadas el 2026-12-17** (ver el final del documento); el plan ya las refleja.

## Punto de partida

Medido a 10 puntos de esfuerzo al día, misión normal, sin tripulación, material a 13,75 ¢ (precio medio de venta) y escudo bien usado:

| Fuente | ¢/día |
|---|---:|
| Tareas y hábitos | 50 |
| Material vendido (10 unidades) | 137,5 |
| Misión | 120 |
| **Total** | **307,5** |
| Reparaciones (13 % de la paga con escudo; 19,5 % sin escudo) | 15,6 |
| **Neto** | **291,9** |

A 15 puntos: 461,3 ¢/día y 437,9 netos. A 20: 615 ¢/día, 31,2 de reparación y un golpe de sobrecarga (10 ¢), 573,8 netos. A 30: 922,5 ¢/día, 46,8 de reparación y dos golpes (20 ¢), 855,7 netos. El material es la mayor fuente de ¢.

| Gasto único (código actual) | Coste base (sin descuento) | Con Taller 5 |
|---|---:|---:|
| Todos los módulos (¢) | 22 751 | 11 823 |
| Materiales de módulos (124 uds.) | 1 705 | 1 705 |
| Todos los cascos (primer montaje) | 15 000 | 7 500 |
| **Módulos + cascos + materiales** | **39 456** | **20 584** |
| Nave insignia de alianza (obra + salas) | 72 400 | — |

Con las decisiones de este plan (Taller sin autodescuento y tope −40 %, materiales en cascos y en niveles 3–5 de generales; material a 13,75 ¢; el Taller no descuenta materiales):

| Gasto único (con decisiones) | Coste base (sin descuento) | Con Taller 5 |
|---|---:|---:|
| Todos los módulos (¢) | 22 751 | 14 697 |
| Materiales de módulos (264 uds.: 124 áreas + 140 generales) | 3 630 | 3 630 |
| Todos los cascos (primer montaje, ¢) | 15 000 | 9 000 |
| Materiales de cascos (158 uds.) | 2 173 | 2 173 |
| **Módulos + cascos + materiales** | **43 554** | **29 500** |
| Nave insignia de alianza (obra + salas) | 72 400 | — |
| Cosméticos (ejemplo: 3 libreas en cada uno de los 10 cascos comprables; 50 000 ¢ + 300 uds.) | 54 125 | 54 125 |

- El Taller se aplica a sí mismo hoy: sus cinco niveles cuestan 1 752 ¢ con autodescuento (2 615 ¢ sin él; la diferencia es 863 ¢) y a nivel 5 (−50 %) el descuento ahorra unos 10 928 ¢ en módulos y 7 500 ¢ en cascos frente al coste base. Es una inversión que se paga, pero el autodescuento y el −50 % lo empujan a ser la primera compra. **Decidido:** sin autodescuento y tope −40 % (`YARD_CUT`, 0,08). Con eso, Taller 5 cuesta 2 615 ¢ (más 31 ale), los módulos con Taller quedan en 14 697 ¢ y los cascos en 9 000 ¢; el descuento ahorra 14 054 ¢ frente al coste base (8 054 + 6 000). Frente a no construir el Taller, el ahorro neto es 11 439 ¢ si se compran todos los demás módulos y todos los cascos (35 136 − 23 697).
- La fatiga apaga los bonos y habilidades de la tripulación al llegar a 15 puntos pagados en el día; el punto que llega a 15 aún cobra. Las horas extra cuestan una jornada de sueldo de la tripulación activa (4 Élite: 132 ¢/día; 80 ¢ con Salón 5). La sobrecarga golpea a los 20 puntos de avance de misión en el día y luego cada 10, un 5 % a un módulo general (reducido por Ingeniería).

## Problemas detectados

1. **Exploits.**
   - Hábito libre épico repetido 10 veces: 60 ¢ de toques + 540 ¢ de misión corta con Bodega 5, 2 golpes de sobrecarga y solo 3 puntos de fatiga (el primer toque). Con 31 toques normales salen 602 ¢ con 1 punto de fatiga. **Decidido: se deja como está** (juego personal).
   - Protocolo Forster + Pilotaje Élite: 151 Progresos = 600 ¢ pagados, 151 XP, 15,1 de avance de misión y 15,1 de fatiga. El Progreso 151 ya no paga ¢, pero los 150 anteriores sí. Sin Pilotaje, Forster da 10 XP por punto de esfuerzo frente a 5 de una tarea normal; el exploit es sobre todo la combinación con Pilotaje. **Decidido: tope de 15 Progresos pagados al día.**
2. **Roles.** Prospección es el único rol claramente rentable (a 10 pts/día: +20,6/34,4/48,1/61,9 ¢/día; neto +14,2/+21,5/+26,7/+29,7). Comercio casi no vale nada porque abarata compras que casi nadie hace. Intendencia empeora al subir de Aprendiz a Veterano con 10 tareas/día: el bono sigue en +10 ¢/día y el sueldo sube +6,5 ¢/día, así que el neto baja. Mantenimiento cura solo módulos de área, que la amenaza y la sobrecarga no golpean. Navegación es de nicho. Pilotaje está roto con Forster.
3. **Módulos.** Bodega (+10 %/nivel) rinde más que Motores (+6 %/nivel) al mismo coste. Antena a nivel 2–5 no cambia nada en 60 días de simulación (52 ofertas con Antena 1, 53 con Antena 5; 0 días vacíos). Puente a nivel 2–5 solo da más elección. Enfermería es el módulo más débil (5 puntos/día a nivel 5; payback ~304 días sin Taller). Observatorio solo da XP; Salón es lujo tardío; Camarotes a nivel 3+ son lujo. El Taller se autodescuenta y a nivel 5 da −50 %; es una inversión que se paga y empuja a subirlo antes que nada.
4. **Economía.** El material domina los ingresos; el arbitraje entre sistemas da +110 ¢ por 10 unidades (Madre → Canopo) y +170 ¢ con Comercio Élite comprando con descuento; la nave insignia cubre el sumidero de alianza, pero falta un sumidero personal para quien juega sin alianza (E5). Además, el material solo tiene un sumidero real: los cuatro módulos de área (124 uds.); módulos generales, cascos, reparaciones, nave insignia y cosméticos se pagan solo en ¢, así que al maxear las áreas solo se vende. El arbitraje está acotado con un tope fijo de 10 uds. de cada material por sistema y día, que frena el dinero infinito pero también bloquea compras legítimas ahora que los materiales se usan en cascos y módulos.
5. **Huecos conocidos.** E3 (el Anticipo daña la reputación cuando la bitácora dice que no, al perder la carrera o al saldar mal); los capítulos en grupo pagan la paga entera a quien no aporta; las tareas atrasadas desgastan todos los días sin tope; Instrucción dice «diarios o semanales» pero también paga los mensuales.

## Criterios

- **Juego personal, equilibrio laxo.** Lo que se arregla es lo que hace que una opción domine o que el jugador se sienta castigado por jugar más; no se convierte en un simulador de mercado.
- **Nada de castigar al más activo.** Los límites (fatiga, sobrecarga) son suaves, se ven en pantalla y no impiden progresar.
- **Números que se lean.** Los cambios evitan porcentajes que el redondeo se coma; se prefieren escalones enteros o efectos que se noten.
- **Los materiales tienen usos de construcción y colección**, no solo de venta; los niveles 1–2 de los módulos generales siguen en ¢ para no bloquear lo esencial.
- **Límites visibles y suaves en el mercado.** Se prefiere un precio que sube al comprar y baja al vender a un tope seco de unidades; el jugador ve el efecto antes y después de cada operación.
- **La progresión vertical va en módulos y tripulación**, no en cascos; los stats de casco de [plan-cascos-stats.md](plan-cascos-stats.md) son carácter fijo de cada casco, no una mejora comprable.
- **Cada cambio, con test que falla sin él y pasa con él.** `npm test` antes de cada commit.

## Recomendaciones

### 1. Arreglos de reglas y consistencia

| Punto | Recomendación | Dónde |
|---|---|---|
| **E3. Anticipo y reputación** | `finishContract` recibe `voluntary` explícito. Perder la carrera (`lose`) y vencer un plazo no son voluntarios: no dañan la reputación. Zarpar y salir a un capítulo siguen siendo voluntarios según [plan-anticipo.md](plan-anticipo.md), pero el texto de la bitácora deja de decir «sin daño a la reputación» cuando el anticipo no se puede saldar; dice que la deuda y la reputación dependen de devolverlo. | `core/missions.js`, `core/chapters.js`, `core/travel.js`, `ui/actions.js`, tests de `abilities`/`chapters`/`jump` |
| **Capítulos en grupo** | Cobra según lo aportado: `frac = min(1, progress / perHead)`. Quien aporta su parte cobra entero; quien aporta la mitad cobra la mitad; quien no aporta no cobra ¢ (la historia avanza igual). | `core/chapters.js`, `test/group-chapters.test.js` |
| **Tareas atrasadas** | **Decidido:** cada tarea atrasada desgasta **solo el día siguiente a su fecha** (una vez), no todos los días para siempre. Alternativa descartada: mantener el desgaste continuo con un tope de 3 tareas atrasadas por día. | `core/day.js`, `test/day.test.js` |
| **Instrucción** | **Decidido:** cambiar el texto a «¢ por punto de esfuerzo en hábitos». El efecto se queda: los hábitos mensuales también son hábitos. | `config.js` (`ROLES.instructor.desc`), test de textos si existe |
| **Contra reloj** | Sin cambio: se decidió dejarlo por días. | — |

### 2. Exploits

| Exploit | Decisión | Alternativa descartada |
|---|---|---|
| **Hábitos libres** | **Sin cambio: se deja como está.** El primer toque sigue dando ¢, material, XP y misión; los extra siguen dando ¢ y avance de misión sin fatiga. Se acepta el combo en un juego personal. | Limitar los extra a 3/hábito/día sin ¢ y con fatiga; o mantener ¢ con tope. |
| **Forster + Pilotaje** | **Tope de 15 Progresos pagados al día.** Pilotaje paga 15/30/45/60 ¢/día según nivel (neto +8,6/+17,1/+23,6/+27,9 a 10 pts/día). Los Progresos siguen dando 0,1 de esfuerzo, 1 XP y avance de misión; el tope solo afecta a los ¢ de Pilotaje. Se guarda un contador diario. | Tope de 30/día; que Pilotaje pague solo el primer Progreso de cada línea; dejar como está. |

### 3. Tripulación

**Decidido:** aplicar el paquete completo **sin tocar los sueldos** (45/90/150/225 ¢/semana) para no mover Salón, horas extra y la percepción de que la tripulación es una inversión. Con los cambios de abajo, a 10 pts/día casi todos los roles se pagan solos y ninguno domina:

| Rol | Actual | Decisión | Efecto a 10 pts/día (bono / neto) |
|---|---|---|---|
| **Prospección** | +15/25/35/45 % de material | **+10/15/20/25 % de material** | +13,8/20,6/27,5/34,4 ¢/día; neto +7,3/+7,8/+6,1/+2,2 |
| **Instrucción** | +1/2/3/4 ¢ por punto de esfuerzo en hábitos | Mantener efecto; corregir texto | +10/20/30/40; neto +3,6/+7,1/+8,6/+7,9 |
| **Intendencia** | +15/25/40/55 % ¢ en tareas | **+20/35/50/70 % ¢ en tareas** | +10/20/30/40; neto +3,6/+7,1/+8,6/+7,9 |
| **Comercio** | −10/15/20/25 % al comprar | **+10/15/20/25 % al vender** (sustituye el descuento de compra) | +13,8/20,6/27,5/34,4; neto +7,3/+7,8/+6,1/+2,2 |
| **Pilotaje** | +1/2/3/4 ¢ por Progreso | Mantener, con tope de 15 Progresos pagados/día | 15–60; neto +8,6/+17,1/+23,6/+27,9 |
| **Mantenimiento** | +1/2/3/4 % de reparación extra al completar, solo módulo de área | **La cura base de área sigue igual. Además, el módulo más dañado (general o de área) recupera 1/2/3/4 puntos por tarea o hábito completado, con tope de 20 puntos al día.** Es una cura extra aparte, con su contador diario. | Con 10 tareas: +20/40/40/40 ¢/día; neto +13,6/+27,1/+18,6/+7,9 |
| **Navegación** | Yacimiento 25/50/75/75 % menos de rodeo; lv4 ve las cuatro cartas; recorta saltos de alianza 2/3/4/5 % | **Mantener como rol de nicho** (rutas, Yacimiento y saltos). Si se quiere que compita en ¢, la palanca es subir `NAV_JUMP` o el descuento de Yacimiento, no tocar su sueldo. | Depende de la ruta; no se promete payback diario |

**Alternativa descartada:** bajar los sueldos base (por ejemplo 30/60/100/150 ¢/semana) haría que todos los roles se paguen solos sin subir bonos, pero abarata Salón y horas extra y cambia el equilibrio general.

### 4. Módulos

**Decidido:** aplicar el paquete de Bodega, Motores, Antena y Enfermería; Observatorio, Salón y Camarotes se quedan como están; el Taller cambia (sin autodescuento y tope −40 %).

| Módulo | Actual | Decisión | Por qué |
|---|---|---|---|
| **Bodega** | +10 % ¢ de misión/nivel | **+8 %/nivel** | Igualar con Motores; a 10 pts/día, nivel 5 da +48 ¢/día y se paga en ~54 días (27 con Taller) |
| **Motores** | +6 % avance/nivel | **+8 %/nivel** | Mismo payback que Bodega; deja de ser el hermano pobre |
| **Antena** | +0,5 misiones/día/nivel; lv2–5 sin efecto real | Mantener la señal y añadir **+4 % de paga en las ofertas nuevas por nivel** (total +20 % a nivel 5). El nivel 1 sigue desbloqueando el tablón. | Los niveles 2–5 pasan a valer; payback ~54 días sin Taller, ~27 con Taller |
| **Puente** | +1 hueco en el tablón/nivel | Mantener | Con ofertas de más calidad, más huecos = más elección; no necesita más |
| **Enfermería** | +1 punto de estado al día/nivel | **+2 puntos/día/nivel** (10/día a nivel 5) | Payback ~152 días sin Taller, ~173 con Taller; sigue siendo el módulo de reparación, no una obligación |
| **Observatorio** | +8 % XP/nivel | Mantener; mostrar en la vista cuántos días ahorra para el próximo rango | Es progresión, no economía; no se le fuerza un ingreso en ¢ |
| **Salón** | −8 % sueldo/nivel | Mantener | Con 4 Élite ahorra ~51 ¢/día de sueldos y ~51 ¢/día de horas extra; lujo tardío razonable |
| **Taller** | −10 % coste/nivel, se aplica a sí mismo | **Sin autodescuento y tope −40 %:** `YARD_CUT` 0,10 → 0,08 (−8 %/nivel, máximo −40 %); no abarata sus propias mejoras. | Sigue pagándose, pero deja de ser una compra automática de inicio; el ahorro del descuento a nivel 5 en módulos + cascos baja de 18 428 a 14 054 ¢ frente al coste base. |
| **Camarotes** | +1 litera/nivel | Mantener | Niveles 1–2 buenos; 3–5 lujo para tener más roles a bordo |

Los paybacks «con Taller» de la tabla están calculados con el −50 % actual; se recalculan con el tope −40 %.

### 5. Materiales: nuevos usos

**Decidido:** añadir tres usos para que el material deje de ser solo un ingreso. El Taller no descuenta materiales. Los niveles 1–2 de los módulos generales siguen solo en ¢ para no bloquear Puente 1 ni Antena 1.

**a) Cascos: materiales en el primer montaje.** El primer montaje de cada casco cuesta su precio actual en ¢ más una mezcla temática de dos materiales; solo el primer montaje (cambiar entre cascos ya comprados sigue costando solo ¢). Propuesta inicial, 10–20 unidades por casco, 158 en total (≈2 173 ¢ a 13,75 ¢/ud.):

| Casco | ¢ | Materiales |
|---|---:|---|
| Halcón | 1 000 | 8 ale + 6 ecos |
| Sombra | 1 000 | 8 ecos + 6 nexos |
| Halo | 2 000 | 8 ale + 8 ecos |
| Bastión | 2 000 | 8 ale + 8 bio |
| Tridente | 2 000 | 8 ale + 8 bio |
| Arca | 2 000 | 8 ale + 8 nexos |
| Mantis | 1 000 | 8 ale + 6 ecos |
| Dardo | 1 000 | 8 ale + 6 ecos |
| Mula | 1 000 | 10 nexos + 8 bio |
| Yunque | 2 000 | 12 ale + 8 bio |

El Faro inicial no cuesta. La tabla es de primera pasada: se reparte entre los cuatro tipos y se calibra por casco; el coste en materiales ronda el 10–25 % del coste en ¢.

**b) Cosméticos con materiales.** Las libreas/placas de E5 pasan a costar **¢ + 5–15 materiales** temáticos, sin stats ni ventajas. Ejemplo de catálogo: tres libreas por casco —500 ¢ + 5 uds. (básica), 1 500 ¢ + 10 uds. (avanzada) y 3 000 ¢ + 15 uds. (insignia)—; si se compran las 30 (diez cascos comprables, sin el Faro), 50 000 ¢ + 300 uds. (≈54 125 ¢ con material a 13,75). Precio fijo: el Taller no descuenta cosméticos. El catálogo y los materiales exactos por librea se detallan al implementar.

**c) Niveles 3–5 de módulos generales.** Los niveles 1–2 siguen solo en ¢; los niveles 3–5 añaden **4/8/16 unidades por nivel** (2+2, 4+4, 8+8 de dos tipos temáticos; 28 uds. por módulo, 140 en los cinco generales, ≈1 925 ¢). Reparto propuesto:

| Módulo | Materiales (niveles 3–5) |
|---|---|
| Puente | ecos + nexos |
| Motores | ale + bio |
| Bodega | nexos + ale |
| Antena | ecos + bio |
| Camarotes | nexos + bio |

El coste de materiales no se multiplica por `mcMult`; si la Antena (`mcMult` 0,5) queda cara, se ajusta en calibración. Con los tres usos, el material de mejoras pasa de 124 a unas 422 uds. (124 áreas + 140 generales + 158 cascos) y hasta 300 más en cosméticos. Al necesitar materiales, el mercado de compra gana peso: se revisa el precio de compra y el descuento de Comercio tras implementar.

### 6. Economía y sumideros

- **Material (decidido).** No se toca `SELL_RATE` (0,5) ni el precio base: el material seguirá siendo la mayor fuente de ¢. El problema no es que sea rentable, sino que Prospección sea la única forma de explotarlo; con Prospección +10/15/20/25 % y Comercio +10/15/20/25 % al vender, el valor se reparte entre dos roles y dos sueldos. Si más adelante se quiere bajar el peso del material, la palanca más limpia es `SELL_RATE` 0,5 → 0,4, pero entonces hay que recalcular los bonos de rol para que sigan pagándose.
- **Mercado y arbitraje (decidido: precio dinámico diario).** Se sustituye el tope `MARKET_BUY_DAY` (10 uds. de cada material por sistema y día) por una presión diaria de precio: **+2 % por unidad comprada y −1 % por unidad vendida**, por sistema y material, aplicada sobre el precio base del día. El factor se limita a **0,5×–2×** el precio base, con precio de venta mínimo de 1 ¢, y se calcula con la presión acumulada antes de redondear. El estado se guarda por sistema y material en `state.ship.market` (comprado y vendido del día) y se reinicia al cambiar de día; viajar a otro sistema no lo reinicia. Así el arbitraje se autolimita: comprar más encarece la compra y vender más abarata la venta, sin dinero infinito, y se pueden comprar más de 10 unidades si hacen falta pagando más. Primera estimación para Madre → Canopo (bio): 10 uds. dejan ~69 % del margen actual y el equilibrio llega hacia las 14 uds.; vender 10 materiales al día en casa baja el precio medio de venta ~4,5 %. Se calibra con partidas reales, incluido el efecto de Comercio +25 % al vender.
- **Mercado sin botón de comprar 5 (decidido).** Se retira el botón `+5`; el Mercado solo compra 1 y vende 1. Desaparecen `buyLeft`, «quedan X hoy» y «agotado hoy»; la tarjeta muestra el precio actual con la presión y una nota de que sube al comprar y baja al vender. El historial (sparkline) sigue mostrando el precio base; el precio de hoy con presión se muestra aparte. El botón de compra se desactiva solo por falta de ¢ o porque el material no se comercia, no por tope diario. La compra y la venta de 1 en 1 actualizan la presión en el núcleo (`core/shipyard.js`), no solo en la UI.
- **E5, sumidero personal (decidido: cosméticos).** La nave insignia (72 400 ¢) cubre a las alianzas, pero quien juega sin alianza llega a todo en unos meses. Se añade un **sumidero cosmético personal**: libreas/placas para los cascos, compradas con **¢ + 5–15 materiales** (sección 5), sin stats ni ventajas. Encaja con «progresión en amplitud, no en poder» y no rompe el equilibrio. La puesta a punto del casco queda descartada por ahora; si más adelante se quiere poder vertical, se revisa.
- **Materiales y mercado.** Con los nuevos usos, el material deja de venderse entero y se convierte en un recurso de construcción; `SELL_RATE` no se toca. La presión diaria de precio y el fin del tope fijo hacen que comprar materiales para cascos o módulos sea posible sin esperar al día siguiente, aunque más caro. Se revisa el efecto de quitar el descuento de compra de Comercio (que pasa a bonificar la venta): si comprar se vuelve prohibitivo, se ajusta el precio de compra o se deja una parte del descuento.
- **Precios de la nave insignia.** No se cambian ahora: se miden con el libro de cuentas a los tres meses y se ajustan si una alianza de una o dos personas tarda demasiado o una de cinco la termina en semanas.

### 7. Fatiga, horas extra y sobrecarga

**Decidido: mantener el sistema actual** (fatiga a 15, horas extra a una jornada de sueldo, sobrecarga a 20 + cada 10 con 5 % de desgaste). La fatiga solo apaga bonos y habilidades, no impide marcar ni cobrar; las horas extra son opcionales; la sobrecarga cuesta ~10 ¢ por golpe frente a los ~120 ¢ de paga de una misión corta. Son límites suaves, no castigos que impidan jugar. Se añaden pruebas que fijen 15/20/10 para que no se cambien sin querer. Alternativas descartadas: subir fatiga a 20 o sobrecarga a 30, quitar horas extra, o eliminar ambos límites.

### 8. Stats de casco (incluidos en este plan)

**Decidido: incluir la implementación de [plan-cascos-stats.md](plan-cascos-stats.md) en este plan.** Se implementan `Blindaje` y `Maniobra` con contrapartida, Faro 0/0, sin subir `HIT`, visibles en Astillero, panel de misión y bitácora, según la tabla y las pruebas de ese documento. Los números de ese plan siguen siendo de primera pasada: se calibran después de ajustar módulos y tripulación, porque cambian el daño y las reparaciones. Orden recomendado: después de módulos y antes de la calibración final, para medir reparaciones con Faro, Halcón y Bastión sobre la economía ya ajustada.

## Decisiones tomadas (2026-12-17)

| Decisión | Resultado |
|---|---|
| **Alcance** | Equilibrio **laxo**: arreglar lo que domina o castiga, sin tocar lo que ya funciona. |
| **Hábitos libres** | **Sin cambio.** Se deja el comportamiento actual; el combo de toques extra se acepta en un juego personal. |
| **Forster/Pilotaje** | **Tope de 15 Progresos pagados al día.** |
| **Roles** | **Paquete completo:** Prospección +10/15/20/25 %; Comercio +10/15/20/25 % al vender (sustituye descuento de compra); Intendencia +20/35/50/70 %; Mantenimiento cura extra al módulo más dañado (1/2/3/4 por tarea/hábito, tope 20/día). Sueldos sin tocar. |
| **Navegación** | **Rol de nicho**; no se toca ahora. |
| **Módulos económicos** | **Paquete completo:** Bodega +8 %/nivel; Motores +8 %/nivel; Antena +4 % de paga en ofertas nuevas/nivel; Enfermería +2 puntos/día/nivel. |
| **Puente** | **Se mantiene:** +1 hueco en el tablón de misiones por nivel. |
| **Módulos de lujo** | **Se quedan como están:** Observatorio, Salón y Camarotes. |
| **Taller** | **Sin autodescuento y tope −40 %** (`YARD_CUT` 0,10 → 0,08; −8 %/nivel, máximo −40 %). No abarata sus propias mejoras ni descuenta materiales o cosméticos. |
| **Fatiga, horas extra y sobrecarga** | **Se mantienen:** fatiga 15, horas extra a una jornada de sueldo, sobrecarga 20 + cada 10 con 5 % de desgaste. |
| **Mercado y arbitraje** | **Precio dinámico diario** en lugar del tope de 10: +2 % por compra y −1 % por venta, por sistema y material, reinicio diario, factor 0,5×–2×. |
| **Botón de comprar 5** | **Se retira.** El Mercado solo compra 1 y vende 1; sin tope diario, la tarjeta y el cálculo de precio con presión se simplifican. |
| **Sumidero E5** | **Cosméticos:** libreas/placas para los cascos con ¢ + 5–15 materiales, sin stats ni ventajas. |
| **Materiales en cascos** | **Primer montaje con ¢ + materiales:** 10–20 uds. por casco (158 uds. en total, tabla en la sección 5); solo el primer montaje; el remontaje sigue solo en ¢; el Taller no descuenta materiales. |
| **Materiales en cosméticos** | **¢ + 5–15 materiales** por librea/placa, temáticos y sin stats; precio fijo sin descuento del Taller. |
| **Materiales en módulos generales** | **Niveles 3–5 con 4/8/16 uds.** por nivel (2+2, 4+4, 8+8 de dos materiales temáticos; 140 uds. en total); niveles 1–2 siguen solo en ¢. |
| **Arreglos de reglas** | **Paquete completo:** E3, capítulos en grupo proporcionales, tareas atrasadas desgastan una vez, texto de Instrucción. |
| **Stats de casco** | **Incluidos en este plan**, según [plan-cascos-stats.md](plan-cascos-stats.md), después de módulos y antes de la calibración final. |

**Pendiente de calibrar o detallar al implementar:** tabla final de materiales por casco; catálogo, precios y materiales de libreas/placas; coste de materiales de niveles 3–5 (y si la Antena se escala por `mcMult`); precio de compra de materiales y efecto de Comercio; pendiente del precio dinámico (+2 %/−1 %, tope 0,5×–2×) y margen de arbitraje con Comercio +25 % al vender; paybacks de módulos con los nuevos costes; precios de la nave insignia con datos reales; valores de `Blindaje`/`Maniobra` de `plan-cascos-stats.md` tras medir; contador diario de Pilotaje y de la cura de Mantenimiento (dónde se guarda y cómo se normaliza en partidas viejas).

## Archivos y pruebas previstos

| Cambio | Archivos principales | Pruebas |
|---|---|---|
| E3 Anticipo | `core/missions.js`, `core/chapters.js`, `core/travel.js`, `ui/actions.js` | `test/abilities.test.js`, `test/chapters.test.js`, `test/jump.test.js` |
| Capítulos proporcionales | `core/chapters.js` | `test/group-chapters.test.js` |
| Tareas atrasadas | `core/day.js` | `test/day.test.js` |
| Instrucción (texto) | `config.js` | test de roles/textos si existe |
| Hábitos libres | Sin cambio (decisión tomada). | — |
| Forster/Pilotaje | `features/focus.js`, contador diario en `store.js` (o donde encaje) | `test/economy.test.js`, `test/store.test.js` |
| Roles | `config.js`, `core/rewards.js`, `core/ship.js`, `ui/crew-view.js` (textos) | `test/crew.test.js`, `test/economy.test.js` |
| Módulos económicos | `config.js`, `core/ship.js`, `core/missions.js`, `ui/starport-view.js` / `ui/ship-view.js` (textos) | `test/economy.test.js`, `test/missions.test.js`, `test/heal.test.js`, `test/starport.test.js` |
| Taller (sin autodescuento y tope −40 %) | `config.js`, `core/shipyard.js`, `ui/starport-view.js`, `ui/ship-view.js` (textos) | `test/economy.test.js`, `test/starport.test.js`, `test/systems.test.js`, `test/allyrepair.test.js`, `test/flagship.test.js` |
| Materiales en niveles 3–5 de generales | `config.js`, `core/shipyard.js`, `ui/starport-view.js` | `test/economy.test.js`, `test/starport.test.js`, `test/systems.test.js` |
| Stats de casco | Según [plan-cascos-stats.md](plan-cascos-stats.md): `config.js`, `core/hulls.js`, `core/strikes.js`, `core/ship.js`, `ui/dock-view.js`, `ui/ship-view.js` | `test/hulls.test.js`, `test/hull-stats.test.js` (nuevo o en `test/threats.test.js`) |
| Materiales en cascos | `config.js`, `core/hulls.js`, `core/refit.js`, `core/shipyard.js`, `ui/dock-view.js`, `ui/actions.js`, `ui/ship-view.js` (textos) | `test/hulls.test.js`, `test/refit.test.js`, `test/starport.test.js` |
| Sumidero cosmético | `config.js`, `core/hulls.js`, `ui/hull-art.js`, `ui/dock-view.js`, `store.js` | tests de arte, compra con ¢ + materiales y descuento |
| Mercado dinámico y sin botón +5 | `config.js` (quitar `MARKET_BUY_DAY` y novedad de `UPDATES`), `core/shipyard.js`, `ui/starport-view.js`, `ui/actions.js`, `store.js` (`normMarket` con comprado y vendido) | `test/market.test.js`, `test/economy.test.js`, `test/starport.test.js`, `test/systems.test.js` |

Cada fase termina con `npm test` y un commit con su test. Si una decisión cambia números de la interfaz, actualizar también los textos de `MODS`, `ROLES`, `ABILITIES`, `HULLS` y la novedad correspondiente de `UPDATES`; no reescribir novedades antiguas.

## Fases

1. **Arreglos y consistencia.** E3, capítulos proporcionales, tareas atrasadas, texto de Instrucción. Sin cambios de números; se puede cerrar primero.
2. **Exploits y roles.** Tope de Pilotaje, Prospección, Comercio, Intendencia, Mantenimiento. Tests de economía y tripulación. (Hábitos libres: sin cambios.)
3. **Módulos y Taller.** Bodega, Motores, Antena, Enfermería; Taller sin autodescuento y tope −40 % (`YARD_CUT` 0,08); materiales en niveles 3–5 de generales (4/8/16 uds., mezcla temática). Textos y paybacks. Tests de misión, ofertas, curación, astillero y Taller.
4. **Cascos: stats y materiales.** Implementar [plan-cascos-stats.md](plan-cascos-stats.md): blindaje, maniobra, UI y bitácora; añadir materiales al primer montaje de cascos (10–20 uds., tabla de la sección 5; el remontaje sigue en ¢); medir reparaciones con Faro, Halcón y Bastión.
5. **Economía, mercado y sumidero.** Dividida en dos partes:
   - **5a. Mercado dinámico y de 1 en 1.** Precio dinámico diario (sin tope de 10; +2 % compra / −1 % venta; por sistema y material; reinicio diario, no al viajar; factor 0,5×–2×; venta mínima de 1 ¢; presión calculada antes de redondear). La presión diaria se guarda por sistema y material en `state.ship.market` (comprado y vendido del día). Se retira el botón de comprar 5 y los textos de «quedan/agotado»: solo se compra y vende de 1 en 1, actualizando la presión en el núcleo. Tests de mercado, economía, Starport, sistemas y store.
   - **5b. Sumidero cosmético y precios de la nave insignia.** Libreas/placas cosméticas para los cascos con ¢ + 5–15 materiales temáticos, sin stats ni ventajas; catálogo y materiales exactos al implementar. El Taller no descuenta cosméticos. Precios de la nave insignia solo si la medición lo pide. Tests de compra con ¢ + materiales y descuentos.
6. **Fatiga y sobrecarga.** Sin cambios; añadir pruebas que fijen 15/20/10.
7. **Calibración.** Medir una o dos semanas con partidas reales y ajustar: costes de materiales, paybacks, precio dinámico y margen de arbitraje, mercado de compra y peso de Taller.

## Cómo se comprueba después

- Ingresos por fuente en el libro de cuentas: tareas/hábitos, material, misiones, forster.
- Reparaciones como % de la paga de misión: mantener entre ~10 % y ~30 % (hoy 13 % con escudo, 19,5 % sin).
- Neto de cada rol a 10, 15 y 20 pts/día; comprobar que ninguno domina y que Mantenimiento/Navegación tienen un nicho.
- Payback de Bodega, Motores y Antena; que Antena 5 genere más ofertas útiles que Antena 1. Payback del Taller con −40 % y sin autodescuento; que no sea compra automática de inicio pero siga pagándose.
- Reparto de materiales entre ecos, nexos, ale y bio: ningún tipo debe ser cuello de botella ni obligar a una sola área.
- Mercado: el precio sube al comprar y baja al vender, por sistema y material, se reinicia al día siguiente y no al viajar; vender 10/20 materiales al día no debe reducir demasiado la venta diaria. Sin botón `+5`: comprar 1 y vender 1, con el precio actualizándose tras cada operación.
- Arbitraje con precio dinámico: comprobar que Madre → Canopo deja de ser rentable más allá de ~14 uds. (o el punto que fije la calibración), que no hay dinero infinito y que comprar para un casco o módulo sigue siendo posible aunque más caro.
- Con stats de casco: daño y reparación con Faro, Halcón y Bastión; las reparaciones deben quedar entre ~10 % y ~30 % de la paga.
- Días hasta comprar todos los módulos y cascos (con sus materiales), hasta terminar la nave insignia y hasta comprar los cosméticos; cuánto material se gasta frente a cuánto se vende.
- Prueba de exploit: 150 Progresos de Forster con Pilotaje Élite no deben pagar más de 15 Progresos al día; el hábito libre se deja como está y se documenta como decisión.

## Fuera de alcance

- Subir `HIT` o tocar el daño base de los impactos; los stats de casco se implementan según [plan-cascos-stats.md](plan-cascos-stats.md), sin subir `HIT`.
- Reintroducir tramos diarios, urgentes o la bonificación de rapidez.
- Cambiar los sueldos base, la fatiga a 15, la sobrecarga 20/10, los hábitos libres, o los módulos Observatorio/Salón/Camarotes (decisiones tomadas).
- Volver al tope fijo de 10 unidades/día o hacer persistente la presión de precio entre días: el mercado usa presión diaria con reinicio.
- Recuperar el botón de comprar 5: el Mercado solo compra y vende de 1 en 1.
- Tocar la nave insignia más allá de afinar precios con datos reales; los materiales en la nave insignia quedan fuera de este plan.
- Materiales en reparaciones o consumibles: solo entran los tres usos de la sección 5 (cascos, cosméticos y niveles 3–5 de generales).
- Cambiar `SELL_RATE` o el precio base de compra de materiales: no se tocan ahora; la presión diaria de precio es aparte y se mide tras añadir los usos.
- Nuevos sistemas, misiones o contenido de historia.

## Precedentes

- **GameGene, «One dominant strategy»** — https://gamegene.app/struggles/one-dominant-strategy — una opción que siempre gana apaga el resto; aquí era Prospección y el combo Forster + Pilotaje.
- **GameGene, «Choose what limits strong abilities»** — https://gamegene.app/joseki/choose-what-limits-strong-abilities — los límites (fatiga, sobrecarga, topes diarios) deben ser visibles y baratos de entender.
- **GameGene, «Grow meta progression in breadth, not power»** — https://gamegene.app/joseki/grow-meta-progression-in-breadth-not-power — para el sumidero E5: cosméticos antes que poder vertical.
- **GameGene, «Give each companion something no one else can do»** — https://gamegene.app/joseki/give-each-companion-a-unique-role — cada rol debería tener un motivo propio para estar a bordo, no solo un porcentaje distinto.
- **GameGene, «Don't stack weapons into strict upgrade tiers»** — https://gamegene.app/joseki/keep-every-weapon-worth-picking — los módulos no deben ser escalones obvios; Bodega/Motores y Antena/Puente son el caso claro.
- **GameGene, «Raise difficulty with new patterns and speed, not inflated numbers»** — https://gamegene.app/joseki/difficulty-by-new-patterns-not-numbers — no arreglar el equilibrio subiendo daño o castigo.
- **GameGene, «Solo run permits broken power»** — https://gamegene.app/joseki/solo-run-permits-broken-power — matiz: en un juego personal, dejar un combo roto para quien juega solo es una opción válida; por eso el hábito libre se deja como está y Forster + Pilotaje solo se limita con un tope diario.

GameGene no tiene registros de economía de moneda o materiales, sumideros de gasto, gamificación de hábitos ni precios de mejoras; los precedentes anteriores son de roles, dificultad y progresión, y se usan como criterio, no como receta.
