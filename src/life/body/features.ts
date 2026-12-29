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
export const EYE_HALF = 13.8;

/** How far the lids stand over and under the line from corner to corner, at the pupil. */
export const opening = (f: Face): readonly [over: number, under: number] => [4.95 * f.eye * (1 - 0.15 * f.age), 4.55 * f.eye];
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
export const lipHeight = (f: Face): number => LIP_Y + MOUTH_UP * f.young;
/** The line between the lips, how much of it is mouth at `x`, and the height of the red above and below it. */
function lipLine(x: number, f: Face): readonly [y: number, share: number, upper: number, lower: number] {
  const half = 26 * f.mouthWide, u = x / half;
  const share = 1 - step(0.84, 1.03, u);
  const y = lipHeight(f) + (f.smile - 1) * 3 * u * u - 0.7 * bell((x - 4) / 5) + 0.35 * bell((x - 14) / 6);
  const thin = 1 - 0.35 * f.age, taper = Math.max(0, 1 - u * u) ** 0.6;
  // The bow dips in the middle and peaks beside it.
  const upper = 6.3 * f.lips * thin * taper * (1 - 0.17 * bell(x / 3.4) + 0.08 * bell((x - 6.5) / 4));
  const lower = 7.9 * f.lips * thin * Math.max(0, 1 - (u / 0.94) ** 2) ** 0.62;
  return [y, share, upper, lower];
}

/** The nose's height over the face along its ridge, and its half width at half that height, by y. */
const RIDGE_Y = [-61, -57, -54, -51, -48, -45, -42, -38, -34, -28, -19, -10, 0, 8, 16, 23, 30, 38];
const RIDGE = curl(RIDGE_Y, [0, 0.45, 1.6, 5.2, 10.8, 16.2, 19.5, 20.4, 19.4, 16.6, 12.7, 9, 6.2, 4, 2.15, 1.21, 0.37, 0]);
const BREADTH = curl(RIDGE_Y, [7, 7.4, 7.8, 8.2, 9.5, 10.8, 11.5, 11.7, 11.1, 10.1, 9.4, 8.8, 8.9, 10.2, 12.5, 14.6, 16, 17]);

/** The bridge starts between the eyes. Only the cartilage and the wings
 * drift sideways, by at most a millimetre or so. */
function noseAxis(x: number, y: number, f: Face): number {
  return Math.abs(x - 1.3 * (f.balance ?? 0) * bell((y + 38 - NOSE_UP * f.young) / 19));
}

function nose(signed: number, y: number, f: Face): number {
  if (y > 38 || y < -61 || Math.abs(signed) > 38) return 0;
  const x = noseAxis(signed, y, f);
  const small = 1 - 0.34 * f.young, tip = bell((y + 40) / 9);
  // A smaller nose is also shorter: its tip sits higher. Its underside rises from the tip to the wings.
  const at = y - NOSE_UP * f.young * step(2, -30, y) - 2.1 * step(2, 14, x) * step(-36, -49, y);
  const high = spline(RIDGE, at) * (1 + (f.nose - 1) * (0.6 + 0.4 * tip)) * small + f.hump * bell((y + 8) / 9) - 1.6 * f.young * bell((y + 12) / 14);
  const half = spline(BREADTH, at) * (1 + (f.noseWide - 1) * step(8, -30, y));
  // Spread the tip across more than the central column of the mesh. Its
  // two lobes merge above the small plane between the nostrils.
  const a = (x / half) ** 2, round = bell((at + 39) / 10);
  let z = high * Math.exp(-0.693 * a * (1 + 0.38 * round * (a - 1)));
  z += 0.85 * f.nose * small * spot(x / 8, (at + 40) / 6) * (1 - 0.32 * bell(x / 2.8));
  const wx = 13.5 * f.noseWide * (1 - 0.1 * f.young), soft = 1 - 0.6 * f.young;
  z += 5.8 * f.nose * small * spot((x - wx) / 5.4, (at + 42) / 6.8);
  z -= 1.63 * soft * spot((x - wx - 6.55) / 3.42, (at + 41) / 6.65);
  z -= 0.6 * soft * spot((x - wx + 2.2) / 4, (at + 33) / 3.8);
  // Round the wing inward to meet the septum. Narrow the opening towards the cheek.
  const wing = (x - 7.65 * f.noseWide) / (4.3 * f.noseWide);
  z -= 2.08 * small * spot(wing, (at + 48.6 - 1.3 * wing) / 2.65);
  z += 1.05 * small * spot(x / 2.95, (at + 50) / 3.35);
  return z * (1 - step(31, 38, x));
}

