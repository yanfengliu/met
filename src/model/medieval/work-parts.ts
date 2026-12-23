/** What the works of ./works.ts are drawn from: their metals and stones, small shapes, and people in relief or in the round. */
import { Matrix4 } from '../collection/armour/vec.js';
import { tone } from './pen.js';
import type { P2, P3, Pen, Tone } from './pen.js';
import { PATTERN, stuff } from './tones.js';

export interface Size { readonly w: number; readonly h: number; readonly d: number }
/** Draws a work at its size in its own frame: the middle of its foot at 0, its front toward +Z. `colour` is the record's. */
export type Draw = (pen: Pen, size: Size, colour: string) => void;

export const GOLD = tone('#f6d980', 0.22, 1);
export const GILT = tone('#e4c272', 0.33, 0.9);
export const SILVER = tone('#d3d1ca', 0.3, 1);
export const BRONZE = tone('#a8824a', 0.38, 0.85);
export const VERDIGRIS = tone('#5b5d4a', 0.62, 0.45);
export const IRON = tone('#46423f', 0.55, 0.6);
export const IVORY = stuff('#e6d6b4', 0.45, 'plaster');
export const BLUE = stuff('#24519f', 0.24, 'plaster');
export const TURQUOISE = stuff('#3f9aa0', 0.24, 'plaster');
export const RED = stuff('#a3241f', 0.3, 'plaster');
export const GREEN = stuff('#2f7a4a', 0.3, 'plaster');
export const FLESH = stuff('#d9a982', 0.6, 'plaster');
export const HAIR = stuff('#5a3a22', 0.7, 'plaster');
export const PARCHMENT = stuff('#e8d9b8', 0.75, 'plaster');
export const INK = stuff('#3a2a20', 0.8, 'plaster');
export const LEATHER = stuff('#5b2d1c', 0.5, 'wood');
export const WOOD = stuff('#6b4326', 0.5, 'wood');
export const MOUNT = stuff('#e4ded0', 0.7, 'plaster');
export const GLASS = stuff('#b9cfae', 0.08, 'clear');

/** A place within a work, turned about the upright, then leant back from its foot. */
export const put = (x: number, y: number, z: number, turn = 0, lean = 0, scale = 1): Matrix4 =>
  new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(-lean)).multiply(new Matrix4().makeScale(scale, scale, scale));
/** Lays what is drawn upright about +Y on its back, its top toward +Z. */
export const facingUs = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(Math.PI / 2));

/** Turns what stands out toward +Z to stand up instead. */
export const facingUp = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(-Math.PI / 2));

/** A flat patch that looks to +Z, its corners counter-clockwise. */
export const patch = (pen: Pen, points: readonly P2[], z: number): void => { pen.face(points.map(([x, y]): P3 => [x, y, z])); };
export const plate = (pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number): void => { patch(pen, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z); };
export const round = (x: number, y: number, rx: number, ry: number, n: number, from = 0): P2[] => Array.from({ length: n }, (_, k): P2 => { const a = from + (2 * Math.PI * k) / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });

/** A boss that stands out toward +Z, `n` faces round its point. */
export function boss(pen: Pen, x: number, y: number, z: number, rx: number, ry: number, rise: number, n = 6): void {
  const ring = round(x, y, rx, ry, n);
  ring.forEach((a, k) => { const b = ring[(k + 1) % n] ?? a; pen.face([[a[0], a[1], z], [b[0], b[1], z], [x, y, z + rise]]); });
}
export const ball = (pen: Pen, x: number, y: number, z: number, r: number, sides = 6): void => {
  pen.with(put(x, y, z), () => { pen.lathe([[0, -r], [0.9 * r, -0.45 * r], [0.9 * r, 0.45 * r], [0, r]], sides, 100); });
};
/** A ring in the plane of the front, `sides` faces round its bar; with three of them it is a ridge on a surface, and has no back. */
export function hoop(pen: Pen, x: number, y: number, z: number, rx: number, ry: number, bar: number, n = 10, sides = 4): void {
  if (sides > 3) { pen.tube(round(x, y, rx, ry, n).map(([a, b]): P3 => [a, b, z]), bar, sides, true); return; }
  const [out, top, within] = [round(x, y, rx + bar, ry + bar, n), round(x, y, rx, ry, n), round(x, y, rx - bar, ry - bar, n)];
  const at = (ring: readonly P2[], k: number, lift: number): P3 => { const [a, b] = ring[k % n] ?? [0, 0]; return [a, b, z + lift]; };
  for (let k = 0; k < n; k += 1) {
    pen.face([at(out, k, 0), at(out, k + 1, 0), at(top, k + 1, bar), at(top, k, bar)]);
    pen.face([at(top, k, bar), at(top, k + 1, bar), at(within, k + 1, 0), at(within, k, 0)]);
  }
}

