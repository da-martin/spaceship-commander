// Habilidades de la tripulación (docs/plan-misiones-rutas.md, fase E).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ABILITY_XP, CREW_LV, LEG_KINDS } from '../public/js/config.js';
import { abilitiesFor, useAbility } from '../public/js/core/abilities.js';
import { contractFrom, missionNight, stormLoss, traitMult } from '../public/js/core/missions.js';
import { pickLeg } from '../public/js/core/route.js';
import { addEffort, finishIfDone, onUndo } from '../public/js/core/ship.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

const NOW = '2026-11-14T10:00:00', H = 36e5;
beforeEach(() => { clock(NOW); seed(); });
afterEach(restore);

// misión media de 30 puntos aceptada hoy, con amenaza: tres tramos de 10
const accept = (over = {}) => contractFrom({ id: 'm1', kind: 'open', mid: 'esc-magnate', topic: 'Escolta', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 30,
  reward: { mc: 360, mats: {} }, urgent: false, postedOn: '2026-11-14', threat: 'pirates', ...over });
const member = (role, over = {}) => ({ id: role + (over.lv || 1), name: 'Ana ' + role, role, lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });
const stateOf = (role) => abilitiesFor().find((a) => a.role === role);
const g1 = () => ({ c: 'm1', day: '2026-11-14', ef: 1 });

test('solo salen los roles a bordo; quien no cobra o no tiene contrato, apagado', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('pilot'), member('trader', { owed: true }), member('quarter', { idle: true })];
  const list = abilitiesFor();
  assert.deepEqual(list.map((a) => a.role).sort(), ['pilot', 'quarter', 'trader']);
  assert.equal(stateOf('trader').state, 'off');
  assert.match(stateOf('trader').why, /No cobra/);
  assert.equal(stateOf('quarter').state, 'off');
  assert.equal(useAbility('trader'), null);
});

test('con dos del mismo rol la usa el de más nivel y, a igual nivel, el de más XP', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('trader', { id: 'a', lv: 2, xp: 120 }), member('trader', { id: 'b', lv: 3, xp: 400 }), member('trader', { id: 'c', lv: 3, xp: 500 })];
  assert.equal(stateOf('trader').m.id, 'c');
  s.ship.crew[2].owed = true;
  assert.equal(stateOf('trader').m.id, 'b');
});

test('no hay habilidades en las urgentes, en el salto ni atracado', () => {
  const s = fresh();
  s.ship.crew = [member('trader')];
  assert.deepEqual(abilitiesFor(), []);
  s.ship.contract = contractFrom({ id: 'u', kind: 'run', days: 3, quota: 9, reward: { mc: 1, mats: {} }, postedOn: '2026-11-14', urgent: true });
  assert.deepEqual(abilitiesFor(), []);
  s.ship.contract = { id: 'j', kind: 'jump', to: 'zeta', acceptedOn: '2026-11-14', acceptedAt: Date.now(), endsAt: Date.now() + 864e5 };
  assert.deepEqual(abilitiesFor(), []);
});

test('Reparación de emergencia: +15 % al módulo más dañado y recarga según el nivel', () => {
  const s = fresh({ modules: { engines: { lv: 1, cond: 50 }, cargo: { lv: 1, cond: 80 } } });
  s.ship.contract = accept();
  s.ship.crew = [member('engineer', { lv: 2, xp: 100 })];
  const r = useAbility('engineer');
  assert.ok(r);
  assert.deepEqual([s.ship.modules.engines.cond, s.ship.modules.cargo.cond], [65, 80]);
  assert.equal(s.ship.contract.cd.engineer, Date.now() + 60 * H);
  assert.equal(stateOf('engineer').state, 'cooldown');
  assert.ok(s.ship.log.some((e) => e.title === 'Ana engineer usa Reparación de emergencia'));
  assert.equal(useAbility('engineer'), null);
  clock('2026-11-16T22:00:00');   // 60 h después
  assert.equal(stateOf('engineer').state, 'ready');
});

test('las recargas: 72, 60, 48 y 36 h según el nivel', () => {
  for (const [lv, h] of [[1, 72], [2, 60], [3, 48], [4, 36]]) {
    const s = fresh({ modules: { engines: { lv: 1, cond: 10 } } });
    s.ship.contract = accept();
    s.ship.crew = [member('engineer', { lv, xp: CREW_LV[lv - 1].xp })];
    useAbility('engineer');
    assert.equal(s.ship.contract.cd.engineer, Date.now() + h * H, `nivel ${lv}`);
  }
});

test('despedir y contratar a otro del mismo rol no recarga; una misión nueva, sí', () => {
  const s = fresh({ modules: { engines: { lv: 1, cond: 10 } } });
  s.ship.contract = accept();
  s.ship.crew = [member('engineer')];
  useAbility('engineer');
  s.ship.crew = [member('engineer', { id: 'otro', lv: 3, xp: 350 })];
  assert.equal(stateOf('engineer').state, 'cooldown');
  s.ship.contract = accept({ id: 'm2' });
  assert.equal(stateOf('engineer').state, 'ready');
});

