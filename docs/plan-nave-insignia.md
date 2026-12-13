# La nave insignia de la alianza

> Sustituye al plan de la Base personal (`docs/plan-base.md`, borrado en diciembre de 2026). La idea de fondo era una base **de la alianza**, no de cada jugador; como la alianza ya viaja junta, encaja mejor una nave grande que la acompaña que una estación fija en el Sistema Madre. De aquel plan se aprovechan las salas por niveles, la Academia, el Hangar, los adornos, los estilos del núcleo y el dibujo.
>
> Sale de la idea 1 de `docs/ideas-gamificacion.md` y cubre el hueco E5 de `docs/pendientes.md`: a partir de unos tres meses no hay en qué gastar.

Cada alianza tiene una **nave insignia**: una nave tan grande que lleva hangares, un dique y salas propias. Viaja con la alianza, se amplía sala a sala con los ¢ que aportan sus miembros y, a cambio, les da comodidades: cambiar de casco fuera del Sistema Madre y más deprisa, formar a la tripulación, reparar donde no hay astillero. En su hangar se ven atracadas las naves de todos.

## Qué es y qué no es

**Es:**

- La nave de la alianza, una por alianza. Nace con ella, como proyecto, y viaja siempre con ella.
- Cuatro salas independientes en la primera versión, cada una con tres niveles. Se construyen en cualquier orden.
- Una colecta por sala: cualquier miembro aporta los ¢ que quiera; cuando se llena, la sala sube de nivel al momento.
- Un dibujo de la nave que cambia con cada nivel y cada adorno, con las naves de los miembros atracadas en sus bahías.
- Un gasto de ¢ a largo plazo, compartido: 34 900 ¢ las cuatro salas completas.

**No es:**

- Otro multiplicador de ¢. No da ingresos, ni bonificaciones de paga, ni descuentos de precio.
- Una tarea diaria. No hay producción que recoger, ni temporizadores, ni rachas, ni nada que caduque.
- Una obligación. Nadie tiene que aportar, y quien no aporta recibe las mismas ventajas.
- Una clasificación. No hay tabla de quién ha aportado más (ver «Lo que se ve de cada uno»).
- Una votación. Cada aportación es individual y se confirma en el momento.
- Contenido obligatorio. Una alianza que no construya nada sigue jugando exactamente igual.

Las reglas de `docs/ideas-gamificacion.md` se cumplen todas:

- **Los materiales son opcionales.** Las salas se pagan solo con ¢. Los materiales solo hacen falta para los adornos, que no dan ninguna ventaja.
- **Nada obliga a jugar más cada día.** Nada se acumula ni se pierde por no entrar.
- **Nada se bloquea esperando una decisión.** Aportar no espera a nadie. El nombre y la proa tienen un valor por defecto.
- **No se comparten tareas ni hábitos, y no hay clasificaciones de esfuerzo.** Se aportan ¢, no esfuerzo, y nadie ve cuánto ha puesto cada uno.

## Las salas

| Sala | Nv. 1 | Nv. 2 | Nv. 3 | Total |
|---|---:|---:|---:|---:|
| **Hangar** | 1 500 ¢ | 3 500 ¢ | 7 000 ¢ | 12 000 ¢ |
| **Academia** | 1 200 ¢ | 3 000 ¢ | 6 000 ¢ | 10 200 ¢ |
| **Dique** | 1 000 ¢ | 2 500 ¢ | 5 000 ¢ | 8 500 ¢ |
| **Puente** | 500 ¢ | 1 200 ¢ | 2 500 ¢ | 4 200 ¢ |
| **Total** | **4 200 ¢** | **10 200 ¢** | **20 500 ¢** | **34 900 ¢** |

Los precios son fijos, sea la alianza de uno o de cinco. Una alianza grande la termina antes, y eso es un motivo para unirse a una. Quien juega solo también la termina, más despacio: es justo el sumidero largo que pide E5. **Pendiente:** afinar los precios con los ingresos reales de un jugador a los tres meses.

