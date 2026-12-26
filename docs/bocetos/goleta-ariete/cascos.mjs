/* Goleta y Ariete: dos cascos nuevos para la nave insignia (docs/plan-goleta.md y docs/plan-ariete.md).
 * Tienen la forma de los de ui/flagship-hulls.js: span, keel, frame, hull, engines, systems, glow, holo, bays y rooms.
 *
 * Para llevarlos al juego se copian tres cosas:
 * - `smooth` y `sail` (Goleta) y `tank` (Ariete), a ui/flagship-kit.js;
 * - los degradados `SAIL_DEFS` (Goleta), a KIT_DEFS, en ui/flagship-kit.js;
 * - `goleta()` y `ariete()`, a HULLS, en ui/flagship-hulls.js.
 * Las copias de aquí abajo (f, pts, rng…) no se llevan: ya están en esos dos archivos. */
import { A, GL, both, box, bridge, dots, engines, hangar, inter, join, levels, only, outline, paint, plaque, radome, resetKit, school, scope, sensors, side, slab, sym, trench, turret, windows } from '../../../public/js/ui/flagship-kit.js';

/* ---------- copias de lo que flagship-kit.js y flagship-hulls.js no exportan (no se llevan) ---------- */
const INK = '#040914', VOID = '#01040a';
const f = (v) => +v.toFixed(1);
const pts = (P) => P.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
const rng = (seed) => { let r = Math.abs(Math.round(seed * 7919)) + 13; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
const steel = 'fill="none" stroke="#3d6985"';
const ribs = (xs, h) => xs.map((x) => slab(box(x, -h, 14, 2 * h, 4), { b: 3.5, t: 2 }));
const steps = (x0, x1, d) => Array.from({ length: Math.floor((x1 - x0) / d) + 1 }, (_, i) => x0 + i * d);

/* ---------- piezas nuevas del taller ---------- */
// Los degradados de las velas: `grad` ya existe en flagship-kit.js; van dentro de KIT_DEFS.
export const SAIL_DEFS = "grad('fkSail', [[0, '#0c2436'], [0.55, '#17506a'], [1, '#2f8ba6']]), grad('fkSailD', [[0, '#2f8ba6'], [0.45, '#17506a'], [1, '#0c2436']]),";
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

/* ---------- los cascos ---------- */
export const HULLS = {
  // Ariete: la proa es un martillo blindado, de banda a banda, con un escudo por delante. Detrás, un
  // cuello con los depósitos a la vista y un bloque de popa con dos motores enormes.
  ariete() {
    const e = engines([[96, -66, 100, 92, 94], [96, 66, 100, 92, 94], [112, 0, 26, 64, 70]]);
    const spine = sym([[220, -20], [1290, -20], [1330, -12]]);
    const aft = sym([[168, -104], [184, -132], [218, -146], [300, -146], [300, -120]]);
    const stern = sym([[296, -146], [520, -146], [566, -126], [610, -84], [668, -60], [668, -40]]);
    const roof = sym([[312, -76], [334, -98], [506, -98], [544, -76], [586, -46], [604, -26]]);
    const neck = sym([[640, -44], [1252, -44], [1290, -56], [1300, -40]]);
    const head = sym([[1262, -48], [1296, -92], [1278, -122], [1264, -142], [1282, -154], [1432, -154], [1468, -138], [1492, -80], [1498, -30]]);
    const cheek = sym([[1304, -62], [1322, -84], [1430, -84], [1454, -62], [1462, -30]]);
    // el testuz: las placas de choque, por delante del martillo
    const plate = (y0, y1) => { const X = (y) => 1530 - 58 * (Math.abs(y) / 160) ** 2.2; return [[X(y0) - 42, y0], [X(y0) - 5, y0], [X(y1) - 5, y1], [X(y1) - 42, y1]]; };
    const ram = [[-148, -104], [-100, -55], [-51, -4]].flatMap(([a, b]) => [plate(a, b), plate(-b, -a)]);
    const bays = [{ x: 1300, y: -151, w: 132, h: 42, s: -1 }, { x: 1300, y: 109, w: 132, h: 42, s: 1 }];
    const tanks = both((s) => [688, 912, 1136].map((x) => tank(x, s * 72, 98, 48))).flat();
    const braces = `<path d="${both((s) => [681, 793, 905, 1017, 1129, 1241].map((x) => `M${x} ${s * 40}V${s * 100}`).join('')).join('')}M681 -100H1264M681 100H1264" ${steel} stroke-width="7"/>`;
    return {
      span: [100, 1535], bays, glow: e.glow,
      keel: slab(spine, { b: 6, t: 1, seed: 221, rim: 1 }),
      frame: join(ribs(steps(330, 600, 90), 60), ribs(steps(700, 1240, 90), 34), ribs([1330, 1420], 112)),
      engines: join(e, slab(aft, { b: 12, t: 1, seed: 223, rim: 1.6 })),
      hull: join({ shape: braces, deco: braces }, tanks, slab(neck, { b: 8, t: 1, seed: 225, rim: 1.4 }), slab(stern, { b: 12, t: 0, seed: 227, rim: 1.6 }), slab(roof, { b: 8, h: 11, t: 2, seed: 229 }),
        slab(head, { b: 12, t: 0, seed: 231, rim: 1.6 }), slab(cheek, { b: 7, h: 9, t: 1, seed: 233 }), ram.map((P) => slab(P, { b: 6, h: 4, t: 3, rim: 1.2 })),
        only(both((s) => paint(side([[1272, -140], [1284, -148], [1284, -112], [1277, -118]], s))), trench(690, -11, 560, 22, 14, 1.5), plaque(634, 0, 46, 26, '01', 16))),
      systems: [windows(aft, 12, 223, (x) => x < 290), windows(stern, 12, 227, (x, y) => x > 310 && x < 600), windows(roof, 8, 229), windows(neck, 8, 225, (x) => x > 690 && x < 1230), windows(head, 12, 231, (x) => x > 1300 && x < 1480), windows(cheek, 7, 233, (x, y) => x < 1450 && Math.abs(y) > 60),
        both((s) => turret(350, s * 122, 0.85) + turret(460, s * 122, 0.85) + turret(1448, s * 100, 0.6, 2)), e.hot,
        // el escudo: un arco de luz por delante de las placas
        '<path d="M1488 -156C1562 -104 1562 104 1488 156" fill="none" stroke="#22d3ee" stroke-opacity=".16" stroke-width="22"/><path d="M1490 -156C1564 -104 1564 104 1490 156" fill="none" stroke="#4fd0e8" stroke-opacity=".5" stroke-width="5"/><path d="M1491 -156C1565 -104 1565 104 1491 156" fill="none" stroke="#e6fdff" stroke-opacity=".9" stroke-width="1.8"/>',
        dots(both((s) => [[1270, s * 145]]).flat())].flat().join(''),
      rooms: {
        hangar: { at: [1406, 178], to: [1380, 148], pieces: hangar(bays) },
        academy: { at: [880, -128], to: [850, -78], pieces: levels(join(both((s) => school(box(800, s * 72 - 25, 98, 50, 7), 19 + s))), join(both((s) => school(box(1024, s * 72 - 25, 98, 50, 7), 24 + s))), school(box(872, -33, 178, 66, 10), 29)) },
        nav: { at: [410, 178], to: [410, 70], pieces: levels(scope(384, -52, 100, 22), scope(384, 52, 100, 22), sensors(334, -24, 40, 48), inter(392, 0, 96), radome(518, 0, 17)) },
        bridge: { at: [1180, -128], to: [1322, -38], pieces: bridge(1384, 0, 0.94) },
      },
    };
  },

  // Goleta: un casco esbelto con tres pares de velas solares, el alcázar del Puente a popa, el
  // castillo de proa con el Hangar y un bauprés.
  goleta() {
    const e = engines([[112, 0, 52, 70, 108], [128, -52, 34, 56, 96], [128, 52, 34, 56, 96]]);
    const spine = sym([[190, -16], [1400, -14], [1470, -8], [1548, -2.5]]);
    const aft = sym([[172, -62], [186, -80], [226, -88], [250, -88]]);
    const body = sym(smooth([[246, -88], [330, -86], [430, -68], [560, -52], [760, -48], [980, -48], [1130, -58], [1210, -82], [1290, -96], [1370, -90], [1430, -62], [1470, -28], [1484, 0]], 3));
    const poop = sym([[262, -50], [282, -68], [404, -66], [446, -44], [462, -20]]);
    const deck = sym(smooth([[520, -18], [560, -30], [800, -30], [1080, -30], [1150, -40], [1220, -48], [1390, -46], [1424, -20]], 2));
    // las velas, de popa a proa: [pie del palo, punta, baluma arriba, baluma abajo]
    const cloth = [[[700, -44], [562, -157], [406, -159], [476, -58]], [[912, -42], [792, -149], [642, -151], [726, -46]], [[1106, -48], [1008, -137], [872, -139], [936, -44]]];
    const bays = [{ x: 1222, y: -94, w: 146, h: 42, s: -1 }, { x: 1222, y: 52, w: 146, h: 42, s: 1 }];
    const rig = `<path d="${both((s) => `M1484 ${s * 4}L1008 ${s * 137}L792 ${s * 149}L562 ${s * 157}M406 ${s * 159}L286 ${s * 84}`).join('')}" fill="none" stroke="#7fb2ca" stroke-opacity=".6" stroke-width="1.2"/>`;
    return {
      span: [110, 1555], bays, glow: e.glow,
      keel: join(slab(spine, { b: 5, t: 1, seed: 241, rim: 1 }), [1490, 1514].map((x, i) => slab(box(x, -11 + i * 3, 9, 22 - i * 6, 3), { b: 2.5, t: 3 }))),
      frame: join(ribs(steps(290, 1370, 90), 40)),
      holo: outline(sym([[1470, -8], [1548, -2.5]])),
      engines: join(e, cloth.flatMap((P) => both((s) => sail(P, s))), slab(aft, { b: 10, t: 1, seed: 243, rim: 1.6 })),
      hull: join(only(rig), slab(body, { b: 11, t: 0, seed: 245, rim: 1.6 }), slab(poop, { b: 7, h: 10, t: 1, seed: 247 }), slab(deck, { b: 6, h: 6, t: 1, seed: 249 }),
        // los pies de los palos
        only(cloth.map(([[x]]) => both((s) => `<circle cx="${x - 2}" cy="${s * 41}" r="9" fill="url(#fkT3)" stroke="#040914" stroke-width="1.4"/><circle cx="${x - 2}" cy="${s * 41}" r="3.4" fill="#0d1829"/>`).join('')), plaque(1158, 0, 50, 26, '01', 16))),
      systems: [windows(aft, 10, 243, (x) => x < 244), windows(body, 11, 245, (x, y) => x > 260 && Math.abs(y) > 30), windows(poop, 7, 247), windows(deck, 6, 249, (x) => x > 540),
        // las velas, encendidas: el filo de luz de la baluma y las puntas de los palos
        cloth.map(([, b, c, d]) => both((s) => `<path d="M${b[0]} ${-s * b[1]}L${c[0]} ${-s * c[1]}L${d[0]} ${-s * d[1]}" fill="none" stroke="#22d3ee" stroke-opacity=".28" stroke-width="8"/><path d="M${b[0]} ${-s * b[1]}L${c[0]} ${-s * c[1]}L${d[0]} ${-s * d[1]}" fill="none" stroke="#cffafe" stroke-opacity=".9" stroke-width="1.8"/>`).join('')),
        e.hot, dots([...cloth.flatMap(([, [x, y]]) => [[x, y], [x, -y]]), [1546, 0]])].flat().join(''),
      rooms: {
        hangar: { at: [1300, 132], to: [1300, 94], pieces: hangar(bays) },
        academy: { at: [660, 178], to: [690, 24], pieces: levels(school(box(716, -26, 150, 52, 8), 29), school(box(546, -26, 150, 52, 8), 32), school(box(930, -26, 150, 52, 8), 35)) },
        nav: { at: [1180, -128], to: [1236, -30], pieces: levels(scope(1262, -28, 84, 17), scope(1262, 28, 84, 17), sensors(1216, -17, 30, 34), inter(1262, 0, 82), radome(1384, 0, 15)) },
        bridge: { at: [236, -122], to: [322, -46], pieces: bridge(356, 0, 0.98) },
      },
    };
  },
};
export const parts = (id) => { resetKit(); return HULLS[id](); };
