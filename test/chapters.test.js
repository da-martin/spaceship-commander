// Capítulos de historia en grupo en el servidor (docs/plan-viajes.md, fase 6):
// se votan como un viaje, quien no va sigue en la alianza, una sola cuota
// compartida y la historia de la alianza.
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, STORY_FINAL_PTS as S_FINAL, STORY_PTS as S_PTS, SYSTEM_CHAPTERS, SYSTEM_FINALE, chapterPts } from '../src/alliance.js';
import { STORY_FINAL_PTS, STORY_PTS } from '../public/js/config.js';
import { SYSTEMS } from '../public/js/systems.js';
import { server } from './server.js';

const DAY = 864e5, T0 = Date.parse('2026-11-20T10:00:00Z');
let player, env;
beforeEach(() => {
  mock.timers.enable({ apis: ['Date'], now: T0 });
  ({ env, player } = server({ TRAVEL_ON: '1' }));
});
afterEach(() => mock.timers.reset());
const later = (ms) => mock.timers.tick(ms);

// Una alianza en `system` con `story` hecha, y los demás dentro.
async function allianceIn(system, story, founder, ...others) {
  const { alliance } = await founder.post('', { name: 'Los Valientes', system, story });
  for (const o of others) {
    await founder.post('/invite', { userId: o.id });
    await o.post('/accept', { allianceId: alliance.id });
  }
  return alliance.id;
}
const chat = async (p) => (await p.get('/messages')).messages
  .filter((m) => /^(chapter|story)_/.test(m.kind)).map((m) => `${m.kind}:${m.name ?? ''}:${m.body}`);
const body = (c, n) => JSON.stringify({ s: 'zeta', c, ...(n ? { n } : {}) });
const crew = (ch) => Object.fromEntries(ch.crew.map((m) => [m.name, m.left ? 'fuera' : m.points]));

test('los capítulos del servidor son los del juego, y su cuota la de config.js', () => {
  for (const [id, sys] of Object.entries(SYSTEMS)) {
    // el final con varias versiones (Aquerón) cuenta como un capítulo más, después de `story`
    assert.equal(SYSTEM_CHAPTERS[id], sys.story.length + (sys.endings.length ? 1 : 0), id);
    assert.equal(SYSTEM_FINALE[id], sys.finale, id);
    assert.deepEqual(ENDINGS[id] ?? [], sys.endings.map((m) => m.ending), id);
  }
  assert.equal(S_PTS, STORY_PTS);
  assert.equal(S_FINAL, STORY_FINAL_PTS);
  assert.equal(chapterPts('zeta', 1), 60);   // eran 50 hasta diciembre de 2026
  assert.equal(chapterPts('zeta', 9), 90);   // el final de la historia (eran 75)
  assert.equal(chapterPts('zeta', 10), 60);  // el epílogo, como uno cualquiera
});

test('sin TRAVEL_ON las rutas de capítulo no existen; sin la migración 0010, «no preparado»', async () => {
  ({ player } = server());
  const ana = player('Ana');
  await allianceIn('zeta', {}, ana);
  assert.equal((await ana.post('/chapter')).status, 404);
  ({ player } = server({ TRAVEL_ON: '1' }, ['0010', '0018']));
  const bea = player('Bea');
  const r = await bea.post('', { name: 'Las Otras', system: 'zeta' });
  assert.equal(r.status, 201);
  assert.equal(r.alliance.system, 'madre');
  assert.deepEqual(r.alliance.story, {});
  assert.equal((await bea.post('/chapter')).error, 'not_ready');
  assert.equal((await bea.post('/trip', { to: 'zeta' })).error, 'not_ready');
});

test('la alianza nace con la historia de quien la funda; lo que no existe se descarta', async () => {
  const ana = player('Ana');
  const r = await ana.post('', { name: 'Los Valientes', system: 'zeta', story: { zeta: 3, umbral: 99, madre: 2, atlantida: 1, canopo: 'x' } });
  assert.deepEqual(r.alliance.story, { zeta: 3, umbral: 6 });
  assert.equal(r.alliance.chapter, null);
  assert.equal(r.alliance.mine, null);
});

test('alianza de uno: proponer es salir al momento, con la cuota de uno', async () => {
  const ana = player('Ana');
  await allianceIn('zeta', { zeta: 2 }, ana);
  const r = await ana.post('/chapter');
  assert.equal(r.status, 201);
  assert.equal(r.alliance.trip, null);
  const ch = r.alliance.chapter;
  assert.equal(ch.system, 'zeta');
  assert.equal(ch.chapter, 3);
  assert.equal(ch.quota, 60);
  assert.equal(ch.status, 'sailing');
  assert.equal(ch.departedAt, T0);
  assert.deepEqual(crew(ch), { Ana: 0 });
  assert.deepEqual(r.alliance.mine, ch);
  assert.equal(r.alliance.system, 'zeta');
  assert.deepEqual(await chat(ana), [`chapter_propose:Ana:${body(3)}`, `chapter_go::${body(3, ['Ana'])}`]);
});

