// Habilidades de la tripulación (docs/plan-misiones-rutas.md, fase E).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ABILITY_XP, CREW_LV } from '../public/js/config.js';
import { abilitiesFor, useAbility } from '../public/js/core/abilities.js';
import { dropChapter } from '../public/js/core/chapters.js';
import { advanceDebt, contractFrom, finishContract, missionNight, payAdvanceDebt, settleAdvance, stormLoss, traitMult } from '../public/js/core/missions.js';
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

test('Rumbo alternativo: +3 puntos de avance, sin tocar la cuota ni la recompensa', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.contract.progress = 10;
  s.ship.crew = [member('navigator')];
  const r = useAbility('navigator');
  assert.equal(r.text, '+3 puntos de avance.');
  const c = s.ship.contract;
  assert.deepEqual([c.progress, c.quota, c.reward.mc], [13, 30, 360]);
  assert.equal(c.daily, undefined);   // no es avance del día: no evita el Regenerativo
  assert.deepEqual(c.used, ['navigator']);
  assert.equal(useAbility('navigator'), null);
});

test('Rumbo alternativo completa tramos y puede terminar la misión', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('navigator')];
  const c = s.ship.contract;
  c.progress = 8;
  useAbility('navigator');   // 11: tramo 1 hecho, punto de ruta
  assert.deepEqual([c.route.legs[0].done, c.route.at, !!c.route.pick], [true, 1, true]);
  s.ship.contract = accept({ id: 'm2' });
  s.ship.contract.progress = 28;
  s.ship.contract.route.legs.forEach((l) => { l.kind = l.kind || 'direct'; });
  useAbility('navigator');
  assert.equal(finishIfDone(), true);
  assert.equal(s.ship.contract, null);
});

test('Rumbo alternativo con Regenerativo: la noche sin avance sigue retrocediendo', () => {
  const s = fresh();
  s.ship.contract = { ...accept({ traits: ['regen'] }), acceptedOn: '2026-11-12' };
  s.ship.crew = [member('navigator')];
  const c = s.ship.contract; c.progress = 10;
  useAbility('navigator');
  missionNight('2026-11-14');
  assert.equal(c.progress, 10);   // 13 − 3 (10 % de 30)
});

test('en un capítulo en grupo, Rumbo alternativo suma a lo que aportas', () => {
  const s = fresh();
  s.ship.contract = { ...accept({ story: true }), group: 't1', chapter: 2 };
  s.ship.crew = [member('navigator')];
  s.ship.contract.progress = 4;
  const r = useAbility('navigator');
  assert.equal(r.text, '+3 puntos de avance para la alianza.');
  assert.equal(s.ship.contract.progress, 7);
  assert.equal(finishIfDone(), false);   // un capítulo en grupo lo termina el servidor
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

test('Sondeo y Anticipo, una vez por misión; el anticipo no cambia la recompensa base', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('prospector'), member('trader')];
  assert.ok(useAbility('prospector'));
  const r = useAbility('trader');
  assert.match(r.text, /\+108 ¢ ahora; al cobrar se descuentan 130 ¢/);
  const c = s.ship.contract;
  assert.equal(Object.values(c.reward.mats).reduce((a, n) => a + n, 0), 1);
  assert.equal(c.reward.mc, 360);
  assert.deepEqual(c.advance, { mc: 108, due: 130 });   // 30 % de 360, y eso + 20 %
  assert.equal(s.wallet.mc, 108);
  assert.equal(s.ship.books.days['2026-11-14'].in.mission, 108);
  assert.deepEqual(c.used, ['prospector', 'trader']);
  assert.equal(useAbility('trader'), null);
});

test('Anticipo: al completar se descuenta con su comisión; en total, un 6 % de la base menos', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('trader')];
  useAbility('trader');
  s.ship.contract.progress = 30;
  assert.ok(finishIfDone());
  // 360 de paga (ya sin bonificación de rapidez); −130 del anticipo
  assert.equal(s.wallet.mc, 108 + 230);
  assert.equal(360 - (108 + 230), 22);   // 0,2 × 108
  assert.equal(s.ship.books.days['2026-11-14'].in.mission, 338);
  assert.ok(s.ship.log.some((e) => e.title === 'Anticipo devuelto: 130 ¢' && e.lines.includes('130 ¢ descontados de la paga')));
  s.ship.contract = accept({ id: 'm2' });   // la siguiente misión empieza sin anticipo y con la habilidad lista
  assert.equal(s.ship.contract.advance, undefined);
  assert.equal(stateOf('trader').state, 'ready');
});

