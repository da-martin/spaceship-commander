// Pestañas de la vista Alianza (ui/alliance-tabs.js): Chat, Tripulación y Rumbo, con lo
// que pide tu voto encima de todas y salir o disolver debajo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ALLYTABKEY, ALLY_TABS, allianceLayout, allyTabKey, pickAllyTab, savedAllyTab } from '../public/js/ui/alliance-tabs.js';

const src = (p) => readFile(new URL('../public/' + p, import.meta.url), 'utf8');
const panes = (over = {}) => ({ chat: () => '<p>CHAT</p>', crew: () => '<p>CREW</p>', route: () => '<p>ROUTE</p>', ...over });
const tabs = (html) => [...html.matchAll(/data-allytab="([a-z]+)" aria-selected="(true|false)"/g)].map((m) => m[1] + (m[2] === 'true' ? '*' : ''));

test('se recuerda la última pestaña; sin guardar, o con una que no existe, se abre el chat', () => {
  assert.deepEqual(ALLY_TABS.map((t) => t.label), ['Chat', 'Tripulación', 'Rumbo']);
  assert.equal(savedAllyTab((k) => (k === ALLYTABKEY ? 'route' : null)), 'route');
  assert.equal(savedAllyTab(() => null), 'chat');
  assert.equal(savedAllyTab(() => 'mercado'), 'chat');
  assert.equal(savedAllyTab(() => { throw new Error('sin almacenamiento'); }), 'chat');
});

test('solo se pinta la pestaña abierta, con lo urgente encima y salir debajo', () => {
  let called = [];
  const lazy = Object.fromEntries(Object.entries(panes()).map(([k, f]) => [k, () => { called.push(k); return f(); }]));
  const html = allianceLayout({ top: '<p>VOTO</p>', panes: lazy, foot: '<p>SALIR</p>', tab: 'crew' });
  assert.deepEqual(tabs(html), ['chat', 'crew*', 'route']);
  assert.deepEqual(called, ['crew']);   // las demás ni se calculan: el chat no está y deja de pedir mensajes
  assert.ok(html.indexOf('VOTO') < html.indexOf('role="tablist"'));
  assert.ok(html.indexOf('role="tablist"') < html.indexOf('CREW') && html.indexOf('CREW') < html.indexOf('SALIR'));
  assert.doesNotMatch(html, /CHAT|ROUTE/);
  assert.match(html, /<div id="allyPane" role="tabpanel" aria-labelledby="allyTab-crew"/);
  // la abierta es la única que se alcanza con el tabulador y la única que controla el panel
  assert.match(html, /id="allyTab-crew" data-allytab="crew" aria-selected="true" aria-controls="allyPane" tabindex="0"/);
  assert.match(html, /id="allyTab-chat" data-allytab="chat" aria-selected="false" tabindex="-1"/);
  assert.match(html, /class="grid grid-cols-3 /);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('sin viajes no hay Rumbo, y si estaba elegida se abre la primera', () => {
  const html = allianceLayout({ panes: panes({ route: null }), tab: 'route' });
  assert.deepEqual(tabs(html), ['chat*', 'crew']);
  assert.match(html, /class="grid grid-cols-2 /);
  assert.match(html, /CHAT/);
  assert.equal(pickAllyTab('route', ['chat', 'crew']), 'chat');
  assert.equal(pickAllyTab('crew', ['chat', 'crew']), 'crew');
});

test('los mensajes sin leer ponen un punto en Chat, salvo que sea la pestaña abierta', () => {
  const dot = (html) => html.match(/<span data-allytabdot class="([^"]*)"/)[1];
  assert.doesNotMatch(dot(allianceLayout({ panes: panes(), tab: 'crew', unread: true })), /hidden/);
  assert.match(dot(allianceLayout({ panes: panes(), tab: 'chat', unread: true })), /hidden/);
  assert.match(dot(allianceLayout({ panes: panes(), tab: 'crew', unread: false })), /hidden/);
  // el lector de pantalla lo oye en la propia pestaña
  assert.match(allianceLayout({ panes: panes(), tab: 'crew', unread: true }), /Chat<span data-allytabdot[^>]*><span class="sr-only">, mensajes sin leer<\/span>/);
  assert.equal(allianceLayout({ panes: panes(), tab: 'crew' }).match(/data-allytabdot/g).length, 1);
});

test('con el teclado: flechas en círculo, Inicio y Fin', () => {
  const ids = ['chat', 'crew', 'route'];
  assert.equal(allyTabKey('chat', 'ArrowRight', ids), 'crew');
  assert.equal(allyTabKey('route', 'ArrowRight', ids), 'chat');
  assert.equal(allyTabKey('chat', 'ArrowLeft', ids), 'route');
  assert.equal(allyTabKey('crew', 'Home', ids), 'chat');
  assert.equal(allyTabKey('chat', 'End', ids), 'route');
  assert.equal(allyTabKey('chat', 'Enter', ids), null);
  assert.equal(allyTabKey('route', 'ArrowRight', ['chat', 'crew']), null);
});

test('la vista reparte las secciones: arriba lo urgente; Chat, Tripulación y Rumbo; abajo salir', async () => {
  const view = await src('js/ui/alliance-view.js');
  const panel = view.slice(view.indexOf('function alliancePanel'), view.indexOf('/* ---------- notificaciones push'));
  const part = (from, to) => { const i = panel.indexOf(from), j = panel.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return panel.slice(i, j); };
  const top = part('const top=', 'const panes=');
  assert.match(top, /tripPanel\(a\)/);
  assert.match(top, /chapterPanel\(a\)/);
  assert.match(part('chat:()=>', 'crew:()=>'), /chatPanel\(\)\+pushCard\(\)/);
  const crew = part('crew:()=>', 'route:');
  assert.ok(crew.indexOf('Miembros') < crew.indexOf('Invitar') && crew.indexOf('Invitar') < crew.indexOf('flagPanel(a,me)'));
  assert.match(panel, /route:TRAVEL_ON\?\(\)=>routePane\(a\):null/);
  assert.match(part('const foot=', 'allianceLayout('), /confirmBtns\('leave'/);
  const route = part('function routePane', '\n}');
  assert.match(route, /\(a\.chapter\?'':storyPanel\(a\)\)\+tripPanel\(a\)/);
  // tocar una notificación abre la pestaña Chat
  const main = await src('js/main.js');
  assert.equal(main.match(/showAllyTab\('chat'\)/g).length, 2);
});
