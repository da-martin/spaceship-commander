// Reactor (docs/plan-reactor.md): lo marcado se guarda y se paga al liberarlo.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { REACTOR_DAYS, REACTOR_MAX, HULLS } from '../public/js/config.js';
import { grantTask, revokeTask, checkHabit, uncheckHabit, tapFree, untapFree, tapNeg, gainText } from '../public/js/core/rewards.js';
import { releaseEntry, releaseAll, expireReactor, reactorBadge, reactorBadgeShown, reactorPts, reactorState } from '../public/js/core/reactor.js';
import { markedOn } from '../public/js/core/marked.js';
import { decayDay } from '../public/js/core/day.js';
import { on } from '../public/js/core/events.js';
import { normState, normReactor, normSettings } from '../public/js/store.js';
import { clock, seed, fresh, clone, restore } from './helpers.js';

const D = '2026-11-14', Y = '2026-11-13';
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);

const tracked = [];
on('track', (x, kind, op) => tracked.push(`${kind}${op}${x.id}`));
const task = (id, diff = 'normal', areas = ['Craft']) => ({ id, title: id, diff, areas });
const withReactor = (o) => fresh({ ...o, reactor: true });
const contract = (extra = {}) => ({ id: 'c1', kind: 'open', size: 'mid', mid: 'exp-nebulosa', topic: 'Exploración', diff: 'normal', quota: 40, progress: 0,
  reward: { mc: 100, mats: {} }, acceptedOn: Y, daily: {}, traits: [], ...extra });
// Lo que cambia la partida al pagar (sin lo que solo es del marcado).
const paid = (s) => ({ wallet: s.wallet, xp: s.cmd.xp, activity: s.ship.activity, modules: s.ship.modules, fill: s.ship.fill, contract: s.ship.contract, books: s.ship.books });

test('apagado: marcar paga como siempre y el reactor sigue vacío', () => {
  const s = fresh();
  const g = grantTask(task('a'));
  assert.equal(g.mc, 5);
  assert.deepEqual(s.ship.reactor, []);
});

test('encendido: marcar no paga nada, pero la tarea queda hecha y TaskHero se entera', () => {
  const s = withReactor();
  s.ship.contract = contract();
  const x = task('a', 'hard'); s.tasks.push(x);
  const before = clone(paid(s));
  tracked.length = 0;
  x.done = true; const g = grantTask(x);
  assert.equal(gainText(g), 'Al reactor · 2 pts');
  assert.deepEqual(paid(s), before);
  assert.equal(x.doneOn, D);
  assert.equal(x.grant, undefined);
  assert.deepEqual(tracked, ['task+a']);
  assert.equal(s.ship.reactor.length, 1);
  assert.equal(markedOn(D), 2);   // los puntos se cuentan al marcar
});

test('liberar paga lo mismo que marcar sin reactor y guarda x.grant con el día de liberar', () => {
  const a = fresh(); a.ship.contract = contract();
  const ga = grantTask(task('a', 'hard'));
  const without = clone(paid(a));
  const s = withReactor(); s.ship.contract = contract();
  const x = task('a', 'hard'); s.tasks.push(x); x.done = true; grantTask(x);
  releaseEntry(s.ship.reactor[0].id);
  assert.deepEqual(clone(paid(s)), without);
  assert.equal(x.grant.mc, ga.mc);
  assert.equal(x.grant.day, D);
  assert.deepEqual(s.ship.reactor, []);
});

test('cuenta el día en que se libera: lo de ayer suma hoy a la actividad, al libro y a la misión', () => {
  const s = withReactor(); s.ship.contract = contract();
  const x = task('a'); s.tasks.push(x); x.done = true; grantTask(x, Y);
  releaseEntry(s.ship.reactor[0].id);
  assert.equal(s.ship.activity[D], 1);
  assert.equal(s.ship.activity[Y], undefined);
  assert.equal(s.ship.books.days[D].in.task, 5);
  assert.equal(s.ship.contract.daily[D], 1);
  assert.equal(markedOn(Y), 1);   // los puntos son del día marcado
  revokeTask(x);                  // deshacer resta de donde se pagó y de los puntos del día marcado
  assert.equal(s.ship.activity[D], 0);
  assert.equal(s.ship.books.days[D], undefined);
  assert.equal(markedOn(Y), 0);
});

