// Habilidades de la tripulación (docs/plan-misiones-rutas.md, fase E).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CREW_LV } from '../public/js/config.js';
import { abilitiesFor, useAbility } from '../public/js/core/abilities.js';
import { dropChapter } from '../public/js/core/chapters.js';
import { advanceDebt, checkContractEnd, contractFrom, finishContract, missionNight, payAdvanceDebt, settleAdvance, stormLoss, traitMult } from '../public/js/core/missions.js';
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
  assert.equal(s.ship.contract.cd.engineer, 25);   // con 25 puntos de avance vuelve a estar lista
  assert.deepEqual([stateOf('engineer').state, stateOf('engineer').left], ['cooldown', 25]);
  assert.ok(s.ship.log.some((e) => e.title === 'Ana engineer usa Reparación de emergencia'));
  assert.equal(useAbility('engineer'), null);
  clock('2026-11-20T10:00:00');   // el tiempo ya no la recarga
  assert.equal(stateOf('engineer').state, 'cooldown');
  s.ship.contract.progress = 24.5;
  assert.deepEqual([stateOf('engineer').state, stateOf('engineer').left], ['cooldown', 0.5]);
  s.ship.contract.progress = 25;
  assert.equal(stateOf('engineer').state, 'ready');
});

test('las recargas: 30, 25, 20 y 15 puntos de avance según el nivel, desde lo que llevas', () => {
  for (const [lv, pts] of [[1, 30], [2, 25], [3, 20], [4, 15]]) {
    const s = fresh({ modules: { engines: { lv: 1, cond: 10 } } });
    s.ship.contract = accept();
    s.ship.contract.progress = 7;
    s.ship.crew = [member('engineer', { lv, xp: CREW_LV[lv - 1].xp })];
    useAbility('engineer');
    assert.equal(s.ship.contract.cd.engineer, 7 + pts, `nivel ${lv}`);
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
  // con el escudo armado o sin escudo, Mantenimiento sigue bloqueada
  s.ship.contract.shield = { armed: true, wait: 0 };
  assert.equal(stateOf('medic').why, 'El escudo ya está listo');
  assert.equal(useAbility('medic'), null);
  s.ship.contract = accept({ threat: undefined });
  assert.equal(stateOf('medic').why, 'Esta misión no tiene escudo');
  assert.equal(useAbility('medic'), null);
});

test('Puenteo del escudo: carga extra a media potencia, una vez por misión', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('medic')];
  s.ship.contract.shield.wait = 2;
  assert.ok(useAbility('medic'));
  assert.equal(s.ship.contract.shield.wait, 2);
  assert.equal(s.ship.contract.shield.extra, true);
  assert.deepEqual(s.ship.contract.used, ['medic']);
  s.ship.contract.shield.wait = 2;
  assert.equal(stateOf('medic').state, 'used');
  assert.equal(useAbility('medic'), null);
});

test('Maniobra evasiva: el próximo impacto fuerte pasa a normal', () => {
  const s = fresh();
  s.ship.contract = { ...accept(), heavy: true };
  s.ship.crew = [member('pilot')];
  assert.ok(useAbility('pilot'));
  assert.equal(s.ship.contract.heavy, false);
  assert.equal(s.ship.contract.cd.pilot, 30);
});

// Recalcular rumbo (docs/plan-navegacion.md): el tramo en curso pasa a otro tipo, con recarga.
const mats = (c) => Object.values(c.reward.mats).reduce((a, n) => a + n, 0);

test('Recalcular rumbo: a Parada técnica, el tramo y la cuota crecen 2 puntos con cualquier nivel', () => {
  for (const lv of [1, 4]) {
    const s = fresh();
    s.ship.contract = accept();
    s.ship.crew = [member('navigator', { lv })];
    const c = s.ship.contract; c.progress = 3;
    const r = useAbility('navigator', 'station');
    assert.equal(r.text, 'El tramo 1 pasa de Directo a Parada técnica: 12 puntos.');
    assert.deepEqual([c.route.legs[0].kind, c.route.legs[0].len, c.quota, c.progress], ['station', 12, 32, 3]);
    assert.equal(c.cd.navigator, 3 + [30, 25, 20, 15][lv - 1]);   // se recarga con el avance
    assert.equal(c.used, undefined);
    assert.equal(stateOf('navigator').state, 'cooldown');
    assert.equal(useAbility('navigator', 'direct'), null);
  }
});

