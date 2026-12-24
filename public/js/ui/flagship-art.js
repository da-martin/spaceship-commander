/* El dibujo de la nave insignia (docs/plan-nave-insignia.md, fase 4), sacado de los bocetos
 * de docs/bocetos/insignia.mjs. Vista desde arriba, con la proa a la derecha, en un lienzo de
 * FLAG_W × FLAG_H que la vista enseña en una ventana con scroll (fase 5).
 *
 * Cada casco se dibuja por partes, en este orden: motores, casco, quilla, salas y sistemas.
 * - Durante la obra, cada etapa terminada pone su parte: la quilla, el casco, los motores
 *   (apagados) y los sistemas (luces y ventanas). Lo que falta va en trazos discontinuos cian,
 *   y la obra lleva andamios ámbar. Antes de aportar nada, todo es «PROYECTO».
 * - Botada, cada sala se dibuja según su nivel: cada nivel pone una pieza, y las que aún
 *   faltan se ven en trazos discontinuos.
 * - Con la nave ya en la alianza, las naves de los miembros la escoltan (las miniaturas de
 *   ui/hull-art.js), cada una según la escena de su tarjeta (core/card.js). De camino, la nave
 *   va sola, con estelas; si espera a la alianza en el astillero del Sistema Madre, sola y sin
 *   estelas. En el salto de la alianza, el túnel del salto en horizontal (jumpTunnel),
 *   «SALTANDO A …» y la escolta en formación cerrada.
 *
 * Los ids de los degradados y recortes llevan el sufijo `id`, por si hay dos en la página.
 * Las clases fs-esc (la escolta), fs-glow (los motores) y fs-tun (el túnel del salto) son para
 * el movimiento de la vista (index.html). */
import { FLAGSHIP_BUILD, FLAGSHIP_HULLS, FLAGSHIP_ROOMS } from '../config.js';
import { HOME, sysOf, sysPrep } from '../systems.js';
import { escapeHtml } from '../util.js';
import { HULL_THUMB } from './hull-art.js';
import { cornerPlanet } from './scene-art.js';

export const FLAG_W = 1600, FLAG_H = 520;
const DY = 40;                              // la nave se dibuja centrada en y=220 y se baja DY
const A = '#4fd0e8', GL = '#9fe7f5', AMB = '#f59e0b';
const MOD = 'fill="#16273f" stroke="#3f7f96" stroke-width="1.6"';
const LINE = 'fill="none" stroke="#2a4c68" stroke-width="1.4"';
const C = { F: '#16243b', S: A, L: '#2a4c68', G: GL };
// Lo que falta: sin relleno y en trazos discontinuos.
const GHOST = `fill="none" stroke="${A}" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="7 6"`;
const DASH = '7 6';
const ATTRS = /\s(fill|fill-opacity|stroke|stroke-width|stroke-opacity|stroke-dasharray|stroke-linejoin)="[^"]*"/g;
// La silueta de unas piezas, en trazos discontinuos: quita los colores y deja que hereden los del grupo.
const ghost = (shape) => `<g class="fs-ghost" ${GHOST}>${shape.replace(ATTRS, '')}</g>`;

const pts = (a) => a.map(([x, y]) => `${x},${y}`).join(' ');
const mirror = (a) => a.map(([x, y]) => [x, 440 - y]).reverse();
const label = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13" letter-spacing="2.5" fill="#67e8f9" stroke="#060b14" stroke-width="4" paint-order="stroke">${t}</text>`;
const lights = (list) => `<g fill="${GL}" fill-opacity=".6">${list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>`;
const windows = (x0, x1, y, step = 9) => windowsAlong(x0, y, x1, y, step);
// Una fila de ventanas de (x0, y0) a (x1, y1): sigue la inclinación del casco sin salirse.
function windowsAlong(x0, y0, x1, y1, step = 9) {
  let s = '';
  for (let x = x0; x <= x1; x += step) s += `<rect x="${x}" y="${+(y0 + (y1 - y0) * (x - x0) / Math.max(1, x1 - x0)).toFixed(1)}" width="5" height="2.4"/>`;
  return `<g fill="${GL}" fill-opacity=".45">${s}</g>`;
}
const warn = (x, y, w) => `<g fill="${AMB}" fill-opacity=".6">${Array.from({ length: Math.floor(w / 9) }, (_, i) => `<rect x="${x + i * 9}" y="${y}" width="5" height="4" rx=".7"/>`).join('')}</g>`;
// Una nave de jugador (miniatura del juego), mirando a la derecha, centrada en x,y.
export function ship(id, x, y, s = 0.28, glow = true, op = 1) {
  let art = (HULL_THUMB[id] || HULL_THUMB.faro).replace(/"([FSLG])"/g, (_, k) => `"${C[k]}"`);
  // Algunas miniaturas cierran un <g> que no abren (en HTML no importa; en un .svg sí).
  const extra = (art.match(/<\/g>/g) || []).length - (art.match(/<g[ >]/g) || []).length;
  if (extra > 0) art = '<g>'.repeat(extra) + art;
  return `${glow ? `<ellipse class="fs-glow" cx="${x - 150 * s - 10}" cy="${y}" rx="16" ry="5" fill="url(#exhG)"/>` : ''}<g transform="translate(${x} ${y}) rotate(90) scale(${s}) translate(-150 -150)"${op < 1 ? ` opacity="${op}"` : ''}>${art}</g>`;
}
// Toberas (shape) y su brillo, que solo se enciende con los sistemas.
// `x`: dónde empieza cada tobera, la misma para todas o una por tobera (para pegarlas a una popa que no es recta).
const xOf = (x, i) => (Array.isArray(x) ? x[i] : x);
const nozzles = (x, ys, h, w) => ys.map((y, i) => `<rect x="${xOf(x, i)}" y="${y - h / 2}" width="${w}" height="${h}" rx="4" ${MOD}/>`).join('');
const nozzleDeco = (x, ys, h) => ys.map((y, i) => `<rect x="${xOf(x, i) + 4}" y="${y - h / 2 + 5}" width="4" height="${h - 10}" fill="${A}" fill-opacity=".5"/>`).join('');
const exhaust = (x, ys, h) => ys.map((y, i) => `<ellipse class="fs-glow" cx="${xOf(x, i) - 26}" cy="${y}" rx="44" ry="${h / 2.2}" fill="url(#exhG)"/>`).join('');
const engines = (x, ys, h = 34, w = 30) => ({ shape: nozzles(x, ys, h, w), deco: nozzleDeco(x, ys, h), glow: exhaust(x, ys, h) });
// Astrometría: un telescopio visto desde arriba, apuntando a proa (`len`: el largo del tubo, `w`:
// su grosor). `shape` es el tubo con el parasol de la boca; `deco`, sus anillos, la montura, la
// lente encendida y la línea de mira. Y un panel de sensores, en rejilla.
const scopeShape = (x, y, len, w) => `<rect x="${x}" y="${y - w / 2}" width="${len}" height="${w}" rx="${(w * 0.3).toFixed(1)}" fill="#16273f" stroke="${A}" stroke-width="1.6"/><rect x="${x + len - 4}" y="${y - w / 2 - 3}" width="8" height="${w + 6}" rx="2" fill="#0e2233" stroke="${A}" stroke-width="1.6"/>`;
const scopeDeco = (x, y, len, w) => `<path d="M${x + len * 0.3} ${y - w / 2} L${x + len * 0.3} ${y + w / 2} M${x + len * 0.55} ${y - w / 2} L${x + len * 0.55} ${y + w / 2}" stroke="#3f7f96" stroke-width="1.4"/>
  <rect x="${x + len * 0.36}" y="${y - w * 0.22}" width="${len * 0.14}" height="${w * 0.44}" rx="1.5" fill="#0a1220" stroke="#2a4c68" stroke-width="1"/>
  <ellipse cx="${x + len + 4}" cy="${y}" rx="2.2" ry="${w / 2 + 1}" fill="${GL}" fill-opacity=".8"/><ellipse cx="${x + len + 6}" cy="${y}" rx="7" ry="${w / 2 + 3}" fill="${GL}" fill-opacity=".12"/>
  <path d="M${x + len + 10} ${y} L${x + len + 10 + Math.max(30, len * 0.5)} ${y}" stroke="${GL}" stroke-opacity=".3" stroke-width="1" stroke-dasharray="2 5"/>`;
