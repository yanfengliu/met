/**
 * Jeans and trousers: a seat that parts at the crotch into two legs, as the tops part at the armpits. The legs are cut a little long, so they break on the shoe.
 */
import { B, RIGHT_LEG } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { hitBall, limb } from '../body/form.js';
import type { Ball, Body } from '../body/form.js';
import { Tube } from '../body/tube.js';
import type { Section } from '../body/tube.js';
import { bent, creases, grown, lerp, moved, reach, smooth, stirred } from './cut.js';
import { Garment, hang, idAt } from './pattern.js';
import type { Fabric, Strip } from './pattern.js';
import type { Solid } from './cloth.js';
import { fold } from './folds.js';
import type { Folds } from './folds.js';
import { trouserFolds } from './fold-plans.js';
import type { TrouserFolds } from './fold-plans.js';

/** Columns round half the seat and across the crotch between the legs. */
const HALF = 32, INSEAM = 8;
const SEAT = 2 * HALF, LEG = HALF + INSEAM;

export interface TrouserCut {
  /** Height of the waistband's top over the floor. */
  readonly rise: number;
  /** Ease round the hips, the thigh, the knee and the hem. */
  readonly hip: number;
  readonly thigh: number;
  readonly knee: number;
  readonly hem: number;
  /** Height of the hem over the floor, as cut: lower than it hangs. */
  readonly bottom: number;
  readonly fabric: Fabric;
  readonly creased: number;
  readonly seed: number;
}

export interface Trousers {
  readonly garment: Garment;
  readonly x: Float64Array;
  readonly seat: Strip;
  readonly legs: readonly [Strip, Strip];
  readonly folds: Folds;
}

/** Roughly a shoe, for a hem to break on. */
export function shoeBall(body: Body, k: 0 | 1): Ball {
  const foot = body.joints.p[B.foot + k * RIGHT_LEG] ?? [0, 0, 0], size = body.figure.height / 1.76;
  return { c: [foot[0], 0.03 * size, 0.055 * size], r: [0.05 * size, 0.062 * size, 0.135 * size] };
}

