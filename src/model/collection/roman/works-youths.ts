/** The Petrie Court's two standing youths, after The Met's photographs of each (docs/research/interior-images.md #126). Worker-safe. */
import { Field } from '../sculpture/field.js';
import { basisFrom, noise } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { chain, fur, oval, rod, slab, stump } from './bits.js';
import { body } from './body.js';
import { roll, sheet } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head } from './head.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1], BACK: V3 = [0, 0, -1];

/** 2003.21.2: Canova's Paris in his Phrygian cap, one hand behind his hip, the other elbow on a tall stump his cloak and crook are left on. */
export function paris(): Work {
  const f = new Field();
  slab(f, 0.12, -0.02, 0.36, 0.25, 0.13);
  const { pose, wrists } = body(f, {
    pelvis: new Frame([-0.012, 0.94, 0.0], tilt(2, 4, -7)),
    chest: new Frame([0.035, 1.255, -0.012], tilt(-4, 2, 7)),
    head: new Frame([0.062, 1.62, 0.02], tilt(4, -40, 4)),
    legs: [
      { ankle: [-0.035, 0.075, 0.07], toes: [-0.12, 0, 1], knee: [-0.05, 0, 1] },
      { ankle: [-0.12, 0.125, -0.13], toes: [-0.35, -0.5, 1], knee: [0.25, 0, 1] },
    ],
    arms: [
      { wrist: [-0.17, 1.05, -0.12], elbow: [-1, 0, -0.15], palm: [-0.3, 0, -1], grip: 0.45 },
      { wrist: [0.262, 1.545, 0.0], elbow: [1, -0.35, 0.3], palm: [-0.5, -0.5, 0.2], grip: 0.4 },
    ],
  }, { muscle: 0.75, girth: 1.0 });
  head(f, pose.head, { hair: 'curls' });
  const at = pose.head;
  f.ellipsoid(at.p(0, 0.088, -0.03), [0.086, 0.075, 0.1], at.turned(-12, 0, 0), { k: 0.006 });
  chain(f, [at.p(0, 0.125, -0.045), at.p(0, 0.178, -0.02), at.p(0, 0.19, 0.03), at.p(0, 0.165, 0.062)], [0.07, 0.05, 0.036, 0.024], { k: 0.024 });
  // The stump, and the cloak thrown over it: a gathered head with its brooch, long folds, and a swag looped up across them.
  stump(f, [0.33, 0, -0.07], [0.35, 1.2, -0.05], 0.085, 0.066, 6);
  roll(f, [[0.26, 1.24, -0.04], [0.35, 1.305, -0.03], [0.44, 1.25, -0.04]], [[0.055, 0.05], [0.066, 0.056], [0.055, 0.05]], { front: FRONT, folds: 6, high: 0.01, k: 0.02 });
  sheet(f, [0.255, 1.26, 0.03], [0.44, 1.26, 0.025], [0.72, 0.86], { front: FRONT, count: 4, high: 0.024, thick: 0.03, hem: 0.05, k: 0.03, seed: 2 });
  sheet(f, [0.27, 1.25, -0.1], [0.44, 1.25, -0.1], [0.6, 0.74], { front: BACK, count: 3, high: 0.022, thick: 0.024, hem: 0.05, k: 0.03, seed: 5 });
  sheet(f, [0.435, 1.22, 0.02], [0.445, 1.22, -0.09], [0.86, 0.74], { front: [1, 0, 0], count: 2, high: 0.02, thick: 0.022, hem: 0.04, k: 0.03, seed: 7 });
  f.ellipsoid([0.385, 1.235, 0.066], [0.022, 0.022, 0.012], undefined, { k: 0.004 });
  roll(f, [[0.225, 0.98, 0.02], [0.27, 0.83, 0.075], [0.35, 0.76, 0.09], [0.425, 0.85, 0.05], [0.45, 1.0, 0.0]], [[0.034, 0.026], [0.045, 0.032], [0.052, 0.036], [0.042, 0.03], [0.03, 0.024]], { front: FRONT, folds: 5, high: 0.01, wind: 3, k: 0.022 });
  chain(f, [[0.225, 0.98, 0.06], [0.215, 0.6, 0.07], [0.205, 0.26, 0.075]], [0.013, 0.013, 0.014], { k: 0.012 });
  return { field: f, extent: { low: [-0.5, -0.14, -0.34], high: [0.6, 1.88, 0.36] }, head: pose.head, hands: [wrists[0], [0.215, 1.6, 0.0]], steep: true };
}

