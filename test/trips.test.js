// Viajes de la alianza en el servidor (docs/plan-viajes.md, fase 4):
// propuesta, votos, salida perezosa e hitos en el chat.
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import * as serverNav from '../src/alliance.js';
import { SYSTEM_DAYS, jumpDays as serverDays } from '../src/alliance.js';
import { KNOWN_ROUTE, NAV_JUMP, NAV_JUMP_MAX } from '../public/js/config.js';
import { navCut } from '../public/js/core/travel.js';
import { SYSTEMS, jumpDays, knownDays } from '../public/js/systems.js';
import { server } from './server.js';

const DAY = 864e5, T0 = Date.parse('2026-11-20T10:00:00Z');
let player, allianceOf, env;
beforeEach(() => {
  mock.timers.enable({ apis: ['Date'], now: T0 });
  ({ env, player, allianceOf } = server({ TRAVEL_ON: '1' }));
});
afterEach(() => mock.timers.reset());
const later = (ms) => mock.timers.tick(ms);

const names = (a) => a.members.map((m) => m.name).sort();
const chat = async (p) => (await p.get('/messages')).messages.filter((m) => m.kind.startsWith('trip_')).map((m) => `${m.kind}:${m.name ?? ''}:${m.body}`);

test('los días de salto del servidor son los del juego', () => {
  assert.deepEqual(Object.keys(SYSTEM_DAYS).sort(), Object.keys(SYSTEMS).sort());
  for (const a of Object.keys(SYSTEMS)) for (const b of Object.keys(SYSTEMS)) if (a !== b) assert.equal(serverDays(a, b), jumpDays(a, b), `${a} → ${b}`);
});

// Navegación (docs/plan-navegacion.md, fase 3): los navegantes de las naves que zarpan acortan el salto.
const shipCard = (nav) => ({ name: 'Nave', hull: 'faro', system: 'madre', scene: 'home', berths: 3, mods: { bridge: [1, 100] }, ...(nav ? { nav } : {}) });

test('Navegación: las mismas cifras y la misma suma en el servidor y en el juego', () => {
  assert.deepEqual([serverNav.NAV_JUMP, serverNav.NAV_JUMP_MAX], [NAV_JUMP, NAV_JUMP_MAX]);
  for (const navs of [[], [1], [4, 2], [4, 4, 4], [4, 4, 4, 4, 4], [1, 1, 1, 1, 1], [0, 7]]) assert.equal(serverNav.navCut(navs), navCut(navs), JSON.stringify(navs));
  assert.equal(serverNav.navCut([4, 4, 4, 4]), 0.15);   // tope
});

test('Navegación: los navegantes de las naves que zarpan acortan el salto de todos', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceOf(ana, bea, cai);
  await ana.post('/ship', { ship: shipCard(4) });   // Élite: 5 %
  await bea.post('/ship', { ship: shipCard(2) });   // Veterano: 3 %
  await cai.post('/ship', { ship: shipCard() });    // sin navegante
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  const r = await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  assert.equal(r.alliance.jump.arrivesAt - r.alliance.jump.departedAt, Math.round(3 * DAY * 0.92 / 6e4) * 6e4);   // 5,8 h antes
  assert.equal(serverNav.jumpMs(3, 0.08), 3 * DAY - 20760e3);   // 5 h 45,6 min, redondeado al minuto
});

test('Navegación: quien no zarpa no cuenta, y la suma tiene tope', async () => {
  const [ana, bea, cai, dan] = ['Ana', 'Bea', 'Cai', 'Dan'].map(player);
  await allianceOf(ana, bea, cai, dan);
  for (const p of [ana, bea, cai, dan]) await p.post('/ship', { ship: shipCard(4) });
  const { alliance: { trip } } = await ana.post('/trip', { to: 'canopo' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'no' });   // Dan no vota
  later(3 * DAY);
  const r = await ana.get();
  assert.equal(r.alliance.jump.arrivesAt - r.alliance.jump.departedAt, 4 * DAY * 0.9);   // Ana y Bea: 10 %
  const [eve, fay, gus, hal] = ['Eve', 'Fay', 'Gus', 'Hal'].map(player);
  await allianceOf(eve, fay, gus, hal);
  for (const p of [eve, fay, gus, hal]) await p.post('/ship', { ship: shipCard(4) });
  const { alliance: { trip: t2 } } = await eve.post('/trip', { to: 'canopo' });
  for (const p of [fay, gus]) await p.post('/trip/vote', { tripId: t2.id, vote: 'yes' });
  const r2 = await hal.post('/trip/vote', { tripId: t2.id, vote: 'yes' });
  assert.equal(r2.alliance.jump.arrivesAt - r2.alliance.jump.departedAt, 4 * DAY * 0.85);   // 4 × 5 % = 20 %: tope del 15 %
});

