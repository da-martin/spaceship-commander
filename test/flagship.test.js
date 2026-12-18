// La nave insignia en la partida (docs/plan-nave-insignia.md, fase 2): la copia que guarda la
// partida, cuándo cuentan sus efectos, aportar y devolver lo no aceptado, y la bitácora.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, FLAGSHIP_BUILD, FLAGSHIP_ROOMS } from '../public/js/config.js';
import { adoptFlag, flagBuilt, flagCost, flagFrom, flagLv, flagMissing, flagTotal, giveOpts, payGive, settleGive } from '../public/js/core/flagship.js';
import { freshState, normFlag, normShip, normStats } from '../public/js/store.js';
import { clock, clone, fresh, restore, seed } from './helpers.js';

const T = new Date('2026-12-14T10:00:00').getTime(), H = 36e5;
beforeEach(() => { clock('2026-12-14T10:00:00'); seed(); });
afterEach(restore);

const rooms = (o = {}) => ({ build: { lv: 0, pot: 0 }, hangar: { lv: 0, pot: 0 }, academy: { lv: 0, pot: 0 }, nav: { lv: 0, pot: 0 }, bridge: { lv: 0, pot: 0 }, ...o });
// Una foto de la alianza con su nave insignia (o sin ella).
const snap = (flagship) => ({ alliance: { id: 'a1', name: 'Los Valientes', flagship }, invites: [] });
const ship = (o = {}) => ({ hull: 'lanza', name: null, orderedAt: T - 9 * H, launchedAt: null, arrivesAt: null, bound: null, rooms: rooms(), ...o });
const out = (s) => s.ship.books.days['2026-12-14']?.out.flagship || 0;

test('partida nueva y de antes: sin copia; la copia se normaliza dentro de sus topes', () => {
  assert.equal(freshState().ship.flag, null);
  assert.equal(normShip({}).flag, null);
  assert.equal(normFlag('x'), null);
  assert.deepEqual(normFlag({ built: true, arrivesAt: T, lv: { hangar: 9, academy: -1, nav: 2.7, bridge: '3', dique: 2 } }),
    { built: true, arrivesAt: T, lv: { hangar: 5, academy: 0, nav: 2, bridge: 3 } });
  assert.deepEqual(normFlag({ built: 'sí', arrivesAt: 'mañana' }), { built: false, arrivesAt: null, lv: { hangar: 0, academy: 0, nav: 0, bridge: 0 } });
  // se guarda y se recupera igual
  const f = { built: true, arrivesAt: null, lv: { hangar: 2, academy: 1, nav: 0, bridge: 3 } };
  assert.deepEqual(normShip(clone({ flag: f })).flag, f);
  assert.equal(normStats(null).flagGiven, 0);
  assert.equal(BOOKS.out.flagship, 'Nave insignia');
});

test('precios: la obra cuesta 5 000 ¢ y cada paso se lee de la tabla', () => {
  assert.equal(FLAGSHIP_BUILD.reduce((a, b) => a + b.mc, 0), 5000);
  assert.deepEqual([flagCost('build', 0), flagCost('build', 3), flagCost('build', 4)], [800, 1200, null]);
  assert.deepEqual([flagCost('hangar', 4), flagCost('hangar', 5), flagCost('nav', 2), flagCost('dique', 0)], [5400, null, 7000, null]);
});

test('la copia se adopta de la foto y se borra sin alianza o sin nave', () => {
  const s = fresh();
  assert.equal(adoptFlag(null), false);                       // sin foto, nada cambia
  assert.equal(adoptFlag(snap(null)), false);                  // sin nave encargada
  assert.equal(s.ship.flag, null);
  assert.equal(adoptFlag(snap(ship())), true);                 // encargada, sin botar
  assert.deepEqual(s.ship.flag, { built: false, arrivesAt: null, lv: { hangar: 0, academy: 0, nav: 0, bridge: 0 } });
  assert.equal(adoptFlag(snap(ship())), false);                // la misma foto: sin cambios
  adoptFlag(snap(ship({ launchedAt: T, rooms: rooms({ build: { lv: 4, pot: 0 }, hangar: { lv: 2, pot: 300 } }) })));
  assert.deepEqual(s.ship.flag, { built: true, arrivesAt: null, lv: { hangar: 2, academy: 0, nav: 0, bridge: 0 } });
  // la foto de un servidor sin la nave (apagada o sin migrar) cuenta como sin nave
  assert.equal(adoptFlag({ alliance: { id: 'a1' }, invites: [] }), true);
  assert.equal(s.ship.flag, null);
  adoptFlag(snap(ship({ launchedAt: T })));
  assert.equal(adoptFlag({ alliance: null, invites: [] }), true);   // fuera de la alianza
  assert.equal(s.ship.flag, null);
});

