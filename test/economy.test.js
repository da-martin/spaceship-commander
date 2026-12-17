import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CARGO_PUSH, effOf, ENGINE_PUSH, GEN_MAT, GEN_MATS, payRound, EF_MC, MOD_MC, MOD_MAT, MODS, OFFER_PAY, PILOT_PROGRESS_DAY, REPAIR_MC, RANKS, SELL_RATE, SELFHEAL, YARD_CUT } from '../public/js/config.js';
import { grantTask, revokeTask, checkHabit, uncheckHabit, tapFree, untapFree, tapNeg, untapNeg, addXP, wageOf } from '../public/js/core/rewards.js';
import { craftMult, modCost, repairCost, priceOf, sellOf, buyPrice, priceHistory, priceStats } from '../public/js/core/shipyard.js';
import { pilotProgressPay } from '../public/js/core/ship.js';
import { on } from '../public/js/core/events.js';
import { clock, seed, fresh, clone, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const tracked = [];
on('track', (x, kind, op) => tracked.push(`${kind}${op}${x.id}`));
const ranks = [];
on('rankUp', (i) => ranks.push(RANKS[i][0]));
const member = (role, over = {}) => ({ id: over.id || role, name: 'Tripulante ' + role, role, lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });

test('puntos de esfuerzo y redondeo de la paga', () => {
  assert.equal(effOf({ diff: 'easy' }), 0.5);
  assert.equal(effOf({ diff: 'hard' }), 2);
  assert.equal(effOf({}), 1);
  assert.equal(effOf({ kind: 'acc', diff: 'hard' }), 0.5);   // acción rápida del Focus
  assert.equal(payRound(2.5, 0.5), 2);   // lo fácil redondea hacia abajo
  assert.equal(payRound(2.5, 1), 3);
  assert.equal(payRound(EF_MC * 0.5, 0.5), 2);
});

test('completar una tarea paga según la dificultad y desmarcarla lo devuelve todo', () => {
  const s = fresh();
  const x = { id: 'a', title: 'Difícil', diff: 'hard', areas: ['Craft'] };
  s.tasks.push(x);
  const before = clone(s);
  const g = grantTask(x);
  assert.equal(g.mc, 10);
  assert.deepEqual(g.mats, { ale: 2 });   // la barra de material: 2 puntos, 2 de aleación
  assert.equal(s.wallet.mc, 10);
  assert.equal(s.wallet.ale, 2);
  assert.equal(s.cmd.xp, 10);
  assert.equal(s.ship.activity['2026-11-14'], 2);
  revokeTask(x);
  s.ship.activity = {};   // el contador del día se queda a 0, no desaparece
  before.ship.activity = {};
  assert.deepEqual(s, before);
  assert.deepEqual(tracked.splice(0), ['task+a', 'task-a']);
});

test('lo fácil paga la mitad, redondeado hacia abajo', () => {
  const s = fresh();
  const x = { id: 'e', title: 'Fácil', diff: 'easy', areas: [] };
  grantTask(x);
  assert.equal(s.wallet.mc, 2);
  assert.equal(s.cmd.xp, 2);
});

test('marcar y desmarcar un hábito deja la partida como estaba', () => {
  const s = fresh();
  const h = { id: 'h', title: 'Leer', type: 'daily', areas: ['Spirit'], log: {} };
  s.habits.push(h);
  const before = clone(s);
  h.log['2026-11-14'] = 1; checkHabit(h, '2026-11-14');
  assert.equal(s.wallet.mc, 5);
  assert.equal(s.wallet.ecos, 1);
  uncheckHabit(h, '2026-11-14'); delete h.log['2026-11-14'];
  delete h.g;   // queda {} tras quitar la del día
  s.ship.activity = {}; before.ship.activity = {};
  assert.deepEqual(s, before);
});

test('hábito libre: cada toque paga y −1 resta lo mismo', () => {
  const s = fresh();
  const h = { id: 'w', title: 'Agua', type: 'free', diff: 'hard', areas: ['Health'], log: {} };
  tapFree(h, '2026-11-14'); tapFree(h, '2026-11-14');
  assert.equal(h.log['2026-11-14'], 2);
  assert.equal(s.wallet.mc, 8);        // 2 ¢ × 2 puntos, por toque
  assert.equal(s.wallet.bio, 2);       // el material, solo el primero: llena la barra con sus 2 puntos
  untapFree(h, '2026-11-14'); untapFree(h, '2026-11-14');
  assert.equal(s.wallet.mc, 0);
  assert.equal(s.wallet.bio, 0);
  assert.equal(h.g['2026-11-14'], undefined);
});

test('hábito libre: cada toque suma a la misión; méritos y actividad, solo el primero', () => {
  const s = fresh();
  s.ship.contract = { id: 'c1', mid: 'exp-nebulosa', topic: 'Exploración', diff: 'normal', quota: 20, progress: 0,
    reward: { mc: 100, mats: {} }, acceptedOn: '2026-11-13', endsAt: new Date('2026-11-16T10:00:00').getTime() };
  const h = { id: 'w', title: 'Agua', type: 'free', diff: 'hard', areas: [], log: {} };
  tapFree(h, '2026-11-14'); tapFree(h, '2026-11-14'); tapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 6);           // 3 toques × 2 puntos
  assert.equal(s.ship.activity['2026-11-14'], 2);      // la actividad del día, solo el primero
  assert.equal(s.cmd.xp, 10);                          // los méritos, solo el primero
  h.diff = 'easy';                                     // cambiar la dificultad a media jornada no cambia lo que vale
  tapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 8);
  untapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 6);
  untapFree(h, '2026-11-14'); untapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 2);
  assert.equal(s.cmd.xp, 10);
  untapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 0);
  assert.equal(s.cmd.xp, 0);
  assert.equal(h.g['2026-11-14'], undefined);
});

