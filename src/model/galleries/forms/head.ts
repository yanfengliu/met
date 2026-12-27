/**
 * A sculpted head, in millimetres with its pupils at y 0 and x ±31.5, its front to +Z: the face is the visitors' own surface (../../../life/body/face.ts) with
 * a sculptor's proportions, school by school, and its features shaded where a chisel cuts deep. Hair and what is worn on it: ./hair.ts. Worker-safe.
 */
import { angleOf, facePoint, PLAIN } from '../../../life/body/face.js';
import type { Face } from '../../../life/body/face.js';
import { tint } from '../../../life/body/features.js';
import type { Tints } from '../../../life/body/features.js';
import { clamp, I3, noise, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint, V2 } from './cast.js';

export type Look = 'buddha' | 'gandhara' | 'khmer' | 'thai' | 'china' | 'india' | 'greek' | 'roman' | 'archaic' | 'egypt' | 'medieval' | 'portrait' | 'plain' | 'african' | 'lady' | 'amarna' | 'severe' | 'olmec' | 'facet';

export interface HeadSpec {
  readonly look: Look;
  readonly female?: boolean;
  /** 0 to 1. */
  readonly age?: number;
  readonly child?: boolean;
  /** Ears drawn down by the weight of jewels. */
  readonly longEars?: boolean;
  /** The nose is lost, or the face worn. */
  readonly worn?: number;
  readonly eyes?: 'open' | 'low' | 'shut';
  /** A mask ends under the chin. */
  readonly mask?: boolean;
  readonly seed: number;
}

