/**
 * The features of a face as relief over the bare head (./face.ts), and the colours that go with them: brows, lashes, lips, whiskers and the eyes' openings.
 * Millimetres, with the pupils at y 0 and x ±31.5. The profile of nose, lips and chin is laid down point by point; the rest are soft swellings and hollows.
 */
import { curl, spline } from './spline.js';
import type { Face } from './face.js';

const bell = (t: number): number => Math.exp(-t * t);
const spot = (a: number, b: number): number => Math.exp(-a * a - b * b);
export const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The pupils, and half the length of the eye. */
export const EYE_X = 31.5;
export const EYE_HALF = 14.6;

/** How far the lids stand over and under the line from corner to corner, at the pupil. */
export const opening = (f: Face): readonly [over: number, under: number] => [5.1 * f.eye * (1 - 0.18 * f.age), 5 * f.eye];
/** The lids' edges beside the nose (−1) to the temple (1). The shader has the same two curves, for a lid that comes down (../draw/surface-shader.ts). */
function lids(x: number, f: Face): readonly [upper: number, lower: number, open: number] {
  const u = (x - EYE_X) / EYE_HALF;
  const k = Math.max(0, 1 - u * u);
  const axis = 0.3 + 1.2 * u, [over, under] = opening(f);
  const upper = axis + over * (1 - 0.137 * u) * k ** 0.6;
  const lower = axis - under * (1 + 0.14 * u) * k ** 0.72;
  return [upper, lower, Math.abs(u) < 1 ? 1 : 0];
}

const LIP_Y = -70;
/** A child's nose is shorter and its mouth nearer to it, millimetres. */
const NOSE_UP = 6, MOUTH_UP = 4.5;
/** The line between the lips, how much of it is mouth at `x`, and the height of the red above and below it. */
function lipLine(x: number, f: Face): readonly [y: number, share: number, upper: number, lower: number] {
  const half = 26 * f.mouthWide, u = x / half;
  const share = 1 - step(0.84, 1.03, u);
  const y = LIP_Y + MOUTH_UP * f.young + (f.smile - 1) * 3 * u * u - 0.7 * bell((x - 4) / 5) + 0.35 * bell((x - 14) / 6);
  const thin = 1 - 0.35 * f.age, taper = Math.max(0, 1 - u * u) ** 0.6;
  // The bow dips in the middle and peaks beside it.
  const upper = 6.3 * f.lips * thin * taper * (1 - 0.17 * bell(x / 3.4) + 0.08 * bell((x - 6.5) / 4));
  const lower = 7.9 * f.lips * thin * Math.max(0, 1 - (u / 0.94) ** 2) ** 0.62;
  return [y, share, upper, lower];
}

/** The nose's height over the face along its ridge, and its half width at half that height, by y. */
const RIDGE_Y = [-54, -51, -48.5, -46, -43, -39, -35, -30, -20, -10, 0, 8, 16, 26];
const RIDGE = curl(RIDGE_Y, [0, 5.5, 12, 17.5, 21.6, 23.6, 22.4, 19.6, 14.8, 10.6, 7.4, 5.4, 3.4, 0]);
const BREADTH = curl(RIDGE_Y, [9, 9.4, 10, 10.4, 10.8, 11, 10.4, 9.3, 8, 7.2, 7.5, 9.4, 12.5, 15]);

function nose(x: number, y: number, f: Face): number {
  if (y > 26 || y < -58 || x > 34) return 0;
  const small = 1 - 0.34 * f.young, tip = bell((y + 40) / 9);
  // A smaller nose is also shorter: its tip sits higher. Its underside rises from the tip to the wings.
  const at = y - NOSE_UP * f.young * step(2, -30, y) - 2.6 * step(2, 13, x) * step(-38, -47, y);
  const high = spline(RIDGE, at) * (1 + (f.nose - 1) * (0.6 + 0.4 * tip)) * small + f.hump * bell((y + 8) / 9) - 1.6 * f.young * bell((y + 12) / 14);
  const half = spline(BREADTH, at) * (1 + (f.noseWide - 1) * step(8, -30, y));
  // Its back is round over some five millimetres.
  const steep = 1.72 + 0.35 * tip * (1 - f.young);
  let z = high * Math.exp(-0.693 * (((x / half) ** 2 + 0.16) ** (steep / 2) - 0.16 ** (steep / 2)));
  const wx = 13.2 * f.noseWide * (1 - 0.1 * f.young);
  // The ball of the tip, the wings and the crease behind them.
  z += 1.1 * spot(x / 6.5, (at + 39.5) / 5.5) * f.nose;
  const soft = 1 - 0.6 * f.young;
  z += 5.6 * f.nose * small * spot((x - wx) / 4.9, (at + 41) / 6);
  z -= 2.1 * soft * spot((x - wx - 6.2) / 2.5, (at + 40.5) / 6.4);
  z -= 0.9 * soft * spot((x - wx + 2.2) / 3.4, (at + 33) / 3);
  z -= 2.4 * spot((x - 7.4 * f.noseWide) / 3.2, (at + 48.4) / 2);
  return z;
}

