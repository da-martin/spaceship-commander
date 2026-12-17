// Sobrecarga de la nave (fase 4 del plan sin tramos diarios).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CRUISE_PTS, OVERLOAD_PTS, OVERLOAD_WEAR } from '../public/js/config.js';
import { addOverload, nextOverloadAt, overloadHits, overloadPts, undoOverload } from '../public/js/core/overload.js';
import { pickLeg } from '../public/js/core/route.js';
import { grantTask, revokeTask } from '../public/js/core/rewards.js';
import { addEffort, mod } from '../public/js/core/ship.js';
import { normOverload, normShip } from '../public/js/store.js';
import { clock, seed, fresh, clone, restore } from './helpers.js';

const D = '2026-11-14', Y = '2026-11-13';
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);

const mission = (over = {}) => ({ id: 'm1', kind: 'open', mid: 'exp-nebulosa', topic: 'Exploración', diff: 'normal', quota: 100, progress: 0,
  reward: { mc: 100, mats: {} }, acceptedOn: D, ...over });
const task = (id, diff = 'normal') => ({ id, title: id, diff, areas: [] });
const member = (role = 'engineer', over = {}) => ({ id: over.id || role, name: 'Tripulante ' + role, role, lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });

test('constantes y normalización de la sobrecarga', () => {
  assert.equal(CRUISE_PTS, 10);
  assert.equal(OVERLOAD_PTS, 10);
  assert.equal(OVERLOAD_WEAR, 5);
  assert.deepEqual(normOverload(undefined), { day: D, pts: 0, hits: [] });
  assert.deepEqual(normOverload({ day: D, pts: 25.556, hits: [{ k: 'engines', n: 4, l: 'log1', r: 0 }] }),
    { day: D, pts: 25.56, hits: [{ k: 'engines', n: 4, l: 'log1', r: 0 }] });
  assert.deepEqual(normOverload({ day: 'ayer', pts: -2, hits: 'x' }), { day: D, pts: 0, hits: [] });
  assert.equal(normOverload({ day: D, pts: 20, hits: 1 }).hits.length, 1);   // número de antes o simple
  assert.deepEqual(normOverload({ day: D, pts: 20, hits: [{ k: 'spirit', n: 5 }] }).hits, [{ k: null, n: 0 }]);   // nunca un módulo de área
  assert.deepEqual(normShip(null).overload, { day: D, pts: 0, hits: [] });
  // un día antiguo se conserva al cargar y se reinicia de forma diferida al consultarlo
  assert.deepEqual(normShip({ overload: { day: Y, pts: 25, hits: [{ k: 'engines', n: 5 }] } }).overload,
    { day: Y, pts: 25, hits: [{ k: 'engines', n: 5 }] });
});

test('primer golpe a los 20 pts de avance en misión del día y luego uno cada 10, con rotación', () => {
  const s = fresh({ modules: { engines: { lv: 1 }, cargo: { lv: 1 } } });
  s.ship.contract = mission();
  addEffort(10, D);
  assert.equal(overloadPts(), 10);
  assert.equal(overloadHits(), 0);
  assert.equal(nextOverloadAt(), 20);
  assert.equal(mod('engines').cond, 100);
  assert.equal(mod('cargo').cond, 100);
  addEffort(9.5, D);
  assert.deepEqual([overloadPts(), overloadHits()], [19.5, 0]);
  addEffort(0.5, D);
  assert.deepEqual([overloadPts(), overloadHits()], [20, 1]);
  assert.equal(mod('engines').cond, 95);
  assert.equal(mod('cargo').cond, 100);
  assert.equal(nextOverloadAt(), 30);
  const e = s.ship.log.at(-1);
  assert.equal(e.title, 'Golpe de sobrecarga');
  assert.equal(e.kind, 'wear');
  assert.match(e.lines[0], /Motores −5 % por sobrecarga/);
  addEffort(10, D);
  assert.deepEqual([overloadPts(), overloadHits(), mod('cargo').cond], [30, 2, 95]);
  addEffort(10, D);
  assert.deepEqual([overloadPts(), overloadHits(), mod('engines').cond], [40, 3, 90]);
});

test('Ingeniería reduce el desgaste de la sobrecarga', () => {
  const s = fresh({ modules: { engines: { lv: 1 } } });
  s.ship.contract = mission();
  s.ship.crew = [member('engineer', { lv: 1 })];
  addOverload(20, D);
  assert.equal(overloadHits(), 1);
  assert.equal(mod('engines').cond, 100 - Math.round(OVERLOAD_WEAR * (1 - 0.25)));   // 5 × 0,75 = 4
});

