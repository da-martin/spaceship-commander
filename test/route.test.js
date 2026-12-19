// Rutas por etapas (docs/plan-misiones-rutas.md, fase D1): tramos, puntos de ruta y cartas.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { LEG_KINDS, LEG_MATS, ROLES, SIZES } from '../public/js/config.js';
import { contractFrom } from '../public/js/core/missions.js';
import { legCards, legCount, legLen, legPlan, newRoute, pendingLeg, pickLeg, relegOpts, relegOptionText, resolveEvent } from '../public/js/core/route.js';
import { addEffort, finishIfDone, onUndo } from '../public/js/core/ship.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

// misión media de 30 puntos aceptada hoy: tres tramos de 10
const accept = (over = {}) => contractFrom({ id: 'm1', kind: 'open', mid: 'esc-magnate', topic: 'Escolta', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 30,
  reward: { mc: 360, mats: {} }, urgent: false, postedOn: '2026-11-14', threat: 'pirates', ...over });
const go = (n) => addEffort(n, '2026-11-14', {}, { kind: 'task', diff: 'normal' });

test('tramos de 10 puntos: el primero directo y la cuota es su suma', () => {
  fresh();
  assert.deepEqual(Object.values(SIZES).map((S) => S.pts), [30, 60, 90]);   // antes 20/40/60
  assert.deepEqual(Object.values(SIZES).map((S) => legCount(S.pts)), [3, 6, 9]);
  for (const [size, S] of Object.entries(SIZES)) {
    const r = newRoute({ size, quota: S.pts });
    assert.equal(r.legs.length, S.pts / 10, size);
    assert.ok(r.legs.every((l) => l.len === 10 && l.base === 10), size);
    assert.equal(r.legs[0].kind, 'direct');
    assert.ok(r.legs.slice(1).every((l) => l.kind === null));
  }
  // ofertas de antes del cambio: la cuota no es múltiplo de 10, pero los tramos suman la cuota exacta
  for (const [quota, lens] of [[15, [7.5, 7.5]], [30, [10, 10, 10]], [45, [9, 9, 9, 9, 9]]]) {
    const r = newRoute({ size: 'mid', quota });
    assert.deepEqual(r.legs.map((l) => l.len), lens, String(quota));
  }
});

test('las misiones sin plazo traen ruta; los capítulos de historia y las urgentes, no', () => {
  fresh();
  assert.equal(accept().route.legs.length, 3);
  assert.equal(accept({ story: true }).route, undefined);
  assert.equal(contractFrom({ kind: 'run', days: 3, quota: 9, reward: { mc: 1 }, postedOn: '2026-11-14' }).route, undefined);
});

test('las cartas: Directo siempre y otras dos distintas', () => {
  fresh();
  for (let i = 0; i < 30; i++) {
    const c = legCards();
    assert.equal(c.length, 3); assert.equal(c[0], 'direct'); assert.equal(new Set(c).size, 3);
    assert.ok(c.every((k) => LEG_KINDS[k]));
  }
});

// Navegación (docs/plan-navegacion.md): acorta el rodeo del Yacimiento y, con un Élite, salen todas las cartas.
const nav = (lv, over = {}) => ({ id: 'n' + lv, name: 'Ana', role: 'navigator', lv, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });

test('Navegación acorta el Yacimiento según el nivel; los demás tipos no cambian', () => {
  const s = fresh();
  assert.deepEqual(['direct', 'short', 'mine', 'station'].map((k) => legLen(10, k)), [10, 8, 14, 12]);
  for (const [lv, len] of [[1, 13], [2, 12], [3, 11], [4, 11]]) {
    s.ship.crew = [nav(lv)];
    assert.deepEqual(['direct', 'short', 'mine', 'station'].map((k) => legLen(10, k)), [10, 8, len, 12], `nivel ${lv}`);
  }
  s.ship.crew = [nav(4, { owed: true })];   // quien no cobra no cuenta
  assert.equal(legLen(10, 'mine'), 14);
});

