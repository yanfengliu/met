/**
 * Where clothes have too much cloth, and in which direction (./folds.ts): a sleeve is longer than the arm that hangs in it, a shirt is cut for arms held out and bunches in front of the armpit when they come down,
 * trousers are cut for legs that sit and walk. Looked at on people in photographs of the museum's roof and hall (45 in docs/research/exterior-images.md, P2 in docs/research/interior-images.md); the shares are choices.
 */
import { valueNoise } from '../../model/lib/organic.js';
import { B, RIGHT_LEG } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import type { Body } from '../body/form.js';
import { smooth } from './cut.js';
import type { Folding, Plan, Spare } from './folds.js';

/** Shares of spare cloth, 0.1 for a tenth too long. */
export interface TopFolds {
  /** Round the front and the back of the armpit, along the upper arm, at the elbow and above the cuff. */
  readonly armpit: number;
  readonly sleeve: number;
  readonly elbow: number;
  readonly cuff: number;
  /** Down the trunk, where it sits on the hips, and round it, where it hangs from chest and shoulder blades. */
  readonly sag: number;
  readonly drape: number;
  /** Round the waist over and under a belt that draws it in. */
  readonly gather?: number;
  /** Metres a fold stands over the cloth and lies under it, and how much of that the narrow ones do; metres between two wide ones and between two narrow ones; how round they are (./folds.ts). */
  readonly high: number;
  readonly low: number;
  readonly narrow: number;
  readonly wide: number;
  readonly fine: number;
  readonly stiff: number;
}

/** What thick, thin and crisp cloth do. */
const JERSEY: TopFolds = { armpit: 0.3, sleeve: 0.18, elbow: 0.2, cuff: 0.2, sag: 0.13, drape: 0.14, high: 0.015, low: 0.0015, narrow: 0.6, wide: 0.085, fine: 0.034, stiff: 0.35 };
const FLEECE: TopFolds = { armpit: 0.28, sleeve: 0.22, elbow: 0.28, cuff: 0.3, sag: 0.17, drape: 0.08, high: 0.017, low: 0.0015, narrow: 0.36, wide: 0.105, fine: 0.045, stiff: 0.8 };
const POPLIN: TopFolds = { armpit: 0.28, sleeve: 0.2, elbow: 0.28, cuff: 0.24, sag: 0.09, drape: 0.13, high: 0.012, low: 0.0015, narrow: 0.55, wide: 0.085, fine: 0.032, stiff: 0.25 };
const CANVAS: TopFolds = { armpit: 0.28, sleeve: 0.18, elbow: 0.3, cuff: 0.22, sag: 0.07, drape: 0.06, high: 0.014, low: 0.0015, narrow: 0.4, wide: 0.1, fine: 0.042, stiff: 0.6 };
export const TOP_FOLDS = {
  teeM: JERSEY, underM: { ...JERSEY, high: 0.01, low: 0.0015 }, teeW: { ...JERSEY, high: 0.0125 }, tuckedW: { ...JERSEY, sag: 0.16 }, underW: { ...JERSEY, high: 0.0085, low: 0.0015 },
  shirtM: POPLIN, shirtW: POPLIN, sweatM: FLEECE, hoodieM: FLEECE, knitW: { ...FLEECE, high: 0.011, low: 0.0015, wide: 0.09, stiff: 0.7 },
  jacketM: CANVAS, jacketW: CANVAS, trenchW: { ...CANVAS, drape: 0.1, gather: 0.9, wide: 0.08, stiff: 0.5 }, dressW: { ...JERSEY, drape: 0.13, high: 0.01, fine: 0.034, stiff: 0.35 },
} as const;

/** A patch-work factor round 1: no garment is spare evenly. */
const patches = (seed: number, size: number): ((p: V3) => number) => (p) => Math.max(0.1, 1 + 1.1 * (valueNoise(p[0] / size, p[1] / size, p[2] / size, seed) * 2 - 1));

const toward = (a: V3, b: V3): V3 => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, l = Math.hypot(d[0], d[1], d[2]) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
};

