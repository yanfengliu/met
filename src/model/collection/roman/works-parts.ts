/** The court's fragments and small marbles, after The Met's photographs of each (docs/research/interior-images.md #125). Worker-safe. */
import { CLIP, Field } from '../sculpture/field.js';
import { basisFrom, noise } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { fur, paw, rod, slab } from './bits.js';
import { body, broken } from './body.js';
import { roll, sheet } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head } from './head.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1], UP: V3 = [0, 1, 0];

/** 1992.11.71: Pan with his hands behind his head, one goat's leg drawn up; a stump behind him. */
export function pan(): Work {
  const f = new Field();
  const { pose, hips } = body(f, {
    pelvis: new Frame([0, 0.93, 0], tilt(4, 8, 5)),
    chest: new Frame([-0.02, 1.245, 0.0], tilt(-8, -4, -5)),
    head: new Frame([-0.035, 1.615, 0.05], tilt(4, 16, 6)),
    legs: [{ ankle: [-0.1, 0.1, 0], toes: FRONT, knee: FRONT, own: true }, { ankle: [0.1, 0.1, 0], toes: FRONT, knee: FRONT, own: true }],
    arms: [
      { wrist: [-0.13, 1.6, -0.1], elbow: [-1, 0.75, 0.25], palm: [0, 0, 1], grip: 0.4 },
      { wrist: [0.08, 1.6, -0.1], elbow: [1, 0.75, 0.2], palm: [0, 0, 1], grip: 0.4 },
    ],
    down: true,
  }, { muscle: 1, girth: 1.02 });
  head(f, pose.head, { hair: 'curls', beard: true, goat: true, age: 0.3 });
  const shag = { k: 0.03, disp: fur([0, -1, 0], 0.017, 0.045), reach: 0.026 };
  const limb = (a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], o: object): void => { f.cone(a, b, ra, rb, basisFrom([b[0] - a[0], b[1] - a[1], b[2] - a[2]], FRONT), o); };
  const legs: readonly (readonly [V3, V3, V3, V3])[] = [
    [hips[0], [-0.12, 0.6, 0.12], [-0.115, 0.3, -0.045], [-0.12, 0.05, 0.03]],
    [hips[1], [0.15, 0.8, 0.27], [0.16, 0.5, 0.13], [0.165, 0.31, 0.26]],
  ];
  for (const [hip, knee, hock, hoof] of legs) {
    limb(hip, knee, [0.09, 0.095], [0.066, 0.07], shag);
    limb(knee, hock, [0.062, 0.068], [0.036, 0.044], shag);
    limb(hock, hoof, [0.032, 0.036], [0.027, 0.028], { k: 0.015, disp: fur([0, -1, 0], 0.006, 0.03), reach: 0.01 });
    for (const s of [-1, 1]) f.cone([hoof[0] + s * 0.013, hoof[1] + 0.012, hoof[2] + 0.004], [hoof[0] + s * 0.018, hoof[1] - 0.034, hoof[2] + 0.034], [0.02, 0.026], [0.022, 0.034], basisFrom([0, -1, 0.5], FRONT), { k: 0.006 });
  }
  // The rock under the raised hoof and the stump behind.
  f.cone([0.17, 0.06, 0.24], [0.165, 0.22, 0.25], [0.1, 0.09], [0.06, 0.055], basisFrom(UP, FRONT), { k: 0.02, disp: (x, y, z) => 0.012 * noise(x * 20, y * 20, z * 20), reach: 0.02 });
  rod(f, [0.05, 0.05, -0.13], [0.03, 0.82, -0.1], 0.085, 0.06, { k: 0.03, disp: (x, y, z) => 0.01 * noise(x * 22, y * 7, z * 22), reach: 0.016 });
  slab(f, 0.03, 0.05, 0.27, 0.27, 0.06);
  return { field: f, extent: { low: [-0.5, -0.06, -0.3], high: [0.5, 1.85, 0.42] }, head: pose.head };
}

