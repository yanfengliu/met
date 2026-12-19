/**
 * Close helmets, in the figure's frame, as the Field and Tilt armour's is in its photographs (DP-13125-001, -002, -008 and -009; interior-images.md #90, #91, #93 and #94): one egg-shaped
 * shell from the rim to the crown, on which every plate lies, so that the skull above the sight and the visor below it meet flush across a level
 * slit. The skull's brow is drawn to a point over the sight; a low roped comb runs over it from brow to nape with an etched band either side, a
 * wide band runs down each side and one round the brow. Under the sight the visor: a prow with a keel down its middle and a lip turned out along
 * the sight, pivoted at each temple, with a column of breaths on its right cheek. Behind and under it the bevor round the jaw, and below all the
 * roped rim the helmet turns on. A `Helm` gives the shell's sections and the levels.
 */
import { Vector3 } from './vec.js';
import { lerp, smooth, span } from './curve.js';
import { plate, ringNormal, ringPoint, upright } from './loft.js';
import type { SectionRow } from './loft.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import { skullDeco, visorDeco } from './helmdeco.js';
import type { HelmDeco } from './helmdeco.js';
import { upperVisor } from './visor.js';
import type { UpperVisor } from './visor.js';
import { CZ, FULL, bowlAt, browEdge, comb, rimLift, skullBowl } from './skull.js';

export interface Helm {
  /**
   * The shell's sections, `[y, w, front, back, nf, ridge]`, from under the rim to the crown, where they close: `nf` under 2 draws the front to a
   * point (the prow and the brow), `ridge` raises a keel down the middle of the front.
   */
  readonly skull: readonly SectionRow[];
  /** Levels: the crown's top, the middle of the sight and its height, the visor's lower edge at the chin, and the rim's top. */
  readonly crown: number;
  readonly sight: number;
  readonly gap: number;
  readonly chin: number;
  readonly foot: number;
  /** How far the visor's lower edge rises from the chin to each rear edge, and its exponent across the visor (0.028 and 2 if not given). */
  readonly chinRise?: readonly [number, number];
  /** The pivot at each temple: level and the angle from the front. */
  readonly pivot: readonly [number, number];
  /**
   * The roped comb: its height over the skull as `[share along the crest, height]`, brow (0) to nape (1), and its width. A comb whose first
   * share is over 0 starts there and one whose last is under 1 ends there, each end of its rope rounded off.
   */
  readonly comb: readonly (readonly [number, number])[];
  readonly combWidth: number;
  /** The radius of the rope along the comb's edge (3.2 mm unless told). */
  readonly combRope?: number;
  /** Breaths: 'holes' (a column of round holes on the right cheek), 'slits' (upright slots there), 'slant' (slanting slots either side, German fashion) or 'bellows' (slots across). */
  readonly breaths: 'slits' | 'holes' | 'slant' | 'bellows' | 'none';
  /** Etched bands beside the comb, down the skull, round the brow and on the visor and bevor. */
  readonly banded: boolean;
  /** A reinforcing plate bolted over the left of the visor, for the tilt. */
  readonly buffe?: boolean;
  /** Flutes over the skull from brow to nape and ridges across the visor, Maximilian fashion. */
  readonly fluted?: boolean;
  /** The visor's upper plate, over the skull from the sight to a point at the comb (./visor.ts); without it the skull comes down to the sight. */
  readonly upper?: UpperVisor;
  /** No bands down the visor's cheeks, only along its edges and keel. */
  readonly plainCheeks?: boolean;
  /** A plain skull, without its bands beside the comb and down the sides, and the ornaments of ./helmdeco.ts. */
  readonly deco?: HelmDeco;
  /** How far the rim rises from the ears to the nape, the skull's lower edge behind with it. */
  readonly nape?: number;
}

/**
 * The Italian close helmet of the Field and Tilt armour, measured on the front photograph DP-13125-002 (its widths row by row, less the plates'
 * stand-off): 0.226 m across at the temples, narrowing to 0.17 at the rim, the comb's top 1.76 m over the sole.
 */
