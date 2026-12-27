/**
 * Tops, coats and dresses. One pattern does for all: rings of cloth widen from the neck over the shoulders, then part into the body and the two sleeves.
 * A ring is counted from the middle of the front over the wearer's left arm to the back and home over the right one. A closed garment's columns start behind, where the join is never seen; an open one's start at its left front edge and end at its right one.
 */
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { hitBall, limb } from '../body/form.js';
import type { Ball, Body } from '../body/form.js';
import { Tube } from '../body/tube.js';
import type { Hit, Section } from '../body/tube.js';
import { between, bent, creases, grown, lerp, melted, moved, reach, shoulder, smooth, stirred, tapered } from './cut.js';
import { Garment, hang, idAt, shared } from './pattern.js';
import type { Fabric, Strip } from './pattern.js';
import type { Solid } from './cloth.js';
import { fold } from './folds.js';
import type { Folds } from './folds.js';
import { topFolds } from './fold-plans.js';
import type { TopFolds } from './fold-plans.js';

/** Columns across the front (and the back), over each shoulder and under each arm. All divide by 4, so every fourth point still makes a garment. */
const FRONT = 32, SHOULDER = 20, UNDER = 4, HALF = FRONT / 2;
export const RING = 2 * FRONT + 2 * SHOULDER, TRUNK = 2 * FRONT + 2 * UNDER;
const SLEEVE = SHOULDER + UNDER;
/** Where the ring's parts begin: the left arm, the back, the right arm, the right half of the front. */
const LEFT = HALF, BACK = LEFT + SHOULDER, RIGHT = BACK + FRONT, HOME = RIGHT + SHOULDER;
export const YOKE_ROWS = 13;
/** How far down the upper arm the sleeve leaves the body. */
const ARMHOLE = 0.108;
/** Angle round the chest from the middle of the front to where the arm begins. */
const SEAT = (62 * Math.PI) / 180;
/** A sleeve lies on the outside of the arm and hangs off it inside and behind. */
const HANGS = [0.3, 1.5, 0.95, 1.25] as const;

export interface TopCut {
  /** Ease round the chest and the hem over the body's own reach. */
  readonly chest: number;
  readonly hem: number;
  /** Heights over the floor of the hem and of the neckline in front, at the side and behind. */
  readonly bottom: number;
  readonly neckFront: number;
  readonly neckSide: number;
  readonly neckBack: number;
  /** The neckline's reach to the side. */
  readonly neckWide: number;
  /** 0: the neckline is round in front; 1: it runs down to a point. */
  readonly vee?: number;
  /** Sleeve length from the shoulder joint along the arm, ease round the arm, and at the cuff. */
  readonly sleeve: number;
  readonly sleeveEase: number;
  readonly cuffEase: number;
  /** An open front: metres from the middle to each edge at the neck, the chest and the hem. */
  readonly open?: readonly [neck: number, chest: number, hem: number];
  /** For a garment that is drawn in at the waist: its ease there, over the hips and at the hem. */
  readonly shape?: readonly [waist: number, hip: number, hem: number];
  /** Metres by which a shirt's hem climbs at the sides. */
  readonly tail?: number;
  /** Metres at the hem and at the cuffs that grip the body: ribbing over the trousers, or a hem that is tucked into them. */
  readonly grip?: readonly [hem: number, cuff: number];
  readonly tucked?: boolean;
  /** Share of extra cloth that hangs over what grips. */
  readonly slack?: number;
  readonly fabric: Fabric;
  /** Share of the cloth taken by old creases. */
  readonly creased: number;
  readonly seed: number;
  /** What it is worn over: extra room between body and cloth. */
  readonly over: number;
}

export interface Hung {
  readonly garment: Garment;
  readonly x: Float64Array;
  readonly yoke: Strip;
  readonly trunk: Strip;
  readonly sleeves: readonly [Strip, Strip];
  readonly folds: Folds;
  /** The yoke's column at a place on the ring, 0 to `RING`, and the trunk's at one of its own, 0 to `TRUNK`. */
  readonly yokeAt: (ring: number) => number;
  readonly trunkAt: (round: number) => number;
}

