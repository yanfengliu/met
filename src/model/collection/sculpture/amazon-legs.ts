/** Lower limbs restored with casts. DP278756 shows the bend of the
 * unloaded knee, DP278757 the shin and advance of the other foot. Each
 * section follows the foot around the heel into the calf and knee. */
import { Cage } from './cage.js';
import { bell, spot, TAU } from './carve.js';
import { foot } from './foot.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

// x, half width, dorsal y and z, plantar y and z, yaw of the foot.
const standing = [
  [-183, 42, 194, 42, 184, -62, -8],
  [-182, 37, 217, 40, 204, -64, -5],
  [-182, 36, 245, 40, 231, -59, -5],
  [-184, 34, 279, 39, 267, -54, -5],
  [-188, 36, 313, 39, 309, -51, -6],
  [-198, 43, 361, 40, 356, -58, -6],
  [-205, 52, 411, 48, 411, -72, -6],
  [-211, 63, 462, 55, 464, -80, -5],
  [-217, 67, 508, 63, 505, -76, -4],
  [-224, 65, 547, 66, 546, -57, -4],
  [-229, 61, 584, 78, 580, -47, -7],
  [-233, 56, 611, 86, 616, -43, -8],
  [-235, 55, 638, 92, 640, -42, -9],
  [-236, 56, 667, 91, 664, -46, -10],
  [-237, 55, 689, 91, 690, -52, -10],
  [-239, 62, 743, 87, 742, -72, -9],
  [-241, 70, 788, 82, 787, -86, -8],
  [-245, 76, 839, 78, 829, -105, -7],
  [-249, 78, 886, 76, 880, -112, -7],
] as const;

const bent = [
  [5, 40, 258, -114, 318, -188, 14],
  [4, 38, 276, -107, 337, -166, 12],
  [1, 35, 300, -86, 362, -147, 11],
  [-4, 39, 328, -57, 388, -134, 10],
  [-12, 48, 364, -22, 418, -122, 12],
  [-20, 60, 399, 7, 453, -103, 14],
  [-27, 66, 433, 39, 506, -79, 15],
  [-40, 69, 477, 70, 538, -48, 15],
  [-54, 63, 507, 92, 562, -9, 14],
  [-59, 58, 534, 113, 578, 14, 12],
  [-66, 55, 564, 139, 601, 24, 11],
  [-68, 55, 594, 153, 619, 24, 10],
  [-69, 57, 615, 157, 638, 17, 10],
  [-69, 58, 635, 155, 660, 4, 10],
  [-69, 59, 660, 155, 682, -19, 10],
  [-68, 62, 707, 153, 719, -38, 10],
  [-66, 71, 759, 144, 760, -54, 9],
  [-66, 79, 802, 131, 800, -68, 7],
  [-66, 82, 848, 122, 855, -75, 7],
] as const;

function leg(o: Out, raised: boolean): void {
  const cage = new Cage();
  const rings = raised ? bent : standing;
  const sign = raised ? -1 : 1;
  const rows = [...rings].reverse().map(row => cage.row(Array.from({ length: 16 }, (_, i) => {
    const a = -i * TAU / 16, v = (j: number): number => row[j] ?? 0;
    const s = Math.sin(a), c = Math.cos(a), h = .5 + .5 * c;
    const inner = s * sign, y = h * v(2) + (1 - h) * v(4), z = h * v(3) + (1 - h) * v(5);
    const tibia = smooth(238, 330, y) * smooth(596, 436, y) * smooth(.05, .85, c);
    const crest = 5.5 * tibia * bell((inner - .2) / .25);
    const height = raised ? 601 : 647;
    const knee = spot(inner / .53, (y - height) / 42) * smooth(.3, .8, c);
    const ankle = raised ? 274 : 213;
    const bone = spot(c / .48, (y - ankle - 16 * inner) / 23);
    const muscle = 8 * bell((inner - .63) / .34) * smooth(-.05, -.74, c) * bell((y - 461) / 85);
    const groove = spot((inner + .38) / .31, (y - height + 29) / 11);
    const width = v(1) + 5.7 * bone + 3.6 * bell((y - height) / 26) * s * s;
    const angle = v(6) * Math.PI / 180;
    const grain = .88 * noise(s * 7, y / 19, z / 22) + 1.7 * noise(s * 3, y / 54, z / 43);
    const arch = raised ? 10.9 * c * smooth(379, 283, y) : 0;
    return [v(0) + Math.cos(angle) * s * width + arch + grain * s, y, z - Math.sin(angle) * s * width
      + crest + 7 * knee - 3.4 * groove * Math.max(0, c) - muscle + grain * c];
  })));
  cage.skin(rows);
  cage.cap(rows[0] ?? [], true);
  const ankle = rows.at(-1) ?? [];
  if (raised) {
    foot(true, [-13, 221, -216], [.218, -.715, .674], [0, 1, 0], 2.01, -1.1, true)(cage, ankle, [0, -1, -.4], [.14, -.4, .94]);
  } else {
    foot(false, [-183, 81, -15], [-.25, 0, .97], [0, 1, 0], 2.06, -1.3, true)(cage, ankle, [0, -1, 0], [-.14, 0, .99]);
  }
  cage.draw(o);
}

export function amazonLegs(o: Out): void {
  o.as('plaster', () => {
    o.part('straight shin', () => { leg(o, false); });
    o.part('bent shin', () => { leg(o, true); });
  });
}
