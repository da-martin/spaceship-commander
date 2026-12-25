// Sistemas estelares (docs/plan-viajes.md, fase 1): la nave está siempre en uno
// y su ficha decide mercado, astillero, tablón y candidatos.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { MATS, MISSION_BY_ID, MOD_MC, MODS, REPAIR_MC, ROLES, TRAVEL_ON, SELL_RATE } from '../public/js/config.js';
import { genCandidates } from '../public/js/core/crew.js';
import { docked, genOpenOffer, missionStory, pickMission } from '../public/js/core/missions.js';
import { here, herePrep } from '../public/js/core/ship.js';
import { buyPrice, modCost, onSale, priceOf, repairCost, sellOf, yardClosed } from '../public/js/core/shipyard.js';
import { MISSIONS } from '../public/js/missions.js';
import { normShip } from '../public/js/store.js';
import { HOME, SYSTEMS, destinations, makeSystem, sysPrep } from '../public/js/systems.js';
import { clock, seed, fresh, restore } from './helpers.js';

const TEST = makeSystem({
  id: 'prueba', name: 'Kepler', market: { bio: 2, ale: 0 }, yard: { mult: 0.5, closed: ['engines'] },
  missions: MISSIONS.slice(0, 2), roles: ['navigator', 'engineer'],
});

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); SYSTEMS.prueba = TEST; });
afterEach(() => { delete SYSTEMS.prueba; restore(); });

// Pone la nave en el sistema de prueba.
const travel = (s) => { s.ship.system = 'prueba'; return s; };

test('una partida nueva empieza en el Sistema Madre', () => {
  const s = fresh();
  assert.equal(s.ship.system, HOME);
  assert.equal(here().name, 'Sistema Madre');
  assert.equal(herePrep('en'), 'en el Sistema Madre');
  assert.equal(herePrep('de'), 'del Sistema Madre');
  assert.equal(herePrep('a'), 'al Sistema Madre');
});

test('sin artículo, el nombre va tal cual tras la preposición', () => {
  assert.equal(sysPrep(TEST, 'de'), 'de Kepler');
  assert.equal(sysPrep(TEST, 'a'), 'a Kepler');
});

test('las partidas de antes de los viajes cargan en el Sistema Madre, con misiones normales; las ofertas con plazo se quitan', () => {
  const sh = normShip({
    contract: { id: 'c', mid: MISSIONS[0].id, endsOn: '2026-11-16', endsAt: 1, quota: 4, reward: { mc: 10 }, postedOn: '2026-11-13', diff: 'normal' },
    board: { offers: [{ id: 'o', quota: 3, reward: { mc: 9 }, postedOn: '2026-11-14', expiresOn: '2026-11-16', days: 2, diff: 'easy' }] },
  });
  assert.equal(sh.system, HOME);
  assert.equal(sh.contract.kind, 'run');
  assert.deepEqual(sh.board.offers, []);   // con plazo: ya no hay ofertas así en el tablón (docs/plan-sin-urgentes.md)
});

test('un sistema que no existe carga como Sistema Madre; uno que existe se conserva', () => {
  assert.equal(normShip({ system: 'atlantida' }).system, HOME);
  assert.equal(normShip({ system: 'toString' }).system, HOME);
  assert.equal(normShip({ system: 'prueba' }).system, 'prueba');
});

test('en el Sistema Madre todo vale lo mismo que antes', () => {
  fresh();
  assert.deepEqual(modCost('bridge'), { mc: Math.round(MOD_MC[0] * MODS.bridge.mcMult) });
  for (const k of ['ecos', 'nexos', 'ale', 'bio']) assert.ok(onSale(k));
  assert.equal(yardClosed('engines'), false);
});

