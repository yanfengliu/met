/** The Petrie Court's marbles nearest its east door, after The Met's photographs of each (docs/research/interior-images.md #126). Worker-safe. */
import { CARVE, Field } from '../sculpture/field.js';
import { basisFrom, mix, noise, smooth } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { chain, fur, oval, slab } from './bits.js';
import { body } from './body.js';
import { clothe, garment, roll, sheet } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head, tufts } from './head.js';
import { Scaled } from './scaled.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1], BACK: V3 = [0, 0, -1], DOWN: V3 = [0, -1, 0], UP: V3 = [0, 1, 0];
const rock = (x: number, y: number, z: number): number => 0.016 * noise(x * 9, y * 9, z * 9) + 0.006 * noise(x * 31, y * 31, z * 31);

/** 14.40.673: Houdon's bather on a rock under her cloth, one hand on her knee, the other beside her, looking down at the water. */
export function bather(): Work {
  const f = new Field();
  oval(f, -0.12, 0.14, 0.44, 0.4, 0.06);
  f.box([0.17, 0.19, -0.05], [0.27, 0.2, 0.22], tilt(0, -14, 0), 0.05, { k: 0.02, disp: rock, reach: 0.024 });
  const { pose, wrists } = body(f, {
    pelvis: new Frame([0.0, 0.5, 0.0], tilt(6, -24, 3)),
    chest: new Frame([-0.015, 0.806, 0.045], tilt(13, -14, 6)),
    head: new Frame([-0.05, 1.155, 0.15], tilt(27, -38, 7)),
    legs: [
      { ankle: [-0.13, 0.1, 0.0], toes: [0.5, -0.25, -0.6], knee: [-0.8, 0.1, 0.55] },
      { ankle: [-0.34, 0.09, 0.44], toes: [-0.72, -0.08, 0.6], knee: [-0.3, 0.9, 0.6] },
    ],
    arms: [
      { wrist: [-0.19, 0.602, 0.255], elbow: [-0.75, -0.25, -0.6], palm: DOWN, grip: 0.12 },
      { wrist: [0.29, 0.46, 0.07], elbow: [0.35, 0.1, -0.9], palm: DOWN, grip: 0.1 },
    ],
    down: true,
  }, { female: true, muscle: 0.2, girth: 1.02 });
  head(f, pose.head, { hair: 'waves', female: true, oval: true });
  // The hair is drawn up into a knot on the crown; loose curls lie on the nape.
  const at = pose.head;
  const curls = { k: 0.008, disp: tufts(at, 0.026, 0.007, 0.9), reach: 0.012 };
  f.ellipsoid(at.p(0, 0.122, -0.052), [0.041, 0.03, 0.037], at.m, curls);
  for (const [x, y, z] of [[0.048, -0.05, -0.06], [0.01, -0.062, -0.075], [-0.034, -0.052, -0.066], [0.03, -0.095, -0.064]] as const) f.ellipsoid(at.p(x, y, z), [0.021, 0.036, 0.02], at.m, curls);
  // The cloth she sits on, down over the rock in deep folds between her legs and beside her hip.
  sheet(f, [-0.16, 0.4, 0.13], [0.2, 0.42, 0.21], [0.36, 0.42], { front: [-0.25, 0, 1], count: 5, high: 0.032, thick: 0.03, hem: 0.03, k: 0.03, lean: [-0.12, -1, 0.1] });
  sheet(f, [0.12, 0.42, 0.2], [0.33, 0.42, 0.1], [0.4, 0.3], { front: [0.4, 0, 1], count: 4, high: 0.026, thick: 0.026, hem: 0.06, k: 0.03, seed: 3 });
  roll(f, [[0.32, 0.43, 0.02], [0.24, 0.425, 0.16], [0.08, 0.39, 0.22], [-0.1, 0.36, 0.2], [-0.22, 0.33, 0.12]], [[0.05, 0.028], [0.05, 0.032], [0.05, 0.034], [0.045, 0.032], [0.035, 0.025]], { front: UP, folds: 5, high: 0.008, k: 0.026 });
  return { field: f, extent: { low: [-0.62, -0.07, -0.36], high: [0.5, 1.42, 0.64] }, head: pose.head, hands: wrists, steep: true };
}