/** 14.37: Caligula, his head turned to his right, the hair combed down on the brow in fine locks; the bare bust is broken round and stands on a small foot. */
export function caligula(): Work {
  const f = new Field();
  const at = new Frame([0, 0.375, 0.012], tilt(3, -24, 0));
  f.ellipsoid([0, 0.13, -0.022], [0.172, 0.12, 0.092], undefined, { disp: broken, reach: 0.012 });
  for (const s of [-1, 1]) {
    f.ellipsoid([s * 0.07, 0.085, 0.045], [0.078, 0.06, 0.036], tilt(0, s * 16, 0), { k: 0.03 });
    f.ellipsoid([s * 0.155, 0.15, -0.018], [0.045, 0.062, 0.05], undefined, { k: 0.03 });
    rod(f, [s * 0.02, 0.178, 0.045], [s * 0.13, 0.182, 0.01], 0.01, 0.007, { k: 0.03 });
  }
  // The broken edge: a shallow bowl's outline from shoulder to shoulder.
  for (const [p, n] of [[[0, 0.025, 0], [0, -1, 0.12]], [[-0.13, 0.06, 0], [-0.75, -0.7, 0]], [[0.13, 0.06, 0], [0.75, -0.7, 0]], [[-0.185, 0.13, 0], [-1, -0.1, 0]], [[0.185, 0.13, 0], [1, -0.1, 0]]] as const) {
    f.half([...p], basisFrom([...n], FRONT), { op: CLIP, k: 0.006, disp: broken, reach: 0.012 });
  }
  f.cone([0, 0.2, -0.026], at.p(0, -0.06, -0.026), [0.068, 0.066], [0.0585, 0.06], basisFrom(UP, FRONT), { k: 0.045 });
  for (const s of [-1, 1]) f.cone(at.p(s * 0.045, -0.05, -0.014), [s * 0.013, 0.19, 0.038], [0.0125, 0.012], [0.009, 0.0085], basisFrom([0, -1, 0], FRONT), { k: 0.032 });
  head(f, at, { hair: 'locks', age: 0.15 });
  // The block under it.
  f.cone([0, -0.05, -0.02], [0, 0.04, -0.02], [0.034, 0.034], [0.034, 0.034], basisFrom(UP, FRONT), { k: 0.004 });
  f.box([0, -0.06, -0.02], [0.062, 0.03, 0.062], undefined, 0.003);
  return { field: f, extent: { low: [-0.24, -0.09, -0.14], high: [0.24, 0.53, 0.17] }, head: at, metal: (_x, y) => y < 0.01 };
}

/** A torso a foot high: Herakles without head or limbs, the lion's skin knotted on his breast. */
export function heraklesTorso(): Work {
  const f = new Field();
  const { pose } = body(f, {
    pelvis: new Frame([0.03, 0.945, 0], tilt(2, 4, 7)),
    chest: new Frame([0.0, 1.262, -0.005], tilt(-5, -5, -6)),
    head: new Frame([0, 1.63, 0.02], tilt(0, 0, 0)),
    legs: [
      { ankle: [-0.2, 0.08, 0.12], toes: FRONT, knee: [-0.3, 0, 1], end: 0.6 },
      { ankle: [0.1, 0.075, -0.02], toes: FRONT, knee: [0.05, 0, 1], end: 0.72 },
    ],
    arms: [{ wrist: [-0.4, 0.95, 0], elbow: [-0.3, 0, -1], end: 0.2 }, { wrist: [0.45, 0.98, 0.1], elbow: [0.4, 0, -1], end: 0.3 }],
    headless: true, down: true,
  }, { muscle: 1.2, girth: 1.14 });
  const on = (x: number, y: number, z: number): V3 => pose.chest.p(x, y, z);
  for (const s of [-1, 1]) {
    roll(f, [on(s * 0.17, 0.2, -0.04), on(s * 0.13, 0.19, 0.07), on(s * 0.075, 0.13, 0.12), on(s * 0.02, 0.075, 0.145)], [[0.045, 0.026], [0.042, 0.022], [0.034, 0.022], [0.024, 0.02]], { front: FRONT, folds: 4, high: 0.007, k: 0.012 });
    paw(f, on(s * 0.028, 0.075, 0.142), on(s * 0.06, -0.01, 0.14), 0.03);
  }
  f.ellipsoid(on(0, 0.08, 0.148), [0.034, 0.025, 0.023], pose.chest.m, { k: 0.01 });
  sheet(f, [0.12, 1.36, -0.12], [0.25, 1.33, -0.03], [0.62, 0.66], { front: [0.5, 0, -1], count: 3, high: 0.016, thick: 0.02 });
  return { field: f, extent: { low: [-0.36, 0.45, -0.3], high: [0.42, 1.65, 0.3] } };
}