test('hábito libre: los toques de antes del cambio no restan a la misión al quitarlos', () => {
  const s = fresh();
  s.ship.contract = { id: 'c1', mid: 'exp-nebulosa', topic: 'Exploración', diff: 'normal', quota: 20, progress: 5,
    reward: { mc: 100, mats: {} }, acceptedOn: '2026-11-13', endsAt: new Date('2026-11-16T10:00:00').getTime() };
  // tres toques guardados con la regla anterior: solo el primero sumó (g.c), sin registro de los demás
  const h = { id: 'w', title: 'Agua', type: 'free', areas: [], log: { '2026-11-14': 3 },
    g: { '2026-11-14': { mc: 2, tap: 2, ef: 1, c: 'c1', day: '2026-11-14' } } };
  tapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 6);
  untapFree(h, '2026-11-14'); untapFree(h, '2026-11-14'); untapFree(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 5);
});

test('hábito negativo: el toque daña un módulo y −1 lo repara', () => {
  const s = fresh({ modules: { bridge: { lv: 1, cond: 90 } } });
  const h = { id: 'n', title: 'Redes', type: 'neg', areas: [], log: {} };
  const hit = tapNeg(h, '2026-11-14');
  assert.deepEqual(hit, { k: 'bridge', n: 3 });
  assert.equal(s.ship.modules.bridge.cond, 87);
  untapNeg(h, '2026-11-14');
  assert.equal(s.ship.modules.bridge.cond, 90);
  assert.deepEqual(h.log, {});
});

test('el ascenso se avisa una vez, al cruzar el umbral', () => {
  const s = fresh();
  s.cmd.xp = RANKS[1][1] - 3;
  addXP(2); addXP(2); addXP(2);
  assert.deepEqual(ranks.splice(0), [RANKS[1][0]]);
});

test('fase 3: constantes y textos de los módulos', () => {
  assert.equal(ENGINE_PUSH, 0.08);
  assert.equal(CARGO_PUSH, 0.08);
  assert.equal(YARD_CUT, 0.08);
  assert.equal(SELFHEAL, 2);
  assert.equal(OFFER_PAY, 0.04);
  assert.equal(MODS.engines.desc, '+8% de avance en misión por nivel');
  assert.equal(MODS.cargo.desc, '+8% ¢ en recompensas de misión por nivel');
  assert.equal(MODS.comms.desc, '+0,5 misiones al día en el tablón y +4% de paga en ofertas nuevas por nivel');
  assert.equal(MODS.craft.desc, '−8% en el coste ¢ del astillero por nivel (no abarata sus mejoras)');
  assert.equal(MODS.health.desc, '+2 puntos de estado al día por nivel en el módulo más dañado');
});

