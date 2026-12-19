/**
 * A leg's plates, built for the left leg in each bone's own frame and carried to the pose, mirrored for the right: the tasset hanging by straps
 * from the fauld, the cuisse over the front and outside of the thigh, the poleyn with its wing at the knee, the greave shaped to the calf, the
 * sabaton's lames over the foot and the spur, with the mannequin's felt thigh where the plates leave it bare.
 */
import { Matrix4, Vector3 } from './vec.js';

import { bump, smooth, span, step } from './curve.js';
import { buckle, hanger, rivets, spur } from './fittings.js';
import { along, hanging, lames, plate, ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { LEVEL, bone, facing } from './rig.js';
import { fauldEdge } from './torso.js';
import { plumb } from './upright.js';
import type { Trunk } from './trunk.js';
import type { Side } from './rig.js';
import { ETCHED } from './sculpt.js';
import { bendLining, bendPoleyn, fitUnderCuisse } from './knee.js';
import type { Sculpt } from './sculpt.js';

export interface LegStyle {
  /**
   * The tasset: 'plate' is one large plate under `count` narrow lames, 'lames' is `count` lames all the way down; its length, how full it swells
   * over the thigh (1 the Italian one), and a scalloped lower edge, Greenwich fashion.
   */
  readonly tasset: {
    readonly kind: 'plate' | 'lames';
    readonly count: number;
    readonly length: number;
    readonly swell: number;
    readonly scallop?: boolean;
    /** Its middle band running plumb at this [inner, outer] |x| in place of one down its middle, its lames roped along their edges instead of
     * etched, and a band round its foot (23198, 151931). */
    readonly upright?: readonly [number, number];
  };
  /** The poleyn's wing: how far it stands off the outside of the knee. */
  readonly wing: number;
  /** The sabaton's toe: 'round', 'blunt' (narrow, cut square) or 'bear' (the broad German bear-paw). */
  readonly toe: 'round' | 'blunt' | 'bear';
  readonly banded: boolean;
  /** Flutes down the cuisse, Maximilian fashion. */
  readonly fluted?: boolean;
  /** How stout the leg's plates are across, against the Italian armour's (1). */
  readonly girth?: number;
  /** Velvet straps with buckles at the tassets, round the thigh and behind the knee; brass rivets along the borders; rowel spurs. */
  readonly straps: boolean;
  readonly rivets: boolean;
  readonly spurs: boolean;
}

export const ITALIAN_LEG: LegStyle = { tasset: { kind: 'lames', count: 3, length: 0.228, swell: 1 }, wing: 0.022, toe: 'round', banded: true, straps: true, rivets: true, spurs: true };

const FULL = (n: number): number[] => span(0, 2 * Math.PI, n).slice(0, -1);
const HALF = Math.PI / 2;

/**
 * The tasset, hanging from the middle of its strap line (front at angle 0, the outside of the thigh at π/2): narrow lames under the fauld, then
 * one curved plate, rounded below and flaring away from the thigh. Its inner edge is cut back in an arch, so that a pair leaves the fork clear.
 */
function tasset(sc: Sculpt, style: LegStyle, riding: boolean, placing?: Matrix4): void {
  const t = style.tasset;
  const L = t.length;
  const loft = hanging([
    [0, 0.098, riding ? 0.098 : 0.106, 0.08, 0, 0, 2.1],
    [L * 0.5, 0.1 * (0.9 + 0.1 * t.swell), (riding ? 0.102 : 0.116) * t.swell, 0.08, 0, 0, 2.1],
    [L, 0.1, (riding ? 0.104 : 0.122) * (0.85 + 0.15 * t.swell), 0.08, 0, 0, 2.1],
  ]);
  const outer = 1.45;
  // The inner edge at share `s` of the way down: nearest the middle under the fauld, then cut away in a round arch that leaves the fork clear,
  // the pair framing the felt between them as the Field and Tilt armour's front photograph shows them.
  const inner = (s: number): number => -0.36 - 0.22 * (1 - Math.min(1, s / 0.4)) ** 2;
  const angle = (u: number, s: number): number => inner(s) + ((u + 1) / 2) * (outer - inner(s));
  const us = [-1, -0.95, -0.78, -0.45, -0.16, 0, 0.16, 0.45, 0.78, 0.95, 0.975, 1];
  // Bands down the middle (3 cm) and down each side (2 cm), through every lame, crossing each lame's own band along its lower edge.
  const side = (u: number): string | undefined => (style.banded && ((Math.abs(u) > 0.78 && Math.abs(u) < 0.95) || Math.abs(u) < 0.16) ? ETCHED : undefined);
  // The top follows the fauld's edge, lower toward the middle; the lower edge is level across its middle and rounds up into both sides
  // (scalloped, Greenwich fashion).
  const tilt = (u: number): number => (riding ? 0 : -0.022 * u);
  const rounded = (u: number): number => (t.scallop === true ? 0.03 * (0.5 - 0.5 * Math.cos(u * 3 * Math.PI)) + 0.03 * Math.abs(u) ** 3 : (u > 0 ? 0.075 : 0.05) * Math.abs(u) ** 2.2);
  if (t.kind === 'lames') {
    const last = L * (1 - 1 / t.count);
    // Each lame's edge rises toward the sides, by up to 2.5 cm at the foot, so that the lames read as hoops round the thigh; the last lame's
    // corners round up into the sides.
    const hoop = (d: number, u: number): number => (riding ? 0 : 0.025 * u * u * (d / L));
    const hung = (d: number, u: number): readonly [number, number] => [d + tilt(u) * (1 - d / L) - hoop(d, u) - (d > last ? ((d - last) / (L - last)) * rounded(u) : 0), angle(u, d / L)];
    // An upright band: found where the hung tasset's point has the band's |x|, its column moved down the tasset to keep that x.
    const band = t.upright;
    const straight =
      band === undefined || placing === undefined
        ? undefined
        : plumb(
            (d, u) => {
              const [dd, a] = hung(d, u);
              return Math.abs(ringPoint(loft.ring(dd), a).applyMatrix4(placing).x);
            },
            L / 2,
            -0.9,
            0.9,
            band,
            0.6,
          );
    const warp = straight === undefined ? hung : (d: number, u: number): readonly [number, number] => hung(d, u + straight.shift(d, u));
    lames(sc, {
      loft,
      as: straight === undefined ? us : [...us.filter((u) => Math.abs(u) > 0.3), ...straight.edges, 0.15].sort((p, q) => p - q),
      warp,
      from: 0,
      to: L,
      count: t.count,
      base: 0.003,
      step: 0.006,
      role: (d, u) =>
        straight === undefined ? side(u) : style.banded && (d > L - 0.016 || (u > straight.edges[0] && u < straight.edges[1]) || (Math.abs(u) > 0.78 && Math.abs(u) < 0.95)) ? ETCHED : undefined,
      ...(straight !== undefined ? { roped: 260, roll: 0.002, cells: 2 } : style.banded ? { border: { share: 0.45, role: ETCHED } } : {}),
      ...(style.fluted === true ? { flutes: (_d: number, u: number) => 50 + u * 6 } : {}),
      farColumns: 5,
    });
    if (style.rivets) {
      const places: [number, number][] = [];
      for (let k = 0; k < t.count; k++) places.push([(k + 0.6) * (L / t.count), -0.9], [(k + 0.6) * (L / t.count), 0.9]);
      rivets(sc, loft, places, 0.012, warp);
    }
  } else {
    // Narrow lames at the top, then the one large plate: a border band all round, a band down its middle and one across.
    const lamesEnd = t.count * 0.03;
    lames(sc, { loft, as: us, warp: (d, u) => [d + tilt(u) * (1 - d / L), angle(u, d / L)], from: 0, to: lamesEnd, count: t.count, base: 0.003, step: 0.005, role: (_d, u) => side(u), farColumns: 5 });
    const depth = (v: number, u: number): number => lamesEnd - 0.008 + (L - rounded(u) - lamesEnd + 0.008) * v;
    const warp = (v: number, u: number): readonly [number, number] => {
      const d = depth(v, u);
      return [d + tilt(u) * (1 - d / L), angle(u, d / L)];
    };
    // Full in the middle of its height, like a shield.
    const proud = (v: number): number => 0.01 + 0.01 * Math.sin(Math.PI * Math.min(1, v * 1.1));
    plate(sc, {
      loft,
      ts: [0, 0.07, 0.25, 0.44, 0.5, 0.7, 0.86, 0.93, 0.965, 1],
      as: us,
      warp,
      off: proud,
      role: (v, u) => (!style.banded || Math.abs(u) > 0.95 || v > 0.93 ? undefined : (side(u) ?? (v < 0.07 || (v > 0.44 && v < 0.5) || v > 0.86 ? ETCHED : undefined))),
      shade: (v) => (v < 0.001 ? 0.5 : 1),
      edge: 0.006,
      roll: 0.003,
      farRows: 4,
      farColumns: 5,
    });
    if (style.rivets) {
      const places: [number, number][] = [];
      for (const v of [0.16, 0.34, 0.6, 0.78]) places.push([v, -0.905], [v, 0.905]);
      for (const u of [-0.6, -0.3, 0, 0.3, 0.6]) places.push([0.895, u]);
      rivets(sc, loft, places, (v) => proud(v) + 0.001, warp);
    }
  }
  if (style.straps) {
    for (const u of [-0.62, 0, 0.62]) {
      const a = angle(u, 0);
      hanger(sc, ringPoint(loft.ring(0.026 + tilt(u)), a, 0.009), ringPoint(loft.ring(-0.04 + tilt(u)), a, 0), ringNormal(loft.ring(0), a), 0.022, style.banded ? 'faded' : 'strap');
    }
  }
}

/** The thigh: felt under, the cuisse over its front and outside. `length` is hip to knee. */
function cuisse(sc: Sculpt, style: LegStyle, length: number, riding: boolean): void {
  const body = hanging([
    [0, 0.094, 0.098, 0.104],
    [0.12, 0.09, 0.094, 0.096],
    [0.25, 0.082, 0.084, 0.082],
    [0.34, 0.07, 0.072, 0.068],
    [length, 0.06, 0.063, 0.061],
    [length + 0.06, 0.054, 0.058, 0.062],
  ]);
  sc.as('cloth', () => {
    // The lining. A riding thigh's draws in over the last 13 cm to the knee, under the poleyn's top lame, which reaches up under the cuisse there
    // (`poleyn`); a lining as full as the standing one's would show black between the cuisse and the lame.
    const off = riding ? (t: number): number => -0.003 - 0.012 * step(length - 0.13, length - 0.07, t) : -0.003;
    plate(sc, { loft: body, ts: [-0.03, 0.08, 0.2, 0.32, length, length + 0.06], as: FULL(12), wrap: true, off });
  });
  const plateLoft = hanging([
    [0, 0.094, 0.1, 0.104, 0, 0, 1.9, 2, 0.004],
    [0.12, 0.09, 0.096, 0.096, 0, 0, 1.85, 2, 0.005],
    [0.25, 0.082, 0.086, 0.082, 0, 0, 1.85, 2, 0.005],
    [length, 0.061, 0.067, 0.061, 0, 0, 1.9, 2, 0.004],
  ]);
  const us = [-1, -0.9, -0.72, -0.58, -0.5, -0.36, -0.27, -0.2, -0.05, 0.06, 0.2, 0.45, 0.575, 0.7, 0.9, 1];
  const bottom = length - CUISSE_END;
  const top = (u: number): number => 0.105 - 0.05 * smooth((u + 0.4) / 1.2);
  const warp = (v: number, u: number): readonly [number, number] => [top(u) + (bottom - top(u)) * v, 0.5 + u * 1.75];
  plate(sc, {
    loft: plateLoft,
    ts: [0, 0.035, 0.07, 0.14, 0.3, 0.48, 0.54, 0.7, 0.84, 0.93, 1],
    as: us,
    // Higher on the outside than at the groin; the front at about u = −0.27.
    warp,
    off: (v) => 0.006 + 0.006 * bump(v, 0.035, 0.036),
    // Four bands down the thigh, about 2.5 cm wide and 5 cm apart (toward the groin, the front, the outer front and the outside), as the
    // photographs show them, and round the plate's edges.
    role: (v, u) => (style.banded && v > 0.07 && ((u > -0.72 && u < -0.58) || (u > -0.36 && u < -0.2) || (u > 0.06 && u < 0.2) || (u > 0.45 && u < 0.7) || v > 0.93 || v < 0.14 || Math.abs(u) > 0.9) ? ETCHED : undefined),
    ...(style.fluted === true ? { flutes: (_v: number, u: number) => 50 + u * 7 } : {}),
    edge: 0.006,
  });
  if (style.rivets) rivets(sc, plateLoft, [-0.8, -0.5, -0.05, 0.3, 0.6, 0.85].map((u) => [0.115, u] as const), 0.008, warp);
  if (style.straps && !sc.far) {
    // The strap round the back of the thigh, buckled on the outside.
    plate(sc, { loft: body, ts: [0.2, 0.224], as: span(2.15, 5.1, 6), off: 0.003, role: () => 'strap', edge: 0.003, edges: 'se' });
    buckle(sc, ringPoint(body.ring(0.212), 2.5, 0.006), ringNormal(body.ring(0.212), 2.5), 0.013);
  }
}

/**
 * The poleyn, in a frame through the knee along the bisector of the leg's two bones; the knee is `at` below its origin. Gives the vertex range of
 * its wing, which a bent knee leaves as built. A riding knee's upper lames are three, the last reaching 3 cm up under the cuisse, which ends wider
 * than the poleyn on the rider's shorter thigh: so where the bend opens the lames over the knee's outside, the cuisse's edge shows a lame below it,
 * never its own inside.
 */
function poleyn(sc: Sculpt, style: LegStyle, at: number, riding: boolean): readonly [number, number] {
  const loft = hanging([
    ...(riding ? [[at - 0.11, 0.059, 0.066, 0.06, 0, 0, 1.9, 2, 0.004] as const] : []),
    [at - 0.075, 0.058, 0.066, 0.059, 0, 0, 1.9, 2, 0.004],
    [at - 0.035, 0.06, 0.072, 0.06, 0, 0, 1.8, 2, 0.005],
    [at, 0.061, 0.084, 0.061, 0, 0, 1.7, 2, 0.006],
    [at + 0.035, 0.058, 0.07, 0.059, 0, 0, 1.8, 2, 0.005],
    [at + 0.075, 0.054, 0.062, 0.057, 0, 0, 1.9, 2, 0.004],
  ]);
  const as = span(-1.45, 1.95, 9);
  const border = style.banded ? { border: { share: 0.6, role: ETCHED } } : {};
  // The far form keeps the cop alone: the cuisse and the greave reach it.
  // A riding knee's upper lames also reach as far round the outside as the cuisse does, behind the wing.
  lames(sc, { loft, as: riding ? span(-1.45, 2.3, 10) : as, from: at - 0.028, to: at - (riding ? 0.1 : 0.078), count: riding ? 3 : 2, base: 0.004, step: 0.005, edges: '', ...border });
  lames(sc, { loft, as, from: at + 0.028, to: at + 0.082, count: 2, base: 0.004, step: 0.005, edges: '', ...border });
  // The cop over the kneecap, round and full, from the inside round to behind the outside of the knee; banded along its upper and lower edges
  // and down its front.
  plate(sc, {
    loft,
    ts: [at - 0.042, at - 0.034, at - 0.017, at, at + 0.017, at + 0.034, at + 0.042],
    as: [-1.5, -1.2, -0.9, -0.66, -0.45, -0.26, 0, 0.26, 0.45, 0.66, 0.9, 1.2, 1.5, 1.8],
    off: (t) => 0.008 + 0.005 * bump(t, at, 0.03),
    role: (t, a) => (style.banded && (Math.abs(t - at) > 0.03 || Math.abs(a) < 0.26) ? ETCHED : undefined),
    edge: 0.006,
  });
  const wingFrom = sc.vertexCount;
  if (style.wing > 0 && !sc.far) wing(sc, loft, at, style.wing / 0.022);
  const wingTo = sc.vertexCount;
  if (style.rivets) {
    rivets(
      sc,
      loft,
      [-1.2, -0.4, 0.4, 1.2].flatMap((a) => [[at - 0.038, a] as const, [at + 0.038, a] as const]),
      0.014,
    );
  }
  if (style.straps && !sc.far) {
    plate(sc, { loft, ts: [at - 0.012, at + 0.012], as: span(1.9, 4.88, 5), off: 0.004, role: () => 'strap', edge: 0.003, edges: 'se' });
    buckle(sc, ringPoint(loft.ring(at), 2.25, 0.004), ringNormal(loft.ring(at), 2.25), 0.012);
  }
  return [wingFrom, wingTo];
}

/**
 * The poleyn's side wing, as on the Field and Tilt armour: a heart-shaped fan growing from the cop's side and standing out from the outside of
 * the knee, 10 cm tall, reaching 5 cm back and 2 cm out (times `size`); its two lobes split by a cleft at the back, dished either side of a
 * crease along its middle, etched round its border inside a rolled rim.
 */
function wing(sc: Sculpt, loft: Loft, at: number, size: number): void {
  const root = HALF + 0.05;
  const us = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.82, 0.91, 1];
  const vs = [1, 0.9, 0.7, 0.45, 0.2, 0.08, 0, -0.08, -0.2, -0.45, -0.7, -0.9, -1];
  const ring = loft.ring(at);
  const side = ring.s.clone().normalize();
  const backward = ring.f.clone().normalize().negate();
  const half = (d: number): number => (0.034 + 0.018 * smooth(d / 0.6)) * (0.75 + 0.25 * size);
  // The free edge: round lobes above and below, a cleft between them at the back.
  const reach = (v: number): number => 1 - 0.3 * v ** 4 - 0.12 * Math.exp(-((v / 0.22) ** 2));
  const point = (u: number, v: number): Vector3 => {
    const d = u * reach(v);
    const t = at + v * half(d);
    const crease = 0.003 * Math.exp(-((v / 0.1) ** 2)) * smooth(d / 0.3);
    const dish = -0.006 * (1 - v * v) * d * (1 - d);
    return ringPoint(loft.ring(t), root, 0.009 + 0.004 * bump(t, at, 0.03))
      .addScaledVector(backward, 0.05 * size * d)
      .addScaledVector(side, 0.022 * size * d + crease + dish);
  };
  const rows = vs.map((v) => us.map((u) => point(u, v)));
  // Face it outward, whichever way the rows run down the leg.
  const [a0, a1, b0, b1] = [rows[6]?.[3], rows[6]?.[5], rows[5]?.[4], rows[7]?.[4]];
  const facing = a0 && a1 && b0 && b1 ? new Vector3().subVectors(a1, a0).cross(new Vector3().subVectors(b1, b0)).dot(side) : 1;
  sc.patch(rows, {
    flip: facing < 0,
    role: (i, j) => {
      const u = ((us[i] ?? 0) + (us[i + 1] ?? 0)) / 2;
      const v = ((vs[j] ?? 0) + (vs[j + 1] ?? 0)) / 2;
      // An etched border round the wing on both armours (DT271706 too); `banded` adds nothing more here.
      return u > 0.7 || Math.abs(v) > 0.7 ? ETCHED : undefined;
    },
  });
  // The rolled rim round its free edge.
  const rim = [...us.map((u) => point(u, 1)), ...vs.slice(1).map((v) => point(1, v)), ...us.slice(0, -1).reverse().map((u) => point(u, -1))];
  sc.tube(rim, rim.map(() => 0.0024), 5);
}

