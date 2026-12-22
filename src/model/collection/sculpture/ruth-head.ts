/** Loose waves across the ear and a low knot at the nape. The cascading locks on
 * Ruth's left follow the projecting edge of her mantle over the shoulder. */
import { bell, oval, place, spot, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { smooth } from './vec.js';

function hair(x: number, y: number, z: number): number {
  const a = Math.atan2(x, z + 12), u = Math.abs(a);
  const wave = Math.sin(y * .127 + z * .047 + Math.sin(a * 2)) + .46 * Math.sin(y * .155 + .033 * x - .027 * z);
  const border = 70 - 26 * smooth(0, .96, u) - 62 * smooth(.86, 1.42, u) - 19 * smooth(1.37, 1.92, u)
    - 29 * smooth(1.88, 2.83, u) - 4.7 * wave;
  const edge = y - border;
  const rise = smooth(-4.2, 8, edge);
  const crestHeight = 5.6 + smooth(101, 71, y) * smooth(1.44, .83, u) * (1.94 * Math.cos(13 * u - .14 * edge) - 1.15 * Math.sin(3 * a + .33 * edge));
  const ridge = (3.9 * bell((edge - 5) / 6) - 2.4 * bell((edge - 13.3) / 3.2)) * smooth(.08, .41, u) * smooth(1.46, .97, u);
  const curl = (1 - smooth(1.73, 2.06, u)) * smooth(.13, .51, u) * smooth(95, 55, y);
  const part = bell(x / 2.4) * smooth(-34, 20, z);
  const crest = Math.sin(12 * a - y * .129 - 1.8 * wave) + .34 * Math.cos(28 * a + .18 * y + 1.4 * wave);
  const lines = Math.sin(.28 * y - 1.6 * wave - .092 * z + 1.56 * Math.cos(a * 3));
  return rise * (crestHeight - 4.3 * part + 1.43 * lines + ridge + (3.16 + 1.74 * wave + 1.46 * crest) * curl
    + 1.89 * bell((y - border - 8) / 11) + 5.4 * spot((u - 1.46) / .4, (y - 15) / 33));
}

/** The centre part opens onto the high forehead. The two ridges over
 * the ears break into shorter loops above the hollow of each temple. */
function waves(out: Out): void {
  for (const side of [-1, 1]) {
    const lock = (path: Node[], depth: number): void => {
      const nodes: Node[] = path.map(([x, y, z, r], k) =>
        [x * side, y + side * 1.72 * Math.sin(1.41 * k), z, r]);
      sweep(out, nodes, {
        front: [side, .48, .94], sides: [5, 15], depth,
        shade: (a, t) => .9 + .1 * Math.sin(4 * a - 4 * t),
      });
    };
    lock([[40, 57, 45, 4], [54, 49, 40, 7.5], [63, 42, 33, 9.6],
      [66, 32, 26, 9.6], [67, 22, 25, 9], [71, 10, 24, 8], [75, 1, 17, 9],
      [78, -5, 7, 6.4], [73, -14, 3, 3]], .86);
    lock([[64, 53, 18, 4], [72, 44, 17, 8], [76, 34, 17, 9.8], [74, 20, 19, 9],
      [77, 12, 15, 8.6], [82, 7, 3, 8], [82, 9, -10, 8], [78, 12, -22, 7],
      [73, 7, -42, 8.4], [61, 4, -53, 4]], .74);
  }
}

function knot(out: Out): void {
  oval(out, [0, -37, -94], [52, 44, 29], turn(-5, 14, -12), [12, 36], ([x, y, z], a, t) => {
    const r = Math.sin(6 * a - 7 * t) + .45 * Math.sin(12 * a - 15 * t);
    const f = 1 + .067 * r * Math.sin(t * Math.PI);
    return [x * f, y, z * f - 2.1 * Math.cos(.21 * x + .1 * y)];
  });
  for (const s of [-1, 1]) {
    sweep(out, [[-34 * s, -13, -74, 6], [-43 * s, -23, -81, 11],
      [-39 * s, -39, -99, 13], [-26 * s, -56, -103, 14], [-8 * s, -63, -105, 13],
      [10 * s, -65, -96, 10], [23 * s, -48, -75, 3]], { sides: [5, 10], depth: .63 });
  }
}

function falling(out: Out): void {
  drape(out, [
    [-67, 959, -52, -32, 1032, -55, .17, .15, -1, 0, 17],
    [-53, 929, -76, 1, 991, -51, .31, .08, -1, 11, 16],
    [-14, 909, -94, 30, 961, -42, .3, .42, -1, 7, 23],
    [51, 905, -84, 31, 935, -9, .22, .9, -.48, 10, 18],
    [94, 913, -34, 33, 926, 18, .22, 1, .18, 8, 12],
    [128, 897, 16, 43, 924, 44, .29, 1, .33, 6, 14],
    [144, 875, 74, 68, 907, 65, .23, .87, .96, 11, 16],
    [136, 846, 101, 37, 880, 98, .1, .42, 1, 12, 12],
    [104, 818, 112, 42, 852, 100, -.03, .27, 1, 15, 12],
    [116, 799, 108, 52, 818, 102, -.06, .1, 1, 12, 10],
    [88, 768, 116, 36, 789, 113, .04, .03, 1, 11, 11],
    [96, 743, 99, 47, 770, 108, .1, .1, 1, 6, 7],
    [60, 731, 67, 38, 753, 82, .1, .1, 1, 0, 6],
  ], {
    sides: [32, 92], density: 4,
    fold: (u, s) => {
      const v = 4.68 * u + .138 * Math.sin(s * 1.75 + u * 6) + .118 * Math.cos(7 * u - 1.86 * s) + .16 * Math.sin(s + 4 * u);
      const roll = .051 * Math.cos(3.2 * u + s * .87) * smooth(6, 9, s);
      const p = Math.cos(6.28 * (v + roll));
      return (out.far ? .58 : 1) * (.57 + .43 * smooth(0, .22, Math.min(u, 1 - u)))
        * (3.3 * p - .77 * p * p + .62 * Math.sin(14 * v + s));
    },
    shift: ([x, y, z], u, s) => {
      const d = Math.sin(s * 2.71 + u * 4.8) + .24 * Math.cos(4.1 * s - 7 * u);
      const f = smooth(5.4, 7.3, s) * smooth(11.8, 9.6, s);
      return [x + 4.1 * d * f, y - 1.26 * d * f, z + 1.3 * d * f];
    },
  });
  // Escape curls turn inwards against the upper edge of the tunic.
  sweep(out, [[68, 895, 82, 8], [54, 881, 93, 8], [36, 855, 110, 7],
    [39, 838, 109, 6], [50, 821, 113, 4.8], [45, 806, 116, 3.5],
    [35, 801, 107, 3.3], [38, 808, 106, 1.9]], { sides: [5, 9] });
  sweep(out, [[112, 883, 72, 8], [132, 858, 105, 7], [120, 846, 112, 7],
    [116, 832, 112, 6], [125, 817, 103, 5], [119, 803, 106, 4], [108, 798, 108, 2.8], [98, 804, 99, 1.8]]);
}

export function ruthHead(out: Out): void {
  out.part('head', () => {
    place(out, [-36, 1059, 19], turn(19, -11.6, -12.6), .939, () => {
      visage(out, { width: 1.014, jaw: -.046, brow: .42, bridge: 1.118, smile: -.09, young: .23,
        trace: true, polished: true, parted: .46, sampling: .825, distant: .9, hair });
      waves(out);
      knot(out);
    });
  });
  out.part('locks', () => { falling(out); });
}