const scope = (x, y, len, w) => ({ shape: scopeShape(x, y, len, w), deco: scopeDeco(x, y, len, w) });
const sensors = (x, y, w, h) => ({ shape: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#0e2233" stroke="${A}" stroke-width="1.6"/>`,
  deco: `<path d="${[1, 2, 3].map((i) => `M${x + w * i / 4} ${y + 2} L${x + w * i / 4} ${y + h - 2} M${x + 2} ${y + h * i / 4} L${x + w - 2} ${y + h * i / 4}`).join(' ')}" stroke="#2a4c68" stroke-width="1"/>
  <g fill="${GL}" fill-opacity=".6">${[[1, 1], [3, 2], [2, 3]].map(([i, j]) => `<circle cx="${x + w * i / 4}" cy="${y + h * j / 4}" r="1.6"/>`).join('')}</g>` });
// Astrometría, nivel 4: un interferómetro, un mástil con cuatro nodos enlazados y haces tenues
// que convergen hacia proa.
const interShape = (x, y, len, h = 14) => {
  const r = h * 0.28;
  const nodes = [0.16, 0.38, 0.62, 0.84].map((f) => `<circle cx="${(x + len * f).toFixed(1)}" cy="${y}" r="${r.toFixed(1)}" fill="#0e2233" stroke="${A}" stroke-width="1.3"/>`).join('');
  return `<rect x="${x}" y="${y - h / 2}" width="${len}" height="${h}" rx="${h / 2}" fill="#16273f" stroke="${A}" stroke-width="1.6"/>${nodes}`;
};
const interDeco = (x, y, len, h = 14) => {
  const nodes = [0.16, 0.38, 0.62, 0.84].map((f) => {
    const nx = x + len * f;
    return `<circle cx="${nx.toFixed(1)}" cy="${y}" r="${(h * 0.12).toFixed(1)}" fill="${GL}" fill-opacity=".85"/><path d="M${nx.toFixed(1)} ${y} L${(x + len + 26).toFixed(1)} ${y}" stroke="${GL}" stroke-opacity=".16" stroke-width=".8"/>`;
  }).join('');
  return `${nodes}<path d="M${x + 3} ${y - h / 2 + 2} L${x + len - 3} ${y - h / 2 + 2}" stroke="#3f7f96" stroke-width="1"/>`;
};
const inter = (x, y, len, h = 14) => ({ shape: interShape(x, y, len, h), deco: interDeco(x, y, len, h) });
// Astrometría, nivel 5: un radomo con doble anillo, lente encendida y arco de barrido hacia proa.
const radomeShape = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#16273f" stroke="${A}" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="${(r * 0.58).toFixed(1)}" fill="#0e2233" stroke="#3f7f96" stroke-width="1.2"/>`;
const radomeDeco = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${(r * 0.32).toFixed(1)}" fill="${GL}" fill-opacity=".65"/><circle cx="${x}" cy="${y}" r="${(r * 0.82).toFixed(1)}" fill="none" stroke="${GL}" stroke-opacity=".3" stroke-width="1" stroke-dasharray="3 4"/>
  <path d="M${(x + r * 0.5).toFixed(1)} ${(y - r * 0.82).toFixed(1)} A ${r} ${r} 0 0 1 ${(x + r * 0.5).toFixed(1)} ${(y + r * 0.82).toFixed(1)}" fill="none" stroke="${GL}" stroke-opacity=".42" stroke-width="1.6" stroke-dasharray="4 4"/>
  <path d="M${x + r + 3} ${y} L${x + r + 34} ${y}" stroke="${GL}" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="2 5"/>
  <circle cx="${x}" cy="${y}" r="${(r * 1.45).toFixed(1)}" fill="${GL}" fill-opacity=".06"/>`;
const radome = (x, y, r) => ({ shape: radomeShape(x, y, r), deco: radomeDeco(x, y, r) });
// Academia: un módulo habitado, con filas de ventanas de luz cálida (aulas y camarotes). Es la
// única sala con luz cálida, para que se distinga de lejos.
const WARM = '#fcd34d';
function warmRows(x, y, w, h) {
  let r = '';
  for (let wy = y + 5; wy + 3.5 <= y + h - 4; wy += 8) for (let wx = x + 6; wx + 6 <= x + w - 5; wx += 10) r += `<rect x="${wx}" y="${wy}" width="6" height="3.5" rx=".8"/>`;
  return `<g fill="${WARM}" fill-opacity=".75">${r}</g>`;
}
const school = (x, y, w, h) => ({ shape: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#13283c" stroke="${GL}" stroke-width="1.4"/>`,
  deco: `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="4" fill="${WARM}" fill-opacity=".06"/>${warmRows(x, y, w, h)}` });
// Dos piezas en una: su silueta y su detalle juntos.
const both = (a, b) => ({ shape: a.shape + b.shape, deco: a.deco + b.deco });
// Ventanas cálidas a lo largo de un anillo (la Academia de la lanza), saltando los radios.
const ringLights = (cx, cy, r, n) => `<g fill="${WARM}" fill-opacity=".8">${Array.from({ length: n }, (_, i) => (i * 360 / n) % 90 === 0 ? '' : `<circle cx="${(cx + r * Math.cos(i * 2 * Math.PI / n)).toFixed(1)}" cy="${(cy + r * Math.sin(i * 2 * Math.PI / n)).toFixed(1)}" r="2.2"/>`).join('')}</g>`;
// Una bahía del hangar: el hueco, sus marcas ámbar y los brazos de atraque.
const bayShape = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#070d18" stroke="${A}" stroke-width="1.6"/>`;
const arms = (x, y, w, down) => { const d = down ? 18 : -18, e = y; return `<path d="M${x + 20} ${e} L${x + 20} ${e + d} L${x + 40} ${e + d} M${x + w - 20} ${e} L${x + w - 20} ${e + d} L${x + w - 40} ${e + d}" stroke="#3f7f96" stroke-width="2" fill="none"/>`; };
const flood = (x, y, w) => `<g fill="${GL}" fill-opacity=".55">${[0.2, 0.5, 0.8].map((f) => `<circle cx="${(x + w * f).toFixed(0)}" cy="${y}" r="2.6"/>`).join('')}</g>`;

