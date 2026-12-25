// Tres variantes del Neptuno (Tridente A): mismo ADN de lanza central con dos flotadores y su puente.
import { S, M, B, slab, eng, glass, dish, cargo, rooms, tube, neon, seam, lamp, A, AMB } from './k.mjs';
const mix = (e, ...b) => ({ glow: e.glow, body: b.join('').replace('@E', e.body) });

export const D8 = {
  tridente: [
    // Neptuno con los flotadores abiertos hacia fuera, como un tridente desplegado.
    ['Neptuno abierto', () => mix(
      eng([[-14, 272, 22, 22, 36], [14, 272, 22, 22, 36], [-70, 250, 16, 20, 26], [70, 250, 16, 20, 26]]), '@E',
      B((s) => slab(M([[62, 24], [74, 44], [86, 72], [92, 130], [90, 190], [82, 230], [68, 242], [56, 236], [50, 200], [56, 140], [58, 90], [58, 56]], s), { b: 5, t: 1, seed: 231, rim: 2 }) + neon(`M${s * 65} 40L${s * 60} 88`, A, 1.8)),
      slab(S([[0, 178], [62, 164], [72, 194], [68, 220], [34, 240], [0, 242]]), { b: 5, t: 0, seed: 232, rim: 1.6 }),
      slab(S([[0, 6], [7, 30], [20, 72], [26, 120], [30, 220], [24, 250], [0, 254]]), { b: 5.5, t: 1, seed: 233, rim: 2 }),
      slab(S([[0, 98], [12, 102], [17, 130], [20, 218], [12, 238], [0, 240]]), { b: 4, h: 4, t: 2, seed: 234 }),
      glass(S([[0, 46], [7, 58], [12, 80], [8, 90], [0, 92]]), 'M-20 70H20M0 40V100'), dish(0, 108, 9), cargo(0, 146, 26, 28), rooms(0, 196, 2, 3),
      B((s) => tube(s * 72, 116, 17, 40) + tube(s * 72, 196, 17, 40))
    )],
    // Neptuno compacto: más corto y robusto, flotadores bajos y un tubo grande por flotador.
    ['Neptuno compacto', () => mix(
      eng([[-15, 274, 24, 24, 36], [15, 274, 24, 24, 36], [-56, 254, 16, 20, 26], [56, 254, 16, 20, 26]]), '@E',
      B((s) => slab(M([[50, 68], [60, 86], [70, 100], [72, 226], [60, 240], [46, 232], [38, 186], [40, 110]], s), { b: 5, t: 1, seed: 241, rim: 2 }) + neon(`M${s * 52} 82L${s * 52} 104`, A, 1.8)),
      slab(S([[0, 168], [56, 150], [60, 204], [32, 238], [0, 244]]), { b: 5.5, t: 0, seed: 242, rim: 1.8 }),
      slab(S([[0, 26], [10, 48], [22, 80], [30, 124], [34, 214], [26, 248], [0, 252]]), { b: 5.5, t: 1, seed: 243, rim: 2 }),
      slab(S([[0, 104], [15, 108], [22, 134], [24, 210], [14, 236], [0, 238]]), { b: 4, h: 4, t: 2, seed: 244 }),
      glass(S([[0, 54], [8, 66], [14, 86], [9, 96], [0, 98]]), 'M-20 78H20M0 48V108'), dish(0, 116, 9), cargo(0, 152, 30, 26), rooms(0, 198, 2, 3),
      B((s) => tube(s * 56, 150, 19, 64))
    )],
    // Neptuno barbado: los flotadores acaban en púas hacia fuera, como un ancla o un tridente de caza.
    ['Neptuno barbado', () => mix(
      eng([[-14, 272, 22, 22, 36], [14, 272, 22, 22, 36], [-58, 252, 16, 20, 26], [58, 252, 16, 20, 26]]), '@E',
      B((s) => slab(M([[48, 30], [56, 56], [76, 46], [64, 72], [70, 96], [70, 230], [60, 242], [48, 236], [40, 190], [42, 80]], s), { b: 5, t: 1, seed: 251, rim: 2 })
        + `<path d="M${s * 60} 62L${s * 70} 55" stroke="${AMB}" stroke-width="2.4" stroke-linecap="round"/>` + neon(`M${s * 50} 40L${s * 47} 78`, A, 1.8)),
      slab(S([[0, 172], [54, 156], [60, 202], [34, 236], [0, 240]]), { b: 5, t: 0, seed: 252, rim: 1.6 }),
      slab(S([[0, 2], [7, 28], [20, 72], [26, 120], [30, 220], [24, 250], [0, 254]]), { b: 5.5, t: 1, seed: 253, rim: 2 }),
      slab(S([[0, 94], [12, 98], [17, 130], [20, 218], [12, 238], [0, 240]]), { b: 4, h: 4, t: 2, seed: 254 }),
      glass(S([[0, 44], [7, 56], [12, 78], [8, 88], [0, 90]]), 'M-20 68H20M0 38V98'), dish(0, 106, 9), cargo(0, 146, 26, 28), rooms(0, 196, 2, 3),
      B((s) => tube(s * 56, 116, 17, 40) + tube(s * 56, 196, 17, 40) + seam(`M${s * 50} 150L${s * 70} 146`, 1.4))
    )],
  ],
};
