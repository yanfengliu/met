/** The Petrie Court's marble bust by Carpeaux, after The Met's four photographs of it (docs/research/interior-images.md #127). Worker-safe. */
import { CARVE, Field } from '../sculpture/field.js';
import type { Disp } from '../sculpture/field.js';
import { basisFrom, noise } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { chain } from './bits.js';
import { fold, roll } from './cloth.js';
import { Frame, tilt } from './frame.js';
import { head, tufts } from './head.js';
import { Scaled } from './scaled.js';
import type { Work } from './work.js';

const FRONT: V3 = [0, 0, 1], UP: V3 = [0, 1, 0];
/** Her head is a tenth smaller than the kit's (./head.ts). */
const SMALLER = 0.9;

/** Hair combed out to both sides from a parting over the brow, in thick waves that break into locks. `at` is the head, `high` how proud a wave stands. */
function swept({ o, m }: Frame, high: number): Disp {
  return (x, y, z) => {
    const dx = x - o[0], dy = y - o[1], dz = z - o[2];
    const a = m[0][0] * dx + m[0][1] * dy + m[0][2] * dz, b = m[1][0] * dx + m[1][1] * dy + m[1][2] * dz, c = m[2][0] * dx + m[2][1] * dy + m[2][2] * dz;
    const out = Math.abs(a), side = a < 0 ? 3.7 : 0;
    const lump = noise(a * 21 + side, b * 21, c * 21);
    const turn = Math.atan2(c + 0.03, b + 0.075) * 4.6 + 0.75 * Math.sin(out * 74 + 2.2 * lump + side) + 2.1 * noise(out * 8 + side, b * 15, c * 15);
    return high * (1.05 * fold(turn) + 0.4 * fold(2.7 * turn + 1.4 * lump) + 0.8 * lump - 0.85 - (out < 0.007 ? 0.5 : 0));
  };
}