test('los botones de Recalcular rumbo dicen lo que hace cada tramo, también los nuevos', () => {
  const s = fresh();
  s.ship.contract = { ...accept(), heavy: false };
  s.ship.crew = [nav(1)];
  const c = s.ship.contract;
  const opts = Object.fromEntries(relegOpts(c).map((o) => [o.kind, o]));
  assert.equal(relegOptionText(c, opts.mine), 'el tramo pasa de 10 a 13 puntos');
  assert.equal(relegOptionText(c, opts.station), 'el tramo pasa de 10 a 12 puntos');
  assert.equal(relegOptionText(c, opts.short), '+2 de avance · el próximo impacto será fuerte');
  assert.equal(relegOptionText(c, opts.debris), '+2 de avance · al completarlo, un módulo construido pierde un 10 %');
  const calm = { ...c, shield: null };
  assert.equal(relegOptionText(calm, opts.short), '+2 de avance · sin efectos extra');
  assert.equal(relegOptionText(calm, opts.debris), '+2 de avance · al completarlo, un módulo construido pierde un 10 %');
});

test('el Yacimiento elegido con navegante conserva su medida al despedirlo', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [nav(3)];
  go(10);
  s.ship.contract.route.pick = ['direct', 'mine', 'station'];
  assert.deepEqual(legPlan(s.ship.contract.route.legs[1], 'mine'), { len: 11, gain: 0 });
  pickLeg('mine');
  s.ship.crew = [];
  assert.deepEqual([s.ship.contract.route.legs[1].len, s.ship.contract.quota], [11, 31]);
});

test('con un navegante Élite salen todas las cartas; con un Oficial, tres', () => {
  const s = fresh();
  s.ship.crew = [nav(3)];
  assert.equal(legCards().length, 3);
  s.ship.crew = [nav(4)];
  const c = legCards();
  assert.equal(c[0], 'direct');
  assert.deepEqual([...c].sort(), Object.keys(LEG_KINDS).sort());
});

test('el texto de Navegación dice el rodeo y, en el Élite, todas las cartas', () => {
  const R = ROLES.navigator;
  assert.equal(R.desc(R.eff[0], 1), 'Yacimiento: 25% menos de rodeo');
  assert.equal(R.desc(R.eff[3], 4), 'Yacimiento: 75% menos de rodeo y ves todas las cartas');
});

test('la Travesía de instrucción no sale sin tripulación activa; entre todas salen los tipos nuevos', () => {
  const s = fresh();
  for (let i = 0; i < 80; i++) assert.ok(!legCards().includes('training'));
  s.ship.crew = [nav(1, { owed: true })];
  for (let i = 0; i < 80; i++) assert.ok(!legCards().includes('training'));
  s.ship.crew = [nav(1)];
  const seen = new Set();
  for (let i = 0; i < 120; i++) legCards().forEach((k) => seen.add(k));
  assert.deepEqual([...seen].sort(), Object.keys(LEG_KINDS).sort());
});

test('al acabar un tramo llega el punto de ruta, y lo que sobra ya cuenta para el siguiente', () => {
  const s = fresh();
  s.ship.contract = accept();
  go(8); assert.equal(s.ship.contract.route.pick, null);
  go(4);
  const r = s.ship.contract.route;
  assert.deepEqual([r.legs[0].done, r.at, r.pick.length], [true, 1, 3]);
  assert.equal(s.ship.contract.progress, 12);
  assert.ok(s.ship.log.some((e) => e.title === 'Tramo 1 de 3 completado'));
});

test('el punto de ruta pendiente se avisa como una señal, y al elegir se apaga', () => {
  const s = fresh();
  assert.equal(pendingLeg(), false);   // sin misión
  s.ship.contract = accept();
  assert.equal(pendingLeg(), false);   // aún no ha llegado ningún punto de ruta
  go(10);
  assert.equal(pendingLeg(), true);    // las cartas del tramo 2 esperan
  s.ship.contract.route.pick = ['direct', 'mine', 'station'];
  pickLeg('direct');
  assert.equal(pendingLeg(), false);   // ya hay tramo: no hay nada que elegir
  go(10);
  s.ship.contract.route.event = { id: 'plasma', at: 2 };   // una señal no cambia el aviso: quien prioriza es la vista
  assert.equal(pendingLeg(), true);
  const { route, ...old } = accept();
  s.ship.contract = old;
  assert.equal(pendingLeg(), false);   // sin ruta no hay puntos de ruta
});

