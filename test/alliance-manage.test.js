// Gestionar miembros (ui/alliance-manage.js): «Expulsar» solo sale cuando el fundador
// activa el modo con el botón «Gestionar» de la sección Miembros.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { canManage, membersHead, showKick } from '../public/js/ui/alliance-manage.js';

const ally = (n = 3, founderId = 'u1') => ({ founderId, members: Array.from({ length: n }, (_, i) => ({ id: 'u' + (i + 1) })) });

test('solo el fundador gestiona, y solo si hay alguien más', () => {
  assert.equal(canManage(ally(), 'u1'), true);
  assert.equal(canManage(ally(), 'u2'), false);
  assert.equal(canManage(ally(1), 'u1'), false);
});

test('«Expulsar» sale con el modo activado, junto a los demás y nunca junto a ti', () => {
  const a = ally();
  assert.equal(showKick(a, 'u1', 'u2', false), false);   // por defecto, las filas limpias
  assert.equal(showKick(a, 'u1', 'u2', true), true);
  assert.equal(showKick(a, 'u1', 'u1', true), false);
  assert.equal(showKick(a, 'u2', 'u3', true), false);    // quien no es fundador, nunca
});

test('la cabecera: «Gestionar» para el fundador, «Listo» con el modo activado; los demás solo ven el título', () => {
  const off = membersHead(ally(), 'u1', false), on = membersHead(ally(), 'u1', true);
  assert.match(off, /<div class="sys-label">Miembros<\/div>/);
  assert.match(off, /data-ally="manage" aria-pressed="false"[^>]*>Gestionar<\/button>/);
  assert.match(on, /data-ally="manage" aria-pressed="true"[^>]*>Listo<\/button>/);
  for (const html of [membersHead(ally(), 'u2', false), membersHead(ally(1), 'u1', true)]) {
    assert.equal(html, '<div class="sys-label">Miembros</div>');
  }
});

test('la vista ya no pone «Expulsar» en cada fila: depende del modo', async () => {
  const view = await readFile(new URL('../public/js/ui/alliance-view.js', import.meta.url), 'utf8');
  assert.match(view, /\$\{showKick\(a,me,m\.id,ui\.manage\)\?confirmBtns\('kick:'\+m\.id,'Expulsar','¿Expulsar\?'\):''\}/);
  assert.doesNotMatch(view, /founder&&m\.id!==me\?confirmBtns\('kick:/);
  assert.match(view, /\$\{membersHead\(a,me,ui\.manage\)\}/);
  // al cambiar de pestaña o dejar de ser posible, el modo se apaga con su confirmación a medias
  assert.match(view, /function endManage\(\)\{ ui\.manage=false; if\(ui\.confirm\?\.startsWith\('kick:'\)\) ui\.confirm=null; \}/);
  assert.match(view, /if\(!canManage\(a,me\)\) ui\.manage=false;/);
});