test('los puntos se fijan al marcar: cambiar la dificultad después no los cambia', () => {
  const s = withReactor();
  const x = task('a', 'easy'); s.tasks.push(x); x.done = true; grantTask(x);
  x.diff = 'epic';
  releaseEntry(s.ship.reactor[0].id);
  assert.equal(x.grant.ef, 0.5);
  assert.equal(s.wallet.mc, 2);
});

test('todos los puntos valen completo al marcar y al liberar', () => {
  const s = withReactor();
  for (let i = 0; i < 11; i++) { const x = task('t' + i, 'normal', []); s.tasks.push(x); grantTask(x); }
  assert.equal(reactorPts(), 11);
  assert.ok(s.ship.reactor.every((e) => e.v === e.ef));
  releaseAll();
  assert.equal(s.ship.activity[D], 11);
});

test('desmarcar pendiente quita la entrada y no toca nada más', () => {
  const s = withReactor();
  const x = task('a'); s.tasks.push(x);
  const before = clone(paid(s));
  x.done = true; grantTask(x);
  x.done = false; revokeTask(x);
  assert.deepEqual(s.ship.reactor, []);
  assert.deepEqual(paid(s), before);
  assert.equal(markedOn(D), 0);
});

test('hábito: marcar, liberar y desmarcar devuelve lo pagado; desmarcar antes de liberar no paga nada', () => {
  const s = withReactor();
  const h = { id: 'h', title: 'Leer', type: 'daily', diff: 'normal', areas: ['Spirit'], log: {} };
  s.habits.push(h);
  h.log[Y] = 1; checkHabit(h, Y);
  assert.equal(s.wallet.mc, 0);
  releaseEntry(s.ship.reactor[0].id);
  assert.equal(s.wallet.mc, 5);
  assert.equal(h.g[Y].day, D);
  uncheckHabit(h, Y);
  assert.equal(s.wallet.mc, 0);
  assert.equal(s.ship.books.days[D], undefined);   // del día en que se liberó
  h.log[D] = 1; checkHabit(h, D);
  uncheckHabit(h, D);
  assert.deepEqual(s.ship.reactor, []);
  assert.equal(s.wallet.mc, 0);
});

test('hábito libre: los toques forman una entrada; liberarla da lo mismo que tocar ahora', () => {
  const a = fresh(); a.ship.contract = contract();
  const fa = { id: 'w', title: 'Agua', type: 'free', diff: 'hard', areas: ['Health'], log: {} };
  tapFree(fa, D); tapFree(fa, D); tapFree(fa, D);
  const without = clone(paid(a));
  const s = withReactor(); s.ship.contract = contract();
  const f = { id: 'w', title: 'Agua', type: 'free', diff: 'hard', areas: ['Health'], log: {} };
  s.habits.push(f);
  tapFree(f, D); tapFree(f, D); tapFree(f, D);
  assert.equal(s.ship.reactor.length, 1);
  assert.equal(s.ship.reactor[0].n, 3);
  assert.equal(f.log[D], 3);
  releaseEntry(s.ship.reactor[0].id);
  assert.deepEqual(clone(paid(s)), without);
  // toques después de liberar: otra entrada, solo de extras
  tapFree(f, D);
  assert.equal(s.ship.reactor[0].n, 1);
  const mc = s.wallet.mc, xp = s.cmd.xp;
  releaseEntry(s.ship.reactor[0].id);
  assert.equal(s.wallet.mc, mc + 4);
  assert.equal(s.cmd.xp, xp);   // un extra no da méritos
});

test('hábito libre: −1 quita primero los toques pendientes y luego deshace los liberados', () => {
  const s = withReactor();
  const f = { id: 'w', title: 'Agua', type: 'free', diff: 'normal', areas: [], log: {} };
  s.habits.push(f);
  tapFree(f, D); releaseEntry(s.ship.reactor[0].id);
  tapFree(f, D); tapFree(f, D);
  assert.equal(s.wallet.mc, 2);
  untapFree(f, D);
  assert.equal(s.ship.reactor[0].n, 1);
  assert.equal(s.wallet.mc, 2);
  untapFree(f, D);
  assert.deepEqual(s.ship.reactor, []);
  untapFree(f, D);
  assert.equal(s.wallet.mc, 0);
  assert.equal(f.g[D], undefined);
  assert.equal(markedOn(D), 0);
});