### Hangar

Cambiar de casco donde esté la alianza, y más deprisa.

- **Nivel 1:** los cascos se pueden cambiar **en cualquier sistema** en el que esté la alianza, no solo en el Sistema Madre. También en Aquerón, que no tiene puerto: la nave insignia lleva su propio muelle.
- **Tiempo en el muelle:** **−20 % / −30 % / −40 %** según el nivel. Vale para el primer montaje (1 día), los remontajes (12 h) y la vuelta al cancelar. Se redondea a la hora más cercana, con un mínimo de 1 h.

  | Cambio | Sin Hangar | Nv. 1 | Nv. 2 | Nv. 3 |
  |---|---:|---:|---:|---:|
  | Primer montaje | 24 h | 19 h | 17 h | 14 h |
  | Casco ya llevado | 12 h | 10 h | 8 h | 7 h |
  | Vuelta máxima al cancelar | 4 h | 3 h | 3 h | 2 h |
  | Vuelta mínima | 1 h | 1 h | 1 h | 1 h |

- **Precio:** el del Sistema Madre. Fuera de casa, el multiplicador del astillero del sistema no cuenta (el hangar es de la alianza, no del puerto); el descuento del Taller sí. Dentro del Sistema Madre, el precio de siempre.
- **Lo que no cambia:** hace falta no tener misión ni salto en curso (`busy`) y que no haya un viaje en votación (`voting`). El precio del casco, el tiempo de las misiones y los saltos no cambian.
- **En el código:** `refitBlock` deja de devolver `'away'` fuera del Sistema Madre con el Hangar a nivel 1; `hullQuote` usa las horas del Hangar y el precio de casa; `backHours` aplica el recorte a la vuelta. La cuenta es la misma en la tarjeta, en la hoja de montar, en el panel del muelle y en la hoja de cancelar.

### Academia

Forma a la tripulación. Igual que en el plan de la Base.

- **Efecto:** al completar una misión, cada tripulante con contrato recibe **+1 / +2 / +3 XP** según el nivel.
- **Cuándo cuenta:** solo al cobrar una misión completa (`frac >= 1`). No cuenta en los capítulos de historia, ni en los saltos, ni en el muelle orbital, ni al abandonar, ni al expirar con la parte hecha.
- **A quién:** a cada tripulante con contrato en ese momento. Quien está sin contrato o con el sueldo pendiente no recibe nada, como con la XP normal.
- **Cuánto:** una cantidad fija por misión, no por día ni por hora.
- **Por qué no da ¢:** la XP acelera ascensos, y ascender cuesta ¢. Es una ventaja de progresión, no de economía.
- **En el código:** `finishContract` (`core/missions.js`) suma `academyXp()` y lo devuelve en `p.academy`; el informe de la misión (`core/ship.js`) añade «Academia de la nave insignia: +2 XP a cada tripulante con contrato».

### Dique

Reparar donde hoy no se puede. Al precio de siempre: es comodidad, no ahorro.

- **Nivel 1:** reparar **durante los saltos**, que hoy no tienen astillero. Se paga con el astillero del sistema de origen.
- **Nivel 2:** reparar **los módulos que el astillero del sistema tiene cerrados** (la Enfermería en Zeta Reticuli, los Motores en Canopo). Mejorarlos sigue sin poderse.
- **Nivel 3:** reparar **en Aquerón**, que no tiene puerto.
- **Lo que no hace:** no repara durante las misiones ni los capítulos, no abarata nada y no repara solo. El equilibrio de los impactos (`docs/plan-impactos-tramos.md`) no cambia.
- **En el código:** el bloqueo de la reparación en `core/shipyard.js` mira `dockLv()`; `repairQuote` usa el multiplicador del sistema que toque.

### Puente

Solo exhibición. No da ¢, ni XP, ni ventajas. Es la Sala de trofeos de la Base, pero de la alianza.

