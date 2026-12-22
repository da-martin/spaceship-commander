// Rasgos de las misiones sin plazo (docs/plan-misiones.md, fase C): cambian cuánto
// cuenta el esfuerzo para la misión, no lo que se gana al completar.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HEAVY_P, HEAVY_P_ART, HIT, MODS, SHIELD_GAP, TRAITS } from '../public/js/config.js';
import { armShield, contractFrom, genOpenOffer, heavyP, hitOf, missionNight, rollTraits, rushMult, shieldGap, traitMult } from '../public/js/core/missions.js';
import { chapterContract } from '../public/js/core/chapters.js';
import { checkHabit, negText, tapNeg, untapNeg } from '../public/js/core/rewards.js';
import { addEffort, onUndo } from '../public/js/core/ship.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const mission = (traits, over = {}) => ({
  id: 'm1', kind: 'open', mid: 'esc-magnate', topic: 'Escolta', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 30, progress: 10,
  reward: { mc: 360, mats: { ale: 2 } }, urgent: false, postedOn: '2026-11-12', threat: 'pirates', traits, daily: {},
  acceptedOn: '2026-11-12', acceptedAt: new Date('2026-11-12T10:00:00').getTime(),
  shield: { armed: false, wait: 0 }, heavy: false, hits: 0, blocked: 0, struck: 1, ...over,   // 3 tramos: impactos en 5, 15 y 25
});
const task = (diff = 'normal') => ({ kind: 'task', diff });
const habit = (diff = 'normal') => ({ kind: 'habit', diff });
const withComms = () => fresh({ modules: { comms: { lv: 1, cond: 100 } } });

test('fácil trae un rasgo favorable; normal, uno neutro o adverso; difícil, dos adversos distintos', () => {
  fresh();
  for (let i = 0; i < 50; i++) {
    const e = rollTraits('easy'), n = rollTraits('normal'), h = rollTraits('hard');
    assert.equal(e.length, 1); assert.equal(TRAITS[e[0]].kind, 'good');
    assert.equal(n.length, 1); assert.ok(['mid', 'bad'].includes(TRAITS[n[0]].kind));
    assert.equal(h.length, 2); assert.notEqual(h[0], h[1]); assert.ok(h.every((k) => TRAITS[k].kind === 'bad'));
  }
});

test('las ofertas sin plazo traen rasgos; los capítulos de historia, no', () => {
  const s = fresh();
  for (let i = 0; i < 20; i++) assert.ok(genOpenOffer('2026-11-14').traits.length >= 1);
  assert.deepEqual(chapterContract('zeta', 1, 't1', 50).traits, ['watch']);       // solo la suya, fija
  assert.deepEqual(chapterContract('aqueron', 8, 't1', 90, new Date(), 90, 'abrir').traits, ['farshore', 'names']);
});

test('al aceptar una con rasgos, empieza a contar los puntos de cada día', () => {
  fresh();
  const c = contractFrom({ kind: 'open', topic: 'Escolta', threat: 'pirates', traits: ['window'], size: 'mid', window: 4, quota: 30, reward: { mc: 1 }, postedOn: '2026-11-14' });
  assert.deepEqual(c.daily, {});
});

test('los multiplicadores de cada rasgo', () => {
  fresh();
  const m = (traits, src, daily = {}) => traitMult({ traits, daily }, src, '2026-11-14');
  assert.equal(m(['solar'], task('hard')), 1.5);
  assert.equal(m(['solar'], habit('epic')), 1.5);
  assert.equal(m(['solar'], task('normal')), 1);
  assert.equal(m(['window'], task()), 2);
  assert.equal(m(['window'], task(), { '2026-11-14': 1 }), 1);
  assert.equal(m(['habits'], habit()), 1.5);
  assert.equal(m(['habits'], task()), 0.5);
  assert.equal(m(['errands'], task()), 1.5);
  assert.equal(m(['errands'], habit()), 0.5);
  assert.equal(m(['armored'], task('easy')), 0.5);
  assert.equal(m(['armored'], task('micro')), 0.5);
  assert.equal(m(['armored'], task('normal')), 1);
  assert.equal(m(['solar', 'errands'], task('hard')), 2.25);
  assert.equal(m([], task()), 1);
});

