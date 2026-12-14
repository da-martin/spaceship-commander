// Confirmaciones: el segundo toque (ui/confirm.js) y dónde se usa. Las acciones
// que borran o no se deshacen no se ejecutan con un solo toque, Escape ni un toque fuera.
import { test, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { wireConfirm } from '../public/js/ui/confirm.js';

afterEach(() => mock.timers.reset());
const src = (f) => readFile(new URL(`../public/js/${f}`, import.meta.url), 'utf8');

// Lo justo de un <button> para wireConfirm.
function button(label) {
  const cls = new Set();
  return {
    innerHTML: label, dataset: {}, isConnected: true, onclick: null,
    set textContent(t) { this.innerHTML = t; }, get textContent() { return this.innerHTML; },
    classList: { add: (...c) => c.forEach((x) => cls.add(x)), remove: (...c) => c.forEach((x) => cls.delete(x)), has: (x) => cls.has(x) },
  };
}

test('el primer toque solo avisa; el segundo ejecuta y devuelve el botón a como estaba', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const bt = button('✕ Eliminar'); let n = 0;
  wireConfirm(bt, '¿Seguro? Se borra con su historial', () => n++, ['hot']);
  bt.onclick();
  assert.equal(n, 0);
  assert.equal(bt.textContent, '¿Seguro? Se borra con su historial');
  assert.ok(bt.classList.has('hot'));
  bt.onclick();
  assert.equal(n, 1);
  assert.equal(bt.textContent, '✕ Eliminar');
  assert.ok(!bt.classList.has('hot'));
});

test('si el segundo toque no llega a tiempo, vuelve a pedir dos', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const bt = button('Liberar todo'); let n = 0;
  wireConfirm(bt, '¿Liberar 12 pts?', () => n++, [], false, 4000);
  bt.onclick();
  mock.timers.tick(3999);
  assert.equal(bt.textContent, '¿Liberar 12 pts?');
  mock.timers.tick(1);
  assert.equal(bt.textContent, 'Liberar todo');
  bt.onclick();
  assert.equal(n, 0);
});

test('armar otro botón desarma el anterior, y la función devuelta también lo desarma', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const a = button('A'), b = button('B'); let n = 0;
  const resetA = wireConfirm(a, '¿A?', () => n++, []);
  wireConfirm(b, '¿B?', () => n++, []);
  a.onclick(); b.onclick();
  assert.equal(a.textContent, 'A');
  a.onclick(); assert.equal(n, 0);
  resetA();
  assert.equal(a.textContent, 'A');
  a.onclick(); assert.equal(n, 0);
});

test('eliminar una tarea o un hábito desde el menú ⚙ pide un segundo toque', async () => {
  const rows = await src('ui/rows.js');
  assert.match(rows, /wireConfirm\(menu\.querySelector\('\[data-m="del"\]'\)/);
  assert.doesNotMatch(rows, /\[data-m="del"\]'\)\.onclick/);
  assert.equal((rows.match(/delAsk:'¿Seguro\? Se borra con su historial'/g) || []).length, 2);
  assert.match(rows, /delAsk:'¿Seguro\? Se borra la tarea'/);
});

test('Escape ya no contesta «No, nada más» en el repaso de ayer', async () => {
  assert.doesNotMatch(await src('features/review.js'), /Escape[^\n]*answerReview/);
});

test('la ventana de edición pregunta antes de perder cambios al cancelar, tocar fuera o pulsar Escape', async () => {
  const modal = await src('ui/modal.js');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(modal, /getElementById\('modalCancel'\)\.onclick=requestCloseModal;/);
  assert.match(modal, /e\.target\.id==='modal'\)requestCloseModal\(\)/);
  assert.match(modal, /e\.key==='Escape'\)\{[^\n]*requestCloseModal\(\);\}/);
  assert.match(modal, /if\(formSnap\(\)===opened\)\{ closeModal\(\); return; \}/);
  assert.match(html, /<div id="modalDiscard" class="hidden /);
  for (const id of ['modalKeep', 'modalDiscardOk']) assert.match(html, new RegExp(`id="${id}"`));
});

test('«Liberar todo» del reactor pide un segundo toque con el total', async () => {
  assert.match(await src('ui/reactor-view.js'), /wireConfirm\(all,`¿Liberar \$\{total\(pts\)\}\?`,releaseReactorAll/);
});

test('el segundo toque vive en un solo sitio', async () => {
  assert.doesNotMatch(await src('ui/ship-view.js'), /function wireConfirm/);
});
