# La Base del Sistema Madre

> Sale de la idea 1 de `docs/ideas-gamificacion.md` y cubre el hueco E5 de `docs/pendientes.md`: a partir de unos tres meses no hay en qué gastar. La Base es un sumidero largo de ¢ que, a cambio, da contenido al Sistema Madre y un motivo para volver a casa.

Una estación propia en órbita, junto al Sistema Madre. Se construye con ¢, sala a sala, y se ve crecer. No produce ¢, no pide nada cada día y no sustituye al Muelle: es un sitio que se amplía y que enseña lo que ya has hecho.

> **Pendiente (13/12/2026):** revisar este plan con la nueva pestaña **Starport** (`docs/plan-starport.md`). El panel del Sistema Madre con Astillero, Mercado, Misiones, Tripulantes y Muelle ya no existe: el astillero (con los cascos), el mercado y los tripulantes están en Starport. Lo que aquí se dice de la «pestaña Base» y de la barra de seis pestañas está escrito para el panel de antes.

> **Decisión pendiente (12/12/2026):** de quién es la Base. Este plan la describe como **personal**, pero queda por decidir si debe ser de la alianza o una mezcla de las dos. No se implementa hasta cerrarlo: la propiedad cambia el estado, los efectos y la parte del servidor.

## Qué es y qué no es

**Es:**

- Tres salas independientes, cada una con tres niveles. Se pueden construir en cualquier orden.
- Una pestaña nueva, **Base**, solo en el Sistema Madre.
- Un dibujo de la estación que cambia con cada nivel y con cada adorno.
- Cuatro estilos de núcleo, gratis y reversibles, para que la estación se parezca a quien la construye.
- Un gasto de ¢ a largo plazo: 19 800 ¢ las tres salas completas.

**No es:**

- Otro multiplicador de ¢. La Base no da ingresos, ni bonificaciones de paga, ni descuentos de precio.
- Una tarea diaria. No hay producción que recoger, ni temporizadores, ni rachas, ni nada que caduque.
- Un sustituto del Muelle. Cambiar de casco sigue siendo cosa del Muelle; la Base solo abarata su tiempo de espera.
- Una decisión que bloquee otra. Las tres salas son independientes y ninguna elige por ti.
- Una decisión permanente. El estilo del núcleo se cambia gratis y al momento, tantas veces como quieras.
- Contenido obligatorio. Quien no construya nada sigue jugando exactamente igual.

Las reglas de `docs/ideas-gamificacion.md` se cumplen todas:

- **Los materiales son opcionales.** Las salas se pagan solo con ¢. Los materiales solo hacen falta para los adornos, que no dan ninguna ventaja. Sin un solo material se pueden tener todas las salas.
- **Nada obliga a jugar más cada día.** No hay nada que se acumule ni que se pierda por no entrar.
- **Nada se bloquea esperando una decisión.** Cada compra es individual y se confirma en el momento. No hay votaciones ni obras que esperen.
- **No se comparten tareas ni hábitos, y no hay clasificaciones de esfuerzo.**

## Las tres salas

| Sala | Nv. 1 | Nv. 2 | Nv. 3 | Total |
|---|---:|---:|---:|---:|
| **Academia** | 900 ¢ | 2 200 ¢ | 4 400 ¢ | 7 500 ¢ |
| **Hangar** | 1 100 ¢ | 2 600 ¢ | 5 200 ¢ | 8 900 ¢ |
| **Sala de trofeos** | 400 ¢ | 1 000 ¢ | 2 000 ¢ | 3 400 ¢ |
| **Total** | **2 400 ¢** | **5 800 ¢** | **11 600 ¢** | **19 800 ¢** |

Las salas se pagan **solo con ¢**, se construyen al instante y no tienen tiempo de obra. No hay contrato, ni cuenta atrás, ni nada que impida aceptar una misión mientras se construyen.

### Academia

Forma a la tripulación.

