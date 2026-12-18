// Capítulos de historia en grupo en la partida (docs/plan-viajes.md, fase 6):
// lo que hace tu partida con la foto de la alianza.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HIT, STORY_PTS } from '../public/js/config.js';
import { chapterPts, chapterWindow, followChapter, isFinale, leftAlliance, missionTotal, nextChapter, pointsToSend } from '../public/js/core/chapters.js';
import { contractFrom } from '../public/js/core/missions.js';
import { addEffort, onUndo } from '../public/js/core/ship.js';
import { nextStrike, strikeCount } from '../public/js/core/strikes.js';
import { normShip } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const H = 36e5, ZETA = SYSTEMS.zeta;
const ready = () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 } } });
  s.ship.system = 'zeta';
  return s;
};
// La foto de la alianza con el capítulo `n` (`mine`) y lo que lleva cada uno.
const snap = ({ n = 1, status = 'sailing', quota = 120, story = {}, crew = [['me', 0], ['u2', 0]], left = [], departedAt = Date.now(), doneAt = null, id = 't1' } = {}) => ({
  story,
  mine: { id, system: 'zeta', chapter: n, quota, status, departedAt, doneAt,
    crew: crew.map(([uid, points]) => ({ id: uid, name: uid === 'me' ? 'Ana' : 'Bea', points, left: left.includes(uid) })) },
});
const run = () => ({ id: 'r', kind: 'open', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 30,
  reward: { mc: 100, mats: {} }, postedOn: '2026-11-13', expiresOn: '2026-11-20' });

test('cuota, días y final: 60 puntos y 6 días; el capítulo final, 90 y 9; el epílogo, como uno cualquiera', () => {
  assert.equal(chapterPts('zeta', 1), STORY_PTS);
  assert.equal(chapterWindow('zeta', 1), 6);
  assert.equal(ZETA.finale, ZETA.story.length - 1);
  assert.equal(isFinale('zeta', ZETA.finale), true);
  assert.equal(chapterPts('zeta', ZETA.finale), 90);   // eran 75
  assert.equal(chapterWindow('zeta', ZETA.finale), 9);
  assert.equal(isFinale('zeta', ZETA.story.length), false);   // el epílogo
  assert.equal(chapterPts('zeta', ZETA.story.length), STORY_PTS);
  assert.equal(chapterWindow('zeta', ZETA.story.length), 6);
});

test('el capítulo que toca sale de la historia de la alianza', () => {
  const s = ready();
  assert.equal(nextChapter().id, 'zr-h01');
  followChapter({ story: { zeta: 3, atlantida: 2 }, mine: null }, 'me');
  assert.deepEqual(s.ship.story, { zeta: 3 });
  assert.equal(nextChapter().chapter, 4);
  s.ship.story.zeta = ZETA.story.length;
  assert.equal(nextChapter(), null);
});

test('salir: la misión en curso se cancela cobrando la parte hecha, y empieza el capítulo', () => {
  const s = ready();
  s.ship.contract = contractFrom(run());
  s.ship.contract.progress = 15;
  const mc = s.wallet.mc;
  assert.equal(followChapter(snap(), 'me'), 'go');
  const c = s.ship.contract;
  assert.equal(c.group, 't1');
  assert.equal(c.chapter, 1);
  assert.equal(c.mid, 'zr-h01');
  assert.equal(c.quota, 120);                 // la compartida
  assert.equal(c.reward.mc, STORY_PTS * 12);   // la paga, la de una persona
  assert.equal(c.window, 6);                   // sus días: el tope de la experiencia de la tripulación
  assert.equal(c.bonusAt, undefined);          // ya no hay bonificación de rapidez
  assert.ok(c.shield);                         // la amenaza es de cada nave
  assert.ok(s.wallet.mc > mc);
  assert.equal(s.ship.chapter, 't1');
  const e = s.ship.log.at(-1);
  assert.equal(e.title, 'Capítulo 1: Carga pesada');
  assert.equal(e.story, ZETA.story[0].brief);
  assert.ok(e.lines.some((l) => /cancelada/.test(l)));
  assert.equal(followChapter(snap(), 'me'), null);   // ya aplicada
});

test('quien no va, o entró después, no sale', () => {
  const s = ready();
  assert.equal(followChapter(snap({ crew: [['u2', 0]] }), 'me'), null);
  assert.equal(s.ship.contract, null);
  assert.equal(followChapter({ story: {}, mine: null }, 'me'), null);
});