// Detalle industrial, como en ui/hull-art.js.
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
function stars() {
  let s = '', r = 7;
  for (let i = 0; i < 90; i++) {
    r = (r * 9301 + 49297) % 233280; const x = (r / 233280) * FLAG_W;
    r = (r * 9301 + 49297) % 233280; const y = (r / 233280) * FLAG_H;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i % 7 ? 0.8 : 1.4}" fill="#cbd5e1" fill-opacity="${i % 3 ? 0.35 : 0.7}"/>`;
  }
  return s;
}
const DEFS = `<defs>
  <linearGradient id="hullG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2d49"/><stop offset=".45" stop-color="#132037"/><stop offset="1" stop-color="#0c1526"/></linearGradient>
  <linearGradient id="deckG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f1a2c"/><stop offset=".6" stop-color="#16243b"/><stop offset="1" stop-color="#1b2d49"/></linearGradient>
  <radialGradient id="sootG"><stop offset="0" stop-color="#02050a" stop-opacity=".75"/><stop offset=".6" stop-color="#02050a" stop-opacity=".35"/><stop offset="1" stop-color="#02050a" stop-opacity="0"/></radialGradient>
  <radialGradient id="exhG"><stop offset="0" stop-color="#cffafe"/><stop offset=".4" stop-color="#22d3ee" stop-opacity=".6"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
</defs>`;

// El Puente en sus niveles 2 y 3, que se tienen que ver desde lejos: el módulo con su ventanal
// encendido hacia proa y sus filas de luces, y la cúpula de mando con dos antenas hacia popa.
const deckhouse = (body, glass, ribs, lamps) => ({ shape: `<path d="${body}" fill="#1b2c47" stroke="${GL}" stroke-width="2.4" stroke-linejoin="round"/>`,
  deco: `<path d="${glass}" fill="${GL}" fill-opacity=".75" stroke="#e8fbff" stroke-width="1.4" stroke-linejoin="round"/><path d="${ribs}" stroke="#16273f" stroke-width="2.4" fill="none"/>
  <g fill="${GL}">${lamps.map(([x, y]) => `<rect x="${x}" y="${y}" width="8" height="3.6"/>`).join('')}</g>` });
const command = (x, y, mast, ys) => ({ shape: `<path d="${ys.map((v) => `M${mast} ${v} h-24`).join(' ')}" stroke="${GL}" stroke-width="2.6" fill="none"/><circle cx="${x}" cy="${y}" r="21" fill="#0e3a4a" stroke="#e8fbff" stroke-width="2.4"/>`,
  deco: `<circle cx="${x}" cy="${y}" r="31" fill="${A}" fill-opacity=".16"/><circle cx="${x}" cy="${y}" r="14" fill="none" stroke="${GL}" stroke-width="1.4"/><path d="M${x - 6} ${y - 6} l14 6 l-14 6 Z" fill="${GL}"/>${ys.map((v) => `<circle cx="${mast - 26}" cy="${v}" r="4" fill="#e8fbff"/>`).join('')}` });

// Las piezas del Hangar en sus cinco niveles: con dos bahías, cada una y luego sus brazos;
// con cuatro, una por nivel. El quinto nivel enciende los focos.
function hangarPieces(bays) {
  const bay = (b) => ({ shape: bayShape(b.x, b.y, b.w, b.h), deco: warn(b.x + 6, b.down ? b.y + b.h - 6 : b.y + 2, b.w - 12) });
  const out = bays.length === 2
    ? [{ min: 1, ...bay(bays[0]) }, { min: 2, shape: arms(bays[0].x, bays[0].down ? bays[0].y : bays[0].y + bays[0].h, bays[0].w, bays[0].down), deco: '' },
      { min: 3, ...bay(bays[1]) }, { min: 4, shape: arms(bays[1].x, bays[1].down ? bays[1].y : bays[1].y + bays[1].h, bays[1].w, bays[1].down), deco: '' }]
    : bays.map((b, i) => ({ min: i + 1, ...bay(b), deco: bay(b).deco + arms(b.x - 6, b.down ? b.y : b.y + b.h, b.w + 12, b.down) }));
  out.push({ min: 5, shape: bays.map((b) => `<rect x="${b.x + 8}" y="${b.y + b.h / 2 - 3}" width="${b.w - 16}" height="6" rx="3" fill="none" stroke="${GL}" stroke-width="1"/>`).join(''),
    deco: bays.map((b) => flood(b.x, b.y + b.h / 2, b.w)).join('') });
  return out;
}