- **Efecto:** al completar una misión, cada tripulante con contrato recibe XP extra: **+1 / +2 / +3 XP** según el nivel de la Academia.
- **Cuándo cuenta:** solo al cobrar una misión completa (`frac >= 1`). No cuenta en los capítulos de historia, ni en los saltos, ni en el muelle orbital, ni al abandonar, ni al expirar con la parte hecha.
- **A quién:** a cada tripulante que tenga contrato en ese momento. Quien esté sin contrato o con el sueldo pendiente no recibe nada, igual que con la XP normal.
- **Cuánto:** es una cantidad fija por misión, no por día ni por hora. Una misión corta da lo mismo que una larga; el límite es el tiempo que se tarda en hacerlas.
- **Por qué no da ¢:** la XP acelera ascensos, y ascender cuesta ¢. Es una ventaja de progresión, no de economía.
- Si no hay tripulación, la Academia no hace nada. No es un problema: se puede construir más adelante, cuando haya gente a bordo.

### Hangar

Ahorra tiempo en el muelle orbital.

- **Efecto:** **−20 % / −30 % / −40 %** del tiempo que la nave pasa en el muelle al cambiar de casco.
- **Qué tiempo:** el primer montaje (1 día), los remontajes (12 h) y la vuelta al casco anterior al cancelar. No cambia el precio: el casco sigue costando lo mismo y el Taller sigue siendo el único que abarata ¢.
- **Cómo se redondea:** a la hora más cercana, con un mínimo de 1 h.

  | Cambio | Sin Hangar | Nv. 1 | Nv. 2 | Nv. 3 |
  |---|---:|---:|---:|---:|
  | Primer montaje | 24 h | 19 h | 17 h | 14 h |
  | Casco ya llevado | 12 h | 10 h | 8 h | 7 h |
  | Vuelta máxima al cancelar | 4 h | 3 h | 3 h | 2 h |
  | Vuelta mínima | 1 h | 1 h | 1 h | 1 h |

- **Dónde se aplica:** en `hullQuote()` (`core/hulls.js`) y en `backHours()` (`core/refit.js`), para que la cuenta sea la misma en la tarjeta, en la hoja de montar, en el panel del muelle y en la hoja de cancelar.
- **Lo que no toca:** el precio del casco, el tiempo de las misiones, los saltos, la reparación ni la construcción de la propia Base.

### Sala de trofeos

Solo exhibición. No da ¢, ni XP, ni ventajas.

- **Flota:** los cascos que ya tienes, en color, con el que llevas marcado «EN USO».
- **Carrera:** el rango del comandante, las misiones completadas y los sistemas cuya historia has acabado.
- **Medallas:** las de la Holocubierta (`state.rpg.medals`), con su cuenta («4 de 12»). Las que faltan se ven en silueta.
- **Los tres contenidos están siempre**, desde el nivel 1. El nivel no esconde trofeos: cambia el mueble y la iluminación (una vitrina, una pared, una galería con la nave holográfica al nivel 3).
- **Lo que no hace:** no cambia nada fuera de la pestaña. Es una sala para mirar.

## Los adornos

Cuatro cosméticos, uno por material. **20 materiales + 1 500 ¢ cada uno.** No dan ninguna ventaja y no cambian ninguna regla.

| Adorno | Sala | Material | Qué se ve |
|---|---|---|---|
| **Biblioteca** | Academia | 20 ∿ Ecos | Estantería iluminada con libros de colores dentro de la cúpula |
| **Drones de mantenimiento** | Hangar | 20 ⎔ Aleaciones | Tres drones pequeños orbitando la bahía, con una luz que parpadea |
| **Jardín hidropónico** | Sala de trofeos | 20 ❀ Biomasa | Cúpula verde translúcida sobre la galería, con brotes |
| **Baliza de la alianza** | Núcleo | 20 ⋈ Nexos | Mástil con una luz que late, visible desde lejos |

- **Cuándo se pueden comprar:** cuando la sala correspondiente está en nivel 1. La baliza solo pide que la Base tenga alguna sala en nivel 1, porque va en el núcleo.
- **Cómo se compran:** dos toques. «Añadir» abre una hoja con el coste, el saldo y el aviso de que solo decora; la hoja confirma con «Añadir · 1 500 ¢ + 20 ∿».
- **Qué pasa si faltan materiales:** el botón se sustituye por «Faltan 12 ∿» y no se puede comprar. No hay una alternativa solo con ¢: el adorno es opcional y los materiales son su única puerta.
- **Para siempre:** no se pueden quitar, vender ni reembolsar. Se quedan puestos y se ven en el dibujo y en la tarjeta con una línea de sabor.
- **No hay inventario ni pantalla nueva:** solo el dibujo, una línea de texto y un booleano en la partida.

