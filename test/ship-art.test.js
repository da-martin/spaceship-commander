// El dibujo de la nave (ui/ship-art.js): todas las escenas salen bien formadas; en el
// salto va a la mitad de tamaño, en dos capas, y la de la nave se inclina con perspectiva
// para que la proa quede lejos y la popa cerca.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HULLS } from '../public/js/config.js';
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
