// El salto entre sistemas (docs/plan-viajes.md, fase 3) y la historia en el tablón.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { CREW_XP_DAY } from '../public/js/config.js';
import { checkContractEnd, contractFrom, docked, onAccepted, slotsUsed, tickBoard } from '../public/js/core/missions.js';
import { addEffort } from '../public/js/core/ship.js';
import { allianceTarget, allyPhase, arrive, followJump, joinAlliance, jumping, proposedByMe, startJump } from '../public/js/core/travel.js';
import { normShip, normState } from '../public/js/store.js';
import { followChapter } from '../public/js/core/chapters.js';
import { HOME, SYSTEMS, canJump, jumpDays, jumpRoute, routeText } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const H = 36e5;
const ZETA = SYSTEMS.zeta;
// Partida con la Antena (para que haya tablón) y algo de tripulación.
const ready = () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 }, engines: { lv: 3, cond: 100 } } });
  s.ship.crew = [{ id: 'c1', name: 'Lina', role: 'pilot', lv: 1, xp: 0, wage: 10, until: '2026-12-31', cancel: false, idle: false, owed: false }];
  return s;
};
const travelLog = (s) => s.ship.log.filter((e) => e.kind === 'travel');
const run = (over = {}) => ({ id: 'r', kind: 'run', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', quota: 10, progress: 4,
  reward: { mc: 100, mats: {} }, urgent: false, postedOn: '2026-11-13', days: 3, ...over });

test('el salto dura los días del destino; para volver al Sistema Madre, los del origen', () => {
  assert.equal(jumpDays(HOME, 'zeta'), 3);
  assert.equal(jumpDays(HOME, 'umbral'), 1);
  assert.equal(jumpDays('betelgeuse', HOME), 2);
  const s = ready();
  const j = startJump('zeta');
  assert.equal(j.kind, 'jump');
  assert.equal(j.from, HOME);
  assert.equal(j.to, 'zeta');
  assert.equal(j.days, 3);
  assert.equal(j.quota, 0);
  assert.equal(j.endsAt - j.acceptedAt, 3 * 24 * H);
  assert.equal(s.ship.system, HOME);   // sigue en el origen hasta llegar
  assert.ok(jumping());
  assert.equal(docked(), false);
});

test('Navegación: por tu cuenta, tu navegante acorta el salto, que cuenta todos sus fragmentos', () => {
  const s = ready();
  s.ship.crew.push({ id: 'n', name: 'Ana', role: 'navigator', lv: 4, xp: 0, wage: 225, until: '2026-12-31', cancel: false, idle: false, owed: false });
  const j = startJump('zeta');
  assert.equal(j.endsAt - j.acceptedAt, 3 * 24 * H - 3.6 * H);   // 5 % de 3 días
  assert.ok(travelLog(s)[0].lines.includes('Navegación acorta el salto: llegada 3,6 h antes.'));
  mock.timers.tick(3 * 24 * H - 3.6 * H); checkContractEnd();
  assert.equal(s.ship.system, 'zeta');
  assert.deepEqual(travelLog(s).filter((e) => e.title.startsWith('Salto')).map((e) => e.story), ZETA.travel);
});

test('Navegación: con la hora del servidor no se acorta otra vez, y dice lo que ya viene acortado', () => {
  const s = ready();
  s.ship.crew.push({ id: 'n', name: 'Ana', role: 'navigator', lv: 4, xp: 0, wage: 225, until: '2026-12-31', cancel: false, idle: false, owed: false });
  const ends = Date.now() + 3 * 24 * H - 20736e3;   // Élite y Veterano: 8 %
  const j = startJump('zeta', new Date(), { invite: true, ends });
  assert.equal(j.endsAt, ends);
  assert.ok(travelLog(s)[0].lines.includes('Navegación acorta el salto: llegada 5,8 h antes.'));
  s.ship.contract = null; s.ship.crew = s.ship.crew.filter((m) => m.role !== 'navigator');
  startJump('zeta');
  assert.ok(!travelLog(s).at(-1).lines.some((l) => /Navegación/.test(l)));   // sin navegante, nada
});