test('proponer: solo con historia por hacer, una propuesta a la vez, ni en un salto ni con otro capítulo en curso', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceIn('madre', {}, cai);
  assert.equal((await cai.post('/chapter')).error, 'no_chapter');    // el Sistema Madre no tiene historia
  await allianceIn('zeta', { zeta: 10 }, ana);
  assert.equal((await ana.post('/chapter')).error, 'no_chapter');    // historia terminada, con su epílogo
  await bea.post('', { name: 'Las Otras', system: 'madre' });
  await bea.post('/trip', { to: 'umbral' });                          // alianza de uno: salta ya
  assert.equal((await bea.post('/chapter')).error, 'jumping');
  later(DAY);
  const r = await bea.post('/chapter');
  assert.equal(r.alliance.chapter.chapter, 1);
  assert.equal((await bea.post('/chapter')).error, 'chapter_on');
  assert.equal((await bea.post('/trip', { to: 'madre' })).error, 'chapter_on');
});

test('se vota como un viaje y no se puede proponer otra cosa mientras tanto', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceIn('zeta', {}, ana, bea, cai);
  const { alliance: { trip } } = await bea.post('/chapter');
  assert.equal(trip.kind, 'chapter');
  assert.equal(trip.chapter, 1);
  assert.equal(trip.to, 'zeta');
  assert.equal(trip.closesAt, T0 + 3 * DAY);
  assert.deepEqual(trip.votes, { [bea.id]: 'yes' });
  assert.equal((await ana.post('/chapter')).error, 'trip_open');
  assert.equal((await ana.post('/trip', { to: 'madre' })).error, 'trip_open');
  await ana.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  const r = await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });   // todos que sí: salen ya
  assert.equal(r.alliance.trip, null);
  assert.equal(r.alliance.chapter.quota, 180);
  assert.deepEqual(crew(r.alliance.chapter), { Ana: 0, Bea: 0, Cai: 0 });
});

test('al cerrar, con el sí del fundador salen los del sí; quien dijo que no sigue en la alianza', async () => {
  const [ana, bea, cai, dan] = ['Ana', 'Bea', 'Cai', 'Dan'].map(player);
  await allianceIn('zeta', {}, ana, bea, cai, dan);
  const { alliance: { trip } } = await bea.post('/chapter');
  await ana.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'no' });   // Dan no vota
  later(4 * DAY);
  const r = await dan.get();
  assert.deepEqual(r.alliance.members.map((m) => m.name), ['Ana', 'Bea', 'Cai', 'Dan']);
  assert.equal(r.alliance.chapter.departedAt, T0 + 3 * DAY);
  assert.equal(r.alliance.chapter.quota, 120);
  assert.deepEqual(crew(r.alliance.chapter), { Ana: 0, Bea: 0 });
  assert.equal(r.alliance.mine, null);   // Dan no va
  assert.equal((await ana.get()).alliance.mine.id, trip.id);
  assert.deepEqual((await dan.get()).alliance.chapter.id, trip.id);
});

test('el fundador tiene la última palabra; retirar y cancelar dejan su aviso', async () => {
  const [ana, bea, cai] = ['Ana', 'Bea', 'Cai'].map(player);
  await allianceIn('zeta', {}, ana, bea, cai);
  let { alliance: { trip } } = await bea.post('/chapter');
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  assert.equal((await ana.post('/trip/vote', { tripId: trip.id, vote: 'no' })).alliance.trip, null);
  ({ alliance: { trip } } = await cai.post('/chapter'));
  await cai.post('/trip/withdraw');
  assert.deepEqual(await chat(ana), [
    `chapter_propose:Bea:${body(1)}`, `chapter_cancel:Ana:${body(1)}`,
    `chapter_propose:Cai:${body(1)}`, `chapter_withdraw:Cai:${body(1)}`,
  ]);
});

