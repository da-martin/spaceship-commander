// La cantina y la cocina (docs/plan-cantina.md, fases 1 y 2): quién habla, qué cuesta y que no se
// repita, no cobre dos veces ni dé nada a cambio.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, ROLES } from '../public/js/config.js';
import { CANTINAS, cantinaOpen, galleyToday, galleyWhere, noteWin, orderRound, peopleToday, roundPrice, roundToday, visitGalley } from '../public/js/core/cantina.js';
import { GALLEY_LINES, GALLEY_PEOPLE } from '../public/js/cantina/cocina.js';
import { MISSION_RUMORS } from '../public/js/cantina/rumores.js';
import { finishIfDone } from '../public/js/core/ship.js';
import { MISSIONS } from '../public/js/missions.js';
import { normCantina, normState, setState, state } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { addDays } from '../public/js/util.js';
import { clock, clone, fresh, restore, seed } from './helpers.js';

const T = '2026-12-26', H = 36e5;
beforeEach(() => { clock(T + 'T10:00:00'); seed(); });
afterEach(restore);

const STORIES = Object.values(CANTINAS).flatMap((c) => c.stories);
const RUMORS = Object.values(MISSION_RUMORS).flat();
const isRumor = (id) => RUMORS.some((r) => r.id === id);
const run = () => ({ id: 'c1', kind: 'open', mid: 'min-draga', topic: 'Minería', quota: 10, progress: 0, acceptedAt: Date.now(), acceptedOn: T, reward: { mc: 50, mats: {} } });
const jump = (to = 'zeta') => ({ id: 'j1', kind: 'jump', to, acceptedAt: Date.now(), endsAt: Date.now() + 24 * H });
const hand = (role = 'medic', name = 'Lina Reyes') => ({ id: 'm-' + role, name, role, lv: 1, xp: 0, wage: 90, until: addDays(T, 5) });
const days = (n) => Array.from({ length: n }, (_, i) => addDays(T, i));

/* ---------- los textos ---------- */
test('los textos: ids únicos, cada historia con su parroquiano y rumores para cada tipo de misión', () => {
  const ids = [...STORIES, ...RUMORS, ...GALLEY_LINES].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z]+-\d\d$/);
  for (const c of Object.values(CANTINAS)) {
    assert.ok(Object.hasOwn(SYSTEMS, c.id) && SYSTEMS[c.id].port, c.id);
    assert.equal(c.people.length, 3);
    assert.ok(c.price > 0 && c.scene.length && c.free.length);
    for (const s of c.stories) assert.ok(c.people.some((p) => p.id === s.who), s.id);
    for (const p of c.people) assert.equal(c.stories.filter((s) => s.who === p.id).length, 12, p.id);
  }
  assert.deepEqual(Object.keys(MISSION_RUMORS).sort(), [...new Set(MISSIONS.map((m) => m.topic))].sort());
  for (const [k, l] of Object.entries(MISSION_RUMORS)) assert.equal(l.length, 3, k);
});

test('la cocina: 60 frases, cada una de alguien, y en cada situación también sin contratados', () => {
  const n = (f) => GALLEY_LINES.filter(f).length;
  assert.deepEqual(['mission', 'jump', 'aqueron'].map((at) => n((x) => x.at === at)), [25, 18, 17]);
  for (const x of GALLEY_LINES) {
    assert.ok(x.who === 'crew' || Object.hasOwn(GALLEY_PEOPLE, x.who), x.id);
    assert.ok(['mission', 'jump', 'aqueron'].includes(x.at), x.id);
    if (x.role) assert.ok(x.who === 'crew' && Object.hasOwn(ROLES, x.role), x.id);
  }
  for (const at of ['mission', 'jump', 'aqueron']) assert.ok(n((x) => x.at === at && x.who !== 'crew') >= 13, at);
});

test('las frases de Aquerón no adelantan sus capítulos ni dependen del final que se elija', () => {
  // lo que buscan los tests del catálogo (test/aqueron.test.js), y lo que cambia al sellar o abrir
  const spoiler = /diario|naves|cementerio|\bvoz\b|voces|contest|moneda|óbolo|horas que faltan|taquilla|esclusa|barquero|baliza|\biria\b|marea lenta|\brío\b|orilla|radio|señal\b|polvo/i;
  for (const x of GALLEY_LINES.filter((l) => l.at === 'aqueron')) assert.doesNotMatch(x.text, spoiler, x.id);
});