test('cerrados: sin TRAVEL_ON las rutas de viaje no existen', async () => {
  ({ player, allianceOf } = server());
  const ana = player('Ana');
  await allianceOf(ana);
  assert.equal((await ana.post('/trip', { to: 'zeta' })).status, 404);
  assert.equal((await ana.get()).alliance.trip, null);
});

test('sin la migración 0009 las alianzas siguen igual y los viajes responden «no preparado»', async () => {
  ({ player, allianceOf } = server({ TRAVEL_ON: '1' }, ['0018', '0009', '0010', '0013', '0014', '0015']));
  const ana = player('Ana'), bea = player('Bea');
  const r = await ana.post('', { name: 'Los Valientes', system: 'zeta' });
  assert.equal(r.status, 201);
  assert.equal(r.alliance.system, 'madre');
  assert.equal(r.alliance.trip, null);
  await ana.post('/invite', { userId: bea.id });
  assert.deepEqual((await bea.get()).invites.map((i) => [i.system, i.bound]), [['madre', null]]);
  assert.equal((await bea.post('/accept', { allianceId: r.alliance.id })).alliance.members.length, 2);
  assert.equal((await ana.post('/trip', { to: 'zeta' })).error, 'not_ready');
});

test('la alianza nace en el sistema de quien la funda; uno desconocido es el Sistema Madre', async () => {
  const ana = player('Ana'), bea = player('Bea');
  assert.equal((await ana.post('', { name: 'Los Valientes', system: 'canopo' })).alliance.system, 'canopo');
  assert.equal((await bea.post('', { name: 'Las Otras', system: 'narnia' })).alliance.system, 'madre');
});

test('alianza de uno: proponer es zarpar al momento', async () => {
  const ana = player('Ana');
  await allianceOf(ana);
  const r = await ana.post('/trip', { to: 'zeta' });
  assert.equal(r.status, 201);
  assert.equal(r.alliance.system, 'zeta');
  assert.equal(r.alliance.trip, null);
  assert.deepEqual(r.alliance.jump, { id: r.alliance.jump.id, from: 'madre', to: 'zeta', departedAt: T0, arrivesAt: T0 + 3 * DAY, known: false });
  assert.deepEqual(await chat(ana), ['trip_propose:Ana:zeta', 'trip_sail::zeta']);
});

test('proponer: solo destinos con ruta, una votación a la vez, nunca en pleno salto', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceOf(ana, bea);
  assert.equal((await ana.post('/trip', { to: 'madre' })).error, 'bad_destination');
  assert.equal((await ana.post('/trip', { to: 'narnia' })).error, 'bad_destination');
  const r = await ana.post('/trip', { to: 'umbral' });
  assert.equal(r.alliance.trip.to, 'umbral');
  assert.equal(r.alliance.trip.proposedBy, ana.id);
  assert.equal(r.alliance.trip.closesAt, T0 + 3 * DAY);
  assert.deepEqual(r.alliance.trip.votes, { [ana.id]: 'yes' });
  assert.equal((await bea.post('/trip', { to: 'zeta' })).error, 'trip_open');
  await bea.post('/trip/vote', { tripId: r.alliance.trip.id, vote: 'yes' });
  assert.equal((await bea.post('/trip', { to: 'madre' })).error, 'jumping');
  later(DAY);   // el Umbral está a 1 día: ya han llegado
  const back = await bea.post('/trip', { to: 'madre' });
  assert.equal(back.status, 201);
  assert.equal(back.alliance.trip.from, 'umbral');
  // desde un sistema que no es el Sistema Madre solo se vuelve a él
  assert.equal((await bea.post('/trip/withdraw')).status, 200);
  assert.equal((await bea.post('/trip', { to: 'zeta' })).error, 'bad_destination');
});

