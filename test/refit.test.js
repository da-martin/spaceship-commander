// El muelle orbital, fase 2 de los cascos (docs/plan-naves.md): cambiar de casco y cancelar.
// Todo esto está oculto: con HULLS_ON a false nadie puede empezar un cambio desde la app.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { RANKS } from '../public/js/config.js';
import { hasAbilities } from '../public/js/core/abilities.js';
import { crewPayroll, missionCrewXp } from '../public/js/core/crew.js';
import { hullQuote } from '../public/js/core/hulls.js';
import { checkContractEnd, docked, inPort, portOpen, tickBoard } from '../public/js/core/missions.js';
import { backHours, cancelRefit, dockTxt, finishRefit, hullPrep, refitting, spanTxt, startRefit, tellRefit } from '../public/js/core/refit.js';
import { addEffort } from '../public/js/core/ship.js';
import { followJump, startJump } from '../public/js/core/travel.js';
import { VOICE } from '../public/js/core/voice.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const H = 36e5;
const T0 = new Date('2026-11-14T10:00:00').getTime();
const at = (h) => clock(new Date(T0 + h * H).toISOString());
const fragata = RANKS.find((r) => r[0] === 'Capitán de fragata')[1];
// Partida con la Antena (para que haya tablón), el rango del Halcón, ¢ y materiales de sobra.
const ready = (mc = 2000) => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 } }, wallet: { mc, ale: 100, ecos: 100, nexos: 100, bio: 100 } });
  s.cmd.xp = fragata;
  return s;
};
const refitLog = (s) => s.ship.log.filter((e) => e.kind === 'refit');

test('empezar: se paga, se anota en el astillero y el casco nuevo queda comprado', () => {
  const s = ready();
  const c = startRefit('halcon');
  assert.equal(c.kind, 'refit');
  assert.equal(c.from, 'faro');
  assert.equal(c.to, 'halcon');
  assert.equal(c.hours, 12);
  assert.equal(c.first, true);
  assert.equal(c.endsAt - c.acceptedAt, 12 * H);
  assert.equal(s.wallet.mc, 1000);
  assert.equal(s.wallet.ale, 92);
  assert.equal(s.wallet.ecos, 94);
  assert.equal(s.ship.books.days['2026-11-14'].out.yard, 1000);
  assert.deepEqual(s.ship.hulls.halcon, { worn: false });
  assert.equal(s.ship.hull, 'faro');   // sigue con el de antes hasta terminar
  assert.ok(refitting());
  assert.equal(docked(), false);
  const [e] = refitLog(s);
  assert.equal(e.big, true);
  assert.equal(e.title, 'Muelle orbital: Faro → Halcón');
  assert.match(e.story, /placas del Faro/);
  assert.match(e.lines[0], /Pagas 1.000 ¢\. El cambio estará listo en 12 h\./);
});

test('fuera del Sistema Madre la nave está en el hangar de la nave insignia, no en el muelle orbital', () => {
  const s = ready();
  startRefit('halcon');
  s.ship.log.length = 0;
  s.ship.system = 'betelgeuse';
  s.ship.contract.told = 0;
  tellRefit();
  const [e] = refitLog(s);
  assert.equal(e.title, 'Hangar de la insignia: Faro → Halcón');
  assert.doesNotMatch([e.story, ...e.lines].join(' '), /muelle orbital|anillo/);
  assert.match(e.story, /hangar de la nave insignia/);
  assert.equal(dockTxt(), 'el hangar de la nave insignia');
  assert.equal(dockTxt('madre'), 'el muelle orbital');
});

test('no se empieza si algo lo impide, y entonces no se cobra nada', () => {
  const s = ready();
  assert.equal(startRefit('halo'), null);                    // bloqueado
  assert.equal(startRefit('halcon', new Date(), { voting: true }), null);
  s.wallet.mc = 100;
  assert.equal(startRefit('halcon'), null);
  assert.equal(s.wallet.mc, 100);
  assert.equal(s.ship.contract, null);
  assert.deepEqual(Object.keys(s.ship.hulls), ['faro']);
  assert.equal(s.ship.books.days['2026-11-14'], undefined);
});