test('Recalcular rumbo: a Yacimiento, el rodeo según el nivel del navegante', () => {
  for (const [lv, len] of [[1, 11.5], [2, 11], [3, 10.5], [4, 10.5]]) {
    const s = fresh();
    s.ship.contract = accept();
    s.ship.crew = [member('navigator', { lv })];
    useAbility('navigator', 'mine');
    assert.equal(s.ship.contract.route.legs[0].len, len, `nivel ${lv}`);
  }
});

test('Recalcular rumbo: a Maniobra arriesgada suma lo que acorta y el próximo impacto será fuerte', () => {
  const s = fresh();
  s.ship.contract = { ...accept(), heavy: false };
  s.ship.crew = [member('navigator')];
  const c = s.ship.contract; c.progress = 2;   // 4 tras la maniobra: aún sin cruzar la mitad (5), donde llega el impacto
  const r = useAbility('navigator', 'short');
  assert.equal(r.text, 'El tramo 1 pasa de Directo a Maniobra arriesgada: +2 de avance.');
  assert.deepEqual([c.route.legs[0].len, c.route.legs[0].gain, c.quota, c.progress, c.heavy], [10, 2, 30, 4, true]);
  // ya no se puede cambiar una maniobra en marcha: sus puntos ya cuentan
  c.cd = {};
  assert.equal(stateOf('navigator').why, 'La maniobra ya está en marcha');
});

test('Recalcular rumbo: a Travesía de instrucción alarga 2 puntos y a Paso de escombros suma +2 de avance', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('navigator')];
  const c = s.ship.contract;
  const a = useAbility('navigator', 'training');
  assert.equal(a.text, 'El tramo 1 pasa de Directo a Travesía de instrucción: 12 puntos.');
  assert.deepEqual([c.route.legs[0].kind, c.route.legs[0].len, c.quota], ['training', 12, 32]);
  c.cd = {};
  const b = useAbility('navigator', 'debris');
  assert.equal(b.text, 'El tramo 1 pasa de Travesía de instrucción a Paso de escombros: +2 de avance.');
  assert.deepEqual([c.route.legs[0].kind, c.route.legs[0].len, c.route.legs[0].gain, c.quota, c.progress], ['debris', 10, 2, 30, 2]);
});

test('Recalcular rumbo: de Yacimiento a Directo con el tramo ya hecho, se completa sin material', () => {
  const s = fresh();
  s.ship.contract = accept();
  const c = s.ship.contract;
  addEffort(10, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  c.route.pick = ['direct', 'mine', 'station'];
  pickLeg('mine');   // sin navegante: 12, acaba en 22
  c.progress = 21;
  s.ship.crew = [member('navigator')];
  useAbility('navigator', 'direct');   // ahora acaba en 20
  assert.deepEqual([c.route.legs[1].done, c.route.legs[1].kind, c.route.at, mats(c)], [true, 'direct', 2, 0]);
  assert.ok(c.route.pick);   // punto de ruta del tercer tramo
});

test('Recalcular rumbo en el último tramo puede dejar la misión cumplida', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('navigator')];
  const c = s.ship.contract, r = c.route;
  r.legs.forEach((l, i) => { l.kind = i === 2 ? 'mine' : 'direct'; l.done = i < 2; });
  r.legs[2].len = 12; r.at = 2; c.quota = 32; c.progress = 31;
  useAbility('navigator', 'direct');
  assert.equal(c.quota, 30);
  assert.equal(finishIfDone(), true);
  assert.equal(s.ship.contract, null);
});

test('Recalcular rumbo: apagada con el motivo, y lo que no vale no gasta la recarga', () => {
  const s = fresh();
  s.ship.crew = [member('navigator')];
  s.ship.contract = { ...accept({ story: true }), group: 't1', chapter: 2 };
  assert.equal(stateOf('navigator').why, 'Los capítulos no tienen tramos');
  assert.equal(useAbility('navigator', 'station'), null);
  s.ship.contract = accept();
  const c = s.ship.contract;
  assert.equal(useAbility('navigator', 'direct'), null);   // ya es Directo
  assert.equal(useAbility('navigator', 'zzz'), null);
  assert.equal(useAbility('navigator'), null);
  assert.equal(c.cd, undefined);
  addEffort(10, '2026-11-14', {}, { kind: 'task', diff: 'normal' });
  assert.equal(stateOf('navigator').why, 'Antes, elige el tramo en las cartas');
});