test('una habilidad que no hace falta no se gasta', () => {
  const s = fresh({ modules: { engines: { lv: 1, cond: 100 } } });
  s.ship.contract = { ...accept(), heavy: false };
  s.ship.crew = [member('engineer'), member('pilot'), member('medic')];
  for (const role of ['engineer', 'pilot', 'medic']) {
    assert.equal(stateOf(role).state, 'blocked', role);
    assert.equal(useAbility(role), null, role);
  }
  assert.equal(s.ship.contract.cd, undefined);
  assert.equal(s.ship.contract.used, undefined);
  assert.equal(stateOf('engineer').why, 'Todos los módulos al 100 %');
  assert.equal(stateOf('pilot').why, 'El próximo impacto ya es normal');
  assert.equal(stateOf('medic').why, 'El escudo ya está listo');
});

test('Refuerzo del escudo: lo deja listo, una vez por misión', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('medic')];
  s.ship.contract.shield.readyOn = '2026-11-17';
  assert.ok(useAbility('medic'));
  assert.equal(s.ship.contract.shield.readyOn, '2026-11-14');
  assert.deepEqual(s.ship.contract.used, ['medic']);
  s.ship.contract.shield.readyOn = '2026-11-17';
  assert.equal(stateOf('medic').state, 'used');
  assert.equal(useAbility('medic'), null);
});

test('Maniobra evasiva: el próximo impacto fuerte pasa a normal', () => {
  const s = fresh();
  s.ship.contract = { ...accept(), heavy: true };
  s.ship.crew = [member('pilot')];
  assert.ok(useAbility('pilot'));
  assert.equal(s.ship.contract.heavy, false);
  assert.equal(s.ship.contract.cd.pilot, Date.now() + 72 * H);
});

test('Rumbo alternativo sin ruta: quita el 10 % de lo que queda', () => {
  const s = fresh();
  s.ship.contract = accept();
  delete s.ship.contract.route;
  s.ship.contract.progress = 10;
  s.ship.crew = [member('navigator')];
  const r = useAbility('navigator');
  assert.equal(r.text, 'La distancia baja 2 puntos.');
  assert.equal(s.ship.contract.quota, 28);
  assert.equal(s.ship.contract.reward.mc, 360);   // la recompensa no cambia
});

test('Rumbo alternativo con ruta: se quita del tramo en curso, también si aún no se ha elegido', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('navigator')];
  addEffort(12, '2026-11-14', {}, { kind: 'task', diff: 'normal' });   // tramo 1 hecho, punto de ruta pendiente
  const c = s.ship.contract;
  assert.ok(c.route.pick);
  assert.ok(useAbility('navigator'));   // quedan 18: −2
  assert.deepEqual([c.route.legs[1].len, c.route.legs[1].cut, c.quota], [8, 2, 28]);
  c.route.pick = ['direct', 'mine', 'station'];
  pickLeg('mine');
  assert.equal(c.route.legs[1].len, 10 * LEG_KINDS.mine.mult - 2);
  assert.equal(c.quota, 31);
});

test('Rumbo alternativo no baja de lo hecho en el tramo y puede terminar la misión', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('navigator')];
  const c = s.ship.contract;
  addEffort(20, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  c.route.pick = null; c.route.legs[2].kind = 'direct';
  c.progress = 29.6;   // quedan 0,4: el mínimo es 0,5, pero no baja de lo hecho
  assert.ok(useAbility('navigator'));
  assert.equal(c.quota, 29.6);
  assert.equal(finishIfDone(), true);
  assert.equal(s.ship.contract, null);
});

test('en un capítulo en grupo no hay Rumbo alternativo', () => {
  const s = fresh();
  s.ship.contract = { ...accept({ story: true }), group: 't1', chapter: 2 };
  s.ship.crew = [member('navigator'), member('trader')];
  assert.equal(stateOf('navigator').state, 'blocked');
  assert.equal(useAbility('navigator'), null);
  assert.equal(stateOf('trader').state, 'ready');
});

test('Doble turno: lo próximo cuenta ×2 una vez, y deshacerlo lo devuelve', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('quarter')];
  assert.ok(useAbility('quarter'));
  assert.equal(stateOf('quarter').state, 'cooldown');
  const g = g1();
  addEffort(1, '2026-11-14', g, { kind: 'task', diff: 'normal' });
  assert.deepEqual([s.ship.contract.progress, s.ship.contract.boost, g.boost], [2, false, true]);
  onUndo(g);
  assert.deepEqual([s.ship.contract.progress, s.ship.contract.boost], [0, true]);
  addEffort(1, '2026-11-14', g1(), { kind: 'task', diff: 'normal' });
  addEffort(1, '2026-11-14', g1(), { kind: 'task', diff: 'normal' });
  assert.equal(s.ship.contract.progress, 3);
  // el Progreso del Forster (sin `g`, no se deshace) no lo gasta
  s.ship.contract.boost = true;
  addEffort(0.1, '2026-11-14', null, { kind: 'task', diff: 'micro' });
  assert.equal(s.ship.contract.boost, true);
});