/** 2019.220: a Black woman bound with a rope over breast and arms, who turns her head to her left and looks up and away; a full head of hair, swept out to both sides, and torn cloth under the breasts. */
export function whyBorn(): Work {
  const f = new Field();
  const turned = tilt(-4, -13, -3);
  const e = (c: V3, r: V3, k: number, turn = turned): void => { f.ellipsoid(c, r, turn, { k }); };
  // Chest, shoulders and the upper arms, which end under the rope.
  e([0.012, 0.225, -0.018], [0.138, 0.1, 0.082], 0);
  e([0.008, 0.292, -0.026], [0.12, 0.045, 0.06], 0.04);
  for (const [s, y, z] of [[-1, 0.266, -0.03], [1, 0.284, 0.004]] as const) {
    e([0.014 + 0.152 * s, y, z], [0.05, 0.054, 0.054], 0.035);
    f.cone([0.014 + 0.158 * s, y - 0.015, z], [0.014 + 0.168 * s, y - 0.085, z - 0.012], [0.043, 0.047], [0.04, 0.044], basisFrom([0, -1, 0], FRONT), { k: 0.02 });
    chain(f, [[-0.006 + 0.02 * s, y + 0.03, z + 0.038], [0.004 + 0.07 * s, y + 0.036, z + 0.03], [0.014 + 0.13 * s, y + 0.042, z + 0.004]], [0.0085, 0.008, 0.009], { k: 0.034 });
  }
  e([0.05, 0.18, 0.062], [0.056, 0.052, 0.053], 0.018);
  e([-0.076, 0.19, 0.046], [0.054, 0.05, 0.05], 0.018);
  const at = new Frame([-0.02, 0.457, 0.03], tilt(-7, 34, 4));
  const own = new Frame([at.o[0] / SMALLER, at.o[1] / SMALLER, at.o[2] / SMALLER], at.m);
  const p = (x: number, y: number, z: number): V3 => at.p(SMALLER * x, SMALLER * y, SMALLER * z);
  f.cone([-0.002, 0.305, -0.022], p(0, -0.05, -0.024), [0.066, 0.058], [0.049, 0.053], basisFrom(UP, FRONT), { k: 0.04 });
  // The cord of the neck that stands out as she turns.
  f.cone(p(-0.05, -0.05, -0.012), [0.012, 0.318, 0.034], [0.011, 0.012], [0.008, 0.008], basisFrom([0.3, -1, 0], FRONT), { k: 0.026 });
  f.cone(p(0.052, -0.05, -0.012), [0.03, 0.32, 0.03], [0.01, 0.011], [0.007, 0.007], basisFrom([0, -1, 0], FRONT), { k: 0.026 });
  const face = new Scaled(f, [0, 0, 0], SMALLER);
  head(face, own, { hair: 'none', female: true });
  // Her own features: a broad nose, full lips, high cheeks, brows drawn together.
  const own3 = (x: number, y: number, z: number, r: V3, k: number, op?: number): void => { face.ellipsoid(own.p(x, y, z), r, own.m, op === undefined ? { k } : { k, op }); };
  own3(0, -0.0365, 0.0985, [0.0125, 0.0082, 0.0098], 0.006);
  for (const s of [-1, 1]) {
    own3(s * 0.0142, -0.0375, 0.0885, [0.0082, 0.0072, 0.0105], 0.005);
    own3(s * 0.007, -0.0452, 0.0965, [0.0042, 0.003, 0.006], 0.002, CARVE);
    own3(s * 0.045, -0.02, 0.056, [0.02, 0.016, 0.018], 0.022);
    own3(s * 0.036, -0.054, 0.05, [0.026, 0.028, 0.024], 0.022);
    chain(face, [own.p(0, -0.0574, 0.0905), own.p(s * 0.0125, -0.059, 0.087), own.p(s * 0.0245, -0.0648, 0.0768)], [0.0059, 0.0053, 0.0024], { k: 0.004 });
    chain(face, [own.p(0, -0.0725, 0.0892), own.p(s * 0.0115, -0.0716, 0.086), own.p(s * 0.0228, -0.0668, 0.077)], [0.0068, 0.006, 0.0024], { k: 0.004 });
    chain(face, [own.p(0, -0.065, 0.0985), own.p(s * 0.012, -0.0653, 0.094), own.p(s * 0.0238, -0.0668, 0.0835)], [0.0022, 0.0022, 0.0018], { k: 0.003, op: CARVE });
  }
  // The brows drawn together over the nose: a shallow furrow on each side of its root.
  for (const s of [-1, 1]) chain(face, [own.p(s * 0.0062, 0.012, 0.0945), own.p(s * 0.0078, 0.0245, 0.0935)], [0.0016, 0.0012], { k: 0.005, op: CARVE });
  // The hair: parted over the brow, out over the ears in two wings, thick behind, its ends torn.
  const mane = { k: 0.004, disp: swept(own, 0.0145), reach: 0.026 };
  const ends = { k: 0.006, disp: tufts(own, 0.034, 0.019, 0.85), reach: 0.026 };
  const mass = (x: number, y: number, z: number, r: V3, o: typeof mane, turn: V3 = [0, 0, 0]): void => { face.ellipsoid(own.p(x, y, z), r, own.turned(...turn), o); };
  mass(0, 0.058, -0.03, [0.088, 0.076, 0.094], mane);
  for (const s of [-1, 1]) {
    mass(s * 0.046, 0.083, 0.03, [0.048, 0.033, 0.044], mane, [12, 0, s * -16]);
    mass(s * 0.108, 0.04, -0.016, [0.066, 0.048, 0.066], mane, [0, s * 18, s * -24]);
    mass(s * 0.146, 0.0, -0.034, [0.034, 0.038, 0.046], mane, [0, 0, s * -30]);
    mass(s * 0.112, -0.032, -0.062, [0.046, 0.042, 0.046], ends);
  }
  mass(0, 0.012, -0.108, [0.1, 0.074, 0.058], mane);
  mass(0, -0.05, -0.098, [0.072, 0.036, 0.04], ends);
  // The rope: twice over the arms, once across the breast, its strands laid from left to right.
  const laid = (x: number, y: number, z: number): number => 0.0036 * Math.abs(Math.cos(170 * (0.8 * x + 0.8 * z - 0.9 * y))) - 0.0022;
  const rope = (points: readonly V3[]): void => { chain(f, points, points.map(() => 0.0088), { k: 0.0015, disp: laid, reach: 0.005 }); };
  rope([[-0.196, 0.226, -0.03], [-0.187, 0.236, 0.016], [-0.158, 0.243, 0.032], [-0.108, 0.241, 0.063], [-0.05, 0.234, 0.083], [0.02, 0.226, 0.091], [0.078, 0.22, 0.092], [0.13, 0.222, 0.066], [0.185, 0.24, 0.046], [0.219, 0.262, 0.014], [0.222, 0.27, -0.03], [0.19, 0.276, -0.056]]);
  rope([[-0.196, 0.226, -0.03], [-0.198, 0.206, 0.006], [-0.172, 0.176, 0.05], [-0.128, 0.142, 0.082], [-0.07, 0.117, 0.098]]);
  rope([[0.222, 0.27, -0.03], [0.228, 0.236, 0.012], [0.198, 0.206, 0.05], [0.172, 0.178, 0.066], [0.156, 0.14, 0.074]]);
  // Torn cloth: gathered folds from arm to arm under the breasts, falling to a point over the block, and across the back.
  const folds: Disp = (x, y, z) => {
    const u = 6.2 * Math.atan2(x - 0.01, z + 0.01) + 2.2 * noise(x * 13, y * 9, z * 13) + 9 * y;
    return 0.013 * (0.95 * fold(u) + 0.35 * fold(2.2 * u + 1) - 0.75) * Math.min(1, Math.max(0, (0.235 - y) * 14));
  };
  f.cone([0.005, 0.088, 0], [0.012, 0.17, -0.012], [0.052, 0.05], [0.128, 0.078], basisFrom(UP, FRONT), { k: 0.012, disp: folds, reach: 0.022 });
  const cloth = { front: FRONT, folds: 5, high: 0.0105, k: 0.01 };
  roll(f, [[-0.18, 0.206, 0.012], [-0.135, 0.17, 0.058], [-0.072, 0.142, 0.086], [0.0, 0.12, 0.1]], [[0.018, 0.017], [0.024, 0.019], [0.025, 0.018], [0.022, 0.016]], { ...cloth, wind: 26, seed: 2 });
  roll(f, [[-0.15, 0.158, 0.03], [-0.085, 0.118, 0.07], [0.01, 0.104, 0.082]], [[0.022, 0.02], [0.026, 0.022], [0.02, 0.016]], { ...cloth, wind: 18, seed: 5 });
  roll(f, [[0.206, 0.216, 0.014], [0.174, 0.168, 0.056], [0.108, 0.132, 0.086], [0.03, 0.112, 0.1]], [[0.022, 0.018], [0.031, 0.022], [0.031, 0.021], [0.023, 0.016]], { ...cloth, wind: 24, seed: 7 });
  roll(f, [[0.194, 0.206, -0.03], [0.19, 0.154, 0.018], [0.164, 0.112, 0.044]], [[0.028, 0.024], [0.032, 0.028], [0.018, 0.018]], { ...cloth, wind: 14, seed: 9 });
  f.ellipsoid([0.016, 0.215, -0.066], [0.15, 0.098, 0.052], turned, { k: 0.014, disp: (x, y, z) => folds(x, y, z) + 0.006 * noise(x * 24, y * 24, z * 24), reach: 0.024 });
  f.ellipsoid([0.02, 0.292, -0.09], [0.13, 0.02, 0.028], tilt(-20, -13, 4), { k: 0.03, disp: (x, y, z) => 0.007 * noise(x * 26, y * 22, z * 26), reach: 0.014 });
  // The block: a moulded neck on a square foot, on which its words are cut.
  f.box([0, 0.085, -0.002], [0.056, 0.02, 0.052], undefined, 0.006, { k: 0.006 });
  f.box([0, 0.058, -0.002], [0.074, 0.012, 0.07], undefined, 0.006, { k: 0.003 });
  f.box([0, 0.024, -0.002], [0.09, 0.024, 0.085], undefined, 0.002);
  return { field: f, extent: { low: [-0.26, 0, -0.17], high: [0.26, 0.62, 0.2] }, head: at, face: { c: p(0, -0.022, 0.03), r: 0.142 }, grain: 0.42 };
}
