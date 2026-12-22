/** French's windblown hood, pins and drapery. The hood and both sleeves have open returns. */
import { station } from './milmore-stone.js';
import type { Row, Stone } from './milmore-stone.js';
import { mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

/** Stations along the free edge. Last three values are the distances to the outer surface. */
const RIM: Row[] = [
  [327, 258, 189, -11, 0, 1], [357, 217, 222, -9, -6, 3], [411, 179, 248, -6, -10, 5],
  [480, 145, 262, -4, -15, 7], [527, 139, 255, .4, -13, 8], [583, 144, 224, 2, -15, 8],
  [622, 155, 193, 7, -10, -2], [642, 181, 164, 8, -5, -5], [642, 214, 139, 6, 2, -5], [631, 239, 116, 4, 5, -4],
];

function hood(b: Stone): void {
  // Hollow arch above the face. It turns away into a long shadow behind the head.
  const arch = (side: number) => (u: number, v: number): V3 => {
    const [x, y, z, w, h, f] = station(RIM, u * (RIM.length - 1));
    const c = Math.sin(Math.PI * u);
    const fold = Math.sin(Math.PI * v);
    const flutter = 2.35 * Math.sin(u * 25 + v * 3) + .94 * Math.cos(u * 51 - 3 * v);
    // Two turned-over hems. Their ridges travel round the hood with the rim,
    // tapering at the shoulder and where the veil folds back beside the cheek.
    const rim = Math.exp(-(((v - .904 - .024 * Math.cos(u * 19)) / .069) ** 2));
    const band = Math.exp(-(((v - .656 - .076 * Math.sin(u * 9)) / .09) ** 2));
    const seam = c * (.43 * rim + .64 * band);
    const round = side + seam * (.33 + 1.04 * side);
    return [mix(449 + (x - 491) * .6, x, v) + w * round + fold * (u - .46) * 43,
      mix(173 + (y - 173) * .7, y, v) - fold * (12 + 17 * c) + round * h + flutter * c,
      mix(78 + 5 * u, z, v) + round * f + side * rim * 3 * c];
  };
  b.panel(b.far ? 15 : 48, b.far ? 6 : 21, arch(1), arch(0), (u, v) => .81 + .17 * v + .015 * Math.cos(31 * u), { polish: 1, roll: [0, 0, .021] });
  // The folded crown presses behind the front lip.
  b.body([[507, 88, 134, 8, 6], [499, 93, 134, 26, 29], [496, 102, 140, 43, 40],
    [496, 117, 148, 53, 47], [489, 151, 153, 67, 61], [477, 193, 141, 56, 56],
    [470, 210, 134, 45, 46]], 12, 25, {
    shade: .95, shape: ([x, y, z], a, t) => [x, y, z + Math.sin(8 * t + 3 * a) * Math.sin(Math.PI * t) * 4],
  });
  // Turn of the mantle beside the neck, glimpsed under the free edge.
  b.cut([[452, 179, 112, 14, 17], [510, 199, 105, 29, 30], [561, 218, 103, 20, 21],
    [612, 243, 116, 8, 13], [661, 246, 118, 4, 7]], 7, 15, { shade: .87 });
}

function sleeves(b: Stone): void {
  // Upper arm over a deep curved drape. Front and back describe a free hanging hem.
  const sleeve = (side: number) => (u: number, v: number): V3 => {
    const left = 530 + 27 * v;
    const edge = mix(691, 733, v) - 7 * Math.sin(v * Math.PI);
    const t = Math.sin(u * Math.PI);
    const crest = Math.exp(-(((u - .954 + v * .34) / .057) ** 2));
    const piping = Math.exp(-(((u - .056 + v * .022) / .042) ** 2));
    return [mix(left, edge, u), mix(286 - u * 43, 439 + 79 * t - 20 * u, v),
      mix(134 - 66 * u, 172 - 47 * u - 21 * t, v) - 55 * Math.sin(v * Math.PI) * (1 - u)
        + 19 * Math.cos((u - .73 + .13 * v) * 14) * t * (.51 + .49 * v) + side * 8
        + (26 * crest + 18 * piping) * (.37 + .63 * Math.sin(v * Math.PI))];
  };
  b.panel(b.far ? 10 : 33, b.far ? 7 : 18, sleeve(1), sleeve(0), (u, v) => .81 + .14 * v + .04 * u, { polish: 2, roll: [0, -.007, 0] });
  // Open return of the mantle, cupped behind the bare right arm. Its outer lip
  // continues over the shoulder and into the pin, then turns under at the hip.
  const returnEdge: Row[] = [
    [383, 197, 224, 13, -5], [362, 207, 228, 47, 3], [339, 227, 224, 80, 11],
    [321, 254, 217, 118, 23], [302, 291, 210, 141, 33], [293, 330, 209, 157, 36],
    [302, 367, 201, 139, 42], [323, 399, 198, 103, 48],
    [354, 436, 212, 63, 36], [380, 451, 225, 22, 14], [387, 453, 226, 8, 6],
  ];
  const spread = (side: number) => (u: number, v: number): V3 => {
    const [x, y, z, w, d] = station(returnEdge, v * (returnEdge.length - 1));
    const weight = Math.sin(Math.PI * v);
    const hollow = -53 * Math.sin(Math.PI * u) * weight;
    const rim = 16 * Math.exp(-(((u - .08) / .1) ** 2)) * weight;
    const pocket = 8 * Math.sin(9 * u + .6 * Math.sin(v * 11)) * weight;
    return [x + w * u, y, z + d * u + hollow + rim + pocket - 14 * side];
  };
  b.panel(b.far ? 6 : 18, b.far ? 8 : 24, spread(0), spread(1), .956, { polish: 2 });
}
function dress(b: Stone): void {
  // A broad linen skirt behind the pleats, continuous to the floor.
  b.body([[483, 329, 174, 53, 48], [485, 365, 170, 61, 55],
    [484, 399, 172, 69, 54], [477, 455, 174, 82, 54], [462, 551, 174, 91, 56],
    [441, 676, 177, 95, 60], [414, 789, 175, 117, 58],
    [388, 888, 184, 134, 55], [394, 917, 183, 139, 58],
    [393, 934, 188, 143, 69], [389, 937, 188, 134, 66]], 25, 58, {
    steps: 2, shade: (a, t) => .936 + .047 * Math.cos(11 * a + 4 * t),
    shape: ([x, y, z], a, t) => {
      const r = (5 + 5 * Math.sin(Math.PI * t)) * Math.sin(10 * a + t * 3 + 1.4 * Math.sin(a * 3 - 5 * t));
      return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    },
  });
  b.body([[507, 430, 104, 31, 21], [542, 606, 96, 44, 28], [564, 745, 153, 41, 28],
    [564, 872, 148, 51, 37], [571, 897, 143, 42, 32]], 8, 16, { shade: .84 });
  // Across the right return the cloth fans into deep folds of varying width.
  // Their crests start at the girdle and separate as the whole skirt twists.
  const fluting: Row[] = [
    [449, 347, 231, 88, 27], [445, 373, 250, 105, 39],
    [449, 422, 261, 114, 49], [449, 495, 264, 117, 52],
    [443, 579, 260, 113, 51], [435, 656, 263, 110, 48],
    [428, 735, 264, 111, 44], [421, 833, 267, 111, 42],
    [403, 904, 266, 129, 40], [386, 931, 252, 141, 35], [382, 935, 234, 145, 30],
  ];
  const section = (front: boolean) => (u: number, v: number): V3 => {
    const [sx, y, z, w, retreat] = station(fluting, v * (fluting.length - 1));
    const open = smooth(0, .28, v);
    const turn = Math.sin(v * 5.2 - .57) * Math.sin(u * Math.PI);
    const phase = 2 * Math.PI * (5.05 * u + .31 * turn + .062 * Math.cos(7 * u + 9 * v) + .86 * smooth(.26, .61, v) - .18 * smooth(.66, .93, v));
    const broad = Math.sin(phase) - .21 * Math.cos(2 * phase + .3 * v) + .23 * Math.sin(15 * u - 5 * v);
    const k = (b.far ? .81 : 1) * (3.3 + open * (4.4 + 3.2 * Math.sin(5.1 * u - 3.3 * v))) * smooth(1, .91, v);
    const flounce = 2.4 * broad * smooth(.77, .99, v);
    return [sx + w * u, y + flounce, z - u * retreat - 14 * u ** 5 + k * broad - (front ? 0 : 20)];
  };
  b.panel(b.far ? 18 : 43, b.far ? 12 : 43, section(true), section(false), (u, v) => .976 - .046 * u - .028 * v, { polish: 2 });
  // A wide panel folded back over the pleats. The lower corner slants up at the left.
  // The free edge catches at the knee and the foot of the cloth curls slightly inwards.
  b.body([[436, 304, 224, 14, 13], [427, 334, 237, 32, 21], [424, 385, 239, 51, 32, 9],
    [422, 446, 244, 67, 39, 10], [406, 548, 242, 72, 46, 13],
    [394, 592, 239, 80, 46, 15], [389, 628, 237, 82, 47, 19], [389, 656, 236, 80, 47, 20], [389, 676, 235, 77, 46, 21],
    [393, 694, 239, 72, 44, 17], [379, 746, 240, 81, 42, 16],
    [364, 827, 236, 89, 44, 15], [352, 887, 237, 90, 38, 9],
    [349, 901, 237, 90, 29, 9], [349, 907, 231, 83, 19, 6], [350, 909, 226, 76, 11, 6]], 15, 48, {
    shade: (a, t) => .98 - .054 * Math.sin(3 * a - 5 * t) ** 2, steps: 3, polish: 2,
    shape: ([x, y, z], a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const crease = Math.exp(-(((x - 346 + .8 * (y - 685)) / 32) ** 2 + ((y - 688) / 15) ** 2));
      const knee = Math.exp(-(((x - 343) / 59) ** 2 + ((y - 654) / 42) ** 2));
      const drift = 3.4 * Math.sin(5 * a - t * 4) + 1.9 * Math.cos(9 * a + 4 * t);
      const hem = 9 * Math.sin(3 * a + .12) * smooth(.68, .91, t) * smooth(.997, .93, t);
      return [x, y + (x - 354) * smooth(.63, .81, t) * .319,
        z + c * ((drift + 13 * s * s) * Math.sin(Math.PI * t) + hem + 11 * knee - 14 * crease)];
    },
  });
  // The short turned-back end above the hip lies over the folded cloth.
  const lap: Row[] = [[450, 314, 243, 3, 6], [427, 338, 259, 21, 16],
    [413, 370, 265, 20, 18], [409, 406, 267, 13, 14], [404, 433, 267, 6, 8], [393, 450, 250, 2, 3]];
  const upper = (side: number) => (u: number, v: number): V3 => {
    const [x, y, z, w, d] = station(lap, v * (lap.length - 1));
    const s = 2 * u - 1;
    return [x + s * w, y - .18 * w * s, z + d * (.9 - .62 * s * s + .37 * Math.cos(5 * u + 4 * v)) - 12 * side];
  };
  b.panel(b.far ? 4 : 10, b.far ? 5 : 13, upper(0), upper(1), .982);
  b.body([[502, 905, 191, 6, 6], [515, 917, 208, 15, 17],
    [521, 925, 217, 22, 19], [522, 931, 219, 21, 18], [523, 935, 218, 17, 16]], 6, 15, { shade: .947 });
}
function peplos(b: Stone): void {
  // The body under the loose chiton, narrowing where the belt takes the folds.
  b.body([[463, 215, 173, 38, 37], [464, 226, 177, 54, 41], [474, 244, 179, 77, 46],
    [479, 279, 181, 89, 52], [486, 309, 181, 89, 53], [486, 328, 182, 67, 48],
    [482, 348, 177, 66, 49], [482, 362, 177, 60, 48], [482, 385, 178, 63, 49]], 14, 32, { shade: .96 });
  const crest = (x: number): number => Math.exp(-x * x);
  // The folds below the tie change direction where they are drawn together.
  b.body([[476, 300, 201, 48, 27], [479, 315, 211, 58, 35], [479, 332, 217, 66, 40],
    [484, 346, 219, 64, 42], [485, 355, 216, 58, 38], [480, 363, 208, 45, 24],
    [480, 368, 202, 38, 19]], 17, 56, {
    steps: 3,
    polish: 1, shade: (a, t) => .953 + .035 * Math.sin(15 * a + 3 * t),
    shape: ([x, y, z], a, t) => {
      const pressure = Math.sin(15 * a - 1.9 * Math.sin(7 * t - 2.4 * a)) + .44 * Math.sin(19 * a + 11 * t);
      const fold = (3.8 * pressure - 2.1 * Math.cos(a * 4.6 + 13 * t)) * Math.sin(Math.PI * t);
      return [x, y, z + Math.cos(a) * fold];
    },
  });
  // One sweep of cloth from pin to pin. The central pleats radiate from the two
  // left pins, then turn into the curved, transverse gathers below the right arm.
  const gathered: Row[] = [
    [395, 198, 216, 4, 4], [401, 209, 218, 17, 16, -2], [419, 222, 211, 37, 23, -6],
    [449, 232, 203, 72, 37, -19], [465, 242, 201, 89, 43, -21],
    [472, 257, 197, 95, 49, -22], [477, 275, 201, 100, 56, -20],
    [480, 291, 203, 103, 60, -18], [480, 305, 202, 104, 64, -16],
    [480, 315, 199, 105, 61, -14], [480, 322, 196, 102, 53, -14],
    [480, 327, 193, 95, 41, -12], [484, 330, 189, 76, 28, -9],
  ];
  b.body(gathered, 22, 94, {
    steps: 4, polish: 1,
    shade: (a, t) => .974 - .046 * smooth(.73, .95, t) + .018 * Math.sin(15 * a - 14 * t),
    shape: (_p, a, t, [cx, y, z, width, depth, cant]) => {
      const alpha = a - .49 * Math.sin(a);
      const s = Math.sin(alpha), c = Math.cos(alpha);
      const x = cx + width * s;
      const skirt = smooth(260, 320, y);
      const fall = 33 * smooth(.18, .98, s) + 26 * smooth(-.42, -.98, s) - 9 * crest((s - .055) / .39);
      const h = y + fall * skirt;
      const rim = 1 - crest((t - .77) / .05);
      const taper = smooth(228, 258, y) * smooth(329, 309, y);
      const spread = (x - 424 - .26 * (h - 223)) / (25 + .4 * Math.max(0, h - 223));
      const cord = x - 421 + .254 * (h - 244);
      const rising = 5.4 * Math.cos(10 * spread + .5 * Math.sin(.063 * h)) + 1.6 * Math.cos(16 * spread - .074 * h)
        - 7 * crest((cord - 1) / 5.7) + 6.7 * crest((cord - 13) / 10);
      const arc = h - 318 - .21 * (x - 515) + .012 * (x - 543) ** 2;
      const gathering = 4.8 * Math.sin(.47 * arc + .8 * Math.sin(.04 * x)) * smooth(253, 286, y)
        + 4.9 * Math.cos(13 * alpha - 4.4 * t) * smooth(309, 274, y);
      const ripple = mix(rising, gathering, smooth(478, 526, x));
      const knot = 6.5 * crest((x - 514) / 9) * crest((h - 320) / 13);
      const folds = (ripple * (.86 + .14 * rim) - 3.7 * Math.sin(5 * alpha + 17 * t)) * taper;
      return [x, h, z + c * (depth + folds - knot) + s * cant];
    },
  });
  if (b.far) return;
  // Round pins at the ends of the gathered folds.
  for (const [x, y, z] of [[397, 211, 237], [428, 231, 240], [540, 262, 222], [557, 258, 200]] as const) {
    b.oval(x, y, z, 5.4, 5.2, 5.4, 1, .1, 6);
  }
}
export function angel(b: Stone): void {
  b.part('hood', () => { hood(b); });
  b.part('mantle', () => { sleeves(b); });
  b.part('skirt', () => { dress(b); });
  b.part('bodice', () => { peplos(b); });
}
