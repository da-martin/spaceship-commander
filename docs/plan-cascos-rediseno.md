# Rediseño de los cascos: los 11 elegidos

Los once cascos del catálogo estrenan dibujo. Son las once propuestas elegidas del taller de diciembre de 2026 (elecciones del 24 de diciembre; el Halcón cambió el 25 a su versión de siete motores). El cambio es **solo de arte**: las estadísticas, especialidades, desbloqueos, precios, textos y la lógica de la nave se quedan como están.

Este documento es el plan. **Hecho** (25 de diciembre de 2026): las seis fases, de la 0 a la 5.

La web de propuestas sigue viva mientras dure la sesión en `http://192.168.60.2:8765/` (portada con «Los 11 cascos elegidos» y página `tridente.html`). Los bocetos fuente están en el repo, en `docs/bocetos/rediseno/` (copiados de la carpeta temporal del taller, más `s9.mjs`, el Halcón de siete motores).

## Los once elegidos

La letra es la posición en la lista de propuestas del taller (`ALL[casco]`, A = 0). El origen es el archivo `sN.mjs` de `docs/bocetos/rediseno/` (`k.mjs` y `r.mjs` son las primitivas y el ensamblador) y el índice dentro del array de ese casco en el archivo.

| Casco | Propuesta | Origen | Rasgos del dibujo que hay que conservar |
|---|---|---|---|
| Faro | E · Lanzadera | `s3.mjs` · `faro[1]` | Fuselaje central redondeado con alas en delta, recorridas por una línea de luz cian y con las puntas pintadas en cian; aleta dorsal a popa; 4 tubos-cápsula en las alas (dos por costado); 3 motores. Sustituye al Faro de serie. |
| Halcón | F · Abanico | `s9.mjs` · `halcon[0]` | Silueta en picado con alas en flecha hacia atrás, dos aletas pequeñas delante, costuras y chapa cian en la punta de las alas; el borde de popa de las alas baja en diagonal hacia la cola; 4 bloques-cápsula en las alas; 7 motores en abanico (uno grande en el eje y tres por costado, cada vez más pequeños y adelantados). **Sustituye a la propuesta A · Picado**, elección anterior: mismo dibujo con cuatro motores. |
| Sombra | A · Navaja | `s1.mjs` · `sombra[0]` | Silueta ancha facetada en punta, costuras radiales, neón cian en el borde de popa de las puntas y 4 bloques-cápsula (dos por costado); 2 motores pequeños. |
| Halo | A · Corona | `s1.mjs` · `halo[0]` | Anillo grande con radios en aspa, espina central con puente, 4 esferas geodésicas como cápsulas, bloque trasero con núcleo y 3 motores. |
| Bastión | F · Tonel | `s5.mjs` · `bastion[0]` | Casco cilíndrico en tres tramos con planchas y juntas curvas, boca-túnel delantera con luz naranja al fondo, dos cuernos delanteros, cúpula de puente, franja de peligro a popa, placas hexagonales laterales y 3 motores. |
| Tridente | F · Neptuno abierto | `s8.mjs` · `tridente[0]` | Lanza central con puente, dos flotadores abiertos hacia fuera con neón en el canto interior, plataforma trasera ancha, 4 tubos-cápsula en los flotadores y 4 motores. **Sustituye a la propuesta D · Poseidón**, elección anterior. |
| Arca | F · Cuadriga | `s4.mjs` · `arca[0]` | Cuerpo central estrecho y cuatro módulos propulsores independientes (barril con luz + campana de tobera) que hacen también de cápsulas; 4 estelas en total (el boceto llevaba además un motor central, que se quitó a petición del usuario). |
| Mantis | R · Centinela ancha | `s7.mjs` · `mantis[3]` | Cabeza con mandíbulas-cuchilla, patas laterales con luz, faldón ancho de popa que tapa los cuerpos de los motores laterales y deja solo las toberas; 3 motores. |
| Dardo | A · Flecha | `s2.mjs` · `dardo[0]` | Cuerpo fino y puntiagudo, aletas delanteras y traseras (las traseras, con chapa cian), línea de neón en la quilla, 4 tubos-cápsula laterales (dos por costado) y 1 motor central. |
| Mula | E · Estibador | `s3.mjs` · `mula[1]` | Bloque-carguero delantero con nervios y chapa ámbar, defensas laterales con franja de peligro, 4 topes-luz laterales, bodega y 3 motores. |
| Yunque | J · Ascua | `s6.mjs` · `yunque[4]` | Silueta de yunque con hombros anchos, balizas delanteras, núcleo naranja bajo el puente y rajas incandescentes (hombros, cuerpo, costados y popa), 4 cápsulas laterales y 5 motores. |