test('Doble turno con la Ventana de lanzamiento: ×4', () => {
  const s = fresh();
  s.ship.contract = accept({ traits: ['window'] });
  s.ship.crew = [member('quarter')];
  useAbility('quarter');
  addEffort(1, '2026-11-14', g1(), { kind: 'task', diff: 'normal' });
  assert.equal(s.ship.contract.progress, 4);
});

test('Moral alta: con dos rasgos adversos hay que elegir; Blindado deja de contar 24 h', () => {
  const s = fresh();
  s.ship.contract = accept({ traits: ['armored', 'regen'] });
  s.ship.crew = [member('instructor')];
  const c = s.ship.contract, easy = { kind: 'task', diff: 'easy' };
  assert.equal(useAbility('instructor'), null);   // sin elegir
  assert.equal(c.cd, undefined);
  assert.equal(traitMult(c, easy), 0.5);
  assert.ok(useAbility('instructor', 'armored'));
  assert.deepEqual(c.suppress, { trait: 'armored', until: Date.now() + 24 * H });
  assert.equal(traitMult(c, easy), 1);
  clock('2026-11-15T10:00:01');
  assert.equal(traitMult(c, easy, '2026-11-15'), 0.5);
});

test('Moral alta: Regenerativo mira la medianoche de esa noche, aunque se procese después', () => {
  const s = fresh();
  s.ship.contract = { ...accept({ traits: ['regen'] }), acceptedOn: '2026-11-12' };
  s.ship.crew = [member('instructor')];
  const c = s.ship.contract; c.progress = 10;
  assert.ok(useAbility('instructor'));   // hasta el 15 a las 10:00
  clock('2026-11-17T09:00:00');
  missionNight('2026-11-14');   // medianoche del 15: anulado
  assert.equal(c.progress, 10);
  missionNight('2026-11-15');   // medianoche del 16: ya no
  assert.equal(c.progress, 7);
});

test('Moral alta: la Tormenta iónica no resta mientras dura', () => {
  const s = fresh();
  s.ship.contract = accept({ traits: ['storm'] });
  s.ship.crew = [member('instructor')];
  s.ship.contract.progress = 5;
  useAbility('instructor');
  assert.equal(stormLoss({ diff: 'normal' }, '2026-11-14'), null);
  assert.equal(s.ship.contract.progress, 5);
});

test('Moral alta: no anula un rasgo favorable ni uno que la misión no tiene', () => {
  const s = fresh();
  s.ship.contract = accept({ traits: ['solar'] });
  s.ship.crew = [member('instructor')];
  assert.equal(stateOf('instructor').state, 'blocked');
  assert.equal(useAbility('instructor', 'solar'), null);
  s.ship.contract.traits = ['armored'];
  assert.ok(useAbility('instructor', 'regen'));   // con uno solo, anula ese
  assert.equal(s.ship.contract.suppress.trait, 'armored');
});

test('Sondeo y Buen contrato: a la recompensa, una vez por misión', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('prospector'), member('trader')];
  assert.ok(useAbility('prospector'));
  assert.ok(useAbility('trader'));
  const c = s.ship.contract;
  assert.equal(Object.values(c.reward.mats).reduce((a, n) => a + n, 0), 1);
  assert.equal(c.reward.mc, 396);
  assert.deepEqual(c.used, ['prospector', 'trader']);
  assert.equal(useAbility('trader'), null);
});

test(`cada uso da ${ABILITY_XP} XP a quien la usa, con el aviso de ascenso`, () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('trader', { xp: 98 }), member('prospector')];
  useAbility('trader');
  assert.deepEqual(s.ship.crew.map((m) => m.xp), [103, 0]);
  assert.ok(s.ship.log.some((e) => e.title === 'Tripulante listo para ascender'));
});

test('normShip: basura en las habilidades, recargas a un año vista y misiones de antes', () => {
  fresh();
  const now = Date.now(), c = accept({ traits: ['armored'] });
  const sh = normShip({ contract: { ...c, cd: { engineer: now + 365 * 864e5, pilot: 'x', foo: now + H, medic: now + H, quarter: now - 1 },
    used: ['medic', 'engineer', 'zzz', 'medic'], boost: 'sí', suppress: { trait: 'armored', until: now + 9e9 } } });
  assert.deepEqual(sh.contract.cd, { engineer: now + 72 * H });
  assert.deepEqual(sh.contract.used, ['medic']);
  assert.equal(sh.contract.boost, undefined);
  assert.deepEqual(sh.contract.suppress, { trait: 'armored', until: now + 24 * H });
  const bad = normShip({ contract: { ...c, suppress: { trait: 'solar', until: now + H } } });
  assert.equal(bad.contract.suppress, undefined);
  const old = normShip({ contract: c });
  assert.deepEqual([old.contract.cd, old.contract.used, old.contract.boost, old.contract.suppress], [undefined, undefined, undefined, undefined]);
  // el recorte de Rumbo alternativo se conserva
  const cut = normShip({ contract: { ...c, route: { ...c.route, legs: c.route.legs.map((l, i) => i === 1 ? { ...l, len: 8, cut: 2 } : l) } } });
  assert.deepEqual([cut.contract.route.legs[1].cut, cut.contract.quota], [2, 28]);
});