test('el mercado multiplica el precio del día; con ×0 no se comercia', () => {
  const s = fresh();
  const base = { bio: priceOf('bio', '2026-11-14'), ecos: priceOf('ecos', '2026-11-14') };
  travel(s);
  assert.equal(priceOf('ecos', '2026-11-14'), base.ecos);   // sin multiplicador: ×1
  assert.ok(Math.abs(priceOf('bio', '2026-11-14') - base.bio * 2) <= 1);   // se redondea una vez
  assert.equal(sellOf('bio'), Math.floor(priceOf('bio') * SELL_RATE));
  assert.equal(buyPrice('bio'), priceOf('bio'));
  assert.equal(onSale('ale'), false);
  assert.equal(onSale('bio'), true);
});

test('el astillero aplica el multiplicador del sistema y cierra sus módulos', () => {
  const s = travel(fresh({ modules: { bridge: { lv: 1, cond: 80 } } }));
  assert.deepEqual(modCost('cargo'), { mc: Math.round(MOD_MC[0] * 0.5) });
  assert.equal(repairCost('bridge'), Math.ceil(20 * REPAIR_MC * 0.5));
  assert.equal(yardClosed('engines'), true);
  assert.equal(yardClosed('cargo'), false);
  s.ship.system = HOME;
  assert.equal(yardClosed('engines'), false);
});

test('el tablón sortea solo del catálogo del sistema', () => {
  const s = travel(fresh());
  const ids = new Set(TEST.missions.map((m) => m.id));
  for (let i = 0; i < 10; i++) assert.ok(ids.has(pickMission().id));
  const o = genOpenOffer('2026-11-14');
  assert.ok(ids.has(o.mid));
  assert.equal(o.kind, 'open');
  assert.equal(s.ship.system, 'prueba');
});

test('los candidatos salen de los roles del sistema', () => {
  travel(fresh());
  const roles = genCandidates().map((x) => x.role);
  assert.deepEqual([...roles].sort(), ['engineer', 'navigator']);
});

test('con una misión normal en curso no estás atracado', () => {
  const s = fresh();
  assert.equal(docked(), true);
  s.ship.contract = { id: 'c', kind: 'run' };
  assert.equal(docked(), false);
  s.ship.contract = { id: 'c' };   // sin tipo: por si acaso, fuera
  assert.equal(docked(), false);
});

/* ---------- Los sistemas de destino ---------- */
// Aquerón, el sistema oculto, va aparte (test/aqueron.test.js): no sale en la lista de
// destinos, su catálogo no tiene dos misiones de cada tipo y su historia no acaba en epílogo.
const OTHERS = Object.values(SYSTEMS).filter((s) => s.id !== HOME && s.id !== 'prueba' && !s.hidden);
const TOPICS = new Set(SYSTEMS[HOME].missions.map((m) => m.topic));

test('hay cuatro sistemas de destino, y con los viajes abiertos se va a todos desde el Sistema Madre', () => {
  assert.deepEqual(OTHERS.map((s) => s.id), ['zeta', 'umbral', 'canopo', 'betelgeuse']);
  assert.deepEqual(Object.values(SYSTEMS).filter((s) => s.hidden).map((s) => s.id), ['aqueron']);
  assert.equal(TRAVEL_ON, true);
  assert.deepEqual(destinations(HOME).map((s) => s.id).filter((id) => id !== 'prueba'), OTHERS.map((s) => s.id));
  // desde cualquier otro, solo se vuelve al Sistema Madre
  for (const s of OTHERS) assert.deepEqual(destinations(s.id).map((d) => d.id), [HOME]);
});