test('los rasgos cambian el avance de la misión, no la actividad del día', () => {
  const s = fresh();
  s.ship.contract = mission(['habits']);
  const g = { ef: 1 };
  addEffort(1, '2026-11-14', g, habit());
  assert.equal(g.cef, 1.5);
  assert.equal(s.ship.contract.progress, 11.5);
  assert.equal(s.ship.activity['2026-11-14'], 1);
});

test('Ventana de lanzamiento: lo primero del día cuenta ×2; deshacerlo la deja libre otra vez', () => {
  const s = fresh();
  s.ship.contract = mission(['window']);
  const a = { ef: 1, day: '2026-11-14' }, b = { ef: 1, day: '2026-11-14' };
  addEffort(1, '2026-11-14', a, task()); a.c = 'm1';
  addEffort(1, '2026-11-14', b, task()); b.c = 'm1';
  assert.deepEqual([a.cef, b.cef, s.ship.contract.progress], [2, 1, 13]);
  onUndo(b); onUndo(a);
  assert.equal(s.ship.contract.progress, 10);
  assert.equal(s.ship.contract.daily['2026-11-14'], undefined);
  const c = { ef: 1 };
  addEffort(1, '2026-11-14', c, task());
  assert.equal(c.cef, 2);
});

test('Regenerativo: una noche sin avance la misión retrocede un 10 %, y el escudo no lo para', () => {
  const s = withComms();
  s.ship.contract = mission(['regen'], { shield: { armed: true, wait: 0 } });
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 7);   // 10 − 10 % de 30
  assert.deepEqual([s.ship.contract.blocked, s.ship.contract.shield.armed], [0, true]);   // la noche ya no trae impacto
  assert.ok(s.ship.log.some((e) => /Regenerativo: la misión retrocede 3 puntos/.test(e.title)));
});

test('Regenerativo: con algo hecho ese día, nada', () => {
  const s = withComms();
  s.ship.contract = mission(['regen'], { daily: { '2026-11-13': 1 } });
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 10);
});

test('Regenerativo: una caída en un hábito negativo resta aunque haya avance y varias caídas restan una vez', () => {
  const s = withComms(), h = { id: 'n', type: 'neg', diff: 'normal', areas: [], log: {} };
  s.habits.push(h);
  s.ship.contract = mission(['regen'], { daily: { '2026-11-13': 4 } });
  tapNeg(h, '2026-11-13'); tapNeg(h, '2026-11-14');
  tapNeg(h, '2026-11-13'); tapNeg(h, '2026-11-13');
  assert.equal(s.ship.contract.progress, 10);   // la caída no toca la misión por sí sola
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 7);    // 10 − 10 % de 30, una sola vez
  assert.ok(s.ship.log.some((e) => /Regenerativo: la misión retrocede 3 puntos/.test(e.title) && e.lines.includes('Una caída en un hábito negativo.')));
  missionNight('2026-11-14');
  assert.equal(s.ship.contract.progress, 4);    // la otra caída es de otra noche
});

test('Regenerativo: una caída deshecha antes de la noche no resta', () => {
  const s = withComms(), h = { id: 'n', type: 'neg', diff: 'normal', areas: [], log: {} };
  s.habits.push(h);
  s.ship.contract = mission(['regen'], { daily: { '2026-11-13': 2 } });
  tapNeg(h, '2026-11-13'); untapNeg(h, '2026-11-13');
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 10);
});

test('Regenerativo: el día en que se acepta no cuenta, y Moral alta lo suprime aunque haya caída', () => {
  const s = withComms(), h = { id: 'n', type: 'neg', diff: 'normal', areas: [], log: { '2026-11-13': 1 } };
  s.habits.push(h);
  s.ship.contract = mission(['regen'], { acceptedOn: '2026-11-13', daily: {} });
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 10);
  s.ship.contract = mission(['regen'], { progress: 8, suppress: { trait: 'regen', until: 20 } });
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 8);
});