test('todos que sí: zarpan en ese momento', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'canopo' });
  later(3600e3);
  assert.equal((await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.trip.votes[bea.id], 'yes');
  const r = await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  assert.equal(r.alliance.trip, null);
  assert.equal(r.alliance.system, 'canopo');
  assert.equal(r.alliance.jump.departedAt, T0 + 3600e3);
  assert.equal(r.alliance.jump.arrivesAt, T0 + 3600e3 + 4 * DAY);
  assert.deepEqual(names(r.alliance), ['Ana', 'Bea', 'Cai']);
});

test('más de la mitad que no: se cancela en ese momento; un empate no', async () => {
  const [ana, bea, cai, dan] = ['Ana', 'Bea', 'Cai', 'Dan'].map(player);
  await allianceOf(ana, bea, cai, dan);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  const tie = await cai.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  assert.equal(tie.alliance.trip.id, trip.id);   // 2 de 4: sigue abierta
  const r = await dan.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  assert.equal(r.alliance.trip, null);
  assert.equal(r.alliance.jump, null);
  assert.equal(r.alliance.system, 'madre');
  assert.deepEqual(await chat(ana), ['trip_propose:Ana:zeta', 'trip_cancel::zeta']);
});

test('se puede cambiar el voto mientras esté abierta, y solo en la votación que se ve', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  const r = await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  assert.deepEqual(r.alliance.trip.votes, { [ana.id]: 'yes', [bea.id]: 'yes' });
  assert.equal((await cai.post('/trip/vote', { tripId: 'otra', vote: 'yes' })).error, 'no_trip');
  assert.equal((await cai.post('/trip/vote', { tripId: trip.id, vote: 'quizá' })).error, 'bad_request');
});

test('al cabo de 3 días zarpan los del sí; los demás se quedan y salen de la alianza', async () => {
  const [ana, bea, cai, dan] = ['Ana', 'Bea', 'Cai', 'Dan'].map(player);
  await allianceOf(ana, bea, cai, dan);
  const { alliance: { trip } } = await bea.post('/trip', { to: 'betelgeuse' });
  await ana.post('/trip/vote', { tripId: trip.id, vote: 'yes' });   // la fundadora va
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'no' });    // Dan no vota
  later(3 * DAY - 1);
  assert.equal((await bea.get()).alliance.trip.id, trip.id);
  later(5 * DAY);   // nadie abrió la app al cerrar: se resuelve con la hora del cierre
  const r = await bea.get();
  assert.deepEqual(names(r.alliance), ['Ana', 'Bea']);
  assert.equal(r.alliance.founderId, ana.id);
  assert.equal(r.alliance.system, 'betelgeuse');
  assert.equal(r.alliance.jump.departedAt, T0 + 3 * DAY);
  assert.equal(r.alliance.jump.arrivesAt, T0 + 5 * DAY);
  for (const p of [cai, dan]) assert.equal((await p.get()).alliance, null);
  const kinds = (await chat(bea)).sort();
  assert.deepEqual(kinds, ['trip_propose:Bea:betelgeuse', 'trip_sail::betelgeuse', 'trip_stay:Cai:madre', 'trip_stay:Dan:madre']);
});

test('el fundador tiene la última palabra: si vota que no, se cancela al momento', async () => {
  const [ana, bea, cai] = ['Ana', 'Bea', 'Cai'].map(player);
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await bea.post('/trip', { to: 'zeta' });
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  const r = await ana.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  assert.equal(r.alliance.trip, null);
  assert.equal(r.alliance.system, 'madre');
  assert.deepEqual(names(r.alliance), ['Ana', 'Bea', 'Cai']);
  assert.deepEqual(await chat(bea), ['trip_propose:Bea:zeta', 'trip_cancel:Ana:zeta']);
});