test('cada ficha es válida', () => {
  for (const s of OTHERS) {
    for (const k of Object.keys(s.market)) assert.ok(MATS.includes(k), `${s.id}: material ${k}`);
    for (const k of s.yard.closed) assert.ok(MODS[k], `${s.id}: módulo ${k}`);
    for (const r of s.roles) assert.ok(ROLES[r], `${s.id}: rol ${r}`);
    assert.ok(s.days > 0, s.id);
    assert.equal(s.travel.length, s.days, `${s.id}: un fragmento por día de salto`);
    for (const k of ['quote', 'desc', 'intro']) assert.ok(s[k].length > 20, `${s.id}: ${k}`);
    assert.equal(s.missions.length, 16, `${s.id}: catálogo`);
    for (const t of TOPICS) assert.equal(s.missions.filter((m) => m.topic === t).length, 2, `${s.id}: ${t}`);
    const open = s.missions.filter((m) => m.open).length;
    assert.ok(open >= 2 && open <= 3, `${s.id}: ${open} sin plazo`);
    for (const m of s.missions) for (const k of ['flavor', 'win', 'partial', 'fail']) assert.ok(m[k], `${m.id}: ${k}`);
  }
});

// Rutas conocidas (docs/plan-rutas-conocidas.md, fase 1): por ruta conocida la bitácora
// cuenta el viaje en dos entradas, un resumen al zarpar y una llegada corta. El del
// Sistema Madre es el de la vuelta; Aquerón, con un final, llega con la de ese final.
test('rutas conocidas: cada sistema tiene su resumen al zarpar y su llegada corta', () => {
  for (const s of Object.values(SYSTEMS).filter((x) => x.id !== 'prueba')) {   // la de prueba la pone beforeEach
    for (const k of ['go', 'arrive']) {
      const t = s.known[k];
      assert.ok(typeof t === 'string' && t.length > 20, `${s.id}: known.${k}`);
      assert.ok(t.length < 200, `${s.id}: known.${k} es corto`);
      assert.ok(t.length < s.intro.length, `${s.id}: known.${k} más corto que la llegada entera`);
      assert.ok(!s.travel.includes(t) && t !== s.intro, `${s.id}: known.${k} es un texto propio`);
    }
  }
  const aq = SYSTEMS.aqueron;
  for (const e of ['sellar', 'abrir']) {
    const t = aq.after[e]?.known?.arrive;
    assert.ok(typeof t === 'string' && t.length > 20 && t.length < aq.after[e].intro.length, `aqueron/${e}: known.arrive`);
    assert.notEqual(t, aq.known.arrive, `aqueron/${e}: su propia llegada corta`);
  }
});

test('la historia: capítulos del 1 al N, sin plazo y fuera del catálogo', () => {
  const lens = Object.fromEntries(OTHERS.map((s) => [s.id, s.story.length]));
  assert.deepEqual(lens, { zeta: 10, umbral: 6, canopo: 10, betelgeuse: 10 });
  for (const s of OTHERS) {
    // cada historia acaba con un epílogo, la pista de Aquerón (docs/plan-aqueron.md), después del final
    assert.deepEqual(s.story.map((m) => !!m.epilogue), s.story.map((_, i) => i === s.story.length - 1), s.id);
    assert.equal(s.finale, s.story.length - 1, s.id);
    s.story.forEach((m, i) => {
      assert.equal(m.chapter, i + 1, m.id);
      assert.equal(m.open, true, m.id);
      assert.equal(m.system, s.id, m.id);
      for (const k of ['title', 'flavor', 'brief', 'win']) assert.ok(m[k], `${m.id}: ${k}`);
      assert.ok(TOPICS.has(m.topic), `${m.id}: ${m.topic}`);
    });
    assert.ok(s.missions.every((m) => !m.chapter), s.id);
  }
});

