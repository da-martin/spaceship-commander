/* El taller de dibujo de la nave insignia (docs/plan-nave-insignia.md, «El casco»): bloques con
 * volumen, planchas, ventanas, toberas y las piezas de las salas. Los cascos, en
 * ui/flagship-hulls.js; las etapas, la escolta y el salto, en ui/flagship-art.js.
 *
 * El eje de la nave es y=0, con la proa a la derecha. Todo recibe la luz de la misma dirección (L).
 * Cada pieza es {shape, deco}: `shape`, su silueta (lo que se ve en trazos discontinuos mientras
 * falta y lo que enseña el holograma del Puente), y `deco`, el volumen y el detalle.
 *
 * Para que pese poco al pintarla: cientos de planchas o ventanas van en un solo <path>, y no hay
 * filtros ni desenfoques. El azar es fijo (rng): el dibujo sale siempre igual. */
export const A = '#4fd0e8', GL = '#9fe7f5', AMB = '#f59e0b', WARM = '#fcd34d';
const INK = '#040914', VOID = '#01040a';
const L = [-0.42, -0.907];   // de dónde viene la luz: de popa y de arriba

/* ---------- geometría ---------- */
const f = (v) => +v.toFixed(1);
const pts = (P) => P.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
// De la banda de arriba (y<0) a la silueta entera, y de una pieza a su espejo en la otra banda.
export const sym = (top) => [...top, ...top.filter((p) => p[1] !== 0).map(([x, y]) => [x, -y]).reverse()];
export const side = (P, s) => (s < 0 ? P : P.map(([x, y]) => [x, -y]).reverse());
export const both = (fn) => [fn(-1), fn(1)];
// Un rectángulo, con las esquinas achaflanadas `c`.
export const box = (x, y, w, h, c = 0) => (c
  ? [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]
  : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const rng = (seed) => { let r = Math.abs(Math.round(seed * 7919)) + 13; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
const area = (P) => P.reduce((s, [x, y], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * y; }, 0);
const cw = (P) => (area(P) < 0 ? [...P].reverse() : P);
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
// La silueta metida `d` hacia dentro.
export function inset(P0, d) {
  const P = cw(P0), n = P.length, normal = (a, b) => { const l = len(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return P.map((p, i) => {
    const u = normal(P[(i + n - 1) % n], p), v = normal(p, P[(i + 1) % n]), k = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + d * (u[0] + v[0]) / k, p[1] + d * (u[1] + v[1]) / k];
  });
}
// Cuánta luz recibe la pared que va de `a` a `b` (de −1 a 1), y su color.
const lit = (a, b) => { const l = len(a, b); return ((b[1] - a[1]) * L[0] - (b[0] - a[0]) * L[1]) / l; };
const RAMP = [[-1, [7, 13, 24]], [-0.3, [15, 28, 48]], [0.15, [34, 60, 90]], [0.65, [78, 124, 156]], [1, [138, 192, 214]]];
function shade(k) {
  let i = 1; while (i < RAMP.length - 1 && k > RAMP[i][0]) i++;
  const [a, from] = RAMP[i - 1], [b, to] = RAMP[i], t = Math.max(0, Math.min(1, (k - a) / (b - a)));
  return '#' + from.map((v, j) => Math.round(v + (to[j] - v) * t).toString(16).padStart(2, '0')).join('');
}

/* ---------- los colores compartidos ---------- */
const grad = (id, stops, down = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${down ? 0 : 1}" y2="${down ? 1 : 0}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
export const KIT_DEFS = [
  // los techos, del más bajo al más alto
  grad('fkT0', [[0, '#1c304b'], [1, '#0d1829']]), grad('fkT1', [[0, '#28425f'], [0.5, '#1c314d'], [1, '#121f35']]),
  grad('fkT2', [[0, '#365673'], [0.5, '#263f5d'], [1, '#182a44']]), grad('fkT3', [[0, '#4c708d'], [0.5, '#345370'], [1, '#213853']]),
  // tubos, los oscuros y los claros
  grad('fkCyl', [[0, '#24405c'], [0.25, '#7fa9bf'], [0.55, '#2c4a68'], [1, '#0a1424']]), grad('fkTube', [[0, '#3c6078'], [0.25, '#c2e2ec'], [0.55, '#4b728c'], [1, '#14263a']]),
  grad('fkHoop', [[0, '#14253c'], [0.18, '#5f8ba6'], [0.38, '#3a5c79'], [0.75, '#182a44'], [1, '#070e1a']]),
  grad('fkPlume', [[0, '#22d3ee', 0], [0.6, '#22d3ee', 0.3], [1, '#67e8f9', 0.85]], false), grad('fkCore', [[0, '#e6fdff', 0], [0.5, '#cffafe', 0.6], [1, '#ffffff']], false),
  grad('fkBayU', [[0, A, 0], [1, A, 0.5]]), grad('fkBayD', [[0, A, 0.5], [1, A, 0]]),
  grad('fkGlass', [[0, '#f2feff'], [0.5, '#8fe3f3'], [1, '#3a9db4']]), grad('fkBeam', [[0, '#cffafe', 0.4], [1, '#cffafe', 0]], false),
  // las velas, según la banda
  grad('fkSail', [[0, '#0c2436'], [0.55, '#17506a'], [1, '#2f8ba6']]), grad('fkSailD', [[0, '#2f8ba6'], [0.45, '#17506a'], [1, '#0c2436']]),
  '<radialGradient id="fkDome" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#e2f8fd"/><stop offset=".35" stop-color="#7fb7cc"/><stop offset="1" stop-color="#17304a"/></radialGradient>',
].join('');

/* ---------- las piezas del casco ---------- */
let clips = 0;
export const resetKit = () => { clips = 0; };   // antes de cada casco: así sus ids no dependen del orden
const clip = (P, inner) => { const id = `clipK${clips++}`; return `<clipPath id="${id}"><polygon points="${pts(P)}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
export const outline = (P, w = 1.6) => `<polygon points="${pts(P)}" fill="url(#hullG)" stroke="${A}" stroke-width="${w}" stroke-linejoin="round"/>`;
export const join = (...parts) => { const p = parts.flat(); return { shape: p.map((x) => x.shape).join(''), deco: p.map((x) => x.deco).join('') }; };
export const only = (...deco) => ({ shape: '', deco: deco.flat().join('') });

// Las planchas: cuadernas a lo largo, partidas en placas de tonos distintos y simétricas respecto al
// eje (`flat`: sin simetría, para lo que no lo cruza). Un <path> por tono.
function plating(P, seed, { rh = [9, 20], pw = [16, 84], flat = false, op = 1 } = {}) {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const r = rng(seed), tone = { light: '', dark: '', pale: '' }; let all = '', vents = '';
  const plate = (x, y, w, h, q) => { const d = `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`; all += d; if (q < 0.2) tone.light += d; else if (q < 0.42) tone.dark += d; else if (q < 0.52) tone.pale += d; };
  for (let x = x0 - r() * 20; x < x1;) {
    const w = pw[0] + 22 + r() * pw[1];
    for (let y = flat ? y0 : 0; y < (flat ? y1 : Math.max(-y0, y1));) {
      const h = rh[0] + 4 + r() ** 1.5 * rh[1] * 1.7, cut = r() < 0.26 ? 0.3 + r() * 0.4 : 1, q = r(), q2 = r(), grille = r() > 0.86 && w * cut > 30 && h > 12;
      for (const s of flat ? [1] : [1, -1]) {
        const yy = s < 0 ? -y - h : y;
        plate(x, yy, w * cut, h, q); if (cut < 1) plate(x + w * cut, yy, w * (1 - cut), h, q2);
        if (grille) for (let i = 0; i < 6; i++) vents += `M${f(x + 6 + i * 3.4)} ${f(yy + 4)}v${f(Math.min(10, h - 7))}`;
      }
      y += h;
    }
    x += w;
  }
  return clip(P, `<g${op < 1 ? ` opacity="${op}"` : ''}><path d="${tone.light}" fill="#5f8fb0" fill-opacity=".16"/><path d="${tone.dark}" fill="#050b16" fill-opacity=".3"/><path d="${tone.pale}" fill="#8fc4da" fill-opacity=".13"/><path d="${all}" fill="none" stroke="#050b15" stroke-opacity=".5" stroke-width="1"/><path d="${vents}" stroke="#050b15" stroke-opacity=".8" stroke-width="1.6"/></g>`);
}
// Un bloque con volumen: su sombra (`h`: lo alto que está), las paredes en bisel (`b`) según la
// luz, el techo (`t`: 0–3, del más bajo al más alto) y sus planchas (`seed`; sin él, liso).
export function slab(P0, { b = 6, h = 0, t = 1, seed = 0, rim = 0, plates } = {}) {
  const P = cw(P0), top = inset(P, b), n = P.length; let walls = '', edge = '';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, k = lit(P[i], P[j]), c = shade(k * 0.82 - 0.04);
    if (len(P[i], P[j]) > 0.3) walls += `<polygon points="${pts([P[i], P[j], top[j], top[i]])}" fill="${c}" stroke="${c}" stroke-width=".6"/>`;
    if (k > 0.25) edge += `M${f(top[i][0])} ${f(top[i][1])}L${f(top[j][0])} ${f(top[j][1])}`;
  }
  const deco = `${h ? `<polygon points="${pts(P)}" transform="translate(${f(h * 0.4)} ${f(h)})" fill="${VOID}" fill-opacity=".34" stroke="${VOID}" stroke-opacity=".34" stroke-width="6" stroke-linejoin="round"/>` : ''}<polygon points="${pts(P)}" fill="#0b1526"/>${walls}<polygon points="${pts(top)}" fill="url(#fkT${t})"/>${seed ? plating(top, seed, plates) : ''}<path d="${edge}" stroke="#b9e6f2" stroke-opacity=".55" fill="none"/><polygon points="${pts(P)}" fill="none" stroke="${rim ? A : INK}" stroke-width="${rim || 1}" stroke-linejoin="round"/>`;
  return { shape: outline(P), deco };
}
// Las ventanas de las paredes de un bloque, en racimos: solo en los tramos que cumplen `keep`
// (por su punto medio), para no dibujarlas donde otra pieza lo tapa.
export function windows(P0, b, seed, keep = () => true, op = 0.8) {
  const P = inset(P0, b * 0.52), r = rng(seed + 5), n = P.length; let d = '', pen = false; const dash = [];
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n];
    if (!keep((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) { pen = false; continue; }
    d += `${pen ? '' : `M${f(p[0])} ${f(p[1])}`}L${f(q[0])} ${f(q[1])}`; pen = true;
  }
  for (let i = 0; i < 7; i++) { const m = 2 + Math.floor(r() * 6); for (let j = 0; j < m; j++) dash.push(f(1.8 + r() * 1.6), j < m - 1 ? 2.6 : f(16 + r() * 62)); }
  return `<path class="fs-win-row" d="${d}" fill="none" stroke="${GL}" stroke-opacity="${op}" stroke-width="${b > 7 ? 1.7 : 1.3}" stroke-dasharray="${dash.join(' ')}"/>`;
}
// Una zanja: un hueco oscuro lleno de maquinaria y luces.
export function trench(x, y, w, h, seed, dens = 1) {
  const r = rng(seed); let a = '', b = '', c = '';
  for (let i = Math.round(w * h / 130 * dens); i > 0; i--) {
    const ww = 3 + r() * 16, hh = 2 + r() * 6, xx = f(x + r() * w), yy = f(y + r() * h);
    a += `M${xx} ${yy}h${f(ww)}v${f(hh)}h${f(-ww)}Z`; b += `M${xx} ${yy}h${f(ww)}`; if (r() < 0.4) c += `M${f(xx + 2)} ${f(yy + hh / 2)}h1.8`;
  }
  const P = box(x, y, w, h);
  return `<polygon points="${pts(P)}" fill="#050a14"/>${clip(P, `<path d="${a}" fill="#1a2f4a" stroke="${INK}" stroke-width=".7"/><path d="${b}" stroke="#6ea5bf" stroke-opacity=".6" stroke-width=".9"/><path d="${c}" stroke="${GL}" stroke-width="1.6"/>`)}<polygon points="${pts(P)}" fill="none" stroke="${VOID}" stroke-width="2"/>`;
}
export const paint = (P, op = 0.45) => `<polygon points="${pts(P)}" fill="${AMB}" fill-opacity="${op}"/>`;
export const dots = (list) => `<g fill="${GL}">${list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>`;
// La matrícula: una placa con el número.
export const plaque = (x, y, w, h, t, size) => `<rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${w}" height="${h}" rx="2" fill="#1f3550" stroke="${INK}"/><text x="${x + 1.5}" y="${f(y + size * 0.36)}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="${size}" letter-spacing="3" fill="#b4d6e2" fill-opacity=".7">${t}</text>`;
// Una torreta pesada, con `n` cañones a proa.
export function turret(x, y, s = 1, n = 3) {
  const guns = Array.from({ length: n }, (_, i) => { const yy = (i - (n - 1) / 2) * 5.4 * s; return `M${f(6 * s)} ${f(yy)}h${f(22 * s)}`; }).join('');
  const P = [[-10, -6], [-5, -10], [6, -8], [10, -4], [10, 4], [6, 8], [-5, 10], [-10, 6]].map(([u, v]) => [u * s, v * s]);
  return `<g transform="translate(${x} ${y})"><ellipse cx="${f(3 * s)}" cy="${f(5 * s)}" rx="${f(15 * s)}" ry="${f(13 * s)}" fill="${VOID}" fill-opacity=".5"/><circle r="${f(13 * s)}" fill="#13233a" stroke="#5f91ab"/><path d="${guns}" stroke="${INK}" stroke-width="${f(4.6 * s)}"/><path d="${guns}" stroke="#6f9db6" stroke-width="${f(2.8 * s)}"/><polygon points="${pts(P)}" fill="url(#fkT3)" stroke="${INK}"/></g>`;
}
// Los motores: [x de la boca, y, alto, largo de la campana, largo de la llama]. La campana se mete
// bajo la popa. `glow` (las llamas) solo se dibuja con la nave botada.
export function engines(list) {
  const bell = ([x, y, h, w]) => { const r = h / 2; return `<path class="fs-bell" d="M${x} ${f(y - r)}L${f(x + w * 0.55)} ${f(y - r * 0.72)}L${x + w} ${f(y - r * 0.8)}V${f(y + r * 0.8)}L${f(x + w * 0.55)} ${f(y + r * 0.72)}L${x} ${f(y + r)}Z" fill="url(#fkCyl)" stroke="${INK}" stroke-width="1.2"/>`; };
  const rings = ([x, y, h, w]) => { const r = h / 2; return `<path d="${[[0.2, 0.9], [0.4, 0.8], [0.7, 0.74]].map(([k, q]) => `M${f(x + w * k)} ${f(y - r * q)}V${f(y + r * q)}`).join('')}" stroke="${INK}" stroke-opacity=".65" stroke-width="1.4"/><ellipse cx="${x + 1}" cy="${y}" rx="${f(Math.max(3, h * 0.1))}" ry="${f(r * 0.94)}" fill="#0e2a3a" stroke="#3f7f96" stroke-width="1.6"/>`; };
  const flame = ([x, y, h, , l]) => {
    const r = h / 2, tongue = (w0, w1, q, tip, id) => `<path d="M${x + 6} ${f(y - r * w0)}Q${f(x - l * q)} ${f(y - r * w1)} ${f(x - l * tip)} ${y}Q${f(x - l * q)} ${f(y + r * w1)} ${x + 6} ${f(y + r * w0)}Z" fill="url(#${id})"/>`;
    return `<g class="fs-glow">${tongue(0.86, 0.7, 0.45, 1, 'fkPlume')}${tongue(0.45, 0.3, 0.3, 0.62, 'fkCore')}<ellipse cx="${x}" cy="${y}" rx="${f(r * 1.5)}" ry="${f(r * 1.25)}" fill="url(#exhG)" opacity=".55"/></g>`; };
  const hot = ([x, y, h]) => `<ellipse cx="${x + 1}" cy="${y}" rx="${f(Math.max(3, h * 0.1))}" ry="${f(h * 0.47)}" fill="#e6fdff" stroke="#22d3ee" stroke-width="2"/>`;
  return { shape: list.map(bell).join(''), deco: list.map(rings).join(''), glow: list.map(flame).join(''), hot: list.map(hot).join('') };
}
// Un radiador: una aleta de láminas inclinadas.
export function fin(P, slope) {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), dy = (x1 - x0) * slope; let d = '';
  for (let y = Math.min(...ys) - Math.abs(dy); y < Math.max(...ys) + Math.abs(dy); y += 8) d += `M${x0} ${f(y)}L${x1} ${f(y + dy)}`;
  const s = slab(P, { b: 3, t: 0 });
  return { shape: s.shape, deco: s.deco + clip(inset(P, 4), `<path d="${d}" stroke="#6fb0c9" stroke-opacity=".34" stroke-width="1.5"/>`) };
}

// Una silueta curva: pasa por los puntos `P` (Catmull-Rom), con `n` tramos entre cada dos.
export function smooth(P, n = 4) {
  const out = [], at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3);
      out.push([q(0), q(1)]);
    }
  }
  return [...out, P.at(-1)];
}
// Una vela solar entre su palo (de `a`, en el casco, a `b`, la punta) y la baluma (de `d` a `c`):
// `n` paños a lo largo y `m` cuarteles, con la verga y los sables.
export function sail([a, b, c, d], s, n = 5, m = 6) {
  const T = (P) => side(P, s), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const at = (u, v) => { const p = mix(mix(a, b, v), mix(d, c, v), u); return [p[0], p[1] * (s < 0 ? 1 : -1)]; };
  const seg = (p, q) => `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
  const P = T([a, b, c, d]); let cells = '', hi = '', grid = '', bat = '';
  const r = rng(a[0] + 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const q = [at((i + 0.08) / n, (j + 0.07) / m), at((i + 0.92) / n, (j + 0.07) / m), at((i + 0.92) / n, (j + 0.93) / m), at((i + 0.08) / n, (j + 0.93) / m)];
    const p = `M${q.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`, k = r();
    if (k < 0.28) hi += p; else if (k > 0.72) cells += p;
  }
  for (let i = 1; i < n; i++) grid += seg(at(i / n, 0), at(i / n, 1));
  for (let j = 1; j < m; j++) bat += seg(at(0, j / m), at(1, j / m));
  const up = s < 0 ? '' : 'D';
  return { shape: outline(P),
    deco: `<polygon points="${pts(P)}" transform="translate(5 11)" fill="${VOID}" fill-opacity=".4"/><polygon points="${pts(P)}" fill="url(#fkSail${up})"/><path d="${cells}" fill="#050b16" fill-opacity=".3"/><path d="${hi}" fill="${GL}" fill-opacity=".13"/><path d="${grid}" stroke="#050b15" stroke-opacity=".75" stroke-width="1.6"/><path d="${bat}" stroke="#050b15" stroke-width="4"/><path d="${bat}" stroke="#7fb2ca" stroke-width="1.8"/><polygon points="${pts(P)}" fill="none" stroke="${A}" stroke-width="1.4" stroke-linejoin="round"/><path d="${seg(at(0, 0), at(0, 1.02))}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="${seg(at(0, 0), at(0, 1.02))}" stroke="#6f9db6" stroke-width="6.5" stroke-linecap="round"/><path d="${seg(at(0, 0), at(0, 1.02))}" stroke="#c2e2ec" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round" transform="translate(-1 -1.4)"/>` };
}
// Un depósito a presión, a lo largo de la nave, con sus zunchos.
export function tank(x, y, l, h) {
  const r = f(h * 0.42), body = `<rect x="${x}" y="${f(y - h / 2)}" width="${l}" height="${h}" rx="${r}"`;
  return { shape: `${body} fill="url(#fkCyl)" stroke="${A}" stroke-width="1.2"/>`,
    deco: `<rect x="${x + 3}" y="${f(y - h / 2 + 7)}" width="${l}" height="${h}" rx="${r}" fill="${VOID}" fill-opacity=".45"/>${body} fill="url(#fkCyl)" stroke="${INK}" stroke-width="1.2"/><path d="${[0.2, 0.5, 0.8].map((k) => `M${f(x + l * k)} ${f(y - h / 2)}v${h}`).join('')}" stroke="${INK}" stroke-width="6"/><path d="${[0.2, 0.5, 0.8].map((k) => `M${f(x + l * k)} ${f(y - h / 2)}v${h}`).join('')}" stroke="#5f91ab" stroke-width="3"/>` };
}

/* ---------- las piezas de las salas: [{min, shape, deco}], una por nivel ---------- */
const levels = (...parts) => parts.map((p, i) => ({ min: i + 1, ...p }));
export { levels };
// El Hangar, en cinco niveles: con dos bahías, cada una y luego sus brazos; con cuatro, una por
// nivel. El quinto enciende los focos. Cada bahía: {x, y, w, h, s}, con `s` la banda a la que se
// abre (−1 hacia arriba, 1 hacia abajo).
const inner = (b) => (b.s < 0 ? b.y + b.h : b.y);
const bay = (b) => {
  const { x, y, w, h, s } = b, i = inner(b);
  return { shape: `<rect class="fs-bay" x="${x}" y="${y}" width="${w}" height="${h}" fill="#03070f" stroke="${A}" stroke-width="1.6"/>`,
    deco: `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="3" fill="#2b4763" stroke="${INK}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#03070f"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#fkBay${s < 0 ? 'U' : 'D'})"/><path d="${[0.25, 0.5, 0.75].map((k) => `M${f(x + w * k)} ${i + s * 7}V${i + s * (h - 2)}`).join('')}" stroke="${GL}" stroke-opacity=".4" stroke-dasharray="5 4"/><path d="M${x + 3} ${i + s * 3}h${w - 6}" stroke="${AMB}" stroke-opacity=".8" stroke-width="3" stroke-dasharray="6 4"/><path d="M${x - 2} ${s < 0 ? y - 3 : y + h + 3}h${w + 4}" stroke="${A}" stroke-width="2"/>` };
};
const arms = (b) => { const i = inner(b), d = b.s * b.h * 0.5; return { shape: `<path d="M${b.x + 12} ${i}v${d}h13M${b.x + b.w - 12} ${i}v${d}h-13" fill="none" stroke="#7fb2ca" stroke-width="2.4"/>`, deco: '' }; };
export function hangar(bays) {
  const steps = bays.length === 2 ? [bay(bays[0]), arms(bays[0]), bay(bays[1]), arms(bays[1])] : bays.map((b) => { const p = bay(b); return { shape: p.shape, deco: p.deco + arms(b).shape }; });
  const lamp = (b, k) => `M${f(b.x + b.w * k - 4)} ${inner(b) + b.s * 8}h8`;
  return levels(...steps, { shape: `<path d="${bays.map((b) => [0.12, 0.37, 0.63, 0.88].map((k) => lamp(b, k)).join('')).join('')}" fill="none" stroke="#e8fbff" stroke-width="3"/>`,
    deco: bays.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#fkBay${b.s < 0 ? 'U' : 'D'})" opacity=".45"/>`).join('') });
}
// La Academia: módulos con filas de ventanas cálidas. Es la única sala con luz cálida.
const warmDash = (seed) => { const r = rng(seed); return Array.from({ length: 14 }, (_, i) => f(i % 2 ? 2 + r() * 3.4 : 1.5 + r() * 4)).join(' '); };
export function school(P, seed) {
  const s = slab(P, { b: 4, h: 6, t: 2 }), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); let rows = '';
  for (let y = Math.min(...ys) + 8; y < Math.max(...ys) - 5; y += 6.5) rows += `<path d="M${Math.min(...xs) + 7} ${f(y)}H${Math.max(...xs) - 6}" stroke="${WARM}" stroke-opacity=".9" stroke-width="2.6" stroke-dasharray="${warmDash(seed + y)}"/>`;
  return { shape: s.shape, deco: `${s.deco}${clip(inset(P, 5), `<polygon points="${pts(P)}" fill="${WARM}" fill-opacity=".09"/>${rows}`)}<polygon points="${pts(inset(P, 2))}" fill="none" stroke="${WARM}" stroke-opacity=".45"/>` };
}
// Un anillo de la Academia visto de canto (gira alrededor del eje de la nave).
export function hoop(x, R, w) {
  const rect = `<rect x="${x}" y="${-R}" width="${w}" height="${2 * R}" rx="9"`, joints = Array.from({ length: 11 }, (_, i) => `M${x} ${f(R * Math.sin((i - 5) / 5.6 * Math.PI / 2))}h${w}`).join('');
  return { shape: `${rect} fill="url(#fkHoop)" stroke="${A}" stroke-width="1.6"/>`,
    deco: `<rect x="${x + 5}" y="${9 - R}" width="${w}" height="${2 * R}" rx="9" fill="${VOID}" fill-opacity=".45"/>${rect} fill="url(#fkHoop)" stroke="${A}" stroke-width="1.4"/>${rect} fill="${WARM}" fill-opacity=".05"/><path d="${joints}" stroke="${INK}" stroke-opacity=".75" stroke-width="1.6"/>${[0, 1, 2].map((i) => `<path d="M${x + 5 + i * (w - 10) / 2} ${7 - R}V${R - 7}" stroke="${WARM}" stroke-width="2.4" stroke-dasharray="${i % 2 ? '5 3 4 6 7 3' : '3 4 6 3 4 5'}"/>`).join('')}` };
}
// La Astrometría, en cinco niveles: dos telescopios, un panel de sensores, un interferómetro y un radomo.
export function scope(x, y, l, w) {
  const tube = `<rect x="${x}" y="${f(y - w / 2)}" width="${l}" height="${w}" rx="${f(w * 0.25)}" fill="url(#fkTube)" stroke="${INK}"/><rect x="${x + l - 5}" y="${f(y - w / 2 - 3)}" width="10" height="${w + 6}" rx="2" fill="url(#fkTube)" stroke="${INK}"/>`;
  return { shape: tube, deco: `<rect x="${x + 3}" y="${f(y - w / 2 + 6)}" width="${l}" height="${w}" rx="${f(w * 0.25)}" fill="${VOID}" fill-opacity=".5"/><rect x="${f(x + l * 0.25)}" y="${f(y - w * 0.72)}" width="${f(l * 0.2)}" height="${f(w * 1.44)}" rx="3" fill="#1d3452" stroke="${INK}"/>${tube}<path d="M${f(x + l * 0.18)} ${f(y - w / 2)}v${w}M${f(x + l * 0.55)} ${f(y - w / 2)}v${w}M${f(x + l * 0.6)} ${f(y - w / 2)}v${w}" stroke="${INK}" stroke-opacity=".7" stroke-width="1.5"/><path d="M${x + l + 6} ${f(y - w / 2)}l${f(l * 0.5)} ${f(-w * 0.3)}v${f(w * 1.6)}l${f(-l * 0.5)} ${f(-w * 0.3)}Z" fill="url(#fkBeam)"/><ellipse class="fs-lens" cx="${x + l + 5}" cy="${y}" rx="3" ry="${f(w / 2 + 1)}" fill="#e6fdff"/>` };
}
export function sensors(x, y, w, h) {
  const s = slab(box(x, y, w, h, 3), { b: 2.5, h: 5, t: 0 });
  return { shape: s.shape, deco: `${s.deco}<path d="${Array.from({ length: Math.floor((w - 8) / 6) }, (_, i) => `M${x + 6 + i * 6} ${y + 5}V${y + h - 5}`).join('')}" stroke="${A}" stroke-opacity=".75" stroke-width="3.6" stroke-dasharray="3.6 2.4"/>` };
}
export function inter(x, y, l) {
  const ball = (k, r, fill) => `<circle cx="${f(x + l * k)}" cy="${y}" r="${r}" fill="${fill}"${r > 5 ? ` stroke="${INK}"` : ''}/>`, at = [0.08, 0.36, 0.64, 0.92];
  return { shape: `<rect x="${x}" y="${y - 4}" width="${l}" height="8" rx="4" fill="url(#fkCyl)" stroke="${INK}"/>${at.map((k) => ball(k, 7.5, 'url(#fkDome)')).join('')}`, deco: at.map((k) => ball(k, 2.2, '#e6fdff')).join('') };
}
export const radome = (x, y, r) => ({ shape: `<circle class="fs-radome" cx="${x}" cy="${y}" r="${r}" fill="url(#fkDome)" stroke="${A}" stroke-width="1.6"/>`,
  deco: `<circle cx="${f(x + r * 0.2)}" cy="${f(y + r * 0.4)}" r="${r + 3}" fill="${VOID}" fill-opacity=".5"/><circle cx="${x}" cy="${y}" r="${r + 4}" fill="#14263d" stroke="#6ea5bf"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#fkDome)" stroke="${INK}"/><path d="M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}M${f(x - r * 0.7)} ${f(y - r * 0.7)}l${f(r * 1.4)} ${f(r * 1.4)}M${f(x - r * 0.7)} ${f(y + r * 0.7)}l${f(r * 1.4)} ${f(-r * 1.4)}" stroke="${INK}" stroke-opacity=".28"/>` });
// El Puente, en tres niveles: el módulo; la torre con su ventanal encendido hacia proa; y la cúpula
// de mando con dos antenas hacia popa. `k`: su escala.
export function bridge(cx, cy, k = 1) {
  const T = (P) => P.map(([x, y]) => [cx + x * k, cy + y * k]), X = (v) => f(cx + v * k), Y = (v) => f(cy + v * k), R = (v) => f(v * k);
  const base = T([[-78, -34], [-62, -50], [26, -50], [62, -26], [70, -8], [70, 8], [62, 26], [26, 50], [-62, 50], [-78, 34]]);
  const tower = T([[-56, -26], [-44, -36], [16, -36], [22, -24], [22, 24], [16, 36], [-44, 36], [-56, 26]]);
  const glass = `<polygon class="fs-glass" points="${pts(T([[30, -34], [50, -22], [58, -8], [58, 8], [50, 22], [30, 34], [22, 24], [22, -24]]))}" fill="url(#fkGlass)" stroke="#e8fbff" stroke-width="1.6"/>`;
  const low = slab(base, { b: 6 * k, h: 12 * k, t: 2, seed: 41 }), up = slab(tower, { b: 5 * k, h: 7 * k, t: 3, seed: 43 });
  const masts = `<path d="M${X(-56)} ${Y(-18)}h${R(-40)}M${X(-56)} ${Y(18)}h${R(-40)}" fill="none" stroke="#8fc4da" stroke-width="2.4"/>`, dome = `<circle class="fs-dome" cx="${X(-16)}" cy="${cy}" r="${R(20)}" fill="#0e3a4a" stroke="#e8fbff" stroke-width="2"/>`;
  return levels({ shape: low.shape, deco: low.deco + windows(base, 6 * k, 41) },
    { shape: up.shape + glass, deco: `${up.deco}${windows(tower, 5 * k, 43)}${glass}<path d="M${X(22)} ${Y(-12)}L${X(55)} ${Y(-14)}M${X(22)} ${Y(12)}L${X(55)} ${Y(14)}M${X(22)} ${cy}H${X(58)}" stroke="#0c2030" stroke-width="2"/>` },
    { shape: masts + dome, deco: `<circle cx="${X(-16)}" cy="${cy}" r="${R(31)}" fill="${A}" fill-opacity=".16"/>${dome}<circle cx="${X(-16)}" cy="${cy}" r="${R(14)}" fill="url(#fkDome)"/><path d="M${X(-21)} ${Y(-7)}l${R(14)} ${R(7)}l${R(-14)} ${R(7)}Z" fill="#06202c"/>${[-18, 18].map((v) => `<circle cx="${X(-97)}" cy="${Y(v)}" r="3.4" fill="#e8fbff"/>`).join('')}` });
}
