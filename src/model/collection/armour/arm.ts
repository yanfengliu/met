/**
 * An arm's plates, built for the left arm in each bone's own frame (hanging along −Y from its joint, front at +Z, the outside at +X) and carried
 * to the pose by the bone's matrix, mirrored for the right arm: the pauldron's lames over the shoulder, the upper and lower cannons, the couter
 * with its wing at the elbow, the gauntlet with its cuff and the lames over the hand, and the mannequin's felt arm (or a mail sleeve) where the
 * plates leave it bare: the armpit and the inside of the elbow.
 */
import { Matrix4, Vector3 } from './vec.js';

import { bump, lerp, smooth, span } from './curve.js';
import { rivets } from './fittings.js';
import { along, hanging, lames, plate, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { bone } from './rig.js';
import type { Side } from './rig.js';
import { ETCHED, etched } from './sculpt.js';
import type { Sculpt } from './sculpt.js';

export interface ArmStyle {
  /** The pauldron: its size against the Italian one, the lames down the arm below its main plate, how far its wings reach over the chest and the back, and the height of a standing flange (haute-piece). */
  readonly pauldron: { readonly size: number; readonly down: number; readonly front: number; readonly back: number; readonly haute?: number; readonly flat?: number; readonly round?: number };
  /** The couter's size against the Italian one, the wing's swell on the outside of the elbow, and a fan standing on the outside, German fashion (its size). */
  readonly couter: { readonly size: number; readonly wing: number; readonly fan?: number };
  /** The gauntlet's cuff: how far it flares and how far its point runs up the outside of the forearm; mittens have no separate fingers. */
  readonly cuff: { readonly flare: number; readonly point: number; readonly length?: number };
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
 * The pauldron, in a frame at the shoulder joint square to the body (X out from the body, Y up, Z forward); `dir` is the upper arm's direction in
 * that frame. A shell over the shoulder, open toward the neck: rings square to an axis that leans with the arm, from the apex beside the neck
 * down the outside of the arm. The main plate above has a flat wing over the chest, its inner edge upright, and a lobe drawn in over the shoulder
 * blade; the lames below it run round from the chest to the back (measured on the front photograph of object 22973).
 */
function pauldron(sc: Sculpt, style: ArmStyle, dir: Vector3): void {
  const p = style.pauldron;
  const k = p.size;
  const axis = new Vector3(0, 1, 0).lerp(dir.clone().negate(), 0.65).normalize();
  const spine = [-0.2, 0.12].map((t) => [t, axis.x * t, axis.y * t, axis.z * t]);
  // [t, w, front, back, cz, cx, nf, nb]: t is the height along the axis from the joint.
  const sections = [
    [0.089, 0.0088, 0.008, 0.008, 0, -0.0388, 2.4, 2.4],
    [0.074, 0.0346, 0.045, 0.05, 0, -0.0216, 2.5, 2.5],
    [0.0385, 0.0603, 0.07, 0.08, 0, -0.0083, 2.7, 2.6],
    [0.002, 0.0778, 0.084, 0.096, 0, -0.0013, 2.8, 2.6],
    [-0.0456, 0.0892, 0.09, 0.102, 0, -0.0007, 2.9, 2.6],
    [-0.092, 0.0967, 0.088, 0.098, 0, -0.003, 2.8, 2.5],
    [-0.122, 0.099, 0.082, 0.09, 0, -0.0064, 2.6, 2.4],
    [-0.156, 0.0969, 0.076, 0.082, 0, -0.0139, 2.5, 2.3],
  ].map(([t = 0, w = 0, ...rest]) => {
    // Flattened: the outside (cx + w) drawn in by `in`, the wing on the chest (cx - 0.68 w) left where it is.
    const drawIn = (p.flat ?? 0) * bump(t, -0.035, 0.13);
    return [t, w - 0.595 * drawIn, ...rest.slice(0, 3), (rest[3] ?? 0) - 0.405 * drawIn, ...rest.slice(4)];
  }).map(([t = 0, w = 0, front = 0, back = 0, cz = 0, cx = 0, nf = 2, nb = 2]) => {
    // Rounder: the sections' exponents drawn toward an ellipse's.
    const r = p.round ?? 0;
    return [t, w * k, front * k * p.front, back * k * p.back, cz, cx * k, 2 + (nf - 2) * (1 - r), 2 + (nb - 2) * (1 - r)];
  });
  const loft = along(spine, sections);
  // From the wing's inner edge on the chest, round the outside, to the back.
  const as = [-0.75, -0.62, -0.42, -0.15, 0.2, 0.6, 1.0, 1.4, 1.82, 2.25, 2.7, 3.1, 3.44, 3.7, 3.94];
  // The lobe over the shoulder blade: the back of the plates drawn in toward the spine and lying back on the backplate.
  const lobe = (t: number, a: number): number => smooth((a - Math.PI - 0.15) / 0.65) * bump(t, -0.035, 0.115) * p.back;
  const move = (q: Vector3, t: number, a: number): void => {
    const e = lobe(t, a);
    q.x -= 0.075 * e;
    q.z -= 0.028 * e;
  };
  const split = -0.05;
  const low = -0.156;
  // Each lame etched in a band along its exposed part, following it round the arm, as the photographs show.
  const border = style.banded ? { border: { share: 0.72, role: ETCHED } } : style.edged === true ? { border: { share: 0.32, role: ETCHED } } : {};
  const fluted = style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 5.5 } : {};
  // The lames first, then the main plate over the first of them.
  lames(sc, { loft, as, move, from: split, to: low, count: p.down, base: 0.002, step: 0.004, ...border, ...fluted, roped: 0, farColumns: 6 });
  // The main plate etched all over, as the photographs show it: bands round it from the chest to the back, each 2.4 cm up the plate, abutting
  // with only their border lines between, and on the outside a roundel in the fourth band; the apex by the neck plain.
  const BANDS = [split - 0.005, split + 0.019, split + 0.043, split + 0.067, split + 0.091, split + 0.115, 0.083];
  // The roundel over the third and fourth bands, about 5 cm, on the outside of the shoulder toward the front.
  const ROUNDEL = [0.05, 0.75];
  plate(sc, {
    loft,
    ts: [...new Set([0.089, 0.083, 0.072, ...BANDS])].sort((x, y) => y - x),
    as: [...new Set([-0.75, -0.62, -0.5, ...as.slice(2), ...ROUNDEL])].sort((x, y) => x - y),
    move,
    ...fluted,
    off: 0.008,
    role: (t, a) => {
      if (!style.banded || t > (BANDS[BANDS.length - 1] ?? 0)) return undefined;
      const band = BANDS.findIndex((edge, k) => t > edge && t < (BANDS[k + 1] ?? edge));
      if ((band === 2 || band === 3) && a > (ROUNDEL[0] ?? 0) && a < (ROUNDEL[1] ?? 0)) return etched('roundel', 'roundel');
      return etched(`band ${String(band)}`);
    },
    edge: 0.007,
    edges: 'elr',
    roll: 0.003,
    roped: 240,
    farRows: 5,
    farColumns: 6,
  });
  if (style.rivets) {
    const places: [number, number][] = [];
    const h = (low - split) / p.down;
    for (let i = 0; i < p.down; i++) for (const a of [-0.52, 2.9]) places.push([split + (i + 0.6) * h, a]);
    for (const a of [-0.3, 0.4, 1.2, 2.0, 2.9]) places.push([split + 0.004, a]);
    rivets(sc, loft, places, 0.011);
  }
  const haute = p.haute ?? 0;
  if (haute > 0) {
    // A standing flange on the main plate, guarding the neck: seen from both sides.
    const ring = loft.ring(0.04);
    const rows = [0, 0.5, 1].map((r) => span(-0.4, 3.4, 8).map((a) => ringPoint(ring, a, 0.006).add(new Vector3(-0.012 * r, haute * r * (0.55 + 0.45 * Math.sin(Math.max(0, a) * 0.92)), 0))));
    sc.patch(rows);
  }
}

/**
 * The couter, in a frame through the elbow along the bisector of the arm's two bones (front at angle 0, the outside at π/2, the point of the elbow
 * at π); the elbow is `at` below the frame's origin. A cop over the point and the outside of the elbow, drawn out in front into the wing: an oval
 * shell across the inside of the bend, creased along its middle.
 */
function couter(sc: Sculpt, style: ArmStyle, at: number): void {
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
  plate(sc, {
    loft,
    ts: vs,
    as: [-1.5, -1.3, -1.05, -0.75, -0.4, 0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, 3.9],
    warp: (v, a) => [at + v * hh(a), a],
    off: (v, a) => 0.007 + (0.006 + style.couter.wing * wing(a)) * Math.max(0, 1 - Math.abs(v)) ** 0.8,
    // Bands along the wing's edges and round the cop, and a roundel in the middle of the wing, as on the photographs' couters.
    role: (v, a) => (!style.banded ? undefined : Math.abs(v) > 0.78 ? ETCHED : Math.abs(v) < 0.4 && a > -0.75 && a < 0.4 ? etched('roundel', 'roundel') : undefined),
    edge: 0.006,
    roll: 0.0026,
    farRows: 3,
    farColumns: 6,
  });
  if (style.rivets) rivets(sc, loft, [[at, style.banded ? -1.05 : -0.35]], 0.017 + style.couter.wing * wing(style.banded ? -1.05 : -0.35), undefined, 0.006);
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

/**
 * One finger or thumb: `lengths` of its joints, hanging from `base`, each bent by its share of `curl` toward the palm (−X). Scaled, it is a
 * leather glove finger with two small steel scales to a joint over its back, each lapping the next toward the tip, as the Field and Tilt
 * armour's gauntlets are made; otherwise one plate a joint, leather underneath.
 */
function finger(sc: Sculpt, base: Matrix4, lengths: readonly number[], r: number, curl: number, scaled = false, fist = false): void {
  const m = base.clone();
  // In a fist the first two joints take the most, so that the finger's back shows below the knuckles and its end turns in under the palm.
  const bends = fist ? [1.6, 1.75, 1.1] : [1.25, 1.5, 1.05];
  lengths.forEach((length, j) => {
    m.multiply(new Matrix4().makeRotationZ(-curl * (bends[j] ?? 1)));
    const from = sc.vertexCount;
    const r0 = r * (1 - 0.1 * j);
    const loft = hanging([
      [0, r0 * 1.08, r0 * 1.08, r0 * 1.08],
      [length, r0 * 0.9, r0 * 0.9, r0 * 0.9],
    ]);
    const last = j === lengths.length - 1;
    if (scaled && !sc.far) {
      // A finger is too small for the plates' fine grid: eight sides to the glove, four cells across a scale, smooth-shaded.
      sc.as('leather', () => {
        plate(sc, { loft, ts: last ? [0, length, length + r0 * 0.7] : [0, length], as: FULL(8), wrap: true, off: (t) => (t > length ? -r0 * 0.55 : -0.0006), smooth: false });
      });
      lames(sc, { loft, as: span(HALF - 1.55, HALF + 1.55, 4), from: -0.003, to: length + (last ? r0 * 0.35 : 0.001), count: 2, base: 0.0008, step: 0.0011, lap: 0.2, edges: '', smooth: false });
    } else {
      plate(sc, { loft, ts: last ? [0, length, length + r0 * 0.7] : [0, length], as: FULL(6), wrap: true, off: (t) => (t > length ? -r0 * 0.55 : 0), role: (_t, a) => (Math.cos(a - HALF) < -0.4 ? 'leather' : undefined) });
    }
    if (last) {
      sc.cap(
        new Vector3(0, -length - r0 * 0.95, 0),
        FULL(6)
          .map((a) => ringPoint(loft.ring(length + r0 * 0.7), a, -r0 * 0.55))
          .reverse(),
      );
    }
    sc.transform(from, m);
    m.multiply(new Matrix4().makeTranslation(0, -length, 0));
  });
}

/** The gauntlet's hand, in the hand's frame (from the wrist toward the knuckles; the back of the hand at +X, the thumb at +Z). */
function hand(sc: Sculpt, style: ArmStyle, curl: number): void {
  if (sc.level === 'far') {
    // The far form: a closed mitten; the mid form has the near form's fingers on its coarser grids.
    const fist = hanging([
      [-0.01, 0.031, 0.04, 0.039],
      [0.08, 0.027, 0.052, 0.048],
      [0.11, 0.03, 0.05, 0.046, 0.0, -0.012],
      [0.13, 0.028, 0.042, 0.04, 0.0, -0.03],
    ]);
    plate(sc, { loft: fist, ts: [0, 0.05, 0.08, 0.11, 0.13], as: FULL(8), wrap: true, farRows: 5 });
    return;
  }
  const loft = hanging([
    [-0.01, 0.031, 0.04, 0.039],
    [0.03, 0.027, 0.048, 0.044],
    [0.065, 0.025, 0.054, 0.049],
    [0.095, 0.021, 0.053, 0.049],
  ]);
  sc.as('leather', () => {
    plate(sc, { loft, ts: [0, 0.05, 0.095], as: FULL(10), wrap: true, off: -0.002 });
  });
  const back = span(HALF - 1.62, HALF + 1.62, 8);
  // Five lames over the back of the hand from under the cuff (four for a mitten), each etched along its edge.
  const count = style.mitten ? 4 : 5;
  lames(sc, { loft, as: back, from: style.mitten ? -0.008 : -0.02, to: 0.074, count, base: 0.002, step: style.mitten ? 0.004 : 0.0032, ...(style.banded ? { border: { share: style.mitten ? 0.25 : 0.4, role: ETCHED } } : {}) });
  // Gilt rivets at both ends of each of the hand's lames, where they hang on the leathers inside, as on the photographs' gauntlets.
  if (style.rivets && !style.mitten) {
    const h = (0.074 + 0.02) / count;
    rivets(sc, loft, Array.from({ length: count }, (_, k) => [HALF - 1.1, HALF + 1.1].map((a) => [-0.02 + (k + 0.55) * h, a] as const)).flat(), 0.002 + 0.0032 * 0.65, undefined, 0.0028);
  }
  // The knuckle plate, swelling over the knuckles; for separate fingers its edge toward the wrist is turned in a roped ridge across the hand.
  if (style.mitten) {
    plate(sc, { loft, ts: [0.07, 0.08, 0.09, 0.1], as: back, off: (t) => 0.006 + 0.006 * bump(t, 0.085, 0.012), edge: 0.005 });
  } else {
    plate(sc, { loft, ts: [0.07, 0.078, 0.088, 0.1], as: back, off: (t) => 0.0066 + 0.0035 * bump(t, 0.087, 0.012), edge: 0.004, edges: 's', roll: 0.0026, roped: 320 });
  }
  const curled = 0.1 + curl * 0.6;
  if (style.mitten) {
    // Mitten: the four fingers under shared lames, three joints.
    const m = new Matrix4().makeTranslation(0.003, -0.1, 0.002);
    const lengths = [0.04, 0.03, 0.026];
    lengths.forEach((length, j) => {
      m.multiply(new Matrix4().makeRotationZ(-curled * ([1.25, 1.5, 1.05][j] ?? 1)));
      const from = sc.vertexCount;
      const mitt = hanging([
        [0, 0.018, 0.052 - j * 0.003, 0.048 - j * 0.003, 0, 0, 2.6, 2.6],
        [length, 0.016, 0.049 - j * 0.003, 0.045 - j * 0.003, 0, 0, 2.6, 2.6],
      ]);
      plate(sc, { loft: mitt, ts: [0, length * 0.7, length], as: FULL(10), wrap: true, off: 0.002, role: (t, a) => (Math.cos(a - HALF) < -0.3 ? 'leather' : style.banded && t > length * 0.7 ? ETCHED : undefined), edge: 0.003, edges: 'e' });
      if (j === lengths.length - 1) {
        sc.as('steel', () => {
          sc.cap(
            new Vector3(0, -length, 0),
            FULL(10)
              .map((a) => ringPoint(mitt.ring(length), a, 0.002))
              .reverse(),
          );
        });
      }
      sc.transform(from, m);
      m.multiply(new Matrix4().makeTranslation(0, -length, 0));
    });
  } else {
    for (let i = 0; i < 4; i++) {
      const lengths = [0.036, 0.026, 0.022].map((l) => l * ([0.95, 1.05, 0.98, 0.8][i] ?? 1));
      finger(sc, new Matrix4().makeTranslation(0.004, -0.096 + Math.abs(i - 1.3) * 0.003, 0.036 - i * 0.0235), lengths, 0.0118 - (i === 3 ? 0.0012 : 0), curled, true, true);
    }
  }
  // The thumb, from the front edge of the hand by the wrist: scaled like the fingers, apart from them.
  const thumb = new Matrix4().makeTranslation(-0.002, -0.022, 0.04).multiply(new Matrix4().makeRotationX(-0.75)).multiply(new Matrix4().makeRotationY(-0.6));
  finger(sc, thumb, [0.04, 0.03, 0.026], 0.014, 0.1 + curl * 0.45, !style.mitten);
}

/** Adds one arm's plates to `sc` for the pose's `side`; `mirror` for the right arm. Parts are named with `name` ('left' or 'right'). */
export function arm(sc: Sculpt, style: ArmStyle, side: Side, mirror: boolean, name: string): void {
  const girth = style.girth ?? 1;
  const stout = new Matrix4().makeScale(girth, 1, girth);
  const upper = bone(side.shoulder, side.elbow, mirror).multiply(stout);
  const lower = bone(side.elbow, side.wrist, mirror).multiply(stout);
  const upperLength = side.shoulder.distanceTo(side.elbow);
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
    const dir = new Vector3().subVectors(side.elbow, side.shoulder).normalize();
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
      // The far form has the cannon alone, run the whole length of the bone.
      if (!sc.far) {
        sc.as(style.under, () => {
          plate(sc, { loft: body, ts: [-0.045, -0.01, 0.06, 0.16, upperLength - 0.02, upperLength + 0.03], as: FULL(10), wrap: true, off: -0.001 });
        });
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
    const up = new Vector3().subVectors(side.shoulder, side.elbow).normalize();
    const down = new Vector3().subVectors(side.wrist, side.elbow).normalize();
    const axis = new Vector3().subVectors(down, up).normalize();
    const reach = 0.066;
    placed(bone(side.elbow.clone().addScaledVector(axis, -reach), side.elbow.clone().addScaledVector(axis, reach), mirror).multiply(stout), () => {
      couter(sc, style, reach);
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
      if (!sc.far) {
        sc.as(style.under, () => {
          plate(sc, { loft: body, ts: [-0.03, 0.02, 0.07], as: FULL(10), wrap: true, off: -0.002 });
        });
      }
      plate(sc, {
        loft: body,
        ts: sc.far ? [0, 0.12, lowerLength - 0.03] : [0.04, 0.064, 0.072, 0.1, 0.14, 0.18, lowerLength - 0.03],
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
      const cuff = hanging([
        [top - c.point, 0.056 + c.flare, 0.056 + c.flare, 0.058 + c.flare],
        [top, 0.052 + c.flare, 0.053 + c.flare, 0.055 + c.flare],
        [top + 0.035, 0.046 + c.flare * 0.3, 0.049 + c.flare * 0.3, 0.05 + c.flare * 0.3],
        [lowerLength - 0.04, 0.04, 0.045, 0.045],
        [lowerLength + 0.004, 0.031, 0.038, 0.037],
      ]);
      // The cuff's point drawn up the forearm at the front of its outside, over the back of the hand, so that its top edge runs down across
      // the front to the inside of the wrist; the band along its edge drawn up with it, so that it keeps its width.
      const peak = HALF - 0.95;
      const pointed = (t: number, a: number): readonly [number, number] => [t <= top + 0.028 + 1e-6 ? t - c.point * (0.5 + 0.5 * Math.cos(a - peak)) ** 2 : t, a];
      plate(sc, {
        loft: cuff,
        ts: [top - 0.016, top - 0.008, top, top + 0.028, top + 0.06, lowerLength - 0.035, lowerLength],
        as: FULL(16),
        wrap: true,
        warp: pointed,
        off: (t) => 0.007 + 0.005 * bump(t, top - 0.008, 0.009),
        // Etched round its top, down its front and its outside and round its lower edge.
        role: (t, a) => (style.banded && ((t > top && t < top + 0.028) || (t > top + 0.028 && t < lowerLength - 0.035 && (Math.abs(a - HALF) < 0.25 || a < 0.25 || a > 2 * Math.PI - 0.25)) || t > lowerLength - 0.035) ? ETCHED : undefined),
        ...(style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 2.9 } : {}),
        edge: 0.005,
        edges: 's',
        farRows: 3,
      });
      // Gilt rivets round the cuff's top where the photographs show them; the etched cuffs have none.
      if (style.rivets && !style.banded) rivets(sc, cuff, [0.4, 1.0, 1.6, 2.2, 2.8].map((a) => [top + 0.014, a] as const), 0.008, pointed);
    });
  });
  sc.part(`${name} gauntlet`, () => {
    placed(bone(side.wrist, side.knuckle, mirror, side.thumb).multiply(new Matrix4().makeScale(0.9 * girth, 0.94, 0.9 * girth)), () => {
      hand(sc, style, side.curl);
    });
  });
}