/** 67.197: Lemoyne's young woman who starts back, a hand to her breast, from the small Cupid at her knee. */
export function crainte(): Work {
  const f = new Field(), nude = new Field();
  const stand = {
    pelvis: new Frame([-0.045, 0.945, 0], tilt(2, -4, -7)),
    chest: new Frame([-0.008, 1.258, 0], tilt(3, -10, 7)),
    head: new Frame([0.04, 1.612, 0.05], tilt(20, -36, 10)),
    legs: [
      { ankle: [-0.06, 0.075, 0.05], toes: [-0.2, 0, 1], knee: [-0.1, 0, 1] },
      { ankle: [0.2, 0.08, 0.05], toes: [0.6, 0, 1], knee: [0.4, 0, 1] },
    ],
    arms: [
      { wrist: [-0.07, 1.235, 0.2], elbow: [-1, -0.55, 0.05], palm: [0.2, 0.2, -1], grip: 0.3 },
      { wrist: [0.33, 0.93, 0.14], elbow: [0.35, -0.1, -1], palm: DOWN, grip: 0.05 },
    ],
  } as const;
  const make = { female: true, muscle: 0.2, girth: 1.0 };
  body(nude, stand, make);
  slab(f, -0.09, 0.03, 0.41, 0.27, 0.13);
  f.box([-0.08, 0.0, 0.02], [0.37, 0.035, 0.22], undefined, 0.03, { k: 0.02, disp: rock, reach: 0.024 });
  const { pose, wrists } = body(f, stand, make);
  head(f, pose.head, { hair: 'bun', female: true, oval: true, band: true });
  roll(f, [pose.head.p(-0.06, -0.02, -0.02), pose.head.p(-0.078, -0.1, 0.0), pose.chest.p(-0.085, 0.17, 0.05), pose.chest.p(-0.06, 0.09, 0.085)], [[0.018, 0.015], [0.018, 0.015], [0.016, 0.012], [0.009, 0.007]], { front: FRONT, folds: 3, high: 0.004, wind: 45, k: 0.006 });
  // The shift, slipped from both breasts; from the hips it falls to her right foot, its edge drawn aside over the left thigh.
  clothe(f, nude, garment({ x: -0.03, z: 0, count: 15, high: 0.014, hem: 0.8, top: 1.2, seed: 5 }), { thick: 0.018, hem: 0.8, keep: (c) => Math.abs(c[0] + 0.02) < 0.17 && c[1] < 1.13 && c[1] > 0.94, falls: false });
  const skirt = garment({ x: -0.05, z: -0.01, count: 15, high: 0.024, hem: 0.03, top: 1.0, seed: 9, zigzag: 0.02, sway: 1.4 });
  const drawn = (x: number, y: number, z: number): number => skirt(x, y, z) - 1.3 * Math.max(0, x - 0.02 - 0.26 * smooth(0.42, 0.72, y) - 0.02 * noise(y * 9, 2, z * 4)) * smooth(0.95, 0.8, y);
  clothe(f, nude, drawn, { thick: 0.024, hem: 0.03, keep: (c) => Math.abs(c[0] + 0.02) < 0.2 && c[1] < 1.0 && c[1] > 0.16 });
  roll(f, [[-0.165, 1.14, 0], [-0.1, 1.135, 0.095], [0.02, 1.12, 0.125], [0.12, 1.15, 0.075], [0.155, 1.18, -0.02]], [[0.028, 0.036], [0.028, 0.04], [0.028, 0.042], [0.028, 0.04], [0.026, 0.036]], { front: UP, folds: 5, high: 0.008, k: 0.016 });
  roll(f, [[-0.2, 0.94, 0.05], [-0.1, 0.92, 0.14], [0.04, 0.87, 0.16], [0.16, 0.84, 0.1], [0.24, 0.86, 0.0]], [[0.035, 0.05], [0.04, 0.06], [0.04, 0.062], [0.04, 0.055], [0.035, 0.045]], { front: UP, folds: 5, high: 0.012, k: 0.022 });
  sheet(f, [-0.19, 0.95, -0.09], [0.2, 0.95, -0.1], [0.9, 0.86], { front: BACK, count: 6, high: 0.028, thick: 0.03, hem: 0.03, k: 0.03 });
  sheet(f, [0.1, 0.86, -0.04], [0.29, 0.85, -0.12], [0.72, 0.5], { front: [0.4, 0, 0.9], count: 4, high: 0.028, thick: 0.03, hem: 0.06, seed: 4, lean: [0.06, -1, 0], k: 0.03 });
  roll(f, [[-0.27, 1.36, -0.02], [-0.33, 1.29, 0.04], [-0.27, 1.22, 0.12], [-0.17, 1.17, 0.13]], [[0.05, 0.042], [0.055, 0.045], [0.045, 0.04], [0.035, 0.03]], { front: FRONT, folds: 6, high: 0.007, k: 0.02 });
  // Cupid, a child of three: a small body under a large head.
  const turn = tilt(0, 34, 0);
  const child = new Scaled(f, [-0.335, 0.0, 0.13], 0.42, turn);
  const own = body(child, {
    pelvis: new Frame([0, 0.945, 0], tilt(6, 0, 5)),
    chest: new Frame([0.01, 1.24, -0.01], tilt(-8, 8, -5)),
    head: new Frame([0.0, 1.62, 0.05], tilt(6, -40, 4)),
    legs: [
      { ankle: [-0.1, 0.075, 0.04], toes: [-0.3, 0, 1], knee: [-0.1, 0, 1] },
      { ankle: [0.12, 0.085, -0.12], toes: [0.3, 0, 1], knee: [0.2, 0, 1] },
    ],
    arms: [
      { wrist: [-0.38, 1.0, 0.16], elbow: [-0.5, 0, -1], grip: 0.5 },
      { wrist: [0.38, 1.78, 0.12], elbow: [0.8, -0.5, -0.3], palm: FRONT, grip: 0.2 },
    ],
  }, { muscle: 0.05, girth: 1.55 });
  child.ellipsoid([0, 1.05, 0.075], [0.15, 0.16, 0.1], undefined, { k: 0.05 });
  const face = new Scaled(f, child.at(own.pose.head.o), 0.68, turn);
  head(face, new Frame([0, 0.02, 0], own.pose.head.m), { hair: 'curls', female: true });
  for (const s of [-1, 1]) child.ellipsoid([s * 0.2, 1.32, -0.2], [0.15, 0.24, 0.022], tilt(0, s * 38, s * -36), { k: 0.02, disp: fur([s * 0.7, -0.7, 0], 0.012, 0.05), reach: 0.02 });
  return { field: f, extent: { low: [-0.6, -0.14, -0.36], high: [0.52, 1.88, 0.46] }, head: pose.head, hands: [[-0.0, 1.24, 0.21], [0.37, 0.85, 0.17], wrists[0], child.at(own.pose.head.p(0, 0.06, 0))], steep: true };
}