test('nadie nombra Aquerón ni destripa capítulos', () => {
  const spoiler = /aquer[oó]n|barquero|moneda|óbolo|cuenta atrás|\bilse\b|\biria\b|marea lenta|brumal|querencia|\bhondos\b|vedran|morcai/i;
  const texts = [...STORIES.flatMap((s) => [s.text, s.more?.ask, s.more?.text]), ...RUMORS.map((r) => r.text), ...GALLEY_LINES.map((x) => x.text),
    ...Object.values(CANTINAS).flatMap((c) => [...c.scene, ...c.free])].filter(Boolean);
  for (const t of texts) assert.doesNotMatch(t, spoiler);
});

/* ---------- dónde está cada una ---------- */
test('en el puerto del Sistema Madre, la cantina; fuera, la cocina; nunca las dos', () => {
  const s = fresh();
  assert.deepEqual([cantinaOpen(), galleyWhere()], [true, null]);
  s.ship.contract = { id: 'r', kind: 'refit', from: 'faro', to: 'halcon', acceptedAt: Date.now(), endsAt: Date.now() + 48 * H };
  assert.deepEqual([cantinaOpen(), galleyWhere()], [true, null], 'cambiando de casco');
  s.ship.contract = run();
  assert.deepEqual([cantinaOpen(), galleyWhere()], [false, 'mission']);
  s.ship.contract = jump();
  assert.deepEqual([cantinaOpen(), galleyWhere()], [false, 'jump']);
});

test('en los demás puertos aún no hay cantina; en Aquerón, solo cocina, en misión o no', () => {
  const s = fresh();
  s.ship.system = 'canopo';
  assert.deepEqual([cantinaOpen(), galleyWhere()], [false, null]);
  assert.equal(orderRound(), null);
  s.ship.system = 'aqueron';
  for (const c of [null, run()]) { s.ship.contract = c; assert.deepEqual([cantinaOpen(), galleyWhere()], [false, 'aqueron']); }
  s.ship.contract = jump('madre');
  assert.equal(galleyWhere(), 'jump');
});

/* ---------- la cantina ---------- */
test('cada día hay dos, los mismos para cualquier partida, y con los días salen los tres', () => {
  fresh();
  const mine = days(60).map((d) => peopleToday(d).map((p) => p.id));
  fresh({ wallet: { mc: 900 } }).ship.cantina.heard = ['nela-01', 'pia-03'];
  assert.deepEqual(days(60).map((d) => peopleToday(d).map((p) => p.id)), mine);
  for (const p of mine) assert.equal(new Set(p).size, 2);
  for (const id of ['nela', 'evaristo', 'pia']) assert.ok(mine.filter((p) => p.includes(id)).length > 25, id);
});

test('la ronda: 5 ¢ una vez al día, en Contabilidad, y nada más cambia', () => {
  const s = fresh({ wallet: { mc: 100 } });
  const before = clone(s);
  assert.equal(roundToday(), null);
  assert.deepEqual(roundPrice(), { mc: 5, free: false });
  const r = orderRound();
  assert.equal(r.told.length, 2);
  assert.deepEqual(r.told.map((t) => t.who.id), peopleToday().map((p) => p.id));
  assert.equal(s.wallet.mc, 95);
  assert.deepEqual(s.ship.books.days[T], { in: {}, out: { cantina: 5 } });
  assert.ok(BOOKS.out.cantina);
  // otra vez, y tras guardar y recargar: lo mismo, sin cobrar
  assert.deepEqual(orderRound(), r);
  setState(normState(clone(state)));
  assert.deepEqual(roundToday(), r);
  assert.deepEqual(orderRound(), r);
  assert.equal(state.wallet.mc, 95);
  const rest = clone(s);
  for (const x of [before, rest]) { delete x.ship.cantina; delete x.ship.books; delete x.wallet.mc; }
  assert.deepEqual(rest, before);
});

test('sin ¢ para la ronda invita la casa: no se cobra nada y se oye lo mismo', () => {
  const told = (mc) => { fresh({ wallet: { mc } }); return orderRound().told; };
  const paid = told(5);
  assert.equal(state.wallet.mc, 0);
  assert.deepEqual(told(4), paid);
  assert.equal(state.wallet.mc, 4);
  assert.deepEqual(state.ship.books.days, {});
  const r = roundToday();
  assert.ok(r.free && CANTINAS.madre.free.includes(r.freeTxt));
});