/** Spare along `way`, turned within the cloth by `angle`: folds of a sleeve wind round it. */
function turned(into: Spare, share: number, way: V3, n: V3, angle: number): void {
  const c = Math.cos(angle), s = Math.sin(angle);
  into.along(share, way[0] * c + (n[1] * way[2] - n[2] * way[1]) * s, way[1] * c + (n[2] * way[0] - n[0] * way[2]) * s, way[2] * c + (n[0] * way[1] - n[1] * way[0]) * s);
}

/** Folds that run out from `at` like the ribs of a fan: spare round it. */
function fan(into: Spare, share: number, at: V3, p: V3, n: V3): void {
  const x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2];
  into.along(share, n[1] * z - n[2] * y, n[2] * x - n[0] * z, n[0] * y - n[1] * x);
}

export interface TopShape {
  /** The hem's height, the cuff's place along the arm, and half the width of the trunk under the arms. */
  readonly bottom: number;
  readonly sleeve: number;
  readonly girth: number;
  /** Half the neckline's width, and metres of ribbing or a tucked edge at the hem and the cuffs, where nothing folds. */
  readonly neck: number;
  readonly grip: readonly [hem: number, cuff: number];
  readonly seed: number;
}

export function topFolds(body: Body, f: TopFolds, { bottom, sleeve, girth, neck, grip, seed }: TopShape): Folding {
  const p0 = body.joints.p, at = (j: number): V3 => p0[j] ?? [0, 0, 0], here = patches(seed * 7 + 1, 0.11), twist = patches(seed * 7 + 2, 0.16);
  const arms = [0, 4].map((o) => {
    const a = at(B.arm + o), e = at(B.forearm + o), w = at(B.hand + o);
    return { a, e, upper: Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]), one: toward(a, e), two: toward(e, w), side: o === 0 ? 1 : -1 };
  });
  const chest = body.armpit - 0.05, waist = Math.max(bottom, body.waist - 0.06);
  const plan: Plan = (p, n, into) => {
    const arm = arms[p[0] >= 0 ? 0 : 1], many = here(p);
    if (arm === undefined) return;
    [into.high, into.low, into.narrow] = [f.high, f.low, f.narrow];
    const { a, e, upper, one, two, side } = arm;
    const s1 = (p[0] - a[0]) * one[0] + (p[1] - a[1]) * one[1] + (p[2] - a[2]) * one[2], s = s1 < upper ? s1 : upper + (p[0] - e[0]) * two[0] + (p[1] - e[1]) * two[1] + (p[2] - e[2]) * two[2];
    const onArm = smooth(0.09, 0.15, s) * (Math.abs(p[0]) > girth + 0.004 ? 1 : 0), wind = (twist(p) - 1) * 0.75;
    if (onArm > 0) {
      const inside = 0.5 + 0.5 * n[2], elbow = Math.exp(-(((s - upper + 0.01) / 0.055) ** 2)), cuff = smooth(sleeve - 0.17, sleeve - 0.05, s) * (sleeve > upper + 0.1 ? 1 : 0.35);
      turned(into, onArm * many * (f.sleeve + f.elbow * elbow * (0.35 + inside) + f.cuff * cuff), s1 < upper ? one : two, n, wind);
    }
    // Before the armpit and behind it, folds run up over the chest and out into the sleeve.
    for (const face of [1, -1]) {
      const pit: V3 = [side * (girth + 0.004), body.armpit + 0.004, face * 0.045], d = Math.hypot(p[0] - pit[0], p[1] - pit[1], p[2] - pit[2]);
      if (n[2] * face < -0.2) continue;
      fan(into, f.armpit * Math.min(1.6, 0.4 + 0.7 * many) * smooth(0.012, 0.035, d) * Math.exp(-((d / 0.13) ** 2)), pit, p, n);
    }
    const low = 1 - smooth(chest - 0.06, chest + 0.03, p[1]), trunk = 1 - onArm;
    if (trunk > 0 && low > 0) {
      // Below the chest folds run down from the armpit toward the middle, where they hang straight; over the hips, where the cloth sits on itself, they turn to lie round the waist, askew.
      const sits = Math.exp(-(((p[1] - waist) / 0.075) ** 2)) * f.sag / (f.sag + 0.35 * f.drape), mid = Math.exp(-((p[0] / 0.07) ** 2)), x = p[0] - side * (girth + 0.02), y = p[1] - body.armpit - 0.03, l = Math.hypot(x, y) || 1;
      const angle = (wind * 0.9) * (0.5 + sits), cx = ((x / l) * (1 - mid)) * (1 - sits) - side * sits, cy = ((y / l) * (1 - mid) - mid) * (1 - sits);
      const [ax, ay] = [cx * Math.cos(angle) - cy * Math.sin(angle), cx * Math.sin(angle) + cy * Math.cos(angle)], along: V3 = [ax * n[2], ay, -ax * n[0]];
      into.along(trunk * low * (0.3 + 0.7 * many) * (f.drape * (1 - sits) + f.sag * sits), n[1] * along[2] - n[2] * along[1], n[2] * along[0] - n[0] * along[2], n[0] * along[1] - n[1] * along[0]);
    }
    let held = 1;
    if (f.gather !== undefined && trunk > 0) {
      // Gathers start at the belt's edges, some long and some short; under the belt itself the coat is pressed flat.
      const off = Math.abs(p[1] - body.waist + 0.005) - 0.022, long = 0.05 + 0.05 * many;
      const near = trunk * (off > 0 ? Math.exp(-((off / long) ** 2)) : 0);
      into.along(near * f.gather * (0.35 + 0.65 * many), n[2], 0, -n[0]);
      // They stand close together.
      into.narrow += near * (0.8 - f.narrow);
      held = 1 - trunk * (1 - smooth(-0.004, 0.02, off));
    }
    // On the shoulders and the chest it lies close.
    const free = Math.max(low, onArm, smooth(0.13, 0.05, Math.hypot(Math.abs(p[0]) - girth, p[1] - body.armpit)));
    const loose = (0.35 + 0.65 * free) * smooth(neck + 0.008, neck + 0.045, Math.hypot(p[0], p[2] + 0.016)) * (onArm > 0 ? 1 - smooth(sleeve - grip[1] - 0.02, sleeve - grip[1], s) * (grip[1] > 0 ? 1 : 0.5) : 1 - (1 - smooth(bottom + grip[0], bottom + grip[0] + 0.02, p[1])) * (grip[0] > 0 ? 1 : 0.5));
    into.high *= loose * held;
    into.low *= loose * held;
  };
  return { plan, seed, wide: f.wide, fine: f.fine, stiff: f.stiff };
}

