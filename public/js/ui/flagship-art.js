/* El dibujo de la nave insignia (docs/plan-nave-insignia.md, fase 4). Vista desde arriba, con la
 * proa a la derecha, en un lienzo de FLAG_W × FLAG_H que la vista enseña en una ventana con scroll
 * (fase 5). Los tres cascos van en ui/flagship-hulls.js y sus piezas, en ui/flagship-kit.js; aquí
 * se montan según la etapa y los niveles, con la escolta, el salto y el holograma del Puente.
 *
 * - Durante la obra, cada etapa terminada pone su parte: la quilla, el casco, los motores
 *   (apagados) y los sistemas (luces, ventanas y torretas). Lo que falta va en trazos discontinuos
 *   cian, y la obra lleva andamios ámbar. Antes de aportar nada, todo es «PROYECTO».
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
import { A, AMB, GL, KIT_DEFS, WARM, join } from './flagship-kit.js';
import { HULL_IDS, hullParts } from './flagship-hulls.js';
import { cornerPlanet } from './scene-art.js';

export const FLAG_W = 1600, FLAG_H = 520;
const DY = FLAG_H / 2;                      // el eje de la nave (y=0 en sus piezas), a media altura
const C = { F: '#16243b', S: A, L: '#2a4c68', G: GL };   // los colores de las naves de la escolta
// Lo que falta: sin relleno y en trazos discontinuos.
const GHOST = `fill="none" stroke="${A}" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="7 6"`;
const DASH = '7 6';
const ATTRS = /\s(fill|fill-opacity|stroke|stroke-width|stroke-opacity|stroke-dasharray|stroke-linejoin)="[^"]*"/g;
// La silueta de unas piezas, en trazos discontinuos: quita los colores y deja que hereden los del grupo.
const ghost = (shape) => `<g class="fs-ghost" ${GHOST}>${shape.replace(ATTRS, '')}</g>`;

const label = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13" letter-spacing="2.5" fill="#67e8f9" stroke="#060b14" stroke-width="4" paint-order="stroke">${t}</text>`;
// Una nave de jugador (miniatura del juego), mirando a la derecha, centrada en x,y.
export function ship(id, x, y, s = 0.28, glow = true, op = 1) {
  let art = (HULL_THUMB[id] || HULL_THUMB.faro).replace(/"([FSLG])"/g, (_, k) => `"${C[k]}"`);
  // Algunas miniaturas cierran un <g> que no abren (en HTML no importa; en un .svg sí).
  const extra = (art.match(/<\/g>/g) || []).length - (art.match(/<g[ >]/g) || []).length;
  if (extra > 0) art = '<g>'.repeat(extra) + art;
  return `${glow ? `<ellipse class="fs-glow" cx="${x - 150 * s - 10}" cy="${y}" rx="16" ry="5" fill="url(#exhG)"/>` : ''}<g transform="translate(${x} ${y}) rotate(90) scale(${s}) translate(-150 -150)"${op < 1 ? ` opacity="${op}"` : ''}>${art}</g>`;
}
// Filas de ventanas cálidas, para la miniatura de la Academia.
function warmRows(x, y, w, h) {
  let r = '';
  for (let wy = y + 5; wy + 3.5 <= y + h - 4; wy += 8) for (let wx = x + 6; wx + 6 <= x + w - 5; wx += 10) r += `<rect x="${wx}" y="${wy}" width="6" height="3.5" rx=".8"/>`;
  return `<g fill="${WARM}" fill-opacity=".75">${r}</g>`;
}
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
  <radialGradient id="exhG"><stop offset="0" stop-color="#cffafe"/><stop offset=".4" stop-color="#22d3ee" stop-opacity=".6"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
  ${KIT_DEFS}
</defs>`;
const partsOf = (hull) => hullParts(HULL_IDS.includes(hull) ? hull : 'lanza');
export const FLAG_ROOM_IDS = Object.keys(FLAGSHIP_ROOMS);

// El nivel de cada sala, dentro de lo que admite.
const lvsOf = (f) => Object.fromEntries(FLAG_ROOM_IDS.map((k) => [k, Math.max(0, Math.min(FLAGSHIP_ROOMS[k].mc.length, Math.floor(+f?.rooms?.[k]?.lv || 0)))]));
// Los ids de los degradados y recortes, con el sufijo del dibujo.
const withId = (svg, id) => svg.replace(/(id="|url\(#)(hullG|exhG|fsTun[GFS]\d?|clipK\d+|fk[A-Z][A-Za-z0-9]*)\b/g, `$1$2-${id}`);

// Dónde está cada sala en el dibujo: la x de su centro, para que la vista desplace la ventana hasta ella.
export const roomAnchor = (hull, room) => (HULL_IDS.includes(hull) ? hullParts(hull).rooms[room]?.to[0] : null) ?? FLAG_W / 2;

// Los niveles de una sala, en puntitos bajo su etiqueta.
const pips = (x, y, lv, max) => `<g>${Array.from({ length: max }, (_, i) => `<rect x="${x - max * 5 + i * 10 + 1}" y="${y}" width="7" height="4" rx="1" ${i < lv ? `fill="${A}"` : `fill="none" stroke="${A}" stroke-opacity=".5" stroke-dasharray="2 2"`}/>`).join('')}</g>`;
function roomSvg(k, r, lv, max, name) {
  const parts = r.pieces.map((p) => (lv >= p.min ? p.shape + p.deco : ghost(p.shape))).join('');
  const [x, y] = r.at, [tx, ty] = r.to;
  // la línea va del letrero (de sus puntitos, si está encima de la sala) a la sala
  const lead = `<path class="fs-lead" d="M${x} ${y < ty ? y + 12 : y - 15}L${tx} ${ty}" stroke="${A}" stroke-opacity=".7" stroke-width="1.2"/><circle cx="${tx}" cy="${ty}" r="2.6" fill="${A}"/>`;
  return `<g class="fs-room" data-room="${k}">${parts}${lead}${label(x, y, name.toUpperCase())}${pips(x, y + 6, lv, max)}</g>`;
}
// Andamios ámbar de la obra, a lo largo de la nave.
function scaffold([x0, x1]) {
  const xs = []; for (let x = x0; x <= x1; x += 110) xs.push(x);
  return `<g class="fs-scaffold" stroke="${AMB}" stroke-opacity=".45" stroke-width="1.6" fill="none">
  <path d="M${x0} -172 L${x1} -172 M${x0} 172 L${x1} 172 M${x0} -190 L${x1} -190 M${x0} 190 L${x1} 190"/>
  <path d="${xs.map((x) => `M${x} -194 L${x} -168 M${x} 168 L${x} 194`).join(' ')}"/>
  <path d="${xs.slice(0, -1).map((x) => `M${x} -190 L${x + 110} -172 M${x} 190 L${x + 110} 172`).join(' ')}" stroke-opacity=".25"/></g>`;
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
export const TUN_X = FLAG_W, TUN_Y = DY;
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
const streaks = () => `<g stroke="${A}" stroke-opacity=".18" stroke-width="1.4">${[-130, -70, 70, 130, -190, 190].map((y, i) => `<path d="M${20 + i * 14} ${y} L${120 + i * 30} ${y}"/>`).join('')}</g>`;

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
  const hull = HULL_IDS.includes(f?.hull) ? f.hull : 'lanza', P = partsOf(hull), st = flagStage(f, now);
  const sail = st.kind === 'here' && jump?.to ? jump : null;   // de camino o en obra no cuenta
  const planet = system && !sail ? cornerPlanet(system, id) : '';   // en el salto no se ve el sistema
  // botada con destino el Sistema Madre: no viaja, espera a la alianza en el astillero (core/flagship.js, flagWaits)
  const waits = st.kind === 'transit' && f.bound === HOME;
  const lv = lvsOf(f);
  const done = st.kind === 'project' ? 0 : st.kind === 'build' ? st.stage : 4;   // etapas terminadas
  const part = (p, n) => (done >= n ? p.shape + p.deco : ghost(p.shape));
  const launched = done >= 4;
  const body = [
    launched ? P.glow : '',
    part(done >= 2 ? P.keel : join(P.keel, P.frame), 1),
    part(P.engines, 3),
    part(P.hull, 2),
    launched ? P.systems : '',
    launched ? FLAG_ROOM_IDS.map((k) => roomSvg(k, P.rooms[k], lv[k], FLAGSHIP_ROOMS[k].mc.length, FLAGSHIP_ROOMS[k].name)).join('') : '',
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

// La nave como holograma, para el Puente (ui/bridge-art.js): las siluetas de las mismas piezas en
// trazos de luz, sin planchas ni ventanas (a ese tamaño serían ruido), con las salas a su nivel y lo
// que falta en discontinuo, sin letreros ni escolta. Va en las coordenadas del casco (FLAG_W de
// ancho, centrado en y=0), sin <svg>. `id`: sufijo de los ids.
const bare = (s) => s.replace(ATTRS, '');
export function flagHolo(f, id = 'fh') {
  const P = partsOf(f?.hull), lv = lvsOf(f);
  const body = ['engines', 'hull'].map((k) => bare(P[k].shape)).join('') + bare(P.holo || '');
  const rooms = FLAG_ROOM_IDS.map((k) => P.rooms[k].pieces.map((p) => (lv[k] >= p.min ? `<g stroke-opacity="1">${bare(p.shape)}</g>`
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
