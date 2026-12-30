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
export const EYE_HALF = 14.3;

/** How far the lids stand over and under the line from corner to corner, at the pupil. */
export const opening = (f: Face): readonly [over: number, under: number] => [5.36 * f.eye * (1 - 0.17 * f.age), 4.87 * f.eye];
/** The lids' edges beside the nose (−1) to the temple (1). The shader has the same two curves, for a lid that comes down (../draw/surface-shader.ts). */
function lids(x: number, side: number, f: Face): readonly [upper: number, lower: number, open: number] {
  const u = (x - EYE_X) / EYE_HALF;
  const k = Math.max(0, 1 - u * u);
  // The fold peaks towards the nose. The deepest part of the lower
  // rim is on the other side of the pupil, towards the temple.
  // Turn the corners without shifting the centre of the aperture.
  // The raised side of the brow also draws its corner up very slightly.
  const turn = (0.5 * f.cornerRise - 1.2 + 0.21 * side) * u * Math.abs(u) * (2 - Math.abs(u));
  const axis = 0.3 + 1.2 * u - 0.63 * u * u + turn, [over, under] = opening(f);
  const upper = axis + over * (1 - 0.328 * u) * k ** 0.79;
  const lower = axis - under * (1 + 0.365 * u) * k ** 0.88;
  return [upper, lower, Math.abs(u) < 1 ? 1 : 0];
}

const LIP_Y = -70;
/** A child's nose is shorter and its mouth nearer to it, millimetres. */
const MOUTH_UP = 4.5;
// The nose tip stood too low relative to the eyes. Leave more of the
// philtrum visible, with a little less lift on a long or older nose.
export const noseLift = (f: Face): number => (3.81 + 1.42 * f.fine - 0.97 * f.age + 1.62 * (1 - f.nose)) * (1 - f.young) + 7 * f.young;
export const lipHeight = (f: Face): number => LIP_Y + MOUTH_UP * f.young;
/** The line between the lips, how much of it is mouth at `x`, and the height of the red above and below it. */
function lipLine(signed: number, f: Face): readonly [y: number, share: number, upper: number, lower: number] {
  const x = Math.abs(signed), u = x / (26 * f.mouthWide), bias = (f.balance ?? 0) * signed / (26 * f.mouthWide);
  const share = 1 - step(0.842, 1.068, u);
  // The jaw opens on the same curve in the shader. Only near the cheek, where the lips stay together, does one corner lead the other.
  const rise = (f.smile - 1) * 3 * (x / 26) ** 2 + bias * step(0.44, 0.94, u);
  const y = lipHeight(f) + rise - 0.7 * bell((x - 4) / 5) + 0.35 * bell((x - 14) / 6);
  const taper = Math.max(0, 1 - u * u);
  // The bow peaks either side of the philtrum. The lower lip keeps more of its fullness with age.
  const bow = 1 - 0.22 * bell(x / 3.5) + 0.13 * bell((x - 6.4) / 4.6);
  const upper = 7 * f.lips * (1 - 0.23 * f.age) * taper ** 0.68 * bow * (1 - 0.1 * bias);
  const lower = 8.85 * f.lips * (1 - 0.14 * f.age) * taper ** 0.952 * (1 + 0.12 * bias);
  return [y, share, upper, lower];
}

/** The nose's height over the face along its ridge, and its half width at half that height, by y. */
const RIDGE_Y = [-61, -57, -54, -51, -48, -45, -42, -38, -34, -28, -19, -10, 0, 8, 16, 23, 30, 38];
const RIDGE = curl(RIDGE_Y, [0, 0.45, 1.6, 5.2, 10.8, 16.2, 19.5, 20.4, 19.4, 16.6, 12.7, 9, 6.2, 4, 2.15, 1.21, 0.37, 0]);
const BREADTH = curl(RIDGE_Y, [7, 7.4, 7.8, 8.2, 9.5, 10.8, 11.5, 11.7, 11.1, 10.1, 9.4, 8.8, 8.9, 10.2, 12.5, 14.6, 16, 17]);

