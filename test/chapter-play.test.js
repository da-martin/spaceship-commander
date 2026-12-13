// Capítulos jugables (docs/plan-viajes.md, «Capítulos jugables»): la regla de historia de cada
// capítulo y sus señales, que llegan por la barra de la alianza.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HEAVY_P_ART, MISSION_BY_ID, ROLES, TRAIT_ROLL, TRAITS } from '../public/js/config.js';
import { badTraits } from '../public/js/core/abilities.js';
import { beatOpts, checkBeats, pendingBeat, pendingSignal, resolveBeat } from '../public/js/core/beats.js';
import { answerOf, dismissAnswer } from '../public/js/core/route.js';
import { followChapter, pointsToSend } from '../public/js/core/chapters.js';
import { heavyP, hitOf, missionNight, rollTraits, shieldGap, traitMult } from '../public/js/core/missions.js';
import { negText, tapNeg, untapNeg } from '../public/js/core/rewards.js';
import { addEffort } from '../public/js/core/ship.js';
import { strikeCount } from '../public/js/core/strikes.js';
import { EVENT_FX } from '../public/js/route-events.js';
import { normShip } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const UMBRAL = SYSTEMS.umbral;
const ready = () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 } } });
  s.ship.system = 'umbral';
  return s;
};
// La foto de la alianza con el capítulo `n` del Umbral y lo que lleva cada uno.
const snap = ({ n = 1, status = 'sailing', quota = 120, story = {}, crew = [['me', 0], ['u2', 0]], doneAt = null } = {}) => ({
  story,
  mine: { id: 't1', system: 'umbral', chapter: n, quota, status, departedAt: Date.now(), doneAt,
    crew: crew.map(([uid, points]) => ({ id: uid, name: uid === 'me' ? 'Ana' : 'Bea', points, left: false })) },
});
const member = (role) => ({ id: role, name: 'Ana ' + role, role, lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false });
const rnd = (v) => Math.random.mock.mockImplementation(() => v);

// Los sistemas cuyos capítulos ya tienen reglas y señales.
const PLAYABLE = [SYSTEMS.umbral, SYSTEMS.canopo, SYSTEMS.zeta, SYSTEMS.betelgeuse, SYSTEMS.aqueron];
// Sus capítulos, con las versiones del final (Aquerón).
const chaptersOf = (sys) => [...sys.story, ...(sys.endings || [])];
// Los finales con dos reglas a la vez.
const TWO_RULES = ['canopo', 'zeta', 'betelgeuse', 'aqueron'];
const fin = (sys, ch) => ch.chapter === sys.finale;

test('cada capítulo de cada historia trae su regla de historia y sus señales, bien formadas', () => {
  for (const sys of PLAYABLE) for (const ch of chaptersOf(sys)) {
    // una regla, y dos en el final de Canopo, Zeta Reticuli, Betelgeuse y Aquerón; nunca repetidas dentro del capítulo
    assert.equal(ch.traits.length, TWO_RULES.includes(sys.id) && fin(sys, ch) ? 2 : 1, ch.id);
    assert.equal(new Set(ch.traits).size, ch.traits.length, ch.id);
    assert.ok(ch.traits.every((k) => TRAITS[k]?.kind === 'story'), ch.id);
    assert.equal(ch.events.length, fin(sys, ch) ? 2 : 1, ch.id);
    let last = 0;
    for (const e of ch.events) {
      assert.ok(e.title && e.text, ch.id);
      assert.ok(e.at > last && e.at < 1, `${ch.id}: en orden y dentro de la barra`);
      last = e.at;
      assert.ok(e.opts.length >= 2 && e.opts.length <= 3, e.title);
      assert.ok(e.opts.some((o) => !o.role), `${e.title}: sin opción para todos`);
      for (const o of e.opts) {
        assert.ok(o.label, e.title);
        assert.ok(!!o.fx !== !!o.chance, `${e.title}: fx o chance`);
        for (const r of [o.role, o.chance?.role]) if (r) assert.ok(ROLES[r], `${e.title}: ${r}`);
        for (const f of [o.fx, o.chance?.ok, o.chance?.ko].filter(Boolean)) assert.ok(Object.keys(f).every((k) => EVENT_FX.includes(k)), e.title);
      }
    }
  }
  // las reglas que hacen lo de otro rasgo apuntan a uno que existe
  for (const T of Object.values(TRAITS)) if (T.as) assert.ok(TRAITS[T.as] && TRAITS[T.as].kind !== 'story', T.name);
});