test('la ronda de un puerto sigue pagada al volver el mismo día, y al día siguiente ya no', () => {
  const s = fresh({ wallet: { mc: 100 } });
  const r = orderRound();
  s.ship.contract = jump(); visitGalley();
  s.ship.contract = null; s.ship.system = 'canopo';
  assert.equal(roundToday(), null);
  s.ship.system = 'madre';
  assert.deepEqual(orderRound(), r);
  assert.equal(s.wallet.mc, 95);
  assert.equal(roundToday(addDays(T, 1)), null);
  orderRound(addDays(T, 1));
  assert.equal(s.wallet.mc, 90);
});

test('no se repite una historia hasta haberlas oído todas; después, la de hace más tiempo', () => {
  const s = fresh({ wallet: { mc: 1e4 } });
  const heard = { nela: [], evaristo: [], pia: [] };
  for (const d of days(120)) for (const t of orderRound(d).told) heard[t.who.id].push(t.id);
  for (const [who, l] of Object.entries(heard)) {
    const all = CANTINAS.madre.stories.filter((x) => x.who === who).map((x) => x.id);
    assert.deepEqual(l.slice(0, 12), all, who);
    assert.deepEqual(l.slice(12, 24), all, who + ', segunda vuelta');
  }
  assert.equal(s.ship.cantina.heard.length, 36);
});

/* ---------- rumores ---------- */
test('una misión completada se comenta una vez, en lugar de una de las dos historias', () => {
  const s = fresh({ wallet: { mc: 100 } });
  s.ship.contract = { ...run(), progress: 10 };
  assert.equal(finishIfDone(), true);
  assert.deepEqual(s.ship.cantina.events, [{ k: 'mission', topic: 'Minería', day: T }]);
  const ids = orderRound().told.map((t) => t.id);
  assert.equal(ids.filter(isRumor).length, 1);
  assert.ok(MISSION_RUMORS['Minería'].some((r) => ids.includes(r.id)));
  assert.deepEqual(s.ship.cantina.events, []);
  assert.equal(orderRound(addDays(T, 1)).told.filter((t) => isRumor(t.id)).length, 0);
});

test('como mucho un rumor al día, primero de lo más reciente, y nada de hace más de 7 días', () => {
  const s = fresh({ wallet: { mc: 100 } });
  noteWin({ topic: 'Rescate' }, addDays(T, -7));
  noteWin({ topic: 'Patrulla' }, addDays(T, -6));
  noteWin({ topic: 'Escolta' }, T);
  const topic = (d) => orderRound(d).told.filter((t) => isRumor(t.id)).map((t) => Object.keys(MISSION_RUMORS).find((k) => MISSION_RUMORS[k].some((r) => r.id === t.id)));
  assert.deepEqual(topic(T), ['Escolta']);
  assert.deepEqual(s.ship.cantina.events.map((e) => e.topic), ['Patrulla']);
  assert.deepEqual(topic(addDays(T, 1)), []);   // la patrulla ya es de hace 7 días
});

test('no se comentan los capítulos, ni lo de Aquerón, ni las misiones que no salieron', () => {
  const s = fresh();
  noteWin({ topic: 'Rescate', story: true });
  s.ship.system = 'aqueron'; noteWin({ topic: 'Exploración' });
  s.ship.system = 'madre'; s.ship.contract = { ...run(), progress: 9 };
  assert.equal(finishIfDone(), false);
  assert.deepEqual(s.ship.cantina.events, []);
});

/* ---------- la cocina ---------- */
test('la cocina: una frase al día por situación, gratis y sin tocar nada más', () => {
  const s = fresh({ wallet: { mc: 100 } });
  s.ship.contract = run();
  const before = clone(s);
  assert.equal(galleyToday(), null);
  const a = visitGalley();
  assert.ok(a.text && a.name);
  s.ship.contract = { ...run(), id: 'c2' };   // otra misión el mismo día
  assert.deepEqual(visitGalley(), a);
  setState(normState(clone(state)));
  state.ship.contract = jump();
  assert.equal(galleyToday(), null);
  const b = visitGalley();
  assert.notEqual(b.id, a.id);
  state.ship.contract = run();
  assert.deepEqual(galleyToday(), a);
  assert.equal(galleyToday(addDays(T, 1)), null);
  const rest = clone(s);
  for (const x of [before, rest]) { delete x.ship.cantina; delete x.ship.contract; }
  assert.deepEqual(rest, before);
});

