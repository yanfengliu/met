/** The lower right leg bears on the slope of the rock. The left foot
 * hangs behind it with only two toes visible in the studio photograph. */
import { Cage } from './cage.js';
import { bell, spot, TAU } from './carve.js';
import type { Ring } from './carve.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, basisFrom, cross, dot, mix, mul, norm, rot, sub } from './vec.js';
import type { V3 } from './vec.js';

// The rings start down the ankle, roll under the heel, narrow to the arch
// and widen over the heads of the metatarsals. Coordinates along the foot.
const arch = [
  [4, 81, 32, 11, 45], [7, 62, 34, 21, 51], [9, 43, 35, 31, 57],
  [17, 34, 34, 34, 53], [31, 32, 32, 32, 44], [49, 32, 32, 29, 33],
  [72, 33, 33, 27, 21], [96, 32, 36, 26, 14], [117, 29, 39, 25, 9],
  [135, 26, 42, 24, 6], [151, 24, 45, 23, 3], [164, 23, 46, 22, 1],
  [175, 21, 46, 20, 0], [182, 19, 45, 17, 0],
] as const;

const toeRays = [
  // Across, length, radius and rise, outside to inside.
  [39, 25, 7, 2.2], [24, 34, 7.5, 3.4], [8, 41, 8.3, 3.6],
  [-10, 45, 9.5, 3.2], [-34, 46, 12.5, .4],
] as const;

function foot(left: boolean): NonNullable<Limb['finish']> {
  const heel: V3 = left ? [-102, 227, 53] : [-160, 96, 265];
  const direction = norm(left ? [-.49, -.24, .837] : [-.293, -.304, .912]);
  const lateral = norm(cross(left ? [.52, .86, .31] : [-.1, .95, .29], direction));
  const up = cross(direction, lateral);
  const at = (x: number, y: number, z: number): V3 => add(heel, rot([lateral, up, direction], [x, y, z]));
  const s = left ? 1 : -1;
  return (cage, ankle, axis, front) => {
    const toe = basisFrom(axis, direction)[2];
    const shift = Math.round(16 * Math.atan2(dot(toe, cross(axis, front)), dot(toe, front)) / TAU);
    let prev = ankle.map((_, i) => ankle[(i + shift + 16) % 16] ?? 0);
    for (const [j, [z, y, w, d, slope]] of arch.entries()) {
      const row = cage.row(prev.map((_, i) => {
        const a = TAU * i / 16, u = -Math.sin(a), v = Math.cos(a), t = Math.max(0, (j - 9) / 4);
        const f = mix(u, 2 * Math.asin(u) / Math.PI, t);
        const x = f * w + s * (3 * bell((z - 93) / 48) - 2.5 * t);
        const rise = 13 * bell((z - 92) / 42) * Math.max(0, -.2 - u * s);
        const tendon = 2.1 * Math.max(v, 0) * Math.cos(14 * f) * bell((z - 131) / 53);
        const bone = spot((y - 62) / 20, v / .42) * 5 * u;
        return at(x + bone, y + d * v * (1 + t * .49 * u * u) + rise + tendon, z + v * slope - t * (7 * f * f + 7 * s * f));
      }));
      cage.join(prev, row);
      prev = row;
    }
    const tip = (i: number): number => prev[(16 + i) % 16] ?? 0;
    const cuts = left ? [-4, -3, -2, 0, 2, 4] : [-4, -2, 0, 2, 3, 4];
    const webs = cuts.map((q, i) => i === 0 || i === 5 ? tip(q) :
      cage.point(at(-q * 11 - 2.5 * s, 17.5, 182 + q * s * 1.75 - q * q * .44)));
    for (let i = 0; i < 5; i++) {
      const a = cuts[i] ?? 0, b = cuts[i + 1] ?? 0;
      const ring: number[] = [];
      for (let k = a; k <= b; k++) ring.push(tip(k));
      if (i < 4) ring.push(webs[i + 1] ?? 0, tip(8 - b));
      for (let k = b - 1; k > a; k--) ring.push(tip(8 - k));
      if (i > 0) ring.push(tip(8 - a), webs[i] ?? 0);
      const [across, length, r, roll] = toeRays[left ? i : 4 - i] ?? toeRays[0];
      const root = 186 - .22 * across - .004 * across ** 2;
      const line = (t: number): V3 => at(
        mix(-5.5 * (a + b) - 2.5 * s, s * across, .47 + .53 * t),
        18 - t * 4.9 + Math.sin(3.6 * t) * roll + (left ? 2.3 : -.8) * t, root + t * length,
      );
      const rows: Ring[] = [[.11, .87], [.34, 1.03], [.55, .93], [.76, 1], [.91, .94], [1, .62]].map(([t = 0, w = 1]) =>
        [...line(t), r * w, r * w * (1.24 - .16 * t)]);
      const half = (b - a) / 2 + (i === 0 ? .4 : i === 4 ? -.4 : 0);
      const angle = -half * TAU / ring.length;
      branch(cage, ring, {
        rows, start: direction, forward: add(mul(up, Math.cos(angle)), mul(lateral, -Math.sin(angle))),
        tip: line(1.08),
      });
    }
  };
}

