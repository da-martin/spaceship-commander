// Cascos nuevos para la Mantis: naves de verdad, con un toque sutil de mantis religiosa.
import { S, M, B, slab, eng, glass, dish, cargo, rooms, lit, seam, hazard, core, lamp, f, A, AMB, HOT, GL, neon, paint, arm, curve, cbox, ring, block, tube, ball, pit } from './k.mjs';
const mix = (e, ...b) => ({ glow: e.glow, body: b.join('').replace('@E', e.body) });

// Espina ámbar de las cuchillas.
const spike = (p) => `<path d="${p}" fill="${AMB}" stroke="#040914" stroke-width="1.2" stroke-linejoin="round"/>`;
// Piezas del Centinela (replicadas de s6.mjs para poder variar la popa).
const leg = (P, x, y, o = {}) => B((s) => slab(M(P, s), { b: 4, h: 4, t: 1, plate: false, rim: 1.9, ...o }) + lamp(s * x, y, 5));
const blade = (P, e) => B((s) => slab(M(P, s), { b: 4.4, h: 4, t: 2, plate: false, rim: 2.1 }) + lit('M' + M(e, s).map((p) => p.join(' ')).join('L'), 1.7, '4 3', 0.8));
// Ocelo-lámpara: pequeño sensor ámbar a los lados del puente (guiño a los ojos de la mantis).
const ocellus = (x, y, r = 3) => B((s) => `<circle cx="${s * x}" cy="${y}" r="${f(r + 1.5)}" fill="#0a1626" stroke="#6ea5bf" stroke-width="1"/><circle cx="${s * x}" cy="${y}" r="${r}" fill="url(#hotL)"/>`);