function eye(x: number, y: number, f: Face): number {
  if (y < -44 || y > 48 || x > 74) return 0;
  let z = -5.4 * spot((x - 30) / 20, (y - 1) / 16) * (1 + 0.2 * f.age - 0.25 * f.young - 0.2 * f.fine);
  z -= (2.25 - 0.9 * Math.max(f.young, f.fine)) * spot((x - 16.5) / 8, (y - 1) / 11);
  z -= 1.1 * spot((x - 48) / 9, (y - 1) / 10);
  z += 4 * spot((x - EYE_X) / 14.5, (y - 0.4) / 9.6);
  const [upper, lower, open] = lids(x, f), u = (x - EYE_X) / EYE_HALF, edge = 1 - step(0.86, 1.18, Math.abs(u));
  if (edge > 0) {
    // Centre the fixed relief between a level gaze and a downward glance (../draw/expression.ts).
    // Round the skin over the globe here. A fixed ledge at the fully open
    // position catches a second line of light when the lashes travel down.
    const rest = upper - 0.26 * (upper - lower);
    z += edge * 0.52 * bell((y - rest - 1.5) / 3);
    z -= edge * (0.4 + 0.35 * f.age) * bell((y - upper - 4.1) / 2.7);
    z += edge * (1.1 + 1.1 * f.age) * bell((y - upper - 9) / 4.5);
    z += edge * 0.42 * bell((y - lower + 1.25) / 2.25);
    z -= edge * (0.35 + 1.2 * f.age) * bell((y - lower + 6.6) / 3.2);
    z += edge * (0.4 + 1.45 * f.age) * bell((y - lower + 11.5) / 5.2);
    if (open === 1 && y < upper && y > lower) z -= 0.32 * step(0, 2.1, Math.min(upper - y, y - lower));
  }
  return z;
}

function mouth(x: number, y: number, f: Face): number {
  if (y > -38 || y < -128) return 0;
  const [line, share, up, low] = lipLine(x, f), d = y - line;
  // The dental arch supports the whole area from the philtrum to the
  // corners. Both lip rolls meet at the same depth on the contact line.
  const arch = 5.7 - 0.55 * f.age, shift = MOUTH_UP * f.young;
  let z = arch * spot(x / (30 * f.mouthWide), (y + 68 - shift) / 19) * step(-38, -55, y);
  const t = Math.abs(d) / Math.max(0.7, d >= 0 ? up : low);
  const roll = (0.61 + 0.84 * f.lips) * bell((t - 0.51) / 0.79);
  // The lower lip rolls out from the seam before turning under again. The dental
  // arch already falls away here, so support the part that catches light from above.
  const lower = d < 0 ? 0.09 * low * (1 - 0.24 * f.young) * step(0, 0.45, t) * bell((t - 0.55) / 0.96) : 0;
  z += share * ((roll + lower) * step(0, 3, up + low) - 0.58 * bell(d / 2.5));
  z -= 0.8 * spot((x - 27 * f.mouthWide) / 5.2, (d - f.smile * 0.6) / 5.2);
  // The edges of the philtrum diverge from the septum to the two peaks of the lip.
  const v = y + 57 - shift;
  z += 0.76 * spot((x - 4.4 + 0.19 * v) / 2.28, v / 6.8) - 0.8 * spot(x / 3.4, v / 6.2);
  z -= (0.86 - 0.36 * f.young) * spot(x / 21, (y + 87.5 - shift) / 7.9);
  z += 4.1 * spot(x / 21, (y + 102) / 11.3);
  return z;
}