test('cuota compartida: cada uno envía su total; reenviar no cuenta doble y deshacer lo baja', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceIn('zeta', {}, ana, bea);
  const { alliance: { trip } } = await ana.post('/chapter');
  const ch = (await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  await ana.post('/chapter/progress', { tripId: ch.id, points: 30.5 });
  await ana.post('/chapter/progress', { tripId: ch.id, points: 30.5 });
  let r = await bea.post('/chapter/progress', { tripId: ch.id, points: 40 });
  assert.deepEqual(crew(r.alliance.chapter), { Ana: 30.5, Bea: 40 });
  r = await bea.post('/chapter/progress', { tripId: ch.id, points: 38 });
  assert.deepEqual(crew(r.alliance.chapter), { Ana: 30.5, Bea: 38 });
  assert.equal((await bea.post('/chapter/progress', { tripId: ch.id, points: -1 })).error, 'bad_request');
  assert.equal((await bea.post('/chapter/progress', { tripId: ch.id, points: '3' })).error, 'bad_request');
  assert.equal((await bea.post('/chapter/progress', { tripId: 'otro', points: 3 })).error, 'no_chapter');
});

test('termina para todos al llegar a la cuota: la historia avanza para toda la alianza', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceIn('zeta', { zeta: 4 }, ana, bea, cai);
  const { alliance: { trip } } = await ana.post('/chapter');
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  await cai.post('/trip/vote', { tripId: trip.id, vote: 'no' });
  await ana.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  later(3 * DAY);
  const ch = (await ana.get()).alliance.chapter;
  assert.equal(ch.quota, 120);
  await ana.post('/chapter/progress', { tripId: ch.id, points: 70 });
  later(3600e3);
  const r = await bea.post('/chapter/progress', { tripId: ch.id, points: 50 });
  assert.equal(r.alliance.chapter, null);
  assert.equal(r.alliance.mine.status, 'done');
  assert.equal(r.alliance.mine.doneAt, T0 + 3 * DAY + 3600e3);
  assert.deepEqual(r.alliance.story, { zeta: 5 });
  const c = await cai.get();
  assert.deepEqual(c.alliance.story, { zeta: 5 });   // también para quien no fue
  assert.equal(c.alliance.mine, null);
  assert.equal((await bea.post('/chapter/progress', { tripId: ch.id, points: 50 })).error, 'no_chapter');
  assert.deepEqual((await chat(cai)).at(-1), `chapter_done::${body(5, ['Ana', 'Bea'])}`);
  assert.equal((await ana.post('/chapter')).alliance.trip.chapter, 6);
});

test('lo enviado nunca pasa de la cuota', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceIn('zeta', {}, ana, bea);
  const { alliance: { trip } } = await ana.post('/chapter');
  const ch = (await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  const r = await ana.post('/chapter/progress', { tripId: ch.id, points: 9999 });
  assert.equal(r.alliance.mine.status, 'done');
  assert.deepEqual(crew(r.alliance.mine), { Ana: 120, Bea: 0 });
});

test('el capítulo final pide 90 por cada uno y su hito es el de la historia completada', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceIn('zeta', { zeta: 8 }, ana, bea);
  const { alliance: { trip } } = await ana.post('/chapter');
  const ch = (await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  assert.equal(ch.chapter, 9);
  assert.equal(ch.quota, 180);
  await ana.post('/chapter/progress', { tripId: ch.id, points: 90 });
  const r = await bea.post('/chapter/progress', { tripId: ch.id, points: 90 });
  assert.deepEqual(r.alliance.story, { zeta: 9 });
  assert.deepEqual((await chat(ana)).at(-1), `story_done::${body(9, ['Ana', 'Bea'])}`);
});

test('después del final llega el epílogo: cuota de 60 y su hito es el de un capítulo', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceIn('zeta', { zeta: 9 }, ana, bea);
  const { alliance: { trip } } = await ana.post('/chapter');
  const ch = (await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  assert.equal(ch.chapter, 10);
  assert.equal(ch.quota, 120);
  await ana.post('/chapter/progress', { tripId: ch.id, points: 60 });
  const r = await bea.post('/chapter/progress', { tripId: ch.id, points: 60 });
  assert.deepEqual(r.alliance.story, { zeta: 10 });
  assert.deepEqual((await chat(ana)).at(-1), `chapter_done::${body(10, ['Ana', 'Bea'])}`);
  assert.equal((await ana.post('/chapter')).error, 'no_chapter');
});