export const ITALIAN_HELM: Helm = {
  skull: [
    [1.43, 0.075, 0.085, 0.086, 1.9, 0],
    [1.455, 0.075, 0.089, 0.087, 1.8, 0.001],
    [1.48, 0.077, 0.097, 0.091, 1.68, 0.003],
    // The visor's prow: its halves straight to a keel, which stands furthest forward at the sight.
    [1.51, 0.083, 0.108, 0.099, 1.34, 0.004],
    [1.54, 0.092, 0.12, 0.109, 1.22, 0.006],
    [1.57, 0.102, 0.13, 0.119, 1.14, 0.007],
    [1.597, 0.109, 0.137, 0.126, 1.12, 0.007],
    // Over the sight the brow, drawn to a point, and the skull rounding back over the visor to a low crown: a full dome, widest over the
    // temples, as the front photograph's outline is (its half-widths within 5 mm of these, less the plates' stand-off).
    [1.625, 0.114, 0.128, 0.133, 1.5, 0.003],
    [1.655, 0.115, 0.12, 0.134, 1.8, 0.001],
    [1.68, 0.105, 0.105, 0.126, 1.95, 0],
    [1.703, 0.088, 0.085, 0.109, 2, 0],
    [1.72, 0.066, 0.061, 0.085, 2, 0],
    [1.732, 0.038, 0.034, 0.049, 2, 0],
    [1.738, 0.005, 0.004, 0.005, 2, 0],
  ],
  crown: 1.738,
  sight: 1.597,
  gap: 0.007,
  chin: 1.468,
  foot: 1.48,
  pivot: [1.604, 1.36],
  // A thin fin, roped along its edge: rising steeply off the brow to 3 cm, keeping it over the crown (its top 1.765 m over the sole in the front
  // photograph), then running lower to the nape, as the three-quarter photograph shows it.
  comb: [
    [0, 0.003],
    [0.05, 0.015],
    [0.12, 0.027],
    [0.22, 0.031],
    [0.38, 0.032],
    [0.5, 0.03],
    [0.62, 0.025],
    [0.8, 0.015],
    [0.93, 0.007],
    [1, 0.003],
  ],
  combWidth: 0.006,
  breaths: 'holes',
  banded: true,
};

/** The shell as a loft: every plate of the helmet lies on it. */
function shellLoft(h: Helm): ReturnType<typeof upright> {
  return upright(h.skull.map((r) => [r[0] ?? 0, r[1] ?? 0.1, r[2] ?? 0.1, r[3] ?? 0.1, CZ, 0, r[4] ?? 2, 2, r[5] ?? 0]));
}

/** A dark round hole lying on the shell at (y, a): a breath. */
function hole(sc: Sculpt, shell: ReturnType<typeof upright>, y: number, a: number, r: number, off: number): void {
  if (sc.level === 'far') return;
  const ring = shell.ring(y);
  const c = ringPoint(ring, a, off);
  const n = ringNormal(ring, a);
  const u = new Vector3().crossVectors(n, new Vector3(0, 1, 0)).normalize();
  const v = new Vector3().crossVectors(u, n);
  sc.as('void', () => {
    sc.polygon(FULL(8).map((t) => c.clone().addScaledVector(u, r * Math.cos(t)).addScaledVector(v, r * Math.sin(t))));
  });
}

/** A dark slot lying on the shell from (y0, a0) to (y1, a1), `width` wide. */
function slot(sc: Sculpt, shell: ReturnType<typeof upright>, y0: number, a0: number, y1: number, a1: number, width: number, off: number): void {
  if (sc.level === 'far') return;
  const p0 = ringPoint(shell.ring(y0), a0, off);
  const p1 = ringPoint(shell.ring(y1), a1, off);
  const n = ringNormal(shell.ring((y0 + y1) / 2), (a0 + a1) / 2);
  const run = new Vector3().subVectors(p1, p0);
  const across = new Vector3().crossVectors(n, run).normalize().multiplyScalar(width / 2);
  sc.as('void', () => {
    sc.polygon([p0.clone().sub(across), p1.clone().sub(across), p1.clone().add(across), p0.clone().add(across)]);
  });
}

