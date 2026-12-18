// Stats de casco (docs/plan-cascos-stats.md y docs/plan-equilibrio.md, fase 4):
// Blindaje en los impactos y Maniobra en el avance de misiones con cuota.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HIT, HULLS, WEAR_HABIT, WEAR_TASK } from '../public/js/config.js';
import { decayDay } from '../public/js/core/day.js';
import { addEffort, onUndo } from '../public/js/core/ship.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const D = '2026-11-14';
const mission = (over = {}) => ({
  id: 'm1', kind: 'open', mid: 'esc-magnate', topic: 'Escolta', flavor: 'x', diff: 'normal', size: 'mid', window: 6, quota: 60, progress: 0,
  reward: { mc: 480, mats: { ale: 2 } }, postedOn: '2026-11-12', threat: 'pirates',
  acceptedOn: D, acceptedAt: new Date('2026-11-14T10:00:00').getTime(),
  shield: { armed: false, wait: 0 }, heavy: false, hits: 0, blocked: 0, struck: 0, ...over,
});
const withHull = (id, modules = {}) => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 }, ...modules } });
  s.ship.hull = id; s.ship.hulls[id] = { worn: true };
  return s;
};
const cond = (s) => s.ship.modules.comms.cond;

test('Blindaje resta puntos al impacto normal y al fuerte, y lo dice la bitácora', () => {
  let s = withHull('bastion');
  s.ship.contract = mission();
  addEffort(6);   // con Maniobra −10 %, 6 × 0,9 = 5,4: cruza el impacto en 5
  assert.equal(cond(s), 100 - (HIT.normal - 3));
  let e = s.ship.log.at(-1);
  assert.equal(e.title, `Piratas: impacto en Antena −${HIT.normal - 3} %`);
  assert.ok(e.lines.includes(`Blindaje: absorbe 3 puntos (${HIT.normal} → ${HIT.normal - 3})`), e.lines.join(' | '));

  s = withHull('bastion');
  s.ship.contract = mission({ heavy: true });
  addEffort(6);
  assert.equal(cond(s), 100 - (2 * HIT.normal - 3));
  e = s.ship.log.at(-1);
  assert.ok(e.lines.includes(`Blindaje: absorbe 3 puntos (${2 * HIT.normal} → ${2 * HIT.normal - 3})`), e.lines.join(' | '));
});

test('un casco frágil suma puntos al impacto', () => {
  const s = withHull('halcon');
  s.ship.contract = mission();
  addEffort(5);
  assert.equal(cond(s), 100 - (HIT.normal + 2));
  const e = s.ship.log.at(-1);
  assert.ok(e.lines.includes(`Casco frágil: +2 puntos (${HIT.normal} → ${HIT.normal + 2})`), e.lines.join(' | '));
});

test('el blindaje nunca deja el impacto por debajo de 1', () => {
  const before = HULLS.faro.armor;
  HULLS.faro.armor = 99;
  try {
    const s = fresh({ modules: { comms: { lv: 1, cond: 100 } } });
    s.ship.contract = mission();
    addEffort(5);
    assert.equal(cond(s), 100 - 1);
    assert.ok(s.ship.log.at(-1).lines.includes(`Blindaje: absorbe ${HIT.normal - 1} puntos (${HIT.normal} → 1)`));
  } finally { HULLS.faro.armor = before; }
});

test('el blindaje no cambia el desgaste de hábitos fallados ni de tareas atrasadas', () => {
  const run = (hull) => {
    const s = fresh({ modules: { health: { lv: 1, cond: 100 }, craft: { lv: 1, cond: 100 } } });
    s.ship.hull = hull;
    s.habits.push({ id: 'h', title: 'Gym', type: 'daily', areas: ['Health'], log: {}, createdAt: 0 });
    s.tasks.push({ id: 't', title: 'Informe', dueDate: '2026-11-13', done: false, areas: ['Craft'], createdAt: 0 });
    const miss = { habits: 0, tasks: 0 };
    decayDay(D, miss);
    return [s.ship.modules.health.cond, s.ship.modules.craft.cond, miss.habits, miss.tasks];
  };
  assert.deepEqual(run('faro'), [100 - WEAR_HABIT, 100 - WEAR_TASK, 1, 1]);
  assert.deepEqual(run('bastion'), run('faro'));
  assert.deepEqual(run('halcon'), run('faro'));
});

test('Maniobra +10 % multiplica el avance de la misión y se apila con Motores', () => {
  const s = withHull('halcon');
  s.ship.contract = mission();
  const g = { ef: 0.5 };
  addEffort(0.5, D, g);
  assert.equal(g.cef, 0.55);
  assert.equal(s.ship.contract.progress, 0.55);

  // Motores 2 (+16 %) y Halcón (+10 %): 0,5 × 1,16 × 1,10 = 0,638 → 0,64.
  const t = withHull('halcon', { engines: { lv: 2, cond: 100 } });
  t.ship.contract = mission();
  const h = { ef: 0.5 };
  addEffort(0.5, D, h);
  assert.equal(h.cef, 0.64);
  assert.equal(t.ship.contract.progress, 0.64);

  // El Faro no tiene maniobra; el Arca pesa −5 %.
  const f = withHull('faro');
  f.ship.contract = mission();
  const fg = { ef: 0.5 }; addEffort(0.5, D, fg);
  assert.equal(fg.cef, 0.5);
  const slow = withHull('arca');
  slow.ship.contract = mission();
  const sg = { ef: 0.5 }; addEffort(0.5, D, sg);
  assert.equal(sg.cef, Math.round(0.5 * 0.95 * 100) / 100);
});

test('deshacer devuelve exactamente lo sumado con Maniobra', () => {
  const s = withHull('halcon');
  s.ship.contract = mission();
  const g = { ef: 0.5 };
  const cid = addEffort(0.5, D, g);
  assert.equal(g.cef, 0.55);
  onUndo({ ...g, c: cid, day: D });
  assert.equal(s.ship.contract.progress, 0);
});