test('un informe al empezar y, a las 12 h, la nave sale con el casco nuevo', () => {
  const s = ready();
  startRefit('halcon');
  at(6);
  assert.equal(checkContractEnd(), false);
  assert.equal(refitLog(s).length, 1);
  at(8);
  assert.equal(checkContractEnd(), false);
  assert.equal(refitLog(s).length, 1);   // sin fragmentos intermedios
  at(12);
  assert.equal(checkContractEnd(), true);
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.hull, 'halcon');
  assert.deepEqual(s.ship.hulls.halcon, { worn: true });
  const last = refitLog(s).at(-1);
  assert.equal(last.title, 'Casco nuevo: Halcón');
  assert.equal(last.tone, 'win');
  assert.ok(VOICE.halcon.aboard.some((t) => last.story.endsWith(t)), last.story);   // el carácter del casco nuevo
  assert.deepEqual(refitLog(s).map((e) => e.title), ['Muelle orbital: Faro → Halcón', 'Casco nuevo: Halcón']);
  assert.ok(docked());
});

test('con la app cerrada, al volver termina sin mensajes de más', () => {
  const s = ready();
  startRefit('halcon');
  at(24 * 5);
  assert.equal(checkContractEnd(), true);
  assert.deepEqual(refitLog(s).map((e) => e.title), ['Muelle orbital: Faro → Halcón', 'Casco nuevo: Halcón']);
  assert.equal(s.ship.hull, 'halcon');
});

test('volver a un casco ya llevado: 150 ¢ y 4 h', () => {
  const s = ready();
  s.ship.hull = 'halcon';
  s.ship.hulls.halcon = { worn: true };
  const c = startRefit('faro');
  assert.equal(c.hours, 4);
  assert.equal(c.first, false);
  assert.equal(s.wallet.mc, 1850);
  assert.match(refitLog(s)[0].lines[0], /listo en 4 h/);
  at(4);
  assert.equal(checkContractEnd(), true);
  assert.equal(refitLog(s).length, 2);
  assert.equal(refitLog(s)[1].title, 'De nuevo con el Faro');
  assert.equal(s.ship.hull, 'faro');
});

test('el Taller abarata el cambio y se cobra lo abaratado', () => {
  const s = fresh({ modules: { craft: { lv: 2, cond: 100 } }, wallet: { mc: 2000, ecos: 8, nexos: 6 } });
  s.cmd.xp = fragata;
  const c = startRefit('sombra');
  assert.equal(c.paid, 840);
  assert.equal(s.wallet.mc, 1160);
  assert.equal(s.ship.books.days['2026-11-14'].out.yard, 840);
});

test('la vuelta tarda la mitad de lo trabajado, de 15 min a 4 h', () => {
  const c = { acceptedAt: T0 };
  const after = (min) => backHours(c, T0 + min * 6e4);
  const mins = (min) => Math.round(after(min) * 60);
  assert.equal(mins(0), 15);        // mínimo: 15 min
  assert.equal(mins(10), 15);
  assert.equal(mins(20), 15);
  assert.equal(mins(60), 30);       // 1 h → 30 min
  assert.equal(mins(61), 31);       // al minuto: 61 / 2 = 30,5 → 31
  assert.equal(mins(160), 80);      // 2 h 40 min → 1 h 20 min
  assert.equal(mins(180), 90);      // 3 h → 1 h 30 min
  assert.equal(mins(181), 91);
  assert.equal(mins(210), 105);     // 3 h 30 min → 1 h 45 min
  assert.equal(after(20 * 60), 4);  // máximo: 4 h
  assert.equal(spanTxt(160 * 6e4), '2 h 40 min');
  assert.equal(spanTxt(20 * 6e4), '20 min');
  assert.equal(spanTxt(3 * H), '3 h');
  assert.equal(spanTxt(80 * 6e4), '1 h 20 min');
});