## La pestaña Base

Una pestaña más del panel del Sistema Madre, junto a Astillero, Mercado, Misiones, Tripulantes y Muelle. **Solo sale en el Sistema Madre**, y solo con `BASE_ON` encendido. Fuera del Sistema Madre no hay Base: la estación se queda en casa.

Con seis pestañas, en el móvil la barra pasa a tres columnas y dos filas. En escritorio siguen en una fila.

### Qué hay, de arriba abajo

1. **Cabecera:** «La Base» y el nivel total («Nv. total 4/9»), con los ¢ disponibles.
2. **El dibujo grande de la estación**, con las tres alas, el núcleo y los adornos que tengas. Con todo a nivel 0 se ve el proyecto en trazos discontinuos, para que la pestaña tenga contenido desde el primer día.
3. **Texto de entrada:** «Una estación propia en órbita. Se construye con créditos, sala a sala. No produce ¢: forma a la tripulación, ahorra tiempo en el muelle y guarda lo que has conseguido.»
4. **El estilo del núcleo**, en cuatro miniaturas debajo del dibujo (ver abajo).
5. **Las tres salas**, en tarjetas (una columna en el móvil, tres en escritorio):
   - nombre y dibujo pequeño de la sala;
   - nivel con tres pips (0–3);
   - qué hace ahora y qué hará al siguiente nivel;
   - precio del siguiente nivel y saldo después;
   - botón **Construir** o **Mejorar**, o «Al máximo» cuando ya está al 3.
6. **Los adornos**, en cuatro filas o tarjetas:
   - nombre, sala, material y coste;
   - «Añadir» o «Instalado»;
   - si falta algo: «Requiere la Academia Nv. 1», «Faltan 12 ∿» o «Faltan 300 ¢».
7. **Pie:** «Las salas se pagan solo con ¢. Los adornos, con materiales y ¢. Nada de la Base da ¢ ni bloquea el resto del juego.»

No hay botón de «recoger», ni contador de días, ni ninguna acción que haya que repetir.

### Estilo del núcleo

Debajo del dibujo, una fila con los cuatro estilos: **Círculo**, **Hexágono**, **Trébol** y **Tambor**. Cada uno con una miniatura del núcleo solo, sin las alas, para que se distingan bien.

- El elegido lleva un anillo cian y la marca «ELEGIDO»; los demás, borde gris.
- Al tocar otro, el dibujo grande cambia al momento. No hay hoja de confirmación, ni coste, ni espera.
- Se puede cambiar tantas veces como se quiera, también con la Base a nivel 0.
- No deja entrada en la bitácora: es cosmético y se cambia a menudo.
- Se guarda en `state.base.core` y viaja con la partida.
- En el móvil, las cuatro miniaturas van en dos filas de dos.

Elegir uno no bloquea nada ni da ninguna ventaja. El dibujo de la estación es el mismo; solo cambia la pieza central.

### Comprar una sala

Al pulsar **Construir** o **Mejorar** sale una hoja de confirmación, como la ficha de un módulo:

- «Academia · nivel 1 → 2».
- Lo que hace ahora y lo que hará después.
- Coste, saldo después.
- «La sala se construye al momento. No hay obras ni tiempo de espera.»
- Botones **Construir · 2 200 ¢** y **Ahora no**.

Al confirmar: se descuentan los ¢, se anota el gasto en el libro de cuentas como `base`, sube el nivel, se repinta el dibujo y llega una entrada a la bitácora. La primera sala construida deja además un informe grande; las mejoras, entradas normales.

### Comprar un adorno

Misma hoja, en tono más suave:

- «Biblioteca», con el dibujo de la estación y la cúpula iluminada.
- «20 ∿ Ecos + 1 500 ¢».
- «Solo decora: no cambia ninguna regla, no da ¢ y no hace falta para nada.»
- Botones **Añadir · 1 500 ¢ + 20 ∿** y **Ahora no**.

Al confirmar: se descuentan el material y los ¢, se marca el booleano, se repinta el dibujo y llega una entrada con una línea de sabor. No se puede deshacer.

