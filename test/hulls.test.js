// Cascos (docs/plan-naves.md): catálogo, partida, desbloqueo, precio, cuándo se puede cambiar (fase 1) y especialidad (fase 6).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HULLS, HULL_START, RANKS, SIZES } from '../public/js/config.js';
import { MISSIONS } from '../public/js/missions.js';
import { SYSTEMS } from '../public/js/systems.js';
import { normShip } from '../public/js/store.js';
import { armorTxt, hullArmor, hullLock, hullManeuver, hullOf, hullQuote, hullUnlocked, maneuverTxt, refitBlock, REFIT_WHY, shownHulls, specFits, specMult, specTxt } from '../public/js/core/hulls.js';
import { addEffort } from '../public/js/core/ship.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const fragata = RANKS.find((r) => r[0] === 'Capitán de fragata')[1];
const finish = (s, sys) => { s.ship.story[sys] = SYSTEMS[sys].story.length; };

test('el catálogo apunta a rangos, sistemas, tamaños, temas y dificultades que existen', () => {
  const topics = new Set(MISSIONS.map((m) => m.topic));
  assert.deepEqual(Object.keys(HULLS), ['faro', 'halcon', 'sombra', 'halo', 'bastion', 'tridente', 'arca', 'mantis', 'dardo', 'mula', 'yunque']);
  assert.equal(HULLS[HULL_START].unlock, undefined);
  for (const [id, h] of Object.entries(HULLS)) {
    if (id === HULL_START) continue;
    if (h.unlock.rank) assert.ok(RANKS.some((r) => r[0] === h.unlock.rank), id);
    else assert.ok(SYSTEMS[h.unlock.story]?.story.length > 0, id);
    assert.ok(h.mc > 0, id);
    if (h.spec.size) assert.ok(SIZES[h.spec.size], id);
    else if (h.spec.diff) assert.ok(['easy', 'normal', 'hard'].includes(h.spec.diff), id);
    else for (const t of h.spec.topics) assert.ok(topics.has(t), `${id}: ${t}`);
  }
  // los de temas cubren los ocho temas (el par cruzado de la Mantis repite dos)
  const used = Object.values(HULLS).flatMap((h) => h.spec?.topics || []);
  assert.equal(used.length, 10);
  assert.deepEqual(new Set(used), topics);
});

test('cada casco tiene reactor con nombre propio; los tres nuevos, los suyos', () => {
  const names = Object.values(HULLS).map((h) => h.reactor);
  assert.ok(names.every((n) => typeof n === 'string' && n.trim() === n && n.length > 0));
  assert.equal(new Set(names).size, names.length);
  assert.equal(HULLS.dardo.reactor, 'Inyector Lineal');
  assert.equal(HULLS.mantis.reactor, 'Inyector de Ráfaga');
  assert.equal(HULLS.mula.reactor, 'Turbina de Arrastre');
});

test('stats de casco: Faro 0/0, contrapartida salvo Halo y Tridente, y valores de la tabla', () => {
  const STATS = {
    faro: [0, 0], halcon: [-2, 10], sombra: [-1, 5], halo: [1, 0], bastion: [3, -10], tridente: [0, 5],
    arca: [2, -5], mantis: [-1, 5], dardo: [-1, 5], mula: [2, -10], yunque: [3, -5],
  };
  const NO_DRAWBACK = new Set(['halo', 'tridente']);
  for (const [id, h] of Object.entries(HULLS)) {
    assert.deepEqual([h.armor, h.maneuver], STATS[id], id);
    assert.deepEqual([hullArmor(id), hullManeuver(id)], STATS[id], id);
    const a = hullArmor(id), m = hullManeuver(id);
    assert.ok(Number.isInteger(a) && Number.isInteger(m), id);
    if (id === 'faro') assert.deepEqual([a, m], [0, 0]);
    else if (NO_DRAWBACK.has(id)) {
      assert.ok(a >= 0 && m >= 0 && (a > 0 || m > 0), `${id}: ${a}/${m}`);
      assert.ok(a <= 3 && m <= 10, `${id}: ${a}/${m}`);
    } else {
      assert.ok((a > 0 && m < 0) || (a < 0 && m > 0), `${id}: ${a}/${m}`);
      assert.ok(a >= -3 && a <= 3 && m >= -10 && m <= 10, `${id}: ${a}/${m}`);
    }
  }
  for (const id of ['nave', 'toString', undefined]) assert.deepEqual([hullArmor(id), hullManeuver(id)], [0, 0]);
  assert.equal(armorTxt('bastion'), 'Blindaje +3');
  assert.equal(maneuverTxt('bastion'), 'Maniobra −10 %');
  assert.equal(armorTxt('halcon'), 'Blindaje −2');
  assert.equal(maneuverTxt('halcon'), 'Maniobra +10 %');
  assert.equal(armorTxt('faro'), 'Blindaje 0');
  assert.equal(maneuverTxt('faro'), 'Maniobra 0 %');
  assert.equal(armorTxt('nave'), 'Blindaje 0');
  assert.equal(maneuverTxt('nave'), 'Maniobra 0 %');
});

