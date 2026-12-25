// El dibujo de la nave (ui/ship-art.js): todas las escenas salen bien formadas; en el
// salto va a la mitad de tamaño, en dos capas, y la de la nave se inclina con perspectiva
// para que la proa quede lejos y la popa cerca.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HULLS } from '../public/js/config.js';
import { refitArt } from '../public/js/ui/dock-art.js';
import { HULL_ART } from '../public/js/ui/hull-art.js';
import { flames } from '../public/js/ui/hull-kit.js';
import { JUMP_PERSP, JUMP_SCALE, JUMP_TILT, SHIP_SCALE, shipArt } from '../public/js/ui/ship-art.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const view = readFileSync(new URL('../public/js/ui/ship-view.js', import.meta.url), 'utf8');
const MODS = ['engines', 'bridge', 'comms', 'quarters', 'cargo', 'spirit', 'social', 'craft', 'health'];
const card = (scene, hull = 'faro') => ({
  scene, hull, system: 'madre', to: 'zeta', berths: 4,
  mods: Object.fromEntries(MODS.map((k) => [k, [2, 100]])),
});
const layers = (svg) => [...svg.matchAll(/<svg[^>]*>([\s\S]*?)<\/svg>/g)].map((m) => m[1]);
const groups = (s) => ({ open: (s.match(/<g[\s>]/g) || []).length, close: (s.match(/<\/g>/g) || []).length });

test('en el salto la nave va en dos capas (túnel detrás, nave delante) y en el resto en una sola', () => {
  const jump = shipArt(card('jump'));
  assert.match(jump, /^<div class="jump-art">/);
  assert.equal((jump.match(/<svg\b/g) || []).length, 2);
  // el túnel queda de fondo, oculto a lectores de pantalla; la nave lleva la etiqueta
  assert.match(jump, /<svg[^>]*aria-hidden="true"[^>]*>[\s\S]*class="tun/);
  assert.match(jump, /<svg[^>]*class="jump-ship" role="img" aria-label="Nave Faro de nivel 18 de \d+, saltando a otro sistema"/);
  for (const scene of ['home', 'away', 'orbit']) {
    const svg = shipArt(card(scene, 'faro'));
    assert.doesNotMatch(svg, /jump-art|jump-ship/, scene);
    assert.equal((svg.match(/<svg\b/g) || []).length, 1, scene);
    assert.match(svg, /role="img" aria-label="Nave Faro/, scene);
  }
});

test('en el salto la nave se dibuja a la mitad y la capa de la nave se inclina con perspectiva', () => {
  assert.equal(SHIP_SCALE, 0.65);
  assert.equal(JUMP_SCALE, 0.325);
  assert.equal(JUMP_SCALE, SHIP_SCALE / 2);
  const jump = shipArt(card('jump'));
  assert.match(jump, /scale\(0\.325\)/);
  assert.doesNotMatch(jump, /scale\(0\.65\)/);
  assert.match(shipArt(card('home')), /scale\(0\.65\)/);
  // CSS: las dos capas se superponen y solo la de la nave lleva la perspectiva y la inclinación
  assert.match(html, /\.jump-art\{position:relative;width:100%;aspect-ratio:1\/1;min-height:100%\}/);
  assert.match(html, /\.jump-art>svg\{position:absolute;inset:0;display:block;width:100%;height:100%\}/);
  assert.match(html, new RegExp(`\\.jump-ship\\{transform:perspective\\(var\\(--jump-persp,\\d+px\\)\\) rotateX\\(${JUMP_TILT}deg\\);transform-origin:50% 88%\\}`));
  // el panel pone la perspectiva según el lado mayor del recuadro
  assert.match(view, /--jump-persp/);
  assert.match(view, new RegExp(`JUMP_PERSP\\*Math\\.max\\(w,h\\)`));
  assert.ok(JUMP_PERSP > 1, 'la perspectiva se mide en múltiplos del recuadro');
});

test('todos los cascos y escenas: SVG bien formado, sin huecos y con los ids únicos y resueltos', () => {
  for (const hull of Object.keys(HULLS)) {
    for (const scene of ['home', 'away', 'orbit', 'jump']) {
      const svg = shipArt(card(scene, hull));
      assert.doesNotMatch(svg, /NaN|undefined/, `${hull} en ${scene}`);
      for (const layer of layers(svg)) {
        const g = groups(layer);
        assert.equal(g.open, g.close, `${hull} en ${scene}: <g> sin cerrar`);
      }
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length, `${hull} en ${scene}: id repetido`);   // las dos capas del salto no comparten ids
      for (const ref of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref[1]), `${hull} en ${scene}: falta #${ref[1]}`);
    }
  }
});

test('las toberas: blancas y con llama en marcha, oscuras y sin llama en el sistema y en el muelle', () => {
  const count = (svg, re) => (svg.match(re) || []).length;
  const LIT = /<ellipse[^>]*fill="#e6fdff"/g, DARK = /<ellipse[^>]*fill="#0e3a4a"/g, PLUME = /<path[^>]*fill="url\(#hkPlume\)"/g;
  for (const hull of Object.keys(HULLS)) {
    const n = HULL_ART[hull].jets.length;
    for (const scene of ['away', 'orbit', 'jump']) {
      const svg = shipArt(card(scene, hull));
      assert.deepEqual([count(svg, LIT), count(svg, DARK), count(svg, PLUME)], [n, 0, n], `${hull} en ${scene}`);
    }
    const other = hull === 'faro' ? 'halo' : 'faro';
    const dock = refitArt({ ...card('refit'), refit: { from: other, to: hull, p: 0.4 } });
    for (const svg of [shipArt(card('home', hull)), dock]) assert.deepEqual([count(svg, LIT), count(svg, DARK), count(svg, PLUME)], [0, n, 0], `${hull} parado`);
  }
});

test('la llama nace en la boca y se alarga con el nivel de Motores y en el salto', () => {
  // la punta y la base de la primera llama
  const reach = (lv, big) => { const [, base, tip] = flames([[150, 280, 20, 24, 40]], lv, big).match(/^<path d="M[\d.]+ ([\d.]+)Q[\d.]+ [\d.]+ [\d.]+ ([\d.]+)Q/); return [+base, +tip]; };
  assert.deepEqual([reach(0, 1), reach(5, 1), reach(5, 1.65)], [[277, 310], [277, 330], [277, 362.5]]);
});
