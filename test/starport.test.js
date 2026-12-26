// Starport (docs/plan-starport.md): el puerto del sistema como tercer modo, junto a
// Commander y Spaceship. Astillero (módulos y cascos), mercado y tripulantes.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { portClosed, portOpen } from '../public/js/core/missions.js';
import { startRefit } from '../public/js/core/refit.js';
import { RANKS } from '../public/js/config.js';
import { resumeMode, startMode } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const H = 36e5;
const html = () => readFile(new URL('../public/index.html', import.meta.url), 'utf8');
// El trozo del HTML entre la apertura de un id y la siguiente sección del mismo nivel.
const block = (src, id, end) => { const a = src.indexOf(`id="${id}"`); assert.ok(a > 0, id); return src.slice(a, src.indexOf(end, a)); };

test('en el puerto está abierto; en misión o en un salto, fuera del puerto', () => {
  const s = fresh();
  assert.equal(portClosed(), null);
  s.ship.contract = { kind: 'run', acceptedAt: Date.now(), endsAt: Date.now() + 24 * H };
  assert.equal(portClosed(), 'away');
  s.ship.contract = { kind: 'open', acceptedAt: Date.now() };
  assert.equal(portClosed(), 'away');
  s.ship.contract = { kind: 'jump', to: 'zeta', acceptedAt: Date.now(), endsAt: Date.now() + 24 * H };
  assert.equal(portClosed(), 'away');
});

test('en Aquerón no hay puerto, también de misión; saliendo de allí en un salto, fuera del puerto', () => {
  const s = fresh();
  s.ship.system = 'aqueron';
  assert.equal(portClosed(), 'noport');
  s.ship.contract = { kind: 'run', acceptedAt: Date.now(), endsAt: Date.now() + 24 * H };
  assert.equal(portClosed(), 'noport');
  s.ship.contract = { kind: 'jump', to: 'madre', acceptedAt: Date.now(), endsAt: Date.now() + 24 * H };
  assert.equal(portClosed(), 'away');
});

test('cambiando de casco Starport sigue abierta', () => {
  const s = fresh({ wallet: { mc: 2000, ale: 8, ecos: 6 } });
  s.cmd.xp = RANKS.find((r) => r[0] === 'Capitán de fragata')[1];
  assert.ok(startRefit('halcon'));
  assert.equal(portClosed(), null);
  assert.equal(portOpen(), true);
});

test('Starport es un modo más: se recuerda al abrir y el ajuste de Commander también manda', () => {
  assert.equal(startMode('starport', { startCommander: false }), 'starport');
  assert.equal(startMode('starport', { startCommander: true }), 'commander');
  assert.equal(resumeMode('starport', { startCommander: true }, 120e3), 'commander');
});

test('HTML: el botón Starport está en la cabecera y en la barra inferior', async () => {
  const src = await html();
  assert.ok(block(src, 'navToggle', '</div>').includes('id="btnStarport"'));
  assert.ok(block(src, 'bottomNav', '</nav>').includes('data-mode="starport"'));
});

test('HTML: astillero (con los cascos), mercado y tripulantes están en Starport, no en Spaceship', async () => {
  const src = await html();
  const sb = block(src, 'starport-view', '</main>'), ship = block(src, 'spaceship-view', '</main>');
  for (const id of ['modList', 'dockPane', 'marketList', 'marketRange', 'candList', 'crewBoardNote']) {
    assert.ok(sb.includes(`id="${id}"`), `${id} en Starport`);
    assert.ok(!ship.includes(`id="${id}"`), `${id} fuera de Spaceship`);
  }
  // Una pestaña por sección: el Muelle ya no es una aparte, va dentro del Astillero.
  assert.deepEqual([...sb.matchAll(/data-porttab="(\w+)"/g)].map((m) => m[1]), ['yard', 'market', 'crew', 'cantina']);
  assert.ok(!src.includes('data-tab="dock"'));
  assert.ok(!src.includes('id="homeTabs"'));
  // En Spaceship › Nave queda el tablón; la tripulación a bordo, en su pestaña (test/crew-tabs.test.js).
  for (const id of ['signalBox', 'offerList']) assert.ok(ship.includes(`id="${id}"`), id);
});

// Los informes y avisos de la bitácora salen en toda la parte del juego, nunca en Commander.
test('la parte del juego: Spaceship con sus pestañas y Starport; Commander y el Protocolo Forster, no', async () => {
  const { gameView } = await import('../public/js/store.js');
  for (const m of ['ship', 'crew', 'alliance', 'vr', 'books', 'starport']) assert.equal(gameView(m), true, m);
  for (const m of ['commander', 'focus', null, 'basura']) assert.equal(gameView(m), false, String(m));
});

// El chip de la cabecera (créditos y misión/salto): en toda la parte del juego,
// oculto en Commander y en el Protocolo Forster.
test('el chip de la cabecera se ve en las vistas de juego y se oculta en Commander y Forster', async () => {
  const src = await readFile(new URL('../public/js/ui/ship-view.js', import.meta.url), 'utf8');
  assert.match(src, /chipEl\.style\.display\s*=\s*gameView\(uiMode\)\s*\?\s*''\s*:\s*'none'/);
});

test('el horizonte se ve en Commander y Forster y se oculta en toda la parte del juego, Contabilidad incluida', async () => {
  const src = await readFile(new URL('../public/js/ui/weeks.js', import.meta.url), 'utf8');
  assert.match(src, /import\s*\{[^}]*\bgameView\b[^}]*\}\s*from\s*'\.\.\/store\.js'/);
  assert.match(src, /inGame\s*=\s*gameView\(uiMode\)/);
  assert.match(src, /classList\.toggle\('hidden',\s*inGame\)/);
  assert.doesNotMatch(src, /uiMode\s*===\s*'ship'/);
});

test('mercado: solo compra y venta de 1 en 1, sin +5 ni textos de tope diario, con aviso de presión', async () => {
  const src = await readFile(new URL('../public/js/ui/starport-view.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /data-act="b5"|buyLeft/);
  assert.doesNotMatch(src, /quedan .* hoy|agotado hoy/);
  assert.match(src, /sube al comprar y baja al vender/i);
  assert.match(src, /base hoy/);
});

test('la bitácora decide con gameView, no solo con la pestaña Nave', async () => {
  const src = await readFile(new URL('../public/js/features/log.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /uiMode\s*===?\s*'ship'/);
  assert.match(src, /inGame\(\)/);
  const mode = await readFile(new URL('../public/js/ui/mode.js', import.meta.url), 'utf8');
  assert.match(mode, /inGame = \(m=uiMode\) => gameView\(m\)/);
});
