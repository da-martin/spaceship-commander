// Amenaza y escudo de las misiones sin plazo (docs/plan-misiones.md, fase B, y
// docs/plan-impactos-tramos.md): un impacto de daño fijo a mitad de cada tramo; el escudo
// bloquea uno y luego deja pasar unos cuantos.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HIT, MODS, SHIELD_GAP, THREATS, threatFor } from '../public/js/config.js';
import { processDays } from '../public/js/core/day.js';
import { armShield, contractFrom, genOpenOffer, missionNight, shieldReady } from '../public/js/core/missions.js';
import { addEffort, undoMissionEffort } from '../public/js/core/ship.js';
import { checkStrikes, nextStrike, strikeCount } from '../public/js/core/strikes.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

// misión media normal aceptada el 12, con la amenaza de su tema. Sin ruta: 4 tramos iguales
// de 10 puntos, con los impactos en 5, 15, 25 y 35.
const mission = (over = {}) => ({
  id: 'm1', kind: 'open', mid: 'esc-magnate', topic: 'Escolta', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 40, progress: 0,
  reward: { mc: 480, mats: { ale: 2 } }, urgent: false, postedOn: '2026-11-12', threat: 'pirates',
  acceptedOn: '2026-11-12', acceptedAt: new Date('2026-11-12T10:00:00').getTime(),
  shield: { armed: false, wait: 0 }, heavy: false, hits: 0, blocked: 0, struck: 0, ...over,
});
const cond = (s) => s.ship.modules.comms.cond;
const withComms = () => fresh({ modules: { comms: { lv: 1, cond: 100 } } });
const offer = (over = {}) => ({ kind: 'open', topic: 'Escolta', threat: 'pirates', size: 'mid', window: 4, quota: 40, diff: 'normal', reward: { mc: 1, mats: {} }, postedOn: '2026-11-14', ...over });

test('cada tema tiene su amenaza, y las ofertas sin plazo la traen', () => {
  fresh();
  for (const t of ['Escolta', 'Patrulla', 'Minería', 'Exploración', 'Reconocimiento', 'Rescate', 'Transporte', 'Chárter']) assert.ok(THREATS[threatFor(t)], t);
  assert.equal(threatFor('Escolta'), 'pirates');
  for (let i = 0; i < 30; i++) { const o = genOpenOffer('2026-11-14'); assert.equal(o.threat, threatFor(o.topic)); }
});

test('al aceptar, el escudo empieza cargado y sin impactos', () => {
  fresh();
  const c = contractFrom(offer());
  assert.deepEqual(c.shield, { armed: false, wait: 0 });
  assert.equal(typeof c.heavy, 'boolean');
  assert.deepEqual([c.hits, c.blocked, c.struck], [0, 0, 0]);
  assert.equal(shieldReady(c), true);
});

test('un impacto a mitad de cada tramo, al cruzarla', () => {
  const s = withComms();
  s.ship.contract = mission();
  addEffort(4.9);
  assert.equal(s.ship.contract.hits, 0);
  assert.deepEqual(nextStrike(), { k: 0, n: 4, at: 5, left: 0.1 });
  addEffort(0.1);
  assert.equal(s.ship.contract.hits, 1);
  assert.equal(cond(s), 100 - HIT.normal);
  const e = s.ship.log.find((x) => x.title.startsWith('Piratas'));
  assert.equal(e.title, `Piratas: impacto en Antena −${HIT.normal} %`);
  assert.equal(e.lines.at(-1), 'Tramo 1 de 4.');
  assert.ok(!s.ship.log.some((x) => x.kind === 'wear'));   // no se cuenta como desgaste por hábitos o tareas
  assert.deepEqual(nextStrike(), { k: 1, n: 4, at: 15, left: 10 });
});

test('las noches ya no traen impactos', () => {
  const s = withComms();
  s.ship.contract = mission();
  s.ship.lastTick = '2026-11-08';
  processDays();
  assert.equal(s.ship.contract.hits, 0);
  assert.equal(cond(s), 100);
});

test('rápido o despacio, una misión con ruta recibe un impacto por tramo', () => {
  for (const steps of [[39], Array(39).fill(1)]) {
    const s = withComms();
    s.ship.contract = contractFrom(offer());
    s.ship.contract.heavy = false;
    assert.equal(strikeCount(s.ship.contract), 4);
    for (const n of steps) addEffort(n);
    assert.equal(s.ship.contract.hits, 4, `${steps.length} pasos`);
    assert.equal(s.ship.contract.struck, 4);
  }
});

test('con ruta, el impacto cae a mitad del tramo tal como mide ahora', () => {
  const s = withComms();
  const c = s.ship.contract = contractFrom(offer());
  c.route.legs[1].len = 12;   // un tramo más largo (Yacimiento o Parada técnica)
  c.progress = 10; c.struck = 1;
  assert.equal(nextStrike().at, 16);
});