test('sin botar no hay efectos; de camino, empiezan a la hora de llegada aunque no haya conexión', () => {
  const s = fresh();
  assert.deepEqual([flagBuilt(), flagLv('hangar')], [false, 0]);
  adoptFlag(snap(ship({ rooms: rooms({ build: { lv: 3, pot: 100 } }) })));
  assert.deepEqual([flagBuilt(), flagLv('hangar')], [false, 0]);
  adoptFlag(snap(ship({ launchedAt: T, arrivesAt: T + 4 * 24 * H, bound: 'canopo', rooms: rooms({ build: { lv: 4, pot: 0 }, hangar: { lv: 3, pot: 0 } }) })));
  assert.equal(s.ship.flag.arrivesAt, T + 4 * 24 * H);
  assert.deepEqual([flagBuilt(), flagLv('hangar')], [false, 0]);
  assert.deepEqual([flagBuilt(T + 4 * 24 * H - 1), flagLv('hangar', T + 4 * 24 * H)], [false, 3]);
  // la partida sigue sin conexión: llegada la hora, la sala cuenta
  clock('2026-12-18T10:00:00');
  assert.deepEqual([flagBuilt(), flagLv('hangar'), flagLv('academy')], [true, 3, 0]);
});

test('lo que lleva invertido: la obra al botarla y los niveles de las salas', () => {
  const s = fresh();
  assert.equal(flagTotal(), 0);
  s.ship.flag = { built: false, arrivesAt: null, lv: { hangar: 0, academy: 0, nav: 0, bridge: 0 } };
  assert.equal(flagTotal(), 0);
  s.ship.flag = { built: true, arrivesAt: null, lv: { hangar: 2, academy: 0, nav: 1, bridge: 3 } };
  assert.equal(flagTotal(), 5000 + 2800 + 1500 + 4200);
  const all = { hangar: 5, academy: 3, nav: 5, bridge: 3 };
  s.ship.flag = { built: true, arrivesAt: null, lv: all };
  assert.equal(flagTotal(), 5000 + 67400);
});

test('aportar: las opciones no pasan de lo que falta y se apagan si no llega el dinero', () => {
  fresh({ wallet: { mc: 300 } });
  const f = ship({ rooms: rooms({ build: { lv: 1, pot: 1250 } }) });   // el casco: faltan 350
  assert.equal(flagMissing(f, 'build'), 350);
  assert.deepEqual(giveOpts(350), [{ mc: 50, ok: true }, { mc: 200, ok: true }, { mc: 350, all: true, ok: false }]);
  assert.deepEqual(giveOpts(1300), [{ mc: 50, ok: true }, { mc: 200, ok: true }, { mc: 500, ok: false }, { mc: 1300, all: true, ok: false }]);
  assert.deepEqual(giveOpts(500), [{ mc: 50, ok: true }, { mc: 200, ok: true }, { mc: 500, all: true, ok: false }]);   // sin repetir
  assert.deepEqual(giveOpts(0), []);
  assert.equal(flagMissing(ship({ rooms: rooms({ bridge: { lv: 3, pot: 0 } }) }), 'bridge'), null);   // al máximo
  assert.equal(flagMissing(null, 'build'), null);
});

test('aportar: se paga antes de enviar y lo que el servidor no acepta se devuelve', () => {
  const s = fresh({ wallet: { mc: 1000 } });
  assert.equal(payGive(500), 500);
  assert.deepEqual([s.wallet.mc, out(s)], [500, 500]);
  assert.equal(settleGive(500, 350), 350);   // solo faltaban 350
  assert.deepEqual([s.wallet.mc, out(s), s.cmd.stats.flagGiven], [650, 350, 350]);
  assert.equal(payGive(200), 200);
  assert.equal(settleGive(200, 0), 0);       // falló: se devuelve todo
  assert.deepEqual([s.wallet.mc, out(s), s.cmd.stats.flagGiven], [650, 350, 350]);
  assert.equal(payGive(200), 200);
  assert.equal(settleGive(200, 999), 200);   // nunca más de lo pagado
  assert.deepEqual([s.wallet.mc, out(s), s.cmd.stats.flagGiven], [450, 550, 550]);
  assert.equal(payGive(500), null);          // no llega
  assert.equal(payGive(0), null);
  assert.equal(payGive(1.5), null);
  assert.equal(s.wallet.mc, 450);
});