test('sin el voto del fundador, al cerrar se cancela y no sale nadie', async () => {
  const [ana, bea, cai] = ['Ana', 'Bea', 'Cai'].map(player);
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await bea.post('/trip', { to: 'zeta' });
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  later(3 * DAY);
  const r = await bea.get();
  assert.equal(r.alliance.trip, null);
  assert.equal(r.alliance.jump, null);
  assert.deepEqual(names(r.alliance), ['Ana', 'Bea', 'Cai']);
  assert.deepEqual(await chat(bea), ['trip_propose:Bea:zeta', 'trip_cancel::zeta']);
});

test('si el fundador sale, la última palabra pasa a quien hereda el cargo', async () => {
  const [ana, bea, cai] = ['Ana', 'Bea', 'Cai'].map(player);
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await cai.post('/trip', { to: 'zeta' });
  await ana.post('/leave');   // hereda Bea
  const r = await bea.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  assert.equal(r.alliance.trip, null);
});

test('al cerrar sin ningún sí, se cancela', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await ana.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  later(3 * DAY);
  const r = await bea.get();
  assert.equal(r.alliance.trip, null);
  assert.deepEqual(names(r.alliance), ['Ana', 'Bea', 'Cai']);
  assert.equal(r.alliance.system, 'madre');
});

test('quien entra con una votación abierta también vota y cuenta para la mayoría', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceOf(ana, bea);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'no' });   // 1 de 2: empate
  const id = (await ana.get()).alliance.id;
  await ana.post('/invite', { userId: cai.id });
  const r = await cai.post('/accept', { allianceId: id });
  assert.equal(r.alliance.trip.id, trip.id);
  const yes = await cai.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  assert.equal(yes.alliance.trip, null);   // 2 de 3 dicen que no
});

test('quien sale no cuenta: sus votos dejan de valer', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceOf(ana, bea, cai);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  await bea.post('/leave');
  const r = await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  assert.equal(r.alliance.system, 'zeta');   // los dos que quedan dicen que sí
});

test('retirar: solo quien la propuso, y queda en el chat', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceOf(ana, bea);
  await ana.post('/trip', { to: 'zeta' });
  assert.equal((await bea.post('/trip/withdraw')).error, 'not_proposer');
  const r = await ana.post('/trip/withdraw');
  assert.equal(r.alliance.trip, null);
  assert.equal((await ana.post('/trip/withdraw')).error, 'no_trip');
  assert.deepEqual(await chat(bea), ['trip_propose:Ana:zeta', 'trip_withdraw:Ana:zeta']);
});

test('el último salto sigue en la foto después de llegar; la invitación dice dónde está la alianza', async () => {
  const ana = player('Ana'), bea = player('Bea');
  const id = await allianceOf(ana);
  const { alliance: { jump } } = await ana.post('/trip', { to: 'zeta' });
  await ana.post('/invite', { userId: bea.id });
  assert.deepEqual((await bea.get()).invites.map((i) => [i.system, i.bound]), [['zeta', 'zeta']]);
  later(3 * DAY);
  const r = await ana.get();
  assert.deepEqual(r.alliance.jump, jump);
  assert.equal(env.DB.raw.prepare('SELECT status FROM alliance_trips').get().status, 'done');
  assert.deepEqual((await bea.get()).invites.map((i) => [i.allianceId, i.system, i.bound]), [[id, 'zeta', null]]);
});

test('al llegar el salto, un aviso en el chat con el sistema, una sola vez', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceOf(ana, bea);
  const { alliance: { trip } } = await ana.post('/trip', { to: 'zeta' });
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  // la foto pone el viaje al día (el chat no)
  later(3 * DAY - 1);
  await ana.get();
  assert.deepEqual(await chat(ana), ['trip_propose:Ana:zeta', 'trip_sail::zeta']);   // aún no
  later(1);
  await bea.get();
  assert.deepEqual(await chat(bea), ['trip_propose:Ana:zeta', 'trip_sail::zeta', 'trip_arrive::zeta']);
  await ana.get(); await bea.get();
  assert.deepEqual(await chat(ana), ['trip_propose:Ana:zeta', 'trip_sail::zeta', 'trip_arrive::zeta']);
});

