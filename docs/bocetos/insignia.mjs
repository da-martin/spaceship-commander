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
  <!-- dique: armazón con grúa a popa -->
  <g stroke="#3f7f96" stroke-width="2" fill="none"><rect x="430" y="276" width="130" height="40"/><path d="M430 276 L470 316 L510 276 L550 316 M445 276 L445 258 L520 258"/></g>${warn(436, 318, 120)}
  ${label(495, 344, 'DIQUE')}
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
  <!-- dique: armazón abierto -->
  <g stroke="#3f7f96" stroke-width="2.2" fill="none"><rect x="380" y="132" width="200" height="176"/><path d="M380 132 L430 176 L480 132 L530 176 L580 132 M380 308 L430 264 L480 308 L530 264 L580 308 M480 132 L480 100 L560 100"/></g>
  ${warn(386, 136, 190)}${warn(386, 300, 190)}
  ${label(480, 90, 'DIQUE')}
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
function portanaves() {
  const out = [[180, 90], [1300, 90], [1490, 200], [1490, 240], [1300, 350], [180, 350], [150, 320], [150, 120]];
  const bay = (x, top) => { const y = top ? 84 : 302; return `<rect x="${x}" y="${y}" width="150" height="54" fill="#070d18" stroke="${A}" stroke-width="1.6"/>${warn(x + 6, top ? y + 48 : y + 2, 140)}<path d="M${x + 16} ${top ? y : y + 54} L${x + 16} ${top ? y + 18 : y + 36} L${x + 34} ${top ? y + 18 : y + 36} M${x + 134} ${top ? y : y + 54} L${x + 134} ${top ? y + 18 : y + 36} L${x + 116} ${top ? y + 18 : y + 36}" stroke="#3f7f96" stroke-width="2" fill="none"/>`; };
  return `${engines(110, [140, 196, 244, 300])}
  <polygon points="${pts(out)}" fill="url(#deckG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="${[300, 450, 600, 750, 900, 1050, 1200].map((x) => `M${x} 92 L${x} 348`).join(' ')} M160 150 L1360 150 M160 290 L1360 290" ${LINE}/>
  <!-- pista central -->
  <path d="M260 220 L1440 220" stroke="${GL}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="22 14"/>
  <g fill="none" stroke="${AMB}" stroke-opacity=".7" stroke-width="3">${[1330, 1360, 1390].map((x) => `<path d="M${x} 196 L${x + 18} 220 L${x} 244"/>`).join('')}</g>
  <!-- hangar: bahías en los dos costados -->
  ${bay(520, true)}${bay(700, true)}${bay(520, false)}${bay(700, false)}
  ${ship('mula', 595, 112, 0.2, false)}
  ${label(685, 74, 'HANGAR')}
  <!-- puente: la isla, a un costado -->
  <rect x="1020" y="104" width="190" height="56" rx="8" fill="#1b2c47" stroke="${A}" stroke-width="2"/>
  <rect x="1150" y="112" width="48" height="40" rx="5" fill="${GL}" fill-opacity=".3" stroke="${GL}" stroke-width="1.2"/>
  <path d="M1080 104 L1080 76 M1066 82 L1094 82" stroke="${A}" stroke-width="2"/>${windows(1032, 1136, 128)}
  ${label(1115, 66, 'PUENTE')}
  <!-- academia: cúpulas en el otro costado -->
  <circle cx="1070" cy="306" r="24" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="1070" cy="306" r="13" fill="${GL}" fill-opacity=".18"/>
  <circle cx="1132" cy="310" r="18" fill="#0e3a4a" stroke="${GL}" stroke-width="1.4"/><circle cx="1132" cy="310" r="9" fill="${GL}" fill-opacity=".18"/>
  ${label(1100, 378, 'ACADEMIA')}
  <!-- dique: a popa -->
  <g stroke="#3f7f96" stroke-width="2" fill="none"><rect x="220" y="160" width="190" height="120"/><path d="M220 160 L267 220 L315 160 L362 220 L410 160 M220 280 L267 220 L315 280 L362 220 L410 280"/></g>
  ${warn(226, 164, 180)}
  ${label(315, 300, 'DIQUE')}
  ${lights([[1480, 220], [1300, 96], [1300, 344], [180, 96], [180, 344]])}`;
}

const list = [
  ['cuna', 'BOCETO A · CUÑA', cuna(), 'Boceto A: nave insignia en cuña, con cuatro naves de la alianza escoltándola'],
  ['lanza', 'BOCETO B · LANZA', lanza(), 'Boceto B: nave insignia en lanza, con cuatro naves de la alianza escoltándola'],
  ['portanaves', 'BOCETO C · PORTANAVES', portanaves(), 'Boceto C: nave insignia portanaves, con cuatro naves de la alianza escoltándola'],
];
for (const [id, t, body, aria] of list) writeFileSync(`${OUT}insignia-${id}.svg`, svg(t, body, aria) + '\n');
console.log('ok');