test('el Sistema Madre es el centro: desde él a cualquiera, y desde los demás solo de vuelta', () => {
  assert.ok(canJump(HOME, 'zeta'));
  assert.ok(canJump('zeta', HOME));
  assert.equal(canJump('zeta', 'canopo'), false);
  assert.equal(canJump('zeta', 'zeta'), false);
  assert.equal(canJump(HOME, 'atlantida'), false);
  const s = ready();
  s.ship.system = 'zeta';
  assert.equal(startJump('canopo'), null);
  assert.ok(startJump(HOME));
});

test('sin ruta directa, solo una invitación salta dando el rodeo por el Sistema Madre, con los tramos sumados', () => {
  assert.deepEqual(jumpRoute('zeta', 'canopo'), { days: 7, via: HOME, legs: [3, 4], known: false, ms: 7 * 24 * H, legMs: [3 * 24 * H, 4 * 24 * H] });
  assert.deepEqual(jumpRoute(HOME, 'canopo'), { days: 4, via: null, legs: [4], known: false, ms: 4 * 24 * H, legMs: [4 * 24 * H] });
  assert.equal(jumpRoute('zeta', 'zeta'), null);
  assert.equal(routeText(HOME, 'umbral'), 'Salto al Umbral: 1 día.');
  assert.equal(routeText('zeta', 'canopo'), 'No hay ruta directa: el salto pasa por el Sistema Madre y dura 7 días (3 días hasta el Sistema Madre y 4 días más hasta Canopo).');
  const s = ready();
  s.ship.system = 'zeta';
  assert.equal(startJump('canopo'), null);
  const j = startJump('canopo', new Date(), { invite: true });
  assert.equal(j.days, 7);
  assert.equal(j.via, HOME);
  assert.equal(j.leg, 3);
  assert.equal(travelLog(s)[0].lines[0], routeText('zeta', 'canopo'));
  mock.timers.tick(7 * 24 * H);
  checkContractEnd();
  assert.equal(s.ship.system, 'canopo');
  const stories = travelLog(s).slice(0, 7).map((e) => e.story);
  assert.deepEqual(stories, [...SYSTEMS[HOME].travel.slice(0, 3), ...SYSTEMS.canopo.travel]);
});

test('no se salta a un sistema que no existe, al actual ni en pleno salto', () => {
  ready();
  assert.equal(startJump('atlantida'), null);
  assert.equal(startJump('toString'), null);
  assert.equal(startJump(HOME), null);
  assert.ok(startJump('zeta'));
  assert.equal(startJump('canopo'), null);
});

test('al zarpar, la misión en curso se cobra en parte y una urgente no daña la reputación', () => {
  const s = ready();
  s.ship.contract = { ...contractFrom(run({ urgent: true })), progress: 4 };
  const mc = s.wallet.mc, part = Math.floor(s.ship.contract.reward.mc * 0.4);
  startJump('zeta');
  assert.equal(s.wallet.mc - mc, part);   // 4/10 de la paga
  assert.equal(s.ship.board.repUntil, null);
  const dep = travelLog(s)[0];
  assert.equal(dep.big, true);
  assert.equal(dep.rew.mc, part);
  assert.match(dep.lines[0], /cancelada con 4\/10/);
  assert.equal(dep.story, ZETA.travel[0]);
});

test('al zarpar con el anticipo impagable queda deuda y reputación dañada, sin prometer lo contrario', () => {
  const s = ready();
  s.wallet.mc = 0;
  s.ship.contract = { ...contractFrom(run()), progress: 1, advance: { mc: 30, due: 36 } };
  startJump('zeta');
  assert.equal(s.ship.board.debt, 26);
  assert.equal(s.ship.board.repUntil, '2026-11-16');
  const dep = travelLog(s)[0];
  const line = dep.lines.find((l) => /cancelada/.test(l));
  assert.ok(line);
  assert.doesNotMatch(line, /sin daño a la reputación/);
  assert.match(line, /deuda/);
  assert.match(line, /reputación queda dañada/);
});