test('cancelar: la nave vuelve a su casco, no se devuelve nada y el nuevo queda pagado', () => {
  const s = ready();
  startRefit('halcon');
  at(2 + 40 / 60);
  const back = cancelRefit();
  assert.equal(Math.round(back * 60), 80);   // 2 h 40 min → 1 h 20 min
  const c = s.ship.contract;
  assert.equal(c.back, true);
  assert.equal(c.backH, back);
  assert.equal(c.endsAt, Date.now() + back * H);
  assert.equal(cancelRefit(), null);   // ya se está volviendo
  const cancel = refitLog(s).at(-1);
  assert.equal(cancel.title, 'Cambio cancelado: vuelta al Faro');
  assert.match(cancel.lines[0], /Llevabas 2 h 40 min\. Tardaremos 1 h 20 min en volver a montar el Faro\./);
  assert.equal(s.wallet.mc, 1000);
  assert.ok(refitting());
  // la vuelta no cuenta nada aunque pase de las 12 h desde el principio
  at(2 + 40 / 60 + 1.3);
  assert.equal(checkContractEnd(), false);
  at(2 + 40 / 60 + back);
  assert.equal(checkContractEnd(), true);
  assert.equal(s.ship.hull, 'faro');
  assert.deepEqual(s.ship.hulls.halcon, { worn: false });
  assert.equal(refitLog(s).at(-1).title, 'Vuelta al Faro terminada');
  assert.match(refitLog(s).at(-1).lines[0], /montar el Halcón costará 150 ¢ y 12 h/);
  // sin estrenar: 150 ¢, pero sigue tardando 12 h (el primer montaje)
  assert.deepEqual(hullQuote('halcon'), { mc: 150, mats: {}, hours: 12, first: true });
});

test('el remontaje de un casco ya pagado no vuelve a pedir materiales', () => {
  const s = ready();
  s.wallet.ale = 8; s.wallet.ecos = 6;
  startRefit('halcon');
  assert.equal(s.wallet.ale, 0); assert.equal(s.wallet.ecos, 0);
  cancelRefit();
  at(1);
  assert.equal(finishRefit(), true);
  assert.equal(s.ship.hull, 'faro');
  s.wallet.mc = 150;
  const c = startRefit('halcon');
  assert.ok(c);
  assert.equal(c.paid, 150);
  assert.equal(s.wallet.mc, 0);
  assert.equal(s.wallet.ale, 0); assert.equal(s.wallet.ecos, 0);
});

test('cancelar tarde nunca pasa de 4 horas', () => {
  const s = ready();
  startRefit('halcon');
  at(10);
  assert.equal(cancelRefit(), 4);
  at(13.9);
  assert.equal(finishRefit(), false);
  at(14);
  assert.equal(finishRefit(), true);
  assert.equal(s.ship.hull, 'faro');
  // cancelar no añade fragmentos: solo el informe del principio y el aviso de cancelación
  assert.equal(refitLog(s).filter((e) => /parte/.test(e.title)).length, 0);
});

test('en el muelle no se avanza misión, el tablón espera y no se salta', () => {
  const s = ready();
  tickBoard();
  assert.ok(s.ship.board.sigAt);
  startRefit('halcon');
  const c = s.ship.contract;
  assert.equal(addEffort(2), null);
  assert.equal(c.progress, 0);
  assert.equal(s.ship.activity['2026-11-14'], 2);   // el esfuerzo del día sí cuenta
  tickBoard();
  assert.equal(s.ship.board.sigAt, null);
  assert.equal(hasAbilities(c), false);
  assert.deepEqual(missionCrewXp(c), []);
  assert.equal(startJump('zeta'), null);
  // el salto de la alianza espera a que la nave salga del muelle
  const j = { id: 'j1', to: 'zeta', departedAt: Date.now(), arrivesAt: Date.now() + 72 * H };
  assert.equal(followJump(j, 0), null);
  assert.equal(s.ship.trip, null);
  assert.equal(s.ship.contract, c);
});

