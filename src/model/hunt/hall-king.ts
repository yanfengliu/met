/**
 * The seated king of the Great Hall and the block he sits on, cut from one dark stone (./hall-pharaoh.ts sets him on his base and platform), as a solid cut at two
 * grains with the collection's carving kit: for the eye within a few steps and for across the hall. Every measure of him is read from two photographs, P1 from
 * behind and P2 from his front left, through cameras that one set of heights suits (docs/research/interior.md, The Great Hall): he is 1.07 m over the shoulders,
 * his headcloth widest just over them, .78 m, and cut back under itself to the two lappets in front and to its tail behind; his left hand lies flat on the
 * thigh, and his right forearm is broken off along a slope. His feet, which no photograph shows, take the common form.
 * Metres: x to his left, y from a level .12 over the platform (./hall-king-light.ts, LEVEL), z forward from the plane of his block's back. Worker-safe.
 */
import { Frame } from '../collection/roman/frame.js';
import { broken, snap } from '../collection/roman/body.js';
import { cut } from '../collection/roman/work.js';
import type { Work } from '../collection/roman/work.js';
import { CARVE, CLIP, Field, STATION } from '../collection/sculpture/field.js';
import type { MassOptions } from '../collection/sculpture/field.js';
import type { Built } from '../collection/sculpture/out.js';
import { basisFrom, clamp, linearOfHex, mix, noise, norm, smooth, sub } from '../collection/sculpture/vec.js';
import type { V3 } from '../collection/sculpture/vec.js';
import { lampShare } from './hall-king-light.js';
import { rawSeat, SEAT, seat } from './hall-king-seat.js';
import { KING_LAMPS } from './lamps.js';

/** The colour of his polished stone, between what P2 has it before the bright columns, where it is all but black, and what P1 has it under the lamp behind him. */
export const KING_STONE = '#2d2920';

const UP: V3 = [0, 1, 0], FRONT: V3 = [0, 0, 1], BACK: V3 = [0, 0, -1];
type Pair = readonly [number, number];

/** The top of the base under his feet and his block. */
export const FOOT = SEAT.foot;

/** Level sections of a mass that stands upright: height, how far forward its middle, half its width, its depth before and behind that, and how square it is there. */
type Level = readonly [y: number, z: number, wide: number, front: number, back: number, squareFront: number, squareBack: number];
function upright(levels: readonly Level[]): Float64Array {
  const s = new Float64Array(levels.length * STATION);
  levels.forEach(([y, z, wide, front, back, nf, nb], i) => { s.set([0, y, z, 0, 1, 0, 1, 0, 0, 0, 0, 1, wide, front, back, nf, nb], i * STATION); });
  return s;
}
/** Sections along a path: their middles, half widths and thicknesses. */
function strip(at: readonly (readonly [x: number, y: number, z: number, wide: number, front: number, back: number])[]): Float64Array {
  const s = new Float64Array(at.length * STATION);
  at.forEach(([x, y, z, wide, front, back], i) => {
    const a = at[Math.max(0, i - 1)] ?? [x, y, z], b = at[Math.min(at.length - 1, i + 1)] ?? [x, y, z];
    const m = basisFrom([b[0] - a[0], b[1] - a[1], b[2] - a[2]], FRONT);
    s.set([x, y, z, ...m[1], ...m[0], ...m[2], wide, front, back, 5, 5], i * STATION);
  });
  return s;
}

