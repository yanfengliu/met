/**
 * The bard's crupper over the horse's quarters (./bard.ts): a dome closed behind, of whole plates or of steel straps over velvet, its lower border
 * cut in lobes, a guard over the root of the tail; or 35739's skirted crupper, its dome etched in rays from the tail over a skirt of panels.
 */
import { Vector3 } from './vec.js';
import { smooth, span } from './curve.js';
import { rivets } from './fittings.js';
import type { HorseLofts } from './horse.js';
import { along, plate, ringPoint } from './loft.js';
import { etched } from './roles.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import { cord } from './letters.js';
import { Zs, mirrorList } from './bard.js';
import type { Bard } from './bard.js';

/** The crupper's scales: a tongue (its lunette and its polished part) every 3 cm down its triangles and rays (DT271714). */
const SCALE_STEP = 0.03;

/** The roped crupper's zigzag: its strips round the skirt, and the heights in its v of the zigzag's top and of the rows either side of its ends. */
const ZIG = 26;
const ZIG_TOP = 0.4;
const ZIG_LOW = 0.1001;
const ZIG_HIGH = 0.4001;

/** The crupper over the quarters: a dome closed behind, of whole plates or of steel straps over velvet, its lower border cut in lobes; a guard over the root of the tail. */
export function crupper(sc: Sculpt, h: HorseLofts, b: Bard): void {
  if (b.crupper === 'none') return;
  sc.part('crupper', () => {
    const loft = along(
      [
        // Its front edge 6 cm further forward than before, over the saddle panel's rear edge (DT271706 overlaid on the render).
        [0.8, -0.36, 0.8, 0],
        [1.7, -0.36, 1.7, 0],
      ],
      [
        [1.0, 0.375, 0.52, 0.27, 0, 0, 2.3, 2],
        [1.12, 0.37, 0.5, 0.26, 0, 0, 2.3, 2],
        [1.25, 0.358, 0.48, 0.25, 0, 0, 2.3, 2],
        [1.36, 0.325, 0.44, 0.24, 0, 0, 2.3, 2],
        [1.44, 0.25, 0.35, 0.21, 0, 0, 2.2, 2],
        [1.49, 0.14, 0.2, 0.13, 0, 0, 2, 2],
        [1.508, 0.03, 0.05, 0.04, 0, 0, 2, 2],
      ],
      Zs,
      new Vector3(-1, 0, 0),
    );
    const reach = 2.3;
    // Columns at the straps' edges: along the spine, three down each side and one along the front edge.
    const us = mirrorList([0, 0.025, 0.14, 0.278, 0.322, 0.45, 0.578, 0.622, 0.72, 0.808, 0.852, 0.95, 1]);
    const strapAt = (a: number): boolean => a < 0.025 || (a > 0.278 && a < 0.322) || (a > 0.578 && a < 0.622) || (a > 0.808 && a < 0.852) || a > 0.95;
    const straps = b.crupper === 'straps';
    const skirted = b.crupper === 'skirted';
    // Over velvet, the lower border is cut in points hanging down between round arcs, as the peytral's is (DT271706: 1.3 m at the points).
    const bottom = (u: number): number => (straps ? 1.2 + 0.05 * Math.abs(Math.sin((u * Math.PI) / 0.3)) ** 0.7 : 1.04 - 0.022 * Math.abs(Math.sin((u * Math.PI) / 0.3))) + 0.05 * u * u;
    const top = 1.506;
    const vs = straps ? [0, 0.05, 0.09, 0.16, 0.23, 0.27, 0.36, 0.52, 0.68, 0.8, 0.9, 0.96, 1] : skirted ? (b.roped === true ? [0, 0.05, 0.1, ZIG_LOW, ...span(0.14, 0.38, 7), 0.4, ZIG_HIGH, 0.42, ...span(0.44, 0.92, 13), 0.97, 1] : [0, 0.05, 0.1, 0.18, 0.26, 0.34, 0.4, 0.42, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 0.97, 1]) : [0, 0.05, 0.1, 0.2, 0.36, 0.52, 0.68, 0.8, 0.9, 0.96, 1];
    // The skirt below the step at 0.42 stands out from the dome and flares out to its border; the dome's rays and the skirt's panels.
    const SKIRT = 0.42;
    const roped = b.roped === true;
    const flare = (v: number): number => (skirted ? 0.01 * smooth((SKIRT + 0.01 - v) / 0.02) + (roped ? 0.035 : 0.1) * Math.max(0, 1 - v / SKIRT) ** 2 : 0);
    // Roped (35739, DT271714): the skirt's panels are triangles between fillets in a zigzag, 14 round it from its border to its step and down
    // again, those with their points up filled with stacked scales and the rest with the field; over the dome 24 rays from the crown, field and
    // stacked scales in turn between fillets. Each strip of the skirt between two of the zigzag's points is gridded about its slanting fillet
    // (`zigzag`), so that the triangles' edges are the grid's.
    const strip = (c: number): number => Math.min(ZIG - 1, Math.max(0, Math.floor(((c + 1) * ZIG) / 2)));
    const zigzag = (v: number, c: number): number => {
      if (!roped || v <= 0.1 || v > ZIG_TOP) return c;
      const k = strip(c);
      const [c0, c1] = [-1 + (2 * k) / ZIG, -1 + (2 * (k + 1)) / ZIG];
      const s = ((c - c0) * ZIG) / 2;
      const rise = Math.min(1, (v - 0.1) / (ZIG_TOP - 0.1));
      const slant = c0 + (c1 - c0) * (k % 2 === 0 ? rise : 1 - rise);
      return s <= 0.5 ? c0 + (slant - c0) * 2 * s : slant + (c1 - slant) * (2 * s - 1);
    };
    // Whether the skirt's cell about column c lies in a triangle pointing up.
    const upward = (ca: number): boolean => {
      const k = strip(ca);
      const s = ((ca - (-1 + (2 * k) / ZIG)) * ZIG) / 2;
      return k % 2 === 0 ? s > 0.5 : s < 0.5;
    };
    const skirtRole = (v: number, u: number): string | undefined => {
      if (v < 0.05) return roped ? undefined : b.edging;
      if (!roped) {
        if (v < 0.1) return etched('border');
        if (v < SKIRT) return etched(`panel ${String(Math.floor((u + 1) * 14))}`);
        return v > 0.97 ? undefined : etched(`ray ${String(Math.floor((u + 1) * 12))}`);
      }
      if (v < 0.1) return etched('border', 'scales');
      if (v < ZIG_TOP) return upward(u) ? etched(`scales ${String(strip(u))}`, 'scales') : etched('field', 'field');
      if (v < SKIRT + 0.02 || v > 0.97) return undefined;
      const ray = Math.min(23, Math.floor((u + 1) * 12));
      return ray % 2 === 1 ? etched(`ray ${String(ray)}`, 'scales') : etched('field', 'field');
    };
    const warp = (v: number, u: number): readonly [number, number] => {
      const w = zigzag(v, u);
      const y0 = bottom(w);
      // Rows gather toward the dome's top, where the surface turns over.
      return [y0 + (top - y0) * (1 - (1 - v) ** 1.6), w * reach];
    };
    const offAt = (v: number, u: number): number => 0.012 - (v < 0.02 && !roped ? 0.007 : 0) + flare(v) + 0.012 * Math.max(0, 1 - Math.abs(zigzag(v, u)) / 0.05) * smooth(v / 0.3);
    const surface = (v: number, u: number): Vector3 => {
      const [y, a] = warp(v, u);
      return ringPoint(loft.ring(y), a, offAt(v, u));
    };
    // The scales' places: across their triangle or ray, and down it from its top, a tongue every SCALE_STEP of the surface (DT271714: the arches
    // keep their size down a triangle as it widens).
    const downFrom = (from: number, t: number, a: number): number => {
      let down = 0;
      const steps = Math.max(1, Math.ceil(Math.abs(from - t) / 0.02));
      for (let k = 0; k < steps; k++) down += surface(from - ((from - t) * k) / steps, a).distanceTo(surface(from - ((from - t) * (k + 1)) / steps, a));
      return down;
    };
    const place = (t: number, a: number, ct: number, ca: number): readonly [number, number] | undefined => {
      if (ct > 0.1 && ct < ZIG_TOP && upward(ca)) {
        const k = strip(ca);
        const s = ((a - (-1 + (2 * k) / ZIG)) * ZIG) / 2;
        return [downFrom(ZIG_TOP, t, a) / SCALE_STEP, Math.min(1, Math.max(0, k % 2 === 0 ? s - 0.5 : s + 0.5))];
      }
      if (ct > SKIRT + 0.02 && ct < 0.97) {
        const ray = Math.min(23, Math.floor((ca + 1) * 12));
        if (ray % 2 === 0) return undefined;
        return [downFrom(0.97, t, a) / SCALE_STEP, Math.min(1, Math.max(0, (a + 1) * 12 - ray))];
      }
      return undefined;
    };
    plate(sc, {
      loft,
      ts: vs,
      as: skirted ? (roped ? [...new Set([...span(-1, 1, 2 * ZIG * 2 + 1), ...span(-1, 1, 49)].map((c) => Math.round(c * 1e9) / 1e9))].sort((p, q) => p - q) : mirrorList(span(0, 1, 25))) : us,
      warp,
      off: offAt,
      // The border's scales point forward, away from the tail (DT271714).
      ...(roped ? { place, scaleSense: -1 } : {}),
      role: (v, u) => {
        const a = Math.abs(u);
        if (skirted) return skirtRole(v, u);
        if (v < 0.05) return b.edging;
        if (straps) {
          // The border 9 cm deep, etched along both its edges; the straps' plates etched down their middles.
          if (v < 0.27) return v < 0.09 || v >= 0.23 ? ETCHED : undefined;
          return strapAt(a) ? (a > 0.95 ? undefined : ETCHED) : 'velvet';
        }
        const band = v < 0.2 || strapAt(a);
        return b.banded && band ? ETCHED : undefined;
      },
      edge: roped ? 0.01 : 0.007,
      roll: roped ? 0.008 : 0.004,
      roped: roped ? 150 : 0,
      // The ribs are drawn on the grid as given, which splitting where the surface turns would multiply.
      ...(roped ? { refine: false } : {}),
      edges: 'slr',
      farRows: 4,
      farColumns: 9,
    });
    if (roped && skirted && !sc.far) {
      // The fillets: the skirt's zigzag, along the top of its border, and between the dome's rays (DT271714). The zigzag's slanting fillets run
      // on the grid's own middle columns of each strip, which `warp` slants.
      const flat = { loft, warp: (v: number, u: number) => warp(Math.min(v, 0.1), u), off: (v: number, u: number) => offAt(Math.min(v, 0.1), u) };
      cord(sc, flat, [[0.1, -1], [0.1, 1]], 0.0025, 0.02);
      for (let k = 0; k < ZIG; k++) {
        const c = -1 + (2 * k + 1) / ZIG;
        cord(sc, { loft, warp, off: offAt }, span(0.1001, ZIG_TOP, 9).map((v) => [v, c] as const), 0.003, 0.04);
      }
      for (let ray = 1; ray < 24; ray++) cord(sc, { loft, warp, off: offAt }, [[SKIRT + 0.02, -1 + ray / 12], [0.96, -1 + ray / 12]], 0.0022, 0.04);
    }
    const crown = loft.ring(top);
    sc.cap(
      new Vector3(-0.36, top + 0.004, 0),
      (sc.far ? mirrorList([0, 0.3, 0.6, 1]) : us).map((u) => ringPoint(crown, u * reach, 0.012)),
    );
    // The tail guard: a hood of plate over the dock.
    if (!straps) plate(sc, { loft: h.tail, ts: [-0.05, 0.08, 0.2, 0.3], as: span(-1.9, 1.9, 8), off: 0.014, role: (t) => (b.banded && t > 0.2 ? ETCHED : undefined), edge: 0.006 });
    if (b.rivets) {
      const round = straps || roped ? span(-0.95, 0.95, roped ? 39 : 29) : [-0.9, -0.72, -0.52, -0.38, -0.22, -0.08, 0.08, 0.22, 0.38, 0.52, 0.72, 0.9];
      rivets(sc, loft, [...round.map((u) => [straps ? 0.16 : 0.14, u] as const), ...[0.34, 0.5, 0.66, 0.8].flatMap((v) => [-0.83, -0.6, -0.3, 0.3, 0.6, 0.83].map((u) => [v, u] as const))], 0.013, warp, 0.0055, b.rivetRole);
    }
  });
}
