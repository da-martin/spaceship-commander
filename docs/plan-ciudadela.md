# Ciudadela: un casco nuevo para la nave insignia

Añadir **Ciudadela** a los cascos que el fundador puede elegir al encargar la nave insignia. Da exactamente lo mismo que los demás (salas, niveles, ventajas y precios): solo cambia cómo se ve. Las naves ya encargadas conservan su casco y no hay migración.

De las tres propuestas de `docs/bocetos/insignias/` se lleva al juego **solo** esta: Ballesta y Manta se quedan allí.

Este documento es el plan. **Hecho** (25 de diciembre de 2026), junto con la Goleta y el Ariete: los tres cascos entraron a la vez, con una sola novedad (`flagship-hulls-2026-12`) y en el orden Goleta, Ariete y Ciudadela. Se ha visto en la app en local, en móvil, iPad y escritorio: el encargo, el contrato, las cuatro etapas, la nave botada con las salas al máximo y el Puente. El hangar lleno y el salto, solo en el dibujo.

## La nave

El dibujo está en `docs/bocetos/insignias/nuevas.mjs` (`ciudadela()`), pero **no se copia tal cual**: antes hay que aplicarle las correcciones de abajo.

- **Forma:** un acorazado escalonado como un zigurat: base ancha, dos pisos (`t1`, `t2`) y una acrópolis central (`t3`) con el Puente y una torreta de tres cañones; cubierta de proa (`fore`) y popa (`aft`).
- **Clave:** `ciudadela`; **nombre:** `Ciudadela`; **matrícula pintada:** `01`.
- **Etapas de la obra:** la quilla pone la espina; el casco, la base, los pisos y la cubierta de proa; los motores, la popa y las cinco toberas; los sistemas encienden ventanas, torretas y toberas.

Las salas, ya corregidas:

| Sala | Dónde | Letrero `at` | Apunta a `to` | Piezas por nivel |
|---|---|---|---|---|
| Hangar | Cuatro bahías en los costados, abiertas hacia fuera | (620, 172) | (650, 130) | Una bahía por nivel; el quinto enciende los focos |
| Academia | Los dos primeros pisos | (420, −160) | (440, −60) | Una pareja a popa, otra más a proa y un módulo delante de la acrópolis |
| Astrometría | Cubierta de proa | (1420, 164) | (1410, 14) | Dos telescopios, sensores, interferómetro y radomo |
| Puente | Acrópolis | (1376, −138) | (1036, −34) | `bridge(985, 0, 0.95)` |

**Medido en el ensayo**, con planeta y cinco escoltas: 882 elementos, 890 si está también la Goleta (tope 950); 110 KB (tope 180); 4 KB de holograma (tope 16); y **15 animaciones, justo el tope**: sus cinco toberas y las cinco escoltas con sus llamas. No admite un sexto motor.

## Correcciones al dibujo

`check.mjs` y los tests de hoy dan el boceto por bueno, pero tiene seis fallos que se ven al mirarlo:

| Fallo | Por qué | Corrección |
|---|---|---|
| **Las bahías se abren contra la pared** del primer piso: las naves no podrían salir | Se copió el sentido del Baluarte, que se abre hacia dentro porque entre sus proas hay un hueco. Aquí hay casco | Abrirlas hacia fuera y llevarlas al borde |
| **Dos marcas ámbar flotan en el vacío** durante la obra | Van en `hull`, pero la popa que pintan llega después, con `engines` | Pasarlas a `engines` |
| «PUENTE» **se monta sobre el nombre** de la tercera escolta | El test solo mira las naves de la escolta, no sus nombres | Llevarlo hacia proa, donde tampoco lo aprietan las escoltas en el salto |
| «ACADEMIA» y «PUENTE» salen **cortados en el visor del encargo** | `PICK_BOX` empieza en y = 68 | Bajar los dos |
| Una fila de ventanas del primer piso se dibuja **encima de la cubierta de proa** | `systems` se pinta después del casco, y ese canto queda tapado | Limitar las ventanas de `t1` |
| Las torretas pisan el canto del segundo piso, y las marcas de proa, el de su cubierta | Están justo en el escalón | Separarlas |

Los cambios exactos en `ciudadela()`:

```js
// las bahías, hacia fuera; la primera es la que señala el letrero
const bays = [
  { x: 560, y: 111, w: 180, h: 36, s: 1 }, { x: 560, y: -147, w: 180, h: 36, s: -1 },
  { x: 980, y: 114, w: 180, h: 36, s: 1 }, { x: 980, y: -150, w: 180, h: 36, s: -1 },
];

// engines: las marcas de popa, con la popa
engines: join(e, slab(aft, { b: 11, t: 1, seed: 122, rim: 1.6 }),
  only(both((s) => paint(side([[166, -100], [184, -114], [184, -100], [166, -86]], s), 0.38)))),

// hull: el último only(…) se queda solo con las marcas de proa
only(both((s) => paint(side([[1436, -73], [1458, -62], [1458, -46], [1436, -54]], s), 0.42))),

// systems: las ventanas de t1 y las torretas de los costados
windows(t1, 10, 132, (x) => x < 460 || (x > 1200 && x < 1250)),
both((s) => [[600, 98, 0.55], [780, 98, 0.55], [960, 98, 0.55], [1110, 98, 0.55]].map(([x, y, k]) => turret(x, s * y, k, 2)).join('')),
```

Y los `at` y `to` de la tabla de salas, y la matrícula, que en el boceto es `04`.

## Qué se cambia

| Archivo | Cambio |
|---|---|
| `public/js/ui/flagship-hulls.js` | `ciudadela()` en `HULLS`, corregida. Todo lo que usa ya está importado |
| `public/js/config.js` | `ciudadela:{name:'Ciudadela'}` al final de `FLAGSHIP_HULLS`, y una novedad |
| `src/alliance.js` | `'ciudadela'` al final de `FLAGSHIP_HULLS`, en el mismo orden que en `config.js` (lo exige un test) |
| `public/js/ui/flagship-view.js` | Su frase en `HULL_LINE` y, si aún lo dice, el texto «los tres dan lo mismo» |
| `test/flagship-*.test.js` | Las listas de cascos y los tests nuevos |
| `docs/plan-nave-insignia.md` | La fila de la Ciudadela |

**No se toca** `flagship-kit.js`, `flagship-art.js` (monta todo lo que haya en `HULL_IDS`), los precios, las salas ni la base de datos: `alliance_flagship.hull` es texto y se valida en el Worker. Tampoco la rejilla de pestañas, así que no hace falta `build:css`. El APK abre la web desplegada: no hay que regenerarlo.

## Fases

Las fases 1 a 3 van en **un solo PR**. Por separado no sirven: los tests recorren `FLAGSHIP_HULLS`, así que con el dibujo en `HULLS` pero sin registrarlo en `config.js` pasan en verde sin mirarlo; y al registrarlo fallan los que tienen la lista escrita.

### Fase 1 — El dibujo

1. Copiar `ciudadela()` a `HULLS`, detrás del último casco, con su comentario, y aplicar las correcciones.
2. Si no se ha hecho ya con otro casco, cambiar «los tres cascos» por «los cascos» en los comentarios.

### Fase 2 — Ofrecerla

1. `config.js` y `src/alliance.js`: añadir la clave en los dos.
2. `HULL_LINE.ciudadela`: «Un acorazado escalonado como un zigurat, con el Puente en lo más alto y cuatro bahías en los costados.»
3. En `orderPanel`, si aún dice «los tres»: «Elige su casco: **todos** dan lo mismo, solo cambia cómo se ve. No se puede cambiar después.» Así no hay que volver a contarlos.
4. La novedad (ver «Decisiones»).

### Fase 3 — Tests

- **Se actualizan:**
  - `flagship-server.test.js`: la lista exacta.
  - `flagship-view.test.js`, «el encargo»: el mapa de nombres y, si toca, `/todos dan lo mismo/`.
  - `flagship-view.test.js`, «encendida», si nadie lo ha hecho antes: que cada casco salga en **alguna** novedad de tipo `flagship`, no por fuerza en `flagship-2026-12`.
- **Ya valen solos** los que recorren `FLAGSHIP_HULLS`: etapas, niveles, toberas, ventanas, letreros, peso, holograma y Puente.
- **Si no está ya,** añadir el test del visor del encargo («cada casco cabe…»), que está entero en `docs/plan-goleta.md`.
- **Tres nuevos** en `flagship-art.test.js`. Los dos primeros valen para todos los cascos y fallan con el boceto sin corregir:

```js
import { hullParts } from '../public/js/ui/flagship-hulls.js';

test('los letreros de las salas no pisan los nombres de la escolta', () => {
  const escort = ['Ana', 'Luis', 'Sierra', 'Mara', 'Leo'].map((name) => ({ name, card: card('halcon', 'home') }));
  for (const hull of HULLS) for (const jump of [null, { to: 'canopo' }]) {
    const svg = flagshipArt(here(hull, all(5)), { escort, jump });
    const names = [...svg.matchAll(/<text x="(\d+)" y="(\d+)"[^>]*fill="#94a3b8">([^<]+)</g)].map(([, x, y, t]) => [+x, +x + t.length * 9.2, +y - 10, +y + 2]);
    assert.equal(names.length, 5);
    for (const k of FLAG_ROOM_IDS) {
      const [, x, y, t] = roomOf(svg, k).match(/<text x="(\d+)" y="(-?\d+)"[^>]*>([^<]+)</), w = t.length * 10.4 / 2, ty = +y + FLAG_H / 2;
      assert.ok(!names.some(([x0, x1, y0, y1]) => +x + w > x0 && +x - w < x1 && ty > y0 && ty - 11 < y1), `${hull}: ${t} pisa un nombre`);
    }
  }
});

test('las bahías del Hangar se abren al vacío, no contra el casco', () => {
  for (const hull of HULLS) {
    const shapes = hullShapes(flagshipArt(here(hull)));
    for (const b of hullParts(hull).bays) {
      const y = b.s < 0 ? b.y - 10 : b.y + b.h + 10;
      for (const x of [b.x + 10, b.x + b.w / 2, b.x + b.w - 10]) assert.ok(!shapes.some((p) => inside(p, x, y)), `${hull}: la bahía de ${b.x},${b.y} se abre contra el casco`);
    }
  }
});

test('ciudadela: cada nivel del Hangar abre una de sus cuatro bahías, y el quinto enciende los focos', () => {
  const open = (lv) => count(roomOf(flagshipArt(here('ciudadela', { hangar: { lv, pot: 0 } })), 'hangar').replace(/<g class="fs-ghost".*?<\/g>/g, ''), /class="fs-bay"/g);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(open), [0, 1, 2, 3, 4, 4]);
});
```

### Fase 4 — Verla en la app

En móvil (360–390 px), iPad y escritorio:

- **Encargo:** la pestaña, el visor con los cuatro letreros enteros, su frase y el contrato con «tipo Ciudadela».
- **Obra:** las cuatro etapas. En la de motores no debe haber ninguna marca suelta a popa.
- **Botada:** las salas a 0, a medias y al máximo; de camino, con escolta y en el salto. Con nombres largos en la escolta, que ninguno llegue a «PUENTE» (el test usa nombres cortos).
- **Hangar:** naves cambiando de casco en las cuatro bahías.
- **Puente a nivel 3:** el holograma, con los pisos reconocibles.

### Fase 5 — Cierre

- `docs/plan-nave-insignia.md`: la fila de la Ciudadela en la tabla de «El casco», y los textos que aún digan «los tres».
- Marcar este plan como **Hecho**, con la fecha.
- Al fusionar a `main` se despliega solo.

## Decisiones

1. **La novedad.** Una nueva, conjunta para los tres cascos (`flagship-hulls-2026-12`). Editar `flagship-2026-12` no avisaría a quien ya la vio: cada partida guarda los `id` recibidos (`core/log.js`).
2. **La matrícula.** `01`, como en todos los cascos que la llevan. El `04` del boceto era su número en la galería de propuestas.

La rejilla de pestañas ya no es una decisión: se queda en `grid-cols-3`. Con cuatro cascos deja 3 + 1; con los seis, 3 + 3. Si al final la Ciudadela fuera la única nueva, `grid-cols-2 sm:grid-cols-4` quedaría mejor, y esas clases ya están en `tailwind.css`.

## Riesgos

- **Una app abierta con la versión anterior** no conoce el casco: dibuja una Pica y el chat dice «de tipo desconocido» hasta que se recarga. No se pierde nada. Se acepta, porque dura lo que tarda en actualizarse.
- **No tiene vuelta atrás fácil.** Cuando una alianza la encargue, quitar el casco del juego la convertiría en una Pica. Si hubiera que retirarla, se quita del encargo pero se deja el dibujo.
- **La galería y el juego no coincidirán**, porque las correcciones no están en `docs/bocetos/insignias/`. Manda este plan.
