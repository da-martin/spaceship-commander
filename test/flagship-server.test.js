// La nave insignia en el servidor (docs/plan-nave-insignia.md, fase 1): el encargo, la
// colecta, la botadura, el viaje hasta la alianza y el nombre.
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAGSHIP_BUILD, FLAGSHIP_HULLS as GAME_HULLS, FLAGSHIP_ROOMS } from '../public/js/config.js';
import { FLAGSHIP_COST, FLAGSHIP_HULLS } from '../src/alliance.js';
import { server } from './server.js';

const DAY = 864e5, T0 = Date.parse('2026-12-14T10:00:00Z');
const ON = { TRAVEL_ON: '1', FLAGSHIP_ON: '1' };
let s;
beforeEach(() => { mock.timers.enable({ apis: ['Date'], now: T0 }); s = server(ON); });
afterEach(() => mock.timers.reset());
const later = (ms) => mock.timers.tick(ms);

// Los avisos de la nave insignia en el chat: «tipo:autor:cuerpo».
const flagChat = async (p) => (await p.get('/messages')).messages.filter((m) => m.kind.startsWith('flag_')).map((m) => `${m.kind}:${m.name ?? ''}:${m.body}`);
const sum = (a) => a.reduce((x, y) => x + y, 0);
// Termina la obra entera: una aportación grande por etapa (cada una se queda en lo que falta).
async function launch(p) {
  let r;
  for (let i = 0; i < FLAGSHIP_COST.build.length; i++) r = await p.post('/flagship/give', { room: 'build', mc: 5000 });
  return r;
}

test('los precios y los cascos del servidor son los del juego', () => {
  assert.deepEqual(FLAGSHIP_COST.build, FLAGSHIP_BUILD.map((b) => b.mc));
  assert.deepEqual(Object.keys(FLAGSHIP_COST).filter((k) => k !== 'build'), Object.keys(FLAGSHIP_ROOMS));
  for (const [k, r] of Object.entries(FLAGSHIP_ROOMS)) assert.deepEqual(FLAGSHIP_COST[k], r.mc, k);
  assert.deepEqual(FLAGSHIP_HULLS, Object.keys(GAME_HULLS));
});

test('precios: la obra cuesta 5 000 ¢ y las cuatro salas, 67 400 ¢; el Hangar y la Astrometría tienen cinco niveles', () => {
  assert.equal(sum(FLAGSHIP_COST.build), 5000);
  assert.equal(sum(['hangar', 'academy', 'nav', 'bridge'].flatMap((k) => FLAGSHIP_COST[k])), 67400);
  assert.deepEqual(Object.fromEntries(Object.entries(FLAGSHIP_COST).map(([k, v]) => [k, v.length])), { build: 4, hangar: 5, academy: 3, nav: 5, bridge: 3 });
  assert.deepEqual(FLAGSHIP_HULLS, ['cuna', 'lanza', 'portanaves', 'goleta', 'ariete', 'ciudadela']);
});

test('apagada: sin FLAGSHIP_ON las rutas no existen y la foto no la trae', async () => {
  s = server({ TRAVEL_ON: '1' });
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  assert.equal((await ana.post('/flagship/order', { hull: 'cuna' })).status, 404);
  assert.equal('flagship' in (await ana.get()).alliance, false);
});

test('sin la migración 0016: las rutas responden 503 y la foto no la trae', async () => {
  s = server(ON, ['0016', '0019']);   // la 0019 altera una tabla de la 0016
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  assert.equal((await ana.post('/flagship/order', { hull: 'cuna' })).status, 503);
  const r = await ana.get();
  assert.equal(r.status, 200);
  assert.equal('flagship' in r.alliance, false);
});

