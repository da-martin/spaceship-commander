// Aquerón, el sistema oculto (docs/plan-aqueron.md, fase 2): las pistas y la
// señal que se descubre con ellas.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import AQUERON from '../public/js/systems/aqueron.js';
import { CLUE_SYSTEMS, CLUES_NEEDED, clueCount, coords, noteClues, signal, signalFrom } from '../public/js/core/aqueron.js';
import { followChapter } from '../public/js/core/chapters.js';
import { MISSIONS } from '../public/js/missions.js';
import { normShip } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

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
  const others = Object.values(SYSTEMS).filter((s) => s.id !== 'madre');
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
  const ids = [...MISSIONS, ...all].map((m) => m.id), flavors = [...MISSIONS, ...all].map((m) => m.flavor);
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
  // solo se ve desde el Sistema Madre, el único desde el que se salta
  assert.equal(signalFrom('madre', { zeta: epilogue('zeta') }).n, 1);
  assert.equal(signalFrom('zeta', { zeta: epilogue('zeta') }), null);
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
