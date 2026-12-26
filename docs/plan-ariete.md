# Ariete: un casco nuevo para la nave insignia

Añadir **Ariete** a los cascos que el fundador puede elegir al encargar la nave insignia. Da exactamente lo mismo que los demás (salas, niveles, ventajas y precios): solo cambia cómo se ve. Las naves ya encargadas conservan su casco y no hay migración.

Este documento es el plan. **Hecho** (25 de diciembre de 2026), junto con la Goleta y la Ciudadela: los tres cascos entraron a la vez, en el orden Goleta, Ariete y Ciudadela. La novedad que los anuncia, conjunta, queda guardada para más adelante en `docs/plan-nave-insignia.md`. Se ha visto en la app en local, en móvil, iPad y escritorio: el encargo, el contrato, las cuatro etapas, la nave botada con las salas al máximo y el Puente. El hangar lleno y el salto, solo en el dibujo.

## La nave

El dibujo está en `docs/bocetos/goleta-ariete/cascos.mjs` (`ariete()`), y `ariete.svg`, al lado, lo enseña terminado.

- **Forma:** la proa es un martillo blindado de banda a banda, con seis placas de choque y un arco de escudo por delante. Detrás, un cuello con los depósitos a la vista y un bloque de popa con dos motores enormes y uno pequeño. Es el único con la proa más ancha que el centro.
- **Clave:** `ariete`; **nombre:** `Ariete`; **matrícula pintada:** `01`.
- **Etapas de la obra:** la quilla pone la espina; el casco, el martillo, las placas, el cuello con sus depósitos y el bloque de popa; los motores, la popa y las tres toberas; los sistemas encienden ventanas, torretas, toberas y **el escudo**.

| Sala | Dónde | Letrero `at` | Apunta a `to` | Piezas por nivel |
|---|---|---|---|---|
| Hangar | Una bahía en cada punta del martillo | (1406, 178) | (1380, 148) | Bahía, brazos, bahía, brazos y focos |
| Academia | En el cuello | (880, −128) | (850, −78) | Dos parejas de módulos en los vanos entre depósitos y, al final, uno grande sobre el eje |
| Astrometría | Terraza de popa | (410, 178) | (410, 70) | Dos telescopios, sensores, interferómetro y radomo |
| Puente | Centro del martillo | (1180, −128) | (1322, −38) | `bridge(1384, 0, 0.94)` |

Con la Academia a 0, los vanos del cuello se ven vacíos: es a propósito, para que se note crecer.

**Medido en el ensayo**, con planeta y cinco escoltas: **932 elementos (tope 950)**, 113 KB (tope 180), 13 animaciones (tope 15) y 4 KB de holograma (tope 16). Es el casco con menos margen de elementos: cualquier detalle nuevo tiene que ir dentro de un `<path>` que ya exista.

## Qué se cambia

| Archivo | Cambio |
|---|---|
| `public/js/ui/flagship-kit.js` | Una pieza nueva, `tank` (depósito a presión). Usa degradados que ya existen |
| `public/js/ui/flagship-hulls.js` | `ariete()` en `HULLS` y `tank` en el `import` |
| `public/js/config.js` | `ariete:{name:'Ariete'}` al final de `FLAGSHIP_HULLS`, y una novedad |
| `src/alliance.js` | `'ariete'` al final de `FLAGSHIP_HULLS`, en el mismo orden que en `config.js` (lo exige un test) |
| `public/js/ui/flagship-view.js` | Su frase en `HULL_LINE` y, si aún lo dice, el texto «los tres dan lo mismo» |
| `test/flagship-*.test.js` | Las listas de cascos y los tests nuevos |
| `docs/plan-nave-insignia.md` | La fila del Ariete |

**No se toca** `flagship-art.js` (monta todo lo que haya en `HULL_IDS`), los precios, las salas ni la base de datos: `alliance_flagship.hull` es texto y se valida en el Worker. No hay clases de Tailwind nuevas, así que no hace falta `build:css`. El APK abre la web desplegada: tampoco hay que regenerarlo.

## Fases

Las fases 1 a 3 van en un solo PR: en cuanto el casco está en `HULLS` y en `config.js`, los tests exigen lo demás.

### Fase 1 — El dibujo

1. Copiar `tank` de `cascos.mjs` a `flagship-kit.js`, antes de «las piezas de las salas». Las copias de `f`, `INK`, `VOID`… del boceto no se llevan: ya están allí.
2. Copiar `ariete()` a `HULLS`, detrás del último casco, con su comentario. `ribs`, `steps` y `steel` ya están en el archivo.
3. Si no se ha hecho ya con otro casco, cambiar «los tres cascos» por «los cascos» en los comentarios.