test('lo tuyo suma a la barra de todos; deshacer lo resta, y se envía tu total', () => {
  const s = ready();
  followChapter(snap({ crew: [['me', 0], ['u2', 30]] }), 'me');
  delete s.ship.contract.traits;   // sin la regla del capítulo 1 (Turnos de guardia): aquí solo se mira la barra
  const g = {};
  addEffort(10, undefined, g);
  const c = s.ship.contract;
  assert.equal(c.progress, 10);
  assert.equal(missionTotal(c), 40);
  assert.equal(s.ship.contract.group, 't1');    // no se termina sola, aunque se pase de la cuota
  addEffort(200);
  assert.equal(s.ship.contract?.group, 't1');
  assert.deepEqual(pointsToSend(snap({ crew: [['me', 0], ['u2', 30]] }), 'me'), { tripId: 't1', points: 120 });   // como mucho la cuota
  onUndo({ ...g, c: c.id });
  assert.equal(c.progress, 200);
  assert.equal(pointsToSend(snap({ crew: [['me', 120], ['u2', 30]] }), 'me'), null);   // ya lo sabe
  assert.equal(pointsToSend(snap({ status: 'done' }), 'me'), null);
});

test('la foto cambia la cuota y lo de cada uno', () => {
  const s = ready();
  followChapter(snap(), 'me');
  assert.equal(followChapter(snap({ quota: 60, crew: [['me', 0], ['u2', 12]], left: ['u2'] }), 'me'), 'quota');
  const c = s.ship.contract;
  assert.equal(c.quota, 60);
  assert.deepEqual(c.crew, [{ name: 'Ana', points: 0, left: false, me: true }, { name: 'Bea', points: 12, left: true }]);
});

test('quien aporta su parte cobra la paga entera, sin bonificación de rapidez, y la historia avanza', () => {
  const s = ready();
  followChapter(snap(), 'me');
  s.ship.contract.progress = 60;   // su parte entera
  const mc = s.wallet.mc, missions = s.cmd.stats.missions;
  const done = snap({ status: 'done', story: { zeta: 1 }, doneAt: Date.now() + 2 * 24 * H, crew: [['me', 60], ['u2', 60]] });
  assert.equal(followChapter(done, 'me'), 'done');
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.story.zeta, 1);
  assert.equal(s.cmd.stats.missions, missions + 1);
  assert.equal(s.wallet.mc - mc, STORY_PTS * 12);   // aunque se llegó en 2 días
  assert.equal(s.ship.log.at(-1).title, 'Capítulo 1 completado: Carga pesada');
  assert.ok(!s.ship.log.at(-1).lines.some((l) => /rapidez/.test(l)));
  assert.equal(followChapter(done, 'me'), null);
});

test('terminado: quien aporta la mitad cobra la mitad, y quien no aporta no cobra ¢ pero la historia avanza', () => {
  const s = ready();
  followChapter(snap(), 'me');
  s.ship.contract.progress = 30;   // 30 de 60 por cabeza
  const mc = s.wallet.mc;
  followChapter(snap({ status: 'done', story: { zeta: 1 }, doneAt: Date.now() + H, crew: [['me', 30], ['u2', 90]] }), 'me');
  assert.equal(s.wallet.mc - mc, STORY_PTS * 12 / 2);
  assert.equal(s.ship.story.zeta, 1);

  const z = ready();
  followChapter(snap(), 'me');
  z.ship.contract.progress = 0;
  const mc2 = z.wallet.mc;
  followChapter(snap({ status: 'done', story: { zeta: 1 }, doneAt: Date.now() + H, crew: [['me', 0], ['u2', 120]] }), 'me');
  assert.equal(z.wallet.mc, mc2);
  assert.equal(z.ship.story.zeta, 1);
  assert.equal(z.ship.log.at(-1).title, 'Capítulo 1 completado: Carga pesada');
});

test('llegar tarde cobra lo mismo; el final de la historia tiene su título', () => {
  const s = ready();
  const n = ZETA.finale;
  followChapter(snap({ n, quota: 180, story: { zeta: n - 1 } }), 'me');
  assert.equal(s.ship.contract.window, 9);
  s.ship.contract.progress = 90;   // su parte entera
  const mc = s.wallet.mc;
  followChapter(snap({ n, quota: 180, status: 'done', story: { zeta: n }, doneAt: Date.now() + 8 * 24 * H, crew: [['me', 90], ['u2', 90]] }), 'me');
  assert.equal(s.wallet.mc - mc, 90 * 12);
  assert.match(s.ship.log.at(-1).title, /^Historia completada: /);
});

