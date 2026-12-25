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
  // la llama y su centro
  lin('hkPlume', [[0, '#67e8f9', 0.9], [0.4, '#22d3ee', 0.4], [1, '#22d3ee', 0]]), lin('hkCore', [[0, '#ffffff'], [0.5, '#cffafe', 0.6], [1, '#e6fdff', 0]]),
  // lo que arde: el resplandor y la luz naranjas
  rad('hkHot', [[0, '#ffedd5'], [0.4, '#fb923c', 0.6], [1, '#ea580c', 0]]), rad('hkHotL', [[0, '#fffbeb'], [0.45, '#fdba74'], [1, '#c2410c']]),
].join('');

/* ---------- geometría ---------- */
const f = (v) => +v.toFixed(1);
export const path = (P) => 'M' + P.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L') + ' Z';
const line = (P) => 'M' + P.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');
// De la mitad de estribor de una silueta (x desde el eje) a la silueta entera.
export const sym = (half) => [...half.map(([x, y]) => [CX + x, y]), ...half.filter((p) => p[0] !== 0).map(([x, y]) => [CX - x, y]).reverse()];
// Una pieza de un costado: s=1 a estribor, s=-1 a babor.
export const side = (P, s) => P.map(([x, y]) => [CX + s * x, y]);
export const both = (fn) => fn(-1) + fn(1);
// Un rectángulo centrado en x,y con las esquinas achaflanadas.
export const cbox = (x, y, w, h, c = 3) => {
  const a = x - w / 2, b = y - h / 2;
  return [[a + c, b], [a + w - c, b], [a + w, b + c], [a + w, b + h - c], [a + w - c, b + h], [a + c, b + h], [a, b + h - c], [a, b + c]];
};
// Una silueta cerrada que pasa redondeada por sus puntos (Catmull-Rom, `n` tramos por lado).
export const curve = (P, n = 4) => P.flatMap((b, i) => {
  const N = P.length, a = P[(i + N - 1) % N], c = P[(i + 1) % N], e = P[(i + 2) % N];
  return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3)); });
});
const area = (P) => P.reduce((s, [x, y], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * y; }, 0);
const cw = (P) => (area(P) < 0 ? [...P].reverse() : P);
const rng = (seed) => { let r = Math.round(seed * 7919) + 13; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
// La silueta metida `k` hacia dentro.
function inset(P0, k) {
  const P = cw(P0), N = P.length, normal = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return P.map((p, i) => {
    const u = normal(P[(i + N - 1) % N], p), v = normal(p, P[(i + 1) % N]), m = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + k * (u[0] + v[0]) / m, p[1] + k * (u[1] + v[1]) / m];
  });
}
// La parte de la silueta que cae en el rectángulo x0,y0–x1,y1 (Sutherland–Hodgman).
function cut(P, x0, y0, x1, y1) {
  for (const [j, lim, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) {
    P = P.flatMap((b, i) => {
      const a = P[(i + P.length - 1) % P.length], ia = s * (a[j] - lim) >= 0, ib = s * (b[j] - lim) >= 0, t = (lim - a[j]) / (b[j] - a[j]);
      return [...(ia !== ib ? [[a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]] : []), ...(ib ? [b] : [])];
    });
  }
  return P;
}

/* ---------- las piezas con volumen ---------- */
const RAMP = [[-1, [6, 11, 21]], [-0.3, [15, 28, 48]], [0.15, [36, 63, 94]], [0.65, [84, 132, 164]], [1, [156, 208, 226]]];
function shade(k) {
  let i = 1; while (i < RAMP.length - 1 && k > RAMP[i][0]) i++;
  const [a, from] = RAMP[i - 1], [b, to] = RAMP[i], t = Math.max(0, Math.min(1, (k - a) / (b - a)));
  return '#' + from.map((v, j) => Math.round(v + (to[j] - v) * t).toString(16).padStart(2, '0')).join('');
}
// Las planchas de un techo: placas de tonos distintos, iguales en las dos bandas si la pieza cruza
// el eje (y entonces con la mitad de estribor en sombra). Un <path> por tono. `w` y `h`: el tamaño
// mínimo de una placa y cuánto puede crecer.
function plating(P, seed, { w: pw = [11, 14], h: ph = [16, 26], op = 1 } = {}) {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys), mid = x0 < CX - 4 && x1 > CX + 4;
  const r = rng(seed), tone = ['', '', '']; let all = '', vents = '';
  for (let y = Math.min(...ys) - r() * 8; y < y1;) {
    const h = ph[0] + r() * ph[1];
    for (let x = mid ? CX : x0; x < x1;) {
      const w = pw[0] + r() * pw[1], q = r(), vent = r() > 0.88 && h > 20;
      for (const X of mid ? [x, 2 * CX - x - w] : [x]) {
        const c = cut(P, X, y, X + w, y + h); if (c.length < 3) continue;
        const d = path(c); all += d;
        if (q < 0.24) tone[0] += d; else if (q < 0.46) tone[1] += d; else if (q < 0.56) tone[2] += d;
        // una rejilla, solo en las placas que caen enteras dentro
        if (vent && Math.abs(area(c)) > 1.98 * w * h) for (let i = 0; i < 4; i++) vents += `M${f(X + 3)} ${f(y + 5 + i * 3.2)}h${f(w - 6)}`;
      }
      x += w;
    }
    y += h;
  }
  return `<g${op < 1 ? ` opacity="${op}"` : ''}><path d="${tone[0]}" fill="#7fb4d0" fill-opacity=".17"/><path d="${tone[1]}" fill="${INK}" fill-opacity=".3"/><path d="${tone[2]}" fill="#a9dcee" fill-opacity=".14"/>`
    + `<path d="${all}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".9"/>${vents ? `<path d="${vents}" stroke="${INK}" stroke-opacity=".8" stroke-width="1.5"/>` : ''}</g>`
    + (mid ? `<path d="${path(cut(P, CX, -99, 999, 999))}" fill="#02060e" fill-opacity=".26"/>` : '');
}
// Un bloque con volumen: su sombra (`h`: lo alto que está), las paredes en bisel (`b`) según la
// luz, el techo (`t`: 0–3, del más bajo al más alto), sus planchas (`seed`; sin él, liso; `plates`
// las ajusta) y el borde cian (`rim`; sin él, oscuro).
export function slab(P0, { b = 5, h = 0, t = 1, seed = 0, rim = 0, plates } = {}) {
  const P = cw(P0), top = inset(P, b), N = P.length, walls = {}; let edge = '';
  for (let i = 0; i < N; i++) {
    const p = P[i], q = P[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.2) continue;
    const k = ((q[1] - p[1]) * L[0] - (q[0] - p[0]) * L[1]) / l, tone = Math.round(k * 7) / 7;
    walls[tone] = (walls[tone] || '') + path([p, q, top[(i + 1) % N], top[i]]);
    if (k > 0.2) edge += line([top[i], top[(i + 1) % N]]);
  }
  return `${h ? `<path d="${path(P)}" fill="${VOID}" fill-opacity=".42" transform="translate(${f(h * 0.6)} ${h})"/>` : ''}<path d="${path(P)}" fill="#0b1526"/>`
    + Object.entries(walls).map(([k, d]) => { const c = shade(k * 0.86 - 0.02); return `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".5"/>`; }).join('')
    + `<path d="${path(top)}" fill="url(#hkT${t})"/>${seed ? plating(top, seed, plates) : ''}<path d="${edge}" stroke="#c6eef8" stroke-opacity=".55" stroke-width=".9" fill="none"/>`
    + `<path d="${path(P)}" fill="none" stroke="${rim ? A : INK}" stroke-width="${rim || 1}" stroke-linejoin="round"/>`;
}
// La cabina: el marco, el cristal con su reflejo y los montantes (`bars`: el `d` de un path).
export function glass(P, bars) {
  const y0 = Math.min(...P.map((p) => p[1])), y1 = Math.max(...P.map((p) => p[1]));
  return slab(inset(P, -2.6), { b: 2.6, t: 0, h: 2 }) + `<path d="${path(P)}" fill="url(#hkGlass)" stroke="#e8fbff"/>`
    + `<path d="${path(cut(inset(P, 1), 0, y0, CX, y0 + (y1 - y0) * 0.6))}" fill="#fff" fill-opacity=".16"/><path d="${bars}" stroke="#0b2233" stroke-width="1.6" fill="none"/>`;
}
export const lamp = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 2)}" fill="#0a1626" stroke="#6ea5bf"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#hkLens)"/>`;
// Una cápsula en forma de tubo; su luz crece con el nivel.
export const tube = (x, y, w, h, lv) => `<g><rect x="${f(x - w / 2 + 2)}" y="${f(y - h / 2 + 4)}" width="${w}" height="${h}" rx="${f(w * 0.4)}" fill="${VOID}" fill-opacity=".45"/><rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${w}" height="${h}" rx="${f(w * 0.4)}" fill="url(#hkCyl)" stroke="${INK}"/>`
  + `<path d="M${f(x - w / 2)} ${f(y - h * 0.3)}h${w}M${f(x - w / 2)} ${f(y + h * 0.3)}h${w}" stroke="${INK}" stroke-opacity=".7" stroke-width="1.5"/><path d="M${f(x - w * 0.2)} ${f(y - h * 0.36)}v${f(h * 0.72)}" stroke="#d9f4fb" stroke-opacity=".35" stroke-width="1.2"/>${lamp(x, y, w * (0.12 + 0.035 * lv))}</g>`;