test('las reglas de historia nunca salen al azar en el tablón ni se pueden anular', () => {
  for (let i = 0; i < 200; i++) for (const d of Object.keys(TRAIT_ROLL)) assert.ok(rollTraits(d).every((k) => TRAITS[k].kind !== 'story'));
  assert.deepEqual(badTraits({ traits: ['ice', 'tonnage', 'sima'] }), []);
});

test('al salir, el contrato trae la regla del capítulo y ninguna señal todavía; Cerca del horizonte, un 50 % más de impactos', () => {
  const s = ready();
  assert.equal(followChapter(snap(), 'me'), 'go');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['horizon']);
  assert.equal(c.beats, 0);
  assert.equal(pendingBeat(), null);
  assert.equal(strikeCount(c), 9);   // 6 de una persona, un 50 % más
  assert.ok(s.ship.log.at(-1).lines.some((l) => /^Regla del capítulo: Cerca del horizonte\./.test(l)));
  // el capítulo 2, los impactos de siempre
  const t = ready();
  followChapter(snap({ n: 2, story: { umbral: 1 } }), 'me');
  assert.deepEqual(t.ship.contract.traits, ['ice']);
  assert.equal(strikeCount(t.ship.contract), 6);
});

test('Cerca del horizonte: todo cuenta ×1,5 para el capítulo', () => {
  const s = ready();
  followChapter(snap(), 'me');
  addEffort(10, undefined, {}, { kind: 'task', diff: 'normal' });
  assert.equal(s.ship.contract.progress, 15);
});

test('la señal llega a la mitad de la barra de la alianza, aunque la cruce otro', () => {
  const s = ready();
  followChapter(snap(), 'me');
  followChapter(snap({ crew: [['me', 0], ['u2', 59]] }), 'me');
  assert.equal(pendingBeat(), null);
  followChapter(snap({ crew: [['me', 0], ['u2', 60]] }), 'me');
  const e = pendingBeat();
  assert.equal(e.title, 'Una montaña de agua');
  assert.equal(s.ship.contract.beats, 1);
  assert.ok(s.ship.log.some((x) => x.title === 'Señal en el capítulo: Una montaña de agua'));
  // no vuelve a llegar
  followChapter(snap({ crew: [['me', 0], ['u2', 80]] }), 'me');
  assert.equal(s.ship.log.filter((x) => /^Señal en el capítulo/.test(x.title)).length, 1);
});

test('lo que alarga resta de tu avance (y de lo que envías); lo que acorta, suma', () => {
  const s = ready();
  followChapter(snap({ crew: [['me', 0], ['u2', 60]] }), 'me');
  const c = s.ship.contract;
  c.progress = 10;
  assert.equal(resolveBeat(0).title, 'Una montaña de agua');   // subir de órbita: −2
  assert.equal(c.progress, 8);
  assert.equal(pendingBeat(), null);
  assert.deepEqual(pointsToSend(snap({ crew: [['me', 0], ['u2', 60]] }), 'me'), { tripId: 't1', points: 8 });
  // capítulo 3: recalcular la trayectoria, con Navegación a bordo: +3
  const t = ready();
  t.ship.crew = [member('navigator')];
  followChapter(snap({ n: 3, story: { umbral: 2 }, crew: [['me', 0], ['u2', 60]] }), 'me');
  const k = t.ship.contract;
  assert.equal(pendingBeat().title, 'Alarmas de masa');
  resolveBeat(2);
  assert.equal(k.progress, 3);
  assert.ok(t.ship.log.at(-1).lines.includes('+3 puntos de avance para la alianza.'));
});