/** Adds the helmet to `sc`: 'helmet' (skull and comb), 'bevor', 'visor' and the roped rim. */
export function closeHelmet(sc: Sculpt, h: Helm): void {
  const shell = shellLoft(h);
  const [pivotY, pivotA] = h.pivot;
  const band = h.banded ? ETCHED : undefined;
  const top = h.sight - h.gap / 2;
  // The visor reaches round to the pivots along the sight and to its rear edge below, which slants forward to the chin.
  const reach = (y: number): number => lerp(0.72, pivotA + 0.04, smooth((y - h.chin) / (top - h.chin)) ** 0.6);
  sc.part('helmet', () => {
    const { crest, normals } = skullBowl(sc, h);
    comb(sc, h, crest, normals);
    if (h.deco !== undefined) skullDeco(sc, bowlAt(h), h.deco);
    // The pivots: a rosette at each temple.
    if (sc.level !== 'far') {
      for (const side of [1, -1]) {
        const ring = shell.ring(pivotY);
        sc.stud(ringPoint(ring, side * pivotA, 0.006), ringNormal(ring, side * pivotA), 0.0085, 0.0035, 10);
      }
    }
  });
  sc.part('bevor', () => {
    // The chin piece round the jaw, under the visor and over the skull's lower front: from the rim up to the sight in front and, behind the
    // visor's rear edge, up to the skull's falling front edge, which it laps. Each side is its own plate, meeting under the prow.
    const upper = (a: number): number => Math.min(top - 0.008, browEdge(h, a) + 0.012);
    for (const side of [1, -1]) {
      plate(sc, {
        loft: shell,
        ts: [0, 0.1, 0.35, 0.65, 0.88, 1],
        as: [0, 0.3, 0.6, 0.85, 1.05, 1.25, 1.42, 1.56, 1.7].map((a) => side * a),
        warp: (v, a) => [h.foot - 0.006 + (upper(Math.abs(a)) - h.foot + 0.006) * v, a],
        off: 0.002,
        role: (v, a) => (Math.abs(a) > 1.25 && (v > 0.88 || v < 0.1) ? band : undefined),
        edge: 0.006,
        edges: 'er',
        roll: 0.0014,
        farRows: 3,
        farColumns: 5,
      });
    }
  });
  sc.part('visor', () => {
    // The dark behind the sight, set back under the brow.
    sc.as('void', () => {
      const ts = [top - 0.012, h.sight + h.gap / 2 + 0.012];
      if (h.upper === undefined) plate(sc, { loft: shell, ts, as: span(-pivotA, pivotA, 12), off: -0.018, smooth: false });
      else {
        // Behind a sight cut between two plates the prow is so sharp that the dark, set back along the surface's normal, would cross the keel
        // and stand out through the visor's face: it is set back toward the head's axis instead.
        const back = (p: Vector3): void => {
          const r = Math.hypot(p.x, p.z - CZ);
          const k = Math.max(0, r - 0.018) / Math.max(r, 1e-9);
          p.set(p.x * k, p.y, CZ + (p.z - CZ) * k);
        };
        plate(sc, { loft: shell, ts, as: span(-pivotA, pivotA, 12), move: back, smooth: false });
      }
    });
    // The visor: one plate across the prow from one rear edge to the other, its lower edge rising from the chin to the rear, its upper edge
    // level along the sight and turned out there into a lip.
    // Without a rise of its own, the old expression exactly, so that every other helmet keeps its bytes.
    const rise = h.chinRise;
    const low = (u: number): number => (rise === undefined ? h.chin + 0.028 * u * u : h.chin + rise[0] * u ** rise[1]);
    plate(sc, {
      loft: shell,
      ts: [0, 0.08, 0.2, 0.34, 0.48, 0.62, 0.76, 0.86, 0.92, 0.965, 1],
      as: [-1, -0.92, -0.78, -0.64, -0.56, -0.42, -0.3, -0.18, -0.09, 0, 0.09, 0.18, 0.3, 0.42, 0.56, 0.64, 0.78, 0.92, 1],
      warp: (v, u) => {
        const y = low(Math.abs(u)) + (top - low(Math.abs(u))) * v;
        return [y, u * reach(y)];
      },
      off: (v) => 0.0042 + 0.0022 * smooth((v - 0.93) / 0.07),
      // Bands down the keel and each cheek, and round the visor's edges: along the sight, up each rear edge and along the lower edge.
      role: (v, u) => {
        const m = Math.abs(u);
        if (v > 0.965 || m > 0.92 || v < 0.08) return undefined;
        return m < 0.09 || (h.plainCheeks !== true && m > 0.42 && m < 0.56) || v > 0.86 || m > 0.78 || v < 0.2 ? band : undefined;
      },
      ...(h.fluted === true ? { flutes: (v: number) => 50 + v * 5.5 } : {}),
      edge: 0.006,
      edges: 'se',
      roll: 0.0014,
      farRows: 4,
      farColumns: 7,
    });
    const at = (v: number, u: number): [number, number] => {
      const y = low(Math.abs(u)) + (top - low(Math.abs(u))) * v;
      return [y, u * reach(y)];
    };
    const proud = 0.0049;
    if (h.breaths === 'holes') {
      // A column of round holes down the right cheek, in the plain beside the side band.
      for (let k = 0; k < 7; k++) {
        const [y, a] = at(0.8 - k * 0.095, -0.33);
        hole(sc, shell, y, a, 0.0023, proud);
      }
    }
    if (h.breaths === 'slits') {
      for (let k = 0; k < 5; k++) {
        const [y0, a0] = at(0.25, -0.3 - k * 0.06);
        const [y1, a1] = at(0.75, -0.3 - k * 0.06);
        slot(sc, shell, y0, a0, y1, a1, 0.003, proud);
      }
    }
    if (h.breaths === 'slant') {
      // Each side: a row of four short slots slanting back and up across the middle of the visor, and three short level slots under them
      // (DT271706: each about 2 cm long).
      for (const side of [1, -1]) {
        for (let k = 0; k < 4; k++) {
          const [y0, a0] = at(0.5, side * (0.15 + k * 0.09));
          const [y1, a1] = at(0.6, side * (0.24 + k * 0.09));
          slot(sc, shell, y0, a0, y1, a1, 0.0026, proud);
        }
        for (let k = 0; k < 3; k++) {
          const [y0, a0] = at(0.38, side * (0.2 + k * 0.1));
          const [y1, a1] = at(0.38, side * (0.26 + k * 0.1));
          slot(sc, shell, y0, a0, y1, a1, 0.0024, proud);
        }
      }
    }
    if (h.breaths === 'bellows') {
      for (let k = 0; k < 4; k++) {
        const [y0, a0] = at(0.3 + k * 0.12, -0.6);
        const [y1, a1] = at(0.3 + k * 0.12, 0.6);
        slot(sc, shell, y0, a0, y1, a1, 0.0035, proud);
      }
    }
    if (h.deco !== undefined) visorDeco(sc, (y, a) => ringPoint(shell.ring(y), a, 0.0042), h.deco, at, (y, a, r) => {
      hole(sc, shell, y, a, r, proud);
    });
    if (h.buffe === true) {
      // The tilt's reinforce: a plate over the left cheek of the visor, to just under its lip.
      plate(sc, { loft: shell, ts: span(h.foot - 0.008, top - 0.01, 5), as: span(0.03, pivotA - 0.35, 8), off: 0.012, edge: 0.008, roll: 0.003 });
    }
    if (h.upper !== undefined) upperVisor(sc, shell, h.sight + h.gap / 2, pivotA, h.upper, band);
  });
  sc.part('helmet rim', () => {
    // The roped rim the helmet turns on.
    plate(sc, {
      loft: shell,
      ts: [h.chin - 0.013, h.chin - 0.006, h.chin - 0.003, h.chin + 0.001, h.chin + 0.008],
      as: FULL(sc.level === 'far' ? 8 : 28),
      wrap: true,
      off: (t) => 0.004 + 0.008 * Math.max(0, 1 - Math.abs(t - h.chin + 0.003) / 0.0055) ** 0.6,
      flutes: (t, a) => 5 + (a / (2 * Math.PI)) * 150 + (t - h.chin) / 0.004,
      ...(h.nape === undefined ? {} : { warp: (t: number, a: number): readonly [number, number] => [t + rimLift(h, a), a] }),
      farRows: 3,
      farColumns: 8,
    });
  });
}
