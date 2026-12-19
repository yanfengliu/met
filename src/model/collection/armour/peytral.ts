/**
 * The bard's peytral round the horse's chest (./bard.ts): one bell of plate from shoulder to shoulder, its lower border turned out like a skirt and
 * cut in lobes over a cloth edging, with a great boss on each shoulder; or 35739's, fitted to the chest, etched in the field and in scales.
 */
import { Vector3 } from './vec.js';
import { span } from './curve.js';
import { rivets } from './fittings.js';
import type { HorseLofts } from './horse.js';
import { along, plate, ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { etched } from './roles.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import { chart } from './chart.js';
import { band } from './inlay.js';
import { cord, inscribe } from './letters.js';
import { medallion } from './medallion.js';
import { fitted } from './wrap.js';
import type { Fitted } from './wrap.js';
import { Zs, boss, mirrorList } from './bard.js';
import type { Bard } from './bard.js';

/** How far round the chest the peytral reaches either side (radians from the front), and its upper edge's height at u, −1 to 1 round it. */
const PEYTRAL_REACH = 1.62;
// The top edge rises from the breast to the rear corner of each side plate, 1.4 to 1.64 m (the photograph DT271706 overlaid on the render).
const peytralTop = (u: number): number => 1.4 + 0.24 * Math.abs(u) ** 1.4;

/** The point `off` out from the peytral's loft on its upper edge at u (−1 to 1 round the chest, the right side positive). */
export function peytralEdge(b: Bard, u: number, off: number, h?: HorseLofts): Vector3 {
  const fit = b.peytral.wrap === true && h !== undefined ? chestLoft(h, b) : undefined;
  const loft = fit?.loft ?? peytralLoft(b.peytral.flare, b.peytral.drop);
  const y = peytralTop(u);
  return ringPoint(loft.ring(y), u * PEYTRAL_REACH, off + (fit === undefined ? 0 : WRAP_TOP + fit.deficit(y, u * PEYTRAL_REACH)));
}

/** Where the fitted peytral's front plate meets each side plate, in its u. */
const SEAM = 0.315;

/** The fitted peytral's fillets round it under its high scales and over its low ones, and across the front plate between its bands. */
const ROUND_FILLETS = [0.1125, 0.8375];
const FRONT_FILLETS = [0.25, 0.375, 0.5, 0.5875];
/** The side plates' rear column of scales, between its fillets (u from the front). */
const REAR = [0.9375, 0.96875] as const;
/** How far apart the stacked scales of a column lie, in metres. */
const SCALE_PITCH = 0.03;

/**
 * The fitted peytral's etching by (v, u) (DT271714): a row of raised scales above the rolled lower rim and under the upper one, fillets beside
 * them; on the front plate three bands of letters over the brim and a row of scales over them; down each side plate's rear edge a column of
 * stacked scales; the rest the etched field, which a band of scales crosses on each side plate (laid over it, `peytral`).
 */
function panels(v: number, u: number): string | undefined {
  if (v < 0.045 || v >= 0.95) return undefined;
  if (v < 0.1) return etched('low scales', 'scales');
  // Under the rim a plain strip with its rivets, then the upper row of tongues, 7.5% of the height deep (DT271714).
  if (v >= 0.925) return undefined;
  if (v >= 0.85) return etched('high scales', 'scales');
  if (v < 0.125 || v >= 0.825) return undefined;
  const a = Math.abs(u);
  if (a < SEAM && v >= 0.5 && v < 0.575) return etched('front scales', 'scales');
  if (a < SEAM && v >= 0.575 && v < 0.6) return undefined;
  if (a > REAR[0] && a < REAR[1]) return etched(`rear ${u < 0 ? 'left' : 'right'}`, 'stacked');
  if (a >= REAR[1]) return undefined;
  return etched('field', 'field');
}

/** The fitted peytral's clearance over the horse at its upper edge. */
const WRAP_TOP = 0.024;
const chestLoft = (h: HorseLofts, b: Bard): Fitted => fitted(h, 0.4, 1, 0.75 - (b.peytral.drop ?? 0), 1.75, 1.1, 1.66);

function peytralLoft(f: number, drop = 0): Loft {
  // A deeper peytral's bell carried on down, flaring further out (DT271714).
  const deeper = drop > 0 ? [[1.04 - drop, 0.32 + 0.05 * f + 0.5 * drop, 0.53 + 0.14 * f + 0.2 * drop, 0.34 + 0.2 * drop, 0, 0, 2.4, 2]] : [];
  return along(
      [
        [0.8 - drop, 0.4, 0.8 - drop, 0],
        [1.7, 0.4, 1.7, 0],
      ],
      // [height, half width, front, back]
      [
        ...deeper,
        [1.04, 0.32 + 0.05 * f, 0.53 + 0.14 * f, 0.34, 0, 0, 2.4, 2],
        [1.1, 0.318 + 0.03 * f, 0.525 + 0.09 * f, 0.33, 0, 0, 2.4, 2],
        [1.17, 0.315 + 0.012 * f, 0.52 + 0.04 * f, 0.32, 0, 0, 2.4, 2],
        [1.26, 0.31, 0.512, 0.31, 0, 0, 2.4, 2],
        [1.38, 0.3, 0.5, 0.3, 0, 0, 2.3, 2],
        [1.52, 0.285, 0.47, 0.29, 0, 0, 2.2, 2],
      ],
      Zs,
      new Vector3(1, 0, 0),
    );
}

export function peytral(sc: Sculpt, b: Bard, h?: HorseLofts, clear?: (p: Vector3) => void): void {
  sc.part('peytral', () => {
    const drop = b.peytral.drop ?? 0;
    const fit = b.peytral.wrap === true && h !== undefined ? chestLoft(h, b) : undefined;
    const wrap = fit !== undefined;
    const loft = fit?.loft ?? peytralLoft(b.peytral.flare, b.peytral.drop);
    // The side plates end before the rider's knee, in front of the saddle's panel (DT271706).
    const reach = PEYTRAL_REACH;
    const us = mirrorList([0, 0.035, 0.07, 0.14, 0.2, 0.27, 0.34, 0.37, 0.4, 0.43, 0.47, 0.54, 0.6, 0.67, 0.74, 0.77, 0.8, 0.83, 0.87, 0.94, 1]);
    const top = peytralTop;
    // The lower border is cut in points hanging down at the middle and at 0.4 and 0.8 of each side, rising in round arcs between them.
    const lobes = (u: number): number => (b.peytral.scallop ? 0.034 * Math.abs(Math.sin(u * 2.5 * Math.PI)) ** 0.8 : 0);
    const bottom = (u: number): number => 1.085 - drop + 0.05 * u * u + lobes(u);
    const warp = (v: number, u: number): readonly [number, number] => [bottom(u) + (top(u) - bottom(u)) * v, u * reach];
    const section = (v: number, u: number): number => {
      const [y] = warp(v, u);
      const swell = 0.022 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 1.1) / (top(u) - 1.1))));
      // The lower border turned out as a brim over its lowest 24 cm, 17 cm out at its edge (DT271714).
      const brim = Math.max(0, 1 - (y - bottom(u)) / 0.24);
      return WRAP_TOP + (fit?.deficit(y, u * reach) ?? 0) + swell + 0.17 * brim ** 1.6;
    };
    // The cloth edging hangs just inside the border's turned edge.
    const offAt = (v: number, u: number): number => (wrap ? section(v, u) : 0.012 - (v < 0.02 ? 0.007 : 0));
    plate(sc, {
      loft,
      // Fitted, the grid as given, rows every 2.5% of the height, is smooth enough, where splitting cells over every swell would multiply them.
      ts: wrap ? [0, 0.045, ...span(0.1, 0.9, 33), 0.925, 0.95, 1] : b.field === true ? [0, 0.045, ...span(0.1, 0.9, 9), 0.95, 1] : [0, 0.045, 0.1, 0.2, 0.36, 0.52, 0.68, 0.84, 0.93, 1],
      as: wrap ? mirrorList(span(0, 1, 33)) : us,
      ...(wrap ? { refine: false } : {}),
      warp,
      off: offAt,
      ...(wrap && clear !== undefined ? { move: (p: Vector3) => { clear(p); } } : {}),
      // The rear columns' stacked scales: across the column, and down it from its top a pitch at a time.
      ...(wrap && b.field === true
        ? {
            place: (t: number, a: number, ct: number, ca: number) => {
              if (Math.abs(ca) <= REAR[0] || Math.abs(ca) >= REAR[1] || ct < 0.125 || ct >= 0.825) return undefined;
              return [(warp(0.825, a)[0] - warp(t, a)[0]) / SCALE_PITCH + 0.5, Math.min(1, Math.max(0, (Math.abs(a) - REAR[0]) / (REAR[1] - REAR[0])))] as const;
            },
          }
        : {}),
      role: (v, u) => {
        const a = Math.abs(u);
        if (wrap && b.field === true) return panels(v, u);
        if (v < 0.045) return b.roped === true ? etched('rim') : b.edging;
        // Etched all over: a row of bands round the chest every 10% of its height, the border's below and the top's plain edge above.
        if (b.field === true) return v >= 0.95 ? undefined : etched(`row ${String(Math.max(0, Math.floor((v - 0.1) / 0.1 + 1e-6)))}`);
        if (!b.banded) return v < 0.1 || v >= 0.93 ? ETCHED : undefined;
        return v < 0.2 || (v > 0.84 && v < 0.93) || a < 0.07 || (a > 0.34 && a < 0.4) || a > 0.94 ? ETCHED : undefined;
      },
      edge: b.roped === true ? 0.01 : 0.008,
      roll: b.roped === true ? 0.008 : 0.0048,
      roped: b.roped === true ? 150 : 0,
      farRows: 4,
      farColumns: 9,
    });
    const surface = (v: number, u: number): Vector3 => {
      const [y, a] = warp(v, u);
      const p = ringPoint(loft.ring(y), a, offAt(v, u));
      if (wrap) clear?.(p);
      return p;
    };
    const out = (v: number, u: number): Vector3 => {
      const [y, a] = warp(v, u);
      return ringNormal(loft.ring(y), a);
    };
    if (wrap && b.field === true && !sc.far) {
      const frame = { loft, warp, off: offAt, ...(clear === undefined ? {} : { move: clear }) };
      // Raised fillets round the plate under its rows of scales, down the seams between the front plate and the side plates and about each side
      // plate's rear column, and across the front plate between its bands (DT271714).
      for (const v of ROUND_FILLETS) cord(sc, frame, [[v, -0.985], [v, 0.985]], 0.0025, 0.03);
      for (const v of FRONT_FILLETS) cord(sc, frame, [[v, -SEAM], [v, SEAM]], 0.0025, 0.03);
      for (const side of [-1, 1]) {
        for (const u of [SEAM, ...REAR]) cord(sc, frame, [[0.1125, side * u], [0.8375, side * u]], 0.0025, 0.03);
        // A band of scales across each side plate from its upper front corner to its lower rear one, standing between cords.
        band(sc, surface, out, [[0.8, side * (SEAM + 0.05)], [0.17, side * (REAR[0] - 0.03)]], 0.045, 0.0015, etched(`diagonal ${String(side)}`, 'scales'), 0.0025);
      }
      // The inscription on the front plate's left half (the right half shows in no photograph, and stays as the field): three lines of bold raised
      // capitals 4 cm tall, read from the breast back.
      for (const [line, v] of [['K48', 0.39], ['GVG', 0.265], ['HZS', 0.14]] as const) inscribe(sc, surface, out, line, [v, 0.03], -1, 0.09, 0.06, 0.035, 0.014, 0.0025);
    }
    if (b.peytral.medallions === true) {
      // A medallion low on each side plate just behind its seam, 18 cm across (DT271714, DP272451).
      for (const side of [-1, 1]) {
        const u = side * (wrap ? SEAM + 0.19 : 0.58);
        const [y, a] = warp(0.36, u);
        medallion(sc, chart(surface, 0.36, u, ringNormal(loft.ring(y), a)), 0.09);
      }
    }
    if (b.peytral.bosses) {
      for (const side of [-1, 1]) {
        // A great round boss on each shoulder, low and worked in rays from a small rosette at its crown.
        // On the shoulder, 70° round from the breast (DT271706).
        const [y] = warp(0.5, side * 0.7);
        const a = side * 1.22;
        const p = ringPoint(loft.ring(y), a, 0.012);
        const n = ringNormal(loft.ring(y), a);
        boss(sc, p, n, 0.105, 0.04, 1);
      }
    }
    if (b.rivets) {
      if (b.banded) {
        const along1 = [-0.9, -0.74, -0.6, -0.47, -0.3, -0.14, 0, 0.14, 0.3, 0.47, 0.6, 0.74, 0.9];
        rivets(sc, loft, [...along1.map((u) => [0.13, u] as const), ...along1.map((u) => [b.field === true ? 0.9375 : 0.9, u] as const), ...[0.3, 0.45, 0.6, 0.75].flatMap((v) => [[v, -0.37] as const, [v, 0.37] as const, [v, -0.97] as const, [v, 0.97] as const])], (v, u) => offAt(v, u) + 0.001, warp, 0.0055, b.rivetRole);
      } else {
        // Close along both borders, about 5 cm apart, and down the seam through each boss (DT271706).
        const along1 = span(-0.97, 0.97, 37);
        const seam = [0.17, 0.26, 0.8, 0.88].flatMap((v) => [[v, -0.59] as const, [v, 0.59] as const]);
        rivets(sc, loft, [...along1.map((u) => [0.075, u] as const), ...along1.map((u) => [0.965, u] as const), ...seam], 0.013, warp, 0.0045, b.rivetRole);
      }
    }
  });
}
