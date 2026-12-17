// Fatiga de la tripulación y horas extra (fase 3 del plan sin tramos diarios).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, FATIGUE_PTS, OVERTIME_WAGE_DAYS } from '../public/js/config.js';
import { abilitiesFor, useAbility } from '../public/js/core/abilities.js';
import { dayOut, spend } from '../public/js/core/books.js';
import { crewPayroll, dayWage, overtimeCost, payOvertime } from '../public/js/core/crew.js';
import { addFatigue, crewTired, fatiguePts, markOvertime, overtimePaid, undoFatigue } from '../public/js/core/fatigue.js';
import { lastWeekOut } from '../public/js/core/forecast.js';
import { releaseAll } from '../public/js/core/reactor.js';
import { bestLv, checkHabit, crewActive, grantTask, perk, revokeTask, tapFree, untapFree } from '../public/js/core/rewards.js';
import { normFatigue, normShip } from '../public/js/store.js';
import { clock, seed, fresh, clone, restore } from './helpers.js';

const D = '2026-11-14', Y = '2026-11-13';
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);

const task = (id, diff = 'normal', areas = []) => ({ id, title: id, diff, areas });
const member = (role = 'pilot', over = {}) => ({ id: over.id || role, name: 'Tripulante ' + role, role, lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });
const contract = (over = {}) => ({ id: 'c1', kind: 'open', size: 'mid', mid: 'exp-nebulosa', topic: 'Exploración', diff: 'normal', quota: 30, progress: 0,
  reward: { mc: 100, mats: {} }, acceptedOn: D, ...over });

test('constantes, normalización y partida nueva', () => {
  assert.equal(FATIGUE_PTS, 15);
  assert.equal(OVERTIME_WAGE_DAYS, 1);
  assert.equal(BOOKS.out.overtime, 'Horas extra');
  assert.deepEqual(normFatigue(undefined), { day: D, pts: 0, overtime: false });
  assert.deepEqual(normFatigue({ day: D, pts: 7.556, overtime: true }), { day: D, pts: 7.56, overtime: true });
  assert.deepEqual(normFatigue({ day: 'ayer', pts: -2, overtime: 'sí' }), { day: D, pts: 0, overtime: false });
  assert.deepEqual(normShip(null).fatigue, { day: D, pts: 0, overtime: false });
  // un día antiguo se conserva al cargar y se reinicia de forma diferida al consultarlo
  const sh = normShip({ fatigue: { day: Y, pts: 12, overtime: true } });
  assert.deepEqual(sh.fatigue, { day: Y, pts: 12, overtime: true });
});

test('cada punto pagado suma al medidor y deshacer lo devuelve exacto', () => {
  const s = fresh();
  const x = task('a', 'hard'); s.tasks.push(x);
  const before = clone(s.ship.fatigue);
  grantTask(x);
  assert.deepEqual(s.ship.fatigue, { day: D, pts: 2, overtime: false });
  assert.equal(fatiguePts(), 2);
  assert.equal(crewTired(), false);
  revokeTask(x);
  assert.deepEqual(s.ship.fatigue, before);
  assert.equal(fatiguePts(), 0);
});

test('los toques extra de un hábito libre no suman fatiga; deshacer devuelve el medidor', () => {
  const s = fresh();
  const h = { id: 'w', title: 'Agua', type: 'free', diff: 'normal', areas: [], log: {} };
  tapFree(h, D); tapFree(h, D); tapFree(h, D);
  assert.equal(fatiguePts(), 1);   // solo el primer toque pasa por addEffort
  untapFree(h, D); untapFree(h, D);
  assert.equal(fatiguePts(), 1);
  untapFree(h, D);
  assert.equal(fatiguePts(), 0);
  assert.equal(s.ship.activity[D], 0);
});

test('al llegar al umbral se apagan bonos y habilidades, pero no pagos, XP, misión ni tripulación activa', () => {
  const s = fresh();
  s.ship.crew = [member('quarter')];
  s.ship.contract = contract();
  const xs = Array.from({ length: 16 }, (_, i) => task('t' + i));
  s.tasks.push(...xs);
  for (let i = 0; i < 15; i++) grantTask(xs[i]);
  assert.equal(fatiguePts(), 15);
  assert.equal(crewTired(), true);
  assert.equal(perk('quarter'), 0);
  assert.equal(bestLv('quarter'), 0);
  assert.equal(crewActive().length, 1);
  assert.equal(s.wallet.mc, 15 * 6);   // los 15 primeros aún cobraron el bono de Intendencia
  assert.equal(s.ship.contract.progress, 15);   // la misión nunca se detiene
  // deshacer el que cruzó el umbral devuelve bonos y habilidades
  revokeTask(xs[14]);
  assert.equal(fatiguePts(), 14);
  assert.equal(crewTired(), false);
  assert.equal(perk('quarter'), 0.15);
  assert.equal(bestLv('quarter'), 1);
  grantTask(xs[14]);
  grantTask(xs[15]);
  assert.equal(xs[15].grant.mc, 5);   // paga el valor base, sin bono
  assert.equal(s.wallet.mc, 95);
  assert.equal(s.cmd.xp, 80);
  assert.equal(s.ship.activity[D], 16);
  assert.equal(s.ship.contract.progress, 16);
});

test('la fatiga no impide cobrar sueldos ni contratos', () => {
  const s = fresh({ wallet: { mc: 100 } });
  s.ship.crew = [member('quarter', { until: Y })];
  addFatigue(15);
  assert.equal(crewTired(), true);
  crewPayroll(D);
  assert.equal(s.wallet.mc, 55);
  assert.equal(s.ship.crew[0].until, '2026-11-20');
  assert.equal(crewActive().length, 1);
});

