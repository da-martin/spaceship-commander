// La oficial de enlace de la nave insignia (docs/plan-nave-insignia.md, «La voz», fase 6): cada
// jugador elige su tono y su nombre, y ella comenta en el chat los momentos grandes.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LIAISON_NAME_MAX, LIAISON_TONE, LIAISON_TONES } from '../public/js/config.js';
import { LIAISON_EVENTS, LIAISON_LINES, LIAISON_SLOTS, liaisonEvent, liaisonOf, liaisonOn, liaisonSays, setLiaison } from '../public/js/core/liaison.js';
import { normLiaison, normShip } from '../public/js/store.js';
import { clock, fresh, restore, seed } from './helpers.js';

const T = new Date('2026-12-14T10:00:00').getTime(), H = 36e5;
beforeEach(() => { clock('2026-12-14T10:00:00'); seed(); });
afterEach(restore);

const here = { hull: 'lanza', name: 'Albatros', launchedAt: T - 10 * H, arrivesAt: null, rooms: {} };
const msg = (id, kind, body = '', o = {}) => ({ id, kind, body, name: 'Sierra', userId: 7, createdAt: T - H, ...o });
const all = (t) => Object.values(LIAISON_LINES[t]).flat();

test('los cuatro tonos, cada uno con su nombre y frases para cada momento', () => {
  assert.deepEqual(Object.keys(LIAISON_LINES), Object.keys(LIAISON_TONES));
  assert.deepEqual(Object.keys(LIAISON_TONES), ['calida', 'seca', 'humor', 'solemne']);
  for (const [t, T] of Object.entries(LIAISON_TONES)) {
    assert.ok(T.label && T.name && T.name.length <= LIAISON_NAME_MAX, t);
    assert.deepEqual(Object.keys(LIAISON_LINES[t]), LIAISON_EVENTS, t);
    for (const ev of LIAISON_EVENTS) {
      const lines = LIAISON_LINES[t][ev];
      assert.ok(lines.length >= (ev === 'hello' || ev === 'max' ? 2 : 3), `${t} ${ev}`);
      assert.equal(new Set(lines).size, lines.length, `${t} ${ev}: repetidas`);
    }
    // se presenta con su nombre; en lo demás no hace falta
    for (const h of LIAISON_LINES[t].hello) assert.match(h, /\{name\}/, `${t}: ${h}`);
    for (const r of LIAISON_LINES[t].room) assert.match(r, /\{nivel\}/, `${t}: ${r}`);
    for (const j of LIAISON_LINES[t].join) assert.match(j, /\{quien\}/, `${t}: ${j}`);
  }
});

test('solo usan los huecos de su momento, no marcan el género de quien habla y no citan ninguna película', () => {
  for (const t of Object.keys(LIAISON_LINES)) for (const ev of LIAISON_EVENTS) for (const l of LIAISON_LINES[t][ev]) {
    for (const [, k] of l.matchAll(/\{([^}]*)\}/g)) assert.ok(LIAISON_SLOTS[ev].includes(k), `${t} ${ev}: {${k}} en «${l}»`);
    // cada uno le pone el nombre que quiere: nada de «estoy lista» ni «encantado»
    assert.doesNotMatch(l, /\b(estoy|me siento|soy|quedo)\s+(list|encantad|content|orgullos|segur|cansad|preparad|dispuest|emocionad)[oa]s?\b/i, `${t}: ${l}`);
    assert.doesNotMatch(l, /\b(encantad|orgullos)[oa]\b/i, `${t}: ${l}`);
    // el tono solemne recuerda un ambiente, sin citarlo; y «Navegación» es de la tripulación
    assert.doesNotMatch(l, /cofrad|especia|navega|pleg|plieg|arrakis|melange|bene gesserit|kwisatz|muad|sietch|fremen|presciencia/i, `${t}: ${l}`);
    // la isla secreta tampoco
    assert.doesNotMatch(l, /aquer/i, `${t}: ${l}`);
  }
});