test('las opciones con rol solo se pueden elegir con alguien de ese rol trabajando', () => {
  const s = ready();
  followChapter(snap({ n: 2, story: { umbral: 1 }, crew: [['me', 0], ['u2', 60]] }), 'me');
  assert.deepEqual(beatOpts().map((o) => o.ok), [true, true, false]);
  assert.equal(resolveBeat(2), null);
  assert.ok(pendingBeat());
  s.ship.crew = [member('prospector')];
  assert.equal(resolveBeat(2).good, null);
  assert.equal(s.ship.contract.progress, 2);
});

test('en el final llegan dos; si se cruzan a la vez, la segunda espera a que contestes la primera', () => {
  const s = ready();
  const n = UMBRAL.finale;
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 } }), 'me');
  assert.deepEqual(s.ship.contract.traits, ['sima']);
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 }, crew: [['me', 0], ['u2', 150]] }), 'me');
  assert.equal(pendingBeat().title, 'Una familia que no quiere subir');
  resolveBeat(1);
  assert.equal(pendingBeat().title, 'Tormenta en el valle');
  assert.equal(s.ship.contract.beats, 2);
  resolveBeat(0);
  assert.equal(pendingBeat(), null);
  assert.equal(checkBeats(), null);
});

test('al contestar, la tarjeta se queda con el resultado: lo elegido, lo que pasa y sus efectos', () => {
  const s = ready();
  s.ship.crew = [member('pilot')];
  const n = UMBRAL.finale;
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 } }), 'me');
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 }, crew: [['me', 0], ['u2', 150]] }), 'me');
  const c = s.ship.contract;
  assert.equal(answerOf(c, 'beat'), null);
  resolveBeat(0);   // esperar a que se convenzan: la siguiente ya tocaba y llega a la vez
  assert.equal(pendingBeat().title, 'Tormenta en el valle');
  assert.deepEqual(answerOf(c, 'beat'), { kind: 'beat', title: 'Una familia que no quiere subir', label: 'Esperar a que se convenzan',
    txt: 'La tripulación les enseña la nave entera, camarote a camarote. Embarcan al día siguiente.', fx: ['+20 XP a la tripulación.'], good: null });
  c.progress = 5;
  rnd(0); resolveBeat(1);   // aterrizar a ciegas, con suerte
  assert.equal(pendingBeat(), null);
  const a = answerOf(c, 'beat');
  assert.deepEqual([a.title, a.label, a.good], ['Tormenta en el valle', 'Aterrizar a ciegas', true]);
  assert.equal(a.txt, 'La nave se posa a cien metros del campamento, guiada solo por las linternas.');
  assert.deepEqual(a.fx, ['+2 puntos de avance para la alianza.']);
  assert.equal(answerOf(c, 'event'), null);
  // sobrevive a recargar la partida; lo que no cuadra se descarta
  let sh = normShip(JSON.parse(JSON.stringify(s.ship)));
  assert.deepEqual(sh.contract.answer, a);
  sh = normShip(JSON.parse(JSON.stringify({ ...s.ship, contract: { ...c, answer: { ...a, kind: 'event' } } })));
  assert.equal(sh.contract.answer, undefined);
  sh = normShip(JSON.parse(JSON.stringify({ ...s.ship, contract: { ...c, answer: { ...a, fx: 'x' } } })));
  assert.equal(sh.contract.answer, undefined);
  // «Entendido» la cierra
  assert.equal(dismissAnswer(), true);
  assert.equal(answerOf(c, 'beat'), null);
  assert.equal(dismissAnswer(), false);
});

test('una señal nueva sustituye al resultado de la anterior', () => {
  const s = ready();
  const n = UMBRAL.finale;
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 } }), 'me');
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 }, crew: [['me', 0], ['u2', 60]] }), 'me');
  resolveBeat(1);
  assert.ok(answerOf(s.ship.contract, 'beat'));
  followChapter(snap({ n, quota: 180, story: { umbral: n - 1 }, crew: [['me', 0], ['u2', 120]] }), 'me');
  assert.equal(pendingBeat().title, 'Tormenta en el valle');
  assert.equal(answerOf(s.ship.contract, 'beat'), null);
});

