// Tareas: además del «+ Tarea» de la cabecera, una fila «Añadir tarea» al pie de las
// pendientes, con la forma de una tarea más. rows.js y commander.js no se cargan en
// node (necesitan el navegador): se leen del código.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = (p) => readFile(new URL('../public/' + p, import.meta.url), 'utf8');

test('la fila de añadir es una fila más, con su marca y sin botón fijo en el HTML', async () => {
  const html = await src('index.html');
  assert.ok(!html.includes('btnNewTaskEnd'), 'el recuadro de antes ya no está');
  assert.match(html, /\.row-add\{/);
  const rows = await src('js/ui/rows.js');
  const fn = rows.slice(rows.indexOf('export function addTaskRowEl'), rows.indexOf('export function doneFoldEl'));
  assert.match(fn, /className='row row-add'/);
  assert.match(fn, /class="row-mark"[^>]*>\+<\/span>/);
  assert.match(fn, /Añadir tarea/);
});

test('va tras las pendientes y antes de lo completado; no sale con la lista vacía ni en «Hechas»', async () => {
  const js = await src('js/ui/commander.js');
  const at = js.indexOf('addTaskRowEl(()=>openModal(\'task\'))');
  assert.ok(at > 0, 'abre el modal de nueva tarea');
  const block = js.slice(js.lastIndexOf('if(', at), at);
  assert.match(block, /tasks\.length && tFilter!=='done'/);
  assert.match(block, /\[data-done-target\]/);
  assert.match(js.slice(at - 'tl.insertBefore('.length), /^tl\.insertBefore\(addTaskRowEl\(\(\)=>openModal\('task'\)\),fold\|\|null\)/);
  assert.ok(at < js.indexOf('if(hiddenN) tl.insertAdjacentHTML'), 'y antes del aviso de ocultas');
});