test('con la app cerrada: sale y cobra a la vez', () => {
  const s = ready();
  const t = Date.now();
  assert.equal(followChapter(snap({ status: 'done', story: { zeta: 1 }, departedAt: t - 5 * 24 * H, doneAt: t - 24 * H, crew: [['me', 60], ['u2', 60]] }), 'me'), 'done');
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.chapter, 't1');
  assert.ok(s.ship.log.some((e) => e.title === 'Capítulo 1: Carga pesada'));
  assert.ok(s.ship.log.some((e) => e.title === 'Capítulo 1 completado: Carga pesada'));
});

test('se acaba sin cobrar si abandonan todos, si te sacan del capítulo o si sales de la alianza', () => {
  const s = ready();
  followChapter(snap(), 'me');
  const mc = s.wallet.mc;
  assert.equal(followChapter(snap({ status: 'cancelled' }), 'me'), 'cancel');
  assert.equal(s.ship.contract, null);
  assert.equal(s.wallet.mc, mc);
  followChapter(snap({ id: 't2' }), 'me');
  assert.equal(followChapter(snap({ id: 't2', left: ['me'] }), 'me'), 'gone');
  assert.equal(s.ship.contract, null);
  followChapter(snap({ id: 't3' }), 'me');
  assert.equal(leftAlliance(), true);
  assert.equal(s.ship.contract, null);
  assert.equal(leftAlliance(), false);
  assert.deepEqual(s.ship.story, {});
});

// Con varios dispositivos, la foto de la alianza de uno puede ser de antes de que saliera el
// capítulo que la partida (bajada de la nube) ya lleva. Antes te sacaba del capítulo sin avisar al
// servidor («Ya no vas en el capítulo de la alianza») y no se volvía a entrar: el servidor te
// seguía contando, pero tu partida se quedaba en el sistema y tus puntos no se enviaban.
test('una foto de antes de salir al capítulo no te saca de él', () => {
  const s = ready();
  s.ship.story = { zeta: 1 };
  followChapter(snap({ n: 2, id: 't2', story: { zeta: 1 } }), 'me');
  assert.equal(s.ship.contract.group, 't2');
  const old = snap({ n: 1, id: 't1', status: 'done', story: { zeta: 1 }, departedAt: Date.now() - 3 * 24 * H, doneAt: Date.now() - 24 * H });
  assert.equal(followChapter(old, 'me'), null);
  assert.equal(s.ship.contract?.group, 't2');
  assert.equal(followChapter({ story: { zeta: 1 }, mine: null }, 'me'), null);   // de antes de su primer capítulo
  assert.equal(s.ship.contract?.group, 't2');
  assert.ok(!s.ship.log.some((e) => /abandonado/.test(e.title)));
  // uno que salió después del tuyo sí lo termina
  assert.equal(followChapter(snap({ n: 3, id: 't3', story: { zeta: 2 }, departedAt: Date.now() + H }), 'me'), 'gone');
});

// La partida que se quedó atascada: el capítulo 6 del Umbral, ya aplicado y sin su contrato.
const umbral6 = ({ points = 0, status = 'sailing', left = [] } = {}) => ({
  story: { umbral: 5 },
  mine: { id: 't6', system: 'umbral', chapter: 6, quota: 120, status, departedAt: Date.now() - 24 * H, doneAt: null,
    crew: [['me', points], ['u2', 40]].map(([id, p]) => ({ id, name: id === 'me' ? 'Ana' : 'Bea', points: p, left: left.includes(id) })) },
});
const stuck = () => {
  const s = ready();
  Object.assign(s.ship, { system: 'umbral', story: { umbral: 5 }, chapter: 't6', contract: null });
  return s;
};

