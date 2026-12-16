// Modo pruebas (core/dev.js, features/dev.js): cambiar los ¢ y llenar o vaciar el reactor.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { addReactorPts, clearReactor, DEV_MC_MAX, DEV_PTS_MAX, DEV_REF, finishJump, setCredits } from '../public/js/core/dev.js';
import { startJump } from '../public/js/core/travel.js';
import { HOME } from '../public/js/systems.js';
import { releaseAll, reactorPts } from '../public/js/core/reactor.js';
import { grantTask } from '../public/js/core/rewards.js';
import { markedOn } from '../public/js/core/marked.js';
import { normState } from '../public/js/store.js';
import { clock, seed, fresh, clone, restore } from './helpers.js';

const D = '2026-11-14';
beforeEach(() => { clock(`${D}T10:00:00`); seed(); });
afterEach(restore);
const lastLog = (s) => s.ship.log[s.ship.log.length - 1];

test('setCredits pone los ¢ y lo apunta en la bitácora', () => {
  const s = fresh({ wallet: { mc: 120 } });
  assert.equal(setCredits(5000), 5000);
  assert.equal(s.wallet.mc, 5000);
  assert.equal(lastLog(s).kind, 'settings');
  assert.match(lastLog(s).title, /^Modo pruebas: ¢ puestos en 5\.000$/);
  assert.equal(setCredits(0), 0);
  assert.equal(s.wallet.mc, 0);
});

test('setCredits no acepta negativos, decimales, texto ni más del tope', () => {
  const s = fresh({ wallet: { mc: 120 } });
  for (const bad of [-1, 2.5, 'abc', NaN, DEV_MC_MAX + 1, Infinity]) assert.equal(setCredits(bad), null, String(bad));
  assert.equal(s.wallet.mc, 120);
  assert.equal(s.ship.log.length, 0);
});

test('addReactorPts suma los puntos al reactor sin tocar los puntos de hoy', () => {
  const s = fresh({ reactor: true });
  const e = addReactorPts(12.5);
  assert.equal(e.ref, DEV_REF);
  assert.equal(e.key, D);
  assert.equal(reactorPts(), 12.5);
  addReactorPts('3');
  assert.equal(reactorPts(), 15.5);
  assert.equal(s.ship.reactor.length, 2);
  assert.equal(markedOn(D), 0);
  assert.match(lastLog(s).title, /^Modo pruebas: \+3 pts al reactor$/);
});

test('addReactorPts no acepta cero, negativos, texto ni más del tope', () => {
  const s = fresh({ reactor: true });
  for (const bad of [0, -2, 'abc', NaN, DEV_PTS_MAX + 1]) assert.equal(addReactorPts(bad), null, String(bad));
  assert.deepEqual(s.ship.reactor, []);
});

test('lo añadido sobrevive a guardar y cargar, y al liberarlo paga como una tarea de esos puntos', () => {
  const s = fresh({ reactor: true });
  addReactorPts(10);
  const back = normState(clone(s));
  assert.equal(back.ship.reactor.length, 1);
  assert.equal(back.ship.reactor[0].v, 10);
  const mc = s.wallet.mc, xp = s.cmd.xp;
  const r = releaseAll();
  assert.equal(r.n, 1);
  assert.equal(r.mc, 50);   // EF_MC (5) × 10 puntos, sin tripulación
  assert.equal(s.wallet.mc, mc + 50);
  assert.ok(s.cmd.xp > xp);
  assert.deepEqual(s.ship.reactor, []);
});

test('clearReactor vacía sin pagar y quita de hoy los puntos de lo que se marcó de verdad', () => {
  const s = fresh({ reactor: true });
  const x = { id: 'a', title: 'a', diff: 'hard', areas: ['Craft'] };
  s.tasks.push(x); x.done = true; grantTask(x);
  addReactorPts(7);
  const marked = markedOn(D), mc = s.wallet.mc;
  assert.ok(marked > 0);
  assert.equal(clearReactor(), 2);
  assert.deepEqual(s.ship.reactor, []);
  assert.equal(s.wallet.mc, mc);
  assert.equal(markedOn(D), 0);
  assert.equal(x.done, true);
  assert.match(lastLog(s).title, /reactor vaciado \(2 cosas, sin pagar\)/);
  assert.equal(clearReactor(), 0);
});

test('finishJump sin salto en curso no hace nada', () => {
  const s = fresh();
  assert.equal(finishJump(), null);
  assert.equal(s.ship.system, HOME);
  assert.equal(s.ship.log.length, 0);
});

test('finishJump hace llegar la nave ya, como al cumplirse el plazo', () => {
  const s = fresh({ modules: { comms: { lv: 1, cond: 100 } } });
  const j = startJump('zeta');
  assert.ok(j.endsAt > Date.now() + 2 * 864e5);
  const sys = finishJump();
  assert.equal(sys.id, 'zeta');
  assert.equal(s.ship.system, 'zeta');
  assert.equal(s.ship.contract, null);
  const titles = s.ship.log.map((e) => e.title);
  assert.ok(titles.includes('Modo pruebas: salto a Zeta Reticuli terminado al momento'), titles.join(' | '));
  assert.match(lastLog(s).title, /^Llegada /);
  assert.ok(s.ship.board.offers.length > 0);   // la primera transmisión llega al momento
});

test('el botón está escondido en la página y cada id que usa features/dev.js existe', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const src = await readFile(new URL('../public/js/features/dev.js', import.meta.url), 'utf8');
  assert.match(html, /<div id="devRow" class="hidden[ "]/);
  assert.match(html, /<div id="devModal" class="hidden[ "]/);
  const ids = [...new Set([...src.matchAll(/\$\('([A-Za-z]+)'\)/g)].map((m) => m[1]))];
  assert.ok(ids.length > 5);
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), id);
});
