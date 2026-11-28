// Poda del historial (core/history.js): la partida no crece sin fin y lo que se
// cuenta del pasado no cambia.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HABIT_LOG_DAYS, HIST_DAYS } from '../public/js/config.js';
import { daysDone, hasHistory, streak } from '../public/js/core/habits.js';
import { pruneHistory } from '../public/js/core/history.js';
import { projTaskCount } from '../public/js/core/projects.js';
import { cleanDays } from '../public/js/core/rewards.js';
import { processDays } from '../public/js/core/day.js';
import { normState } from '../public/js/store.js';
import { kindLock } from '../public/js/lib/taskhero-map.js';
import { addDays, todayStr } from '../public/js/util.js';
import { clock, seed, fresh, restore, clone } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const task = (id, doneOn, extra = {}) => ({ id, title: id, done: !!doneOn, ...(doneOn ? { doneOn, grant: { mc: 10, res: null, ef: 1, day: doneOn } } : {}), areas: [], diff: 'normal', priority: 0, projectId: null, createdAt: 0, ...extra });
const habit = (log, extra = {}) => ({ id: 'h' + Math.random(), title: 'H', type: 'daily', areas: [], diff: 'normal', log, createdAt: 0, ...extra });
const ago = (n) => addDays(todayStr(), -n);

test('las tareas hechas hace tiempo se van, y se siguen contando', () => {
  const s = fresh();
  s.projects.push({ id: 'p1', name: 'Mudanza', due: null, hideTasks: false, createdAt: 0 });
  s.tasks.push(task('vieja', ago(HIST_DAYS + 1)), task('reciente', ago(HIST_DAYS)), task('abierta', null, { dueDate: ago(400) }),
    task('sin-fecha', null, { done: true }), task('del-proyecto', ago(90), { projectId: 'p1' }), task('pendiente-proyecto', null, { projectId: 'p1' }));
  s.focus.lines.push({ id: 'l1', kind: 'task', ref: 'vieja' }, { id: 'l2', kind: 'task', ref: 'abierta' });
  assert.deepEqual(projTaskCount('p1'), { done: 1, total: 2 });
  assert.equal(pruneHistory(), 3);
  assert.deepEqual(s.tasks.map((x) => x.id), ['reciente', 'abierta', 'pendiente-proyecto']);
  assert.equal(s.cmd.stats.tasksPast, 3);
  assert.deepEqual(projTaskCount('p1'), { done: 1, total: 2 });   // el proyecto sigue igual
  assert.deepEqual(s.focus.lines.map((l) => l.id), ['l2']);
  assert.equal(pruneHistory(), 0);
});

test('lo que cada hábito guarda para deshacer se queda solo para los días recientes', () => {
  const s = fresh();
  const h = habit({ [ago(HIST_DAYS + 1)]: 1, [ago(3)]: 1 }, { g: { [ago(HIST_DAYS + 1)]: { mc: 5, ef: 1 }, [ago(3)]: { mc: 5, ef: 1 } } });
  s.habits.push(h);
  pruneHistory();
  assert.deepEqual(Object.keys(h.g), [ago(3)]);
  assert.equal(Object.keys(h.log).length, 2);   // los días se guardan más
});

test('los días de un hábito de hace más de un año pasan a un contador; la racha y los méritos no cambian', () => {
  const s = fresh();
  const log = {};
  for (let i = 0; i < 500; i++) log[ago(i)] = i % 50 === 7 ? 0 : 1;
  const h = habit(log, { type: 'monthly', mdays: [14] });
  s.habits.push(h);
  const before = { days: daysDone(h), streak: streak(h) };
  pruneHistory();
  assert.ok(Object.keys(h.log).every((k) => k >= ago(HABIT_LOG_DAYS)));
  assert.ok(h.past > 0);
  assert.deepEqual({ days: daysDone(h), streak: streak(h) }, before);
});

test('un negativo conserva su última caída, aunque sea antigua', () => {
  const s = fresh();
  const h = habit({ [ago(700)]: 2, [ago(600)]: 1 }, { type: 'neg' });
  s.habits.push(h);
  const clean = cleanDays(h);
  pruneHistory();
  assert.deepEqual(Object.keys(h.log), [ago(600)]);
  assert.equal(cleanDays(h), clean);
  assert.equal(kindLock(h), 'neg');
  const g = habit({}, { past: 3 });
  assert.equal(hasHistory(g), true);
  assert.equal(kindLock(g), 'pos');
});

test('se poda al cambiar de día', () => {
  const s = fresh();
  s.ship.lastTick = ago(2);
  s.tasks.push(task('vieja', ago(100)));
  processDays();
  assert.equal(s.tasks.length, 0);
  assert.equal(s.cmd.stats.tasksPast, 1);
});

test('la partida guarda los contadores', () => {
  const s = fresh();
  s.projects.push({ id: 'p1', name: 'P', due: null, hideTasks: false, createdAt: 0, donePast: 4 });
  s.habits.push(habit({}, { past: 12 }), habit({}, { past: 'x' }));
  s.cmd.stats.tasksPast = 30;
  const n = normState(clone(s));
  assert.equal(n.projects[0].donePast, 4);
  assert.equal(n.habits[0].past, 12);
  assert.equal('past' in n.habits[1], false);
  assert.equal(n.cmd.stats.tasksPast, 30);
  assert.equal('donePast' in normState({ projects: [{ id: 'p', name: 'P' }] }).projects[0], false);
});