test('Recalcular rumbo: un «1 por misión» de antes se descarta y la habilidad sale lista', () => {
  fresh();
  const sh = normShip({ contract: { ...accept(), progress: 5, used: ['navigator', 'medic'] } });
  assert.deepEqual(sh.contract.used, ['medic']);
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

test('Moral alta: con dos rasgos adversos hay que elegir; Blindado deja de contar un tramo', () => {
  const s = fresh();
  s.ship.contract = accept({ traits: ['armored', 'regen'] });
  s.ship.crew = [member('instructor')];
  const c = s.ship.contract, easy = { kind: 'task', diff: 'easy' };
  assert.equal(useAbility('instructor'), null);   // sin elegir
  assert.equal(c.cd, undefined);
  assert.equal(traitMult(c, easy), 0.5);
  assert.ok(useAbility('instructor', 'armored'));
  assert.deepEqual(c.suppress, { trait: 'armored', until: 10 });   // 10 puntos de avance desde 0
  assert.equal(traitMult(c, easy), 1);
  clock('2026-11-18T10:00:00');   // el tiempo no la gasta
  assert.equal(traitMult(c, easy, '2026-11-18'), 1);
  c.progress = 10;
  assert.equal(traitMult(c, easy, '2026-11-18'), 0.5);
});

test('Moral alta: el Regenerativo no retrocede mientras dura', () => {
  const s = fresh();
  s.ship.contract = { ...accept({ traits: ['regen'] }), acceptedOn: '2026-11-12' };
  s.ship.crew = [member('instructor')];
  const c = s.ship.contract; c.progress = 10;
  assert.ok(useAbility('instructor'));   // hasta llevar 20
  missionNight('2026-11-14');
  missionNight('2026-11-15');
  assert.equal(c.progress, 10);
  c.suppress.until = 10;   // ya gastada
  missionNight('2026-11-16');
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

test('Anticipo: vencer el plazo no daña la reputación aunque no se pueda saldar', () => {
  const s = fresh({ wallet: { mc: 0 } });
  s.ship.contract = { ...accept({ kind: 'run', days: 3, reward: { mc: 360, mats: {} } }), progress: 0, advance: { mc: 108, due: 130 } };
  clock('2026-11-17T10:00:00');
  assert.equal(checkContractEnd(), true);
  assert.equal(advanceDebt(), 130);
  assert.equal(s.ship.board.repUntil, null);
  const e = s.ship.log.find((x) => x.title === 'Anticipo: devueltos 0 de 130 ¢');
  assert.ok(e);
  assert.ok(!e.lines.some((l) => /Reputación dañada/.test(l)));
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

test('usar una habilidad no da XP ni provoca aviso de ascenso', () => {
  const s = fresh();
  s.ship.contract = accept();
  s.ship.crew = [member('trader', { xp: 98 }), member('prospector')];
  const r = useAbility('trader');
  assert.ok(r);
  assert.deepEqual(s.ship.crew.map((m) => m.xp), [98, 0]);
  assert.ok(s.ship.log.some((e) => e.title === 'Ana trader usa Anticipo'));
  assert.ok(!s.ship.log.some((e) => /listos? para ascender/.test(e.title)));
});

test('normShip: basura en las habilidades, recargas de antes (en horas) y misiones de antes', () => {
  fresh();
  const now = Date.now(), c = { ...accept({ traits: ['armored'] }), progress: 12 };
  const sh = normShip({ contract: { ...c, cd: { engineer: 30, pilot: 'x', foo: 20, medic: 20, quarter: 12, instructor: 43 },
    used: ['medic', 'engineer', 'zzz', 'medic'], boost: 'sí', suppress: { trait: 'armored', until: 20 } } });
  // la recarga ya cumplida (12) y la que pasa de la más larga (12 + 30 < 43) se descartan
  assert.deepEqual(sh.contract.cd, { engineer: 30 });
  assert.deepEqual(sh.contract.used, ['medic']);
  assert.equal(sh.contract.boost, undefined);
  assert.deepEqual(sh.contract.suppress, { trait: 'armored', until: 20 });
  // las de antes, que eran horas (una fecha en milisegundos), quedan listas
  const was = normShip({ contract: { ...c, cd: { engineer: now + H }, suppress: { trait: 'armored', until: now + H } } }).contract;
  assert.deepEqual([was.cd, was.suppress], [undefined, undefined]);
  const bad = normShip({ contract: { ...c, suppress: { trait: 'solar', until: 20 } } });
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
