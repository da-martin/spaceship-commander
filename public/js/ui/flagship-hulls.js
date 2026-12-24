/* Los tres cascos de la nave insignia (docs/plan-nave-insignia.md, «El casco»), con las piezas de
 * ui/flagship-kit.js. El eje es y=0 y la proa, a la derecha. Cada casco:
 * - `span`: de dónde a dónde llegan los andamios de la obra;
 * - `keel`, `hull` y `engines`: lo que pone cada etapa, {shape, deco}. Se dibujan en el orden
 *   quilla, motores y casco: la quilla queda dentro y se ve entera mientras falta el casco;
 * - `frame`: la parte de la quilla que el casco tapa del todo; con el casco puesto, no se dibuja;
 * - `systems`: lo que enciende la última etapa (ventanas, luces, torretas y toberas);
 * - `glow`: las llamas de los motores;
 * - `holo` (si hace falta): lo que la quilla deja a la vista y el holograma también enseña;
 * - `bays`: las bahías, en el orden en que se construyen;
 * - `rooms`: cada sala, con sus piezas por nivel, dónde va su letrero (`at`) y a qué apunta (`to`). */
import { both, box, bridge, dots, engines, fin, hangar, hoop, inter, join, levels, only, outline, paint, plaque, radome, resetKit, school, scope, sensors, side, slab, sym, trench, turret, windows } from './flagship-kit.js';

const steel = 'fill="none" stroke="#3d6985"';
// Las cuadernas de la quilla: lo que se ve de la obra antes de poner el casco.
const ribs = (xs, h) => xs.map((x) => slab(box(x, -h, 14, 2 * h, 4), { b: 3.5, t: 2 }));
const steps = (x0, x1, d) => Array.from({ length: Math.floor((x1 - x0) / d) + 1 }, (_, i) => x0 + i * d);

