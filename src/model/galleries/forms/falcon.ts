/**
 * Three cupreous falcons in Gallery 138. The Met records give the overall dimensions, double crowns and surviving supports.
 * Millimetres, beak to +Z. The division between bird and box, the profiles, chased lines and extent of wear are estimates.
 */
import { I3, mix, noise, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint } from './cast.js';
import { board, moulding } from './joint.js';
import { between, lit } from './palette.js';

type Support = 'free' | 'plate' | 'shrine';
type Profile = readonly (readonly [height: number, halfWidth: number, rear: number, front: number, offset?: number])[];
const circle = 2 * Math.PI;

/** Horizontal sections keep the brow, eye and cheek marks on the same skin. The wings have their own off-centre sections. */
function point(rows: Profile, i: number, a: number, side = 1, raise = 0): V3 {
  const n = Math.floor(i), t = i - n, p = rows[n] ?? [0, 0, 0, 0], q = rows[n + 1] ?? p;
  const back = mix(p[2], q[2], t), front = mix(p[3], q[3], t), x = mix(p[4] ?? 0, q[4] ?? 0, t);
  return [side * (x + (mix(p[1], q[1], t) + raise) * Math.sin(a)), mix(p[0], q[0], t), (back + front) / 2 + ((front - back) / 2 + raise) * Math.cos(a)];
}

const patina = (_i: number, _j: number, [x, y, z]: V3): number => 0.97 + 0.2 * noise(x / 6, y / 8, z / 6) + 0.12 * noise(x / 2, y / 2, z / 2);
function solid(c: Cast, rows: Profile, sides: number): void {
  c.lattice(rows.length, sides, (i, j) => point(rows, i, circle * j / sides), { wrap: true, shade: patina });
}

/** The bulb of the inner crown clears the high back of the outer one. Both are cast in the bird's metal. */
function doubleCrown(c: Cast): void {
  // Flared brow band with a thick lip, cut back to the foot of the inner crown.
  solid(c, [
    [73, 10.5, 9, 30], [74.5, 12.2, 7, 32], [76, 12.3, 6.6, 32.4], [77, 11.7, 6.4, 32],
    [85, 13.4, 4.1, 33.6], [87.4, 13.9, 3.5, 34.1], [88, 13.6, 3.7, 33.9], [88, 9.3, 10, 30],
  ], 22);
  solid(c, [
    [83, 8.8, 5.3, 15], [88, 8.6, 3.8, 13], [96, 7.8, 2.8, 10], [106, 6.9, 1.9, 8],
    [116, 6, 0, 6.6], [117, 5.6, 0.4, 6.1], [117.5, 0, 3.2, 3.2],
  ], 14);
  solid(c, [
    [85, 10.6, 9, 32], [89, 10.9, 9.6, 32.6], [94, 10.1, 11.2, 32.4], [100, 8.1, 14, 31],
    [107, 6.4, 16.4, 29.7], [113, 5.6, 17.4, 29], [117, 5.9, 17.4, 29.5], [121, 7, 16.7, 31],
    [125, 7.2, 17, 31.6], [128, 6.3, 18.4, 31.1], [130.6, 4.2, 20.7, 29.1], [132, 0, 25, 25],
  ], 19);
}

/** From the low belly to the flat crown of the head. The boxed birds lean farther over the toes. */
const body: Profile = [
  [11, 0, -8, -8], [12, 6.2, -17, 1], [15, 9.6, -21, 10], [22, 12, -21.5, 19],
  [30, 14, -17, 26], [39, 15.6, -11, 31.5], [46, 15, -4.5, 33.3], [52, 14, 1, 32.6],
  [57, 13, 4.7, 31.4], [61, 13.2, 5.6, 31.7], [64, 13.5, 6, 33], [67, 13.5, 6.6, 34],
  [70, 13, 7.6, 34.2], [73, 12.2, 8.6, 33.2], [76, 10, 10, 31], [79, 0, 20, 20],
];

