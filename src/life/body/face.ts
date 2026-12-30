/**
 * A living face as one surface from the crown to the collarbones, in millimetres: +Y up from the pupils, +Z ahead of the ear, +X to the wearer's left.
 * Rows are loops that follow the head: level over the brow, dipping along the jaw, then down the neck. Columns run round from the middle of the face.
 * Proportions are ordinary adult anthropometry (head 228 mm high, 153 wide, 195 long for a man); the features are choices, checked by eye at one to four metres.
 */
import { relief, step } from './features.js';
import { curl, spline } from './spline.js';

/** What makes one face differ from another. Everything is 1 for the plain face unless it says otherwise. */
export interface Face {
  /** Breadth of the skull and of the jaw. */
  readonly wide: number;
  readonly jaw: number;
  /** How far the chin stands out and hangs, in millimetres. */
  readonly chin: number;
  /** Strength of the brow ridge: 1 for a man, about 0.2 for a woman. */
  readonly brow: number;
  /** Height of the brow hair over the pupil, millimetres, and its thickness. */
  readonly browAt: number;
  readonly browHair: number;
  readonly nose: number;
  readonly noseWide: number;
  /** Slight left or right bias of the nose and cheeks, from −1 to 1. */
  readonly balance?: number;
  /** A bump on the bridge, millimetres. */
  readonly hump: number;
  readonly lips: number;
  readonly mouthWide: number;
  /** Corners of the mouth, millimetres up. */
  readonly smile: number;
  readonly cheek: number;
  /** Size of the eye opening. */
  readonly eye: number;
  /** Height of the outer corner over the inner one, and of the fold
   * over the resting upper lid. Both are in millimetres. */
  readonly cornerRise: number;
  readonly lidFold: number;
  /** 0 to 1: folds beside the nose, bags, thinner lips. */
  readonly age: number;
  /** 0 to 1: a child's round cheeks and small nose. */
  readonly young: number;
  /** Beard shadow or a beard: 0 to 1. */
  readonly beard: number;
  readonly neck: number;
  /** 0 to 1: a narrow chin, a shallow brow and soft eye corners, as many women have. */
  readonly fine: number;
}

export const PLAIN: Face = {
  wide: 1, jaw: 1, chin: 0, brow: 0.8, browAt: 21, browHair: 1, nose: 1, noseWide: 1, hump: 0, lips: 1, mouthWide: 1, smile: 1.9, cheek: 1, eye: 1, cornerRise: 2.4, lidFold: 3.72, age: 0, young: 0, beard: 0.25, neck: 1, fine: 0,
};

/** Rows of the finest mesh, and which of them each loop below falls on. */
export const FACE_ROWS = 64;
/** Loops: row, then height and depth in front, height, half-width and depth at the side, height and depth behind, and squareness. */
const LOOPS: readonly (readonly number[])[] = [
  [0, 113.5, -18, 113.5, 0.5, -18, 113.5, -18, 2],
  [3, 107, 21, 109, 39, -18, 106, -58, 2],
  [8, 87, 57, 92, 62, -19, 84, -92, 2.1],
  [13, 62, 74.5, 66, 74, -19, 54, -109, 2.2],
  [17, 38, 79.7, 42, 77, -19, 26, -114, 2.3],
  [20, 22, 79.3, 24, 76.5, -18, 6, -114, 2.35],
  [25, 0, 75.1, 2, 74.5, -16, -14, -110, 2.35],
  [29, -20, 74, -15, 72.5, -14, -32, -102, 2.3],
  [35, -47, 77, -36, 69, -13, -50, -90, 2.2],
  [41, -70, 77, -54, 62.5, -13, -66, -79, 2.15],
  [45, -86, 75, -67, 58, -14, -78, -73, 2.15],
  [48, -103, 75, -78, 54, -15, -88, -70.5, 2.1],
  [51, -116.5, 67, -87, 51, -17, -97, -70, 2.05],
  [53, -119.5, 51, -96, 50, -18.5, -106, -69.5, 2],
  [55, -124, 35, -108, 51, -21, -118, -70, 2],
  [57, -146, 31, -130, 53.5, -25, -131, -71, 2],
  [59, -182, 28, -154, 61, -31, -143, -77, 2],
  [61, -206, 34, -172, 74, -36, -152, -94, 2],
  [63, -252, 50, -190, 92, -40, -172, -108, 2],
  [64, -304, 60, -200, 100, -42, -186, -114, 2],
];
const track = LOOPS.map((l) => l[0] ?? 0);
const field = (n: number): number[] => LOOPS.map((l) => l[n] ?? 0);
const FIELDS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => curl(track, field(n)));
/** The loop last asked for: a face is read row by row, some hundred points on each. */
const loop = new Float64Array(8), cheek = new Float64Array(8), NONE = curl([0, 1], [0, 0]);
let loopAt = NaN, loopSkin = false;

