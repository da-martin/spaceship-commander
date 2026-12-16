// Fondos del dibujo de la nave (ui/scene-art.js), uno por escena: en el sistema, en órbita
// (capítulo de la historia), en misión y saltando (docs/plan-viajes.md, «La nave en pantalla»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SYSTEMS } from '../public/js/systems.js';
import { cornerPlanet, orbitBackdrop, shipBackdrop } from '../public/js/ui/scene-art.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const tags = (s) => ({ open: (s.match(/<g[\s>]/g) || []).length, close: (s.match(/<\/g>/g) || []).length });
const ids = Object.keys(SYSTEMS);

test('cada escena sale con etiquetas cerradas y sin huecos, en cada sistema', () => {
  for (const sys of ids) for (const scene of ['home', 'orbit', 'away', 'jump']) {
    const svg = shipBackdrop(scene, sys);
    assert.doesNotMatch(svg, /undefined|NaN/, `${scene} en ${sys}`);
    const t = tags(svg);
    assert.equal(t.open, t.close, `${scene} en ${sys}: <g> sin cerrar`);
  }
});

test('en órbita la nave avanza: la superficie del planeta pasa por debajo y las estrellas se mueven', () => {
  for (const sys of ids) {
    const svg = orbitBackdrop(sys);
    // la superficie, dentro del recorte del disco y dibujada dos veces para que el bucle no tenga corte
    const ground = svg.match(/<g clip-path="url\(#bigC-[a-z]+\)"><g class="orb-ground">([\s\S]*)<g transform="translate\(0 -300\)">([\s\S]*)<\/g><\/g><\/g>\s*<circle[^>]*fill="none"[^>]*\/>$/);
    assert.ok(ground, `${sys}: la superficie no se mueve`);
    assert.equal(ground[1], ground[2], `${sys}: las dos copias de la superficie no son iguales`);
    // las estrellas, también dos veces
    const stars = svg.match(/<g class="orb-stars">(.*?)<\/g>/);
    assert.ok(stars, `${sys}: las estrellas no se mueven`);
    assert.equal((stars[1].match(/<circle/g) || []).length, 16, sys);
  }
});

test('el planeta de esquina: uno por sistema, bien formado, con las ids sufijadas y el Madre de reserva', () => {
  for (const sys of ids) {
    const svg = cornerPlanet(sys, 'x');
    assert.doesNotMatch(svg, /undefined|NaN/, sys);
    const t = tags(svg);
    assert.equal(t.open, t.close, `${sys}: <g> sin cerrar`);
    assert.match(svg, new RegExp(`id="fsPlG-x"`), sys);
    assert.match(svg, new RegExp(`id="fsPlA-x"`), sys);
    assert.match(svg, new RegExp(`id="fsPlC-x"`), sys);
    assert.match(svg, /<circle [^>]*r="120"/, sys);
    // asoma desde el borde superior, en la esquina izquierda, con la superficie y la luz rotadas 90° horario
    assert.match(svg, /<g transform="translate\(70 -217\) scale\(\.62\) rotate\(90 -20 330\)">/, sys);
  }
  // un sistema desconocido cae al Sistema Madre; y dos sufijos distintos no comparten ids
  assert.equal(cornerPlanet('no-existe', 'x'), cornerPlanet('madre', 'x'));
  const a = cornerPlanet('canopo', 'a'), b = cornerPlanet('canopo', 'b');
  const ida = [...a.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const idb = [...b.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ida.every((i) => i.endsWith('-a')));
  assert.ok(idb.every((i) => i.endsWith('-b')));
  assert.ok(ida.every((i) => !idb.includes(i)));
});

// Una regla más específica que pone otra animación (.tun.fast) gana a `.tun{animation:none}`: con
// «reducir movimiento», las estelas rápidas del salto seguían moviéndose. Vale para todas las hojas.
test('con «reducir movimiento» no queda nada animado: tampoco lo que cambia de animación con dos clases', () => {
  const reduced = [...html.matchAll(/@media \(prefers-reduced-motion:reduce\)\{([^{]+)\{animation:none\}/g)].flatMap((m) => m[1].split(','));
  for (const c of ['.tun', '.tun.fast', '.jcore']) assert.ok(reduced.includes(c), c);
  const renamed = [...html.matchAll(/(\.[a-z][\w-]*\.[a-z][\w-]*)\{[^}]*animation-name:/g)].map((m) => m[1]);
  assert.ok(renamed.includes('.tun.fast') && renamed.includes('.fs-tun.fs-fast'), renamed.join(' '));
  for (const c of renamed) assert.ok(reduced.includes(c), `${c} se sigue animando con «reducir movimiento»`);
});

test('las capas de la órbita están animadas en index.html y se paran con «reducir movimiento»', () => {
  assert.match(html, /\.orb-ground\{animation:warp \d+s linear infinite\}/);
  assert.match(html, /\.orb-stars\{animation:warp \d+s linear infinite\}/);
  const reduced = [...html.matchAll(/@media \(prefers-reduced-motion:reduce\)\{([^{]+)\{animation:none\}/g)].flatMap((m) => m[1].split(','));
  for (const c of ['.warp', '.orb-ground', '.orb-stars']) assert.ok(reduced.includes(c), c);
});