test('sin alianza no hay viaje', async () => {
  const ana = player('Ana');
  assert.equal((await ana.post('/trip', { to: 'zeta' })).error, 'no_alliance');
  assert.equal((await ana.post('/trip/vote', { tripId: 'x', vote: 'yes' })).error, 'no_alliance');
  assert.equal((await ana.post('/trip/withdraw')).error, 'no_alliance');
});

/* ---------- rutas conocidas (docs/plan-rutas-conocidas.md) ---------- */

const H = 36e5;
// Una alianza de uno zarpa al momento: ir a `to` y esperar a llegar.
const go = async (p, to) => {
  const r = await p.post('/trip', { to });
  const { jump } = r.alliance;
  later(jump.arrivesAt - Date.now());
  return jump;
};
const lenOf = (j) => j.arrivesAt - j.departedAt;

test('rutas conocidas: las mismas cifras en el servidor y en el juego', () => {
  assert.equal(serverNav.KNOWN_ROUTE, KNOWN_ROUTE);
  for (const id of Object.keys(SYSTEMS)) if (id !== 'madre') assert.equal(serverNav.knownDays(id), knownDays(id), id);
  assert.equal(serverNav.knownDays('aqueron'), 1);   // Aquerón, 24 h
  assert.equal(serverNav.routeOf('madre', 'zeta'), 'zeta');
  assert.equal(serverNav.routeOf('zeta', 'madre'), 'zeta');
});

test('knownRoutes: ida y vuelta terminadas, en cualquier orden; con una sola, no', () => {
  const { knownRoutes } = serverNav;
  assert.deepEqual(knownRoutes([]), []);
  assert.deepEqual(knownRoutes([{ from: 'madre', to: 'zeta' }]), []);
  assert.deepEqual(knownRoutes([{ from: 'zeta', to: 'madre' }]), []);
  assert.deepEqual(knownRoutes([{ from: 'canopo', to: 'madre' }, { from: 'madre', to: 'canopo' }, { from: 'madre', to: 'zeta' }]), ['canopo']);
  // lo que trajo quien la fundó, sin repetir y sin lo que no existe
  assert.deepEqual(knownRoutes([{ from: 'madre', to: 'umbral' }, { from: 'umbral', to: 'madre' }], ['umbral', 'zeta', 'madre', 'narnia']).sort(), ['umbral', 'zeta']);
});

test('rutas conocidas: la primera ida y la primera vuelta duran el salto entero; después, un 10 %', async () => {
  const ana = player('Ana');
  await allianceOf(ana);
  const ida = await go(ana, 'umbral');
  assert.equal(lenOf(ida), DAY);
  assert.equal(ida.known, false);
  assert.deepEqual((await ana.get()).alliance.routes, []);   // solo la ida
  const vuelta = await go(ana, 'madre');
  assert.equal(lenOf(vuelta), DAY);
  assert.deepEqual((await ana.get()).alliance.routes, ['umbral']);
  const r = await ana.post('/trip', { to: 'umbral' });
  assert.equal(lenOf(r.alliance.jump), 2.4 * H);   // 2 h 24 min
  assert.equal(r.alliance.jump.known, true);
  assert.equal(env.DB.raw.prepare(`SELECT known FROM alliance_trips WHERE id = ?`).get(r.alliance.jump.id).known, 1);
  later(2.4 * H);
  assert.equal(lenOf((await ana.post('/trip', { to: 'madre' })).alliance.jump), 2.4 * H);   // la vuelta, también
  // las demás rutas, no
  later(2.4 * H);
  assert.equal(lenOf((await ana.post('/trip', { to: 'canopo' })).alliance.jump), 4 * DAY);
});

test('rutas conocidas: una alianza fundada lejos conoce la ruta tras volver e ir; los capítulos no cuentan', async () => {
  const ana = player('Ana');
  await ana.post('', { name: 'Los Valientes', system: 'canopo' });
  assert.equal(lenOf(await go(ana, 'madre')), 4 * DAY);   // la vuelta primero
  assert.equal(lenOf(await go(ana, 'canopo')), 4 * DAY);  // y luego la ida
  assert.deepEqual((await ana.get()).alliance.routes, ['canopo']);
  assert.equal(lenOf((await ana.post('/trip', { to: 'madre' })).alliance.jump), 9.6 * H);
  env.DB.raw.prepare(`INSERT INTO alliance_trips (id, alliance_id, kind, chapter, from_system, to_system, created_at, closes_at, status)
    SELECT 'ch', alliance_id, 'chapter', 1, 'madre', 'zeta', 0, 0, 'done' FROM alliance_trips LIMIT 1`).run();
  assert.deepEqual((await ana.get()).alliance.routes, ['canopo']);
});