/** The bridge starts between the eyes. Only the cartilage and the wings
 * drift sideways, by at most a millimetre or so. */
function noseAxis(x: number, y: number, f: Face): number {
  return Math.abs(x - 1.3 * (f.balance ?? 0) * bell((y + 38 - noseLift(f)) / 19));
}

function nose(signed: number, y: number, f: Face): number {
  if (y > 38 || y < -61 || Math.abs(signed) > 38) return 0;
  const x = noseAxis(signed, y, f);
  const small = 1 - 0.34 * f.young, lift = noseLift(f), tip = bell((y + 40 - lift) / 9);
  // A smaller nose is also shorter: its tip sits higher. Its underside rises from the tip to the wings.
  const at = y - lift * step(3, -25, y) - 2.1 * step(2, 14, x) * step(-36, -49, y - lift);
  // A higher bridge holds up the tip. Keep this additional height
  // below the bridge of the glasses, tapering back into the septum.
  const extra = (3.25 + 1.78 * f.fine - 0.65 * f.age) * step(-9, -29, at) * step(-54, -43, at);
  const high = (spline(RIDGE, at) + extra * (1 - 0.65 * f.young)) * (1 + (f.nose - 1) * (0.6 + 0.4 * tip)) * small + f.hump * bell((y + 8) / 9) - 1.6 * f.young * bell((y + 12) / 14);
  const half = (spline(BREADTH, at) + 0.68 * step(-10, -28, at) * step(-48, -32, at)) * (1 + (f.noseWide - 1) * step(8, -30, y));
  // Spread the tip across more than the central column of the mesh. Its
  // two lobes merge above the small plane between the nostrils.
  const a = (x / half) ** 2, round = bell((at + 39) / 8.4);
  let z = high * Math.exp(-0.693 * a * (1 + 0.435 * round * (a - 1)));
  z += 1.8 * f.nose * small * spot(x / 8.45, (at + 41.3) / 7.2) * (1 - 0.23 * bell(x / 2.8));
  const wx = 13.5 * f.noseWide * (1 - 0.1 * f.young), soft = 1 - 0.6 * f.young;
  // Project the round wing past the side wall. A curved sulcus runs
  // from the side of the tip round the wing and beneath it to the lip.
  const rim = (at + 43.2) / 7.4;
  const flank = (x - wx - 0.8 + 1.75 * rim * rim) / (5.38 * f.noseWide + 1.21);
  z += (6.54 + 1.07 * f.age) * small * Math.sqrt(f.nose) * (1 - 0.38 * f.young) * spot(flank, rim);
  z -= 1.01 * soft * spot((x - wx - 6.94 + 2.7 * rim * rim) / 2.9, rim / 1.08);
  // Keep a plane between the side of the bridge and the cheek. The
  // wing comes forward from there. A deep furrow made a black parenthesis
  // on either side of a narrow nose in frontal light.
  const flankWidth = 7.1 + 2.4 * (1 - f.noseWide);
  z += (1.2 + 1.32 * f.fine) * soft * spot((x - wx - 5.2) / flankWidth, (at + 35.6) / 11.4);
  z -= 0.99 * soft * spot((x - wx + 1.6) / 4.25, (at + 34.5) / 4.9);
  z -= 0.87 * small * spot((x - wx - 0.3) / 4.76, (at + 50.8) / 2.75);
  // Round the wing inward to meet the septum. Narrow the opening towards the cheek.
  const wing = (x - 7.65 * f.noseWide) / (4.3 * f.noseWide);
  z -= 2.74 * small * spot(wing, (at + 48.7 - 0.92 * wing + 0.68 * wing * wing) / 2.3);
  z += 1.82 * small * spot(x / 3.52, (at + 48.4) / 4.43);
  return z * (1 - step(31, 38, x));
}

/** The hollow runs down and out from the tear duct. The shallower fold under the lashes runs across it. */
const trough = (x: number, y: number, side: number): number => y + 12.2 + 0.64 * (x - 24) - 0.006 * (x - 24) ** 2 + 0.8 * side;
const fold = (x: number, y: number, side: number): number => y + 8.4 - 0.016 * (x - 34) ** 2 + 0.32 * side;