/** Each school's way with a face, over the plain living one. */
const LOOKS: Readonly<Record<Look, Partial<Face>>> = {
  plain: {},
  buddha: { wide: 1.05, jaw: 1.06, chin: 1, brow: 0.12, nose: 0.86, noseWide: 0.98, lips: 1.12, mouthWide: 0.76, smile: 2.6, cheek: 0.45, eye: 0.62, young: 0.3, neck: 1.08, fine: 1 },
  china: { wide: 1.07, jaw: 1.08, chin: 0, brow: 0.1, nose: 0.82, noseWide: 0.95, lips: 1.1, mouthWide: 0.7, smile: 2.4, cheek: 0.4, eye: 0.6, young: 0.35, neck: 1.05, fine: 1 },
  gandhara: { wide: 1, jaw: 0.98, chin: 1, brow: 0.4, nose: 1.06, noseWide: 0.95, lips: 1.05, mouthWide: 0.82, smile: 1.6, cheek: 0.7, eye: 0.78, neck: 1.05, fine: 0.8 },
  khmer: { wide: 1.08, jaw: 1.14, chin: 0, brow: 0.35, nose: 0.86, noseWide: 1.32, lips: 1.5, mouthWide: 1.06, smile: 2.8, cheek: 0.6, eye: 0.5, neck: 1.1, fine: 0.8 },
  thai: { wide: 0.98, jaw: 0.95, chin: 1, brow: 0.12, nose: 1.02, noseWide: 0.9, hump: 1.2, lips: 1.15, mouthWide: 0.86, smile: 3, cheek: 0.3, eye: 0.55, neck: 1, fine: 1 },
  india: { wide: 1.05, jaw: 0.98, chin: 1, brow: 0.2, nose: 0.95, noseWide: 1.02, lips: 1.35, mouthWide: 0.84, smile: 3, cheek: 0.5, eye: 1.05, young: 0.18, neck: 1.02, fine: 1 },
  greek: { wide: 1, jaw: 1.05, chin: 2, brow: 0.5, nose: 1.02, noseWide: 0.92, hump: -0.6, lips: 1.12, mouthWide: 0.84, smile: 1.1, cheek: 0.6, eye: 1.12, neck: 1.06, fine: 0.7 },
  roman: { wide: 1.02, jaw: 1.04, chin: 2, brow: 1, nose: 1.1, noseWide: 1, hump: 1.4, lips: 0.82, mouthWide: 0.96, smile: 0.4, cheek: 1, eye: 1, age: 0.6, neck: 1 },
  archaic: { wide: 1.01, jaw: 1, chin: 3, brow: 0.35, nose: 1, noseWide: 0.95, lips: 1, mouthWide: 0.86, smile: 2.7, cheek: 0.9, eye: 1.4, neck: 1, fine: 0.8 },
  egypt: { wide: 1.08, jaw: 1.02, chin: 0, brow: 0.2, nose: 0.9, noseWide: 1.14, lips: 1.28, mouthWide: 0.96, smile: 2.4, cheek: 0.6, eye: 1.3, neck: 1.08, fine: 0.9 },
  medieval: { wide: 0.95, jaw: 0.92, chin: 1, brow: 0.3, nose: 1.02, noseWide: 0.88, lips: 0.86, mouthWide: 0.8, smile: 2.4, cheek: 0.7, eye: 0.95, neck: 0.94, fine: 0.9 },
  african: { wide: 1.06, jaw: 1.0, chin: 2, brow: 0.16, nose: 0.86, noseWide: 1.3, lips: 1.5, mouthWide: 0.92, smile: 1.4, cheek: 0.7, eye: 0.8, young: 0.2, neck: 0.98, fine: 0.9 },
  lady: { wide: 1, jaw: 0.94, chin: 1, brow: 0.12, nose: 0.92, noseWide: 0.88, lips: 1.02, mouthWide: 0.8, smile: 2, cheek: 0.5, eye: 1.1, young: 0.25, neck: 0.94, fine: 1 },
  amarna: { wide: 0.94, jaw: 0.9, chin: 7, brow: 0.12, nose: 0.98, noseWide: 1, lips: 1.6, mouthWide: 0.86, smile: 1.6, cheek: 0.8, eye: 1.02, neck: 0.86, fine: 0.9 },
  severe: { wide: 1.02, jaw: 1.12, chin: 4, brow: 0.5, nose: 1, noseWide: 0.96, lips: 1.2, mouthWide: 0.8, smile: 0.2, cheek: 0.5, eye: 1.22, neck: 1.08, fine: 0.8 },
  olmec: { wide: 1.12, jaw: 1.16, chin: -1, brow: 0.3, nose: 0.78, noseWide: 1.36, lips: 1.8, mouthWide: 1.02, smile: -4.4, cheek: 0.7, eye: 0.8, neck: 1.1, fine: 0.8 },
  facet: { wide: 0.96, jaw: 0.9, chin: 5, brow: 1.4, nose: 1.24, noseWide: 0.86, hump: 1.6, lips: 0.8, mouthWide: 0.86, smile: -0.6, cheek: 1.9, eye: 0.86, neck: 0.95 },
  portrait: { brow: 0.7, nose: 1.02, lips: 0.92, smile: 1.4, eye: 1.05, neck: 0.98 },
};

/** This head's face: its school's, a man's, woman's or child's, and a little of its own. */
export function faceOf(s: HeadSpec): Face {
  const own = (k: number): number => noise(s.seed * 0.731 + k * 7.3, k * 3.1) , f = { ...PLAIN, beard: 0, ...LOOKS[s.look] };
  const calm = s.look === 'portrait' || s.look === 'roman' ? 1 : 0.35;
  const woman = s.female === true ? 1 : 0;
  return {
    ...f, wide: f.wide * (1 + 0.05 * calm * own(1)) * (1 - 0.025 * woman), jaw: f.jaw * (1 + 0.09 * calm * own(2)) * (1 - 0.06 * woman), chin: f.chin + 2 * calm * own(3), brow: f.brow * (1 - 0.6 * woman),
    nose: f.nose * (1 + 0.13 * calm * own(4)) * (1 - 0.08 * woman), noseWide: f.noseWide * (1 + 0.1 * calm * own(5)), hump: f.hump + 1.6 * calm * own(6) * (1 - woman), lips: f.lips * (1 + 0.12 * woman),
    cheek: f.cheek * (1 + 0.3 * calm * own(7)), age: Math.max(s.age ?? f.age * (1 - woman), 0), young: s.child === true ? 1 : f.young, fine: Math.max(f.fine, 0.9 * woman), smile: f.smile + calm * own(8),
    eye: s.eyes === 'shut' ? 0.12 : s.eyes === 'low' ? 0.42 : f.eye * 1.12,
  };
}