test('la maniobra arriesgada suma al avance lo que acorta, y el próximo impacto será fuerte', () => {
  const s = fresh();
  s.ship.contract = { ...accept(), heavy: false };
  go(10);
  s.ship.contract.route.pick = ['direct', 'short', 'mine'];
  assert.deepEqual(legPlan(s.ship.contract.route.legs[1], 'short'), { len: 10, gain: 2 });
  assert.deepEqual(legPlan(s.ship.contract.route.legs[1], 'mine'), { len: 14, gain: 0 });
  assert.equal(pickLeg('short'), true);
  const c = s.ship.contract;
  // el tramo mide como Directo y la misión sigue en 30: los 2 puntos van al avance
  assert.deepEqual([c.route.legs[1].len, c.route.legs[1].gain, c.quota, c.progress, c.heavy, c.route.pick], [10, 2, 30, 12, true, null]);
  assert.equal(pickLeg('mine'), false);   // ya elegido
});

test('un tramo elegido con reglas de antes conserva su largo si un evento lo alarga', (t) => {
  const s = fresh();
  s.ship.contract = accept();
  go(10);
  const c = s.ship.contract;
  c.route.legs[1] = { ...c.route.legs[1], kind: 'short', len: 7 };   // sin `gain`: reglas de antes
  c.quota = 27;
  c.route.event = { id: 'plasma', at: 1 };
  t.mock.method(Math, 'random', () => 0.9); resolveEvent(1);   // sale mal: +1
  assert.deepEqual([c.route.legs[1].len, c.quota, c.progress], [8, 28, 10]);
});

test('el yacimiento da sus materiales al completarse, una sola vez aunque se deshaga y se rehaga', () => {
  const s = fresh();
  s.ship.contract = accept();
  go(10);
  s.ship.contract.route.pick = ['direct', 'mine', 'station'];
  pickLeg('mine');   // 14 puntos: acaba en 24
  const g = {}; addEffort(14, '2026-11-14', g, {}); g.c = 'm1'; g.day = '2026-11-14'; g.ef = 14;
  const mats = () => Object.values(s.ship.contract.reward.mats).reduce((a, n) => a + n, 0);
  assert.equal(mats(), LEG_MATS);
  onUndo(g); addEffort(14, '2026-11-14', {}, {});
  assert.equal(mats(), LEG_MATS);
});

test('la travesía de instrucción alarga el tramo y da 5 XP a cada tripulante activo al completarla', () => {
  const s = fresh();
  s.ship.crew = [nav(1), nav(1, { id: 'n2' }), nav(1, { id: 'n3', owed: true })];
  s.ship.contract = accept();
  go(10);
  s.ship.contract.route.pick = ['direct', 'training', 'station'];
  assert.deepEqual(legPlan(s.ship.contract.route.legs[1], 'training'), { len: 12, gain: 0 });
  pickLeg('training');
  assert.deepEqual([s.ship.contract.route.legs[1].len, s.ship.contract.quota], [12, 32]);
  assert.deepEqual(s.ship.crew.map((m) => m.xp), [0, 0, 0]);
  go(10);
  assert.deepEqual(s.ship.crew.map((m) => m.xp), [0, 0, 0]);   // aún no ha terminado
  go(2);
  assert.deepEqual(s.ship.crew.map((m) => m.xp), [5, 5, 0]);   // el que no cobra no gana XP
  assert.ok(s.ship.log.some((e) => e.lines?.includes('Travesía de instrucción: +5 XP a la tripulación.')));
});

test('la travesía de instrucción del último tramo da su XP al completar la misión', () => {
  const s = fresh();
  s.ship.crew = [nav(1)];
  s.ship.contract = accept();
  go(10); s.ship.contract.route.pick = ['direct', 'training', 'station']; pickLeg('direct');
  go(10); s.ship.contract.route.pick = ['direct', 'training', 'station']; pickLeg('training');   // tercer tramo: 12, acaba en 32
  assert.equal(s.ship.crew[0].xp, 0);
  go(12);
  assert.equal(s.ship.contract, null);
  assert.ok(s.ship.log.some((e) => e.lines?.includes('Travesía de instrucción: +5 XP a la tripulación.')));
  assert.equal(s.ship.crew[0].xp, 15);   // 5 de la travesía + 10 del día de misión al cobrar
});

