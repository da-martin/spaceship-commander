// Crónica (core/chronicle.js): la historia que has vivido, sin la caducidad de la bitácora.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { LOG_DAYS, LOG_MAX } from '../public/js/config.js';
import AQUERON from '../public/js/systems/aqueron.js';
import { followChapter } from '../public/js/core/chapters.js';
import { chronicle, chronicleBook, hasChronicle } from '../public/js/core/chronicle.js';
import { logShip } from '../public/js/core/log.js';
import { arrive, startJump } from '../public/js/core/travel.js';
import { normShip } from '../public/js/store.js';
import { HOME, SYSTEMS } from '../public/js/systems.js';
import { clock, clone, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const H = 36e5, ZETA = SYSTEMS.zeta;
const inZeta = () => { const s = fresh({ modules: { comms: { lv: 1, cond: 100 } } }); s.ship.system = 'zeta'; return s; };
// La foto de la alianza con el capítulo `n` en curso o terminado.
const snap = ({ n = 1, status = 'sailing', story = {}, id = 't1', departedAt = Date.now(), doneAt = null } = {}) => ({
  story,
  mine: { id, system: 'zeta', chapter: n, quota: 100, status, departedAt, doneAt,
    crew: [{ id: 'me', name: 'Ana', points: 50, left: false }, { id: 'u2', name: 'Bea', points: 50, left: false }] },
});
const chapterOf = (n, sys = 'zeta') => chronicleBook().systems.find((s) => s.id === sys)?.chapters.find((c) => c.n === n);

test('un capítulo en grupo: su entrada, su final, con quién, cuándo y si fue a tiempo', () => {
  inZeta();
  const t0 = Date.now();
  followChapter(snap(), 'me');
  let c = chapterOf(1);
  assert.equal(c.title, ZETA.story[0].title);
  assert.equal(c.brief, ZETA.story[0].brief);
  assert.equal(c.win, null);                 // aún no ha terminado: su final no se cuenta
  assert.equal(c.done, false);
  assert.deepEqual(c.crew, ['Bea']);         // tú no sales en tu propia crónica
  assert.equal(c.from, t0);
  const end = t0 + 2 * 24 * H;
  followChapter(snap({ status: 'done', story: { zeta: 1 }, doneAt: end }), 'me');
  c = chapterOf(1);
  assert.equal(c.win, ZETA.story[0].win);
  assert.equal(c.done, true);
  assert.equal(c.to, end);
  assert.equal(c.fast, true);
});

test('la bitácora caduca, la crónica no', () => {
  const s = inZeta();
  followChapter(snap(), 'me');
  followChapter(snap({ status: 'done', story: { zeta: 1 }, doneAt: Date.now() }), 'me');
  assert.ok(s.ship.log.some((e) => e.story === ZETA.story[0].win));
  // pasa más de un mes y llegan muchas entradas: lo leído y viejo se borra
  s.ship.log.forEach((e) => { e.read = e.seen = true; });
  clock(new Date(Date.now() + (LOG_DAYS + 1) * 24 * H).toISOString());
  for (let i = 0; i < LOG_MAX + 10; i++) logShip({ kind: 'crew', title: 'Sueldo ' + i, read: true, seen: true });
  assert.ok(!s.ship.log.some((e) => e.story === ZETA.story[0].win || e.story === ZETA.story[0].brief));
  const c = chapterOf(1);
  assert.equal(c.brief, ZETA.story[0].brief);
  assert.equal(c.win, ZETA.story[0].win);
  // y sobrevive a guardar y cargar
  assert.deepEqual(normShip(clone(s.ship)).chronicle, s.ship.chronicle);
});

test('la llegada a un sistema: su cita, su relato y su viaje, una sola vez', () => {
  const s = fresh({ modules: { engines: { lv: 3, cond: 100 } } });
  const j = startJump('umbral');
  assert.equal(chronicleBook().systems.length, 0);   // aún de camino
  assert.ok(arrive(j.endsAt));
  const [u] = chronicleBook().systems;
  assert.equal(u.id, 'umbral');
  assert.equal(u.at, j.endsAt);
  assert.equal(u.intro, SYSTEMS.umbral.intro);
  assert.equal(u.quote, SYSTEMS.umbral.quote);
  assert.deepEqual(u.travel, SYSTEMS.umbral.travel);
  assert.deepEqual(u.chapters, []);                 // la historia no se adelanta
  // volver al Sistema Madre no entra en la crónica, y volver al Umbral no repite la llegada
  const back = startJump(HOME, new Date(j.endsAt)); assert.ok(arrive(back.endsAt));
  const again = startJump('umbral', new Date(back.endsAt)); assert.ok(arrive(again.endsAt));
  assert.equal(s.ship.chronicle.filter((e) => e.k === 'arrive').length, 1);
  assert.equal(chronicleBook().systems[0].at, j.endsAt);
});

test('solo sale lo que has vivido: la historia de otra alianza ni añade ni quita capítulos', () => {
  const s = inZeta();
  followChapter(snap(), 'me');
  followChapter(snap({ status: 'done', story: { zeta: 1 } }), 'me');
  // entras en una alianza que va por el capítulo 5: no los has vivido
  followChapter({ story: { zeta: 5 }, mine: null }, 'me');
  assert.equal(s.ship.story.zeta, 5);
  assert.deepEqual(chronicleBook().systems.find((x) => x.id === 'zeta').chapters.map((c) => c.n), [1]);
  // y en otra que no ha empezado: lo tuyo sigue ahí
  followChapter({ story: {}, mine: null }, 'me');
  assert.deepEqual(s.ship.story, {});
  assert.deepEqual(chronicleBook().systems.find((x) => x.id === 'zeta').chapters.map((c) => c.n), [1]);
  assert.ok(hasChronicle('zeta'));
  assert.ok(!hasChronicle('umbral'));
});

test('abandonado y vuelto a empezar: cuenta la última salida, y el final una vez', () => {
  const s = inZeta();
  followChapter(snap({ id: 't1' }), 'me');
  followChapter({ story: {}, mine: { ...snap({ id: 't1' }).mine, status: 'cancelled' } }, 'me');
  assert.equal(chapterOf(1).done, false);
  clock('2026-11-20T10:00:00');
  followChapter(snap({ id: 't2' }), 'me');
  followChapter(snap({ id: 't2', status: 'done', story: { zeta: 1 } }), 'me');
  assert.equal(s.ship.chronicle.filter((e) => e.k === 'go').length, 1);
  assert.equal(chapterOf(1).from, new Date('2026-11-20T10:00:00').getTime());
  assert.equal(chronicle({ k: 'done', sys: 'zeta', n: 1 }), false);
  assert.equal(s.ship.chronicle.filter((e) => e.k === 'done').length, 1);
});

test('las etapas de la señal de Aquerón, en su propio apartado', () => {
  const s = fresh();
  for (const id of ['zeta', 'canopo']) s.ship.story[id] = SYSTEMS[id].story.length;
  followChapter({ story: { ...s.ship.story }, mine: null }, 'me');
  const { signal } = chronicleBook();
  assert.deepEqual(signal.map((e) => e.n), [1, 2]);
  assert.equal(signal[0].title, AQUERON.signal[0].log.title);
  assert.equal(signal[0].story, AQUERON.signal[0].log.story);
  followChapter({ story: { ...s.ship.story }, mine: null }, 'me');   // nada nuevo: no se repite
  assert.equal(s.ship.chronicle.filter((e) => e.k === 'clue').length, 2);
});

test('una partida de antes de la crónica la empieza con lo que ya se sabe', () => {
  const sh = normShip({ system: 'umbral', story: { zeta: 2, canopo: 1 }, clues: 1 });
  assert.deepEqual(sh.chronicle, [
    { k: 'arrive', sys: 'zeta', at: null },
    { k: 'done', sys: 'zeta', n: 1, at: null, fast: false },
    { k: 'done', sys: 'zeta', n: 2, at: null, fast: false },
    { k: 'arrive', sys: 'canopo', at: null },
    { k: 'done', sys: 'canopo', n: 1, at: null, fast: false },
    { k: 'arrive', sys: 'umbral', at: null },
    { k: 'clue', n: 1, at: null },
  ]);
  fresh().ship.chronicle = sh.chronicle;
  const c = chapterOf(2);
  assert.equal(c.brief, ZETA.story[1].brief);
  assert.equal(c.win, ZETA.story[1].win);
  assert.equal(c.from, null);
  // una partida nueva empieza vacía, y una crónica vacía no se vuelve a rellenar
  assert.deepEqual(normShip(null).chronicle, []);
  assert.deepEqual(normShip({ story: { zeta: 2 }, chronicle: [] }).chronicle, []);
});

test('al cargar se descarta lo que no existe', () => {
  const sh = normShip({ chronicle: [
    { k: 'arrive', sys: 'zeta', at: 5 },
    { k: 'arrive', sys: HOME, at: 5 },                       // el Sistema Madre no tiene historia
    { k: 'arrive', sys: 'atlantida', at: 5 },
    { k: 'go', sys: 'zeta', n: 99, at: 5, crew: [] },        // no hay capítulo 99
    { k: 'go', sys: 'zeta', n: 1, at: 'x', crew: ['Bea', 7, 'L'.repeat(60)] },
    { k: 'done', sys: 'zeta', n: 1, at: 9, fast: 1 },
    { k: 'clue', n: AQUERON.signal.length + 1, at: 5 },
    { k: 'raro', sys: 'zeta', n: 1 }, null, 'x',
  ] });
  assert.deepEqual(sh.chronicle, [
    { k: 'arrive', sys: 'zeta', at: 5 },
    { k: 'go', sys: 'zeta', n: 1, at: null, crew: ['Bea', 'L'.repeat(40)] },
    { k: 'done', sys: 'zeta', n: 1, at: 9, fast: true },
  ]);
});