test('encargo: solo el fundador, una vez y con un casco que existe', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea'), sol = s.player('Sol');
  await s.allianceOf(ana, bea);
  assert.equal((await ana.get()).alliance.flagship, null);
  assert.equal((await sol.post('/flagship/order', { hull: 'cuna' })).error, 'no_alliance');
  assert.equal((await bea.post('/flagship/order', { hull: 'cuna' })).status, 403);
  assert.equal((await ana.post('/flagship/order', { hull: 'acorazado' })).error, 'bad_hull');
  assert.equal((await ana.post('/flagship/order', {})).error, 'bad_hull');

  const r = await ana.post('/flagship/order', { hull: 'lanza' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.alliance.flagship, {
    hull: 'lanza', name: null, orderedAt: T0, launchedAt: null, arrivesAt: null, bound: null,
    rooms: { build: { lv: 0, pot: 0 }, hangar: { lv: 0, pot: 0 }, academy: { lv: 0, pot: 0 }, nav: { lv: 0, pot: 0 }, bridge: { lv: 0, pot: 0 } },
  });
  // los demás la ven desde ese momento, y el chat lo anuncia
  assert.equal((await bea.get()).alliance.flagship.hull, 'lanza');
  assert.deepEqual(await flagChat(bea), ['flag_order:Ana:lanza']);
  // no se encarga dos veces ni se cambia el casco
  const again = await ana.post('/flagship/order', { hull: 'cuna' });
  assert.equal(again.error, 'already_ordered');
  assert.equal((await ana.get()).alliance.flagship.hull, 'lanza');
});

test('encargo: el servidor acepta todos los cascos del juego', async () => {
  for (const hull of Object.keys(GAME_HULLS)) {
    const ana = s.player('Ana ' + hull);
    await s.allianceOf(ana);
    const r = await ana.post('/flagship/order', { hull });
    assert.equal(r.status, 200, hull);
    assert.equal(r.alliance.flagship.hull, hull);
  }
});

// Una nave encargada antes de la migración 0019: su UPDATE la marca con `repick`.
const old = (id) => s.env.DB.raw.prepare('UPDATE alliance_flagship SET repick = 1 WHERE alliance_id = ?').run(id);

test('selección: la migración 0019 da la elección a las naves que ya estaban y no a las nuevas', async () => {
  s = server(ON, ['0019']);
  const ana = s.player('Ana'), bea = s.player('Bea');
  await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'cuna' });
  // sin migrar, todo sigue igual y no se puede cambiar
  const r = await launch(ana);
  assert.equal('repick' in r.alliance.flagship, false);
  assert.equal((await ana.post('/flagship/repick', { hull: 'goleta' })).status, 503);
  // al migrar, el mismo Worker la ofrece sin volver a desplegar
  s.env.DB.raw.exec(readFileSync(new URL('../migrations/0019_flagship_repick.sql', import.meta.url), 'utf8'));
  assert.equal((await ana.get()).alliance.flagship.repick, true);
  await s.allianceOf(bea);
  await bea.post('/flagship/order', { hull: 'goleta' });
  assert.equal('repick' in (await launch(bea)).alliance.flagship, false);
  assert.equal((await bea.post('/flagship/repick', { hull: 'cuna' })).error, 'no_repick');
});

test('selección: el fundador cambia de casco una vez; lo demás no se toca y el chat lo cuenta', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea'), sol = s.player('Sol');
  const id = await s.allianceOf(ana, bea);
  assert.equal((await ana.post('/flagship/repick', { hull: 'goleta' })).error, 'no_flagship');
  await ana.post('/flagship/order', { hull: 'cuna' });
  old(id);
  assert.equal((await ana.post('/flagship/repick', { hull: 'goleta' })).error, 'no_repick');   // en obra, aún no
  await launch(ana);
  await ana.post('/flagship/name', { name: 'Aurora' });
  await bea.post('/flagship/give', { room: 'hangar', mc: 1300 });
  await bea.post('/flagship/give', { room: 'hangar', mc: 300 });
  const before = (await ana.get()).alliance.flagship;
  assert.equal(before.repick, true);

  assert.equal((await sol.post('/flagship/repick', { hull: 'goleta' })).error, 'no_alliance');
  assert.equal((await bea.post('/flagship/repick', { hull: 'goleta' })).status, 403);
  assert.equal((await ana.post('/flagship/repick', { hull: 'acorazado' })).error, 'bad_hull');
  assert.equal((await ana.get()).alliance.flagship.repick, true);   // un intento fallido no la gasta

  const r = await ana.post('/flagship/repick', { hull: 'goleta' });
  assert.equal(r.status, 200);
  const { repick, ...rest } = before;
  assert.deepEqual(r.alliance.flagship, { ...rest, hull: 'goleta' });
  assert.equal((await bea.get()).alliance.flagship.hull, 'goleta');
  assert.equal((await flagChat(bea)).at(-1), 'flag_hull:Ana:goleta');
  // una sola vez
  assert.equal((await ana.post('/flagship/repick', { hull: 'cuna' })).error, 'no_repick');
  assert.equal((await ana.get()).alliance.flagship.hull, 'goleta');
});