### Fase 2 — Ofrecerlo

1. `config.js` y `src/alliance.js`: añadir la clave en los dos.
2. `HULL_LINE.ariete`: «Un martillo blindado con su escudo por delante, un cuello de depósitos a la vista y dos motores enormes a popa.»
3. En `orderPanel`, si aún dice «los tres»: «Elige su casco: **todos** dan lo mismo, solo cambia cómo se ve. No se puede cambiar después.»
4. La novedad (ver «Decisiones»).

### Fase 3 — Tests

- **Se actualizan** las listas de cascos de `flagship-server.test.js` y `flagship-view.test.js` y, si es el primero de los nuevos, los otros dos cambios que explica la fase 3 de `docs/plan-goleta.md`: el texto «todos dan lo mismo» y que cada casco salga en alguna novedad de tipo `flagship`.
- **Ya valen solos** los que recorren `FLAGSHIP_HULLS`: etapas, niveles, toberas, ventanas, letreros, bahías, peso, holograma y Puente.
- **Si no está ya,** añadir el test del visor del encargo («cada casco cabe…»), que está entero en `docs/plan-goleta.md`.
- **Uno nuevo** en `flagship-art.test.js`:

```js
test('ariete: el escudo solo se enciende con los sistemas, y la Academia llena los huecos entre los depósitos', () => {
  const shield = /M1491 -156C1565 -104 1565 104 1491 156/;
  assert.doesNotMatch(flagshipArt({ hull: 'ariete', rooms: rooms({ lv: 3, pot: 50 }) }), shield);
  assert.match(flagshipArt(here('ariete')), shield);
  // niveles 1 y 2, una pareja de módulos en los vanos; el 3, el módulo del eje
  const mods = (lv) => count(roomOf(flagshipArt(here('ariete', { academy: { lv, pot: 0 } })), 'academy'), /fill="#fcd34d" fill-opacity="\.09"/g);
  assert.deepEqual([0, 1, 2, 3].map(mods), [0, 2, 4, 5]);
});
```

### Fase 4 — Verlo en la app

En móvil (360–390 px), iPad y escritorio:

- **Encargo:** la pestaña, el visor con el escudo entero por la derecha, su frase y el contrato con «tipo Ariete».
- **Obra:** las cuatro etapas. Hasta los sistemas no hay escudo.
- **Botada:** las salas a 0, a medias y al máximo; de camino, con escolta y en el salto. Mirar la quinta escolta con un Arca, el casco más ancho: pasa justo por encima del martillo.
- **Hangar:** una nave cambiando de casco dentro de cada punta del martillo.
- **Puente a nivel 3:** el holograma, con el martillo reconocible.

### Fase 5 — Cierre

- `docs/plan-nave-insignia.md`: la fila del Ariete en la tabla de «El casco», y los textos que aún digan «los tres».
- Marcar este plan como **Hecho**, con la fecha.
- Al fusionar a `main` se despliega solo.

## Si va después de otro casco

Los planes de la Goleta, el Ariete y la Ciudadela tocan las mismas líneas: mejor hacerlos **uno detrás de otro**, no en ramas a la vez. El orden de las pestañas, la rejilla, los textos y la novedad conjunta están explicados en `docs/plan-goleta.md`, «Si se juntan varios cascos».

## Decisiones

1. **La novedad.** `flagship-hulls-2026-12`, conjunta para los tres cascos, que se publicará más adelante. Una novedad que ya se ha publicado no se vuelve a avisar aunque se edite (`core/log.js` guarda los `id` vistos).
2. **El nombre.** «Ariete» no choca con nada, pero entre los cascos de los jugadores hay un Yunque: por eso no se llama Martillo.
3. **La matrícula.** `01`, como en todos los cascos que la llevan.

## Riesgos

- **El tope de elementos.** Quedan 18. Si algún día la escolta o el planeta ganan detalle, este será el primer casco que falle el test de peso. Lo más fácil de recortar son los depósitos (cinco elementos cada uno) o las seis placas de choque.
- **Una app abierta con la versión anterior** no conoce el casco: dibuja una Pica y el chat dice «de tipo desconocido» hasta que se recarga. No se pierde nada. Se acepta, porque dura lo que tarda en actualizarse.
- **No tiene vuelta atrás fácil.** Cuando una alianza lo encargue, quitar el casco del juego lo convertiría en una Pica. Si hubiera que retirarlo, se quita del encargo pero se deja el dibujo.