/** As the lid grows heavier it falls in a broad arc over the eye. The tissue below it settles against the rim of the socket. */
function orbit(x: number, y: number, side: number, f: Face): number {
  const u = (x - EYE_X) / EYE_HALF, t = x - 34;
  const hood = y - 4.38 - f.lidFold + 2.55 * u * u - 0.43 * side;
  const span = (x - 32) / 16;
  let z = bell(span * span) * ((1.74 + 1.18 * f.age) * bell((hood - 5.3 + 0.45 * u) / 5.6) - 1.14 * bell(hood / 2.94));
  z += 0.78 * spot((x - 45) / 9, (y - 11 - side) / 7.5) - 0.46 * spot((x - 19) / 7, (y - 7) / 7);
  // The hollow is deepest on the nose side, the lower lid fullest toward the temple.
  const below = step(-2, -6, y - 0.008 * t * t);
  if (below > 0) {
    const line = fold(x, y, side);
    let pad = (0.62 + 1.03 * f.age + 0.21 * side) * spot((x - 32) / 13, (line + 1.7 - 0.06 * t) / 4.5);
    pad -= 1.02 * spot((x - 24) / 10.5, trough(x, y, side) / 4.6);
    pad -= 0.75 * spot((x - 42) / 8.5, (y + 14.1 - 0.027 * (x - 36) ** 2 + 0.4 * side) / 3.6);
    pad -= 0.42 * spot((x - 35) / 12, (line - 0.36) / 2.2);
    z += below * pad;
  }
  return z * step(8, 15, x) * step(64, 54, x);
}

function eye(x: number, y: number, side: number, f: Face): number {
  if (y < -44 || y > 48 || x > 74) return 0;
  let z = -6.28 * spot((x - 30) / 20, (y - 1) / 16) * (1 + 0.2 * f.age - 0.25 * f.young - 0.2 * f.fine);
  z -= (2.25 - 0.9 * Math.max(f.young, f.fine)) * spot((x - 16.5) / 8, (y - 1) / 11);
  z -= 1.1 * spot((x - 48) / 9, (y - 1) / 10);
  z += 4.82 * spot((x - EYE_X) / 14.2, (y - 0.2) / 9.8);
  // The eye turns back into the socket on both sides. Without the hollow
  // beside the nose even the inner corner stood ahead of the pupil.
  const tear = (x - 20.63 - 0.036 * y) / 7.96;
  z -= (5.63 - 0.65 * f.young + 0.22 * side) * spot(tear, (y + 0.8) / 11.85);
  z += 0.97 * spot((x - 34.7) / 6.87, (y - 0.15) / 6.71);
  // The lower lid has a distinct convex rim even in a young eye.
  const hollow = y + 8.9 - 0.021 * (x - 33) ** 2 + 0.37 * side;
  z += (1 - 0.29 * f.young) * (0.53 * spot((x - 33.1) / 11.2, (hollow - 2.75) / 2.69)
    - 0.49 * spot((x - 28.1) / 12, (hollow + 0.28) / 2.52));
  const [upper, lower, open] = lids(x, side, f), u = (x - EYE_X) / EYE_HALF, edge = 1 - step(0.73, 1.24, Math.abs(u));
  const loose = f.age > 0 ? step(0, 0.75, f.age) : 0;
  if (loose > 0 && x > 8 && x < 64) z += loose * orbit(x, y, side, f);
  if (edge > 0) {
    // Centre the fixed relief between a level gaze and a downward glance (../draw/expression.ts).
    // Round the skin over the globe here. A fixed ledge at the fully open
    // position catches a second line of light when the lashes travel down.
    const arc = 4.19 - 3.61 * u * u - 0.25 * u + 0.37 * side;
    const rest = arc - 0.94, rim = loose > 0 ? edge * (1 - 0.66 * loose * step(0.72, 1.07, Math.abs(u))) : edge;
    z += rim * 0.61 * bell((y - rest - 1.5) / 3.3);
    const close = edge * (1 - loose);
    if (close > 0) {
      z -= close * (0.52 + 0.34 * f.age) * bell((y - arc - f.lidFold) / 2.54);
      z += close * (1.31 + 1.1 * f.age) * bell((y - arc - f.lidFold - 4.41) / 4.52);
    }
    z += rim * 0.38 * bell((y + 5.48 - 3.7 * u * u + 0.27 * u) / 2.26);
    if (close > 0) {
      z -= close * (0.35 + 1.2 * f.age) * bell((y - lower + 6.6) / 3.2);
      z += close * (0.4 + 1.45 * f.age) * bell((y - lower + 11.5) / 5.2);
    }
    if (open === 1 && y < upper && y > lower) z -= 0.19 * step(0, 2.46, Math.min(upper - y, y - lower));
  }
  return z;
}