## Alcance

**Se cambia:**

- `public/js/ui/hull-art.js`: `HULL_ART` y `HULL_THUMB` de los 11 cascos.
- La infraestructura mínima de arte que haga falta para portarlos con fidelidad: degradados comunes de los cascos (`ship-art.js`, `dock-art.js`) y `antAt`, el pie de la antena de cada casco (ver «Infraestructura de apoyo»).
- Tests de arte y documentación.

**No se cambia:**

- `public/js/config.js` (`HULLS`, `HULLS_ON`, estadísticas, especialidad, desbloqueo, precio), `core/hulls.js`, `core/voice.js`, textos, novedades, lógica de muelle/salto/alianza, servidor ni base de datos.
- La lista de cascos: son los mismos 11, con el mismo orden de `HULLS`.
- `public/js/ui/flagship-art.js`, `flagship-hulls.js` y `flagship-kit.js`: la nave insignia tiene su propio dibujo; solo cambia la miniatura de las escoltas porque reutiliza `HULL_THUMB`.
- No hace falta migración ni `build:css` (no se prevén clases Tailwind nuevas). Al fusionar a `main`, la integración de GitHub despliega sola.

**Material de partida:** los bocetos `k.mjs`, `r.mjs` y `s1`–`s9.mjs` ya están en `docs/bocetos/rediseno/` (unas 570 líneas, 110 KB). Son la única fuente de la geometría; la web HTML no se ha traído (pesa varios MB).

## Cómo es el arte de los cascos hoy

Todo está en `public/js/ui/hull-art.js` y lo consumen tres sitios:

- **`shipArt()`** (`ui/ship-art.js`): la nave del panel y del salto. Monta las piezas de cada casco en este orden: `under` opcional → motores (o después del casco si `top`) → `hull` → `bridge` → `comms(lv)` → `quarters(n)` → `cargo(lv)` → 4 `pods(lv)`. Cada grupo de módulo lleva la opacidad de su estado (`op`), las estelas salen de `exh(lv, big)` y la escala es 0.65 (0.325 en el salto). `wrap: [x, y, escala]` encuadra los cascos anchos.
- **`refitArt()`** (`ui/dock-art.js`): la escena del muelle orbital. Usa `outline` como contorno fantasma al cancelar, `podAt` para separar las 4 cápsulas y los brazos del anillo, `under`/`top`/`engines`/`hull`/`bridge`/`quarters`/`cargo` y `comms` para la antena. La línea discontinua de la antena arranca en `(150, 118)` (`ANT_Y`), que hoy es el pie del mástil de todos los cascos; `mast()` también lleva ese 118 fijo. Los drones sueldan siempre en los mismos dos puntos del dibujo (`WELD_R`), que sin `wrap` caen en y ≈ 101 (proa) e y ≈ 224 (popa) del casco: ahí tiene que haber chapa.
- **`HULL_THUMB`** (`ui/dock-view.js`, `ui/flagship-art.js`): la silueta de 64 px para las tarjetas y la comparación del Muelle, las miniaturas de cambio y las escoltas de la insignia. Usa los tokens `"F"` (relleno), `"S"` (borde), `"L"` (líneas) y `"G"` (cristal), que `hullThumb()` (y `ship()`, en las escoltas) sustituye por colores. Se dibuja sin `<defs>`: no puede usar degradados.

Cada casco de `HULL_ART` tiene estas piezas (`test/hull-art.test.js` comprueba que no falte ninguna de las obligatorias):