test('selección: quedarse con la actual también gasta la elección, sin aviso en el chat', async () => {
  const ana = s.player('Ana');
  const id = await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'lanza' });
  old(id);
  await launch(ana);
  const chat = await flagChat(ana);
  const r = await ana.post('/flagship/repick', { hull: 'lanza' });
  assert.equal(r.status, 200);
  assert.equal(r.alliance.flagship.hull, 'lanza');
  assert.equal('repick' in r.alliance.flagship, false);
  assert.deepEqual(await flagChat(ana), chat);
  assert.equal((await ana.post('/flagship/repick', { hull: 'goleta' })).error, 'no_repick');
});

test('selección: con dos peticiones a la vez solo vale una', async () => {
  const ana = s.player('Ana');
  const id = await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'cuna' });
  old(id);
  await launch(ana);
  const rs = await Promise.all(['goleta', 'ariete'].map((hull) => ana.post('/flagship/repick', { hull })));
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await flagChat(ana)).filter((x) => x.startsWith('flag_hull')).length, 1);
});

test('colecta: antes del encargo no se aporta; datos inválidos fuera', async () => {
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  assert.equal((await ana.post('/flagship/give', { room: 'build', mc: 100 })).error, 'no_flagship');
  await ana.post('/flagship/order', { hull: 'cuna' });
  for (const body of [{ room: 'build', mc: 0 }, { room: 'build', mc: 1.5 }, { room: 'build', mc: '100' }, { room: 'build', mc: 1e6 }, { room: 'dique', mc: 100 }, {}]) {
    assert.equal((await ana.post('/flagship/give', body)).error, 'bad_request', JSON.stringify(body));
  }
  assert.equal(await s.player('Leo').post('/flagship/give', { room: 'build', mc: 100 }).then((r) => r.error), 'no_alliance');
});

test('colecta: suma al bote, acepta como mucho lo que falta y las etapas van en orden', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea');
  await s.allianceOf(ana, bea);
  await ana.post('/flagship/order', { hull: 'portanaves' });
  let r = await ana.post('/flagship/give', { room: 'build', mc: 300 });
  assert.equal(r.given, 300);
  assert.deepEqual(r.alliance.flagship.rooms.build, { lv: 0, pot: 300 });
  // la quilla cuesta 800: de 1 000 solo se aceptan 500, y la etapa se termina
  r = await bea.post('/flagship/give', { room: 'build', mc: 1000 });
  assert.equal(r.given, 500);
  assert.deepEqual(r.alliance.flagship.rooms.build, { lv: 1, pot: 0 });
  // lo siguiente va al casco
  r = await bea.post('/flagship/give', { room: 'build', mc: 200 });
  assert.deepEqual(r.alliance.flagship.rooms.build, { lv: 1, pot: 200 });
  // las salas esperan a la botadura
  assert.equal((await ana.post('/flagship/give', { room: 'hangar', mc: 100 })).error, 'not_launched');
  // el chat anuncia la etapa, sin decir quién aportó
  assert.deepEqual(await flagChat(ana), ['flag_order:Ana:portanaves', 'flag_level::{"r":"build","l":1}']);
});

test('colecta: dos aportaciones a la vez no se pisan', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea'), cai = s.player('Cai');
  await s.allianceOf(ana, bea, cai);
  await ana.post('/flagship/order', { hull: 'cuna' });
  const rs = await Promise.all([ana, bea, cai].map((p) => p.post('/flagship/give', { room: 'build', mc: 300 })));
  assert.equal(sum(rs.map((r) => r.given)), 800);   // 300 + 300 + 200: lo que faltaba
  const b = (await ana.get()).alliance.flagship.rooms.build;
  assert.deepEqual(b, { lv: 1, pot: 0 });
});