/** A mound with a given outline, counter-clockwise, that rises to one point. */
export function mound(pen: Pen, outline: readonly P2[], [x, y]: P2, z: number, rise: number): void {
  outline.forEach((a, k) => { const b = outline[(k + 1) % outline.length] ?? a; pen.face([[a[0], a[1], z], [b[0], b[1], z], [x, y, z + rise]]); });
}

/** A person a few centimetres high in low relief: a ridged robe, a head, and if one is given a halo. */
export function mini(pen: Pen, x: number, y: number, z: number, h: number, robe: Tone, flesh: Tone, halo?: Tone, wide = 1): void {
  const w = 0.17 * h * wide, rise = 0.07 * h;
  if (halo) { pen.use(halo); patch(pen, round(x, y + 0.87 * h, 0.12 * h, 0.12 * h, 8), z + 0.3 * rise); }
  pen.use(robe);
  pen.face([[x - w, y, z], [x, y, z + rise], [x, y + 0.76 * h, z + rise], [x - 0.8 * w, y + 0.66 * h, z]]);
  pen.face([[x, y, z + rise], [x + w, y, z], [x + 0.8 * w, y + 0.66 * h, z], [x, y + 0.76 * h, z + rise]]);
  pen.use(flesh);
  boss(pen, x, y + 0.87 * h, z + 0.3 * rise, 0.075 * h, 0.1 * h, rise, 5);
}

/** A row of them, robes by turns, with a small sway in height. */
export function crowd(pen: Pen, x0: number, x1: number, y: number, z: number, h: number, count: number, robes: readonly Tone[], flesh: Tone, halo?: Tone): void {
  // Every other one half a millimetre out: they overlap.
  for (let k = 0; k < count; k += 1) mini(pen, x0 + ((x1 - x0) * (k + 0.5)) / count, y, z + 0.0005 * (k % 2), h * (1 - 0.07 * ((k * 0.618) % 1)), robes[k % robes.length] ?? flesh, flesh, k % 2 === 0 ? halo : undefined, 0.85 + 0.3 * ((k * 0.382) % 1));
}

export interface Person {
  readonly h: number;
  readonly robe: Tone;
  readonly flesh: Tone;
  readonly hair?: Tone;
  /** Only the front half, for a relief. */
  readonly half?: boolean;
  readonly wide?: number;
  readonly arms?: 'folded' | 'out' | 'none';
  /** A veil over the head and down to the shoulders, in the robe's colour. */
  readonly veil?: boolean;
}
const BODY: readonly P2[] = [[0.145, 0.1], [0.125, 0.09], [0.115, 0.082], [0.132, 0.085], [0.104, 0.068], [0.04, 0.04]];
const LEVEL = [0, 0.36, 0.57, 0.73, 0.815, 0.865] as const;