function mouth(signed: number, y: number, f: Face): number {
  if (y > -38 || y < -128) return 0;
  const x = Math.abs(signed), shift = MOUTH_UP * f.young;
  // The dental arch supports the whole area from the philtrum to the corners.
  const arch = 5.95 - 0.55 * f.age - 1.37 * f.young;
  let z = arch * spot(x / (30 * f.mouthWide), (y + 68 - shift) / 19) * step(-38, -55, y);
  // The centre of the lip stands in front of the corners. Let them
  // turn away around the teeth before meeting the hollow in each cheek.
  const around = (x - 27 * f.mouthWide) / 14.6;
  z -= (4.33 - 1.26 * f.young) * step(0, 17, x) * spot(around, (y + 64 - shift) / 16) * step(-38, -56, y);
  if (x < 40 && y < -47 && y > -93) {
    const [line, , up, low] = lipLine(signed, f), d = y - line;
    const u = x / (26 * f.mouthWide);
    // Ease both rolls into the same crease. Shrinking the roll to the last sliver of pigment made a sharp point just under the corner.
    const t = Math.abs(d) / Math.max(3.5, d >= 0 ? up : low);
    const roll = (0.65 + 0.9 * f.lips) * bell((t - 0.51) / 0.79);
    // The lower lip turns up to the light in two broad pads. The upper has one smaller swelling at the centre.
    const pad = d < 0
      ? 0.091 * low * (1 - 0.24 * f.young) * (0.9 + 0.34 * bell((x - 6.4) / 5.7))
      : 0.31 * bell(x / 5);
    const swell = pad * step(0, 0.45, t) * bell((t - 0.55) / 0.96);
    const edge = 1 - step(0.5, 1, u);
    let lift = edge * (roll + swell - 0.53 * bell(d / 2.5));
    // At the corners the fold turns down into the cheek. A soft hollow separates the lower roll from the chin.
    lift -= (1.07 + 0.39 * f.age) * spot((x - 25.3 * f.mouthWide + 0.24 * d) / 4.3, d / (4.1 + 1.35 * f.age));
    lift -= (0.46 + 0.24 * f.age) * spot(x / 13, (d + low + 1.6) / 3.4);
    z += lift * step(40, 36, x) * step(-47, -52, y) * step(-93, -87, y);
  }
  // The edges of the philtrum diverge from the septum to the two peaks of the lip.
  const v = y + 57 - 0.46 * noseLift(f) - 0.54 * shift;
  z += 1.17 * spot((x - 4.7 + 0.19 * v) / 2.42, v / 7.2) - 0.85 * spot(x / 3.15, v / 6.5);
  z -= (1.57 - 0.61 * f.young) * spot(x / 21, (y + 86.1 - shift) / 6.97);
  const chin = (y + 101) / 12.7;
  z += 4.23 * spot(x / (24 - 3 * f.fine), chin) * (1 - 0.18 * bell(x / 5.7));
  z += (1.55 - 0.8 * f.fine) * spot((x - 19) / 10, chin + 0.15);
  z -= (1.22 - 0.52 * f.young) * spot((x - 22) / 8.5, (y + 82.5 - shift) / 8.6);
  return z;
}