test('astillero: los niveles altos cuestan más ¢ y más material', () => {
  assert.deepEqual(MOD_MC, [60,125,280,650,1500]);
  assert.deepEqual(MOD_MAT, [1,2,4,8,16]);
  assert.deepEqual(GEN_MAT, [0,0,2,4,8]);
  for (const [lv, mc, mat] of [[2, 280, 4], [3, 650, 8], [4, 1500, 16]]) {
    fresh({ modules: { spirit: { lv } } });
    assert.deepEqual(modCost('spirit'), { mc, ecos: mat });
  }
  // Niveles 1–2 de los generales: solo ¢.
  for (const [lv, mc] of [[0, 60], [1, 125]]) {
    fresh({ modules: { engines: { lv } } });
    assert.deepEqual(modCost('engines'), { mc });
  }
  // Niveles 3–5: 2+2, 4+4 y 8+8 de sus dos materiales temáticos.
  for (const [k, [a, b]] of Object.entries(GEN_MATS)) {
    const base = Math.round((MOD_MC[2] * (MODS[k].mcMult || 1)));
    fresh({ modules: { [k]: { lv: 2 } } });
    assert.deepEqual(modCost(k), { mc: base, [a]: 2, [b]: 2 }, k);
  }
  fresh({ modules: { engines: { lv: 3 }, bridge: { lv: 4 } } });
  assert.deepEqual(modCost('engines'), { mc: 650, ale: 4, bio: 4 });
  assert.deepEqual(modCost('bridge'), { mc: Math.round(1500 * MODS.bridge.mcMult), ecos: 8, nexos: 8 });
});

test('astillero: coste de mejora y reparación, y el Taller lo abarata sin autodescuento', () => {
  fresh();
  assert.deepEqual(modCost('bridge'), { mc: Math.round(MOD_MC[0] * (MODS.bridge.mcMult || 1)) });
  assert.deepEqual(modCost('spirit'), { mc: Math.round(MOD_MC[0] * (MODS.spirit.mcMult || 1)), [MODS.spirit.res]: MOD_MAT[0] });
  fresh({ modules: { bridge: { lv: 5 } } });
  assert.equal(modCost('bridge'), null);
  fresh({ modules: { bridge: { lv: 1, cond: 80 } } });
  assert.equal(repairCost('bridge'), 20 * REPAIR_MC);
  fresh({ modules: { bridge: { lv: 1, cond: 80 }, craft: { lv: 2, cond: 100 } } });
  assert.equal(repairCost('bridge'), Math.ceil(20 * REPAIR_MC * (1 - YARD_CUT * 2)));
  // Taller 5: −40 % en lo demás, también en reparaciones; no descuenta materiales.
  fresh({ modules: { bridge: { lv: 1, cond: 80 }, craft: { lv: 5, cond: 100 } } });
  assert.equal(craftMult(), 0.6);
  assert.equal(repairCost('bridge'), Math.ceil(20 * REPAIR_MC * 0.6));
  // No abarata sus propias mejoras: su mejora no usa su nivel.
  fresh({ modules: { craft: { lv: 2, cond: 100 } } });
  assert.deepEqual(modCost('craft'), { mc: MOD_MC[2], ale: MOD_MAT[2] });
  fresh({ modules: { craft: { lv: 4, cond: 100 } } });
  assert.deepEqual(modCost('craft'), { mc: MOD_MC[4], ale: MOD_MAT[4] });
  // Los materiales no los multiplica ni el Taller ni mcMult.
  fresh({ modules: { craft: { lv: 5, cond: 100 }, engines: { lv: 2 }, spirit: { lv: 2 } } });
  assert.deepEqual(modCost('engines'), { mc: Math.round(280 * 0.6), ale: 2, bio: 2 });
  assert.deepEqual(modCost('spirit'), { mc: Math.round(280 * 0.6), ecos: 4 });
});

test('mercado: precios fijos para cada día y material, entre 15 y 40 ¢', () => {
  fresh();
  for (const k of ['ecos', 'nexos', 'ale', 'bio']) {
    const p = priceOf(k, '2026-11-14');
    assert.equal(p, priceOf(k, '2026-11-14'));
    assert.ok(p >= 15 && p <= 40, `${k} ${p}`);
    assert.equal(sellOf(k), Math.floor(priceOf(k) * SELL_RATE));
    assert.equal(sellOf(k), Math.floor(priceOf(k) * 0.5));   // al 50 % desde la barra de material
    assert.equal(buyPrice(k), priceOf(k));   // sin comerciante a bordo
  }
});

