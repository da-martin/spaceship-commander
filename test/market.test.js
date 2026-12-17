// Mercado dinámico diario (docs/plan-equilibrio.md, fase 5a): +2 % por unidad comprada
// y −1 % por unidad vendida, por sistema y material, con reinicio diario y sin tope de compra.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MATS, SELL_RATE } from '../public/js/config.js';
import { buyMat, buyPrice, marketPressure, priceOf, sellMat, sellOf } from '../public/js/core/shipyard.js';
import { normState } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const D = '2026-11-14';
const factor = (b, s) => Math.min(2, Math.max(0.5, 1 + 0.02 * b - 0.01 * s));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('comprar sube el precio y vender lo baja, por material y con la presión antes de redondear', () => {
  const s = fresh({ wallet: { mc: 100000, bio: 1 } });
  const base = priceOf('bio');
  assert.equal(buyPrice('bio'), base);
  assert.equal(sellOf('bio'), Math.max(1, Math.floor(base * SELL_RATE)));

  assert.deepEqual(buyMat('bio'), { mc: base });
  near(marketPressure('bio'), 1.02);
  assert.equal(buyPrice('bio'), Math.round(base * 1.02));
  assert.equal(sellOf('bio'), Math.max(1, Math.floor(base * 1.02 * SELL_RATE)));
  assert.deepEqual(s.ship.market, { day: D, bought: { madre: { bio: 1 } }, sold: {} });

  const sp = sellOf('bio');
  assert.deepEqual(sellMat('bio'), { mc: sp });
  assert.equal(s.wallet.mc, 100000 - base + sp);
  assert.equal(s.wallet.bio, 1);
  assert.deepEqual(s.ship.market, { day: D, bought: { madre: { bio: 1 } }, sold: { madre: { bio: 1 } } });
  assert.equal(buyPrice('bio'), Math.round(base * 1.01));
  assert.equal(s.ship.books.days[D].in.sale, sp);
});

test('sin tope de 10: se pueden comprar muchas unidades, cada una más cara que la anterior', () => {
  const s = fresh({ wallet: { mc: 100000 } });
  const base = priceOf('bio');
  let total = 0;
  for (let i = 0; i < 15; i++) {
    const r = buyMat('bio');
    assert.ok(r.mc > 0);
    total += r.mc;
  }
  assert.equal(s.wallet.bio, 15);
  assert.deepEqual(s.ship.market, { day: D, bought: { madre: { bio: 15 } }, sold: {} });
  assert.ok(total > 15 * base);
  assert.equal(buyPrice('bio'), Math.round(base * factor(15, 0)));
  // Varias de una vez pagan cada unidad con su presión y dejan el mismo estado.
  const t = fresh({ wallet: { mc: 100000 } });
  let expected = 0;
  for (let i = 0; i < 5; i++) expected += Math.round(base * factor(i, 0));
  assert.deepEqual(buyMat('bio', 5), { mc: expected });
  assert.deepEqual(t.ship.market, { day: D, bought: { madre: { bio: 5 } }, sold: {} });
});

test('vender varias unidades baja la presión de cada siguiente y el precio no baja de 1 ¢', () => {
  const s = fresh({ wallet: { mc: 1000, ale: 3 } });
  const base = priceOf('ale');
  const one = Math.max(1, Math.floor(base * factor(0, 0) * SELL_RATE));
  const two = Math.max(1, Math.floor(base * factor(0, 1) * SELL_RATE));
  const three = Math.max(1, Math.floor(base * factor(0, 2) * SELL_RATE));
  assert.ok(one > two);
  assert.deepEqual(sellMat('ale', 3), { mc: one + two + three });
  assert.equal(s.wallet.ale, 0);
  assert.deepEqual(s.ship.market, { day: D, bought: {}, sold: { madre: { ale: 3 } } });
  // El factor se limita entre 0,5× y 2×.
  s.ship.market = { day: D, bought: { madre: { ale: 100 } }, sold: {} };
  assert.equal(marketPressure('ale'), 2);
  assert.equal(buyPrice('ale'), priceOf('ale') * 2);
  s.ship.market = { day: D, bought: {}, sold: { madre: { ale: 100 } } };
  assert.equal(marketPressure('ale'), 0.5);
  assert.equal(buyPrice('ale'), Math.max(1, Math.round(priceOf('ale') * 0.5)));
  assert.equal(sellOf('ale'), Math.max(1, Math.floor(priceOf('ale') * 0.5 * SELL_RATE)));
});

