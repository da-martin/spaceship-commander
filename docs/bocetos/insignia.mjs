/* Bocetos sin usar: tres cascos posibles para la nave insignia (docs/plan-nave-insignia.md).
 * Genera docs/bocetos/insignia-cuna.svg, insignia-lanza.svg e insignia-portanaves.svg:
 *   node docs/bocetos/insignia.mjs
 * Vista desde arriba, con la proa a la derecha y cuatro naves de la alianza escoltándola
 * (las miniaturas de HULL_THUMB, ui/hull-art.js) y con el detalle industrial de ui/hull-art.js. Las PNG son capturas de esos SVG, y
 * insignia-ventana.png, una maqueta de la ventana con scroll en un móvil. No está en el juego. */
import { writeFileSync } from 'node:fs';
import { HULL_THUMB } from '../../public/js/ui/hull-art.js';

const OUT = new URL('.', import.meta.url).pathname;
const A = '#4fd0e8', GL = '#9fe7f5', AMB = '#f59e0b';
const MOD = 'fill="#16273f" stroke="#3f7f96" stroke-width="1.6"';
const LINE = 'fill="none" stroke="#2a4c68" stroke-width="1.4"';
const W = 1600, H = 520, DY = 40;          // la nave se dibuja centrada en y=220 y se baja DY
const C = { F: '#16243b', S: A, L: '#2a4c68', G: GL };

