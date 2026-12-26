// La pestaña Tripulación de Spaceship (docs/plan-tripulacion.md): qué vive en ella, sus
// subpestañas y los puntos de aviso.
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clock, fresh, restore } from './helpers.js';
import { FATIGUE_PTS } from '../public/js/config.js';
import { crewAlert } from '../public/js/core/forecast.js';
import { fatigueOf, markOvertime } from '../public/js/core/fatigue.js';
import { CREWTABKEY, crewDots, pickCrewTab, savedCrewTab } from '../public/js/ui/crew-tabs.js';

beforeEach(() => clock('2026-11-14T10:00:00'));
afterEach(restore);

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const view = (id) => { const a = html.indexOf(`<main id="${id}"`); assert.ok(a >= 0, id); return html.slice(a, html.indexOf('</main>', a)); };

test('HTML: la tripulación, la cocina y las cuentas están en Tripulación, no en Nave', () => {
  const crew = view('crew-view'), ship = view('spaceship-view');
  for (const id of ['galleyPanel', 'crewFatigue', 'crewWarn', 'crewList', 'booksBody']) {
    assert.ok(crew.includes(`id="${id}"`), `${id} en Tripulación`);
    assert.ok(!ship.includes(`id="${id}"`), `${id} fuera de Nave`);
  }
  assert.ok(crew.indexOf('id="galleyPanel"') < crew.indexOf('id="crewList"'), 'la cocina, arriba');
  assert.deepEqual([...html.matchAll(/data-stab="(\w+)"/g)].map((m) => m[1]), ['ship', 'crew', 'alliance', 'vr']);
});

test('Cuentas solo se abre con la Contabilidad encendida; lo guardado que no se conoce, A bordo', () => {
  assert.equal(pickCrewTab('books', true), 'books');
  assert.equal(pickCrewTab('books', false), 'aboard');
  assert.equal(pickCrewTab('aboard', true), 'aboard');
  assert.equal(savedCrewTab((k) => (k === CREWTABKEY ? 'books' : null)), 'books');
  assert.equal(savedCrewTab(() => 'basura'), 'aboard');
  assert.equal(savedCrewTab(() => { throw new Error('sin almacenamiento'); }), 'aboard');
});

const crewWith = (mc) => {
  const s = fresh({ wallet: { mc } });
  s.ship.crew = [{ id: 'a', name: 'Lina', role: 'pilot', lv: 2, xp: 100, wage: 90, until: '2026-11-16', cancel: false, idle: false }];
  return s;
};

test('aviso: rojo si un sueldo no llega, ámbar si está cansada y nada si todo va bien, sin mirar el ajuste', () => {
  for (const showLedger of [false, true]) {
    let s = crewWith(0); s.settings.showLedger = showLedger;
    assert.equal(crewAlert(), 'red');
    fatigueOf().pts = FATIGUE_PTS;
    assert.equal(crewAlert(), 'red', 'el rojo manda');
    s = crewWith(900); s.settings.showLedger = showLedger;
    assert.equal(crewAlert(), null);
    fatigueOf().pts = FATIGUE_PTS;
    assert.equal(crewAlert(), 'amber');
    markOvertime();
    assert.equal(crewAlert(), null, 'horas extra pagadas');
  }
  fresh(); fatigueOf().pts = FATIGUE_PTS;
  assert.equal(crewAlert(), null, 'sin nadie a bordo no hay a quien pagar');
});

test('puntos: el ámbar no sale en el botón Spaceship, y ninguno donde ya se está viendo', () => {
  assert.deepEqual(crewDots('red', false, false), { tab: 'red', btn: 'red' });
  assert.deepEqual(crewDots('amber', false, false), { tab: 'amber', btn: null });
  assert.deepEqual(crewDots('red', false, true), { tab: 'red', btn: null });
  assert.deepEqual(crewDots('red', true, true), { tab: null, btn: null });
  assert.deepEqual(crewDots(null, false, false), { tab: null, btn: null });
});

test('HTML: los puntos de las pestañas van detrás del texto, no encima; VR, corto solo en el móvil', () => {
  const nav = html.slice(html.indexOf('<nav id="shipTabs"'), html.indexOf('</nav>', html.indexOf('<nav id="shipTabs"')));
  for (const dot of ['data-crewdot', 'data-allydot']) {
    const cls = nav.match(new RegExp(`${dot} class="([^"]*)"`))[1].split(' ');
    assert.ok(cls.includes('inline-block') && !cls.includes('absolute'), dot);
  }
  assert.match(nav, /<span class="sm:hidden">VR<\/span><span class="hidden sm:inline">VR Training<\/span>/);
});
