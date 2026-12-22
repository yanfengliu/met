/** Local details in DP277772 and DP278758. The little trails are cut in
 * low relief on the rib cage, falling from one point just under the arm. */
import { amazonSurface } from './amazon-body.js';
import { loft, place, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { noise } from './vec.js';

const rivulets: readonly (readonly Node[])[] = [
  [[-247.2, 1501, 91.6, 1], [-249.6, 1491, 88.4, 2.55], [-250.5, 1475, 86.5, 2.3],
    [-247.9, 1457, 87, 2.64], [-245.8, 1449, 86.5, 3.53], [-245.1, 1445, 86.3, 1.1]],
  [[-247.2, 1501, 91.6, 1], [-248.3, 1490, 92.5, 2.7], [-247.2, 1473, 95.5, 3],
    [-242.7, 1450, 94.4, 3], [-237.1, 1431, 91, 2.7], [-233.5, 1421, 89.3, 3.45], [-232.4, 1416, 87.2, 1]],
  [[-246.6, 1499, 93.8, 1], [-245.9, 1493, 99.6, 2.3], [-245, 1480, 102.8, 2.7],
    [-242.2, 1469, 106.9, 2.6], [-239.2, 1458, 107, 3.2], [-237.7, 1454, 105.8, 1]],
  [[-245.9, 1500, 95.7, 1], [-243.5, 1492, 106.7, 2], [-240.9, 1475, 112.4, 1.8],
    [-237.3, 1468, 117.2, 1.76], [-233.4, 1460, 117.8, 1]],
];

/** At the right the toes merge with the bed. At the left the heel is held
 * up, and a much taller, rough mass is left behind the small toes. */
function beds(o: Out): void {
  place(o, [27, 82, -90], turn(29), 1, () => {
    loft(o, [[-2, 0, -1, 45, 19], [-2, 6, 1, 49, 23], [0, 17, 0, 50, 23],
      [0, 29, -7, 49, 22], [3, 46, -11, 46, 21], [6, 61, -20, 37, 17], [7, 75, -22, 19, 11]],
    [12, 42], ([x, y, z], a, t) => {
      const grain = noise(x / 4, y / 4, z / 6) + noise(x / 7, y / 17, z / 9);
      return [x + 1.5 * grain, y + .76 * t * grain, z + grain + 1.24 * Math.sin(9 * a + t * 2)];
    });
  });
  place(o, [-229, 79, 158], turn(-24), 1, () => {
    loft(o, [[0, 0, -5, 51, 16], [0, 6, -4, 42, 16], [0, 11, -6, 42, 16],
      [1, 15, -9, 42, 17], [0, 20, -12, 39, 15]], [10, 37],
    ([x, y, z], a) => [x, y, z + 1.3 * Math.sin(4 * a) + 1.42 * noise(x / 5, y / 6, z / 9)]);
  });
}

/** The two interrupted strands and the tight turn at the belt. */
function bridle(o: Out): void {
  const double = (p: readonly Node[]): void => {
    sweep(o, p.map(([x, y, z, r]) => [x, y - 5, z - 6, r]), { sides: [6, 14], depth: 1.02 });
  };
  double([[-244, 1310, 108, 6], [-215, 1319, 140, 9], [-183, 1316, 170, 9],
    [-151, 1313, 182, 8.6], [-125, 1310, 192, 9], [-104, 1312, 199, 7],
    [-86, 1311, 202, 7], [-73, 1307, 194, 8], [-74, 1299, 182, 6]]);
  double([[-153, 1311, 174, 7], [-139, 1302, 191, 8], [-119, 1296, 203, 7],
    [-100, 1293, 207, 5.4], [-79, 1291, 212, 7], [-65, 1285, 209, 7], [-67, 1276, 190, 5]]);
  double([[-106, 1270, 196, 8], [-105, 1281, 213, 9], [-92, 1291, 217, 8],
    [-82, 1306, 209, 8], [-80, 1314, 191, 5], [-84, 1319, 177, 3.6]]);
  double([[-158, 1291, 185, 5], [-151, 1298, 195, 7], [-149, 1308, 194, 7.1],
    [-148, 1316, 187, 7.5], [-145, 1322, 172, 5]]);
}

export function amazonCuts(o: Out): void {
  o.part('beds', () => { o.as('plaster', () => { beds(o); }); });
  o.part('bridle', () => { bridle(o); });
  if (!o.far) {
    o.part('wound', () => {
      for (const trail of rivulets) {
        const path = trail.map(([x, y, z, r]): Node => [...amazonSurface([x, y, z]), r]);
        sweep(o, path, { front: [-.8, 0, .6], depth: .72, steps: 4, sides: [5, 12] });
      }
    });
  }
}