test('artículos de los cascos', () => {
  assert.equal(hullPrep('faro', 'a'), 'al Faro');
  assert.equal(hullPrep('sombra', 'a'), 'a la Sombra');
  assert.equal(hullPrep('arca', 'de'), 'del Arca');
});

test('la partida guarda el cambio en curso y descarta uno que no cuadra', () => {
  const s = ready();
  startRefit('halcon');
  const saved = JSON.parse(JSON.stringify(s.ship));
  const back = normShip(saved);
  assert.equal(back.contract.kind, 'refit');
  assert.equal(back.contract.to, 'halcon');
  assert.equal(back.contract.paid, 1000);
  assert.equal(back.contract.hours, 12);
  assert.deepEqual(back.hulls.halcon, { worn: false });
  // sin el casco nuevo en la flota (ya se pagó): se añade
  delete saved.hulls.halcon;
  assert.deepEqual(normShip(saved).hulls.halcon, { worn: false });
  // de un casco que no es el tuyo, o hacia uno que no existe: fuera
  assert.equal(normShip({ ...saved, hull: 'sombra', hulls: { sombra: { worn: true } } }).contract, null);
  assert.equal(normShip({ ...saved, contract: { ...saved.contract, to: 'nave' } }).contract, null);
  // una vuelta a medias se conserva
  cancelRefit();
  const b2 = normShip(JSON.parse(JSON.stringify(s.ship))).contract;
  assert.equal(b2.back, true);
  assert.equal(b2.backH, 0.25);
  // horas fraccionarias al minuto: sobreviven; la basura cae a los valores por defecto
  const frac = normShip({ ...saved, contract: { ...saved.contract, hours: 10.8, back: true, backH: 3.6 } }).contract;
  assert.deepEqual([frac.hours, frac.backH], [10.8, 3.6]);
  const junk = normShip({ ...saved, contract: { ...saved.contract, hours: 'x', back: true, backH: 'x' } }).contract;
  assert.deepEqual([junk.hours, junk.backH], [48, 1]);
  const clamp = normShip({ ...saved, contract: { ...saved.contract, hours: 999, back: true, backH: 99 } }).contract;
  assert.deepEqual([clamp.hours, clamp.backH], [72, 4]);
});

// Starport (docs/plan-starport.md): con la nave en el muelle orbital el mercado y la
// tripulación siguen abiertos; el astillero y el tablón, no.
test('cambiando de casco el puerto sigue abierto para el mercado y la tripulación, no para el astillero', () => {
  ready();
  assert.equal(portOpen(), true);
  startRefit('halcon');
  assert.equal(docked(), false);
  assert.equal(inPort(), false);     // astillero y tablón cerrados
  assert.equal(portOpen(), true);    // mercado y tripulación abiertos
  cancelRefit();
  assert.equal(portOpen(), true);    // también en la vuelta al casco de antes
});

test('en misión, en un salto o sin puerto, el puerto está cerrado', () => {
  const s = ready();
  s.ship.contract = { kind: 'run', acceptedAt: Date.now(), endsAt: Date.now() + 24 * H };
  assert.equal(portOpen(), false);
  s.ship.contract = { kind: 'jump', to: 'zeta', acceptedAt: Date.now(), endsAt: Date.now() + 24 * H };
  assert.equal(portOpen(), false);
  s.ship.contract = null;
  s.ship.system = 'aqueron';
  assert.equal(portOpen(), false);
});

test('cambiando de casco, quien acaba un contrato cancelado se marcha como en puerto', () => {
  const s = ready();
  startRefit('halcon');
  s.ship.crew = [{ id: 'm1', name: 'Lina Okafor', role: 'pilot', lv: 1, xp: 0, wage: 45, until: '2026-11-13', cancel: true, idle: false }];
  crewPayroll('2026-11-14');
  assert.equal(s.ship.crew.length, 0);
});
