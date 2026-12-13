// Cascos (docs/plan-naves.md): catálogo, partida, desbloqueo, precio, cuándo se puede cambiar (fase 1) y especialidad (fase 6).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HULLS, HULL_START, RANKS, SIZES } from '../public/js/config.js';
import { MISSIONS } from '../public/js/missions.js';
import { SYSTEMS } from '../public/js/systems.js';
import { normShip } from '../public/js/store.js';
import { hullLock, hullOf, hullQuote, hullUnlocked, refitBlock, REFIT_WHY, shownHulls, specFits, specMult, specTxt } from '../public/js/core/hulls.js';
import { addEffort } from '../public/js/core/ship.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const corbeta = RANKS.find((r) => r[0] === 'Capitán de corbeta')[1];
const fragata = RANKS.find((r) => r[0] === 'Capitán de fragata')[1];
const navio = RANKS.find((r) => r[0] === 'Capitán de navío')[1];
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

test('los cascos de rango se desbloquean escalonados: dos en Capitán de corbeta, dos en Capitán de fragata y uno en Capitán de navío', () => {
  const s = fresh();
  // 899: justo por debajo de Capitán de corbeta, todo sigue bloqueado
  s.cmd.xp = corbeta - 1;
  assert.deepEqual(hullLock('halcon'), { kind: 'rank', rank: 'Capitán de corbeta', need: 1 });
  assert.deepEqual(hullLock('sombra'), { kind: 'rank', rank: 'Capitán de corbeta', need: 1 });
  // 900: Capitán de corbeta desbloquea el Halcón y la Sombra
  s.cmd.xp = corbeta;
  assert.equal(hullUnlocked('halcon'), true);
  assert.equal(hullUnlocked('sombra'), true);
  assert.equal(hullLock('dardo').rank, 'Capitán de fragata');
  assert.equal(hullLock('mantis').rank, 'Capitán de fragata');
  assert.equal(hullLock('mula').rank, 'Capitán de navío');
  // 1499: justo por debajo de Capitán de fragata, el Dardo y la Mantis siguen bloqueados
  s.cmd.xp = fragata - 1;
  assert.equal(hullUnlocked('dardo'), false);
  assert.equal(hullUnlocked('mantis'), false);
  // 1500: Capitán de fragata desbloquea el Dardo y la Mantis
  s.cmd.xp = fragata;
  assert.equal(hullUnlocked('dardo'), true);
  assert.equal(hullUnlocked('mantis'), true);
  assert.equal(hullUnlocked('mula'), false);
  // 2399: justo por debajo de Capitán de navío, la Mula sigue bloqueada
  s.cmd.xp = navio - 1;
  assert.deepEqual(hullLock('mula'), { kind: 'rank', rank: 'Capitán de navío', need: 1 });
  assert.equal(hullUnlocked('mula'), false);
  // 2400: Capitán de navío desbloquea la Mula
  s.cmd.xp = navio;
  assert.equal(hullUnlocked('mula'), true);
});

test('el Yunque sigue siendo el único secreto y se desbloquea al acabar Aquerón', () => {
  const s = fresh();
  assert.deepEqual(hullLock('yunque'), { kind: 'story', system: 'aqueron' });
  // el Yunque es secreto: no sale en el Muelle hasta desbloquearlo
  assert.ok(!shownHulls().includes('yunque'));
  assert.ok(shownHulls().includes('arca'));
  s.ship.story.aqueron = SYSTEMS.aqueron.finale;
  assert.equal(hullUnlocked('yunque'), true);
  assert.ok(shownHulls().includes('yunque'));
});

test('un casco ya pagado no se vuelve a bloquear si bajan los méritos', () => {
  const s = fresh();
  s.cmd.xp = corbeta;
  assert.equal(hullUnlocked('halcon'), true);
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
  assert.deepEqual(hullQuote('halcon'), { mc: 1000, hours: 24, first: true });
  assert.deepEqual(hullQuote('arca'), { mc: 2000, hours: 24, first: true });
  s.ship.hulls.halcon = { worn: false };   // pagado, se canceló su primer montaje
  assert.deepEqual(hullQuote('halcon'), { mc: 150, hours: 24, first: true });
  s.ship.hulls.halcon.worn = true;
  assert.deepEqual(hullQuote('halcon'), { mc: 150, hours: 12, first: false });
  s.ship.hull = 'halcon';
  assert.deepEqual(hullQuote('faro'), { mc: 150, hours: 12, first: false });
  assert.equal(hullQuote('nave'), null);
});

test('el Taller abarata el cambio de casco', () => {
  fresh({ modules: { craft: { lv: 2, cond: 100 } } });   // −20 %
  assert.deepEqual(hullQuote('halcon'), { mc: 800, hours: 24, first: true });
  fresh({ modules: { craft: { lv: 2, cond: 50 } } });    // dañado: −10 %
  assert.equal(hullQuote('arca').mc, 1800);
});

test('solo se empieza en el Sistema Madre, sin contrato, sin votación y con ¢', () => {
  const s = fresh({ wallet: { mc: 1000 } });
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
  s.ship.hulls.halcon = { worn: false };   // ya pagado: solo 150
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
  addEffort(10, '2026-11-14');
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
