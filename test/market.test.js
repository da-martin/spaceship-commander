// Tope de compra del mercado (docs/plan-urgentes.md, punto 4): MARKET_BUY_DAY por material, sistema y día.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MARKET_BUY_DAY } from '../public/js/config.js';
import { buyLeft, buyMat, buyPrice } from '../public/js/core/shipyard.js';
import { normState } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

test('se compran como mucho MARKET_BUY_DAY unidades de cada material al día; vender no cuenta', () => {
  const s = fresh({ wallet: { mc: 100000 } });
  assert.equal(MARKET_BUY_DAY, 10);
  assert.deepEqual(buyMat('bio', 5), { mc: buyPrice('bio') * 5 });
  assert.equal(buyLeft('bio'), 5);
  assert.deepEqual(buyMat('bio', 6), { why: 'left' });   // no se compra a medias
  assert.equal(s.wallet.bio, 5);
  buyMat('bio', 5);
  assert.equal(buyLeft('bio'), 0);
  assert.deepEqual(buyMat('bio', 1), { why: 'left' });
  assert.equal(s.wallet.bio, 10);
  assert.equal(buyLeft('ecos'), 10);   // cada material, el suyo
  assert.ok(buyMat('ecos', 10).mc > 0);
});

test('el tope vuelve al día siguiente y es de cada sistema', () => {
  const s = fresh({ wallet: { mc: 100000 } });
  buyMat('bio', 10);
  s.ship.system = 'canopo';
  assert.equal(buyLeft('bio'), 10);
  s.ship.system = 'madre';
  clock('2026-11-15T09:00:00');
  assert.equal(buyLeft('bio'), 10);
  assert.ok(buyMat('bio', 10).mc > 0);
});

test('sin ¢ no se compra ni cuenta para el tope', () => {
  const s = fresh({ wallet: { mc: 0 } });
  assert.deepEqual(buyMat('bio', 1), { why: 'mc' });
  assert.equal(buyLeft('bio'), 10);
  assert.equal(s.ship.market ?? null, null);
});

test('las partidas de antes no traen compras; lo guardado se normaliza', () => {
  const old = fresh(); delete old.ship.market;
  assert.equal(normState(old).ship.market, null);
  const s = fresh();
  s.ship.market = { day: '2026-11-14', sys: 'madre', bought: { bio: 4, mc: 9, raro: 2, ecos: -3 } };
  assert.deepEqual(normState(s).ship.market, { day: '2026-11-14', sys: 'madre', bought: { bio: 4 } });
  s.ship.market = { day: 'ayer', sys: 'madre', bought: {} };
  assert.equal(normState(s).ship.market, null);
});