// Una cápsula en forma de bloque facetado, con la luz en x,y (`k`: el tamaño de la luz; `rim`: el borde cian), y un tope redondo.
export const block = (P, x, y, lv, t = 2, k = 1, rim = 0) => `<g>${slab(P, { b: 3.4, h: 3, t, rim })}${lamp(x, y, (1.7 + 0.4 * lv) * k)}</g>`;
export const stud = (x, y, lv) => `<g><circle cx="${x + 1}" cy="${y + 3}" r="10" fill="${VOID}" fill-opacity=".45"/><circle cx="${x}" cy="${y}" r="9.5" fill="url(#hkT2)" stroke="${INK}"/>${lamp(x, y, 2.6 + 0.6 * lv)}</g>`;
// Una cápsula propulsora, con el centro en x,y: la toma de aire delante, el barril con sus juntas y un
// bloque con la luz. Su tobera va aparte, con las demás.
export function barrel(x, y, w, h, lv) {
  const x0 = x - w / 2, y0 = y - h / 2, hoop = (k) => `M${f(x0)} ${f(y0 + h * k)}h${w}`, by = y0 + h * 0.57;
  return `<g><rect x="${f(x0 + 3)}" y="${f(y0 + 5)}" width="${w}" height="${h}" rx="${f(w * 0.2)}" fill="${VOID}" fill-opacity=".45"/><rect x="${f(x0)}" y="${f(y0)}" width="${w}" height="${h}" rx="${f(w * 0.2)}" fill="url(#hkCyl)" stroke="${A}" stroke-width="1.8"/>`
    + `<path d="${[0.26, 0.33, 0.8, 0.88].map(hoop).join('')}" stroke="${INK}" stroke-opacity=".7" stroke-width="1.6"/>${slab(cbox(x, by, w * 0.62, h * 0.34, 4), { b: 2.6, h: 2, t: 2 })}${lamp(x, by, w * (0.07 + 0.016 * lv))}`
    + `<ellipse cx="${x}" cy="${f(y0 + 1)}" rx="${f(w * 0.46)}" ry="${f(w * 0.2)}" fill="#050a14" stroke="#8fc4da" stroke-width="2"/><path d="${[-0.3, -0.15, 0, 0.15, 0.3].map((k) => `M${f(x + w * k)} ${f(y0 - w * 0.12)}V${f(y0 + w * 0.16)}`).join('')}" stroke="#4b728c" stroke-width="1.5"/></g>`;
}
// Una cápsula esférica: un depósito geodésico, con un hexágono y seis juntas.
export function ball(x, y, r, lv) {
  const at = (k, i) => `${f(x + r * k * Math.cos(0.52 + i * Math.PI / 3))} ${f(y + r * k * Math.sin(0.52 + i * Math.PI / 3))}`, six = [0, 1, 2, 3, 4, 5];
  return `<g><circle cx="${x + 2}" cy="${y + 4}" r="${r + 1}" fill="${VOID}" fill-opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#hkBall)" stroke="${INK}"/><path d="M${six.map((i) => at(0.55, i)).join('L')}Z${six.map((i) => `M${at(0.55, i)}L${at(1, i)}`).join('')}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.3"/>${lamp(x, y, 1.9 + 0.5 * lv)}</g>`;
}
// Las toberas de un casco (`jets`: [x, y de la boca, ancho, largo de la campana, largo de la llama]).
// La campana se mete bajo la popa; la boca, oscura con los motores apagados, se pone blanca al encenderlos.
export const bells = (jets, on = false) => jets.map(([x, y, w, n]) => `<path d="M${f(x - w / 2)} ${y}L${f(x - w * 0.37)} ${f(y - n * 0.6)}L${f(x - w * 0.42)} ${y - n}H${f(x + w * 0.42)}L${f(x + w * 0.37)} ${f(y - n * 0.6)}L${f(x + w / 2)} ${y}Z" fill="url(#hkCyl)" stroke="${INK}"/>`
  + `<path d="M${f(x - w * 0.45)} ${f(y - n * 0.22)}H${f(x + w * 0.45)}M${f(x - w * 0.4)} ${f(y - n * 0.45)}H${f(x + w * 0.4)}" stroke="${INK}" stroke-opacity=".6" stroke-width="1.2"/><ellipse cx="${x}" cy="${y}" rx="${f(w * 0.47)}" ry="${f(Math.max(1.8, w * 0.11))}" fill="${on ? '#e6fdff' : '#0e3a4a'}" stroke="${A}" stroke-width="1.4"/>`).join('');