/* ---------- los tres cascos ---------- */
// Cada casco: sus partes (`engines`, `hull`, `keel`, `systems`; cada una con `shape`, lo que se
// ve en trazos discontinuos mientras falta, y `deco`), sus salas (`at`: dónde va la etiqueta;
// `pieces`: [{min, shape, deco}], de nivel en nivel), dónde se aparcan las naves que cambian de
// casco (`bays`, en el orden en que se construyen) y el ancho de la obra (`span`).
const HULLS = {
  cuna() {
    const top = [[190, 64], [330, 64], [330, 74], [600, 96], [600, 106], [860, 130], [860, 140], [1080, 160], [1080, 170], [1300, 192], [1300, 200]];
    // la popa (la sala de máquinas, que se hace con los motores) y el resto del casco
    const aft = [[160, 86], [190, 64], [330, 64], [330, 376], [190, 376], [160, 354]];
    const fore = [...top.slice(2), [1490, 220], ...mirror(top.slice(2))];
    const ridge = [[330, 182], [1000, 200], [1400, 220], [1000, 240], [330, 258]];
    const tiers = [330, 600, 860, 1080, 1300].map((x) => { const e = top.find((p) => p[0] === x)[1]; const r = 182 + (x - 330) * 18 / 670; return `M${x} ${e + 10} L${x} ${Math.min(r, 214)} M${x} ${440 - e - 10} L${x} ${Math.max(440 - r, 226)}`; }).join(' ');
    const eng = engines(130, [130, 186, 254, 310]);
    const bays = [{ x: 880, y: 128, w: 170, h: 46, down: true }, { x: 880, y: 266, w: 170, h: 46, down: false }];
    return {
      span: [140, 1510],
      engines: {
        shape: `<polygon points="${pts(aft)}" fill="url(#hullG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>${eng.shape}`,
        deco: `${eng.deco}<clipPath id="clipAe"><polygon points="${pts(aft)}"/></clipPath>
  <g clip-path="url(#clipAe)">${panel('M170 96 L326 70 L326 370 L170 344 Z', 3)}${soot(170, 220, 90, 190)}${scratches([[260, 120, 14, 6]])}</g>
  ${vents(186, 120, 44, 26, 7)}${vents(186, 294, 44, 26, 7)}${warn(172, 100, 60)}${warn(172, 336, 60)}${rivetLine(196, 72, 324, 72, 9)}${rivetLine(196, 368, 324, 368, 9)}
  <path d="M190 150 L326 150 M190 290 L326 290" ${LINE}/>`,
        glow: eng.glow,
      },
      hull: {
        shape: `<polygon points="${pts(fore)}" fill="url(#hullG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>`,
        deco: `<clipPath id="clipA"><polygon points="${pts(fore)}"/></clipPath>
  <g clip-path="url(#clipA)">
    ${panel(box(338, 60, 256, 116), 0)}${panel(box(606, 92, 248, 94), 1)}${panel(box(866, 128, 208, 66), 2)}${panel(box(1086, 160, 208, 44), 3)}
    ${panel(box(338, 264, 256, 116), 2)}${panel(box(606, 254, 248, 94), 3)}${panel(box(866, 246, 208, 66), 0)}${panel(box(1086, 236, 208, 44), 1)}
    ${soot(1490, 220, 40, 20)}
    ${scratches([[640, 120, 26, 3], [655, 128, 14, 2], [1120, 250, 22, -2], [420, 330, 30, 4], [980, 300, 18, 2]])}
  </g>
  ${rivetLine(342, 84, 590, 104, 12)}${rivetLine(610, 114, 852, 138, 11)}${rivetLine(870, 150, 1072, 168, 9)}${rivetLine(1090, 178, 1292, 198, 9)}
  ${rivetLine(342, 356, 590, 336, 12)}${rivetLine(610, 326, 852, 302, 11)}${rivetLine(870, 290, 1072, 272, 9)}${rivetLine(1090, 262, 1292, 242, 9)}
  ${rivetLine(336, 84, 336, 172, 6)}${rivetLine(606, 112, 606, 184, 5)}${rivetLine(866, 146, 866, 190, 3)}${rivetLine(336, 268, 336, 356, 6)}${rivetLine(606, 256, 606, 328, 5)}${rivetLine(866, 250, 866, 294, 3)}
  ${patch(432, 108, 34, 20)}${patch(1132, 180, 26, 13)}${patch(700, 302, 26, 14)}${patch(980, 244, 22, 14)}
  ${vents(612, 316, 54, 14, 7)}${vents(1100, 252, 40, 10, 6)}
  ${pipe('M380 140 L650 152', [[430, 142], [530, 147], [620, 151]])}${pipe('M760 300 L852 292', [[800, 297]])}
  <path d="${tiers} M330 130 L1440 216 M330 310 L1440 224" ${LINE}/>`,
      },
      keel: {
        shape: `<polygon points="${pts(ridge)}" fill="#1b2c47" stroke="#3f7f96" stroke-width="1.6"/>`,
        deco: `<path d="M360 220 L1360 220" stroke="#2a4c68" stroke-width="1.2" stroke-dasharray="10 8"/>
  ${stencil(1160, 216, 'NI-01', 13)}${rivetLine(400, 186, 990, 202, 20, 1.2)}${rivetLine(400, 254, 990, 238, 20, 1.2)}`,
      },
      // ventanas a 10 de la borda, siguiendo su inclinación (y=440−y−2,4 en la otra banda)
      systems: `${windowsAlong(620, 118, 840, 138)}${windowsAlong(620, 319.6, 840, 299.6)}${windowsAlong(1100, 182, 1280, 200)}${windowsAlong(1100, 255.6, 1280, 237.6)}
  ${lights([[1470, 220], [1300, 196], [1300, 244], [860, 135], [860, 305], [600, 101], [600, 339]])}`,
      bays,
      rooms: {
        hangar: { at: [965, 120], pieces: hangarPieces(bays) },
        academy: { at: [714, 132], pieces: [{ min: 1, ...school(664, 144, 96, 30) }, { min: 2, ...school(664, 266, 96, 30) },
          { min: 3, ...both(school(764, 148, 50, 24), school(764, 268, 50, 24)) }] },
        nav: { at: [460, 352], pieces: [{ min: 1, ...scope(400, 300, 110, 22) }, { min: 2, ...scope(430, 270, 70, 14) }, { min: 3, ...sensors(352, 282, 36, 40) },
          { min: 4, ...inter(528, 316, 70, 14) }, { min: 5, ...radome(558, 278, 16) }] },
        bridge: { at: [320, 130], pieces: [{ min: 1, shape: `<rect x="250" y="176" width="120" height="88" rx="6" ${MOD}/>`, deco: '' },
          { min: 2, ...deckhouse('M290 142 L332 142 L348 158 L348 282 L332 298 L290 298 Z', 'M330 150 L342 162 L342 278 L330 290 Z', 'M329 185 H343 M329 220 H343 M329 255 H343', [148, 160, 276, 288].flatMap((y) => [[297, y], [311, y]])) },
          { min: 3, ...command(306, 220, 290, [168, 272]) }] },
      },
    };
  },

  lanza() {
    const eng = engines(116, [178, 220, 262], 36, 34);   // pegadas a la sala de máquinas, sin pasar de sus esquinas
    const bays = [{ x: 840, y: 124, w: 220, h: 70, down: true }, { x: 840, y: 246, w: 220, h: 70, down: false }];
    return {
      span: [100, 1520],
      // la sala de máquinas llega con los motores
      engines: {
        shape: `<rect x="150" y="150" width="90" height="140" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2.4"/>${eng.shape}`,
        deco: `${eng.deco}${panel(box(158, 158, 74, 56), 1)}${panel(box(158, 226, 74, 56), 2)}${soot(160, 220, 50, 80)}
  ${vents(190, 168, 34, 20, 5)}${vents(166, 252, 34, 20, 5)}${patch(196, 238, 26, 18)}
  ${rivetLine(160, 156, 230, 156, 7)}${rivetLine(160, 284, 230, 284, 7)}${rivetLine(156, 166, 156, 274, 8)}`,
        glow: eng.glow,
      },
      hull: {
        shape: `<path d="M270 204 L300 96 L340 96 L320 204 Z M270 236 L300 344 L340 344 L320 236 Z" ${MOD}/>
  <rect x="820" y="112" width="260" height="216" rx="8" fill="url(#hullG)" stroke="${A}" stroke-width="2.4"/>
  <polygon points="1330,220 1380,160 1510,220 1380,280" fill="url(#hullG)" stroke="${A}" stroke-width="2.4" stroke-linejoin="round"/>`,
        deco: `<path d="M290 150 L330 150 M282 180 L325 180 M290 290 L330 290 M282 260 L325 260" ${LINE}/>
  ${panel(box(830, 198, 120, 44), 2)}${panel(box(950, 198, 120, 44), 0)}
  ${vents(840, 206, 70, 28, 9)}${stencil(1010, 226, 'NI-01', 14, 0.6)}
  ${rivetLine(828, 120, 828, 320, 14)}${rivetLine(1072, 120, 1072, 320, 14)}${patch(1036, 204, 28, 16)}
  ${scratches([[920, 236, 18, 2], [1050, 230, 12, -3]])}
  ${panel('M1384 168 L1498 218 L1402 218 Z', 3)}${panel('M1384 272 L1498 222 L1402 222 Z', 1)}
  ${rivetLine(1386, 176, 1480, 214, 7, 1.3)}${rivetLine(1386, 264, 1480, 226, 7, 1.3)}${soot(1505, 220, 20, 10)}
  <path d="M1380 160 L1400 220 L1380 280 M1400 220 L1500 220" ${LINE}/>`,
      },
      keel: {
        shape: `<rect x="230" y="204" width="1100" height="32" rx="4" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>`,
        deco: `<path d="${Array.from({ length: 21 }, (_, i) => `M${260 + i * 52} 206 L${260 + i * 52} 234`).join(' ')}" ${LINE}/>
  ${rivetLine(244, 209, 1322, 209, 42, 1.2)}${rivetLine(244, 231, 1322, 231, 42, 1.2)}
  ${pipe('M244 194 L428 194', [[300, 194], [380, 194]])}${pipe('M532 194 L612 194', [[580, 194]])}${pipe('M768 194 L818 194', [[792, 194]])}${pipe('M1082 194 L1168 194', [[1124, 194]])}${pipe('M532 246 L612 246', [[572, 246]])}
  ${patch(560, 206, 34, 26)}${patch(1096, 207, 40, 24)}
  ${scratches([[300, 222, 30, 2], [880, 222, 20, -1], [1140, 214, 16, 3]])}
  <g class="fs-joint"><rect x="1314" y="198" width="38" height="44" rx="6" fill="#16273f" stroke="${A}" stroke-width="2.6"/><path d="M1333 200 L1333 240" stroke="#3f7f96" stroke-width="1.2"/>${rivet(1323, 208, 1.8)}${rivet(1343, 208, 1.8)}${rivet(1323, 232, 1.8)}${rivet(1343, 232, 1.8)}</g>`,
      },
      systems: lights([[1500, 220], [1380, 166], [1380, 274], [340, 100], [340, 340], [1080, 116], [1080, 324]]),
      bays,
      rooms: {
        hangar: { at: [950, 102], pieces: hangarPieces(bays) },
        academy: { at: [690, 132], pieces: [
          { min: 1, shape: `<circle cx="690" cy="220" r="22" fill="#13283c" stroke="${GL}" stroke-width="1.4"/>`, deco: `<circle cx="690" cy="220" r="12" fill="${WARM}" fill-opacity=".22"/>${ringLights(690, 220, 16, 8)}` },
          { min: 2, shape: `<circle cx="690" cy="220" r="74" fill="none" stroke="${A}" stroke-width="2"/><path d="M690 162 L690 198 M690 242 L690 278 M632 220 L668 220 M712 220 L748 220" stroke="#3f7f96" stroke-width="3"/>`, deco: ringLights(690, 220, 74, 24) },
          { min: 3, shape: `<circle cx="690" cy="220" r="58" fill="none" stroke="#3f7f96" stroke-width="1.6"/>`, deco: `<circle cx="690" cy="220" r="74" fill="none" stroke="${WARM}" stroke-width="14" stroke-opacity=".1"/>${ringLights(690, 220, 58, 20)}` }] },
        nav: { at: [480, 80], pieces: [
          { min: 1, shape: `<rect x="430" y="186" width="100" height="68" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2"/>`, deco: `${windows(442, 516, 216)}${rivetLine(438, 194, 522, 194, 7, 1.3)}${rivetLine(438, 246, 522, 246, 7, 1.3)}${vents(450, 226, 40, 12, 6)}` },
          { min: 2, shape: `<path d="M470 186 L470 159" stroke="#3f7f96" stroke-width="4"/>${scopeShape(410, 146, 120, 26)}`, deco: scopeDeco(410, 146, 120, 26) },
          { min: 3, shape: `<path d="M470 254 L470 281" stroke="#3f7f96" stroke-width="4"/>${scopeShape(410, 294, 120, 26)}`, deco: scopeDeco(410, 294, 120, 26) },
          { min: 4, ...inter(536, 220, 70, 14) }, { min: 5, ...radome(402, 220, 18) }] },
        bridge: { at: [1236, 146], pieces: [
          { min: 1, shape: `<rect x="1170" y="176" width="120" height="88" rx="10" fill="url(#hullG)" stroke="${A}" stroke-width="2.2"/>`, deco: `${rivetLine(1178, 184, 1246, 184, 6, 1.3)}${rivetLine(1178, 256, 1246, 256, 6, 1.3)}${vents(1190, 212, 40, 16, 6)}` },
          { min: 2, ...deckhouse('M1184 164 L1264 164 L1304 190 L1304 250 L1264 276 L1184 276 Z', 'M1260 174 L1296 197 L1296 243 L1260 266 Z', 'M1260 205 H1296 M1260 235 H1296 M1278 186 V254', [170, 266].flatMap((y) => [1192, 1206, 1220, 1234].map((x) => [x, y]))) },
          { min: 3, ...command(1216, 220, 1184, [180, 260]) }] },
      },
    };
  },

  portanaves() {
    const top = [
      [1500, 220], [1430, 204], [1330, 178], [1250, 162],
      [1230, 146], [1170, 112], [1110, 96], [960, 96], [930, 118],
      [890, 130], [850, 130],
      [830, 112], [780, 96], [620, 96], [590, 118], [560, 140],
      [440, 146], [400, 136],
      [370, 112], [220, 104], [190, 104], [190, 142], [160, 156],   // góndola de motor y popa: caras rectas para las toberas
    ];
    // la popa con las góndolas (la sala de máquinas, que se hace con los motores) y el resto de la cubierta
    const cut = top.findIndex(([x, y]) => x === 370 && y === 112);
    const aft = [...top.slice(cut), ...mirror(top.slice(cut))];
    const fore = [...top.slice(0, cut + 1), ...mirror(top.slice(0, cut + 1))].filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    // las de fuera, a popa de las góndolas; las de dentro, pegadas al centro de la popa
    const eng = engines([160, 130, 130, 160], [123, 176, 264, 317], 30, 30);
    // las bahías se abren hacia fuera: las de arriba hacia arriba, las de abajo hacia abajo
    const bays = [{ x: 976, y: 96, w: 124, h: 48, down: true }, { x: 976, y: 296, w: 124, h: 48, down: false },
      { x: 636, y: 96, w: 130, h: 48, down: true }, { x: 636, y: 296, w: 130, h: 48, down: false }];
    return {
      span: [100, 1520],
      engines: {
        shape: `<polygon points="${pts(aft)}" fill="url(#deckG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>${eng.shape}`,
        deco: `${eng.deco}<clipPath id="clipCe"><polygon points="${pts(aft)}"/></clipPath>
  <g clip-path="url(#clipCe)">${panel(box(166, 130, 200, 180), 2)}${soot(168, 220, 80, 170)}${scratches([[220, 180, 14, 8]])}</g>
  ${patch(300, 160, 32, 20)}${vents(200, 200, 40, 40, 6)}${warn(196, 136, 40)}${warn(196, 300, 40)}
  <path d="M370 112 L220 104 M370 328 L220 336" stroke="${A}" stroke-width="1" stroke-opacity=".5"/>
  <g ${MOD}><rect x="192" y="112" width="158" height="22" rx="8"/><rect x="192" y="306" width="158" height="22" rx="8"/></g>
  ${vents(250, 116, 60, 14, 8)}${vents(250, 310, 60, 14, 8)}${rivetLine(200, 123, 344, 123, 2, 1.3)}${rivetLine(200, 317, 344, 317, 2, 1.3)}`,
        glow: eng.glow,
      },
      hull: {
        shape: `<polygon points="${pts(fore)}" fill="url(#deckG)" stroke="${A}" stroke-width="2.6" stroke-linejoin="round"/>`,
        deco: `<clipPath id="clipC"><polygon points="${pts(fore)}"/></clipPath>
  <g clip-path="url(#clipC)">
    ${panel(box(570, 150, 210, 56), 1)}${panel(box(800, 234, 180, 54), 3)}${panel(box(1000, 150, 240, 46), 0)}
    ${panel(box(410, 234, 190, 54), 0)}${panel(box(990, 244, 220, 44), 2)}${panel('M1256 170 L1440 206 L1256 206 Z', 3)}${panel('M1256 270 L1440 234 L1256 234 Z', 1)}
    ${soot(1495, 220, 36, 16)}
    ${scratches([[600, 170, 30, 2], [880, 260, 24, -2], [1060, 170, 18, 3], [460, 262, 26, 1]])}
    ${stencil(1130, 280, '01', 44, 0.22)}
  </g>
  ${rivetLine(410, 153, 1240, 170, 34, 1.3)}${rivetLine(410, 287, 1240, 270, 34, 1.3)}
  ${rivetLine(566, 146, 566, 294, 10)}${rivetLine(1254, 168, 1254, 272, 7)}${rivetLine(404, 142, 404, 298, 10)}
  ${patch(880, 250, 30, 18)}${patch(1180, 252, 24, 14)}${patch(600, 160, 26, 16)}
  ${vents(440, 254, 52, 24, 7)}${vents(1200, 154, 40, 14, 6)}
  ${pipe('M380 286 L610 286', [[420, 286], [520, 286], [590, 286]])}${pipe('M760 202 L1250 202', [[800, 202], [960, 202], [1120, 202], [1230, 202]])}
  <path d="M1110 96 L1050 150 M960 96 L940 150 M780 96 L740 150 M620 96 L640 150 M1110 344 L1050 290 M960 344 L940 290 M780 344 L740 290 M620 344 L640 290
    M400 150 L1250 168 M400 290 L1250 272 M1250 162 L1250 278 M560 140 L560 300 M400 136 L400 304" ${LINE}/>
  <path d="M430 262 L1180 186" stroke="${GL}" stroke-opacity=".08" stroke-width="26"/>
`,
      },
      keel: {
        shape: `<polygon points="300,206 1300,212 1400,220 1300,228 300,234" fill="#1b2c47" stroke="#3f7f96" stroke-width="1.4"/>`,
        deco: '',
      },
      systems: `<path d="M430 262 L1180 186" stroke="${GL}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="20 12"/>
  <path d="M1180 196 L1420 214 M1180 244 L1420 226" stroke="${AMB}" stroke-opacity=".55" stroke-width="2" stroke-dasharray="6 6"/>
  <g fill="none" stroke="${AMB}" stroke-opacity=".7" stroke-width="3">${[1300, 1330, 1360].map((x) => `<path d="M${x} 206 L${x + 14} 220 L${x} 234"/>`).join('')}</g>
  ${lights([[1490, 220], [1250, 162], [1250, 278], [1110, 96], [1110, 344], [780, 96], [780, 344], [220, 104], [220, 336]])}`,
      bays,
      rooms: {
        hangar: { at: [870, 76], pieces: hangarPieces(bays) },
        academy: { at: [690, 378], pieces: [{ min: 1, ...school(620, 246, 80, 30) }, { min: 2, ...school(704, 250, 56, 26) }, { min: 3, ...school(764, 254, 32, 22) }] },
        nav: { at: [1290, 300], pieces: [{ min: 1, ...scope(1232, 254, 66, 14) }, { min: 2, ...scope(1232, 186, 66, 14) }, { min: 3, ...sensors(1186, 210, 36, 22) },
          { min: 4, ...inter(1228, 222, 70, 14) }, { min: 5, ...radome(1156, 220, 17) }] },
        bridge: { at: [488, 112], pieces: [
          { min: 1, shape: `<polygon points="410,150 560,150 580,170 560,190 410,190 396,170" fill="#1b2c47" stroke="${A}" stroke-width="2"/>`, deco: windows(420, 500, 168) },
          { min: 2, ...deckhouse('M408 145 L560 145 L592 170 L560 195 L408 195 L392 170 Z', 'M508 151 L556 151 L581 170 L556 189 L508 189 Z', 'M526 151 V189 M546 151 V189', [151, 185.4].flatMap((y) => [418, 432, 446, 460, 474, 488].map((x) => [x, y]))) },
          { min: 3, ...command(462, 170, 408, [152, 188]) }] },
      },
    };
  },
};
const PARTS = Object.fromEntries(Object.keys(HULLS).map((k) => [k, HULLS[k]()]));
export const FLAG_ROOM_IDS = Object.keys(FLAGSHIP_ROOMS);