test('hábito negativo: el daño es inmediato y no pasa por el reactor', () => {
  const s = withReactor({ modules: { health: { lv: 1, cond: 100 } } });
  const n = { id: 'n', title: 'Caída', type: 'neg', diff: 'hard', areas: ['Health'], log: {} };
  tapNeg(n, D);
  assert.ok(s.ship.modules.health.cond < 100);
  assert.deepEqual(s.ship.reactor, []);
});

test('rasgos: el tipo de la entrada cuenta, y la Ventana de lanzamiento mira lo primero que se libera', () => {
  const s = withReactor(); s.ship.contract = contract({ traits: ['habits'] });
  const h = { id: 'h', title: 'Leer', type: 'daily', diff: 'normal', areas: [], log: { [D]: 1 } };
  const x = task('a', 'normal', []); s.habits.push(h); s.tasks.push(x);
  checkHabit(h, D); grantTask(x);
  releaseAll();
  assert.equal(s.ship.contract.progress, 2);   // 1 × 1,5 + 1 × 0,5
  const w = withReactor(); w.ship.contract = contract({ traits: ['window'] });
  const a = task('a', 'normal', []), b = task('b', 'normal', []); w.tasks.push(a, b);
  grantTask(a, Y); grantTask(b);
  releaseAll();
  assert.equal(w.ship.contract.progress, 3);   // el primero liberado hoy, ×2
});

test('liberar todo va en orden de marcado; si la misión se completa a mitad, lo demás paga sin avance', () => {
  const s = withReactor(); s.ship.contract = contract({ quota: 2 });
  const xs = ['a', 'b', 'c'].map((id) => task(id, 'normal', []));
  for (const x of xs) { s.tasks.push(x); grantTask(x); clock(`${D}T10:00:0${xs.indexOf(x) + 1}`); }
  const r = releaseAll();
  assert.equal(r.n, 3);
  assert.equal(s.ship.contract, null);
  assert.equal(xs[2].grant.c, undefined);   // sin misión: no avanzó
  assert.ok(xs[2].grant.mc > 0);
  assert.equal(s.cmd.stats.missions, 1);
});

test('si el elemento se borró, la entrada se libera con su copia', () => {
  const s = withReactor();
  const x = task('a', 'hard', ['Craft']); s.tasks.push(x); grantTask(x);
  s.tasks = [];
  releaseEntry(s.ship.reactor[0].id);
  assert.equal(s.wallet.mc, 10);
  assert.equal(s.wallet.ale, 2);
});

test('caducidad: lo de hace más de REACTOR_DAYS días se libera solo, con entrada en la bitácora', () => {
  const s = withReactor();
  const old = task('old', 'normal', []), now = task('now', 'normal', []); s.tasks.push(old, now);
  grantTask(old, '2026-10-20'); grantTask(now);
  const r = expireReactor(D);
  assert.equal(r.n, 1);
  assert.equal(s.ship.reactor.length, 1);
  assert.equal(s.ship.reactor[0].ref, 'now');
  assert.equal(s.ship.log.at(-1).kind, 'reactor');
  assert.match(s.ship.log.at(-1).title, new RegExp(`1 cosa de hace más de ${REACTOR_DAYS} días`));
  assert.equal(expireReactor(D), null);
});

test(`caducidad: lo que pasa de ${REACTOR_MAX} entradas se libera solo, lo más antiguo primero`, () => {
  const s = withReactor();
  for (let i = 0; i < REACTOR_MAX + 3; i++) { const x = task('t' + i, 'micro', []); s.tasks.push(x); grantTask(x); clock(`${D}T10:00:00`); s.ship.reactor.at(-1).at = 1000 + i; }
  expireReactor(D);
  assert.equal(s.ship.reactor.length, REACTOR_MAX);
  assert.equal(s.ship.reactor[0].ref, 't3');
});

test('caducidad: se guardan 7 días y como mucho 99 entradas', () => {
  assert.equal(REACTOR_DAYS, 7);
  assert.equal(REACTOR_MAX, 99);
  const s = withReactor();
  const a = task('a'), b = task('b'); s.tasks.push(a, b);
  grantTask(a, '2026-11-06'); grantTask(b, '2026-11-07');   // hace 8 y 7 días
  assert.equal(expireReactor(D).n, 1);
  assert.deepEqual(s.ship.reactor.map((e) => e.ref), ['b']);
});

