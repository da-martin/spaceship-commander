// Canopo pasó de 7 a 10 capítulos (docs/plan-viajes.md): el final, del 6 al 9, y el epílogo, del 7
// al 10. Lo guardado con la numeración de antes se convierte una vez, sin perder el Bastión ni la pista.
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clueCount } from '../public/js/core/aqueron.js';
import { storyDone } from '../public/js/core/hulls.js';
import { STORY_V, normShip } from '../public/js/store.js';
import { SYSTEMS } from '../public/js/systems.js';
import { STORY_V as S_V } from '../src/alliance.js';
import { fresh, restore } from './helpers.js';
import { server } from './server.js';

afterEach(restore);
const SQL = readFileSync(new URL('../migrations/0018_canopo_chapters.sql', import.meta.url), 'utf8');

test('una partida de antes: el final y el epílogo siguen hechos, y convertirla otra vez no cambia nada', () => {
  assert.equal(S_V, STORY_V);
  for (const [old, now] of [[1, 1], [5, 5], [6, 9], [7, 10]]) {
    const sh = normShip({ story: { canopo: old, umbral: 6 } });
    assert.deepEqual(sh.story, { canopo: now, umbral: 6 });   // las demás historias no se tocan
    assert.deepEqual(normShip(JSON.parse(JSON.stringify(sh))).story, sh.story);
  }
  const s = fresh();
  s.ship.story = normShip({ story: { canopo: 6 } }).story;
  assert.equal(storyDone('canopo'), true);    // el Bastión
  assert.equal(clueCount(), 0);
  s.ship.story = normShip({ story: { canopo: 7 } }).story;
  assert.equal(clueCount(), 1);               // la pista de Aquerón
  // con la numeración nueva, el 6 y el 7 son los capítulos nuevos
  assert.deepEqual(normShip({ storyV: STORY_V, story: { canopo: 7 } }).story, { canopo: 7 });
});

test('la crónica y el capítulo en curso cambian de número, no de relato', () => {
  const contract = { id: 'c', kind: 'open', story: true, mid: 'ca-h06', chapter: 6, group: 't1', crew: [], quota: 90, diff: 'normal',
    reward: { mc: 10 }, postedOn: '2026-12-20', acceptedOn: '2026-12-20', acceptedAt: 1 };
  const sh = normShip({ system: 'canopo', contract, chronicle: [
    { k: 'arrive', sys: 'canopo', at: 1 }, { k: 'done', sys: 'canopo', n: 5, at: 2 }, { k: 'done', sys: 'canopo', n: 6, at: 3 },
    { k: 'done', sys: 'canopo', n: 7, at: 4 }, { k: 'done', sys: 'zeta', n: 6, at: 5 },
  ] });
  assert.deepEqual(sh.chronicle.map((e) => e.n), [undefined, 5, 9, 10, 6]);
  assert.equal(SYSTEMS.canopo.story[sh.contract.chapter - 1].id, sh.contract.mid);
  assert.equal(normShip(JSON.parse(JSON.stringify(sh))).contract.chapter, 9);
});

test('la migración 0018 convierte la historia, los capítulos y los avisos de las alianzas, y nada más', () => {
  const { env, player } = server({}, ['0018']), db = env.DB.raw, ana = player('Ana');
  const add = db.prepare("INSERT INTO alliances (id, name, founder_id, created_at, story) VALUES (?, ?, ?, 0, ?)");
  add.run('a', 'A', ana.id, '{"canopo":6}'); add.run('b', 'B', ana.id, '{"zeta":7,"canopo":7}');
  add.run('c', 'C', ana.id, '{"canopo":5}'); add.run('d', 'D', ana.id, '{"zeta":6}');
  const trip = db.prepare("INSERT INTO alliance_trips (id, alliance_id, kind, chapter, from_system, to_system, created_at, closes_at, status) VALUES (?, 'a', ?, ?, ?, ?, 0, 0, 'sailing')");
  trip.run('t1', 'chapter', 6, 'canopo', 'canopo'); trip.run('t2', 'chapter', 6, 'zeta', 'zeta'); trip.run('t3', 'trip', null, 'madre', 'canopo');
  const msg = db.prepare("INSERT INTO alliance_messages (alliance_id, kind, body, created_at) VALUES ('a', ?, ?, 0)");
  msg.run('story_done', '{"s":"canopo","c":6,"n":["Ana"]}'); msg.run('chapter_go', '{"s":"zeta","c":6}');
  msg.run('text', '{"s":"canopo","c":6}'); msg.run('text', 'hola');
  db.exec(SQL);
  assert.deepEqual(db.prepare('SELECT story FROM alliances ORDER BY id').all().map((r) => JSON.parse(r.story)),
    [{ canopo: 9 }, { zeta: 7, canopo: 10 }, { canopo: 5 }, { zeta: 6 }]);
  assert.deepEqual(db.prepare('SELECT chapter FROM alliance_trips ORDER BY id').all().map((r) => r.chapter), [9, 6, null]);
  assert.deepEqual(db.prepare('SELECT body FROM alliance_messages ORDER BY id').all().map((r) => r.body),
    ['{"s":"canopo","c":9,"n":["Ana"]}', '{"s":"zeta","c":6}', '{"s":"canopo","c":6}', 'hola']);
});

test('fundar una alianza: la app de antes no manda su numeración y se convierte; la nueva, no', async () => {
  const { player } = server({ TRAVEL_ON: '1' }), ana = player('Ana'), bea = player('Bea');
  assert.deepEqual((await ana.post('', { name: 'Las de antes', story: { canopo: 7 } })).alliance.story, { canopo: 10 });
  assert.deepEqual((await bea.post('', { name: 'Las nuevas', story: { canopo: 7 }, storyV: STORY_V })).alliance.story, { canopo: 7 });
});
