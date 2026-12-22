import { Cage } from './cage.js';
import { shoulders, type Limb } from './limb.js';
import { bell, type Marble, point } from './melvin-marble.js';
import { grip, leftWrist, lift, rightWrist } from './melvin-hands.js';
import type { V3 } from './vec.js';

/** Shoulder, rib cage and waist are one surface, including the fine hollow
 * below the throat. The right side rises as she lifts the flag. */
function trunk(cage: Cage): number[][] {
  const rows = [
    [1461, 770, 381, 55, 68, 0], [1466, 817, 394, 71, 74, 0], [1469, 882, 395, 70, 77, 1],
    [1470, 914, 392, 80, 80, 5], [1471, 938, 390, 126, 93, 12],
    [1456, 937, 386, 207, 115, 24], [1446, 958, 388, 241, 132, 28],
    [1450, 994, 389, 246, 141, 28], [1458, 1037, 394, 233, 143, 24],
    [1469, 1070, 398, 224, 147, 19], [1477, 1106, 400, 219, 155, 13],
    [1474, 1152, 395, 222, 154, 9], [1471, 1194, 391, 226, 146, 3],
    [1464, 1269, 390, 213, 156, 2], [1450, 1359, 389, 201, 153, -5],
    [1440, 1428, 391, 211, 159, -8], [1422, 1504, 396, 242, 165, -11],
    [1410, 1547, 399, 259, 164, -11], [1402, 1657, 381, 256, 145, 0],
    [1385, 1742, 372, 230, 141, 0], [1398, 1933, 367, 181, 113, 0],
  ] as const;
  return [...rows].reverse().map(([x, y, z, w, d, lean]) => cage.row(Array.from({ length: 20 }, (_, i) => {
    const a = Math.PI * i / 10, s = Math.sin(a), c = Math.cos(a), u = w * s, v = Math.abs(u);
    const f = Math.max(0, c);
    const throat = bell((y - 904) / 56) * (4 * bell((v - 36 - (906 - y) * .23) / 15) - 3 * bell(u / 25));
    const hollow = -11 * bell(u / 27) * bell((y - 962) / 20);
    const collar = 8 * bell((y - 970 + v * .16) / 16) * bell((v - 92) / 83);
    const contour = bell((y - 1115 + .066 * u) / 70) * bell((v - 136) / 72);
    const sternum = -9 * bell((y - 1080) / 68) * bell(u / 22);
    const flank = 7 * bell((y - 1184 - .15 * v) / 40) * bell((v - 92) / 68);
    const waist = 6.2 * bell((y - 1312 - .15 * v) / 42) * bell(v / 147);
    const side = 8 * s * bell((y - 1007) / 56);
    return [x + u - side, lean * s - y, z + d * c + f * (throat + hollow + collar + sternum + 65 * contour + flank + waist)];
  })));
}

const reach: Limb = {
  start: [-1, .09, .12], forward: [0, 0, 1], end: [-.84, .55, -.07], finish: grip,
  rows: [[1215, -981, 399, 85, 94], [1182, -981, 404, 81, 90], [1142, -977, 408, 76, 83],
    [1076, -962, 417, 71, 74], [1007, -941, 428, 60, 63], [963, -923, 434, 59, 59],
    [928, -906, 439, 65, 59], [879, -883, 440, 70, 61], [828, -847, 445, 61, 56],
    [784, -817, 450, 53, 49], [711, -775, 454, 43, 41], [...rightWrist, 43, 37]],
  sculpt: ([x, y, z], a, j) => {
    const s = Math.sin(a), f = Math.max(0, Math.cos(a));
    const tendon = (3 * bell((s - .3) / .2) - 2 * bell((s - .55) / .15)) * bell((j - 9) / 2);
    const hollow = -5 * bell((j - 5 + s * .24) / .68);
    return [x, y, z + f * (hollow + tendon + 5 * bell((j - 3) / 1.3))];
  },
};

// The elbow, rather than the face, is the very front of the marble in
// Yeo's left view. The wrist turns back under the flag.
const bent: Limb = {
  start: [.95, .39, .38], forward: [0, 0, 1], end: [-.49, .68, -.35], finish: lift,
  rows: [[1676, -964, 432, 88, 97], [1707, -952, 478, 91, 94], [1737, -941, 531, 80, 83],
    [1760, -936, 596, 76, 77], [1780, -922, 666, 72, 71], [1796, -902, 726, 65, 65],
    [1794, -865, 740, 63, 66], [1790, -817, 727, 67, 69], [1782, -763, 691, 65, 68],
    [1767, -709, 646, 57, 58], [1757, -651, 610, 48, 50], [...leftWrist, 43, 43]],
};

function finish([x, height, z]: V3): V3 {
  const y = -height;
  const navel = -8 * bell((x - 1442) / 11) * bell((y - 1415) / 8);
  return point(x, y, z + navel * bell((z - 544) / 73));
}

export function figure(b: Marble): void {
  b.part('figure', () => {
    const cage = new Cage();
    const body = trunk(cage);
    shoulders(cage, body, body.length - 10, bent, reach);
    const start = b.vertexCount;
    cage.draw(b, b.far ? 0 : 2, finish);
    // Anchor the outer elbow after subdivision. Carry its surface normal
    // through the same gentle stretch. The fingers and flag stay in place.
    const pivot = point(0, 0, 685)[2];
    let crest = pivot;
    for (let i = start; i < b.vertexCount; i++) crest = Math.max(crest, b.pos[i * 3 + 2] ?? 0);
    const gain = (.365 - crest) / (crest - pivot) ** 2;
    for (let i = start * 3; i < b.pos.length; i += 3) {
      const z = b.pos[i + 2] ?? 0;
      if (z <= pivot) continue;
      b.pos[i + 2] = Math.fround(z + gain * (z - pivot) ** 2);
      const x = b.nor[i] ?? 0, y = b.nor[i + 1] ?? 0, n = (b.nor[i + 2] ?? 0) / (1 + 2 * gain * (z - pivot));
      const scale = 1 / Math.hypot(x, y, n);
      b.nor[i] = Math.fround(x * scale);
      b.nor[i + 1] = Math.fround(y * scale);
      b.nor[i + 2] = Math.fround(n * scale);
    }
  });
}