test('lo pendiente guardado con tramos se normaliza a valor completo', () => {
  const L = normReactor([
    { id: 'e1', ref: 'a', kind: 'task', key: D, at: 5, ef: 2, v: 1.6, diff: 'hard', areas: [], title: 'A', n: 1 },
    { id: 'f', ref: 'w', kind: 'free', key: D, at: 6, ef: 2, v: [2, 1.6, 1.6], diff: 'hard', areas: [], title: 'W', n: 3 },
  ]);
  assert.equal(L[0].v, 2);
  assert.deepEqual(L[1].v, [2, 2, 2]);
  assert.equal(L[1].n, 3);
  const s = withReactor();
  s.tasks.push(task('a', 'hard', []));
  s.ship.reactor = L.slice(0, 1);
  releaseEntry('e1');
  assert.equal(s.wallet.mc, 10);
  assert.equal(s.cmd.xp, 10);
  assert.equal(s.ship.activity[D], 2);
});

test(`al cargar la partida no se pierde lo que pasa de ${REACTOR_MAX} entradas: espera al cambio de día`, () => {
  const ok = (i) => ({ id: 'e' + i, ref: 'r' + i, kind: 'task', key: D, at: 1000 + i, ef: 1, v: 1, title: 'x' + i, n: 1 });
  const L = normReactor(Array.from({ length: REACTOR_MAX + 5 }, (_, i) => ok(i)));
  assert.equal(L.length, REACTOR_MAX + 5);
  const s = withReactor(); s.ship.reactor = L;
  assert.equal(expireReactor(D).n, 5);
  assert.equal(s.ship.reactor.length, REACTOR_MAX);
  assert.equal(s.ship.reactor[0].id, 'e5');
});

test('contador del botón de Spaceship: se puede apagar en Ajustes', () => {
  assert.equal(normSettings({}).reactorCount, true);   // encendido por defecto, también en las partidas de antes
  assert.equal(normSettings({ reactorCount: false }).reactorCount, false);
  const s = withReactor();
  assert.equal(reactorBadge(), 0);
  s.tasks.push(task('a'), task('b')); grantTask(s.tasks[0]); grantTask(s.tasks[1]);
  assert.equal(reactorBadge(), 2);
  s.settings.reactorCount = false;
  assert.equal(reactorBadge(), 0);
  s.settings.reactorCount = true; s.settings.reactor = false;
  assert.equal(reactorBadge(), 0);
});

test('contador del reactor: siempre, salvo con una señal o un punto de ruta esperando', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const tab = html.match(/data-stab="ship"[^>]*>([\s\S]*?)<\/button>/)[1];
  assert.match(tab, /data-reactor-count/);   // la pestaña Nave también lleva el contador
  // se pinta en los botones de Spaceship y en la pestaña Nave; con señal o con cartas de un
  // punto de ruta esperando (el chip «Tramo»), en ninguno
  const mode = await readFile(new URL('../public/js/ui/mode.js', import.meta.url), 'utf8');
  assert.match(mode, /sig=!!pendingSignal\(\)\|\|!!pendingLeg\(\)/);
  assert.match(mode, /reactorBadgeShown\(n,sig\)/);
  assert.equal(reactorBadgeShown(0, false), false);
  assert.equal(reactorBadgeShown(2, false), true);
  assert.equal(reactorBadgeShown(2, true), false);   // la señal manda
  assert.equal(reactorBadgeShown(0, true), false);
});

test('cada casco tiene su reactor', () => {
  for (const k of Object.keys(HULLS)) assert.ok(HULLS[k].reactor, k);
  assert.equal(HULLS.faro.reactor, 'Llama Piloto');
  assert.equal(HULLS.bastion.reactor, 'Cámara de Trance');
});

test('estado del reactor según los puntos acumulados', () => {
  assert.equal(reactorState(0).name, 'En reposo');
  assert.equal(reactorState(0.1).name, 'Estable');
  assert.equal(reactorState(10).name, 'Estable');
  assert.equal(reactorState(10.5).name, 'Cargado');
  assert.equal(reactorState(30).name, 'Cargado');
  assert.equal(reactorState(31).name, 'A plena potencia');
  assert.ok(reactorState(31).glow);
});

test('desgaste: un hábito marcado y pendiente no cuenta como fallado', () => {
  const s = withReactor({ modules: { spirit: { lv: 1, cond: 100 } } });
  const h = { id: 'h', title: 'Leer', type: 'daily', diff: 'normal', areas: ['Spirit'], log: {}, createdAt: 0 };
  s.habits.push(h);
  h.log[Y] = 1; checkHabit(h, Y);
  const miss = { habits: 0, tasks: 0 };
  decayDay(Y, miss);
  assert.equal(miss.habits, 0);
  assert.equal(s.ship.modules.spirit.cond, 100);
});