test('botadura en el Sistema Madre: sale del astillero y ya está con la alianza', async () => {
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'cuna' });
  later(DAY);
  const r = await launch(ana);
  const f = r.alliance.flagship;
  assert.deepEqual([f.rooms.build, f.launchedAt, f.arrivesAt, f.bound], [{ lv: 4, pot: 0 }, T0 + DAY, null, 'madre']);
  // no se aporta más a la obra; las salas ya se abren
  assert.equal((await ana.post('/flagship/give', { room: 'build', mc: 10 })).error, 'max_level');
  assert.equal((await ana.post('/flagship/give', { room: 'bridge', mc: 10 })).given, 10);
  const chat = await flagChat(ana);
  assert.equal(chat.at(-1), 'flag_launch::{"s":"madre","a":null}');
  assert.equal(chat.some((m) => m.startsWith('flag_arrive')), false);
});

test('botadura en otro sistema: hace su salto y la llegada se anuncia una sola vez', async () => {
  const ana = s.player('Ana');
  await ana.post('', { name: 'Los Lejanos', system: 'canopo' });   // la alianza nace en Canopo
  await ana.post('/flagship/order', { hull: 'lanza' });
  const r = await launch(ana);
  assert.deepEqual([r.alliance.flagship.arrivesAt, r.alliance.flagship.bound], [T0 + 4 * DAY, 'canopo']);   // 4 días de salto
  // de camino: las salas ya se pueden pagar
  assert.equal((await ana.post('/flagship/give', { room: 'hangar', mc: 100 })).given, 100);
  later(4 * DAY - 1);
  assert.equal((await ana.get()).alliance.flagship.arrivesAt, T0 + 4 * DAY);
  later(1);
  assert.equal((await ana.get()).alliance.flagship.arrivesAt, null);
  await ana.get();
  const chat = await flagChat(ana);
  assert.deepEqual(chat.filter((m) => /launch|arrive/.test(m)), [`flag_launch::{"s":"canopo","a":${T0 + 4 * DAY}}`, 'flag_arrive::{"s":"canopo"}']);
});

test('botadura en otro sistema: por ruta conocida tarda lo de la ruta conocida', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea');
  await ana.post('', { name: 'Los Lejanos', system: 'aqueron', routes: ['aqueron'] });
  await bea.post('', { name: 'Los Nuevos', system: 'aqueron' });
  for (const p of [ana, bea]) await p.post('/flagship/order', { hull: 'cuna' });
  assert.equal((await launch(ana)).alliance.flagship.arrivesAt, T0 + DAY);       // Aquerón por ruta conocida: 24 h
  assert.equal((await launch(bea)).alliance.flagship.arrivesAt, T0 + 5 * DAY);   // sin conocerla: 5 días
});

test('botadura con la alianza saltando: va al mismo destino y llega con lo último', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea');
  await s.allianceOf(ana);
  await bea.post('', { name: 'Los Otros', system: 'zeta' });
  for (const p of [ana, bea]) await p.post('/flagship/order', { hull: 'cuna' });
  // Ana (en casa) zarpa a Canopo: 4 días; Bea (en Zeta) vuelve a casa: 3 días
  assert.equal((await ana.post('/trip', { to: 'canopo' })).alliance.jump.arrivesAt, T0 + 4 * DAY);
  assert.equal((await bea.post('/trip', { to: 'madre' })).alliance.jump.arrivesAt, T0 + 3 * DAY);
  later(DAY);
  // la de Ana sale hacia Canopo (4 días, después que la alianza); la de Bea espera en casa a la alianza
  assert.deepEqual(((f) => [f.arrivesAt, f.bound])((await launch(ana)).alliance.flagship), [T0 + 5 * DAY, 'canopo']);
  assert.deepEqual(((f) => [f.arrivesAt, f.bound])((await launch(bea)).alliance.flagship), [T0 + 3 * DAY, 'madre']);
});

