// La decisión al comparar con la nube (lib/sync.js, docs/plan-urgentes.md, punto 2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { conflictPlan, parseLink, syncPlan } from '../public/js/lib/sync.js';

const at = (o) => syncPlan({ srvRev: 10, linked: true, linkRev: 10, dirty: false, empty: false, ...o });

test('la nube sigue en tu versión: sin cambios tuyos nada, con cambios se suben', () => {
  assert.equal(at({}), 'same');
  assert.equal(at({ dirty: true }), 'push');
});

test('otro dispositivo escribió: sin cambios tuyos se adopta, con cambios se pregunta', () => {
  assert.equal(at({ srvRev: 11 }), 'adopt');
  // antes se adoptaba también aquí, y lo marcado sin conexión se perdía sin aviso
  assert.equal(at({ srvRev: 11, dirty: true }), 'ask');
});

test('primera vez con esta cuenta en el dispositivo, y cuenta nueva', () => {
  assert.equal(at({ linked: false, srvRev: 11 }), 'ask');
  assert.equal(at({ linked: false, srvRev: 11, empty: true }), 'adopt');
  assert.equal(at({ srvRev: 0 }), 'push');
  assert.equal(at({ srvRev: 0, linked: false }), 'push');
});

test('una subida que choca: lo automático cede, lo tuyo pregunta', () => {
  assert.equal(conflictPlan({ dirty: false }), 'adopt');
  assert.equal(conflictPlan({ dirty: true }), 'ask');
});

test('el enlace guardado: los de antes, sin dirty, cuentan como sin cambios', () => {
  assert.deepEqual(parseLink('{"user":"u1","rev":7}'), { user: 'u1', rev: 7, dirty: false });
  assert.deepEqual(parseLink('{"user":"u1","rev":7,"dirty":true}'), { user: 'u1', rev: 7, dirty: true });
  assert.equal(parseLink('nope'), null);
  assert.equal(parseLink(null), null);
  assert.equal(parseLink('{"rev":3}'), null);
  assert.deepEqual(parseLink('{"user":"u1","rev":-2}'), { user: 'u1', rev: 0, dirty: false });
});
