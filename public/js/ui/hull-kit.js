/* El taller de dibujo de los cascos (docs/plan-cascos-rediseno.md): los materiales compartidos
 * y las piezas con volumen de los bocetos de docs/bocetos/rediseno/ (allí, `k.mjs`). Los cascos,
 * en ui/hull-art.js; la nave insignia tiene su propio taller, ui/flagship-kit.js.
 *
 * La proa mira hacia arriba y el eje de la nave es x=150. `sym` y `side` pasan de las medidas del
 * boceto (x desde el eje) a las del dibujo; el resto de piezas ya las recibe así.
 * Las planchas se recortan con cuentas y no con <clipPath>: así las piezas no llevan ids propios. */
export const A = '#4fd0e8', GL = '#9fe7f5', AMB = '#f59e0b';
const INK = '#040914', VOID = '#01040a', CX = 150;
const L = [-0.6, -0.8];   // de dónde viene la luz: de babor y de proa

/* ---------- los materiales ---------- */
const stops = (list) => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
const lin = (id, list, down = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${down ? 0 : 1}" y2="${down ? 1 : 0}">${stops(list)}</linearGradient>`;
const rad = (id, list, at = '') => `<radialGradient id="${id}"${at}>${stops(list)}</radialGradient>`;
// Van en los <defs> de todo SVG que dibuje un casco (ui/ship-art.js y ui/dock-art.js).
export const HULL_DEFS = [
  lin('hullG', [['0', '#1b2d49'], ['.45', '#132037'], ['1', '#0c1526']]),
  lin('podG', [['0', '#0a1220'], ['.35', '#22385a'], ['1', '#0a1220']], false),
  rad('exhG', [['0', '#cffafe'], ['.4', '#22d3ee', 0.6], ['1', '#22d3ee', 0]]),
  // los techos de los bloques, del más bajo al más alto
  lin('hkT0', [[0, '#1c3049'], [1, '#0c1728']]), lin('hkT1', [[0, '#2f4d6c'], [0.5, '#213a57'], [1, '#14233a']]),
  lin('hkT2', [[0, '#42668a'], [0.5, '#2d4c6b'], [1, '#1c3350']]), lin('hkT3', [[0, '#5d86a3'], [0.5, '#3f6582'], [1, '#294764']]),
  // tubos y toberas, el cilindro grande, el cristal, las luces y las esferas
  lin('hkCyl', [[0, '#2c4a66'], [0.28, '#8fbacd'], [0.55, '#33536f'], [1, '#0a1424']], false),
  lin('hkDrum', [[0, '#1b3048'], [0.1, '#2b4964'], [0.3, '#5d8aa3'], [0.42, '#3b6079'], [0.68, '#1f3850'], [1, '#081120']], false),
  lin('hkGlass', [[0, '#d9f9ff'], [0.35, '#5fc3da'], [1, '#125067']]),
  rad('hkLens', [[0, '#ffffff'], [0.45, '#8beaf8'], [1, '#1590ab']]),
  rad('hkBall', [[0, '#e2f8fd'], [0.35, '#7fb0c6'], [1, '#152c45']], ' cx=".34" cy=".26" r=".85"'),
  // lo que arde: el resplandor y la luz naranjas
  rad('hkHot', [[0, '#ffedd5'], [0.4, '#fb923c', 0.6], [1, '#ea580c', 0]]), rad('hkHotL', [[0, '#fffbeb'], [0.45, '#fdba74'], [1, '#c2410c']]),
].join('');
