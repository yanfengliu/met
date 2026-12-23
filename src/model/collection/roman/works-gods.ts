/** The court's nude gods and heroes, after The Met's photographs of each (docs/research/interior-images.md #125). Worker-safe. */
import { Field } from '../sculpture/field.js';
import { basisFrom, noise } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { chain, fur, mask, oval, paw, rod, slab, strut, stump } from './bits.js';
import { body } from './body.js';
import { roll, sheet } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head, tufts } from './head.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1];
const club = (x: number, y: number, z: number): number => 0.011 * Math.max(0, noise(x * 26, y * 19, z * 26)) + 0.002 * noise(x * 70, y * 30, z * 70);

/** 03.12.13: Hercules young, his weight on the left leg, a hand on the club behind his hip, the skin over his other arm. */
export function youngHercules(): Work {
  const f = new Field();
  oval(f, 0, 0.03, 0.4, 0.29, 0.1);
  const { pose, wrists } = body(f, {
    pelvis: new Frame([0.035, 0.945, 0], tilt(2, 5, 6)),
    chest: new Frame([0.01, 1.264, -0.005], tilt(-5, -3, -5)),
    head: new Frame([-0.012, 1.632, 0.028], tilt(7, -16, 3)),
    legs: [
      { ankle: [-0.235, 0.075, 0.15], toes: [-0.5, 0, 1], knee: [-0.4, 0, 1] },
      { ankle: [0.09, 0.075, -0.02], toes: [0.25, 0, 1], knee: [0.05, 0, 1] },
    ],
    arms: [
      { wrist: [-0.255, 1.0, -0.01], elbow: [-1, 0, -0.3], palm: [0.4, 0, -1], grip: 0.75 },
      { wrist: [0.31, 1.13, 0.2], elbow: [0.5, -0.4, -1], palm: [0, -1, 0.1], grip: 0.25 },
    ],
  }, { muscle: 1.15, girth: 1.12 });
  head(f, pose.head, { hair: 'curls' });
  chain(f, [[-0.235, 0.985, -0.045], [-0.2, 0.7, -0.075], [-0.165, 0.42, -0.085]], [0.02, 0.035, 0.05], { disp: club, reach: 0.016, k: 0.012 });
  stump(f, [0.2, 0, -0.1], [0.225, 0.9, -0.1], 0.078, 0.06);
  strut(f, [-0.18, 0.4, 0.04], [0.18, 0.4, -0.1]);
  // The skin, thrown over the forearm: the hide in deep folds on both sides, the mask in front, two paws.
  roll(f, [[0.215, 1.12, 0.03], [0.29, 1.165, 0.045], [0.36, 1.115, 0.06]], [[0.075, 0.03], [0.085, 0.034], [0.07, 0.03]], { front: FRONT, folds: 4, high: 0.009, k: 0.02 });
  sheet(f, [0.21, 1.125, 0.066], [0.37, 1.105, 0.082], [0.275, 0.435], { front: FRONT, count: 3, k: 0.035 });
  sheet(f, [0.2, 1.135, -0.03], [0.36, 1.115, -0.015], [0.535, 0.435], { front: [0, 0, -1], count: 3, k: 0.035, seed: 2 });
  mask(f, [0.318, 0.945, 0.115], [0.25, 0, 1], 0.135);
  paw(f, [0.27, 0.78, 0.12], [0.262, 0.64, 0.125], 0.026);
  paw(f, [0.352, 0.8, 0.06], [0.362, 0.63, 0.07], 0.026);
  return { field: f, extent: { low: [-0.5, -0.11, -0.37], high: [0.5, 1.86, 0.5] }, head: pose.head, hands: wrists, steep: true };
}