/** Eyes, a mouth and a nose for a face as large as life, laid on its skull: an ellipsoid `r` wide whose middle stands `dz` before the body's. */
function features(pen: Pen, h: number, r: number, dz: number): void {
  const on = (x: number, y: number, lift = 0.0012): P3 => [x * h, (0.925 + y) * h, (dz + 1.1 * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2 - (y / (1.25 * r)) ** 2)) + lift) * h];
  const [top, tip, left, right] = [on(0, 0.016), on(0, -0.009, 0.0135), on(-0.0105, -0.0125), on(0.0105, -0.0125)];
  for (const side of [[top, left, tip], [top, tip, right], [left, right, tip]]) pen.face(side);
  pen.use(stuff('#6a5236', 0.7, 'plaster'));
  for (const s of [-1, 1]) { const eye = [on(s * 0.007, 0.008), on(s * 0.028, 0.01), on(s * 0.026, 0.0175), on(s * 0.008, 0.018)]; pen.face(s > 0 ? eye : eye.reverse()); }
  pen.face([on(-0.012, -0.029), on(0.012, -0.029), on(0.011, -0.0235), on(-0.011, -0.0235)]);
}

/** A standing person in a robe with folds, the front half of one for a relief. */
export function person(pen: Pen, at: Matrix4, { h, robe, flesh, hair = robe, half = false, wide = 1, arms = 'folded', veil = false }: Person): void {
  pen.with(at, () => {
    const sides = half ? 6 : 10;
    const turn = half ? Math.PI / sides : (2 * Math.PI) / sides;
    pen.use(robe).skin(sides, 5, (i, j) => {
      const [rx, rz] = BODY[j] ?? [0, 0];
      const fold = j < 3 && i % 2 === 1 ? 1.16 : 1;
      return [rx * wide * h * fold * Math.cos(turn * i), (LEVEL[j] ?? 0) * h, rz * h * fold * Math.sin(turn * i)];
    }, true);
    const skull = (r: number, y0: number, dz: number, from: number, rows: number): void => {
      pen.skin(half ? 4 : 7, rows, (i, j) => {
        const [a, b] = [(half ? Math.PI / 4 : (2 * Math.PI) / 7) * i, from + ((Math.PI / 2 - from) * j) / rows];
        return [r * h * Math.cos(b) * Math.cos(a), y0 * h + 1.25 * r * h * Math.sin(b), dz * h + 1.1 * r * h * Math.cos(b) * Math.sin(a)];
      }, true);
    };
    pen.use(flesh);
    const [r, dz] = veil ? [0.05, 0.03] : [0.055, 0.012];
    skull(r, 0.925, dz, -1.2, 3);
    if (h > 1) features(pen, h, r, dz);
    pen.use(veil ? robe : hair);
    if (veil) skull(0.068, 0.915, -0.004, -1.35, 3);
    else skull(0.061, 0.932, -0.006, half ? 0.35 : 0.1, 2);
    // Hanging folds are wider than an arm: sleeves are smooth, as dark as the folds are on the whole.
    const folds = robe.metal === PATTERN.draped / 255 || robe.metal === PATTERN.pleated / 255;
    const sleeve = folds ? { rgb: [0.86 * robe.rgb[0], 0.86 * robe.rgb[1], 0.86 * robe.rgb[2]] as const, rough: robe.rough, metal: PATTERN.plaster / 255 } : robe;
    if (arms === 'folded') { pen.use(flesh); boss(pen, 0, 0.66 * h, 0.108 * h, 0.042 * h, 0.036 * h, 0.028 * h, 6); }
    if (arms !== 'none') pen.twin(() => {
      const elbow: P3 = arms === 'out' ? [0.26 * h * wide, 0.8 * h, 0.03 * h] : [0.122 * h * wide, 0.6 * h, 0.035 * h];
      const hand: P3 = arms === 'out' ? [0.4 * h * wide, 0.86 * h, 0.03 * h] : [0.018 * h, 0.655 * h, 0.105 * h];
      pen.use(sleeve).tube([[0.098 * h * wide, 0.785 * h, 0], elbow, hand], [0.036 * h, 0.046 * h, 0.03 * h], h > 1 ? 5 : 3);
    });
  });
}

/** Longitudes from the nose round to the nape, and the head's levels from its chin up: close together where the features are. */
const TURNS = [0, 0.2, 0.42, 0.75, 1.1, 1.55, 2.2, Math.PI] as const;
const RISES = [0, 0.05, 0.12, 0.2, 0.25, 0.3, 0.36, 0.45, 0.54, 0.62, 0.72, 0.84, 0.95, 1] as const;
/** The same for a head no longer than a hand. */
const FEW_TURNS = [0, 0.24, 0.6, 1.25, 2.1, Math.PI] as const;
const FEW_RISES = [0, 0.1, 0.22, 0.34, 0.54, 0.66, 0.84, 1] as const;
const hill = (v: number, at: number, wide: number): number => Math.exp(-(((v - at) / wide) ** 2));

