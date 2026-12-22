/** Original low, irregular slab, the strut remains at both arms and the bars
 * from shin to shin and from the trunk to the standing leg. */
import { bell, curve, loft, place, shell, spow, TAU, turn } from './carve.js';
import type { Out } from './out.js';
import { basisFrom, dist, noise, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const edge = [
  [-109, 278], [-14, 261], [113, 209], [190, 165], [232, 114],
  [245, 17], [239, -134], [208, -201], [135, -257], [44, -297],
  [-95, -281], [-259, -214], [-334, -158], [-357, -101], [-353, -23],
  [-321, 66], [-267, 151], [-200, 224], [-152, 261],
];

function slab(o: Out): void {
  const n = edge.length * (o.far ? 1 : 3), m = o.far ? 4 : 7;
  const stations = [edge.at(-1) ?? [], ...edge, edge[0] ?? [], edge[1] ?? []];
  const extra = o.far ? 2 : 11;
  shell(o, n, m + extra, (a, v) => {
    const j = Math.round(v * (m + extra)), t = Math.min(1, j / m);
    const u = 1 + a * edge.length / TAU;
    const x = curve(stations, u, 0), z = curve(stations, u, 1);
    const g = noise(x / 32, t * 2, z / 22) + .43 * noise(x / 9, t * 3, z / 11);
    const h = 22.6 + .048 * x - .021 * z;
    const r = 1 - (.013 - .005 * g) * bell(t / .24) - (.027 + .011 * g) * smooth(.62, 1, t);
    if (j <= m) return [-58 + (x + 58) * r, t * (h + 1.82 * g), r * z];
    // Continue inwards across the bed. The contact plane remains flat
    // under the toes, and only the outside edge retains a rough arris.
    const scale = 1 - .953 * (j - m) / extra;
    const u0 = -117 + (x + 117) * scale, v0 = 81 + (z - 81) * scale;
    return [u0, 22.6 + .048 * u0 - .021 * v0, v0];
  }, (a, t) => 1 - smooth(.73, .53, t) * (.086 + .061 * Math.sin(7 * a) + .124 * (1 - t)));
}

/** The dark infill below the raised heel is visible in both front views.
 * Narrow it towards the toes so its flanks sit back from the arch. */
function heelWeb(o: Out): void {
  place(o, [19, 0, -194], turn(64.98), 1, () => {
    loft(o, [[0, 23, 68, 15, 58], [0, 34, 68, 18, 64],
      [0, 49, 58, 19, 60], [0, 73, 37, 20, 56], [0, 103, 10, 20, 37], [0, 118, 1, 14, 20]],
    [8, 17], ([x, y, z]) => {
      const g = noise(x / 13, y / 9, z / 8);
      return [x + 2.4 * g, y + 1.6 * g, z + 2.1 * g];
    }, (_a, u) => .807 - .112 * u, 2);
  });
}

function block(o: Out, start: V3, end: V3, width: number, depth: number, forward: V3): void {
  place(o, start, basisFrom(sub(end, start), forward), 1, () => {
    const length = dist(start, end);
    const points = [0, .03, .061, .5, .947, .974, 1];
    shell(o, o.far ? 12 : 32, o.far ? 3 : points.length - 1, (a, t) => {
      const q = o.far ? t : points[Math.round(t * (points.length - 1))] ?? t;
      const g = noise(Math.sin(a) * 5.1, q * 6, Math.cos(a) * 4);
      const v = 1 - (.1 + .005 * g) * (bell(q / .033) + bell((1 - q) / .038));
      const x = spow(Math.sin(a), .235) * width * v;
      const z = spow(Math.cos(a), .235) * depth * v;
      return [x + .4 * g, q * length + .91 * g, z + .42 * g];
    });
  });
}

export function stone(o: Out): void {
  o.part('base', () => { slab(o); });
  o.part('struts', () => {
    heelWeb(o);
    block(o, [296, 1492, 7], [301, 1640, 105], 27, 26, [.09, -.33, 1]);
    block(o, [-276, 1448, 24], [-293, 1547, 35], 14.5, 39, [.27, 0, 1]);
    block(o, [-101, 397, 18], [27, 422, -35], 30, 22, [.2, 0, 1]);
    block(o, [-238, 262, -55], [-166, 274, -11], 35, 24, [-.32, 0, 1]);
    loft(o, [[440, 1337, 8, 4, 6], [442, 1351, 8, 23, 25],
      [441, 1369, 1, 31, 30], [438, 1408, -9, 29, 19]], [7, 21], ([x, y, z]) => {
      const g = noise(x / 11, y / 9, z / 13);
      return [x + 2.9 * g, y + 3.1 * g, z + 3.7 * g];
    }, undefined, 3);
  });
}