export function top(body: Body, cut: TopCut, spare: TopFolds): Hung {
  const g = new Garment();
  const { trunk: torso, joints } = body, { open } = cut, closed = open === undefined;
  const split = body.armpit + 0.003;
  const cloth = trunkTube(body, cut, split);
  const p = joints.p;
  const at = (j: number): V3 => p[j] ?? [0, 0, 0];
  const sleeveTube = [0, 1].map((k) => {
    const side = k === 0 ? 1 : -1, o = k * 4;
    const upper = body.upperArm[k === 0 ? 0 : 1], lower = body.forearm[k === 0 ? 0 : 1];
    const upperLength = Math.hypot(at(B.forearm + o)[0] - at(B.arm + o)[0], at(B.forearm + o)[1] - at(B.arm + o)[1]);
    const total = Math.max(cut.sleeve, upperLength + 0.05);
    const ease = (s: number): number => cut.sleeveEase + (cut.cuffEase - cut.sleeveEase) * smooth(0.1, total, s);
    const a = limb(at(B.arm + o), at(B.forearm + o), side, [0, 0.06, 0.12, 0.2, upperLength + 0.05].map((s) => reach(upper, s, ease(s), HANGS)));
    const b = limb(at(B.forearm + o), at(B.hand + o), side, [-0.05, 0.03, 0.1, 0.17, 0.3].map((s) => moved(reach(lower, Math.min(0.26, s), ease(upperLength + s), HANGS), s)));
    // A gripping cuff follows the wrist.
    const tight = limb(at(B.forearm + o), at(B.hand + o), side, [0, 0.1, 0.17, 0.3].map((s) => moved(reach(lower, Math.min(0.26, s), 0.004 + cut.over), s)));
    return { tube: bent(a, b, upperLength, 0.05), tight: (s: number, angle: number): V3 => tight.point(s - upperLength, angle) };
  });

  const shoulders = body.upperArm.map(shoulder), solids: readonly Solid[] = [torso, body.neck, ...shoulders];
  const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  const out = (q: V3, gap: number): V3 => {
    let r: V3 = q;
    for (const s of solids) {
      s.hit(r[0], r[1], r[2], hit);
      if (hit.d < gap) r = [r[0] + hit.nx * (gap - hit.d), r[1] + hit.ny * (gap - hit.d), r[2] + hit.nz * (gap - hit.d)];
    }
    return r;
  };
  /** Angle across half a front whose edge lies `half` metres from the middle of a round `wide` metres. */
  const spread = (u: number, half: number, wide: number, end: number): number => {
    const from = Math.asin(Math.min(0.9, half / wide));
    return from + (end - from) * u;
  };
  const turnAt = (LEFT / RING) * 2 * Math.PI;
  const neckAngle = (r: number): number => {
    if (r <= LEFT) return spread(r / HALF, open?.[0] ?? 0, cut.neckWide, turnAt);
    if (r >= HOME) return -spread((RING - r) / HALF, open?.[0] ?? 0, cut.neckWide, turnAt);
    return ((r > RING / 2 ? r - RING : r) / RING) * 2 * Math.PI;
  };
  // The neckline lies on the shoulders.
  const collar = Array.from({ length: RING + 1 }, (_, r): V3 => {
    const f = neckAngle(r), c = Math.cos(f), t = Math.abs(f) / (Math.PI / 2), vee = cut.vee ?? 0;
    const share = c > 0 ? c * c * (1 - vee) + Math.max(0, 1 - t) ** 1.12 * vee : c * c;
    const y = cut.neckSide + ((c > 0 ? cut.neckFront : cut.neckBack) - cut.neckSide) * share;
    const q = out([Math.sin(f) * cut.neckWide * (1 - 0.35 * vee * Math.max(0, c)), y, -0.016 + c * (c > 0 ? 0.07 : 0.062)], 0.003 + cut.over);
    return vee > 0 ? out(q, 0.003 + cut.over) : q;
  });

  // The ring that parts: across the chest, over the left arm, across the back, over the right arm.
  const chestHalf = open?.[1] ?? 0, girth = Math.abs(cloth.point(split, Math.PI / 2)[0]);
  const parting = Array.from({ length: RING + 1 }, (_, r): V3 => {
    if (r <= LEFT) return cloth.point(split, spread(r / HALF, chestHalf, girth, SEAT));
    if (r < BACK) return overArm(0, (r - LEFT) / SHOULDER);
    if (r <= RIGHT) return cloth.point(split, Math.PI - SEAT + (2 * SEAT * (r - BACK)) / FRONT);
    if (r < HOME) return overArm(1, 1 - (r - RIGHT) / SHOULDER);
    return cloth.point(split, -spread((RING - r) / HALF, chestHalf, girth, SEAT));
  });
  /** Over an arm from its front (0) to its back (1). */
  function overArm(k: 0 | 1, t: number): V3 {
    const angle = ((-60 + 300 * t) * Math.PI) / 180;
    const q = sleeveTube[k]?.tube(ARMHOLE, angle, 0) ?? [0, 0, 0];
    const sign = k === 0 ? 1 : -1;
    const front = cloth.point(split, sign * SEAT), back = cloth.point(split, Math.PI - sign * SEAT);
    return lerp(lerp(q, front, 1 - smooth(0, 0.3, t)), back, smooth(0.7, 1, t));
  }
  const start = closed ? RING / 2 : 0, round = closed ? RING : RING + 1;
  const ringOf = (c: number): number => (closed ? (start + c) % RING : c);
  const yokeCol = (r: number): number => (closed ? (((r - start) % RING) + RING) % RING : r);
  const shaped = relax(Array.from({ length: round }, (_, c) => collar[ringOf(c)] ?? [0, 0, 0]), Array.from({ length: round }, (_, c) => parting[ringOf(c)] ?? [0, 0, 0]), closed, (q) => out(q, 0.006 + cut.over));
  const yoke = g.strip(YOKE_ROWS, round, closed, (i, c) => shaped[i]?.[c] ?? [0, 0, 0]);

  // Under each arm a few columns join front to back; the body and the sleeve share them.
  const under = [0, 1].map((k) => Array.from({ length: UNDER - 1 }, (_, u) => {
    const t = (u + 1) / UNDER, sign = k === 0 ? 1 : -1;
    return g.point(cloth.point(split - 0.012 * Math.sin(Math.PI * t), sign * (SEAT + (Math.PI - 2 * SEAT) * t)));
  }));
  const last = YOKE_ROWS - 1, long = split - cut.bottom, space = long > 0.6 ? 0.019 : 0.0155;
  const trunkRows = 4 * Math.round(long / space / 4) + 1, trunkStart = closed ? TRUNK / 2 : 0, trunkRound = closed ? TRUNK : TRUNK + 1;
  const roundOf = (c: number): number => (closed ? (trunkStart + c) % TRUNK : c);
  /** Round the body: the left half of the front, under the left arm, the back, under the right arm, the right half of the front. */
  const trunkAngle = (q: number, s: number): number => {
    const b0 = HALF, b1 = b0 + UNDER, b2 = b1 + FRONT, b3 = b2 + UNDER;
    const half = open === undefined ? 0 : open[2] + (open[1] - open[2]) * smooth(cut.bottom, split, s), wide = open === undefined ? 1 : Math.abs(cloth.point(s, Math.PI / 2)[0]);
    if (q <= b0) return spread(q / HALF, half, wide, SEAT);
    if (q <= b1) return SEAT + ((Math.PI - 2 * SEAT) * (q - b0)) / UNDER;
    if (q <= b2) return Math.PI - SEAT + (2 * SEAT * (q - b1)) / FRONT;
    if (q <= b3) return Math.PI + SEAT + ((Math.PI - 2 * SEAT) * (q - b2)) / UNDER;
    return -spread((TRUNK - q) / HALF, half, wide, SEAT);
  };
  const joinTrunk = (q: number): number => {
    const b0 = HALF, b1 = b0 + UNDER, b2 = b1 + FRONT, b3 = b2 + UNDER;
    if (q <= b0) return idAt(yoke, last, yokeCol(q));
    if (q < b1) return under[0]?.[q - b0 - 1] ?? 0;
    if (q <= b2) return idAt(yoke, last, yokeCol(q - b1 + BACK));
    if (q < b3) return under[1]?.[UNDER - 1 - (q - b2)] ?? 0;
    return idAt(yoke, last, yokeCol(q - b3 + HOME));
  };
  const holdHem = cut.grip?.[0] ?? 0, holdCuff = cut.grip?.[1] ?? 0;
  const trunk = g.strip(trunkRows, trunkRound, closed, (i, c) => {
    const q = roundOf(c);
    if (i === 0) return joinTrunk(q);
    const t = i / (trunkRows - 1), s0 = split - long * t, angle = trunkAngle(q, s0);
    // A shirt's hem climbs at the sides.
    const s = s0 + (cut.tail ?? 0) * Math.abs(Math.sin(angle)) ** 3 * t * t;
    const free = cloth.point(s, angle);
    if (holdHem === 0) return free;
    const tight = torso.point(s, angle, cut.tucked === true ? -0.006 : 0.017 + cut.over);
    return lerp(free, tight, 1 - smooth(cut.bottom + holdHem - 0.004, cut.bottom + holdHem + 0.03, s));
  });
  const sleeveRows = 4 * Math.max(1, Math.round((cut.sleeve - ARMHOLE) / 0.015 / 4)) + 1;
  const sleeveRing = (k: 0 | 1, j: number): number => (k === 0 ? LEFT + j : HOME - j);
  const sleeves = ([0, 1] as const).map((k) => g.strip(sleeveRows, SLEEVE, true, (i, j) => {
    // Columns run over the arm from front to back, then under it back to the front.
    if (i === 0) return j <= SHOULDER ? idAt(yoke, last, yokeCol(sleeveRing(k, j))) : under[k]?.[UNDER - 1 - (j - SHOULDER)] ?? 0;
    const angle = ((j <= SHOULDER ? -60 + (300 * j) / SHOULDER : 240 + (60 * (j - SHOULDER)) / UNDER) * Math.PI) / 180;
    const s = ARMHOLE + ((cut.sleeve - ARMHOLE) * i) / (sleeveRows - 1);
    let q = sleeveTube[k]?.tube(s, angle, 0) ?? [0, 0, 0];
    if (holdCuff > 0) q = lerp(q, sleeveTube[k]?.tight(s, angle) ?? q, smooth(cut.sleeve - holdCuff - 0.03, cut.sleeve - holdCuff + 0.004, s));
    // The first rows come away from the armhole.
    const from = i / 5;
    if (from >= 1) return q;
    const base = armholeAt(k, j), along = sleeveTube[k]?.tube(s, 0, 0) ?? q, begin = sleeveTube[k]?.tube(ARMHOLE, 0, 0) ?? q;
    return lerp([base[0] + along[0] - begin[0], base[1] + along[1] - begin[1], base[2] + along[2] - begin[2]], q, smooth(0, 1, from));
  }, { flip: k === 1 })) as [Strip, Strip];
  function armholeAt(k: 0 | 1, j: number): V3 {
    if (j <= SHOULDER) return parting[sleeveRing(k, j)] ?? [0, 0, 0];
    const t = 1 - (j - SHOULDER) / UNDER, sign = k === 0 ? 1 : -1;
    return cloth.point(split - 0.012 * Math.sin(Math.PI * t), sign * (SEAT + (Math.PI - 2 * SEAT) * t));
  }

  // Which bodies each point can touch.
  const where = new Uint8Array(g.count).fill(1);
  for (const id of yoke.ids) where[id] = 0;
  sleeves.forEach((s, k) => { for (const id of s.ids) where[id] = 2 + k; });
  const shape = g.shape();
  const low = Math.min(...body.bust.map((b) => b.c[1] - b.r[1])) - 0.05;
  for (const id of trunk.ids) {
    const y = shape[id * 3 + 1] ?? 0;
    if (where[id] === 1 && y < low) where[id] = y < body.crotch - 0.06 ? 4 : 5;
  }
  // Below the waist there are trousers under it, with a waistband and pockets.
  const room = (_x: number, y: number): number => cut.over + 0.012 * (1 - smooth(body.waist - 0.04, body.waist + 0.05, y)) * (cut.tucked === true ? 0 : 1);
  const trunkSolid = grown(torso, room), chest = melted([trunkSolid, ...[...body.bust, ...spanned(body)].map((b) => grown({ hit: (x, y, z, into) => hitBall(b, x, y, z, into) }, cut.over))], 0.008);
  const legs = body.thigh.map((t) => tapered(grown(t, room), body.crotch + 0.02)), shins = body.shin.map((t) => grown(t, room));
  const arms = [0, 1].map((k) => [grown(shoulders[k] ?? torso, cut.over), grown(between(body.forearm[k === 0 ? 0 : 1]), cut.over)]);
  const all: readonly (readonly Solid[])[] = [
    [chest, body.neck, ...arms.flatMap((a) => a.slice(0, 1))],
    [...legs, chest],
    [trunkSolid, ...(arms[0] ?? [])],
    [trunkSolid, ...(arms[1] ?? [])],
    [...legs, ...shins],
    [...legs, trunkSolid],
  ];
  const held = new Set<number>();
  for (let c = 0; c < round; c++) held.add(idAt(yoke, 0, c));
  if (holdHem > 0) for (let i = trunkRows - 1; i >= 0 && (trunkRows - 1 - i) * space <= holdHem; i--) for (let c = 0; c < trunkRound; c++) held.add(idAt(trunk, i, c));
  if (holdCuff > 0) for (const s of sleeves) for (let i = sleeveRows - 1; i >= 0 && (sleeveRows - 1 - i) * 0.015 <= holdCuff; i--) for (let j = 0; j < SLEEVE; j++) held.add(idAt(s, i, j));
  const old = creases(cut.seed, cut.creased), slack = cut.slack ?? 0;
  const x = hang(g, {
    fabric: cut.fabric,
    solidsOf: (i) => all[where[i] ?? 0] ?? [],
    weight: (i) => (held.has(i) ? 0 : 1),
    stir: (i, axis) => stirred(cut.seed, i, axis) * 0.0025,
    worn: slack === 0 ? old : (a, b, c) => old(a, b, c) + slack * (Math.abs(a) > girth + 0.01 ? 1 : 1 - smooth(split - 0.1, split, b)),
    passes: [
      { steps: 120, rounds: 6, fall: 0.0006, keep: 0.9, gap: 0.006, grip: 0.3 },
      { steps: 90, rounds: 8, fall: 0.00035, keep: 0.88, gap: 0.004, grip: 0.4 },
      { steps: 40, rounds: 10, fall: 0.0002, keep: 0.85, gap: 0.003, grip: 0.5 },
    ],
  });
  const folds = fold(g, x, topFolds(body, spare, { bottom: cut.bottom, sleeve: cut.sleeve, girth, neck: cut.neckWide, grip: cut.grip ?? [0, 0], seed: cut.seed }));
  return { garment: g, x, folds, yoke, trunk: shared(g, trunk), sleeves, yokeAt: yokeCol, trunkAt: (q) => (closed ? (((q - trunkStart) % TRUNK) + TRUNK) % TRUNK : q) };
}

