import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { normShip, normState, freshState } from '../public/js/store.js';
import { NOTES_MAX } from '../public/js/config.js';
import { clock, seed, clone, restore } from './helpers.js';

afterEach(restore);

// Una partida de las de antes: áreas viejas, sin méritos, un tipo de hábito que no
// existe, un proyecto borrado y basura en las listas.
const legacy = () => ({
  tasks: [
    { id: 't1', title: 'Informe', dueDate: '2026-11-14', priority: true, done: false, areas: ['Work', 'Work'], projectId: 'p1' },
    { id: 't2', title: 'Llamar', dueDate: '2026-11-10', done: true, doneOn: '2026-11-10', areas: ['Family'] },
    { id: 't3', title: 'Bici', done: false, areas: ['Health', 'Nope'], projectId: 'gone', diff: 'hard', notes: 'x'.repeat(NOTES_MAX + 50) },
    { id: 't4', title: 'Sin notas', notes: '   ', diff: 'imposible' },
    null, { id: 'bad' }, 'texto',
  ],
  habits: [
    { id: 'h1', title: 'Leer', type: 'daily', log: { '2026-11-08': 1, '2026-11-09': 1, '2026-11-13': 1 } },
    { id: 'h2', title: 'Raro', type: 'bogus', log: { '2026-11-13': 2 } },
    { id: 'h3', title: 'Redes', type: 'neg', log: { '2026-11-12': 4 } },
  ],
  projects: [{ id: 'p1', name: 'Trabajo', due: '2026-12-01' }],
  wallet: { mc: '120', ecos: -4 },
  ship: { modules: { bridge: { lv: 9, cond: 150 } }, contract: { id: 'c1', mid: 'exp-nebulosa', topic: 'Exploración', endsOn: '2026-11-15', acceptedOn: '2026-11-12', quota: 4, progress: 1, reward: { mc: 100 } } },
});

test('migra áreas, tipos, dificultades, notas y proyectos', () => {
  clock('2026-11-14T10:00:00'); seed();
  const s = normState(legacy());
  assert.deepEqual(s.tasks.map((x) => x.id), ['t1', 't2', 't3', 't4']);
  assert.deepEqual(s.tasks[0].areas, ['Craft']);
  assert.deepEqual(s.tasks[1].areas, ['Social']);
  assert.deepEqual(s.tasks[2].areas, ['Health']);
  assert.equal(s.tasks[0].projectId, 'p1');
  assert.equal(s.tasks[2].projectId, null);
  assert.equal(s.tasks[2].notes.length, NOTES_MAX);
  assert.equal('notes' in s.tasks[3], false);
  assert.equal(s.tasks[3].diff, 'normal');
  assert.equal(s.tasks[2].diff, 'hard');
  assert.equal(s.habits[1].type, 'daily');
});

test('una partida sin méritos los calcula con el historial', () => {
  clock('2026-11-14T10:00:00'); seed();
  const s = normState(legacy());
  // 1 tarea hecha × 10 + 4 días de hábito cumplidos × 5 (los negativos no cuentan)
  assert.equal(s.cmd.xp, 10 + 4 * 5);
  assert.deepEqual(s.cmd.stats, { missions: 0, rounds: 0, hires: 0, tasksPast: 0, allyRepaired: 0, flagGiven: 0 });
});

test('acota números de la nave y del monedero', () => {
  clock('2026-11-14T10:00:00'); seed();
  const s = normState(legacy());
  assert.deepEqual(s.ship.modules.bridge, { lv: 5, cond: 100 });
  assert.equal(s.wallet.mc, 120);
  assert.ok(s.wallet.ecos >= 0);
});

test('un contrato de antes del plazo en horas vence a medianoche de su último día', () => {
  clock('2026-11-14T10:00:00'); seed();
  const c = normState(legacy()).ship.contract;
  assert.equal(c.endsAt, new Date(2026, 10, 16).getTime());
  assert.equal(c.diff, 'normal');
});

