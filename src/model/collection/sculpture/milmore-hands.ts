/** DT96 and the hand details in Douglas Yeo's photographs. Each tool reaches a hand.
 * The fingers that stay the chisel approach from behind it, the thumb hooking out in front. */
import { point, tau } from './milmore-stone.js';
import { cross, mad, norm } from './vec.js';
import type { V3 } from './vec.js';
import type { Row, Stone } from './milmore-stone.js';

function finger(b: Stone, profile: readonly Row[], shade = .985): void {
  b.cut(profile, 6, 12, { shade, polish: 1 });
}

function halt(b: Stone): void {
  // Angel's left arm from underneath the pin at the shoulder. Wrist in front of the sphinx.
  b.cut([[532, 266, 148, 14, 18], [551, 274, 145, 24, 23], [576, 274, 141, 26, 24],
    [607, 268, 135, 24, 23], [636, 262, 131, 22, 22], [661, 254, 127, 22, 21],
    [676, 247, 125, 21, 21], [699, 238, 111, 18, 18], [728, 220, 99, 15, 14],
    [758, 203, 86, 12, 10], [768, 197, 83, 12.5, 11], [780, 190, 83, 16.5, 13],
    [791, 184, 82, 18, 11.7], [798, 181, 80, 16.7, 9.5], [805, 176, 79, 10, 7]],
  12, 26, { polish: 1, shade: .982, shape: ([x, y, z], a, t) => [x, y, z + 1.3 * Math.cos(a) * Math.sin(2 * a + t * 7)] });
  finger(b, [[790, 176, 79, 6.4], [799, 168, 78, 6], [808, 162, 75, 5.2],
    [820, 154, 72, 4.5], [829, 151, 69, 1.9]]);
  finger(b, [[794, 178, 80, 6], [811, 174, 79, 5.6], [822, 168, 76, 5.1],
    [830, 161, 76, 4.1], [833, 158, 75, 2.2]], .946);
  finger(b, [[793, 187, 80, 6], [813, 185, 81, 5.4], [826, 178, 82, 4.2],
    [833, 173, 81, 3.5], [835, 171, 81, 1.7]], .951);
  finger(b, [[791, 196, 80, 5.6], [809, 196, 82, 4.9], [819, 193, 85, 4.7],
    [830, 187, 87, 3.9], [833, 185, 88, 1.8]], .965);
  finger(b, [[768, 196, 80, 3], [776, 185, 83, 8.7, 7.9], [784, 175, 88, 9.6, 8.9], [794, 164, 92, 6.8, 6],
    [801, 155, 93, 5.6], [804, 148, 92, 4.6], [804, 145, 90.7, 3], [804, 142.4, 90, 1.6]]);
}

/** Wrap the fingers round the shaft in its inclined plane. Keep the inner bend on the
 * chisel and return the fingertips under the palm, as seen from the two sides. */
function grip(b: Stone, j: number): void {
  const axis: V3 = [65, -75, 98];
  const at = mad([800, 173, 41], axis, .247 + j * .081);
  const u = norm([75, 65, 0]), p = norm(axis), v = cross(p, u);
  const r = 4.1 + j * .16;
  const radius = 6.41 + j * .36;
  const bends = b.far ? 6 : 14;
  const sides = b.far ? 6 : 12;
  const stations: { centre: V3; radial: V3; width: number }[] = [];
  for (const [run, rise, thick] of [[28, 11, .93], [17, 5, 1.21], [8, 1.4, 1.15]] as const) {
    stations.push({ centre: mad(mad(at, u, run), v, radius + rise), radial: v, width: thick * r });
  }
  for (let k = 0; k <= bends; k++) {
    const a = k * 4.15 / bends;
    const radial = mad(mad([0, 0, 0], u, -Math.sin(a)), v, Math.cos(a));
    const width = k === bends ? .48 * r : (.96 + .15 * Math.cos(a * 1.36)) * r;
    stations.push({ centre: mad(at, radial, radius), radial, width });
  }
  const base = b.grid(sides, stations.length, (i, k) => {
    const node = stations[k];
    if (!node) throw new Error('Finger section missing.');
    const a = tau * i / sides;
    const knuckle = 1.075 + .18 * Math.exp(-(((k - 3) / 3.6) ** 2));
    return point(...mad(mad(node.centre, p, -node.width * knuckle * Math.sin(a)), node.radial, node.width * Math.cos(a)));
  }, { wrap: true, flip: true, shade: (_, k) => k <= 7 ? .976 : .911 });
  for (const k of [0, stations.length - 1]) {
    const node = stations[k];
    if (!node) throw new Error('Finger end missing.');
    const ring = base + k * sides;
    const normal = cross(node.radial, p);
    const sign = k === 0 ? 1 : -1;
    const centre = b.vertex(...point(...node.centre), sign * normal[0], -sign * normal[1], sign * normal[2], .93);
    for (let i = 0; i < sides; i++) {
      const a = ring + i, c = ring + (i + 1) % sides;
      if (k === 0) b.tri(centre, a, c);
      else b.tri(centre, c, a);
    }
  }
}