test('la historia del Umbral cuadra de principio a fin', () => {
  const u = SYSTEMS.umbral, [, h2, h3, , h5, h6] = u.story;
  // Krohn vive en el mundo helado (capítulo 2): no son mundos que «nadie» haya pisado
  assert.match(h2.brief, /Krohn/);
  assert.doesNotMatch(u.intro, /que nadie ha pisado/);
  // el «sol tibio» del final está presentado desde la llegada
  assert.match(h5.brief, /sol tibio/);
  assert.match(u.intro, /estrella/);
  // al tercer mundo solo se llega rozando la Sima (capítulo 3), también en la mudanza
  assert.match(h3.brief, /única ruta/);
  assert.match(h5.brief, /rozar la Sima/);
  // el ganado viaja en embriones, como dice la intro
  assert.match(u.intro, /embriones de ganado/);
  assert.match(h5.brief, /embriones de ganado/);
  // el final cierra los hilos de Krohn y del tiempo perdido junto a la Sima
  for (const re of [/Krohn/, /meses/]) assert.match(h5.win, re);
  assert.doesNotMatch(h5.win, /Semanas después/);   // el trigo no crece en semanas
  // los pulsos del capítulo 4 son del epílogo, la pista de Aquerón: el final no los da por terminados
  assert.ok(h6.epilogue);
  assert.match(h6.brief, /nunca dejaron de registrar pulsos/);
  assert.doesNotMatch(h5.win, /pulsos/);
});

test('las historias de Canopo, Zeta Reticuli y Betelgeuse cuadran de principio a fin, sin saltos de años', () => {
  const ch = (sys, n) => SYSTEMS[sys].story[n - 1];
  // el texto nunca sale del juego
  for (const s of OTHERS) for (const m of s.story) assert.doesNotMatch(m.brief + m.win, /jugador/, m.id);
  // los epílogos no dan por hecha una misión del tablón, que sale al azar (be-pirata, zr-transmision)
  assert.doesNotMatch(ch('betelgeuse', 10).brief, /otra vez|apagó el repetidor/);
  assert.match(ch('betelgeuse', 10).brief, /ya apagó una vez un repetidor/);
  assert.match(ch('zeta', 10).brief, /se habla de una expedición/);
  // Zeta: Brumal era una luna que nadie visitaba, así que la colonia llega después del informe
  assert.match(SYSTEMS.zeta.desc, /nadie visita/);
  assert.match(ch('zeta', 6).brief, /archivó vuestro informe sin leerlo/);
  // la refinería llegó a su órbita en el capítulo 1: ya no va a remolque
  assert.match(ch('zeta', 1).win, /llegó a su órbita/);
  assert.doesNotMatch(ch('zeta', 5).brief, /remolque/);
  assert.match(ch('zeta', 4).brief, /desde que la nave volvió de Brumal/);
  assert.doesNotMatch(ch('zeta', 7).win, /enfermería/);   // en Zeta no se vende la Enfermería
  // Canopo: Ilara Vedran se quedó sin flota en el capítulo 3; la ocrita de la intro sale en la historia
  assert.match(ch('canopo', 3).win, /sin flota/);
  assert.doesNotMatch(ch('canopo', 9).brief, /con su flota/);
  // los capítulos 6 a 8 cierran el sabotaje del 3 y explican la flota, la rendición y el agua del final
  assert.match(ch('canopo', 6).win, /precinto/);
  assert.match(ch('canopo', 8).win, /repartirá el agua/);
  assert.match(ch('canopo', 9).brief, /sacasteis del desguace/);
  assert.match(ch('canopo', 9).win, /lo pactado en la sierra/);
  // y no adelantan nada de Aquerón: la moneda, las zonas en blanco y el nombre de la nave son del epílogo
  for (const n of [6, 7, 8]) {
    const m = ch('canopo', n);
    assert.doesNotMatch(JSON.stringify(m), /moneda|en blanco|llamad|Barquero|voces|Aquerón|traduc/i, m.id);
  }
  assert.ok(ch('canopo', 10).epilogue);
  assert.match(SYSTEMS.canopo.intro, /ocrita/);
  assert.ok(SYSTEMS.canopo.story.some((m) => /ocrita/.test(m.brief + m.win)));
  assert.match(ch('canopo', 10).brief, /los hondos no pisan nunca/);
  // Betelgeuse: en Rojal los sensores solo veían a Moret, así que la flota no está en la colonia
  assert.match(ch('betelgeuse', 8).brief, /una sola fuente de calor/);
  assert.doesNotMatch(ch('betelgeuse', 9).brief, /escondida en el polvo de Rojal/);
  // sin saltos de años entre capítulos, que sacan de la historia: lo que lleva años pasó antes de llegar la nave
  // (Aquerón también, con sus finales; y en minúscula: «de años después» se colaba)
  for (const s of [...OTHERS, SYSTEMS.aqueron]) for (const m of [...s.story, ...(s.endings || [])]) assert.doesNotMatch(m.title + m.brief + m.win, /han pasado|años después|once años/i, m.id);
  assert.match(ch('betelgeuse', 7).events[0].text, /quemada por la llamarada/);   // el rastro es de hace semanas, no del Apagón
  // Aquerón: en el capítulo 2 una nave tenía la esclusa abierta; tras los finales la nave se queda en el río
  assert.match(ch('aqueron', 2).win, /menos una, las esclusas cerradas/);
  for (const m of SYSTEMS.aqueron.endings) assert.doesNotMatch(m.win, /salto de vuelta/, m.id);
  assert.match(SYSTEMS.aqueron.endings.find((m) => m.ending === 'abrir').win, /amarrada a su muelle/);
  assert.match(ch('betelgeuse', 6).brief, /Tras la llamarada/);
  assert.match(ch('betelgeuse', 7).win, /antes del Apagón/);
  assert.doesNotMatch(ch('betelgeuse', 10).win, /llevaba años/);
  // en el Umbral el tiempo pasa fuera, pero el epílogo dice cuánto ha sido a bordo
  assert.match(ch('umbral', 6).brief, /Para la tripulación han sido unos pocos días/);
});