/** Cloth spans from breast to breast and does not follow the chest in between them; a woman's also slopes evenly from the collarbones down to them. */
function spanned({ bust, figure }: Body): Ball[] {
  const [ball] = bust;
  if (ball === undefined) return [];
  const [x, y, z] = ball.c, r = ball.r, wide = Math.abs(x) * 0.86, middle: Ball = { c: [0, y + 0.004, z - 0.004], r: [wide, r[1] * 0.94, r[2] * 0.9] };
  return figure.name === 'man' ? [middle] : [middle, { c: [0, y + 0.051, z - 0.025], r: [wide, 0.056, 0.054] }, ...bust.map((b): Ball => ({ c: [b.c[0] * 0.86, y + 0.047, z - 0.021], r: [r[0], 0.06, 0.06] }))];
}

/** The body of the garment as cut. It hangs from the body's widest lines and does not follow the waist in, unless it is shaped. */
function trunkTube(body: Body, cut: TopCut, split: number): Tube {
  const torso = body.trunk, [ball] = body.bust;
  const width = (s: number, f: 0 | 1 | 2): number => Math.abs((torso.point(s, f === 0 ? Math.PI / 2 : f === 1 ? 0 : Math.PI))[f === 0 ? 0 : 2]);
  const deep = Math.max(width(body.armpit - 0.04, 1), ball === undefined ? 0 : ball.c[2] + ball.r[2]);
  const hipWide = width(body.crotch + 0.09, 0), hipBack = width(body.crotch + 0.07, 2), chestWide = width(body.armpit, 0), chestBack = width(body.armpit, 2), at = [0, 0, 0] as const;
  // Over the chest it leans in toward the collarbones, or the cloth that is too long there would buckle across the middle.
  const top = Math.max(width(split, 1), ...[...body.bust, ...spanned(body)].map((b) => b.c[2] + b.r[2] * Math.sqrt(Math.max(0, 1 - ((split - b.c[1]) / b.r[1]) ** 2)))) + 0.4 * cut.chest + 0.006;
  const sections: Section[] = [];
  if (cut.shape === undefined) {
    [cut.bottom - 0.02, Math.max(body.waist, cut.bottom), split].forEach((s, i) => {
      const t = i / 2, w = i === 2 ? chestWide + cut.chest : Math.max(chestWide, hipWide) + cut.hem + (cut.chest - cut.hem) * t;
      if (i === 2 && ball !== undefined) sections.push([ball.c[1], w, w, deep + 0.4 * cut.chest + 0.004, chestBack + 0.4 * cut.chest]);
      sections.push([s, w, w, i === 2 ? top : deep + 0.4 * cut.chest + 0.004, Math.max(chestBack, i === 2 ? 0 : hipBack - 0.004) + 0.4 * cut.chest]);
    });
  } else {
    const [waist, hip, hem] = cut.shape, line = body.crotch + 0.08;
    const below = Math.max(cut.bottom - 0.02, body.crotch - 0.02), side = hipWide + hip, front = width(body.crotch + 0.09, 1) + hip * 0.7 + 0.01, back = hipBack + hip * 0.8;
    if (below > cut.bottom) sections.push([cut.bottom - 0.02, side + hem, side + hem, front + hem, back + hem]);
    sections.push([line, side, side, front, back]);
    for (const t of [0.3, 0.6]) {
      // Between hips and waist it follows the body's own curve.
      const s = line + (body.waist - line) * t, room = hip + (waist - hip) * t, w = Math.min(side, width(s, 0) + room);
      sections.push([s, w, w, Math.min(front, width(s, 1) + room + 0.006), Math.min(back, width(s, 2) + room)]);
    }
    sections.push([body.waist, width(body.waist, 0) + waist, width(body.waist, 0) + waist, width(body.waist, 1) + waist, width(body.waist, 2) + waist]);
    const w = chestWide + cut.chest;
    if (ball !== undefined) sections.push([ball.c[1], Math.max(width(ball.c[1], 0) + cut.chest * 1.2, w * 0.94), Math.max(width(ball.c[1], 0) + cut.chest * 1.2, w * 0.94), deep + 0.4 * cut.chest + 0.004, chestBack + 0.3 * cut.chest]);
    sections.push([split, w, w, top, chestBack + 0.4 * cut.chest]);
  }
  return new Tube(at, [1, 0, 0], [0, 1, 0], [0, 0, 1], sections, 2.3);
}

