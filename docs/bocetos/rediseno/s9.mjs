// El Picado (Halcón A) con siete motores, como cuentan las frases del juego.
import { S, M, B, slab, eng, glass, dish, cargo, rooms, block, seam, paint, A } from './k.mjs';
const mix = (e, ...b) => ({ glow: e.glow, body: b.join('').replace('@E', e.body) });
const par = (x, ...r) => [[-x, ...r], [x, ...r]];

export const D9 = {
  halcon: [
    // Un motor grande en el eje y tres por costado, menguantes; el borde de popa de las alas baja hacia la cola.
    ['Abanico', () => mix(
      eng([[0, 280, 22, 26, 46], ...par(26, 270, 15, 22, 34), ...par(51, 260, 13, 20, 28), ...par(75, 250, 11, 18, 22)]), '@E',
      B((s) => slab(M([[14, 92], [44, 118], [46, 128], [18, 122]], s), { b: 3, t: 2, plate: false, rim: 1.4 })
        + slab(M([[22, 126], [128, 230], [130, 246], [86, 232], [62, 242], [38, 252], [20, 256]], s), { b: 5, t: 1, seed: 31, rim: 2 })
        + seam(`M${s * 34} 152L${s * 78} 236M${s * 60} 178L${s * 104} 238`) + paint(M([[104, 214], [116, 226], [112, 238], [100, 236]], s), A, 0.55)),
      slab(S([[0, 6], [7, 40], [16, 84], [22, 130], [28, 200], [25, 250], [14, 262], [0, 264]]), { b: 5, t: 1, seed: 32, rim: 2 }),
      slab(S([[0, 96], [11, 104], [15, 140], [18, 214], [12, 244], [0, 246]]), { b: 3.6, h: 4, t: 2, seed: 33 }),
      glass(S([[0, 44], [5, 54], [9, 78], [6, 90], [0, 92]]), 'M-20 70H20'), dish(0, 108, 8), cargo(0, 142, 22, 26), rooms(0, 186, 2, 3, 8),
      B((s) => block(M([[28, 140], [38, 146], [44, 176], [34, 180], [27, 170]], s), s * 35.5, 160, 3.4) + block(M([[48, 170], [60, 178], [66, 210], [54, 214], [46, 202]], s), s * 56, 193, 3.4)))],
  ],
};