test('de camino: si la alianza zarpa, la nave cambia de rumbo y llega con ella', async () => {
  const ana = s.player('Ana');
  await ana.post('', { name: 'Los Lejanos', system: 'zeta' });
  await ana.post('/flagship/order', { hull: 'portanaves' });
  assert.equal((await launch(ana)).alliance.flagship.arrivesAt, T0 + 3 * DAY);   // hacia Zeta: 3 días
  later(DAY);
  const r = await ana.post('/trip', { to: 'madre' });   // la alianza vuelve a casa: 3 días
  assert.deepEqual([r.alliance.jump.arrivesAt, r.alliance.flagship.arrivesAt, r.alliance.flagship.bound], [T0 + 4 * DAY, T0 + 4 * DAY, 'madre']);
  later(2 * DAY);   // cuando habría llegado a Zeta, sigue de camino
  assert.equal((await ana.get()).alliance.flagship.arrivesAt, T0 + 4 * DAY);
  later(DAY);
  assert.equal((await ana.get()).alliance.flagship.arrivesAt, null);
  assert.deepEqual((await flagChat(ana)).filter((m) => m.startsWith('flag_arrive')), ['flag_arrive::{"s":"madre"}']);
});

test('con la nave ya en la alianza, zarpar no la toca: viaja con ella', async () => {
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'cuna' });
  await launch(ana);
  const r = await ana.post('/trip', { to: 'umbral' });
  assert.deepEqual([r.alliance.flagship.arrivesAt, r.alliance.flagship.bound], [null, 'madre']);
});

test('salas: el Hangar y la Astrometría llegan a 5 y las demás a 3; al máximo no se acepta más', async () => {
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'cuna' });
  await launch(ana);
  for (const [room, costs] of Object.entries(FLAGSHIP_COST).filter(([k]) => k !== 'build')) {
    let paid = 0;
    for (const c of costs) paid += (await ana.post('/flagship/give', { room, mc: c })).given;
    assert.equal(paid, sum(costs), room);
    assert.deepEqual((await ana.get()).alliance.flagship.rooms[room], { lv: costs.length, pot: 0 }, room);
    assert.equal((await ana.post('/flagship/give', { room, mc: 1 })).error, 'max_level', room);
  }
  const levels = (await flagChat(ana)).filter((m) => m.startsWith('flag_level') && !m.includes('build'));
  assert.equal(levels.length, 16);
  assert.equal(levels.at(-1), 'flag_level::{"r":"bridge","l":3}');
});

test('nombre: solo el fundador; vacío o null vuelve al de por defecto', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea');
  await s.allianceOf(ana, bea);
  assert.equal((await ana.post('/flagship/name', { name: 'Albatros' })).error, 'no_flagship');
  await ana.post('/flagship/order', { hull: 'cuna' });
  assert.equal((await bea.post('/flagship/name', { name: 'Gaviota' })).status, 403);
  assert.equal((await ana.post('/flagship/name', { name: 'x'.repeat(21) })).error, 'bad_name');
  assert.equal((await ana.post('/flagship/name', { name: 7 })).error, 'bad_request');
  assert.equal((await ana.post('/flagship/name', { name: '  Albatros   Gris ' })).alliance.flagship.name, 'Albatros Gris');
  assert.equal((await ana.post('/flagship/name', { name: null })).alliance.flagship.name, null);
  assert.deepEqual((await flagChat(bea)).filter((m) => m.startsWith('flag_name')), ['flag_name:Ana:Albatros Gris', 'flag_name:Ana:']);
});

