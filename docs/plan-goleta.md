# Goleta: un casco nuevo para la nave insignia

Añadir **Goleta** a los cascos que el fundador puede elegir al encargar la nave insignia. Da exactamente lo mismo que los demás (salas, niveles, ventajas y precios): solo cambia cómo se ve. Las naves ya encargadas conservan su casco y no hay migración.

Este documento es el plan. **Hecho** (25 de diciembre de 2026), junto con el Ariete y la Ciudadela: los tres cascos entraron a la vez, en el orden Goleta, Ariete y Ciudadela. La novedad que los anuncia, conjunta, queda guardada para más adelante en `docs/plan-nave-insignia.md`. Se ha visto en la app en local, en móvil, iPad y escritorio: el encargo, el contrato, las cuatro etapas, la nave botada con las salas al máximo y el Puente. El hangar lleno y el salto, solo en el dibujo.

## La nave

El dibujo está en `docs/bocetos/goleta-ariete/cascos.mjs` (`goleta()`), y `goleta.svg`, al lado, la enseña terminada.

- **Forma:** un casco esbelto, con cintura, y tres pares de velas solares inclinadas hacia la popa. El alcázar va a popa, el castillo a proa y un bauprés en la punta. Es la única con velas: no se confunde con ninguna.
- **Clave:** `goleta`; **nombre:** `Goleta`; **matrícula pintada:** `01`.
- **Etapas de la obra:** la quilla pone la espina y el bauprés; el casco, el cuerpo, el alcázar, la cubierta, las jarcias y los pies de los palos; los motores, la popa, las tres toberas y **las seis velas** (también la mueven); los sistemas encienden ventanas, toberas y el filo de las velas.

| Sala | Dónde | Letrero `at` | Apunta a `to` | Piezas por nivel |
|---|---|---|---|---|
| Hangar | Castillo de proa, una bahía por banda | (1300, 132) | (1300, 94) | Bahía, brazos, bahía, brazos y focos |
| Academia | A lo largo de la cubierta, entre los palos | (660, 178) | (690, 24) | Un módulo por nivel: centro, popa y proa |
| Astrometría | Castillo de proa, mirando al bauprés | (1180, −128) | (1236, −30) | Dos telescopios, sensores, interferómetro y radomo |
| Puente | Alcázar de popa | (236, −122) | (322, −46) | `bridge(356, 0, 0.98)` |

**Medido en el ensayo**, con planeta y cinco escoltas: 889 elementos (tope 950), 108 KB (tope 180), 13 animaciones (tope 15) y 4 KB de holograma (tope 16).

## Qué se cambia

| Archivo | Cambio |
|---|---|
| `public/js/ui/flagship-kit.js` | Dos piezas nuevas, `smooth` (silueta curva) y `sail` (vela solar), y los degradados `fkSail` y `fkSailD` en `KIT_DEFS` |
| `public/js/ui/flagship-hulls.js` | `goleta()` en `HULLS` y las dos piezas en el `import` |
| `public/js/config.js` | `goleta:{name:'Goleta'}` al final de `FLAGSHIP_HULLS`, y una novedad |
| `src/alliance.js` | `'goleta'` al final de `FLAGSHIP_HULLS`, en el mismo orden que en `config.js` (lo exige un test) |
| `public/js/ui/flagship-view.js` | Su frase en `HULL_LINE` y el texto «los tres dan lo mismo» |
| `test/flagship-*.test.js` | Las listas de cascos y los tests nuevos |
| `docs/plan-nave-insignia.md` | La fila de la Goleta |

**No se toca** `flagship-art.js` (monta todo lo que haya en `HULL_IDS`), los precios, las salas ni la base de datos: `alliance_flagship.hull` es texto y se valida en el Worker. No hay clases de Tailwind nuevas, así que no hace falta `build:css`. El APK abre la web desplegada: tampoco hay que regenerarlo.

## Fases

Las fases 1 a 3 van en un solo PR: en cuanto el casco está en `HULLS` y en `config.js`, los tests exigen lo demás.

### Fase 1 — El dibujo

1. Copiar `smooth` y `sail` de `cascos.mjs` a `flagship-kit.js`, antes de «las piezas de las salas», y el contenido de `SAIL_DEFS` a `KIT_DEFS`. Las copias de `f`, `pts`, `rng`, `INK`… del boceto no se llevan: ya están allí.
2. Copiar `goleta()` a `HULLS`, detrás del último casco, con su comentario.
3. Cambiar «los tres cascos» por «los cascos» en los comentarios de `flagship-kit.js`, `flagship-hulls.js`, `flagship-art.js`, `flagship-view.js` y `config.js`: así no hay que volver a contarlos.

### Fase 2 — Ofrecerla

1. `config.js` y `src/alliance.js`: añadir la clave en los dos.
2. `HULL_LINE.goleta`: «Un casco esbelto con tres pares de velas solares, el Puente a popa y el Hangar en el castillo de proa, detrás de un bauprés.»
3. En `orderPanel`: «Elige su casco: **todos** dan lo mismo, solo cambia cómo se ve. No se puede cambiar después.»
4. Una novedad nueva en `UPDATES`, `flagship-hulls-2026-12`, de tipo `flagship` (ver «Decisiones»).

