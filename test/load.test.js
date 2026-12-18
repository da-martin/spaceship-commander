import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, setState, FAILED_KEY, KEY } from '../public/js/store.js';
import { on } from '../public/js/core/events.js';

// localStorage en memoria para el test.
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
};

test('una partida que no se puede leer se conserva aparte y avisa', () => {
  mem.clear();
  mem.set(KEY, 'no-json');
  const calls = [];
  on('loadFailed', (x) => calls.push(x));
  const s = load();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].raw, 'no-json');
  // la copia fallida se guarda aparte
  assert.equal(mem.get(FAILED_KEY), 'no-json');
  // load() abre una partida vacía
  assert.equal(s.tasks.length, 0);
  // el guardado siguiente no pisa la copia fallida
  setState(s);
  save();
  assert.equal(mem.get(FAILED_KEY), 'no-json');
  assert.ok(mem.get(KEY)); // la nueva partida se guarda en KEY
});

test('una partida válida se carga sin avisar', () => {
  mem.clear();
  mem.set(KEY, JSON.stringify({ tasks: [], habits: [], projects: [] }));
  const calls = [];
  on('loadFailed', (x) => calls.push(x));
  const s = load();
  assert.equal(calls.length, 0);
  assert.equal(mem.has(FAILED_KEY), false);
  assert.ok(s);
});