// Las llamas, en punta y con el centro casi blanco: se alargan hacia popa con el nivel de Motores
// (del 75 % al 125 %) y con `big` en el salto, sin subir por el casco. Van debajo de las campanas.
export const flames = (jets, lv, big = 1) => jets.map(([x, y, w, , n]) => {
  const k = 0.75 + 0.1 * lv, l = n * k * big;
  const tongue = (a, b, c, len, id) => `<path d="M${f(x - w * a)} ${y - 3}Q${f(x - w * b)} ${f(y + l * c)} ${x} ${f(y + l * len)}Q${f(x + w * b)} ${f(y + l * c)} ${f(x + w * a)} ${y - 3}Z" fill="url(#${id})"/>`;
  return `${tongue(0.46, 0.42, 0.45, 1, 'hkPlume')}${tongue(0.26, 0.2, 0.3, 0.62, 'hkCore')}<ellipse cx="${x}" cy="${y}" rx="${f(w * 0.8 * k)}" ry="${f(w * 0.62 * k)}" fill="url(#exhG)" opacity=".6"/>`;
}).join('');
// La antena: el mástil, con el pie en `foot` (el antAt del casco), y el plato en `y`, que se ensancha con el nivel.
export const antenna = ([x, foot], y, r) => `<g><line x1="${x}" y1="${foot}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="4"/><line x1="${x}" y1="${foot}" x2="${x}" y2="${y}" stroke="#8fc4da" stroke-width="2"/><ellipse cx="${x + 1.5}" cy="${y + 3}" rx="${f(r + 1)}" ry="${f(r * 0.55)}" fill="${VOID}" fill-opacity=".5"/>`
  + `<ellipse cx="${x}" cy="${y}" rx="${f(r + 1)}" ry="${f(r * 0.58)}" fill="#1c3852" stroke="#9fd3e6" stroke-width="1.1"/><ellipse cx="${x}" cy="${f(y - 0.6)}" rx="${f(r * 0.72)}" ry="${f(r * 0.36)}" fill="url(#hkBall)"/><circle cx="${x}" cy="${y - 1}" r="1.6" fill="#e8fbff"/></g>`;