test('bitácora: la botadura y la primera vez de cada sala, como informe; los demás niveles, entrada normal', () => {
  const s = fresh();
  const logs = () => s.ship.log.filter((e) => e.kind === 'flagship').map((e) => [e.big, e.title, ...e.lines]);
  // al entrar en una alianza con la nave ya construida, nada de lo de antes
  adoptFlag(snap(ship({ launchedAt: T, rooms: rooms({ build: { lv: 4, pot: 0 }, hangar: { lv: 2, pot: 0 } }) })));
  assert.deepEqual(logs(), []);
  adoptFlag({ alliance: null, invites: [] });
  // una alianza que la encarga y la bota de camino a Canopo
  adoptFlag(snap(ship()));
  adoptFlag(snap(ship({ rooms: rooms({ build: { lv: 3, pot: 0 } }) })));
  assert.deepEqual(logs(), []);
  adoptFlag(snap(ship({ launchedAt: T, arrivesAt: T + 96 * H, bound: 'canopo', rooms: rooms({ build: { lv: 4, pot: 0 } }) })));
  adoptFlag(snap(ship({ launchedAt: T, arrivesAt: T + 96 * H, bound: 'canopo', rooms: rooms({ build: { lv: 4, pot: 0 }, hangar: { lv: 1, pot: 0 } }) })));
  adoptFlag(snap(ship({ launchedAt: T, bound: 'canopo', rooms: rooms({ build: { lv: 4, pot: 0 }, hangar: { lv: 2, pot: 0 } }) })));
  assert.deepEqual(logs(), [
    [true, 'La nave insignia ha salido del astillero', 'Sale del astillero del Sistema Madre rumbo a Canopo, donde está la alianza.', 'Ya se pueden construir sus salas.'],
    [true, 'La nave insignia estrena el Hangar', 'Hangar, nivel 1.'],
    [false, 'La nave insignia estrena el Hangar, nivel 2'],
  ]);
  // botada con la alianza en el Sistema Madre: ya está con ella
  s.ship.log = [];
  s.ship.flag = flagFrom(ship());
  adoptFlag(snap(ship({ launchedAt: T, bound: 'madre', rooms: rooms({ build: { lv: 4, pot: 0 } }) })));
  assert.deepEqual(logs()[0].slice(2), ['Sale del astillero del Sistema Madre y ya está con la alianza.', 'Ya se pueden construir sus salas.']);
  // botada en el umbral y la alianza ya salta al Sistema Madre (la foto llega después del salto):
  // no sale «rumbo al Sistema Madre», espera allí a la alianza
  s.ship.log = [];
  s.ship.flag = flagFrom(ship());
  adoptFlag(snap(ship({ launchedAt: T, arrivesAt: T + 30 * H, bound: 'madre', rooms: rooms({ build: { lv: 4, pot: 0 } }) })));
  assert.deepEqual(logs()[0].slice(2), ['Sale del astillero y espera en el Sistema Madre a que llegue la alianza.', 'Ya se pueden construir sus salas.']);
});

test('los precios de las salas: el Hangar y la Astrometría con cinco niveles, las demás con tres', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(FLAGSHIP_ROOMS).map(([k, r]) => [k, r.mc.length])), { hangar: 5, academy: 3, nav: 5, bridge: 3 });
  assert.equal(Object.values(FLAGSHIP_ROOMS).reduce((t, r) => t + r.mc.reduce((a, b) => a + b, 0), 0), 67400);
});

/* ---------- los efectos (fase 3) ---------- */
import { REFIT_BACK_MAX, REFIT_H } from '../public/js/config.js';
import { academyXp, hangarAway, hangarHours, navFlagLv } from '../public/js/core/flagship.js';
import { hullQuote, refitBlock } from '../public/js/core/hulls.js';
import { finishContract } from '../public/js/core/missions.js';
import { backHours } from '../public/js/core/refit.js';
import { finishIfDone } from '../public/js/core/ship.js';
import { navCut } from '../public/js/core/travel.js';
import { RANKS } from '../public/js/config.js';