- **La historia:** los sistemas cuya historia ha terminado la alianza, con el final que eligió en Aquerón, y las rutas conocidas.
- **La flota:** el casco que lleva cada miembro, con el suyo marcado, y los cascos desbloqueados entre todos.
- **La nave:** cuándo se fundó la alianza, los niveles de cada sala y los adornos.
- **Los tres contenidos están siempre**, desde el nivel 1. El nivel cambia el mueble y la luz: una mesa de mapas, una pared de pantallas, un holograma de la nave insignia al nivel 3.
- No cambia nada fuera de la vista.

### Más adelante: dos salas más

No entran en la primera versión. Se añaden como una fase aparte cuando las cuatro primeras estén probadas.

| Sala | Nv. 1 | Nv. 2 | Nv. 3 | Efecto |
|---|---:|---:|---:|---|
| **Navegación** | 1 500 ¢ | 3 500 ¢ | 7 000 ¢ | Saltos de la alianza **−5 / −10 / −15 %**, sumado a los Navegantes, con un tope conjunto del 30 % |
| **Reclutamiento** | 800 ¢ | 2 000 ¢ | 4 000 ¢ | **+1 / +2 / +3 candidatos** en el tablón de tripulantes de la semana |

- **Navegación** la calcula el servidor: `sail` (`src/alliance.js`) ya suma el recorte de los Navegantes con `navCut`. El tope pasa de `NAV_JUMP_MAX` a un tope conjunto. Las rutas conocidas siguen aplicándose antes.
- **Reclutamiento** da más donde elegir, no mejores candidatos ni más ¢. Ojo con E4 (`docs/pendientes.md`): no tiene que hacer más rentable a ningún rol.

## La colecta

Cada sala tiene su bote para el nivel siguiente.

- **Aportar:** en la tarjeta de cada sala, el botón **Aportar** abre una hoja con cuatro opciones, de menos a más: 50 ¢, 200 ¢, 500 ¢ y «lo que falta». Las que no te llegan salen apagadas, como al reparar a un aliado.
- **Confirmar:** «Aportar 500 ¢ al Hangar (nivel 2: faltan 1 800 ¢)». Botones **Aportar · 500 ¢** y **Ahora no**.
- **Al confirmar:** la partida descuenta los ¢ y los anota en el libro de cuentas como `flagship`. El servidor acepta como mucho lo que falta para el nivel; la partida devuelve el resto, como `settleAllyRepair`.
- **Cuando se llena:** la sala sube de nivel al momento, el bote vuelve a 0 y el chat lo anuncia: «La nave insignia estrena el Hangar, nivel 2». Cada miembro recibe un informe grande en la bitácora la primera vez que se construye una sala, y una entrada normal en las mejoras.
- **Sala al máximo:** no hay botón, solo «Al máximo».
- **Sin alianza o sin conexión:** no se puede aportar. El resto del juego sigue igual.

### Lo que se ve de cada uno

- **Cada uno ve lo suyo:** «Has aportado 2 300 ¢ a la nave insignia». Se guarda en la partida (`state.cmd.stats.flagGiven`), no en el servidor.
- **La alianza ve el total** de cada bote, no quién lo ha puesto. El chat anuncia los niveles nuevos, no las aportaciones.
- Así nadie compara y nadie se siente obligado a seguir el ritmo de otro.

### Si alguien se va, o la alianza se disuelve

- **Lo aportado no se devuelve.** Se queda en la nave insignia, que es de la alianza. La hoja de salir de la alianza lo avisa: «La nave insignia se queda con la alianza. Dejarás de tener sus ventajas».
- **Al salir, se pierden las ventajas** en cuanto la partida se entera. Un cambio de casco ya empezado fuera del Sistema Madre termina igual.
- **Al disolver la alianza**, la nave insignia desaparece con ella. La hoja de disolver lo dice.
- **Quien entra** recibe las ventajas al momento, sin haber aportado nada. Su nave aparece atracada en el hangar.