- Fijas, obligatorias: `outline`, `podAt`, `hull`, `engines`, `bridge`; opcionales `under`, `top`, `wrap` (y `antAt`, nuevo en este plan).
- Con nivel, obligatorias: `comms(lv)`, `quarters(n)`, `cargo(lv)`, `pods(lv[4])`, `exh(lv, big)`.

## De boceto a piezas del juego

Los dibujos del taller son ilustraciones completas y estáticas: traen su propio fondo, sus plumas de llama, todos los módulos fijos y texturas procedurales. El juego necesita piezas separadas para que cada módulo crezca con su nivel, se atenúe con su estado y se despiece en el muelle. Al portar cada casco:

1. **Coordenadas y encuadre.** El taller dibuja con el eje en `x = 0` y el juego con el centro en `x = 150`: se suma 150 a las x y se conservan las y (0–300). Se descartan la nebulosa, las estrellas y las plumas de llama. Si el casco queda más ancho o pesado que los actuales, se ajusta `wrap` y se revisa el muelle (los brazos usan el mismo `wrap` que el dibujo).
2. **Silueta `outline`.** Debe ser solo `M`, `L`, `H`, `V`, `Z`, `A`, `a`, `z`, números, puntos, comas y signos menos (lo exige el test), así que las curvas se aproximan con tramos o arcos. Incluye todo lo que forma la silueta exterior, también las piezas que no están en `hull` (anillo del Halo, módulos del Arca). Se usa al cancelar un cambio en el muelle.
3. **`under` y `top`.** En los once bocetos los motores se dibujan lo primero (`@E`), debajo de todo lo demás. Por eso ningún casco nuevo lleva `top`: hay que quitárselo al Halcón y a la Sombra, que hoy lo tienen, o las campanas quedarían a la vista encima de las alas. `under` solo sirve para piezas que no tocan los motores (anillo y radios del Halo, mandíbulas de la Mantis, brazos del Arca). Lo que tapa el arranque de una tobera va en `hull`: los flotadores del Tridente, las alas del Halcón y del Faro, el faldón de la Mantis.
4. **Módulos que crecen.**
   - `comms(lv)`: mástil con el pie en el `antAt` del casco y plato que se ensancha con el nivel, como `ellDish`. Ocho de los once bocetos no tienen el pie en y = 118 (tabla en «Infraestructura de apoyo»).
   - `quarters(n)`: un ojo de buey por litera. El test cuenta elementos `circle`/`rect`/`path` de la pieza menos 1 y exige que sean exactamente `n` para `n = 2…7`: el marco puede ser **un** elemento y cada ventana uno; los remaches, rejillas o rayas decorativas de esa zona van en `hull`, no dentro de `quarters()`.
   - `cargo(lv)`: la bodega se alarga con el nivel (`0` y `5` tienen que ser distintos); los detalles fijos van en `hull`.
   - `pods(lv[4])`: exactamente 4 piezas, una por cápsula, con una luz que crece con el nivel de cada sistema. `podAt` lleva 4 centros `[x, y]` en el orden de `PODS`, que alterna las bandas: `spirit` (arriba a babor, x < 150), `social` (arriba a estribor, x > 150), `craft` (abajo a babor) y `health` (abajo a estribor). Las cápsulas se dibujan encima de todo: donde el boceto las mete debajo del cuerpo (las patas de la Mantis y los costados del Ascua) hay que recortar la parte tapada.
   - `exh(lv, big)` y `engines`: al cierre, a petición del usuario, los sustituyó `jets`, una lista con cada tobera del boceto: [x, y de la boca, ancho, largo de la campana, largo de la llama]. Con ella, `bells(jets, on)` pinta las campanas, con la boca blanca si los motores están encendidos y oscura si no, y `flames(jets, lv, big)`, las llamas en punta del taller (`eng.glow`), que se alargan del 75 % al 125 % con el nivel de Motores y más en el salto.