/** The greave, shaped to the shin and calf, closed round the leg. `length` is knee to ankle. */
function greave(sc: Sculpt, style: LegStyle, length: number): void {
  const loft = hanging([
    [0.03, 0.055, 0.06, 0.058, 0, 0, 1.85, 2, 0.003],
    [0.1, 0.06, 0.057, 0.078, 0, 0, 1.75, 2, 0.004],
    [0.18, 0.055, 0.051, 0.069, 0, 0, 1.7, 2, 0.004],
    [0.27, 0.042, 0.043, 0.048, 0, 0, 1.7, 2, 0.003],
    [0.33, 0.037, 0.04, 0.042, 0, 0, 1.8, 2, 0.002],
    [length - 0.012, 0.039, 0.043, 0.044, 0, 0, 2, 2, 0],
  ]);
  const as = [0, 0.26, 0.5, 0.8, 1.1, 1.375, 1.775, 2.1, 2.6, 3.14, 3.7, 4.2, 4.51, 4.91, 5.3, 5.6, 6.023];
  plate(sc, {
    loft,
    ts: [0.045, 0.055, 0.075, 0.11, 0.16, 0.21, 0.26, 0.31, length - 0.045, length - 0.03, length - 0.012],
    as,
    wrap: true,
    off: (t) => 0.004 + 0.004 * bump(t, 0.055, 0.011),
    // A band down the shin and one down either side, crossing the band round the top and the one round the ankle.
    role: (t, a) => (style.banded && (a < 0.26 || a > 6.023 || Math.abs(a - 1.575) < 0.2 || Math.abs(a - 4.71) < 0.2 || (t > 0.055 && t < 0.075) || t > length - 0.03) ? ETCHED : undefined),
    edge: 0.004,
    edges: 's',
  });
  if (style.straps && !sc.far) {
    // The closing straps on the inside of the calf.
    for (const t of [0.12, 0.3]) {
      plate(sc, { loft, ts: [t, t + 0.02], as: span(4.3, 5.1, 2), off: 0.007, role: () => 'strap', edge: 0.003, edges: 'selr' });
      buckle(sc, ringPoint(loft.ring(t + 0.01), 4.9, 0.009), ringNormal(loft.ring(t + 0.01), 4.9), 0.011);
    }
  }
}


