/** Loose waves across the ear and a low knot at the nape. The cascading locks on
 * Ruth's left follow the projecting edge of her mantle over the shoulder. */
import { bell, oval, place, spot, sweep, turn } from './carve.js';
import type { V3 } from './vec.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { smooth } from './vec.js';

// Over the temple the wave vanishes into the stone towards the ear. Cutting
// it into the portrait itself keeps the groove and the cheek joined in profile.
function hair(x: number, y: number, z: number): number {
  const a = Math.atan2(x, z + 12), u = Math.abs(a);
  const curl = 3.7 * Math.sin(.162 * y - .035 * z + .31 * a) + 2.8 * Math.sin(.09 * y + .07 * x);
  const temple = smooth(.35, 1.4, u);
  const crest = 68 - 27 * smooth(0, .99, u) - 45 * smooth(.86, 1.43, u)
    - 18 * smooth(1.49, 1.89, u) - 35 * smooth(1.85, 2.78, u);
  const border = crest + curl * temple * smooth(2.73, 1.2, u)
    + 4.2 * Math.sin(8 * a + .16) * smooth(1.29, .43, u);
  const edge = y - border;
  const rise = smooth(-4.3, 9, edge);
  const part = bell((x + .031 * (y - 60)) / 2.26) * smooth(-41, 30, z);
  const t = smooth(.23, 1.32, u) * smooth(2.32, 1.67, u);
  const puff = 14.2 * spot((u - 1.64) / .58, (y - 10) / 34) + 4.1 * spot((u - 1) / .52, (y - 39) / 21);
  const ridge = 5.8 * bell((edge - 7) / 7.8) - 2.4 * bell((edge - 18.1) / 4.2);
  const path = .173 * (y - 27 * Math.cos(a)) - 1.34 * Math.cos(7 * a - .037 * y + .9)
    + .46 * Math.sin(11 * a + .064 * y);
  const fold = Math.sin(path) - .24 * Math.cos(2 * path + 1.1);
  const strands = Math.sin(2.9 * path - .08 * x) + .69 * Math.cos(4.7 * path + .065 * z);
  const swept = (1.52 + 1.64 * t) * fold + .33 * strands;
  const crown = .96 * Math.cos(.24 * x + .037 * y + .13 * z) - .7 * Math.sin(13 * a + .075 * z) * smooth(101, 86, y);
  return rise * (6.07 + puff - 4.9 * part * smooth(105, 83, y) + ridge * smooth(.04, .65, u) * smooth(2.02, .93, u)
    + swept * smooth(93, 52, y) + crown * smooth(20, 72, y));
}

function planes([x, y, z]: V3): V3 {
  const u = Math.abs(x), face = smooth(0, 46, z);
  const mouth = spot(u / 19, (y + 54) / 11);
  const chin = spot(u / 37, (y + 87) / 13);
  const jowl = spot((u - 42) / 17, (y + 52) / 29);
  const bridge = spot((u - 7) / 7, (y + 27) / 12);
  const orbit = spot((u - 29) / 14, (y - 1) / 12);
  const cheek = spot((u - 28) / 22, (y + 34) / 21);
  return [x * (1 - .024 * chin + .044 * jowl), y + chin * 2.1 - .46 * mouth,
    z + face * (-2.4 * mouth - 3.9 * chin + 2.7 * jowl + 1.63 * bridge + 2.4 * cheek + 1.74 * orbit)];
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
    sides: [32, 92], density: 4, faceSteps: 24, ridgeNormals: true,
    fold: (u, s) => {
      const v = 4.68 * u + .138 * Math.sin(s * 1.75 + u * 6) + .118 * Math.cos(7 * u - 1.86 * s) + .16 * Math.sin(s + 4 * u);
      const roll = .051 * Math.cos(3.2 * u + s * .87) * smooth(6, 9, s);
      const p = Math.cos(6.28 * (v + roll));
      return (.57 + .43 * smooth(0, .22, Math.min(u, 1 - u)))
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
    place(out, [-27, 1055, 11], turn(17.8, -21.2, -13.9), .979, () => {
      visage(out, { width: 1.038, jaw: -.069, brow: .34, bridge: 1.144, smile: -.29, young: .22,
        trace: true, polished: true, parted: .62, bow: .13, planes, sampling: .844, distant: .9, hair });

      knot(out);
    });
  });
  out.part('locks', () => { falling(out); });
}