/** The shadow below the cheekbone slopes back towards the ear. */
const cheekHollow = (x: number, y: number, side: number): number => spot((x - 46) / 14, (y + 42 - 0.53 * (x - 46) - 1.2 * side) / 14);

/** With age the temple and the soft cheek below the arch recede, exposing the muscle at the angle of the jaw. */
function planes(x: number, y: number, side: number): number {
  if (y < -75 || y > 75) return 0;
  let z = 0;
  if (y > -22) {
    z += 0.66 * spot((x - 12.2) / 7, (y - 19 - side) / 10);
    z += 1.04 * spot((x - 51.5) / 8, (y - 14 - side) / 11) - 1.86 * spot((x - 62) / 9.5, (y - 19 - side) / 20);
    z *= step(-22, -10, y) * step(75, 54, y);
  }
  if (y < 0 && x > 13 && (y > -46 || x > 39)) {
    const off = x - 46;
    let cheek = 1.8 * spot((x - 52) / 14, (y + 22 - 0.29 * off - 0.68 * side) / 8.5);
    cheek -= 1.18 * spot((x - 31) / 10, (y + 27 - side) / 14);
    cheek -= 2.24 * cheekHollow(x, y, side);
    cheek += 2.65 * spot((x - 59 - 0.18 * (y + 47) - 0.45 * side) / 8.5, (y + 49 + side) / 24);
    cheek -= 0.78 * spot((x - 49 - 0.15 * (y + 46)) / 6.3, (y + 60) / 19);
    // Keep the lips and their corners together even on the narrower jaw. Fade into the slope where the neck starts to bend.
    const free = step(13, 24, x) * (1 - step(-30, -46, y) * step(49, 39, x));
    z += cheek * free * step(0, -11, y) * step(-68, -49, y - 0.51 * off);
  }
  return z;
}

