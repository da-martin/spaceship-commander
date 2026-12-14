// Pestañas de la vista Alianza (ui/alliance-tabs.js): Chat, Miembros y Rumbo, con lo
// que pide tu voto encima de todas y salir o disolver debajo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ALLYTABKEY, ALLY_TABS, allianceLayout, pickAllyTab, savedAllyTab } from '../public/js/ui/alliance-tabs.js';

const src = (p) => readFile(new URL('../public/' + p, import.meta.url), 'utf8');
const panes = (over = {}) => ({ chat: () => '<p>CHAT</p>', members: () => '<p>MEMBERS</p>', route: () => '<p>ROUTE</p>', ...over });
const tabs = (html) => [...html.matchAll(/data-allytab="([a-z]+)" aria-selected="(true|false)"/g)].map((m) => m[1] + (m[2] === 'true' ? '*' : ''));

test('se recuerda la última pestaña; sin guardar, o con una que no existe, se abre el chat', () => {
  assert.deepEqual(ALLY_TABS.map((t) => t.label), ['Chat', 'Miembros', 'Rumbo']);
  assert.equal(savedAllyTab((k) => (k === ALLYTABKEY ? 'route' : null)), 'route');
  assert.equal(savedAllyTab(() => null), 'chat');
  assert.equal(savedAllyTab(() => 'mercado'), 'chat');
  assert.equal(savedAllyTab(() => { throw new Error('sin almacenamiento'); }), 'chat');
});

test('solo se pinta la pestaña abierta, con lo urgente encima y salir debajo', () => {
  let called = [];
  const lazy = Object.fromEntries(Object.entries(panes()).map(([k, f]) => [k, () => { called.push(k); return f(); }]));
  const html = allianceLayout({ top: '<p>VOTO</p>', panes: lazy, foot: '<p>SALIR</p>', tab: 'members' });
  assert.deepEqual(tabs(html), ['chat', 'members*', 'route']);
  assert.deepEqual(called, ['members']);   // las demás ni se calculan: el chat no está y deja de pedir mensajes
  assert.ok(html.indexOf('VOTO') < html.indexOf('role="tablist"'));
  assert.ok(html.indexOf('role="tablist"') < html.indexOf('MEMBERS') && html.indexOf('MEMBERS') < html.indexOf('SALIR'));
  assert.doesNotMatch(html, /CHAT|ROUTE/);
  assert.match(html, /<div id="allyPane" role="tabpanel" aria-labelledby="allyTab-members"/);
  // la abierta es la única que se alcanza con el tabulador y la única que controla el panel
  assert.match(html, /id="allyTab-members" data-allytab="members" aria-selected="true" aria-controls="allyPane" tabindex="0"/);
  assert.match(html, /id="allyTab-chat" data-allytab="chat" aria-selected="false" tabindex="-1"/);
  assert.match(html, /class="grid grid-cols-3 /);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('sin viajes no hay Rumbo, y si estaba elegida se abre la primera', () => {
  const html = allianceLayout({ panes: panes({ route: null }), tab: 'route' });
  assert.deepEqual(tabs(html), ['chat*', 'members']);
  assert.match(html, /class="grid grid-cols-2 /);
  assert.match(html, /CHAT/);
  assert.equal(pickAllyTab('route', ['chat', 'members']), 'chat');
  assert.equal(pickAllyTab('members', ['chat', 'members']), 'members');
});

test('los mensajes sin leer ponen un punto en Chat, salvo que sea la pestaña abierta', () => {
  const dot = (html) => html.match(/<span data-allytabdot class="([^"]*)"/)[1];
  assert.doesNotMatch(dot(allianceLayout({ panes: panes(), tab: 'members', unread: true })), /hidden/);
  assert.match(dot(allianceLayout({ panes: panes(), tab: 'chat', unread: true })), /hidden/);
  assert.match(dot(allianceLayout({ panes: panes(), tab: 'members', unread: false })), /hidden/);
  // el lector de pantalla lo oye en la propia pestaña
  assert.match(allianceLayout({ panes: panes(), tab: 'members', unread: true }), /Chat<span data-allytabdot[^>]*><span class="sr-only">, mensajes sin leer<\/span>/);
  assert.equal(allianceLayout({ panes: panes(), tab: 'members' }).match(/data-allytabdot/g).length, 1);
});

test('la vista reparte las secciones: arriba lo urgente; Chat, Miembros y Rumbo; abajo salir', async () => {
  const view = await src('js/ui/alliance-view.js');
  const panel = view.slice(view.indexOf('function alliancePanel'), view.indexOf('/* ---------- notificaciones push'));
  const part = (from, to) => { const i = panel.indexOf(from), j = panel.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return panel.slice(i, j); };
  const top = part('const top=', 'const panes=');
  assert.match(top, /tripPanel\(a\)/);
  assert.match(top, /chapterPanel\(a\)/);
  assert.match(part('chat:()=>', 'members:()=>'), /chatPanel\(\)\+pushCard\(\)/);
  const members = part('members:()=>', 'route:');
  const at = (s) => { const i = members.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('membersHead(a,me,ui.manage)') < at('Invitar') && at('Invitar') < at('flagPanel(a,me)'));
  assert.match(panel, /route:TRAVEL_ON\?\(\)=>routePane\(a\):null/);
  assert.match(part('const foot=', 'allianceLayout('), /confirmBtns\('leave'/);
  const route = part('function routePane', '\n}');
  assert.match(route, /\(a\.chapter\?'':storyPanel\(a\)\)\+tripPanel\(a\)/);
  // el teclado, con el de todas las pestañas (ui/tabkeys.js)
  assert.match(view, /next=tabKey\(t\.dataset\.allytab,e\.key,ids\)/);
  // tocar una notificación abre la pestaña Chat
  const main = await src('js/main.js');
  assert.equal(main.match(/showAllyTab\('chat'\)/g).length, 2);
});
