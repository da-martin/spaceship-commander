/* El interior del Puente de la nave insignia (docs/plan-nave-insignia.md, «Puente»): una escena
 * que gana una pieza con cada nivel. Solo texto SVG, sin DOM ni partida, para poder probarla con
 * node --test (test/bridge-art.test.js). La pinta ui/flagship-view.js.
 *   nivel 1 — la mesa de mapas: los sistemas, las rutas conocidas y dónde está la alianza;
 *   nivel 2 — la pared de pantallas: una por nave (core/flagship.js, bridgeWall), con más luz;
 *   nivel 3 — el holograma de la nave insignia sobre la mesa, y la sala encendida del todo.
 * Lo que falta va en trazos discontinuos, con el nivel que lo trae. */
import { cardHealth } from '../core/card.js';
import { BRIDGE_SCREENS } from '../core/flagship.js';
import { sysOf, sysPrep } from '../systems.js';
import { escapeHtml } from '../util.js';
import { flagHolo, ship } from './flagship-art.js';
import { cornerPlanet } from './scene-art.js';

export const BRIDGE_W = 1200, BRIDGE_H = 600;
const A = '#4fd0e8', GL = '#9fe7f5';
const OFF = `fill="none" stroke="${A}" stroke-opacity=".4" stroke-width="2" stroke-dasharray="7 7"`;
const text = (x, y, t, { s = 20, f = '#e8fbff', a = 'middle', w = 500 } = {}) => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="'JetBrains Mono',ui-monospace,Menlo,monospace" font-size="${s}" font-weight="${w}" fill="${f}">${escapeHtml(t)}</text>`;
const cut = (t, n) => { const c = [...String(t || '')]; return c.length > n ? c.slice(0, n - 1).join('') + '…' : c.join(''); };

// Dónde está una nave, según su tarjeta (core/card.js). `short`: para la pantalla, sin el destino.
export function whereTxt(card, short = false) {
  switch (card?.scene) {
    case 'home': return sysPrep(sysOf(card.system), 'en');
    case 'away': return 'en misión';
    case 'orbit': return 'en un capítulo';
    case 'jump': return short ? 'saltando' : `saltando ${sysPrep(sysOf(card.to), 'a')}`;
    case 'refit': return card.system === HOME ? 'en el muelle' : 'en el hangar';
    default: return 'sin datos';
  }
}

/* ---------- la mesa de mapas ---------- */
// El sitio de cada sistema en la mesa, en el orden de SYSTEMS (sin el Sistema Madre, en el centro).
const HUB = [600, 474], SPOTS = [[398, 452], [716, 424], [812, 488], [484, 522], [498, 412]];
const spotsOf = (map) => map.nodes.slice(0, SPOTS.length).map((n, i) => ({ ...n, x: SPOTS[i][0], y: SPOTS[i][1] }));
const hereMark = (x, y) => `<path class="br-here" d="M${x} ${y} l-9 -15 h18 Z" fill="#fff"/>`;
const tableTop = (id) => `<path d="M470 520 L440 600 L760 600 L730 520 Z" fill="#0b1424" stroke="#2a4c68" stroke-width="2"/>
  <path d="M250 474 v26 a350 92 0 0 0 700 0 v-26" fill="#101d33" stroke="#3f7f96" stroke-width="2"/>
  <ellipse cx="600" cy="474" rx="350" ry="92" fill="#0c2536" stroke="${A}" stroke-width="3"/><ellipse cx="600" cy="474" rx="334" ry="84" fill="url(#brTable-${id})"/>
  <g fill="none" stroke="${A}" stroke-opacity=".22" stroke-width="1.3"><ellipse cx="600" cy="474" rx="230" ry="58"/><ellipse cx="600" cy="474" rx="120" ry="30"/><path d="M266 474 H934 M600 390 V558 M364 415 L836 533 M836 415 L364 533"/></g>`;
function chart(map) {
  const nodes = spotsOf(map), [hx, hy] = HUB, leg = nodes.find((n) => n.id === map.jump);
  const lit = (n) => n.known || n.done || n.here || n.id === map.jump;
  return `<g fill="none" stroke-width="3">${nodes.map((n) => `<path class="br-route" d="M${hx} ${hy} L${n.x} ${n.y}" ${n.known ? `stroke="${GL}"` : 'stroke="#5f8ea3" stroke-opacity=".8" stroke-dasharray="5 9"'}/>`).join('')}</g>
  <circle cx="${hx}" cy="${hy}" r="9" fill="#fff"/><circle cx="${hx}" cy="${hy}" r="17" fill="none" stroke="${GL}" stroke-width="2"/>${text(hx, hy + 38, 'Sistema Madre')}
  ${nodes.map((n) => `<circle cx="${n.x}" cy="${n.y}" r="8" fill="${lit(n) ? GL : '#0c2536'}" stroke="${lit(n) ? GL : '#7fb0c4'}" stroke-width="2.5"/>${n.done ? `<circle class="br-done" cx="${n.x}" cy="${n.y}" r="16" fill="none" stroke="#fcd34d" stroke-width="3"/>` : ''}${text(n.x, n.y + (n.done ? 36 : 29), n.name, { f: lit(n) ? '#e8fbff' : '#a9c8d5' })}${n.here ? hereMark(n.x, n.y - (n.done ? 20 : 14)) : ''}`).join('')}
  ${map.home ? hereMark(hx, hy - 21) : ''}${leg ? hereMark((hx + leg.x) / 2, (hy + leg.y) / 2 - 6) : ''}`;
}

/* ---------- la pared de pantallas ---------- */
// Se llenan por parejas, una a cada lado de la ventana, de arriba abajo.
const slot = (i) => [i % 2 ? 832 : 28, 44 + Math.floor(i / 2) * 98];
// Los mismos cortes que condBar (ui/systems-list.js).
const BARS = (p) => (p >= 70 ? A : p >= 35 ? '#f59e0b' : '#f87171');
function screen(m, i) {
  const [x, y] = slot(i);
  const frame = (extra) => `<rect x="${x}" y="${y}" width="340" height="86" rx="6" ${extra}/>`;
  if (!m) return `<g class="br-idle">${frame('fill="#081521" stroke="#2f6f86" stroke-width="2"')}<path d="M${x + 150} ${y + 43} h40" stroke="#2f6f86" stroke-width="2"/></g>`;
  const pct = cardHealth(m.card)?.pct ?? null;
  return `<g class="br-screen">${frame(`fill="#0a2030" stroke="${m.me ? '#e8fbff' : A}" stroke-width="2.5"`)}
    ${m.card ? ship(m.card.hull, x + 58, y + 40, 0.27, false) : ''}${text(x + 118, y + 36, cut(m.name, pct == null ? 14 : 10), { s: 24, a: 'start', w: 700 })}${text(x + 118, y + 62, whereTxt(m.card, true), { s: 19, a: 'start', f: '#a5e4f3' })}
    ${pct == null ? '' : `${text(x + 328, y + 36, `${pct} %`, { s: 19, a: 'end', f: pct >= 70 ? '#a5e4f3' : pct >= 35 ? '#fcd34d' : '#fca5a5' })}<path d="M${x + 8} ${y + 78} h324" stroke="${A}" stroke-opacity=".25" stroke-width="2"/><rect x="${x + 8}" y="${y + 76}" width="${(3.24 * pct).toFixed(1)}" height="4" fill="${BARS(pct)}"/>`}</g>`;
}
const wall = (lv, fleet) => Array.from({ length: BRIDGE_SCREENS }, (_, i) => {
  if (lv >= 2) return screen(fleet[i], i);
  const [x, y] = slot(i);
  return `<g class="br-off"><rect x="${x}" y="${y}" width="340" height="86" rx="6" ${OFF}/>${Math.floor(i / 2) === 1 ? text(x + 170, y + 50, 'Pantallas · nivel 2', { f: '#8fb7c6' }) : ''}</g>`;
}).join('');

/* ---------- la sala ---------- */
// Las estrellas de la ventana, repartidas con un azar fijo: no cambian al repintar.
const STARS = (() => { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 60 }, (_, i) => [Math.round(400 + rnd() * 400), Math.round(50 + rnd() * 262), i]); })();
// La ventana de proa: el planeta del sistema (`system`) o, sin él, las estrellas alargadas del viaje.
function porthole(lv, system, id) {
  const sky = system
    ? STARS.map(([x, y, i]) => `<circle cx="${x}" cy="${y}" r="${i % 7 ? 1.2 : 2.2}" fill="#dff6ff" fill-opacity="${(0.35 + (i % 5) * 0.12).toFixed(2)}"/>`).join('')
      + `<g opacity="${lv >= 3 ? 0.55 : 1}"><g transform="translate(446 70) scale(1.9) translate(-57.6 12.4)">${cornerPlanet(system, id)}</g></g>`
    : `<g class="br-warp" stroke="#c7d2fe" stroke-width="1.8" stroke-linecap="round">${STARS.map(([x, y, i]) => { const dx = x - 600, dy = y - 181; return `<path d="M${x} ${y} l${(dx * 0.16).toFixed(1)} ${(dy * 0.16).toFixed(1)}" stroke-opacity="${(0.3 + (i % 5) * 0.12).toFixed(2)}"/>`; }).join('')}</g>`;
  return `<g clip-path="url(#brWin-${id})"><rect x="392" y="44" width="416" height="274" fill="#040914"/>${sky}</g>
  <rect x="392" y="44" width="416" height="274" fill="none" stroke="#3f7f96" stroke-width="7"/>${lv < 3 ? '<path d="M530 44 V318 M670 44 V318" stroke="#24405e" stroke-width="7"/>' : ''}`;
}
const LIGHT = [null,
  { wall: '#0c1526', floor: '#0e1a2c', table: 0.4, strip: 0.25 },
  { wall: '#0f1c31', floor: '#15314a', table: 0.45, strip: 0.5 },
  { wall: '#142a44', floor: '#1d4a63', table: 0.75, strip: 1 }];
const SEEN = ['una mesa de mapas', 'una pared de pantallas con la flota', 'un holograma de la nave insignia'];

// La escena. `lv`: 1–3. `map`: core/flagship.js, bridgeMap. `fleet`: las naves de las pantallas,
// [{name, card, me}]. `flag`: la nave insignia de la foto, y `label`, el letrero del holograma.
// `system`: el que se ve por la ventana (null: viajando). `id`: el sufijo de los ids.
export function bridgeScene({ lv = 1, map, fleet = [], flag = null, label = '', system = null, id = 'br' }) {
  lv = Math.max(1, Math.min(3, Math.floor(+lv || 1)));
  const L = LIGHT[lv], has = SEEN.slice(0, lv);
  const aria = `El interior del Puente a nivel ${lv}: ${has.length > 1 ? `${has.slice(0, -1).join(', ')} y ${has.at(-1)}` : has[0]}`;
  const holo = lv >= 3
    ? `<path d="M490 466 L404 226 H796 L710 466 Z" fill="url(#brBeam-${id})"/><g class="br-holo" transform="translate(600 206) scale(.28 .36) translate(-810 0)">${flagHolo(flag, id)}</g>
  <ellipse cx="600" cy="466" rx="110" ry="26" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/><g stroke="#040914" stroke-width="5" paint-order="stroke">${text(600, 76, label, { s: 21, w: 700 })}</g>`
    : `<g class="br-off"><path d="M520 384 L450 340 M680 384 L750 340" ${OFF}/><path d="M440 300 L500 262 L700 262 L770 300 L700 336 L500 336 Z" fill="#040914" fill-opacity=".72" stroke="${A}" stroke-opacity=".4" stroke-width="2" stroke-dasharray="7 7"/>${text(604, 306, 'Holograma · nivel 3', { f: '#b4d6e2' })}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BRIDGE_W} ${BRIDGE_H}" width="${BRIDGE_W}" height="${BRIDGE_H}" role="img" aria-label="${aria}" data-bridge-lv="${lv}">
