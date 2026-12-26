// La cantina y la cocina (docs/plan-cantina.md, fases 1 a 3): quién habla, qué cuesta y que no se
// repita, no cobre dos veces ni dé nada a cambio.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, CREW_FIRST, CREW_LAST, ROLES, UPDATES } from '../public/js/config.js';
import { CANTINAS, askSignal, canTell, cantinaOpen, galleyToday, galleyWhere, noteWin, orderRound, peopleToday, roundPrice, roundToday, signalAsk, signalOpen, signalSaid, visitGalley } from '../public/js/core/cantina.js';
import { GALLEY_LINES, GALLEY_PEOPLE } from '../public/js/cantina/cocina.js';
import { EVENT_RUMORS, MISSION_RUMORS } from '../public/js/cantina/rumores.js';
import { SIGNAL_ANSWERS, SIGNAL_ASK } from '../public/js/cantina/senal.js';
import { followChapter } from '../public/js/core/chapters.js';
import { adoptFlag } from '../public/js/core/flagship.js';
import { cancelRefit, finishRefit } from '../public/js/core/refit.js';
import { finishIfDone } from '../public/js/core/ship.js';
import { arrive } from '../public/js/core/travel.js';
import { MISSIONS } from '../public/js/missions.js';
import { normCantina, normLog, normState, setState, state } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { addDays } from '../public/js/util.js';
import { clock, clone, fresh, restore, seed } from './helpers.js';

const T = '2026-12-26', H = 36e5;
beforeEach(() => { clock(T + 'T10:00:00'); seed(); });
afterEach(restore);

const STORIES = Object.values(CANTINAS).flatMap((c) => c.stories);
const RUMORS = [...Object.values(MISSION_RUMORS), ...Object.values(EVENT_RUMORS)].flat();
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
    for (const p of c.people) assert.equal(c.stories.filter((s) => s.who === p.id).length, c.id === 'madre' ? 12 : 15, p.id);
  }
  assert.deepEqual(Object.keys(MISSION_RUMORS).sort(), [...new Set(MISSIONS.map((m) => m.topic))].sort());
  for (const [k, l] of Object.entries(MISSION_RUMORS)) assert.equal(l.length, 3, k);
});

test('la cocina: 91 frases, cada una de alguien, y en cada situación también sin contratados', () => {
  const n = (f) => GALLEY_LINES.filter(f).length;
  assert.deepEqual(['mission', 'jump', 'aqueron'].map((at) => n((x) => x.at === at)), [51, 23, 17]);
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
  const spoiler = /aquer[oó]n|barquero|moneda|óbolo|cuenta atrás|\bilse\b|\biria\b|marea lenta|\bhondos\b/i;
  const texts = [...STORIES.flatMap((s) => [s.text, s.more?.ask, s.more?.text]), ...RUMORS.map((r) => r.text), ...GALLEY_LINES.map((x) => x.text),
    ...Object.values(CANTINAS).flatMap((c) => [...c.scene, ...c.free])].filter(Boolean);
  for (const t of texts) assert.doesNotMatch(t, spoiler);
});

test('Betelgeuse: sin haberlo vivido no se cuenta nada de los capítulos, y nunca lo que solo sabe la nave', () => {
  const said = (s) => [s.text, s.more?.ask, s.more?.text].filter(Boolean).join(' ');
  for (const s of CANTINAS.betelgeuse.stories) {
    assert.doesNotMatch(said(s), /trigal|rojal|moret|cápsula|nacieron|han nacido/i, s.id);
    if (!s.from) assert.doesNotMatch(said(s), /carguero|asilo|llamarada|canción|inspectores|\bcuna\b/i, s.id);
  }
});

test('Umbral: Querencia, Krohn y los demás, solo tras su capítulo; de los pulsos de la Sima no habla nadie', () => {
  const said = (s) => [s.text, s.more?.ask, s.more?.text].filter(Boolean).join(' ');
  const since = [[1, /mundo de agua/i], [2, /krohn/i], [3, /rozar/i], [5, /querencia/i], [6, /reloj de a bordo/i]];
  for (const s of STORIES) {
    assert.doesNotMatch(said(s), /pulsos|gravímetro/i, s.id);
    for (const [n, re] of since) if (re.test(said(s))) assert.ok(CANTINAS.umbral.stories.includes(s) && s.from >= n, s.id);
  }
});