test('Regenerativo: la regla de historia y el capítulo en grupo restan el 10 % de la parte por persona con una caída', () => {
  const s = withComms(), h = { id: 'n', type: 'neg', diff: 'normal', areas: [], log: { '2026-11-13': 1 } };
  s.habits.push(h);
  s.ship.contract = mission(['ice'], { group: 'g1', quota: 60, progress: 10, daily: { '2026-11-13': 3 },
    crew: [{ name: 'Ana', points: 10 }, { name: 'Bea', points: 10, me: true }] });
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 7);   // 10 % de 30 (su parte), no de 60
  assert.ok(s.ship.log.some((e) => /El hielo se cierra: tu avance retrocede 3 puntos/.test(e.title) && e.lines.includes('Una caída en un hábito negativo.')));
});

test('Saqueadores: cada impacto sin bloquear se lleva 1 material de la recompensa', () => {
  const s = withComms();
  s.ship.contract = mission(['looters']);
  addEffort(5);   // cruza 15
  assert.deepEqual(s.ship.contract.reward.mats, { ale: 1 });
  assert.ok(s.ship.log.at(-1).lines.some((l) => /Los saqueadores se llevan 1/.test(l)));
  armShield(); addEffort(10);   // cruza 25
  assert.deepEqual(s.ship.contract.reward.mats, { ale: 1 });   // bloqueado: no se llevan nada
});

test('Artillería pesada: los impactos fuertes salen del 30 % al 50 %', () => {
  fresh();
  assert.equal(heavyP(mission(['artillery'])), HEAVY_P_ART);
  assert.equal(heavyP(mission([])), HEAVY_P);
});

test('Tormenta iónica: una caída resta sus puntos a la misión y deshacerla los devuelve', () => {
  const s = withComms();
  s.ship.contract = mission(['storm']);
  const h = { id: 'n', type: 'neg', diff: 'hard', areas: [], log: {} };
  tapNeg(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 8);
  assert.match(negText(null, h.g['2026-11-14'].storm.at(-1)), /−2 a la misión por la Tormenta iónica/);
  untapNeg(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 10);
});

test('sin Tormenta iónica, una caída no toca la misión', () => {
  const s = withComms();
  s.ship.contract = mission(['regen']);
  const h = { id: 'n', type: 'neg', diff: 'normal', areas: [], log: {} };
  tapNeg(h, '2026-11-14');
  assert.equal(s.ship.contract.progress, 10);
  assert.equal(h.g['2026-11-14'].storm, undefined);
});

test('las partidas guardan los rasgos conocidos y los puntos de cada día', () => {
  const sh = normShip({ contract: mission(['window', 'dragones', 'window'], { daily: { '2026-11-13': 2, basura: 5, '2026-11-12': 0 } }) });
  assert.deepEqual(sh.contract.traits, ['window']);
  assert.deepEqual(sh.contract.daily, { '2026-11-13': 2 });
  const [o] = normShip({ board: { offers: [{ ...mission(['solar']), acceptedOn: undefined, daily: undefined, expiresOn: '2026-11-16' }] } }).board.offers;
  assert.deepEqual([o.traits, o.daily], [['solar'], undefined]);
});

// Rasgos de diciembre de 2026 (con la historia de Canopo): también salen al azar en el tablón.
test('los rasgos nuevos salen en el tablón, cada uno con su dificultad', () => {
  fresh();
  const got = new Set();
  for (let i = 0; i < 400; i++) for (const d of ['easy', 'normal', 'hard']) rollTraits(d).forEach((k) => got.add(k));
  for (const k of ['rush', 'routine', 'vein', 'shieldlock', 'hardhits']) assert.ok(got.has(k), k);
  assert.deepEqual(['rush', 'routine', 'vein', 'shieldlock', 'hardhits'].map((k) => TRAITS[k].kind), ['mid', 'mid', 'good', 'bad', 'bad']);
});

