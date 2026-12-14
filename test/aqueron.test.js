// Aquerón, el sistema oculto (docs/plan-aqueron.md): las pistas y la señal que se
// descubre con ellas (fase 2), y el sistema, con su salto y sus reglas (fase 3).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import AQUERON from '../public/js/systems/aqueron.js';
import { CLUE_SYSTEMS, CLUES_NEEDED, clueCount, coords, noteClues, signal, signalFrom } from '../public/js/core/aqueron.js';
import { followChapter, isFinale, nextChapter } from '../public/js/core/chapters.js';
import { chronicleBook } from '../public/js/core/chronicle.js';
import { crewPayroll, returnHome } from '../public/js/core/crew.js';
import { storyDone } from '../public/js/core/hulls.js';
import { docked, genOpenOffer, inPort } from '../public/js/core/missions.js';
import { rollEvent } from '../public/js/core/route.js';
import { herePrep, portPrep } from '../public/js/core/ship.js';
import { arrive, startJump } from '../public/js/core/travel.js';
import { MISSIONS } from '../public/js/missions.js';
import { ROUTE_EVENT_BY_ID, ROUTE_EVENTS } from '../public/js/route-events.js';
import { normShip } from '../public/js/store.js';
import { HOME, SYSTEMS, canJump, destinations, jumpDays } from '../public/js/systems.js';
import { CLUE_SYSTEMS as SERVER_CLUES, SYSTEM_CHAPTERS, SYSTEM_FINALE } from '../src/alliance.js';
import { clock, seed, fresh, restore } from './helpers.js';
import { server } from './server.js';

beforeEach(() => { clock('2026-12-06T10:00:00'); seed(); });
afterEach(restore);

const epilogue = (id) => SYSTEMS[id].story.length;
const signalLog = (s) => s.ship.log.filter((e) => AQUERON.signal.some((x) => x.log.title === e.title)).map((e) => e.title);

test('una pista en cada sistema con historia: su epílogo', () => {
  assert.deepEqual(CLUE_SYSTEMS.slice().sort(), ['betelgeuse', 'canopo', 'umbral', 'zeta']);
  assert.equal(CLUES_NEEDED, 4);
  assert.equal(AQUERON.signal.length, CLUES_NEEDED);
});

test('cuentan los epílogos hechos, no el final, y en cualquier orden', () => {
  assert.equal(clueCount({}), 0);
  assert.equal(clueCount({ zeta: SYSTEMS.zeta.finale, umbral: 2 }), 0);
  assert.equal(clueCount({ zeta: epilogue('zeta') }), 1);
  assert.equal(clueCount({ canopo: epilogue('canopo'), betelgeuse: epilogue('betelgeuse'), umbral: 1 }), 2);
  assert.equal(clueCount(Object.fromEntries(CLUE_SYSTEMS.map((id) => [id, epilogue(id)]))), 4);
});

test('la ficha: el salto más largo, uno más que el del sistema más lejano, con un fragmento por día', () => {
  const others = Object.values(SYSTEMS).filter((s) => s.id !== 'madre' && s.id !== 'aqueron');
  assert.equal(AQUERON.days, Math.max(...others.map((s) => s.days)) + 1);
  assert.equal(AQUERON.travel.length, AQUERON.days);
  for (const k of ['quote', 'desc', 'intro']) assert.ok(AQUERON[k].length > 20, k);
});

test('los capítulos: del 1 al 7 y el final en dos versiones, sellar o abrir', () => {
  const topics = new Set(SYSTEMS.madre.missions.map((m) => m.topic));
  AQUERON.story.forEach((m, i) => assert.equal(m.chapter, i + 1, m.id));
  assert.equal(AQUERON.story.length, 7);
  assert.deepEqual(AQUERON.endings.map((m) => [m.chapter, m.ending]), [[8, 'sellar'], [8, 'abrir']]);
  const all = [...AQUERON.story, ...AQUERON.endings, ...AQUERON.missions];
  for (const m of all) {
    assert.ok(m.id.startsWith('aq-'), m.id);
    if (m.chapter) {
      assert.equal(m.open, true, m.id);
      for (const k of ['title', 'flavor', 'brief', 'win']) assert.ok(m[k], `${m.id}: ${k}`);
    }
    assert.ok(topics.has(m.topic), `${m.id}: ${m.topic}`);
  }
  // el catálogo, los capítulos y las dos versiones del final están en MISSIONS
  for (const m of all) assert.equal(MISSIONS.find((x) => x.id === m.id)?.system, 'aqueron', m.id);
  for (const m of AQUERON.endings) assert.ok(m.lost?.length > 20, `${m.id}: lost`);
  const ids = MISSIONS.map((m) => m.id), flavors = MISSIONS.map((m) => m.flavor);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(flavors).size, flavors.length);
});

