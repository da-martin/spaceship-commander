// Cascos, fase 1 (docs/plan-naves.md): catálogo, partida, desbloqueo, precio y cuándo se puede cambiar.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HULLS, HULL_START, RANKS, SIZES } from '../public/js/config.js';
import { MISSIONS } from '../public/js/missions.js';
import { SYSTEMS } from '../public/js/systems.js';
import { normShip } from '../public/js/store.js';
import { hullLock, hullOf, hullQuote, hullUnlocked, refitBlock, REFIT_WHY } from '../public/js/core/hulls.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const navio = RANKS.find((r) => r[0] === 'Capitán de navío')[1];
const finish = (s, sys) => { s.ship.story[sys] = SYSTEMS[sys].story.length; };

test('el catálogo apunta a rangos, sistemas, tamaños y temas que existen', () => {
  const topics = new Set(MISSIONS.map((m) => m.topic));
  assert.deepEqual(Object.keys(HULLS), ['faro', 'halcon', 'sombra', 'halo', 'bastion', 'tridente', 'arca']);
  assert.equal(HULLS[HULL_START].unlock, undefined);
  for (const [id, h] of Object.entries(HULLS)) {
    if (id === HULL_START) continue;
    if (h.unlock.rank) assert.ok(RANKS.some((r) => r[0] === h.unlock.rank), id);
    else assert.ok(SYSTEMS[h.unlock.story]?.story.length > 0, id);
    assert.ok(h.mc > 0, id);
    if (h.spec.size) assert.ok(SIZES[h.spec.size], id);
    else for (const t of h.spec.topics) assert.ok(topics.has(t), `${id}: ${t}`);
  }
  // los cuatro de temas se reparten los ocho temas, sin repetir
  const used = Object.values(HULLS).flatMap((h) => h.spec?.topics || []);
  assert.equal(used.length, 8);
  assert.deepEqual(new Set(used), topics);
});

test('una partida nueva lleva el Faro, y las antiguas también', () => {
  const s = fresh();
  assert.equal(s.ship.hull, 'faro');
  assert.deepEqual(s.ship.hulls, { faro: { worn: true } });
  assert.equal(hullOf().name, 'Faro');
  const old = normShip({ modules: {} });
  assert.equal(old.hull, 'faro');
  assert.deepEqual(old.hulls, { faro: { worn: true } });
});

test('la partida guarda los cascos pagados y llevados, y limpia lo que no vale', () => {
  const s = normShip({ hull: 'halcon', hulls: { sombra: {}, halo: { worn: true }, nave: { worn: true }, arca: true } });
  assert.equal(s.hull, 'halcon');
  assert.deepEqual(s.hulls, { faro: { worn: true }, halcon: { worn: true }, sombra: { worn: false }, halo: { worn: true }, arca: { worn: false } });
  assert.equal(normShip({ hull: 'nave' }).hull, 'faro');
  assert.equal(normShip({ hull: 'toString' }).hull, 'faro');
  assert.deepEqual(normShip({ hulls: { faro: { worn: false } } }).hulls, { faro: { worn: true } });
});

test('Halcón y Sombra se desbloquean al llegar a Capitán de navío', () => {
  const s = fresh();
  s.cmd.xp = navio - 340;
  assert.deepEqual(hullLock('halcon'), { kind: 'rank', rank: 'Capitán de navío', need: 340 });
  assert.equal(hullUnlocked('sombra'), false);
  s.cmd.xp = navio;
  assert.equal(hullLock('halcon'), null);
  assert.equal(hullUnlocked('sombra'), true);
  // uno ya pagado no se vuelve a bloquear si bajan los méritos
  s.ship.hulls.halcon = { worn: false };
  s.cmd.xp = 0;
  assert.equal(hullUnlocked('halcon'), true);
  assert.equal(hullUnlocked('sombra'), false);
});

test('los de historia se desbloquean al acabar la de su sistema', () => {
  const s = fresh();
  assert.deepEqual(hullLock('bastion'), { kind: 'story', system: 'canopo' });
  s.ship.story.canopo = SYSTEMS.canopo.story.length - 1;
  assert.equal(hullUnlocked('bastion'), false);
  finish(s, 'canopo');
  assert.equal(hullUnlocked('bastion'), true);
  assert.equal(hullUnlocked('halo'), false);
  assert.equal(hullUnlocked('faro'), true);
  assert.equal(hullUnlocked('nave'), false);
});

test('precio y tiempo: primer montaje, sin estrenar y ya llevado', () => {
  const s = fresh();
  assert.equal(hullQuote('faro'), null);   // es el que llevas
  assert.deepEqual(hullQuote('halcon'), { mc: 800, hours: 48, first: true });
  assert.deepEqual(hullQuote('arca'), { mc: 1500, hours: 48, first: true });
  s.ship.hulls.halcon = { worn: false };   // pagado, se canceló su primer montaje
  assert.deepEqual(hullQuote('halcon'), { mc: 150, hours: 48, first: true });
  s.ship.hulls.halcon.worn = true;
  assert.deepEqual(hullQuote('halcon'), { mc: 150, hours: 24, first: false });
  s.ship.hull = 'halcon';
  assert.deepEqual(hullQuote('faro'), { mc: 150, hours: 24, first: false });
  assert.equal(hullQuote('nave'), null);
});

test('el Taller abarata el cambio de casco', () => {
  fresh({ modules: { craft: { lv: 2, cond: 100 } } });   // −20 %
  assert.deepEqual(hullQuote('halcon'), { mc: 640, hours: 48, first: true });
  fresh({ modules: { craft: { lv: 2, cond: 50 } } });    // dañado: −10 %
  assert.equal(hullQuote('arca').mc, 1350);
});

test('solo se empieza en el Sistema Madre, sin contrato, sin votación y con ¢', () => {
  const s = fresh({ wallet: { mc: 1000 } });
  s.cmd.xp = navio;
  assert.equal(refitBlock('halcon'), null);
  assert.equal(refitBlock('faro'), 'current');
  assert.equal(refitBlock('halo'), 'locked');
  assert.equal(refitBlock('nave'), 'unknown');
  assert.equal(refitBlock('halcon', { voting: true }), 'voting');
  s.ship.contract = { id: 'c', kind: 'open', quota: 20, progress: 0 };
  assert.equal(refitBlock('halcon'), 'busy');
  s.ship.contract = null;
  s.ship.system = 'canopo';
  assert.equal(refitBlock('halcon'), 'away');
  s.ship.system = 'madre';
  s.wallet.mc = 799;
  assert.equal(refitBlock('halcon'), 'funds');
  s.ship.hulls.halcon = { worn: false };   // ya pagado: solo 150
  assert.equal(refitBlock('halcon'), null);
  for (const k of ['unknown', 'current', 'locked', 'away', 'busy', 'voting', 'funds']) assert.ok(REFIT_WHY[k], k);
});