function face(c: Cast, rows: Profile, side: number, shadow: Paint): void {
  const at = (i: number, a: number, raise = 0): V3 => point(rows, i, a, side, raise);
  const bronze = c.paint;
  // An almond rim, a hollow channel, then the little round boss at its centre.
  c.lattice(8, 16, (i, j) => {
    const r = 1 - i / 7, a = circle * j / 16, z = Math.cos(a), y = Math.sin(a);
    const lift = 0.7 - 1.15 * r ** 9 + 0.6 * Math.sin(i * 1.25) + 0.8 * (1 - r) ** 3;
    return at(11.2 + 1.16 * y * r * (1 - 0.33 * z * z * r) + 0.16 * z * r, 1.08 + 0.36 * z * r, lift);
  }, { wrap: true, flip: side < 0, paint: (i) => i === 3 || i === 4 || i > 5 ? shadow : bronze });
  c.bar([at(12, 0.35), at(12.6, 0.73), at(12.9, 1.17), at(12.6, 1.56), at(12.3, 1.91)], [0.3, 0.86, 0.92, 0.68, 0.18], 6);
  // The falcon's cheek stripe and the line trailing back from the eye.
  c.as(shadow, () => {
    c.bar([at(10.5, 0.98), at(9.6, 0.94), at(8.6, 0.98), at(7.7, 1.11)], [0.62, 1.28, 1.12, 0.19], 7, { front: [side, 0, 0.5], flat: 0.35 });
    c.bar([at(11.3, 1.34), at(11.25, 1.55), at(11, 1.86), at(10.6, 2.13), at(10.9, 2.31)], [0.42, 0.68, 0.64, 0.51, 0.14], 6);
  });
}

/** A deep upper mandible with a returned point. Leave daylight behind the hook. */
function bill(c: Cast, shadow: Paint): void {
  solid(c, [
    [57, 0, 41, 41], [58.4, 1.2, 40.7, 43], [60.8, 2.5, 40.3, 44.6], [63, 3.9, 38.8, 45.5],
    [64.5, 5.1, 30, 45.1], [66.6, 6, 29, 43.2], [68.7, 5.6, 29.8, 39.7], [70.1, 3.8, 31, 36], [70.8, 0, 32, 32],
  ], 14);
  c.bar([[0, 62, 30], [0, 62.7, 35], [0, 63.9, 39.3]], [4.6, 3.8, 1.6], 9, { front: [0, 1, 0], flat: 0.55 });
  for (const side of [-1, 1]) c.as(shadow, () => {
    c.ball([side * 5.35, 68.1, 36.1], [0.6, 0.68, 1.12], 7, 4);
  });
}

const wing: Profile = [
  [2.3, 0, -42, -42, 6], [3.4, 2, -43, -37, 6.4], [8, 3.1, -41, -26, 7.4],
  [15, 3.8, -36, -14, 9.4], [22, 4.4, -30, -4, 11.6], [29, 4.8, -24, 5, 13.2],
  [36, 5.2, -18, 13, 13.7], [42, 5.2, -11, 18, 13.6], [47, 4.8, -5, 19, 12.8],
  [51, 3.6, 1, 18, 11.5], [53, 2, 6, 15, 10.5], [54, 0, 11, 11, 10],
];

function foldedWing(c: Cast, side: number, chased: boolean): void {
  // Long primary feathers share the wing surface. Their channels converge at the tip.
  c.lattice(wing.length, 36, (i, j) => {
    const a = j * circle / 36, grooves = Math.max(0, Math.sin(a)) * smooth(0, 2, i) * smooth(7, 4, i);
    return point(wing, i, a, side, grooves * (0.1 - 0.52 * Math.cos(12 * a)));
  }, { wrap: true, flip: side < 0, shade: patina });
  // Stagger shorter coverts over the roots of the primaries.
  for (let row = 0; row < (chased ? 2 : 1); row += 1) for (let k = 0; k < 6; k += 1) {
    const centre = 0.62 + 0.36 * k + 0.12 * row, bottom = 5.2 + row * 1.7 + 0.45 * Math.cos(centre);
    c.lattice(6, 5, (i, j) => {
      const u = j / 2 - 1, t = i / 5, a = centre + 0.21 * u - 0.08 * t;
      const height = bottom + 2.44 * t + u * u * (0.51 - t * 0.76);
      return point(wing, height, a, side, (1 - u * u) * Math.sin(Math.PI * t) ** 0.55 * 1.05 - 0.37);
    }, { flip: side < 0, shade: patina });
  }
}

