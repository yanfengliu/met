/** French's windblown hood, pins and drapery. The hood and both sleeves have open returns. */
import { station } from './milmore-stone.js';
import type { Row, Stone } from './milmore-stone.js';
import { mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

/** Stations along the free edge. Last three values are the distances to the outer surface. */
const RIM: Row[] = [
  [306, 291, 195, -8, -3, 1], [324, 251, 210, -9, -4, 4], [344, 228, 221, -8, -7, 6],
  [374, 212, 233, -7, -8, 6],
  [410, 201, 249, -5, -10, 8], [453, 175, 262, -4, -11, 9], [493, 151, 268, -3, -10, 8],
  [527, 149, 257, 0, -11, 8], [561, 147, 243, 1, -9, 9], [599, 151, 220, 3, -9, 6],
  [620, 162, 201, 6, -8, 2], [635, 181, 177, 8, -3, 1], [639, 203, 152, 7, 2, -3],
  [635, 224, 131, 5, 4, -4], [626, 237, 114, 4, 5, -4],
];

const ridge = (t: number): number => Math.exp(-t * t);

function hood(b: Stone): void {
  // The veil billows out over the cheek before it turns back to the shoulder.
  // Its outside and the recess under the brow meet in a rolled double hem.
  const arch = (side: number) => (u: number, v: number): V3 => {
    const [x, y, z, w, h, f] = station(RIM, u * (RIM.length - 1));
    const c = Math.sin(Math.PI * u);
    const fold = Math.sin(Math.PI * v);
    const flutter = 1.8 * Math.sin(u * 28 + v * 3) + 1.27 * Math.cos(u * 54 - 3 * v);
    const rim = ridge((v - .901 - .024 * Math.cos(u * 19)) / .061);
    const band = ridge((v - .63 - .106 * Math.sin(u * 8)) / .077);
    const seam = c * (1.08 * rim + 1.11 * band);
    const round = side + seam * (.31 + .95 * side);
    return [mix(451 + (x - 491) * .65, x, v) + w * round + fold * (u - .46) * 40,
      mix(161 + (y - 162) * .81, y, v) - fold * (11 + 19 * c) + round * h + flutter * c,
      mix(79 + 4 * u, z, v) + round * f + side * rim * 4 * c + 2.6 * Math.sin(39 * u) * v];
  };
  b.panel(b.far ? 23 : 60, b.far ? 7 : 23, arch(1), arch(0), (u, v) => .97 + .065 * v + .014 * Math.cos(31 * u),
    { polish: 1, roll: [0, -.002, .014] });

  // The narrow ridge behind the lip is a second turn of the same fabric.
  b.cut([[442, 140, 208, 3, 9], [455, 132, 217, 6, 17], [479, 123, 221, 7, 18],
    [511, 118, 222, 7, 19], [542, 115, 214, 7, 20], [576, 120, 203, 8, 22],
    [601, 130, 193, 9, 21], [618, 146, 174, 7, 15], [632, 166, 157, 5, 9],
    [636, 180, 146, 2, 6]], 7, 17, {
    steps: 3, angle: 1.31,
    shape: ([x, y, z], a, t) => [x, y + Math.sin(14 * t) * 1.6, z + Math.sin(3 * a - t * 12)],
  });
  b.body([[507, 88, 149, 9, 8], [503, 91, 153, 26, 23], [501, 96, 157, 39, 33],
    [499, 103, 161, 46, 41], [504, 111, 162, 53, 46], [517, 120, 165, 74, 49],
    [522, 131, 161, 81, 48], [502, 152, 138, 69, 40], [470, 194, 128, 48, 42]], 13, 32, {
    shade: .987, steps: 3,
    shape: ([x, y, z], a, t) => [x, y, z + Math.cos(a) * (3 * Math.sin(8 * t + 4 * a)
      - 6 * ridge((y - 107 + .15 * (x - 502)) / 3.8)) * Math.sin(Math.PI * t)],
  });
  b.cut([[452, 173, 113, 14, 17], [510, 186, 110, 29, 30], [552, 196, 106, 32, 34],
    [582, 215, 104, 28, 28], [611, 232, 113, 15, 19],
    [637, 242, 118, 8, 12], [661, 246, 118, 4, 7]], 8, 20, { shade: .995 });
}
function sleeves(b: Stone): void {
  // Upper arm over a deep curved drape. Front and back describe a free hanging hem.
  const sleeve = (side: number) => (u: number, v: number): V3 => {
    const left = 528 + 24 * v;
    const edge = mix(691, 733, v) - 10 * Math.sin(v * Math.PI);
    const t = Math.sin(u * Math.PI);
    const crest = ridge((u - .954 + v * .34) / .08);
    const piping = Math.exp(-(((u - .056 + v * .022) / .042) ** 2));
    const lip = 8 * ridge((u - .89 + .08 * v) / .095) + 4 * ridge((v - .951) / .052);
    const sweep = u + .36 * v - .147 * Math.sin(2.6 * v);
    return [mix(left, edge, u), mix(277 - u * 36, 426 + 90 * t - 5 * u - 6 * Math.sin(5.7 * u), v),
      mix(154 - 85 * u, 182 - 54 * u - 19 * t, v) - 40 * Math.sin(v * Math.PI) * (1 - u)
        + (17 * Math.cos((sweep - .74) * 13) + 5 * Math.cos(sweep * 23 + .57)) * t * (.56 + .44 * v)
        + side * 8 + lip + (15 * crest + 17 * piping) * (.37 + .63 * Math.sin(v * Math.PI))];
  };
  b.panel(b.far ? 13 : 38, b.far ? 8 : 24, sleeve(1), sleeve(0), (u, v) => .94 + .046 * v + .02 * u,
    { polish: 2, roll: [0, -.008, .004] });
  // Open return of the mantle, cupped behind the bare right arm. Its outer lip
  // continues over the shoulder and into the pin, then turns under at the hip.
  const returnEdge: Row[] = [
    [383, 197, 224, 13, -5], [362, 207, 228, 47, 3], [339, 227, 224, 80, 11],
    [321, 254, 217, 118, 23], [302, 291, 210, 141, 33], [293, 330, 209, 157, 36],
    [302, 367, 201, 139, 42], [323, 399, 198, 103, 48],
    [354, 436, 212, 63, 36], [370, 448, 215, 45, 24], [378, 454, 218, 32, 14],
  ];
  const spread = (side: number) => (u: number, v: number): V3 => {
    const [x, y, z, w, d] = station(returnEdge, v * (returnEdge.length - 1));
    const weight = Math.sin(Math.PI * v) * smooth(1, .84, v);
    const hollow = -53 * Math.sin(Math.PI * u) * weight;
    const rim = 16 * Math.exp(-(((u - .08) / .1) ** 2)) * weight;
    const pocket = 8 * Math.sin(9 * u + .6 * Math.sin(v * 11)) * weight;
    return [x + w * u, y, z + d * u + hollow + rim + pocket - 14 * side];
  };
  b.panel(b.far ? 8 : 21, b.far ? 10 : 28, spread(0), spread(1), .984, { polish: 2 });
  // The wide edge goes over the shoulder and is gathered into the pins.
  b.cut([[320, 282, 200, 4, 9], [329, 252, 211, 11, 15], [343, 230, 226, 14, 19],
    [362, 216, 234, 13, 21], [378, 207, 239, 10, 20], [394, 208, 241, 11, 17],
    [408, 215, 237, 13, 18], [428, 229, 226, 9, 16], [439, 234, 217, 6, 10]], 8, 22, {
    angle: 1.82, steps: 3, polish: 1,
    shape: ([x, y, z], a, t) => [x, y, z + Math.cos(a) * Math.sin(4 * a + t * 8) * 2 * Math.sin(Math.PI * t)],
  });
}
/** Seen almost edge-on above the hip, the smooth panel opens abruptly
 * behind the flowers. Its hem cuts diagonally across the pleated layer.
 * Each row records left edge, height, depth, width, depth change and bow. */
const APRON: Row[] = [
  [422, 312, 224, 41, 18, 8], [412, 353, 235, 63, 25, 12],
  [401, 393, 222, 89, 46, 22], [391, 437, 205, 99, 69, 27],
  [377, 466, 193, 111, 83, 35], [367, 484, 185, 120, 90, 38],
  [357, 508, 181, 126, 94, 47], [339, 559, 185, 140, 94, 49],
  [319, 617, 182, 156, 101, 50], [307, 656, 176, 163, 106, 51],
  [304, 682, 175, 165, 106, 51], [302, 693, 175, 166, 106, 51],
  [299, 709, 175, 168, 106, 51], [293, 734, 178, 170, 103, 51],
  [283, 781, 195, 170, 88, 43], [276, 829, 197, 160, 86, 35],
  [272, 861, 197, 161, 77, 32], [273, 868, 193, 159, 74, 28],
];

function apron(b: Stone): void {
  const sheet = (back: boolean) => (u: number, v: number): V3 => {
    const [x0, y0, z0, w, d, bow] = station(APRON, v * (APRON.length - 1));
    const t = .18 * u + .41 * (1 - Math.cos(Math.PI * u));
    const x = x0 + t * w;
    const hem = smooth(.758, .979, v);
    const dart = .6 * (351 - x) + .008 * (x - 351) ** 2;
    const y = y0 + (61 * t + 9 * Math.sin(Math.PI * t)) * hem
      + dart * ridge((x - 322) / 34) * ridge((y0 - 686) / 74);
    const pinch = (y - 687 - dart) / 11;
    const fold = ridge((x - 334) / 27);
    const knee = 11 * ridge((x - 341) / 42) * ridge((y - 652) / 47);
    const cut = fold * (14 * ridge(pinch) + 5 * ridge((pinch + 1) / 1.8) - 9 * ridge((pinch - 1.5) / 2));
    const crease = ridge((y - 773 + .51 * (x - 326)) / 18) * ridge((x - 304) / 47);
    const drift = 2.72 * Math.cos(7.9 * u - v * 3) - 1.9 * Math.cos(12 * u + 4 * v);
    const ripples = hem * (3 * Math.sin(17 * t + 8 * v) + 3.3 * Math.cos(25 * t - 12 * v));
    const edge = 6 * t ** 14 + 4 * smooth(.962, 1, v);
    const returnDepth = 14 - 10 * (1 - u) ** 6;
    return [x, y, z0 + t * d + bow * Math.sin(Math.PI * u) + knee - cut + 6 * crease
      + drift + ripples - edge - (back ? returnDepth : 0)];
  };
  b.panel(b.far ? 11 : 35, b.far ? 17 : 51, sheet(false), sheet(true),
    (_u, v) => 1 - .03 * v, { polish: 1, roll: [0, -.006, .002] });

  // The folded return above the elbow curves back towards the waist.
  b.body([[398, 320, 210, 14, 15], [398, 340, 215, 26, 22], [398, 364, 215, 33, 28],
    [397, 392, 216, 35, 32], [393, 412, 221, 33, 37], [393, 431, 221, 30, 32],
    [397, 445, 219, 24, 24], [400, 451, 214, 15, 15]], 11, 32, {
    polish: 1, shape: ([x, y, z], a, t) => {
      const seam = (y - 418 - .52 * (x - 390)) / 15;
      const fold = 7.8 * ridge((seam - 1.15) * 1.3) - 12 * ridge(seam) + 4 * Math.sin(3 * a + t * 6);
      return [x, y, z + Math.cos(a) * fold * Math.sin(t * Math.PI)];
    },
  });
  const lap: Row[] = [[447, 311, 245, 7, 6], [436, 321, 252, 17, 19],
    [424, 335, 260, 24, 27], [419, 353, 263, 25, 26], [417, 376, 264, 20, 27],
    [416, 397, 258, 15, 19], [417, 415, 252, 11, 14], [414, 431, 242, 7, 12], [407, 442, 235, 3, 7]];
  const folded = (back: boolean) => (u: number, v: number): V3 => {
    const [x, y, z, w, d] = station(lap, v * (lap.length - 1));
    const s = 2 * u - 1;
    const lip = -6 * ridge((s + .035 + .29 * Math.sin(6.1 * v)) / .19) * Math.sin(v * Math.PI);
    const under = back ? 17 - 7 * u ** 4 : 0;
    return [x + s * w, y - .22 * w * s, z + d * (.7 - .55 * s * s + .33 * Math.cos(5 * u + 4 * v))
      + lip - 7 * u ** 4 - under];
  };
  b.panel(b.far ? 6 : 17, b.far ? 8 : 22, folded(false), folded(true), .993, { polish: 1 });
}

function dress(b: Stone): void {
  // The belt, hip and length of the skirt form a continuous return. Four
  // crests start below the tie and travel in arcs over the knee. The
  // heavier apron covers the left two at the waist but frees them lower down.
  b.body([[485, 313, 190, 54, 49], [488, 332, 192, 61, 56], [490, 351, 193, 59, 50],
    [490, 361, 192, 58, 53], [488, 375, 197, 61, 55], [490, 397, 200, 65, 60],
    [493, 434, 198, 67, 65], [487, 456, 196, 74, 63], [478, 477, 194, 85, 65],
    [462, 514, 190, 100, 65], [446, 594, 187, 107, 63], [435, 666, 185, 112, 66],
    [424, 749, 186, 113, 66], [415, 812, 189, 117, 68], [406, 864, 189, 123, 67],
    [393, 907, 192, 132, 68], [391, 919, 191, 130, 68], [390, 929, 194, 133, 69],
    [390, 935, 190, 134, 68], [389, 936, 188, 128, 66]], 42, 116, {
    steps: 3, polish: 1, shade: (a, t) => .995 + .013 * Math.cos(11 * a + 4 * t),
    shape: (_p, a, t, [xc, y, z, w, d]) => {
      const alpha = a - .735 * Math.sin(a - .657);
      const s = Math.sin(alpha), c = Math.cos(alpha);
      const x = xc + w * s;
      const left = 449 - 73 * smooth(477, 904, y);
      const u = (x - left) / (xc + w - left);
      const v = (y - 364) / 572;
      const q = u + .074 * Math.sin(5 * u - 6.2 * v) + .053 * Math.cos(9 * v + 2 * u)
        - .031 * Math.sin(11 * u + 3.5 * v) * smooth(565, 842, y);
      const crest = (at: number, r: number) => ridge((q - at) / r);
      const main = 9 * crest(.354, .094) - 6 * crest(.441, .055)
        + 13 * crest(.524, .079) - 7 * crest(.617, .042)
        + 8 * crest(.672, .06) - 9 * crest(.754, .047)
        + 9 * crest(.83, .065) - 5 * crest(.913, .029);
      const flounce = Math.sin(27 * u - v * 7 + 1.5 * Math.cos(6 * u)) * smooth(.72, .985, v);
      const wrinkles = smooth(.26, .046, v) * Math.sin(13.3 * Math.PI * u + 2.3 * Math.sin(16 * v));
      const open = smooth(358, 390, y) * smooth(936, 914, y);
      const crumple = .51 + .49 * Math.cos(6 * u + 2.6 * v) ** 2;
      const reveal = smooth(-.03, .49, c) * smooth(-.13, .26, u);
      const pleats = (main * (b.far ? .89 : 1) * crumple + 3.8 * wrinkles + 6.3 * flounce) * reveal;
      const returnFold = 4.3 * Math.sin(11 * alpha + t * 3 + 1.4 * Math.sin(a * 3 - 5 * t)) * (1 - reveal);
      const fold = (pleats + returnFold) * open;
      const under = 16 * smooth(0, -.75, s) * smooth(411, 510, y) * smooth(933, 865, y);
      return [x + .54 * s * fold, y + 3.7 * flounce * open * reveal, z - under + c * (d + fold) + pleats * open * .47];
    },
  });
  // The block behind the cape spans the narrow distance to the second wing.
  b.body([[507, 430, 104, 31, 21], [542, 606, 96, 44, 28], [564, 745, 153, 41, 28],
    [564, 872, 148, 51, 37], [571, 897, 143, 42, 32]], 8, 16, { shade: .97 });
  apron(b);
  b.body([[502, 905, 191, 6, 6], [515, 917, 208, 15, 17],
    [521, 925, 217, 22, 19], [522, 931, 219, 21, 18], [523, 935, 218, 17, 16]], 7, 19, { shade: .97 });
}
function peplos(b: Stone): void {
  // Cloth pressed to the ribs and caught at the waist, visible between
  // the gathered upper folds and the first pleats below the girdle.
  b.body([[463, 215, 180, 34, 36], [464, 226, 181, 51, 43], [474, 244, 181, 71, 42],
    [479, 280, 180, 82, 45], [486, 303, 189, 79, 48], [486, 311, 189, 73, 46],
    [490, 323, 186, 61, 43], [490, 338, 181, 51, 41]], 17, 39, {
    steps: 2, shade: .995,
    shape: ([x, y, z], a) => [x, y, z + Math.cos(a) * (1.4 * Math.sin(9 * a + y * .12) - 4 * ridge((y - 367) / 5))],
  });
  // A low, puckered fold turns up into the tie on the right. Stop it
  // short of the smooth return behind the upper arm on the left.
  b.body([[493, 303, 209, 37, 25], [493, 315, 214, 50, 33], [492, 324, 217, 54, 36],
    [493, 338, 219, 56, 38], [494, 347, 219, 54, 38], [497, 353, 218, 50, 36],
    [499, 359, 214, 43, 34], [496, 363, 207, 32, 29]], 26, 68, {
    steps: 4,
    polish: 1, shade: (a, t) => .993 + .025 * Math.sin(15 * a + 3 * t),
    shape: (_p, a, t, [xc, y, z, w, depth]) => {
      const angle = a - .39 * Math.sin(a);
      const x = xc + Math.sin(angle) * w;
      const u = x - 509 + .51 * (y - 323) + .0031 * (x - 485) ** 2;
      const comb = (3.71 * Math.sin(.27 * u - .41 * Math.sin(t * 8)) - 3.4 * ridge((u + 2) / 4.5)) * ridge((x - 485) / 30);
      const seam = (y - 324 + 6 * Math.sin(a) - .19 * (x - 470)) / 6;
      const tuck = 4.7 * Math.cos(.23 * (x - 522) - .13 * (y - 344) + .61 * Math.sin(a + 10 * t)) * ridge((x - 525) / 21);
      const gather = ridge((x - 509) / 16) * (3 * ridge((seam - 1) / 1.2) - 4.9 * ridge(seam / .76));
      const fold = (comb + tuck + gather + 1.36 * Math.cos(a * 9 + 8 * t)) * Math.sin(Math.PI * t);
      return [x, y + 3.3 * Math.sin(4 * a - .61) * Math.sin(t * Math.PI), z + Math.cos(angle) * (depth + fold)];
    },
  });

  // The upper edge rises to the shoulder. Sketch each fall between
  // the two pins on the left and a line of tension at the central tie.
  const gathered: Row[] = [
    [394, 201, 221, 8, 9], [402, 211, 221, 21, 19, -6], [418, 223, 213, 39, 29, -11],
    [451, 233, 201, 74, 42, -23], [464, 242, 200, 90, 46, -27],
    [469, 256, 200, 95, 50, -28], [472, 268, 201, 96, 52, -26],
    [475, 277, 202, 100, 54, -24], [478, 288, 204, 103, 57, -23],
    [479, 301, 207, 103, 61, -21], [480, 309, 205, 102, 64, -18],
    [479, 315, 202, 98, 63, -17], [478, 319, 199, 94, 56, -16], [482, 323, 196, 85, 48, -12],
    [484, 326, 194, 65, 40, -8],
  ];
  b.body(gathered, 36, 103, {
    steps: 4, polish: 1, shade: (a, t) => .993 - .028 * smooth(.73, .97, t) + .017 * Math.sin(13 * a - 14 * t),
    shape: (_p, a, t, [cx, y, z, width, depth, cant]) => {
      const alpha = a - .37 * Math.sin(a - .43);
      const s = Math.sin(alpha), c = Math.cos(alpha);
      const x = cx + width * s;
      const tie = ridge((x - 515) / 10);
      const fall = 37 * smooth(.27, .9, s) + 24 * smooth(-.34, -.95, s)
        - 5.7 * ridge((s + .09) / .37) - 2.1 * tie;
      const h = y + fall * smooth(251, 318, y);
      const spread = x - 426 - .41 * (h - 226);
      const turn = x - 414 + .242 * (h - 246);
      const drape = 3.2 * Math.cos(.195 * spread + .7 * Math.sin(.064 * h))
        + 1.47 * Math.cos(.475 * spread - .074 * h) * ridge((x - 458) / 28)
        - 9 * ridge((turn + 14) / 5) + 9.3 * ridge((turn - 2) / 9)
        - 8 * ridge((turn - 12) / 5.8) + 7.7 * ridge((turn - 21) / 9);
      // The broad fold above the knot is smooth. The descending folds
      // under the raised arm have a much tighter pitch.
      const pin = x - 541 - .44 * (h - 262) + .0031 * (h - 262) ** 2;
      const pull = (-6 * ridge((pin + 6) / 6) + 4.7 * ridge((pin - 2) / 7)
        - 7 * ridge((pin - 10) / 5.4) + 7 * ridge((pin - 17) / 7)) * smooth(313, 282, h);
      const arc = h - 311 - .33 * (x - 514) + .011 * (x - 537) ** 2;
      const roll = 8.8 * ridge(arc / 8.4) - 7.4 * ridge((arc - 11) / 6.3)
        + 5.7 * ridge((arc - 21) / 7.7) - 4.2 * ridge((arc - 31) / 6.8);
      const gathering = pull + roll + 3.1 * Math.cos(16 * alpha - 6.3 * t) * smooth(306, 274, y);
      const ripple = mix(drape, gathering, smooth(482, 533, x));
      const knot = -12 * tie * ridge((h - 319) / 17) + 5 * ridge((x - 503) / 8) * ridge((h - 308) / 17)
        + 6 * ridge((x - 538) / 20) * ridge((h - 312 - .13 * (x - 525)) / 6);
      const folds = (ripple + knot) * smooth(217, 246, y) * smooth(325, 312, y);
      return [x + s * .26 * folds, h, z + c * (depth + folds) + s * cant];
    },
  });

  // Falls from the two pins join the main cloth with a deep return
  // seen between the arm and the bust.
  b.cut([[397, 210, 239, 4, 5], [399, 221, 240, 9, 11], [403, 241, 241, 12, 14],
    [399, 263, 240, 12, 14], [396, 287, 239, 14, 17], [393, 312, 236, 13, 18],
    [387, 328, 228, 11, 16], [384, 341, 213, 4, 6]], 8, 23, {
    shape: ([x, y, z], a, t) => [x, y, z + Math.cos(a) * (2.6 * Math.sin(4 * a + 3 * t)) * Math.sin(Math.PI * t)],
  });
  if (b.far) return;
  for (const [x, y, z] of [[396, 214, 255], [431, 231, 245], [539, 262, 218], [558, 260, 195]] as const) {
    b.oval(x, y, z, 5.3, 4.7, 4.5, 1, .21, 7);
  }
}
export function angel(b: Stone): void {
  b.part('hood', () => { hood(b); });
  b.part('mantle', () => { sleeves(b); });
  b.part('skirt', () => { dress(b); });
  b.part('bodice', () => { peplos(b); });
}