export const D7 = {
  mantis: [
    // Nave ligera: casco estilizado con cintura estrecha y dos cuchillas plegadas junto al puente.
    ['Religiosa', () => mix(
      eng([[0, 284, 22, 26, 38], [-21, 272, 16, 22, 28], [21, 272, 16, 22, 28]]), '@E',
      // cubiertas alares plegadas (élitros)
      B((s) => slab(M(curve([[22, 124], [48, 132], [64, 166], [64, 206], [48, 238], [28, 260], [20, 256], [34, 218], [38, 178], [30, 142]], 3), s), { b: 5, t: 1, seed: 812, rim: 2 })
        + seam(`M${s * 32} 142L${s * 52} 176L${s * 50} 220M${s * 42} 148L${s * 40} 190L${s * 28} 236`, 1.3)
        + lit(`M${s * 40} 138L${s * 56} 172L${s * 54} 212`, 1.4, '4 5', 0.6) + lamp(s * 50, 178, 4.2) + lamp(s * 42, 226, 3.6)),
      // casco con cintura
      slab(S([[0, 12], [16, 24], [27, 42], [24, 56], [12, 64], [11, 80], [20, 96], [40, 112], [52, 136], [52, 180], [40, 216], [24, 246], [0, 264]]), { b: 6.5, t: 1, seed: 801, rim: 2.3 }),
      // puente-prowa
      slab(S([[0, 10], [14, 20], [25, 40], [22, 54], [12, 64], [0, 68]]), { b: 5.5, h: 3, t: 2, seed: 802, rim: 2.2 }),
      glass(S([[0, 24], [10, 28], [17, 44], [10, 54], [0, 56]]), 'M-8 22V58M8 22V58'),
      dish(0, 82, 7.5),
      hazard('M-34 116H-18M18 116H34', 3.2),
      cargo(0, 134, 36, 26), rooms(0, 176, 4, 4, 9, 7.5),
      // cuchillas raptoras plegadas junto al puente
      B((s) => slab(M([[42, 126], [58, 110], [56, 74], [46, 38], [30, 6], [21, 3], [32, 42], [38, 78], [34, 108], [26, 124]], s), { b: 4.4, t: 1, seed: 804, rim: 2.1 })
        + slab(M([[30, 114], [40, 104], [42, 78], [34, 48], [24, 24], [20, 26], [28, 50], [36, 78], [34, 100], [24, 112]], s), { b: 2.6, t: 2, seed: 805, plate: false, rim: 1.5 })
        + spike(`M${s * 35} 52L${s * 28} 50L${s * 37} 62Z`) + spike(`M${s * 38} 72L${s * 31} 71L${s * 38} 82Z`)
        + lit(`M${s * 24} 10Q${s * 42} 40 ${s * 48} 96`, 1.5, '4 4', 0.65) + lamp(s * 48, 106, 4.4)),
      ocellus(20, 42, 2.8)
    )],
    // Nave con proa en plegaria: dos cuchillas que suben desde los hombros y se juntan en punta.
    ['Plegaria', () => mix(
      eng([[0, 282, 22, 26, 38], [-19, 272, 15, 22, 28], [19, 272, 15, 22, 28]]), '@E',
      // estabilizadores traseros
      B((s) => slab(M([[34, 206], [56, 226], [60, 254], [46, 248], [30, 232]], s), { b: 4, t: 1, seed: 822, rim: 2 }) + lamp(s * 50, 240, 3.8)),
      // casco
      slab(S([[0, 46], [16, 50], [34, 60], [48, 84], [54, 130], [52, 186], [38, 224], [22, 250], [0, 262]]), { b: 6.5, t: 1, seed: 821, rim: 2.3 }),
      // puente
      slab(S([[0, 44], [14, 48], [24, 62], [22, 78], [12, 88], [0, 90]]), { b: 5, h: 3, t: 2, seed: 823, rim: 2.2 }),
      glass(S([[0, 54], [10, 57], [16, 70], [10, 80], [0, 82]]), 'M-7 52V82M7 52V82'),
      dish(0, 104, 8),
      hazard('M-34 118H-18M18 118H34', 3.2),
      cargo(0, 144, 36, 26), rooms(0, 186, 4, 4, 9, 7.5),
      // cuchillas en plegaria, juntas en la punta de la proa
      B((s) => slab(M([[40, 112], [58, 104], [60, 80], [42, 44], [16, 14], [0, 0], [8, 14], [26, 46], [38, 80], [36, 102], [28, 116]], s), { b: 4.6, t: 1, seed: 824, rim: 2.2 })
        + slab(M([[32, 100], [28, 96], [22, 66], [10, 30], [14, 30], [27, 62], [33, 92]], s), { b: 2.4, t: 2, seed: 825, plate: false, rim: 1.4 })
        + spike(`M${s * 27} 50L${s * 20} 49L${s * 29} 60Z`) + spike(`M${s * 33} 70L${s * 26} 70L${s * 34} 80Z`) + spike(`M${s * 35} 88L${s * 28} 89L${s * 35} 96Z`)
        + lit(`M${s * 10} 10Q${s * 40} 44 ${s * 50} 96`, 1.5, '4 4', 0.65) + lamp(s * 48, 100, 4.4)),
      ocellus(16, 66, 2.6)
    )],
    // Explorador ligero y esbelto, sin grandes alas: la ninfa de la mantis.
    ['Novicia', () => mix(
      eng([[0, 280, 16, 20, 34], [-14, 270, 12, 18, 24], [14, 270, 12, 18, 24]]), '@E',
      // cubiertas alares finas, pegadas al casco
      B((s) => slab(M(curve([[10, 118], [26, 128], [36, 158], [36, 196], [26, 228], [12, 252], [8, 248], [18, 214], [22, 178], [16, 140]], 3), s), { b: 4.2, t: 1, seed: 842, rim: 2 })
        + seam(`M${s * 20} 140L${s * 30} 176L${s * 26} 216`, 1.2) + lit(`M${s * 26} 142L${s * 33} 180L${s * 28} 214`, 1.3, '4 5', 0.55) + lamp(s * 30, 190, 3.8)),
      // casco esbelto
      slab(S([[0, 8], [10, 16], [18, 40], [16, 62], [11, 72], [12, 94], [22, 112], [28, 142], [26, 190], [18, 228], [10, 252], [0, 264]]), { b: 5.5, t: 1, seed: 841, rim: 2.2 }),
      // puente
      slab(S([[0, 8], [10, 16], [18, 38], [16, 52], [9, 62], [0, 66]]), { b: 4.6, t: 2, seed: 843, rim: 2 }),
      glass(S([[0, 20], [8, 24], [13, 40], [8, 52], [0, 54]]), 'M-6 20V54M6 20V54'),
      dish(0, 84, 6.2),
      hazard('M-10 112H10', 2.8),
      cargo(0, 134, 22, 24), rooms(0, 170, 2, 4, 8, 6.5),
      // cuchillas cortas plegadas
      B((s) => slab(M([[22, 118], [34, 110], [40, 86], [34, 54], [22, 28], [16, 30], [26, 58], [28, 86], [22, 106]], s), { b: 3.6, t: 1, seed: 844, rim: 1.9 })
        + spike(`M${s * 26} 60L${s * 20} 58L${s * 27} 68Z`) + lit(`M${s * 20} 34L${s * 34} 84`, 1.3, '4 4', 0.6) + lamp(s * 32, 104, 3.8)),
      ocellus(14, 38, 2.4)
    )],
    // Centinela (mandíbulas medianas, como la M) con la popa más ancha: recoge los motores largos y deja asomar las toberas.
    ['Centinela ancha', () => mix(
      eng([[0, 284, 20, 26, 34], [-25, 258, 18, 62, 26], [25, 258, 18, 62, 26]]), '@E',
      blade([[18, 60], [42, 26], [52, 31], [30, 76]], [[32, 54], [44, 35]]),
      leg([[34, 118], [70, 122], [84, 142], [66, 142], [66, 160], [36, 164]], 57, 142), leg([[26, 176], [50, 178], [76, 198], [80, 218], [54, 206], [30, 206]], 48, 194),
      // popa ancha con faldón que tapa los cuerpos de los motores laterales
      slab(S([[0, 180], [21, 186], [37, 204], [42, 228], [38, 244], [30, 250], [14, 250], [8, 263], [0, 270]]), { b: 5.5, t: 1, seed: 801, rim: 2.2 }),
      seam('M-33 206Q0 214 33 206M-38 226Q0 235 38 226M-32 244Q0 250 32 244', 1.6),
      B((s) => lamp(s * 30, 222, 3.8)),
      hazard('M-7 251H7', 3),
      slab(S([[0, 82], [28, 84], [46, 118], [46, 164], [28, 188], [0, 190]]), { b: 7, t: 1, seed: 802, rim: 2.2 }), slab(S([[0, 88], [17, 91], [25, 116], [24, 164], [15, 182], [0, 184]]), { b: 4.6, h: 4, t: 2, seed: 803 }),
      slab(S([[0, 18], [25, 46], [31, 76], [22, 85], [0, 90]]), { b: 5.5, t: 2, seed: 804, rim: 2.2 }), glass(S([[0, 47], [11, 48], [17, 70], [0, 75]]), 'M0 40V80M-20 60H20'), dish(0, 99, 8), cargo(0, 126, 34, 24), rooms(0, 162, 3, 4, 8.5, 6.5)
    )],
  ],
};