const TRUNK: readonly Level[] = [
  [1, 0.4, 0.335, 0.26, 0.22, 2.4, 2.6], [1.3, 0.4, 0.342, 0.27, 0.22, 2.4, 2.6], [1.46, 0.4, 0.332, 0.274, 0.21, 2.3, 2.6], [1.6, 0.4, 0.303, 0.262, 0.2, 2.2, 2.6],
  [1.72, 0.4, 0.289, 0.25, 0.195, 2.2, 2.6], [1.85, 0.4, 0.314, 0.252, 0.2, 2.2, 2.6], [1.98, 0.4, 0.35, 0.255, 0.21, 2.3, 2.6], [2.1, 0.395, 0.38, 0.248, 0.215, 2.4, 2.6],
  [2.2, 0.385, 0.392, 0.225, 0.21, 2.4, 2.6], [2.3, 0.375, 0.37, 0.185, 0.2, 2.3, 2.5], [2.38, 0.37, 0.29, 0.145, 0.18, 2.2, 2.4], [2.46, 0.37, 0.18, 0.1, 0.15, 2, 2.2],
];
/** The cloth behind the ears: flat in front, a full bag behind, its hem level in front and falling behind from the wings' tips to the tail (P1). */
const BELL: readonly Level[] = [
  [2.418, 0.25, 0.03, 0.02, 0.13, 2, 2], [2.44, 0.26, 0.09, 0.03, 0.168, 2, 2], [2.466, 0.272, 0.195, 0.05, 0.198, 2.2, 2], [2.5, 0.288, 0.305, 0.08, 0.218, 3, 2], [2.532, 0.3, 0.37, 0.13, 0.23, 7, 2],
  [2.553, 0.3, 0.389, 0.151, 0.235, 8, 2], [2.6, 0.3, 0.374, 0.154, 0.242, 8, 2], [2.67, 0.3, 0.353, 0.158, 0.246, 8, 2], [2.735, 0.3, 0.329, 0.162, 0.244, 8, 2],
  [2.8, 0.3, 0.301, 0.166, 0.238, 8, 2], [2.855, 0.3, 0.27, 0.17, 0.225, 7, 2], [2.91, 0.3, 0.238, 0.17, 0.2, 5, 2], [3.02, 0.3, 0.18, 0.17, 0.14, 5, 2],
];
/** The crown before it, from the brow: it leans back as it rises and flares to a corner over each ear. */
const CROWN: readonly Level[] = [
  [2.768, 0.47, 0.186, 0.264, 0.2, 2.4, 3], [2.8, 0.47, 0.188, 0.262, 0.2, 2.4, 3], [2.85, 0.47, 0.196, 0.246, 0.2, 2.4, 3], [2.89, 0.47, 0.205, 0.224, 0.2, 2.4, 3], [2.94, 0.47, 0.215, 0.188, 0.2, 2.4, 3], [3.02, 0.47, 0.22, 0.12, 0.2, 2.4, 3],
];
/** Both end above in one low arch, level from front to back and rounded off behind: how high it stands over 2.95. */
const arch = (x: number, _y: number, z: number): number => Math.max(-0.2, 0.034 - 1.2 * x * x - (z < 0.36 ? 1.9 * (0.36 - z) ** 2 : 0));
/** A lappet, from as wide as the wing over it to its foot on the breast: middles, half width, thickness. */
const LAPPET = [
  [0.2555, 2.565, 0.388, 0.1155, 0.026, 0.03], [0.2615, 2.53, 0.413, 0.1255, 0.026, 0.04], [0.257, 2.49, 0.443, 0.128, 0.026, 0.045], [0.238, 2.45, 0.472, 0.112, 0.026, 0.045], [0.2225, 2.42, 0.496, 0.0995, 0.026, 0.045], [0.2055, 2.387, 0.523, 0.0915, 0.026, 0.045],
  [0.194, 2.34, 0.557, 0.086, 0.026, 0.05], [0.183, 2.277, 0.6, 0.081, 0.026, 0.05], [0.166, 2.21, 0.638, 0.066, 0.026, 0.05], [0.147, 2.158, 0.66, 0.047, 0.025, 0.05],
] as const;

/** Where his right forearm broke off: a point of the face and the way it looks. */
const BREAK = { at: [-0.34, 1.45, 0.785] as V3, way: [0.02, 0.1, 1] as V3, r: 0.3 } as const;