const bell = (t: number): number => Math.exp(-t * t);
/** How much shorter a child's face is below the eyes. */
export const SHORT = 0.12;

/**
 * Face in millimetres by row and turn (0 the front, 0.5 the nape). Hair is fitted to the original skull guide, whose rays reach as far as row 55.
 * The visible skin includes the soft tissue below the jaw. Both the head mesh and its shade sheet use that same surface.
 */
export function facePoint(row: number, turn: number, f: Face, into: Float64Array, surface: 'guide' | 'skin' = 'guide'): void {
  const skin = surface === 'skin' && row > 48 && row < 58;
  if (row !== loopAt || skin !== loopSkin) {
    for (let n = 0; n < 8; n++) loop[n] = spline(FIELDS[n] ?? NONE, row);
    // The square sections have short flat runs at the jaw. Soften the joins on the sides under the cheekbones.
    // Average five neighbouring sections with binomial weights. Save just the change, once per row.
    if (row > 29 && row < 49) for (const n of [1, 2, 3, 4, 7]) {
      const curve = FIELDS[n] ?? NONE;
      cheek[n] = (spline(curve, row - 3) + spline(curve, row + 3) + 4 * (spline(curve, row - 1.5) + spline(curve, row + 1.5)) - 10 * (loop[n] ?? 0)) / 16;
    }
    if (skin && row > 50 && row < 57) {
      // Ease the short run under the chin into the more widely spaced throat loops.
      const roll = 0.25 * step(50, 53, row) * step(57, 56, row);
      for (const n of [0, 1]) {
        const curve = FIELDS[n] ?? NONE, now = loop[n] ?? 0;
        loop[n] = now + roll * (spline(curve, row - 1) + spline(curve, row + 1) - 2 * now);
      }
    }
    loopAt = row;
    loopSkin = skin;
  }
  const yF = loop[0] ?? 0, yB = loop[5] ?? 0, zB = loop[6] ?? 0;
  let zF = loop[1] ?? 0, yS = loop[2] ?? 0, xS = loop[3] ?? 0, zS = loop[4] ?? 0, square = loop[7] ?? 2;
  const a = angleOf(turn), sn = Math.sin(a), cs = Math.cos(a);
  const s = Math.abs(sn), c = Math.abs(cs);
  // Keep the mouth, eyes, chin and ears on the original profile.
  const w = row > 29 && row < 49 ? step(29, 35, row) * step(49, 44, row) * step(36, 45, xS * s) * step(0.08, 0.36, cs) : 0;
  if (w > 0) {
    zF += w * (cheek[1] ?? 0);
    yS += w * (cheek[2] ?? 0);
    xS += w * (cheek[3] ?? 0);
    zS += w * (cheek[4] ?? 0);
    square += w * (cheek[7] ?? 0);
  }
  const e = 2 / square;
  const jaw = 1 + (f.jaw - 1) * bell((row - 48) / 7);
  const neck = 1 + (f.neck - 1) * step(44, 59, row) * (1 - step(59.5, 63, row));
  let x = Math.sign(sn) * xS * s ** e * (1 + (f.wide - 1) * (1 - step(46, 58, row))) * jaw * neck;
  let y: number, z: number;
  if (cs >= 0) {
    // Loops dip toward the chin: most of the fall is in front of the cheek.
    const k = c ** 1.7;
    y = yS + (yF - yS) * k;
    z = zS + (zF - zS) * c ** e;
    const on = step(0.03, 0.42, c) * (1 - step(50, 53.5, row));
    if (on > 0) z += relief(x, y, f) * on;
    if (row > 40 && (row < 54 || skin)) {
      // Let the chin and the narrower jaw run out under the chin. Cutting either off at one loop creases the normal sheet across the throat.
      const fade = skin ? step(57, 51, row) : 1;
      const chin = bell((row - 49.5) / 4) * c ** 6 * fade;
      const onset = (1 - w * step(42, 40, row)) * fade;
      z += f.chin * chin;
      x *= 1 - 0.078 * f.fine * bell((row - 49.5) / 4.5) * c ** 1.4 * onset;
      y -= f.chin * 0.4 * chin + 2.5 * f.age * bell((x - 40) / 14) * bell((row - 48) / 5) * onset;
    }
    if (row > 54) z += 2.4 * f.brow * bell(x / 9) * bell((y + 148) / 12) * f.neck * (skin ? step(54, 56, row) : 1);
  } else {
    const k = c ** 1.5;
    y = yS + (yB - yS) * k;
    z = zS + (zB - zS) * c ** e;
    // The hollow of the nape between its two cords.
    if (row > 34) z += 3 * bell(x / 9) * bell((y + 110) / 40);
  }
  if (skin) {
    // The jaw overhangs a narrower neck. From below each ear a broad muscle runs forward towards the breastbone, with a shallow hollow behind it.
    // Fade both before the loops that fit the collar. On a child the outlines are softer.
    const amount = step(48, 53, row) * step(58, 55, row) * (1 - 0.72 * f.young);
    const angle = Math.PI - Math.abs(Math.abs(a) - Math.PI);
    const off = angle - (1.69 - 1.15 * step(49, 59, row));
    const cord = amount * (2.5 * bell(off / 0.32) - 0.9 * bell((off - 0.46) / 0.34));
    const under = amount * bell((row - 54.75) / 3);
    x += sn * (cord - 2.85 * s * under);
    z += cs * cord;
    y -= 4.4 * Math.max(0, cs) ** 2 * under;
  }
  if (f.young > 0) {
    // A child's face is short below the eyes.
    const lower = Math.max(0, -y);
    y += lower * SHORT * f.young * (1 - step(51, 60, row));
    // The cheeks run into the jaw. A short, wide bulge here put the
    // widest part of the face below the nose and left a pointed chin.
    const cheek = bell((y + 46) / 31), lowerJaw = bell((row - 47.4) / 5.6);
    x *= 1 + f.young * (0.042 * cheek + 0.071 * lowerJaw * step(-0.45, 0.47, cs));
    // Let the narrow sides of the chin come forward under the corners of the mouth.
    if (row > 41 && row < 54 && cs > 0) {
      const round = step(41, 46, row) * step(54, 49, row) * f.young * step(0.31, 0.61, cs);
      z += round * (3.5 * bell((Math.abs(x) - 30) / 15) - 2.4 * bell(x / 17));
      y -= round * 1.87 * bell((Math.abs(x) - 30) / 16);
    }
  }
  if (surface === 'skin') {
    // Carry the neck muscles down to the breastbone. The two narrow fronts of the
    // sternocleidomastoids come together above the notch, with a broader plane outside.
    // The skin is subsequently drawn in to the trunk under the collar (head.ts).
    if (row > 54.5 && row < 62 && cs > 0) {
      const t = step(54.5, 61.5, row), side = Math.acos(cs);
      const toward = 0.938 - 0.699 * t + 0.027 * sn * (f.balance ?? 0);
      const off = side - toward;
      const strength = step(54.5, 58, row) * step(62, 59.5, row) * (1 - 0.74 * f.young) * (1 - 0.12 * f.fine);
      const tendon = 3.27 * bell(off / 0.189) - 1.06 * bell((off - 0.342) / 0.305);
      const notch = 2.45 * bell(side / 0.173) * bell((row - 60.25) / 0.95);
      const ridge = strength * step(0.04, 0.46, cs) * (tendon - notch);
      x += sn * ridge;
      z += cs * ridge;
    }
    // Let the vault turn down over the temples. Ease it back into the hair guide sooner above the forehead.
    if (row < 12) {
      const front = step(-0.1, 0.75, cs);
      const arch = (5.6 - 2.2 * c * c) * (1 - front) * step(12, 3, row) + 2 * front * step(7, 2, row);
      y -= arch * step(10, 56, xS);
    }
    // The jaw turns in beneath the cheek. Its angle beside the ear
    // comes several rows before the pad of the chin in front.
    if (row > 28 && row < 55) {
      const forward = step(-0.47, 0.31, cs);
      const side = step(14, 42, Math.abs(x));
      const turn = step(-0.12, 0.95, cs);
      const zygoma = (2.17 * f.cheek - 1.19 * f.young) * bell((row - 31.6) / 4.6)
        * step(28, 32, row) * step(0.02, 0.39, cs);
      // The broad muscle over the angle of the jaw blends with
      // a smaller pocket of soft tissue beside the chin.
      const angle = 44.61 + 3.24 * turn + 0.35 * sn * (f.balance ?? 0);
      const heavy = 8.68 + 9.16 * (f.jaw - 1) + 3.73 * f.fine - 5.47 * f.young;
      // Start and end with a curve, with a steady incline across
      // the steepest part of the cheek beside the mouth.
      const t = (row - 30 - turn) / 20;
      const ease = t < 0 ? 0 : t < 0.25 ? 2 * t * t
        : t < 0.75 ? t - 0.125 : t < 1 ? 0.75 - 2 * (1 - t) ** 2 : 0.75;
      const width = heavy * (ease / 0.75) * step(53.87, angle, row) * forward;
      const edge = step(33, 47, row) * step(54.75, 49, row);
      const pad = (2.79 + 1.03 * f.age - 1.52 * f.young) * edge * step(15, 33, Math.abs(x)) * step(0.08, 0.73, cs);
      x += sn * side * (zygoma + width);
      z += pad;
      y -= 1.52 * pad * bell((row - 50.35) / 3.14);
    }
  }
  into[0] = x;
  into[1] = y;
  into[2] = z;
}

/** Columns stand closer in the face than behind it. */
export const angleOf = (turn: number): number => turn * 2 * Math.PI - 0.52 * Math.sin(turn * 2 * Math.PI);
