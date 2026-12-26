// El teclado en las listas de pestañas (ui/tabkeys.js): solo la abierta se alcanza con el
// tabulador, y desde ella las flechas, Inicio y Fin pasan a otra. Lo usan Alianza y Starport.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tabKey } from '../public/js/ui/tabkeys.js';

const src = (p) => readFile(new URL('../public/' + p, import.meta.url), 'utf8');

test('flechas en círculo, Inicio y Fin; cualquier otra tecla no hace nada', () => {
  const ids = ['chat', 'members', 'route'];
  assert.equal(tabKey('chat', 'ArrowRight', ids), 'members');
  assert.equal(tabKey('route', 'ArrowRight', ids), 'chat');
  assert.equal(tabKey('chat', 'ArrowLeft', ids), 'route');
  assert.equal(tabKey('members', 'ArrowLeft', ids), 'chat');
  assert.equal(tabKey('members', 'Home', ids), 'chat');
  assert.equal(tabKey('chat', 'End', ids), 'route');
  for (const k of ['Enter', ' ', 'Tab', 'ArrowDown']) assert.equal(tabKey('chat', k, ids), null, k);
  assert.equal(tabKey('route', 'ArrowRight', ['chat', 'members']), null);   // una que ya no está
});

test('Starport: desde la pestaña abierta, el teclado llega a Mercado y Tripulantes', async () => {
  // starport-view.js no se carga en node (necesita el navegador): sus pestañas se leen del código
  const view = await src('js/ui/starport-view.js');
  const PORT_TABS = JSON.parse(view.match(/export const PORT_TABS=(\[[^\]]*\])/)[1].replace(/'/g, '"'));
  assert.deepEqual(PORT_TABS, ['yard', 'market', 'crew', 'cantina']);
  assert.equal(tabKey('yard', 'ArrowRight', PORT_TABS), 'market');
  assert.equal(tabKey('yard', 'End', PORT_TABS), 'cantina');
  assert.equal(tabKey('yard', 'ArrowLeft', PORT_TABS), 'cantina');
  const init = view.slice(view.indexOf('export function init()'));
  // las inactivas siguen fuera del tabulador; el teclado las abre y les lleva el foco
  assert.match(view, /t\.tabIndex=on\?0:-1/);
  assert.match(init, /getElementById\('portTabs'\)/);
  assert.match(init, /addEventListener\('keydown'/);
  assert.match(init, /tabKey\(t\.dataset\.porttab,e\.key,tabsHere\(\)\)/);
  assert.match(init, /e\.preventDefault\(\); showTab\(next\);/);
  assert.match(init, /\[data-porttab="\$\{next\}"\]`\)\?\.focus\(\)/);
  // cada pestaña dice qué panel abre, y cada panel, qué pestaña lo nombra
  const html = await src('index.html');
  for (const k of PORT_TABS) {
    assert.match(html, new RegExp(`role="tab" id="portTab-${k}" aria-controls="portPane-${k}" data-porttab="${k}"`), k);
    assert.match(html, new RegExp(`id="portPane-${k}" data-portpane="${k}" role="tabpanel" aria-labelledby="portTab-${k}"`), k);
  }
});