test('abandonar: lo aportado cuenta, la cuota baja y, si ya se llega, termina para los que quedan', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  await allianceIn('zeta', {}, ana, bea, cai);
  const { alliance: { trip } } = await ana.post('/chapter');
  await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' });
  const ch = (await cai.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  await ana.post('/chapter/progress', { tripId: ch.id, points: 60 });
  await cai.post('/chapter/progress', { tripId: ch.id, points: 20 });
  let r = await cai.post('/chapter/leave', { tripId: ch.id });
  assert.equal(r.alliance.chapter.quota, 120);
  assert.deepEqual(crew(r.alliance.chapter), { Ana: 60, Bea: 0, Cai: 'fuera' });
  assert.equal((await cai.post('/chapter/progress', { tripId: ch.id, points: 30 })).error, 'not_crew');
  assert.equal((await cai.post('/chapter/leave', { tripId: ch.id })).error, 'not_crew');
  r = await bea.post('/chapter/progress', { tripId: ch.id, points: 20 });   // 60 + 20 + 20 = 100 de 120
  assert.equal(r.alliance.chapter.id, ch.id);
  r = await bea.post('/chapter/leave', { tripId: ch.id });                 // la cuota baja a 60: ya se llega
  assert.equal(r.alliance.mine.status, 'done');
  assert.equal(r.alliance.mine.quota, 60);
  const log = await chat(ana);
  assert.deepEqual(log.slice(-3), [`chapter_leave:Cai:${body(1)}`, `chapter_leave:Bea:${body(1)}`, `chapter_done::${body(1, ['Ana'])}`]);
});

test('si abandonan todos se cancela, y se puede volver a proponer el mismo', async () => {
  const ana = player('Ana');
  await allianceIn('zeta', {}, ana);
  const ch = (await ana.post('/chapter')).alliance.chapter;
  const r = await ana.post('/chapter/leave', { tripId: ch.id });
  assert.equal(r.alliance.chapter, null);
  assert.equal(r.alliance.mine.status, 'cancelled');
  assert.deepEqual(r.alliance.story, {});
  assert.deepEqual((await chat(ana)).at(-1), `chapter_cancel::${body(1)}`);
  assert.equal((await ana.post('/chapter')).alliance.chapter.chapter, 1);
});

test('salir de la alianza es abandonar el capítulo; quien entra durante uno no se suma', async () => {
  const ana = player('Ana'), bea = player('Bea'), cai = player('Cai');
  const id = await allianceIn('zeta', {}, ana, bea);
  const { alliance: { trip } } = await ana.post('/chapter');
  const ch = (await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  await bea.post('/chapter/progress', { tripId: ch.id, points: 10 });
  await bea.post('/leave');
  let r = await ana.get();
  assert.equal(r.alliance.chapter.quota, 60);
  assert.deepEqual(crew(r.alliance.chapter), { Ana: 0, Bea: 'fuera' });
  await ana.post('/invite', { userId: cai.id });
  r = await cai.post('/accept', { allianceId: id });
  assert.equal(r.alliance.chapter.id, ch.id);
  assert.equal(r.alliance.mine, null);
  assert.equal((await cai.post('/chapter/progress', { tripId: ch.id, points: 50 })).error, 'not_crew');
});

test('un capítulo no cambia de sistema ni aparece como salto', async () => {
  const ana = player('Ana');
  await allianceIn('zeta', {}, ana);
  const r = await ana.post('/chapter');
  assert.equal(r.alliance.jump, null);
  assert.equal(env.DB.raw.prepare('SELECT system FROM alliances').get().system, 'zeta');
});

test('los capítulos que ya estaban en marcha siguen con la cuota de antes (50 por cada uno)', async () => {
  const ana = player('Ana'), bea = player('Bea');
  await allianceIn('zeta', {}, ana, bea);
  const { alliance: { trip } } = await ana.post('/chapter');
  const ch = (await bea.post('/trip/vote', { tripId: trip.id, vote: 'yes' })).alliance.chapter;
  assert.equal(ch.quota, 120);
  env.DB.raw.prepare('UPDATE alliance_trips SET per = NULL, quota = 100 WHERE id = ?').run(ch.id);   // salió antes del cambio
  let r = await ana.post('/chapter/progress', { tripId: ch.id, points: 50 });
  assert.equal(r.alliance.chapter.quota, 100);
  r = await bea.post('/chapter/progress', { tripId: ch.id, points: 50 });
  assert.equal(r.alliance.mine.status, 'done');
});

test('sin la migración 0013 los capítulos piden la cuota de ahora', async () => {
  ({ env, player } = server({ TRAVEL_ON: '1' }, ['0013']));
  const ana = player('Ana');
  await allianceIn('zeta', {}, ana);
  const ch = (await ana.post('/chapter')).alliance.chapter;
  assert.equal(ch.quota, 60);
  const r = await ana.post('/chapter/progress', { tripId: ch.id, points: 60 });
  assert.equal(r.alliance.mine.status, 'done');
});
