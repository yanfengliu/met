/** The court's clothed figures, after The Met's photographs of each (docs/research/interior-images.md #125). Worker-safe. */
import { Field } from '../sculpture/field.js';
import { basisFrom, noise, sub } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { chain, fur, oval, rod, slab } from './bits.js';
import { body } from './body.js';
import type { Make, Pose } from './body.js';
import { clothe, garment, gown, roll, sheet } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head } from './head.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1];
const DOWN: V3 = [0, -1, 0];

/** The figure in `f`, and once more by itself, for its clothes to be cut on. */
function dressed(f: Field, pose: Pose, make: Make): ReturnType<typeof body> & { readonly nude: Field } {
  const nude = new Field();
  body(nude, pose, make);
  return { ...body(f, pose, make), nude };
}

/** 1990.247: Dionysos leaning on an old-fashioned goddess: a short belted tunic, a panther's skin, a cloak, boots with their flaps turned down. */
export function dionysos(): Work {
  const f = new Field();
  const { nude, pose, wrists, knees, ankles } = dressed(f, {
    pelvis: new Frame([-0.03, 0.945, 0], tilt(2, 3, -5)),
    chest: new Frame([-0.02, 1.262, 0], tilt(-3, 2, 4)),
    head: new Frame([-0.005, 1.632, 0.03], tilt(9, 14, -3)),
    legs: [
      { ankle: [-0.1, 0.075, 0.0], toes: [-0.3, 0, 1], knee: [-0.05, 0, 1] },
      { ankle: [0.13, 0.09, -0.08], toes: [0.45, 0, 1], knee: [0.3, 0, 1] },
    ],
    arms: [
      { wrist: [-0.31, 0.93, 0.04], elbow: [-0.4, 0, -1], grip: 0.8 },
      { wrist: [0.56, 1.36, 0.14], elbow: [0.25, -1, -0.3], palm: DOWN, grip: 0.3 },
    ],
  }, { muscle: 0.4 });
  head(f, pose.head, { hair: 'waves', band: true });
  // Long locks on both shoulders.
  for (const s of [-1, 1]) roll(f, [pose.head.p(s * 0.066, -0.02, -0.01), pose.head.p(s * 0.085, -0.12, 0.02), pose.chest.p(s * 0.1, 0.16, 0.075), pose.chest.p(s * 0.085, 0.06, 0.1)], [[0.02, 0.018], [0.021, 0.016], [0.02, 0.014], [0.012, 0.009]], { front: FRONT, folds: 3, high: 0.005, wind: 40, k: 0.006 });
  const torso = (c: V3): boolean => Math.abs(c[0] + 0.02) < 0.17 && c[1] < 1.375 && (c[0] < 0.13 || c[1] < 1.36);
  clothe(f, nude, garment({ x: -0.02, z: 0, count: 19, high: 0.012, hem: 0.66, top: 1.4, seed: 2, zigzag: 0.02 }), { thick: 0.016, hem: 0.66, keep: (c) => torso(c) && c[1] > 0.62 });
  // The blouse over the belt.
  roll(f, [[-0.17, 0.985, -0.03], [-0.115, 0.965, 0.085], [-0.02, 0.955, 0.132], [0.085, 0.965, 0.085], [0.135, 0.985, -0.03]], [[0.036, 0.05], [0.04, 0.06], [0.04, 0.062], [0.04, 0.06], [0.036, 0.05]], { front: [0, 1, 0], folds: 5, high: 0.007, k: 0.02 });
  // The belt, and the skin across from the right shoulder.
  roll(f, [[-0.17, 1.085, 0.02], [-0.09, 1.075, 0.1], [0.03, 1.075, 0.108], [0.115, 1.085, 0.03]], [[0.015, 0.012], [0.015, 0.012], [0.015, 0.012], [0.015, 0.012]], { front: [0, 1, 0], folds: 2, high: 0.003, k: 0.004 });
  const hide = fur([0.3, -1, 0], 0.006, 0.04);
  // The skin's edges run aslant from the right shoulder to the left hip.
  const skin = (x: number, y: number, z: number): number => { const t = y - 1.27 + 0.95 * (x + 0.03) + 0.012 * noise(y * 14, x * 14, 3); return hide(x, y, z) - 1.4 * Math.max(0, Math.abs(t) - 0.1); };
  clothe(f, nude, skin, { thick: 0.03, hem: 1.05, keep: (c) => torso(c) && c[1] > 1.02, falls: false });
  // The cloak: behind him to the calves, and over the outstretched arm.
  sheet(f, [-0.19, 1.43, -0.11], [0.2, 1.43, -0.11], [0.95, 0.98], { front: [0, 0, -1], count: 6, high: 0.02, thick: 0.02, hem: 0.07 });
  roll(f, [[0.13, 1.45, -0.09], [0.27, 1.41, -0.02], [0.39, 1.36, 0.06], [0.45, 1.36, 0.1]], [[0.05, 0.035], [0.055, 0.045], [0.05, 0.045], [0.04, 0.035]], { front: FRONT, folds: 4, high: 0.008, k: 0.012 });
  sheet(f, [0.24, 1.37, -0.05], [0.42, 1.34, 0.03], [0.72, 0.6], { front: [0.4, 0, -1], count: 4, high: 0.017, seed: 4 });
  // Cloth held in the right hand.
  sheet(f, [-0.34, 0.95, 0.03], [-0.27, 0.95, 0.06], [0.24, 0.3], { front: FRONT, count: 2, thick: 0.013, high: 0.01, hem: 0.04 });
  // Boots.
  ([0, 1] as const).forEach((i) => {
    const k = knees[i], a = ankles[i];
    const at = (t: number): V3 => [a[0] + (k[0] - a[0]) * t, a[1] + (k[1] - a[1]) * t, a[2] + (k[2] - a[2]) * t];
    const top = at(0.68), m = basisFrom(sub(a, top), FRONT);
    f.cone(top, at(0.06), [0.06, 0.063], [0.038, 0.043], m, { k: 0.01 });
    for (let j = 0; j < 8; j += 1) {
      const t = (j * Math.PI) / 4, c: V3 = [top[0] + 0.062 * Math.sin(t), top[1] - 0.03 - 0.012 * (j % 2), top[2] - 0.006 + 0.064 * Math.cos(t)];
      f.ellipsoid(c, [0.026, 0.046, 0.009], tilt(-12, (t * 180) / Math.PI, 0), { k: 0.004 });
    }
  });
  // The goddess on her block, stiff as a column, a tall crown on her head and one hand at her skirt.
  f.box([0.5, 0.11, 0.06], [0.105, 0.11, 0.1], undefined, 0.006, { k: 0.01 });
  gown(f, [[0.9, 0.054, 0.044, 0.5, 0.06], [0.74, 0.064, 0.052, 0.5, 0.06], [0.215, 0.084, 0.07, 0.5, 0.065]], { count: 14, high: 0.008, seed: 3 });
  gown(f, [[1.045, 0.05, 0.036, 0.5, 0.058], [1.01, 0.075, 0.05, 0.5, 0.06], [0.88, 0.074, 0.058, 0.5, 0.062], [0.76, 0.084, 0.066, 0.5, 0.062]], { count: 13, high: 0.007, seed: 6 });
  for (const s of [-1, 1]) chain(f, [[0.5 + s * 0.072, 1.01, 0.055], [0.5 + s * 0.1, 0.9, 0.055], [0.5 + s * (s > 0 ? 0.03 : 0.09), 0.82, s > 0 ? 0.13 : 0.1]], [0.021, 0.019, 0.015], { k: 0.012 });
  const small = new Frame([0.5, 1.125, 0.068], tilt(3, 0, 0));
  rod(f, [0.5, 1.02, 0.055], [0.5, 1.09, 0.062], 0.028, 0.025, { k: 0.018 });
  f.ellipsoid(small.p(0, 0, 0), [0.04, 0.056, 0.047], small.m, { k: 0.008 });
  f.ellipsoid(small.p(0, 0.018, -0.008), [0.05, 0.05, 0.05], small.m, { k: 0.004, disp: (x, y, z) => 0.004 * Math.sin(x * 190) * Math.cos(z * 90) + 0.002 * noise(x * 60, y * 60, z * 60), reach: 0.007 });
  f.cone(small.p(0, 0.05, -0.004), small.p(0, 0.13, -0.004), [0.043, 0.043], [0.056, 0.056], basisFrom([0, 1, 0], FRONT), { k: 0.004 });
  for (const s of [-1, 1]) roll(f, [small.p(s * 0.04, -0.01, 0.01), [0.5 + s * 0.052, 1.02, 0.09], [0.5 + s * 0.048, 0.93, 0.115]], [[0.012, 0.01], [0.012, 0.01], [0.008, 0.007]], { front: FRONT, folds: 2, high: 0.002, k: 0.004 });
  oval(f, 0.17, 0.03, 0.47, 0.26, 0.09);
  return { field: f, extent: { low: [-0.5, -0.09, -0.34], high: [0.75, 1.88, 0.42] }, head: pose.head, hands: wrists, steep: true };
}