test('miembros: la nave se queda con la alianza si el fundador se va, y desaparece al disolverla', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea'), cai = s.player('Cai');
  const id = await s.allianceOf(ana, bea);
  await ana.post('/flagship/order', { hull: 'lanza' });
  await bea.post('/flagship/give', { room: 'build', mc: 500 });
  await ana.post('/leave');
  // Bea hereda el cargo y la nave sigue igual; quien entra la ve
  let r = await bea.get();
  assert.deepEqual([r.alliance.founderId, r.alliance.flagship.hull, r.alliance.flagship.rooms.build.pot], [bea.id, 'lanza', 500]);
  await bea.post('/invite', { userId: cai.id });
  await cai.post('/accept', { allianceId: id });
  assert.equal((await cai.get()).alliance.flagship.rooms.build.pot, 500);
  // al disolver, la obra se pierde
  await bea.post('/disband');
  const left = (t) => s.env.DB.raw.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE alliance_id = ?`).get(id).n;
  assert.deepEqual([left('alliance_flagship'), left('alliance_flagship_rooms')], [0, 0]);
});

/* ---------- Astrometría (fase 3) ---------- */
import * as serverNav from '../src/alliance.js';
import { FLAGSHIP_JUMP_MAX } from '../public/js/config.js';
import { navCut } from '../public/js/core/travel.js';

const shipCard = (nav) => ({ name: 'Nave', hull: 'faro', system: 'madre', scene: 'home', berths: 3, mods: { bridge: [1, 100] }, ...(nav ? { nav } : {}) });
// Construye la Astrometría hasta `lv`.
async function navRoom(p, lv) {
  for (const mc of FLAGSHIP_ROOMS.nav.mc.slice(0, lv)) await p.post('/flagship/give', { room: 'nav', mc });
}
const jumpOf = (r) => r.alliance.jump.arrivesAt - r.alliance.jump.departedAt;

test('Astrometría: las mismas cifras y la misma suma en el servidor y en el juego', () => {
  assert.deepEqual([serverNav.FLAG_NAV, serverNav.FLAG_NAV_MAX], [FLAGSHIP_ROOMS.nav.jump, FLAGSHIP_JUMP_MAX]);
  for (const navs of [[], [1], [4, 2], [4, 4, 4, 4]]) for (const room of [0, 1, 2, 3, 4, 5]) {
    assert.equal(serverNav.navCut(navs, room), navCut(navs, room), `${JSON.stringify(navs)} sala ${room}`);
  }
});

test('Astrometría: con la nave insignia ya en la alianza, la sala acorta el salto', async () => {
  const ana = s.player('Ana');
  await s.allianceOf(ana);
  await ana.post('/flagship/order', { hull: 'lanza' });
  await launch(ana);
  await navRoom(ana, 2);
  assert.equal(jumpOf(await ana.post('/trip', { to: 'canopo' })), serverNav.jumpMs(4, 0.1));   // −10 %
});

test('Astrometría: se suma a los Navegantes, con el tope del 40 %, también por ruta conocida', async () => {
  const [ana, bea, cai, dan] = ['Ana', 'Bea', 'Cai', 'Dan'].map((n) => s.player(n));
  await ana.post('', { name: 'Los Rápidos', routes: ['umbral'] });
  const { alliance } = await ana.get();
  for (const p of [bea, cai, dan]) { await ana.post('/invite', { userId: p.id }); await p.post('/accept', { allianceId: alliance.id }); }
  await ana.post('/flagship/order', { hull: 'cuna' });
  await launch(ana);
  await navRoom(ana, 5);
  for (const p of [ana, bea, cai, dan]) await p.post('/ship', { ship: shipCard(4) });
  const { alliance: { trip } } = await ana.post('/trip', { to: 'umbral' });
  for (const p of [bea, cai]) await p.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  const r = await dan.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  // por ruta conocida, el 10 % de un día, y después −40 % (15 % de los Navegantes y 25 % de la sala)
  assert.equal(jumpOf(r), serverNav.jumpMs(0.1, 0.4));
  assert.equal(r.alliance.jump.known, true);
});

test('Astrometría: sin botar o con la nave de camino, la sala no recorta nada', async () => {
  const ana = s.player('Ana'), bea = s.player('Bea');
  await ana.post('', { name: 'Los Lejanos', system: 'zeta' });
  await ana.post('/flagship/order', { hull: 'cuna' });
  await launch(ana);                                     // de camino a Zeta: 3 días
  await navRoom(ana, 3);
  assert.equal(jumpOf(await ana.post('/trip', { to: 'madre' })), 3 * DAY);
  // la de Bea, en casa y sin botar
  await s.allianceOf(bea);
  await bea.post('/flagship/order', { hull: 'cuna' });
  assert.equal(jumpOf(await bea.post('/trip', { to: 'umbral' })), DAY);
});

test('Astrometría: con la nave ya llegada (aunque nadie haya mirado la foto), la sala cuenta', async () => {
  const ana = s.player('Ana');
  await ana.post('', { name: 'Los Lejanos', system: 'umbral' });
  await ana.post('/flagship/order', { hull: 'cuna' });
  await launch(ana);                                     // de camino al Umbral: 1 día
  await navRoom(ana, 1);
  later(DAY);
  assert.equal(jumpOf(await ana.post('/trip', { to: 'madre' })), serverNav.jumpMs(1, 0.05));
});