// Una partida con la copia de la nave insignia: botada y con la alianza, salvo que se diga.
const withFlag = (lv = {}, o = {}) => {
  const s = fresh({ wallet: { mc: 5000, ale: 8, ecos: 6 } });
  s.cmd.xp = RANKS.find((r) => r[0] === 'Capitán de fragata')[1];   // el Halcón, desbloqueado
  s.ship.flag = { built: true, arrivesAt: null, lv: { hangar: 0, academy: 0, nav: 0, bridge: 0, ...lv }, ...o };
  return s;
};

test('Hangar: con el nivel 1, los cascos se cambian fuera del Sistema Madre, también en Aquerón', () => {
  const s = withFlag();
  for (const sys of ['canopo', 'aqueron']) {
    s.ship.system = sys;
    assert.equal(refitBlock('halcon'), 'away', `${sys} sin Hangar`);
    s.ship.flag.lv.hangar = 1;
    assert.deepEqual([hangarAway(), refitBlock('halcon')], [true, null], `${sys} con Hangar`);
    s.ship.flag.lv.hangar = 0;
  }
  // en casa no hace falta, y sigue haciendo falta no estar en misión
  s.ship.system = 'madre';
  assert.deepEqual([hangarAway(), refitBlock('halcon')], [false, null]);
  s.ship.system = 'zeta'; s.ship.flag.lv.hangar = 3;
  s.ship.contract = { id: 'c', kind: 'open', quota: 20, progress: 0 };
  assert.equal(refitBlock('halcon'), 'busy');
});

test('Hangar: sin botar, de camino o sin alianza no cuenta', () => {
  const s = withFlag({ hangar: 5 }, { built: false });
  s.ship.system = 'canopo';
  assert.equal(refitBlock('halcon'), 'away');
  assert.equal(hullQuote('halcon').hours, REFIT_H.first);
  s.ship.flag = { built: true, arrivesAt: Date.now() + H, lv: { hangar: 5, academy: 3, nav: 3, bridge: 0 } };
  assert.deepEqual([refitBlock('halcon'), hullQuote('halcon').hours, academyXp(), navFlagLv()], ['away', REFIT_H.first, 0, 0]);
  s.ship.flag = null;
  assert.deepEqual([refitBlock('halcon'), hullQuote('halcon').hours, academyXp(), navFlagLv()], ['away', REFIT_H.first, 0, 0]);
});

test('Hangar: las horas de la tabla con los cinco niveles', () => {
  const s = withFlag();
  const rows = [];
  for (let lv = 0; lv <= 5; lv++) {
    s.ship.flag.lv.hangar = lv;
    s.ship.hulls = { faro: { worn: true } };
    const first = hullQuote('halcon').hours;
    s.ship.hulls.halcon = { worn: true };
    rows.push([first, hullQuote('halcon').hours, hangarHours(REFIT_BACK_MAX), hangarHours(1)]);
  }
  assert.deepEqual(rows, [[12, 4, 4, 1], [10.8, 3.6, 3.6, 0.9], [9.6, 3.2, 3.2, 0.8], [8.4, 2.8, 2.8, 0.7], [7.2, 2.4, 2.4, 0.6], [6, 2, 2, 0.5]]);
});

test('Hangar: la vuelta al cancelar, mitad de lo trabajado con máximo y mínimo', () => {
  const s = withFlag({ hangar: 4 });
  const now = Date.now();
  const c = { acceptedAt: now - 8 * H };   // llevaba 8 h → la mitad, 4 h; con Hangar 4 (40 %), 2 h 24 min
  assert.equal(backHours(c), 2.4);
  assert.equal(backHours({ acceptedAt: now }), 0.25);   // el mínimo sigue en 15 min
  assert.equal(backHours({ acceptedAt: now - 0.2 * H }), 0.25);
  s.ship.flag.lv.hangar = 5;
  assert.equal(backHours(c), 2);   // máximo con Hangar 5: 2 h
  assert.equal(backHours({ acceptedAt: now }), 0.25);
  s.ship.flag.lv.hangar = 1;
  assert.equal(backHours(c), 3.6);   // 3 h 36 min
  s.ship.flag.lv.hangar = 0;
  assert.equal(backHours(c), 4);
  assert.equal(backHours({ acceptedAt: now - 3.5 * H }), 1.75);   // 3 h 30 min → 1 h 45 min
});

