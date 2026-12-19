import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { processDays, todayProgress } from '../public/js/core/day.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

test('los días sin abrir desgastan por hábitos fallados y tareas atrasadas una vez', () => {
  const s = fresh({ modules: { bridge: { lv: 1, cond: 100 }, health: { lv: 1, cond: 100 } } });
  s.ship.lastTick = '2026-11-10';
  s.habits.push({ id: 'h', title: 'Gym', type: 'daily', areas: ['Health'], log: { '2026-11-12': 1 }, createdAt: 0 });
  s.tasks.push({ id: 't', title: 'Atrasada', dueDate: '2026-11-11', done: false, areas: [], createdAt: 0 });
  processDays();
  assert.equal(s.ship.lastTick, '2026-11-13');
  // 11 y 13 sin hábito (5 % cada uno, en Salud); la tarea vencida el 11 desgasta solo el 12 (2 %)
  assert.ok(s.ship.modules.health.cond < 100);
  assert.equal(s.ship.modules.bridge.cond, 98);
  const wear = s.ship.log.find((e) => e.kind === 'wear');
  assert.match(wear.lines.at(-1), /2 hábitos sin cumplir y 1 tarea atrasada/);
});

test('procesar dos veces el mismo día no desgasta dos veces', () => {
  const s = fresh({ modules: { bridge: { lv: 1, cond: 100 } } });
  s.ship.lastTick = '2026-11-10';
  s.habits.push({ id: 'h', title: 'Leer', type: 'daily', areas: [], log: {}, createdAt: 0 });
  processDays();
  const cond = s.ship.modules.bridge.cond;
  processDays();
  assert.equal(s.ship.modules.bridge.cond, cond);
});

test('como mucho se procesan los últimos 7 días', () => {
  const s = fresh({ modules: { bridge: { lv: 1, cond: 100 } } });
  s.ship.lastTick = '2026-09-01';
  s.habits.push({ id: 'h', title: 'Leer', type: 'daily', areas: [], log: {}, createdAt: 0 });
  processDays();
  assert.equal(s.ship.modules.bridge.cond, 100 - 7 * 5);
});

test('un hábito creado hoy no cuenta para los días anteriores', () => {
  const s = fresh({ modules: { bridge: { lv: 1, cond: 100 } } });
  s.ship.lastTick = '2026-11-10';
  s.habits.push({ id: 'h', title: 'Nuevo', type: 'daily', areas: [], log: {}, createdAt: Date.now() });
  processDays();
  assert.equal(s.ship.modules.bridge.cond, 100);
});

test('el tablón de candidatos se renueva cada domingo y la actividad vieja se poda', () => {
  const s = fresh({ modules: { bridge: { lv: 1, cond: 100 } } });
  s.ship.activity = { '2026-10-01': 3, '2026-11-13': 2 };
  processDays();
  assert.equal(s.ship.crewBoard.week, '2026-11-08');
  assert.ok(s.ship.crewBoard.cands.length > 0);
  assert.deepEqual(s.ship.activity, { '2026-11-13': 2 });
});

test('todayProgress: cuenta hábitos que tocan y tareas de hoy; ni libres, ni negativos, ni atrasadas', () => {
  clock('2026-11-16T10:00:00');   // lunes
  const s = fresh();
  assert.deepEqual(todayProgress(), { done: 0, total: 0 });
  s.habits.push({ id: 'a', title: 'Leer', type: 'daily', areas: [], log: { '2026-11-16': 1 }, createdAt: 0 });
  s.habits.push({ id: 'b', title: 'Gym', type: 'weekly', days: [1], areas: [], log: {}, createdAt: 0 });
  s.habits.push({ id: 'c', title: 'Otro día', type: 'weekly', days: [3], areas: [], log: {}, createdAt: 0 });
  s.habits.push({ id: 'd', title: 'Libre', type: 'free', areas: [], log: { '2026-11-16': 2 }, createdAt: 0 });
  s.habits.push({ id: 'e', title: 'Malo', type: 'neg', areas: [], log: {}, createdAt: 0 });
  s.tasks.push({ id: 't1', title: 'Hoy hecha', dueDate: '2026-11-16', done: true });
  s.tasks.push({ id: 't2', title: 'Hoy', dueDate: '2026-11-16', done: false });
  s.tasks.push({ id: 't3', title: 'Atrasada', dueDate: '2026-11-10', done: false });
  s.tasks.push({ id: 't4', title: 'Sin fecha', dueDate: null, done: true });
  assert.deepEqual(todayProgress(), { done: 2, total: 4 });
  restore();
});

