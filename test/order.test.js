import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  HABIT_CMP, OVER_CMP, PRI_DUE_CMP, PRI_TITLE_CMP, baseComparator, ensureKindOrd, habitRange,
  moveByOrd, moveToOrd, nextOrd, normOrd, ordComparator, ordOf, taskSection,
} from '../public/js/core/order.js';
import { todayStr } from '../public/js/util.js';
import { clock, restore } from './helpers.js';

afterEach(restore);

const byTitle = (a, b) => a.title.localeCompare(b.title, 'es');
const sorted = (list, fallback = byTitle) => [...list].sort(ordComparator(fallback)).map((x) => x.id);
const titles = (list, fallback = byTitle) => [...list].sort(ordComparator(fallback)).map((x) => x.title);

test('normOrd y ordOf: solo enteros no negativos; nextOrd va por encima del máximo', () => {
  assert.equal(normOrd(0), 0);
  assert.equal(normOrd(7), 7);
  for (const bad of [-1, 1.5, NaN, Infinity, '3', null, undefined]) assert.equal(normOrd(bad), null);
  assert.equal(ordOf({ ord: 4 }), 4);
  assert.equal(ordOf({ ord: '4' }), null);
  assert.equal(ordOf(null), null);
  assert.equal(nextOrd([]), 0);
  assert.equal(nextOrd([{ ord: 2 }, {}, { ord: 9 }, { ord: -3 }]), 10);
});

test('sin ord manda el orden automático de siempre', () => {
  clock('2026-11-14T10:00:00');   // sábado (día 6)
  const items = [
    { id: 'b', title: 'Beta', priority: false },
    { id: 'a', title: 'Alfa', priority: true },
    { id: 'c', title: 'Alfa', priority: true },
  ];
  assert.deepEqual(sorted(items, PRI_TITLE_CMP), ['a', 'c', 'b']);
  // Empates de prioridad y fecha: 0 para que el sort estable conserve el orden de siempre.
  assert.equal(PRI_DUE_CMP({ priority: false, dueDate: '2026-11-14' }, { priority: false, dueDate: '2026-11-14' }), 0);
  assert.equal(OVER_CMP({ priority: false, dueDate: '2026-11-10' }, { priority: true, dueDate: '2026-11-14' }) > 0, true);
  // Hábitos: primero lo que toca hoy (diario, semanal, mensual), luego libres, negativos y stand-by.
  const range = [
    { id: 'libre', title: 'Libre', type: 'free', priority: false },
    { id: 'diario', title: 'Diario', type: 'daily', priority: false },
    { id: 'semanal', title: 'Semanal', type: 'weekly', days: [6], priority: false },
    { id: 'fuera', title: 'Fuera', type: 'weekly', days: [0], priority: false },
  ];
  assert.ok(habitRange(range[3]) === 9);
  const order = [...range].sort(ordComparator(HABIT_CMP)).map((x) => x.id);
  assert.deepEqual(order, ['diario', 'semanal', 'libre', 'fuera']);
  assert.equal(baseComparator('task'), PRI_DUE_CMP);
  assert.equal(baseComparator('habit'), HABIT_CMP);
});

test('ensureKindOrd asigna ord único y conserva el sitio de lo que no está en la vista', () => {
  const a = { id: 'a', title: 'Alfa' };
  const b = { id: 'b', title: 'Beta' };
  const c = { id: 'c', title: 'Cima' };
  const d = { id: 'd', title: 'Duna' };
  const all = [d, b, a, c];
  // En pantalla solo se ven c y a, en ese orden (p. ej. filtradas).
  assert.equal(ensureKindOrd(all, [c, a], byTitle), true);
  // Base automática: a, b, c, d. Los puestos de a y c mantienen su índice: c, b, a, d.
  assert.deepEqual(titles(all), ['Cima', 'Beta', 'Alfa', 'Duna']);
  assert.deepEqual(sorted([c, a]), ['c', 'a']);
  // Ya únicos: no se vuelve a tocar.
  const before = all.map((x) => x.ord);
  assert.equal(ensureKindOrd(all, [c, a], byTitle), false);
  assert.deepEqual(all.map((x) => x.ord), before);

  // Mover entre las visibles no toca el sitio de las ocultas (b sigue en medio).
  assert.equal(moveByOrd([c, a], 'a', -1), true);
  assert.deepEqual(titles(all), ['Alfa', 'Beta', 'Cima', 'Duna']);
  assert.equal(b.ord, 1);
  assert.equal(moveByOrd([a, c], 'a', -1), false);   // ya está arriba
  assert.equal(moveByOrd([a, c], 'c', 1), false);     // ya está abajo
});

test('un alta nueva con ord queda al final de su bloque aunque el título vaya primero', () => {
  const old = [
    { id: 'b', title: 'Beta', ord: 0 },
    { id: 'c', title: 'Cima', ord: 1 },
  ];
  const n = { id: 'n', title: 'Aaa', ord: nextOrd(old) };
  assert.equal(n.ord, 2);
  assert.deepEqual(sorted([n, ...old]), ['b', 'c', 'n']);
  // Toggle de ★ no cambia el ord ni el sitio.
  old[0].priority = true;
  assert.deepEqual(sorted([old[0], old[1], n], PRI_TITLE_CMP), ['b', 'c', 'n']);
});