/** Shares of spare cloth of a pair of trousers. */
export interface TrouserFolds {
  /** Out from the crotch in front, under the seat behind, in the hollow of the knee, along the shin and over the shoe; and round the leg, for wide ones that hang. */
  readonly crotch: number;
  readonly seat: number;
  readonly knee: number;
  readonly shin: number;
  readonly hem: number;
  readonly drape: number;
  readonly high: number;
  readonly low: number;
  readonly narrow: number;
  readonly wide: number;
  readonly fine: number;
  readonly stiff: number;
}
const DENIM: TrouserFolds = { crotch: 0.22, seat: 0.22, knee: 0.26, shin: 0.12, hem: 0.34, drape: 0.02, high: 0.009, low: 0.0015, narrow: 0.5, wide: 0.075, fine: 0.036, stiff: 0.55 };
const TWILL: TrouserFolds = { crotch: 0.22, seat: 0.22, knee: 0.22, shin: 0.12, hem: 0.28, drape: 0.04, high: 0.01, low: 0.0015, narrow: 0.48, wide: 0.085, fine: 0.036, stiff: 0.4 };
export const TROUSER_FOLDS = {
  jeansM: DENIM, jeansW: { ...DENIM, high: 0.0065, low: 0.0015, wide: 0.06, fine: 0.032 }, chinosM: TWILL, shortsM: { ...TWILL, drape: 0.09 }, wideW: { ...TWILL, shin: 0.05, hem: 0.08, drape: 0.14, high: 0.013, stiff: 0.35 },
} as const;

