// Reparar la nave de un aliado en la partida (docs/plan-impactos-tramos.md, fase 5): el precio,
// el pago y la devolución, y aplicar lo que llega.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { REPAIR_MC } from '../public/js/config.js';
import { allyRepairCost, allyRepairOpts, applyAllyRepairs, cardMissing, payAllyRepair, settleAllyRepair } from '../public/js/core/allyrepair.js';
import { cleanCard } from '../public/js/core/card.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);
const out = (s) => s.ship.books.days['2026-11-14']?.out.repair || 0;

test('cuesta lo mismo que reparar tu nave, con el descuento de tu Taller', () => {
  fresh();
  assert.equal(allyRepairCost(12), 12 * REPAIR_MC);
  fresh({ modules: { craft: { lv: 5, cond: 100 } } });   // −50 %
  assert.equal(allyRepairCost(12), 12);
  assert.equal(allyRepairCost(7), 7);
});

test('lo que falta a una nave: sus módulos construidos', () => {
  assert.equal(cardMissing(cleanCard({ scene: 'home', mods: { engines: [2, 60], bridge: [1, 95], cargo: [0, 10] } })), 45);
  assert.equal(cardMissing(null), 0);
});

test('las opciones: 10, 25 y 50 ¢ y todo lo que falta, sin pasarse ni repetir', () => {
  fresh({ wallet: { mc: 30 } });
  assert.deepEqual(allyRepairOpts(45), [
    { pts: 5, mc: 10, ok: true }, { pts: 12, mc: 24, ok: true }, { pts: 25, mc: 50, ok: false }, { pts: 45, mc: 90, all: true, ok: false }]);
  assert.deepEqual(allyRepairOpts(8), [{ pts: 5, mc: 10, ok: true }, { pts: 8, mc: 16, all: true, ok: true }]);
  assert.deepEqual(allyRepairOpts(0), []);
});

test('pagar antes de enviar; lo que el servidor no acepta se devuelve', () => {
  const s = fresh({ wallet: { mc: 100 } });
  assert.equal(payAllyRepair(25), 50);
  assert.deepEqual([s.wallet.mc, out(s)], [50, 50]);
  assert.equal(settleAllyRepair(25, 20), 40);   // aceptó 20 de 25
  assert.deepEqual([s.wallet.mc, out(s), s.cmd.stats.allyRepaired], [60, 40, 20]);
  assert.equal(payAllyRepair(10), 20);
  assert.equal(settleAllyRepair(10, 0), 0);     // falló: se devuelve todo
  assert.deepEqual([s.wallet.mc, out(s), s.cmd.stats.allyRepaired], [60, 40, 20]);
  assert.equal(payAllyRepair(40), null);        // no llega
  assert.equal(s.wallet.mc, 60);
});

test('lo que llega repara los módulos más dañados, del peor al siguiente, y se apunta', () => {
  const s = fresh({ modules: { engines: { lv: 1, cond: 40 }, comms: { lv: 1, cond: 70 }, cargo: { lv: 0, cond: 10 } } });
  const r = applyAllyRepairs([{ id: 7, fromName: 'Ana', pts: 70 }]);
  assert.deepEqual(r.ids, [7]);
  assert.deepEqual([s.ship.modules.engines.cond, s.ship.modules.comms.cond, s.ship.modules.cargo.cond], [100, 80, 10]);
  assert.deepEqual(r.applied[0].got, { engines: 60, comms: 10 });
  const e = s.ship.log.at(-1);
  assert.equal(e.title, 'Ana ha reparado tu nave');
  assert.deepEqual(e.lines, ['Motores +60 %, Antena +10 %.']);
});

test('una reparación no se aplica dos veces, y lo que sobra con la nave entera se pierde', () => {
  const s = fresh({ modules: { engines: { lv: 1, cond: 90 } } });
  applyAllyRepairs([{ id: 3, fromName: 'Ana', pts: 5 }]);
  const again = applyAllyRepairs([{ id: 3, fromName: 'Ana', pts: 5 }, { id: 4, fromName: 'Luis', pts: 20 }, { id: 'x', pts: 3 }]);
  assert.deepEqual(again.ids, [3, 4]);                    // se confirman las dos al servidor
  assert.deepEqual(again.applied.map((x) => x.id), [4]);
  assert.equal(s.ship.modules.engines.cond, 100);
  assert.deepEqual(s.ship.log.at(-1).lines, ['Motores +5 %.']);
  applyAllyRepairs([{ id: 5, fromName: 'Eva', pts: 10 }]);
  assert.deepEqual(s.ship.log.at(-1).lines, ['Tu nave ya estaba al 100 %: no ha hecho falta.']);
  assert.deepEqual(s.ship.allyRepairs, [3, 4, 5]);
  assert.deepEqual(normShip({ allyRepairs: [5, 5, 'x', -1, 9] }).allyRepairs, [5, 9]);
});