test('qué avisos del chat comenta: la llegada, las salas, los miembros nuevos, el final de una historia y los saltos', () => {
  assert.equal(liaisonEvent(msg(1, 'flag_arrive', '{"s":"canopo"}')).ev, 'hello');
  assert.equal(liaisonEvent(msg(1, 'flag_launch', '{"s":"madre","a":null}')).ev, 'hello');   // en casa, botarla es llegar
  assert.equal(liaisonEvent(msg(1, 'flag_launch', '{"s":"canopo","a":123}')), null);         // de camino: aún no
  assert.equal(liaisonEvent(msg(1, 'flag_level', '{"r":"build","l":2}')), null);             // la obra, tampoco
  assert.deepEqual(liaisonEvent(msg(1, 'flag_level', '{"r":"nav","l":2}')), { ev: 'room', vars: { sala: 'la Astrometría', nivel: '2' } });
  assert.equal(liaisonEvent(msg(1, 'flag_level', '{"r":"nav","l":4}')).ev, 'room');
  assert.equal(liaisonEvent(msg(1, 'flag_level', '{"r":"nav","l":5}')).ev, 'max');
  assert.equal(liaisonEvent(msg(1, 'flag_level', '{"r":"hangar","l":4}')).ev, 'room');
  assert.equal(liaisonEvent(msg(1, 'flag_level', '{"r":"hangar","l":5}')).ev, 'max');
  assert.deepEqual(liaisonEvent(msg(1, 'join')), { ev: 'join', vars: { quien: 'Sierra' } });
  assert.equal(liaisonEvent(msg(1, 'story_done', '{"s":"umbral","c":6}')).vars.de, 'del Umbral');
  assert.deepEqual(liaisonEvent(msg(1, 'trip_arrive', 'canopo')).vars, { sis: 'Canopo', en: 'en Canopo', a: 'a Canopo', de: 'de Canopo' });
  for (const k of ['text', 'leave', 'kick', 'trip_sail', 'trip_propose', 'chapter_done', 'flag_order', 'flag_name', 'rank', 'repair']) assert.equal(liaisonEvent(msg(1, k, 'x')), null, k);
  for (const k of ['flag_level', 'story_done', 'trip_arrive']) assert.equal(liaisonEvent(msg(1, k, '{roto')), null, k);
});

test('solo habla con la nave botada y con la alianza, y de lo que pasó desde la botadura', () => {
  const m = msg(1, 'join');
  assert.equal(liaisonOn(null, m), false);
  assert.equal(liaisonOn({ ...here, launchedAt: null }, m), false);                  // en obra
  assert.equal(liaisonOn({ ...here, arrivesAt: T + H }, m), false);                  // de camino
  assert.equal(liaisonOn({ ...here, arrivesAt: T - 1 }, m), true);                   // ya ha llegado
  assert.equal(liaisonOn(here, { ...m, createdAt: here.launchedAt - 1 }), false);    // antes de botarla
  assert.equal(liaisonOn(here, m), true);
  assert.equal(liaisonSays(m, { ...here, arrivesAt: T + H }), null);
  assert.equal(liaisonSays(msg(1, 'text', 'hola'), here), null);
});

test('mientras no la eliges, la sobria y cálida con su nombre; después, la tuya', () => {
  const s = fresh();
  assert.equal(s.ship.liaison, null);
  assert.deepEqual(liaisonOf(), { tone: LIAISON_TONE, name: LIAISON_TONES[LIAISON_TONE].name, chosen: false });
  const say = liaisonSays(msg(4, 'flag_arrive', '{"s":"canopo"}'), here);
  assert.equal(say.name, 'Irene');
  assert.ok(LIAISON_LINES.calida.hello.map((l) => l.replace('{name}', 'Irene').replace('{nave}', 'Albatros')).includes(say.txt), say.txt);
  assert.equal(setLiaison('cofradia', 'X'), false);
  assert.equal(s.ship.liaison, null);
  assert.equal(setLiaison('solemne', '  Edric \n el  Viejo  '), true);
  assert.deepEqual(s.ship.liaison, { tone: 'solemne', name: 'Edric el Viejo' });
  const said = liaisonSays(msg(4, 'flag_arrive', '{"s":"canopo"}'), here);
  assert.equal(said.name, 'Edric el Viejo');
  assert.match(said.txt, /Edric el Viejo/);
  assert.ok(said.txt.includes('Albatros'));
  // vacío: el nombre que se propone con el tono; muy largo, cortado
  setLiaison('humor', '');
  assert.deepEqual(s.ship.liaison, { tone: 'humor', name: 'Solano' });
  setLiaison('seca', 'x'.repeat(50));
  assert.equal(s.ship.liaison.name.length, LIAISON_NAME_MAX);
});

