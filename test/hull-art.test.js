// Dibujos de los cascos (docs/plan-naves.md, fase 4): todos los cascos tienen todas sus piezas,
// las piezas crecen con el nivel y el SVG sale bien formado con cualquier nivel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HULLS } from '../public/js/config.js';
import { HULL_ART, HULL_THUMB } from '../public/js/ui/hull-art.js';
import { bells, flames } from '../public/js/ui/hull-kit.js';

const parts = ['jets', 'hull', 'bridge', 'comms', 'quarters', 'cargo', 'pods', 'podAt', 'outline'];
const tags = (s) => ({ open: (s.match(/<g[\s>]/g) || []).length, close: (s.match(/<\/g>/g) || []).length });

test('cada casco tiene su miniatura para el Muelle', () => {
  assert.deepEqual(Object.keys(HULL_THUMB), Object.keys(HULLS));
  for (const [id, thumb] of Object.entries(HULL_THUMB)) {
    assert.equal(typeof thumb, 'string', id);
    assert.doesNotMatch(thumb, /undefined|NaN/, id);
    assert.match(thumb, /"F"/, `${id}: falta el relleno`);
    // se dibuja sin <defs> y dentro de otros SVG (el Muelle, la escolta de la insignia)
    assert.doesNotMatch(thumb, /url\(|\sid=/, `${id}: sin degradados`);
    assert.equal(tags(thumb).open, tags(thumb).close, `${id}: <g> sin cerrar`);
  }
});

test('cada casco del catálogo tiene su dibujo con todas las piezas', () => {
  assert.deepEqual(Object.keys(HULL_ART), Object.keys(HULLS));
  for (const [id, H] of Object.entries(HULL_ART)) {
    for (const k of parts) assert.ok(H[k] !== undefined, `${id}: ${k}`);
    // la escena del muelle (ui/dock-art.js): dónde está cada cápsula, a babor o a estribor
    assert.equal(H.podAt.length, 4, id);
    assert.ok(H.podAt[0][0] < 150 && H.podAt[1][0] > 150 && H.podAt[2][0] < 150 && H.podAt[3][0] > 150, id);
    assert.match(H.outline, /^M[\d .,MLHVZAaz-]+$/, id);
  }
});

test('con cualquier nivel salen números y etiquetas cerradas', () => {
  for (const [id, H] of Object.entries(HULL_ART)) {
    for (let lv = 0; lv <= 5; lv++) {
      const svg = [H.under || '', flames(H.jets, lv, 1.65), bells(H.jets, true), H.hull, H.bridge, H.comms(lv), H.quarters(2 + lv), H.cargo(lv), ...H.pods([lv, lv, lv, lv])].join('');
      assert.doesNotMatch(svg, /NaN|undefined/, `${id} nivel ${lv}`);
      const t = tags(svg);
      assert.equal(t.open, t.close, `${id} nivel ${lv}: <g> sin cerrar`);
      assert.equal(H.pods([lv, lv, lv, lv]).length, 4, id);
      for (const j of H.jets) assert.ok(j.length === 5 && j.every(Number.isFinite), `${id}: tobera`);
    }
  }
});

test('las piezas crecen con el nivel: un ojo de buey por litera', () => {
  for (const [id, H] of Object.entries(HULL_ART)) {
    // el módulo y, dentro, una ventana por litera
    for (let n = 2; n <= 7; n++) assert.equal((H.quarters(n).match(/<(circle|rect|path)\b/g) || []).length - 1, n, `${id}: ${n} literas`);
    assert.notEqual(H.cargo(0), H.cargo(5), `${id}: bodega`);
    assert.notEqual(H.comms(0), H.comms(5), `${id}: antena`);
    assert.notEqual(H.pods([0, 0, 0, 0]).join(''), H.pods([5, 5, 5, 5]).join(''), `${id}: cápsulas`);
  }
});

test('cada cápsula responde a su propio nivel, y solo al suyo', () => {
  for (const [id, H] of Object.entries(HULL_ART)) {
    const base = H.pods([0, 0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const up = H.pods([0, 1, 2, 3].map((k) => (k === i ? 5 : 0)));
      assert.deepEqual(up.map((p, k) => p !== base[k]), [0, 1, 2, 3].map((k) => k === i), `${id}: cápsula ${i}`);
    }
  }
});