/** 03.12.14: Hercules bearded, the lion's scalp for a hood and its paws knotted on his breast; the restored arms are off again. */
export function beardedHercules(): Work {
  const f = new Field();
  oval(f, 0.02, 0.05, 0.37, 0.3, 0.09);
  const { pose } = body(f, {
    pelvis: new Frame([0.045, 0.945, -0.01], tilt(1, -8, 6)),
    chest: new Frame([0.02, 1.264, -0.015], tilt(-6, -14, -5)),
    head: new Frame([0.0, 1.63, 0.012], tilt(6, -34, 2)),
    legs: [
      { ankle: [-0.2, 0.075, 0.17], toes: [-0.75, 0, 1], knee: [-0.5, 0, 1] },
      { ankle: [0.11, 0.075, -0.04], toes: [0.2, 0, 1], knee: [0, 0, 1] },
    ],
    arms: [
      { wrist: [-0.45, 1.0, 0.1], elbow: [-0.4, 0, -1], end: 0.42 },
      { wrist: [0.42, 0.95, 0.1], elbow: [0.4, 0, -1], end: 0.5 },
    ],
  }, { muscle: 1.15, girth: 1.13 });
  head(f, pose.head, { hair: 'hood', beard: true, age: 0.45 });
  const at = (x: number, y: number, z: number): V3 => pose.head.p(x, y, z), on = (x: number, y: number, z: number): V3 => pose.chest.p(x, y, z);
  // Scalp and mane, the upper jaw over his brow, the ears.
  const mane = { k: 0.012, disp: tufts(pose.head, 0.05, 0.015, 0.25), reach: 0.02 };
  f.ellipsoid(at(0, 0.05, -0.03), [0.103, 0.1, 0.1], pose.head.m, mane);
  f.ellipsoid(at(0, 0.098, 0.05), [0.066, 0.024, 0.05], pose.head.turned(14, 0, 0), { k: 0.012, disp: fur(pose.head.d(0, 0, -1), 0.004), reach: 0.01 });
  for (const s of [-1, 1]) {
    f.ellipsoid(at(s * 0.062, 0.138, -0.002), [0.021, 0.024, 0.012], pose.head.m, { k: 0.008 });
    f.cone(at(s * 0.088, 0.02, -0.018), on(s * 0.13, 0.19, -0.01), [0.032, 0.05], [0.05, 0.05], basisFrom([0, -1, 0], pose.head.d(0, 0, 1)), mane);
    // The forelegs come over his shoulders to the knot.
    roll(f, [on(s * 0.19, 0.17, -0.05), on(s * 0.16, 0.2, 0.05), on(s * 0.09, 0.14, 0.115), on(s * 0.022, 0.085, 0.142)], [[0.05, 0.03], [0.045, 0.026], [0.038, 0.026], [0.026, 0.022]], { front: pose.chest.d(0, 0, 1), folds: 4, high: 0.009, k: 0.014 });
    paw(f, on(s * 0.03, 0.085, 0.14), on(s * 0.066, 0.005, 0.142), 0.031);
  }
  f.ellipsoid(on(0, 0.09, 0.146), [0.036, 0.026, 0.024], pose.chest.m, { k: 0.01, disp: fur([1, 0, 0], 0.004), reach: 0.01 });
  // The hide down his back.
  f.cone(on(0, 0.16, -0.1), on(0.02, -0.3, -0.115), [0.175, 0.042], [0.12, 0.03], basisFrom([0, -1, 0], pose.chest.d(0, 0, 1)), { k: 0.03, disp: fur([0, -1, 0], 0.012, 0.05), reach: 0.02 });
  stump(f, [0.225, 0, -0.1], [0.215, 0.72, -0.1], 0.1, 0.075, 4);
  strut(f, [-0.13, 0.42, 0.07], [0.16, 0.42, -0.08]);
  return { field: f, extent: { low: [-0.47, -0.1, -0.37], high: [0.48, 1.86, 0.46] }, head: pose.head, steep: true };
}