export function trousers(body: Body, cut: TrouserCut, spare: TrouserFolds): Trousers {
  const g = new Garment();
  const p = body.joints.p;
  const at = (j: number): V3 => p[j] ?? [0, 0, 0];
  const fork = body.crotch - 0.012;
  const own = (s: number, angle: number): number => {
    const q = body.trunk.point(s, angle);
    return Math.abs(Math.abs(Math.sin(angle)) > 0.5 ? q[0] : q[2]);
  };
  const hipWide = own(body.crotch + 0.07, Math.PI / 2);
  const seatAt = (s: number, ease: number): Section => {
    const w = Math.max(own(s, Math.PI / 2), s < body.crotch + 0.07 ? hipWide : 0) + ease;
    // The thighs stand a little proud of the belly's foot in front.
    const front = Math.max(own(s, 0), s < body.crotch + 0.1 ? own(body.crotch + 0.09, 0) : 0);
    return [s, w, w, front + ease * 0.6 + 0.004, own(s, Math.PI) + ease * 0.7];
  };
  const seatTube = new Tube([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [
    seatAt(fork, cut.hip * 0.8), seatAt(body.crotch + 0.06, cut.hip), seatAt(body.crotch + 0.13, cut.hip), seatAt(cut.rise - 0.03, 0.006), seatAt(cut.rise, 0.005),
  ], 2.3);
  const legTube = ([0, 1] as const).map((k) => {
    const side = k === 0 ? 1 : -1, o = k * RIGHT_LEG;
    const hip = at(B.thigh + o), knee = at(B.shin + o), foot = at(B.foot + o);
    const thigh = Math.hypot(knee[0] - hip[0], knee[1] - hip[1]), shin = Math.hypot(foot[0] - knee[0], foot[1] - knee[1]);
    const total = thigh + (knee[1] - cut.bottom);
    const calf = 0.45 * cut.knee + 0.55 * cut.hem;
    const a = limb(hip, knee, side, [reach(body.thigh[k], 0, cut.thigh), reach(body.thigh[k], 0.1, cut.thigh), reach(body.thigh[k], thigh * 0.55, (cut.thigh + cut.knee) / 2), reach(body.thigh[k], thigh, cut.knee), moved(reach(body.thigh[k], thigh, cut.knee), thigh + 0.09)]);
    // Below the knee the leg is cut straight: the calf fills it and the ankle does not.
    const kneeReach = reach(body.shin[k], 0, cut.knee), ankle = reach(body.shin[k], shin * 0.82, 0);
    const mean = (kneeReach[1] + kneeReach[2] + kneeReach[3] + kneeReach[4]) / 4, round = (ankle[1] + ankle[2] + ankle[3] + ankle[4]) / 4 + cut.hem;
    const b = limb(knee, foot, side, [
      [-0.09, kneeReach[1], kneeReach[2], kneeReach[3], kneeReach[4]], [0, kneeReach[1], kneeReach[2], kneeReach[3], kneeReach[4]],
      reach(body.shin[k], shin * 0.3, calf), [shin * 0.75, mean * 0.3 + round * 0.7, mean * 0.3 + round * 0.7, mean * 0.3 + round * 0.68, mean * 0.3 + round * 0.78], [shin + 0.12, round, round, round * 0.96, round * 1.1],
    ]);
    return { tube: bent(a, b, thigh, 0.06), total };
  });

  // Columns run from the middle of the front over the left hip to the middle of the back and home over the right.
  const seatRows = 4 * Math.round((cut.rise - fork) / 0.0155 / 4) + 1;
  const seatAngle = (j: number): number => (j / SEAT) * Math.PI * 2;
  /** The fork: how far the seat's lowest ring dips toward the middle, where the legs part. */
  const forkPoint = (j: number): V3 => seatTube.point(fork + 0.03 * Math.abs(Math.sin(seatAngle(j))) ** 1.5, seatAngle(j), 0);
  const seat = g.strip(seatRows, SEAT, true, (i, j) => {
    const low = forkPoint(j), t = i / (seatRows - 1);
    const y = cut.rise + (low[1] - cut.rise) * t;
    return seatTube.point(y, seatAngle(j));
  });
  const crotch = Array.from({ length: INSEAM - 1 }, (_, u) => g.point(under((u + 1) / INSEAM)));
  /** Between the legs, from the back (0) to the front (1). */
  function under(t: number): V3 {
    const back = forkPoint(HALF), front = forkPoint(0);
    const q = lerp(back, front, t);
    return [0, q[1] - 0.022 * Math.sin(Math.PI * t), q[2]];
  }
  const legRows = 4 * Math.round((at(B.thigh)[1] - 0.1 - cut.bottom) / 0.0165 / 4) + 1;
  const start = at(B.thigh)[1] - fork;
  const legs = ([0, 1] as const).map((k) => {
    const o = k * RIGHT_LEG, tube = legTube[k]?.tube, total = (legTube[k]?.total ?? 0);
    const first = (j: number): V3 => j <= HALF ? forkPoint(k === 0 ? j : (SEAT - j) % SEAT) : under((j - HALF) / INSEAM);
    const centre: V3 = [at(B.thigh + o)[0], fork, 0];
    return g.strip(legRows, LEG, true, (i, j) => {
      if (i === 0) {
        if (j <= HALF) return idAt(seat, seatRows - 1, k === 0 ? j : SEAT - j);
        return crotch[j - HALF - 1] ?? 0;
      }
      const degrees = j <= HALF ? -50 + (280 * j) / HALF : 230 + (80 * (j - HALF)) / INSEAM;
      const s = start + ((total - start) * i) / (legRows - 1);
      const q = tube?.(s, (degrees * Math.PI) / 180, 0) ?? [0, 0, 0];
      const from = smooth(0, 1, i / 9);
      if (from >= 1) return q;
      const f = first(j), a = tube?.(s, 0, 0) ?? q, b = tube?.(start, 0, 0) ?? q;
      const moved: V3 = [f[0] + (a[0] - b[0]) + (centre[0] - f[0]) * 0.06 * from, f[1] + a[1] - b[1], f[2] + a[2] - b[2]];
      return lerp(moved, q, from);
    }, { flip: k === 1 });
  }) as [Strip, Strip];

  const where = new Uint8Array(g.count);
  legs.forEach((s, k) => { for (let i = s.cols * 4; i < s.ids.length; i++) where[s.ids[i] ?? 0] = 1 + k; });
  const torso: Solid = body.trunk;
  const shoe = ([0, 1] as const).map((k): Solid => {
    const ball = shoeBall(body, k);
    return { hit: (x, y, z, into) => hitBall(ball, x, y, z, into) };
  });
  const all: readonly (readonly Solid[])[] = [
    [torso, body.thigh[0], body.thigh[1]],
    [body.thigh[0], body.shin[0], ...shoe.slice(0, 1)],
    [body.thigh[1], body.shin[1], ...shoe.slice(1)],
  ].map((list) => list.map((s) => grown(s, 0)));
  const held = new Set<number>();
  for (let j = 0; j < SEAT; j++) held.add(idAt(seat, 0, j)).add(idAt(seat, 1, j)).add(idAt(seat, 2, j));
  const x = hang(g, {
    fabric: cut.fabric,
    solidsOf: (i) => all[where[i] ?? 0] ?? [],
    weight: (i) => (held.has(i) ? 0 : 1),
    stir: (i, axis) => stirred(cut.seed, i, axis) * 0.002,
    worn: creases(cut.seed, cut.creased),
    passes: [
      { steps: 140, rounds: 6, fall: 0.0006, keep: 0.9, gap: 0.005, grip: 0.3 },
      { steps: 90, rounds: 8, fall: 0.00035, keep: 0.88, gap: 0.004, grip: 0.4 },
      { steps: 40, rounds: 10, fall: 0.0002, keep: 0.85, gap: 0.003, grip: 0.5 },
    ],
  });
  return { garment: g, x, seat, legs, folds: fold(g, x, trouserFolds(body, spare, cut)) };
}
