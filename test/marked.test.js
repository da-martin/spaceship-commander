// Puntos de esfuerzo marcados cada día, con su valor completo (core/marked.js).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { markedOn, todayPtsText, trimMarked, markDay, unmarkDay } from '../public/js/core/marked.js';
import { grantTask, revokeTask, checkHabit, uncheckHabit, tapFree, untapFree, gainText } from '../public/js/core/rewards.js';
import { pastIn } from '../public/js/core/books.js';
import { on } from '../public/js/core/events.js';
import { normShip, normState } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

const D = '2026-11-14', Y = '2026-11-13';
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);

const tracked = [];
on('track', (x, kind, op, day, ef) => tracked.push([kind, op, ef]));
const task = (id, diff = 'normal', areas = []) => ({ id, title: id, diff, areas });

test('markDay suma los puntos al día y devuelve su valor completo', () => {
  fresh();
  assert.equal(markDay(D, 2), 2);
  assert.equal(markDay(D, 0.5), 0.5);
  assert.equal(markedOn(D), 2.5);
  unmarkDay(D, 2);
  assert.equal(markedOn(D), 0.5);
});

test('la línea de «Hoy» en Commander solo dice los puntos del día, sin porcentajes', () => {
  assert.equal(todayPtsText(0), '');
  assert.equal(todayPtsText(6), '6 pts hoy');
  assert.equal(todayPtsText(12.5), '12,5 pts hoy');
  assert.equal(todayPtsText(45), '45 pts hoy');
});

test('un día de 40 puntos de tareas normales paga los ¢, méritos y actividad de 40', () => {
  const s = fresh();
  for (let i = 0; i < 40; i++) grantTask(task('t' + i));
  assert.equal(markedOn(D), 40);
  assert.equal(s.ship.activity[D], 40);
  assert.equal(s.cmd.xp, 5 * 40);
  assert.equal(s.wallet.mc, 5 * 40);
});

test('la misión avanza con los puntos completos', () => {
  const s = fresh();
  s.ship.contract = { id: 'c1', kind: 'run', mid: 'exp-nebulosa', topic: 'Exploración', diff: 'normal', quota: 50, progress: 0,
    reward: { mc: 100, mats: {} }, acceptedOn: Y, endsAt: new Date('2026-11-16T10:00:00').getTime() };
  for (let i = 0; i < 12; i++) grantTask(task('t' + i));
  assert.equal(s.ship.contract.progress, 12);
});

test('el toast de marcar no habla de porcentajes: cada tarea vale lo mismo aunque hayas marcado mucho', () => {
  fresh();
  for (let i = 0; i < 10; i++) grantTask(task('t' + i));
  const g = grantTask(task('x', 'normal'));
  assert.equal(g.v, 1);
  assert.equal(gainText(g), '+5 ¢');
  fresh({ reactor: true });
  for (let i = 0; i < 10; i++) grantTask(task('r' + i));
  assert.equal(gainText(grantTask(task('y', 'normal'))), 'Al reactor · 1 pt');
});

test('desmarcar devuelve lo que se dio y resta del día; lo marcado después no cambia', () => {
  const s = fresh();
  const a = task('a', 'epic'), xs = [];
  grantTask(a);                                   // 3 pts completos
  for (let i = 0; i < 8; i++) { const x = task('t' + i); xs.push(x); grantTask(x); }   // 11 pts
  assert.equal(xs[7].grant.v, 1);
  const mc = s.wallet.mc;
  revokeTask(a);
  assert.equal(s.wallet.mc, mc - 15);
  assert.equal(markedOn(D), 8);
  assert.equal(xs[7].grant.v, 1);                 // no se recalcula
  assert.equal(grantTask(task('z')).v, 1);
});

test('el repaso de ayer cuenta con sus puntos completos', () => {
  fresh();
  for (let i = 0; i < 10; i++) grantTask(task('t' + i), Y);
  const h = { id: 'h', title: 'Leer', type: 'daily', areas: [], log: { [Y]: 1 } };
  assert.equal(checkHabit(h, Y).v, 1);
  assert.equal(grantTask(task('hoy')).v, 1);
  assert.equal(markedOn(Y), 11);
  uncheckHabit(h, Y);
  assert.equal(markedOn(Y), 10);
});

test('hábito libre: cada toque vale completo y −1 resta lo que dio', () => {
  const s = fresh();
  for (let i = 0; i < 9; i++) grantTask(task('t' + i));
  const mc0 = s.wallet.mc;
  const h = { id: 'w', title: 'Agua', type: 'free', diff: 'hard', areas: [], log: {} };
  assert.equal(tapFree(h, D).mc, 4);      // 2 pts: 2 × 2 = 4
  assert.equal(tapFree(h, D).mc, 4);      // otros 2 pts completos
  assert.equal(markedOn(D), 13);
  assert.equal(pastIn(D).cats.free, 8);
  untapFree(h, D);
  assert.equal(s.wallet.mc, mc0 + 4);
  assert.equal(markedOn(D), 11);
  untapFree(h, D);
  assert.equal(s.wallet.mc, mc0);
  assert.equal(markedOn(D), 9);
});

test('las rachas, Hoy y el aviso a TaskHero ven lo marcado completo', () => {
  fresh();
  tracked.length = 0;
  for (let i = 0; i < 12; i++) grantTask(task('t' + i, 'hard'));
  assert.ok(tracked.every(([k, op, ef]) => k === 'task' && op === '+' && ef === 2));
});

test('lo marcado antes de los tramos (sin v) se deshace como antes', () => {
  const s = fresh();
  s.wallet.mc = 10; s.wallet.ale = 1; s.cmd.xp = 10; s.ship.activity[D] = 2; s.cmd.marked[D] = 5;
  const x = { ...task('old', 'hard', ['Craft']), done: true, doneOn: D, grant: { mc: 10, res: 'ale', ef: 2, xp: 10, day: D } };
  s.tasks.push(x);
  revokeTask(x);
  assert.equal(s.wallet.mc, 0);
  assert.equal(s.wallet.ale, 0);
  assert.equal(s.cmd.xp, 0);
  assert.equal(s.ship.activity[D], 0);
  assert.equal(markedOn(D), 5);           // no estaba contado: no se resta
});

test('lo ya cobrado con tramos conserva su valor viejo al deshacer', () => {
  const s = fresh();
  s.wallet.mc = 4; s.cmd.xp = 4; s.ship.activity[D] = 0.8; s.cmd.marked[D] = 11;
  const x = { ...task('old', 'normal'), done: true, doneOn: D, grant: { mc: 4, ef: 1, v: 0.8, xp: 4, day: D } };
  s.tasks.push(x);
  revokeTask(x);
  assert.equal(s.wallet.mc, 0);
  assert.equal(s.cmd.xp, 0);
  assert.equal(s.ship.activity[D], 0);
  assert.equal(markedOn(D), 10);          // sus puntos del día sí se descuentan
});

test('cmd.marked: se normaliza y se guardan 7 días', () => {
  const st = normState({ cmd: { xp: 0, marked: { [D]: 12.345, [Y]: -3, 'x': 4, '2026-11-01': 'a' } } });
  assert.deepEqual(st.cmd.marked, { [D]: 12.35 });
  const s = fresh();
  s.cmd.marked = { [D]: 1, '2026-11-08': 2, '2026-11-07': 3 };
  trimMarked(D);
  assert.deepEqual(Object.keys(s.cmd.marked).sort(), ['2026-11-08', D]);
  assert.deepEqual(normShip({}).fill, {});
});