// La bodega, de `y` hacia popa: lamas y dos esquinas en ámbar.
export function hold(y, w, h) {
  const x = CX - w / 2, slats = Array.from({ length: Math.max(1, Math.round(h / 7) - 1) }, (_, i) => `M${x + 5} ${f(y + 7 + i * 7)}H${x + w - 5}`).join('');
  return slab(cbox(CX, y + h / 2, w, h), { b: 2.4, h: 2.5, t: 2 }) + `<path d="${slats}" stroke="${INK}" stroke-opacity=".6" stroke-width="1.4"/>`
    + `<path d="M${x + 3.5} ${y + 8}v-4.5h5M${x + w - 3.5} ${f(y + h - 8)}v4.5h-5" fill="none" stroke="${AMB}" stroke-opacity=".85" stroke-width="1.5"/>`;
}
// Los camarotes, de `y` hacia popa: el módulo y una ventana encendida por litera, en `cols` columnas.
export function cabins(n, y, w = 25, dy = 7, cols = 2) {
  const r = Math.ceil(n / cols), ww = (w - 5 - 3 * cols) / cols;
  return `<rect x="${CX - w / 2}" y="${y}" width="${w}" height="${f(r * dy + 6)}" rx="3" fill="url(#hkT2)" stroke="#7fb0c6"/>`
    + Array.from({ length: n }, (_, i) => `<rect x="${f(CX - w / 2 + 4 + (i % cols) * (ww + 3))}" y="${f(y + 3 + dy * Math.floor(i / cols) + (dy - 3) / 2)}" width="${f(ww)}" height="3" rx="1.4" fill="#e2fbff"/>`).join('');
}