function foot(c: Cast, side: number): void {
  const x = 7.6 * side;
  // Feathered haunch narrowing to the bent bare shank. Three forward toes and a short one behind.
  c.bar([[x, 26, 4], [x, 19, 2], [x, 12, 0], [x, 9, 1], [x, 4, 9], [x, 2.65, 12]], [6.7, 6.3, 4.8, 3.6, 3, 2.8], 11);
  c.bar([[x, 2.3, 12], [x + side, 1.7, 5], [x + side, 0.7, 2]], [2.5, 1.85, 0.55], 7, { front: [0, 1, 0], flat: 0.74 });
  for (const toe of [-1, 0, 1]) {
    const end = 31 - Math.abs(toe) * 4;
    c.bar([
      [x + toe * 1.4, 2, 11], [x + toe * 2.8, 1.8, 16], [x + toe * 3.8, 1.4, end - 5],
      [x + toe * 4.3, 1.8, end - 2.2], [x + toe * 4.6, 1.15, end - 0.4], [x + toe * 4.7, 0.12, end],
    ], [2, 2.1, 1.85, 1.7, 1, 0.35], 7, { front: [0, 1, 0], flat: 0.84 });
  }
}

function bird(c: Cast, lean: number, chased: boolean): void {
  const bronze = c.paint, shadow = { ...bronze, hex: lit(bronze.hex, 0.56), under: lit(bronze.under, 0.64) };
  const rows: Profile = body.map(([h, half, back, front]) => {
    const z = lean * smooth(29, 61, h);
    return [h, half, back + z, front + z];
  });
  solid(c, rows, 24);
  // Turn the sections along the length of the tail. Its flat end spreads under both wingtips.
  const tail: Profile = [
    [-45.5, 0, 1.5, 1.5], [-45.2, 9.3, 0, 2.7], [-43, 10.2, 0.1, 3.4], [-36, 9, 1.3, 6.9],
    [-28, 8.2, 4.8, 12.8], [-20, 8, 9.3, 18], [-11, 7.5, 15, 21.8], [-6, 0, 21, 21],
  ];
  c.lattice(tail.length, 24, (i, j) => {
    const [x, z, y] = point(tail, i, circle * j / 24);
    return [x, y, z];
  }, { wrap: true, flip: true, shade: patina });
  for (const side of [-1, 1]) {
    foot(c, side);
    foldedWing(c, side, chased);
    face(c, rows, side, shadow);
  }
  c.put([0, 0, lean], I3, 1, () => {
    bill(c, shadow);
    doubleCrown(c);
  });
}

/** 15.6.2. The sealed rectangular box and the thin plate on top are separate. The plate narrows towards the tail. */
function sealedBox(c: Cast): void {
  board(c, [-22.5, 0, -62], [22.5, 31.3, 62], 1, 15);
  board(c, [-22.3, 31, -61.8], [22.3, 33, 61.8], 0.46, 18);
  const rim: V3[] = [[-16, 33, 43], [-10, 33, -48], [10, 33, -48], [16, 33, 43]];
  moulding(c, [[0, -0.3], [0.46, 0.4], [0.46, 1.55], [0, 2]], rim, [0, 1, 0], true);
  c.grid(7, 3, (i, j) => [(j - 1) * (16 - i), 35, mix(43, -48, i / 6)]);
}

/** 41.160.107. A longer shrine, with an inferred hollow cornice. A rectangular board carries the gilded bird. */
function shrine(c: Cast): void {
  board(c, [-19.3, 0, -83.3], [19.3, 2.4, 83.3], 0.48, 22);
  board(c, [-18.5, 2, -82.5], [18.5, 30.5, 82.5], 0.75, 14);
  const rim: V3[] = [[-18.5, 23, 82.5], [-18.5, 23, -82.5], [18.5, 23, -82.5], [18.5, 23, 82.5]];
  moulding(c, [[-0.2, -1], [0.62, -0.6], [0.91, 0], [0.6, 0.63], [0.1, 0.91], [0.27, 3.7], [1, 5.8], [2.36, 7.2], [1.9, 7.8]], rim, [0, 1, 0], true);
  board(c, [-21, 30, -85], [21, 32, 85], 0.36, 19);
  board(c, [-14, 31.8, -39], [14, 35, 49], 0.5, 16);
}

export function falconOffering(c: Cast, support: Support, gilt?: Paint): void {
  c.put([0, 0, 0], I3, 0.001, () => {
    if (support === 'shrine') {
      shrine(c);
      const metal = gilt ? { ...gilt, hex: between(gilt.hex, c.paint.hex, 0.29), under: c.paint.hex } : c.paint;
      c.put([0, 35, 4], I3, [0.64, 70 / 132, 0.82], () => {
        c.as(metal, () => { bird(c, 7, true); });
      });
    } else if (support === 'plate') {
      sealedBox(c);
      c.put([0, 35, -1], I3, [0.81, 87 / 132, 1], () => { bird(c, 4, false); });
    } else {
      // 04.2.456 has lost its support. Leave the claws and the end of the tail exposed.
      bird(c, 0, true);
    }
  });
}