/** 56.234.15: Hermes after Polykleitos, his cloak on the left shoulder and down over the arm to a stump. */
export function hermes(): Work {
  const f = new Field();
  slab(f, 0.04, 0.0, 0.31, 0.22, 0.09);
  const { pose, wrists } = body(f, {
    pelvis: new Frame([-0.035, 0.945, 0], tilt(2, 4, -6)),
    chest: new Frame([-0.015, 1.264, -0.005], tilt(-4, 0, 5)),
    head: new Frame([-0.005, 1.632, 0.032], tilt(15, -18, 5)),
    legs: [
      { ankle: [-0.09, 0.075, 0.02], toes: [-0.25, 0, 1], knee: [-0.05, 0, 1] },
      { ankle: [0.11, 0.09, -0.13], toes: [0.45, -0.05, 1], knee: [0.35, 0, 1] },
    ],
    arms: [
      { wrist: [-0.275, 0.89, 0.0], elbow: [-0.3, 0, -1], grip: 0.4 },
      { wrist: [0.33, 1.13, 0.2], elbow: [0.35, -0.3, -1], palm: [-0.4, 0, 0.6], grip: 0.6 },
    ],
  }, { muscle: 0.95 });
  head(f, pose.head, { hair: 'locks' });
  strut(f, [-0.26, 0.955, 0.0], [-0.14, 0.945, 0.0], 0.013);
  // The cloak: a bunch on the shoulder with its brooch, one end down the breast, the rest behind the arm, over it, and down to the stump.
  const o = { front: FRONT, folds: 4, high: 0.008, k: 0.014 };
  roll(f, [[0.085, 1.43, -0.09], [0.125, 1.49, -0.02], [0.145, 1.45, 0.055], [0.15, 1.36, 0.08]], [[0.045, 0.026], [0.05, 0.026], [0.046, 0.022], [0.036, 0.018]], o);
  sheet(f, [0.112, 1.4, 0.09], [0.192, 1.4, 0.078], [0.26, 0.34], { front: [0.2, 0, 1], count: 2, thick: 0.012, high: 0.01, hem: 0.03 });
  sheet(f, [0.1, 1.45, -0.105], [0.255, 1.41, -0.1], [0.24, 0.32], { front: [0.3, 0, -1], count: 3, lean: [0.18, -1, 0.02] });
  roll(f, [[0.2, 1.13, -0.09], [0.275, 1.15, -0.02], [0.345, 1.135, 0.07]], [[0.06, 0.03], [0.07, 0.034], [0.06, 0.028]], o);
  sheet(f, [0.3, 1.15, 0.085], [0.375, 1.13, -0.01], [0.56, 0.7], { front: [0.8, 0, 0.6], count: 3, seed: 3 });
  sheet(f, [0.17, 1.15, -0.095], [0.345, 1.13, -0.06], [0.46, 0.62], { front: [0.2, 0, -1], count: 3, seed: 1 });
  stump(f, [0.235, 0, -0.075], [0.28, 0.72, -0.06], 0.066, 0.05, 9);
  strut(f, [0.0, 0.33, -0.05], [0.0 - 0.085, 0.33, 0.0], 0.012);
  return { field: f, extent: { low: [-0.42, -0.09, -0.3], high: [0.5, 1.85, 0.4] }, head: pose.head, hands: wrists };
}