/** Another of that size: Hermes without his head, a cloak pinned on the right shoulder across his breast and round the left arm; the legs end at the knees, on a small dark mount. */
export function hermesTorso(): Work {
  const f = new Field();
  const { pose, knees } = body(f, {
    pelvis: new Frame([-0.03, 0.945, 0], tilt(2, 2, -6)),
    chest: new Frame([-0.012, 1.262, -0.005], tilt(-4, 2, 5)),
    head: new Frame([0, 1.63, 0.02], tilt(0, 0, 0)),
    legs: [
      { ankle: [-0.09, 0.075, 0.02], toes: FRONT, knee: [-0.05, 0, 1], end: 0.97 },
      { ankle: [0.14, 0.1, -0.1], toes: FRONT, knee: [0.3, 0, 1], end: 0.86 },
    ],
    arms: [{ wrist: [-0.36, 0.95, 0], elbow: [-0.3, 0, -1], end: 0.4 }, { wrist: [0.24, 1.05, 0.2], elbow: [0.5, 0, -1], end: 1.4 }],
    headless: true, down: true,
  }, { muscle: 0.9 });
  const on = (x: number, y: number, z: number): V3 => pose.chest.p(x, y, z);
  roll(f, [on(-0.14, 0.2, -0.02), on(-0.12, 0.165, 0.075), on(0.0, 0.11, 0.125), on(0.13, 0.1, 0.085), on(0.2, 0.06, 0.02)], [[0.05, 0.02], [0.055, 0.02], [0.07, 0.02], [0.075, 0.022], [0.07, 0.03]], { front: FRONT, folds: 6, high: 0.009, k: 0.012 });
  f.ellipsoid(on(-0.13, 0.185, 0.07), [0.02, 0.02, 0.01], undefined, { k: 0.004 });
  roll(f, [on(0.18, 0.13, -0.04), on(0.22, 0.0, -0.05), on(0.24, -0.14, 0.0)], [[0.06, 0.05], [0.07, 0.055], [0.06, 0.05]], { front: FRONT, folds: 6, high: 0.01, k: 0.014 });
  sheet(f, [0.17, 1.2, 0.02], [0.28, 1.17, 0.05], [0.42, 0.56], { front: FRONT, count: 3, high: 0.016 });
  sheet(f, [-0.15, 1.42, -0.12], [0.2, 1.42, -0.12], [0.55, 0.75], { front: [0, 0, -1], count: 5, high: 0.016, thick: 0.016 });
  const [a, b] = knees;
  rod(f, [a[0], 0.32, a[2] - 0.02], [a[0], a[1] + 0.05, a[2] - 0.02], 0.014, 0.014);
  rod(f, [b[0], 0.32, b[2] - 0.02], [b[0], b[1] + 0.1, b[2] - 0.02], 0.014, 0.014);
  f.box([0, 0.27, 0.0], [0.24, 0.055, 0.16], undefined, 0.004);
  return { field: f, extent: { low: [-0.36, 0.2, -0.3], high: [0.42, 1.65, 0.36] }, metal: (_x, y) => y < 0.42 };
}
