// El carácter de cada casco (docs/plan-naves.md, fase 7): sus frases en la bitácora.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HULLS, THREATS } from '../public/js/config.js';
import { onAccepted } from '../public/js/core/missions.js';
import { hullHit, hullSays, VOICE } from '../public/js/core/voice.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const all = (v) => [...v.leave, ...v.back, ...v.report, ...v.aboard, ...Object.values(v.hits || {}).flat(), ...Object.values(v.blocks || {}).flat()];

test('cada casco tiene frases al zarpar, al volver, en el informe y al llegar a bordo; los nuevos, también impactos y bloqueos', () => {
  assert.deepEqual(Object.keys(VOICE), Object.keys(HULLS));
  for (const [id, v] of Object.entries(VOICE)) {
    for (const k of ['leave', 'back', 'report', 'aboard']) assert.ok(v[k]?.length >= 2, `${id}: ${k}`);
    if (id === 'faro') { assert.equal(v.hits, undefined); continue; }   // el Faro usa las de siempre
    for (const t of Object.keys(THREATS)) {
      assert.ok(v.hits[t]?.length, `${id}: impacto de ${t}`);
      assert.ok(v.blocks[t]?.length, `${id}: bloqueo de ${t}`);
      for (const h of v.hits[t]) assert.match(h, /\{m\}/, `${id}: ${h}`);
      for (const b of v.blocks[t]) assert.doesNotMatch(b, /\{m\}/, `${id}: ${b}`);
    }
  }
});

test('solo usan los huecos que existen y no citan las películas', () => {
  for (const [id, v] of Object.entries(VOICE)) for (const t of all(v)) {
    for (const [, k] of t.matchAll(/\{([^}]*)\}/g)) assert.ok(['m', 'en', 'de', 'a'].includes(k), `${id}: {${k}}`);
    assert.doesNotMatch(t, /cofrad|especia|navegante|nostromo|replicante|endurance|arrakis|halc[oó]n milenario/i, `${id}: ${t}`);
  }
});

test('con un casco nuevo, la mitad de los impactos son suyos y la otra mitad los de siempre', () => {
  const s = fresh();
  s.ship.hull = 'arca';
  const own = new Set(VOICE.arca.hits.pirates), seen = { own: 0, base: 0 };
  for (let i = 0; i < 400; i++) own.has(hullHit('pirates', THREATS.pirates.hits)) ? seen.own++ : seen.base++;
  assert.ok(seen.own > 150 && seen.base > 150, JSON.stringify(seen));
  // el Faro, siempre las de siempre
  s.ship.hull = 'faro';
  for (let i = 0; i < 50; i++) assert.ok(THREATS.pirates.hits.includes(hullHit('pirates', THREATS.pirates.hits)));
});

test('al volver, el sistema en el que se está; al zarpar, una entrada callada en la bitácora', () => {
  const s = fresh();
  s.ship.hull = 'tridente';
  for (let i = 0; i < 20; i++) assert.doesNotMatch(hullSays('back'), /\{|\}/);
  s.ship.system = 'canopo';
  const lines = new Set(Array.from({ length: 40 }, () => hullSays('back')));
  assert.ok(lines.has('Desde el puente, las luces de Canopo parecen una ciudad bajo la lluvia.'), [...lines].join(' | '));
  assert.ok(lines.has('El Tridente vuelve a Canopo. Alguien deja una luz encendida en la cocina para los que hacen guardia.'), [...lines].join(' | '));
  onAccepted({ id: 'c', kind: 'open', topic: 'Rescate' });
  const e = s.ship.log.at(-1);
  assert.equal(e.title, 'Zarpas: misión Rescate');
  assert.ok(VOICE.tridente.leave.includes(e.lines[0]));
  assert.equal(e.seen, true);
  assert.equal(e.read, true);
});