test('cada aviso, su frase rellena: siempre la misma al repintar y nunca la misma dos veces seguidas', () => {
  const s = fresh();
  for (const tone of Object.keys(LIAISON_TONES)) {
    s.ship.liaison = { tone, name: 'Vega' };
    const cases = [msg(10, 'flag_arrive', '{}'), msg(11, 'flag_level', '{"r":"academy","l":2}'), msg(12, 'flag_level', '{"r":"academy","l":3}'),
      msg(13, 'join'), msg(14, 'story_done', '{"s":"zeta","c":5}'), msg(15, 'trip_arrive', 'umbral')];
    for (const m of cases) {
      const a = liaisonSays(m, here), b = liaisonSays(m, here);
      assert.ok(a, `${tone} ${m.kind}`);
      assert.deepEqual(a, b, `${tone} ${m.kind}: cambia al repintar`);
      assert.doesNotMatch(a.txt, /[{}]|undefined|NaN/, `${tone}: ${a.txt}`);
    }
    assert.match(liaisonSays(cases[4], here).txt, /de Zeta Reticuli/);
    assert.match(liaisonSays(cases[1], here).txt, /la Academia/);
    // dos miembros nuevos seguidos cuyo id daría la misma frase: la segunda cambia
    const n = LIAISON_LINES[tone].join.length, m1 = msg(20, 'join'), m2 = msg(20 + n, 'join', '', { name: 'Leo' });
    const plain = liaisonSays(m2, here).txt, after = liaisonSays(m2, here, { prevId: m1.id }).txt;
    assert.equal(plain.replace('Leo', 'Sierra'), liaisonSays(m1, here).txt);
    assert.notEqual(after.replace('Leo', 'Sierra'), liaisonSays(m1, here).txt);
  }
  // sin nombre propio, la nave se llama como la alianza
  s.ship.liaison = { tone: 'calida', name: 'Vega' };
  const said = Array.from({ length: 2 }, (_, i) => liaisonSays(msg(30 + i, 'flag_arrive', '{}'), { ...here, name: null }, { allianceName: 'Los Errantes' }).txt);
  assert.ok(said.every((t) => t.includes('Insignia de Los Errantes')), said.join(' | '));
});

test('la partida guarda la oficial: tono válido y nombre limpio; las de antes, sin elegir', () => {
  assert.equal(normLiaison(null), null);
  assert.equal(normLiaison({ tone: 'otro', name: 'X' }), null);
  assert.deepEqual(normLiaison({ tone: 'seca', name: '  Ana\u0007 Roca ' }), { tone: 'seca', name: 'Ana Roca' });
  assert.deepEqual(normLiaison({ tone: 'solemne' }), { tone: 'solemne', name: 'Aldara' });
  assert.equal(normLiaison({ tone: 'humor', name: 'y'.repeat(40) }).name.length, LIAISON_NAME_MAX);
  assert.equal(normShip({}).liaison, null);
  assert.deepEqual(normShip({ liaison: { tone: 'humor', name: 'Pepa' } }).liaison, { tone: 'humor', name: 'Pepa' });
});

test('la página: el chat pinta la oficial y la llegada de un salto; la sección, la fila y la hoja para elegirla', async () => {
  const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');
  const chat = await read('../public/js/ui/alliance-chat.js'), view = await read('../public/js/ui/flagship-view.js');
  assert.match(chat, /liaisonSays\(m,a\?\.flagship/);
  assert.match(chat, /trip_arrive:`✈ La alianza llega \$\{sys\('a'\)\}`/);
  assert.match(chat, /return baseHtml\(m,prev\)\+liaisonHtml\(m\)/);
  assert.match(view, /\$\{transit\?'':liaisonRow\(name\)\}/);
  assert.match(view, /data-liaison-ask/);
  assert.match(view, /if\(k==='liaison'\) return openLiaison\(\)/);
  assert.match(view, /doLiaison\(ui\.sheet\.tone,v\)/);
});
