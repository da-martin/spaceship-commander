// Las misiones del tablón, plegadas y abiertas (docs/plan-tablon-ligero.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRAITS } from '../public/js/config.js';
import { offerCard } from '../public/js/ui/offer-card.js';

const offer = (o = {}) => ({ id: 'x1', topic: 'Minería', diff: 'hard', flavor: 'Marcar una concesión minera', quota: 30, pay: '585 ¢ + 1 ⬡',
  traits: ['regen', 'weakspot'], expiry: 'caduca en 2 días', today: false, length: 'corta · 3 tramos', threat: 'Amenaza: Piratas · un impacto', bonus: ['Ideal para tu Halcón · +8 % ¢'], debt: false, ...o });

test('plegada: lo que sirve para comparar, sin detalles ni botones de aceptar o descartar', () => {
  const h = offerCard(offer());
  for (const t of ['MINERÍA', 'Marcar una concesión minera', 'caduca en 2 días', TRAITS.regen.name, TRAITS.weakspot.name, '30 puntos', '585 ¢ + 1 ⬡']) assert.ok(h.includes(t), t);
  for (const t of [TRAITS.regen.desc, 'Amenaza', 'Ideal para', '3 tramos', 'data-offer=', 'data-drop=']) assert.ok(!h.includes(t), t);
  assert.match(h, /aria-expanded="false"/);
});

test('abierta: la amenaza, qué hace cada rasgo, los bonus y los dos botones', () => {
  const h = offerCard(offer(), { open: true });
  for (const t of [TRAITS.regen.desc, TRAITS.weakspot.desc, 'Amenaza: Piratas', 'Ideal para tu Halcón', '3 tramos', 'data-offer="x1"', 'data-drop="x1"', 'Aceptar y zarpar']) assert.ok(h.includes(t), t);
  assert.match(h, /aria-expanded="true" aria-controls="offerBody-x1"/);
  assert.equal(h.split(TRAITS.regen.name).length, 2, 'el nombre del rasgo no sale dos veces');
});

test('descartar pide el segundo toque; con deuda se puede abrir, pero no zarpar', () => {
  assert.ok(!offerCard(offer(), { open: true }).includes('¿Seguro?'));
  assert.ok(offerCard(offer(), { open: true, drop: true }).includes('¿Seguro? Descartar'));
  const h = offerCard(offer({ debt: true }), { open: true });
  assert.ok(h.includes('Deuda pendiente') && !h.includes('data-offer="') && h.includes('data-drop='));
});

test('casos raros: sin rasgos o con uno desconocido, caduca hoy, y un capítulo de una partida antigua', () => {
  for (const traits of [undefined, [], ['noexiste']]) for (const open of [false, true]) assert.doesNotMatch(offerCard(offer({ traits }), { open }), /undefined|noexiste/);
  assert.match(offerCard(offer({ today: true, expiry: 'caduca hoy' })), /text-amber-300">caduca hoy/);
  const h = offerCard(offer({ chapter: 2, title: '<b>Eco</b>' }), { open: true });
  assert.ok(h.includes('HISTORIA · CAPÍTULO 2') && h.includes('&lt;b&gt;Eco') && !h.includes('data-drop=') && !h.includes('caduca'));
});

test('la cabecera es un botón sin otros botones dentro', () => {
  const h = offerCard(offer(), { open: true }), head = h.slice(h.indexOf('<button'), h.indexOf('</button>'));
  assert.equal(head.split('<button').length, 2);
});

// actions.js no se puede importar sin DOM: se lee.
test('aceptar zarpa al primer toque y descartar conserva su confirmación', () => {
  const src = readFileSync(new URL('../public/js/ui/actions.js', import.meta.url), 'utf8');
  const fn = (n) => { const a = src.indexOf(`export function ${n}(`); return src.slice(a, src.indexOf('\n}', a)); };
  assert.ok(!src.includes('offerSailing'));
  assert.match(fn('acceptOffer'), /contractFrom\(o\)/);
  assert.match(fn('discardOffer'), /if\(offerDiscarding!==id\)\{ offerDiscarding=id; render\(\); return; \}/);
});

test('la ayuda del tablón va en un desplegable y no promete que la paga suba con la espera', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const a = html.indexOf('<details id="boardHelp"'); assert.ok(a > 0);
  assert.ok(html.slice(a, html.indexOf('</details>', a)).includes('Las misiones llegan con la señal'));
  assert.ok(!html.includes('cuanto más esperan, más pagan'));
});