// Un anillo con volumen, de radio exterior R y ancho w: la cara de fuera, el techo y la de dentro,
// cada tramo con su luz, y una línea de luces por el medio.
export function ring(cx, cy, R, w) {
  const N = 36, p = (r, i) => [cx + r * Math.sin(i * 2 * Math.PI / N), cy - r * Math.cos(i * 2 * Math.PI / N)], faces = {}; let joints = '';
  const face = (r0, r1, i, k) => { const tone = Math.round(k * 7) / 7; faces[tone] = (faces[tone] || '') + path([p(r0, i), p(r0, i + 1), p(r1, i + 1), p(r1, i)]); };
  for (let i = 0; i < N; i++) {
    const m = (i + 0.5) * 2 * Math.PI / N, k = Math.sin(m) * L[0] - Math.cos(m) * L[1];
    face(R, R - w * 0.28, i, k * 0.9); face(R - w * 0.28, R - w * 0.72, i, 0.2 + k * 0.12); face(R - w * 0.72, R - w, i, -k * 0.9);
    if (i % 3 === 0) joints += line([p(R, i), p(R - w, i)]);
  }
  const circle = (r, at) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" ${at}/>`;
  return `<circle cx="${cx + 3}" cy="${cy + 5}" r="${R - w / 2}" fill="none" stroke="${VOID}" stroke-opacity=".4" stroke-width="${w}"/>`
    + Object.entries(faces).map(([k, d]) => { const c = shade(+k); return `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".6"/>`; }).join('')
    + `<path d="${joints}" stroke="${INK}" stroke-opacity=".75" stroke-width="1.6"/>${circle(R - w / 2, `stroke="${GL}" stroke-opacity=".9" stroke-width="1.8" stroke-dasharray="3 4 3 4 3 16"`)}${circle(R, `stroke="${A}" stroke-width="1.8"`)}${circle(R - w, `stroke="${A}" stroke-width="1.8"`)}`;
}
// Una viga por los puntos dados, y un núcleo encendido tras su rejilla (`fire`: naranja).
export const beam = (P, w) => [[INK, 1, w + 2, 0], ['#2f4f6b', 1, w, 0], ['#a5d3e4', 0.5, 1.1, -w * 0.21]].map(([c, o, sw, k]) => `<path d="${line(P.map(([x, y]) => [x + k, y + k]))}" fill="none" stroke="${c}"${o < 1 ? ` stroke-opacity="${o}"` : ''} stroke-width="${sw}"/>`).join('');
export const core = (x, y, r, fire = false) => `<circle cx="${x}" cy="${y}" r="${r + 5}" fill="#0a1626" stroke="#6ea5bf" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${f(r * 2.1)}" fill="url(#${fire ? 'hkHot' : 'exhG'})" opacity=".55"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${fire ? 'hkHotL' : 'hkLens'})"/>`
  + `<path d="M${x - r} ${y}h${2 * r}M${f(x - r / 2)} ${f(y - r * 0.87)}L${f(x + r / 2)} ${f(y + r * 0.87)}M${f(x + r / 2)} ${f(y - r * 0.87)}L${f(x - r / 2)} ${f(y + r * 0.87)}" stroke="#062030" stroke-opacity=".45"/>`;

