/* Los cascos de la nave insignia (docs/plan-nave-insignia.md, «El casco»), con las piezas de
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
import { both, box, bridge, dots, engines, fin, hangar, hoop, inter, join, levels, only, outline, paint, plaque, radome, resetKit, school, scope, sail, sensors, side, slab, smooth, sym, tank, trench, turret, windows } from './flagship-kit.js';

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

  // Ciudadela: un acorazado escalonado como un zigurat, con la base ancha y los pisos subiendo
  // hacia una acrópolis central (el Puente y una torre de tiro), la Academia en los primeros pisos,
  // la Astrometría en la cubierta de proa y cuatro bahías en los costados.
  ciudadela() {
    const e = engines([[106, 0, 74, 74, 92], [112, -58, 54, 62, 84], [112, 58, 54, 62, 84], [124, -104, 34, 46, 68], [124, 104, 34, 46, 68]]);
    const spine = sym([[220, -16], [1300, -14], [1490, -8], [1552, 0]]);
    const aft = sym([[150, -88], [164, -122], [224, -138], [318, -134], [380, -108], [410, -52]]);
    const base = sym([[320, -92], [380, -124], [470, -142], [760, -152], [1120, -150], [1300, -128], [1430, -92], [1520, -46], [1548, -14], [1552, 0]]);
    const t1 = sym([[376, -96], [430, -108], [560, -112], [1180, -110], [1252, -96], [1298, -60]]);
    const t2 = sym([[500, -78], [548, -88], [1120, -86], [1180, -66], [1214, -36]]);
    const t3 = sym([[640, -58], [690, -64], [1040, -62], [1090, -44], [1124, -24]]);
    const fore = sym([[1264, -62], [1320, -76], [1400, -64], [1470, -38], [1504, -18], [1512, 0]]);
    const bays = [
      { x: 560, y: 111, w: 180, h: 36, s: 1 }, { x: 560, y: -147, w: 180, h: 36, s: -1 },
      { x: 980, y: 114, w: 180, h: 36, s: 1 }, { x: 980, y: -150, w: 180, h: 36, s: -1 },
    ];
    return {
      span: [100, 1555], bays, glow: e.glow,
      keel: join(slab(spine, { b: 6, t: 1, seed: 121, rim: 1 })),
      frame: join(ribs(steps(380, 1420, 92), 44)),
      engines: join(e, slab(aft, { b: 11, t: 1, seed: 122, rim: 1.6 }), only(both((s) => paint(side([[166, -100], [184, -114], [184, -100], [166, -86]], s), 0.38)))),
      hull: join(
        slab(base, { b: 11, h: 0, t: 0, seed: 131, rim: 1.8, plates: { rh: [14, 26], pw: [36, 110] } }),
        slab(t1, { b: 10, h: 12, t: 1, seed: 132, rim: 1 }),
        slab(t2, { b: 9, h: 11, t: 2, seed: 133, rim: 1 }),
        slab(t3, { b: 8, h: 10, t: 3, seed: 134, rim: 1.2 }),
        only(trench(662, -10, 230, 20, 16, 1.6)),
        slab(fore, { b: 5, h: 6, t: 2, seed: 136, rim: 1.2 }),
        only(plaque(442, 0, 46, 24, '01', 15)),
        only(both((s) => paint(side([[1436, -73], [1458, -62], [1458, -46], [1436, -54]], s), 0.42))),
      ),
      systems: [
        windows(aft, 11, 122, (x) => x < 250),
        windows(base, 11, 131, (x) => x > 330 && (x < 520 || x > 1240)),
        windows(t1, 10, 132, (x) => x < 460 || (x > 1200 && x < 1250)),
        windows(t2, 9, 133, (x) => x < 540 || x > 1130),
        windows(t3, 8, 134, (x) => x < 930 || x > 1060),
        windows(fore, 5, 136, (x) => x > 1490),
        both((s) => [[600, 98, 0.55], [780, 98, 0.55], [960, 98, 0.55], [1110, 98, 0.55]].map(([x, y, k]) => turret(x, s * y, k, 2)).join('')),
        turret(1090, 0, 0.74, 3),
        e.hot,
        dots([[1548, 0], [1512, 0], [420, -102], [420, 102], [1262, -86], [1262, 86]]),
      ].join(''),
      rooms: {
        hangar: { at: [620, 172], to: [650, 130], pieces: hangar(bays) },
        academy: {
          at: [420, -160], to: [440, -60],
          pieces: levels(
            join(both((s) => school(side(box(392, -72, 100, 40, 5), s), 135 + s))),
            join(both((s) => school(side(box(516, -60, 110, 32, 4), s), 137 + s))),
            school(box(1134, -20, 68, 40, 6), 139),
          ),
        },
        nav: {
          at: [1420, 164], to: [1410, 14],
          pieces: levels(scope(1282, -26, 102, 19), scope(1282, 26, 102, 19), sensors(1268, -11, 34, 22), inter(1396, 0, 54), radome(1476, 0, 16)),
        },
        bridge: { at: [1376, -138], to: [1036, -34], pieces: bridge(985, 0, 0.95) },
      },
    };
  },
};

// Cada casco se calcula una vez, la primera que se dibuja: las planchas son lo que más cuesta.
const done = {};
export const HULL_IDS = Object.keys(HULLS);
export const hullParts = (id) => { if (!done[id]) { resetKit(); done[id] = HULLS[id](); } return done[id]; };
