/**
 * An arm's plates, built for the left arm in each bone's own frame (hanging along −Y from its joint, front at +Z, the outside at +X) and carried
 * to the pose by the bone's matrix, mirrored for the right arm: the pauldron's lames over the shoulder, the upper and lower cannons, the couter
 * with its wing at the elbow, the gauntlet with its cuff and the lames over the hand, and the mannequin's felt arm (or a mail sleeve) where the
 * plates leave it bare: the armpit and the inside of the elbow.
 */
import { Matrix4, Vector3 } from './vec.js';
import { bump, clamp, lerp, smooth, span } from './curve.js';
import { rivets } from './fittings.js';
import type { HautePlate } from './haute.js';
import { couterShield } from './shield.js';
import type { CouterShield, Under } from './shield.js';
import { hanging, lames, plate, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { bone } from './rig.js';
import type { Side } from './rig.js';
import { ETCHED, etched } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import { hand } from './gauntlet.js';
import { pauldron } from './pauldron.js';

export interface ArmStyle {
  /** The pauldron: its size against the Italian one, the lames down the arm below its main plate, how far its wings reach over the chest and the back, and the height of a standing flange (haute-piece). */
  readonly pauldron: {
    readonly size: number;
    readonly down: number;
    readonly front: number;
    readonly back: number;
    readonly flat?: number;
    readonly round?: number;
    readonly plain?: boolean;
    /** The main plate's lower edge and the lames' along the pauldron's axis from the shoulder joint (-0.05 and -0.156 if not given). */
    readonly split?: number;
    readonly low?: number;
    /** A standing flange (haute-piece): one flat plate on the pauldron's top (./haute.ts). */
    readonly plate?: HautePlate;
    /** The pauldron's own sections, `[t, w, front, back, cz, cx, nf, nb]` from its apex down, if not the Italian ones. */
    readonly sections?: readonly (readonly number[])[];
    /** The wing's inner edge on the chest, as the angle round the pauldron from its front (-0.75 if not given). */
    readonly wing?: number;
    /**
     * The main plate's lower edge and the lames' edges raised `out` along the axis at the outside of the shoulder from where they are at the
     * wing's edge on the chest, evenly across the front (with the sine of the angle round, so that from the front they run straight); behind
     * the outside the lames' edges and the main plate's rise `rise` more (fall, if negative) on round to the lames' ends at the angle `to`,
     * while the main plate's edge drops on to `back` between the angles `lobe`, down over the shoulder blade, its lowest band etched only
     * from the angle `border` on (all round if not given). Across the front they are bowed up by `bow` in the middle. The main plate's
     * shift fades to nothing at its apex, the lames' at `floor` (the lowest edge if not given).
     */
    readonly slope?: { readonly out: number; readonly back: number; readonly lobe: readonly [number, number]; readonly rise: number; readonly to: number; readonly floor?: number; readonly bow?: number; readonly border?: number };
    /** How far, in radians, the main plate's edges are drawn round toward the neck at its apex, so that it closes over the top. */
    readonly close?: number;
    /** How far the front wing is drawn forward round the chest, over the breastplate's upper corner. */
    readonly over?: number;
    /** The share of each lame that its etched band takes, along its lower edge (0.72 banded, 0.32 edged, if not given). */
    readonly share?: number;
    /** The first lame (from the main plate down) etched along its edge; every one if not given. */
    readonly etchFrom?: number;
    /** The lames' edges roped, a roll of this radius twisted as the main plate's (a plain ridge if not given). */
    readonly lameRope?: number;
  };
  /** The couter's size against the Italian one, the wing's swell on the outside of the elbow, and a fan standing on the outside, German fashion (its size);
   * or Lochner's fan in front of the bend in place of the wing (./shield.ts), the cop alone round the outside. */
  readonly couter: { readonly size: number; readonly wing: number; readonly fan?: number; readonly shield?: CouterShield };
  /** The gauntlet's cuff: how far it flares and how far its point runs up the outside of the forearm; mittens have no separate fingers. */
  readonly cuff: {
    readonly flare: number;
    readonly point: number;
    readonly length?: number;
    readonly rivets?: boolean;
    readonly waist?: number;
    readonly cone?: boolean;
    /** A bell instead: its half-widths at the rim and at the wrist, narrowing hard between, its last 1.5 cm nearly straight. */
    readonly bell?: readonly [number, number];
    /** The bands' widths round its top and round its lower edge (2.8 and 3.5 cm if not given), and a rope along its lower edge. */
    readonly bands?: readonly [number, number];
    readonly roped?: boolean;
  };
  /** The lames over the back of the hand, if not the kit's five: this many narrow ones, each roped along its edge, running down to a narrow
   * roped ridge over the knuckles in place of the knuckle plate; the fingers then fuller, their scales reaching over their joints. */
  readonly handLames?: number;
  /** How a fist's bend is shared among the finger's three joints, if not the kit's own. */
  readonly knuckles?: readonly [number, number, number];
  /** How far the hand closes for the pose's curl, against the Italian gauntlet's (1). */
  readonly fist?: number;
  readonly mitten: boolean;
  /** Bands of the second role along the borders and down the plates; brass rivets on the lames. */
  readonly banded: boolean;
  /** Unbanded, but each pauldron lame etched along its lower edge (DT271706). */
  readonly edged?: boolean;
  readonly rivets: boolean;
  /** What shows in the armpit and inside the elbow: the mannequin's felt or a mail sleeve. */
  readonly under: 'cloth' | 'mail';
  /** The tilt's reinforce over the elbow (a pasguard), as its reach in metres; none when absent. */
  readonly pasguard?: number;
  /** Flutes over the pauldron, the cannons and the cuff, Maximilian fashion. */
  readonly fluted?: boolean;
  /** How stout the arm's plates are across, against the Italian armour's (1). */
  readonly girth?: number;
  /** A turner of two big ropes round the top of the upper cannon, a band between them, at these distances down the upper arm from its top (Lochner's,
   * 151931); one roped ridge at 0.13 if not given. */
  readonly turner?: readonly [number, number];
}

export const ITALIAN_ARM: ArmStyle = {
  pauldron: { size: 1, down: 5, front: 1, back: 1, flat: 0.017 },
  couter: { size: 1.12, wing: 0.02 },
  cuff: { flare: 0.02, point: 0.055, length: 0.095 },
  mitten: false,
  banded: true,
  rivets: true,
  under: 'cloth',
};

const FULL = (n: number): number[] => span(0, 2 * Math.PI, n).slice(0, -1);
const HALF = Math.PI / 2;

/**
 * The couter, in a frame through the elbow along the bisector of the arm's two bones (front at angle 0, the outside at π/2, the point of the elbow
 * at π); the elbow is `at` below the frame's origin. A cop over the point and the outside of the elbow, drawn out in front into the wing: an oval
 * shell across the inside of the bend, creased along its middle.
 */
function couter(sc: Sculpt, style: ArmStyle, at: number, flex: number): void {
  const k = style.couter.size;
  const loft = hanging([
    [at - 0.065, 0.058, 0.06, 0.061],
    [at - 0.03, 0.062 * k, 0.064 * k, 0.07 * k, 0, 0, 2, 1.9],
    [at, 0.066 * k, 0.07 * k, 0.088 * k, 0, 0, 2, 1.65],
    [at + 0.03, 0.062 * k, 0.064 * k, 0.07 * k, 0, 0, 2, 1.9],
    [at + 0.065, 0.057, 0.059, 0.06],
  ]);
  const border = style.banded ? { border: { share: 0.6, role: ETCHED } } : {};
  // A narrow lame above and below, round the outside and back.
  lames(sc, { loft, as: span(0.3, 4.4, 9), from: at - 0.022, to: at - 0.06, count: 1, base: 0.003, step: 0.004, ...border, farColumns: 4 });
  lames(sc, { loft, as: span(0.3, 4.4, 9), from: at + 0.022, to: at + 0.06, count: 1, base: 0.003, step: 0.004, ...border, farColumns: 4 });
  // The wing: an eye-shaped shell across the front of the bend, pointed at its inner end, tallest in front and narrowing round the outside
  // into the cop over the point of the elbow.
  const wing = (a: number): number => bump(a, -0.1, 1.3);
  const hh = (a: number): number => (a < -0.2 ? 0.006 + 0.036 * smooth((a + 1.5) / 1.3) : lerp(0.042, 0.031, smooth((a - 0.6) / 1.2)));
  const vs = [-1, -0.78, -0.4, 0, 0.4, 0.78, 1];
  const shield = style.couter.shield;
  plate(sc, {
    loft,
    ts: vs,
    // Under Lochner's fan only the cop: from the fan's end round the outside to the point of the elbow.
    as: shield === undefined ? [-1.5, -1.3, -1.05, -0.75, -0.4, 0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, 3.9] : [0.2, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, 3.9],
    warp: (v, a) => [at + v * hh(a), a],
    off: (v, a) => 0.007 + (0.006 + style.couter.wing * wing(a)) * Math.max(0, 1 - Math.abs(v)) ** 0.8,
    // Bands along the wing's edges and round the cop, and a roundel in the middle of the wing, as on the photographs' couters.
    role: (v, a) => (!style.banded ? undefined : Math.abs(v) > 0.78 ? ETCHED : shield === undefined && Math.abs(v) < 0.4 && a > -0.75 && a < 0.4 ? etched('roundel', 'roundel') : undefined),
    edge: 0.006,
    roll: 0.0026,
    farRows: 3,
    farColumns: 6,
  });
  if (shield !== undefined) {
    // The faces the fan lies on where it passes over them: the cop's, and the lames' above and below it.
    const under: Under = (t, az) => {
      const d = Math.abs(t - at);
      const cop = az >= 0.2 && d <= hh(az);
      if (!cop && !(az >= 0.3 && d >= 0.022 && d <= 0.06)) return 0;
      const off = cop ? 0.007 + (0.006 + style.couter.wing * wing(az)) * Math.max(0, 1 - d / hh(az)) ** 0.8 : 0.009;
      const ring = loft.ring(t);
      let [lo, hi] = [0, Math.PI];
      for (let n = 0; n < 20; n++) {
        const m = (lo + hi) / 2;
        const q = ringPoint(ring, m, off);
        if (Math.atan2(q.x, q.z) < az) lo = m;
        else hi = m;
      }
      const q = ringPoint(ring, (lo + hi) / 2, off);
      return Math.hypot(q.x, q.z);
    };
    // Turned out round the elbow as the arm bends past the standing armour's 34 degrees, all of `turn` at 86 (the mounted armour's).
    couterShield(sc, at, shield, style.banded, under, (shield.turn ?? 0) * clamp((flex - 0.6) / 0.9));
  } else if (style.rivets) rivets(sc, loft, [[at, style.banded ? -1.05 : -0.35]], 0.017 + style.couter.wing * wing(style.banded ? -1.05 : -0.35), undefined, 0.006);
  if ((style.couter.fan ?? 0) > 0 && !sc.far) fan(sc, loft, at, style.couter.fan ?? 1);
  const reach = style.pasguard ?? 0;
  if (reach > 0) {
    // The tilt's reinforce: a broad plate bolted over the outside and front of the elbow.
    const outer = hanging([
      [at - reach, 0.07, 0.07, 0.07],
      [at, 0.098, 0.096, 0.1, 0, 0, 2.2, 2],
      [at + reach * 0.8, 0.074, 0.076, 0.074],
    ]);
    plate(sc, {
      loft: outer,
      ts: [0, 0.06, 0.14, 0.3, 0.5, 0.7, 0.86, 0.94, 1],
      as: [-1, -0.94, -0.86, -0.5, 0, 0.5, 0.86, 0.94, 1],
      warp: (v, u) => [at - 0.1 * reach + reach * 0.95 * (2 * v - 1) * Math.sqrt(Math.max(0.2, 1 - 0.78 * u * u)), 0.5 + u * 1.35],
      off: (v, u) => 0.006 + 0.005 * bump(Math.abs(u), 0.94, 0.07) + 0.005 * bump(v, 0.94, 0.07) + 0.005 * bump(v, 0.06, 0.07),
      role: (v, u) => (style.banded && Math.abs(u) < 0.86 && v > 0.14 && v < 0.86 && (Math.abs(u) > 0.5 || v < 0.3 || v > 0.7) ? ETCHED : undefined),
      edge: 0.007,
      farRows: 3,
      farColumns: 4,
    });
    rivets(sc, outer, [[at, 0.5]], 0.012, undefined, 0.008);
  }
}

/**
 * The couter's fan, German fashion (the Freyberg armour, 172895): a heart-shaped shell on the outside of the elbow, 11 cm tall and reaching 7 cm
 * forward from the cop over the point (times `size`); its lobes split by a cleft at the front, dished either side of a crease along its middle,
 * worked in ribs running out from the elbow, in a rolled rim.
 */
function fan(sc: Sculpt, loft: Loft, at: number, size: number): void {
  const root = Math.PI / 2 + 0.35;
  const us = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.82, 0.91, 1];
  const vs = [1, 0.9, 0.7, 0.45, 0.2, 0.08, 0, -0.08, -0.2, -0.45, -0.7, -0.9, -1];
  const ring = loft.ring(at);
  const out = ring.s.clone().normalize();
  const forward = ring.f.clone().normalize();
  const half = (d: number): number => (0.03 + 0.024 * smooth(d / 0.6)) * size;
  const reach = (v: number): number => 1 - 0.3 * v ** 4 - 0.14 * Math.exp(-((v / 0.22) ** 2));
  const point = (u: number, v: number): Vector3 => {
    const d = u * reach(v);
    const t = at + v * half(d);
    const crease = 0.003 * Math.exp(-((v / 0.1) ** 2)) * smooth(d / 0.3);
    const dish = -0.006 * (1 - v * v) * d * (1 - d);
    return ringPoint(loft.ring(Math.min(at + 0.064, Math.max(at - 0.064, t))), root, 0.016)
      .addScaledVector(forward, 0.07 * size * d)
      .addScaledVector(out, 0.012 * size * d + crease + dish);
  };
  const rows = vs.map((v) => us.map((u) => point(u, v)));
  const [a0, a1, b0, b1] = [rows[6]?.[3], rows[6]?.[5], rows[5]?.[4], rows[7]?.[4]];
  const facing = a0 && a1 && b0 && b1 ? new Vector3().subVectors(a1, a0).cross(new Vector3().subVectors(b1, b0)).dot(out) : 1;
  // Plain, with an etched border round its edge (DT271706).
  sc.patch(rows, { flip: facing < 0, role: (i, j) => (i >= us.length - 3 || j === 0 || j >= vs.length - 2 ? ETCHED : undefined) });
  const rim = [...us.map((u) => point(u, 1)), ...vs.slice(1).map((v) => point(1, v)), ...us.slice(0, -1).reverse().map((u) => point(u, -1))];
  sc.tube(rim, rim.map(() => 0.0026), 5);
}