test('el catálogo: 16 misiones sin gente, sobre todo de exploración, minería y reconocimiento', () => {
  const count = {};
  for (const m of AQUERON.missions) count[m.topic] = (count[m.topic] || 0) + 1;
  assert.deepEqual(count, { 'Exploración': 3, 'Minería': 3, Reconocimiento: 3, Patrulla: 2, Rescate: 2, Transporte: 2, Escolta: 1 });
  const open = AQUERON.missions.filter((m) => m.open).length;
  assert.ok(open >= 2 && open <= 3, `${open} sin plazo`);
  for (const m of AQUERON.missions) {
    assert.ok(!m.chapter, m.id);
    for (const k of ['flavor', 'win', 'partial', 'fail']) assert.ok(m[k], `${m.id}: ${k}`);
  }
});

test('el catálogo no adelanta nada de los capítulos: sale en el tablón desde la llegada', () => {
  // lo que revelan los capítulos (docs/plan-aqueron.md): el diario, las naves de la orilla,
  // las voces, las monedas, las horas perdidas, el Barquero y sus balizas, Iria
  const spoiler = /diario|naves quietas|cementerio|\bvoz\b|voces|contest|moneda|óbolo|horas que faltan|taquilla|esclusa|barquero|baliza|\biria\b|marea lenta/i;
  for (const m of AQUERON.missions) for (const k of ['flavor', 'win', 'partial', 'fail']) assert.doesNotMatch(m[k], spoiler, `${m.id}: ${k}`);
});

test('la señal: una etapa por pista; el apodo desde la segunda y la cita desde la tercera', () => {
  assert.equal(signal({}), null);
  const one = signal({ umbral: epilogue('umbral') });
  assert.equal(one.n, 1);
  assert.equal(one.name, 'Señal sin identificar');
  assert.equal(one.quote, null);
  const two = signal({ umbral: epilogue('umbral'), zeta: epilogue('zeta') });
  assert.equal(two.name, '«Aquerón»');
  assert.equal(two.quote, null);
  const three = signal({ umbral: epilogue('umbral'), zeta: epilogue('zeta'), canopo: epilogue('canopo') });
  assert.equal(three.name, 'Aquerón');
  assert.equal(three.quote, AQUERON.quote);
  assert.equal(signal(Object.fromEntries(CLUE_SYSTEMS.map((id) => [id, epilogue(id)]))).quote, AQUERON.quote);
  // se ve desde cualquier sistema, también desde el que acaba de dar la pista (la bitácora
  // la anuncia allí), pero solo desde el Sistema Madre se salta: fuera, `away`
  assert.equal(signalFrom('madre', { zeta: epilogue('zeta') }).n, 1);
  assert.equal(signalFrom('madre', { zeta: epilogue('zeta') }).away, false);
  for (const id of CLUE_SYSTEMS) {
    const s = signalFrom(id, { [id]: epilogue(id) });
    assert.equal(s.n, 1, id);
    assert.equal(s.away, true, id);
  }
  // con las cuatro pistas se puede saltar, pero fuera del Sistema Madre sigue siendo `away`
  const all = Object.fromEntries(CLUE_SYSTEMS.map((id) => [id, epilogue(id)]));
  assert.equal(signalFrom('umbral', all).jump, true);
  assert.equal(signalFrom('umbral', all).away, true);
  // sin pistas no hay señal, y en el propio Aquerón no sale
  assert.equal(signalFrom('zeta', {}), null);
  assert.equal(signalFrom('aqueron', all), null);
});