// El nivel de cada sala, dentro de lo que admite.
const lvsOf = (f) => Object.fromEntries(FLAG_ROOM_IDS.map((k) => [k, Math.max(0, Math.min(FLAGSHIP_ROOMS[k].mc.length, Math.floor(+f?.rooms?.[k]?.lv || 0)))]));
// Los ids de los degradados y recortes, con el sufijo del dibujo.
const withId = (svg, id) => svg.replace(/(id="|url\(#)(hullG|deckG|sootG|exhG|fsTun[GFS]\d?|clip[A-Za-z]+)\b/g, `$1$2-${id}`);

// Dónde está cada sala en el dibujo: la x de su centro, para que la vista desplace la ventana hasta ella.
export const roomAnchor = (hull, room) => PARTS[hull]?.rooms[room]?.at[0] ?? FLAG_W / 2;

// Los niveles de una sala, en puntitos bajo su etiqueta.
const pips = (x, y, lv, max) => `<g>${Array.from({ length: max }, (_, i) => `<rect x="${x - max * 5 + i * 10 + 1}" y="${y}" width="7" height="4" rx="1" ${i < lv ? `fill="${A}"` : `fill="none" stroke="${A}" stroke-opacity=".5" stroke-dasharray="2 2"`}/>`).join('')}</g>`;
function roomSvg(k, r, lv, max, name) {
  const parts = r.pieces.map((p) => (lv >= p.min ? p.shape + p.deco : ghost(p.shape))).join('');
  return `<g class="fs-room" data-room="${k}">${parts}${label(r.at[0], r.at[1], name.toUpperCase())}${pips(r.at[0], r.at[1] + 6, lv, max)}</g>`;
}
// Andamios ámbar de la obra, a lo largo de la nave.
function scaffold([x0, x1]) {
  const xs = []; for (let x = x0; x <= x1; x += 110) xs.push(x);
  return `<g class="fs-scaffold" stroke="${AMB}" stroke-opacity=".45" stroke-width="1.6" fill="none">
  <path d="M${x0} 48 L${x1} 48 M${x0} 392 L${x1} 392 M${x0} 30 L${x1} 30 M${x0} 410 L${x1} 410"/>
  <path d="${xs.map((x) => `M${x} 26 L${x} 52 M${x} 388 L${x} 414`).join(' ')}"/>
  <path d="${xs.slice(0, -1).map((x) => `M${x} 30 L${x + 110} 48 M${x} 410 L${x + 110} 392`).join(' ')}" stroke-opacity=".25"/></g>`;
}
// El túnel del salto, en horizontal: la nave va con la proa a la derecha, así que las estelas
// son todas paralelas al eje (hacia la popa) y cruzan todo el lienzo, sin núcleo ni punto de fuga.
// La luz es una banda morada a lo ancho del lienzo —más alta y fuerte en el centro, con velo
// hasta arriba y abajo— que se enciende delante de la proa y se apaga hacia la popa.
// Cada estela nace con su largo, entera fuera del lienzo por la derecha, y la animación (.fs-tun,
// en index.html) solo la desplaza TUN_PATH a velocidad constante, hasta que sale por la izquierda.
// Las del eje cruzan el lienzo en TUN_S segundos; hacia los bordes son hasta 1 + TUN_SLOW veces más
// lentas y cortas: da profundidad. Se calcula una vez, con un azar fijo: el dibujo solo se
// repinta si cambia.
export const TUN_X = FLAG_W, TUN_Y = 220 + DY;
const TUN_N = 80, TUN_S = 1, TUN_SLOW = 1.5, TUN_LEN = [90, 300];
const TUN_PATH = FLAG_W + TUN_LEN[1];       // el mismo que en @keyframes fs-tun
const TUNNEL = (() => {
  const cols = ['#ffffff', '#a5f3fc', '#c7d2fe'], f = (v) => v.toFixed(1);
  let seed = 61; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mix = ([a, b], v) => a + (b - a) * v;
  // una estela en cada franja del alto, con el largo, el grosor y el brillo al azar (las gruesas
  // brillan más). `t` va de -1 a 1: la distancia al eje.
  const stars = Array.from({ length: TUN_N }, (_, i) => {
    const t = ((i + rnd()) / TUN_N) * 2 - 1, slow = 1 + TUN_SLOW * Math.abs(t), q = rnd();
    const len = f(mix(TUN_LEN, rnd()) / slow), w = mix([0.8, 2.4], q * q), d = TUN_S * slow * TUN_PATH / FLAG_W;
    return `<g transform="translate(${TUN_X} ${f(TUN_Y + t * 245)}) rotate(180)" opacity="${mix([0.45, 1], q).toFixed(2)}"><rect class="fs-tun" x="-${len}" y="${f(-w / 2)}" width="${len}" height="${f(w)}" fill="url(#fsTunS${i % 3})" style="animation-duration:${d.toFixed(2)}s;animation-delay:-${(rnd() * d).toFixed(2)}s"/></g>`;
  }).join('');
  // la banda, de arriba abajo: velo violeta en los bordes y más claro en el eje (medio camino
  // entre la banda centrada y el velo ancho); la luz de proa va de derecha a izquierda.
  const bandStops = [[0, '#1a0e3d', 0.2], [0.14, '#3a1873', 0.198], [0.3, '#6036ac', 0.243], [0.5, '#a78bfa', 0.33], [0.7, '#6036ac', 0.243], [0.86, '#3a1873', 0.198], [1, '#1a0e3d', 0.2]];
  const fadeStops = [[0, '#e0e7ff', 0.4], [0.2, '#a78bfa', 0.15], [0.6, '#060b14', 0]];
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  return `<defs><linearGradient id="fsTunG" x1="0" y1="0" x2="0" y2="1">${stops(bandStops)}</linearGradient>
    <linearGradient id="fsTunF" x1="1" y1="0" x2="0" y2="0">${stops(fadeStops)}</linearGradient>
    ${cols.map((c, i) => `<linearGradient id="fsTunS${i}"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs>
  <g class="fs-tunnel"><rect width="${FLAG_W}" height="${FLAG_H}" fill="url(#fsTunG)"/><rect width="${FLAG_W}" height="${FLAG_H}" fill="url(#fsTunF)"/>${stars}</g>`;
})();
export const jumpTunnel = () => TUNNEL;
const streaks = () => `<g stroke="${A}" stroke-opacity=".18" stroke-width="1.4">${[90, 150, 290, 350, 30, 410].map((y, i) => `<path d="M${20 + i * 14} ${y} L${120 + i * 30} ${y}"/>`).join('')}</g>`;

// Dónde está la obra o la nave: 'project' (sin aportar nada), 'build' (con `stage`, la etapa en
// curso, 0–3), 'transit' (botada y de camino) o 'here' (con la alianza). `f`: la nave de la foto.
export function flagStage(f, now = Date.now()) {
  const b = f?.rooms?.build || { lv: 0, pot: 0 };
  if (f?.launchedAt == null) return b.lv === 0 && !(b.pot > 0) ? { kind: 'project', stage: 0 } : { kind: 'build', stage: Math.min(b.lv, FLAGSHIP_BUILD.length - 1) };
  return { kind: f.arrivesAt > now ? 'transit' : 'here', stage: FLAGSHIP_BUILD.length };
}

/* ---------- la escolta ---------- */
// Los sitios de la formación, por orden de llegada a la alianza: a lo largo de la nave, por
// arriba y por abajo. En el salto, más juntos y más cerca.
const SLOTS = [[560, 58], [760, 470], [980, 58], [1180, 470], [1300, 58]];
const CLOSE = [[820, 72], [880, 456], [1000, 72], [1060, 456], [1180, 72]];
const nameTag = (x, y, t, sub) => `<text x="${x + 52}" y="${y + 5}" font-family="ui-monospace,Menlo,monospace" font-size="12" letter-spacing="2" fill="#94a3b8">${t}${sub ? `<tspan fill="#64748b"> · ${sub}</tspan>` : ''}</text>`;
const emptySlot = (x, y) => `<circle cx="${x}" cy="${y}" r="20" ${GHOST.replace('stroke-opacity=".5"', 'stroke-opacity=".35"')}/>`;
const upper = (s) => escapeHtml(String(s || '').toUpperCase());

// Las naves de la alianza: [{name, card}] en orden de llegada (`card`: su tarjeta, o null).
// `sailing`: la alianza está saltando (formación cerrada aunque alguna tarjeta aún no lo diga).
// Devuelve el SVG y, para el aria-label, quién escolta, quién está en el hangar y quién fuera.
function escortSvg(P, list, hangarLv, sailing = false) {
  const out = [], who = { escort: [], hangar: [], away: [] };
  const jumping = sailing || list.some((m) => m.card?.scene === 'jump');
  // las bahías ya construidas (hangarPieces): con dos, la 1.ª al nivel 1 y la 2.ª al 3; con cuatro, una por nivel
  const open = P.bays.filter((_, i) => hangarLv >= (P.bays.length === 2 ? [1, 3][i] : i + 1));
  let inBay = 0;
  list.slice(0, SLOTS.length).forEach((m, i) => {
    const c = m.card, name = upper(m.name), sc = c?.scene;
    // con el Hangar construido, quien cambia de casco está dentro, entre los brazos
    if (sc === 'refit' && open.length) {
      const k = inBay++, b = open[k % open.length], x = b.x + b.w / 2 - 14 + (Math.floor(k / open.length) % 2 ? -40 : 0), y = b.y + b.h / 2 + DY;
      out.push(`<g class="fs-esc">${ship(c.refit?.from || c.hull, x, y, 0.17, false)}${ship(c.refit?.to || c.hull, x + 28, y, 0.17, false, 0.4)}</g>`);
      who.hangar.push(m.name);
      return;
    }
    const [x, y] = (jumping ? CLOSE : SLOTS)[i];
    if (sc === 'home' || sc === 'jump') { out.push(`<g class="fs-esc">${ship(c.hull, x, y)}</g>${nameTag(x, y, name)}`); who.escort.push(m.name); return; }
    const sub = sc === 'away' ? 'DE MISIÓN' : sc === 'orbit' ? 'EN EL CAPÍTULO' : sc === 'refit' ? 'EN EL MUELLE' : '';
    out.push(`${emptySlot(x, y)}${nameTag(x, y, name, sub)}`);
    who.away.push(m.name);
  });
  return { svg: out.join(''), who };
}

const listTxt = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a.at(-1) : a[0]);
function ariaOf(name, st, f, lv, who, bound, jump) {
  const n = `Nave insignia ${name}`;
  if (st.kind === 'project') return `${n}: proyecto, aún sin empezar`;
  if (st.kind === 'build') return `${n}: en construcción en el astillero del Sistema Madre, etapa ${FLAGSHIP_BUILD[st.stage].name.toLowerCase()}`;
  const rooms = FLAG_ROOM_IDS.map((k) => `${FLAGSHIP_ROOMS[k].name} nivel ${lv[k]}`).join(', ');
  if (st.kind === 'transit' && bound === HOME) return `${n}: en el astillero del Sistema Madre, esperando a la alianza; ${rooms}`;
  if (st.kind === 'transit') return `${n}: de camino ${bound ? sysPrep(sysOf(bound), 'a') : 'a la alianza'}; ${rooms}`;
  const parts = [`${n}${jump ? `, saltando ${sysPrep(sysOf(jump.to), 'a')}` : ''}: ${rooms}`];
  if (who.escort.length) parts.push(`escoltándola, ${who.escort.length > 1 ? 'las naves' : 'la nave'} de ${listTxt(who.escort)}`);
  if (who.hangar.length) parts.push(`en el hangar, la de ${listTxt(who.hangar)}`);
  if (who.away.length) parts.push(`fuera, la de ${listTxt(who.away)}`);
  return parts.join('; ');
}

// El dibujo entero. `f`: la nave insignia de la foto ({hull, launchedAt, arrivesAt, bound, rooms}).
// `name`: el nombre que se enseña; `escort`: [{name, card}]; `id`: el sufijo de los ids.
// `jump`: el salto de la alianza en curso ({to}, core/flagship.js flagJump), con la nave ya con ella.
// `system`: el sistema donde está (o al que va), para el planeta de la esquina; null si no toca.
export function flagshipArt(f, { name = '', escort = [], jump = null, system = null, now = Date.now(), id = 'fs' } = {}) {
  const hull = Object.hasOwn(PARTS, f?.hull) ? f.hull : 'lanza', P = PARTS[hull], st = flagStage(f, now);
  const sail = st.kind === 'here' && jump?.to ? jump : null;   // de camino o en obra no cuenta
  const planet = system && !sail ? cornerPlanet(system, id) : '';   // en el salto no se ve el sistema
  // botada con destino el Sistema Madre: no viaja, espera a la alianza en el astillero (core/flagship.js, flagWaits)
  const waits = st.kind === 'transit' && f.bound === HOME;
  const lv = lvsOf(f);
  const done = st.kind === 'project' ? 0 : st.kind === 'build' ? st.stage : 4;   // etapas terminadas
  const part = (p, n) => (done >= n ? p.shape + p.deco : ghost(p.shape));
  const launched = done >= 4;
  const body = [
    launched ? P.engines.glow : '',
    part(P.engines, 3),
    part(P.hull, 2),
    part(P.keel, 1),
    launched ? FLAG_ROOM_IDS.map((k) => roomSvg(k, P.rooms[k], lv[k], FLAGSHIP_ROOMS[k].mc.length, FLAGSHIP_ROOMS[k].name)).join('') : '',
    launched ? P.systems : '',
  ].join('');
  const tagTxt = st.kind === 'project' ? 'PROYECTO' : st.kind === 'build' ? `EN CONSTRUCCIÓN · ${FLAGSHIP_BUILD[st.stage].name.toUpperCase()}` : waits ? 'EN EL ASTILLERO · ESPERA A LA ALIANZA' : st.kind === 'transit' ? `DE CAMINO${f.bound ? ' ' + upper(sysPrep(sysOf(f.bound), 'a')) : ''}` : sail ? `SALTANDO ${upper(sysPrep(sysOf(sail.to), 'a'))}` : '';
  const esc = st.kind === 'here' ? escortSvg(P, escort, lv.hangar, !!sail) : { svg: '', who: { escort: [], hangar: [], away: [] } };
  const aria = ariaOf(name || 'sin nombre', st, f, lv, esc.who, f?.bound, sail);
  const moving = (st.kind === 'transit' && !waits) || !!sail;   // letrero cian; de camino, estelas; en el salto, el túnel
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FLAG_W} ${FLAG_H}" width="${FLAG_W}" height="${FLAG_H}" role="img" aria-label="${escapeHtml(aria)}" data-hull="${hull}" data-stage="${st.kind}">
${DEFS}<rect width="${FLAG_W}" height="${FLAG_H}" fill="#060b14"/>${stars()}
${planet}
${st.kind === 'build' ? `<g transform="translate(0 ${DY})">${scaffold(P.span)}</g>` : ''}${moving && !sail ? `<g transform="translate(0 ${DY})">${streaks()}</g>` : ''}${sail ? jumpTunnel() : ''}
<g transform="translate(0 ${DY})">${body}</g>
${esc.svg}
${tagTxt ? `<text x="${FLAG_W / 2}" y="30" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="15" letter-spacing="3" fill="${moving ? '#67e8f9' : AMB}">${tagTxt}</text>` : ''}
</svg>`;
  return withId(svg, id);
}

// La nave como holograma, para el Puente (ui/bridge-art.js): las mismas piezas en trazos de luz,
// con las salas a su nivel y lo que falta en discontinuo, sin letreros ni escolta. Va en las
// coordenadas del casco (FLAG_W de ancho, centrado en y=220), sin <svg>. `id`: sufijo de los ids.
const bare = (s) => s.replace(/<text[\s\S]*?<\/text>|<ellipse[^>]*sootG[^>]*>/g, '').replace(ATTRS, '');
export function flagHolo(f, id = 'fh') {
  const P = PARTS[Object.hasOwn(PARTS, f?.hull) ? f.hull : 'lanza'], lv = lvsOf(f);
  const body = ['engines', 'hull', 'keel'].map((k) => bare(P[k].shape + P[k].deco)).join('');
  const rooms = FLAG_ROOM_IDS.map((k) => P.rooms[k].pieces.map((p) => (lv[k] >= p.min ? `<g stroke-opacity="1">${bare(p.shape + p.deco)}</g>`
    : `<g class="fs-holo-off" fill="none" stroke-opacity=".45" stroke-dasharray="${DASH}">${bare(p.shape)}</g>`)).join('')).join('');
  return withId(`<g fill="${A}" fill-opacity=".07" stroke="${GL}" stroke-width="2.4" stroke-opacity=".75">${body}${rooms}</g>`, id);
}

/* ---------- las miniaturas de las salas (las tarjetas de la vista) ---------- */
const ICONS = {
  hangar: (on) => `<rect x="10" y="18" width="44" height="28" rx="3" fill="${on ? '#070d18' : 'none'}" stroke="${A}" stroke-width="2"/><path d="M18 18 L18 26 L26 26 M46 18 L46 26 L38 26" stroke="#3f7f96" stroke-width="2" fill="none"/>`,
  // un módulo con ventanas cálidas
  academy: (on) => `<rect x="11" y="16" width="42" height="28" rx="4" fill="${on ? '#13283c' : 'none'}" stroke="${GL}" stroke-width="2"/>${on ? warmRows(11, 16, 42, 28) : ''}`,
  // un telescopio en su trípode, apuntando a dos estrellas
  nav: (on) => `<g transform="rotate(-28 30 32)"><rect x="12" y="27" width="30" height="10" rx="3" fill="${on ? '#16273f' : 'none'}" stroke="${A}" stroke-width="2"/><rect x="40" y="24" width="6" height="16" rx="1.5" fill="${on ? '#0e2233' : 'none'}" stroke="${A}" stroke-width="2"/></g>
  <path d="M28 36 L22 46 M28 36 L34 46" stroke="#3f7f96" stroke-width="2" fill="none"/>${on ? `<g fill="${GL}"><path d="M52 10 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 Z"/><circle cx="44" cy="8" r="1.3"/></g>` : ''}`,
  bridge: (on) => `<rect x="14" y="20" width="36" height="24" rx="5" fill="${on ? '#1b2c47' : 'none'}" stroke="${A}" stroke-width="2"/><rect x="36" y="26" width="10" height="12" rx="2" fill="${GL}" fill-opacity="${on ? 0.4 : 0}"/>`,
};
// La miniatura de una sala con su nivel en puntitos; a nivel 0, en trazos discontinuos.
export function roomThumb(room, lv, size = 48) {
  const max = FLAGSHIP_ROOMS[room]?.mc.length || 3, l = Math.max(0, Math.min(max, Math.floor(+lv || 0)));
  const icon = ICONS[room] || ICONS.bridge;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect width="64" height="64" rx="10" fill="#0a0f1a"/>${l ? icon(true) : ghost(icon(false))}${pips(32, 52, l, max)}</svg>`;
}

// Para la vista: el nombre del casco elegido.
export const flagHullName = (hull) => FLAGSHIP_HULLS[hull]?.name || '';