## Nombre, proa y adornos

### Nombre

- Por defecto, «Insignia de» y el nombre de la alianza.
- El fundador la puede rebautizar cuando quiera. El chat lo anuncia.
- Mismas reglas que el nombre de la nave de cada jugador (`normShipName`).

### Proa

Los cuatro estilos del núcleo de la Base pasan a ser la forma de la proa: **Círculo**, **Hexágono**, **Trébol** y **Tambor**. Por defecto, el **Hexágono**.

- La elige el fundador, gratis, al momento y tantas veces como quiera. No da ninguna ventaja.
- Los demás miembros la ven cambiar en el dibujo. No deja entrada en la bitácora ni en el chat: es cosmético y se cambia a menudo.

### Adornos

Cuatro cosméticos, uno por material. **20 materiales + 1 500 ¢ cada uno**, pagados enteros por un solo miembro. No dan ninguna ventaja.

| Adorno | Sala | Material | Qué se ve |
|---|---|---|---|
| **Biblioteca** | Academia | 20 ∿ Ecos | Estantería iluminada dentro de la cúpula |
| **Drones de mantenimiento** | Dique | 20 ⎔ Aleaciones | Tres drones pequeños alrededor del dique, con una luz que parpadea |
| **Jardín hidropónico** | Puente | 20 ❀ Biomasa | Cúpula verde translúcida sobre el puente |
| **Baliza de la alianza** | Proa | 20 ⋈ Nexos | Mástil en la proa con una luz que late, visible desde lejos |

- Se pueden comprar con la sala correspondiente en nivel 1. La baliza, con cualquier sala en nivel 1.
- No se pueden quitar ni reembolsar.
- El chat lo anuncia sin decir quién lo pagó: «La nave insignia luce una Biblioteca». Quien lo paga recibe su entrada en la bitácora.
- Si faltan materiales: «Faltan 12 ∿». No hay alternativa solo con ¢: el adorno es opcional.

## La vista

### En Spaceship › Alianza

Una sección **Nave insignia**, debajo de los miembros y encima de los viajes. Solo con alianza y con `FLAGSHIP_ON`.

1. **Cabecera:** el nombre de la nave insignia, el sistema en el que está y el nivel total («Nv. total 5/12»).
2. **El dibujo grande**, con las naves de los miembros atracadas.
3. **Texto de entrada:** «La nave de la alianza. Se amplía sala a sala con lo que aporta cada uno. No produce ¢: os deja cambiar de casco donde estéis, forma a la tripulación y repara donde no hay astillero.»
4. **Las cuatro salas**, en tarjetas (una columna en el móvil, dos en escritorio):
   - nombre y dibujo pequeño;
   - nivel con tres pips (0–3);
   - qué hace ahora y qué hará al nivel siguiente;
   - barra del bote: «1 700 / 3 500 ¢»;
   - botón **Aportar**, o «Al máximo».
5. **Los adornos:** nombre, sala, material, coste y «Añadir» o «Instalado».
6. **El Puente**, plegado: la historia, la flota y la nave.
7. **Para el fundador:** «Rebautizar» y el selector de proa (cuatro miniaturas; en el móvil, dos filas de dos).
8. **Pie:** «Lo que aportas no se devuelve y nadie ve cuánto has puesto. Las ventajas son para todos los miembros.»

Sin conexión, la sección dice lo mismo que el resto de la vista de alianza: «No se pudo conectar».

### En Starport › Astillero

- **Fuera del Sistema Madre**, con el Hangar a nivel 1, salen los cascos debajo de los módulos, con la etiqueta «En el hangar de la nave insignia». Sin Hangar, no salen, como ahora.
- **En Aquerón**, con el Hangar a nivel 1, Starport enseña solo los cascos: «Aquí no hay puerto, pero el hangar de la nave insignia está abierto». El mercado y los tripulantes siguen cerrados.
- **En el Sistema Madre**, los cascos salen como siempre y la tarjeta enseña las horas con el Hangar.
- El panel del muelle orbital (`ui/dock-view.js`) dice «Hangar de la nave insignia: −30 % de tiempo» cuando se aplica.

