/** Shallow planes too small for the control net. Centres use the plate axes,
 * in millimetres. Positive depths rise above the surrounding bronze. */
import type { Out } from './out.js';
import { clamp } from './vec.js';

type Mark = readonly [x: number, y: number, w: number, h: number, depth: number, slope?: number];

const front: Mark[] = [
  // Pit of the neck and two clavicles at different angles under the raised arm.
  [-34, 1577, 51, 15, 3.7, -.44], [65, 1533, 51, 15, 3.1, -.31],
  [17, 1555, 21, 21, -4.4], [44, 1604, 13, 54, 2.2, .28],
  // The long turn from the raised shoulder to the opposite flank.
  [-140, 1495, 34, 34, 7.3], [-131, 1466, 26, 12, -3.9, -.24],
  [5, 1397, 37, 32, 10.1], [7, 1372, 37, 11, -5.4, .23],
  [-69, 1460, 17, 61, -3.8], [-101, 1370, 33, 13, 2.9, .36],
  [-46, 1335, 32, 13, 3, -.57], [-141, 1276, 15, 45, -2.8],
  [-103, 1223, 9, 18, -10.8], [-110, 1219, 7, 24, 3.7],
  [-106, 1184, 32, 46, 3.7], [-6, 1175, 28, 49, 2.6],
  // Compression at the upper edge of the drawn-up thigh.
  [-8, 1084, 55, 10, -6.1, .14], [-130, 1041, 42, 11, -4.8, -.72],
  [-152, 963, 33, 19, 2.6, .5],
  // Extensor tendons and the knuckles of the hand wrapped around the faun.
  [294, 1493, 11, 7, 3.2, -.43], [285, 1472, 12, 8, 3.5, -.38],
  [277, 1452, 13, 8, 2.9, -.31], [273, 1432, 11, 8, 2.5, -.19],
  [306, 1476, 27, 6, -1.3, -.4], [302, 1455, 26, 5, -1.4, -.35],
  [299, 1437, 25, 5, -1.3, -.26],
  [274, 1504, 7, 8, 1.4, -.4], [251, 1516, 6, 7, 1.6, -.3],
  [263, 1479, 8, 8, 1.8, -.25], [240, 1484, 6, 7, 1.6, -.2],
  [258, 1459, 7, 8, 1.4, -.2], [244, 1461, 6, 6, 1.2, -.15],
  [321, 1462, 32, 8, 1.6, -.47], [314, 1444, 26, 7, 1.6, -.38],
];

const back: Mark[] = [
  // The tipping pelvis and the changing line of the spine.
  [-5, 1051, 12, 73, -11], [-16, 1167, 13, 54, -4.5],
  [-63, 1174, 16, 18, -4.9], [32, 1184, 15, 19, -3.4],
  [-34, 1283, 12, 80, -4.2], [-29, 1403, 14, 70, -4.4],
  [-72, 1496, 40, 15, 4.1, -.38], [90, 1426, 31, 19, 2.7, -.54],
];

const faun: Mark[] = [
  [309, 1557, 32, 6, -2.7, .16], [349, 1519, 22, 10, 2.7, -.47],
  [314, 1534, 21, 7, 2.9, -.24], [273, 1547, 27, 7, -3.8, .22],
  [317, 1369, 14, 6, 1.3], [359, 1377, 9, 11, -2.3, -.27],
  [345, 1375, 14, 6, 1.3, .43], [344, 1363, 13, 7, 1, .36],
  [387, 1448, 22, 8, -3.2, -.69], [366, 1397, 12, 5, -1.7, -.78],
  [219, 1370, 19, 16, 4.6, .11], [244, 1369, 11, 16, -2.5],
  [207, 1351, 15, 6, -2.5, .28], [218, 1337, 12, 24, 3.2],
  [223, 1312, 24, 7, -3.4, .32], [270, 1269, 11, 14, -2.7, .12],
  [282, 1250, 20, 14, 5.8], [321, 1298, 29, 15, -2.6, .54],
  [285, 1333, 27, 6, -3.4, .23], [309, 1267, 18, 18, 3.2],
];

/** Apply a relief along a fixed oblique axis d. The local map P + d·h(P)
 * transforms a normal by (1 + ∇h·d)N − (N·d)∇h, up to its scale.
 * The final conversion to metric units normalizes these vectors once. */
export function planes(o: Out, first: number, child = false): void {
  for (let i = 3 * first; i < o.pos.length; i += 3) {
    const x = o.pos[i] ?? 0, y = o.pos[i + 1] ?? 0, z = o.pos[i + 2] ?? 0;
    if (child ? y < 1190 || z < 108 : y < 850 || y > 1790) continue;
    const marks = child ? faun : z > 0 ? front : back;
    const side = z > 0 ? 1 : -1;
    let depth = 0, gx = 0, gy = 0;
    for (const mark of marks) {
      const u = (x - mark[0]) / mark[2];
      if (Math.abs(u) > 3.2) continue;
      const slope = mark[5] ?? 0;
      const v = (y - mark[1] - slope * (x - mark[0])) / mark[3];
      if (Math.abs(v) > 3.2) continue;
      const value = mark[4] * Math.exp(-u * u - v * v);
      depth += value;
      gx += 2 * value * (slope * v / mark[3] - u / mark[2]);
      gy -= 2 * value * v / mark[3];
    }
    if (depth === 0) continue;
    const f = clamp((Math.abs(z) - (child ? 108 : 4)) / 51, 0, 1);
    const gain = o.far ? .45 : 1;
    const mask = gain * f * f * (3 - 2 * f);
    const gz = gain * 6 * side * f * (1 - f) * depth / 51;
    gx *= mask;
    gy *= mask;
    const dx = side * (x > 150 ? .12 : -.31);
    o.pos[i] = x + dx * depth * mask;
    o.pos[i + 2] = z + side * depth * mask;
    const nx = o.nor[i] ?? 0, ny = o.nor[i + 1] ?? 0, nz = o.nor[i + 2] ?? 0;
    const determinant = 1 + gx * dx + gz * side;
    const facing = nx * dx + nz * side;
    o.nor[i] = determinant * nx - gx * facing;
    o.nor[i + 1] = determinant * ny - gy * facing;
    o.nor[i + 2] = determinant * nz - gz * facing;
    if (depth < -2) o.shade[i / 3] = Math.max(.47, 1 + .047 * (depth + 2) * mask);
  }
}