test('la presión es de cada sistema y cada material, se conserva al viajar y vuelve al día siguiente', () => {
  const s = fresh({ wallet: { mc: 100000 } });
  buyMat('bio');
  buyMat('bio');
  buyMat('ecos');
  assert.equal(s.ship.market.bought.madre.bio, 2);
  assert.equal(s.ship.market.bought.madre.ecos, 1);
  s.ship.system = 'canopo';
  near(marketPressure('bio'), 1);
  buyMat('bio');
  assert.deepEqual(s.ship.market.bought.canopo, { bio: 1 });
  assert.equal(s.ship.market.bought.madre.bio, 2);
  s.ship.system = 'madre';
  near(marketPressure('bio'), 1.04);
  near(marketPressure('ecos'), 1.02);
  clock('2026-11-15T09:00:00');
  near(marketPressure('bio'), 1);
  assert.equal(buyPrice('bio'), priceOf('bio'));
  buyMat('bio');
  assert.deepEqual(s.ship.market, { day: '2026-11-15', bought: { madre: { bio: 1 } }, sold: {} });
});

test('sin ¢ no se compra; sin material no se vende; lo que no se comercia no se toca', () => {
  const s = fresh({ wallet: { mc: 0 } });
  assert.deepEqual(buyMat('bio'), { why: 'mc' });
  assert.equal(s.ship.market ?? null, null);
  assert.deepEqual(sellMat('bio'), { why: 'stock' });
  s.ship.system = 'zeta';   // bio ×0: no se comercia
  s.wallet.mc = 1000; s.wallet.bio = 2;
  assert.deepEqual(buyMat('bio'), { why: 'sale' });
  assert.deepEqual(sellMat('bio'), { why: 'sale' });
  assert.equal(s.ship.market ?? null, null);
});

test('Comercio sigue bonificando la venta sobre el precio con presión', () => {
  const s = fresh({ wallet: { mc: 100000, ecos: 1 } });
  s.ship.crew = [{ id: 't', name: 'Vega', role: 'trader', lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false }];
  buyMat('ecos');
  assert.equal(sellOf('ecos'), Math.max(1, Math.floor(priceOf('ecos') * 1.02 * SELL_RATE * 1.1)));
  const r = sellMat('ecos');
  assert.equal(r.mc, Math.max(1, Math.floor(priceOf('ecos') * 1.02 * SELL_RATE * 1.1)));
});

test('normMarket guarda comprado y vendido por sistema; las partidas de antes se migran', () => {
  const old = fresh(); delete old.ship.market;
  assert.equal(normState(old).ship.market, null);
  const s = fresh();
  // formato viejo: solo el último sistema y solo lo comprado
  s.ship.market = { day: D, sys: 'madre', bought: { bio: 4, mc: 9, raro: 2, ecos: -3 } };
  assert.deepEqual(normState(s).ship.market, { day: D, bought: { madre: { bio: 4 } }, sold: {} });
  // formato nuevo: por sistema, comprado y vendido, sin entradas inválidas
  s.ship.market = {
    day: D,
    bought: { madre: { bio: 4 }, umbral: { ale: 2, mc: 1 }, kepler: { bio: 1 }, canopo: {} },
    sold: { madre: { ecos: 3 }, umbral: { bio: 0 }, kepler: { ale: 1 } },
  };
  assert.deepEqual(normState(s).ship.market, { day: D, bought: { madre: { bio: 4 }, umbral: { ale: 2 } }, sold: { madre: { ecos: 3 } } });
  s.ship.market = { day: 'ayer', bought: {}, sold: {} };
  assert.equal(normState(s).ship.market, null);
  // solo ventas también se guarda
  s.ship.market = { day: D, bought: {}, sold: { madre: { bio: 2 } } };
  assert.deepEqual(normState(s).ship.market, { day: D, bought: {}, sold: { madre: { bio: 2 } } });
});

test('los materiales disponibles incluyen los cuatro tipos y el precio base no cambia con la presión', () => {
  const s = fresh({ wallet: { mc: 100000 } });
  const bases = Object.fromEntries(MATS.map((k) => [k, priceOf(k)]));
  for (const k of MATS) buyMat(k);
  for (const k of MATS) assert.equal(priceOf(k), bases[k]);
  s.ship.market = null;
  for (const k of MATS) assert.equal(buyPrice(k), bases[k]);
});