/** Rows of the face's 64 loops that a carving needs: close together over eyes, nose and lips. */
const FINE = [0, 2.2, 5, 8, 11, 14, 16.4, 18.3, 19.8, 21, 22, 22.8, 23.5, 24.2, 24.9, 25.6, 26.4, 27.4, 28.8, 30.4, 32, 33.3, 34.4, 35.5, 36.8, 38.2, 39.5, 40.5, 41.3, 42.1, 42.9, 43.9, 45.3, 47, 48.8, 50.4, 51.9, 53.3, 54.8, 56.6, 58.6];
/** For a statuette's head. */
const SMALL = [0, 5, 11, 16, 19, 21.4, 23.4, 25, 26.6, 29.6, 32.4, 34.6, 37, 39.6, 41.4, 42.8, 46, 50, 53, 55.4, 58.6];
/** One of a crowd: brow, nose, mouth and chin are all that is left. */
const CROWD = [0, 8, 16, 21.4, 25, 29.6, 34.6, 39.6, 42.8, 50, 58.6];
const PLAINER = [0, 3, 7.5, 12, 16, 18.6, 20.4, 21.8, 23, 24, 25, 26, 27.6, 29.8, 32, 33.8, 35.4, 37.4, 39.2, 40.6, 41.6, 42.6, 44, 46.4, 49, 51.4, 53.4, 55.4, 58.6];

/** What a head is painted with; one paint for all makes it one stone. */
export interface HeadPaints {
  readonly skin: Paint;
  readonly lips?: Paint;
  readonly white?: Paint;
  readonly dark?: Paint;
}

/** A head's paints out of a figure's: one with red lips has its eyes painted too, dark as its hair. */
export const headPaints = (p: { readonly skin: Paint; readonly lips?: Paint | undefined; readonly white?: Paint | undefined; readonly dark?: Paint | undefined; readonly hair?: Paint | undefined }): HeadPaints => {
  const white = p.white ?? (p.lips ? p.skin : undefined), dark = p.dark ?? (p.lips ? p.hair : undefined);
  return { skin: p.skin, ...(p.lips ? { lips: p.lips } : {}), ...(white ? { white } : {}), ...(white && dark ? { dark } : {}) };
};

/** The skull's middle, from which hair stands off. */
export const SKULL: V3 = [0, 22, -22];
/** How long the face is drawn below its pupils: Asian and medieval faces are long ovals, an archaic one is short. */
const LONG: Partial<Record<Look, number>> = { medieval: 1.05, thai: 1.05, archaic: 0.97, khmer: 0.94, china: 0.97, egypt: 0.97 };

/** The face's point at a row and a turn, with its school's length. */
export function surfaceOf(s: HeadSpec): (row: number, turn: number) => V3 {
  const f = faceOf(s), raw = new Float64Array(3), long = LONG[s.look] ?? 1, worn = s.worn ?? 0, straight = s.look === 'greek' ? 5.5 : s.look === 'archaic' ? 3 : 0;
  return (row, turn) => {
    facePoint(row, turn, f, raw);
    const x = raw[0] ?? 0;
    let y = raw[1] ?? 0, z = raw[2] ?? 0;
    if (y < 0 && row < 54) y *= long;
    // A Greek brow runs straight into the nose.
    if (straight > 0 && z > 40) z += straight * Math.exp(-((x / 10) ** 2) - ((y - 11) / 13) ** 2);
    if (worn > 0) {
      // A broken nose is a flat scar; the rest has lost its edges.
      const scar = Math.exp(-((x / 13) ** 2) - ((y + 30) / 16) ** 2);
      z -= worn * scar * Math.max(0, z - 86) * 0.9 + worn * 1.4 * noise(x * 0.09, y * 0.09, 3.3);
    }
    return [x, y, z];
  };
}