test('mover a una posición rota solo los ord visibles y no toca los ocultos', () => {
  const v1 = { id: 'v1', title: 'Uno', ord: 0 };
  const hidden = { id: 'h', title: 'Oculto', ord: 1 };
  const v2 = { id: 'v2', title: 'Dos', ord: 2 };
  const v3 = { id: 'v3', title: 'Tres', ord: 3 };
  const all = [v1, hidden, v2, v3];
  const visible = [v1, v2, v3];
  assert.equal(moveToOrd(visible, 'v1', 'v3', true), true);
  assert.equal(hidden.ord, 1);
  assert.deepEqual(sorted(all), ['v2', 'h', 'v3', 'v1']);
  assert.deepEqual(sorted(visible), ['v2', 'v3', 'v1']);
  // Soltar en el sitio en el que ya está no cambia nada.
  const before = visible.map((x) => x.ord);
  assert.equal(moveToOrd(visible, 'v2', 'v3', false), false);
  assert.deepEqual(visible.map((x) => x.ord), before);
  assert.equal(moveToOrd(visible, 'v2', 'v2', false), false);
});

test('Hoy y Tareas comparten ord sin descolocar las tareas ocultas de Tareas', () => {
  clock('2026-11-14T10:00:00');
  const t = todayStr();
  const t1 = { id: 't1', title: 'Zeta', priority: true, dueDate: t };
  const t2 = { id: 't2', title: 'Alfa', priority: true, dueDate: t };
  const over = { id: 'over', title: 'Atrasada', priority: false, dueDate: '2026-11-10' };
  const later = { id: 'later', title: 'Más adelante', priority: false, dueDate: '2026-12-30' };
  const all = [t1, t2, over, later];
  // En Hoy las de hoy se ordenan por prioridad y título: Alfa, Zeta.
  // En Tareas la base automática es prioridad y fecha (Zeta, Alfa, Atrasada, Más adelante).
  assert.equal(ensureKindOrd(all, [t2, t1], PRI_DUE_CMP), true);
  assert.deepEqual(sorted(all, PRI_DUE_CMP), ['t2', 't1', 'over', 'later']);
  // Las ocultas en Hoy conservan su ordinal y su índice global.
  assert.equal(over.ord, 2);
  assert.equal(later.ord, 3);
  // Subir Zeta en Hoy cambia solo el puesto de las dos de hoy.
  assert.equal(moveByOrd([t2, t1], 't1', -1), true);
  assert.deepEqual(sorted(all, PRI_DUE_CMP), ['t1', 't2', 'over', 'later']);
  assert.equal(over.ord, 2);
  assert.equal(later.ord, 3);
});

test('Hoy y Hábitos comparten ord sin perder el orden por tipo de Hábitos', () => {
  clock('2026-11-14T10:00:00');   // sábado (día 6)
  const zeta = { id: 'zeta', title: 'Zeta', type: 'daily', priority: false };
  const alfa = { id: 'alfa', title: 'Alfa', type: 'weekly', days: [6], priority: true };
  const libre = { id: 'libre', title: 'Libre', type: 'free', priority: true };
  const neg = { id: 'neg', title: 'Mal', type: 'neg', priority: false };
  const fuera = { id: 'fuera', title: 'Fuera', type: 'weekly', days: [0], priority: false };
  const all = [libre, zeta, fuera, neg, alfa];
  // En Hábitos la base es por rango: Zeta (diario), Alfa (semanal), Libre, Mal, Fuera.
  // En Hoy se ven Alfa y Zeta (prioridad de Alfa) en ese orden.
  assert.equal(ensureKindOrd(all, [alfa, zeta], HABIT_CMP), true);
  assert.deepEqual(titles(all, HABIT_CMP), ['Alfa', 'Zeta', 'Libre', 'Mal', 'Fuera']);
  assert.equal(libre.ord, 2);
  assert.equal(neg.ord, 3);
  assert.equal(fuera.ord, 4);
  // Subir Zeta en Hoy: las de hoy no cruzan a libres/negativos/fuera.
  assert.equal(moveByOrd([alfa, zeta], 'zeta', -1), true);
  assert.deepEqual(titles(all, HABIT_CMP), ['Zeta', 'Alfa', 'Libre', 'Mal', 'Fuera']);
  assert.deepEqual([libre.ord, neg.ord, fuera.ord], [2, 3, 4]);
});

test('los grupos de fecha de Tareas no se cruzan', () => {
  clock('2026-11-14T10:00:00');
  const t = todayStr();
  assert.equal(taskSection({ dueDate: '2026-11-10' }, t), 'over');
  assert.equal(taskSection({ dueDate: t }, t), 'today');
  assert.equal(taskSection({ dueDate: '2026-11-18' }, t), 'week');
  assert.equal(taskSection({ dueDate: '2026-12-30' }, t), 'later');
  assert.equal(taskSection({ dueDate: null }, t), 'none');
});