test('si tu partida te sacó y el servidor te sigue contando, vuelves al capítulo con lo tuyo', () => {
  const s = stuck();
  const mc = s.wallet.mc, done = s.ship.chronicle.length;
  assert.equal(followChapter(umbral6({ points: 25 }), 'me'), 'back');
  const c = s.ship.contract;
  assert.equal(c.group, 't6');
  assert.equal(c.mid, 'um-h06');
  assert.equal(c.progress, 25);                        // lo que ya sabe el servidor: no se baja a 0 al enviar
  assert.equal(missionTotal(c), 65);
  assert.equal(pointsToSend(umbral6({ points: 25 }), 'me'), null);
  assert.equal(c.beats, 1);                            // la señal de la mitad ya quedó atrás: no llega
  assert.equal(c.beat, undefined);
  assert.equal(c.hits, 0);                             // los impactos de atrás, sin daño
  assert.equal(s.wallet.mc, mc);
  assert.equal(s.ship.chronicle.length, done);         // la salida no se repite en la crónica
  assert.equal(s.ship.log.at(-1).title, 'De vuelta al capítulo 6: La cuenta atrás');
  assert.equal(followChapter(umbral6({ points: 25 }), 'me'), null);   // ya dentro
  delete c.traits;   // sin la regla del capítulo (Cada pulso cuenta): aquí solo se mira lo que se envía
  addEffort(5);
  assert.deepEqual(pointsToSend(umbral6({ points: 25 }), 'me'), { tripId: 't6', points: 30 });
});

test('al volver, la misión del tablón aceptada mientras tanto se cancela cobrando la parte hecha', () => {
  const s = stuck();
  s.ship.contract = contractFrom(run());
  s.ship.contract.progress = 15;
  const mc = s.wallet.mc;
  assert.equal(followChapter(umbral6(), 'me'), 'back');
  assert.equal(s.ship.contract.group, 't6');
  assert.ok(s.wallet.mc > mc);
  assert.ok(s.ship.log.at(-1).lines.some((l) => /cancelada/.test(l)));
});

test('no se vuelve a un capítulo que dejaste, que se canceló, que ya no te cuenta o que terminó', () => {
  let s = stuck();
  s.ship.quit = 't6';                                  // lo abandonaste tú
  assert.equal(followChapter(umbral6(), 'me'), null);
  assert.equal(s.ship.contract, null);
  s = stuck();
  assert.equal(followChapter(umbral6({ left: ['me'] }), 'me'), null);
  assert.equal(followChapter(umbral6({ status: 'cancelled' }), 'me'), null);
  assert.equal(followChapter({ ...umbral6(), story: { umbral: 6 } }, 'me'), 'story');
  assert.equal(s.ship.contract, null);
  // y lo que termina el capítulo para ti lo apunta: una foto vieja después no te mete otra vez
  s = stuck();
  followChapter(umbral6(), 'me');
  assert.equal(followChapter(umbral6({ status: 'cancelled' }), 'me'), 'cancel');
  assert.equal(s.ship.quit, 't6');
  assert.equal(followChapter(umbral6(), 'me'), null);
  assert.equal(s.ship.contract, null);
});

test('la partida guarda el capítulo en grupo y el último aplicado', () => {
  const s = ready();
  followChapter(snap({ crew: [['me', 0], ['u2', 7]] }), 'me');
  const sh = normShip(JSON.parse(JSON.stringify(s.ship)));
  assert.equal(sh.chapter, 't1');
  assert.equal(sh.contract.group, 't1');
  assert.equal(sh.contract.chapter, 1);
  assert.equal(sh.contract.quota, 120);
  assert.deepEqual(sh.contract.crew, s.ship.contract.crew);
  assert.equal(normShip({ chapter: 5 }).chapter, null);
  assert.equal(normShip({ quit: 't1' }).quit, 't1');
  assert.equal(normShip({ quit: 5 }).quit, null);
  const bad = normShip(JSON.parse(JSON.stringify({ ...s.ship, contract: { ...s.ship.contract, crew: [{ name: 3 }, null, { name: 'X', points: 'n' }] } })));
  assert.deepEqual(bad.contract.crew, []);
});

test('un capítulo que salió antes del cambio (50 por cada uno) paga lo de antes', () => {
  const s = ready();
  followChapter(snap({ quota: 100 }), 'me');
  assert.equal(s.ship.contract.reward.mc, 50 * 12);
  s.ship.contract.progress = 50;   // su parte entera
  const mc = s.wallet.mc;
  followChapter(snap({ quota: 100, status: 'done', story: { zeta: 1 }, doneAt: Date.now(), crew: [['me', 50], ['u2', 50]] }), 'me');
  assert.equal(s.wallet.mc - mc, 50 * 12);
});

