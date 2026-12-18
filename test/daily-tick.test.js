import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { KEY, state } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

// localStorage en memoria, contando los guardados de partida.
const mem = new Map();
let saves = 0;
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { if (k === KEY) saves++; mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
};
// ui/weeks.js llama matchMedia al importar.
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

afterEach(restore);

const { dailyTick } = await import('../public/js/features/review.js');

// Con la ventana abierta el intervalo llama a dailyTick cada minuto: el día
// solo se procesa una vez (el segundo llamado no guarda ni reprocesa).
test('dailyTick solo procesa el día una vez', () => {
  clock('2026-11-14T10:00:00'); seed();
  fresh();
  dailyTick();
  assert.equal(saves, 1);
  assert.equal(state.ship.lastTick, '2026-11-13');
  dailyTick();
  assert.equal(saves, 1);   // no vuelve a guardar
  assert.equal(state.ship.lastTick, '2026-11-13');
});
