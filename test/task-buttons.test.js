// Tareas: además del «+ Tarea» de la cabecera, otro al final de la lista, que abre el mismo modal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = (p) => readFile(new URL('../public/' + p, import.meta.url), 'utf8');

test('hay un botón «+ Tarea» justo después de la lista de tareas', async () => {
  const html = await src('index.html');
  const list = html.indexOf('<div id="taskList"');
  const end = html.indexOf('id="btnNewTaskEnd"');
  assert.ok(list > 0 && end > list, 'el botón va detrás de #taskList');
  assert.equal(html.slice(list, end).match(/<\/div>/g).length, 1, 'y antes de que se cierre otra cosa');
  assert.match(html.slice(end, html.indexOf('</button>', end)), /\+ Tarea$/);
});

test('los dos botones abren el modal de nueva tarea', async () => {
  const js = await src('js/ui/commander.js');
  assert.match(js, /for\(const id of \['btnNewTask','btnNewTaskEnd'\]\) document\.getElementById\(id\)\.onclick=\(\)=>openModal\('task'\)/);
});