/** Spans the shoulders from the neckline to the ring that parts, like a skin drawn over the body: every point sits between its neighbours, outside the body. */
function relax(inner: readonly V3[], outer: readonly V3[], closed: boolean, keepOut: (q: V3) => V3): V3[][] {
  const n = inner.length, rows = YOKE_ROWS;
  const grid = Array.from({ length: rows }, (_, i) => inner.map((q, j) => lerp(q, outer[j] ?? q, i / (rows - 1))));
  for (let round = 0; round < 60; round++)
    for (let i = 1; i < rows - 1; i++)
      for (let j = 0; j < n; j++) {
        const row = grid[i], a = grid[i - 1]?.[j] ?? [0, 0, 0], b = grid[i + 1]?.[j] ?? a;
        if (row === undefined) continue;
        // An edge has a neighbour on one side only: it hangs straight.
        const edge = !closed && (j === 0 || j === n - 1), c = edge ? lerp(a, b, 0.5) : row[(j + n - 1) % n] ?? a, d = edge ? c : row[(j + 1) % n] ?? a;
        row[j] = keepOut([(a[0] + b[0]) * 0.4 + (c[0] + d[0]) * 0.1, (a[1] + b[1]) * 0.4 + (c[1] + d[1]) * 0.1, (a[2] + b[2]) * 0.4 + (c[2] + d[2]) * 0.1]);
      }
  return grid;
}