const right: Ring[] = [
  [6, 677, -174, 86, 96], [-9, 674, -121, 93, 102], [-22, 669, -70, 93, 99],
  [-38, 658, -15, 91, 96], [-53, 643, 42, 83, 88], [-67, 625, 95, 74, 81],
  [-82, 608, 139, 66, 74], [-91, 587, 178, 59, 68], [-97, 559, 211, 55, 64],
  [-100, 526, 231, 54, 62], [-102, 491, 244, 50, 57], [-105, 459, 255, 51, 56],
  [-111, 426, 267, 55, 59], [-119, 393, 277, 57, 63], [-127, 360, 284, 56, 62],
  [-135, 324, 289, 53, 60], [-143, 292, 293, 47, 54], [-150, 264, 294, 40, 50],
  [-157, 238, 294, 36, 47], [-162, 213, 293, 32, 45], [-166, 192, 293, 31, 44],
];

const left: Ring[] = [
  [155, 682, -197, 86, 91], [144, 685, -139, 95, 98], [133, 689, -81, 102, 100],
  [117, 694, -26, 99, 93], [99, 698, 35, 89, 87], [82, 695, 92, 81, 79],
  [68, 689, 143, 71, 70], [57, 676, 184, 63, 64], [46, 654, 212, 57, 61],
  [35, 620, 224, 53, 60], [24, 588, 222, 48, 55], [15, 552, 212, 47, 54],
  [5, 517, 197, 54, 60], [-7, 488, 179, 58, 65], [-23, 454, 160, 57, 63],
  [-41, 420, 138, 54, 59], [-61, 388, 118, 49, 54], [-78, 364, 103, 42, 49],
  [-93, 344, 90, 37, 46], [-99, 329, 82, 33, 44], [-104, 315, 79, 32, 43],
];

function leg(out: Out, lifted: boolean): void {
  const cage = new Cage(), [root, ...rows] = lifted ? left : right;
  if (!root) return;
  const [x, y, z, w, d] = root, p: V3 = [x, y, z];
  const next: V3 = [rows[0]?.[0] ?? 0, rows[0]?.[1] ?? 0, rows[0]?.[2] ?? 0];
  const axis = norm(sub(next, p)), front: V3 = [0, 1, 0];
  const basis = basisFrom(axis, front);
  const first = cage.row(Array.from({ length: 16 }, (_, i) => {
    const a = i * TAU / 16;
    return add(p, rot(basis, [w * Math.sin(a), 0, d * Math.cos(a)]));
  }));
  cage.cap(first, true);
  branch(cage, first, {
    rows, start: axis, forward: front, end: lifted ? [-.27, -.91, -.28] : [-.09, -.99, -.02],
    finish: foot(lifted),
    sculpt: ([u, h, v], a, j) => {
      const inward = Math.sin(a) * (lifted ? -1 : 1), top = Math.cos(a);
      const kneecap = 14 * spot((j - 7.8) / 1.1, inward / .49) - 11 * spot((j - 9.1) / .62, inward / .68);
      const shin = 8.6 * spot((j - 13) / 4, (inward - .11) / .28);
      const calf = 7.5 * spot((j - 12.4) / 2.1, (inward - .38) / .4);
      return [u, h, v + (top > 0 ? (kneecap + shin) * top : calf * top)];
    },
  });
  cage.draw(out, out.far ? 0 : 1);
}

export function hiawathaLegs(out: Out): void {
  out.part('planted', () => { leg(out, false); });
  out.part('lifted', () => { leg(out, true); });
}
