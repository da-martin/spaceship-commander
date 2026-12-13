/* Bocetos sin usar: tres cascos posibles para la nave insignia (docs/plan-nave-insignia.md).
 * Genera docs/bocetos/insignia-cuna.svg, insignia-lanza.svg e insignia-portanaves.svg:
 *   node docs/bocetos/insignia.mjs
 * Vista desde arriba, con la proa a la derecha y cuatro naves de la alianza escoltándola
 * (las miniaturas de HULL_THUMB, ui/hull-art.js). Las PNG son capturas de esos SVG, y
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
const stars = () => { let s = '', r = 7; for (let i = 0; i < 90; i++) { r = (r * 9301 + 49297) % 233280; const x = (r / 233280) * W; r = (r * 9301 + 49297) % 233280; const y = (r / 233280) * H; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i % 7 ? 0.8 : 1.4}" fill="#cbd5e1" fill-opacity="${i % 3 ? 0.35 : 0.7}"/>`; } return s; };
const defs = `<defs>
  <linearGradient id="hullG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2d49"/><stop offset=".45" stop-color="#132037"/><stop offset="1" stop-color="#0c1526"/></linearGradient>
  <linearGradient id="deckG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f1a2c"/><stop offset=".6" stop-color="#16243b"/><stop offset="1" stop-color="#1b2d49"/></linearGradient>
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
  <path d="${tiers} M200 120 L1440 216 M200 320 L1440 224" ${LINE}/>
  <polygon points="${pts(ridge)}" fill="#1b2c47" stroke="#3f7f96" stroke-width="1.6"/>
  <path d="M360 220 L1360 220" stroke="#2a4c68" stroke-width="1.2" stroke-dasharray="10 8"/>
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
  <!-- radiadores -->
  <g ${MOD}><path d="M270 204 L300 96 L340 96 L320 204 Z"/><path d="M270 236 L300 344 L340 344 L320 236 Z"/></g>
  <path d="M290 150 L330 150 M282 180 L325 180 M290 290 L330 290 M282 260 L325 260" ${LINE}/>
  <!-- espina -->
  <rect x="230" y="204" width="1100" height="32" rx="4" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>
  <path d="M${Array.from({ length: 21 }, (_, i) => 260 + i * 52).join(' 204 L').replace(/^/, '')} 204" stroke="none"/>
  <path d="${Array.from({ length: 21 }, (_, i) => `M${260 + i * 52} 206 L${260 + i * 52} 234`).join(' ')}" ${LINE}/>
  <!-- navegación: módulo con dos antenas grandes -->
  <path d="M480 190 L480 150 M480 250 L480 290" stroke="#3f7f96" stroke-width="4"/>
  <rect x="430" y="186" width="100" height="68" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2"/>${windows(442, 516, 216)}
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
  <rect x="840" y="124" width="220" height="70" fill="#070d18" stroke="${A}" stroke-width="1.4"/>${warn(846, 188, 210)}
  <rect x="840" y="246" width="220" height="70" fill="#070d18" stroke="${A}" stroke-width="1.4"/>${warn(846, 248, 210)}
  <path d="M870 124 L870 150 L896 150 M1030 124 L1030 150 L1004 150" stroke="#3f7f96" stroke-width="2.2" fill="none"/>
  ${ship('mula', 950, 160, 0.22, false)}
  ${label(950, 102, 'HANGAR')}
  <!-- puente y proa -->
  <rect x="1170" y="176" width="120" height="88" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>
  <path d="M1250 188 L1282 196 L1282 244 L1250 252 Z" fill="${GL}" fill-opacity=".3" stroke="${GL}" stroke-width="1.2"/>
  ${windows(1182, 1236, 196)}${windows(1182, 1236, 242)}
  ${label(1230, 160, 'PUENTE')}
  <polygon points="1330,220 1380,160 1510,220 1380,280" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>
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
  ${lights([[1490, 220], [1250, 162], [1250, 278], [1110, 96], [1110, 344], [780, 96], [780, 344], [220, 104], [220, 336]])}`;
}

const list = [
  ['cuna', 'BOCETO A · CUÑA', cuna(), 'Boceto A: nave insignia en cuña, con cuatro naves de la alianza escoltándola'],
  ['lanza', 'BOCETO B · LANZA', lanza(), 'Boceto B: nave insignia en lanza, con cuatro naves de la alianza escoltándola'],
  ['portanaves', 'BOCETO C · PORTANAVES', portanaves(), 'Boceto C: nave insignia portanaves, con cuatro naves de la alianza escoltándola'],
];
for (const [id, t, body, aria] of list) writeFileSync(`${OUT}insignia-${id}.svg`, svg(t, body, aria) + '\n');
console.log('ok');