/** Relief over the bare head in millimetres. The wearer's left is positive. */
export function relief(signed: number, y: number, f: Face): number {
  const young = f.young, x = Math.abs(signed), side = (f.balance ?? 0) * signed / 42;
  // Brow ridge, the dent of the temple and the forehead's two faint swellings.
  let z = (0.45 + 1.4 * f.brow) * spot((x - 24) / 21, (y - 18 - side) / 12) + (0.4 + 0.45 * f.brow) * spot(x / 16, (y - 21) / 13);
  z += (0.8 + young) * spot((x - 27) / 24, (y - 52) / 20) - 2 * spot((x - 62) / 13, (y - 26) / 24);
  // The root of the nose fills the dip between the brows.
  z += (0.85 + 0.95 * f.fine) * spot(x / 16, (y - 8) / 15);
  z += eye(x, y, f) + nose(signed, y, f) + mouth(x, y, f);
  // Cheekbone, the flesh in front of it, the hollow below and the side of the chin.
  z += (4.35 * f.cheek + 1.15 * young) * spot((x - 44) / 21, (y + 22 - side) / 17);
  z += (4.4 + 3.35 * young + 0.65 * side) * spot((x - 32) / 21, (y + 41 - 1.5 * side) / 24);
  z -= (0.5 * f.cheek + 1.15 * f.age - 1.8 * young) * spot((x - 51) / 16, (y + 62) / 19);
  z += (1.35 + 2.7 * f.age) * spot((x - 42) / 17, (y + 85) / 16);
  // From the wing of the nose down past the mouth.
  const t = (y + 36) / -44, run = step(-0.1, 0.25, t) * (1 - step(0.7, 1.3, t));
  if (run > 0) {
    const line = 20 + 13 * t - 2 * t * t + side, soft = 6.2 - 2.5 * f.age;
    z -= run * (0.55 - 0.28 * young + 1.36 * f.age + 0.25 * f.smile) * bell((x - line) / soft);
    z += run * (0.51 - 0.17 * young + 1.08 * f.age + 0.23 * f.smile) * bell((x - line - 7) / 8);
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
    // Most of the upper lashes travel with the lid. The lower lashes thin at the tear duct.
    const roots = (0.62 + 0.11 * f.fine) * bell((y - upper - 0.1) / (0.92 + 0.18 * u + 0.2 * f.fine));
    const bottom = (0.1 + 0.06 * f.fine) * step(-1, 0.4, u) * bell((y - lower + 0.35) / 1.02);
    into.hair = lash * Math.max(roots, bottom);
    into.hair = Math.max(into.hair, brow(x0, y, f, grain));
    into.blood = Math.max(0.34 * spot((x - EYE_X) / 19, (y + 2) / 9), 0.68 * spot((x - 17.6) / 3.75, (y + 0.5) / 3.2));
  }
  into.blood = Math.max(into.blood, 0.46 * spot((x - 39) / 20, (y + 30) / 17), 0.45 * spot(x / 14, (y + 40) / 10), 0.26 * spot(x / 18, (y + 104) / 10), 0.12);
  // Skin is oily where the glands are: the forehead, the ridge of the nose, over the cheekbones, the chin.
  into.shine = Math.max(0.3, 0.68 * spot(x / 34, (y - 48) / 22), 0.8 * spot(x / 8, (y + 26) / 26), 0.62 * spot((x - 44) / 13, (y + 16) / 9), 0.55 * spot(x / 13, (y + 100) / 9));
  if (y < -48 && y > -96) {
    const [line, share, up, low] = lipLine(x, f), d = y - line;
    const inside = d >= 0 ? 1 - step(0.6, 1.23, d / Math.max(0.5, up)) : 1 - step(0.57, 1.31, -d / Math.max(0.5, low));
    into.blood = Math.max(into.blood, share * inside * (0.74 - 0.19 * f.young));
    into.shine = Math.max(into.shine, 0.81 * share * inside);
    into.shade = 1 - 0.55 * share * bell(d / 1.24);
  }
  // The eyes lie in their sockets, out of what comes from above.
  into.shade *= 1 - 0.22 * (1 - 0.5 * f.young) * spot((x - 28) / 18, (y - 3) / 11);
  // The underside rolls up to meet the wing. Give the opening a little more contrast than the fold round it.
  const nx = noseAxis(x0, y, f), dy = y + 47.5 - NOSE_UP * f.young;
  const offset = (nx - 7.65 * f.noseWide) / f.noseWide;
  const nostril = spot(offset / 4.25, (dy - 0.34 * offset) / 2.2);
  // The reflected light falls off quickly inside the nostril. It reaches the whole wing.
  const cavity = step(0.025, 0.8, nostril);
  into.blood = Math.max(into.blood, 0.51 * spot((nx - 12.9 * f.noseWide) / 6.2, (dy - 4.8) / 6.4));
  into.shade = Math.min(into.shade, 1 - (0.945 - 0.18 * f.young) * cavity, 1 - 0.26 * f.age * bell(y / 20) * bell((x - 30) / 18));
  if (f.age > 0) into.shade *= creases(x0, y, z, f, grain);
  if (f.beard > 0 && y < 40) {
    // Whiskers: upper lip, chin, along the jaw and up before the ear to the hair, and a little of the throat. Not the lips.
    const lipFree = 1 - step(0.2, 0.7, into.blood), top = -66 + 20 * step(34, 62, x) + 72 * step(0.6, 0.9, f.beard) * step(57, 71, x);
    const area = Math.max(1.1 * spot(x / 17, (y + 57) / 6) * step(-49, -54, y), step(top + 14, top - 14, y) * (1 - step(118, 150, -y)) * step(-20, 4, z));
    // A texel on the jaw covers several whiskers. Keep the same average
    // coverage but let the clumps break up only at the sparse edges.
    // The shader resolves individual strands at closer range.
    const coverage = f.beard * area * lipFree;
    into.hair = Math.max(into.hair, coverage * (0.72 + (0.22 - 0.14 * coverage) * grain));
  }
  return into;
}