test('normalizar dos veces da lo mismo', () => {
  clock('2026-11-14T10:00:00'); seed();
  const a = normState(legacy());
  assert.deepEqual(normState(clone(a)), a);
  const f = freshState();
  assert.deepEqual(normState(clone(f)), f);
});

test('cualquier cosa rara da una partida válida', () => {
  clock('2026-11-14T10:00:00'); seed();
  for (const junk of [null, undefined, 42, 'x', [], { tasks: 'no', habits: {}, ship: [] }]) {
    const s = normState(junk);
    assert.ok(Array.isArray(s.tasks) && Array.isArray(s.habits) && Array.isArray(s.projects));
    assert.equal(typeof s.wallet.mc, 'number');
    assert.equal(s.ship.contract, null);
  }
});

test('normAreaNames: solo áreas conocidas, recorta y descarta vacíos o el nombre original', async () => {
  const { normAreaNames, AREA_NAME_MAX } = await import('../public/js/store.js');
  assert.deepEqual(normAreaNames({ Spirit: '  Mente ', Social: '', Craft: 'Craft', Health: 5, Otro: 'x' }), { Spirit: 'Mente' });
  assert.equal(normAreaNames({ Health: 'x'.repeat(50) }).Health.length, AREA_NAME_MAX);
  assert.deepEqual(normAreaNames(null), {});
});

test('los contadores diarios de roles se normalizan; las partidas viejas empiezan a cero', () => {
  clock('2026-11-14T10:00:00'); seed();
  assert.deepEqual(normShip(null).roleDay, { day: '2026-11-14', pilot: 0, medic: 0 });
  assert.deepEqual(normShip({}).roleDay, { day: '2026-11-14', pilot: 0, medic: 0 });
  assert.deepEqual(normShip({ roleDay: { day: '2026-11-14', pilot: 99, medic: 20 } }).roleDay, { day: '2026-11-14', pilot: 15, medic: 10 });
  assert.deepEqual(normShip({ roleDay: { day: '2026-11-13', pilot: 4, medic: 7 } }).roleDay, { day: '2026-11-13', pilot: 4, medic: 7 });
  assert.deepEqual(normShip({ roleDay: { day: 'ayer', pilot: -3, medic: 'x' } }).roleDay, { day: '2026-11-14', pilot: 0, medic: 0 });
  assert.deepEqual(freshState().ship.roleDay, { day: '2026-11-14', pilot: 0, medic: 0 });
});

test('el orden manual (ord) se conserva y descarta valores inválidos', () => {
  clock('2026-11-14T10:00:00'); seed();
  const s = normState({
    tasks: [
      { id: 't1', title: 'A', ord: 3 },
      { id: 't2', title: 'B', ord: -1 },
      { id: 't3', title: 'C', ord: '2' },
      { id: 't4', title: 'D', ord: 1.5 },
    ],
    habits: [{ id: 'h1', title: 'H', type: 'daily', ord: 0 }, { id: 'h2', title: 'I', type: 'daily', ord: null }],
  });
  assert.equal(s.tasks[0].ord, 3);
  assert.equal('ord' in s.tasks[1], false);
  assert.equal('ord' in s.tasks[2], false);
  assert.equal('ord' in s.tasks[3], false);
  assert.equal(s.habits[0].ord, 0);
  assert.equal('ord' in s.habits[1], false);
  assert.deepEqual(normState(clone(s)), s);
});

test('el nombre de la nave se limpia y se recorta a 20 caracteres', () => {
  const name = (n) => normState({ ship: { name: n } }).ship.name;
  assert.equal(name('  Halcón   Milenario  '), 'Halcón Milenario');
  assert.equal(name('x'.repeat(50)), 'x'.repeat(20));
  assert.equal(name(''), '');
  assert.equal(name(42), '');
  assert.equal(freshState().ship.name, '');
});