/** The sabaton, in the foot's frame: origin at the ankle, +Z toward the toe, the sole `drop` below. */
function sabaton(sc: Sculpt, style: LegStyle, drop: number): void {
  const bear = style.toe === 'bear';
  const blunt = style.toe === 'blunt';
  const loft = along(
    [
      [-0.1, 0, -drop, -0.1],
      [0.24, 0, -drop, 0.24],
    ],
    [
      [-0.085, 0.028, 0.045, 0.004, 0, 0, 2, 4],
      [-0.06, 0.041, 0.085, 0.004, 0, 0, 2, 4],
      [-0.01, 0.047, 0.1, 0.004, 0, 0, 2, 4],
      [0.04, 0.051, 0.092, 0.004, 0, 0, 1.9, 4],
      [0.09, bear ? 0.06 : 0.056, 0.066, 0.004, 0, 0.004, 1.9, 4],
      [0.14, bear ? 0.072 : 0.057, 0.05, 0.004, 0, 0.005, 2, 4],
      [0.18, bear ? 0.078 : blunt ? 0.044 : 0.052, 0.04, 0.004, 0, 0.004, 2.2, 4],
      [0.205, bear ? 0.074 : blunt ? 0.038 : 0.041, 0.034, 0.004, 0, 0.003, 2.4, 4],
      [0.218, bear ? 0.064 : blunt ? 0.032 : 0.022, 0.02, 0.004, 0, 0.002, 2.4, 4],
    ],
    new Vector3(1, 0, 0),
    new Vector3(0, 1, 0),
  );
  const top = span(-HALF, HALF, 8);
  const sole = (a: number): string | undefined => (Math.cos(a) < -0.05 ? 'leather' : undefined);
  if (sc.level === 'far') {
    // The far form: one closed shoe of the same outline.
    const round = FULL(6);
    plate(sc, { loft, ts: [-0.083, -0.01, 0.1, 0.19, 0.218], as: round, wrap: true, off: 0.005, farRows: 5 });
    const back = loft.ring(-0.083);
    sc.cap(
      ringPoint(loft.ring(-0.09), 0, -0.02),
      round.map((a) => ringPoint(back, a, 0.005)),
    );
    sc.cap(ringPoint(loft.ring(0.218), 0, -0.016), round.map((a) => ringPoint(loft.ring(0.218), a, 0.005)).reverse());
    return;
  }
  // Heel and ankle, closed behind.
  plate(sc, { loft, ts: [-0.083, -0.06, -0.02, 0.03, 0.05], as: FULL(14), wrap: true, off: 0.003, role: (_t, a) => sole(a) });
  const heel = loft.ring(-0.083);
  sc.cap(
    ringPoint(loft.ring(-0.09), 0, -0.02),
    FULL(14).map((a) => ringPoint(heel, a, 0.003)),
  );
  sc.as('leather', () => {
    plate(sc, { loft, ts: [0.05, 0.12, 0.19, 0.216], as: span(HALF, 3 * HALF, 4), off: 0.001 });
  });
  const fluted = style.fluted === true ? { flutes: (_t: number, a: number) => 50 + a * 4.2 } : {};
  lames(sc, { loft, as: top, from: 0.04, to: 0.172, count: 6, base: 0.003, step: 0.004, edges: '', ...(style.banded ? { border: { share: 0.5, role: ETCHED } } : {}), ...fluted });
  // The toe cap.
  plate(sc, { loft, ts: [0.16, 0.185, 0.203, 0.214, 0.218], as: top, off: (t) => (t > 0.216 ? -0.012 : 0.009), ...fluted, edge: 0.004, edges: 's' });
  const tip = loft.ring(0.218);
  sc.cap(ringPoint(loft.ring(0.215), 0, -0.016), top.map((a) => ringPoint(tip, a, -0.012)).reverse());
  if (style.spurs) spur(sc, new Vector3(0, -drop + 0.05, -0.088), new Vector3(0, 0, -1));
}

