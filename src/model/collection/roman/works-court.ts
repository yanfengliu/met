/** The Petrie Court's two great groups, after The Met's photographs of each (docs/research/interior-images.md #126). Worker-safe. */
import { CLIP, Field } from '../sculpture/field.js';
import { basisFrom, noise, sub } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { chain, fur, oval } from './bits.js';
import { body } from './body.js';
import type { Bones, Make, Pose } from './body.js';
import { roll, sheet } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head } from './head.js';
import type { Face } from './head.js';
import { Scaled } from './scaled.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1], BACK: V3 = [0, 0, -1], DOWN: V3 = [0, -1, 0], UP: V3 = [0, 1, 0];
const rock = (x: number, y: number, z: number): number => 0.018 * noise(x * 9, y * 9, z * 9) + 0.007 * noise(x * 31, y * 31, z * 31);

/** 67.110.1: Canova's Perseus, the Gorgon's head held out in his left hand, a hooked sword in his right, his cloak from the arm to the ground behind him. */
export function perseus(): Work {
  const f = new Field();
  oval(f, -0.14, -0.03, 0.46, 0.3, 0.1);
  const { pose, wrists } = body(f, {
    pelvis: new Frame([0.0, 0.945, 0], tilt(1, 6, 6)),
    chest: new Frame([-0.012, 1.264, -0.005], tilt(-5, 8, -5)),
    head: new Frame([0.0, 1.634, 0.012], tilt(-1, 64, -2)),
    legs: [
      { ankle: [-0.36, 0.125, -0.14], toes: [-0.75, -0.4, 0.7], knee: [-0.5, 0, 1] },
      { ankle: [0.045, 0.075, 0.03], toes: [0.12, 0, 1], knee: [0.05, 0, 1] },
    ],
    arms: [
      { wrist: [-0.43, 0.955, 0.08], elbow: [-0.35, -0.1, -1], palm: [0.5, -0.4, 0.5], grip: 0.95 },
      { wrist: [0.64, 1.5, 0.17], elbow: [0.05, -1, -0.3], palm: [0, -0.4, 1], grip: 0.9 },
    ],
  }, { muscle: 0.85, girth: 1.03 });
  head(f, pose.head, { hair: 'curls' });
  const at = pose.head;
  // The winged cap, its peak bent forward, its cheek pieces hanging loose.
  f.ellipsoid(at.p(0, 0.075, -0.026), [0.088, 0.075, 0.102], at.m, { k: 0.006 });
  f.ellipsoid(at.p(0, 0.13, 0.0), [0.048, 0.04, 0.066], at.turned(16, 0, 0), { k: 0.03 });
  for (const s of [-1, 1]) {
    chain(f, [at.p(s * 0.084, 0.045, -0.03), at.p(s * 0.09, -0.02, -0.03), at.p(s * 0.088, -0.07, -0.02)], [0.022, 0.018, 0.012], { k: 0.01 });
    f.ellipsoid(at.p(s * 0.058, 0.155, 0.045), [0.012, 0.06, 0.036], at.turned(24, 0, s * -22), { k: 0.008, disp: fur(UP, 0.006, 0.02), reach: 0.01 });
  }
  // The sword: a straight blade with a hook near its point.
  const grip: V3 = [-0.47, 0.885, 0.13], point: V3 = [-0.84, 1.1, 0.3], way = basisFrom(sub(point, grip), UP);
  chain(f, [[-0.36, 0.82, 0.08], grip], [0.015, 0.015]);
  f.cone(grip, point, [0.0125, 0.03], [0.011, 0.025], way, { k: 0.004 });
  chain(f, [[-0.7, 1.02, 0.236], [-0.71, 1.09, 0.24], [-0.665, 1.13, 0.22]], [0.017, 0.015, 0.012], { k: 0.006 });
  // The Gorgon's head, hung by the snakes of her hair.
  const face = new Scaled(f, [0.72, 1.355, 0.225], 0.8, tilt(4, 14, 4));
  head(face, new Frame([0, 0, 0]), { hair: 'curls', female: true, age: 0.2 });
  for (let i = 0; i < 9; i += 1) {
    const a = -2 + i * 0.5, r = 0.1, c = (u: number, v: number): V3 => face.at([r * u * Math.sin(a + 0.3 * v), 0.045 + r * u * Math.cos(a + 0.3 * v), 0.03 * Math.cos(i * 2.1) * v]);
    chain(f, [c(0.7, 0), c(1.1, 0.6), c(1.35, 0), c(1.5, 1)], [0.013, 0.011, 0.01, 0.007], { k: 0.005 });
  }
  chain(f, [face.at([0, 0.1, 0]), [0.69, 1.47, 0.2]], [0.03, 0.02], { k: 0.015 });
  // The cloak: thrown over the forearm, down in front and behind, and from there slantwise to the ground at his right foot.
  roll(f, [[0.31, 1.41, -0.085], [0.33, 1.49, -0.03], [0.35, 1.49, 0.05], [0.36, 1.41, 0.1]], [[0.1, 0.03], [0.1, 0.034], [0.1, 0.034], [0.1, 0.03]], { front: UP, folds: 7, high: 0.012, k: 0.014 });
  sheet(f, [0.26, 1.42, 0.08], [0.46, 1.42, 0.1], [0.5, 0.66], { front: FRONT, count: 4, high: 0.026, thick: 0.022, hem: 0.07, k: 0.02 });
  sheet(f, [0.21, 1.42, -0.1], [0.43, 1.42, -0.1], [0.72, 0.62], { front: BACK, count: 4, high: 0.026, thick: 0.024, hem: 0.05, k: 0.02, seed: 3 });
  roll(f, [[0.29, 0.92, -0.13], [0.16, 0.66, -0.19], [0.0, 0.4, -0.21], [-0.17, 0.16, -0.19], [-0.32, 0.02, -0.15]], [[0.1, 0.05], [0.115, 0.055], [0.13, 0.055], [0.15, 0.055], [0.14, 0.05]], { front: [0.3, 0.3, 1], folds: 9, high: 0.02, wind: 2, k: 0.03 });
  return { field: f, extent: { low: [-0.92, -0.11, -0.36], high: [0.94, 1.93, 0.42] }, head: pose.head, face: { c: at.p(0, 0.05, 0), r: 0.235 }, hands: [wrists[0], [0.68, 1.5, 0.19], [0.73, 1.33, 0.23], [0.71, 1.42, 0.23], [-0.55, 0.93, 0.17], [-0.67, 1.02, 0.22], [-0.79, 1.08, 0.28]], steep: true };
}

