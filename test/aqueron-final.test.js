// El final de Aquerón en el servidor (docs/plan-aqueron.md, fase 4): no se vota
// sí o no, sino cuál. Cada uno elige sellar, abrir o no ir; salen los dos grupos
// a la vez y el primero que reúne su cuota decide el final.
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { STORY_FINAL_PTS } from '../src/alliance.js';
import { SYSTEMS } from '../public/js/systems.js';
import { server } from './server.js';

const DAY = 864e5, T0 = Date.parse('2026-12-10T10:00:00Z');
let player, env;
beforeEach(() => {
  mock.timers.enable({ apis: ['Date'], now: T0 });
  ({ env, player } = server({ TRAVEL_ON: '1' }));
});
afterEach(() => mock.timers.reset());

// Las cuatro pistas y los capítulos 1 a 7 de Aquerón hechos.
const CLUES = Object.fromEntries(['zeta', 'umbral', 'canopo', 'betelgeuse'].map((id) => [id, SYSTEMS[id].story.length]));
const STORY = { ...CLUES, aqueron: 7 };
async function allianceIn(story, founder, ...others) {
  const { alliance } = await founder.post('', { name: 'Los Valientes', system: 'aqueron', story });
  for (const o of others) {
    await founder.post('/invite', { userId: o.id });
    await o.post('/accept', { allianceId: alliance.id });
  }
  return alliance.id;
}
const chat = async (p) => (await p.get('/messages')).messages
  .filter((m) => /^(chapter|story)_/.test(m.kind)).map((m) => `${m.kind}:${JSON.parse(m.body).e ?? ''}:${(JSON.parse(m.body).n ?? []).join(',')}`);

test('la carrera: cada uno elige; salen los dos grupos y el primero en llegar decide el final', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai'), dan = player('Dan'), eva = player('Eva');
  await allianceIn(STORY, ana, bea, cai, dan, eva);
  const { alliance: { trip } } = await bea.post('/chapter', { ending: 'abrir' });
  assert.equal(trip.chapter, 8);
  assert.deepEqual(trip.endings, { [bea.id]: 'abrir' });
  // decir que sí es elegir una versión
  assert.equal((await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).error, 'bad_ending');
  assert.equal((await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes', ending: 'huir' })).error, 'bad_ending');
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes', ending: 'sellar' });
  await dan.post('/trip/vote', { tripId: trip.id, vote: 'yes', ending: 'sellar' });
  await eva.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  // el fundador dice que no y aun así salen: no hay veto
  const r = await ana.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  assert.equal(r.alliance.trip, null);
  const chs = r.alliance.chapters;
  assert.deepEqual(chs.map((c) => [c.ending, c.quota, c.crew.map((m) => m.name).join(',')]),
    [['sellar', 2 * STORY_FINAL_PTS, 'Cai,Dan'], ['abrir', STORY_FINAL_PTS, 'Bea']]);
  assert.equal((await cai.get()).alliance.chapter.ending, 'sellar');   // el tuyo
  assert.equal((await bea.get()).alliance.chapter.ending, 'abrir');
  assert.deepEqual((await chat(eva)).slice(-2), ['chapter_go:sellar:Cai,Dan', 'chapter_go:abrir:Bea']);

  // la cuota es por persona: Bea sola necesita la mitad que el otro grupo
  const [sellar, abrir] = chs;
  await cai.post('/chapter/progress', { tripId: sellar.id, points: STORY_FINAL_PTS });
  mock.timers.tick(3600e3);
  const w = await bea.post('/chapter/progress', { tripId: abrir.id, points: STORY_FINAL_PTS });
  assert.equal(w.alliance.mine.status, 'done');
  assert.equal(w.alliance.story.aqueron, 8);
  assert.deepEqual(w.alliance.endings, { aqueron: 'abrir' });
  assert.deepEqual(w.alliance.chapters, []);
  // el otro grupo llega tarde: su capítulo queda perdido y ya no suma
  const c = await cai.get();
  assert.deepEqual([c.alliance.mine.status, c.alliance.mine.ending], ['lost', 'sellar']);
  assert.deepEqual(c.alliance.endings, { aqueron: 'abrir' });
  assert.equal((await dan.post('/chapter/progress', { tripId: sellar.id, points: STORY_FINAL_PTS })).error, 'no_chapter');
  // quien no fue también lo sabe; el hito, con el final y quién lo consiguió
  assert.deepEqual((await eva.get()).alliance.endings, { aqueron: 'abrir' });
  assert.deepEqual((await chat(eva)).at(-1), 'story_done:abrir:Bea');
  assert.equal((await ana.post('/chapter', { ending: 'sellar' })).error, 'no_chapter');   // no se vuelve a jugar
});

test('si todos eligen lo mismo, no hay carrera; si nadie elige, no hay final', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceIn(STORY, ana, bea);
  let { alliance: { trip } } = await ana.post('/chapter', { ending: 'sellar' });
  let r = await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes', ending: 'sellar' });
  assert.deepEqual(r.alliance.chapters.map((c) => [c.ending, c.quota]), [['sellar', 2 * STORY_FINAL_PTS]]);
  // otra alianza: quien propone se retira y nadie más elige
  const cai = player('Cai'), dan = player('Dan');
  await allianceIn(STORY, cai, dan);
  ({ alliance: { trip } } = await dan.post('/chapter', { ending: 'abrir' }));
  await dan.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  mock.timers.tick(3 * DAY + 1);
  r = await cai.get();
  assert.deepEqual([r.alliance.trip, r.alliance.chapters], [null, []]);
  assert.equal((await cai.post('/chapter', { ending: 'abrir' })).status, 201);   // se puede volver a proponer
});

test('quien funda una alianza nueva se lleva el final, solo si terminó la historia', async () => {
  const ana = player('Ana');
  let r = await ana.post('', { name: 'Los Nuevos', system: 'madre', story: { ...CLUES, aqueron: 8 }, endings: { aqueron: 'sellar', zeta: 'abrir' } });
  assert.deepEqual(r.alliance.endings, { aqueron: 'sellar' });
  await ana.post('/leave');
  r = await ana.post('', { name: 'Los Otros', system: 'madre', story: STORY, endings: { aqueron: 'abrir' } });
  assert.deepEqual(r.alliance.endings, {});
});

test('sin la migración 0014 el final no se puede proponer, y la alianza no manda finales', async () => {
  ({ player } = server({ TRAVEL_ON: '1' }, ['0014']));
  const ana = player('Ana');
  const { alliance } = await ana.post('', { name: 'Los Valientes', system: 'aqueron', story: STORY, endings: { aqueron: 'sellar' } });
  assert.equal('endings' in alliance, false);
  const r = await ana.post('/chapter', { ending: 'sellar' });
  assert.deepEqual([r.status, r.error], [503, 'not_ready']);
});