test('las etapas 1 a 3 no nombran ninguna pista: se pueden reunir en cualquier orden', () => {
  for (const s of AQUERON.signal) for (const k of ['name', 'code', 'salto', 'senal', 'desc']) assert.ok(s[k], k);
  for (const s of AQUERON.signal.slice(0, 3)) {
    const txt = [s.name, s.salto, s.senal, s.desc, s.log.title, s.log.story].join(' ');
    assert.doesNotMatch(txt, /Betelgeuse|Canopo|Tamesh|Umbral|Sima|Zeta|Brumal|Ilse|moneda|lista de nombres|cuenta atrás|dibujo/i, s.log.title);
  }
});

test('las coordenadas: se leen más grupos con cada pista y, en la tercera etapa, a cada grupo le falta una cifra', () => {
  assert.equal(AQUERON.coords, '417 293 801 066');
  assert.equal(coords(1, '2026-12-06'), '··· ··· ··· ···');
  assert.equal(coords(2, '2026-12-06'), '417 ··· ··· ···');
  assert.equal(coords(4, '2026-12-06'), '417 293 801 066');
  assert.equal(signal({ zeta: epilogue('zeta') }, '2026-12-06').coords, '··· ··· ··· ···');
  const days = Array.from({ length: 30 }, (_, i) => new Date(2026, 11, 6 + i).toISOString().slice(0, 10));
  for (const d of days) {
    const c = coords(3, d);
    assert.equal(c, coords(3, d));   // las mismas todo el día
    const groups = c.split(' '), real = AQUERON.coords.split(' ');
    assert.equal(groups[3], '···', `${d}: ${c}`);   // el cuarto grupo aún no se lee
    const gaps = groups.slice(0, 3).map((g, i) => {
      [...g].forEach((x, j) => assert.ok(x === '·' || x === real[i][j], `${d}: ${c}`));
      assert.equal([...g].filter((x) => x === '·').length, 1, `${d}: ${c}`);
      return g.indexOf('·');
    });
    assert.ok(new Set(gaps).size > 1, `${d}: ${c} (todas en la misma posición)`);
  }
  assert.ok(new Set(days.map((d) => coords(3, d))).size >= 10, 'cambian de un día a otro');
});

test('cada etapa deja su entrada en la bitácora, una vez y en orden', () => {
  const s = fresh();
  assert.equal(noteClues(), false);
  s.ship.story = { zeta: epilogue('zeta') };
  assert.equal(noteClues(), true);
  assert.equal(noteClues(), false);
  assert.deepEqual(signalLog(s), ['Una señal sin origen']);
  // dos pistas de golpe (al entrar en una alianza que va por delante): las dos etapas que faltan
  s.ship.story = { zeta: epilogue('zeta'), canopo: epilogue('canopo'), umbral: epilogue('umbral') };
  noteClues();
  assert.deepEqual(signalLog(s), ['Una señal sin origen', 'Un nombre para la señal', 'Las cifras que faltan']);
  assert.deepEqual(s.ship.log.slice(-2).map((e) => e.quote), [null, AQUERON.quote]);   // la cita, desde la tercera
  // si la historia baja (otra alianza) y vuelve a subir, no se repiten
  s.ship.story = {};
  assert.equal(noteClues(), false);
  s.ship.story = { zeta: epilogue('zeta'), canopo: epilogue('canopo'), umbral: epilogue('umbral') };
  assert.equal(noteClues(), false);
  assert.equal(s.ship.clues, 3);
});