/** 2005.107: Gai's Meleager, his cloak knotted on his breast in his right hand, a quiver at his hip, the boar's head by his foot. */
export function meleager(): Work {
  const f = new Field();
  // Rough ground on a base with a moulding above and below.
  for (const [top, high, r] of [[0, 0.075, 0.255], [-0.07, 0.04, 0.285], [-0.105, 0.065, 0.26], [-0.165, 0.045, 0.285]] as const) oval(f, 0.03, 0.03, r, r * 0.84, high, top);
  const { pose } = body(f, {
    pelvis: new Frame([0.03, 0.94, 0.0], tilt(2, 4, 7)),
    chest: new Frame([0.0, 1.258, -0.01], tilt(-3, -2, -7)),
    head: new Frame([0.028, 1.618, 0.045], tilt(18, 44, -8)),
    legs: [
      { ankle: [-0.2, 0.08, -0.02], toes: [-0.45, 0, 1], knee: [-0.35, 0, 1] },
      { ankle: [0.06, 0.075, 0.06], toes: [0.08, 0, 1], knee: [0.05, 0, 1] },
    ],
    arms: [
      { wrist: [-0.045, 1.205, 0.185], elbow: [-1, -0.7, -0.1], palm: [0.3, -0.2, -1], grip: 0.75 },
      { wrist: [0.3, 0.86, 0.05], elbow: [0.8, 0, -0.5], palm: [-0.8, 0, 0.2], grip: 0.7 },
    ],
  }, { muscle: 0.75, girth: 1.02 });
  head(f, pose.head, { hair: 'curls' });
  const on = (x: number, y: number, z: number): V3 => pose.chest.p(x, y, z);
  const o = { front: FRONT, folds: 5, high: 0.011, k: 0.016 };
  // The cloak: round the neck from the right shoulder to the knot, from the knot over the left shoulder and arm, down that arm in a fringe, and behind him to the ground.
  roll(f, [on(-0.19, 0.18, -0.08), on(-0.155, 0.2, 0.03), on(-0.085, 0.15, 0.105), on(0.0, 0.085, 0.14)], [[0.06, 0.034], [0.06, 0.032], [0.044, 0.028], [0.028, 0.024]], o);
  roll(f, [on(0.0, 0.085, 0.14), on(0.1, 0.1, 0.125), on(0.215, 0.06, 0.07), on(0.27, 0.0, -0.04)], [[0.028, 0.024], [0.05, 0.03], [0.075, 0.034], [0.085, 0.036]], { ...o, seed: 3 });
  f.ellipsoid(on(0.0, 0.08, 0.155), [0.036, 0.034, 0.026], pose.chest.m, { k: 0.01, disp: fur([1, 0, 0], 0.005), reach: 0.012 });
  sheet(f, on(-0.022, 0.07, 0.16), on(0.03, 0.07, 0.16), [0.2, 0.27], { front: FRONT, count: 2, thick: 0.012, high: 0.012, hem: 0.03 });
  sheet(f, [0.1, 1.33, 0.13], [0.33, 1.25, 0.07], [0.22, 0.5], { front: [0.35, 0, 1], count: 4, high: 0.022, thick: 0.02, hem: 0.04, k: 0.02, seed: 2 });
  sheet(f, [0.31, 1.28, 0.06], [0.325, 1.28, -0.1], [0.34, 0.38], { front: [1, 0, 0], count: 3, high: 0.02, thick: 0.024, hem: 0.03, k: 0.024, seed: 5 });
  sheet(f, [-0.22, 1.4, -0.12], [0.26, 1.38, -0.14], [1.32, 1.3], { front: BACK, count: 8, high: 0.028, thick: 0.03, hem: 0.03, k: 0.03, seed: 6 });
  sheet(f, [0.17, 0.92, -0.04], [0.29, 0.92, -0.1], [0.86, 0.86], { front: [0.5, 0, 1], count: 3, high: 0.024, thick: 0.03, hem: 0.03, k: 0.03, seed: 8 });
  // The quiver on its strap, its rim and the arrows' feathers.
  const q = basisFrom([-0.42, 1, 0.05], FRONT);
  f.cone([-0.2, 0.72, 0.02], [-0.276, 0.9, 0.03], [0.05, 0.043], [0.064, 0.055], q, { k: 0.008 });
  for (const t of [0, 0.42, 0.95]) f.ellipsoid([-0.293 + 0.08 * t, 0.94 - 0.19 * t, 0.031 - 0.01 * t], [0.074 - 0.012 * t, 0.014, 0.064 - 0.01 * t], q, { k: 0.005 });
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.05, x = -0.305 + 0.034 * Math.cos(a), z = 0.031 + 0.03 * Math.sin(a);
    f.ellipsoid([x, 0.985 + 0.012 * Math.cos(i * 2.3), z], [0.015, 0.044, 0.012], tilt(0, i * 40, 18), { k: 0.004 });
  }
  // The boar's head: skull and snout with its disc, tusks, ears and bristles, cut off flat on the ground.
  const bristle = { k: 0.02, disp: fur([0.2, 0.8, -0.5], 0.009, 0.026), reach: 0.016 };
  f.ellipsoid([0.215, 0.13, 0.09], [0.075, 0.115, 0.085], tilt(28, 0, 0), bristle);
  rod(f, [0.215, 0.12, 0.14], [0.215, 0.04, 0.21], 0.056, 0.036, { k: 0.02 });
  f.ellipsoid([0.215, 0.032, 0.222], [0.034, 0.03, 0.013], tilt(-40, 0, 0), { k: 0.004 });
  for (const s of [-1, 1]) {
    chain(f, [[0.215 + s * 0.034, 0.045, 0.19], [0.215 + s * 0.052, 0.08, 0.2], [0.215 + s * 0.046, 0.108, 0.192]], [0.011, 0.01, 0.007], { k: 0.004 });
    f.ellipsoid([0.215 + s * 0.07, 0.235, 0.075], [0.03, 0.05, 0.016], tilt(20, s * 20, s * -24), { k: 0.01 });
    f.ellipsoid([0.215 + s * 0.042, 0.148, 0.16], [0.02, 0.012, 0.016], undefined, { k: 0.008 });
  }
  const lumps = (x: number, y: number, z: number): number => 0.014 * noise(x * 15, y * 15, z * 15);
  f.ellipsoid([0.215, 0.0, 0.08], [0.1, 0.05, 0.12], undefined, { k: 0.03, disp: lumps, reach: 0.02 });
  return { field: f, extent: { low: [-0.42, -0.25, -0.34], high: [0.46, 1.84, 0.4] }, head: pose.head, hands: [[-0.0, 1.215, 0.2], [0.29, 0.79, 0.07], [0.215, 0.09, 0.17]], steep: true };
}