### Cuándo no se puede comprar

- **Sala al máximo:** no hay botón, solo la etiqueta «Al máximo».
- **Sin ¢:** «Faltan 580 ¢» en lugar del botón.
- **Adorno con la sala a 0:** «Requiere la Academia Nv. 1».
- **Adorno sin material:** «Faltan 12 ∿».
- **Adorno ya puesto:** «Instalado», sin botón.

Ninguno de estos avisos bloquea otra cosa: se puede seguir jugando, construyendo otras salas o comprando otros adornos.

## El dibujo

La estación es un **núcleo con tres alas** separadas unos 120°:

- **Academia**, arriba a la izquierda: cúpula con ventanas cálidas, laboratorio al lado y panel solar. Al nivel 3 gana una segunda cúpula y una antena.
- **Hangar**, abajo: la sala más grande. Plataforma con la «H», luces de aterrizaje, torre de control, lanzadera dentro al nivel 2, grúa y depósitos al nivel 3.
- **Sala de trofeos**, arriba a la derecha: galería acristalada con vitrinas de colores. Al nivel 3, cúpulas en los extremos y una nave holográfica sobre la aguja.
- **Núcleo:** la pieza central, con el estilo que haya elegido el jugador (ver abajo), los puertos de atraque y, en una esquina, una placa con «BASE · Nv. total 4/9». El contador va en la placa, no encima del dibujo.

**Nivel 0:** cada ala se dibuja con trazos discontinuos cian y el núcleo con andamios ámbar. La etiqueta dice «PROYECTO». Así se ve lo que se puede construir sin que parezca una sala terminada.

**Niveles:** cada ala crece por su cuenta. No hay un orden obligatorio ni una silueta que cambie de sitio: la Academia puede estar al 3 con el Hangar a 0.

**Adornos:**

- Biblioteca: la cúpula de la Academia gana un resplandor cálido y una estantería con libros de colores.
- Drones: tres naves pequeñas orbitan la bahía del Hangar, con una luz que parpadea.
- Jardín: una cúpula verde translúcida cubre la galería de Trofeos, con brotes.
- Baliza: un mástil en el núcleo con una luz que late.

**Movimiento:** solo los drones y la baliza. Con `prefers-reduced-motion`, se quedan quietos y el dibujo sigue contando lo mismo. El resto no se anima para no gastar batería.

**Accesibilidad:** el SVG lleva un `aria-label` generado con los niveles y los adornos («Base: Academia nivel 2, Hangar nivel 1, Trofeos nivel 0; biblioteca»). Las tarjetas de sala repiten la información en texto.

### El núcleo: cuatro estilos a elegir

El núcleo no se decide en el código: **lo elige el jugador**. Los cuatro estilos están disponibles desde el primer día, se cambian gratis y no dan ninguna ventaja. La elección se guarda en `state.base.core`.

| | Forma | Qué aporta | Qué pierde |
|---|---|---|---|
| **A** | Círculo con anillo y tres puertos | Limpio, neutro, el dibujo original | Se lee como un puerto genérico |
| **B** | Hexágono facetado, con anillo interior y tres puertos | Se lee como algo construido; deja sitio a los puertos; aguanta cualquier tamaño | Es menos «orgánico» |
| **C** | Trébol de tres lóbulos que se funden con las alas | La estación entera es una sola forma; muy reconocible | El núcleo deja de ser el centro y se confunde con las salas |
| **D** | Tambor habitacional, con bandas y tapas | Realista, como un hábitat que gira | Pide detalle para no verse como un manchón en el móvil |

**Por defecto: B**, el hexágono facetado. Es el que mejor cuenta «esto lo he construido», encaja con los tres puertos y con la placa de nivel, y no depende del tamaño. Las partidas antiguas y las que nunca toquen el selector lo reciben.

**E y F quedan fuera.** El prisma de cristal (E) y el trípode abierto (F) se dibujaron como prueba y no entran en el selector: el primero choca con la idea de una estación construida con ¢, y el segundo pierde la masa de «núcleo» y el sitio de la placa. Pueden quedar como ideas para más adelante, pero no como opciones de la primera versión.

Lo que comparten los cuatro:

- **Las tres alas no cambian.** Los puertos de atraque, las salas y los adornos se dibujan igual; solo cambia la pieza central.
- **La baliza se ancla al mismo punto** en los cuatro, en la parte de arriba del núcleo. Así el adorno funciona con cualquier estilo.
- **La placa de nivel va en la esquina**, fuera del núcleo, y no se mueve.
- **El nivel 0** dibuja el andamio ámbar alrededor del estilo elegido.

El cambio afecta solo a `ui/base-art.js` y a `state.base.core`: ni reglas, ni economía, ni tests de equilibrio.

## Estado y datos

```js
state.base = {
  core:   'hex',   // 'circle' | 'hex' | 'trefoil' | 'drum'
  lv:     { academy: 0, hangar: 0, trophies: 0 },   // 0–3
  extras: { library: false, drones: false, garden: false, beacon: false }
};
```

- **`normBase`** (`store.js`): niveles enteros de 0 a 3 y booleanos; el estilo del núcleo, uno de `BASE_CORES` (si no, `BASE_CORE_START`); las claves desconocidas se descartan. Las partidas antiguas empiezan con todo a 0 y el núcleo por defecto.
- **No hace falta `built`:** un nivel mayor que 0 ya dice que la sala está construida.
- **Cambiar el núcleo** solo escribe `state.base.core`; no toca monedero, XP, libro de cuentas ni bitácora.
- **`freshState`** la incluye a través de `normShip(null)`, como el resto de la nave.
- **Servidor:** no hay migración ni cambios en el Worker. La partida entera se guarda como hasta ahora, y `state.base` viaja dentro de `ship`.
- **Libro de cuentas:** `BOOKS.out.base` = «Base». Cada compra de sala o adorno anota sus ¢ ahí. Los materiales no se anotan en el libro, que solo lleva ¢.
- **Bitácora:** `LOG_KINDS` incluye `base`, y `LOG_KIND_TXT` lo pinta como «BASE».

## Dónde va en el código

- **`public/js/config.js`**
  - `BASE_ON` (falso durante las fases; se enciende al final).
  - `BASE_ROOMS`: nombre, artículo, precios `[900, 2200, 4400]`, efecto por nivel (`xp`, `cut`).
  - `BASE_EXTRAS`: nombre, sala, material, 20 unidades, 1 500 ¢.
  - `BASE_CORES`: los cuatro estilos (`circle`, `hex`, `trefoil`, `drum`) con su nombre.
  - `BASE_CORE_START = 'hex'`.
  - `BOOKS.out.base`.
- **`public/js/store.js`**
  - `normBase` y `base` dentro de `normShip`: niveles, adornos y `core`.
  - `LOG_KINDS` con `base`.
- **`public/js/core/base.js`** (nuevo, sin DOM)
  - `baseLv(room)`, `baseTotal()`.
  - `baseCore()`, `setBaseCore(id)`: valida el estilo y lo escribe; no cobra ni registra nada.
  - `academyXp()`, `hangarMult()`, `hangarHours(h)`.
  - `roomQuote(room)`, `roomBlock(room)`, `buildRoom(room)`.
  - `extraQuote(id)`, `extraBlock(id)`, `addExtra(id)`.
  - Cobra con `subW` y anota con `spend(..., 'base')`; los adornos descuentan también el material.
- **`public/js/core/hulls.js`**
  - `hullQuote` calcula las horas con `hangarHours`.
- **`public/js/core/refit.js`**
  - `backHours` aplica el Hangar a la vuelta.
- **`public/js/core/missions.js`**
  - En `finishContract`, si la misión es completa y normal (`!c.story`, `kind` de misión), suma `academyXp()` a la tripulación con contrato y lo devuelve en `p.academy`.
- **`public/js/core/ship.js`**
  - El informe de la misión añade «Academia: +3 XP a cada tripulante con contrato» cuando `p.academy`.
- **`public/js/ui/base-view.js`** (nuevo)
  - La pestaña, las tarjetas, las hojas de confirmación, el selector de núcleo y el estado vacío.
  - Los trofeos se calculan aquí, con `ownsHull`, `storyDone`, `rankIdx` y `MEDALS`; no necesitan reglas nuevas.