const HULLS = {
  // Baluarte: la proa partida en dos, como un rompeolas, con un cañón a lo largo del eje. Las bahías
  // se abren hacia dentro: las naves salen al abrigo de las dos proas.
  cuna() {
    const e = engines([[116, -104, 54, 66, 100], [96, 0, 92, 86, 92], [116, 104, 54, 66, 100]]);
    const spine = sym([[236, -18], [1180, -17], [1290, -17], [1300, -11]]);
    const aft = sym([[166, -84], [180, -132], [220, -152], [262, -153]]);
    const prow = [[600, -146], [660, -156], [1120, -152], [1170, -138], [1400, -104], [1492, -62], [1500, -44], [1470, -36], [1120, -48], [700, -48], [600, -70]];
    const ridge = [[690, -126], [716, -138], [1090, -134], [1130, -120], [1330, -94], [1352, -80], [1330, -70], [1110, -84], [690, -92]];
    const core = sym([[262, -153], [560, -156], [620, -134], [690, -110], [730, -54], [760, -36]]);
    const roof = sym([[278, -86], [300, -112], [520, -114], [560, -92], [640, -66], [672, -30]]);
    const coils = steps(820, 1220, 80).map((x) => slab(box(x, -25, 20, 50, 5), { b: 4, t: 3, h: 3 }));
    const bays = [{ x: 884, y: -87, w: 200, h: 40, s: 1 }, { x: 884, y: 47, w: 200, h: 40, s: -1 }];
    return {
      span: [100, 1510], bays, glow: e.glow,
      keel: join(slab(spine, { b: 6, t: 1, seed: 21, rim: 1 }), only(trench(780, -6, 480, 12, 8, 1.8)), coils),
      frame: join(ribs(steps(290, 690, 80), 44)),
      holo: outline(sym([[760, -18], [1290, -17], [1300, -11]])) + join(coils).shape,
      engines: join(e, slab(aft, { b: 12, t: 1, seed: 27, rim: 1.6 })),
      hull: join(both((s) => slab(side(prow, s), { b: 11, t: 0, seed: 23, rim: 1.6 })), both((s) => slab(side(ridge, s), { b: 7, h: 10, t: 1, seed: 24 })),
        slab(core, { b: 12, t: 1, seed: 25, rim: 1.6 }), slab(roof, { b: 8, h: 11, t: 2, seed: 26 }),
        only(both((s) => paint(side([[1392, -92], [1408, -88], [1408, -52], [1392, -53]], s))), plaque(620, 0, 58, 28, '01', 18))),
      systems: [both((s) => windows(side(prow, s), 11, 23, (x) => x > 740)), both((s) => windows(side(ridge, s), 7, 24, (x) => x > 720)), windows(aft, 12, 27, (x) => x < 250), windows(core, 12, 25, (x) => x > 270), windows(roof, 8, 26),
        both((s) => [[320, 133, 0.85], [420, 134, 0.85], [1180, 100, 0.85], [1262, 89, 0.75]].map(([x, y, k]) => turret(x, s * y, k)).join('') + turret(1440, s * 60, 0.62, 2)),
        e.hot, '<ellipse cx="1302" cy="0" rx="5" ry="11" fill="#e6fdff"/><ellipse cx="1312" cy="0" rx="40" ry="24" fill="url(#exhG)" opacity=".6"/>'].flat().join(''),
      rooms: {
        hangar: { at: [970, 178], to: [984, 80], pieces: hangar(bays) },
        academy: { at: [692, -172], to: [780, -128], pieces: levels(...both((s) => school(side([[736, -124], [744, -130], [850, -128], [858, -120], [858, -104], [736, -102]], s), 5 + s)), join(both((s) => school(side(box(870, -126, 50, 22, 4), s), 8 + s)))) },
        nav: { at: [320, 178], to: [340, 82], pieces: levels(scope(300, -70, 96, 22), scope(300, 70, 96, 22), sensors(292, -26, 40, 52), inter(404, -92, 92), radome(446, 80, 17)) },
        bridge: { at: [468, -172], to: [486, -56], pieces: bridge(500, 0, 1.12) },
      },
    };
  },

  // Pica: un casco fino y continuo, con dos anillos habitables vistos de canto, el hangar en dos
  // góndolas y una proa de raíles.
  lanza() {
    const e = engines([[88, -30, 46, 72, 80], [88, 30, 46, 72, 80], [236, -139, 24, 36, 90], [236, 139, 24, 36, 90]]);
    const spine = sym([[200, -13], [1262, -13], [1300, -7], [1538, -3]]);
    const aft = sym([[146, -40], [170, -58], [250, -60]]);
    const body = sym([[250, -60], [420, -62], [560, -46], [1040, -44], [1160, -40], [1250, -24], [1268, -10]]);
    const roof = sym([[258, -26], [276, -39], [410, -40], [440, -20]]);
    const rail = [[1080, -40], [1120, -52], [1300, -38], [1530, -14], [1544, -7], [1300, -9], [1120, -10]];
    const pod = [[716, -62], [716, -112], [738, -128], [1020, -126], [1070, -96], [1070, -72], [1050, -58], [730, -58]];
    const boom = [[262, -152], [282, -152], [360, -146], [372, -138], [360, -130], [262, -126]];
    const bays = [{ x: 772, y: -123, w: 216, h: 46, s: -1 }, { x: 772, y: 77, w: 216, h: 46, s: 1 }];
    const struts = `<path d="${both((s) => [770, 1000].map((x) => `M${x} ${s * 40}V${s * 62}`).join('')).join('')}" ${steel} stroke-width="16"/>`;
    return {
      span: [80, 1550], bays, glow: e.glow,
      keel: slab(spine, { b: 5, t: 1, seed: 66, rim: 1 }),
      frame: join(ribs(steps(290, 1190, 90), 34)),
      engines: join(e, both((s) => fin(side([[440, -52], [330, -150], [250, -156], [238, -140], [250, -52]], s), s * 0.84)), both((s) => slab(side(boom, s), { b: 5, t: 2, rim: 1.2 })), slab(aft, { b: 10, t: 1, seed: 67, rim: 1.6 })),
      hull: join({ shape: struts, deco: struts }, both((s) => slab(side(rail, s), { b: 6, t: 1, seed: 62, rim: 1.4 })), [0, 1, 2, 3].map((i) => slab(box(1270 + i * 60, -31 + i * 6.2, 14, 62 - i * 12.4, 4), { b: 3.5, t: 3, h: 3 })),
        slab(body, { b: 10, t: 1, seed: 61, rim: 1.6 }), slab(roof, { b: 6, h: 9, t: 2, seed: 63 }), only(trench(700, -10, 380, 20, 12, 1.5)), both((s) => slab(side(pod, s), { b: 8, t: 1, seed: 64, rim: 1.4 }))),
      systems: [windows(aft, 10, 67, (x) => x < 240), windows(body, 10, 61, (x) => x > 260 && x < 1240), windows(roof, 6, 63), both((s) => windows(side(rail, s), 6, 62, (x, y) => Math.abs(y) > 14 && x > 1130, 0.5)), both((s) => windows(side(pod, s), 8, 64)),
        e.hot, '<path d="M1286 0H1538" stroke="#22d3ee" stroke-opacity=".25" stroke-width="11"/><path d="M1286 0H1538" stroke="#e6fdff" stroke-opacity=".85" stroke-width="3"/>', dots([[1538, -9], [1538, 9], [366, -138], [366, 138]])].flat().join(''),
      rooms: {
        hangar: { at: [906, -146], to: [890, -124], pieces: hangar(bays) },
        academy: { at: [650, -146], to: [650, -124], pieces: levels(school(box(556, -54, 128, 108, 16), 65), hoop(572, 124, 38), hoop(630, 124, 38)) },
        nav: { at: [462, 122], to: [484, 36], pieces: levels(scope(326, -14, 84, 20), scope(326, 16, 84, 20), sensors(274, -16, 44, 32), inter(446, -28, 86), radome(490, 18, 17)) },
        bridge: { at: [1180, -96], to: [1172, -38], pieces: bridge(1168, 0, 0.72) },
      },
    };
  },

  // Albatros: un portaviones, asimétrico: la cubierta de vuelo con su pista en ángulo y sus
  // catapultas, y la isla del Puente en la banda de abajo.
  portanaves() {
    const e = engines([[104, -92, 48, 64, 90], [104, -34, 48, 64, 90], [104, 24, 48, 64, 90], [104, 82, 48, 64, 90]]);
    const aft = [[164, -118], [200, -138], [250, -137], [250, 125], [200, 126], [164, 106]];
    const low = [[250, -137], [1240, -112], [1400, -60], [1530, -16], [1530, 12], [1400, 66], [1120, 112], [250, 125]];
    const deck = [[186, -92], [580, -92], [640, -156], [960, -156], [1040, -118], [1220, -96], [1470, -44], [1486, -30], [1486, 34], [1460, 46], [1100, 62], [186, 70]];
    const island = [[500, 66], [520, 52], [700, 52], [742, 78], [742, 112], [700, 146], [520, 146], [500, 128]];
    const watch = [[1110, 56], [1126, 48], [1330, 42], [1350, 54], [1330, 72], [1130, 100], [1110, 90]];
    const bays = [{ x: 436, y: -138, w: 118, h: 42, s: -1 }, { x: 780, y: 74, w: 128, h: 42, s: 1 }, { x: 300, y: -138, w: 118, h: 42, s: -1 }, { x: 944, y: 70, w: 128, h: 42, s: 1 }];
    const line = (d, o, w, dash = '') => `<path d="${d}" fill="none" stroke="#d8f4fb" stroke-opacity="${o}" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`;
    // la pista en ángulo con sus cables, dos catapultas y dos ascensores
    const strip = '<polygon points="196,38 196,-8 984,-146 1048,-108 1066,-104" fill="#0a1424" fill-opacity=".6"/><polygon points="1000,-52 1476,-24 1476,6 1000,-18" fill="#0a1424" fill-opacity=".6"/><polygon points="1000,-4 1476,14 1476,34 1000,28" fill="#0a1424" fill-opacity=".6"/>'
      + line('M196 38L1066 -104M196 -8L984 -146', 0.75, 2.4) + line('M200 15L1024 -127', 0.9, 3, '26 16') + line('M1000 -52L1476 -24M1000 -18L1476 6M1000 -4L1476 14M1000 28L1476 34', 0.6, 1.4)
      + '<path d="M290 28l-8 -46M324 22.2l-8 -46M358 16.4l-8 -46M392 10.6l-8 -46M1010 -35L1470 -9M1010 12L1470 24" stroke="#f59e0b" stroke-opacity=".85" stroke-width="2.5"/><path d="M820 6h66v40h-66ZM620 6h66v40h-66Z" fill="#0a1424" stroke="#f59e0b" stroke-width="2"/>';
    // lanzaderas aparcadas: pequeñas y sin forma de casco de jugador, para que no parezcan de nadie
    const craft = [[716, 22], [752, 22], [716, 40], [752, 40], [1086, -80], [1124, -73], [1162, -66], [853, 26], [653, 26]].map(([x, y]) => `M${x + 13} ${y}l-9 -3l-8 -5h-4l2 8l-2 8h4l8 -5Z`).join('');
    return {
      span: [90, 1540], bays, glow: e.glow,
      keel: only(),
      frame: join(slab(sym([[200, -20], [1440, -16], [1500, -7]]), { b: 6, t: 1, seed: 118, rim: 1 }), ribs(steps(280, 1360, 90), 62)),
      engines: join(e, slab(aft, { b: 12, t: 0, seed: 119, rim: 1.6 })),
      hull: join(slab(low, { b: 12, t: 0, seed: 111, rim: 1.6 }), slab(deck, { b: 6, h: 9, t: 1, seed: 112, rim: 1.2, plates: { rh: [16, 30], pw: [40, 130], flat: true, op: 0.7 } }), only(strip, plaque(768, -25, 80, 42, '01', 32))),
      systems: [windows(aft, 12, 119, (x) => x < 240), windows(low, 12, 111, (x, y) => x > 260 && (y > 0 || x > 1130)), windows(deck, 6, 112, undefined, 0.5), `<path d="M196 60L1080 52" stroke="#e8fbff" stroke-opacity=".6" stroke-width="2.6" stroke-dasharray="4 12"/><path d="${craft}" fill="#6f9db6" stroke="#040914" stroke-width=".8"/>`, e.hot, dots([[1522, -12], [1522, 8], [644, -152], [956, -152]])].join(''),
      rooms: {
        hangar: { at: [428, -160], to: [428, -138], pieces: hangar(bays) },
        academy: { at: [280, 156], to: [280, 112], pieces: levels(school([[196, 84], [204, 76], [348, 76], [356, 84], [356, 112], [196, 114]], 3), school(box(366, 78, 70, 34, 5), 5), school(box(446, 80, 40, 30, 4), 7)) },
        nav: { at: [1250, 136], to: [1240, 84], pieces: levels(join(slab(watch, { b: 6, h: 6, t: 2, seed: 116 }), scope(1196, 62, 86, 17)), scope(1158, 82, 66, 13), sensors(1118, 60, 28, 28), inter(1160, 46, 78), radome(1318, 57, 11)) },
        bridge: { at: [640, 170], to: [640, 142], pieces: bridge(640, 99, 0.84).map((p, i) => (i ? p : { min: 1, ...join(slab(island, { b: 7, h: 9, t: 2, seed: 117, rim: 1.2 }), only(windows(island, 7, 117)), p) })) },
      },
    };
  },
};

// Cada casco se calcula una vez, la primera que se dibuja: las planchas son lo que más cuesta.
const done = {};
export const HULL_IDS = Object.keys(HULLS);
export const hullParts = (id) => { if (!done[id]) { resetKit(); done[id] = HULLS[id](); } return done[id]; };