test('al zarpar el tablón se vacía, y durante el salto no recibe nada', () => {
  const s = ready();
  tickBoard();
  assert.ok(s.ship.board.offers.length > 0);
  startJump('zeta');
  assert.deepEqual(s.ship.board.offers, []);
  assert.equal(s.ship.board.signal, 0);
  mock.timers.tick(30 * H);
  tickBoard();
  assert.deepEqual(s.ship.board.offers, []);
  assert.equal(s.ship.board.sigAt, null);
});

test('las tareas cuentan en el día y en la rutina de salto, sin avance: el salto no tiene cuota', () => {
  const s = ready();
  const j = startJump('zeta');
  assert.equal(addEffort(2), j.id);
  assert.equal(s.ship.contract.progress, 0);
  assert.equal(s.ship.contract.work.pts, 2);
  assert.equal(s.ship.activity['2026-11-14'], 2);
});

test('un fragmento al zarpar y otro cada 24 h, sin repetir ni saltar aunque la app esté cerrada', () => {
  const s = ready();
  startJump('zeta');
  assert.equal(travelLog(s).length, 1);
  mock.timers.tick(23 * H); checkContractEnd();
  assert.equal(travelLog(s).length, 1);
  mock.timers.tick(2 * H); checkContractEnd();
  assert.equal(travelLog(s).length, 2);
  checkContractEnd();
  assert.equal(travelLog(s).length, 2);
  mock.timers.tick(24 * H); checkContractEnd();
  const L = travelLog(s);
  assert.equal(L.length, 3);
  assert.deepEqual(L.map((e) => e.story), ZETA.travel);
  assert.equal(L[2].title, 'Salto a Zeta Reticuli · día 3 de 3');
  assert.equal(L[2].big, false);
});

test('la llegada: nuevo sistema, informe con la cita y el relato, y una transmisión al momento', () => {
  const s = ready();
  startJump('zeta');
  mock.timers.tick(3 * 24 * H);   // de golpe: los fragmentos que faltan llegan antes
  assert.equal(checkContractEnd(), true);
  assert.equal(s.ship.system, 'zeta');
  assert.equal(s.ship.contract, null);
  const L = travelLog(s), last = L[L.length - 1];
  assert.equal(L.length, 4);
  assert.equal(last.title, 'Llegada a Zeta Reticuli');
  assert.equal(last.big, true);
  assert.equal(last.quote, ZETA.quote);
  assert.equal(last.story, ZETA.intro);
  const ids = new Set(ZETA.missions.map((m) => m.id));
  assert.equal(s.ship.board.offers.length, 1);   // la transmisión (el capítulo 1 se propone en la alianza)
  for (const o of s.ship.board.offers) assert.ok(ids.has(o.mid), o.mid);
  assert.equal(s.ship.crew[0].xp, 3 * CREW_XP_DAY);
});

test('antes del plazo no se llega, y el salto no se puede adelantar', () => {
  const s = ready();
  startJump('umbral');
  mock.timers.tick(23 * H);
  assert.equal(arrive(), false);
  assert.equal(checkContractEnd(), false);
  assert.equal(s.ship.system, HOME);
  mock.timers.tick(H);
  assert.equal(checkContractEnd(), true);
  assert.equal(s.ship.system, 'umbral');
});

test('de vuelta al Sistema Madre, con sus fragmentos de regreso', () => {
  const s = ready();
  s.ship.system = 'betelgeuse';
  startJump(HOME);
  mock.timers.tick(2 * 24 * H);
  checkContractEnd();
  assert.equal(s.ship.system, HOME);
  const L = travelLog(s);
  assert.deepEqual(L.slice(0, 2).map((e) => e.story), SYSTEMS[HOME].travel.slice(0, 2));
  assert.equal(L[2].title, 'Llegada al Sistema Madre');
  assert.equal(L[2].quote, null);
});

/* ---------- la historia ya no está en el tablón ---------- */

