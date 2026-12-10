// Curación al completar (docs/plan-impactos-tramos.md, fase 3): cada hábito o tarea cura solo el
// módulo de su área, si está construido. Los generales, los que golpea la amenaza, no se curan solos.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HEAL } from '../public/js/config.js';
import { healFor, onComplete, onUndo } from '../public/js/core/ship.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const hurt = () => fresh({ modules: { comms: { lv: 1, cond: 50 }, engines: { lv: 1, cond: 40 }, health: { lv: 1, cond: 60 }, craft: { lv: 0, cond: 30 } } });
const cond = (s, k) => s.ship.modules[k].cond;

test('lo que tiene área cura su módulo, con los puntos de esfuerzo', () => {
  const s = hurt();
  assert.deepEqual(healFor({ areas: ['Health'] }, 2), { k: 'health', n: 2 * HEAL });
  assert.equal(cond(s, 'health'), 60 + 2 * HEAL);
});

test('lo que no tiene área no cura nada, tampoco los módulos generales', () => {
  const s = hurt();
  assert.equal(healFor({ areas: [] }), null);
  assert.deepEqual([cond(s, 'comms'), cond(s, 'engines')], [50, 40]);
});

test('con el módulo de su área sin construir, tampoco; con dos áreas, el primero construido', () => {
  const s = hurt();
  assert.equal(healFor({ areas: ['Craft'] }), null);
  assert.equal(cond(s, 'craft'), 30);
  assert.equal(healFor({ areas: ['Craft', 'Health'] }).k, 'health');
});

test('completar y deshacer: la curación va y vuelve', () => {
  const s = hurt();
  const g = { ef: 1 };
  onComplete({ areas: ['Health'], diff: 'normal' }, g, '2026-11-14', 'habit');
  assert.deepEqual(g.heal, { k: 'health', n: HEAL });
  onUndo(g);
  assert.equal(cond(s, 'health'), 60);
  const g2 = { ef: 1 };
  onComplete({ areas: [], diff: 'normal' }, g2, '2026-11-14', 'habit');
  assert.equal(g2.heal, undefined);
  assert.equal(cond(s, 'engines'), 40);
});