test('el epílogo en grupo: primero el capítulo y después la señal', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 } } });
  s.ship.system = 'zeta';
  const n = epilogue('zeta');
  const snap = (status, story) => ({ story, mine: { id: 't1', system: 'zeta', chapter: n, quota: 50, status, departedAt: Date.now(), doneAt: Date.now(),
    crew: [{ id: 'me', name: 'Ana', points: 50, left: false }] } });
  assert.equal(followChapter(snap('sailing', { zeta: n - 1 }), 'me'), 'go');
  assert.equal(followChapter(snap('done', { zeta: n }), 'me'), 'done');
  assert.deepEqual(s.ship.log.slice(-2).map((e) => e.title), [`Capítulo ${n} completado: ${SYSTEMS.zeta.story[n - 1].title}`, 'Una señal sin origen']);
  // si otro de la alianza hizo el epílogo, llega con la historia: 'story', para que se guarde
  const t = fresh();
  t.ship.story = { canopo: epilogue('canopo') };
  t.ship.clues = 0;
  assert.equal(followChapter({ story: { canopo: epilogue('canopo') }, mine: null }, 'me'), 'story');
  assert.equal(t.ship.log.at(-1).title, 'Una señal sin origen');
});

test('la partida guarda las pistas ya anunciadas', () => {
  assert.equal(normShip({}).clues, 0);
  assert.equal(normShip({ clues: 3 }).clues, 3);
  assert.equal(normShip({ clues: 'x' }).clues, 0);
});

/* ---------- fase 3: el sistema ---------- */

const allClues = () => Object.fromEntries(CLUE_SYSTEMS.map((id) => [id, epilogue(id)]));
const member = (over = {}) => ({ id: 'm1', name: 'Lina Okafor', role: 'pilot', lv: 1, xp: 0, wage: 45, until: '2026-12-10', cancel: false, idle: false, owed: false, ...over });

test('Aquerón ya es un sistema: oculto, sin muelles y con el final después del capítulo 7', () => {
  const a = SYSTEMS.aqueron;
  assert.equal(a.name, 'Aquerón');
  assert.equal(a.hidden, true);
  assert.equal(a.port, false);
  assert.equal(a.missions.length, 16);
  assert.equal(a.story.length, 7);
  assert.deepEqual(a.endings.map((m) => m.ending), ['sellar', 'abrir']);
  assert.equal(a.finale, 8);
  // los demás sistemas tienen muelles y no se ocultan
  for (const s of Object.values(SYSTEMS)) if (s.id !== 'aqueron') assert.ok(s.port && !s.hidden, s.id);
  // en el servidor, lo mismo: 8 capítulos, y el 8 es el final
  assert.equal(SYSTEM_CHAPTERS.aqueron, 8);
  assert.equal(SYSTEM_FINALE.aqueron, 8);
});

test('no sale en la lista de destinos: sale su señal, y con las cuatro pistas se puede proponer', () => {
  assert.ok(!destinations(HOME).some((s) => s.id === 'aqueron'));
  assert.equal(jumpDays(HOME, 'aqueron'), 5);
  assert.ok(canJump(HOME, 'aqueron'));   // la ruta existe: quien entra en una alianza que está allí, salta
  const three = { ...allClues(), zeta: 0 };
  assert.equal(signal(three).jump, false);
  assert.equal(signal(allClues()).jump, true);
  assert.equal(signal(allClues()).id, 'aqueron');
  // la cuarta etapa ya no dice que nadie se atreve a proponer el salto: se puede
  assert.doesNotMatch(AQUERON.signal[3].desc + AQUERON.signal[3].log.story, /todavía a proponer/);
  // el servidor cuenta las pistas de los mismos sistemas
  assert.deepEqual([...SERVER_CLUES].sort(), [...CLUE_SYSTEMS].sort());
});

test('el servidor: sin las cuatro pistas de la alianza no se propone el salto a Aquerón', async () => {
  const { env, player, allianceOf } = server({ TRAVEL_ON: '1' });
  const ana = player('Ana'), bea = player('Bea');
  const id = await allianceOf(ana, bea);
  const story = (o) => env.DB.raw.prepare('UPDATE alliances SET story = ? WHERE id = ?').run(JSON.stringify(o), id);
  story({ ...allClues(), zeta: epilogue('zeta') - 1 });   // el final de Zeta, pero no su epílogo
  assert.equal((await ana.post('/trip', { to: 'aqueron' })).error, 'no_clues');
  story(allClues());
  const r = await ana.post('/trip', { to: 'aqueron' });
  assert.equal(r.status, 201);
  assert.equal(r.alliance.trip.to, 'aqueron');
});