/** Relief over the bare head in millimetres. The wearer's left is positive. */
export function relief(signed: number, y: number, f: Face): number {
  const young = f.young, x = Math.abs(signed), side = (f.balance ?? 0) * signed / 42;
  // Brow ridge, the dent of the temple and the forehead's two faint swellings.
  let z = (0.96 + 1.99 * f.brow) * spot((x - 24) / 21, (y - 18 - side) / 12) + (0.4 + 0.45 * f.brow) * spot(x / 16, (y - 21) / 13);
  z += (0.8 + young) * spot((x - 27) / 24, (y - 52) / 20) - 2 * spot((x - 62) / 13, (y - 26) / 24);
  // The root of the nose fills the dip between the brows.
  z += (0.85 + 0.95 * f.fine) * spot(x / 16, (y - 8) / 15);
  z += eye(x, y, side, f) + nose(signed, y, f) + mouth(signed, y, f);
  // Cheekbone, the flesh in front of it, the hollow below and the side of the chin.
  z += (5.86 * f.cheek + 0.86 * young) * spot((x - 43) / 22.5, (y + 22 - side - 0.21 * (x - 43)) / 14.8);
  z += (5.35 + 1.97 * young + 0.85 * side) * spot((x - 32) / 21, (y + 41 - 1.5 * side) / 24);
  z -= (1.08 * f.cheek + 1.2 * f.age - 1.93 * young) * spot((x - 51) / 16, (y + 62) / 19);
  z += (1.46 + 3.37 * f.age) * spot((x - 39) / 14, (y + 84 + 1.9 * side) / 17);
  if (f.age > 0) z += f.age * (1 - 0.21 * f.fine) * (planes(x, y, side) - 0.277 * creases(x, y, side, f));
  // From the wing of the nose down past the mouth.
  const t = (y + 36 - noseLift(f)) / (-44 - noseLift(f)), run = step(-0.1, 0.25, t) * (1 - step(0.7, 1.3, t));
  if (run > 0) {
    const line = 17.9 + 19.4 * t - 6 * t * t + side, soft = 5.51 - 2.27 * f.age;
    z -= run * (1.12 - 0.37 * young + 1.38 * f.age + 0.32 * f.smile) * bell((x - line) / soft);
    z += run * (0.91 - 0.53 * young + 1.27 * f.age + 0.25 * f.smile) * bell((x - line - 7) / 8);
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
    const [upper, lower] = lids(x, (f.balance ?? 0) * x0 / 42, f), u = (x - EYE_X) / EYE_HALF, inside = Math.min(upper - y, y - lower) - Math.max(0, Math.abs(x - EYE_X) - EYE_HALF);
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
  into.blood = Math.max(into.blood, 0.46 * spot((x - 39) / 20, (y + 30) / 17), 0.45 * spot(x / 14, (y + 40 - noseLift(f)) / 10), 0.26 * spot(x / 18, (y + 104) / 10), 0.12);
  // Skin is oily where the glands are: the forehead, the ridge of the nose, over the cheekbones, the chin.
  into.shine = Math.max(0.3, 0.68 * spot(x / 34, (y - 48) / 22), 0.8 * spot(x / 8, (y + 26) / 26), 0.62 * spot((x - 44) / 13, (y + 16) / 9), 0.55 * spot(x / 13, (y + 100) / 9));
  if (y < -48 && y > -96) {
    const [line, share, up, low] = lipLine(x0, f), d = y - line;
    const inside = d >= 0 ? 1 - step(0.52, 1.25, d / Math.max(0.5, up)) : 1 - step(0.59, 1.35, -d / Math.max(0.5, low));
    // The colour fades through the lip margin. Only the lower roll takes a strong highlight.
    const red = share * inside, lower = step(0.5, -1.8, d);
    const warmth = 0.76 - 0.14 * f.young + 0.04 * grain;
    into.blood = Math.max(into.blood, red * warmth, 0.31 * share * bell(d / 9));
    into.shine = Math.max(into.shine, (0.49 + 0.24 * lower) * red);
    const crease = 0.51 * share * bell(d / 1.04);
    const hollow = 0.13 * spot(x / 14, (d + low + 1.3) / 3.6);
    into.shade = 1 - crease - hollow;
  }
  // The eyes lie in their sockets, out of what comes from above.
  into.shade *= 1 - 0.215 * (1 - 0.42 * f.young) * spot((x - 28) / 20, (y - 3) / 12);
  // The underside rolls up to meet the wing. Give the opening a little more contrast than the fold round it.
  const nx = noseAxis(x0, y, f), dy = y + 47.5 - noseLift(f);
  const offset = (nx - 7.65 * f.noseWide) / f.noseWide;
  const nostril = spot(offset / (4.48 - 0.34 * f.young), (dy - 0.29 * offset + 0.037 * offset * offset) / (2.03 + 0.14 * f.nose));
  // The reflected light falls off quickly inside the nostril. It reaches the whole wing.
  const cavity = step(0.064, 0.87, nostril);
  if (dy > -8 && dy < 19 && nx < 32) {
    const wing = (dy - 5.85) / 7.7;
    const edge = (nx - 13.5 * f.noseWide * (1 - 0.1 * f.young) - 6.55 + 2.5 * wing * wing) / 2.16;
    into.shade *= 1 - 0.087 * spot(edge, wing) * step(7, 13, nx) * (1 - 0.42 * f.young);
  }
  into.blood = Math.max(into.blood, 0.51 * spot((nx - 12.9 * f.noseWide) / 6.2, (dy - 4.8) / 6.4));
  into.shade = Math.min(into.shade, 1 - (0.945 - 0.18 * f.young) * cavity, 1 - 0.26 * f.age * bell(y / 20) * bell((x - 30) / 18));
  if (f.age > 0 && z > 8) {
    const side = (f.balance ?? 0) * x0 / 42;
    let shadow = 0.207 * (1 + 0.28 * grain) * creases(x, y - 0.22 * grain, side, f);
    if (x > 39 && y < 0) shadow += 0.095 * step(39, 47, x) * cheekHollow(x, y, side);
    into.shade *= 1 - f.age * (1 - 0.21 * f.fine) * step(8, 39, z) * shadow;
  }
  if (f.beard > 0 && y < 40) {
    // Whiskers: upper lip, chin, along the jaw and up before the ear to the hair, and a little of the throat. Not the lips.
    const lipFree = 1 - step(0.2, 0.7, into.blood);
    const top = -69 + 25 * step(28, 61, x) + 61 * step(0.6, 0.9, f.beard) * step(56, 72, x);
    const jaw = step(top + 17, top - 15, y) * step(145, 116, -y) * step(-20, 4, z);
    // A pair of wings curls down from the nose beside the mouth. The
    // hollow between the lip and chin carries less than the chin itself.
    const moustache = 1.04 * spot(((x - 9) / 15) ** 2, (y + 57 + 0.023 * x * x) / 7.6) * step(-49, -54, y);
    const hollow = 0.67 * step(0, 13, x) * step(27, 20, x) * step(-74, -80, y) * step(-95, -83, y);
    const area = Math.max(moustache, jaw * (1 - hollow));
    // A texel on the jaw covers several whiskers. Keep the same average
    // coverage but let the clumps break up only at the sparse edges.
    // The shader resolves individual strands at closer range.
    const coverage = f.beard * area * lipFree;
    into.hair = Math.max(into.hair, coverage * (0.72 + (0.22 - 0.14 * coverage) * grain));
  }
  return into;
}

/** Folds shared by the surface and its shade sheet. The folds catch light along one lip, with a trace of shade in the hollow. */
function creases(x: number, y: number, side: number, f: Face): number {
  if (y < -29 || y > 66 || x > 70) return 0;
  let dent = 0;
  if (y > 26) {
    // One long, shallow crease and two shorter ones follow different parts of the brow.
    const high = y - f.browAt, arch = (2.5 - f.browHair) * bell((x - 26) / 14);
    const main = high - 22.4 - 1.55 * side - arch + 0.46 * Math.cos(0.21 * x - 0.6 * side);
    dent = (0.89 + 0.21 * Math.cos(0.4 * x + 1.6 * side) + 0.12 * side) * spot((x - 16) / (22 + 6 * f.brow), main / 1.49);
    dent += (0.46 + 0.27 * f.brow) * (1 - 0.35 * side) * spot((x - 9) / (29 + 4 * side), (high - 33 - 0.62 * side + 0.97 * Math.cos((x + 2 * side) / 9)) / 1.58);
    dent += (0.41 + 0.22 * side) * spot((x - 23) / 15, (high - 13.8 - 0.9 * side - 0.8 * arch + 0.006 * (x - 23) ** 2) / 1.42);
    dent *= step(26, 31, y) * step(62, 43, x);
  }
  if (x < 20 && y > 5 && y < 47) {
    // Upright furrows between the brows and the short fold where they meet the bridge.
    const axis = 5.35 + 0.11 * (y - 20) + 1.3 * side;
    const pinch = (1.43 + 1.7 * side) * spot((x - axis) / 2.4, (y - 23 - 9 * side) / 9);
    dent += (pinch + 0.55 * spot(x / 6.5, (y - 9.7 + 0.018 * x * x) / 1.4)) * step(5, 9, y) * step(47, 38, y);
  }
  if (x > 45 && y < 18) {
    // The folds fan out from the outer corner. The one that turns up is short.
    const a = x - 45, b = y - 1.3 + 0.24 * a - 0.4 * side - 0.4 * Math.sin(0.5 * a + 0.75 * side);
    const fan = bell(b / 1.54) + 0.69 * bell((b + 0.34 * a + 1.9) / 1.72) + 0.52 * bell((b - 0.43 * a) / 1.49) * bell(a / 12);
    dent += fan * step(0, 6, a) * step(24, 14, a);
  }
  if (y < -4 && x > 10) {
    const under = 0.53 * spot((x - 25) / 10, trough(x, y, side) / 1.79) + 0.41 * spot((x - 39) / 11, (fold(x, y, side) - 0.36) / 1.49);
    dent += under * step(-4, -8, y) * step(-29, -24, y) * step(10, 17, x);
  }
  return dent;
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