test('el ascenso de rango sobrevive en la bitácora al recargar la partida', async () => {
  const { normLog } = await import('../public/js/store.js');
  const [e] = normLog([{ id: 'r1', at: 1, day: '2026-11-22', kind: 'rank', tone: 'win', title: '★ Ascenso: ahora eres Teniente', seen: true, read: false }]);
  assert.equal(e?.kind, 'rank');
  assert.equal(e.tone, 'win');
  assert.equal(e.seen, true);
  assert.equal(e.read, false);
});

test('la novedad ya entregada en la bitácora muestra el nombre nuevo de Peligro biológico', async () => {
  const { normLog } = await import('../public/js/store.js');
  const [e] = normLog([{ id: 'v1', at: 1, day: '2026-11-25', kind: 'vr', tone: 'info', title: 'Novedad: escenarios nuevos en VR Training',
    lines: ['• Planeta desértico', '• Simulacro de abordaje'] }]);
  assert.deepEqual(e.lines, ['• Planeta desértico', '• Peligro biológico']);
});

test('el interruptor de un proyecto (ocultar sus tareas) se guarda y por defecto está a la vista', async () => {
  const { normProjects } = await import('../public/js/store.js');
  const [a, b, c] = normProjects([{ id: 'a', name: 'A', hideTasks: true }, { id: 'b', name: 'B' }, { id: 'c', name: 'C', hideTasks: 'sí' }]);
  assert.equal(a.hideTasks, true);
  assert.equal(b.hideTasks, false);
  assert.equal(c.hideTasks, false);
});

/* ---------- ajuste «Empezar siempre en Commander» ---------- */
test('empezar en Commander viene apagado y se conserva al normalizar', async () => {
  const { normSettings } = await import('../public/js/store.js');
  assert.equal(normSettings(null).startCommander, false);
  assert.equal(normSettings({}).startCommander, false);
  assert.equal(normSettings({ startCommander: true }).startCommander, true);
  assert.equal(normSettings({ startCommander: 'sí' }).startCommander, false);
});

test('con el ajuste apagado se abre la última vista; con él encendido, siempre Commander', async () => {
  const { startMode } = await import('../public/js/store.js');
  for (const v of ['focus', 'ship', 'crew', 'alliance', 'vr', 'books']) {
    assert.equal(startMode(v, { startCommander: false }), v);
    assert.equal(startMode(v, { startCommander: true }), 'commander');
  }
  assert.equal(startMode('commander', { startCommander: false }), 'commander');
  assert.equal(startMode(null, { startCommander: false }), 'commander');
  assert.equal(startMode('basura', { startCommander: false }), 'commander');
});

test('al volver del segundo plano: a Commander desde Spaceship si el ajuste está encendido y estuviste fuera un rato', async () => {
  const { resumeMode, RESUME_MS } = await import('../public/js/store.js');
  const on = { startCommander: true }, off = { startCommander: false };
  for (const v of ['ship', 'crew', 'alliance', 'vr', 'books']) {
    assert.equal(resumeMode(v, on, RESUME_MS), 'commander');
    assert.equal(resumeMode(v, on, RESUME_MS - 1), null);   // una visita corta no cuenta
    assert.equal(resumeMode(v, off, RESUME_MS * 100), null);
  }
  assert.equal(resumeMode('commander', on, RESUME_MS * 100), null);
  assert.equal(resumeMode('focus', on, RESUME_MS * 100), null);   // el Protocolo Forster no se corta
});

test('cada tipo de entrada de la bitácora tiene su etiqueta', async () => {
  const { LOG_KINDS } = await import('../public/js/store.js');
  // log.js necesita el navegador: se lee el mapa de etiquetas como texto.
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/js/features/log.js', import.meta.url), 'utf8');
  const map = src.match(/LOG_KIND_TXT\s*=\s*\{([^}]*)\}/)[1];
  for (const k of LOG_KINDS) assert.match(map, new RegExp(`\\b${k}:'[^']+'`), k);
});

