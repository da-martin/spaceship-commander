// Vista de misión (ui/ship-view.js): la opción A. Lo importante en la línea principal;
// recompensa, sobrecarga, rasgos, amenaza y reglas dentro de «Detalles de la misión».
// «Sin plazo» ya no se anuncia: las misiones del tablón no tienen fecha.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../public/${path}`, import.meta.url), 'utf8');
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const missionFn = (view) => view.slice(view.indexOf('export function renderMission'), view.indexOf('// Capítulo en grupo'));

test('ninguna etiqueta de la interfaz anuncia «sin plazo»', async () => {
  for (const path of ['js/ui/ship-view.js', 'js/ui/actions.js', 'js/ui/alliance-view.js', 'index.html']) {
    assert.doesNotMatch(stripComments(await read(path)), /sin plazo/i, path);
  }
});

test('la recompensa vive dentro de «Detalles de la misión»', async () => {
  const fn = missionFn(await read('js/ui/ship-view.js'));
  const det = fn.indexOf('<details');
  assert.ok(det > 0, 'falta «Detalles de la misión»');
  assert.doesNotMatch(fn.slice(0, det), /rewardDetail\(/, 'la recompensa no sale en la línea principal');
  const body = fn.slice(det, fn.indexOf('</details>'));
  assert.match(body, /Detalles de la misión/, 'el resumen pliega los detalles');
  assert.match(body, /Recompensa/, 'la recompensa es un apartado de los detalles');
  assert.match(body, /rewardDetail\(c\)/);
});

test('la línea principal lleva avance, tramo, próximo impacto y rasgos; lo pesado se pliega', async () => {
  const fn = missionFn(await read('js/ui/ship-view.js'));
  const det = fn.indexOf('<details');
  const main = fn.slice(0, det), body = fn.slice(det, fn.indexOf('</details>'));
  for (const part of ['progressRow(c)', 'routeNow(c)', 'nextImpactRow(c)', 'missionTags(c)']) assert.ok(main.includes(part), part);
  for (const part of ['overloadBox(', 'threatBox(c)', 'missionTraits(c)']) {
    assert.ok(!main.includes(part), `${part} no sale antes de los detalles`);
    assert.ok(body.includes(part), `${part} vive en los detalles`);
  }
  assert.match(body, /Reglas/);
  assert.match(body, /Fuera de puerto/);
  assert.ok(main.includes('routePick(c)'), 'las cartas del punto de ruta siguen a la vista');
});

test('«Tripulación en misión» siempre va en la línea principal y el resto se pliega', async () => {
  const view = await read('js/ui/ship-view.js');
  const fn = missionFn(view);
  const det = fn.indexOf('<details');
  const main = fn.slice(0, det), body = fn.slice(det, fn.indexOf('</details>'));
  assert.match(main, /Tripulación en misión/);
  assert.match(main, /abilityCards\(c\)/);
  assert.doesNotMatch(body, /Tripulación en misión|abilityCards\(c\)/, 'no se duplica en «Detalles de la misión»');
  const cards = view.slice(view.indexOf('function abilityCards'), view.indexOf('export const shortLeft'));
  assert.ok(cards.includes("a.state==='ready'"));
  assert.match(cards, /Resto de la tripulación · \$\{rest\.length\}/);
  assert.match(cards, /data-crew-more/);
  assert.match(fn, /data-crew-more/);
  assert.match(fn, /crewFoldOpen/);
  assert.doesNotMatch(view, /ABILITY_XP|Cada uso da/);
});

test('el próximo impacto sigue a la vista con el escudo armado e incluye el daño estimado', async () => {
  const view = await read('js/ui/ship-view.js');
  const fn = view.slice(view.indexOf('function nextImpactRow'), view.indexOf('// La amenaza'));
  const txt = fn.slice(fn.indexOf('const txt='), fn.indexOf('const btn='));
  assert.match(txt, /Próximo impacto:/);
  assert.match(txt, /−\$\{dmg\} % \$\{strikeTo\(c\)\}/, 'la línea principal estima el daño');
  assert.match(txt, /Sin impactos pendientes/);
  assert.doesNotMatch(txt, /sh\.armed/, 'el estado del escudo no sustituye el texto del impacto');
  assert.match(fn, /Escudo activo/);
  const dmg = view.slice(view.indexOf('const strikeDmg'), view.indexOf('function nextImpactRow'));
  assert.match(dmg, /hitOf\(c\)/);
  assert.match(view, /function threatBox[\s\S]*dmg=strikeDmg\(c\)/);
});