/** The figure for the eye within a few steps, or for across the hall, where fingers, toes and the rims of the eyes are finer than its grain. */
export function figure(near: boolean): Work {
  const f = new Field();
  const limb = (a: V3, b: V3, ra: Pair, rb: Pair, front: V3, o: MassOptions = {}): void => { f.cone(a, b, ra, rb, basisFrom(sub(b, a), front), o); };
  const lump = (c: V3, r: V3, o: MassOptions = {}, axis: V3 = UP, front: V3 = FRONT): void => { f.ellipsoid(c, r, basisFrom(axis, front), o); };
  const wire = (points: readonly V3[], radii: readonly number[], o: MassOptions): void => {
    for (let i = 1; i < points.length; i += 1) limb(points[i - 1] ?? UP, points[i] ?? UP, [radii[i - 1] ?? 0.01, radii[i - 1] ?? 0.01], [radii[i] ?? 0.01, radii[i] ?? 0.01], FRONT, o);
  };
  const sides = (draw: (s: 1 | -1) => void): void => { draw(-1); draw(1); };

  seat(f);
  // The trunk: a broad chest over a narrow waist, a furrow from the breastbone to the navel, and the neck.
  f.loft(upright(TRUNK), 0, { k: 0.006 });
  limb([0, 2.32, 0.4], [0, 2.52, 0.465], [0.14, 0.135], [0.122, 0.12], FRONT, { k: 0.05 });
  sides((s) => {
    lump([s * 0.185, 2.088, 0.545], [0.172, 0.12, 0.106], { k: 0.03 });
    limb([s * 0.1, 2.41, 0.355], [s * 0.4, 2.31, 0.345], [0.075, 0.08], [0.085, 0.09], FRONT, { k: 0.05 });
    lump([s * 0.424, 2.272, 0.352], [0.114, 0.128, 0.126], { k: 0.05 });
    lump([s * 0.27, 2.17, 0.275], [0.19, 0.19, 0.1], { k: 0.06 });
    // The slit beside the trunk is closed halfway in with stone.
    f.box([s * 0.345, 1.66, 0.33], [0.09, 0.57, 0.03], undefined, 0.01, { k: 0.02 });
  });
  lump([0, 1.65, 0.55], [0.25, 0.15, 0.122], { k: 0.05 });
  wire([[0, 2.13, 0.642], [0, 1.95, 0.657], [0, 1.8, 0.662], [0, 1.64, 0.681]], [0.012, 0.012, 0.012, 0.01], { op: CARVE, k: 0.045 });
  sides((s) => { wire([[s * 0.02, 1.93, 0.666], [s * 0.12, 1.875, 0.652], [s * 0.22, 1.765, 0.592]], [0.008, 0.009, 0.004], { op: CARVE, k: 0.05 }); });
  lump([0, 1.602, 0.69], [0.019, 0.025, 0.036], { op: CARVE, k: 0.012 });

  // The arms: thick, straight down beside the trunk, the forearms along the thighs.
  const elbow = (s: 1 | -1): V3 => [s * 0.438, 1.695, 0.368];
  const arm = (s: 1 | -1): void => {
    limb([s * 0.43, 2.25, 0.352], elbow(s), [0.104, 0.118], [0.088, 0.094], FRONT, { k: 0.03 });
    lump([s * 0.432, 2.03, 0.392], [0.097, 0.17, 0.107], { k: 0.04 });
    limb(elbow(s), s > 0 ? [0.324, 1.437, 0.93] : [-0.316, 1.4, 0.93], [0.09, 0.096], s > 0 ? [0.058, 0.05] : [0.062, 0.096], UP, { k: 0.04 });
    lump([s * 0.426, 1.63, 0.52], [0.088, 0.088, 0.15], { k: 0.04 }, UP, [0, -0.38, 1]);
  };
  f.apart(() => { arm(-1); snap(f, BREAK.at, BREAK.way, BREAK.r); }, () => {
    arm(1);
    // The hand, flat, its fingers side by side to the edge of the knee.
    f.box([0.287, 1.431, 1.0], [0.072, 0.026, 0.115], basisFrom([0.02, 1, 0.16], [-0.42, -0.1, 1]), 0.024, { k: 0.024 });
    lump([0.286, 1.402, 1.0], [0.068, 0.036, 0.115], { k: 0.02 });
    lump([0.35, 1.462, 0.905], [0.024, 0.02, 0.026], { k: 0.02 });
    if (!near) {
      f.box([0.238, 1.386, 1.17], [0.066, 0.021, 0.115], basisFrom([0.03, 1, 0.5], [-0.14, -0.5, 1]), 0.02, { k: 0.02 });
      return;
    }
    const fingers: readonly (readonly [V3, V3])[] = [[[0.2, 1.437, 1.09], [0.173, 1.352, 1.268]], [[0.238, 1.439, 1.08], [0.21, 1.343, 1.282]], [[0.273, 1.432, 1.065], [0.245, 1.337, 1.27]], [[0.306, 1.417, 1.045], [0.279, 1.334, 1.228]]];
    for (const [a, b] of fingers) {
      const bend: V3 = [a[0] + 0.5 * (b[0] - a[0]), a[1] + 0.36 * (b[1] - a[1]), a[2] + 0.5 * (b[2] - a[2])];
      limb(a, bend, [0.0185, 0.0195], [0.018, 0.018], UP, { k: 0.009 });
      limb(bend, b, [0.018, 0.018], [0.0155, 0.0145], UP, { k: 0.009 });
    }
    limb([0.226, 1.425, 0.98], [0.152, 1.362, 1.2], [0.022, 0.021], [0.017, 0.016], UP, { k: 0.01 });
  });

  // The kilt drawn flat over the thighs and across between them, its belt, and the legs before their web of stone.
  sides((s) => {
    limb([s * 0.205, 1.285, 0.36], [s * 0.21, 1.162, 1.34], [0.166, 0.232], [0.136, 0.15], UP, { k: 0.02 });
    // Stone left between forearm and thigh.
    limb([s * 0.35, 1.44, 0.46], [s * 0.292, 1.375, 0.84], [0.055, 0.1], [0.045, 0.05], UP, { k: 0.03 });
  });
  f.box([0, 1.308, 0.985], [0.2, 0.08, 0.345], basisFrom([0, 1, 0.287], FRONT), 0.014, { k: 0.03 });
  f.sheet(upright([[1.476, 0.4, 0.341, 0.283, 0.215, 2.3, 2.6], [1.51, 0.4, 0.336, 0.281, 0.21, 2.3, 2.6], [1.543, 0.4, 0.327, 0.276, 0.205, 2.3, 2.6]]), { k: 0.004 });
  sides((s) => {
    lump([s * 0.213, 1.152, 1.45], [0.114, 0.13, 0.118], { k: 0.03 });
    lump([s * 0.213, 1.172, 1.552], [0.058, 0.064, 0.036], { k: 0.028 });
    limb([s * 0.213, 1.1, 1.425], [s * 0.205, 0.33, 1.385], [0.112, 0.136], [0.08, 0.088], FRONT, { k: 0.045 });
    lump([s * 0.217, 0.8, 1.352], [0.112, 0.31, 0.13], { k: 0.05 });
    limb([s * 0.21, 1.07, 1.538], [s * 0.205, 0.4, 1.455], [0.026, 0.026], [0.022, 0.022], FRONT, { k: 0.05 });
  });
  f.box([0, 0.6825, 0.86], [0.29, 0.4775, 0.475], undefined, 0.012, { k: 0.012 });
  sides((s) => {
    if (!near) f.box([s * 0.226, 0.24, 1.79], [0.09, 0.02, 0.066], undefined, 0.018, { k: 0.02 });
    for (const t of [-1, 1]) lump([s * 0.204 + t * 0.07, 0.308, 1.385], [0.024, 0.03, 0.032], { k: 0.02 });
    lump([s * 0.203, 0.275, 1.33], [0.072, 0.075, 0.095], { k: 0.04 });
    limb([s * 0.203, 0.315, 1.43], [s * 0.213, 0.265, 1.69], [0.074, 0.075], [0.088, 0.042], UP, { k: 0.04 });
    f.box([s * 0.219, 0.245, 1.68], [0.097, 0.032, 0.075], undefined, 0.028, { k: 0.03 });
    if (near) for (const [x, z, r] of [[0.157, 1.852, 0.03], [0.205, 1.856, 0.021], [0.242, 1.838, 0.0195], [0.274, 1.812, 0.018], [0.301, 1.78, 0.0165]] as const) {
      limb([s * x, FOOT + 0.029, 1.7], [s * x, FOOT + 0.92 * r, z - r], [r, r * 0.95], [r, r * 0.86], UP, { k: 0.004 });
    }
  });
  f.half([0, FOOT, 0], basisFrom([0, -1, 0], FRONT), { op: CLIP });

  head(f, lump, wire, limb, sides, near);
  return {
    field: f, extent: { low: [-0.57, FOOT, -0.02], high: [0.57, 3.01, 1.91] },
    // The far form is cut at one grain all over: round a ball of finer grain the two pieces would meet in a line across his cheeks.
    ...(near
      ? { head: new Frame([0, 2.245, 0.4]), face: { c: [0, 2.52, 0.5], r: 0.6 }, hands: [[0.24, 1.4, 1.11], [0, 1.57, 0.66], [-0.225, 0.275, 1.72], [0.225, 0.275, 1.72]], fist: 0.2 }
      : { face: { c: [0, 2.67, 0.66], r: 0.24 } }),
  };
}