### En la ficha de cada módulo (Spaceship › Nave)

- Durante un salto, con el Dique a nivel 1, la ficha enseña el botón de reparar: «Reparar en el dique de la nave insignia».
- Con un módulo cerrado en el astillero y el Dique a nivel 2, igual.

## El dibujo

La nave insignia es **un casco alargado con la proa elegida, un hangar abierto en el costado y las salas a lo largo del lomo**:

- **Proa:** la pieza delantera, con el estilo elegido. La baliza se ancla siempre en el mismo punto.
- **Hangar:** en el centro, el costado abierto con cinco bahías, una por miembro posible. Es la sala más grande.
- **Academia:** cúpula con ventanas cálidas sobre el lomo. Al nivel 3, una segunda cúpula y una antena.
- **Dique:** a popa, un anillo con brazos. Al nivel 2, una grúa; al nivel 3, depósitos.
- **Puente:** una torre acristalada sobre el hangar. Al nivel 3, un holograma de la nave insignia.
- **Placa** en una esquina: el nombre y «Nv. total 5/12».

**Nivel 0:** cada sala en trazos discontinuos cian, y el casco con andamios ámbar. La etiqueta dice «PROYECTO». Así la sección tiene contenido desde el primer día.

**Las naves atracadas:** cada bahía muestra la nave de un miembro, con su casco, según la tarjeta que ya publica cada uno (`core/card.js`):

| Escena de la tarjeta | Qué se ve en la bahía |
|---|---|
| `home` | La nave atracada, con su nombre debajo |
| `refit` | La nave entre los brazos del hangar, con el casco a medio cambiar |
| `away` | Bahía vacía: «De misión» |
| `orbit` | Bahía vacía: «En el capítulo» |
| `jump` | Todas atracadas: durante el salto, la nave insignia las lleva dentro |
| Sin tarjeta | Bahía vacía con el nombre del miembro |

Las bahías que sobran (alianza de menos de cinco) se ven apagadas.

**Movimiento:** solo los drones y la baliza. Con `prefers-reduced-motion`, quietos.

**Accesibilidad:** el SVG lleva un `aria-label` con los niveles, los adornos y quién está atracado («Nave insignia Albatros: Hangar nivel 2, Academia nivel 1, Dique nivel 0, Puente nivel 1; atracadas: la nave de Ana y la de Luis»).

## La voz de la nave insignia

Una oficial al mando, con nombre propio, comenta en el chat los momentos grandes, como las frases de cada casco (`core/voice.js`):

- una sala nueva o un nivel nuevo;
- un miembro nuevo («Bahía tres asignada a la nave de Sierra»);
- el final de la historia de un sistema;
- la llegada a un sistema tras un salto.

Son mensajes del chat con `kind` propio, que el cliente pinta con su texto. Pocas frases y sin repetirse seguidas. **Pendiente:** su nombre y su tono; las frases van en `core/voice.js` o en un archivo hermano.

## Estado y datos

### En el servidor

Migración `0016_flagship.sql`, solo añade:

```sql
CREATE TABLE alliance_flagship (
  alliance_id TEXT PRIMARY KEY REFERENCES alliances(id) ON DELETE CASCADE,
  name        TEXT,                          -- NULL: el nombre por defecto
  prow        TEXT NOT NULL DEFAULT 'hex',   -- 'circle' | 'hex' | 'trefoil' | 'drum'
  extras      TEXT NOT NULL DEFAULT '{}'     -- {"library": true}
);
CREATE TABLE alliance_flagship_rooms (
  alliance_id TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  room        TEXT NOT NULL,                 -- 'hangar' | 'academy' | 'dock' | 'bridge'
  lv          INTEGER NOT NULL DEFAULT 0,    -- 0–3
  pot         INTEGER NOT NULL DEFAULT 0,    -- ¢ reunidos para el nivel siguiente
  PRIMARY KEY (alliance_id, room)
);
```

