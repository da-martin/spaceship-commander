// Eventos de los puntos de ruta (docs/plan-misiones-rutas.md, fase D2).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { EVENT_P_MAX, MATS, MODS, ROLES } from '../public/js/config.js';
import { contractFrom } from '../public/js/core/missions.js';
import { answerOf, chanceOf, dismissAnswer, eventOpts, pendingEvent, pickLeg, resolveEvent } from '../public/js/core/route.js';
import { pendingSignal } from '../public/js/core/beats.js';
import { addEffort, finishIfDone } from '../public/js/core/ship.js';
import { EVENT_FX, ROUTE_EVENTS } from '../public/js/route-events.js';
import { normShip } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

// misión media de 30 puntos aceptada hoy: tres tramos de 10
const accept = (over = {}) => contractFrom({ id: 'm1', kind: 'open', mid: 'esc-magnate', topic: 'Escolta', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 30,
  reward: { mc: 360, mats: {} }, urgent: false, postedOn: '2026-11-14', ...over });
const go = (n) => addEffort(n, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
const member = (role, over = {}) => ({ id: role + (over.lv || 1), name: 'Ana ' + role, role, lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });
const rnd = (v) => Math.random.mock.mockImplementation(() => v);   // azar fijo
// Misión en el tramo 2 con el evento `id` pendiente
const pendingEventTitle = (id) => ROUTE_EVENTS.find((e) => e.id === id).title;
function withEvent(id, over = {}) {
  const s = fresh(over.fresh);
  s.ship.contract = accept(over.c);
  rnd(0.99); go(10); rnd(0.5);
  s.ship.contract.route.event = { id, at: 1 };
  return s;
}

test('al cruzar un punto de ruta, a veces llega un evento; casi siempre, no', () => {
  let s = fresh();
  s.ship.contract = accept();
  rnd(0.99); go(10);
  assert.equal(pendingEvent(), null);
  s = fresh();
  s.ship.contract = accept();
  rnd(0); go(10);
  const r = s.ship.contract.route;
  assert.deepEqual(r.event, { id: ROUTE_EVENTS[0].id, at: 1 });
  assert.deepEqual(r.seen, [ROUTE_EVENTS[0].id]);
  assert.ok(s.ship.log.some((e) => e.title === `Señal en el punto de ruta: ${ROUTE_EVENTS[0].title}`));
});

test('la alerta «Señal» del botón Spaceship: encendida con un evento de ruta por contestar, apagada al contestarlo o perderlo', () => {
  withEvent('beacon');
  assert.equal(pendingSignal().id, 'beacon');
  assert.ok(resolveEvent(eventOpts().findIndex((o) => o.ok)));
  assert.equal(pendingSignal(), null);
  withEvent('beacon');
  go(10);   // el tramo termina sin respuesta: la señal se pierde
  assert.equal(pendingSignal(), null);
});

test('un avance que cruza dos puntos de ruta sortea solo en el último', () => {
  const s = fresh();
  s.ship.contract = accept({ size: 'long', quota: 60 });   // seis tramos de 10
  rnd(0); go(25);
  const r = s.ship.contract.route;
  assert.deepEqual(r.event, { id: ROUTE_EVENTS[0].id, at: 2 });
  assert.equal(r.seen.length, 1);
});

test('no se repite un evento en la misión, y la Emboscada solo sale con amenaza', () => {
  let s = fresh();
  s.ship.contract = accept();
  s.ship.contract.route.seen = ROUTE_EVENTS.map((e) => e.id).filter((id) => id !== 'ambush');
  rnd(0); go(10);
  assert.equal(pendingEvent(), null);   // sin amenaza, no queda ninguno
  s = fresh();
  s.ship.contract = accept({ threat: 'pirates' });
  s.ship.contract.route.seen = ROUTE_EVENTS.map((e) => e.id).filter((id) => id !== 'ambush');
  rnd(0); go(10);
  assert.equal(pendingEvent().id, 'ambush');
});

test('las opciones con rol solo están disponibles con alguien de ese rol trabajando', () => {
  const s = withEvent('anomaly');
  s.ship.crew = [member('navigator', { owed: true })];
  let o = eventOpts();
  assert.deepEqual(o.map((x) => x.ok), [false, true, true]);
  assert.match(o[0].why, /Navegación/);
  assert.equal(resolveEvent(0), null);
  assert.ok(pendingEvent());
  s.ship.crew[0].owed = false;
  o = eventOpts();
  assert.equal(o[0].ok, true);
  const res = resolveEvent(0);
  assert.ok(res);
  const c = s.ship.contract;
  // el atajo no encoge el tramo: suma sus 3 puntos al avance
  assert.deepEqual([c.route.legs[1].len, c.quota, c.progress, c.route.event], [10, 30, 13, null]);
  const e = s.ship.log.find((x) => x.title === 'Anomalía gravitatoria: Usarla de atajo (Ana navigator)');
  assert.ok(e.lines.includes('+3 puntos de avance.'));
});

test('al contestar, el resultado se queda en la tarjeta hasta cerrarlo o hasta el siguiente evento', () => {
  const s = withEvent('plasma');
  const c = s.ship.contract;
  rnd(0.6); resolveEvent(1);   // sale mal
  const a = answerOf(c, 'event');
  assert.equal(a.title, pendingEventTitle('plasma'));
  assert.equal(a.good, false);
  assert.deepEqual(a.fx, ['El tramo se alarga 1 punto: más por hacer.']);
  assert.ok(a.txt);
  assert.deepEqual(normShip(JSON.parse(JSON.stringify(s.ship))).contract.answer, a);
  rnd(0); go(11);   // cruza el siguiente punto de ruta y llega otro
  assert.ok(pendingEvent());
  assert.equal(c.answer, undefined);
  resolveEvent(eventOpts().findIndex((o) => o.ok));
  assert.ok(answerOf(c, 'event'));
  dismissAnswer();
  assert.equal(c.answer, undefined);
});

test('la suerte sube con el nivel del rol y no pasa del máximo', () => {
  const s = withEvent('anomaly');
  assert.equal(eventOpts()[2].p, 0.5);
  s.ship.crew = [member('pilot', { lv: 3 })];
  assert.equal(Math.round(eventOpts()[2].p * 100), 80);
  s.ship.crew = [member('pilot', { lv: 4 })];
  assert.equal(chanceOf({ p: 0.9, role: 'pilot' }), EVENT_P_MAX);
  rnd(0.85); resolveEvent(2);   // 0,85 < 0,9: sale bien
  assert.deepEqual([s.ship.contract.route.legs[1].len, s.ship.contract.progress], [10, 13]);
});

test('una opción de suerte que sale mal aplica lo malo', () => {
  const s = withEvent('plasma');
  rnd(0.6); resolveEvent(1);   // 0,6 ≥ 0,5: te aparta del rumbo
  assert.deepEqual([s.ship.contract.route.legs[1].len, s.ship.contract.quota, s.ship.contract.progress], [11, 31, 10]);   // más por hacer; lo hecho no se toca
  assert.ok(s.ship.log.at(-1).lines.includes('El tramo se alarga 1 punto: más por hacer.'));
  assert.equal(s.ship.log.at(-1).tone, 'warn');
});

test('un atajo que deja la misión cumplida la completa', () => {
  const s = fresh();
  s.ship.contract = accept({ size: 'short', quota: 15 });   // dos tramos de 7,5
  rnd(0.99); go(12);
  s.ship.contract.route.event = { id: 'anomaly', at: 1 };
  s.ship.crew = [member('navigator')];
  resolveEvent(0);   // +3 al avance: 15 de 15
  assert.deepEqual([s.ship.contract.quota, s.ship.contract.progress], [15, 15]);
  assert.equal(finishIfDone(), true);
  assert.equal(s.ship.contract, null);
});

test('un atajo nunca da más que el largo del tramo menos 1 punto', () => {
  const s = fresh();
  s.ship.contract = accept({ size: 'short', quota: 6 });   // dos tramos de 3
  s.ship.crew = [member('navigator')];
  rnd(0.99); go(3);
  s.ship.contract.route.event = { id: 'anomaly', at: 1 };
  resolveEvent(0);   // −3 en un tramo de 3: solo 2
  assert.equal(s.ship.contract.progress, 5);
});

test('sin respuesta, al terminar el tramo la señal se pierde sin efecto', () => {
  const s = withEvent('anomaly');
  const quota = s.ship.contract.quota;
  rnd(0.99); go(10);
  const c = s.ship.contract;
  assert.equal(c.route.event, null);
  assert.equal(pendingEvent(), null);
  assert.equal(c.quota, quota);
  assert.ok(s.ship.log.some((e) => e.title === 'Señal perdida: Anomalía gravitatoria'));
});

test('elegir carta después de un evento mantiene los puntos del evento', () => {
  const s = withEvent('anomaly');
  s.ship.contract.route.pick = ['direct', 'mine', 'station'];
  resolveEvent(1);   // rodearla: +1
  assert.equal(s.ship.contract.route.legs[1].len, 11);
  pickLeg('mine');   // 14 + 1
  assert.equal(s.ship.contract.route.legs[1].len, 15);
  assert.equal(s.ship.contract.quota, 35);
});

test('efectos: materiales, ¢ sin bajar de 0, XP a la tripulación', () => {
  let s = withEvent('smugglers');
  s.ship.contract.reward.mc = 10;
  resolveEvent(1);   // +1 material, −30 ¢
  assert.equal(s.ship.contract.reward.mc, 0);
  assert.equal(Object.values(s.ship.contract.reward.mats).reduce((a, n) => a + n, 0), 1);
  s = withEvent('settlers');
  s.ship.contract.reward.mats = { [MATS[0]]: 1 };
  s.ship.crew = [member('pilot'), member('trader', { idle: true })];
  resolveEvent(0);   // −1 material, +30 XP
  assert.deepEqual(s.ship.contract.reward.mats, {});
  assert.deepEqual(s.ship.crew.map((m) => m.xp), [30, 0]);
});

test('efectos: reparar, dañar, escudo e impacto', () => {
  let s = withEvent('station', { fresh: { modules: { comms: { lv: 1, cond: 50 }, bridge: { lv: 1, cond: 80 } } } });
  resolveEvent(0);
  assert.equal(s.ship.modules.comms.cond, 55);
  s = withEvent('micrometeors', { fresh: { modules: { comms: { lv: 1, cond: 100 }, bridge: { lv: 1, cond: 100 } } } });
  const total = () => Object.keys(MODS).reduce((a, k) => a + s.ship.modules[k].cond, 0), before = total();
  resolveEvent(2);
  assert.equal(before - total(), 5);
  s = withEvent('ambush', { c: { threat: 'pirates' } });
  s.ship.crew = [member('medic'), member('pilot')];
  s.ship.contract.shield.wait = 2;
  resolveEvent(1);
  assert.equal(s.ship.contract.shield.wait, 0);
  s = withEvent('ambush', { c: { threat: 'pirates' } });
  s.ship.crew = [member('pilot')];
  s.ship.contract.heavy = true;
  resolveEvent(0);
  assert.equal(s.ship.contract.heavy, false);
});

test('el catálogo es válido', () => {
  const ids = ROUTE_EVENTS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 17);
  const roles = new Set();
  const fxOk = (fx) => Object.keys(fx).every((k) => EVENT_FX.includes(k));
  for (const e of ROUTE_EVENTS) {
    assert.ok(e.title && e.text, e.id);
    assert.ok(e.needs == null || e.needs === 'threat', e.id);
    if (e.after) assert.ok(SYSTEMS[e.after[0]]?.endings.some((m) => m.ending === e.after[1]), `${e.id}: final`);
    assert.ok(e.opts.length >= 2 && e.opts.length <= 3, e.id);
    assert.ok(e.opts.some((o) => !o.role), `${e.id}: sin opción para todos`);
    for (const o of e.opts) {
      assert.ok(o.label, e.id);
      assert.ok(!!o.fx !== !!o.chance, `${e.id}: fx o chance`);
      for (const r of [o.role, o.chance?.role]) if (r) { assert.ok(ROLES[r], `${e.id}: ${r}`); roles.add(r); }
      if (o.fx) assert.ok(fxOk(o.fx), e.id);
      if (o.chance) { assert.ok(o.chance.p > 0 && o.chance.p < 1, e.id); assert.ok(fxOk(o.chance.ok) && fxOk(o.chance.ko), e.id); }
      const uses = [o.fx, o.chance?.ok, o.chance?.ko].filter(Boolean).some((f) => 'shield' in f || 'heavy' in f);
      if (uses) assert.equal(e.needs, 'threat', `${e.id}: usa la amenaza`);
    }
  }
  assert.deepEqual([...roles].sort(), Object.keys(ROLES).sort());
});

test('las partidas guardan el evento, los ya salidos y los ajustes; lo inválido se descarta', () => {
  fresh();
  const c = accept();
  c.route.at = 1; c.route.legs[0].done = true;
  c.route.legs[1] = { ...c.route.legs[1], adj: 2, len: 12 };
  c.route.event = { id: 'anomaly', at: 1 }; c.route.seen = ['anomaly', 'nope', 'anomaly'];
  let sh = normShip({ contract: c });
  assert.deepEqual(sh.contract.route.event, { id: 'anomaly', at: 1 });
  assert.deepEqual(sh.contract.route.seen, ['anomaly']);
  assert.equal(sh.contract.route.legs[1].adj, 2);
  assert.equal(sh.contract.quota, 32);
  c.route.event = { id: 'nope', at: 1 };
  sh = normShip({ contract: c });
  assert.equal(sh.contract.route.event, undefined);
  c.route.event = { id: 'anomaly', at: 0 };   // de un tramo ya pasado
  sh = normShip({ contract: c });
  assert.equal(sh.contract.route.event, undefined);
});