test('la alerta «Señal» del botón Spaceship: encendida con una señal del capítulo por contestar, apagada al contestarla o perderla', () => {
  ready();
  assert.equal(pendingSignal(), null);   // sin misión
  followChapter(snap(), 'me');
  assert.equal(pendingSignal(), null);
  followChapter(snap({ crew: [['me', 0], ['u2', 60]] }), 'me');
  assert.equal(pendingSignal().title, 'Una montaña de agua');
  resolveBeat(1);
  assert.equal(pendingSignal(), null);
  // el capítulo termina sin contestarla: se pierde y la alerta se apaga
  const s = ready();
  followChapter(snap(), 'me');
  followChapter(snap({ crew: [['me', 0], ['u2', 60]] }), 'me');
  assert.ok(pendingSignal());
  followChapter(snap({ status: 'done', story: { umbral: 1 }, doneAt: Date.now(), crew: [['me', 0], ['u2', 120]] }), 'me');
  assert.equal(s.ship.contract, null);
  assert.equal(pendingSignal(), null);
});

test('la señal sin contestar se pierde al terminar; la que tocaría al terminar ya no llega', () => {
  let s = ready();
  followChapter(snap({ crew: [['me', 0], ['u2', 60]] }), 'me');
  followChapter(snap({ status: 'done', story: { umbral: 1 }, doneAt: Date.now(), crew: [['me', 0], ['u2', 120]] }), 'me');
  assert.equal(s.ship.contract, null);
  assert.ok(s.ship.log.at(-1).lines.includes('La señal «Una montaña de agua» se quedó sin respuesta.'));
  s = ready();
  followChapter(snap(), 'me');
  followChapter(snap({ status: 'done', story: { umbral: 1 }, doneAt: Date.now(), crew: [['me', 0], ['u2', 120]] }), 'me');
  assert.ok(!s.ship.log.some((x) => /^Señal en el capítulo/.test(x.title)));
  assert.ok(!s.ship.log.at(-1).lines.some((l) => /sin respuesta/.test(l)));
});

test('El hielo se cierra: una noche sin avance pierdes un 10 % de tu parte, no de la de todos', () => {
  const s = ready();
  followChapter(snap({ n: 2, story: { umbral: 1 } }), 'me');
  const c = s.ship.contract;
  c.progress = 20;
  missionNight('2026-11-15');
  assert.equal(c.progress, 14);   // 10 % de 60
  assert.equal(s.ship.log.at(-1).title, 'El hielo se cierra: tu avance retrocede 6 puntos');
});

test('Escucha paciente y Cada pulso cuenta hacen lo de Ruta de hábitos y Ventana de lanzamiento', () => {
  const day = '2026-11-14';
  assert.equal(traitMult({ traits: ['listen'] }, { kind: 'habit' }, day), 1.5);
  assert.equal(traitMult({ traits: ['listen'] }, { kind: 'task' }, day), 0.5);
  assert.equal(traitMult({ traits: ['pulse'], daily: {} }, { kind: 'task' }, day), 2);
  assert.equal(traitMult({ traits: ['pulse'], daily: { [day]: 1 } }, { kind: 'task' }, day), 1);
});

test('Cada tonelada cuenta: un impacto sin bloquear se lleva 1 material, con el nombre de la regla', () => {
  const s = ready();
  followChapter(snap({ n: 3, story: { umbral: 2 } }), 'me');
  const c = s.ship.contract;
  c.reward.mats = { ale: 2 };
  followChapter(snap({ n: 3, story: { umbral: 2 }, crew: [['me', 0], ['u2', 10]] }), 'me');
  assert.equal(c.hits, 1);
  assert.equal(c.reward.mats.ale, 1);
  assert.ok(s.ship.log.some((x) => x.lines?.some((l) => /^Cada tonelada cuenta: se pierde 1 /.test(l))));
});