/** 09.39: an old woman on her way to a feast of Dionysos, bent and thin, ivy in her kerchief, fowls and a basket of fruit at her side. */
export function marketWoman(): Work {
  const f = new Field();
  const { nude, pose, shoulders } = dressed(f, {
    pelvis: new Frame([0, 0.8, -0.07], tilt(24, 4, -3)),
    chest: new Frame([-0.015, 1.06, 0.05], tilt(40, -8, 4)),
    head: new Frame([-0.055, 1.325, 0.28], tilt(14, -32, 6)),
    legs: [
      { ankle: [-0.12, 0.075, 0.1], toes: [-0.3, 0, 1], knee: [-0.1, 0, 1] },
      { ankle: [0.12, 0.075, -0.05], toes: [0.35, 0, 1], knee: [0.2, 0, 1] },
    ],
    arms: [
      { wrist: [-0.27, 0.92, 0.42], elbow: [-0.5, -0.5, -0.7], end: 1.42 },
      { wrist: [0.33, 0.8, 0.3], elbow: [0.6, 0, -0.8], end: 0.62 },
    ],
    down: true,
  }, { female: true, muscle: 0.3, girth: 0.93 });
  head(f, pose.head, { hair: 'waves', female: true, age: 1, band: true });
  // Ivy leaves on the kerchief.
  for (let i = 0; i < 9; i += 1) {
    const t = -1.9 + i * 0.475;
    f.ellipsoid(pose.head.p(0.083 * Math.sin(t), 0.062 + 0.016 * Math.cos(t), -0.012 + 0.094 * Math.cos(t)), [0.017, 0.015, 0.006], pose.head.turned(-20, (t * 180) / Math.PI, 40 * (i % 2) - 20), { k: 0.003 });
  }
  const c = pose.chest;
  // The dress has slipped from the right shoulder; the mantle is rolled about her hips and over the left arm.
  const trunk = (at: V3): boolean => Math.abs(at[0]) < 0.17 && at[2] < 0.24;
  clothe(f, nude, garment({ x: 0, z: 0, count: 22, high: 0.013, hem: 0.02, top: 1.1, seed: 4 }), { hem: 0.02, keep: (at) => trunk(at) && at[1] < 1.08 && at[1] > 0.1 });
  clothe(f, nude, garment({ x: 0, z: 0, count: 14, high: 0.02, hem: 0.36, top: 0.95, seed: 8, zigzag: 0.03, sway: 1.2 }), { thick: 0.032, hem: 0.36, keep: (at) => trunk(at) && at[1] < 0.9 && at[1] > 0.3 });
  roll(f, [[-0.185, 0.78, -0.08], [-0.17, 0.82, 0.08], [-0.02, 0.88, 0.17], [0.13, 0.97, 0.14], [0.21, 1.08, 0.02]], [[0.034, 0.06], [0.036, 0.075], [0.036, 0.08], [0.036, 0.075], [0.036, 0.06]], { front: [0, 1, 0], folds: 6, high: 0.01, k: 0.016 });
  roll(f, [c.p(-0.1, 0.06, 0.09), c.p(0.03, 0.08, 0.1), c.p(0.125, 0.15, 0.04), c.p(0.12, 0.14, -0.08)], [[0.012, 0.022], [0.014, 0.034], [0.018, 0.045], [0.018, 0.045]], { front: [0, 1, 0], folds: 4, high: 0.005, k: 0.012 });
  sheet(f, [shoulders[1][0] - 0.01, 1.13, 0.1], [shoulders[1][0] + 0.05, 1.13, -0.03], [0.5, 0.62], { front: [1, 0, 0.1], count: 3, high: 0.016 });
  // The basket, and two fowls hung by their feet.
  f.cone([0.2, 0.52, 0.16], [0.2, 0.66, 0.16], [0.062, 0.062], [0.088, 0.088], basisFrom([0, 1, 0], FRONT), { k: 0.012, disp: (x, y, z) => 0.0035 * Math.sin(y * 210) * Math.cos(Math.atan2(x - 0.2, z - 0.16) * 11), reach: 0.006 });
  for (let i = 0; i < 7; i += 1) f.ellipsoid([0.2 + 0.052 * Math.sin(i * 2.4) * (i ? 1 : 0), 0.715 + 0.012 * (i % 3), 0.16 + 0.052 * Math.cos(i * 2.4) * (i ? 1 : 0)], [0.03, 0.028, 0.03], undefined, { k: 0.005 });
  for (const [x, z, y] of [[0.15, 0.24, 0.62], [0.23, 0.25, 0.58]] as const) {
    f.ellipsoid([x, y, z], [0.036, 0.075, 0.042], tilt(6, 0, 8), { k: 0.01, disp: (a, b, d) => 0.004 * noise(a * 60, b * 24, d * 60), reach: 0.006 });
    chain(f, [[x, y - 0.06, z + 0.008], [x + 0.008, y - 0.115, z + 0.02], [x + 0.002, y - 0.14, z + 0.034]], [0.021, 0.012, 0.014], { k: 0.01 });
    chain(f, [[x, y + 0.06, z - 0.008], [x + 0.01, y + 0.13, z - 0.03]], [0.014, 0.007], { k: 0.01 });
  }
  slab(f, 0.02, 0.03, 0.27, 0.27, 0.06);
  return { field: f, extent: { low: [-0.36, -0.06, -0.33], high: [0.36, 1.5, 0.48] }, head: pose.head, steep: true };
}