5. **Las piezas con volumen, en `ui/hull-kit.js`.** Como la nave insignia con `flagship-kit.js`, los cascos tienen su taller dentro del juego: `slab` (bloque con bisel, techo y planchas), `glass`, `tube`, `bells`, `antenna`, `hold`, `cabins`, `seam`, `lit`, `neon` y `paint` y, desde la fase 2, `block`, `ball`, `ring`, `beam` y `core`, y desde la 3, `drum`, `tunnel`, `dome`, `stud`, `hazard` y `hot`, y desde la 4, `barrel`; y las cuentas `sym`, `side`, `cbox` y `curve`, que pasan de las medidas del boceto (x desde el eje) a las del dibujo. La idea inicial era no traer el `slab()` ni los techos `T0`–`T3`, pero sin ellos el resultado quedaba lejos del dibujo elegido. Lo que no se trae: los `clipPath` (las planchas se recortan con cuentas, así las piezas no llevan ids), las llamas ni el fondo de `r.mjs`. Las piezas que falten se añaden en la fase del casco que las estrena.
6. **Estados.** `shipArt()` ya envuelve puente, antena, camarotes, bodega, motores y cápsulas en grupos con su opacidad; no hay que meter opacidades en las piezas. El casco y `under` van siempre encendidos.
7. **Miniatura.** Cada casco actualiza su `HULL_THUMB` con la silueta nueva, simplificada para leerse a 64 px (y a 56/96 px en el Muelle). Debe llevar al menos un `"F"`, usar solo los tokens `F/S/L/G` (sin `url(#…)`), cerrar bien los `<g>` y dibujar algo reconocible de cada diseño.

## Reparto por casco

Propuesta de dónde va cada cosa. La geometría exacta se toma del `sN.mjs` indicado.

| Casco | `under` / estructura | `pods` (4 cápsulas) | Toberas y estelas | Notas |
|---|---|---|---|---|
| Faro · Lanzadera | Sin `under`; las alas en delta y la aleta dorsal van en `hull` | 4 tubos en las alas (dos por costado, ~±48/196 y ±68/214) | 3 (central y dos laterales) | Sustituye la silueta actual del Faro; los textos no cambian. |
| Halcón · Abanico | Sin `under` y sin `top` (el actual lo lleva); alas y chapa cian en `hull` | 4 bloques en las alas (~±35/160 y ±56/193) | 7 (central 0/280, y por costado ±26/270, ±51/260 y ±75/250) | El Halcón actual también tiene 7 estelas en `exh`, pero en otras posiciones: recolocarlas. Que se distingan las siete en `HULL_THUMB`. Mantener el `wrap` (~[21, 21, 0.86]) o ajustarlo a las alas nuevas. |
| Sombra · Navaja | Sin `under` y sin `top` (el actual lo lleva); neón y costuras en `hull` | 4 bloques (~±64/153 y ±91/175) | 2 | `quarters` con marco en path y ventanas en rect/circle (1 + n elementos). Con el `wrap` actual ([21, 21, 0.86]) la soldadura de popa cae justo en la punta (y = 236): resuelto con [21, 33, 0.86]. |
| Halo · Corona | `under`: anillo (centro 150/134, radio exterior 92, ancho 22) y radios en aspa; el núcleo trasero va en `hull` | 4 esferas geodésicas (~±58/77 y ±58/191) | 3 | `hull` con espina, bloque trasero y puente; revisar encuadre del anillo (r = 92). |
| Bastión · Tonel | Sin `under` (el actual lo lleva); cuernos, barril, juntas y boca-túnel en `hull`; puente = cúpula | 4 placas hexagonales (~±46/118 y ±46/176) | 3 | Usa los degradados `drumH`, `glass` y, en la boca, `hotG` y `hotL`; sin `wrap` (el antiguo llevaba [15, 0, 0.9]). |
| Tridente · Neptuno abierto | Todo en `hull`, en este orden: los dos flotadores abiertos con neón, la plataforma trasera y la lanza central. Sin `under` (el actual lo lleva): los flotadores tapan el arranque de sus toberas | 4 tubos en los flotadores (~±72/116 y ±72/196) | 4 (dos centrales y dos en los flotadores) | Mantener los flotadores abiertos hacia fuera; no volver a la propuesta D · Poseidón. |
| Arca · Cuadriga | `under`/`hull`: brazos que sujetan los módulos en `under` y cuerpo central estrecho en `hull` | 4 barriles propulsores con luz (arriba ±112/~90 y abajo ±76/~195) | 4 (una campana por módulo; sin el motor central del boceto) | Decisión: el barril es cápsula (se desprende en el muelle) y la campana queda en `engines`; `podAt` en los 4 barriles. En el boceto los brazos no llegan a las campanas: sin el barril quedarían flotando, así que lleva un soporte fijo del brazo a la campana, sin borde cian (el barril lo tapa cuando está puesto). `wrap` [21, 21, 0.86]: sin él, los barriles de arriba, ya separados, chocan con el anillo del muelle. |
| Mantis · Centinela ancha | `under`: mandíbulas-cuchilla; `hull`: faldón ancho de popa, tórax y cabeza | 4 patas laterales con luz (~±57/142 y ±48/194) | 3 (central y dos laterales largas) | El faldón tapa los cuerpos de los motores laterales y deja ver las toberas. `wrap` [15, 10, 0.9]: el de antes ([14, 10, 0.9]) la dejaba un punto descentrada. |
| Dardo · Flecha | Sin `under`; aletas, quilla y neón en `hull` | 4 tubos laterales (~±25/146 y ±25/200) | 1 (central) | Caso sencillo: sirve para validar el método de portado. |
| Mula · Estibador | Sin `under`; bloque-carguero delantero, defensas con peligro y cuerpo en `hull` | 4 topes-luz laterales (~±63/92 y ±64/196) | 3 | El plato está en y = 170, detrás del puente: `antAt` ~[150, 184]. Las luces son topes redondos (`stud`), para que se vean al separarse en el muelle. `wrap` [12, 12, 0.92]. |
| Yunque · Ascua | `under` o `hull`: balizas delanteras; rajas naranjas y núcleo en `hull` | 4 cápsulas laterales (cada costado, partido en dos por las rajas; luces ~±71/150 y ±71/208) | 5 (central, dos medios y dos exteriores) | Usa los degradados cálidos (`hotG`, `hotL`); `wrap` como el Yunque de antes ([4, 0, 0.973]). Las cápsulas son chapas encima del costado, que queda fijo con sus rajas. |

