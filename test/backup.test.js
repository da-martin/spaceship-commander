// La copia de Guardar / cargar (lib/backup.js, features/saves.js): deshacer pide
// confirmación y no borra la copia, la intercambia con la partida de ahora.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseBackup, swapBackup, undoText } from '../public/js/lib/backup.js';

const A = { wallet: { mc: 100 } }, B = { wallet: { mc: 900 } };

test('parseBackup acepta la copia guardada y rechaza lo que no lo es', () => {
  assert.deepEqual(parseBackup(JSON.stringify({ at: 5, data: A })), { at: 5, data: A });
  for (const bad of [null, '', 'no es json', '{"at":5}', '{"at":5,"data":3}']) assert.equal(parseBackup(bad), null, String(bad));
});

test('deshacer intercambia: vuelve la copia y la partida de ahora queda como copia para rehacer', () => {
  const sw = swapBackup(B, { at: 1, data: A }, 50);
  assert.equal(sw.data, A);
  assert.deepEqual(sw.backup, { at: 50, data: B, redo: true });
});

test('deshacer dos veces deja la partida como estaba, sin perder nada', () => {
  const first = swapBackup(B, { at: 1, data: A }, 50);
  const second = swapBackup(first.data, first.backup, 60);
  assert.equal(second.data, B);
  assert.deepEqual(second.backup, { at: 60, data: A, redo: false });
});

test('el botón dice si deshace o rehace', () => {
  const u = undoText({ data: A }, '13 dic 2026, 23:54'), r = undoText({ data: A, redo: true }, '13 dic 2026, 23:54');
  assert.equal(u.btn, '↶ Deshacer última carga (copia del 13 dic 2026, 23:54)');
  assert.equal(u.ok, 'Volver a esta copia');
  assert.match(r.btn, /^↷ Rehacer: volver a la partida de antes de deshacer \(copia del 13 dic 2026, 23:54\)$/);
  assert.equal(r.ok, 'Rehacer');
});

test('el botón de deshacer abre la confirmación en vez de deshacer, y nada borra la copia', async () => {
  const src = await readFile(new URL('../public/js/features/saves.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(src, /getElementById\('btnUndoLoad'\)\.onclick=reviewUndo;/);
  assert.doesNotMatch(src, /removeItem\(BACKUPKEY\)/);
  assert.match(html, /<div id="undoPreview" class="hidden[ "]/);
});