type Lump = (c: V3, r: V3, o?: MassOptions, axis?: V3, front?: V3) => void;
type Wire = (points: readonly V3[], radii: readonly number[], o: MassOptions) => void;
type Limb = (a: V3, b: V3, ra: Pair, rb: Pair, front: V3, o?: MassOptions) => void;

function head(f: Field, lump: Lump, wire: Wire, limb: Limb, sides: (draw: (s: 1 | -1) => void) => void, near: boolean): void {
  // The headcloth: the bag behind and its tail, which ends on the pillar's top, the crown before it, and the lappets.
  f.sheet(upright(BELL), { k: 0.012 });
  limb([0, 2.5, 0.13], [0, 2.145, 0.085], [0.044, 0.045], [0.034, 0.036], BACK, { k: 0.025 });
  f.sheet(upright(CROWN), { k: 0.004 });
  f.half([0, 2.95, 0.4], basisFrom(UP, FRONT), { op: CLIP, k: 0.014, disp: arch, reach: 0.12 }, { c: [0, 2.9, 0.36], r: 0.42 });
  sides((s) => { f.sheet(strip(LAPPET.map(([x, y, z, wide, front, back]) => [s * x, y, z, wide, front, back])), { k: 0.009 }); });

  // The face: a full oval that comes far forward from the ears, with rimmed eyes and heavy lips, its temples flush with the cloth over them.
  lump([0, 2.662, 0.535], [0.171, 0.183, 0.2], { k: 0.006 });
  lump([0, 2.576, 0.6], [0.112, 0.084, 0.132], { k: 0.04 });
  lump([0, 2.513, 0.702], [0.043, 0.026, 0.04], { k: 0.02 });
  sides((s) => {
    lump([s * 0.104, 2.728, 0.52], [0.08, 0.1, 0.155], { k: 0.03 });
    lump([s * 0.084, 2.628, 0.668], [0.058, 0.05, 0.05], { k: 0.04 });
    lump([s * 0.102, 2.668, 0.66], [0.05, 0.028, 0.044], { k: 0.03 });
    if (near) wire([[s * 0.012, 2.75, 0.737], [s * 0.046, 2.761, 0.732], [s * 0.09, 2.76, 0.711], [s * 0.128, 2.744, 0.674], [s * 0.157, 2.716, 0.622]], [0.007, 0.008, 0.008, 0.007, 0.004], { k: 0.014 });
    lump([s * 0.079, 2.703, 0.745], [0.058, 0.0295, 0.026], { op: CARVE, k: 0.014 });
    lump([s * 0.0775, 2.7015, 0.692], [0.0515, 0.026, 0.038], { k: 0.003 }, UP, [s * 0.38, 0, 1]);
    if (near) {
      wire([[s * 0.026, 2.692, 0.722], [s * 0.048, 2.7205, 0.735], [s * 0.078, 2.7305, 0.7305], [s * 0.107, 2.722, 0.711], [s * 0.131, 2.7085, 0.681], [s * 0.156, 2.703, 0.638]], [0.0042, 0.0066, 0.0074, 0.007, 0.006, 0.0042], { k: 0.004 });
      wire([[s * 0.026, 2.692, 0.722], [s * 0.054, 2.6785, 0.73], [s * 0.087, 2.6755, 0.72], [s * 0.115, 2.6885, 0.699], [s * 0.131, 2.7065, 0.68]], [0.004, 0.0054, 0.0056, 0.005, 0.004], { k: 0.004 });
    }
    lump([s * 0.0305, 2.634, 0.745], [0.0195, 0.0205, 0.026], { k: 0.008 });
    lump([s * 0.016, 2.612, 0.769], [0.0075, 0.007, 0.013], { op: CARVE, k: 0.003 });
    // Ears that stand forward before the cloth: a rim round a hollow, and a lobe.
    lump([s * 0.196, 2.7, 0.484], [0.033, 0.067, 0.036], { k: 0.006 }, [s * 0.1, 1, 0], [s * 0.1, 0, 1]);
    lump([s * 0.197, 2.71, 0.524], [0.0205, 0.047, 0.024], { op: CARVE, k: 0.005 }, [s * 0.1, 1, 0], [s * 0.1, 0, 1]);
    wire([[s * 0.183, 2.739, 0.505], [s * 0.189, 2.712, 0.507], [s * 0.184, 2.683, 0.507]], [0.006, 0.007, 0.006], { k: 0.006 });
    lump([s * 0.182, 2.643, 0.494], [0.019, 0.022, 0.027], { k: 0.008 });
  });
  limb([0, 2.746, 0.72], [0, 2.664, 0.752], [0.0165, 0.02], [0.019, 0.026], FRONT, { k: 0.012 });
  limb([0, 2.664, 0.752], [0, 2.631, 0.765], [0.019, 0.026], [0.0235, 0.026], FRONT, { k: 0.008 });
  lump([0, 2.571, 0.682], [0.068, 0.044, 0.056], { k: 0.022 });
  sides((s) => {
    wire([[0, 2.5815, 0.742], [s * 0.026, 2.5835, 0.736], [s * 0.057, 2.5705, 0.708]], [0.0128, 0.012, 0.0045], { k: 0.005 });
    wire([[0, 2.553, 0.741], [s * 0.025, 2.5535, 0.735], [s * 0.052, 2.5645, 0.71]], [0.0152, 0.0132, 0.0045], { k: 0.005 });
    wire([[0, 2.5683, 0.764], [s * 0.027, 2.5688, 0.756], [s * 0.059, 2.5695, 0.722]], [0.0055, 0.0055, 0.0038], { op: CARVE, k: 0.005 });
  });
  lump([0, 2.5325, 0.752], [0.04, 0.0085, 0.018], { op: CARVE, k: 0.014 });
  // The nose has lost its front.
  f.half([0, 2.64, 0.772], basisFrom([0.1, 0.12, 1], UP), { op: CLIP, k: 0.004, disp: broken, reach: 0.012 }, { c: [0, 2.635, 0.79], r: 0.05 });

  // The cobra on the brow, worn: a hood that stands from the band, a head, and the body looped to either side above it.
  lump([0, 2.846, 0.698], [0.03, 0.05, 0.017], { k: 0.006 }, [0, 1, -0.32]);
  limb([0, 2.79, 0.723], [0, 2.862, 0.708], [0.009, 0.008], [0.008, 0.009], FRONT, { k: 0.012 });
  wire([[0, 2.888, 0.689], [-0.028, 2.893, 0.682], [-0.05, 2.908, 0.67], [-0.05, 2.924, 0.66], [-0.03, 2.932, 0.655], [0, 2.921, 0.665], [0.03, 2.933, 0.654], [0.048, 2.926, 0.659], [0.05, 2.911, 0.668]], [0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.006, 0.005], { k: 0.005 });
}