// Un cilindro visto un poco desde la proa. `R`: [y, radio] de proa a popa; en `joints`, las juntas,
// que se curvan hacia popa y parten el casco en tramos de planchas.
const TILT = 0.17;
export function drum(R, joints, seed) {
  const n = R.length - 1, [y0, w0] = R[0], [y1, w1] = R[n], J = [y0, ...joints, y1];
  const at = (y) => { const i = Math.max(1, R.findIndex(([v]) => v >= y)), [a, u] = R[i - 1], [b, v] = R[i]; return u + (v - u) * (y - a) / (b - a); };
  const P = `M${R.map(([y, w]) => `${CX - w} ${y}`).join('L')}A${w1} ${f(w1 * TILT)} 0 0 0 ${CX + w1} ${y1}L${R.slice(0, n).reverse().map(([y, w]) => `${CX + w} ${y}`).join('L')}A${w0} ${f(w0 * TILT)} 0 0 0 ${CX - w0} ${y0}Z`;
  const p = (y, t) => [CX + at(y) * Math.sin(t), y + at(y) * TILT * Math.cos(t)]; let light = '', dark = '', ribs = '';
  for (let i = 0; i < J.length - 1; i++) for (let j = 0; j < 7; j++) {
    const a = -1.571 + (j + (i % 2) * 0.5) * 0.449, b = Math.min(1.571, a + 0.449), m = (a + b) / 2, q = (seed + i * 7 + j * 13) % 5;
    const d = path([p(J[i], a), p(J[i], m), p(J[i], b), p(J[i + 1], b), p(J[i + 1], m), p(J[i + 1], a)]);
    if (q === 0) dark += d; else if (q === 1) light += d;
    ribs += line([p(J[i], a), p(J[i + 1], a)]);
  }
  const hoop = (y) => { const w = at(y); return `M${f(CX - w)} ${y}A${f(w)} ${f(w * TILT)} 0 0 0 ${f(CX + w)} ${y}`; }, hoops = joints.map(hoop).join('');
  return `<path d="${P}" transform="translate(4 7)" fill="${VOID}" fill-opacity=".45"/><path d="${P}" fill="url(#hkDrum)"/><path d="${light}" fill="#9fd3e6" fill-opacity=".09"/><path d="${dark}" fill="#02060e" fill-opacity=".2"/><path d="${ribs}" stroke="${INK}" stroke-opacity=".5" fill="none"/>`
    + `<path d="${hoops}" fill="none" stroke="${INK}" stroke-opacity=".75" stroke-width="2"/><path d="${hoops}" fill="none" stroke="#a5d8ea" stroke-opacity=".28" stroke-width=".7" transform="translate(.9 .9)"/><path d="${P}" fill="none" stroke="${A}" stroke-width="2.3" stroke-linejoin="round"/>`;
}
// La boca del cilindro, de radio r: un túnel de anillos con luz naranja al fondo.
export function tunnel(y, r) {
  const k = 0.42, q = r - 6, oval = (cy, rx, fill, st = '', sw = 1) => `<ellipse cx="${CX}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(rx * k)}" fill="${fill}"${st ? ` stroke="${st}" stroke-width="${sw}"` : ''}/>`;
  const spokes = (cy, n, a, b, c, w) => `<path d="${Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, s = Math.sin(t), u = Math.cos(t) * k; return line([[CX + a * s, cy - a * u], [CX + b * s, cy - b * u]]); }).join('')}" stroke="${c}" stroke-width="${w}"/>`;
  return oval(y, r, 'url(#hkCyl)', A, 2.3) + oval(y, r - 1.5, '#1c3550') + spokes(y, 16, r - 1.5, q, INK, 1.2) + oval(y + 1, q, '#050a14', '#8fc4da', 1.4)
    + [0.8, 0.62, 0.45].map((v, i) => oval(y + 1 + (1 - v) * q * k * 0.5, q * v, ['#0b1a2b', '#081422', '#050d18'][i], '#3f6a86', 1.1)).join('')
    + oval(y + 1 + q * k * 0.33, q * 0.3, 'url(#hkHotL)') + oval(y + 1 + q * k * 0.33, q * 0.62, 'url(#hkHot)') + spokes(y + 1, 28, q - 1, q * 0.86, '#b9e2ef', 2.6);
}
// Una cabina en cúpula, de radio r.
export const dome = (y, r) => `<circle cx="${CX + 1}" cy="${y + 3}" r="${r + 4}" fill="${VOID}" fill-opacity=".45"/><circle cx="${CX}" cy="${y}" r="${r + 3.5}" fill="#1c3550" stroke="#8fc4da" stroke-width="1.4"/><circle cx="${CX}" cy="${y}" r="${r}" fill="url(#hkGlass)" stroke="#e8fbff"/>`
  + `<path d="M${CX - r} ${y}H${CX + r}M${CX} ${y - r}V${y + r}" stroke="#0b2233" stroke-width="1.5"/><path d="M${f(CX - r * 0.66)} ${f(y - r * 0.2)}A${f(r * 0.7)} ${f(r * 0.7)} 0 0 1 ${f(CX + r * 0.1)} ${f(y - r * 0.68)}" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" fill="none"/>`;