function chisel(b: Stone): void {
  // The steel is carved out of the same marble. Its point meets the cut in the nemes.
  b.cut([[800, 173, 41, .75, .8], [810, 161.5, 56, 2.9, 4.2], [850, 115.3, 116.4, 3.8, 5.8],
    [862, 101.5, 134.5, 4.3, 6.5], [865, 98, 139, 4.5, 6.5]], 8, 16, { shade: .95, steps: 1 });
}

function carve(b: Stone): void {
  // The shoulder tapers inside the shirt at the diagonal armhole through (1009,304).
  // The last section through the raised elbow opens into the supinated forearm.
  b.cut([[1058, 345, 163, 18, 20], [1031, 324, 176, 31, 32, 6],
    [1018, 312, 188, 33, 35, 11], [1013, 308, 190, 35, 36.2, 12],
    [1009, 304, 190, 34.9, 35.3, 13], [1007, 302, 190.3, 34.8, 35.1, 13],
    [1001, 297, 191.1, 34.8, 35.1, 11], [992, 290, 193.2, 32.6, 34.1, 9],
    [981, 284, 197, 30, 31.3, 7], [963, 277, 202, 25, 25, 2],
    [944, 266, 197, 22, 23], [929, 255, 189, 22, 23, 3],
    [915, 248, 180, 19, 21, 4], [906, 240, 171, 18, 18, 3], [895, 231, 160, 20, 19, 1],
    [880, 216, 148, 17, 17, -1], [867, 200, 135, 14.7, 15],
    [854, 188, 125, 13.9, 13.3], [846, 180, 116, 13.4, 13.5, -3],
    [841, 175, 110, 14, 13, -7], [836, 170, 104, 17.3, 15.5, -10],
    [831, 160, 98, 20.3, 14.9, -16], [829, 155, 96, 19, 14.2, -16],
    [825, 149, 91, 17, 13.5, -15.2], [822, 146, 88, 15.6, 11.2, -13.4],
    [820, 144, 83, 12, 8, -10.5], [818, 142, 80, 7, 5.4, -6]], 13, 32, {
    angle: -2.306, steps: 3, polish: 1,
    shade: (a, t) => .982 - .074 * Math.exp(-(((t * 26 - 4.8) / .58) ** 2)) * Math.max(0, Math.cos(a)),
    shape: ([x, y, z], a, t) => {
      const c = Math.cos(a), s = Math.sin(a);
      const shoulder = Math.exp(-(((t * 26 - 7.2) / 2.53) ** 2));
      const forearm = Math.exp(-(((t * 26 - 14) / 2.73) ** 2));
      const sinew = 1.45 * Math.sin(3 * a - 3 * t) * Math.sin(t * Math.PI);
      const mass = 2.5 * shoulder * Math.cos(2.7 * s + .43) + forearm * (1.3 * Math.sin(3 * a + t * 4) - .23);
      const palm = Math.exp(-(((26 * t - 23.1) / 1.84) ** 2));
      const knuckles = palm * (1.92 * Math.cos(10.4 * s - 1.12) - .44 * s + 1.33);
      return [x, y, z + c * (sinew + mass + knuckles)];
    },
  });
  b.cut([[841, 172, 103, 6, 8], [846, 162, 107, 8, 8], [849, 149, 111, 7.5, 8],
    [850, 139, 114, 5.5, 6.6],
    [850, 128, 116, 5.8, 6], [852, 122, 119, 5.5, 5.7], [856, 116, 122, 4.6, 5],
    [858, 114, 123, 2.1, 3]], 7, 16, {
    polish: 1, shade: (a, t) => .983 - .092 * Math.max(0, Math.cos(a)) * Math.exp(-(((t - .73) / .05) ** 2)),
  });
  for (let j = 0; j < 4; j++) grip(b, j);
}
function mallet(b: Stone): void {
  // Elbow out, forearm nearly along the line of sight in DT96. Yeo's right view shows the tool.
  b.cut([[1110, 312, 147, 15, 16], [1120, 340, 135, 27, 25], [1127, 364, 139, 26, 26, 2],
    [1129, 384, 145, 23, 23, 3], [1129, 402, 154, 20, 22, 2], [1127, 424, 168, 17.8, 20],
    [1127, 441, 179, 17.5, 20, -1], [1129, 460, 188, 20.5, 21, -2],
    [1128, 476, 192, 20, 20], [1127, 496, 189, 14, 15], [1125, 503, 186, 5, 7]],
  11, 24, {
    polish: 1, shade: .973,
    shape: ([x, y, z], a, t) => {
      const k = Math.sin(Math.PI * t) * (2.4 * Math.sin(3 * a + 2 * t) - 1.3 * Math.cos(4 * a + 6 * t));
      return [x + Math.sin(a) * k, y, z + Math.cos(a) * k];
    },
  });
  b.cut([[1129, 493, 183, 8, 9], [1133, 477, 163, 18, 23], [1133, 459, 142, 16, 23],
    [1132, 438, 119, 14, 22], [1128, 412, 89, 11, 17], [1126, 397, 76, 11, 14],
    [1123, 383, 68, 17, 14], [1119, 371, 65, 14, 12], [1117, 366, 64, 7, 11]],
  10, 20, { shade: .936 });
  b.cut([[1129, 339, 69, 5, 6], [1125, 372, 62, 5, 6], [1116, 411, 47, 4.8, 6], [1116, 414, 46, 4.5, 6]], 7, 13, { shade: .907 });
  // Faceted hammer head and chamfered heel.
  b.cut([[1122, 326, 72, 14, 23, 2], [1123, 328, 72, 18, 26, 2], [1125, 351, 67, 17, 27, 2],
    [1125, 358, 65, 17, 27, 1], [1126, 360, 65, 14, 24]], 8, 12, { steps: 1, shade: .94 });
  if (b.far) return;
  for (let j = 0; j < 4; j++) {
    const x = 1117 - 1.4 * j, y = 367 + 6 * j;
    finger(b, [[x + 16, y, 71, 2], [x + 11, y, 61, 4.5], [x + 5, y + 1, 54, 4.1],
      [x - 3, y + 2, 53, 3.9], [x - 5, y + 3, 59, 3]], .93);
  }
}