const pts = (a) => a.map(([x, y]) => `${x},${y}`).join(' ');
const mirror = (a) => a.map(([x, y]) => [x, 440 - y]).reverse();
const label = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13" letter-spacing="2.5" fill="#67e8f9" stroke="#060b14" stroke-width="4" paint-order="stroke">${t}</text>`;
const lights = (list) => `<g fill="${GL}" fill-opacity=".6">${list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>`;
const windows = (x0, x1, y, step = 9) => { let s = ''; for (let x = x0; x <= x1; x += step) s += `<rect x="${x}" y="${y}" width="5" height="2.4"/>`; return `<g fill="${GL}" fill-opacity=".45">${s}</g>`; };
const warn = (x, y, w) => `<g fill="${AMB}" fill-opacity=".6">${Array.from({ length: Math.floor(w / 9) }, (_, i) => `<rect x="${x + i * 9}" y="${y}" width="5" height="4" rx=".7"/>`).join('')}</g>`;
// Una nave de jugador (miniatura del juego), mirando a la derecha, centrada en x,y.
const ship = (id, x, y, s = 0.28, glow = true) => {
  let art = HULL_THUMB[id].replace(/"([FSLG])"/g, (_, k) => `"${C[k]}"`);
  // Algunas miniaturas cierran un <g> que no abren (en HTML no importa; en un .svg sí).
  const extra = (art.match(/<\/g>/g) || []).length - (art.match(/<g[ >]/g) || []).length;
  if (extra > 0) art = '<g>'.repeat(extra) + art;
  return `${glow ? `<ellipse cx="${x - 150 * s - 10}" cy="${y}" rx="16" ry="5" fill="url(#exhG)"/>` : ''}<g transform="translate(${x} ${y}) rotate(90) scale(${s}) translate(-150 -150)">${art}</g>`;
};
const engines = (x, ys, h = 34, w = 30) => ys.map((y) => `<ellipse cx="${x - 26}" cy="${y}" rx="44" ry="${h / 2.2}" fill="url(#exhG)"/><rect x="${x}" y="${y - h / 2}" width="${w}" height="${h}" rx="4" ${MOD}/><rect x="${x + 4}" y="${y - h / 2 + 5}" width="4" height="${h - 10}" fill="${A}" fill-opacity=".5"/>`).join('');
// Sala de navegación: una antena de sensores vista desde arriba, centrada en x,y, de radio rr.
const dish = (x, y, rr) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#0e2233" stroke="${A}" stroke-width="1.8"/>
  <circle cx="${x}" cy="${y}" r="${rr * 0.68}" fill="none" stroke="#3f7f96" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${rr * 0.36}" fill="none" stroke="#3f7f96" stroke-width="1"/>
  <path d="M${x - rr * 0.7} ${y} L${x + rr * 0.7} ${y} M${x} ${y - rr * 0.7} L${x} ${y + rr * 0.7}" stroke="#2a4c68" stroke-width="1"/>
  <circle cx="${x}" cy="${y}" r="${Math.max(3, rr * 0.12)}" fill="${GL}" fill-opacity=".7"/>`;
// Detalle industrial, como en ui/hull-art.js: placas de tonos distintos, remaches, parches
// soldados, rejillas, conductos por fuera, hollín, rayones y la matrícula pintada.
const TONES = ['#1a304f', '#162a45', '#152740', '#1d3352'];
const box = (x, y, w, h) => `M${x} ${y} h${w} v${h} h${-w} Z`;
const panel = (d, i) => `<path d="${d}" fill="${TONES[i % 4]}" fill-opacity=".65" stroke="#2a4c68" stroke-width="1"/>`;
const rivet = (x, y, rr = 1.6) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr}" fill="#5c93ad" fill-opacity=".85"/>`;
const rivetLine = (x0, y0, x1, y1, n, rr) => Array.from({ length: n }, (_, i) => rivet(x0 + (x1 - x0) * i / Math.max(1, n - 1), y0 + (y1 - y0) * i / Math.max(1, n - 1), rr)).join('');
const patch = (x, y, w, h) => `<path d="M${x} ${y + 2} L${x + w - 3} ${y} L${x + w} ${y + h - 2} L${x + 2} ${y + h} Z" fill="#1b2c47" stroke="#3f7f96" stroke-width="1.2" stroke-linejoin="round"/>${rivet(x + 4, y + 4, 1.2)}${rivet(x + w - 5, y + 3.5, 1.2)}${rivet(x + w - 4, y + h - 4, 1.2)}${rivet(x + 5, y + h - 4, 1.2)}`;
const vents = (x, y, w, h, n) => `<g fill="#0a1220" stroke="#2a4c68" stroke-width=".7">${Array.from({ length: n }, (_, i) => `<rect x="${(x + i * (w / n)).toFixed(1)}" y="${y}" width="${Math.max(1.5, w / n - 2)}" height="${h}" rx="1"/>`).join('')}</g>`;
const pipe = (d, clamps = []) => `<path d="${d}" fill="none" stroke="#0a1220" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#24405e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#5c93ad" stroke-opacity=".45" stroke-width="1"/>${clamps.map(([x, y]) => `<rect x="${x - 2.5}" y="${y - 5.5}" width="5" height="11" rx="1" fill="#16273f" stroke="#3f7f96" stroke-width="1"/>`).join('')}`;
const soot = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#sootG)"/>`;
const scratches = (list) => `<path d="${list.map(([x, y, dx, dy]) => `M${x} ${y} l${dx} ${dy}`).join(' ')}" stroke="#5c93ad" stroke-opacity=".3" stroke-width=".8" fill="none"/>`;
const stencil = (x, y, t, size = 14, op = 0.55) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="${size}" letter-spacing="3" fill="#3f7f96" fill-opacity="${op}">${t}</text>`;
const stars = () => { let s = '', r = 7; for (let i = 0; i < 90; i++) { r = (r * 9301 + 49297) % 233280; const x = (r / 233280) * W; r = (r * 9301 + 49297) % 233280; const y = (r / 233280) * H; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i % 7 ? 0.8 : 1.4}" fill="#cbd5e1" fill-opacity="${i % 3 ? 0.35 : 0.7}"/>`; } return s; };
const defs = `<defs>
  <linearGradient id="hullG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2d49"/><stop offset=".45" stop-color="#132037"/><stop offset="1" stop-color="#0c1526"/></linearGradient>
  <linearGradient id="deckG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f1a2c"/><stop offset=".6" stop-color="#16243b"/><stop offset="1" stop-color="#1b2d49"/></linearGradient>
  <radialGradient id="sootG"><stop offset="0" stop-color="#02050a" stop-opacity=".75"/><stop offset=".6" stop-color="#02050a" stop-opacity=".35"/><stop offset="1" stop-color="#02050a" stop-opacity="0"/></radialGradient>
  <radialGradient id="exhG"><stop offset="0" stop-color="#cffafe"/><stop offset=".4" stop-color="#22d3ee" stop-opacity=".6"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
</defs>`;
// Escolta: naves de la alianza en formación a los lados (en el sistema o en un salto).
const tag = (x, y, t) => `<text x="${x + 52}" y="${y + 5}" font-family="ui-monospace,Menlo,monospace" font-size="12" letter-spacing="2" fill="#94a3b8">${t}</text>`;
const escort = `${ship('halcon', 560, 58)}${ship('sombra', 980, 58)}${ship('faro', 760, 470)}${ship('arca', 1180, 470)}
  ${tag(560, 58, 'ANA')}${tag(980, 58, 'LUIS')}${tag(760, 470, 'SIERRA')}${tag(1180, 470, 'MARA')}`;