test('ids y frases únicos en todos los catálogos, y temas conocidos', () => {
  const ids = MISSIONS.map((m) => m.id), flavors = MISSIONS.map((m) => m.flavor);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(flavors).size, flavors.length);
  for (const m of MISSIONS) assert.ok(TOPICS.has(m.topic), `${m.id}: ${m.topic}`);
  for (const s of OTHERS) for (const m of [...s.missions, ...s.story]) assert.ok(m.id.startsWith(s.missions[0].id.slice(0, 3)), m.id);
});

test('el catálogo del Sistema Madre no cambia: mismas 64 misiones y en el mismo orden', () => {
  const home = SYSTEMS[HOME].missions;
  assert.equal(home.length, 64);
  assert.deepEqual(home.map((m) => m.id), MISSIONS.slice(0, 64).map((m) => m.id));
  assert.equal(home[0].id, 'exp-nebulosa');
  assert.equal(home[63].id, 'rec-colonia');
  assert.ok(home.every((m) => !m.system));
  assert.deepEqual(SYSTEMS[HOME].story, []);
});

test('en el Sistema Madre el tablón nunca saca misiones de otro sistema', () => {
  fresh({ modules: { engines: { lv: 3, cond: 100 } } });
  for (let i = 0; i < 300; i++) assert.equal(MISSION_BY_ID[genOpenOffer('2026-11-14').mid].system, undefined);
});

test('en cada sistema, el tablón saca de su catálogo y el mercado respeta sus ×0', () => {
  for (const sys of OTHERS) {
    const s = fresh();
    s.ship.system = sys.id;
    const all = new Set(sys.missions.map((m) => m.id));
    for (let i = 0; i < 40; i++) assert.ok(all.has(genOpenOffer('2026-11-14').mid), sys.id);
    for (const k of MATS) assert.equal(onSale(k), (sys.market[k] ?? 1) > 0, `${sys.id}: ${k}`);
  }
  const s = fresh();
  s.ship.system = 'zeta';
  assert.equal(onSale('bio'), false);
});

test('una misión de otro sistema encuentra su relato aunque estés en el Sistema Madre', () => {
  fresh();
  const ch = SYSTEMS.zeta.story[0];
  assert.equal(missionStory({ mid: ch.id }, 'win'), ch.win);
});