test('Anticipo: cancelada con poca parte hecha, lo que falta sale del monedero', () => {
  const s = fresh({ wallet: { mc: 200 } });
  s.ship.contract = { ...accept(), advance: { mc: 108, due: 130 } };
  const p = finishContract(0.1);   // 36 ¢ de la parte hecha
  assert.equal(p.mc, 0);
  assert.equal(p.advance, 130);
  assert.equal(s.wallet.mc, 200 - 94);
  assert.equal(s.ship.books.days['2026-11-14'].out.debt, 94);
  assert.equal(s.ship.board.debt, 0);
  assert.equal(s.ship.board.repUntil, null);
});

test('Anticipo: abandonar sin ¢ para devolverlo deja deuda y reputación dañada', () => {
  const s = fresh({ wallet: { mc: 50 } });
  const urgentFails = s.cmd.stats.urgentFails;
  assert.deepEqual(settleAdvance(130), { paid: 50, short: 80 });
  assert.equal(s.wallet.mc, 0);
  assert.equal(advanceDebt(), 80);
  assert.equal(s.ship.board.repUntil, '2026-11-16');   // REP_DAYS desde hoy
  assert.equal(s.cmd.stats.urgentFails, urgentFails);  // no es una urgente fallida
  const e = s.ship.log.find((x) => x.title === 'Anticipo: devueltos 50 de 130 ¢');
  assert.equal(e.tone, 'warn');
});

test('Anticipo: con ¢ suficientes, abandonar lo devuelve entero sin más', () => {
  const s = fresh({ wallet: { mc: 500 } });
  assert.deepEqual(settleAdvance(130), { paid: 130, short: 0 });
  assert.equal(s.wallet.mc, 370);
  assert.equal(advanceDebt(), 0);
  assert.equal(s.ship.board.repUntil, null);
});

test('Anticipo: un capítulo en grupo que se acaba sin ti deja deuda, pero no daña la reputación', () => {
  const s = fresh({ wallet: { mc: 30 } });
  s.ship.contract = { ...accept(), group: 't1', advance: { mc: 108, due: 130 } };
  assert.ok(dropChapter('Todos lo han abandonado.'));
  assert.equal(s.wallet.mc, 0);
  assert.equal(advanceDebt(), 100);
  assert.equal(s.ship.board.repUntil, null);
});

test('la deuda del anticipo bloquea el tablón hasta saldarla, también a plazos', () => {
  const s = fresh({ wallet: { mc: 60 } });
  s.ship.board.debt = 100;
  assert.equal(payAdvanceDebt(), 60);
  assert.equal(advanceDebt(), 40);
  assert.equal(payAdvanceDebt(), 0);   // sin ¢, nada
  s.wallet.mc = 75;
  assert.equal(payAdvanceDebt(), 40);
  assert.equal(advanceDebt(), 0);
  assert.equal(s.wallet.mc, 35);
  assert.equal(s.ship.books.days['2026-11-14'].out.debt, 100);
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
  const adv = normShip({ contract: { ...c, advance: { mc: 108, due: 130 } }, board: { debt: 80.7 } });
  assert.deepEqual(adv.contract.advance, { mc: 108, due: 130 });
  assert.equal(adv.board.debt, 80);
  for (const advance of [{ mc: 130, due: 108 }, { mc: 0, due: 10 }, { mc: 'x', due: 10 }, 5])
    assert.equal(normShip({ contract: { ...c, advance } }).contract.advance, undefined);
  assert.equal(normShip({ board: { debt: -3 } }).board.debt, 0);
  const old = normShip({ contract: c });
  assert.deepEqual([old.contract.cd, old.contract.used, old.contract.boost, old.contract.suppress], [undefined, undefined, undefined, undefined]);
});