test('la sobrecarga no detiene la misión: al cruzar el umbral la misión se completa con normalidad', () => {
  const s = fresh({ modules: { engines: { lv: 1 } } });
  s.ship.contract = mission({ quota: 20 });
  const xs = Array.from({ length: 10 }, (_, i) => task('t' + i, 'hard'));
  s.tasks.push(...xs);
  for (const x of xs) grantTask(x);
  assert.equal(s.ship.contract, null);
  assert.equal(s.cmd.stats.missions, 1);
  assert.deepEqual([overloadPts(), overloadHits(), mod('engines').cond], [20, 1, 95]);
  const titles = s.ship.log.map((e) => e.title);
  assert.ok(titles.includes('Golpe de sobrecarga'));
  assert.ok(titles.some((t) => /Misión .* completada/.test(t)));
  assert.ok(titles.indexOf('Golpe de sobrecarga') < titles.findIndex((t) => /Misión .* completada/.test(t)));
});

test('deshacer el avance del mismo día revierte el golpe, el módulo y la rotación', () => {
  const s = fresh({ modules: { engines: { lv: 1 } } });
  s.ship.contract = mission();
  const before = clone(s.ship);
  const xs = Array.from({ length: 10 }, (_, i) => task('t' + i, 'hard'));
  s.tasks.push(...xs);
  for (const x of xs) grantTask(x);
  assert.deepEqual([overloadPts(), overloadHits(), mod('engines').cond], [20, 1, 95]);
  for (const x of [...xs].reverse()) revokeTask(x);
  s.ship.activity = {}; before.activity = {};
  assert.deepEqual(s.ship, before);   // módulo, rotación, bitácora, fatiga y sobrecarga exactos
});

test('el repaso de ayer no sobrecarga hoy, el medidor se reinicia al día siguiente y el daño se queda', () => {
  const s = fresh({ modules: { engines: { lv: 1 } } });
  s.ship.contract = mission({ acceptedOn: Y });
  const x = task('a', 'hard'); s.tasks.push(x);
  grantTask(x, Y);
  assert.equal(s.ship.contract.progress, 2);
  assert.equal(overloadPts(), 0);
  assert.equal(mod('engines').cond, 100);
  addOverload(20, D);
  assert.deepEqual([overloadPts(), overloadHits(), mod('engines').cond], [20, 1, 95]);
  undoOverload(20, Y);   // deshacer otro día no toca el medidor de hoy
  assert.equal(overloadPts(), 20);
  clock('2026-11-15T10:00:00');
  assert.deepEqual([overloadPts(), overloadHits()], [0, 0]);
  assert.equal(s.ship.overload.day, '2026-11-15');
  assert.equal(mod('engines').cond, 95);   // lo dañado ayer no se repara solo por cambiar de día
  undoOverload(20, D);   // el deshacer de ayer ya no revierte el golpe
  assert.equal(mod('engines').cond, 95);
});

test('sin módulos generales construidos el golpe se cuenta pero no daña ni ensucia la bitácora', () => {
  const s = fresh();
  s.ship.contract = mission();
  const logs = s.ship.log.length;
  addEffort(20, D);
  assert.deepEqual([overloadPts(), overloadHits(), s.ship.rot], [20, 1, 0]);
  assert.equal(s.ship.log.length, logs);
  for (const k of Object.keys(s.ship.modules)) assert.equal(s.ship.modules[k].cond, 100);
});

test('la caja de sobrecarga solo muestra el próximo golpe, sin la explicación', async () => {
  const { readFile } = await import('node:fs/promises');
  const view = await readFile(new URL('../public/js/ui/ship-view.js', import.meta.url), 'utf8');
  const box = view.slice(view.indexOf('function overloadBox()'), view.indexOf('// Rasgos'));
  assert.match(box, /Próximo golpe de sobrecarga/);
  assert.doesNotMatch(box, /son de crucero|Cada golpe quita/);
});

test('los atajos y maniobras que suman avance también cuentan para la sobrecarga', () => {
  const s = fresh({ modules: { engines: { lv: 1 } } });
  s.ship.contract = mission({ quota: 30, route: { legs: [
    { kind: 'direct', base: 10, len: 10, done: false },
    { kind: null, base: 10, len: 10, done: false },
    { kind: null, base: 10, len: 10, done: false },
  ], at: 0, pick: ['direct', 'short', 'mine'] } });
  addEffort(18, D);
  assert.deepEqual([overloadPts(), overloadHits(), mod('engines').cond], [18, 0, 100]);
  pickLeg('short');   // Maniobra arriesgada: +2 de avance
  assert.equal(s.ship.contract.progress, 20);
  assert.deepEqual([overloadPts(), overloadHits(), mod('engines').cond], [20, 1, 95]);
});