test('ya no hay urgentes: se quitan del tablón, la que está en curso pierde la marca y se olvida la bonificación', () => {
  clock('2026-11-14T10:00:00'); seed();
  const urgent = { id: 'u', kind: 'run', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', days: 2, quota: 6,
    reward: { mc: 200, mats: {} }, urgent: true, postedOn: '2026-11-14', expiresOn: '2026-11-15' };
  const open = { id: 'o', kind: 'open', mid: 'exp-nebulosa', topic: 'Exploración', flavor: 'x', diff: 'normal', size: 'mid', window: 4, quota: 40,
    reward: { mc: 480, mats: {} }, urgent: false, postedOn: '2026-11-14', expiresOn: '2026-11-16' };
  const sh = normShip({
    contract: { ...urgent, acceptedOn: '2026-11-13', acceptedAt: 1, endsOn: '2026-11-15', endsAt: new Date('2026-11-15T10:00:00').getTime(), progress: 1 },
    board: { offers: [urgent, open] },
  });
  assert.equal(sh.contract.kind, 'run');          // sigue con su plazo
  assert.equal(sh.contract.urgent, undefined);    // pero sin castigo
  assert.deepEqual(sh.board.offers.map((o) => o.id), ['o']);
  assert.equal(sh.board.offers[0].urgent, undefined);
  const mid = normShip({ contract: { ...open, acceptedOn: '2026-11-13', acceptedAt: 1, progress: 0, bonusAt: 9e12 } }).contract;
  assert.equal(mid.bonusAt, undefined);
  assert.equal(mid.window, 4);
  assert.deepEqual(normState({ cmd: { xp: 0, stats: { missions: 3, urgentFails: 2 } } }).cmd.stats, { missions: 3, rounds: 0, hires: 0, tasksPast: 0, allyRepaired: 0, flagGiven: 0 });
});

// Spaceship: el esquema de la nave va primero; «Situación táctica arriba» lo invierte.
test('Situación táctica arriba: apagado por defecto, también en las partidas de antes', async () => {
  const { normSettings } = await import('../public/js/store.js');
  assert.equal(normSettings(null).tacticalFirst, false);
  assert.equal(normSettings({}).tacticalFirst, false);
  assert.equal(normSettings({ tacticalFirst: true }).tacticalFirst, true);
  assert.equal(normSettings({ tacticalFirst: 'sí' }).tacticalFirst, false);
});
test('Spaceship: en el HTML el esquema de la nave va antes que la situación táctica', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const ship = html.indexOf('id="shipPanel"'), tac = html.indexOf('id="homePanel"');
  assert.ok(ship > 0 && tac > 0);
  assert.ok(ship < tac);
  assert.ok(html.includes('id="setTacticalFirst"'));
});

// P7: un id inyectado (o que no es cadena) se regenera en uno seguro, porque
// las vistas lo meten en atributos HTML.
test('los ids de tareas, hábitos, proyectos y tripulantes se validan', () => {
  clock('2026-11-14T10:00:00'); seed();
  const s = normState({
    tasks: [{ id: 'x"><script>', title: 'A' }, { id: 42, title: 'B' }],
    habits: [{ id: '"><script>', title: 'H', type: 'daily' }],
    projects: [{ id: 'p"><script>', name: 'P' }],
    ship: { crew: [{ id: '"><script>', name: 'C', role: 'pilot', until: '2099-01-01' }] },
  });
  const safe=/^[A-Za-z0-9_-]+$/;
  for (const x of [...s.tasks, ...s.habits, ...s.projects]) assert.match(x.id, safe, JSON.stringify(x.id));
  assert.equal(s.ship.crew.length, 1);
  assert.match(s.ship.crew[0].id, safe, s.ship.crew[0].id);
});
