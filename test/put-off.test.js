// Dejar un hábito para mañana (o saltarlo hoy): conserva la racha y desgasta la mitad.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WEAR_HABIT } from '../public/js/config.js';
import { processDays, todayProgress } from '../public/js/core/day.js';
import { canPutOff, isPutOff, isScheduledOn, putOff, putOffSkips, streak, undoPutOff } from '../public/js/core/habits.js';
import { pruneHistory } from '../public/js/core/history.js';
import { checkHabit } from '../public/js/core/rewards.js';
import { normState } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

const MON = '2026-11-16', TUE = '2026-11-17', WED = '2026-11-18';
const at = (d) => clock(`${d}T10:00:00`);
const habit = (o = {}) => ({ id: 'h', title: 'Leer', type: 'daily', areas: [], log: {}, createdAt: 0, ...o });
beforeEach(() => { at(MON); seed(); });
afterEach(restore);

test('un diario se salta hoy: sale de «Hoy», mañana toca y la racha sigue', () => {
  const s = fresh(), h = habit({ log: { '2026-11-14': 1, '2026-11-15': 1 } });
  s.habits.push(h);
  assert.equal(putOffSkips(h), true);
  assert.equal(putOff(h), true);
  assert.deepEqual(h.moved, { [MON]: '' });
  assert.deepEqual(todayProgress(), { done: 0, total: 0 });
  assert.equal(isScheduledOn(h, TUE), true);
  assert.equal(streak(h), 2);
});

test('un semanal pasa a mañana, solo a mañana, y se puede volver a posponer', () => {
  const h = habit({ type: 'weekly', days: [1] });
  assert.equal(putOffSkips(h), false);
  putOff(h);
  assert.deepEqual([MON, TUE, WED].map((d) => isScheduledOn(h, d)), [false, true, false]);
  at(TUE);
  putOff(h);
  assert.deepEqual([MON, TUE, WED].map((d) => isScheduledOn(h, d)), [false, false, true]);
});

test('volver a hoy lo deja como estaba', () => {
  const h = habit({ type: 'weekly', days: [1] });
  putOff(h); undoPutOff(h);
  assert.equal(h.moved, undefined);
  assert.equal(canPutOff(h), true);
  assert.equal(isScheduledOn(h, TUE), false);
});

test('no se posponen libres, negativos, hechos ni los que hoy no tocan', () => {
  for (const o of [{ type: 'free' }, { type: 'neg' }, { log: { [MON]: 1 } }, { type: 'weekly', days: [3] }]) {
    const h = habit(o);
    assert.equal(putOff(h), false);
    assert.equal(h.moved, undefined);
  }
});

test('posponer desgasta la mitad que fallar y el aviso lo cuenta aparte', () => {
  const wearOf = (skip) => {
    at(MON);
    const s = fresh({ modules: { bridge: { lv: 1, cond: 100 } } }), h = habit();
    s.ship.lastTick = '2026-11-15'; s.habits.push(h);
    if (skip) putOff(h);
    at(TUE); processDays();
    return { n: 100 - s.ship.modules.bridge.cond, line: s.ship.log.find((e) => e.kind === 'wear').lines.at(-1) };
  };
  assert.deepEqual(wearOf(false), { n: WEAR_HABIT, line: 'Por 1 hábito sin cumplir' });
  assert.deepEqual(wearOf(true), { n: Math.round(WEAR_HABIT / 2), line: 'Por 1 hábito pospuesto' });
});

test('si al final se hace hoy, deja de estar pospuesto', () => {
  const s = fresh(), h = habit(); s.habits.push(h);
  putOff(h);
  h.log[MON] = 1; checkHabit(h, MON);
  assert.equal(isPutOff(h), false);
  assert.equal(streak(h), 1);
});

test('la partida guarda lo pospuesto, descarta lo inválido y poda lo antiguo', () => {
  const load = (o) => normState({ habits: [habit(o)] }).habits[0].moved;
  assert.deepEqual(load({ moved: { [MON]: TUE, [TUE]: '' } }), { [MON]: TUE, [TUE]: '' });
  assert.deepEqual(load({ moved: { [MON]: WED, malo: '', [TUE]: '' } }), { [TUE]: '' });
  for (const moved of ['x', null, {}, []]) assert.equal(load({ moved }), undefined);
  assert.equal(load({ type: 'free', moved: { [MON]: '' } }), undefined);
  const s = fresh(), h = habit({ moved: { '2024-01-01': '' } }); s.habits.push(h);
  pruneHistory();
  assert.equal(h.moved, undefined);
});

// rows.js necesita el navegador: se lee del código.
test('el menú ⚙ de un hábito ofrece saltar, dejar para mañana o volver a hoy', async () => {
  const rows = await readFile(new URL('../public/js/ui/rows.js', import.meta.url), 'utf8');
  const fn = rows.slice(rows.indexOf('export function habitRowEl'), rows.indexOf('export function negRowEl'));
  assert.match(fn, /putTxt:off\?'↩ Volver a hoy':canPutOff\(h\)\?\(putOffSkips\(h\)\?'⏭ Saltar hoy':'→ Dejar para mañana'\):''/);
  assert.match(fn, /put:\(\)=>togglePutOff\(h\)/);
});
