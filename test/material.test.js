// Barra de material (docs/plan-tramos-material.md).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { grantTask, revokeTask, checkHabit, uncheckHabit, tapFree, untapFree, gainText } from '../public/js/core/rewards.js';
import { clock, seed, fresh, restore } from './helpers.js';

const D = '2026-11-14';
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);

const task = (id, diff = 'normal', areas = ['Spirit']) => ({ id, title: id, diff, areas });

test('una normal da 1 material; una fácil llena media barra y dos fáciles dan 1', () => {
  const s = fresh();
  grantTask(task('n'));
  assert.equal(s.wallet.ecos, 1);
  assert.equal(s.ship.fill.ecos, undefined);   // vacía
  const g = grantTask(task('e1', 'easy'));
  assert.equal(s.wallet.ecos, 1);
  assert.equal(s.ship.fill.ecos, 0.5);
  assert.equal(gainText(g), '+2 ¢ · Ecos 0,5/1');
  assert.equal(gainText(grantTask(task('e2', 'easy'))), '+2 ¢ · +1 ∿ Ecos');
  assert.equal(s.wallet.ecos, 2);
});

test('una épica da 3 de golpe; con dos áreas reparte entre sus barras', () => {
  const s = fresh();
  grantTask(task('ep', 'epic'));
  assert.equal(s.wallet.ecos, 3);
  const g = grantTask(task('two', 'normal', ['Craft', 'Health']));
  assert.deepEqual(g.fill, { ale: 0.5, bio: 0.5 });
  assert.equal(s.wallet.ale + s.wallet.bio, 0);
});

test('sin área no hay material', () => {
  const s = fresh();
  const g = grantTask(task('x', 'epic', []));
  assert.equal(g.fill, undefined);
  assert.deepEqual(s.ship.fill, {});
  assert.equal(s.wallet.ecos + s.wallet.nexos + s.wallet.ale + s.wallet.bio, 0);
});

test('la barra usa el valor completo aunque hayas marcado mucho antes', () => {
  const s = fresh();
  for (let i = 0; i < 10; i++) grantTask(task('t' + i, 'normal', []));
  grantTask(task('x'));
  assert.equal(s.ship.fill.ecos, undefined);
  assert.equal(s.wallet.ecos, 1);
});

test('Prospección llena la barra +10/15/20/25 %', () => {
  for (const [lv, fill] of [[1, 0.1], [2, 0.15], [3, 0.2], [4, 0.25]]) {
    const s = fresh();
    s.ship.crew.push({ id: 'p', name: 'Vega', role: 'prospector', lv, xp: 0, wage: 50, until: '2026-12-31' });
    grantTask(task('n'));
    assert.equal(s.wallet.ecos, 1);
    assert.equal(s.ship.fill.ecos, fill, `nivel ${lv}`);
  }
});

test('desmarcar devuelve lo llenado y el material', () => {
  const s = fresh();
  const a = task('a', 'easy');
  grantTask(task('b', 'easy'));
  grantTask(a);                            // completa 1
  assert.equal(s.wallet.ecos, 1);
  revokeTask(a);
  assert.equal(s.wallet.ecos, 0);
  assert.equal(s.ship.fill.ecos, 0.5);
});

test('si lo marcado después completó un material con su ayuda, se devuelve también ese', () => {
  const s = fresh();
  const a = task('a', 'easy');
  grantTask(a);                            // 0,5
  grantTask(task('b', 'easy'));            // 1 material, barra 0
  assert.equal(s.wallet.ecos, 1);
  revokeTask(a);                           // sin a, b solo habría llenado media barra
  assert.equal(s.wallet.ecos, 0);
  assert.equal(s.ship.fill.ecos, 0.5);
});

test('hábitos: marcar y desmarcar; en los libres solo el primer toque llena la barra', () => {
  const s = fresh();
  const h = { id: 'h', title: 'Leer', type: 'daily', diff: 'easy', areas: ['Social'], log: { [D]: 1 } };
  checkHabit(h, D);
  assert.equal(s.ship.fill.nexos, 0.5);
  uncheckHabit(h, D);
  assert.deepEqual(s.ship.fill, {});
  const f = { id: 'f', title: 'Agua', type: 'free', diff: 'normal', areas: ['Health'], log: {} };
  tapFree(f, D); tapFree(f, D); tapFree(f, D);
  assert.equal(s.wallet.bio, 1);
  untapFree(f, D); untapFree(f, D);
  assert.equal(s.wallet.bio, 1);
  untapFree(f, D);
  assert.equal(s.wallet.bio, 0);
});

test('lo marcado antes de la barra (g.res, g.bonus) devuelve su material como antes', () => {
  const s = fresh();
  s.wallet.ale = 2; s.cmd.xp = 5; s.wallet.mc = 5;
  const x = { ...task('old', 'normal', ['Craft']), done: true, doneOn: D, grant: { mc: 5, res: 'ale', bonus: 1, ef: 1, xp: 5, day: D } };
  s.tasks.push(x);
  revokeTask(x);
  assert.equal(s.wallet.ale, 0);
});