test('store: descarta entradas mal formadas y normaliza el ajuste', () => {
  const ok = { id: 'e1', ref: 'a', kind: 'task', key: D, at: 5, ef: 2, v: 1.8, diff: 'hard', areas: ['Craft', 'Nada'], title: 'A', n: 1 };
  const L = normReactor([ok, { ...ok }, { ...ok, id: 'e2', kind: 'x' }, { ...ok, id: 'e3', key: 'ayer' }, { ...ok, id: 'e4', ef: -1 },
    { id: 'f', ref: 'w', kind: 'free', key: D, ef: 1, v: [1, 'x', 0.8] }, { id: 'f2', ref: 'w', kind: 'free', key: D, ef: 1, v: [] }, null]);
  assert.deepEqual(L.map((e) => e.id), ['e1', 'f']);
  assert.equal(L[0].v, 2);
  assert.deepEqual(L[0].areas, ['Craft']);
  assert.deepEqual(L[1].v, [1, 1]);
  assert.equal(L[1].n, 2);
  assert.equal(normSettings({}).reactor, true);   // encendido por defecto, también en las partidas de antes
  assert.equal(normSettings({ reactor: false }).reactor, false);
  assert.deepEqual(normState({}).ship.reactor, []);
});

// Contra reloj y la carrera de Aquerón (docs/plan-urgentes.md, punto 3): cuenta el día en que se marcó.
const stowDays = (s, days) => days.forEach((k, i) => { const x = task('r' + i); s.tasks.push(x); x.done = true; grantTask(x, k); });

test('Contra reloj: lo guardado antes de aceptar la misión cuenta ×0,5 al soltarlo el primer día', () => {
  const s = withReactor(); s.ship.contract = contract({ traits: ['rush'], acceptedOn: D, quota: 90 });
  stowDays(s, ['2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']);
  releaseAll();
  assert.equal(s.ship.contract.progress, 3);   // 6 × 1 × 0,5, no 6 × 1,5
  assert.equal(s.wallet.mc, 30);              // la paga no cambia
});

test('Contra reloj: lo marcado el primer día cuenta ×1,5 aunque se libere dos días después', () => {
  const s = withReactor(); s.ship.contract = contract({ traits: ['port'], acceptedOn: '2026-11-12' });
  stowDays(s, ['2026-11-12', '2026-11-13']);
  releaseAll();
  assert.equal(s.ship.contract.progress, 2.75);   // 1,5 (día 1) + 1,25 (día 2), no 1 + 1
});

test('la carrera del final de Aquerón: lo marcado antes de salir paga pero no mueve la barra', () => {
  const s = withReactor(); s.ship.contract = contract({ mid: 'aq-h08-sellar', group: 'ch1', story: true, chapter: 8, crew: [], acceptedOn: D });
  stowDays(s, [Y, D]);
  releaseAll();
  assert.equal(s.ship.contract.progress, 1);   // solo lo de hoy
  assert.equal(s.wallet.mc, 10);              // los dos pagan
});

test('otro capítulo en grupo: lo guardado antes de salir sí mueve la barra', () => {
  const s = withReactor(); s.ship.contract = contract({ mid: 'um-h01', group: 'ch1', story: true, chapter: 1, crew: [], acceptedOn: D });
  stowDays(s, [Y, D]);
  releaseAll();
  assert.equal(s.ship.contract.progress, 2);
});

// En Ajustes, el reactor va entre Hábitos (rachas) y Áreas.
test('Ajustes: la sección Reactor va entre Hábitos y Áreas', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const at = (id) => { const i = html.indexOf(`id="${id}"`); assert.ok(i > 0, id); return i; };
  assert.ok(at('setStreaks') < at('setReactor'));
  assert.ok(at('setReactorCount') < at('setAreas'));
});

test('la tarjeta del reactor no explica cuánto daría «Liberar todo»', async () => {
  const { readFile } = await import('node:fs/promises');
  const view = await readFile(new URL('../public/js/ui/reactor-view.js', import.meta.url), 'utf8');
  assert.doesNotMatch(view, /Liberar todo: <span/);
  assert.doesNotMatch(view, /hasQuota/);
});