export function trouserFolds(body: Body, f: TrouserFolds, { rise, bottom, seed }: { readonly rise: number; readonly bottom: number; readonly seed: number }): Folding {
  const p0 = body.joints.p, at = (j: number): V3 => p0[j] ?? [0, 0, 0], here = patches(seed * 7 + 3, 0.12), twist = patches(seed * 7 + 4, 0.15);
  const legs = [0, RIGHT_LEG].map((o) => {
    const hip = at(B.thigh + o), knee = at(B.shin + o), foot = at(B.foot + o);
    return { knee, one: toward(hip, knee), two: toward(knee, foot) };
  });
  const plan: Plan = (p, n, into) => {
    const leg = legs[p[0] >= 0 ? 0 : 1], many = here(p), wind = (twist(p) - 1) * 0.6;
    if (leg === undefined) return;
    [into.high, into.low, into.narrow] = [f.high, f.low, f.narrow];
    const { knee, one, two } = leg, way = p[1] > knee[1] ? one : two, below = knee[1] - p[1], fork: V3 = [0, body.crotch - 0.005, n[2] >= 0 ? 0.075 : -0.07], d = Math.hypot(p[0], p[1] - fork[1], p[2] - fork[2]);
    if (n[2] > -0.3) fan(into, f.crotch * Math.min(1.5, 0.5 + 0.6 * many) * smooth(0.02, 0.05, d) * Math.exp(-((d / 0.15) ** 2)), fork, p, n);
    const thigh = smooth(body.crotch + 0.02, body.crotch - 0.05, p[1]), behind = smooth(0.1, 0.8, -n[2]);
    turned(into, f.seat * many * behind * Math.exp(-(((p[1] - body.crotch + 0.05) / 0.05) ** 2)), way, n, wind);
    turned(into, many * (f.knee * Math.exp(-((below / 0.07) ** 2)) * (0.25 + 0.9 * behind) + f.shin * smooth(-0.02, 0.1, below) + 0.35 * f.shin * thigh + f.hem * smooth(bottom + 0.17, bottom + 0.05, p[1])), way, n, wind);
    into.along(f.drape * thigh * here([p[0] + 3, p[1] * 0.3, p[2]]), n[2], 0, -n[0]);
    // A top hangs close over the hips.
    const free = Math.min(Math.max(0.3, thigh, Math.exp(-((d / 0.15) ** 2))), 0.25 + 0.75 * smooth(body.crotch + 0.09, body.crotch + 0.02, p[1])) * smooth(rise - 0.04, rise - 0.07, p[1]);
    // Cut a little long, the leg breaks over the instep: the folds above the shoe are the deepest, most of all in front.
    const breaks = 1 + f.hem * 4.5 * (0.55 + 0.45 * n[2]) * smooth(bottom + 0.15, bottom + 0.06, p[1]);
    into.high *= free * breaks;
    into.low *= free;
  };
  return { plan, seed: seed + 40, wide: f.wide, fine: f.fine, stiff: f.stiff };
}

/** A skirt hangs in folds of its own; these are the shallow ones between them. */
export function skirtFolds(body: Body, drape: number, seed: number): Folding {
  const here = patches(seed * 7 + 5, 0.12);
  const plan: Plan = (p, n, into) => {
    const free = smooth(body.crotch + 0.12, body.crotch - 0.02, p[1]);
    [into.high, into.low, into.narrow] = [0.006 * free, 0.003 * free, 0.5];
    into.along(drape * free * here([p[0], p[1] * 0.3, p[2]]), n[2], 0, -n[0]);
    into.along(0.02 * here(p) * (1 - free), 0, 1, 0);
  };
  return { plan, seed: seed + 60, wide: 0.07, fine: 0.03, stiff: 0.4 };
}