test('en un sistema con historia, los capítulos no llegan al tablón: se proponen en la alianza', () => {
  const s = ready();
  s.ship.system = 'zeta';
  for (let i = 0; i < 5; i++) { mock.timers.tick(24 * H); tickBoard(); }
  assert.ok(s.ship.board.offers.length > 0);
  assert.equal(s.ship.board.offers.filter((o) => o.story).length, 0);
  assert.equal(slotsUsed(), s.ship.board.offers.length);
});

test('un capítulo aceptado en solitario antes del cambio se termina como antes', () => {
  const s = ready();
  s.ship.system = 'zeta';
  const o = { id: 'h', kind: 'open', story: true, chapter: 1, mid: 'zr-h01', topic: 'Transporte', flavor: 'x', size: 'mid', window: 4, quota: 30, diff: 'normal',
    reward: { mc: 360, mats: {} }, urgent: false, postedOn: '2026-11-14', expiresOn: '9999-12-31' };
  s.ship.contract = contractFrom(o);
  onAccepted(s.ship.contract);
  assert.equal(s.ship.log.at(-1).story, ZETA.story[0].brief);
  addEffort(30);
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.story.zeta, 1);
  assert.ok(s.ship.log.some((e) => e.title === 'Capítulo 1 completado: Carga pesada'));
});

test('la partida guarda el salto en curso y la historia; descarta lo que no existe', () => {
  const s = ready();
  startJump('canopo');
  const sh = normShip(JSON.parse(JSON.stringify({ ...s.ship, story: { zeta: 3, atlantida: 2, canopo: 0 } })));
  assert.equal(sh.contract.kind, 'jump');
  assert.equal(sh.contract.to, 'canopo');
  assert.equal(sh.contract.told, 1);
  assert.deepEqual(sh.story, { zeta: 3 });
  assert.equal(normShip({ contract: { ...s.ship.contract, to: 'atlantida' } }).contract, null);
  // las ofertas de historia del tablón ya no existen: los capítulos se proponen en la alianza
  const old = { id: 'b', kind: 'open', story: true, chapter: 1, mid: 'zr-h01', quota: 5, reward: { mc: 1 }, postedOn: '2026-11-14', expiresOn: '9999-12-31' };
  assert.deepEqual(normShip({ board: { offers: [old] } }).board.offers, []);
});

/* ---------- la alianza lanza el salto (fase 4) ---------- */

const T = () => Date.now();
const jumpOf = (over = {}) => ({ id: 't1', from: HOME, to: 'zeta', departedAt: T(), arrivesAt: T() + 3 * 24 * H, ...over });

test('followJump: aplica una vez el salto de la alianza, con la llegada del servidor', () => {
  const s = ready();
  s.ship.contract = contractFrom(run());
  const j = jumpOf({ arrivesAt: T() + 3 * 24 * H - 5 * 60e3 });
  const c = followJump(j, T() - 24 * H);
  assert.equal(c.kind, 'jump');
  assert.equal(c.to, 'zeta');
  assert.equal(c.endsAt, j.arrivesAt);           // la misma hora para todos
  assert.equal(s.ship.trip, 't1');
  assert.ok(s.ship.log.some((e) => e.lines?.some((l) => /cancelada/.test(l))));   // la misión en curso se cancela cobrando la parte hecha
  assert.equal(followJump(j, T() - 24 * H), null);   // ya aplicado
});

test('followJump: con la app cerrada al zarpar, sale a su hora y puede llegar al momento', () => {
  const s = ready();
  const j = jumpOf({ departedAt: T() - 4 * 24 * H, arrivesAt: T() - 24 * H });
  followJump(j, T() - 10 * 24 * H);
  assert.equal(s.ship.contract.acceptedAt, j.departedAt);
  assert.ok(arrive());
  assert.equal(s.ship.system, 'zeta');
  assert.equal(travelLog(s).filter((e) => /día/.test(e.title)).length, 2);   // los fragmentos de los días 2 y 3
});

test('followJump: quien entró después de zarpar no lo aplica, pero lo da por visto', () => {
  const s = ready();
  assert.equal(followJump(jumpOf(), T() + 1), null);
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.trip, 't1');
});