test('el paso de escombros suma +2 de avance al elegirlo y daña un 10 % al completarse, una sola vez', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 50 } } });
  s.ship.contract = { ...accept({ threat: null }), heavy: false };   // sin amenaza: solo cuenta el daño del paso
  go(10);
  const c = s.ship.contract;
  c.route.pick = ['direct', 'debris', 'station'];
  assert.deepEqual(legPlan(c.route.legs[1], 'debris'), { len: 10, gain: 2 });
  assert.equal(pickLeg('debris'), true);
  // mide como Directo y suma +2 al avance, sin tocar el impacto fuerte
  assert.deepEqual([c.route.legs[1].len, c.route.legs[1].gain, c.quota, c.progress, c.heavy], [10, 2, 30, 12, false]);
  assert.equal(s.ship.modules.comms.cond, 50);   // aún no ha terminado
  clock('2026-11-15T10:00:00');   // otro día: la sobrecarga de hoy no se mezcla con el daño del tramo
  const g = { c: 'm1', day: '2026-11-15', ef: 8 };
  addEffort(8, '2026-11-15', g, {});
  assert.equal(s.ship.modules.comms.cond, 40);
  assert.ok(s.ship.log.some((e) => e.lines?.includes('Paso de escombros: Antena −10 %.')));
  onUndo(g); addEffort(8, '2026-11-15', {}, {});
  assert.equal(s.ship.modules.comms.cond, 40);   // no se repite al deshacer y rehacer
});

test('el paso de escombros del último tramo daña antes de cerrar la misión', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 50 } } });
  s.ship.contract = accept({ threat: null });
  go(10); s.ship.contract.route.pick = ['direct', 'debris', 'station']; pickLeg('direct');
  clock('2026-11-15T10:00:00');
  addEffort(10, '2026-11-15', {}, {});   // tramo 2 completo
  s.ship.contract.route.pick = ['direct', 'debris', 'station'];
  pickLeg('debris');   // +2 de avance: 22 de 30
  clock('2026-11-16T10:00:00');
  addEffort(8, '2026-11-16', {}, {});   // 30: completa la misión
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.modules.comms.cond, 40);
});

test('la parada técnica alarga el tramo, repara el módulo más dañado y recarga el escudo', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 50 }, bridge: { lv: 1, cond: 80 } } });
  s.ship.contract = { ...accept(), shield: { armed: false, wait: 2 }, struck: 3 };   // sin impactos: solo cuenta la reparación
  go(10);
  s.ship.contract.route.pick = ['direct', 'station', 'short'];
  pickLeg('station');
  assert.equal(s.ship.contract.route.legs[1].len, 12);
  go(10); assert.equal(s.ship.modules.comms.cond, 50);   // aún no ha terminado
  go(2);
  assert.equal(s.ship.modules.comms.cond, 55);
  assert.equal(s.ship.contract.shield.wait, 0);
});

// El último tramo no acaba en un punto de ruta: lo completa finishIfDone al cumplir la misión
// (addEffort la cobra en cuanto llega a la cuota).
const lastLeg = (s, kind) => {
  go(10); s.ship.contract.route.pick = ['direct', 'mine', 'station']; pickLeg('direct');
  go(10); s.ship.contract.route.pick = ['direct', 'mine', 'station']; pickLeg(kind);   // tercer tramo: 12 o 14
  go(kind === 'mine' ? 14 : 12);
};
const won = (s) => s.ship.log.find((e) => e.tone === 'win' && e.big);

test('el yacimiento del último tramo da sus materiales al completar la misión', () => {
  const s = fresh();
  s.ship.contract = accept();
  lastLeg(s, 'mine');
  assert.equal(s.ship.contract, null);
  assert.ok(s.ship.log.some((e) => e.title === 'Tramo 3 de 3 completado'));
  assert.equal(Object.values(won(s).rew.mats).reduce((a, n) => a + n, 0), LEG_MATS);
});