/** Fine lines in the shade sheet, in millimetres. They fade at both ends and do not change the skull. */
function creases(signed: number, y: number, z: number, f: Face, grain: number): number {
  const x = Math.abs(signed);
  if (z <= 8 || y < -45 || y > 74) return 1;
  const shift = 0.7 * grain + (f.balance ?? 0) * signed / 36;
  let dent = 0;
  if (y > 26) {
    // Two uneven creases follow the arch of the brow.
    const u = y - shift - 1.7 * Math.cos((x - 25) / 11);
    dent = bell((u - 40) / 1.45) * bell((x - 14) / 24) + 0.67 * bell((u - 49 + x * 0.08) / 1.6) * bell((x - 21) / 19);
  } else if (x > 45) {
    // A fan of fine folds beside each eye. Leave the opening itself alone.
    const a = x - 45, b = y - shift;
    dent = (bell((b + 0.2 * a) / 1.25) + 0.65 * bell((b + 0.5 * a + 2) / 1.45) + 0.45 * bell((b - 0.21 * a) / 1.4))
      * step(0, 8, a) * (1 - step(9, 21, a));
  } else if (y < -6) {
    const h = (x - 31) / 15;
    dent = bell((y - shift + 15 - 5 * h * h) / 1.8) * bell(h) * step(-6, -10, y);
  }
  return 1 - 0.22 * f.age * step(8, 39, z) * dent;
}

/** Brow hair: from over the inner corner, rising to its peak and tapering away. */
function brow(signed: number, y: number, f: Face, grain: number): number {
  const t = (Math.abs(signed) - 12.5) / 40;
  if (t < -0.1 || t > 1.1 || y <= 10) return 0;
  // The hair sits on the same uneven ridge as the skin in relief(). A fuller brow arches less.
  const side = (f.balance ?? 0) * signed / 42, rise = 4.8 - 2.6 * f.browHair;
  const arch = f.browAt - 1.5 + side - rise * (1 - step(0, 0.62, t)) - 4.4 * step(0.62, 1.05, t);
  const thick = (4.6 - 2.9 * step(0.42, 1, t)) * f.browHair ** 0.6 * (0.5 + 0.5 * step(0, 0.3, t));
  const d = (y - arch) / thick;
  const inside = Math.exp(-0.5 * d * d * (1 + d * d)) * step(-0.06, 0.24, t) * (1 - step(0.84, 1.08, t));
  // Several hairs share a texel in the middle. Break the outline up more than the centre.
  return step(10, 13, y) * inside * Math.min(1, 0.61 + 0.24 * f.browHair + (0.38 - 0.2 * inside) * grain);
}