test('Zeta Reticuli: Cefeo, la gata y Alba, solo tras su capítulo; de lo que hay bajo las tormentas no habla nadie', () => {
  const said = (s) => [s.text, s.more?.ask, s.more?.text].filter(Boolean).join(' ');
  const since = [[1, /cefeo|\bgata\b/i], [6, /colonia alba/i], [7, /ceras/i], [9, /mapas nuevos|baja una luna/i]];
  for (const s of STORIES) {
    assert.doesNotMatch(said(s), /ovalad|casco antiguo|\bnido\b|advertencia|\bniña\b/i, s.id);
    if (/brumal/i.test(said(s))) assert.ok(CANTINAS.zeta.stories.includes(s), s.id);
    for (const [n, re] of since) if (re.test(said(s))) assert.ok(CANTINAS.zeta.stories.includes(s) && s.from >= n, s.id);
  }
});

test('Canopo: el asalto, la sierra y lo demás, solo tras su capítulo; lo que descubre la nave no lo cuenta nadie', () => {
  const said = (s) => [s.text, s.more?.ask, s.more?.text].filter(Boolean).join(' ');
  const since = [[1, /ilara/i], [2, /cosechadora/i], [3, /asalto/i], [4, /sierra/i], [8, /oriane/i], [9, /calima|agua es gratis|cuánto me debes/i]];
  for (const s of STORIES) {
    assert.doesNotMatch(said(s), /precinto|desguace|sabotea|ocrita|llamados/i, s.id);
    if (/vedran|morcai|tamesh/i.test(said(s))) assert.ok(CANTINAS.canopo.stories.includes(s), s.id);
    for (const [n, re] of since) if (re.test(said(s))) assert.ok(CANTINAS.canopo.stories.includes(s) && s.from >= n, s.id);
  }
});

test('cada sistema, con sus nombres: sin repetir los de los tripulantes contratados, y con los ids de siempre', () => {
  const names = (k) => Object.fromEntries(Object.values(CANTINAS).map((c) => [c.id, c.people.map((p) => p[k])]));
  assert.deepEqual(names('name'), { madre: ['Nela', 'Julián', 'Pía'], betelgeuse: ['Rin', 'Niko', 'Dren'], umbral: ['Maren', 'Tove', 'Halvard'], zeta: ['Renko', 'Sorel', 'Kovac'], canopo: ['Naira', 'Levan', 'Samir'] });
  // los ids están en las partidas: si cambian, se repite lo ya oído
  assert.deepEqual(names('id'), { madre: ['nela', 'evaristo', 'pia'], betelgeuse: ['sabela', 'ovidio', 'dimas'], umbral: ['odalys', 'casilda', 'nicanor'], zeta: ['renko', 'leandra', 'jacinta'], canopo: ['tadea', 'baltasar', 'macario'] });
  for (const n of Object.values(names('name')).flat()) assert.ok(![...CREW_FIRST, ...CREW_LAST].includes(n), n);
});

