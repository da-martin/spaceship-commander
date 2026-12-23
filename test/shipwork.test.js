// Rutina de salto (docs/plan-rutina-salto.md): lo que se paga durante un salto llena una barra.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { MATS, WORK_FIX, WORK_MATS } from '../public/js/config.js';
import { checkHabit, grantTask, revokeTask, tapFree, uncheckHabit, untapFree } from '../public/js/core/rewards.js';
import { releaseAll, releaseEntry, releaseText } from '../public/js/core/reactor.js';
import { checkContractEnd, contractFrom, offerMc, onAccepted } from '../public/js/core/missions.js';
import { WORK_KINDS, scarceMats, workView } from '../public/js/core/shipwork.js';
import { fatiguePts } from '../public/js/core/fatigue.js';
import { startJump } from '../public/js/core/travel.js';
import { normState } from '../public/js/store.js';
import { clock, clone, fresh, restore, seed } from './helpers.js';

const D = '2026-11-14', H = 36e5;
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);

const crew = (over = {}) => ({ id: 'c1', name: 'Lina', role: 'pilot', lv: 1, xp: 0, wage: 10, until: '2026-12-31', cancel: false, idle: false, owed: false, ...over });
const ready = (o = {}) => {
  const s = fresh({ ...o, modules: { comms: { lv: 1, cond: 60 } } });
  s.ship.crew = [crew()];
  startJump('canopo');
  return s;
};
let n = 0;
const task = (diff = 'epic') => ({ id: `t${n++}`, title: 'x', diff, areas: [] });
const mark = (s, count, diff) => Array.from({ length: count }, () => { const x = task(diff); s.tasks.push(x); x.done = true; grantTask(x); return x; });
const news = (s) => s.ship.log.filter((e) => e.title.startsWith('Rutina de salto'));
const offer = (over = {}) => ({ id: 'o', kind: 'open', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', size: 'mid', window: 6, quota: 60, reward: { mc: 100, mats: {} }, postedOn: D, ...over });

test('cada 15 puntos dan un beneficio al momento, los cuatro distintos, y no hay un quinto', () => {
  const s = ready();
  mark(s, 4); assert.equal(news(s).length, 0);
  assert.equal(workView(s.ship.contract).pts, 12);
  mark(s, 1); assert.equal(news(s).length, 1);
  assert.equal(workView(s.ship.contract).pts, 0);
  mark(s, 15);
  assert.deepEqual([...s.ship.contract.work.got].sort(), ['crew', 'deal', 'fix', 'mats']);
  assert.equal(s.wallet.bio, WORK_MATS);   // lo más caro en Canopo
  assert.equal(s.ship.modules.comms.cond, 60 + WORK_FIX);
  assert.equal(s.ship.crew[0].xp, 10);
  assert.equal(s.ship.deal, true);
  mark(s, 10);
  assert.equal(news(s).length, 4);
  assert.equal(workView(s.ship.contract).done, true);
  for (const e of news(s)) assert.doesNotMatch(e.lines.join(' '), /[{}]|undefined/);
});

test('al llegar, cada punto sobrante da 5 ¢: la barra a medias y lo que pasa de 60', () => {
  for (const [count, mc] of [[3, 45], [5, 0], [23, 45]]) {   // 9 a medias · 15 justos · 69: 9 de más
    clock(`${D}T10:00:00`);
    const s = ready(); mark(s, count);
    const before = s.wallet.mc;
    mock.timers.tick(4 * 24 * H); checkContractEnd();
    const line = s.ship.log.find((e) => e.title.startsWith('Llegada')).lines.find((l) => l.startsWith('Rutina de salto'));
    assert.equal(s.wallet.mc - before, mc);
    if (mc) assert.match(line, /\+45 ¢$/); else assert.equal(line, undefined);
    assert.equal(normState(clone(s)).ship.books.days['2026-11-18']?.in.jump, mc || undefined);
  }
});

test('con el reactor, la barra se llena al liberar y no al marcar', () => {
  const s = ready({ reactor: true });
  mark(s, 5);
  assert.equal(workView(s.ship.contract).pts, 0);
  assert.equal(news(s).length, 0);
  assert.match(releaseText(releaseEntry(s.ship.reactor[0].id)), /\+3 pts a la rutina de salto$/);
  assert.equal(s.ship.contract.work.pts, 3);
  releaseAll();
  assert.equal(news(s).length, 1);
});

const mission = (on) => ({ id: 'm', kind: 'open', topic: 'x', diff: 'normal', quota: 60, progress: 0, reward: { mc: 0, mats: {} }, acceptedOn: on });
test('al llegar se libera solo lo del salto, con sus beneficios y sin cansar; lo de antes de zarpar se queda', () => {
  const s = fresh({ reactor: true, modules: { comms: { lv: 1, cond: 60 } } });
  s.ship.crew = [crew()];
  const [old] = mark(s, 1);
  mock.timers.tick(H); startJump('canopo'); mock.timers.tick(H);
  const xs = mark(s, 6);
  mock.timers.tick(4 * 24 * H); checkContractEnd();
  assert.equal(s.ship.system, 'canopo');
  assert.deepEqual(s.ship.reactor.map((e) => e.ref), [old.id]);
  assert.equal(news(s).length, 1);   // 18 puntos: un beneficio y 3 de más
  assert.equal(fatiguePts(), 0);
  const { lines } = s.ship.log.find((e) => e.title.startsWith('Llegada'));
  assert.match(lines[0], /^El reactor liberó 6 cosas del salto: .*\+18 pts a la rutina de salto$/);
  assert.match(lines[1], /\+15 ¢$/);
  s.ship.contract = mission('2026-11-18');
  mark(s, 2, 'normal'); releaseAll();
  assert.equal(s.ship.contract.progress, 5);   // 3 de antes de zarpar y 2 de ahora
  const tired = fatiguePts(); revokeTask(xs[0]);
  assert.equal(fatiguePts(), tired);   // no cansó: deshacerlo tampoco descansa
});

test('el repaso de un día de salto hecho ya al llegar también se queda en el salto', () => {
  const s = ready({ reactor: true });
  mock.timers.tick(4 * 24 * H + H);
  const x = task(); s.tasks.push(x); grantTask(x, '2026-11-17');
  mark(s, 1);   // de hoy, después de cumplirse el plazo
  checkContractEnd();
  assert.deepEqual(s.ship.reactor.map((e) => e.key), ['2026-11-18']);
});

test('toques de un hábito libre antes y durante el salto: van en entradas distintas', () => {
  const s = fresh({ reactor: true });
  const h = { id: 'f', type: 'free', title: 'f', diff: 'normal', areas: [], log: {} }; s.habits.push(h);
  tapFree(h, D); mock.timers.tick(H); startJump('canopo'); tapFree(h, D); tapFree(h, D);
  assert.deepEqual(s.ship.reactor.map((e) => e.n), [1, 2]);
  untapFree(h, D);   // −1 quita el más reciente
  assert.deepEqual(s.ship.reactor.map((e) => e.n), [1, 1]);
  releaseAll(); assert.equal(s.ship.contract.work.pts, 2);
  untapFree(h, D); assert.equal(s.ship.contract.work.pts, 1);
  untapFree(h, D); assert.equal(s.ship.contract.work.pts, 0);
});

for (const reactor of [false, true]) test(`deshacer baja la barra, conserva el beneficio y no lo paga dos veces (reactor: ${reactor})`, () => {
  const s = ready({ reactor });
  const xs = mark(s, 5); releaseAll();
  revokeTask(xs[4]);
  assert.equal(s.ship.contract.work.pts, 12);
  assert.equal(workView(s.ship.contract).pts, 0);
  mark(s, 1); releaseAll();
  assert.equal(news(s).length, 1);
  const h = { id: 'h', type: 'daily', title: 'h', diff: 'normal', areas: [], log: {} }; s.habits.push(h);
  checkHabit(h, D); releaseAll(); assert.equal(s.ship.contract.work.pts, 16);
  uncheckHabit(h, D); assert.equal(s.ship.contract.work.pts, 15);
});

test('lo marcado con la primera versión ya contó: paga, pero no llena la barra otra vez ni avanza misiones', () => {
  const s = ready({ reactor: true }); const id = s.ship.contract.id;
  mark(s, 3); s.ship.contract.work = { pts: 9, got: [] };
  s.ship.reactor.forEach((e) => { e.jump = id; });
  const back = normState(clone(s)); assert.equal(back.ship.reactor[0].jump, id);
  assert.ok(releaseEntry(s.ship.reactor[0].id).mc > 0);
  assert.equal(s.ship.contract.work.pts, 9);
  revokeTask(s.tasks[0]); assert.equal(s.ship.contract.work.pts, 6);   // liberada
  revokeTask(s.tasks[1]); assert.equal(s.ship.contract.work.pts, 3);   // aún en el reactor
  s.ship.contract = mission(D); releaseAll();
  assert.equal(s.ship.contract.progress, 0);
});

test('desmarcar algo de antes de zarpar, o marcar un día anterior, no mueve la barra', () => {
  const s = fresh(); const [x] = mark(s, 1);
  startJump('canopo'); mark(s, 1);
  revokeTask(x);
  assert.equal(s.ship.contract.work.pts, 3);
  grantTask(task(), '2026-11-13');
  assert.equal(s.ship.contract.work.pts, 3);
});

test('sin tripulación, con la nave intacta y sin Antena, siempre da material y habla de ti', () => {
  const s = fresh(); startJump('canopo'); mark(s, 20);
  assert.deepEqual(s.ship.contract.work.got, ['mats', 'mats', 'mats', 'mats']);
  assert.equal(s.wallet.bio, 4 * WORK_MATS);
  for (const e of news(s)) assert.doesNotMatch(e.lines[0], /tripulaci/i);
});

test('el material es el más caro del destino; en el Sistema Madre, cualquiera', () => {
  assert.deepEqual(scarceMats('umbral'), ['bio']);
  assert.deepEqual(scarceMats('betelgeuse'), ['nexos']);
  assert.deepEqual(scarceMats('madre'), MATS);
});

test('el estudio del destino sube un 10 % la primera misión y se gasta; un capítulo no lo usa', () => {
  const s = fresh(); s.ship.deal = true;
  assert.equal(offerMc(offer({ story: true })), 100);
  const c = contractFrom(offer()); s.ship.contract = c; onAccepted(c);
  assert.equal(c.reward.mc, 110);
  assert.equal(s.ship.deal, false);
  assert.equal(contractFrom(offer()).reward.mc, 100);
});

test('la barra y el estudio del destino sobreviven a guardar; lo mal formado, no', () => {
  const s = ready(); mark(s, 6); s.ship.deal = true;
  const back = normState(clone(s));
  assert.deepEqual(back.ship.contract.work, s.ship.contract.work);
  assert.equal(back.ship.deal, true);
  const bad = clone(s); bad.ship.contract.work = { pts: 'x', got: ['nada', 'fix'] };
  assert.deepEqual(normState(bad).ship.contract.work, { pts: 0, got: ['fix'] });
  assert.deepEqual(Object.keys(WORK_KINDS).sort(), ['crew', 'deal', 'fix', 'mats']);
});