test('Contra reloj: el primer día ×1,5 y cada día 0,25 menos, hasta ×0,5', () => {
  fresh();
  const c = mission(['rush']);   // aceptada el 12
  assert.deepEqual(['2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16', '2026-11-30'].map((d) => rushMult(c, d)), [1.5, 1.25, 1, 0.75, 0.5, 0.5]);
  assert.equal(traitMult(c, task(), '2026-11-13'), 1.25);
  assert.equal(traitMult(c, habit(), '2026-11-15'), 0.75);
});

test('Ruta diaria: los hábitos diarios cuentan ×2 y todo lo demás ×0,5', () => {
  const s = withComms();
  const m = (src) => traitMult({ traits: ['routine'] }, src, '2026-11-14');
  assert.equal(m({ kind: 'habit', type: 'daily' }), 2);
  assert.equal(m({ kind: 'habit', type: 'weekly' }), 0.5);
  assert.equal(m(task()), 0.5);
  // el tipo del hábito llega al marcarlo
  s.ship.contract = mission(['routine'], { traits: ['routine'], threat: undefined, shield: undefined });
  checkHabit({ id: 'h1', type: 'daily', diff: 'normal', areas: [], log: {} }, '2026-11-14');
  assert.equal(s.ship.contract.progress, 12);
});

test('Veta rica: +1 material cada 15 puntos de avance, sin repetirlo al deshacer y volver a hacer', () => {
  const s = withComms();
  s.ship.contract = mission(['vein'], { quota: 90, threat: undefined, shield: undefined });
  const c = s.ship.contract, mats = () => Object.values(c.reward.mats).reduce((a, n) => a + n, 0);
  addEffort(4);   // 14
  assert.equal(mats(), 2);
  addEffort(1);   // 15
  assert.equal(mats(), 3);
  assert.equal(c.vein, 1);
  assert.match(s.ship.log.at(-1).title, /^Veta rica: \+1 /);
  const g = {};
  addEffort(15, undefined, g);   // 30
  assert.equal(mats(), 4);
  onUndo({ ...g, c: c.id });
  assert.equal(c.progress, 15);
  addEffort(15);   // 30 otra vez: nada nuevo
  assert.equal(mats(), 4);
  assert.equal(normShip({ contract: c }).contract.vein, 2);
});

test('Escudos restringidos: tras bloquear deja pasar 6 impactos; con Moral alta, los de siempre', () => {
  const s = withComms();
  s.ship.contract = mission(['shieldlock']);
  armShield(); addEffort(5);   // cruza 15: bloqueado
  assert.equal(s.ship.contract.shield.wait, 6);
  assert.ok(s.ship.log.at(-1).lines.some((l) => /Deja pasar 6 impactos/.test(l)));
  assert.equal(normShip({ contract: s.ship.contract }).contract.shield.wait, 6);
  assert.equal(normShip({ contract: { ...s.ship.contract, traits: [] } }).contract.shield.wait, SHIELD_GAP);
  assert.equal(shieldGap(mission([])), SHIELD_GAP);
  assert.equal(shieldGap(mission(['shieldlock'], { suppress: { trait: 'shieldlock', until: 20 } })), SHIELD_GAP);
});

test('Impactos duros: cada impacto hace un 50 % más de daño; con Moral alta, el de siempre', () => {
  const s = withComms();
  assert.equal(hitOf(mission(['hardhits'])), Math.round(HIT.normal * 1.5));
  assert.equal(hitOf(mission(['hardhits']), true), HIT.normal * 3);
  assert.equal(hitOf(mission(['hardhits'], { suppress: { trait: 'hardhits', until: 20 } })), HIT.normal);
  s.ship.contract = mission(['hardhits']);
  addEffort(5);   // cruza 15
  assert.equal(s.ship.modules.comms.cond, 100 - 14);
});