test('la partida guarda las señales; lo inválido se descarta, y un capítulo de antes no tiene', () => {
  const s = ready();
  followChapter(snap({ crew: [['me', 0], ['u2', 60]] }), 'me');
  let sh = normShip(JSON.parse(JSON.stringify(s.ship)));
  assert.equal(sh.contract.beats, 1);
  assert.equal(sh.contract.beat, 0);
  assert.deepEqual(sh.contract.traits, ['horizon']);
  assert.equal(sh.contract.strikes, 9);
  sh = normShip(JSON.parse(JSON.stringify({ ...s.ship, contract: { ...s.ship.contract, beats: 5, beat: 3 } })));
  assert.equal(sh.contract.beats, undefined);
  assert.equal(sh.contract.beat, undefined);
  sh = normShip(JSON.parse(JSON.stringify({ ...s.ship, contract: { ...s.ship.contract, beat: 1 } })));
  assert.equal(sh.contract.beats, 1);
  assert.equal(sh.contract.beat, undefined);
  // un capítulo que salió antes del cambio, sin `beats`: nunca le llegan señales
  const t = ready();
  followChapter(snap(), 'me');
  delete t.ship.contract.beats;
  followChapter(snap({ crew: [['me', 0], ['u2', 100]] }), 'me');
  assert.equal(pendingBeat(), null);
  assert.ok(!t.ship.log.some((x) => /^Señal en el capítulo/.test(x.title)));
});

test('las señales están en el catálogo de misiones, para encontrarlas desde el contrato', () => {
  for (const sys of PLAYABLE) for (const ch of chaptersOf(sys)) assert.equal(MISSION_BY_ID[ch.id].events, ch.events);
});

// Canopo: la misma foto, en su sistema.
const canopo = () => { const s = ready(); s.ship.system = 'canopo'; return s; };
const csnap = (o = {}) => { const x = snap(o); x.mine.system = 'canopo'; x.story = o.story || {}; return x; };

test('Canopo: el final sale con sus dos reglas, Escudos restringidos y Arena en los motores', () => {
  const s = canopo(), n = SYSTEMS.canopo.finale;
  followChapter(csnap({ n, quota: 180, story: { canopo: n - 1 } }), 'me');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['restricted', 'sand']);
  assert.equal(shieldGap(c), 6);
  c.heavy = false;
  assert.equal(hitOf(c), 14);   // 9 × 1,5, redondeado
  const lines = s.ship.log.at(-1).lines;
  assert.ok(lines.includes('Regla del capítulo: Escudos restringidos. Tras bloquear, el escudo deja pasar 6 impactos en vez de 3.'));
  assert.ok(lines.some((l) => /^Regla del capítulo: Arena en los motores\./.test(l)));
  // ni Moral alta las anula
  assert.deepEqual(badTraits(c), []);
});

test('Canopo: Puerto en llamas cuenta los días desde la salida del capítulo', () => {
  const s = canopo();
  followChapter(csnap({ n: 3, story: { canopo: 2 } }), 'me');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['port']);
  addEffort(10, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  assert.equal(c.progress, 15);
  addEffort(10, '2026-11-15', {}, { kind: 'task', diff: 'normal' });
  assert.equal(c.progress, 27.5);
});

// Zeta Reticuli: la misma foto, en su sistema.
const zeta = () => { const s = ready(); s.ship.system = 'zeta'; return s; };
const zsnap = (o = {}) => { const x = snap(o); x.mine.system = 'zeta'; x.story = o.story || {}; return x; };

test('Zeta Reticuli: el final sale con sus dos reglas, y la cuenta atrás corre desde la salida', () => {
  const s = zeta(), n = SYSTEMS.zeta.finale;
  followChapter(zsnap({ n, quota: 180, story: { zeta: n - 1 } }), 'me');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['countdown', 'gear']);
  const lines = s.ship.log.at(-1).lines;
  assert.ok(lines.some((l) => /^Regla del capítulo: El reactor cuenta los minutos\./.test(l)));
  assert.ok(lines.some((l) => /^Regla del capítulo: Algo en el tren de aterrizaje\./.test(l)));
  c.heavy = false;
  assert.equal(hitOf(c), 14);   // 9 × 1,5, redondeado
  addEffort(10, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  assert.equal(c.progress, 15);
  addEffort(10, '2026-11-15', {}, { kind: 'task', diff: 'normal' });
  assert.equal(c.progress, 27.5);
  assert.deepEqual(badTraits(c), []);
});