### Fase 3 — Tests

- **Se actualizan tres** que dan por hecho que hay tres cascos:
  - `flagship-server.test.js`: la lista exacta.
  - `flagship-view.test.js`, «el encargo»: el mapa de nombres y `/todos dan lo mismo/`.
  - `flagship-view.test.js`, «encendida»: que cada casco salga en **alguna** novedad de tipo `flagship`, no por fuerza en `flagship-2026-12`.
- **Ya valen solos** los que recorren `FLAGSHIP_HULLS`: etapas, niveles, toberas, ventanas, letreros, bahías, peso, holograma y Puente.
- **Dos nuevos** en `flagship-art.test.js`. El primero nace de un fallo real: el visor del encargo cortaba el bauprés, y ningún test lo veía.

```js
test('cada casco cabe en el visor del encargo: ni la proa ni los letreros salen cortados', () => {
  const src = readFileSync(new URL('../public/js/ui/flagship-view.js', import.meta.url), 'utf8');
  const [x, y, w, h] = src.match(/PICK_BOX=\{x:(\d+),y:(\d+),w:(\d+),h:(\d+)\}/).slice(1).map(Number);
  for (const hull of HULLS) {
    const svg = flagshipArt(here(hull, all(5)));
    for (const [px, py] of hullShapes(svg).flat()) assert.ok(px >= x && px <= x + w && py + FLAG_H / 2 >= y && py + FLAG_H / 2 <= y + h, `${hull}: casco cortado en ${px},${py}`);
    for (const k of FLAG_ROOM_IDS) {
      const ty = +roomOf(svg, k).match(/<text x="\d+" y="(-?\d+)"/)[1] + FLAG_H / 2;
      assert.ok(ty - 10 >= y && ty + 10 <= y + h, `${hull}: letrero de ${k} cortado`);   // el texto y sus puntitos
    }
  }
});

test('goleta: las velas las ponen los motores, y se encienden con los sistemas', () => {
  const at = (lv) => flagshipArt({ hull: 'goleta', rooms: rooms({ lv, pot: 50 }) });
  const sails = (svg) => count(svg, /fill="url\(#fkSailD?-fs\)"/g);
  assert.deepEqual([0, 1, 2, 3].map((lv) => sails(at(lv))), [0, 0, 0, 6]);
  assert.doesNotMatch(at(3), /stroke="#cffafe" stroke-opacity="\.9"/);
  assert.equal(count(flagshipArt(here('goleta')), /stroke="#cffafe" stroke-opacity="\.9"/g), 6);
});
```

### Fase 4 — Verla en la app

En móvil (360–390 px), iPad y escritorio:

- **Encargo:** la pestaña, el visor con la nave entera, su frase y el contrato con «tipo Goleta».
- **Obra:** las cuatro etapas. En la de motores, las velas salen en trazos discontinuos entre las jarcias, ya puestas.
- **Botada:** las salas a 0, a medias y al máximo; de camino, con escolta y en el salto. Mirar las escoltas de arriba, que pasan cerca de las puntas de las velas.
- **Puente a nivel 3:** el holograma, con las velas reconocibles.

### Fase 5 — Cierre

- `docs/plan-nave-insignia.md`: la fila de la Goleta en la tabla de «El casco», y los textos que dicen «los tres».
- Marcar este plan como **Hecho**, con la fecha.
- Al fusionar a `main` se despliega solo.

## Si se juntan varios cascos

Los tres planes tocan las mismas líneas (las dos listas, el texto del encargo, la novedad y los tests), así que es mejor hacerlos **uno detrás de otro**, no en ramas a la vez.

- **Orden de las pestañas:** el de llegada; cada casco se añade al final de las dos listas.
- **Rejilla de pestañas:** se queda en `grid-cols-3`: cinco cascos dan 3 + 2 y seis, 3 + 3. Los tres planes la dejan igual.
- **Textos:** «todos dan lo mismo» sirve para cualquier número; lo cambia el primero que entre.
- **Novedad:** si salen a la vez, una sola que los nombre a todos.

## Decisiones

1. **La novedad.** Una nueva, conjunta para los tres cascos, que se publicará más adelante. Cada partida guarda los `id` que ya ha visto (`core/log.js`), así que editar `flagship-2026-12` no avisaría a quien ya la leyó.
2. **La matrícula.** `01`, como en todos los cascos que la llevan.

## Riesgos

- **Una app abierta con la versión anterior** no conoce el casco: dibuja una Pica y el chat dice «de tipo desconocido» hasta que se recarga. No se pierde nada. Se acepta, porque dura lo que tarda en actualizarse.
- **No tiene vuelta atrás fácil.** Cuando una alianza la encargue, quitar el casco del juego la convertiría en una Pica. Si hubiera que retirarla, se quita del encargo pero se deja el dibujo.