test('el servidor: en Aquerón se juegan los capítulos 1 a 7, y el 8 se propone eligiendo su versión', async () => {
  const { env, player, allianceOf } = server({ TRAVEL_ON: '1' });
  const ana = player('Ana');
  const id = await allianceOf(ana);
  env.DB.raw.prepare('UPDATE alliances SET system = ?, story = ? WHERE id = ?').run('aqueron', JSON.stringify({ ...allClues(), aqueron: 6 }), id);
  const r = await ana.post('/chapter');
  assert.equal(r.status, 201);
  assert.equal(r.alliance.chapter.chapter, 7);
  env.DB.raw.prepare('UPDATE alliance_trips SET status = ? WHERE alliance_id = ?').run('done', id);
  env.DB.raw.prepare('UPDATE alliances SET story = ? WHERE id = ?').run(JSON.stringify({ ...allClues(), aqueron: 7 }), id);
  assert.equal((await ana.post('/chapter')).error, 'bad_ending');
  assert.equal((await ana.post('/chapter', { ending: 'huir' })).error, 'bad_ending');
  const f = await ana.post('/chapter', { ending: 'sellar' });
  assert.equal(f.status, 201);
  assert.deepEqual([f.alliance.chapter.chapter, f.alliance.chapter.ending], [8, 'sellar']);   // sola: sale ya
});

test('la historia de Aquerón: el capítulo 7 no es el final, y tras él no hay capítulo que proponer', () => {
  const s = fresh();
  s.ship.system = 'aqueron';
  assert.equal(isFinale('aqueron', 7), false);
  assert.equal(isFinale('aqueron', 8), true);
  s.ship.story = { aqueron: 7 };
  assert.equal(nextChapter(), null);
  assert.equal(storyDone('aqueron'), false);   // la historia no está acabada hasta el final
});

test('en Aquerón hay tablón, pero no puerto: ni mercado, ni astillero, ni tripulantes nuevos', () => {
  const s = fresh();
  assert.ok(inPort());
  s.ship.system = 'aqueron';
  assert.ok(docked());     // atracado: el tablón funciona
  assert.equal(inPort(), false);
  const all = new Set(SYSTEMS.aqueron.missions.map((m) => m.id));
  for (let i = 0; i < 40; i++) assert.ok(all.has(genOpenOffer('2026-12-06').mid));
  // lo que diga «al volver» habla del Sistema Madre, el único sitio al que se vuelve
  assert.equal(herePrep('a'), 'a Aquerón');
  assert.equal(portPrep('a'), 'al Sistema Madre');
});

test('en Aquerón, quien termina contrato sigue a bordo y desembarca en el Sistema Madre', () => {
  const s = fresh({ wallet: { mc: 0 } });
  s.ship.system = 'aqueron';
  s.ship.crew = [member({ cancel: true, until: '2026-12-05' })];
  crewPayroll('2026-12-06');
  assert.equal(s.ship.crew.length, 1);       // en un puerto se marcharía: aquí se queda
  assert.equal(s.ship.crew[0].idle, true);
  assert.equal(returnHome(), null);           // al terminar una misión en Aquerón no baja nadie
  assert.equal(s.ship.crew.length, 1);
  // de vuelta al Sistema Madre, desembarca al llegar
  startJump(HOME);
  assert.equal(s.ship.contract.days, 5);
  clock('2026-12-11T10:00:01');
  assert.ok(arrive());
  assert.equal(s.ship.system, HOME);
  assert.deepEqual(s.ship.crew, []);
  assert.match(s.ship.log.at(-1).lines.join(' '), /Lina Okafor desembarca en el Sistema Madre/);
});

/* ---------- fase 4: los dos finales ---------- */

const ALL = () => ({ ...allClues(), aqueron: 7 });
const final = (e) => SYSTEMS.aqueron.endings.find((m) => m.ending === e);
// La foto de la alianza con tu grupo del final (`ending`), con Bea.
const race = (status, ending, over = {}) => ({ story: ALL(), mine: { id: 'r1', system: 'aqueron', chapter: 8, ending, quota: 180, status,
  departedAt: Date.now(), doneAt: status === 'sailing' ? null : Date.now(),
  crew: [{ id: 'me', name: 'Ana', points: 0, left: false }, { id: 'b', name: 'Bea', points: 0, left: false }] }, ...over });

