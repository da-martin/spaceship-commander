// El dibujo del muelle orbital (ui/dock-art.js): con cualquier casco, a la ida y a la vuelta,
// el SVG sale bien formado y con todos sus degradados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HULLS } from '../public/js/config.js';
import { refitArt } from '../public/js/ui/dock-art.js';
import { HULL_ART } from '../public/js/ui/hull-art.js';

const MODS = ['engines', 'bridge', 'comms', 'quarters', 'cargo', 'spirit', 'social', 'craft', 'health'];
const other = (id) => (id === 'faro' ? 'halo' : 'faro');
const scene = (from, to, back, p, lv = 2) => refitArt({
  system: 'madre', berths: 2 + lv,
  mods: Object.fromEntries(MODS.map((k) => [k, [lv, 100]])),
  refit: { from, to, back, p, was: 0.4 },
});
// El casco `id` dibujado entero: el nuevo a la ida, el de antes a la vuelta.
const dock = (id, back, p, lv) => (back ? scene(id, other(id), true, p, lv) : scene(other(id), id, false, p, lv));

test('el muelle con cada casco, a la ida y a la vuelta: SVG bien formado, ids únicos y resueltos', () => {
  for (const id of Object.keys(HULLS)) for (const back of [false, true]) for (const p of [0, 0.4, 1]) for (const lv of [0, 5]) {
    const svg = dock(id, back, p, lv), what = `${id}, ${back ? 'vuelta' : 'ida'} al ${p * 100} %, nivel ${lv}`;
    assert.doesNotMatch(svg, /NaN|undefined/, what);
    assert.equal((svg.match(/<g[\s>]/g) || []).length, (svg.match(/<\/g>/g) || []).length, `${what}: <g> sin cerrar`);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${what}: id repetido`);
    for (const ref of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref[1]), `${what}: falta #${ref[1]}`);
  }
});

test('la línea de la antena sale del pie de su mástil, y al cancelar se ve el contorno del casco nuevo', () => {
  for (const [id, H] of Object.entries(HULL_ART)) {
    const [x, y] = H.antAt || [150, 118];
    assert.ok(dock(id, false, 0.4).includes(`M${x} ${y} L${x + 34} ${y - 6}"`), `${id}: línea de la antena`);
    // el mástil llega de verdad hasta ahí
    assert.match(H.comms(2), new RegExp(`x1="${x}" y1="${y}"`), `${id}: pie del mástil`);
    assert.ok(scene(other(id), id, true, 0.4).includes(`d="${H.outline}"`), `${id}: contorno`);
  }
});

test('las cuatro cápsulas, separadas, quedan dentro del anillo, cada una con su brazo', () => {
  for (const id of Object.keys(HULLS)) {
    const svg = dock(id, false, 0.4), from = svg.indexOf('stroke-width="3" stroke-linecap="round"><line');
    const arms = [...svg.slice(from, svg.indexOf('</g>', from)).matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"\/>/g)];
    assert.equal(arms.length, 4, `${id}: un brazo por cápsula`);
    for (const [, , , x, y] of arms) assert.ok(Math.hypot(x - 150, y - 150) < 110, `${id}: la cápsula choca con el anillo`);
  }
});