test('mercado: los precios cambian poco a poco, con la media y los extremos de siempre', () => {
  fresh();
  let n = 0, sum = 0, jumps = 0, lo = 99, hi = 0;
  for (const k of ['ecos', 'nexos', 'ale', 'bio']) {
    const h = priceHistory(k, 730, '2026-11-14');
    for (let i = 0; i < h.length; i++) {
      n++; sum += h[i]; lo = Math.min(lo, h[i]); hi = Math.max(hi, h[i]);
      if (i) jumps += Math.abs(h[i] - h[i - 1]);
      if (i) assert.ok(Math.abs(h[i] - h[i - 1]) <= 8, `${k}: salto de ${h[i - 1]} a ${h[i]}`);
    }
  }
  assert.ok(lo >= 15 && hi <= 40, `${lo}–${hi}`);
  assert.ok(Math.abs(sum / n - 27.5) < 1.5, `media ${sum / n}`);
  assert.ok(jumps / (n - 4) < 3, `cambio diario medio ${jumps / (n - 4)}`);
});

test('mercado: el historial acaba en el precio de hoy y dice si está barato, normal o caro', () => {
  fresh();
  const h = priceHistory('bio', 15);
  assert.equal(h.length, 15);
  assert.equal(h[14], priceOf('bio'));
  assert.deepEqual(priceStats([20, 30, 10]), { min: 10, max: 30, avg: 20, tag: 'low' });
  assert.equal(priceStats([10, 30, 20]).tag, 'mid');
  assert.equal(priceStats([10, 20, 30]).tag, 'high');
  assert.equal(priceStats([25, 25]).tag, 'mid');
});

test('Intendencia paga +20/30/40/50 % en las tareas', () => {
  for (const [lv, mc] of [[1, 12], [2, 13], [3, 14], [4, 15]]) {
    const s = fresh();
    s.ship.crew = [member('quarter', { lv })];
    const g = grantTask({ id: 't' + lv, title: 'Tarea', diff: 'hard', areas: [] });
    assert.equal(g.mc, mc, `nivel ${lv}`);
  }
});

test('Comercio bonifica la venta y ya no rebaja la compra', () => {
  for (const [lv, eff] of [[1, 0.1], [2, 0.15], [3, 0.2], [4, 0.25]]) {
    const s = fresh();
    s.ship.crew = [member('trader', { lv })];
    for (const k of ['ecos', 'nexos', 'ale', 'bio']) {
      const p = priceOf(k);
      assert.equal(buyPrice(k), p, `compra ${k} nivel ${lv}`);
      assert.equal(sellOf(k), Math.max(1, Math.floor(p * SELL_RATE * (1 + eff))), `venta ${k} nivel ${lv}`);
    }
    assert.ok(sellOf('ecos') > Math.floor(priceOf('ecos') * SELL_RATE), `vende más con nivel ${lv}`);
  }
  fresh();
  assert.equal(buyPrice('ecos'), priceOf('ecos'));
  assert.equal(sellOf('ecos'), Math.floor(priceOf('ecos') * SELL_RATE));
});

test('Pilotaje paga 1/2/3/4 ¢ por Progreso con tope de 15 pagados al día', () => {
  for (const [lv, pm] of [[1, 1], [2, 2], [3, 3], [4, 4]]) {
    const s = fresh();
    s.ship.crew = [member('pilot', { lv })];
    for (let i = 0; i < PILOT_PROGRESS_DAY; i++) assert.equal(pilotProgressPay(), pm, `nivel ${lv}, progreso ${i + 1}`);
    assert.equal(pilotProgressPay(), 0);
    assert.deepEqual(s.ship.roleDay, { day: '2026-11-14', pilot: PILOT_PROGRESS_DAY, medic: 0 });
  }
  const s = fresh();
  s.ship.crew = [member('pilot', { lv: 4 })];
  for (let i = 0; i < PILOT_PROGRESS_DAY; i++) pilotProgressPay();
  assert.equal(pilotProgressPay(), 0);
  clock('2026-11-15T10:00:00');
  assert.equal(pilotProgressPay(), 4);
  assert.deepEqual(s.ship.roleDay, { day: '2026-11-15', pilot: 1, medic: 0 });
});

test('el Salón rebaja los sueldos', () => {
  fresh();
  assert.equal(wageOf(100), 100);
  fresh({ modules: { social: { lv: 5, cond: 100 } } });
  assert.equal(wageOf(100), 60);
});