test('followJump: si aún vas de camino hacia la alianza, espera a que llegues', () => {
  const s = ready();
  startJump('umbral');
  assert.equal(followJump(jumpOf({ from: 'umbral', to: HOME }), T() - 24 * H), null);
  assert.equal(s.ship.trip, null);
});

test('joinAlliance: saltas hasta donde está la alianza, o hasta su destino si está saltando', () => {
  const s = ready();
  assert.equal(joinAlliance({ system: HOME, jump: null }), null);   // ya estás allí
  const c = joinAlliance({ system: 'canopo', jump: jumpOf({ to: 'canopo', departedAt: T() - 9 * 24 * H, arrivesAt: T() - 5 * 24 * H }) });
  assert.equal(c.to, 'canopo');
  assert.equal(c.days, 4);                        // tus propios días, no los de ella
  assert.equal(s.ship.trip, 't1');                // su último salto no es tuyo
  assert.equal(allianceTarget({ system: 'zeta', jump: jumpOf() }), 'zeta');
  assert.equal(allianceTarget({ system: HOME, bound: 'umbral' }), 'umbral');   // invitación de una alianza en pleno salto
});

test('joinAlliance: entre dos sistemas sin ruta directa, el rodeo por el Sistema Madre', () => {
  const s = ready();
  s.ship.system = 'umbral';
  const c = joinAlliance({ system: 'zeta', jump: null });
  assert.equal(c.days, 1 + 3);
  assert.equal(c.via, HOME);
});

test('partidas: el último salto aplicado se conserva; si no es texto, se descarta', () => {
  assert.equal(normShip({ trip: 't9' }).trip, 't9');
  assert.equal(normShip({ trip: 4 }).trip, null);
});

// Quien propone un viaje o un capítulo ya dijo que sí: la vista no le pide votar, solo retirarla.
test('quien propone no vota: su sí ya está dado', () => {
  const t = { id: 't1', proposedBy: 'ana', votes: { ana: 'yes', luis: 'no' } };
  assert.equal(proposedByMe(t, 'ana'), true);
  assert.equal(proposedByMe(t, 'luis'), false);                                  // los demás votan
  assert.equal(proposedByMe({ ...t, votes: { ana: 'no' } }, 'ana'), false);     // cambió el voto antes: vota como cualquiera
  assert.equal(proposedByMe({ ...t, votes: {} }, 'ana'), false);
  assert.equal(proposedByMe(null, 'ana'), false);
});

/* ---------- rutas conocidas (docs/plan-rutas-conocidas.md) ---------- */

const CANOPO = SYSTEMS.canopo, MADRE = SYSTEMS[HOME];

test('rutas conocidas: dos entradas en la bitácora, aunque la app esté cerrada todo el salto', () => {
  const s = ready();
  const c = joinAlliance({ system: 'canopo', jump: null, routes: ['canopo'] });
  assert.equal(c.known, true);
  assert.equal(c.days, 4);                                  // los días de la ruta, para los textos
  assert.equal(c.endsAt - c.acceptedAt, 9.6 * H);           // 9 h 36 min
  const [first] = travelLog(s);
  assert.equal(first.title, 'Salto a Canopo · ruta conocida');
  assert.equal(first.story, CANOPO.known.go);
  assert.ok(first.lines.includes('Ruta conocida: llegada en 9 h 36 min. Durante el salto no hay tablón, mercado ni astillero.'));
  mock.timers.tick(9.6 * H);
  assert.equal(checkContractEnd(), true);
  assert.equal(s.ship.system, 'canopo');
  const L = travelLog(s);
  assert.equal(L.length, 2);                                // ningún fragmento diario
  assert.equal(L[1].title, 'Llegada a Canopo');
  assert.equal(L[1].quote, CANOPO.quote);
  assert.equal(L[1].story, CANOPO.known.arrive);
  assert.equal(s.ship.crew[0].xp, 0);                       // menos de 12 h: sin experiencia
  assert.ok(s.ship.chronicle.some((e) => e.k === 'arrive' && e.sys === 'canopo'));   // la Crónica, igual
});