const svg = (title, body, aria) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${aria}">
${defs}<rect width="${W}" height="${H}" fill="#060b14"/>${stars()}
<text x="24" y="34" font-family="ui-monospace,Menlo,monospace" font-size="15" letter-spacing="2" fill="#94a3b8">${title}</text>
${escort}
<g transform="translate(0 ${DY})">${body}</g>
</svg>`;

/* ---------- A · Cuña ---------- */
function cuna() {
  const top = [[190, 64], [330, 64], [330, 74], [600, 96], [600, 106], [860, 130], [860, 140], [1080, 160], [1080, 170], [1300, 192], [1300, 200]];
  const out = [[160, 86], ...top, [1490, 220], ...mirror(top), [160, 354]];
  const ridge = [[330, 182], [1000, 200], [1400, 220], [1000, 240], [330, 258]];
  const tiers = [330, 600, 860, 1080, 1300].map((x) => { const e = top.find((p) => p[0] === x)[1]; const r = 182 + (x - 330) * 18 / 670; return `M${x} ${e + 10} L${x} ${Math.min(r, 214)} M${x} ${440 - e - 10} L${x} ${Math.max(440 - r, 226)}`; }).join(' ');
  return `${engines(120, [130, 186, 254, 310])}
  <polygon points="${pts(out)}" fill="url(#hullG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>
  <clipPath id="clipA"><polygon points="${pts(out)}"/></clipPath>
  <g clip-path="url(#clipA)">
    ${panel(box(338, 60, 256, 116), 0)}${panel(box(606, 92, 248, 94), 1)}${panel(box(866, 128, 208, 66), 2)}${panel(box(1086, 160, 208, 44), 3)}
    ${panel(box(338, 264, 256, 116), 2)}${panel(box(606, 254, 248, 94), 3)}${panel(box(866, 246, 208, 66), 0)}${panel(box(1086, 236, 208, 44), 1)}
    ${panel('M170 96 L326 70 L326 370 L170 344 Z', 3)}
    ${soot(170, 220, 90, 190)}${soot(1490, 220, 40, 20)}
    ${scratches([[640, 120, 26, 3], [655, 128, 14, 2], [1120, 250, 22, -2], [420, 330, 30, 4], [980, 300, 18, 2], [260, 120, 14, 6]])}
  </g>
  ${rivetLine(342, 84, 590, 104, 12)}${rivetLine(610, 114, 852, 138, 11)}${rivetLine(870, 150, 1072, 168, 9)}${rivetLine(1090, 178, 1292, 198, 9)}
  ${rivetLine(342, 356, 590, 336, 12)}${rivetLine(610, 326, 852, 302, 11)}${rivetLine(870, 290, 1072, 272, 9)}${rivetLine(1090, 262, 1292, 242, 9)}
  ${rivetLine(336, 84, 336, 172, 6)}${rivetLine(606, 112, 606, 184, 5)}${rivetLine(866, 146, 866, 190, 3)}${rivetLine(336, 268, 336, 356, 6)}${rivetLine(606, 256, 606, 328, 5)}${rivetLine(866, 250, 866, 294, 3)}
  ${patch(432, 108, 34, 20)}${patch(1132, 180, 26, 13)}${patch(780, 284, 30, 18)}${patch(980, 244, 22, 14)}
  ${vents(186, 120, 44, 26, 7)}${vents(186, 294, 44, 26, 7)}${vents(612, 316, 54, 14, 7)}${vents(1100, 252, 40, 10, 6)}
  ${pipe('M380 140 L650 152', [[430, 142], [530, 147], [620, 151]])}${pipe('M760 300 L852 292', [[800, 297]])}
  ${warn(172, 100, 60)}${warn(172, 336, 60)}
  <path d="${tiers} M200 120 L1440 216 M200 320 L1440 224" ${LINE}/>
  <polygon points="${pts(ridge)}" fill="#1b2c47" stroke="#3f7f96" stroke-width="1.6"/>
  <path d="M360 220 L1360 220" stroke="#2a4c68" stroke-width="1.2" stroke-dasharray="10 8"/>
  ${stencil(1160, 216, 'NI-01', 13)}${rivetLine(400, 186, 990, 202, 20, 1.2)}${rivetLine(400, 254, 990, 238, 20, 1.2)}
  <!-- hangar: una bahía en cada costado -->
  <rect x="880" y="128" width="170" height="46" fill="#070d18" stroke="${A}" stroke-width="1.6"/>${warn(886, 168, 160)}
  <path d="M900 128 L900 146 L920 146 M1030 128 L1030 146 L1010 146" stroke="#3f7f96" stroke-width="2" fill="none"/>
  ${ship('mula', 965, 150, 0.2, false)}
  <rect x="880" y="266" width="170" height="46" fill="#070d18" stroke="${A}" stroke-width="1.6"/>${warn(886, 268, 160)}
  ${label(965, 120, 'HANGAR')}
  <!-- academia: dos cúpulas -->
  <circle cx="700" cy="160" r="20" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="700" cy="160" r="11" fill="${GL}" fill-opacity=".18"/>
  <circle cx="700" cy="280" r="20" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="700" cy="280" r="11" fill="${GL}" fill-opacity=".18"/>
  ${label(700, 132, 'ACADEMIA')}
  <!-- navegación: antenas de sensores -->
  <path d="M470 296 L520 296" stroke="#3f7f96" stroke-width="3"/>${dish(470, 296, 24)}${dish(530, 296, 16)}
  ${label(495, 344, 'NAVEGACIÓN')}
  <!-- puente: torre en T a popa -->
  <rect x="250" y="176" width="120" height="88" rx="6" ${MOD}/><rect x="300" y="140" width="40" height="160" rx="6" fill="#1b2c47" stroke="${A}" stroke-width="1.8"/>
  <rect x="306" y="150" width="28" height="12" rx="3" fill="${GL}" fill-opacity=".35"/><rect x="306" y="278" width="28" height="12" rx="3" fill="${GL}" fill-opacity=".35"/>
  <circle cx="320" cy="220" r="9" fill="#0e3a4a" stroke="${A}" stroke-width="1.4"/>
  ${label(320, 130, 'PUENTE')}
  ${windows(620, 840, 116)}${windows(620, 840, 322)}${windows(1100, 1280, 184)}${windows(1100, 1280, 254)}
  ${lights([[1470, 220], [1300, 196], [1300, 244], [860, 135], [860, 305], [600, 101], [600, 339]])}`;
}

/* ---------- B · Lanza ---------- */
function lanza() {
  return `${engines(110, [168, 220, 272], 40, 34)}
  <rect x="150" y="150" width="90" height="140" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2.4"/>
  ${panel(box(158, 158, 74, 56), 1)}${panel(box(158, 226, 74, 56), 2)}${soot(160, 220, 50, 80)}
  ${vents(190, 168, 34, 20, 5)}${vents(166, 252, 34, 20, 5)}${patch(196, 238, 26, 18)}
  ${rivetLine(160, 156, 230, 156, 7)}${rivetLine(160, 284, 230, 284, 7)}${rivetLine(156, 166, 156, 274, 8)}
  <!-- radiadores -->
  <g ${MOD}><path d="M270 204 L300 96 L340 96 L320 204 Z"/><path d="M270 236 L300 344 L340 344 L320 236 Z"/></g>
  <path d="M290 150 L330 150 M282 180 L325 180 M290 290 L330 290 M282 260 L325 260" ${LINE}/>
  <!-- espina -->
  <rect x="230" y="204" width="1100" height="32" rx="4" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>
  <path d="M${Array.from({ length: 21 }, (_, i) => 260 + i * 52).join(' 204 L').replace(/^/, '')} 204" stroke="none"/>
  <path d="${Array.from({ length: 21 }, (_, i) => `M${260 + i * 52} 206 L${260 + i * 52} 234`).join(' ')}" ${LINE}/>
  ${rivetLine(244, 209, 1322, 209, 42, 1.2)}${rivetLine(244, 231, 1322, 231, 42, 1.2)}
  ${pipe('M244 194 L428 194', [[300, 194], [380, 194]])}${pipe('M532 194 L612 194', [[580, 194]])}${pipe('M768 194 L818 194', [[792, 194]])}${pipe('M1082 194 L1168 194', [[1124, 194]])}${pipe('M532 246 L612 246', [[572, 246]])}
  ${patch(560, 206, 34, 26)}${patch(1096, 207, 40, 24)}
  ${scratches([[300, 222, 30, 2], [880, 222, 20, -1], [1140, 214, 16, 3]])}
  <!-- navegación: módulo con dos antenas grandes -->
  <path d="M480 190 L480 150 M480 250 L480 290" stroke="#3f7f96" stroke-width="4"/>
  <rect x="430" y="186" width="100" height="68" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2"/>${windows(442, 516, 216)}
  ${rivetLine(438, 194, 522, 194, 7, 1.3)}${rivetLine(438, 246, 522, 246, 7, 1.3)}${vents(450, 226, 40, 12, 6)}
  ${dish(480, 138, 44)}${dish(480, 302, 44)}
  ${label(480, 80, 'NAVEGACIÓN')}
  <!-- academia: anillo habitado -->
  <circle cx="690" cy="220" r="74" fill="none" stroke="${A}" stroke-width="16" stroke-opacity=".18"/>
  <circle cx="690" cy="220" r="74" fill="none" stroke="${A}" stroke-width="2"/><circle cx="690" cy="220" r="58" fill="none" stroke="#3f7f96" stroke-width="1.6"/>
  <path d="M690 162 L690 278 M632 220 L748 220" stroke="#3f7f96" stroke-width="3"/>
  <circle cx="690" cy="220" r="22" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="690" cy="220" r="12" fill="${GL}" fill-opacity=".2"/>
  ${label(690, 132, 'ACADEMIA')}
  <!-- hangar: el bloque grande, abierto arriba y abajo -->
  <rect x="820" y="112" width="260" height="216" rx="8" fill="url(#hullG)" stroke="${A}" stroke-width="2.4"/>
  ${panel(box(830, 198, 120, 44), 2)}${panel(box(950, 198, 120, 44), 0)}
  ${vents(840, 206, 70, 28, 9)}${stencil(1010, 226, 'NI-01', 14, 0.6)}
  ${rivetLine(828, 120, 828, 320, 14)}${rivetLine(1072, 120, 1072, 320, 14)}${patch(1036, 204, 28, 16)}
  ${scratches([[920, 236, 18, 2], [1050, 230, 12, -3]])}
  <rect x="840" y="124" width="220" height="70" fill="#070d18" stroke="${A}" stroke-width="1.4"/>${warn(846, 188, 210)}
  <rect x="840" y="246" width="220" height="70" fill="#070d18" stroke="${A}" stroke-width="1.4"/>${warn(846, 248, 210)}
  <path d="M870 124 L870 150 L896 150 M1030 124 L1030 150 L1004 150" stroke="#3f7f96" stroke-width="2.2" fill="none"/>
  ${ship('mula', 950, 160, 0.22, false)}
  ${label(950, 102, 'HANGAR')}
  <!-- puente y proa -->
  <rect x="1170" y="176" width="120" height="88" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>
  <path d="M1250 188 L1282 196 L1282 244 L1250 252 Z" fill="${GL}" fill-opacity=".3" stroke="${GL}" stroke-width="1.2"/>
  ${windows(1182, 1236, 196)}${windows(1182, 1236, 242)}
  ${rivetLine(1178, 184, 1246, 184, 6, 1.3)}${rivetLine(1178, 256, 1246, 256, 6, 1.3)}${vents(1190, 212, 40, 16, 6)}
  ${label(1230, 160, 'PUENTE')}
  <polygon points="1330,220 1380,160 1510,220 1380,280" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
  ${panel('M1384 168 L1498 218 L1402 218 Z', 3)}${panel('M1384 272 L1498 222 L1402 222 Z', 1)}
  ${rivetLine(1386, 176, 1480, 214, 7, 1.3)}${rivetLine(1386, 264, 1480, 226, 7, 1.3)}${soot(1505, 220, 20, 10)}
  <path d="M1380 160 L1400 220 L1380 280 M1400 220 L1500 220" ${LINE}/>
  ${lights([[1500, 220], [1380, 166], [1380, 274], [340, 100], [340, 340], [1080, 116], [1080, 324]])}`;
}

/* ---------- C · Portanaves ---------- */
// Sin costados rectos: proa larga y afilada, dos alas de hangar que sobresalen (con las
// bahías abiertas hacia fuera), una cintura más estrecha y dos góndolas de motor a popa.
// Cubierta en ángulo, como los portaaviones, e isla de mando a un costado.
function portanaves() {
  const top = [
    [1500, 220], [1430, 204], [1330, 178], [1250, 162],          // proa
    [1230, 146], [1170, 112], [1110, 96], [960, 96], [930, 118],  // ala de proa
    [890, 130], [850, 130],                                       // entrante
    [830, 112], [780, 96], [620, 96], [590, 118], [560, 140],     // ala de popa
    [440, 146], [400, 136],                                       // cintura
    [370, 112], [220, 104], [190, 118], [180, 150], [160, 170],   // góndola de motor
  ];
  const out = [...top, ...mirror(top).map(([x, y]) => [x, y])].filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  const bay = (x0, x1, top) => {
    const y = top ? 96 : 296, h = 48, yo = top ? y : y + h;     // yo: el borde abierto, hacia fuera
    const yi = top ? y + h : y;                                  // el fondo de la bahía
    return `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="#070d18" stroke="${A}" stroke-width="1.6"/>
    ${warn(x0 + 6, top ? yi - 6 : yi + 2, x1 - x0 - 12)}
    <path d="M${x0 + 14} ${yo} L${x0 + 14} ${top ? yo + 16 : yo - 16} L${x0 + 30} ${top ? yo + 16 : yo - 16} M${x1 - 14} ${yo} L${x1 - 14} ${top ? yo + 16 : yo - 16} L${x1 - 30} ${top ? yo + 16 : yo - 16}" stroke="#3f7f96" stroke-width="2" fill="none"/>`;
  };
  return `${engines(110, [123, 176, 264, 317], 30, 30)}
  <polygon points="${pts(out)}" fill="url(#deckG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>
  <clipPath id="clipC"><polygon points="${pts(out)}"/></clipPath>
  <g clip-path="url(#clipC)">
    ${panel(box(166, 130, 200, 180), 2)}${panel(box(570, 150, 210, 56), 1)}${panel(box(800, 234, 180, 54), 3)}${panel(box(1000, 150, 240, 46), 0)}
    ${panel(box(410, 234, 190, 54), 0)}${panel(box(990, 244, 220, 44), 2)}${panel('M1256 170 L1440 206 L1256 206 Z', 3)}${panel('M1256 270 L1440 234 L1256 234 Z', 1)}
    ${soot(168, 220, 80, 170)}${soot(1495, 220, 36, 16)}
    ${scratches([[600, 170, 30, 2], [880, 260, 24, -2], [1060, 170, 18, 3], [460, 262, 26, 1], [220, 180, 14, 8]])}
    ${stencil(1130, 280, '01', 44, 0.22)}
  </g>
  ${rivetLine(410, 153, 1240, 170, 34, 1.3)}${rivetLine(410, 287, 1240, 270, 34, 1.3)}
  ${rivetLine(566, 146, 566, 294, 10)}${rivetLine(1254, 168, 1254, 272, 7)}${rivetLine(404, 142, 404, 298, 10)}
  ${patch(300, 160, 32, 20)}${patch(880, 250, 30, 18)}${patch(1180, 252, 24, 14)}${patch(600, 160, 26, 16)}
  ${vents(440, 254, 52, 24, 7)}${vents(1200, 154, 40, 14, 6)}${vents(200, 200, 40, 40, 6)}
  ${pipe('M380 286 L610 286', [[420, 286], [520, 286], [590, 286]])}${pipe('M760 202 L1250 202', [[800, 202], [960, 202], [1120, 202], [1230, 202]])}
  ${warn(172, 136, 40)}${warn(172, 300, 40)}
  <!-- placas: diagonales en las alas, juntas a lo largo -->
  <path d="M1110 96 L1050 150 M960 96 L940 150 M780 96 L740 150 M620 96 L640 150 M1110 344 L1050 290 M960 344 L940 290 M780 344 L740 290 M620 344 L640 290
    M400 150 L1250 168 M400 290 L1250 272 M1250 162 L1250 278 M560 140 L560 300 M400 136 L400 304" ${LINE}/>
  <!-- espina central, un poco elevada -->
  <polygon points="300,206 1300,212 1400,220 1300,228 300,234" fill="#1b2c47" stroke="#3f7f96" stroke-width="1.4"/>
  <!-- cubierta en ángulo: pista de aterrizaje y dos carriles de lanzamiento a proa -->
  <path d="M430 262 L1180 186" stroke="${GL}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="20 12"/>
  <path d="M430 262 L1180 186" stroke="${GL}" stroke-opacity=".08" stroke-width="26"/>
  <path d="M1180 196 L1420 214 M1180 244 L1420 226" stroke="${AMB}" stroke-opacity=".55" stroke-width="2" stroke-dasharray="6 6"/>
  <g fill="none" stroke="${AMB}" stroke-opacity=".7" stroke-width="3">${[1300, 1330, 1360].map((x) => `<path d="M${x} 206 L${x + 14} 220 L${x} 234"/>`).join('')}</g>
  <!-- hangar: bahías abiertas hacia fuera en las dos alas -->
  ${bay(976, 1100, true)}${bay(636, 766, true)}${bay(976, 1100, false)}${bay(636, 766, false)}
  ${ship('mula', 1038, 116, 0.19, false)}
  ${label(870, 76, 'HANGAR')}
  <!-- puente: la isla, en el costado de babor, sobre la cintura -->
  <polygon points="410,150 560,150 580,170 560,190 410,190 396,170" fill="#1b2c47" stroke="${A}" stroke-width="2"/>
  <rect x="516" y="158" width="44" height="24" rx="4" fill="${GL}" fill-opacity=".3" stroke="${GL}" stroke-width="1.2"/>
  <path d="M450 150 L450 124 M436 130 L464 130" stroke="${A}" stroke-width="2"/>${windows(420, 500, 168)}
  ${label(488, 112, 'PUENTE')}
  <!-- academia: cúpulas en el ala de popa, a estribor -->
  <circle cx="660" cy="262" r="20" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="660" cy="262" r="11" fill="${GL}" fill-opacity=".18"/>
  <circle cx="712" cy="268" r="14" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="712" cy="268" r="7" fill="${GL}" fill-opacity=".18"/>
  ${label(690, 378, 'ACADEMIA')}
  <!-- navegación: antena en la proa -->
  ${dish(1290, 248, 18)}
  ${label(1290, 300, 'NAVEGACIÓN')}
  <!-- góndolas de motor -->
  <path d="M370 112 L220 104 M370 328 L220 336" stroke="${A}" stroke-width="1" stroke-opacity=".5"/>
  <g ${MOD}><rect x="230" y="112" width="120" height="22" rx="8"/><rect x="230" y="306" width="120" height="22" rx="8"/></g>
  ${vents(250, 116, 60, 14, 8)}${vents(250, 310, 60, 14, 8)}${rivetLine(236, 123, 344, 123, 2, 1.3)}${rivetLine(236, 317, 344, 317, 2, 1.3)}
  ${lights([[1490, 220], [1250, 162], [1250, 278], [1110, 96], [1110, 344], [780, 96], [780, 344], [220, 104], [220, 336]])}`;
}

const list = [
  ['cuna', 'BOCETO A · CUÑA', cuna(), 'Boceto A: nave insignia en cuña, con cuatro naves de la alianza escoltándola'],
  ['lanza', 'BOCETO B · LANZA', lanza(), 'Boceto B: nave insignia en lanza, con cuatro naves de la alianza escoltándola'],
  ['portanaves', 'BOCETO C · PORTANAVES', portanaves(), 'Boceto C: nave insignia portanaves, con cuatro naves de la alianza escoltándola'],
];
for (const [id, t, body, aria] of list) writeFileSync(`${OUT}insignia-${id}.svg`, svg(t, body, aria) + '\n');
console.log('ok');