- Una fila por sala, para que dos aportaciones a la vez no se pisen: el `UPDATE` suma al bote y sube el nivel en la misma sentencia.
- No se guarda quién aportó qué.
- Las filas se crean la primera vez que alguien aporta; sin filas, todo está a 0.
- Los precios viven también en el servidor (`FLAGSHIP_ROOMS` en `src/alliance.js`), como `SYSTEM_DAYS`. Un test comprueba que coinciden con los de `config.js`.
- Sin la migración, la foto no trae `flagship` y sus rutas responden 503, como las reparaciones (`repairsReady`).

**Rutas nuevas** en `src/alliance.js`, todas `POST` y solo para miembros:

- `/flagship/give` `{room, mc}`: suma al bote como mucho lo que falta; responde la foto con `given`, lo aceptado. Si llena el bote, sube el nivel y deja el aviso en el chat.
- `/flagship/extra` `{id}`: marca el adorno si la sala está en nivel 1 y no estaba ya.
- `/flagship/name` `{name}` y `/flagship/prow` `{prow}`: solo el fundador.

**La foto** de `GET /api/alliance` añade `alliance.flagship`: `{name, prow, extras, rooms: {hangar: {lv, pot}, …}}`.

### En la partida

La alianza no se guarda en la partida, pero los efectos tienen que funcionar sin conexión. Por eso la partida guarda **una copia de los niveles**:

```js
state.ship.flag = { lv: { hangar: 0, academy: 0, dock: 0, bridge: 0 } };   // null sin alianza
```

- Se actualiza con cada foto de la alianza y se pone a `null` cuando la foto dice que no hay alianza.
- Los efectos (`core/flagship.js`) solo leen esta copia.
- **`normFlag`** (`store.js`): niveles enteros de 0 a 3, claves desconocidas fuera; las partidas antiguas empiezan con `null`.
- **Libro de cuentas:** `BOOKS.out.flagship` = «Nave insignia». Aportar y comprar adornos anotan ahí; lo devuelto se quita con `unspend`.
- **Bitácora:** `LOG_KINDS` incluye `flagship`, y `LOG_KIND_TXT` lo pinta como «INSIGNIA».
- **Estadística:** `state.cmd.stats.flagGiven`, lo que has aportado tú.

## Dónde va en el código

- **`migrations/0016_flagship.sql`**: las dos tablas.
- **`src/alliance.js`**: `FLAGSHIP_ROOMS`, `flagshipReady`, las rutas y `flagship` en la foto.
- **`public/js/config.js`**
  - `FLAGSHIP_ON` (falso durante las fases).
  - `FLAGSHIP_ROOMS`: nombre, artículo, precios y efecto por nivel (`cut`, `xp`, `dock`).
  - `FLAGSHIP_EXTRAS`, `FLAGSHIP_PROWS`, `FLAGSHIP_PROW_START = 'hex'`, `FLAGSHIP_GIVE = [50, 200, 500]`.
  - `BOOKS.out.flagship`.
- **`public/js/store.js`**: `normFlag`, `flag` dentro de `normShip`, `LOG_KINDS` con `flagship`.
- **`public/js/core/flagship.js`** (nuevo, sin DOM)
  - `flagLv(room)`, `flagTotal()`, `adoptFlag(snapshot)`.
  - `hangarCut()`, `hangarHours(h)`, `hangarAway()`, `academyXp()`, `dockLv()`.
  - `giveOpts(room)`, `payGive(mc)`, `settleGive(mc, got)`.
  - `extraBlock(id)`, `payExtra(id)`, `settleExtra(id, ok)`.