- **`public/js/ui/base-art.js`** (nuevo)
  - `baseArt()`: la estación entera, con el núcleo de `state.base.core`, por niveles y adornos.
  - `coreArt(id)`: la pieza central de cada estilo, con el mismo punto de anclaje para la baliza.
  - `baseCoreThumb(id)`: el núcleo solo, para las miniaturas del selector.
  - `baseThumb(room, lv)`: el dibujo pequeño de cada tarjeta.
  - Ids de degradado con sufijo, como en `ui/hull-art.js`, para que no choquen si algún día hay dos dibujos en la página.
- **`public/js/ui/ship-view.js`**
  - `HOME_TABS` incluye `base`; la pestaña se oculta fuera del Sistema Madre.
  - El render llama a `renderBase()` y ajusta las columnas de la barra (4 pestañas: 2 columnas; 5 o 6: 3 columnas).
- **`public/index.html`**
  - El botón `data-tab="base"` y el panel `data-pane="base"`.
- **`public/js/ui/actions.js`**
  - `buildBaseRoom(room)`, `addBaseExtra(id)` y `chooseBaseCore(id)`: llaman al núcleo, guardan, repintan y avisan (el último sin aviso ni gasto).
- **`public/js/features/log.js`**
  - `LOG_KIND_TXT.base = 'BASE'`.
- **`public/tailwind.css`**
  - Se regenera con `npm run build:css` después de añadir clases nuevas.

## Fases

Cada fase termina con `npm test` y un commit. Todo va detrás de `BASE_ON`, apagado hasta la última fase. Para verla antes de encenderla, el mismo truco que el Muelle: `localStorage.setItem('spaceship-commander:base','1')` y recargar.

### Fase 1 — Datos y reglas

- `BASE_ROOMS`, `BASE_EXTRAS`, `BASE_CORES`, `BASE_CORE_START` y `BASE_ON` en `config.js`.
- `normBase` y `state.base` en `store.js`; `LOG_KINDS` con `base`.
- `core/base.js` con precios, bloqueos, compras, efectos y `setBaseCore`. Sin vista.
- `BOOKS.out.base`.
- Tests: partida nueva, partida antigua, compras, topes, saldo, libro, materiales, duplicados y estilos de núcleo.

### Fase 2 — Los efectos en el juego

- Hangar en `hullQuote` y `backHours`, con el redondeo de la tabla.
- Academia en `finishContract` y la línea del informe en `ship.js`.
- El Muelle enseña el efecto cuando el Hangar está construido («Hangar: −30 % de tiempo en el muelle orbital»), y la hoja de cancelar usa las horas reales.
- Tests: 24/12/4/1 h con los tres niveles; precio intacto; XP solo en misión completa y normal; capítulos, saltos, muelle y abandonos fuera.

### Fase 3 — El dibujo

- `ui/base-art.js`: los **cuatro núcleos** (A–D), tres alas por nivel 0–3, adornos, placa de nivel y `prefers-reduced-motion`.
- `baseArt()` dibuja el núcleo guardado en `state.base.core`; `coreArt(id)` y `baseCoreThumb(id)` sirven para las miniaturas.
- Los cuatro comparten el punto de anclaje de la baliza y la placa de nivel.
- `ui/base-view.js`: el dibujo grande y las miniaturas de las tarjetas.
- Tests de arte: hay SVG para cada núcleo, para cada sala en 0–3 y con cada adorno; no sale «undefined»; los ids son únicos; con todo a 0 se usan trazos discontinuos.

### Fase 4 — La pestaña

- Botón y panel en `index.html`.
- `HOME_TABS`, el render y las columnas en `ship-view.js`.
- `base-view.js`: cabecera, texto, **selector de núcleo**, tarjetas de sala, adornos, hojas de compra y estados de bloqueo.
- `actions.js`: comprar sala, comprar adorno y elegir núcleo.
- `npm run build:css` y commit del CSS.
- Tests: `baseOn` solo en el Sistema Madre; la pestaña no sale con `BASE_ON` apagado; el estado vacío no rompe; el selector cambia el dibujo sin tocar el monedero.

### Fase 5 — Encender