test('la habilidad queda en estado cansado y vuelve con las horas extra', () => {
  const s = fresh({ wallet: { mc: 100 } });
  s.ship.crew = [member('quarter')];
  s.ship.contract = contract();
  addFatigue(15);
  const a = abilitiesFor().find((x) => x.role === 'quarter');
  assert.equal(a.state, 'tired');
  assert.match(a.why, /cansada/i);
  assert.equal(useAbility('quarter'), null);
  assert.equal(s.ship.contract.boost, undefined);
  assert.equal(payOvertime(), overtimeCost());
  assert.equal(overtimePaid(), true);
  assert.equal(crewTired(), false);
  assert.equal(abilitiesFor().find((x) => x.role === 'quarter').state, 'ready');
  assert.ok(useAbility('quarter'));
  assert.equal(s.ship.contract.boost, true);
});

test('las horas extra cuestan una jornada de sueldo activo, una vez al día, y se anotan en el libro', () => {
  assert.equal(dayWage(member()), 7);
  const s = fresh({ wallet: { mc: 20 } });
  s.ship.crew = [
    member('pilot', { id: 'a', wage: 45 }),
    member('quarter', { id: 'b', lv: 2, xp: 100, wage: 90 }),
    member('pilot', { id: 'c', wage: 45, owed: true }),
    member('pilot', { id: 'd', wage: 45, idle: true }),
  ];
  assert.equal(overtimeCost(), 7 + 13);   // solo la tripulación activa
  assert.equal(payOvertime(), 20);
  assert.equal(s.wallet.mc, 0);
  assert.equal(overtimePaid(), true);
  assert.equal(dayOut(D), 20);
  assert.equal(s.ship.books.days[D].out.overtime, 20);
  // una segunda vez el mismo día no cobra ni gasta
  s.wallet.mc = 20;
  assert.equal(payOvertime(), null);
  assert.equal(s.wallet.mc, 20);
  assert.equal(dayOut(D), 20);
});

test('sin saldo o sin tripulación activa no se pagan horas extra', () => {
  let s = fresh({ wallet: { mc: 6 } });
  s.ship.crew = [member('pilot')];
  assert.equal(overtimeCost(), 7);
  assert.equal(payOvertime(), null);
  assert.equal(s.wallet.mc, 6);
  assert.equal(overtimePaid(), false);
  s = fresh({ wallet: { mc: 100 } });
  s.ship.crew = [member('pilot', { idle: true }), member('quarter', { id: 'q', owed: true })];
  assert.equal(overtimeCost(), 0);
  assert.equal(payOvertime(), null);
  assert.equal(s.wallet.mc, 100);
  assert.equal(overtimePaid(), false);
});

test('las horas extra mantienen bonos y habilidades al cruzar el umbral, y todo se reinicia al cambiar de día', () => {
  const s = fresh({ wallet: { mc: 100 } });
  s.ship.crew = [member('quarter')];
  assert.equal(payOvertime(), 7);
  addFatigue(15);
  assert.equal(overtimePaid(), true);
  assert.equal(crewTired(), false);
  assert.equal(perk('quarter'), 0.15);
  assert.equal(bestLv('quarter'), 1);
  clock('2026-11-15T10:00:00');
  assert.equal(overtimePaid(), false);
  assert.equal(fatiguePts(), 0);
  assert.equal(crewTired(), false);
  assert.equal(s.ship.fatigue.day, '2026-11-15');
  assert.equal(s.ship.fatigue.pts, 0);
  assert.equal(s.ship.fatigue.overtime, false);
});

test('el repaso de ayer no cansa hoy y el medidor se reinicia al consultarlo otro día', () => {
  const s = fresh();
  const h = { id: 'h', title: 'Leer', type: 'daily', diff: 'normal', areas: ['Spirit'], log: {} };
  s.habits.push(h);
  h.log[Y] = 1; checkHabit(h, Y);
  assert.equal(fatiguePts(), 0);
  assert.equal(s.ship.activity[Y], 1);
  addFatigue(15);
  assert.equal(crewTired(), true);
  clock('2026-11-15T10:00:00');
  assert.equal(fatiguePts(), 0);
  assert.equal(crewTired(), false);
  assert.equal(s.ship.fatigue.day, '2026-11-15');
});

test('el reactor no cansa hasta que se libera lo marcado', () => {
  const s = fresh({ reactor: true });
  s.ship.crew = [member('quarter')];
  for (let i = 0; i < 8; i++) { const x = task('r' + i, 'hard'); s.tasks.push(x); grantTask(x); }
  assert.equal(fatiguePts(), 0);
  assert.equal(crewTired(), false);
  assert.equal(perk('quarter'), 0.15);
  releaseAll();
  assert.equal(fatiguePts(), 16);
  assert.equal(crewTired(), true);
  assert.equal(perk('quarter'), 0);
});

test('la fatiga no baja de cero y las horas extra se pueden marcar sin duplicar', () => {
  fresh();
  addFatigue(2);
  undoFatigue(5);
  assert.equal(fatiguePts(), 0);
  markOvertime();
  assert.equal(overtimePaid(), true);
});

test('las horas extra figuran como gasto voluntario de la última semana', () => {
  const s = fresh();
  s.ship.books.since = Y;
  spend(7, 'overtime', Y);
  assert.deepEqual(lastWeekOut(D), { from: Y, total: 7, cats: { overtime: 7 }, voluntary: 7 });
});
