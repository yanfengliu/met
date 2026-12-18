/**
 * Close helmets, in the figure's frame, as the Field and Tilt armour's is in its photographs (DP-13125-001, -002, -008 and -009; interior-images.md #90, #91, #93 and #94): one egg-shaped
 * shell from the rim to the crown, on which every plate lies, so that the skull above the sight and the visor below it meet flush across a level
 * slit. The skull's brow is drawn to a point over the sight; a low roped comb runs over it from brow to nape with an etched band either side, a
 * wide band runs down each side and one round the brow. Under the sight the visor: a prow with a keel down its middle and a lip turned out along
 * the sight, pivoted at each temple, with a column of breaths on its right cheek. Behind and under it the bevor round the jaw, and below all the
 * roped rim the helmet turns on. A `Helm` gives the shell's sections and the levels.
 */
import { Vector3 } from './vec.js';

import { curve, curves, lerp, smooth, span } from './curve.js';
import { plate, ringNormal, ringPoint, upright } from './loft.js';
import type { SectionRow } from './loft.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';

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
  /** The pivot at each temple: level and the angle from the front. */
  readonly pivot: readonly [number, number];
  /** The roped comb: its height over the skull as `[share along the crest, height]`, brow (0) to nape (1), and its width. */
  readonly comb: readonly (readonly [number, number])[];
  readonly combWidth: number;
  /** Breaths: 'holes' (a column of round holes on the right cheek), 'slits' (upright slots there), 'slant' (slanting slots either side, German fashion) or 'bellows' (slots across). */
  readonly breaths: 'slits' | 'holes' | 'slant' | 'bellows' | 'none';
  /** Etched bands beside the comb, down the skull, round the brow and on the visor and bevor. */
  readonly banded: boolean;
  /** A reinforcing plate bolted over the left of the visor, for the tilt. */
  readonly buffe?: boolean;
  /** Flutes over the skull from brow to nape and ridges across the visor, Maximilian fashion. */
  readonly fluted?: boolean;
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

const FULL = (n: number): number[] => span(0, 2 * Math.PI, n).slice(0, -1);

/** The skull's front edge at the azimuth `az` from the front: level over the sight to just behind the pivot, then falling to the rim at the ear. */
function browEdge(h: Helm, az: number): number {
  const fall = h.pivot[1] + 0.02;
  return lerp(h.sight + h.gap / 2, h.chin + 0.004, smooth((az - fall) / (Math.PI / 2 - fall)));
}
const X = new Vector3(1, 0, 0);
/** The shell's centre lies this far forward of the figure's axis. */
const CZ = 0.004;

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

/** One line of the skull from brow to nape, `side` radians round from the crest (positive to the figure's left). */
interface Line {
  readonly side: number;
}

/**
 * The skull as one closed bowl. Lines run from the brow over the crown to the rim behind and are crossed from ear to ear, so that a band lies
 * between two lines. In front the bowl ends level over the sight, as far round as the temples, and falls to the rim before each ear. Returns the
 * crest's points, brow to nape, for the comb.
 */