export interface Face {
  readonly flesh: Tone;
  readonly hair: Tone;
  readonly beard?: Tone;
  readonly lips?: Tone;
  readonly eyes?: Tone;
  /** How much wider than the skull the hair stands, in head heights. */
  readonly full?: number;
}
/** A carved head `h` high from its chin to its crown, about the middle of its neck, with a neck below it `neck` long. */
export function head(pen: Pen, h: number, neck: number, { flesh, hair, beard = flesh, lips = flesh, eyes = flesh, full = 0.05 }: Face): void {
  const [turns, rises] = h < 0.17 ? [FEW_TURNS, FEW_RISES] : [TURNS, RISES];
  const columns = [...turns.slice(1).map((a) => -a).reverse(), ...turns];
  const covered = (a: number, t: number): boolean => t > 0.8 - 0.05 * Math.cos(6 * a) || (Math.abs(a) > 1.3 && t > 0.2);
  const at = (i: number, j: number): P3 => {
    const [a, t] = [columns[i] ?? 0, rises[j] ?? 0];
    const b = Math.abs(a), up = 2 * t - 1;
    let r = Math.sqrt(Math.max(0.002, 1 - 0.96 * up * up)) * (t < 0.45 ? 0.74 + 0.58 * t : 1);
    // Nose, brow, eyes, lips and chin.
    r += 0.3 * hill(b, 0, 0.17) * (t > 0.32 && t < 0.62 ? (0.66 - t) * 3 : 0) + 0.06 * hill(t, 0.64, 0.06) * hill(b, 0.35, 0.4) - 0.1 * hill(t, 0.55, 0.05) * hill(b, 0.44, 0.2);
    r += 0.07 * hill(b, 0, 0.25) * (hill(t, 0.25, 0.035) + 1.3 * hill(t, 0.08, 0.07));
    if (covered(a, t)) r += full * 2.1 + 0.03 * Math.cos(9 * a);
    return [0.36 * h * r * Math.sin(a), h * t, 0.45 * h * r * Math.cos(a) - 0.02 * h];
  };
  pen.with(put(0, neck, 0), () => {
    pen.use(flesh).skin(columns.length - 1, rises.length - 1, at, false, (i, j) => {
      const [a, t] = [columns[i] ?? 0, rises[j] ?? 0];
      const b = Math.abs(a);
      pen.use(covered(a, t) ? hair : t < 0.3 && b < 1.3 && !(b < 0.3 && t > 0.21) ? beard : t > 0.21 && t < 0.29 && b < 0.3 ? lips : t === 0.54 && b > 0.3 && b < 0.6 ? eyes : flesh);
      return [0, 0];
    });
  });
  pen.use(flesh);
  if (neck > 0) pen.lathe([[0.25 * h, 0], [0.21 * h, neck * 0.5], [0.22 * h, neck + 0.2 * h]], 10, 80);
  pen.twin(() => { pen.use(flesh); pen.with(put(0.37 * h, neck + 0.42 * h, -0.02 * h, 0.5), () => { pen.box(0, 0, -0.07 * h, 0.04 * h, 0.19 * h, 0.06 * h, 'x'); }); });
}

/** A pointed or round arch's outline from its left foot over to its right, for frames and panels. */
export const lancet = (x: number, y: number, half: number, spring: number, rise: number, n = 5): P2[] => {
  const side = Array.from({ length: n + 1 }, (_, k): P2 => { const t = k / n; return [half * (1 - t ** 1.7), spring + rise * t ** 0.75]; });
  return [[x - half, y], ...side.map(([a, b]): P2 => [x - a, b]), ...side.slice(0, -1).reverse().map(([a, b]): P2 => [x + a, b]), [x + half, y]];
};