## Infraestructura de apoyo (fase 0)

- **Degradados comunes.** Hoy `ship-art.js` y `dock-art.js` repiten `hullG` y `podG` en sus `<defs>`; `exhG` solo está en `ship-art.js`, porque en el muelle no hay estelas. El núcleo de la Corona usa `exhG` dentro del casco, así que sin unos `<defs>` comunes faltaría en el muelle. Los bocetos usan además `glass`, `ball`, `lens`, `cylH`, `drumH`, `hotG` y `hotL` (definidos en `k.mjs`). Propuesta: extraer un `HULL_DEFS` (hecho, en `ui/hull-kit.js`, con el prefijo `hk` en los ids nuevos) con los degradados de los cascos (los tres actuales más esos siete) y que `shipArt` y `refitArt` lo incluyan junto a su `skyG`. `shipArtFor` ya renombra todos los `id` y `url(#…)` con su sufijo, y `test/ship-art.test.js` comprueba que no queden referencias sin resolver ni ids repetidos, pero solo en `shipArt()`: `refitArt()` no tiene hoy ningún test de dibujo. No se traen los `clipPath` del taller.
- **`antAt`.** `HULL_ART` admite `antAt: [x, y]`, el pie del mástil (por defecto `[150, 118]`). `dock-art.js` lo usa para la línea discontinua. No es solo cosa del Estibador: en el Faro, el Halo y el Arca el 118 cae sobre la bodega, y en el Yunque, sobre el núcleo. Pie del mástil en cada boceto (y del plato + 1,5 × su radio):

  | Pie (y) | Cascos |
  |---|---|
  | ~87–91 | Arca 87, Faro 88, Halo 90, Yunque 91 |
  | ~111 | Mantis, Dardo |
  | ~118–122 (vale el valor por defecto) | Bastión 119, Halcón 120, Tridente 122 |
  | ~137 | Sombra |
  | ~184 | Mula |