/** The vase's outline: radius at a height, in metres, over 66.29.2's record of 1.77. */
const OUTLINE: readonly (readonly [y: number, r: number])[] = [
  [0.16, 0.3], [0.2, 0.312], [0.26, 0.308], [0.3, 0.275], [0.33, 0.232], [0.4, 0.185], [0.48, 0.152], [0.515, 0.15], [0.53, 0.2], [0.57, 0.214], [0.61, 0.2], [0.625, 0.19],
  [0.65, 0.285], [0.7, 0.375], [0.77, 0.438], [0.85, 0.462], [0.9, 0.452], [0.925, 0.42], [0.95, 0.4], [1.1, 0.393], [1.3, 0.402], [1.43, 0.418], [1.445, 0.436], [1.475, 0.436],
  [1.49, 0.405], [1.54, 0.41], [1.585, 0.45], [1.61, 0.54], [1.62, 0.628], [1.66, 0.66], [1.71, 0.655], [1.75, 0.612], [1.772, 0.585],
];

/** 66.29.2 and its mate 66.29.1: the great vases of Autumn, a satyr's face among vines on each side, rams' heads for handles, a fluted bowl. */
export function autumn(): Work {
  const f = new Field();
  f.box([0, 0.08, 0], [0.33, 0.08, 0.33], undefined, 0.004);
  const top = 1.772, half: V3 = [0.72, 0.82, 0.72], mid = 0.16 + half[1];
  const around = (a: number, n: number): number => 0.5 + 0.5 * Math.cos(a * n);
  const turned = (x: number, y: number, z: number): number => {
    const r = Math.hypot(x, z), a = Math.atan2(x, z);
    let i = 1;
    while (i < OUTLINE.length - 1 && (OUTLINE[i]?.[0] ?? 0) < y) i += 1;
    const [y0, r0] = OUTLINE[i - 1] ?? [0, 0], [y1, r1] = OUTLINE[i] ?? [1, 0];
    const slope = (r1 - r0) / (y1 - y0);
    // Eggs on the rim, swelling flutes on the bowl, long leaves down the stem, a plait on the foot.
    const relief = 0.021 * (Math.sqrt(around(a, 28)) - 0.6) * smooth(1.61, 1.64, y) * smooth(1.755, 1.73, y)
      + 0.026 * (Math.sqrt(around(a, 34)) - 0.75) * smooth(0.64, 0.7, y) * smooth(0.92, 0.885, y)
      + 0.012 * (around(a, 12) - 0.5) * smooth(0.31, 0.35, y) * smooth(0.51, 0.46, y)
      + 0.006 * Math.cos(a * 40 + 70 * y) * smooth(0.2, 0.215, y) * smooth(0.275, 0.26, y);
    const side = (r - mix(r0, r1, Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))) - relief) / Math.hypot(1, Math.min(3, Math.abs(slope)));
    return Math.max(side, y - top, 0.15 - y);
  };
  // A box that holds the whole vase, brought in to the turned form.
  f.box([0, mid, 0], half, undefined, 0, {
    disp: (x, y, z) => Math.max(Math.abs(x) - half[0], Math.abs(y - mid) - half[1], Math.abs(z) - half[2]) - turned(x, y, z), reach: 1,
  });
  f.ellipsoid([0, 1.8, 0], [0.5, 0.15, 0.5], undefined, { op: CARVE, k: 0.02 });
  const on = (a: number, y: number, r: number): V3 => [r * Math.sin(a), y, r * Math.cos(a)];
  for (const side of [0, Math.PI]) {
    const at = new Frame(on(side, 1.3, 0.408), tilt(6, side === 0 ? 0 : 180, 0));
    head(f, at, { hair: 'curls', beard: true, goat: true, age: 0.35 });
    // The vine: from the satyr's temples to the handles, with leaves and grapes under it.
    for (const s of [-1, 1]) {
      chain(f, [[0.22, 1.42], [0.45, 1.36], [0.72, 1.33], [1.0, 1.37], [1.3, 1.3]].map(([a = 0, y = 0]) => on(side + s * a, y, 0.418)), [0.016, 0.014, 0.014, 0.013, 0.012], { k: 0.01 });
      for (const [a, y, n] of [[0.42, 1.24, 9], [0.7, 1.2, 11], [1.04, 1.25, 8]] as const) {
        for (let i = 0; i < n; i += 1) {
          // Rows of three, two and one that hang to a point.
          const row = Math.floor(i / 3), w = 0.05 - 0.012 * row;
          f.ellipsoid(on(side + s * a + (w * ((i % 3) - 1) + 0.008 * Math.sin(i * 5)) / 0.42, y - 0.044 * row - 0.012 * (i % 2), 0.424 + 0.016 * (i % 3 === 1 ? 1 : 0)), [0.026, 0.027, 0.026], undefined, { k: 0.002 });
        }
      }
      for (const [a, y, t] of [[0.33, 1.33, 20], [0.55, 1.31, -25], [0.84, 1.28, 15], [1.16, 1.33, -10]] as const) {
        const c = on(side + s * a, y, 0.42);
        for (let i = 0; i < 5; i += 1) {
          const u = ((i - 2) * 58 + t) * (Math.PI / 180);
          const q = on(side + s * a + (0.034 * Math.sin(u)) / 0.42, y - 0.034 * Math.cos(u), 0.424);
          f.cone(c, q, [0.013, 0.008], [0.019, 0.008], basisFrom([q[0] - c[0], q[1] - c[1], q[2] - c[2]], on(side + s * a, 0, 1)), { k: 0.008 });
        }
      }
    }
    for (let i = 0; i < 9; i += 1) f.ellipsoid(on(side + 0.11 * ((i % 3) - 1) * (1 - i / 11), 1.13 - 0.044 * Math.floor(i / 3) - 0.012 * (i % 2), 0.412 + 0.014 * (i % 3 === 1 ? 1 : 0)), [0.026, 0.027, 0.026], undefined, { k: 0.002 });
  }
  // A ram's head on each side: brow, muzzle, ears, and horns that curl back to the drum.
  for (const s of [-1, 1]) {
    const side = (s * Math.PI) / 2, m = basisFrom(UP, [s, 0, 0]);
    const p = (x: number, y: number, z: number): V3 => [s * (0.45 + z), 0.98 + y, -s * x];
    f.ellipsoid(p(0, 0.02, 0.05), [0.062, 0.075, 0.075], m, { k: 0.03, disp: fur(DOWN, 0.006, 0.03), reach: 0.012 });
    f.cone(p(0, 0.0, 0.1), p(0, -0.1, 0.155), [0.044, 0.046], [0.03, 0.031], basisFrom([s * 0.055, -0.1, 0], [s, 0, 0]), { k: 0.02 });
    for (const e of [-1, 1]) {
      f.ellipsoid(p(e * 0.044, 0.0, 0.112), [0.011, 0.009, 0.011], m, { k: 0.004 });
      chain(f, [[0.03, 0.075, 0.06], [0.055, 0.125, 0.03], [0.09, 0.12, -0.01], [0.108, 0.06, 0.0], [0.1, 0.0, 0.03], [0.078, -0.02, 0.06]].map(([x = 0, y = 0, z = 0]) => p(e * x, y, z)), [0.026, 0.026, 0.024, 0.021, 0.016, 0.01], { k: 0.008, disp: (x, y, z) => 0.003 * Math.sin((x + y * 1.3 + z) * 260), reach: 0.006 });
    }
    roll(f, [on(side, 0.96, 0.45), on(side, 0.86, 0.5), on(side, 0.75, 0.48)], [[0.05, 0.03], [0.04, 0.026], [0.02, 0.016]], { front: [s, 0, 0], folds: 5, high: 0.007, k: 0.016 });
  }
  return { field: f, extent: { low: [-0.72, 0, -0.72], high: [0.72, 1.8, 0.72] }, head: new Frame(on(0, 1.3, 0.408)), steep: true };
}