test('quien pierde la carrera cobra la parte hecha, lee su texto y después el final que ganó', () => {
  const s = fresh({ wallet: { mc: 0 } });
  s.ship.system = 'aqueron';
  assert.equal(followChapter(race('sailing', 'sellar'), 'me'), 'go');
  const c = s.ship.contract;
  assert.deepEqual([c.mid, c.quota], ['aq-h08-sellar', 180]);
  c.progress = 45;   // la mitad de lo suyo (90)
  const pay = c.reward.mc;
  const r = followChapter(race('lost', 'sellar', { story: { ...ALL(), aqueron: 8 }, endings: { aqueron: 'abrir' } }), 'me');
  assert.equal(r, 'lost');
  assert.equal(s.ship.contract, null);
  assert.equal(s.wallet.mc, Math.round(pay / 2));
  const [lost, end] = s.ship.log.slice(-2);
  assert.equal(lost.title, 'Otro grupo ha llegado antes: Sellar la orilla');
  assert.equal(lost.story, final('sellar').lost);
  assert.match(lost.lines.join(' '), /sin daño a la reputación/);
  assert.deepEqual([end.title, end.story], ['El final de Aquerón: Abrir el paso', final('abrir').win]);
  assert.deepEqual(s.ship.endings, { aqueron: 'abrir' });
  // la crónica guarda las dos cosas: a lo que fuiste y lo que pasó
  const ch = chronicleBook().systems.find((x) => x.id === 'aqueron').chapters.at(-1);
  assert.deepEqual([ch.n, ch.title, ch.lost, ch.win, ch.finale], [8, 'Sellar la orilla', final('sellar').lost, final('abrir').win, true]);
});

test('quien gana la carrera termina la historia, y el final no se cuenta dos veces', () => {
  const s = fresh();
  s.ship.system = 'aqueron';
  followChapter(race('sailing', 'abrir'), 'me');
  const r = followChapter(race('done', 'abrir', { story: { ...ALL(), aqueron: 8 }, endings: { aqueron: 'abrir' } }), 'me');
  assert.equal(r, 'done');
  assert.equal(s.ship.log.at(-1).title, 'Historia completada: Abrir el paso');
  assert.deepEqual(s.ship.endings, { aqueron: 'abrir' });
  assert.equal(s.ship.log.filter((e) => e.title.startsWith('El final de')).length, 0);
  assert.equal(chronicleBook().systems.find((x) => x.id === 'aqueron').chapters.at(-1).win, final('abrir').win);
});

test('quien no fue recibe el final que ganó, una vez; sin la migración no cambia nada', () => {
  const s = fresh();
  const snap = { story: { ...ALL(), aqueron: 8 }, mine: null, endings: { aqueron: 'sellar' } };
  assert.equal(followChapter(snap, 'me'), 'story');
  assert.deepEqual([s.ship.log.at(-1).title, s.ship.log.at(-1).story], ['El final de Aquerón: Sellar la orilla', final('sellar').win]);
  const n = s.ship.log.length;
  assert.equal(followChapter(snap, 'me'), null);
  assert.equal(s.ship.log.length, n);
  followChapter({ story: snap.story, mine: null }, 'me');   // un servidor sin la migración no manda `endings`
  assert.deepEqual(s.ship.endings, { aqueron: 'sellar' });
  followChapter({ ...snap, endings: { aqueron: 'huir', zeta: 'sellar' } }, 'me');   // lo que no existe no cuenta
  assert.deepEqual(s.ship.endings, {});
});

test('la partida guarda el final de cada historia, solo los que existen', () => {
  assert.deepEqual(normShip({}).endings, {});
  assert.deepEqual(normShip({ endings: { aqueron: 'sellar' } }).endings, { aqueron: 'sellar' });
  assert.deepEqual(normShip({ endings: { aqueron: 'huir', zeta: 'abrir', nope: 'sellar' } }).endings, {});
  assert.deepEqual(normShip({ endings: 'x' }).endings, {});
});

