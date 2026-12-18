// La tarjeta de la nave que se comparte con la alianza (core/card.js).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MODS } from '../public/js/config.js';
import { cardHealth, cleanCard, liveCard, sceneOf, shipCard } from '../public/js/core/card.js';
import { startRefit } from '../public/js/core/refit.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

test('lleva lo justo para dibujar la nave y decir dónde está', () => {
  const s = fresh({ modules: { engines: { lv: 3, cond: 80 } } });
  s.ship.name = 'Rocinante';
  const c = shipCard();
  assert.deepEqual(Object.keys(c), ['name', 'hull', 'system', 'scene', 'berths', 'mods']);
  assert.equal(c.name, 'Rocinante');
  assert.equal(c.scene, 'home');
  assert.deepEqual(c.mods.engines, [3, 80]);
  assert.deepEqual(Object.keys(c.mods), Object.keys(MODS));
  // en misión: ni el tema, ni la cuota, ni el avance, ni las horas
  s.ship.contract = { id: 'c', kind: 'open', topic: 'Rescate', quota: 40, progress: 24, size: 'mid', acceptedAt: Date.now(), acceptedOn: '2026-11-14' };
  const away = shipCard();
  assert.equal(away.scene, 'away');
  assert.doesNotMatch(JSON.stringify(away), /Rescate|40|24|acceptedAt|quota/);
  // en el salto, adónde va
  s.ship.contract = { id: 'j', kind: 'jump', to: 'canopo', endsAt: Date.now() + 864e5 };
  assert.deepEqual([shipCard().scene, shipCard().to], ['jump', 'canopo']);
  s.ship.contract = { id: 'h', kind: 'open', story: true, quota: 50 };
  assert.equal(sceneOf(s.ship.contract), 'orbit');
});

test('en el muelle, de qué casco a cuál y cuánto lleva, de 5 en 5 %', () => {
  const s = fresh({ wallet: { mc: 2000, ale: 8, ecos: 6 } });
  s.cmd.xp = 2400;
  startRefit('halcon');
  clock(new Date(Date.now() + 0.33 * 12 * 36e5).toISOString());
  const c = shipCard();
  assert.equal(c.scene, 'refit');
  assert.deepEqual(c.refit, { from: 'faro', to: 'halcon', back: false, p: 0.35, was: 0 });
  assert.equal(shipCard(Date.now(), 0.01).refit.p, 0.33);   // el dibujo propio va en centésimas
});

test('la de otro miembro se limpia antes de dibujarla', () => {
  fresh();
  assert.equal(cleanCard(null), null);
  assert.equal(cleanCard({ scene: 'nope' }), null);
  const c = cleanCard({ name: '  Rocinante  ', hull: 'nave', system: 'atlantida', scene: 'jump', to: 'zzz', berths: 99, mods: { engines: [9, 50], bridge: [2, 70] } });
  assert.equal(c.name, 'Rocinante');
  assert.equal(c.hull, 'faro');
  assert.equal(c.system, 'madre');
  assert.equal(c.to, 'madre');
  assert.equal(c.berths, 2);
  assert.deepEqual(c.mods.engines, [0, 50]);
  assert.deepEqual(c.mods.bridge, [2, 70]);
  assert.deepEqual(c.mods.cargo, [0, 100]);
  // un muelle con cascos que no existen se dibuja como la nave en el sistema
  assert.equal(cleanCard({ hull: 'faro', system: 'madre', scene: 'refit', refit: { from: 'x', to: 'y' } }).scene, 'home');
  assert.deepEqual(cleanCard({ hull: 'faro', system: 'madre', scene: 'refit', refit: { from: 'faro', to: 'arca', back: 1, p: 7, was: -1 } }).refit,
    { from: 'faro', to: 'arca', back: true, p: 1, was: 0 });
});

// La tarjeta de otro miembro se queda saltando o en órbita mientras no abra la app: la foto la pone al día.
test('la de otro miembro: el salto que ya llegó o el capítulo que ya terminó no se quedan en la miniatura', () => {
  fresh();
  const now = Date.now(), H = 36e5;
  const card = (scene, extra = {}) => cleanCard({ name: 'Rocinante', hull: 'faro', system: 'madre', scene, berths: 2, mods: {}, ...extra });
  const m = { id: 'u2', joinedAt: now - 100 * H };
  const jump = { id: 't1', from: 'madre', to: 'canopo', departedAt: now - 30 * H, arrivesAt: now - H };
  const jumping = card('jump', { to: 'canopo' });

  // el salto de la alianza ya ha llegado: en el sistema de destino, sin `to`
  const arrived = liveCard(jumping, m, { jump, chapters: [] }, now);
  assert.equal(arrived.scene, 'home');
  assert.equal(arrived.system, 'canopo');
  assert.equal('to' in arrived, false);
  assert.deepEqual(arrived.mods, jumping.mods);
  assert.equal(jumping.scene, 'jump');   // la de entrada no se toca
  // aún de camino: sigue saltando
  assert.equal(liveCard(jumping, m, { jump: { ...jump, arrivesAt: now + H }, chapters: [] }, now).scene, 'jump');
  // entró después de zarpar: va por su cuenta y la tarjeta no dice cuándo llega
  assert.equal(liveCard(jumping, { ...m, joinedAt: now - 10 * H }, { jump, chapters: [] }, now).scene, 'jump');
  // salta a otro sitio que el último salto de la alianza
  assert.equal(liveCard(card('jump', { to: 'atlantida' }), m, { jump, chapters: [] }, now).scene, 'jump');
  // sin salto en la foto
  assert.equal(liveCard(jumping, m, { jump: null, chapters: [] }, now).scene, 'jump');

  // en órbita: sigue mientras vaya en un capítulo en curso
  const orbit = card('orbit', { system: 'canopo' });
  const ch = (crew) => ({ id: 'c1', system: 'canopo', chapter: 2, status: 'sailing', crew });
  assert.equal(liveCard(orbit, m, { jump, chapters: [ch([{ id: 'u1', left: false }, { id: 'u2', left: false }])] }, now).scene, 'orbit');
  // el capítulo terminó (ya no está entre los que siguen en curso): en el sistema
  const done = liveCard(orbit, m, { jump, chapters: [] }, now);
  assert.deepEqual([done.scene, done.system], ['home', 'canopo']);
  // lo dejó, o el capítulo en curso es de otro grupo (los dos del final de Aquerón)
  assert.equal(liveCard(orbit, m, { chapters: [ch([{ id: 'u2', left: true }])] }, now).scene, 'home');
  assert.equal(liveCard(orbit, m, { chapters: [ch([{ id: 'u1', left: false }]), ch([{ id: 'u2', left: false }])] }, now).scene, 'orbit');
  // una foto sin capítulos (un servidor de antes) no corrige nada
  assert.equal(liveCard(orbit, m, {}, now).scene, 'orbit');

  // lo demás, tal cual
  for (const sc of ['home', 'away']) assert.equal(liveCard(card(sc, { system: 'canopo' }), m, { jump, chapters: [] }, now).scene, sc);
  assert.equal(liveCard(null, m, { jump, chapters: [] }, now), null);
});