- **Banco de pruebas visual.** Página temporal en el taller que llame a `shipArt()` y `refitArt()` para cada casco en `home`/`away`/`orbit`/`jump`, niveles 0 y 5, 2 y 7 literas, y `hullThumb()` a 64 y 96 px; capturas con `shot.sh` (también del taller) y revisión del usuario por lotes.
- **Tests nuevos** (en `test/hull-art.test.js` y/o `test/ship-art.test.js`; ver «Pruebas»).

## Fases

Cada fase deja el juego funcionando y con `npm test` en verde. El orden va de lo más sencillo a lo más singular; el usuario revisa las capturas de cada lote antes de pasar al siguiente.

- **Fase 0 — Base y red de seguridad.**
  - Hecho: `k.mjs`, `r.mjs` y `s1`–`s8.mjs` del taller, copiados en `docs/bocetos/rediseno/`, y `s9.mjs` (Halcón de siete motores), añadido allí.
  - Hecho: `HULL_DEFS` común en `hull-kit.js` + uso en `ship-art.js` y `dock-art.js`.
  - Hecho: `antAt` en `HULL_ART` y `dock-art.js`. Los cascos nuevos dibujan su antena con `antenna(antAt, …)`; `mast()` se queda para los antiguos y desaparece con el último.
  - Hecho: tests nuevos: `refitArt()` para cada casco (ida y vuelta), respuesta individual de las 4 cápsulas a su nivel, escenas con niveles extremos. Banco de pruebas visual: `docs/bocetos/rediseno/banco.mjs`.
- **Fase 1 — Arranque (hecha):** Faro (Lanzadera) y Dardo (Flecha). El Faro es la nave por defecto y la más vista; el Dardo es el dibujo más sencillo. Revisar con el usuario antes de seguir.
- **Fase 2 — Clásicos (hecha):** Halcón (Abanico), Sombra (Navaja) y Halo (Corona). El Halo estrena esferas (cápsulas) y un anillo mayor en `under`.
- **Fase 3 — Industriales (hecha):** Bastión (Tonel), Mula (Estibador) y Yunque (Ascua). Añaden el cilindro, las placas hexagonales y las luces naranjas (la boca del Tonel y el Ascua).
- **Fase 4 — Estructuras singulares (hecha):** Tridente (Neptuno abierto), Arca (Cuadriga) y Mantis (Centinela ancha). Son los que más tuercen el reparto de cápsulas, motores y `outline`.
- **Fase 5 — Cierre (hecha).** `top` y el arreglo de `ship()` ya no existen: los dibujos salen idénticos sin ellos.
  - Repaso final de `HULL_THUMB` de los 11 (siluetas distinguibles a 64 px y 96 px).
  - Repaso de encuadres (`wrap`) en panel, salto, muelle (ida y vuelta) y escoltas de la insignia.
  - Documentación: actualizar `docs/plan-naves.md` (el Faro ya no «se dibuja exactamente igual que antes»; donde dice «siete cascos» pasan a ser once; la lista de estelas por casco; lo que va debajo de los motores; y las fichas que describen el dibujo, como el «caparazón hexagonal» del Bastión; los «siete motores» del Halcón siguen valiendo, también en `docs/plan-cascos-stats.md`) y marcar este plan como hecho.
  - Si ya ningún casco usa `top`, quitarlo de `ship-art.js` y `dock-art.js`. (Los helpers antiguos de `hull-art.js` ya se quitaron con la fase 4.) Lo mismo con el arreglo de `ship()` en `flagship-art.js` para miniaturas con un `</g>` de más, que ya no hace falta.
  - `npm test` completo y revisión visual final antes de fusionar a `main`.

## Pruebas

Las que ya existen en `test/hull-art.test.js`, `test/ship-art.test.js` y `test/flagship-art.test.js` siguen valiendo sin cambios de contrato y deben pasar todas:

- `HULL_ART` y `HULL_THUMB` tienen las mismas claves que `HULLS`.
- Cada casco tiene todas las piezas; `outline` cumple el alfabeto de paths; `podAt` tiene 4 puntos, alternando babor y estribor.
- Con niveles 0–5: sin `NaN`/`undefined`, `<g>` cerrados, 4 cápsulas, todas las estelas numéricas.
- `quarters(n)` tiene exactamente `n` literas para `n = 2…7`; `cargo(0) ≠ cargo(5)`, `comms(0) ≠ comms(5)`, las cápsulas cambian con el nivel.
- `shipArt()` en las cuatro escenas: SVG bien formado, ids únicos y todos los `url(#…)` resueltos. `HULL_THUMB` con `"F"` y sin `NaN`/`undefined`.

Añadir:

- En `test/hull-art.test.js` (o un test nuevo de arte):
  - cada una de las 4 cápsulas cambia al subir solo su nivel (ninguna cápsula ignorada);
  - `refitArt()` para cada casco, cambiando (`back: false`, p = 0.4) y cancelando (`back: true`, p = 0.4), con progreso 0 y 1: SVG bien formado, sin `NaN`/`undefined`, ids únicos, todos los `url(#…)` resueltos y sin `<g>` abiertos;
  - `HULL_THUMB` con los `<g>` bien cerrados y sin `url(#…)`;
  - si se añade `HULL_DEFS`, comprobar que los degradados que usa cada pieza existen en todos los SVG donde se dibujan.
- Mantener en el test de `ship-art.test.js` la comprobación de ids únicos/resueltos: es la red que detecta un degradado nuevo olvidado.
- Comprobación manual en la app y en el banco visual: niveles 0 y 5, 2 y 7 literas, escenas Sistema/Órbita/Misión/Salto, Muelle (tarjetas, comparación, cambio y cancelación), Alianza y escolta de la insignia; revisar también a tamaño móvil.

## Decisiones abiertas

1. **Reparto de piezas en los cascos complejos.** Cuadriga (barril como cápsula y campana en `engines`), Ascua (dos tramos laterales como 4 cápsulas) y Estibador (4 topes-luz frente a las defensas fijas). Se propone lo indicado en la tabla; se confirma con el usuario al revisar cada lote.
2. **Antenas (decidido: `antAt`, respetando los dibujos).** Ocho de los once bocetos llevan el mástil fuera de y = 118. Recomendación: `antAt` y respetar los dibujos. La alternativa, recolocar los ocho platos en y ≈ 100, evita tocar `dock-art.js`, pero obliga a mover también bodegas, puentes y el núcleo del Ascua.
3. **Degradados nuevos (decidido: los materiales del taller).** Recomendación: `HULL_DEFS` con los siete materiales del taller; alternativa más simple: pintar cristal, cilindros y esferas con colores planos de la paleta actual, con menos fidelidad a los bocetos.
4. **Encuadre (`wrap`).** Los cascos nuevos más anchos son Navaja (±138), Cuadriga (±131), Abanico (±130) y Ascua (±126); los demás no pasan de ±96. El que más cambia es el Arca: hoy mide ±74 y no lleva `wrap`, y es el único que choca con el anillo del muelle. El resto son ajustes finos; se fija en la revisión visual de cada fase.
5. **Faro de serie.** Todos los jugadores verán el Faro nuevo al desplegar (no hay interruptor por casco). No cambia datos ni textos; al cierre, el usuario pidió avisarlo: es la novedad `hulls-redesign-2026-12` (`UPDATES`, en `config.js`), que anuncia también las naves insignia.

## Fuera de alcance

- Estadísticas, especialidades, desbloqueos, precios, frases y nombres de los cascos.
- Añadir o quitar cascos del catálogo, o encender/apagar `HULLS_ON`.
- Nuevos dibujos para la nave insignia (`FLAGSHIP_HULLS`); solo se actualizan las miniaturas de escolta que usan `HULL_THUMB`.
- Animaciones nuevas en el muelle o en el salto; se mantienen las clases y CSS actuales.
- Servidor, base de datos y textos de la interfaz (salvo la novedad que anuncia el rediseño).