test('rutas conocidas: la vuelta al Sistema Madre usa sus textos', () => {
  const s = ready();
  s.ship.system = 'zeta';
  joinAlliance({ system: HOME, jump: null, routes: ['zeta'] });
  mock.timers.tick(7.2 * H); checkContractEnd();
  assert.equal(s.ship.system, HOME);
  assert.deepEqual(travelLog(s).map((e) => e.story), [MADRE.known.go, MADRE.known.arrive]);
});

test('rutas conocidas: sin la ruta en la lista, el salto es el de siempre', () => {
  const s = ready();
  const c = joinAlliance({ system: 'canopo', jump: null, routes: ['zeta'] });
  assert.equal(c.known, undefined);
  assert.equal(c.endsAt - c.acceptedAt, 4 * 24 * H);
  assert.equal(travelLog(s)[0].story, CANOPO.travel[0]);
});

test('rutas conocidas: Aquerón dura 24 h, con la llegada corta de su final y un día de experiencia', () => {
  const s = ready();
  s.ship.endings = { aqueron: 'sellar' };
  const c = joinAlliance({ system: 'aqueron', jump: null, routes: ['aqueron'] });
  assert.equal(c.endsAt - c.acceptedAt, 24 * H);
  mock.timers.tick(24 * H); checkContractEnd();
  const last = travelLog(s).at(-1);
  assert.equal(last.story, SYSTEMS.aqueron.after.sellar.known.arrive);
  assert.equal(s.ship.crew[0].xp, CREW_XP_DAY);
});

test('rutas conocidas: tu navegante recorta lo que dura el salto corto', () => {
  const s = ready();
  s.ship.crew.push({ id: 'n', name: 'Ana', role: 'navigator', lv: 4, xp: 0, wage: 225, until: '2026-12-31', cancel: false, idle: false, owed: false });
  const c = joinAlliance({ system: 'canopo', jump: null, routes: ['canopo'] });
  assert.equal(c.endsAt - c.acceptedAt, 9.6 * H - 29 * 60e3);   // 5 % de 9 h 36 min: 28,8 min, al minuto
  assert.ok(travelLog(s)[0].lines.includes('Navegación acorta el salto: llegada 29 min antes.'));
});

test('rutas conocidas: el salto de la alianza toma `known` y la llegada del servidor, sin recortar otra vez', () => {
  const s = ready();
  s.ship.crew.push({ id: 'n', name: 'Ana', role: 'navigator', lv: 4, xp: 0, wage: 225, until: '2026-12-31', cancel: false, idle: false, owed: false });
  const j = jumpOf({ to: 'canopo', departedAt: T() - 20 * H, arrivesAt: T() - 20 * H + 9.6 * H * 0.95, known: true });
  const c = followJump(j, T() - 30 * 24 * H);
  assert.equal(c.known, true);
  assert.equal(c.endsAt, j.arrivesAt);
  assert.ok(travelLog(s)[0].lines.includes('Navegación acorta el salto: llegada 29 min antes.'));
  assert.ok(arrive());
  assert.deepEqual(travelLog(s).map((e) => e.story), [CANOPO.known.go, CANOPO.known.arrive]);
  // sin `known`, el de siempre
  s.ship.contract = null; s.ship.trip = null; s.ship.system = HOME;
  const c2 = followJump(jumpOf({ id: 't2' }), T() - 30 * 24 * H);
  assert.equal(c2.known, undefined);
});