test('las novedades del juego llegan una vez a las partidas que ya existían, no a las nuevas', async () => {
  const { UPDATES } = await import('../public/js/config.js');
  const { normState, setState, state } = await import('../public/js/store.js');
  fresh();
  processDays();
  assert.equal(state.ship.log.length, 0);
  setState(normState({ ship: { lastTick: '2026-11-13' } }));   // una partida guardada antes de las novedades
  const s = state;
  processDays();
  const news = () => s.ship.log.filter((e) => UPDATES.some((u) => u.title === e.title));
  assert.equal(news().length, UPDATES.length);
  assert.deepEqual(s.ship.updates, UPDATES.map((u) => u.id));
  processDays();
  assert.equal(news().length, UPDATES.length);
  // y siguen ahí al recargar la partida, sea cual sea su tipo
  const { normLog } = await import('../public/js/store.js');
  assert.equal(normLog(s.ship.log).filter((e) => UPDATES.some((u) => u.title === e.title)).length, UPDATES.length);
});

test('las novedades del juego abren su ventana y no se dan por leídas solas', async () => {
  const { UPDATES } = await import('../public/js/config.js');
  const { normLog, normState, setState, state } = await import('../public/js/store.js');
  setState(normState({ ship: { lastTick: '2026-11-13' } }));
  processDays();
  const news = state.ship.log.filter((e) => UPDATES.some((u) => u.title === e.title));
  assert.equal(news.length, UPDATES.length);
  for (const e of news) {
    assert.equal(e.big, true);   // como un informe: ventana propia con botón, no un aviso que se va solo
    assert.equal(e.upd, true);
    assert.equal(e.read, false);
  }
  // la marca de novedad se conserva al recargar; las demás entradas no la llevan
  const back = normLog(state.ship.log);
  assert.equal(back.filter((e) => e.upd).length, UPDATES.length);
  assert.equal(normLog([{ kind: 'crew', title: 'Sueldos', at: 1 }])[0].upd, undefined);
});

test('la novedad de la ronda sin tramos cuenta la fatiga, las horas extra y la sobrecarga', async () => {
  const { UPDATES } = await import('../public/js/config.js');
  const u = UPDATES.find((x) => x.id === 'sin-tramos-fatiga-sobrecarga-2026-12');
  assert.ok(u, 'falta la novedad de la ronda');
  const txt = [u.title, ...u.lines].join(' ');
  assert.match(txt, /sin tramos|punto de esfuerzo vale completo/i);
  assert.match(txt, /fatiga/i);
  assert.match(txt, /15 pts de esfuerzo/i);
  assert.match(txt, /horas extra/i);
  assert.match(txt, /sobrecarga/i);
  assert.doesNotMatch(txt, /\bcalor\b/i);
});

test('la novedad de cascos, materiales y mercado resume los cambios importantes', async () => {
  const { UPDATES } = await import('../public/js/config.js');
  const u = UPDATES.find((x) => x.id === 'equilibrio-cascos-materiales-2026-12');
  assert.ok(u, 'falta la novedad de cascos, materiales y mercado');
  const txt = [u.title, ...u.lines].join(' ');
  assert.match(txt, /Blindaje y Maniobra/);
  assert.match(txt, /materiales/i);
  assert.match(txt, /según la demanda/);
  assert.match(txt, /ajustes menores/);
});

test('ninguna novedad del juego habla de Aquerón, y la que se retiró se borra de las bitácoras', async () => {
  const { UPDATES } = await import('../public/js/config.js');
  const { normLog, WITHDRAWN_UPDATES } = await import('../public/js/store.js');
  for (const u of UPDATES) assert.doesNotMatch([u.title, ...u.lines].join(' '), /aquer[oó]n/i, u.id);
  const old = { kind: 'travel', title: WITHDRAWN_UPDATES[0], lines: ['• …'], big: true, upd: true, at: 1 };
  assert.deepEqual(normLog([old, { kind: 'crew', title: 'Sueldos', at: 2 }]).map((e) => e.title), ['Sueldos']);
});

test('la novedad retirada del cambio de XP de habilidades no aparece ni queda en la bitácora', async () => {
  const { UPDATES } = await import('../public/js/config.js');
  const { normLog } = await import('../public/js/store.js');
  assert.ok(!UPDATES.some((u) => u.id === 'abilities-xp-2026-12'));
  const old = { kind: 'crew', title: 'Cambio en las habilidades: ya no dan XP', lines: ['• …'], big: true, upd: true, at: 1 };
  assert.deepEqual(normLog([old]), []);
});
