/**
 * A close helmet's skull (./helmet.ts): one closed bowl from the brow over the crown to the rim behind, its lines crossed from ear to ear so that a
 * band lies between two of them, ending level over the sight in front; and the roped comb over its crest from brow to nape.
 */
import { Vector3 } from './vec.js';
import { curve, curves, lerp, smooth, span } from './curve.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import type { Helm } from './helmet.js';

export const FULL = (n: number): number[] => span(0, 2 * Math.PI, n).slice(0, -1);

/** The skull's front edge at the azimuth `az` from the front: level over the sight to just behind the pivot, then falling to the rim at the ear. */
export function browEdge(h: Helm, az: number): number {
  const fall = h.pivot[1] + 0.02;
  return lerp(h.sight + h.gap / 2, h.chin + 0.004, smooth((az - fall) / (Math.PI / 2 - fall)));
}
const X = new Vector3(1, 0, 0);
/** The shell's centre lies this far forward of the figure's axis. */
export const CZ = 0.004;

/** How far the rim stands raised at the azimuth `a` from the front: nothing in front of the ears, rising to `nape` behind, in a flat arch. */
export function rimLift(h: Helm, a: number): number {
  return (h.nape ?? 0) * Math.max(0, -Math.cos(a)) ** 0.55;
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
export function skullBowl(sc: Sculpt, h: Helm): { crest: Vector3[]; normals: Vector3[] } {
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
  // Where each line ends behind: at the nape, or, with the rim rising behind, a little over the rim's middle, under its rope.
  const ends = new Map<number, number>();
  const endOf = (theta: number): number => {
    if (h.nape === undefined) return Math.PI;
    let to = ends.get(theta);
    if (to === undefined) {
      let lo = Math.PI / 2;
      let hi = Math.PI;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        const p = surface(toward(theta, mid));
        if (p.y > h.chin + rimLift(h, Math.atan2(Math.abs(p.x), p.z - CZ))) lo = mid;
        else hi = mid;
      }
      to = (lo + hi) / 2;
      ends.set(theta, to);
    }
    return to;
  };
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
    return surface(toward(theta, from + (endOf(theta) - from) * u));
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
      if (j === 4 || h.deco !== undefined) return undefined;
      return out === 2 || out === 3 || out === 6 || out === 7 ? ETCHED : undefined;
    },
  });
  if (sc.level !== 'far') sc.smoothFrom(bowl);
  // The crest, for the comb: its points and the skull's outward direction there.
  // The crest for the comb, brow to nape, wherever the bowl ends behind, so that the comb keeps its place with the rim raised.
  const crestAt = (u: number): Vector3 => {
    const from = startOf(Math.PI / 2);
    return surface(toward(Math.PI / 2, from + (Math.PI - from) * u));
  };
  const crest = us.map((u) => crestAt(u));
  const normals = us.map((u) => {
    const along = crestAt(Math.min(1, u + 0.01)).sub(crestAt(Math.max(0, u - 0.01))).normalize();
    return new Vector3().crossVectors(X, along).normalize();
  });
  return { crest, normals };
}

/** The bowl's surface as skullBowl draws it, at height y and the azimuth u from the front: for laying the ornaments of ./helmdeco.ts on it. */
export function bowlAt(h: Helm): (y: number, u: number) => Vector3 {
  const table = curves(h.skull.map((r) => [r[0] ?? 0, r[1] ?? 0.1, r[2] ?? 0.1, r[3] ?? 0.1, r[4] ?? 2, r[5] ?? 0]));
  return (y, u) => {
    const [w = 0.1, front = 0.1, back = 0.1, n = 2] = table(y);
    const [sx, sz] = [Math.sin(u), Math.cos(u)];
    const r = sz < 0 ? 1 / Math.sqrt((sx / w) ** 2 + (sz / back) ** 2) : 1 / (Math.abs(sx / w) ** n + (sz / front) ** n) ** (1 / n);
    return new Vector3(r * sx, y, CZ + r * sz);
  };
}

/**
 * The comb: a twisted rope lying along the crest, `combWidth` across and as high as `comb` says over the skull, its foot sunk a little into it.
 * The twist is drawn by the material from the flute coordinate, a groove every 4.5 mm running round the rope aslant.
 */
export function comb(sc: Sculpt, h: Helm, crest: readonly Vector3[], normals: readonly Vector3[]): void {
  const height = curve(h.comb);
  const half = h.combWidth / 2;
  const sides = sc.level === 'far' ? 4 : 10;
  const n = crest.length;
  const from = h.comb[0]?.[0] ?? 0;
  const to = h.comb[h.comb.length - 1]?.[0] ?? 1;
  // The crest at share u, between its points.
  const crestAt = (u: number): { p: Vector3; up: Vector3; u: number } => {
    const f = Math.min(n - 1.000001, Math.max(0, u * (n - 1)));
    const k = Math.floor(f);
    const p = crest[k] ?? new Vector3();
    const a = normals[k] ?? new Vector3(0, 1, 0);
    return { p: p.clone().lerp(crest[k + 1] ?? p, f - k), up: a.clone().lerp(normals[k + 1] ?? a, f - k).normalize(), u };
  };
  // Finer along the crest than the skull's rows: each span split in three.
  const places: { p: Vector3; up: Vector3; u: number }[] = [];
  if (from > 0) places.push(crestAt(from));
  for (let k = 0; k < n - 1; k++) {
    const p = crest[k] ?? new Vector3();
    const q = crest[k + 1] ?? p;
    const a = normals[k] ?? new Vector3(0, 1, 0);
    const b = normals[k + 1] ?? a;
    const parts = sc.level === 'far' ? 1 : 3;
    for (let s = 0; s < parts; s++) {
      const u = (k + s / parts) / (n - 1);
      if ((from > 0 && u <= from) || (to < 1 && u >= to)) continue;
      places.push({ p: p.clone().lerp(q, s / parts), up: a.clone().lerp(b, s / parts).normalize(), u });
    }
  }
  places.push(to < 1 ? crestAt(to) : { p: crest[n - 1] ?? new Vector3(), up: normals[n - 1] ?? new Vector3(0, 1, 0), u: 1 });
  let run = 0;
  const runs: number[] = [];
  places.forEach((at, k) => {
    if (k > 0) run += at.p.distanceTo(places[k - 1]?.p ?? at.p);
    runs.push(run);
  });
  // The fin: a blade of the skull's steel, as thick as the comb at its foot, standing up to the rope; a millimetre sunk into the skull.
  const ROPE = h.combRope ?? 0.0032;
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
  // A comb that starts or ends on the skull has its rope's ends rounded off.
  const end = (k: number, sense: number): void => {
    const ring = rope[k];
    const at = places[k];
    const next = places[k + sense];
    if (ring === undefined || at === undefined || next === undefined) return;
    const middle = at.p.clone().addScaledVector(at.up, blade(at.u) + ROPE - 0.001);
    const tip = middle.addScaledVector(new Vector3().subVectors(at.p, next.p).normalize(), ROPE * 0.8);
    sc.cap(tip, ring, sense < 0);
  };
  if (from > 0) end(0, 1);
  if (to < 1) end(places.length - 1, -1);
}