test('el trasfondo: tres historias por vecino, repartidas entre las demás, en los cuatro sistemas con homenaje', () => {
  for (const c of Object.values(CANTINAS)) for (const p of c.people) {
    const ids = c.stories.filter((s) => s.who === p.id).map((s) => s.id), at = [13, 14, 15].map((n) => ids.indexOf(`${p.id}-${n}`));
    assert.deepEqual(at, c.id === 'madre' ? [-1, -1, -1] : p.id === 'dimas' ? [14, 5, 8] : [3, 6, 9], p.id);   // dimas-13 va tras un capítulo: al final, para no adelantarse a lo que caduca
  }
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

test('siempre hay un sitio abierto y solo uno: cantina en todos los puertos y, en Aquerón, cocina', () => {
  const s = fresh();
  for (const sys of Object.keys(SYSTEMS)) {
    s.ship.system = sys;
    for (const c of [null, run(), jump()]) {
      s.ship.contract = c;
      assert.equal(cantinaOpen(), !galleyWhere(), sys);
      assert.equal(cantinaOpen(), !c && SYSTEMS[sys].port, sys);
    }
  }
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

/* ---------- historias con límite de capítulo ---------- */
const lived = (...n) => [{ k: 'arrive', sys: 'betelgeuse', at: null }, ...n.map((i) => ({ k: 'done', sys: 'betelgeuse', n: i, at: null }))];
const at = (story, chronicle) => {
  const s = fresh({ wallet: { mc: 1e4 } });
  s.ship.system = 'betelgeuse'; s.ship.story = story ? { betelgeuse: story } : {}; s.ship.chronicle = chronicle;
  return s;
};
const can = () => CANTINAS.betelgeuse.stories.filter((x) => canTell(x, 'betelgeuse')).map((x) => x.id);
const TIED = CANTINAS.betelgeuse.stories.filter((x) => x.from || x.to);

test('los límites apuntan a capítulos que existen, y cada uno se abre antes de cerrarse', () => {
  for (const c of Object.values(CANTINAS)) for (const s of c.stories) {
    for (const n of [s.from, s.to]) if (n !== undefined) assert.ok(SYSTEMS[c.id].story[n - 1], s.id);
    if (s.from && s.to) assert.ok(s.from < s.to, s.id);
  }
  // cada persona empieza presentándose, y tiene bastante que contar sin haber vivido nada
  for (const c of Object.values(CANTINAS)) for (const p of c.people) {
    const l = c.stories.filter((s) => s.who === p.id);
    assert.ok(!l[0].from && !l[0].to, p.id);
    assert.ok(l.filter((s) => !s.from && !s.to).length >= 8, p.id);
  }
});

test('`from` pide haber vivido el capítulo, y `to` se cierra cuando la alianza lo termina', () => {
  at(0, lived());
  assert.deepEqual(can().filter((id) => TIED.some((x) => x.id === id)), ['ovidio-09']);
  at(5, lived(1, 2, 3, 4, 5));
  for (const id of ['sabela-11', 'ovidio-11', 'dimas-11']) assert.ok(can().includes(id), id);
  for (const id of ['ovidio-09', 'ovidio-10', 'sabela-10', 'dimas-10', 'sabela-12']) assert.ok(!can().includes(id), id);
  at(7, lived(1, 2, 3, 4, 5, 6, 7));
  assert.ok(!can().includes('sabela-11'));
});

test('quien entra en una alianza que va por delante oye solo lo que vale siempre', () => {
  at(10, lived());
  assert.deepEqual(can().filter((id) => TIED.some((x) => x.id === id)), []);
  const heard = days(60).flatMap((d) => orderRound(d).told.map((t) => t.id));
  assert.ok(!heard.some((id) => TIED.some((x) => x.id === id)));
  assert.equal(new Set(heard).size, 32);
});

test('primero se presentan, y después va lo de los capítulos, antes que lo demás', () => {
  at(5, lived(1, 2, 3, 4, 5));
  const by = { sabela: [], ovidio: [], dimas: [] };
  for (const d of days(20)) for (const t of orderRound(d).told) by[t.who.id].push(t.id);
  assert.deepEqual(by.sabela.slice(0, 3), ['sabela-01', 'sabela-11', 'sabela-02']);
  assert.deepEqual(by.ovidio.slice(0, 3), ['ovidio-01', 'ovidio-11', 'ovidio-02']);
  assert.deepEqual(by.dimas.slice(0, 3), ['dimas-01', 'dimas-11', 'dimas-13']);
});

test('lo que ya se ha contado hoy sigue ahí aunque el capítulo se termine entretanto', () => {
  const s = at(5, lived(1, 2, 3, 4, 5));
  s.ship.cantina.rounds = { betelgeuse: { free: false, told: [{ who: 'sabela', id: 'sabela-11' }] } }; s.ship.cantina.day = T;
  s.ship.story.betelgeuse = 7;
  assert.deepEqual(roundToday().told.map((t) => t.id), ['sabela-11']);
});

test('en Canopo el agua cuesta 15 ¢, y nada para quien ha vivido el capítulo 9', () => {
  const canopo = (mc, ...n) => {
    const s = fresh({ wallet: { mc } });
    s.ship.system = 'canopo'; s.ship.story = { canopo: 9 };
    s.ship.chronicle = n.map((i) => ({ k: 'done', sys: 'canopo', n: i, at: null }));
    return s;
  };
  // la alianza ya lo terminó, pero tú no lo has vivido: el precio no te destripa el final
  let s = canopo(100, 1, 8);
  assert.deepEqual(roundPrice(), { mc: 15, free: false });
  orderRound();
  assert.equal(s.wallet.mc, 85);
  assert.deepEqual(s.ship.books.days[T].out, { cantina: 15 });
  canopo(14);
  assert.deepEqual(roundPrice(), { mc: 15, free: true });
  for (const mc of [100, 0]) {
    s = canopo(mc, 9);
    assert.deepEqual(roundPrice(), { mc: 0, free: false });
    const r = orderRound();
    assert.deepEqual([r.told.length, r.free, r.freeTxt, s.wallet.mc], [2, false, null, mc]);
    assert.deepEqual(s.ship.books.days, {});
  }
});

test('cada puerto cobra su ronda el mismo día', () => {
  const s = fresh({ wallet: { mc: 100 } });
  orderRound(); s.ship.system = 'betelgeuse'; orderRound(); orderRound();
  assert.equal(s.wallet.mc, 90);
  assert.deepEqual(s.ship.books.days[T].out, { cantina: 10 });
  assert.deepEqual(Object.keys(s.ship.cantina.rounds), ['madre', 'betelgeuse']);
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

// los hechos que no son misiones: un capítulo, una llegada, un casco y la nave insignia
const gossip = (day = T) => orderRound(day).told.find((t) => isRumor(t.id)) || null;
const kind = (r) => r && Object.keys(EVENT_RUMORS).find((k) => EVENT_RUMORS[k].some((x) => x.id === r.id));
const facts = () => state.ship.cantina.events.map(({ day, ...e }) => e);
const trip = (system, chapter, crew) => (status) => ({ story: { [system]: status === 'done' ? chapter : chapter - 1 },
  mine: { id: 't1', system, chapter, quota: 60, status, departedAt: Date.now(), doneAt: Date.now(), crew } });
const ANA = { id: 'me', name: 'Ana', points: 30, left: false }, BEA = { id: 'b', name: 'Bea <i>', points: 30, left: false }, LEO = { id: 'l', name: 'Leo', points: 0, left: true };
const play = (system, chapter, crew) => {
  const s = fresh({ wallet: { mc: 1e4 } }), snap = trip(system, chapter, crew);
  s.ship.system = system; s.ship.story = { [system]: chapter - 1 };
  assert.equal(followChapter(snap('sailing'), 'me'), 'go');
  assert.equal(followChapter(snap('done'), 'me'), 'done');
  return s;
};

test('un capítulo en grupo se comenta, con el nombre de quien fue de verdad y sin {marcas}', () => {
  play('zeta', 1, [ANA, BEA, LEO]);
  assert.deepEqual(facts(), [{ k: 'chapter', who: ['Bea <i>'] }]);
  const seen = [];
  for (const d of days(4)) {
    noteWin({ story: true, mid: 'inventado' }, d);   // no es ningún capítulo: no se apunta
    state.ship.cantina.events = [{ k: 'chapter', who: ['Bea <i>'], day: d }];
    const g = gossip(d);
    assert.equal(kind(g), 'chapter');
    assert.doesNotMatch(g.text, /[{}]/);
    seen.push(g);
  }
  assert.equal(new Set(seen.map((g) => g.id)).size, 4);
  assert.equal(seen.filter((g) => g.text.includes('Bea <i>')).length, 2);
});

test('quien va solo no oye el nombre de nadie', () => {
  play('zeta', 1, [ANA]);
  assert.deepEqual(facts(), [{ k: 'chapter', who: [] }]);
  for (const d of days(6)) {
    state.ship.cantina.events = [{ k: 'chapter', who: [], day: d }];
    assert.ok(['cap-01', 'cap-04'].includes(gossip(d).id));
  }
});

test('ni los epílogos ni los capítulos de Aquerón se comentan', () => {
  play('zeta', SYSTEMS.zeta.story.length, [ANA, BEA]);
  assert.deepEqual(facts(), []);
  play('aqueron', 1, [ANA, BEA]);
  assert.deepEqual(facts(), []);
});

test('la primera llegada se comenta allí mismo; volver, no, y la de Aquerón, tampoco', () => {
  const s = fresh({ wallet: { mc: 1e4 } });
  const land = (to) => { s.ship.contract = { ...jump(to), days: 1, told: 1, endsAt: Date.now() - 1 }; assert.equal(arrive(), true); };
  land('betelgeuse');
  assert.deepEqual(facts(), [{ k: 'arrive', sys: 'betelgeuse' }]);
  s.ship.system = 'madre';
  assert.equal(gossip(), null);   // en otro puerto no viene a cuento, y no se gasta
  s.ship.system = 'betelgeuse';
  assert.equal(kind(gossip()), 'arrive');
  land('madre'); land('betelgeuse'); land('aqueron');
  assert.deepEqual(facts(), []);
});

test('el casco recién montado se comenta con su nombre, y solo si aún lo llevas', () => {
  const s = fresh({ wallet: { mc: 1e4 } });
  const refit = (to) => { s.ship.contract = { id: 'r', kind: 'refit', from: s.ship.hull, to, acceptedAt: Date.now() - 48 * H, endsAt: Date.now() - 1, hours: 24, paid: 0, told: 1, back: false }; };
  refit('sombra'); finishRefit(); refit('halcon'); finishRefit();
  assert.deepEqual(facts(), [{ k: 'hull', hull: 'halcon' }]);   // solo el último
  const g = gossip();
  assert.equal(kind(g), 'hull');
  assert.match(g.text, /el Halcón/);
  setState(normState(clone(state)));
  assert.equal(roundToday().told.find((t) => isRumor(t.id)).text, g.text);
  state.ship.hull = 'faro';   // lo de hoy no cambia al releerlo
  assert.equal(roundToday().told.find((t) => isRumor(t.id)).text, g.text);
  state.ship.cantina.events = [{ k: 'hull', hull: 'halcon', day: addDays(T, 1) }];
  assert.equal(gossip(addDays(T, 1)), null);
  // un cambio cancelado no se comenta
  state.ship.cantina.events = [];
  state.ship.contract = { id: 'r', kind: 'refit', from: 'faro', to: 'mantis', acceptedAt: Date.now() - H, endsAt: Date.now() + H, hours: 2, paid: 0, told: 1, back: false };
  cancelRefit(); state.ship.contract.endsAt = Date.now() - 1; finishRefit();
  assert.deepEqual(facts(), []);
});

test('la nave insignia se comenta al botarla, no al entrar en una alianza que ya la tiene', () => {
  const s = fresh({ wallet: { mc: 1e4 } });
  const snap = (launchedAt) => ({ alliance: { flagship: { launchedAt, arrivesAt: null, rooms: {} } } });
  adoptFlag(snap(1));
  assert.deepEqual(facts(), []);
  s.ship.flag = null;
  adoptFlag(snap(null)); adoptFlag(snap(1));
  assert.deepEqual(facts(), [{ k: 'flag' }]);
  assert.equal(kind(gossip()), 'flag');
  s.ship.cantina.events = [{ k: 'flag', day: addDays(T, 1) }]; s.ship.flag = null;   // ya sin alianza
  assert.equal(gossip(addDays(T, 1)), null);
});

test('lo que pasa menos se comenta antes que las misiones, y las misiones esperan', () => {
  const s = fresh({ wallet: { mc: 1e4 } });
  s.ship.cantina.events = [{ k: 'chapter', who: [], day: addDays(T, -2) }, { k: 'mission', topic: 'Rescate', day: T }];
  assert.equal(kind(gossip()), 'chapter');
  assert.deepEqual(facts(), [{ k: 'mission', topic: 'Rescate' }]);
  assert.match(gossip(addDays(T, 1)).id, /^res-/);
});

test('la partida guarda los hechos por comentar, y lo que no se entiende se descarta', () => {
  const good = [{ k: 'chapter', who: ['Bea'], day: T }, { k: 'arrive', sys: 'zeta', day: T }, { k: 'hull', hull: 'halcon', day: T }, { k: 'flag', day: T }];
  assert.deepEqual(normCantina({ events: good }).events, good);
  assert.deepEqual(normCantina({ events: [{ k: 'arrive', sys: 'marte', day: T }, { k: 'hull', hull: 'x', day: T }, { k: 'toString', day: T }, { k: 'flag', day: 'ayer' }, { k: 'chapter', who: 'Bea', day: T }, 3] }).events,
    [{ k: 'chapter', who: [], day: T }]);
});

test('la novedad llega a la bitácora y no nombra Aquerón', () => {
  const u = UPDATES.find((x) => x.id === 'cantina-2026-12');
  assert.doesNotMatch([u.title, ...u.lines].join(' '), /aquer|señal|capítulo 9|gratis en canopo/i);
  assert.match(u.lines.join(' '), /5 ¢/);
});

test('la línea retirada de la novedad no se anuncia y se borra de las partidas que ya la recibieron', () => {
  const u = UPDATES.find((x) => x.id === 'cantina-2026-12');
  assert.doesNotMatch(u.lines.join(' '), /nada a cambio/);
  const kept = u.lines.map((l) => '• ' + l);
  const old = { kind: u.kind, title: u.title, big: true, upd: true, at: 1,
    lines: [...kept, '• No dan nada a cambio: ni ¢, ni méritos, ni pistas. Son para charlar un rato.'] };
  assert.deepEqual(normLog([old])[0].lines, kept);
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
    const can = GALLEY_LINES.filter((x) => x.at === at && x.who !== 'crew' && !x.from && !x.signal).map((x) => x.id);
    const ids = days(can.length * 2).map((d) => { const g = visitGalley(d); assert.equal(g.role, null); return g.id; });
    assert.deepEqual(ids.slice(0, can.length).toSorted(), can.toSorted(), at);
    assert.deepEqual(ids.slice(can.length), ids.slice(0, can.length), at + ', segunda vuelta');
  }
});

test('la gata de Zeta Reticuli sale en la cocina solo si la recogisteis vosotros', () => {
  const heard = (chronicle) => {
    const s = fresh();
    s.ship.contract = run(); s.ship.chronicle = chronicle; s.ship.story = { zeta: 9 };
    return days(40).map((d) => visitGalley(d).id);
  };
  assert.ok(!heard([{ k: 'done', sys: 'zeta', n: 4, at: null }]).includes('maquinas-05'));
  assert.ok(heard([{ k: 'done', sys: 'zeta', n: 5, at: null }]).includes('maquinas-05'));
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

/* ---------- la señal ---------- */
const withClue = (over = {}) => { const s = fresh({ wallet: { mc: 500 } }); Object.assign(s.ship, { clues: 1 }, over); return s; };
const ANSWERS = Object.values(SIGNAL_ANSWERS).flat();
const SIGNAL_LINES = GALLEY_LINES.filter((x) => x.signal);

test('la señal: tres respuestas de cada parroquiano, con ids propios, y diez frases en la cocina', () => {
  const people = Object.values(CANTINAS).flatMap((c) => c.people.map((p) => p.id));
  assert.deepEqual(Object.keys(SIGNAL_ANSWERS).sort(), people.sort());
  for (const [who, l] of Object.entries(SIGNAL_ANSWERS)) assert.deepEqual(l.map((x) => x.id), [1, 2, 3].map((n) => `senal-${who}-0${n}`));
  assert.deepEqual(['mission', 'jump', 'aqueron'].map((at) => SIGNAL_LINES.filter((x) => x.at === at).length), [5, 5, 0]);
  for (const x of GALLEY_LINES) if (/señal\b/i.test(x.text)) assert.ok(x.signal, x.id);
});

test('la señal: nadie nombra Aquerón ni adelanta nada de lo que es', () => {
  const spoiler = /aquer|\bvoz\b|voces|\bradio|muert|\br[ií]os?\b|orilla|naves|auxilio|socorro|ayuda\b|moneda|óbolo|nombres|reloj|cuenta atrás|\bsueñ|\bsoñ|dibuj|puerta|sin estrella|\bbarc|baliza|diario|contestéis|polvo|esclusa|taquilla|\bhueco|\bilse\b|\biria\b|marea lenta/i;
  for (const x of [...ANSWERS, ...SIGNAL_LINES, ...Object.values(SIGNAL_ASK).map((text) => ({ id: 'ask', text }))]) assert.doesNotMatch(x.text, spoiler, x.id);
});

test('de la señal se habla entre la primera pista y el viaje', () => {
  const s = fresh();
  assert.equal(signalOpen(), false, 'sin pistas');
  s.ship.clues = 1; assert.equal(signalOpen(), true);
  s.ship.clues = 4; assert.equal(signalOpen(), true, 'con todas, hasta zarpar');
  s.ship.contract = jump('zeta'); assert.equal(signalOpen(), true, 'en un salto a otro sitio');
  s.ship.contract = jump('aqueron'); assert.equal(signalOpen(), false, 'camino de Aquerón');
  s.ship.contract = null; s.ship.system = 'aqueron'; assert.equal(signalOpen(), false, 'allí');
  s.ship.system = 'madre'; s.ship.chronicle = [{ k: 'arrive', sys: 'aqueron', at: null }]; assert.equal(signalOpen(), false, 'ya has ido');
  s.ship.chronicle = []; s.ship.story = { aqueron: 1 }; assert.equal(signalOpen(), false, 'la alianza ha empezado sin ti');
});

test('preguntar por la señal: con la ronda pedida, a uno de los dos, gratis y una vez al día', () => {
  const s = withClue(), [a, b] = peopleToday().map((p) => p.id);
  assert.equal(signalAsk(a), null, 'sin pedir nada');
  orderRound();
  const absent = CANTINAS.madre.people.find((p) => ![a, b].includes(p.id)).id;
  assert.deepEqual([a, b, absent].map((w) => signalAsk(w)), [SIGNAL_ASK.first, SIGNAL_ASK.first, null]);
  assert.equal(askSignal(absent), null);
  const mc = s.wallet.mc, said = askSignal(a);
  assert.deepEqual(said, { who: a, ask: SIGNAL_ASK.first, text: SIGNAL_ANSWERS[a][0].text });
  assert.equal(s.wallet.mc, mc);
  assert.deepEqual([signalAsk(a), signalAsk(b), askSignal(b)], [null, null, null]);
  setState(normState(clone(state)));   // al recargar sigue ahí
  assert.deepEqual(signalSaid(), said);
  state.ship.system = 'zeta';          // otro puerto el mismo día: ya no se pregunta más
  const c = orderRound().told[0].who.id;
  assert.deepEqual([signalSaid(), signalAsk(c)], [null, null]);
  const next = addDays(T, 1), d = orderRound(next).told[0].who.id;
  assert.deepEqual([signalSaid(next), signalAsk(d, next)], [null, SIGNAL_ASK.first]);
});

test('sin pistas no hay a quién preguntar', () => {
  fresh({ wallet: { mc: 100 } });
  for (const t of orderRound().told) assert.deepEqual([signalAsk(t.who.id), askSignal(t.who.id)], [null, null]);
});

test('cada uno contesta en orden, sin repetirse, y al acabar ya no se le pregunta', () => {
  withClue();
  const got = [];
  for (const d of days(40)) {
    if (!orderRound(d).told.some((t) => t.who.id === 'nela')) continue;
    const ask = signalAsk('nela', d), r = askSignal('nela', d);
    got.push(r && r.text);
    assert.equal(ask, [SIGNAL_ASK.first, SIGNAL_ASK.again, SIGNAL_ASK.again][got.length - 1] || null);
  }
  assert.ok(got.length > 5);
  assert.deepEqual(got.slice(0, 4), [...SIGNAL_ANSWERS.nela.map((x) => x.text), null]);
});

test('la cocina comenta la señal más o menos uno de cada tres días, mientras quede algo que decir', () => {
  const isSignal = (id) => SIGNAL_LINES.some((x) => x.id === id);
  const s = withClue({ contract: run() });
  let n = 0;
  for (const d of days(300)) { s.ship.cantina = normCantina(); if (isSignal(visitGalley(d).id)) n++; }
  assert.ok(n > 70 && n < 130, String(n));
  // si lo demás ya se ha oído, lo nuevo es la señal; y todo se oye una vez antes de repetir
  s.ship.cantina = normCantina({ heard: GALLEY_LINES.filter((x) => !x.signal).map((x) => x.id) });
  const mine = SIGNAL_LINES.filter((x) => x.at === 'mission' && x.who !== 'crew').map((x) => x.id);
  assert.deepEqual(days(mine.length).map((d) => visitGalley(d).id).toSorted(), mine.toSorted());
  // fuera de ese tiempo, nunca
  for (const over of [{ clues: 0 }, { contract: jump('aqueron') }]) {
    const t = withClue({ contract: run(), ...over });
    for (const d of days(80)) assert.ok(!isSignal(visitGalley(d).id));
    assert.ok(t);
  }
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