/* ---------- el detalle ---------- */
// Una junta entre planchas, una línea de luces y una línea de neón, por los puntos dados.
export const seam = (P) => `<path d="${line(P)}" fill="none" stroke="${INK}" stroke-opacity=".75" stroke-width="1.4"/><path d="${line(P)}" fill="none" stroke="#a5d8ea" stroke-opacity=".28" stroke-width=".7" transform="translate(.9 .9)"/>`;
export const lit = (P, w = 1.8) => `<path d="${line(P)}" fill="none" stroke="${GL}" stroke-opacity=".9" stroke-width="${w}" stroke-dasharray="4 5"/>`;
export const neon = (P, w = 2) => [[A, 0.25, 3.4], [A, 1, 1], ['#fff', 0.6, 0.35]].map(([c, o, k]) => `<path d="${line(P)}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${f(w * k)}" stroke-linecap="round"/>`).join('');
// Una franja de peligro, y una raja de metal fundido: surco oscuro, resplandor, naranja y el centro casi blanco.
export const hazard = (P, w = 4) => `<path d="${line(P)}" fill="none" stroke="#0a1424" stroke-width="${f(w + 1.6)}"/><path d="${line(P)}" fill="none" stroke="${AMB}" stroke-opacity=".85" stroke-width="${w}" stroke-dasharray="5 4"/>`;
export const hot = (P, w = 3) => [[INK, w + 3.6, 1], ['#ff7a1f', w + 7, 0.22], ['#ff7a1f', w + 3, 0.35], ['#ff8a2b', w, 1], ['#fff0d2', w * 0.36, 1]].map(([c, v, o]) => `<path d="${line(P)}" fill="none" stroke="${c}"${o < 1 ? ` stroke-opacity="${o}"` : ''} stroke-width="${f(v)}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
export const paint = (P, op = 0.5, c = A) => `<path d="${path(P)}" fill="${c}" fill-opacity="${op}"/>`;