function poppies(b: Stone): void {
  // The near arm passes in front of the folded cloth. Elbow points left and slightly away.
  b.body([[395, 208, 221, 8, 9], [388, 219, 232, 16, 18], [379, 237, 241, 20, 24], [368, 259, 246, 23, 27],
    [354, 292, 254, 24, 24], [337, 332, 261, 21, 20], [328, 361, 268, 19, 18],
    [331, 381, 274, 21, 19], [341, 413, 279, 18, 17], [353, 448, 284, 14, 14],
    [365, 466, 289, 12, 11], [374, 477, 296, 15, 13], [383, 491, 304, 18, 13],
    [390, 505, 307, 17, 12], [393, 513, 307, 11, 9], [394, 518, 306, 4, 5]], 12, 24, {
    shade: .985,
    shape: ([x, y, z], a, t) => [x, y, z + Math.cos(a) * (1.2 * Math.sin(3 * a - .4 + 5 * t))],
  });
  finger(b, [[375, 478, 295, 5], [393, 482, 295, 7], [403, 489, 293, 5],
    [414, 505, 297, 4], [419, 510, 302, 2]]);
  finger(b, [[378, 483, 300, 3], [384, 493, 310, 6], [394, 507, 317, 6.3], [398, 523, 319, 5.3],
    [405, 532, 318, 4.7], [411, 535, 316, 2.7], [413, 535, 313, 1.6]]);
  for (let j = 0; j < 3; j++) {
    const x = 376 + 5 * j, y = 501 + 4 * j;
    finger(b, [[x - 3, y - 6, 304, 4], [x + 3, y, 313, 5.2 - .45 * j],
      [x + 6, y + 8, 311, 4], [x + 11, y + 11, 303, 2]], .954);
  }
  // Gripped stalks, three heavy heads and the dry leaves curling up away from them.
  const stems: readonly Row[] = [[478, 565, 307, 10], [500, 577, 308, 10], [511, 559, 309, 9]];
  for (const [i, [x, y, z, w]] of stems.entries()) {
    b.cut([[334, 427, 266, 1.7], [395, 507, 306, 2.3], [433, 535, 302, 2],
      [x - 13, y - 3, z - 7, 1.7], [x, y, z, 2.2]], 5, 8, { shade: .935, steps: 1 });
    const start = b.vertexCount;
    b.cut([[x - 5, y - 2, z - 3, 3], [x, y, z, w * .66], [x + 5, y + 7, z + 3, w],
      [x + 6, y + 14, z + 6, w * .74], [x + 8, y + 17, z + 4, 3]], 6, 15, {
      shade: .943, shape: ([u, v, r], a, t) => [u + Math.sin(a) * Math.sin(a * 5 + 4 * t), v, r + Math.cos(a) * Math.sin(a * 5 + 4 * t)],
    });
    if (!b.far) {
      // Narrow lips of the drooping flowers, turned out above the seed heads.
      b.cut([[x + 1, y + 3, z + 10, 3, 2], [x + 4, y + 7, z + 12, 8, 3],
        [x + 5, y + 11, z + 14, 11, 3], [x + 5, y + 15, z + 15, 9, 3],
        [x + 6, y + 18, z + 11, 5, 3]], 5, 12, {
        shade: .976, polish: 1,
        shape: ([u, v, r], a, t) => [u, v, r + Math.cos(7 * Math.sin(a) + 4 * t) * Math.sin(Math.PI * t) * 1.84],
      });
      for (const s of [-1, 1]) {
        b.cut([[x - 2, y - 6, z, 1], [x + 9 * s, y, z + 5, 5.4, 6],
          [x + 10 * s, y + 7, z + 11, 6.4, 4], [x + 9 * s, y + 13, z + 13, 3.5, 3],
          [x + 6 * s, y + 14, z + 14, 1]], 5, 8, { vertical: true });
      }
    }
    // The outer heads turn away from the middle one about their own attachments.
    const angle = [-.57, .19, .68][i] ?? 0;
    const c = Math.cos(angle), s = Math.sin(angle);
    const [px, py] = point(x, y, z);
    b.transform(start, [[c, s, 0], [-s, c, 0], [0, 0, 1]], [px * (1 - c) + py * s, py * (1 - c) - px * s, 0]);
  }
  // Three separate poppy leaves, curled rather than flat. The centre vein and
  // the lifted edges follow the changing width all the way to the tip.
  const leaf = (rows: readonly Row[], curl: number): void => {
    b.cut(rows, 9, 25, {
      steps: 3, polish: 1,
      shade: (a, t) => .956 + .033 * Math.sin(4 * a + t * 9),
      shape: ([x, y, z], a, t) => {
        const s = Math.sin(a);
        const rim = s * s * (curl + 2.7 * Math.cos(15 * t + 3 * s));
        const crest = 4.3 * Math.exp(-(((s - .12 * Math.sin(7 * t)) / .18) ** 2));
        const vein = 1.3 * Math.sin(28 * t - Math.abs(s) * 5);
        return [x, y, z + (rim + crest + vein - 1.2) * Math.sin(t * Math.PI) * (b.far ? .63 : 1)];
      },
    });
  };
  leaf([[402, 515, 308, 3, 3], [417, 534, 308, 8, 5], [426, 550, 307, 14, 7],
    [438, 562, 309, 15, 7], [446, 570, 309, 17, 6], [454, 577, 311, 12, 5],
    [460, 587, 316, 5, 4], [459, 593, 314, 1.9, 2]], -6.3);
  leaf([[407, 515, 307, 2, 3], [436, 526, 298, 7, 4], [458, 531, 294, 10, 4],
    [474, 535, 296, 14, 5], [489, 540, 298, 12, 5], [500, 538, 298, 12, 5],
    [512, 532, 299, 9, 5], [519, 527, 304, 2, 2]], 8);
  leaf([[405, 516, 308, 2, 3], [419, 518, 313, 5, 4], [432, 520, 315, 8, 4],
    [441, 519, 316, 7, 4], [450, 524, 318, 10, 4], [460, 528, 320, 11, 5],
    [466, 536, 321, 6, 4], [468, 542, 318, 2, 3]], 7.5);
}
export function hands(b: Stone): void {
  b.part('poppies', () => { poppies(b); });
  b.part('angelHand', () => { halt(b); });
  b.part('chisel', () => { chisel(b); });
  b.part('carvingArm', () => { carve(b); });
  b.part('mallet', () => { mallet(b); });
}
