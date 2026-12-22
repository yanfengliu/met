/** MacMonnies, 97.19. The origin in these studies is the centre of the bronze
 * disc. See docs/research/bacchante.md for the three camera angles. */
import { Cage, opening } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { cradle, fingertips, reach } from './bacchante-arms.js';
import { lift, planted, toes } from './bacchante-feet.js';
import { planes } from './bacchante-planes.js';

type Leg = Limb | ((cage: Cage, ring: number[]) => void);

/** Upper arms and legs are part of the trunk, including the two webs under the
 * arms. The line dividing the lower ring into two loops is the saddle between
 * the legs. Its three vertices belong to both loops in opposite order. */
export function figure(
  cage: Cage, trunk: number[][], saddle: readonly V3[], shoulder: number,
  left: Limb, right: Limb, raised: Leg, supporting: Leg,
): void {
  const base = trunk[0] ?? [];
  const mid = cage.row(saddle);
  const patch = (x: number) => ({ x, y: shoulder, w: 4, h: 4 });
  const l = patch(4), r = patch(16);
  cage.skin(trunk, [l, r]);
  cage.cap(trunk.at(-1) ?? []);
  branch(cage, opening(trunk, l, 14), left);
  branch(cage, opening(trunk, r, 6), right);
  const ring = (loop: number[], offset: number): number[] =>
    loop.slice(offset).concat(loop.slice(0, offset));
  // Offset the first ring towards the midline to follow the inward turn.
  const leg = (root: number[], pose: Leg): void => {
    if (typeof pose === 'function') pose(cage, root);
    else branch(cage, root, pose);
  };
  leg(ring([...base.slice(0, 13).reverse(), ...mid], 11), raised);
  leg(ring([base[0] ?? 0, ...base.slice(12).reverse(), ...mid.reverse()], 2), supporting);
}

// Centres, half widths, half depths, rotation around the spine, lateral rise.
const trunk = [
  [-56, 1006, -54, 151, 101, -14, 31],
  [-55, 1044, -53, 162, 121, -15, 28],
  [-55, 1088, -49, 167, 129, -16, 24],
  [-55, 1131, -45, 163, 126, -18, 22],
  [-57, 1170, -40, 153, 119, -18, 18],
  [-62, 1205, -37, 141, 112, -19, 11],
  [-66, 1223, -33, 134, 109, -20, 8],
  [-69, 1244, -28, 126, 103, -20, 2],
  [-70, 1280, -21, 116, 100, -21, -8],
  [-68, 1314, -12, 116, 105, -22, -16],
  [-62, 1352, -5, 121, 109, -22, -26],
  [-52, 1380, 2, 128, 113, -23, -36],
  [-39, 1410, 7, 134, 113, -23, -47],
  [-24, 1440, 13, 140, 110, -22, -54],
  [-10, 1469, 21, 142, 105, -20, -58],
  [3, 1495, 31, 139, 100, -18, -63],
  [15, 1522, 42, 133, 94, -16, -65],
  [23, 1547, 46, 127, 87, -14, -64],
  [33, 1568, 52, 114, 77, -12, -56],
  [42, 1583, 58, 95, 68, -11, -47],
  [51, 1598, 62, 76, 60, -10, -40],
  [61, 1614, 69, 62, 57, -10, -34],
  [72, 1635, 76, 56, 54, -9, -30],
  [83, 1659, 83, 55, 58, -8, -28],
  [97, 1688, 94, 57, 61, -8, -29],
  [116, 1721, 103, 48, 55, -8, -25],
] as const;

function body(cage: Cage): number[][] {
  return trunk.map(([cx, h, cz, w, d, yaw, rise], j) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const shoulder = bell((h - 1519) / 42);
      const x = w * s - 25 * s ** 7 * shoulder;
      const u = Math.abs(x);
      let y = h + rise * s;
      let z = c * d;
      if (j < 3) {
        // Fold up over the crossing thigh, then down around its outer flank.
        const t = [1, .62, .21][j] ?? 0;
        y += t * (48 * Math.max(0, c) * smooth(-50, 81, x) - 29 * Math.max(0, -c));
        z += t * (29 * Math.max(0, s) + 9 * Math.max(0, -s));
      }
      if (c > 0) {
        const plane = smooth(0, .44, c);
        const waist = 1219 + .08 * x;
        const ribs = 1341 - .27 * u;
        const chest = 1444 + (x < 0 ? 13 : 0);
        const mass = spot((u - 77) / 65, (h - chest) / 53);
        const clavicle = 1542 + .28 * u - .0018 * u * u;
        const tendon = 19 + (h - 1565) * .26;
        z += plane * (7 * spot((u - 43) / 40, (h - 1257) / 130)
          - 15 * spot(x / 15, (h - waist) / 15) - 4 * spot(x / 12, (h - 1265) / 98)
          + 4 * bell((h - ribs) / 15) - 5 * spot((u - 91) / 23, (h - 1250) / 52)
          + 53 * mass - 9 * spot((u - 74) / 56, (h - chest + 39) / 17)
          - 5 * spot(x / 25, (h - 1458) / 47)
          + 5 * bell((h - clavicle) / 11) - 8 * spot(x / 21, (h - 1557) / 21)
          + 7 * spot((u - tendon) / 13, (h - 1627) / 62));
      } else {
        const gluteus = spot((u - 72) / 73, (h - 1069) / 106);
        const scapula = spot((u - 75) / 46, (h - 1493 - .12 * x) / 72);
        z += (8 + 8 * bell((h - 1084) / 95)) * bell(x / 13) - 27 * gluteus - 11 * scapula;
      }
      const trapezius = spot((h - 1576) / 45, (i - 18.2) / 2.46);
      return add([cx + 58 * trapezius, y + 9 * trapezius, cz], rot(basis, [x, 0, z]));
    }));
  });
}

export function bacchanteBody(out: Out): void {
  out.part('dancer', () => {
    const cage = new Cage();
    figure(cage, body(cage), [[-66, 978, -7], [-59, 958, -56], [-47, 959, -103]],
      14, cradle, reach, lift, planted);
    const first = out.vertexCount;
    cage.draw(out, out.far ? 0 : 2, out.far ? undefined : fingertips);
    planes(out, first);
  });
  toes(out);
}