/** Dark granodiorite polished, which shows little but what it mirrors (./hall-king-lamps.ts), as the block's sides were left, and where it broke; and how rough each is. */
const STONE = linearOfHex(KING_STONE), DRESSED = linearOfHex('#372f24'), RAW = linearOfHex('#454034');
const [POLISH, WORN, SATIN, ROUGH] = [0.3, 0.44, 0.52, 0.82] as const;
/** What lies on his lap and on the seat, which are level: a pale matt film (P2). */
const DUST = linearOfHex('#665c48');

/** Triangles of the form for a few steps off and of the one for across the hall, and how much wider their cells are than a standing man's. */
const MOST = { near: 44_000, far: 6_000 } as const, GRAIN = { near: 1.7, far: 0.7 } as const;

function build(near: boolean): Built {
  const work = figure(near);
  const mesh = cut(work, near ? 'near' : 'far', near ? MOST.near : MOST.far, near ? GRAIN.near : GRAIN.far);
  const { position, normal } = mesh;
  const n = position.length / 3;
  const colour = new Float32Array(3 * n), finish = new Float32Array(2 * n);
  const snapped = norm(BREAK.way);
  const lit = lampShare(position, normal, mesh.index, near ? 640 : 256, KING_LAMPS[0]);
  for (let i = 0; i < n; i += 1) {
    const [x, y, z] = [position[3 * i] ?? 0, position[3 * i + 1] ?? 0, position[3 * i + 2] ?? 0];
    const past = (x - BREAK.at[0]) * snapped[0] + (y - BREAK.at[1]) * snapped[1] + (z - BREAK.at[2]) * snapped[2];
    const face = (normal[3 * i] ?? 0) * snapped[0] + (normal[3 * i + 1] ?? 0) * snapped[1] + (normal[3 * i + 2] ?? 0) * snapped[2];
    const at: V3 = [x, y, z], way: V3 = [normal[3 * i] ?? 0, normal[3 * i + 1] ?? 0, normal[3 * i + 2] ?? 0];
    const raw = x < -0.2 && z > 0.7 && past > -0.014 ? smooth(0.45, 0.8, face) : z > 0.764 && Math.abs(x) < 0.03 && y > 2.6 ? 0.7 : rawSeat(at, way);
    // The block's sides are dressed, not polished, and browner.
    const side = z < SEAT.front && y < SEAT.back && Math.abs(x) > SEAT.half - 0.02 ? smooth(0.8, 0.95, Math.abs(way[0])) : 0;
    // His back has less of the polish than his front (P1).
    const polish = mix(POLISH, WORN, smooth(0.1, -0.35, way[2]));
    const film = 0.72 * smooth(0.86, 0.985, way[1]) * smooth(1.6, 1.4, y) * smooth(0.5, 1, 1 + 1.4 * noise(x * 6, y * 6, z * 6 + 9)) * (1 - raw);
    const cloud = 1 + 0.16 * noise(x * 3.1 + 4, y * 2.6, z * 3.1) + 0.1 * noise(x * 13, y * 13, z * 13 + 6);
    for (let k = 0; k < 3; k += 1) colour[3 * i + k] = clamp(mix(mix(mix(STONE[k] ?? 0, DRESSED[k] ?? 0, side), RAW[k] ?? 0, raw), DUST[k] ?? 0, film) * cloud, 0.004, 0.8);
    // In the second channel, which is a metal's in other works, this one keeps the share of its front lamp that reaches the stone (./hall-king-surface.ts).
    finish.set([mix(mix(mix(polish, SATIN, side), ROUGH, raw), 0.62, film), lit[i] ?? 0], 2 * i);
  }
  const total = mesh.index.length / 3;
  return { mesh, colour, finish, parts: {}, triangles: { stone: total }, partTriangles: { other: total }, partRanges: {}, total, evals: work.field.evals, phases: {} };
}

/** The figure as the page places it: its number, higher than any object's, the box it fills, that box's middle from the block's back, and how near the eye its fine form is drawn. */
export const KING_FIGURE = { id: 1_000_003, size: { w: 1.086, h: 2.767, d: 1.857 }, middle: 0.927, foot: 0.217, triangles: MOST.near, reach: 14, build } as const;