/** Where on the face's surface the place (x, y) seen from the front lies. */
export function placed(at: (row: number, turn: number) => V3, x: number, y: number): V3 {
  let row = 25 - y / 4.8, turn = x / 230, p = at(row, (turn + 1) % 1);
  for (let k = 0; k < 6; k += 1) {
    row = clamp(row + (p[1] - y) / 4.6, 2, 56);
    turn = clamp(turn + (x - p[0]) / 235, -0.24, 0.24);
    p = at(row, (turn + 1) % 1);
  }
  return p;
}

/** The lids' edges at `u` along the eye, −1 at the nose and 1 at the temple: as the living face has them (../../../life/body/features.ts), cut a little wider. */
function lids(u: number, f: Face, tilt: number): readonly [upper: number, lower: number] {
  const k = Math.max(0, 1 - u * u), axis = 0.3 + (1.2 + tilt) * u;
  return [axis + (5.2 - 0.8 * u) * k ** 0.62 * f.eye + 0.3, axis - (5.2 + 0.7 * u) * k ** 0.72 * f.eye - 0.3];
}

/** How high the net of a coarse face stands at a place seen from the front: its flat cells bridge the hollows of the eyes, and would hide what lies in them. */
function netOf(rows: number, cols: number, at: (i: number, j: number) => V3): (x: number, y: number) => number {
  const w = cols + 1, xs = new Float64Array(rows * w), ys = new Float64Array(rows * w), zs = new Float64Array(rows * w);
  // Each lid or lip touches very few rows. Test their bounds before looking through the individual triangles.
  const bands = Array.from({ length: rows }, (_, i) => {
    let low = Infinity, high = -Infinity;
    for (let j = 0; j < w; j += 1) {
      const p = at(i, j - Math.floor(cols / 2)), o = i * w + j;
      xs[o] = p[0]; ys[o] = p[1]; zs[o] = p[2];
      if (p[2] > 0) { low = Math.min(low, p[1]); high = Math.max(high, p[1]); }
    }
    return { low, high };
  });
  /** The height of the corner triangle `a`, `b`, `c` over the place, or nothing. */
  const over = (a: number, b: number, c: number, x: number, y: number): number => {
    const ax = xs[a] ?? 0, ay = ys[a] ?? 0, ux = (xs[b] ?? 0) - ax, uy = (ys[b] ?? 0) - ay, vx = (xs[c] ?? 0) - ax, vy = (ys[c] ?? 0) - ay, det = ux * vy - uy * vx, px = x - ax, py = y - ay;
    if (Math.abs(det) < 1e-6) return -999;
    const p = (px * vy - py * vx) / det, q = (ux * py - uy * px) / det;
    return p < -0.001 || q < -0.001 || p + q > 1.001 ? -999 : (zs[a] ?? 0) + p * ((zs[b] ?? 0) - (zs[a] ?? 0)) + q * ((zs[c] ?? 0) - (zs[a] ?? 0));
  };
  return (x, y) => {
    let z = -999;
    for (let i = 0; i + 1 < rows; i += 1) {
      const lo = bands[i], hi = bands[i + 1];
      if (!lo || !hi || y < Math.min(lo.low, hi.low) || y > Math.max(lo.high, hi.high)) continue;
      for (let j = 0; j < cols; j += 1) {
        const a = i * w + j, b = a + 1, c = a + w, d = c + 1;
        if ((zs[a] ?? 0) < 20 || Math.max(xs[a] ?? 0, xs[b] ?? 0, xs[c] ?? 0, xs[d] ?? 0) < x || Math.min(xs[a] ?? 0, xs[b] ?? 0, xs[c] ?? 0, xs[d] ?? 0) > x || Math.max(ys[a] ?? 0, ys[b] ?? 0, ys[c] ?? 0, ys[d] ?? 0) < y || Math.min(ys[a] ?? 0, ys[b] ?? 0, ys[c] ?? 0, ys[d] ?? 0) > y) continue;
        z = Math.max(z, over(a, b, c, x, y), over(b, d, c, x, y), over(a, b, d, x, y), over(a, d, c, x, y));
      }
    }
    return z;
  };
}