/** 14.130.1: a boy of a rich house in bronze, his cloak about his hips and over the left arm, the right hand out as if he spoke. */
export function bronzeBoy(): Work {
  const f = new Field();
  const { nude, pose, wrists } = dressed(f, {
    pelvis: new Frame([0.025, 0.945, 0], tilt(2, 2, 5)),
    chest: new Frame([0.012, 1.25, -0.005], tilt(-4, -4, -4)),
    head: new Frame([0.0, 1.606, 0.024], tilt(5, -14, 2)),
    legs: [
      { ankle: [-0.11, 0.075, 0.06], toes: [-0.45, 0, 1], knee: [-0.25, 0, 1] },
      { ankle: [0.08, 0.075, -0.03], toes: [0.2, 0, 1], knee: [0.05, 0, 1] },
    ],
    arms: [
      { wrist: [-0.4, 1.2, 0.28], elbow: [-0.5, -0.8, -0.5], palm: [0.3, 0.5, 1], grip: 0.25 },
      { wrist: [0.26, 1.04, 0.26], elbow: [0.4, -0.3, -1], palm: [0, 1, 0.2], grip: 0.6 },
    ],
  }, { muscle: 0.25, girth: 0.9 });
  head(f, pose.head, { hair: 'locks' });
  clothe(f, nude, garment({ x: 0.01, z: 0.01, count: 13, high: 0.016, hem: 0.32, top: 0.98, seed: 3, zigzag: 0.03, sway: 1.4 }), { thick: 0.02, hem: 0.32, keep: (c) => Math.abs(c[0]) < 0.17 && c[1] < 0.96 && c[1] > 0.28 });
  // Round the hips in small turns: the round joint of a sharp one stands out as a ball.
  const hips: readonly V3[] = [[-0.165, 0.92, -0.01], [-0.152, 0.925, 0.05], [-0.112, 0.937, 0.098], [-0.05, 0.958, 0.128], [0.025, 0.983, 0.135], [0.107, 1.018, 0.112], [0.18, 1.06, 0.065]];
  roll(f, hips, hips.map((_, i) => [0.026, 0.052 + 0.011 * Math.sin((i * Math.PI) / 6)] as const), { front: [0, 1, 0], folds: 5, high: 0.008, k: 0.014 });
  roll(f, [[-0.16, 0.92, -0.03], [-0.06, 0.98, -0.125], [0.1, 1.12, -0.13], [0.165, 1.36, -0.07], [0.15, 1.455, 0.01], [0.165, 1.32, 0.085], [0.21, 1.1, 0.07]], [[0.05, 0.026], [0.07, 0.024], [0.08, 0.022], [0.07, 0.02], [0.06, 0.018], [0.05, 0.018], [0.045, 0.024]], { front: [0, 0.4, 1], folds: 6, high: 0.007, k: 0.012 });
  roll(f, [[0.17, 1.08, 0.02], [0.225, 1.075, 0.1], [0.25, 1.06, 0.18]], [[0.05, 0.036], [0.05, 0.036], [0.042, 0.03]], { front: [0, 1, 0], folds: 5, high: 0.008, k: 0.014 });
  sheet(f, [0.235, 1.05, 0.19], [0.265, 1.05, 0.03], [0.5, 0.62], { front: [1, 0, 0.1], count: 3, high: 0.015 });
  return { field: f, extent: { low: [-0.52, -0.02, -0.26], high: [0.4, 1.82, 0.46] }, head: pose.head, hands: wrists, steep: true, bronze: true };
}