/** 67.250: Carpeaux's Ugolino in his tower, his fingers at his mouth, his four sons about his knees. */
export function ugolino(): Work {
  const f = new Field();
  // The plinth, its corners cut off.
  f.box([0, -0.085, 0.02], [0.54, 0.085, 0.47], undefined, 0.006);
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.half([s * 0.42, -0.085, 0.02 + t * 0.42], basisFrom([s, 0, t], UP), { op: CLIP, k: 0.006 }, { c: [s * 0.54, -0.085, 0.02 + t * 0.47], r: 0.25 });
  f.box([-0.02, 0.2, -0.14], [0.26, 0.27, 0.2], tilt(0, 10, 0), 0.07, { k: 0.03, disp: rock, reach: 0.028 });
  f.ellipsoid([0.0, 0.05, 0.27], [0.17, 0.12, 0.13], undefined, { k: 0.04, disp: rock, reach: 0.028 });
  const { pose, wrists } = body(f, {
    pelvis: new Frame([-0.04, 0.58, -0.08], tilt(14, 4, 0)),
    chest: new Frame([-0.03, 0.875, 0.035], tilt(34, 4, 3)),
    head: new Frame([0.03, 1.155, 0.215], tilt(20, 6, -2)),
    legs: [
      { ankle: [-0.035, 0.2, 0.34], toes: [0.1, -0.35, 1], knee: [-0.05, 0.7, 0.9] },
      { ankle: [0.05, 0.2, 0.3], toes: [-0.25, -0.35, 1], knee: [0.2, 0.8, 0.8] },
    ],
    arms: [
      { wrist: [-0.01, 0.935, 0.345], elbow: [-0.3, -1, 0.45], palm: [0.4, 0.1, -1], grip: 0.75 },
      { wrist: [0.115, 0.955, 0.33], elbow: [0.6, -1, 0.35], palm: [-0.5, 0.1, -1], grip: 0.55 },
    ],
    down: true,
  }, { muscle: 1.15, girth: 1.12 });
  head(f, pose.head, { hair: 'curls', age: 0.9 });
  // The sons are modelled at four fifths, three quarters and less; their places are given in the group's own measures.
  const son = (s: number, bones: (p: (x: number, y: number, z: number) => V3) => Pose, make: Make, face: Face): Bones => {
    const part = new Scaled(f, [0, 0, 0], s);
    const b = body(part, bones((x, y, z) => [x / s, y / s, z / s]), make);
    head(part, b.pose.head, face);
    return b;
  };
  const eldest = son(0.86, (p) => ({
    pelvis: new Frame(p(-0.33, 0.17, 0.14), tilt(4, 58, -6)),
    chest: new Frame(p(-0.315, 0.435, 0.19), tilt(8, 42, -8)),
    head: new Frame(p(-0.31, 0.745, 0.255), tilt(-26, 56, -10)),
    legs: [
      { ankle: p(-0.44, 0.05, 0.08), toes: [-0.18, -0.3, -1], knee: [0.2, 0.4, 1] },
      { ankle: p(-0.3, 0.05, -0.02), toes: [-0.2, -0.4, -1], knee: [0.8, 0.5, 0.5] },
    ],
    arms: [
      { wrist: p(-0.005, 0.5, 0.45), elbow: [-0.4, -0.7, 0.7], palm: [0.2, 0, -1], grip: 0.5 },
      { wrist: p(0.1, 0.58, 0.38), elbow: [0.4, -0.8, 0.6], palm: [-0.4, 0, -1], grip: 0.5 },
    ],
    down: true,
  }), { muscle: 0.8 }, { hair: 'curls', age: 0.2 });
  son(0.8, (p) => ({
    pelvis: new Frame(p(-0.33, 0.36, 0.0), tilt(6, 20, 8)),
    chest: new Frame(p(-0.335, 0.61, 0.02), tilt(8, 24, 10)),
    head: new Frame(p(-0.285, 0.89, 0.06), tilt(18, 40, 20)),
    legs: [
      { ankle: p(-0.41, 0.06, -0.2), toes: [-0.5, -0.2, 0.7], knee: [-0.3, 0, 1] },
      { ankle: p(-0.23, 0.06, -0.14), toes: [-0.2, -0.2, 0.8], knee: [-0.1, 0, 1] },
    ],
    arms: [
      { wrist: p(-0.42, 0.33, 0.13), elbow: [-0.7, 0, -0.6], grip: 0.3 },
      { wrist: p(-0.17, 0.64, 0.06), elbow: [0.2, -0.7, 0.4], grip: 0.3 },
    ],
    down: true,
  }), { muscle: 0.4, girth: 0.94 }, { hair: 'curls' });
  son(0.8, (p) => ({
    pelvis: new Frame(p(0.31, 0.62, -0.06), tilt(58, -30, 6)),
    chest: new Frame(p(0.235, 0.78, 0.11), tilt(70, -34, 0)),
    head: new Frame(p(0.17, 0.825, 0.3), tilt(50, -50, 14)),
    legs: [
      { ankle: p(0.2, 0.06, 0.06), toes: [0.2, -0.1, 1], knee: [0.1, 0, 1] },
      { ankle: p(0.35, 0.06, -0.12), toes: [0.6, -0.1, 1], knee: [0.6, 0, 1] },
    ],
    arms: [
      { wrist: p(0.06, 0.66, 0.32), elbow: [-0.2, -0.8, 0.2], palm: DOWN, grip: 0.4 },
      { wrist: p(0.18, 0.64, 0.4), elbow: [0.8, -0.6, 0.2], palm: DOWN, grip: 0.4 },
    ],
    down: true,
  }), { muscle: 0.5, girth: 0.95 }, { hair: 'curls' });
  son(0.68, (p) => ({
    pelvis: new Frame(p(0.33, 0.1, 0.1), tilt(-68, -46, 0)),
    chest: new Frame(p(0.21, 0.17, 0.24), tilt(-54, -44, 6)),
    head: new Frame(p(0.115, 0.32, 0.335), tilt(-10, -10, 34)),
    legs: [
      { ankle: p(0.4, 0.05, -0.28), toes: [0.4, -0.3, -1], knee: [0.3, 1, 0] },
      { ankle: p(0.47, 0.05, -0.16), toes: [0.8, -0.3, -0.6], knee: [0.8, 0.8, 0.2] },
    ],
    arms: [
      { wrist: p(0.08, 0.05, 0.35), elbow: [-0.6, 0.2, 0.5], grip: 0.3 },
      { wrist: p(0.37, 0.05, 0.33), elbow: [0.7, 0.2, 0.7], palm: DOWN, grip: 0.2 },
    ],
    down: true,
  }), { muscle: 0.2, girth: 1.05 }, { hair: 'curls', female: true });
  // A ring of his chain on the rock.
  for (let i = 0; i < 10; i += 1) {
    const [a, b] = [i, i + 1].map((j): V3 => [-0.14 + 0.055 * Math.cos((j * Math.PI) / 5), 0.07 + 0.03 * Math.sin((j * Math.PI) / 5), 0.4 + 0.035 * Math.sin((j * Math.PI) / 5)]) as [V3, V3];
    f.cone(a, b, [0.013, 0.013], [0.013, 0.013], basisFrom(sub(b, a), UP), { k: 0.004 });
  }
  const e = eldest.pose.head.o;
  return {
    field: f, extent: { low: [-0.72, -0.2, -0.5], high: [0.72, 1.36, 0.66] }, head: pose.head,
    hands: [wrists[0], wrists[1], [e[0] * 0.86, e[1] * 0.86 + 0.02, e[2] * 0.86], [-0.285, 0.91, 0.07], [0.17, 0.84, 0.31], [0.115, 0.33, 0.34], [0.06, 0.52, 0.45]], steep: true,
  };
}
