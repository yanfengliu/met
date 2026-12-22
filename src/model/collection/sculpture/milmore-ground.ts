/** The shallow arch, seat and unfinished sphinx behind the hands in DT96. */
import type { Stone } from './milmore-stone.js';
import { inscription } from './milmore-inscription.js';
import { mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

/** Picture-space coordinates of a point on one of the horizontal ledges.
 * Keeping these flat matters at the heel and under the projecting front of the robe. */
function square(x: number, y: number, z: number): V3 {
  const s = mix(1014, 1091, z / 340);
  return [mix(624, 649.5, z / 340) + x * .5 * s, mix(958, 981, z / 340) - y * s / 2553, z];
}

function ledge(b: Stone, z0: number, z1: number, h0: number, h1: number, fraction: number, tone: number): void {
  const face = (z: number) => (u: number, v: number): V3 => square((u * 2 - 1) * fraction, mix(h1, h0, v), z);
  const tall = h1 - h0 > 100;
  b.panel(tall ? (b.far ? 9 : 26) : (b.far ? 2 : 12), tall ? (b.far ? 3 : 7) : 1, face(z1), face(z0), tone, { flatBack: tall });
}

export function screen(b: Stone): void {
  const arch = (z: number, inner: number, offset: number) => (u: number, v: number): V3 => {
    const x = (u * 2 - 1) * inner;
    const y = 2375 - (1 - Math.sqrt(1 - .137 * x * x)) * 3130 - offset;
    return square(x, mix(y, 617, v), z);
  };
  const n = b.far ? 18 : 38;
  // A shallow recessed field. The keen edge follows the crown across the frame.
  b.panel(n, b.far ? 9 : 25, arch(25, .987, 0), arch(0, .987, 0), .966, { flatBack: true });
  b.panel(n, 1, (u, v) => {
    const x = (u * 2 - 1) * .987;
    return square(x, 2375 - (1 - Math.sqrt(1 - .137 * x * x)) * 3130 - 35 * v, 34 - v * v * 2);
  }, (u, v) => {
    const x = (u * 2 - 1) * .987;
    return square(x, 2375 - (1 - Math.sqrt(1 - .137 * x * x)) * 3130 - 35 * v, 23);
  }, .99);
  for (const sign of [-1, 1]) {
    const side = (z: number) => (u: number, v: number): V3 => square(.971 * sign + .016 * (2 * u - 1), mix(2156, 590, v), z);
    b.panel(1, b.far ? 4 : 10, side(34), side(22), .98);
  }
  ledge(b, 0, 340, 0, 6, 1, .95);
  ledge(b, 0, 339.46, 6, 90, .99936, .975);
  ledge(b, 1, 337, 90, 95, .997, .98);
  ledge(b, 0, 132, 94, 618, .983, .965);
  ledge(b, 1, 141, 94, 191, .986, .966);
  ledge(b, 1, 147, 566, 581, .986, .85);
  ledge(b, 1, 157, 581, 635, .989, .99);
  ledge(b, 1, 152, 635, 643, .987, .99);
  ledge(b, 19, 73, 635, 736, .97, .94);
  if (!b.far) inscription(b, square);
}

export function sphinx(b: Stone): void {
  // Swelling chest and near shoulder. A block of unfinished stone runs into the foot rail.
  const relief = (raised: boolean) => (u: number, v: number): V3 => {
    const x = mix(135, 960, u), y = mix(318, 668, v);
    const arch = (a: number, h: number, w: number, d: number): number =>
      Math.sqrt(Math.max(0, 1 - ((x - a) / w) ** 2 - ((y - h) / d) ** 2));
    const flank = arch(482, 649, 349, 249);
    const chest = arch(679, 644, 249, 282);
    const shoulder = arch(776, 544, 138, 151);
    const chestbone = arch(763, 432, 125, 111);
    const paw = arch(827, 657, 87, 45);
    return [x, y, raised ? 23 + 34 * Math.max(flank, chest) + 17 * shoulder + 12 * chestbone + 11 * paw : 14];
  };
  b.panel(b.far ? 13 : 35, b.far ? 7 : 19, relief(true), relief(false), .952, { flatBack: true, polish: 1 });
  b.body([[900, 601, 33, 39, 11], [993, 625, 40, 96, 21], [995, 654, 40, 116, 22],
    [996, 668, 39, 114, 20]], 8, 20, { shade: .92 });
  if (!b.far) for (let i = 0; i < 4; i++) b.oval(1058 + 11 * i, 649 + 1.7 * i, 47, 16, 17, 13, .91, -.3);
  // The linen headdress runs behind the visible cheek, then across the shoulder to the chest.
  b.body([[817, 116, 26, 11, 3], [800, 122, 30, 56, 12], [789, 141, 32, 72, 17],
    [767, 189, 35, 76, 18], [750, 240, 37, 65, 19], [747, 324, 38, 68, 20],
    [744, 362, 32, 78, 15], [748, 371, 27, 69, 11], [751, 382, 21, 69, 7],
    [751, 391, 21, 53, 5]], 11, 27, {
    shade: .955, polish: 1, shape: ([x, y, z], a, t) => [x, y, z + 2.8 * Math.cos(a) * Math.sin(a * 6 - .5 * t) * Math.sin(t * Math.PI)],
  });
  const kerchief = (front: boolean) => (u: number, v: number): V3 => {
    const edge = smooth(.68, 1, v);
    const x = mix(797, 856, u) + (104 - 11 * u) * v - (1 - u) * 37 * Math.sin(Math.PI * v);
    const y = mix(212 + 39 * u, 486 - 40 * u, v);
    const pleat = Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
    const stripe = smooth(.18, .38, v) * smooth(.98, .71, v) * Math.cos(48 * (v + .038 * u));
    const radial = .8 * stripe + 6 * pleat + 4 * Math.sin(Math.PI * u);
    return [x, y, front ? 47 + 20 * edge + 7 * (1 - u) + radial : 21];
  };
  b.panel(b.far ? 4 : 11, b.far ? 5 : 37, kerchief(true), kerchief(false), .95, { flatBack: true, polish: 1 });
  // Profile of the uraeus, brow, nose, lips and squared jaw of the figure being carved.
  b.body([[849, 112, 31, 14, 4], [856, 121, 32, 39, 10], [860, 142, 33, 54, 17],
    [866, 171, 35, 61, 21], [870, 194, 37, 65, 22], [871, 202, 37, 66, 22],
    [871, 208, 37, 67, 22], [871, 213, 37, 68, 22], [872, 218, 37, 68, 22],
    [874, 225, 37, 69, 22], [876, 234, 38, 72, 21],
    [883, 256, 38, 77, 19], [880, 267, 38, 72, 19], [877, 279, 38, 66, 20],
    [880, 289, 39, 70, 18], [881, 295, 39, 68, 18], [880, 304, 39, 64, 19],
    [885, 319, 37, 68, 19], [885, 333, 37, 63, 16], [885, 345, 35, 42, 10]], 13, 42, {
    shade: .958, polish: 1,
    shape: (_p, a, _t, [cx, y, z, w, d]) => {
      const angle = a - .51 * Math.sin(a - .74);
      const c = Math.cos(angle), s = Math.sin(angle);
      const x = cx + s * w;
      const eye = y - 217 - .014 * (x - 915) ** 2;
      const ridge = (q: number): number => Math.exp(-q * q);
      const brow = 6.3 * ridge((eye + 17) / 5) - 3.8 * ridge((eye + 8) / 5.7);
      const lid = 3.6 * ridge((eye + 2.8) / 3.8) - 1.9 * ridge(eye / 2.4) + 1.9 * ridge((eye - 5) / 4.7);
      const orbit = (brow + lid) * ridge((x - 914) / 18);
      const nose = 4.4 * ridge((x - 939) / 9) * ridge((y - 259) / 6.6);
      const lips = (4 * ridge((y - 287) / 3.8) - 2.6 * ridge((y - 291) / 2.8) + 3.7 * ridge((y - 296) / 4.2))
        * ridge((x - 936) / 13);
      return [x, y, z + c * (d + orbit + nose + lips)];
    },
  });
  b.cut([[817, 142, 45, 5, 3], [851, 133, 48, 17, 9], [887, 137, 45, 20, 10],
    [917, 153, 39, 10, 6], [926, 173, 39, 2, 3]], 6, 14, { shade: .96 });
  b.cut([[928, 182, 34, 3, 4], [934, 145, 36, 10, 6], [925, 121, 37, 13, 7],
    [903, 103, 38, 13, 7], [914, 89, 36, 3, 2]], 6, 12, { shade: .92 });
  b.oval(841, 241, 59, 16, 34, 7, .86, .33, 6);
  if (b.far) return;
  b.cut([[829, 211, 58, 2], [825, 228, 60, 4], [831, 250, 63, 4], [843, 264, 63, 4],
    [855, 267, 62, 3]], 5, 8, { shade: .99 });
  b.cut([[831, 210, 57, 2], [843, 218, 62, 5], [850, 246, 62, 2], [858, 267, 61, 3]], 5, 7, { shade: .96 });
  b.cut([[838, 254, 64, 1], [845, 254, 66, 3], [854, 259, 64, 1]], 4, 8);
}