test('Punto débil: el impacto da en el módulo más dañado que aún funcione, general o de área; con Moral alta, en el de siempre', () => {
  const area = Object.keys(MODS).find((k) => MODS[k].kind !== 'gen');
  const hit = (conds, over) => {
    const s = fresh({ modules: Object.fromEntries(Object.entries(conds).map(([k, cond]) => [k, { lv: 1, cond }])) });
    const before = Object.fromEntries(Object.keys(MODS).map((k) => [k, s.ship.modules[k].cond]));
    s.ship.contract = mission(['weakspot'], over);
    addEffort(5);   // cruza 15
    assert.equal(s.ship.contract.hits, 1);
    return Object.keys(MODS).filter((k) => s.ship.modules[k].cond < before[k]);
  };
  assert.deepEqual(hit({ comms: 80, cargo: 50 }), ['cargo']);
  assert.deepEqual(hit({ comms: 50, cargo: 80 }), ['comms']);
  assert.deepEqual(hit({ comms: 80, [area]: 40 }), [area]);
  assert.deepEqual(hit({ comms: 80, [area]: 0 }), ['comms']);   // a 0 no absorbe el impacto
  assert.deepEqual(hit({ comms: 80, [area]: 40 }, { suppress: { trait: 'weakspot', until: 20 } }), ['comms']);
});

test('Punto débil es adverso y sale también en sistemas deshabitados', () => {
  fresh();
  assert.equal(TRAITS.weakspot.kind, 'bad');
  const got = new Set();
  for (let i = 0; i < 200; i++) rollTraits('hard', false).forEach((k) => got.add(k));
  assert.ok(got.has('weakspot'));
});

// 2026-11-13 es viernes: el semanal de los viernes toca; el de los lunes, no.
const hab = (id, over = {}) => ({ id, type: 'daily', diff: 'normal', areas: [], log: {}, createdAt: 0, ...over });

test('Tormenta iónica: al cerrar el día, cada hábito sin cumplir resta la mitad de sus puntos', () => {
  const s = withComms();
  s.habits.push(hab('a'), hab('b', { diff: 'hard' }), hab('c', { type: 'weekly', days: [5] }));   // 0,5 + 1 + 0,5
  s.ship.contract = mission(['storm']);
  missionNight('2026-11-13');
  assert.equal(s.ship.contract.progress, 8);
  assert.ok(s.ship.log.some((e) => /Tormenta iónica: la misión retrocede 2 puntos/.test(e.title) && e.lines.includes('3 hábitos sin cumplir.')));
});

test('Tormenta iónica: no restan los cumplidos, pospuestos, libres, negativos, los que no tocaban ni los creados ese día', () => {
  const s = withComms(), d = '2026-11-13';
  s.habits.push(hab('hecho', { log: { [d]: 1 } }), hab('saltado', { moved: { [d]: '' } }), hab('pospuesto', { type: 'weekly', days: [5], moved: { [d]: '2026-11-14' } }),
    hab('libre', { type: 'free' }), hab('neg', { type: 'neg' }), hab('lunes', { type: 'weekly', days: [1] }), hab('nuevo', { createdAt: new Date(`${d}T09:00:00`).getTime() }));
  s.ship.contract = mission(['storm']);
  missionNight(d);
  assert.equal(s.ship.contract.progress, 10);
  assert.equal(s.ship.log.length, 0);
});

test('Tormenta iónica: los fallos no bajan de 0, no cuentan el día en que se acepta y Moral alta los anula', () => {
  const s = withComms(), night = (traits, over) => { s.ship.contract = mission(traits, over); missionNight('2026-11-13'); return s.ship.contract.progress; };
  s.habits.push(hab('a', { diff: 'hard' }));
  assert.equal(night(['storm'], { progress: 0.4 }), 0);
  assert.equal(night(['storm'], { acceptedOn: '2026-11-13' }), 10);
  assert.equal(night(['storm'], { suppress: { trait: 'storm', until: 20 } }), 10);
  assert.equal(night([]), 10);
  assert.equal(night(['brumal']), 9);   // las reglas de historia lo heredan
  assert.equal(night(['hours']), 9);
});