// Lo que de la vista de la alianza depende de la hora: cambia al llegar, aunque la foto no cambie.
test('allyPhase: el salto en curso y la nave insignia de camino; cambia al llegar', () => {
  const now = Date.now(), jump = { id: 't1', to: 'canopo', departedAt: now - H, arrivesAt: now + H };
  const quiet = allyPhase({ system: 'canopo', jump: { ...jump, arrivesAt: now - 1 } }, now);
  assert.equal(allyPhase({ system: 'canopo', jump }, now), 'jump:t1|');
  assert.equal(quiet, '|');
  assert.equal(allyPhase({ system: 'canopo', jump }, now + H), quiet);   // la misma foto, una hora después
  assert.equal(allyPhase({ system: 'madre', jump: null }, now), '|');
  assert.equal(allyPhase(null, now), '|');
  // otro salto (otro id) no se confunde con el anterior
  assert.notEqual(allyPhase({ jump: { ...jump, id: 't2' } }, now), allyPhase({ jump }, now));
  // la nave insignia: de camino cuenta; en obra o ya llegada, no
  const flag = (o) => ({ launchedAt: now - 9 * H, arrivesAt: null, ...o });
  assert.equal(allyPhase({ flagship: flag({ arrivesAt: now + H }) }, now), '|flag');
  assert.equal(allyPhase({ flagship: flag({ arrivesAt: now + H }) }, now + H), '|');
  assert.equal(allyPhase({ flagship: flag({ arrivesAt: now - H }) }, now), '|');
  assert.equal(allyPhase({ flagship: flag({ launchedAt: null, arrivesAt: now + H }) }, now), '|');
  assert.equal(allyPhase({ jump, flagship: flag({ arrivesAt: now + H }) }, now), 'jump:t1|flag');
});

test('rutas conocidas: el rodeo es corto solo si las dos rutas son conocidas', () => {
  const s = ready();
  s.ship.system = 'zeta';
  const c = joinAlliance({ system: 'canopo', jump: null, routes: ['zeta', 'canopo'] });
  assert.equal(c.known, true);
  assert.equal(c.endsAt - c.acceptedAt, 16.8 * H);   // 7 h 12 min + 9 h 36 min
  assert.equal(travelLog(s)[0].lines[0], 'No hay ruta directa: el salto pasa por el Sistema Madre y, por rutas conocidas, dura 16 h 48 min (7 h 12 min hasta el Sistema Madre y 9 h 36 min más hasta Canopo).');
  s.ship.contract = null;
  const c2 = joinAlliance({ system: 'canopo', jump: null, routes: ['canopo'] });
  assert.equal(c2.known, undefined);
  assert.equal(c2.endsAt - c2.acceptedAt, 7 * 24 * H);
});

test('rutas conocidas: la partida conserva `known` solo si es true', () => {
  const j = { id: 'j', kind: 'jump', from: HOME, to: 'zeta', days: 3, quota: 0, progress: 0, reward: { mc: 0 }, diff: 'normal',
    acceptedOn: '2026-11-14', acceptedAt: Date.now(), endsOn: '2026-11-14', endsAt: Date.now() + 7.2 * H, told: 1 };
  assert.equal(normShip({ contract: { ...j, known: true } }).contract.known, true);
  assert.equal('known' in normShip({ contract: { ...j, known: 'sí' } }).contract, false);
  assert.equal('known' in normShip({ contract: j }).contract, false);
});

test('rutas conocidas: la partida guarda las de su alianza, que copia de la foto', () => {
  // al cargar: solo sistemas que existen, sin el Sistema Madre ni repetidos; las partidas de antes, ninguna
  assert.deepEqual(normState({ ship: { routes: ['umbral', 'madre', 'narnia', 'umbral', 3, 'aqueron'] } }).ship.routes, ['umbral', 'aqueron']);
  assert.deepEqual(normState({ ship: {} }).ship.routes, []);
  assert.deepEqual(normState({ ship: { routes: 'umbral' } }).ship.routes, []);
  const s = fresh();
  assert.deepEqual(s.ship.routes, []);
  followChapter({ story: {}, routes: ['zeta', 'madre', 'zeta'], mine: null }, 'me');
  assert.deepEqual(s.ship.routes, ['zeta']);
  // una foto sin rutas (el servidor sin la migración 0015) no borra las que tenías
  followChapter({ story: {}, mine: null }, 'me');
  assert.deepEqual(s.ship.routes, ['zeta']);
  // y la de la alianza manda: si conoce otras, son esas
  const before = s.ship.routes;
  followChapter({ story: {}, routes: ['zeta'], mine: null }, 'me');
  assert.equal(s.ship.routes, before);   // sin cambios, la misma lista (no se guarda de más)
  followChapter({ story: {}, routes: [], mine: null }, 'me');
  assert.deepEqual(s.ship.routes, []);
});