/** Adds one arm's plates to `sc` for the pose's `side`; `mirror` for the right arm. Parts are named with `name` ('left' or 'right'). */
export function arm(sc: Sculpt, style: ArmStyle, side: Side, mirror: boolean, name: string): void {
  const girth = style.girth ?? 1;
  const stout = new Matrix4().makeScale(girth, 1, girth);
  // The upper arm from its top: the shoulder joint, or where the pose hangs it from.
  const top = side.root ?? side.shoulder;
  const upper = bone(top, side.elbow, mirror).multiply(stout);
  const lower = bone(side.elbow, side.wrist, mirror).multiply(stout);
  const upperLength = top.distanceTo(side.elbow);
  const lowerLength = side.elbow.distanceTo(side.wrist);
  const placed = (matrix: Matrix4, build: () => void): void => {
    const from = sc.vertexCount;
    build();
    sc.transform(from, matrix);
  };
  sc.part(`${name} pauldron`, () => {
    // Square to the body at the shoulder joint; the arm's direction as that frame sees it.
    const frame = new Matrix4().makeTranslation(side.shoulder.x, side.shoulder.y, side.shoulder.z);
    if (mirror) frame.multiply(new Matrix4().makeScale(-1, 1, 1));
    const dir = (side.lie?.clone() ?? new Vector3().subVectors(side.elbow, side.shoulder)).normalize();
    if (mirror) dir.x = -dir.x;
    placed(frame, () => {
      pauldron(sc, style, dir);
    });
  });
  sc.part(`${name} upper cannon`, () => {
    placed(upper, () => {
      // The felt arm (or mail sleeve) from the armpit to past the elbow, then the cannon.
      const body = hanging([
        [-0.05, 0.03, 0.03, 0.03],
        [0, 0.064, 0.066, 0.066],
        [0.08, 0.061, 0.063, 0.063],
        [upperLength, 0.057, 0.059, 0.059],
        [upperLength + 0.05, 0.054, 0.056, 0.056],
      ]);
      const turner = style.turner;
      // Under a turner the sleeve narrows above it, so that it stays under the pauldron's lames however the arm is posed.
      const sleeve = turner === undefined ? body : hanging([
        [-0.05, 0.02, 0.02, 0.02],
        [0, 0.04, 0.042, 0.042],
        [turner[0], 0.06, 0.062, 0.062],
        [0.08, 0.061, 0.063, 0.063],
        [upperLength, 0.057, 0.059, 0.059],
        [upperLength + 0.05, 0.054, 0.056, 0.056],
      ]);
      // The far form has the cannon alone, run the whole length of the bone.
      if (!sc.far) {
        sc.as(style.under, () => {
          plate(sc, { loft: sleeve, ts: [-0.045, -0.01, 0.06, 0.16, upperLength - 0.02, upperLength + 0.03], as: FULL(10), wrap: true, off: -0.001 });
        });
      }
      if (turner !== undefined) {
        // Lochner's turner (151931, 157946): a band between two big twisted ropes round the top of the cannon, just under the pauldron's lowest
        // lame; under it a band round the cannon's top, one down its front and one down its back toward the outside, and one round its foot.
        const [r0, r1] = turner;
        plate(sc, { loft: body, ts: [r0, (r0 + r1) / 2, r1], as: FULL(16), wrap: true, off: 0.0075, role: () => (style.banded ? ETCHED : undefined), edge: 0.004, edges: 'se', roll: 0.0034, roped: 240, farRows: 2 });
        const foot = upperLength - 0.063;
        plate(sc, {
          loft: body,
          ts: sc.far ? [r1 - 0.004, (r1 + foot) / 2, upperLength + 0.02] : [r1 - 0.004, r1 + 0.012, r1 + 0.02, (r1 + 0.02 + foot) / 2, foot, upperLength - 0.055, upperLength - 0.03],
          as: sc.far ? FULL(14) : [0, 0.2, 0.62, 1.04, 1.46, 1.98, 2.42, 2.86, 3.3, 3.74, 4.18, 4.62, 5.06, 5.5, 5.82, 6.083],
          wrap: true,
          off: 0.004,
          role: (t, a) => (style.banded && (t < r1 + 0.012 || ((a < 0.2 || a > 6.083 || Math.abs(a - 2.2) < 0.22) && t > r1 + 0.02 && t < foot) || t > upperLength - 0.055) ? ETCHED : undefined),
          edge: 0.004,
          edges: 'e',
        });
        return;
      }
      plate(sc, {
        loft: body,
        ts: sc.far ? [0.02, 0.16, upperLength + 0.02] : [0.122, 0.13, 0.138, 0.146, 0.2, upperLength - 0.063, upperLength - 0.055, upperLength - 0.03],
        as: FULL(14),
        wrap: true,
        // The roped turner at its top.
        off: (t) => 0.004 + 0.005 * bump(t, 0.13, 0.009),
        // A band round the top under the turner, one round the foot and one down the outside between them, a fillet clear of each.
        role: (t, a) => (style.banded && (t < 0.138 || (Math.abs(a - HALF) < 0.19 && t > 0.146 && t < upperLength - 0.063) || t > upperLength - 0.055) ? ETCHED : undefined),
        ...(style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 2.9 } : {}),
        edge: 0.004,
        edges: 'e',
      });
    });
  });
  sc.part(`${name} couter`, () => {
    const up = new Vector3().subVectors(top, side.elbow).normalize();
    const down = new Vector3().subVectors(side.wrist, side.elbow).normalize();
    const axis = new Vector3().subVectors(down, up).normalize();
    const reach = 0.066;
    const flex = Math.PI - Math.acos(clamp(up.dot(down), -1, 1));
    placed(bone(side.elbow.clone().addScaledVector(axis, -reach), side.elbow.clone().addScaledVector(axis, reach), mirror).multiply(stout), () => {
      couter(sc, style, reach, flex);
    });
  });
  sc.part(`${name} lower cannon`, () => {
    placed(lower, () => {
      const body = hanging([
        [-0.03, 0.05, 0.052, 0.053],
        [0, 0.051, 0.053, 0.055],
        [0.07, 0.05, 0.052, 0.054],
        [0.16, 0.044, 0.046, 0.047],
        [lowerLength, 0.033, 0.04, 0.04],
      ]);
      const cannonEnd = lowerLength - (style.cuff.bell !== undefined ? (style.cuff.length ?? 0.105) - 0.03 : 0.03);
      if (!sc.far) {
        sc.as(style.under, () => {
          plate(sc, { loft: body, ts: [-0.03, 0.02, 0.07], as: FULL(10), wrap: true, off: -0.002 });
        });
      }
      plate(sc, {
        loft: body,
        // Under a bell cuff the cannon ends 3 cm under the cuff's top, where the bell is still wide, so that it never shows through it.
        ts: sc.far ? [0, 0.12, cannonEnd] : [0.04, 0.064, 0.072, 0.1, 0.14, 0.18, cannonEnd],
        as: sc.far ? FULL(14) : [0, 0.25, 0.65, 1.0, 1.32, 1.82, 2.2, 2.55, 2.89, 3.39, 3.8, 4.3, 4.8, 5.3, 5.75, 6.033],
        wrap: true,
        off: 0.004,
        // Bands down the front, the outside and the back, and round the top.
        role: (t, a) => (style.banded && (((a < 0.25 || a > 6.033 || Math.abs(a - HALF) < 0.25 || Math.abs(a - Math.PI) < 0.25) && t > 0.072) || t < 0.064) ? ETCHED : undefined),
        ...(style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 2.9 } : {}),
        edge: 0.004,
        edges: 's',
      });
      // The gauntlet's cuff: flaring up the forearm, with its point on the outside.
      const c = style.cuff;
      const top = lowerLength - (c.length ?? 0.105);
      // A bell: narrowing hard from its rim to a waist at the wrist. A cone: straight from its top to the wrist.
      const bell = c.bell;
      const cuff = bell !== undefined ? hanging([
        [top - c.point, bell[0], bell[0], bell[0] + 0.002],
        [top, bell[0] - 0.003, bell[0] - 0.002, bell[0] - 0.001],
        [lowerLength - 0.015, bell[1] + 0.003, bell[1] + 0.004, bell[1] + 0.004],
        [lowerLength + 0.004, bell[1], bell[1] + 0.002, bell[1] + 0.002],
      ]) : c.cone === true ? hanging([
        [top - c.point, 0.056 + c.flare, 0.056 + c.flare, 0.058 + c.flare],
        [top, 0.053 + c.flare, 0.054 + c.flare, 0.056 + c.flare],
        [lowerLength - 0.035, 0.042, 0.046, 0.046],
        [lowerLength + 0.004, 0.031, 0.038, 0.037],
      ]) : hanging([
        [top - c.point, 0.056 + c.flare, 0.056 + c.flare, 0.058 + c.flare],
        [top, 0.052 + c.flare, 0.053 + c.flare, 0.055 + c.flare],
        [top + (c.waist ?? 0.035), 0.046 + c.flare * 0.3, 0.049 + c.flare * 0.3, 0.05 + c.flare * 0.3],
        [lowerLength - 0.04, 0.04, 0.045, 0.045],
        [lowerLength + 0.004, 0.031, 0.038, 0.037],
      ]);
      // The cuff's point drawn up the forearm at the front of its outside, over the back of the hand, so that its top edge runs down across
      // the front to the inside of the wrist; the band along its edge drawn up with it, so that it keeps its width.
      const peak = HALF - 0.95;
      const pointed = (t: number, a: number): readonly [number, number] => [t <= top + 0.028 + 1e-6 ? t - c.point * (0.5 + 0.5 * Math.cos(a - peak)) ** 2 : t, a];
      const [topBand, lowBand] = c.bands ?? [0.028, 0.035];
      plate(sc, {
        loft: cuff,
        // A cuff shorter than 9 cm has no plain stretch between its top band and its lower one.
        ts: [top - 0.016, top - 0.008, top, top + topBand, ...(c.length !== undefined && c.length < 0.09 ? [] : [top + 0.06]), lowerLength - lowBand, lowerLength],
        as: FULL(16),
        wrap: true,
        warp: pointed,
        off: (t) => 0.007 + 0.005 * bump(t, top - 0.008, 0.009),
        // Etched round its top, down its front and its outside and round its lower edge.
        role: (t, a) => (style.banded && ((t > top && t < top + topBand) || (t > top + topBand && t < lowerLength - lowBand && (Math.abs(a - HALF) < 0.25 || a < 0.25 || a > 2 * Math.PI - 0.25)) || t > lowerLength - lowBand) ? ETCHED : undefined),
        ...(style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 2.9 } : {}),
        edge: 0.005,
        // A roped lower edge where the style has one.
        ...(c.roped === true ? { edges: 'se', roll: 0.0018, roped: 380 } : { edges: 's' }),
        farRows: 3,
      });
      // Gilt rivets round the cuff's top where the photographs show them; the etched cuffs have none.
      if (style.rivets && (!style.banded || c.rivets === true)) rivets(sc, cuff, [0.4, 1.0, 1.6, 2.2, 2.8].map((a) => [top + 0.014, a] as const), 0.008, pointed);
    });
  });
  sc.part(`${name} gauntlet`, () => {
    placed(bone(side.wrist, side.knuckle, mirror, side.thumb).multiply(new Matrix4().makeScale(0.9 * girth, 0.94, 0.9 * girth)), () => {
      hand(sc, style, side.curl * (style.fist ?? 1));
    });
  });
}