<defs>
  <radialGradient id="brTable-${id}"><stop offset="0" stop-color="#2bb3cf" stop-opacity="${L.table}"/><stop offset="1" stop-color="#0c2536" stop-opacity=".2"/></radialGradient>
  <linearGradient id="brFloor-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.floor}"/><stop offset="1" stop-color="#070d18"/></linearGradient>
  <linearGradient id="brBeam-${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${A}" stop-opacity=".5"/><stop offset="1" stop-color="${A}" stop-opacity=".02"/></linearGradient>
  <clipPath id="brWin-${id}"><rect x="392" y="44" width="416" height="274"/></clipPath>
</defs>
<rect width="1200" height="600" fill="${L.wall}"/><rect y="356" width="1200" height="244" fill="url(#brFloor-${id})"/>
<g stroke="#3f7f96" stroke-opacity=".28" stroke-width="1.5">${[-900, -560, -260, 0, 260, 560, 900].map((d) => `<path d="M${600 + d * 0.55} 356 L${600 + d * 1.4} 600"/>`).join('')}<path d="M0 392 H1200 M0 446 H1200 M0 526 H1200"/></g>
<rect width="1200" height="26" fill="#0a1220"/><path d="M40 26 H1160" stroke="${lv >= 3 ? '#dffaff' : A}" stroke-width="${lv >= 3 ? 6 : 3}" stroke-opacity="${L.strip}"/>
<rect y="344" width="1200" height="12" fill="#1b2c47" stroke="#2a4c68"/>${lv >= 3 ? `<path d="M0 350 H1200" stroke="${GL}" stroke-width="3" stroke-opacity=".7"/>` : ''}
${porthole(lv, system, id)}
${wall(lv, fleet)}
${tableTop(id)}
${holo}
${chart(map)}
</svg>`;
}