const bell = (t: number): number => Math.exp(-t * t);

/** The line between the lips and how far each stands from it, `x` from the middle: as the living face has them (../../../life/body/features.ts). */
function lipsAt(x: number, f: Face): readonly [line: number, upper: number, lower: number] {
  const w = Math.abs(x), u = Math.min(1, w / (27.6 * f.mouthWide)), thin = f.lips * (1 - 0.35 * f.age);
  return [-70 + 4.5 * f.young + f.smile * 2.4 * u * u - 0.9 * bell((w - 4) / 5) + 0.7 * bell((w - 14) / 6), 6.3 * thin * Math.max(0, 1 - u * u) ** 0.6 * (1 - 0.17 * bell(w / 3.4) + 0.08 * bell((w - 6.5) / 4)), 7.9 * thin * Math.max(0, 1 - (u / 0.94) ** 2) ** 0.62];
}

/** Eyes with their lids, brows and lips, laid on the face so that their edges are sharp whatever its rows and columns; `net` is how high its cells stand. */
function drawn(cast: Cast, at: (row: number, turn: number) => V3, net: (x: number, y: number) => number, s: HeadSpec, f: Face, { skin, lips, white, dark }: HeadPaints): void {
  const tilt = s.look === 'china' || s.look === 'thai' || s.look === 'buddha' ? 1.6 : s.look === 'egypt' ? 0.8 : 0, painted = white !== undefined && dark !== undefined, asian = s.look !== 'greek' && s.look !== 'roman' && s.look !== 'portrait' && s.look !== 'medieval' && s.look !== 'plain', crowd = cast.fine < 0.42;
  /** A small sheet over the face, `n` places wide and `m` high: where it lies seen from the front, how far it stands off, how dark it is. */
  const sheet = (n: number, m: number, seen: (t: number, v: number) => V2, lift: (t: number, v: number) => number, dim: (t: number, v: number) => number, paint: Paint): void => {
    const pts = Array.from({ length: n * m }, (_, o): V3 => { const t = (o % n) / (n - 1), v = Math.floor(o / n) / (m - 1), [x, y] = seen(t, v), p = placed(at, x, y); return [p[0], p[1], Math.max(p[2], net(p[0], p[1])) + lift(t, v)]; });
    cast.as(paint, () => {
      cast.lattice(m, n, (i, j) => { const a = pts[Math.floor(i) * n + Math.floor(j)] ?? [0, 0, 0], b = pts[Math.ceil(i) * n + Math.ceil(j)] ?? a; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }, { shade: (i, j) => dim(j / (n - 1), i / (m - 1)) });
    });
  };
  for (const side of [-1, 1]) {
    const eyeAt = (t: number): number => (side < 0 ? 1 - 2 * t : 2 * t - 1), x = (u: number): number => side * (31.5 + 14.8 * u), round = (t: number): number => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    // The ball between the lids, dark under the upper one.
    const [top, low] = lids(0, f, tilt), under = Math.min(0.5, 2.2 / Math.max(1, top - low));
    sheet(9, crowd ? 2 : 3, (t, v) => { const u = eyeAt(t), [a, b] = lids(u, f, tilt), k = v < 0.75 ? v * 2 * (1 - under) : 1; return [x(u), b + (a - b) * k]; }, (t, v) => 0.5 + 0.9 * round(t) * (v > 0.2 && v < 0.8 ? 1 : 0.4), (_, v) => (v > 0.75 ? 0.3 : painted ? 0.95 : 0.88), painted ? white : skin);
    if (!crowd) {
      const over = 2.2 + 1.2 * f.eye, puff = asian ? 0.75 : 1;
      sheet(9, 3, (t, v) => { const u = eyeAt(t) * 1.06; return [x(u), lids(Math.max(-1, Math.min(1, u)), f, tilt)[0] - 0.2 + over * v * (0.3 + 0.7 * round(t))]; }, (_, v) => 0.3 + (v > 0.2 && v < 0.8 ? 1.5 * puff : v <= 0.2 ? 1.1 * puff : 0), (_, v) => (v > 0.8 ? 0.8 : 1), skin);
      sheet(9, 3, (t, v) => { const u = eyeAt(t) * 1.02; return [x(u), lids(Math.max(-1, Math.min(1, u)), f, tilt)[1] + 0.2 - 2.4 * (1 - v) * (0.3 + 0.7 * round(t))]; }, (_, v) => 0.25 + (v > 0.2 ? 0.8 * puff : 0), () => 1, skin);
    }
    if (top - low > 4.5 && (painted || s.look === 'roman' || s.look === 'portrait')) {
      // The iris under the lid: painted, or a drilled ring's shade.
      const o = placed(at, side * 31.2, 0.2), r = Math.min(5.4, (top - low) * 0.55);
      cast.as(painted ? dark : skin, () => { cast.put([o[0], o[1], Math.max(o[2], net(o[0], o[1])) + 1.9], I3, 1, () => { cast.turnFlat(r, 9, painted ? 1 : 0.42); }); });
    }
    // The brow: a drawn arch on a painted face, a fine edge on an eastern one.
    if (painted || asian) sheet(8, 2, (t, v) => { const u = side < 0 ? 1 - t : t; return [side * (11 + 42 * u), f.browAt - 3 + 8 * Math.sin(u * 2.5) - 5 * u + (v < 0.5 ? (painted ? -1.6 : -0.8) : painted ? 2 : 0.8)]; }, () => 0.4, (_, v) => (painted ? 0.9 : v < 0.5 ? 0.72 : 0.6), painted ? dark : skin);
  }
  // The lips roll out from the dark line between them.
  const half = 27.6 * f.mouthWide * 0.97, n = crowd ? 7 : 13, m = crowd ? 2 : 4, full = 0.7 + 0.9 * f.lips, red = painted && lips ? lips : lips ?? skin, roll = (t: number, v: number): number => 0.35 + full * Math.max(0, 1 - (2 * t - 1) ** 2) ** 0.5 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v)), dim = (v: number): number => (v < 0.05 ? 0.36 : v < 0.4 ? 0.88 : 1);
  sheet(n, m, (t, v) => { const w = (2 * t - 1) * half, [line, up] = lipsAt(w, f); return [w, line + v * (up + 0.4)]; }, roll, (_, v) => dim(v), red);
  sheet(n, m, (t, v) => { const w = (2 * t - 1) * half, [line, , down] = lipsAt(w, f); return [w, line - (1 - v) * (down + 0.4)]; }, (t, v) => roll(t, 1 - v), (_, v) => dim(1 - v), red);
}