- **`public/js/core/hulls.js`**: `refitBlock`, `hullQuote` y el precio de casa fuera del Sistema Madre.
- **`public/js/core/refit.js`**: `backHours` con el Hangar.
- **`public/js/core/missions.js`**: la Academia en `finishContract`; `portClosed` deja pasar el hangar en Aquerón.
- **`public/js/core/shipyard.js`**: el Dique en el bloqueo de la reparación.
- **`public/js/core/ship.js`**: la línea de la Academia en el informe.
- **`public/js/sync/alliance.js`**: `giveFlag`, `flagExtra`, `nameFlag` y `prowFlag`; `adoptFlag` en cada foto.
- **`public/js/ui/flagship-view.js`** (nuevo): la sección, las tarjetas, las hojas, el Puente y los controles del fundador.
- **`public/js/ui/flagship-art.js`** (nuevo): `flagshipArt()`, `prowArt(id)`, `prowThumb(id)`, `roomThumb(room, lv)` y las bahías con las naves de `ui/hull-art.js`. Ids de degradado con sufijo.
- **`public/js/ui/alliance-view.js`**: llama a la sección; los avisos de salir y disolver.
- **`public/js/ui/starport-view.js`** y **`ui/dock-view.js`**: los cascos fuera de casa y en Aquerón.
- **`public/js/ui/alliance-chat.js`**: pinta los mensajes nuevos (nivel, adorno, nombre, voz).
- **`public/js/features/log.js`**: `LOG_KIND_TXT.flagship`.
- **`public/tailwind.css`**: `npm run build:css` tras las clases nuevas.

## Fases

Cada fase termina con `npm test` y un commit. Todo va detrás de `FLAGSHIP_ON`, apagado hasta la última fase. Para verla antes, el truco de siempre: `localStorage.setItem('spaceship-commander:flagship','1')` y recargar.

### Fase 1 — Servidor

- Migración 0016, `FLAGSHIP_ROOMS` y `flagshipReady`.
- Las rutas `give`, `extra`, `name` y `prow`, y `flagship` en la foto.
- Tests: aportar suma al bote; no pasa de lo que falta; llenar sube el nivel y deja el aviso; dos aportaciones seguidas no se pisan; nivel 3 no acepta más; solo miembros; nombre y proa solo el fundador; sin la migración, 503.

### Fase 2 — Datos y reglas en el cliente

- `config.js`, `normFlag`, `state.ship.flag`, `BOOKS.out.flagship` y `LOG_KINDS`.
- `core/flagship.js` y las llamadas de `sync/alliance.js`.
- Tests: partida nueva y antigua; la copia se adopta de la foto y se borra sin alianza; pagar y devolver lo no aceptado; libro de cuentas; adornos con materiales.

### Fase 3 — Los efectos

- Hangar en `refitBlock`, `hullQuote` y `backHours`; Academia en `finishContract`; Dique en la reparación.
- Tests: cascos fuera del Sistema Madre y en Aquerón con el Hangar a 1, no a 0; 24/12/4/1 h con los tres niveles; el precio de casa fuera; XP solo en misión completa y normal; reparar en el salto, en módulos cerrados y en Aquerón según el nivel; nada de esto sin alianza.

### Fase 4 — El dibujo

- `ui/flagship-art.js`: las cuatro proas, las salas por nivel 0–3, los adornos, la placa y las bahías.
- Tests de arte: SVG para cada proa, cada sala en 0–3 y cada adorno; las seis escenas de bahía; sin `undefined`; ids únicos; trazos discontinuos con todo a 0.

### Fase 5 — La vista

- La sección en Spaceship › Alianza, los cascos en Starport y el Dique en la ficha de cada módulo.
- Las hojas de aportar, de adorno, de nombre y de proa; los avisos de salir y disolver.
- Los mensajes nuevos del chat.
- `npm run build:css`.
- Tests: la sección no sale sin alianza ni con `FLAGSHIP_ON` apagado; el estado vacío no rompe; los cascos salen fuera de casa solo con Hangar.