test('salir a un capítulo con el anticipo impagable deja deuda y reputación dañada, y la bitácora lo dice', () => {
  const s = ready();
  s.wallet.mc = 0;
  s.ship.contract = { ...contractFrom(run()), progress: 1, advance: { mc: 108, due: 130 } };
  assert.equal(followChapter(snap(), 'me'), 'go');
  assert.equal(s.ship.board.debt, 127);
  assert.equal(s.ship.board.repUntil, '2026-11-16');
  const e = s.ship.log.find((x) => x.title === 'Capítulo 1: Carga pesada');
  const line = e.lines.find((l) => /cancelada/.test(l));
  assert.ok(line);
  assert.doesNotMatch(line, /sin daño a la reputación/);
  assert.match(line, /deuda/);
  assert.match(line, /reputación queda dañada/);
});

test('perder la carrera con el anticipo impagable deja deuda, pero no daña la reputación', () => {
  const s = ready();
  s.wallet.mc = 0;
  followChapter(snap(), 'me');
  s.ship.contract.progress = 0;
  s.ship.contract.advance = { mc: 108, due: 130 };
  assert.equal(followChapter(snap({ status: 'lost' }), 'me'), 'lost');
  assert.equal(s.ship.board.debt, 130);
  assert.equal(s.ship.board.repUntil, null);
  const e = s.ship.log.find((x) => /^Otro grupo ha llegado antes/.test(x.title));
  assert.match(e.lines.join(' '), /sin daño a la reputación/);
});

// Impactos por tramos (docs/plan-impactos-tramos.md): van por la barra compartida, pero cada uno
// recibe los de la cuota de una persona, seáis los que seáis y aporte quien aporte.
test('en grupo, los impactos van con la barra de la alianza: 6 por capítulo para cada uno', () => {
  const s = ready();
  followChapter(snap({ quota: 120 }), 'me');
  delete s.ship.contract.traits;   // sin la regla del capítulo 1 (Turnos de guardia): aquí solo se mira la barra
  const c = s.ship.contract;
  c.heavy = false;
  assert.equal(c.strikes, 6);
  assert.deepEqual(nextStrike(), { k: 0, n: 6, at: 10, left: 10 });
  // lo que avanza la otra nave acerca la amenaza a la tuya
  followChapter(snap({ quota: 120, crew: [['me', 0], ['u2', 12]] }), 'me');
  assert.equal(c.hits, 1);
  assert.equal(s.ship.modules.comms.cond, 100 - HIT.normal);
  addEffort(18);   // 12 + 18 = 30: cruza 30
  assert.equal(c.hits, 2);
  // al terminar llegan los que falten, antes de cobrar
  followChapter(snap({ quota: 120, status: 'done', doneAt: Date.now(), crew: [['me', 18], ['u2', 102]] }), 'me');
  assert.equal(s.ship.contract, null);
  assert.equal(s.ship.log.filter((e) => /^(Piratas|Lluvia|Radiación|Fallos|Saboteadores).*impacto/.test(e.title) || /^Escudo/.test(e.title)).length, 6);
});

test('cada misión de grupo da 25 XP; el final, 38', () => {
  const s = ready();
  const xp = s.cmd.xp;
  followChapter(snap(), 'me');
  s.ship.contract.progress = 60;
  followChapter(snap({ status: 'done', story: { zeta: 1 }, doneAt: Date.now(), crew: [['me', 60], ['u2', 60]] }), 'me');
  assert.equal(s.cmd.xp - xp, 25);

  const f = ready(), n = ZETA.finale;
  const xp2 = f.cmd.xp;
  followChapter(snap({ n, quota: 180, story: { zeta: n - 1 } }), 'me');
  f.ship.contract.progress = 90;
  followChapter(snap({ n, quota: 180, status: 'done', story: { zeta: n }, doneAt: Date.now(), crew: [['me', 90], ['u2', 90]] }), 'me');
  assert.equal(f.cmd.xp - xp2, 38);
});

test('el capítulo final trae 9 impactos y uno de antes sin `strikes`, los de una persona', () => {
  const s = ready();
  followChapter(snap({ n: ZETA.finale, quota: 180 }), 'me');
  assert.equal(strikeCount(s.ship.contract), 9);
  const { strikes, ...old } = s.ship.contract;
  assert.equal(strikeCount({ ...old, crew: [{}, {}, {}] }), 6);   // 180 entre 3: 60 cada uno
});