test('Zeta Reticuli: Tormentas de Brumal resta las caídas de tu parte, lo dice con su nombre y deshacer lo devuelve', () => {
  const s = zeta();
  followChapter(zsnap({ n: 3, story: { zeta: 2 } }), 'me');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['brumal']);
  addEffort(10, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  assert.equal(c.progress, 10);
  const h = { id: 'n', type: 'neg', diff: 'hard', areas: [], log: {} };
  tapNeg(h, '2026-11-14');
  assert.equal(c.progress, 8);
  assert.deepEqual(pointsToSend(zsnap({ n: 3, story: { zeta: 2 } }), 'me'), { tripId: 't1', points: 8 });   // lo que envías baja
  assert.match(negText(null, h.g['2026-11-14'].storm.at(-1)), /−2 a la misión por la regla «Tormentas de Brumal»/);
  untapNeg(h, '2026-11-14');
  assert.equal(c.progress, 10);
});

// Betelgeuse: la misma foto, en su sistema.
const betel = () => { const s = ready(); s.ship.system = 'betelgeuse'; return s; };
const bsnap = (o = {}) => { const x = snap(o); x.mine.system = 'betelgeuse'; x.story = o.story || {}; return x; };

test('Betelgeuse: el final sale con sus dos reglas, Patrullas de Aldane y El resplandor', () => {
  const s = betel(), n = SYSTEMS.betelgeuse.finale;
  followChapter(bsnap({ n, quota: 180, story: { betelgeuse: n - 1 } }), 'me');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['patrols', 'glare']);
  assert.equal(heavyP(c), HEAVY_P_ART);
  assert.equal(shieldGap(c), 6);
  const lines = s.ship.log.at(-1).lines;
  assert.ok(lines.some((l) => /^Regla del capítulo: Patrullas de Aldane\./.test(l)));
  assert.ok(lines.some((l) => /^Regla del capítulo: El resplandor\./.test(l)));
  assert.deepEqual(badTraits(c), []);
});

test('Betelgeuse: Lo que queda en Trigal da +1 material cada 15 puntos de tu avance, y deshacer no lo repite', () => {
  const s = betel();
  followChapter(bsnap({ n: 6, story: { betelgeuse: 5 } }), 'me');
  const c = s.ship.contract;
  assert.deepEqual(c.traits, ['salvage']);
  const mats = () => Object.values(c.reward.mats).reduce((a, b) => a + b, 0), before = mats();
  addEffort(14, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  assert.equal(mats(), before);
  addEffort(2, '2026-11-14', {}, { kind: 'task', diff: 'normal' });   // 16: cruza 15
  assert.equal(mats(), before + 1);
  assert.equal(c.vein, 1);
  assert.match(s.ship.log.at(-1).title, /^Lo que queda en Trigal: \+1 /);
});

// Aquerón: el final es una carrera entre dos versiones, así que las dos juegan igual.
const aqueron = () => { const s = ready(); s.ship.system = 'aqueron'; return s; };
const race = (ending) => { const x = snap({ n: 8, quota: 180 }); Object.assign(x.mine, { system: 'aqueron', ending }); x.story = { aqueron: 7 }; return x; };
const asOf = (k) => TRAITS[k].as || k;
const shape = (ch) => ch.events.map((e) => [e.at, e.opts.map((o) => JSON.stringify([o.role || null, o.fx || null, o.chance && { ...o.chance, okTxt: 0, koTxt: 0 }]))]);

test('Aquerón: las dos versiones del final traen las mismas reglas con otro nombre, y señales que pesan lo mismo', () => {
  const [a, b] = SYSTEMS.aqueron.endings;
  assert.notDeepEqual(a.traits, b.traits);
  assert.deepEqual(a.traits.map(asOf), b.traits.map(asOf));
  assert.deepEqual(shape(a), shape(b));
});

test('Aquerón: cada grupo del final sale con las reglas de su versión', () => {
  for (const [ending, traits] of [['sellar', ['mimicry', 'lastcoin']], ['abrir', ['farshore', 'names']]]) {
    const s = aqueron();
    assert.equal(followChapter(race(ending), 'me'), 'go');
    const c = s.ship.contract;
    assert.equal(c.mid, 'aq-h08-' + ending);
    assert.deepEqual(c.traits, traits);
    assert.equal(heavyP(c), HEAVY_P_ART);
    assert.equal(shieldGap(c), 6);
    assert.equal(c.beats, 0);
    assert.deepEqual(badTraits(c), []);
  }
});
