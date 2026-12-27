/** A skirt: one tube from the waist, over the hips, to a hem that is wider than what it hangs from, so that it falls in folds. */
import type { Body } from '../body/form.js';
import { Tube } from '../body/tube.js';
import { creases, grown, smooth, stirred, tapered } from './cut.js';
import { fold } from './folds.js';
import type { Folds } from './folds.js';
import { skirtFolds } from './fold-plans.js';
import { Garment, hang, idAt } from './pattern.js';
import type { Fabric, Strip } from './pattern.js';

const COLS = 80;

export interface SkirtCut {
  /** Heights of the band's top and of the hem over the floor. */
  readonly rise: number;
  readonly bottom: number;
  /** Ease over the hips and at the hem. */
  readonly hip: number;
  readonly hem: number;
  /** How many pleats there are and how deep they go, metres: 0 for a smooth cut. */
  readonly pleats: number;
  readonly deep: number;
  readonly fabric: Fabric;
  readonly creased: number;
  readonly seed: number;
}

export interface Skirt {
  readonly garment: Garment;
  readonly x: Float64Array;
  readonly strip: Strip;
  readonly folds: Folds;
}

export function skirt(body: Body, cut: SkirtCut): Skirt {
  const g = new Garment(), torso = body.trunk;
  const own = (s: number, angle: number): number => {
    const q = torso.point(s, angle);
    return Math.abs(Math.abs(Math.sin(angle)) > 0.5 ? q[0] : q[2]);
  };
  const line = body.crotch + 0.08, side = own(line, Math.PI / 2) + cut.hip, front = own(body.crotch + 0.09, 0) + cut.hip * 0.7 + 0.008, back = own(line, Math.PI) + cut.hip * 0.8;
  // From the hips to the waist it follows the body, with less room the higher it gets.
  const waist = cut.rise - 0.03, round = [0.22, 0.45, 0.7].map((t) => {
    const s = line + 0.02 + (waist - line - 0.02) * t, room = 0.006 + (cut.hip - 0.004) * (1 - t);
    return [s, own(s, Math.PI / 2) + room, own(s, Math.PI / 2) + room, Math.min(front, own(s, 0) + room), Math.min(back, own(s, Math.PI) + room)] as const;
  });
  const tube = new Tube([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [
    [cut.bottom - 0.01, side + cut.hem, side + cut.hem, front + cut.hem, back + cut.hem], [line - 0.02, side, side, front, back], [line + 0.02, side, side, front, back], ...round,
    ...[waist, cut.rise].map((s) => [s, own(s, Math.PI / 2) + 0.005, own(s, Math.PI / 2) + 0.005, own(s, 0) + 0.005, own(s, Math.PI) + 0.005] as const),
  ], 2.2);
  const rows = 4 * Math.round((cut.rise - cut.bottom) / 0.017 / 4) + 1;
  const strip = g.strip(rows, COLS, true, (i, j) => {
    const s = cut.rise + ((cut.bottom - cut.rise) * i) / (rows - 1), angle = Math.PI + (j / COLS) * 2 * Math.PI;
    return tube.point(s, angle, cut.deep * Math.sin(angle * cut.pleats) * smooth(cut.rise - 0.05, cut.rise - 0.16, s));
  });
  const held = new Set<number>();
  for (let i = 0; i < 3; i++) for (let j = 0; j < COLS; j++) held.add(idAt(strip, i, j));
  const cutAt = g.shape(), solids = [grown(torso, 0), ...body.thigh.map((t) => tapered(t, body.crotch + 0.02))], legs = [...body.thigh, ...body.shin].map((t) => grown(t, 0));
  const x = hang(g, {
    fabric: cut.fabric, solidsOf: (i) => ((cutAt[i * 3 + 1] ?? 0) > body.crotch - 0.04 ? solids : legs), weight: (i) => (held.has(i) ? 0 : 1),
    stir: (i, axis) => stirred(cut.seed, i, axis) * 0.002, worn: creases(cut.seed, cut.creased),
    passes: [
      { steps: 140, rounds: 6, fall: 0.0007, keep: 0.92, gap: 0.006, grip: 0.3 },
      { steps: 100, rounds: 8, fall: 0.0004, keep: 0.9, gap: 0.005, grip: 0.4 },
      { steps: 40, rounds: 10, fall: 0.0002, keep: 0.85, gap: 0.004, grip: 0.5 },
    ],
  });
  return { garment: g, x, strip, folds: fold(g, x, skirtFolds(body, cut.pleats > 0 ? 0.015 : 0.05, cut.seed)) };
}