/** The face from the crown to the throat, and its ears. `fine` is for a head seen as large as life; `rooted` goes on down to the collar bones, into a body; `small` is a statuette's; `lit` turns its light where the neck runs into a body. */
export function face(cast: Cast, s: HeadSpec, paints: HeadPaints, fine: boolean, rooted = false, small = false, lit?: (p: V3, n: V3) => V3): void {
  const at = surfaceOf(s), f = faceOf(s), crowd = cast.fine < 0.42, rows = [...(crowd ? CROWD : fine ? FINE : small ? SMALL : PLAINER), ...(rooted ? [60.6, 62, 63, 63.5] : [])].filter((r) => s.mask !== true || r < 56), cols = crowd ? 18 : Math.round((fine ? 50 : small ? 26 : 34) * Math.max(0.7, cast.fine)), tints: Tints = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  // Columns stand closer over the face than behind it.
  const turnAt = (j: number): number => { const t = j / cols; return ((t - 0.055 * Math.sin(2 * Math.PI * t)) % 1 + 1) % 1; };
  const rowAt = (i: number): number => {
    const k = Math.min(rows.length - 2, Math.floor(i));
    return (rows[k] ?? 0) + ((rows[k + 1] ?? 0) - (rows[k] ?? 0)) * (i - k);
  };
  cast.lattice(rows.length, cols, (i, j) => at(rowAt(i), turnAt(j)), {
    wrap: true, down: true,
    // The scalp is under the hair, or bare: neither needs a look at the features.
    // Eyes and lips are laid over it; of the rest only the nostrils and the creases beside the nose are dark.
    shade: (_, __, p) => (p[1] > -40 || p[1] < -58 || p[2] < 40 ? 1 : clamp(0.4 + 0.6 * tint(p[0], p[1], p[2], f, 0.6, tints).shade, 0.4, 1)),
    // Into a body the neck dives, and takes its light.
    ...(lit ? { slope: (_: number, __: number, p: V3, n: V3): V3 => lit(p, n), sink: (_: number, __: number, p: V3): number => 20 * smooth(-112, -148, p[1]) } : {}),
  });
  // A group can have fewer rows than a single face. Fit the eyes and lips to that same coarser mesh.
  const high = cast.span(rows.length, 4), around = cast.span(cols, 6);
  const net = netOf(high, around, (i, j) => at(rowAt(i * (rows.length - 1) / (high - 1)), turnAt(((j + around) % around) * cols / around)));
  drawn(cast, at, net, s, f, paints);
  for (const side of [-1, 1]) ear(cast, side, s, f, fine);
}

