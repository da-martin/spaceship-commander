// El interior del Puente de la nave insignia (ui/bridge-art.js): cada nivel añade una pieza que se
// ve, lo que falta va en discontinuo y los datos son los de la alianza.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAGSHIP_HULLS, MODS } from '../public/js/config.js';
import { BRIDGE_SCREENS, bridgeFresh, bridgeMap, bridgeWall, storyDone } from '../public/js/core/flagship.js';
import { SYSTEMS } from '../public/js/systems.js';
import { bridgeScene, whereTxt } from '../public/js/ui/bridge-art.js';
import { flagHolo, flagshipArt } from '../public/js/ui/flagship-art.js';

const T = 1e12, H = 36e5;
const count = (s, re) => (s.match(re) || []).length;
const src = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const card = (scene, cond = 90, o = {}) => ({ name: '', hull: 'halcon', system: 'umbral', scene, berths: 2, mods: Object.fromEntries(Object.keys(MODS).map((k) => [k, [1, cond]])), ...o });
const flag = (hull, lv) => ({ hull, launchedAt: 1, arrivesAt: null, rooms: { build: { lv: 4 }, hangar: { lv: 2 }, academy: { lv: 1 }, nav: { lv: 0 }, bridge: { lv } } });
const ally = (o = {}) => ({ id: 'a1', system: 'umbral', story: {}, routes: ['umbral'], jump: null, ...o });
const FLEET = [{ name: 'Ana', me: true, card: card('home') }, { name: 'Luis', card: card('away', 64) }, { name: 'Sierra', card: card('jump', 20, { to: 'canopo' }) }, { name: 'Leo', card: null }];
const scene = (lv, o = {}) => bridgeScene({ lv, map: bridgeMap(ally(), T), fleet: FLEET, flag: flag('lanza', lv), label: 'Pica · nivel 4/16', system: 'umbral', ...o });
function wellFormed(svg, what) {
  assert.doesNotMatch(svg, /undefined|NaN|\[object/, what);
  assert.equal(count(svg, /<g[\s>]/g), count(svg, /<\/g>/g), `${what}: <g> sin cerrar`);
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${what}: ids repetidos`);
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), `${what}: falta ${ref}`);
}

test('cada nivel del Puente se distingue: la mesa, las pantallas y el holograma', () => {
  const at = [1, 2, 3].map((lv) => { const s = scene(lv); wellFormed(s, `nivel ${lv}`); return s; });
  assert.deepEqual(at.map((s) => count(s, /class="br-screen"/g)), [0, 4, 4]);
  assert.deepEqual(at.map((s) => count(s, /class="br-holo"/g)), [0, 0, 1]);
  // lo que falta, en discontinuo y con el nivel que lo trae; al máximo, nada
  assert.deepEqual(at.map((s) => count(s, /class="br-off"/g)), [BRIDGE_SCREENS + 1, 1, 0]);
  assert.match(at[0], /Pantallas · nivel 2/); assert.match(at[0], /Holograma · nivel 3/);
  assert.doesNotMatch(at[1], /Pantallas · nivel 2/); assert.match(at[1], /Holograma · nivel 3/);
  assert.match(at[2], />Pica · nivel 4\/16</);
  // la mesa está siempre, y el texto alternativo dice lo que hay
  for (const s of at) assert.match(s, />Sistema Madre</);
  assert.match(at[0], /aria-label="El interior del Puente a nivel 1: una mesa de mapas"/);
  assert.match(at[2], /mesa de mapas, una pared de pantallas con la flota y un holograma/);
});

test('las pantallas: qué hace cada nave y su estado, con los nombres escapados y sin nave si no hay tarjeta', () => {
  const s = scene(2);
  for (const t of ['>Ana<', '>en misión<', '>64 %<', '>saltando<', '>20 %<', '>Leo<', '>sin datos<']) assert.ok(s.includes(t), t);
  assert.equal(count(s, /class="br-idle"/g), BRIDGE_SCREENS - FLEET.length);
  const odd = scene(2, { fleet: [{ name: '<b>Un nombre larguísimo', card: card('home') }] });
  wellFormed(odd, 'nombre raro');
  assert.doesNotMatch(odd, /<b>/); assert.match(odd, /…</);
  assert.equal(whereTxt(card('home')), 'en el Umbral'.replace('el ', SYSTEMS.umbral.art));
  assert.equal(whereTxt(card('jump', 90, { to: 'canopo' })), 'saltando a Canopo');
});

test('la pared: tu nave la primera y las demás por orden de llegada, hasta seis', () => {
  const list = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'yo'].map((id) => ({ id }));
  assert.deepEqual(bridgeWall(list, 'yo').map((m) => m.id), ['yo', 'a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(bridgeWall(list.slice(0, 2), 'b').map((m) => m.id), ['b', 'a']);
});

test('la mesa de mapas: rutas conocidas, historias completadas y dónde está la alianza', () => {
  const zeta = Math.max(SYSTEMS.zeta.story.length, SYSTEMS.zeta.finale);
  const a = ally({ story: { zeta }, routes: ['umbral', 'zeta'] }), m = bridgeMap(a, T), at = (id) => m.nodes.find((n) => n.id === id);
  assert.deepEqual([at('zeta').done, at('zeta').known, at('umbral').here, at('canopo').known], [true, true, true, false]);
  assert.equal(storyDone({ story: { zeta: zeta - 1 } }, SYSTEMS.zeta), false);
  const s = scene(1, { map: m });
  assert.equal(count(s, /class="br-done"/g), 1);
  assert.equal(count(s, /class="br-here"/g), 1);
  assert.equal(count(s, /class="br-route"[^>]*stroke-dasharray/g), m.nodes.length - 2);
  // en el Sistema Madre y en pleno salto (en ninguno: a medio camino)
  assert.equal(bridgeMap(ally({ system: 'madre' }), T).home, true);
  const j = ally({ system: 'canopo', jump: { from: 'madre', to: 'canopo', arrivesAt: T + H } }), jm = bridgeMap(j, T);
  assert.equal(jm.jump, 'canopo'); assert.ok(!jm.home && jm.nodes.every((n) => !n.here));
  assert.equal(count(scene(1, { map: jm, system: null }), /class="br-here"/g), 1);
  assert.equal(bridgeMap(j, T + H).nodes.find((n) => n.id === 'canopo').here, true);   // al llegar
});

test('un sistema oculto no sale en la mesa hasta que la alianza lo conoce', () => {
  const hidden = Object.values(SYSTEMS).find((s) => s.hidden), has = (o) => bridgeMap(ally(o), T).nodes.some((n) => n.id === hidden.id);
  assert.equal(has({}), false);
  assert.ok(!scene(3).includes(hidden.name));
  assert.equal(has({ routes: [hidden.id] }), true);
  assert.equal(has({ system: hidden.id }), true);
  const all = scene(3, { map: bridgeMap(ally({ routes: Object.keys(SYSTEMS) }), T) });
  wellFormed(all, 'todos'); assert.ok(all.includes(hidden.name));
});

test('el holograma: cada casco con sus salas a su nivel, sin letreros', () => {
  for (const hull of Object.keys(FLAGSHIP_HULLS)) {
    const h = flagHolo(flag(hull, 1), 'x');
    assert.doesNotMatch(h, /undefined|NaN|<text|fs-ghost/, hull);
    assert.equal(count(h, /<g[\s>]/g), count(h, /<\/g>/g), hull);
    const off = (lv) => count(flagHolo(flag(hull, lv), 'x'), /fs-holo-off/g);
    assert.deepEqual([off(1) - off(2), off(2) - off(3)], [1, 1], hull);
    wellFormed(scene(3, { flag: flag(hull, 3) }), hull);
    // solo siluetas: ni planchas, ni ventanas, ni colores propios
    assert.doesNotMatch(h, /clipPath|url\(#|fs-win-row/, hull);
    assert.ok(h.length < 16 * 1024, `${hull}: ${h.length} de holograma`);
  }
});

test('por fuera, los niveles 2 y 3 del Puente se ven: ventanal encendido y cúpula, en todos los cascos', () => {
  for (const hull of Object.keys(FLAGSHIP_HULLS)) {
    const room = (lv) => flagshipArt(flag(hull, lv)).split('class="fs-room"').find((p) => p.startsWith(' data-room="bridge"'));
    const built = (lv) => room(lv).replace(/<g class="fs-ghost".*?<\/g>/g, '');
    const glass = (lv) => /class="fs-glass" [^>]*fill="url\(#fkGlass/.test(built(lv)) ? 1 : 0, dome = (lv) => /class="fs-dome" [^>]*fill="#0e3a4a"/.test(built(lv)) ? 1 : 0;
    assert.deepEqual([1, 2, 3].map(glass), [0, 1, 1], hull);
    assert.deepEqual([1, 2, 3].map(dome), [0, 0, 1], hull);
  }
});

test('el Puente recién mejorado sale desplegado una vez, por alianza y nivel', () => {
  assert.equal(bridgeFresh(null, 'a1', 0), false);
  assert.equal(bridgeFresh(null, 'a1', 1), true);
  assert.equal(bridgeFresh({ id: 'a1', lv: 1 }, 'a1', 1), false);
  assert.equal(bridgeFresh({ id: 'a1', lv: 1 }, 'a1', 2), true);
  assert.equal(bridgeFresh({ id: 'otra', lv: 3 }, 'a1', 1), true);
});

test('la página: la escena entera desde sm, y el botón del chat que lleva al Puente', () => {
  assert.match(src('index.html'), /\.fs-win\.fs-bridge\{aspect-ratio:auto;max-height:none;overflow-x:hidden\}/);
  assert.match(src('js/ui/alliance-chat.js'), /fl\.go==='bridge'\?'<button type="button" data-flag="bridge"/);
  assert.match(src('js/ui/flagship-view.js'), /if\(k==='bridge'\) return showBridge\(body\)/);
  assert.match(src('js/ui/alliance-view.js'), /open:\(\)=>showAllyTab\('flag'\)/);
});