/** How far above the knee, along the thigh, the cuisse's plate ends. */
const CUISSE_END = 0.07;

/** Adds one leg's plates to `sc` for the pose's `side`; `mirror` for the right leg. Parts are named with `name`. */
export function leg(sc: Sculpt, style: LegStyle, side: Side, mirror: boolean, name: string, riding: boolean, trunk: Trunk): void {
  // The knee faces near forward when standing, a third of the way to the toe's turn, as on the photographs' stands; the foot keeps its turn.
  const hint = new Vector3(side.toe.x * (riding ? 1 : 0.35), 0.6, side.toe.z).normalize();
  const girth = style.girth ?? 1;
  const stout = new Matrix4().makeScale(girth, 1, girth);
  const thigh = bone(side.hip, side.knee, mirror, hint).multiply(stout);
  const shin = bone(side.knee, side.ankle, mirror, hint).multiply(stout);
  const placed = (matrix: Matrix4, build: () => void): void => {
    const from = sc.vertexCount;
    build();
    sc.transform(from, matrix);
  };
  const thighLength = side.hip.distanceTo(side.knee);
  const shinLength = side.knee.distanceTo(side.ankle);
  sc.part(`${name} tasset`, () => {
    // Hung from the fauld's edge over the hip joint: near plumb when standing, flaring out a little with the thigh; along the thigh when riding.
    const x = side.hip.x + (mirror ? -0.012 : 0.012);
    const strap = new Vector3(x, fauldEdge(trunk, Math.asin(Math.min(1, Math.abs(x) / 0.148))) + 0.004, side.hip.z + (riding ? 0.03 : 0.006));
    const along = new Vector3().subVectors(side.knee, side.hip).normalize();
    const down = riding ? side.knee.clone().add(new Vector3(0, 0.075, 0)).sub(strap).normalize() : new Vector3(mirror ? -0.06 : 0.06, -1, 0.02).lerp(along, 0.3).normalize();
    const hang = bone(strap, strap.clone().add(down), mirror, new Vector3(0, 0.6, 1).normalize());
    placed(hang, () => {
      tasset(sc, style, riding, hang);
    });
  });
  let thighPlates: readonly [number, number] = [0, 0];
  sc.part(`${name} cuisse`, () => {
    const from = sc.vertexCount;
    placed(thigh, () => {
      cuisse(sc, style, thighLength, riding);
    });
    thighPlates = [from, sc.vertexCount];
    if (riding) bendLining(sc, from, sc.vertexCount, side);
  });
  sc.part(`${name} poleyn`, () => {
    const up = new Vector3().subVectors(side.hip, side.knee).normalize();
    const down = new Vector3().subVectors(side.ankle, side.knee).normalize();
    const axis = new Vector3().subVectors(down, up).normalize();
    const reach = 0.08;
    const from = sc.vertexCount;
    let wing: readonly [number, number] = [from, from];
    placed(bone(side.knee.clone().addScaledVector(axis, -reach), side.knee.clone().addScaledVector(axis, reach), mirror, hint).multiply(stout), () => {
      wing = poleyn(sc, style, reach, riding);
    });
    if (riding) {
      const plates = [[from, wing[0]], [wing[1], sc.vertexCount]] as const;
      for (const [a, b] of plates) bendPoleyn(sc, a, b, side);
      fitUnderCuisse(sc, thighPlates, plates, side, CUISSE_END);
    }
  });
  sc.part(`${name} greave`, () => {
    placed(shin, () => {
      greave(sc, style, shinLength);
    });
  });
  sc.part(`${name} sabaton`, () => {
    placed(facing(side.ankle, side.toe, mirror).multiply(new Matrix4().makeScale(0.5 + 0.5 * girth, 1, 0.93 * (0.5 + 0.5 * girth))), () => {
      sabaton(sc, style, LEVEL.ankle);
    });
  });
}