test('Hangar: fuera del Sistema Madre se paga el precio de casa; el Taller sí cuenta', () => {
  const s = withFlag({ hangar: 1 });
  const home = hullQuote('halcon').mc;
  for (const sys of ['umbral', 'zeta', 'canopo', 'aqueron']) {
    s.ship.system = sys;
    assert.equal(hullQuote('halcon').mc, home, sys);
  }
  s.ship.system = 'madre';
  s.ship.modules.craft = { lv: 5, cond: 100 };
  const cheap = hullQuote('halcon').mc;
  assert.ok(cheap < home);
  s.ship.system = 'umbral';   // su astillero cuesta ×1,5, pero el hangar es de la alianza
  assert.equal(hullQuote('halcon').mc, cheap);
});

const crewOf = () => [
  { id: 'a', name: 'Ana', role: 'pilot', lv: 1, xp: 0, wage: 45, until: '2026-12-20', cancel: false, idle: false, owed: false },
  { id: 'b', name: 'Leo', role: 'medic', lv: 1, xp: 0, wage: 45, until: '2026-12-20', cancel: false, idle: true, owed: false },   // sin trabajar
];
const job = (o = {}) => ({ id: 'c1', kind: 'open', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 4, progress: 4,
  reward: { mc: 100, mats: {} }, acceptedOn: '2026-12-14', acceptedAt: Date.now(), ...o });

test('Academia: XP a cada tripulante con contrato al completar una misión, y lo dice el informe', () => {
  const s = withFlag({ academy: 2 });
  s.ship.crew = crewOf();
  s.ship.contract = job();
  const ana = (t) => t.ship.crew.find((m) => m.id === 'a').xp;
  const base = (() => { const t = withFlag(); t.ship.crew = crewOf(); t.ship.contract = job(); finishIfDone(); return ana(t); })();
  // la misma misión, ahora con la Academia a 2
  const s2 = withFlag({ academy: 2 });
  s2.ship.crew = crewOf(); s2.ship.contract = job();
  assert.equal(finishIfDone(), true);
  assert.equal(ana(s2), base + 2);
  assert.ok(s2.ship.log.at(-1).lines.includes('Academia de la nave insignia: +2 XP a cada tripulante con contrato.'));
  assert.deepEqual([1, 2, 3].map((lv) => { s.ship.flag.lv.academy = lv; return academyXp(); }), [1, 2, 3]);
});

test('Academia: nada al cobrar una parte, en un capítulo, sin tripulación trabajando o sin botar', () => {
  const xpAfter = (frac, c, flag = {}) => {
    const s = withFlag({ academy: 3 }, flag);
    s.ship.crew = crewOf(); s.ship.contract = c;
    const p = finishContract(frac);
    return [s.ship.crew[0].xp, p.academy];
  };
  const [plain] = xpAfter(1, job(), { built: false });
  assert.deepEqual(xpAfter(1, job()), [plain + 3, 3]);
  assert.deepEqual(xpAfter(0.5, job()), [plain, undefined]);               // expirada o cancelada con la parte hecha
  assert.deepEqual(xpAfter(1, job({ story: true })), [plain, undefined]);  // capítulo de historia
  assert.deepEqual(xpAfter(1, job({ story: true, group: 't1' })), [plain, undefined]);
  const s = withFlag({ academy: 3 });
  s.ship.crew = [{ ...crewOf()[1] }]; s.ship.contract = job();
  assert.equal(finishContract(1).academy, undefined);                      // nadie trabajando: no se cuenta
});

test('Astrometría: −5/−10/−15/−20/−25 %, sumada a los Navegantes y con el tope del 40 %', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((r) => navCut([], r)), [0, 0.05, 0.1, 0.15, 0.2, 0.25]);
  assert.equal(navCut([4, 2], 2), 0.08 + 0.1);
  assert.equal(navCut([4, 4, 4, 4], 0), 0.15);   // los Navegantes solos, con su tope de siempre
  assert.equal(navCut([4, 4, 4, 4], 3), 0.3);
  assert.equal(navCut([4, 4, 4, 4], 4), 0.35);
  assert.equal(navCut([4, 4, 4, 4], 5), 0.4);
  const s = withFlag({ nav: 2 });
  assert.equal(navFlagLv(), 2);
  s.ship.flag.arrivesAt = Date.now() + H;
  assert.equal(navFlagLv(), 0);
});
