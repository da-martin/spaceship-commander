// Lista de sistemas del esquema de la nave (ui/systems-list.js): empieza plegada, con el
// estado medio de los módulos construidos, y al desplegarse enseña cada módulo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODS } from '../public/js/config.js';
import { SYS_ORDER, hurtSystems, shipSystems, systemsHealth } from '../public/js/ui/systems-list.js';

const ship = (over = {}) => Object.fromEntries(SYS_ORDER.map((k) => [k, { lv: 0, cond: 100, ...over[k] }]));
const rows = (html) => [...html.matchAll(/data-slot="([a-z]+)"/g)].map((m) => m[1]);

test('el estado medio solo cuenta los módulos construidos', () => {
  assert.equal(systemsHealth(ship()), null);
  assert.equal(systemsHealth(ship({ bridge: { lv: 2, cond: 80 }, engines: { lv: 1, cond: 45 } })), 63);   // 62,5
  assert.equal(systemsHealth(ship({ cargo: { lv: 3, cond: 0 } })), 0);
});

test('por defecto la lista está plegada: solo la fila de Sistemas con la barra del estado medio', () => {
  const html = shipSystems(ship({ bridge: { lv: 2, cond: 80 }, engines: { lv: 1, cond: 40 } }));
  assert.deepEqual(rows(html), []);
  assert.match(html, /data-sys-toggle aria-expanded="false" aria-controls="shipSysList"/);
  assert.match(html, new RegExp(`aria-label="Sistemas: estado medio 60 por ciento\\. 2 necesitan reparación; el peor, ${MODS.engines.name}, al 40 por ciento\\. Ver cada sistema"`));
  assert.match(html, /style="width:60%;background:#f59e0b"/);
  assert.match(html, /<div id="shipSysList" class="[^"]*\bhidden"/);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('sin ningún módulo construido, la fila dice «sin mejoras» en vez de la barra', () => {
  const html = shipSystems(ship());
  assert.match(html, /aria-label="Sistemas: sin mejoras\. Ver cada sistema"/);
  assert.doesNotMatch(html, /width:\d+%/);
});

test('desplegada enseña cada módulo, en el orden de la nave, con su nivel y su estado', () => {
  const html = shipSystems(ship({ bridge: { lv: 2, cond: 80 }, health: { lv: 5, cond: 100 } }), true);
  assert.match(html, /data-sys-toggle aria-expanded="true"/);
  assert.match(html, /Ocultar cada sistema/);
  assert.doesNotMatch(html, /<div id="shipSysList" class="[^"]*\bhidden"/);
  assert.deepEqual(rows(html), SYS_ORDER);
  assert.match(html, new RegExp(`aria-label="${MODS.bridge.name}, nivel 2 de 5, estado 80 por ciento, necesita reparación\\. Abrir ficha"`));
  assert.match(html, new RegExp(`aria-label="${MODS.health.name}, nivel 5 de 5, estado 100 por ciento\\. Abrir ficha"`));
  assert.match(html, new RegExp(`aria-label="${MODS.cargo.name}, sin mejoras\\. Abrir ficha"`));
});

test('plegada, la llave inglesa avisa de lo que pide reparación, con el color del peor módulo', () => {
  const mods = ship({ bridge: { lv: 2, cond: 80 }, engines: { lv: 1, cond: 45 }, cargo: { lv: 3, cond: 100 }, comms: { lv: 1, cond: 90 }, social: { lv: 0, cond: 10 } });
  assert.deepEqual(hurtSystems(mods), ['engines', 'bridge', 'comms']);   // los no construidos no cuentan
  const html = shipSystems(mods);
  assert.match(html, /data-sys-worst="engines" class="[^"]*border-amber-600/);   // 45 %: ámbar, aunque la media (79) sea verde
  assert.match(html, /style="width:79%;background:#10b981"/);
  assert.match(html, new RegExp(`aria-label="Sistemas: estado medio 79 por ciento\\. 3 necesitan reparación; el peor, ${MODS.engines.name}, al 45 por ciento\\. Ver cada sistema"`));
  // uno solo
  const one = shipSystems(ship({ health: { lv: 1, cond: 20 }, cargo: { lv: 2, cond: 100 } }));
  assert.match(one, /data-sys-worst="health" class="[^"]*border-red-700/);
  assert.match(one, new RegExp(`${MODS.health.name} necesita reparación, al 20 por ciento\\. Ver cada sistema`));
});

test('sin nada que reparar no sale la llave inglesa', () => {
  assert.doesNotMatch(shipSystems(ship({ bridge: { lv: 2, cond: 100 } })), /data-sys-worst/);
  assert.doesNotMatch(shipSystems(ship()), /data-sys-worst/);
});