test('la parada técnica del último tramo repara al completar la misión, antes del informe', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 50 }, bridge: { lv: 1, cond: 80 } } });
  s.ship.contract = { ...accept(), struck: 3 };   // sin impactos: la sobrecarga daña la Antena a los 30 pts y la parada la repara
  lastLeg(s, 'station');
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.modules.comms.cond, 50);   // 50 − 5 por sobrecarga + 5 de la parada técnica
  const i = (t) => s.ship.log.findIndex((e) => e === t);
  const leg = s.ship.log.find((e) => e.title === 'Tramo 3 de 3 completado');
  assert.ok(leg && Math.abs(i(leg) - i(won(s))) === 1);   // una entrada justo junto a la otra
});

test('el último tramo no da lo suyo si la misión no se cumple', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 50 } } });
  s.ship.contract = { ...accept(), struck: 3 };
  go(10); s.ship.contract.route.pick = ['direct', 'mine', 'station']; pickLeg('direct');
  go(10); s.ship.contract.route.pick = ['direct', 'mine', 'station']; pickLeg('station');
  go(11.5);   // 31,5 de 32
  assert.equal(finishIfDone(), false);
  assert.equal(s.ship.contract.route.legs[2].done, false);
  assert.equal(s.ship.modules.comms.cond, 40);   // 50 − 5 − 5 por sobrecarga a los 20 y 30 pts; la parada no llega
});

test('si no eliges, el tramo cuenta como directo; un avance grande cruza dos puntos de ruta', () => {
  const s = fresh();
  s.ship.contract = accept({ size: 'long', quota: 60 });   // seis tramos de 10
  go(25);
  const r = s.ship.contract.route;
  assert.deepEqual(r.legs.map((l) => l.kind), ['direct', 'direct', null, null, null, null]);
  assert.equal(r.at, 2);
  assert.equal(r.pick.length, 3);
});

test('una maniobra arriesgada que deja la misión cumplida la completa al elegirlo', () => {
  const s = fresh();
  s.ship.contract = accept({ size: 'short', quota: 15 });   // dos tramos de 7,5
  go(14);
  s.ship.contract.route.pick = ['direct', 'short', 'mine'];
  pickLeg('short');   // +1,5 al avance: 15,5 de 15
  assert.equal(finishIfDone(), true);
  assert.equal(s.ship.contract, null);
  assert.equal(s.cmd.stats.missions, 1);
});

test('las misiones sin ruta siguen como antes', () => {
  const s = fresh();
  const { route, ...old } = accept();
  s.ship.contract = old;
  go(12);
  assert.equal(s.ship.contract.progress, 12);
  assert.equal(s.ship.contract.route, undefined);
});

test('las partidas guardan la ruta y su cuota; una ruta rota se descarta', () => {
  fresh();
  const c = accept();
  c.route.legs[1] = { ...c.route.legs[1], kind: 'mine', len: 13 };
  const sh = normShip({ contract: c });
  assert.equal(sh.contract.route.legs[1].kind, 'mine');
  assert.equal(sh.contract.quota, 33);
  c.route.legs[1] = { ...c.route.legs[1], kind: 'short', len: 10, gain: 3 };
  assert.equal(normShip({ contract: c }).contract.route.legs[1].gain, 3);
  const broken = normShip({ contract: { ...accept(), route: { legs: [{ kind: 'direct', len: 0, base: 10 }, {}], at: 0 } } }).contract;
  assert.equal(broken.route, undefined);
  const picked = normShip({ contract: { ...accept(), route: { ...accept().route, at: 0, pick: ['direct', 'mine'] } } }).contract;
  assert.equal(picked.route.pick, null);   // el tramo 1 ya tiene tipo: no hay nada que elegir
});

test('una misión larga (9 tramos) conserva su ruta al guardar; con más tramos de la cuenta, se descarta', () => {
  fresh();
  const long = accept({ size: 'long', quota: 90 });
  assert.equal(long.route.legs.length, 9);
  const sh = normShip({ contract: long });
  assert.equal(sh.contract.route.legs.length, 9);
  assert.equal(sh.contract.quota, 90);
  const extra = { ...long.route.legs[1] };
  const tooMany = normShip({ contract: { ...long, route: { ...long.route, legs: [...long.route.legs, extra] } } }).contract;
  assert.equal(tooMany.route, undefined);
});