function eye(x: number, y: number, f: Face): number {
  if (y < -44 || y > 48 || x > 74) return 0;
  let z = -7.2 * spot((x - 30) / 19, (y - 1) / 14.5) * (1 + 0.2 * f.age - 0.25 * f.young - 0.2 * f.fine);
  z -= (3.6 - 1.4 * Math.max(f.young, f.fine)) * spot((x - 16.5) / 7, (y - 1) / 9.5);
  z -= 1.6 * spot((x - 48) / 8, (y - 1) / 9);
  z += 4 * spot((x - EYE_X) / 14.5, (y - 0.4) / 9.6);
  const [upper, lower, open] = lids(x, f), u = (x - EYE_X) / EYE_HALF, edge = 1 - step(0.86, 1.18, Math.abs(u));
  if (edge > 0) {
    // Upper lid: its rolled edge over the globe, the crease and the soft fold under the brow.
    z += edge * 1.45 * bell((y - upper - 1.2) / 1.6);
    z -= edge * (1.35 + 0.5 * f.age) * bell((y - upper - 4.8) / 1.7);
    z += edge * (1.5 + 1.2 * f.age) * bell((y - upper - 9) / 3.8);
    z += edge * 0.95 * bell((y - lower + 1.1) / 1.4);
    z -= edge * (0.5 + 1.5 * f.age) * bell((y - lower + 6.6) / 2.6);
    z += edge * (0.5 + 1.8 * f.age) * bell((y - lower + 11.5) / 4.6);
    if (open === 1 && y < upper && y > lower) z -= 1.25 * Math.min(1, Math.min(upper - y, y - lower) / 1.1);
  }
  return z;
}

function mouth(x: number, y: number, f: Face): number {
  if (y > -38 || y < -128) return 0;
  const [line, share, up, low] = lipLine(x, f), d = y - line;
  // The teeth push the lips forward, most in the middle.
  let z = 3.4 * spot(x / 27, (y + 69) / 16) * step(-38, -54, y);
  if (d >= 0) {
    const t = up > 0.5 ? d / up : 2;
    z += share * ((0.9 + 1.2 * f.lips) * bell((t - 0.5) / 0.65) + 0.4 * bell((t - 1.02) / 0.3));
  } else {
    const t = low > 0.5 ? -d / low : 2;
    z += share * (1.2 + 1.3 * f.lips) * bell((t - 0.52) / 0.6);
  }
  z -= share * 1.4 * bell(d / 1.9);
  // The corners tuck in.
  z -= 1.3 * spot((x - 29 * f.mouthWide) / 4.4, (d - f.smile * 0.6) / 4.6);
  z += 0.7 * spot((x - 4.6) / 2.2, (y + 57) / 6) - 0.7 * spot(x / 2.6, (y + 56.5) / 6.5);
  z -= (2.6 - 1.2 * f.young) * spot(x / 21, (y + 86.5) / 5);
  z += 4.6 * spot(x / 19, (y + 102) / 10.5);
  return z;
}

/** Relief over the bare head, millimetres ahead. `x` is the distance from the middle. */
export function relief(x: number, y: number, f: Face): number {
  const young = f.young;
  // Brow ridge, the dent of the temple and the forehead's two faint swellings.
  let z = (0.6 + 2.2 * f.brow) * spot((x - 22) / 17, (y - 17) / 8) + 0.9 * f.brow * spot(x / 12, (y - 17) / 9) + 1.5 * spot(x / 12, (y - 21) / 9);
  z += (0.8 + young) * spot((x - 27) / 24, (y - 52) / 20) - 2 * spot((x - 62) / 13, (y - 26) / 24);
  // The root of the nose fills the dip between the brows.
  z += (1.4 + 1.8 * f.fine) * spot(x / 15, (y - 9) / 9);
  z += eye(x, y, f) + nose(x, y, f) + mouth(x, y, f);
  // Cheekbone, the flesh in front of it, the hollow below and the side of the chin.
  z += (4.6 * f.cheek + 1.5 * young) * spot((x - 47) / 19, (y + 23) / 15);
  z += (3.4 + 4.5 * young) * spot((x - 32) / 17, (y + 40) / 18);
  z -= (2.2 * f.cheek - 3.2 * young) * spot((x - 50) / 14, (y + 60) / 17);
  z += (1.2 + 3 * f.age) * spot((x - 42) / 14, (y + 88) / 13);
  // From the wing of the nose down past the mouth.
  const t = (y + 36) / -44, run = step(-0.1, 0.25, t) * (1 - step(0.7, 1.3, t));
  if (run > 0) {
    const line = 20 + 13 * t - 2 * t * t, soft = 5 - 2.6 * f.age;
    z -= run * (0.3 + 2.2 * f.age + 0.3 * f.smile) * bell((x - line) / soft);
    z += run * (0.35 + 1.8 * f.age + 0.3 * f.smile) * bell((x - line - 7) / 7);
  }
  return z;
}

