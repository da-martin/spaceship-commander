// Cambiar el nombre de un tripulante.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CREW_NAME_MAX, crewName } from '../public/js/config.js';
import { renameCrew } from '../public/js/core/crew.js';
import { syncCrew } from '../public/js/rpg/roster.js';
import { normShip } from '../public/js/store.js';
import { clock, seed, fresh, restore } from './helpers.js';

beforeEach(() => { clock('2026-11-14T10:00:00'); seed(); });
afterEach(restore);

const member = (over = {}) => ({ id: 'a1', name: 'Lina Okafor', role: 'pilot', lv: 1, xp: 0, wage: 45, until: '2026-11-20', cancel: false, idle: false, owed: false, ...over });

test('el nombre se limpia: sin espacios de más y con un máximo', () => {
  assert.equal(crewName('  Rocío   de  la  Vega '), 'Rocío de la Vega');
  assert.equal(crewName('x'.repeat(60)).length, CREW_NAME_MAX);
  assert.equal(crewName('   '), '');
  assert.equal(crewName(null), '');
});

test('cambiar el nombre: solo con un nombre y a quien está a bordo', () => {
  const s = fresh();
  s.ship.crew = [member()];
  const r = renameCrew('a1', '  Capitana   Ruiz ');
  assert.deepEqual([r.old, r.m.name, s.ship.crew[0].name], ['Lina Okafor', 'Capitana Ruiz', 'Capitana Ruiz']);
  assert.equal(renameCrew('a1', '   '), null);
  assert.equal(s.ship.crew[0].name, 'Capitana Ruiz');
  assert.equal(renameCrew('nadie', 'Otro'), null);
});

test('el resto de la ficha no cambia', () => {
  const s = fresh();
  s.ship.crew = [member({ lv: 2, xp: 150, owed: true })];
  const before = { ...s.ship.crew[0] };
  renameCrew('a1', 'Nuevo');
  assert.deepEqual({ ...s.ship.crew[0], name: before.name }, before);
});

test('el holoperfil de VR Training toma el nombre nuevo', () => {
  const s = fresh();
  s.ship.crew = [member()];
  syncCrew(s.rpg, s.ship.crew);
  renameCrew('a1', 'Capitana Ruiz');
  assert.equal(syncCrew(s.rpg, s.ship.crew), true);
  assert.equal(s.rpg.roster.find((x) => x.id === 'c-a1').name, 'Capitana Ruiz');
});

test('al cargar, los nombres se limpian; uno vacío pasa a «Tripulante»', () => {
  fresh();
  const sh = normShip({ crew: [member({ name: '  Ana    Ruiz ' }), member({ id: 'b', name: '   ' }), member({ id: 'c', name: 'y'.repeat(80) })] });
  assert.deepEqual(sh.crew.map((m) => m.name), ['Ana Ruiz', 'Tripulante', 'y'.repeat(CREW_NAME_MAX)]);
});
