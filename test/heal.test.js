// Curación al completar (docs/plan-impactos-tramos.md, fase 3): cada hábito o tarea cura solo el
// módulo de su área, si está construido. Los generales, los que golpea la amenaza, no se curan solos.
// Mantenimiento añade desde la fase 2 de equilibrio una cura extra al módulo más dañado, con tope diario.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HEAL, MEDIC_EXTRA_DAY, SELFHEAL } from '../public/js/config.js';
import { healFor, onComplete, onUndo, selfHeal } from '../public/js/core/ship.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const hurt = () => fresh({ modules: { comms: { lv: 1, cond: 50 }, engines: { lv: 1, cond: 40 }, health: { lv: 1, cond: 60 }, craft: { lv: 0, cond: 30 } } });
const cond = (s, k) => s.ship.modules[k].cond;
const medic = (s, lv = 1) => { s.ship.crew = [{ id: 'm', name: 'Lina', role: 'medic', lv, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false }]; return s; };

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

test('la cura base de área sigue igual con Mantenimiento a bordo', () => {
  const s = medic(hurt(), 4);
  assert.deepEqual(healFor({ areas: ['Health'] }, 2), { k: 'health', n: 2 * HEAL });
  assert.equal(cond(s, 'health'), 60 + 2 * HEAL);
  assert.equal(cond(s, 'engines'), 40);
});

test('Mantenimiento cura extra al módulo más dañado, sea general o de área', () => {
  const s = medic(hurt(), 1);
  const g = { ef: 1 };
  onComplete({ areas: [], diff: 'normal' }, g, '2026-11-14', 'task');
  assert.equal(g.heal, undefined);
  assert.deepEqual(g.medic, { k: 'engines', n: 1, day: '2026-11-14' });
  assert.equal(cond(s, 'engines'), 41);
  assert.deepEqual(s.ship.roleDay, { day: '2026-11-14', pilot: 0, medic: 1 });
  // Con área: la base cura su módulo y la extra sigue yendo al más dañado.
  const g2 = { ef: 1 };
  onComplete({ areas: ['Health'], diff: 'normal' }, g2, '2026-11-14', 'habit');
  assert.deepEqual(g2.heal, { k: 'health', n: HEAL });
  assert.deepEqual(g2.medic, { k: 'engines', n: 1, day: '2026-11-14' });
  assert.equal(cond(s, 'health'), 60 + HEAL);
  assert.equal(cond(s, 'engines'), 42);
});

test('deshacer devuelve la cura extra y su contador diario', () => {
  const s = medic(hurt(), 2);
  const g = { ef: 1 };
  onComplete({ areas: [], diff: 'normal' }, g, '2026-11-14', 'task');
  assert.deepEqual(g.medic, { k: 'engines', n: 2, day: '2026-11-14' });
  assert.equal(cond(s, 'engines'), 42);
  assert.equal(s.ship.roleDay.medic, 2);
  onUndo(g);
  assert.equal(cond(s, 'engines'), 40);
  assert.equal(s.ship.roleDay.medic, 0);
});

test('Mantenimiento cura 1/2/3/4 puntos y tiene tope diario de 10', () => {
  assert.equal(MEDIC_EXTRA_DAY, 10);
  for (const [lv, n] of [[1, 1], [2, 2], [3, 3], [4, 4]]) {
    const s = medic(hurt(), lv);
    const g = { ef: 1 };
    onComplete({ areas: [], diff: 'normal' }, g, '2026-11-14', 'task');
    assert.deepEqual(g.medic, { k: 'engines', n, day: '2026-11-14' }, `nivel ${lv}`);
  }
  // 8 puntos ya curados: el nivel 4 solo puede sumar los 2 que faltan.
  const s = medic(hurt(), 4);
  s.ship.roleDay = { day: '2026-11-14', pilot: 0, medic: 8 };
  const g = { ef: 1 };
  onComplete({ areas: [], diff: 'normal' }, g, '2026-11-14', 'task');
  assert.deepEqual(g.medic, { k: 'engines', n: 2, day: '2026-11-14' });
  assert.equal(s.ship.roleDay.medic, MEDIC_EXTRA_DAY);
  const before = cond(s, 'engines');
  const g2 = { ef: 1 };
  onComplete({ areas: [], diff: 'normal' }, g2, '2026-11-14', 'task');
  assert.equal(g2.medic, undefined);
  assert.equal(cond(s, 'engines'), before);
});

test('el tope de Mantenimiento se reinicia al día siguiente', () => {
  const s = medic(fresh({ modules: { comms: { lv: 1, cond: 10 }, engines: { lv: 1, cond: 30 } } }), 2);
  s.ship.roleDay = { day: '2026-11-14', pilot: 0, medic: MEDIC_EXTRA_DAY };
  clock('2026-11-15T10:00:00');
  const g = { ef: 1 };
  onComplete({ areas: [], diff: 'normal' }, g, '2026-11-15', 'task');
  assert.deepEqual(g.medic, { k: 'comms', n: 2, day: '2026-11-15' });
  assert.deepEqual(s.ship.roleDay, { day: '2026-11-15', pilot: 0, medic: 2 });
});

test('la Enfermería cura 2 puntos de estado al día por nivel efectivo al módulo más dañado', () => {
  assert.equal(SELFHEAL, 2);
  for (const [lv, n] of [[1, 2], [2, 4], [3, 6], [4, 8], [5, 10]]) {
    const s = fresh({ modules: { bridge: { lv: 1, cond: 50 }, health: { lv, cond: 100 } } });
    selfHeal();
    assert.equal(cond(s, 'bridge'), 50 + n, `nivel ${lv}`);
  }
  const s = fresh({ modules: { bridge: { lv: 1, cond: 80 }, health: { lv: 5, cond: 50 } } });   // nivel efectivo 2,5
  selfHeal();
  assert.equal(cond(s, 'health'), 55);
});