test('el impacto fuerte hace el doble, y el siguiente ya viene sorteado', () => {
  const s = withComms();
  s.ship.contract = mission({ heavy: true });
  addEffort(5);
  assert.equal(cond(s), 100 - 2 * HIT.normal);
  assert.match(s.ship.log.find((x) => x.title.startsWith('Piratas')).title, /impacto fuerte/);
  assert.equal(typeof s.ship.contract.heavy, 'boolean');
});

test('el daño depende de la dificultad, no del ritmo', () => {
  const s = withComms();
  s.ship.contract = mission({ diff: 'hard' });
  addEffort(5);
  assert.equal(cond(s), 100 - HIT.hard);
});

test('el escudo bloquea un impacto y después deja pasar tres', () => {
  const s = withComms();
  s.ship.contract = mission({ quota: 60 });   // 6 tramos: impactos en 5, 15, 25, 35, 45 y 55
  assert.equal(SHIELD_GAP, 3);
  assert.equal(armShield(), true);
  addEffort(5);
  const c = s.ship.contract;
  assert.equal(cond(s), 100);
  assert.deepEqual([c.hits, c.blocked, c.shield.armed, c.shield.wait], [0, 1, false, 3]);
  for (const left of [2, 1]) {
    assert.equal(armShield(), false);
    addEffort(10);
    assert.equal(c.shield.wait, left);
  }
  addEffort(10);
  assert.deepEqual([c.hits, c.shield.wait], [3, 0]);
  assert.equal(armShield(), true);
  addEffort(10);
  assert.deepEqual([c.hits, c.blocked], [3, 2]);
});

test('desactivar el escudo no lo gasta', () => {
  const s = withComms();
  s.ship.contract = mission();
  armShield(); armShield(false);
  assert.equal(shieldReady(s.ship.contract), true);
  addEffort(5);
  assert.equal(s.ship.contract.hits, 1);
  assert.equal(shieldReady(s.ship.contract), true);   // sigue listo
});

test('deshacer no repite ni devuelve el impacto', () => {
  const s = withComms();
  s.ship.contract = mission();
  const g = { ef: 5 };
  g.c = addEffort(5, undefined, g);
  assert.equal(s.ship.contract.hits, 1);
  undoMissionEffort(g);
  assert.equal(s.ship.contract.progress, 0);
  assert.equal(cond(s), 100 - HIT.normal);
  addEffort(5);
  assert.equal(s.ship.contract.hits, 1);
});

test('Puenteo del escudo: el siguiente impacto no bloqueado cuesta la mitad', () => {
  const s = withComms();
  s.ship.contract = mission({ heavy: false, shield: { armed: false, wait: 2, extra: true } });
  addEffort(5);
  const c = s.ship.contract, half = Math.round(HIT.normal / 2);
  assert.equal(cond(s), 100 - half);   // 9 → 5, sin blindaje
  assert.deepEqual([c.hits, c.blocked, c.shield.wait, c.shield.extra], [1, 0, 1, false]);
  assert.ok(s.ship.log.at(-1).lines.includes(`Puenteo del escudo: absorbe ${HIT.normal - half} puntos (${HIT.normal} → ${half})`), s.ship.log.at(-1).lines.join(' | '));
});

test('Puenteo del escudo: el impacto fuerte también baja a la mitad (18 → 9)', () => {
  const s = withComms();
  s.ship.contract = mission({ heavy: true, shield: { armed: false, wait: 0, extra: true } });
  addEffort(5);
  const raw = 2 * HIT.normal;
  assert.equal(cond(s), 100 - Math.round(raw / 2));
  assert.ok(s.ship.log.at(-1).lines.includes(`Puenteo del escudo: absorbe ${Math.round(raw / 2)} puntos (${raw} → ${Math.round(raw / 2)})`), s.ship.log.at(-1).lines.join(' | '));
});

test('Puenteo del escudo: el escudo armado bloquea primero y la carga extra sigue para el siguiente', () => {
  const s = withComms();
  s.ship.contract = mission({ heavy: false, shield: { armed: true, wait: 0, extra: true } });
  addEffort(5);
  const c = s.ship.contract;
  assert.deepEqual([c.hits, c.blocked, cond(s), c.shield.extra, c.shield.wait], [0, 1, 100, true, SHIELD_GAP]);
  c.heavy = false;   // el siguiente impacto, normal
  addEffort(10);
  assert.deepEqual([c.hits, c.blocked, cond(s), c.shield.extra, c.shield.wait], [1, 1, 100 - Math.round(HIT.normal / 2), false, SHIELD_GAP - 1]);
});