/** An ear: a dished leaf with a rolled rim on the side of the head; a long one hangs to the jaw. */
function ear(cast: Cast, side: number, s: HeadSpec, f: Face, fine: boolean): void {
  const cols = fine ? 18 : cast.fine < 0.42 ? 8 : 12, rows = fine ? 5 : 3, long = s.longEars === true ? 1 : 0, rings = fine ? [0, 0.34, 0.62, 0.84, 1] : [0, 0.6, 1];
  cast.lattice(rows, cols, (i, j) => {
    const a = (j / cols) * 2 * Math.PI, k = Math.min(rows - 2, Math.floor(i)), r = (rings[k] ?? 0) + ((rings[k + 1] ?? 1) - (rings[k] ?? 0)) * (i - k), c = Math.cos(a), sn = Math.sin(a);
    const lobe = Math.max(0, -sn) ** 2, rx = c * (sn > 0 ? 17 : 14 - 5 * lobe) * (c < 0 ? 1.15 : 0.85), ry = sn * (28 + long * (sn < 0 ? 36 : 2));
    const rim = (4.4 - 2.2 * lobe) * bell((r - 0.86) / 0.16) - 5.5 * bell(r / 0.4) * (1 - 0.7 * long * lobe) + 2.4 * bell((r - 0.52) / 0.14) * (c < 0.3 ? 1 : 0.3), off = 7 + rim - (r > 0.95 ? 3 : 0) - 5 * Math.max(0, c) * r;
    const ahead = rx * r, up = ry * r;
    return [side * (70.5 * f.wide + off * 0.91 - ahead * 0.41), -17 + up * 0.98 + ahead * 0.2, -20 + ahead * 0.91 + off * 0.25 - up * 0.2];
  }, { wrap: true, flip: side < 0, shade: (i, j) => 1 - 0.45 * bell(i / rows / 0.3) * (Math.cos((j / cols) * 6.283) > -0.6 ? 1 : 0.7) });
}

/** How far down each side of the head hair grows: the face's row by the degrees round from its middle, `high` for a high forehead. */
const LINE: readonly (readonly [number, number])[] = [[0, 11.4], [24, 11.8], [42, 14.4], [54, 19], [64, 25.4], [72, 25], [80, 20.4], [98, 19.4], [110, 24], [119, 33], [136, 41], [180, 44.5]];
/** `low` lets the hair fall over the ears. */
export function hairline(turn: number, high = 0, low = 0): number {
  const t = Math.abs(turn > 0.5 ? 1 - turn : turn), deg = (angleOf(t) * 180) / Math.PI;
  let k = 0;
  while (k < LINE.length - 2 && (LINE[k + 1]?.[0] ?? 180) < deg) k += 1;
  const a = LINE[k] ?? [0, 0], b = LINE[k + 1] ?? [180, 0];
  return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], deg) - high * smooth(60, 20, deg) + low * smooth(58, 84, deg) * smooth(128, 112, deg);
}