function skullBowl(sc: Sculpt, h: Helm): { crest: Vector3[]; normals: Vector3[] } {
  const table = curves(h.skull.map((r) => [r[0] ?? 0, r[1] ?? 0.1, r[2] ?? 0.1, r[3] ?? 0.1, r[4] ?? 2, r[5] ?? 0]));
  const y0 = h.chin + 0.004;
  // The bowl's radius at height y toward the level direction (sx, sz): a pointed front, an ellipse behind, the keel in the middle in front.
  const radius = (y: number, sx: number, sz: number): number => {
    if (y >= h.crown) return 0;
    const [w = 0.1, front = 0.1, back = 0.1, n = 2] = table(y);
    if (sz < 0) return 1 / Math.sqrt((sx / w) ** 2 + (sz / back) ** 2);
    return 1 / (Math.abs(sx / w) ** n + (sz / front) ** n) ** (1 / n);
  };
  const centre = new Vector3(0, y0, CZ);
  const surface = (d: Vector3): Vector3 => {
    const flat = Math.hypot(d.x, d.z);
    const sx = flat > 1e-9 ? d.x / flat : 0;
    const sz = flat > 1e-9 ? d.z / flat : 1;
    let lo = 0;
    let hi = 0.4;
    for (let k = 0; k < 26; k++) {
      const mid = (lo + hi) / 2;
      if (mid * flat < radius(y0 + mid * d.y, sx, sz)) lo = mid;
      else hi = mid;
    }
    return centre.clone().addScaledVector(d, (lo + hi) / 2);
  };
  const toward = (theta: number, phi: number): Vector3 => new Vector3(Math.cos(theta), Math.sin(theta) * Math.sin(phi), Math.sin(theta) * Math.cos(phi));
  // Where a line starts: on the bowl's front edge, level over the sight to the temples and falling to the rim before the ear.
  const edgeY = (azimuth: number): number => browEdge(h, azimuth);
  const start = (theta: number): number => {
    let lo = 0;
    let hi = Math.PI / 2;
    for (let k = 0; k < 22; k++) {
      const mid = (lo + hi) / 2;
      const p = surface(toward(theta, mid));
      if (p.y < edgeY(Math.atan2(Math.abs(p.x), p.z - CZ))) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  // Half the lines, from the crest out: the comb's foot, a fillet, the band beside the comb, the plain, the wide band down the side, and on round.
  const half: readonly Line[] = sc.level === 'far'
    ? [{ side: 0 }, { side: 0.3 }, { side: 0.7 }, { side: 1.1 }, { side: Math.PI / 2 }]
    : [{ side: 0 }, { side: 0.036 }, { side: 0.06 }, { side: 0.165 }, { side: 0.27 }, { side: 0.44 }, { side: 0.6 }, { side: 0.71 }, { side: 0.82 }, { side: 1.0 }, { side: 1.2 }, { side: 1.4 }, { side: Math.PI / 2 }];
  // Across the skull from the right ear to the left.
  const lines = [...[...half].reverse().map((line) => ({ line, mirror: -1 })), ...half.slice(1).map((line) => ({ line, mirror: 1 }))];
  const us = sc.level === 'far' ? span(0, 1, 5) : [0, 0.014, 0.027, 0.04, 0.047, 0.075, 0.12, 0.17, 0.23, 0.29, 0.35, 0.41, 0.47, 0.53, 0.59, 0.65, 0.71, 0.77, 0.83, 0.88, 0.93, 0.97, 1];
  const starts = new Map<number, number>();
  const startOf = (theta: number): number => {
    let from = starts.get(theta);
    if (from === undefined) {
      from = start(theta);
      starts.set(theta, from);
    }
    return from;
  };
  const point = (line: Line, mirror: number, u: number): Vector3 => {
    const theta = Math.PI / 2 - mirror * line.side;
    const from = startOf(theta);
    return surface(toward(theta, from + (Math.PI - from) * u));
  };
  // Near, each row's lines stand at set distances from the crest, so that the bands beside the comb and down the sides keep their width from
  // brow to nape, as etched bands do; past the second band the rest of the way to the ear is shared out. The row is followed by a fine run
  // of sides and measured along it.
  const OUT = [0, 0.004, 0.007, 0.022, 0.037, 0.05, 0.063, 0.078, 0.093];
  const REST = [0.3, 0.55, 0.8, 1];
  const SAMPLES = 72;
  const rowOf = (u: number, mirror: number): Vector3[] => {
    if (sc.level === 'far') return half.map((line) => point(line, mirror, u));
    const run: Vector3[] = [];
    const length: number[] = [0];
    for (let k = 0; k <= SAMPLES; k++) {
      const p = point({ side: (k / SAMPLES) * (Math.PI / 2) }, mirror, u);
      const last = run[k - 1];
      if (last !== undefined) length.push((length[k - 1] ?? 0) + last.distanceTo(p));
      run.push(p);
    }
    const total = length[SAMPLES] ?? 0;
    const far = OUT[OUT.length - 1] ?? 0;
    const at = (d: number): Vector3 => {
      let k = 1;
      while (k < SAMPLES && (length[k] ?? 0) < d) k++;
      const a = length[k - 1] ?? 0;
      const b = length[k] ?? a;
      const f = b > a ? Math.min(1, Math.max(0, (d - a) / (b - a))) : 0;
      return (run[k - 1] ?? new Vector3()).clone().lerp(run[k] ?? new Vector3(), f);
    };
    return [...OUT.map((d) => at(Math.min(d, total * 0.6))), ...REST.map((f) => (f === 1 ? (run[SAMPLES] ?? new Vector3()).clone() : at(far + (total - far) * f)))];
  };
  const rows = us.map((u) => {
    const right = rowOf(u, -1);
    const left = rowOf(u, 1);
    return [...[...right].reverse(), ...left.slice(1)];
  });
  // The brow's own thickness: an edge turned under, toward the head.
  const first = rows[0] ?? [];
  const under = first.map((p) => new Vector3(p.x * 0.965, p.y - 0.0012, CZ + (p.z - CZ) * 0.965));
  const CREST = half.length - 1;
  const bowl = sc.vertexCount;
  sc.patch([under, ...rows], {
    ...(h.fluted === true
      ? {
          flute: (i: number) => {
            const at = lines[i];
            return 50 + (at === undefined ? 0 : at.mirror * at.line.side * 9);
          },
        }
      : {}),
    role: (i, j) => {
      if (!h.banded || j === 0 || sc.level === 'far') return undefined;
      // The cell's place out from the crest, counted in lines: 0 the comb's foot, 1 the fillet, 2 and 3 the band beside the comb, 4 and 5
      // the plain, 6 and 7 the band down the side, then on to the ear.
      const out = Math.min(Math.abs(i - CREST), Math.abs(i + 1 - CREST));
      // The brow's band, from the comb's foot round to the temples; the bands beside the comb and down the sides start a fillet above it.
      if (j <= 3) return out >= 1 && out < 11 ? ETCHED : undefined;
      if (j === 4) return undefined;
      return out === 2 || out === 3 || out === 6 || out === 7 ? ETCHED : undefined;
    },
  });
  if (sc.level !== 'far') sc.smoothFrom(bowl);
  // The crest, for the comb: its points and the skull's outward direction there.
  const crest = us.map((u) => point({ side: 0 }, 1, u));
  const normals = us.map((u) => {
    const along = point({ side: 0 }, 1, Math.min(1, u + 0.01)).sub(point({ side: 0 }, 1, Math.max(0, u - 0.01))).normalize();
    return new Vector3().crossVectors(X, along).normalize();
  });
  return { crest, normals };
}

/**
 * The comb: a twisted rope lying along the crest, `combWidth` across and as high as `comb` says over the skull, its foot sunk a little into it.
 * The twist is drawn by the material from the flute coordinate, a groove every 4.5 mm running round the rope aslant.
 */
function comb(sc: Sculpt, h: Helm, crest: readonly Vector3[], normals: readonly Vector3[]): void {
  const height = curve(h.comb);
  const half = h.combWidth / 2;
  const sides = sc.level === 'far' ? 4 : 10;
  const n = crest.length;
  // Finer along the crest than the skull's rows: each span split in three.
  const places: { p: Vector3; up: Vector3; u: number }[] = [];
  for (let k = 0; k < n - 1; k++) {
    const p = crest[k] ?? new Vector3();
    const q = crest[k + 1] ?? p;
    const a = normals[k] ?? new Vector3(0, 1, 0);
    const b = normals[k + 1] ?? a;
    const parts = sc.level === 'far' ? 1 : 3;
    for (let s = 0; s < parts; s++) places.push({ p: p.clone().lerp(q, s / parts), up: a.clone().lerp(b, s / parts).normalize(), u: (k + s / parts) / (n - 1) });
  }
  places.push({ p: crest[n - 1] ?? new Vector3(), up: normals[n - 1] ?? new Vector3(0, 1, 0), u: 1 });
  let run = 0;
  const runs: number[] = [];
  places.forEach((at, k) => {
    if (k > 0) run += at.p.distanceTo(places[k - 1]?.p ?? at.p);
    runs.push(run);
  });
  // The fin: a blade of the skull's steel, as thick as the comb at its foot, standing up to the rope; a millimetre sunk into the skull.
  const ROPE = 0.0032;
  const blade = (u: number): number => Math.max(0, height(u) - 2 * ROPE);
  const fin = places.map(({ p, up, u }) => {
    const middle = p.clone().addScaledVector(up, blade(u) / 2 - 0.001);
    return FULL(sides).map((t) => middle.clone().addScaledVector(X, half * Math.cos(t)).addScaledVector(up, (blade(u) / 2 + 0.001) * Math.sin(t)));
  });
  // Rows run brow to nape, columns round from the left side over the top: the front is outward.
  sc.patch(fin, { wrap: true, flip: true });
  // The rope along the fin's edge, twisted.
  const rope = places.map(({ p, up, u }) => {
    const middle = p.clone().addScaledVector(up, blade(u) + ROPE - 0.001);
    return FULL(sides).map((t) => middle.clone().addScaledVector(X, ROPE * Math.cos(t)).addScaledVector(up, ROPE * Math.sin(t)));
  });
  sc.patch(rope, { wrap: true, flip: true, flute: (i, j) => 1 + (runs[j] ?? 0) / 0.0045 + i / sides });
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
      plate(sc, { loft: shell, ts: [top - 0.012, h.sight + h.gap / 2 + 0.012], as: span(-pivotA, pivotA, 12), off: -0.018, smooth: false });
    });
    // The visor: one plate across the prow from one rear edge to the other, its lower edge rising from the chin to the rear, its upper edge
    // level along the sight and turned out there into a lip.
    const low = (u: number): number => h.chin + 0.028 * u * u;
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
        return m < 0.09 || (m > 0.42 && m < 0.56) || v > 0.86 || m > 0.78 || v < 0.2 ? band : undefined;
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
    if (h.buffe === true) {
      // The tilt's reinforce: a plate over the left cheek of the visor, to just under its lip.
      plate(sc, { loft: shell, ts: span(h.foot - 0.008, top - 0.01, 5), as: span(0.03, pivotA - 0.35, 8), off: 0.012, edge: 0.008, roll: 0.003 });
    }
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
      farRows: 3,
      farColumns: 8,
    });
  });
}
