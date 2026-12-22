/** Triptolemos in profile. Measurements in the study of the head, whose origin
 * in DT203390 is (1140,930). The shallow facial planes have independent depths.
 * The bridge and the lips rise to a different level than the cheek behind them.
 */
import type { Relief } from './eleusis-tools.js';
import { mix, smooth } from './vec.js';

const X = 429 / 2560;
const Y = 624 / 3722;

type Section = readonly [y: number, silhouette: number, depth: number];

function mass(r: Relief): void {
  const rows: readonly Section[] = [
    [75,162,13], [106,103,21], [124,99,23], [140,96,24], [155,88,24],
    [170,81,24], [182,78,25], [190,75,25], [207,67,24], [222,58,24],
    [246,45,23], [263,37,21], [272,36,21], [277,40,21], [281,50,22],
    [286,58,23], [290,62,23], [298,62,23], [306,61,23], [312,62,23],
    [317,64,23], [325,63,23], [330,63,23], [336,66,23], [341,67,23],
    [353,66,23], [364,68,23], [377,80,23], [387,100,23], [395,119,22],
    [402,146,20], [407,190,17],
  ];
  let row = 1;
  r.patch(192,163,239,225,(x,y,old) => {
    const u = x / X - 1140, v = y / Y - 930;
    while (row < rows.length && (rows[row]?.[0] ?? 0) < v) row++;
    const a = rows[row - 1], b = rows[row];
    if (!a || !b || v < a[0]) return old;
    const t = (v - a[0]) / (b[0] - a[0]);
    const edge = u - mix(a[1], b[1], t);
    if (edge < 0) return old;
    const depth = mix(a[2], b[2], t);
    // A short return at the edge, then the broad planes of the cheek and temple.
    const edgeDepth = mix(depth, 24.7, smooth(6, 24, edge));
    const face = edgeDepth * smooth(0, 14, edge) + 2.4 * smooth(9, 62, edge);
    const jaw = 1 - .41 * smooth(343, 417, v + .13 * (u - 116)) - .35 * smooth(383, 414, v);
    const back = 1 - smooth(216, 276, u);
    return Math.max(old, face * jaw * back);
  });
}

export function profile(r: Relief): void {
  mass(r);
  const oval = (x: number, y: number, rx: number, ry: number, h: number, lean = 0): void => {
    r.oval((1140 + x) * X, (930 + y) * Y, rx * X, ry * Y, h, true, lean * X);
  };
  const cut = (h: number, width: number, path: readonly number[], mark = 0): void => {
    r.line(h, width * X, path.map((p,i) => i % 2 ? (930 + p) * Y : (1140 + p) * X), .32, false, mark);
  };
  // Cheek, temple and forehead. Round the turn toward the nape below the hair.
  oval(142,247,92,121,4.6,-27);
  oval(144,314,75,84,2.3,17);
  oval(140,155,84,69,2.8,-7);
  oval(167,373,62,27,-2.1,-22);
  oval(103,357,58,55,3.8,-2);
  cut(-2.4, 15, [82,379, 101,395, 135,394, 161,382, 182,368], .14);
  // Nose and nostril. The sharpest shadow is under the ala.
  oval(70,232,34,79,3.4,-37);
  oval(53,264,22,26,1.6,-8);
  oval(62,273,17,14,2.6,-2);
  oval(65,285,20,11,-1.8);
  cut(-1.2, 5, [48,277, 52,274, 57,277, 62,281], .08);
  cut(-1.6, 4, [49,276, 55,274, 60,279, 64,281], .1);
  cut(-1.6, 6, [69,276, 69,270, 65,264], .06);
  cut(-.65, 14, [69,262, 77,247, 81,237, 90,225]);
  // Overhanging brow, the hollow below it and the two lids on a convex eye.
  oval(113,201,58,41,-6.4,9);
  oval(120,199,46,33,-2.4,13);
  oval(111,202,21,17,5.1,1.2);
  cut(1.7, 21, [78,191, 96,180, 119,182, 155,198]);
  cut(-1.35, 7, [89,200, 96,190, 107,187, 128,194, 143,203], .07);
  cut(1.2, 7, [93,201, 101,193, 117,191, 135,201, 141,206]);
  cut(-1.78, 4.2, [96,197, 105,194, 119,197, 133,204, 137,206], .14);
  cut(1.1, 5, [99,205, 104,210, 118,216, 130,212, 138,207]);
  cut(-.57, 5, [96,206, 105,216, 119,218, 132,215, 142,208], .025);
  cut(-2.1, 9, [97,191, 90,197, 95,209, 103,215], .08);
  // Philtrum, raised lips, short downward turn at the left corner and rounded chin.
  oval(88,303,46,36,2.4,-3);
  oval(76,308,22,9,1.8,-7);
  oval(76,322,20,12,1.8,-4);
  oval(99,312,15,12,-1.2,3);
  cut(-1.7, 4.4, [61,314, 68,315, 75,309, 81,309, 92,314], .16);
  cut(-1.1, 6, [67,334, 76,337, 85,333], .07);
  cut(.9, 16, [73,363, 96,374, 121,374]);
  cut(-1.6, 4, [61,285, 66,295, 62,303], .06);
}