### Fase 6 — La voz

- La oficial al mando y sus frases. Tests como los de `voice.test.js`.

### Fase 7 — Encender

- `FLAGSHIP_ON = true` y la migración en producción (`docs/despliegue.md`).
- Novedad `flagship-2026-12` en `UPDATES`.
- Repaso de textos, tildes y precios.
- Actualizar `docs/ideas-gamificacion.md` (la idea 1 pasa a hecha) y `docs/pendientes.md` (E5).

### Fase 8 — Opcional: Navegación y Reclutamiento

Las dos salas de «Más adelante», cuando las cuatro primeras estén probadas.

## Tests

- **`test/flagship.test.js`** (nuevo): las fases 2 y 3.
- **`test/flagship-server.test.js`** (nuevo, o dentro de los tests de alianza): la fase 1 y que los precios coinciden con `config.js`.
- **`test/flagship-art.test.js`** (nuevo): la fase 4.
- **`test/refit.test.js`** y **`test/hulls.test.js`**: las horas y el precio con Hangar, y los cascos fuera de casa.
- **`test/starport.test.js`**: los cascos en Aquerón con Hangar.
- **`test/store.test.js`**: `normFlag` y partidas antiguas.
- **`test/books.test.js`**: todo `subW('mc')` va con `spend`/`unspend`.
- **`test/architecture.test.js`**: `core/flagship.js` no importa `ui/` ni toca el DOM.

## Ideas para después

- **Escolta en los capítulos en grupo.** La nave insignia pararía el primer impacto de cada participante. Toca el combate: antes hay que revisar el equilibrio de `core/strikes.js`.
- **Operaciones de alianza** (idea 2 de `docs/ideas-gamificacion.md`). La nave insignia es la protagonista natural cuando un acorazado bloquee el sistema. Una sala de armas podría ser su punto de partida.
- **Cambiar de casco durante el salto**, dentro del hangar. Hoy la nave solo puede tener un contrato a la vez (el salto o el muelle), así que pide repensar los contratos.
- **La nave insignia en el fondo** del dibujo de cada nave, junto al planeta del sistema, para verla sin abrir la alianza.
- **Estandartes de alianza** de la idea «Logros y premios de adorno».

## Decisiones cerradas

- Nombre: **nave insignia**. Una por alianza; nace con ella y desaparece si se disuelve.
- Vive en el servidor; la partida guarda una copia de los niveles para los efectos.
- Cuatro salas en la primera versión (Hangar, Academia, Dique, Puente), niveles 0–3, solo con ¢, por colecta.
- Precios fijos, sea cual sea el tamaño de la alianza.
- Lo aportado no se devuelve. Nadie ve cuánto ha puesto cada uno; el chat anuncia los niveles, no las aportaciones.
- Hangar: cascos en cualquier sistema (también Aquerón) desde el nivel 1, al precio de casa, y −20/−30/−40 % de tiempo en el muelle.
- Academia: +1/+2/+3 XP por misión completa, solo a tripulantes con contrato.
- Dique: reparar en los saltos, en módulos cerrados y en Aquerón, al precio de siempre.
- Puente: solo exhibición.
- Cuatro adornos de 20 materiales + 1 500 ¢, cosméticos.
- Proa con los cuatro estilos del núcleo de la Base; por defecto, el Hexágono. La eligen el fundador y el nombre también.
- La interfaz: una sección en Spaceship › Alianza, y los cascos en el Astillero de Starport donde esté la alianza.

## Pendiente de decidir

- **Los precios**, con los ingresos reales a los tres meses.
- **La oficial al mando:** nombre, tono y cuántas frases.
- **El Puente:** cuánto se ve en cada nivel.
- **Las salas de «Más adelante»:** si entran y con qué números.