test('en Aquerón hay una frase al día, la misma al empezar y acabar una misión, y otra al zarpar', () => {
  const s = fresh();
  s.ship.contract = jump('aqueron');
  const a = visitGalley();
  s.ship.system = 'aqueron'; s.ship.contract = null;
  assert.equal(galleyToday(), null);
  const b = visitGalley();
  assert.equal(GALLEY_LINES.find((x) => x.id === b.id).at, 'aqueron');
  s.ship.contract = run();
  setState(normState(clone(state)));
  assert.deepEqual(visitGalley(), b);
  state.ship.contract = jump('madre');
  assert.deepEqual(galleyToday(), a);
});

test('sin contratados siempre habla alguien, y nunca con una frase de contratado', () => {
  const s = fresh();
  for (const [at, c, sys] of [['mission', run(), 'madre'], ['jump', jump(), 'madre'], ['aqueron', null, 'aqueron']]) {
    s.ship.system = sys; s.ship.contract = c; s.ship.cantina = normCantina();
    const can = GALLEY_LINES.filter((x) => x.at === at && x.who !== 'crew').map((x) => x.id);
    const ids = days(can.length * 2).map((d) => { const g = visitGalley(d); assert.equal(g.role, null); return g.id; });
    assert.deepEqual(ids.slice(0, can.length).toSorted(), can.toSorted(), at);
    assert.deepEqual(ids.slice(can.length), ids.slice(0, can.length), at + ', segunda vuelta');
  }
});

test('con contratados, hablan ellos más o menos la mitad de las veces, con su nombre y su rol', () => {
  const s = fresh();
  s.ship.crew = [hand('medic', 'Lina Reyes')]; s.ship.contract = run();
  let n = 0;
  for (const d of days(200)) {
    s.ship.cantina = normCantina();
    const g = visitGalley(d);
    if (g.role) { n++; assert.deepEqual([g.name, g.role], ['Lina Reyes', 'medic']); }
    assert.notEqual(g.id, 'contrato-01');   // esa es de Ingeniería
  }
  assert.ok(n > 70 && n < 130, String(n));
  // si se marcha ese día, lo que dijo sigue siendo suyo
  s.ship.crew = [hand('engineer', 'Kofi Santos')];
  s.ship.cantina = normCantina({ heard: GALLEY_LINES.filter((x) => x.id !== 'contrato-01').map((x) => x.id) });
  assert.equal(visitGalley().name, 'Kofi Santos');
  s.ship.crew = [];
  setState(normState(clone(state)));
  assert.deepEqual([galleyToday().id, galleyToday().name], ['contrato-01', 'Kofi Santos']);
});

/* ---------- la partida ---------- */
test('una partida de antes empieza sin nada oído, y lo que no vale se descarta', () => {
  const empty = { heard: [], day: null, rounds: {}, galley: {}, events: [] };
  assert.deepEqual(normState({}).ship.cantina, empty);
  assert.deepEqual(normCantina('x'), empty);
  assert.deepEqual(normCantina({ heard: ['nela-01', 'nela-01', '"><b>', 3], day: 'ayer', rounds: { madre: { told: [{ who: 'nela', id: 'nela-01' }, { who: '<i>' }] }, marte: { told: [] } },
    galley: { mission: { id: 'contrato-02', name: 'Ana', role: 'nadie' }, jump: 7 }, events: [{ k: 'mission', topic: 'Rescate', day: T }, { k: 'otro', day: T }, null] }),
  { heard: ['nela-01'], day: null, rounds: { madre: { free: false, told: [{ who: 'nela', id: 'nela-01' }] } }, galley: { mission: { id: 'contrato-02' } }, events: [{ k: 'mission', topic: 'Rescate', day: T }] });
});

test('una ronda guardada con textos que ya no existen no rompe nada', () => {
  const s = fresh();
  s.ship.cantina = normCantina({ day: T, rounds: { madre: { told: [{ who: 'nela', id: 'nela-99' }, { who: 'pia', id: 'pia-01' }] } }, galley: { mission: { id: 'tizon-99' } } });
  assert.deepEqual(roundToday().told.map((t) => t.id), ['pia-01']);
  s.ship.contract = run();
  assert.equal(galleyToday(), null);
  assert.ok(visitGalley());
});