// Votas el último sí y zarpas; tu compañero no abre la app: su tarjeta sigue en el sistema de salida.
test('la de otro miembro: el salto de la alianza que ya zarpó con él dentro se ve aunque no haya abierto la app', () => {
  fresh();
  const now = Date.now(), H = 36e5;
  const card = (scene, extra = {}) => cleanCard({ name: 'Rocinante', hull: 'faro', system: 'umbral', scene, berths: 2, mods: {}, ...extra });
  const m = { id: 'u2', joinedAt: now - 100 * H };
  const jump = { id: 't1', from: 'umbral', to: 'madre', departedAt: now - H, arrivesAt: now + 30 * H };
  const a = { jump, chapters: [] };

  // en el sistema o en misión: saltando hacia el destino, desde el sistema de salida
  for (const sc of ['home', 'away']) {
    const c = card(sc), live = liveCard(c, m, a, now);
    assert.deepEqual([live.scene, live.system, live.to], ['jump', 'umbral', 'madre']);
    assert.deepEqual(live.mods, c.mods);
    assert.equal(c.scene, sc);   // la de entrada no se toca
  }
  // ya ha llegado: en el destino
  const there = liveCard(card('home'), m, { ...a, jump: { ...jump, arrivesAt: now - H } }, now);
  assert.deepEqual([there.scene, there.system, 'to' in there], ['home', 'madre', false]);
  // en órbita en el sistema de salida: el capítulo quedó atrás, salta con la alianza
  assert.equal(liveCard(card('orbit'), m, a, now).scene, 'jump');

  // entró después de zarpar: no va en ese salto
  assert.equal(liveCard(card('home'), { ...m, joinedAt: now }, a, now).scene, 'home');
  // en el muelle orbital: su partida espera a terminar para saltar
  const refit = card('refit', { refit: { from: 'faro', to: 'halcon', p: 0.4 } });
  assert.equal(liveCard(refit, m, a, now).scene, 'refit');
  // ya en el destino, o saltando ya hacia él: tal cual
  assert.equal(liveCard(card('home', { system: 'madre' }), m, a, now).scene, 'home');
  assert.deepEqual(liveCard(card('jump', { to: 'madre' }), m, a, now), card('jump', { to: 'madre' }));
  // un destino que no existe o sin hora de llegada: no se corrige
  assert.equal(liveCard(card('home'), m, { ...a, jump: { ...jump, to: 'zzz' } }, now).scene, 'home');
  assert.equal(liveCard(card('home'), m, { ...a, jump: { ...jump, arrivesAt: null } }, now).scene, 'home');
});

// La salud que ve la alianza (docs/plan-impactos-tramos.md, fase 4).
test('lleva el nivel del mejor navegante trabajando, para acortar los saltos de la alianza', () => {
  const s = fresh();
  const nav = (lv, over = {}) => ({ id: 'n' + lv, name: 'Ana', role: 'navigator', lv, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });
  assert.equal(shipCard().nav, undefined);
  s.ship.crew = [nav(2), nav(3), nav(4, { owed: true })];   // quien no cobra no cuenta
  assert.equal(shipCard().nav, 3);
  assert.equal(cleanCard(shipCard()).nav, 3);
  for (const bad of [0, 5, 2.5, '3']) assert.equal(cleanCard({ ...shipCard(), nav: bad }).nav, undefined, String(bad));
});

test('la salud: solo el estado medio de los módulos construidos, sin el de cada uno', () => {
  fresh({ modules: { comms: { lv: 2, cond: 50 }, engines: { lv: 1, cond: 81 }, health: { lv: 1, cond: 100 }, cargo: { lv: 0, cond: 10 } } });
  const h = cardHealth(shipCard());
  assert.equal(h.pct, 77);   // (81 + 50 + 100) / 3: la Bodega sin construir no cuenta
  assert.deepEqual(h, { pct: 77 });   // la alianza no ve cómo está cada módulo
  fresh();
  assert.equal(cardHealth(shipCard()), null);   // sin nada construido no hay salud que enseñar
  assert.equal(cardHealth(cleanCard({ scene: 'home', mods: { bridge: [3, 40] } })).pct, 40);
  assert.equal(cardHealth(null), null);
});
