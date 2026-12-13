// Starbase (docs/plan-starbase.md): el puerto del sistema como tercer modo, junto a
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

test('cambiando de casco Starbase sigue abierta', () => {
  const s = fresh({ wallet: { mc: 2000 } });
  s.cmd.xp = RANKS.find((r) => r[0] === 'Capitán de fragata')[1];
  assert.ok(startRefit('halcon'));
  assert.equal(portClosed(), null);
  assert.equal(portOpen(), true);
});

test('Starbase es un modo más: se recuerda al abrir y el ajuste de Commander también manda', () => {
  assert.equal(startMode('starbase', { startCommander: false }), 'starbase');
  assert.equal(startMode('starbase', { startCommander: true }), 'commander');
  assert.equal(resumeMode('starbase', { startCommander: true }, 120e3), 'commander');
});

test('HTML: el botón Starbase está en la cabecera y en la barra inferior', async () => {
  const src = await html();
  assert.ok(block(src, 'navToggle', '</div>').includes('id="btnStarbase"'));
  assert.ok(block(src, 'bottomNav', '</nav>').includes('data-mode="starbase"'));
});

test('HTML: astillero (con los cascos), mercado y tripulantes están en Starbase, no en Spaceship', async () => {
  const src = await html();
  const sb = block(src, 'starbase-view', '</main>'), ship = block(src, 'spaceship-view', '</main>');
  for (const id of ['modList', 'dockPane', 'marketList', 'marketRange', 'candList', 'crewBoardNote']) {
    assert.ok(sb.includes(`id="${id}"`), `${id} en Starbase`);
    assert.ok(!ship.includes(`id="${id}"`), `${id} fuera de Spaceship`);
  }
  // Una pestaña por sección: el Muelle ya no es una aparte, va dentro del Astillero.
  assert.deepEqual([...sb.matchAll(/data-sbtab="(\w+)"/g)].map((m) => m[1]), ['yard', 'market', 'crew']);
  assert.ok(!src.includes('data-tab="dock"'));
  assert.ok(!src.includes('id="homeTabs"'));
  // En Spaceship quedan el tablón y la tripulación a bordo.
  for (const id of ['signalBox', 'offerList', 'crewList']) assert.ok(ship.includes(`id="${id}"`), id);
});
