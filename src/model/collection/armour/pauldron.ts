/**
 * The pauldron over the shoulder (./arm.ts): its shell, open toward the neck, the main plate with its wing over the chest and lobe over the shoulder
 * blade, the lames below it from the chest to the back, and the haute-piece standing on it.
 */
import { Vector3 } from './vec.js';
import { bump, smooth } from './curve.js';
import { rivets } from './fittings.js';
import { hautePlate } from './haute.js';
import { along, lames, plate, ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { ETCHED, etched } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import type { ArmStyle } from './arm.js';

const HALF = Math.PI / 2;

/**
 * The pauldron, in a frame at the shoulder joint square to the body (X out from the body, Y up, Z forward); `dir` is the upper arm's direction in
 * that frame. A shell over the shoulder, open toward the neck: rings square to an axis that leans with the arm, from the apex beside the neck
 * down the outside of the arm. The main plate above has a flat wing over the chest, its inner edge upright, and a lobe drawn in over the shoulder
 * blade; the lames below it run round from the chest to the back (measured on the front photograph of object 22973).
 */
export function pauldronShell(style: ArmStyle, dir: Vector3): { loft: Loft; sections: number[][]; move: (q: Vector3, t: number, a: number) => void } {
  const p = style.pauldron;
  const k = p.size;
  const axis = new Vector3(0, 1, 0).lerp(dir.clone().negate(), 0.65).normalize();
  const own = p.sections;
  const spine = [-0.2, own === undefined ? 0.12 : Math.max(0.12, (own[0]?.[0] ?? 0) + 0.01)].map((t) => [t, axis.x * t, axis.y * t, axis.z * t]);
  // [t, w, front, back, cz, cx, nf, nb]: t is the height along the axis from the joint.
  const sections = (own ?? [
    [0.089, 0.0088, 0.008, 0.008, 0, -0.0388, 2.4, 2.4],
    [0.074, 0.0346, 0.045, 0.05, 0, -0.0216, 2.5, 2.5],
    [0.0385, 0.0603, 0.07, 0.08, 0, -0.0083, 2.7, 2.6],
    [0.002, 0.0778, 0.084, 0.096, 0, -0.0013, 2.8, 2.6],
    [-0.0456, 0.0892, 0.09, 0.102, 0, -0.0007, 2.9, 2.6],
    [-0.092, 0.0967, 0.088, 0.098, 0, -0.003, 2.8, 2.5],
    [-0.122, 0.099, 0.082, 0.09, 0, -0.0064, 2.6, 2.4],
    [-0.156, 0.0969, 0.076, 0.082, 0, -0.0139, 2.5, 2.3],
  ]).map(([t = 0, w = 0, ...rest]) => {
    // Flattened: the outside (cx + w) drawn in by `in`, the wing on the chest (cx - 0.68 w) left where it is.
    const drawIn = (p.flat ?? 0) * bump(t, -0.035, 0.13);
    return [t, w - 0.595 * drawIn, ...rest.slice(0, 3), (rest[3] ?? 0) - 0.405 * drawIn, ...rest.slice(4)];
  }).map(([t = 0, w = 0, front = 0, back = 0, cz = 0, cx = 0, nf = 2, nb = 2]) => {
    // Rounder: the sections' exponents drawn toward an ellipse's.
    const r = p.round ?? 0;
    return [t, w * k, front * k * p.front, back * k * p.back, cz, cx * k, 2 + (nf - 2) * (1 - r), 2 + (nb - 2) * (1 - r)];
  });
  const loft = along(spine, sections);
  // The lobe over the shoulder blade: the back of the plates drawn in toward the spine and lying back on the backplate.
  const lobe = (t: number, a: number): number => smooth((a - Math.PI - 0.15) / 0.65) * bump(t, -0.035, 0.115) * p.back;
  const over = p.over ?? 0;
  const move = (q: Vector3, t: number, a: number): void => {
    const e = lobe(t, a);
    q.x -= 0.075 * e;
    q.z -= 0.028 * e;
    if (over > 0) {
      // The front wing drawn forward round the chest, over the breastplate's upper corner (151931, DT271714); the top, by the apex, left be.
      const f = over * smooth((-0.15 - a) / 0.8) * (1 - smooth((t - 0.07) / 0.04));
      q.z += f;
      q.x -= 0.3 * f;
    }
  };
  return { loft, sections, move };
}

type Warp = (t: number, a: number) => readonly [number, number];

/** The angles round a pauldron, where its main plate and lames part and end, and Lochner's warps of their edges. */
export function pauldronWarps(p: ArmStyle['pauldron'], apex: number): { as: number[]; split: number; low: number; warp: Warp | undefined; lamesWarp: Warp | undefined; lamesAs: number[] } {
  // From the wing's inner edge on the chest, round the outside, to the back.
  const wing = p.wing;
  const as = [...(wing === undefined ? [-0.75, -0.62] : [wing, wing + 0.13]), -0.42, -0.15, 0.2, 0.6, 1.0, 1.4, 1.82, 2.25, 2.7, 3.1, 3.44, 3.7, 3.94];
  const split = p.split ?? -0.05;
  const low = p.low ?? -0.156;
  // Lochner's edges rise straight across the front toward the outside (the front photograph); behind it his main plate runs down over the
  // shoulder blade and his lames rise on to their ends at the gusset (the back photograph).
  const tilt = p.slope;
  const sinWing = Math.sin(as[0] ?? -0.75);
  // Bowed up by `bow` in the middle of the front, where a ring round the leaning axis sags, so that from the front the edges run straight.
  const across = (a: number): number => {
    if (tilt === undefined) return 0;
    const u = Math.min(1, Math.max(0, (Math.sin(Math.min(a, HALF)) - sinWing) / (1 - sinWing)));
    return tilt.out * u;
  };
  const bowAt = (a: number): number => {
    if (tilt === undefined) return 0;
    const u = Math.min(1, Math.max(0, (Math.sin(Math.min(a, HALF)) - sinWing) / (1 - sinWing)));
    return (tilt.bow ?? 0) * 4 * u * (1 - u);
  };
  // Behind the outside every edge rises `rise` more (falls, if negative) on round to the lames' ends, the lames taking it whole.
  const fall = (a: number): number => (tilt === undefined || a <= HALF ? 0 : tilt.rise * smooth((a - HALF) / (tilt.to - HALF)));
  const liftLames = (a: number): number => (tilt === undefined ? 0 : a <= HALF ? across(a) : tilt.out);
  // The main plate's edge with the lames' round to the lobe, then on down to `back`.
  const liftMain = (a: number): number => (tilt === undefined ? 0 : a <= HALF ? across(a) : tilt.out + fall(a) + (tilt.back - tilt.out - tilt.rise) * smooth((a - tilt.lobe[0]) / (tilt.lobe[1] - tilt.lobe[0])));
  const floor = tilt?.floor ?? low;
  // The main plate's warp, its rows under its edge lifted whole; the lames', fading to nothing at the floor.
  // The bow is the ring's own sag, the same under every edge: the lames take it whole.
  const warp = tilt === undefined ? undefined : (t: number, a: number): readonly [number, number] => [t + (liftMain(a) + bowAt(a)) * (t >= split ? (apex - t) / (apex - split) : 1), a];
  const lamesWarp = tilt === undefined ? undefined : (t: number, a: number): readonly [number, number] => [t + liftLames(a) * Math.max(0, t >= split ? 1 : (t - floor) / (split - floor)) + bowAt(a) + fall(a), a];
  // Lochner's lames end under the rear lobe behind the outside.
  const lamesAs = tilt === undefined ? as : [...as.filter((a) => a < tilt.to - 0.05), tilt.to];
  return { as, split, low, warp, lamesWarp, lamesAs };
}

export function pauldron(sc: Sculpt, style: ArmStyle, dir: Vector3): void {
  const p = style.pauldron;
  const { loft, sections, move } = pauldronShell(style, dir);
  const own = p.sections;
  const wing = p.wing;
  const over = p.over ?? 0;
  const apex = sections[0]?.[0] ?? 0.089;
  const tilt = p.slope;
  const { as, split, low, warp, lamesWarp, lamesAs } = pauldronWarps(p, apex);
  const warped = warp === undefined ? {} : { warp };
  const lamesWarped = lamesWarp === undefined ? {} : { warp: lamesWarp };
  // Over the top the main plate closes round toward the neck: its edges drawn apart from its middle (out at the shoulder) by up to `close`.
  const first = as[0] ?? -0.75;
  const last = as[as.length - 1] ?? 3.94;
  const spread = (t: number): number => (p.close ?? 0) * smooth((t - 0.056) / (apex - 0.056));
  const capped = warp === undefined || p.close === undefined ? warped : { warp: (t: number, a: number): readonly [number, number] => {
    const [t1, a1] = warp(t, a);
    return [t1, a1 + (spread(t) * (a1 - (first + last) / 2)) / ((last - first) / 2)];
  } };
  // Each lame etched in a band along its exposed part, following it round the arm, as the photographs show.
  const etchFrom = p.etchFrom === undefined ? {} : { from: p.etchFrom };
  const border = style.banded ? { border: { share: p.share ?? 0.72, role: ETCHED, ...etchFrom } } : style.edged === true ? { border: { share: p.share ?? 0.32, role: ETCHED, ...etchFrom } } : {};
  const fluted = style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 5.5 } : {};
  // The lames first, then the main plate over the first of them.
  const lameRope = p.lameRope === undefined ? { roped: 0 } : { roll: p.lameRope, rollSides: 3 as const, roped: 240 };
  lames(sc, { loft, as: lamesAs, move, from: split, to: low, count: p.down, base: 0.002, step: 0.004, ...border, ...fluted, ...lamesWarped, ...lameRope, farColumns: 6 });
  // The main plate etched all over, as the photographs show it: bands round it from the chest to the back, each 2.4 cm up the plate, abutting
  // with only their border lines between, and on the outside a roundel in the fourth band; the apex by the neck plain.
  const crown = own === undefined ? 0.083 : apex - 0.006;
  const BANDS = [split - 0.005, split + 0.019, split + 0.043, split + 0.067, split + 0.091, split + 0.115, crown].filter((t, i, all) => i === all.length - 1 || t < crown);
  // The roundel over the third and fourth bands, about 5 cm, on the outside of the shoulder toward the front.
  const ROUNDEL = [0.05, 0.75];
  plate(sc, {
    loft,
    ts: [...new Set([...(own === undefined ? [0.089, 0.083, 0.072] : [apex, apex - 0.006, apex - 0.017]), ...BANDS])].sort((x, y) => y - x),
    as: [...new Set([...(wing === undefined ? [-0.75, -0.62, -0.5] : [wing, wing + 0.13, wing + 0.25]), ...as.slice(2), ...ROUNDEL])].sort((x, y) => x - y),
    move,
    ...capped,
    ...fluted,
    off: 0.008,
    role: (t, a) => {
      if (!style.banded || t > (BANDS[BANDS.length - 1] ?? 0) || (p.plain === true && t > (BANDS[1] ?? 0))) return undefined;
      if (p.plain === true && tilt?.border !== undefined && a < tilt.border) return undefined;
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
    // On the lames by their ends (Lochner's behind the outside, by the rear lobe's edge), then along the main plate's edge.
    const lameEnds = tilt === undefined ? [-0.52, 2.9] : [-0.52, tilt.lobe[0] + 0.1];
    for (let i = 0; i < p.down; i++) for (const a of lameEnds) places.push([split + (i + 0.6) * h, a]);
    const lamePlaces = places.length;
    for (const a of [-0.3, 0.4, 1.2, 2.0, 2.9]) places.push([split + 0.004, a]);
    if (over > 0) {
      // Moved with the wing.
      sc.as('gilt', () => {
        for (const [k, [t0, a0]] of places.entries()) {
          const [t, a] = (k < lamePlaces ? lamesWarp : warp)?.(t0, a0) ?? [t0, a0];
          const ring = loft.ring(t);
          const q = ringPoint(ring, a, 0.011);
          move(q, t0, a0);
          sc.pyramid(q, ringNormal(ring, a), 0.0034, 0.0034 * 0.8, 6);
        }
      });
    } else rivets(sc, loft, places, 0.011, warp);
  }
  if (p.plate !== undefined) hautePlate(sc, p.plate, style.rivets);
}