test('una misión de antes del cambio no recibe los impactos que ya quedaron atrás', () => {
  const s = withComms();
  const { struck, ...old } = mission({ progress: 22 });
  s.ship.contract = old;
  assert.equal(nextStrike().k, 2);
  addEffort(1);
  assert.deepEqual([s.ship.contract.struck, s.ship.contract.hits], [2, 0]);
  addEffort(3);   // cruza 25
  assert.deepEqual([s.ship.contract.struck, s.ship.contract.hits], [3, 1]);
});

test('lo que cruza la mitad del último tramo y termina la misión trae el impacto igual', () => {
  const s = withComms();
  s.ship.contract = mission({ progress: 34, struck: 3 });
  addEffort(6);
  assert.equal(s.ship.contract, null);
  assert.equal(cond(s), 100 - HIT.normal);
});

test('las misiones sin amenaza (de antes, o urgentes) no reciben impactos', () => {
  const s = withComms();
  const { threat, shield, ...old } = mission();
  s.ship.contract = old;
  addEffort(10);
  assert.equal(checkStrikes(), 0);
  s.ship.contract = { ...mission(), kind: 'run', days: 3, endsAt: Date.now() + 864e5, endsOn: '2026-11-15' };
  addEffort(5);   // 10 + 5 = 15: por debajo de la sobrecarga (20 pts al día), sin impactos de amenaza
  assert.equal(cond(s), 100);
  missionNight('2026-11-13');
  assert.equal(cond(s), 100);
});

test('las partidas guardan la amenaza, el escudo y los impactos; una amenaza desconocida no trae impactos', () => {
  const sh = normShip({ contract: mission({ hits: 2, blocked: 1, heavy: true, struck: 3, shield: { armed: true, wait: 2 } }) });
  assert.deepEqual([sh.contract.threat, sh.contract.hits, sh.contract.blocked, sh.contract.heavy, sh.contract.struck], ['pirates', 2, 1, true, 3]);
  assert.deepEqual(sh.contract.shield, { armed: true, wait: 2 });
  // la carga extra del puenteo solo se conserva si es exactamente `true`
  assert.deepEqual(normShip({ contract: mission({ shield: { armed: false, wait: 1, extra: true } }) }).contract.shield, { armed: false, wait: 1, extra: true });
  assert.deepEqual(normShip({ contract: mission({ shield: { armed: false, wait: 1, extra: 'sí' } }) }).contract.shield, { armed: false, wait: 1 });
  // el escudo de antes (una fecha) queda listo; una espera imposible, también acotada
  assert.deepEqual(normShip({ contract: mission({ shield: { armed: false, readyOn: '2026-11-20' } }) }).contract.shield, { armed: false, wait: 0 });
  assert.equal(normShip({ contract: mission({ shield: { wait: 99 } }) }).contract.shield.wait, SHIELD_GAP);
  // sin `struck` (misión de antes) se queda sin él; uno que no es un número, también
  assert.equal('struck' in normShip({ contract: mission({ struck: 'x' }) }).contract, false);
  // `strikes`: cuántos tiene una misión sin ruta
  assert.equal(normShip({ contract: mission({ strikes: 5 }) }).contract.strikes, 5);
  assert.equal('strikes' in normShip({ contract: mission({ strikes: 99 }) }).contract, false);
  const bad = normShip({ contract: mission({ threat: 'dragones' }) }).contract;
  assert.deepEqual([bad.threat, bad.shield], [undefined, undefined]);
  const [o] = normShip({ board: { offers: [{ ...mission(), acceptedOn: undefined, expiresOn: '2026-11-16' }] } }).board.offers;
  assert.deepEqual([o.threat, o.shield], ['pirates', undefined]);
});

test('cada amenaza tiene varias frases de impacto, todas con el módulo, y frases de escudo', () => {
  for (const [k, T] of Object.entries(THREATS)) {
    assert.ok(T.hits.length >= 3, k);
    assert.ok(T.hits.every((h) => h.includes('{m}')), k);
    assert.ok(T.blocks.length >= 2 && T.blocks.every((h) => !h.includes('{m}')), k);
  }
  for (const [k, m] of Object.entries(MODS)) assert.match(m.the, new RegExp(`^(el|la|los|las) ${m.name}$`), k);
});

test('el impacto cuenta qué pasó y nombra el módulo dañado; el bloqueo, cómo aguantó el escudo', () => {
  const s = withComms();
  s.ship.contract = mission();
  addEffort(5);
  const [line] = s.ship.log.at(-1).lines;
  assert.ok(THREATS.pirates.hits.some((h) => h.replace('{m}', 'la Antena') === line), line);
  armShield(); addEffort(10);
  const e = s.ship.log.at(-1);
  assert.ok(THREATS.pirates.blocks.includes(e.lines[0]), e.lines[0]);
  assert.equal(e.lines[1], 'Tramo 2 de 4. Deja pasar 3 impactos antes de volver a estar listo.');
});