test('rutas conocidas: Navegación recorta después, y Aquerón dura 24 h de base', async () => {
  const ana = player('Ana');
  // con las cuatro pistas (los epílogos), para poder saltar a Aquerón
  await ana.post('', { name: 'Los Valientes', story: { zeta: 10, umbral: 6, canopo: 10, betelgeuse: 10 } });
  await ana.post('/ship', { ship: shipCard(4) });   // Élite: 5 %
  assert.equal(lenOf(await go(ana, 'aqueron')), 5 * DAY * 0.95);
  assert.equal(lenOf(await go(ana, 'madre')), 5 * DAY * 0.95);
  const j = (await ana.post('/trip', { to: 'aqueron' })).alliance.jump;
  assert.equal(lenOf(j), Math.round(DAY * 0.95 / 6e4) * 6e4);   // 22 h 48 min
  assert.equal(j.known, true);
});

test('rutas conocidas: la invitación trae las rutas de la alianza', async () => {
  const ana = player('Ana'), bea = player('Bea');
  const id = await allianceOf(ana);
  await go(ana, 'zeta'); await go(ana, 'madre'); await go(ana, 'zeta');
  await ana.post('/invite', { userId: bea.id });
  assert.deepEqual((await bea.get()).invites.map((i) => [i.allianceId, i.system, i.routes]), [[id, 'zeta', ['zeta']]]);
});

test('rutas conocidas: sin la migración 0015, los saltos duran lo de siempre y la foto no trae rutas', async () => {
  ({ player, allianceOf, env } = server({ TRAVEL_ON: '1' }, ['0015']));
  const ana = player('Ana');
  await allianceOf(ana);
  await go(ana, 'umbral'); await go(ana, 'madre');
  const r = await ana.post('/trip', { to: 'umbral' });
  assert.equal(lenOf(r.alliance.jump), DAY);
  assert.equal(r.alliance.jump.known, undefined);
  assert.equal(r.alliance.routes, undefined);
});

test('rutas conocidas: quien funda una alianza se lleva las rutas que conocía', async () => {
  const ana = player('Ana');
  // lo que no existe, el Sistema Madre y los repetidos no cuentan
  const { alliance } = await ana.post('', { name: 'Los Valientes', routes: ['umbral', 'madre', 'narnia', 'umbral', 7] });
  assert.deepEqual(alliance.routes, ['umbral']);
  assert.equal(lenOf(await go(ana, 'umbral')), 2.4 * H);   // la primera ida ya es corta
  assert.equal(lenOf(await go(ana, 'madre')), 2.4 * H);
  assert.equal(lenOf((await ana.post('/trip', { to: 'zeta' })).alliance.jump), 3 * DAY);   // las demás, no
  // y se suman a las que recorra la alianza
  later(3 * DAY); await go(ana, 'madre');
  assert.deepEqual((await ana.get()).alliance.routes.sort(), ['umbral', 'zeta']);
  // sin rutas, o con algo que no es una lista: ninguna
  for (const routes of [undefined, 'umbral', { umbral: 1 }]) {
    const p = player('P' + routes);
    assert.deepEqual((await p.post('', { name: 'Otra alianza', routes })).alliance.routes, []);
  }
});

test('rutas conocidas: sin la migración 0015, fundar con rutas funciona y no las guarda', async () => {
  ({ player, allianceOf, env } = server({ TRAVEL_ON: '1' }, ['0015']));
  const ana = player('Ana');
  const r = await ana.post('', { name: 'Los Valientes', routes: ['umbral'] });
  assert.equal(r.alliance.name, 'Los Valientes');
  assert.equal(lenOf(await go(ana, 'umbral')), DAY);
});