test('tras el final cambia la tarjeta: sellado, la señal apagada; abierto, cifras que cambian cada día', () => {
  const s = fresh();
  const st = allClues(), base = signal(st, '2026-12-06');
  assert.equal(base.ending, null);
  const sel = signal(st, '2026-12-06', 'sellar');
  assert.deepEqual([sel.senal, sel.desc, sel.ending, sel.jump], ['apagada', AQUERON.after.sellar.desc, 'sellar', true]);
  assert.equal(sel.coords, AQUERON.coords);
  assert.equal(signal(st, '2026-12-07', 'sellar').coords, AQUERON.coords);   // fijas
  const ab = signal(st, '2026-12-06', 'abrir');
  assert.deepEqual([ab.senal, ab.desc, ab.jump], ['llama', AQUERON.after.abrir.desc, true]);
  const groups = (x) => x.split(' ');
  // a cada grupo le cambia exactamente una cifra, el mismo día siempre igual y otro día distinto
  for (const day of ['2026-12-06', '2026-12-07', '2026-12-08']) {
    const g = groups(coords(4, day, true));
    groups(AQUERON.coords).forEach((x, i) => {
      assert.match(g[i], /^\d{3}$/);
      assert.equal([...x].filter((d, j) => d !== g[i][j]).length, 1, `${day} ${g[i]}`);
    });
    assert.equal(coords(4, day, true), coords(4, day, true));
  }
  assert.notEqual(coords(4, '2026-12-06', true), coords(4, '2026-12-07', true));
  // antes de las cuatro pistas el final no cambia nada
  assert.equal(signal({ zeta: epilogue('zeta') }, '2026-12-06', 'abrir').senal, AQUERON.signal[0].senal);
  // la de la lista de destinos usa el de la partida
  s.ship.story = st; s.ship.endings = { aqueron: 'abrir' };
  assert.equal(signalFrom(HOME).senal, 'llama');
});

test('tras el final cambia la llegada a Aquerón', () => {
  for (const e of [null, 'sellar', 'abrir']) {
    clock('2026-12-06T10:00:00');
    const s = fresh();
    s.ship.story = allClues();
    if (e) s.ship.endings = { aqueron: e };
    startJump('aqueron');
    clock('2026-12-11T10:00:01');
    assert.ok(arrive());
    assert.equal(s.ship.log.at(-1).story, e ? AQUERON.after[e].intro : AQUERON.intro, String(e));
  }
});

test('cada final deja un evento de ruta, que solo sale en las alianzas con ese final y pesa la mitad', () => {
  const ids = { abrir: 'shore-ship', sellar: 'seal-cracks' };
  const rare = new Set(Object.values(ids));
  for (const [e, id] of Object.entries(ids)) assert.deepEqual(ROUTE_EVENT_BY_ID[id].after, ['aqueron', e]);
  const s = fresh();
  const roll = (...r) => {
    s.ship.contract = { route: { legs: [], at: 1, seen: ROUTE_EVENTS.map((x) => x.id).filter((x) => x !== 'beacon' && !rare.has(x)) } };
    let i = 0; Math.random.mock.mockImplementation(() => r[i++]);
    return rollEvent(s.ship.contract)?.id ?? null;
  };
  assert.equal(roll(0, 0.99), 'beacon');            // sin final, no sale ninguno
  s.ship.endings = { aqueron: 'abrir' };
  assert.equal(roll(0, 0.99), 'shore-ship');        // con el suyo, sí; el de sellar, no
  assert.equal(roll(0, 0.6), 'beacon');             // pesa 0,5 frente a 1: con 0,6 aún sale el otro
  assert.equal(roll(0, 0.7), 'shore-ship');
  s.ship.endings = { aqueron: 'sellar' };
  assert.equal(roll(0, 0.99), 'seal-cracks');
  s.ship.contract.route.seen.push('beacon', 'seal-cracks');
  assert.equal(rollEvent(s.ship.contract), null);   // como mucho una vez por misión
});