/** How much of each colour a place on the face shows: hair, blood, the eye's opening and shine, 0 to 1. */
export interface Tints {
  hair: number;
  blood: number;
  /** How far a place is inside the lids' edges: one half on them, 1 where it is `SOFT` or more within the opening. So an edge stays smooth between the sheet's texels. */
  eye: number;
  shine: number;
  shade: number;
}

const SOFT = 1.2;

export function tint(x0: number, y: number, z: number, f: Face, grain: number, into: Tints): Tints {
  const x = Math.abs(x0);
  into.hair = into.blood = into.eye = 0;
  into.shine = 0.4;
  into.shade = 1;
  if (z < -22) return into;
  if (x < 66 && y < 44 && y > -20) {
    const [upper, lower] = lids(x, f), u = (x - EYE_X) / EYE_HALF, inside = Math.min(upper - y, y - lower) - Math.max(0, Math.abs(x - EYE_X) - EYE_HALF);
    into.eye = Math.min(1, Math.max(0, 0.5 + (0.5 * inside) / SOFT));
    // The upper lid and its lashes shade the ball.
    if (inside > 0) into.shade = 0.55 + 0.45 * Math.min(1, (upper - y) / 4.4);
    const lash = 1 - step(0.96, 1.12, Math.abs(u));
    into.hair = lash * Math.max(bell((y - upper - 0.1) / (1.35 + 0.35 * u + 0.5 * f.fine)), (0.45 + 0.2 * f.fine) * bell((y - lower + 0.3) / 0.9));
    into.hair = Math.max(into.hair, brow(x, y, f, grain));
    into.blood = Math.max(0.34 * spot((x - EYE_X) / 19, (y + 2) / 9), 0.5 * spot((x - 16.5) / 4, (y - 0.5) / 4));
  }
  into.blood = Math.max(into.blood, 0.32 * spot((x - 42) / 20, (y + 31) / 17), 0.45 * spot(x / 14, (y + 40) / 10), 0.26 * spot(x / 18, (y + 104) / 10), 0.12);
  // Skin is oily where the glands are: the forehead, the ridge of the nose, over the cheekbones, the chin.
  into.shine = Math.max(0.3, 0.68 * spot(x / 34, (y - 48) / 22), 0.8 * spot(x / 8, (y + 26) / 26), 0.62 * spot((x - 44) / 13, (y + 16) / 9), 0.55 * spot(x / 13, (y + 100) / 9));
  if (y < -48 && y > -96) {
    const [line, share, up, low] = lipLine(x, f), d = y - line;
    const inside = d >= 0 ? 1 - step(0.84, 1.14, d / Math.max(0.5, up)) : 1 - step(0.84, 1.12, -d / Math.max(0.5, low));
    into.blood = Math.max(into.blood, share * inside * (0.86 - 0.3 * f.young));
    into.shine = Math.max(into.shine, 0.95 * share * inside);
    into.shade = 1 - 0.66 * share * bell(d / 1.25);
  }
  // The eyes lie in their sockets, out of what comes from above.
  into.shade *= 1 - 0.3 * (1 - 0.5 * f.young) * spot((x - 28) / 17, (y - 3) / 10);
  into.shade = Math.min(into.shade, 1 - (0.72 - 0.25 * f.young) * spot((x - 7.4 * f.noseWide) / 3.5, (y + 48 - NOSE_UP * f.young) / 2.2), 1 - 0.3 * f.age * bell(y / 20) * bell((x - 30) / 18));
  if (f.beard > 0 && y < 40) {
    // Whiskers: upper lip, chin, along the jaw and up before the ear to the hair, and a little of the throat. Not the lips.
    const lipFree = 1 - step(0.2, 0.7, into.blood), top = -66 + 20 * step(34, 62, x) + 72 * step(0.6, 0.9, f.beard) * step(57, 71, x);
    const area = Math.max(1.1 * spot(x / 17, (y + 57) / 6) * step(-49, -54, y), step(top + 14, top - 14, y) * (1 - step(118, 150, -y)) * step(-20, 4, z));
    into.hair = Math.max(into.hair, f.beard * area * lipFree * (0.72 + 0.28 * grain));
  }
  return into;
}

/** Brow hair: from over the inner corner, rising to its peak and tapering away. */
function brow(x: number, y: number, f: Face, grain: number): number {
  const t = (x - 12.5) / 40;
  if (t < -0.1 || t > 1.1) return 0;
  // A fuller brow lies flatter. Keep the crest over the outer eye and let the sparse hairs nearest the nose stand a little higher.
  const rise = 3.8 - 2.6 * f.browHair;
  const arch = f.browAt + 3.4 - rise * (1 - step(0, 0.62, t)) - 3.8 * step(0.62, 1.05, t);
  const thick = (5 - 3 * step(0.42, 1, t)) * f.browHair ** 0.6 * (0.5 + 0.5 * step(0, 0.3, t));
  const d = (y - arch) / thick;
  const inside = Math.exp(-0.5 * d * d * (1 + d * d)) * step(-0.06, 0.24, t) * (1 - step(0.84, 1.08, t));
  return inside * Math.min(1, 0.55 + 0.25 * f.browHair + 0.5 * grain);
}