- `BASE_ON = true`.
- Novedad `base-2026-12` en `UPDATES`, con `kind:'base'`: las partidas antiguas la reciben y las nuevas empiezan con ella vista.
- Repaso de textos, tildes y precios.
- Actualizar `docs/ideas-gamificacion.md` (la idea pasa a hecha) y `docs/pendientes.md` (E5 deja de estar abierto).

### Fase 6 — Opcional: la estación en el fondo

Una versión reducida de la Base junto al planeta del Sistema Madre, a partir del nivel 1, para verla crecer sin abrir la pestaña. Se puede tocar para ir a la pestaña Base. No entra en la primera versión: primero se comprueba que el dibujo grande funciona y que no ensucia el fondo de la nave.

## Tests

- **`test/base.test.js`** (nuevo): casi todo lo de las fases 1 y 2.
  - Partida nueva: `core` por defecto, `lv` a 0 y `extras` a `false`.
  - `normBase` recorta niveles, descarta claves, arregla partidas antiguas y cambia un `core` desconocido por el de por defecto.
  - `setBaseCore` acepta los cuatro estilos, rechaza un id inventado y no toca monedero, XP ni libro.
  - Comprar sala: descuenta el precio exacto, sube un nivel, anota `base` en el libro y deja la entrada en la bitácora.
  - No se compra sin ¢, ni por encima del nivel 3, ni dos veces la misma mejora.
  - Adorno: exige la sala en nivel 1, descuenta 20 materiales y 1 500 ¢, no se repite y no anota materiales en el libro.
  - La baliza solo exige una sala cualquiera en nivel 1.
  - Academia: +1/+2/+3 XP por misión completa a cada tripulante con contrato; nada en parcial, capítulo, salto, muelle ni abandono; nada a quien no tiene contrato.
  - Hangar: horas de 24/12/4/1 con los tres niveles; el precio no cambia; `backHours` también baja.
  - Trofeos: no toca el monedero, la XP ni ninguna otra parte de la partida.
- **`test/refit.test.js`**: los tiempos del muelle con Hangar.
- **`test/hulls.test.js`**: `hullQuote` sigue dando el precio de siempre y las horas nuevas.
- **`test/store.test.js`**: `normBase`, `core` y partidas antiguas.
- **`test/books.test.js`**: la comprobación de que todo `subW('mc')` va con `spend`/`unspend` sigue pasando.
- **`test/architecture.test.js`**: `core/base.js` no importa `ui/` ni toca el DOM.
- **`test/base-art.test.js`** (o dentro de `base.test.js`): SVG de los cuatro núcleos, de cada sala en 0–3 y de los adornos, sin `undefined`, con `data-core` y con ids únicos.

## Decisiones cerradas

- Nombre: **Base**.
- Solo en el Sistema Madre, con `BASE_ON`.
- Tres salas independientes, niveles 0–3, pago solo con ¢ e instantáneo.
- Academia: +1/+2/+3 XP por misión completa, solo a tripulantes con contrato.
- Hangar: −20/−30/−40 % de tiempo en el muelle orbital, nunca de precio.
- Trofeos: solo exhibición.
- 19 800 ¢ las tres salas completas.
- Cuatro adornos de 20 materiales + 1 500 ¢, cosméticos y sin efecto.
- Cuatro estilos de núcleo (círculo, hexágono, trébol y tambor), **gratis, reversibles y sin ventaja**, desde el primer día. Por defecto, el hexágono.
- La Base no produce ¢ y no sustituye al Muelle.
- Sin cambios en el servidor ni migraciones **mientras la Base sea personal**.

## Pendiente de decidir

- **De quién es la Base:** personal, de la alianza o híbrida. El plan asume personal: el estado vive en la partida de cada jugador y no hace falta tocar el servidor. Una Base de alianza pediría tabla nueva, migración, endpoints, permisos y aportes, y chocaría con las reglas de no compartir tareas ni esfuerzos. Una híbrida sería personal, pero visible en la tarjeta que cada miembro comparte con la alianza. Hasta cerrar esto, no se implementa nada.
- **El mueble de Trofeos:** cuántas vitrinas se ven en cada nivel. El contenido (flota, carrera y medallas) no cambia; solo la decoración.
- **La estación del fondo (fase 6):** si merece la pena o si el dibujo grande ya basta.