/** 26.60.2: a youth who bends his head, a band round his hair; the arms are gone, and both legs below the knee. A steel rod bears him. */
export function youth(): Work {
  const f = new Field();
  const { pose, knees } = body(f, {
    pelvis: new Frame([-0.03, 0.945, 0], tilt(1, 6, -7)),
    chest: new Frame([-0.005, 1.262, -0.005], tilt(-3, 2, 6)),
    head: new Frame([-0.03, 1.622, 0.045], tilt(22, -28, 8)),
    legs: [
      { ankle: [-0.09, 0.075, 0.01], toes: [-0.2, 0, 1], knee: [-0.05, 0, 1], end: 1.86 },
      { ankle: [0.1, 0.1, -0.14], toes: [0.4, 0, 1], knee: [0.3, 0, 1], end: 1.06 },
    ],
    arms: [
      { wrist: [-0.36, 0.95, 0.0], elbow: [-0.3, 0, -1], end: 0.36 },
      { wrist: [0.36, 0.95, 0.05], elbow: [0.3, 0, -1], end: 0.62 },
    ],
  }, { muscle: 0.85, girth: 0.97 });
  head(f, pose.head, { hair: 'locks', band: true });
  const k = knees[1];
  f.box([0.01, -0.01, 0.0], [0.24, 0.01, 0.17], undefined, 0.002);
  rod(f, [k[0], -0.005, k[2] - 0.005], [k[0], k[1] - 0.02, k[2] - 0.005], 0.0095, 0.0095);
  rod(f, [-0.09, -0.005, 0.005], [-0.09, 0.16, 0.005], 0.0095, 0.0095);
  return { field: f, extent: { low: [-0.36, -0.02, -0.26], high: [0.38, 1.82, 0.3] }, head: pose.head, metal: (x, y) => y < 0.006 || (y < 0.42 && x > 0) || y < 0.13 };
}

/** 52.11.5: Aphrodite as she stood at Knidos and in the Medici's garden; the arms that covered her are lost. A dolphin's stump beside her. */
export function aphrodite(): Work {
  const f = new Field();
  slab(f, 0.03, 0.02, 0.215, 0.18, 0.085);
  const { pose } = body(f, {
    pelvis: new Frame([0.03, 0.94, -0.005], tilt(7, -4, 6)),
    chest: new Frame([0.018, 1.25, 0.012], tilt(5, -2, -4)),
    head: new Frame([0.022, 1.602, 0.055], tilt(8, 44, -3)),
    legs: [
      { ankle: [-0.055, 0.08, 0.03], toes: [-0.2, 0, 1], knee: [0.35, 0, 1] },
      { ankle: [0.095, 0.075, -0.02], toes: [0.25, 0, 1], knee: [0.0, 0, 1] },
    ],
    arms: [
      { wrist: [-0.14, 1.15, 0.24], elbow: [-0.7, -0.5, -0.6], end: 0.5 },
      { wrist: [0.12, 0.95, 0.24], elbow: [0.7, 0, -0.7], end: 0.33 },
    ],
  }, { female: true, muscle: 0.15, girth: 0.97 });
  head(f, pose.head, { hair: 'bun', female: true, oval: true });
  // The dolphin: nose to the ground, its back arched away from her, the tail's flukes spread on her calf.
  const skin = { k: 0.022 };
  chain(f, [[0.2, 0.05, 0.05], [0.235, 0.12, 0.02], [0.245, 0.22, -0.025], [0.215, 0.315, -0.05], [0.17, 0.375, -0.045]], [0.041, 0.055, 0.05, 0.032, 0.015], skin);
  f.cone([0.195, 0.045, 0.07], [0.18, 0.012, 0.125], [0.026, 0.02], [0.013, 0.008], basisFrom([-0.015, -0.033, 0.055], [0, 1, 0]), { k: 0.014 });
  for (const s of [-1, 1]) {
    f.ellipsoid([0.2 + s * 0.036, 0.072, 0.075], [0.008, 0.008, 0.008], undefined, { k: 0.004 });
    f.ellipsoid([0.235 + s * 0.052, 0.13, 0.03], [0.034, 0.012, 0.02], tilt(20, 0, s * -38), { k: 0.012 });
    f.ellipsoid([0.155 + s * 0.035, 0.405, -0.035], [0.042, 0.011, 0.022], tilt(10, 0, s * 26), { k: 0.012 });
  }
  f.ellipsoid([0.29, 0.21, -0.045], [0.034, 0.028, 0.008], tilt(0, 20, 38), { k: 0.012 });
  return { field: f, extent: { low: [-0.32, -0.085, -0.26], high: [0.36, 1.83, 0.34] }, head: pose.head };
}