test('materiales del primer montaje de cada casco, según la tabla', () => {
  const MATS = {
    halcon: { ale: 8, ecos: 6 }, sombra: { ecos: 8, nexos: 6 }, halo: { ale: 8, ecos: 8 },
    bastion: { ale: 8, bio: 8 }, tridente: { ale: 8, bio: 8 }, arca: { ale: 8, nexos: 8 },
    mantis: { ale: 8, ecos: 6 }, dardo: { ale: 8, ecos: 6 }, mula: { nexos: 10, bio: 8 }, yunque: { ale: 12, bio: 8 },
  };
  assert.equal(HULLS.faro.mats, undefined);
  for (const [id, mats] of Object.entries(MATS)) assert.deepEqual(HULLS[id].mats, mats, id);
  let total = 0;
  for (const id of Object.keys(MATS)) for (const n of Object.values(MATS[id])) total += n;
  assert.ok(total >= 158 - 2 && total <= 158 + 2);   // la tabla suma 156; ronda las 158 previstas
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

test('Mantis se desbloquea al llegar a Capitán de fragata; Dardo y Mula por rango; Yunque al acabar Aquerón', () => {
  const s = fresh();
  s.cmd.xp = fragata;
  assert.equal(hullUnlocked('mantis'), true);
  assert.equal(hullLock('dardo').rank, 'Capitán de navío');
  assert.equal(hullLock('mula').rank, 'Comodoro');
  assert.deepEqual(hullLock('yunque'), { kind: 'story', system: 'aqueron' });
  // el Yunque es secreto: no sale en el Muelle hasta desbloquearlo
  assert.ok(!shownHulls().includes('yunque'));
  assert.ok(shownHulls().includes('arca'));
  s.ship.story.aqueron = SYSTEMS.aqueron.finale;
  assert.equal(hullUnlocked('yunque'), true);
  assert.ok(shownHulls().includes('yunque'));
});

test('Halcón y Sombra se desbloquean al llegar a Capitán de fragata', () => {
  const s = fresh();
  s.cmd.xp = fragata - 340;
  assert.deepEqual(hullLock('halcon'), { kind: 'rank', rank: 'Capitán de fragata', need: 340 });
  assert.equal(hullUnlocked('sombra'), false);
  s.cmd.xp = fragata;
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
  s.ship.story.canopo = SYSTEMS.canopo.finale - 1;
  assert.equal(hullUnlocked('bastion'), false);
  s.ship.story.canopo = SYSTEMS.canopo.finale;   // el epílogo no hace falta
  assert.equal(hullUnlocked('bastion'), true);
  finish(s, 'canopo');
  assert.equal(hullUnlocked('bastion'), true);
  assert.equal(hullUnlocked('halo'), false);
  assert.equal(hullUnlocked('faro'), true);
  assert.equal(hullUnlocked('nave'), false);
});

test('precio y tiempo: primer montaje, sin estrenar y ya llevado', () => {
  const s = fresh();
  assert.equal(hullQuote('faro'), null);   // es el que llevas
  assert.deepEqual(hullQuote('halcon'), { mc: 1000, mats: { ale: 8, ecos: 6 }, hours: 12, first: true });
  assert.deepEqual(hullQuote('arca'), { mc: 2000, mats: { ale: 8, nexos: 8 }, hours: 12, first: true });
  s.ship.hulls.halcon = { worn: false };   // pagado, se canceló su primer montaje
  assert.deepEqual(hullQuote('halcon'), { mc: 150, mats: {}, hours: 12, first: true });
  s.ship.hulls.halcon.worn = true;
  assert.deepEqual(hullQuote('halcon'), { mc: 150, mats: {}, hours: 4, first: false });
  s.ship.hull = 'halcon';
  assert.deepEqual(hullQuote('faro'), { mc: 150, mats: {}, hours: 4, first: false });
  assert.equal(hullQuote('nave'), null);
});

test('el Taller abarata el cambio de casco, pero no los materiales', () => {
  fresh({ modules: { craft: { lv: 2, cond: 100 } } });   // −16 %
  assert.deepEqual(hullQuote('halcon'), { mc: 840, mats: { ale: 8, ecos: 6 }, hours: 12, first: true });
  fresh({ modules: { craft: { lv: 2, cond: 50 } } });    // dañado: −8 %
  assert.equal(hullQuote('arca').mc, 1840);
  assert.deepEqual(hullQuote('arca').mats, { ale: 8, nexos: 8 });
});

test('solo se empieza en el Sistema Madre, sin contrato, sin votación y con ¢ y materiales', () => {
  const s = fresh({ wallet: { mc: 1000, ale: 8, ecos: 6 } });
  s.cmd.xp = fragata;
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
  s.wallet.mc = 1000; s.wallet.ecos = 5;
  assert.equal(refitBlock('halcon'), 'funds');   // falta 1 ecos
  s.wallet.ecos = 6;
  assert.equal(refitBlock('halcon'), null);
  s.ship.hulls.halcon = { worn: false };   // ya pagado: solo 150, sin materiales
  s.wallet.mc = 150; s.wallet.ale = 0; s.wallet.ecos = 0;
  assert.equal(refitBlock('halcon'), null);
  for (const k of ['unknown', 'current', 'locked', 'away', 'busy', 'voting', 'funds']) assert.ok(REFIT_WHY[k], k);
});

/* ---------- especialidad (fase 6) ---------- */

const mission = (over = {}) => ({
  id: 'o1', kind: 'open', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 10, progress: 0,
  reward: { mc: 500, mats: {} }, urgent: false, postedOn: '2026-11-10',
  acceptedOn: '2026-11-10', acceptedAt: new Date('2026-11-10T10:00:00').getTime(), ...over,
});

test('cada casco tiene su especialidad: un tamaño o dos temas, y el Faro ninguna', () => {
  fresh();
  const fits = (id, o) => specFits(mission(o), id);
  assert.equal(fits('faro', {}), false);
  assert.equal(fits('halcon', { size: 'short' }), true);
  assert.equal(fits('halcon', { size: 'mid' }), false);
  assert.equal(fits('arca', { size: 'long' }), true);
  assert.equal(fits('halo', { topic: 'Exploración' }), true);
  assert.equal(fits('halo', { topic: 'Minería' }), true);
  assert.equal(fits('halo', { topic: 'Rescate' }), false);
  assert.equal(fits('sombra', { topic: 'Reconocimiento' }), true);
  assert.equal(fits('sombra', { topic: 'Patrulla' }), true);
  assert.equal(fits('bastion', { topic: 'Chárter' }), true);
  assert.equal(fits('bastion', { topic: 'Transporte' }), true);
  assert.equal(fits('tridente', { topic: 'Rescate' }), true);
  assert.equal(fits('tridente', { topic: 'Escolta' }), true);
  // las urgentes (con plazo) y los capítulos de historia no cuentan
  assert.equal(fits('halo', { kind: 'run', size: undefined, days: 3 }), false);
  assert.equal(fits('halo', { story: true }), false);
  assert.equal(specTxt('faro'), 'Todoterreno');
  assert.equal(specTxt('halcon'), 'Misiones cortas · +8 % ¢');
  assert.equal(specTxt('arca'), 'Misiones largas · +8 % ¢');
  assert.equal(specTxt('halo'), 'Exploración y Minería · +8 % ¢');
});

test('nuevos cascos: Dardo (medias), Mantis (patrulla/escolta), Mula (fáciles), Yunque (difíciles)', () => {
  fresh();
  const fits = (id, o) => specFits(mission(o), id);
  // Dardo: tamaño medio
  assert.equal(fits('dardo', { size: 'mid' }), true);
  assert.equal(fits('dardo', { size: 'short' }), false);
  assert.equal(fits('dardo', { size: 'long' }), false);
  assert.equal(specTxt('dardo'), 'Misiones medias · +8 % ¢');

  // Mantis: par cruzado patrulla + escolta
  assert.equal(fits('mantis', { topic: 'Patrulla' }), true);
  assert.equal(fits('mantis', { topic: 'Escolta' }), true);
  assert.equal(fits('mantis', { topic: 'Reconocimiento' }), false);
  assert.equal(fits('mantis', { topic: 'Rescate' }), false);
  assert.equal(specTxt('mantis'), 'Patrulla y Escolta · +8 % ¢');

  // Mula: dificultad fácil
  assert.equal(fits('mula', { diff: 'easy' }), true);
  assert.equal(fits('mula', { diff: 'normal' }), false);
  assert.equal(fits('mula', { diff: 'hard' }), false);
  assert.equal(specTxt('mula'), 'Misiones fáciles · +8 % ¢');

  // Yunque: dificultad difícil
  assert.equal(fits('yunque', { diff: 'hard' }), true);
  assert.equal(fits('yunque', { diff: 'normal' }), false);
  assert.equal(fits('yunque', { diff: 'easy' }), false);
  assert.equal(specTxt('yunque'), 'Misiones difíciles · +8 % ¢');

  // las de plazo/historia no cuentan tampoco para dificultad
  assert.equal(fits('yunque', { diff: 'hard', kind: 'run', size: undefined, days: 3 }), false);
  assert.equal(fits('mula', { diff: 'easy', story: true }), false);
});

test('al cobrar una misión de la especialidad, +8 % de ¢ y una línea en el informe', () => {
  const s = fresh();
  s.ship.hull = 'halo'; s.ship.hulls.halo = { worn: true };
  assert.equal(specMult(mission()), 1.08);
  s.ship.contract = mission();
  addEffort(11, '2026-11-14');   // el Halo pesa −5 %: 11 × 0,95 = 10,45, cruza la cuota 10
  assert.equal(s.wallet.mc, 540);
  const e = s.ship.log.at(-1);
  assert.ok(e.lines.includes('Especialidad del Halo: +8 % de ¢'), e.lines.join(' | '));
  // la misma misión con el Faro: sin bonificación
  const t = fresh();
  t.ship.contract = mission();
  addEffort(10, '2026-11-14');
  assert.equal(t.wallet.mc, 500);
  assert.ok(!t.ship.log.at(-1).lines.some((l) => l.startsWith('Especialidad')));
});
