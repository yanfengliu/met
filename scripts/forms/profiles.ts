/**
 * Works with openings between their limbs or through the middle. Turning their outline as one piece closes the gap between the two arms of a deity,
 * the space inside a hunting horn or the notch between two tassets. Keep these volumes apart. Their colours still come from the detailed work (tones.ts).
 */
import type { Size } from '../../src/model/galleries/forms/work.js';
import type { Far } from './far.js';
import { outlineOf } from './outline.js';

type Point = readonly [x: number, y: number, z: number];
type Ring = readonly [x: number, y: number, z: number, radius: number, depth?: number];
type Draw = (model: Profile) => void;
const TAU = Math.PI * 2;

class Profile {
  private readonly faces: (readonly Point[])[] = [];

  /** A run of rings, their axes following the sweep in the front view. */
  tube(path: readonly Ring[], n = 4): void {
    const rings = path.map(([x, y, z, r, d], i): Point[] => {
      const [u, v] = path[Math.max(0, i - 1)] ?? [x, y], [s, t] = path[Math.min(path.length - 1, i + 1)] ?? [x, y];
      // Bisect the two unit directions. A chord from one neighbour to the next can point backwards through the shorter segment.
      const before = Math.hypot(x - u, y - v) || 1, after = Math.hypot(s - x, t - y) || 1;
      const dx = (x - u) / before + (s - x) / after, dy = (y - v) / before + (t - y) / after;
      const l = Math.hypot(dx, dy) || 1;
      return Array.from({ length: n }, (_, j): Point => {
        const a = (j * TAU) / n, w = r * Math.sin(a) / l;
        return [x + dy * w, y - dx * w, z + (d ?? r) * Math.cos(a)];
      });
    });
    for (let i = 0; i + 1 < rings.length; i += 1) {
      const low = rings[i], high = rings[i + 1];
      if (!low || !high) continue;
      for (let j = 0; j < n; j += 1) {
        const k = (j + 1) % n, a = low[j], b = low[k], c = high[k], d = high[j];
        if (a && b && c && d) this.faces.push([a, b, c, d]);
      }
    }
    const bottom = rings[0], top = rings.at(-1);
    // Duplicate the two ends so that the soft shading around a shaft stops at its caps.
    if (bottom && top) this.faces.push(bottom.map(([x, y, z]): Point => [x, y, z]).reverse(), top.map(([x, y, z]): Point => [x, y, z]));
  }

  /** A straight shaft, given as height, breadth each way, depth each way. */
  shaft(...rows: readonly (readonly [number, number, number])[]): void {
    this.tube(rows.map(([y, w, d]) => [0, y, 0, w, d]));
  }

  /** The flat steps beneath a bronze must keep their corners, especially in side light. */
  step(w: number, d: number, y: number, top: number): void {
    const corners: Point[] = [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], [-w, top, d], [w, top, d], [w, top, -d], [-w, top, -d]];
    for (const side of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0], [4, 5, 6, 7]]) {
      this.faces.push(side.map((i): Point => {
        const p = corners[i];
        if (!p) throw new Error('A step has lost a corner.');
        return [p[0], p[1], p[2]];
      }));
    }
  }

  shape(): Far {
    const points = this.faces.flat(), lo = [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i] ?? 0)));
    const scale = lo.map((v, i) => 1 / Math.max(1e-8, Math.max(...points.map((p) => p[i] ?? 0)) - v));
    const position: number[] = [], normal: number[] = [], index: number[] = [];
    const at: Point[] = [], normals = new Map<Point, Point>();
    for (const face of this.faces) {
      const start = position.length / 3;
      const corners = face.map((p) => p.map((v, i) => (v - (lo[i] ?? 0)) * (scale[i] ?? 1) - (i === 1 ? 0 : 0.5)));
      const [a, b, c] = corners;
      if (!a || !b || !c) continue;
      const [u = 0, v = 0, w = 0] = b.map((q, i) => q - (a[i] ?? 0)), [s = 0, t = 0, r = 0] = c.map((q, i) => q - (a[i] ?? 0));
      const x = v * r - w * t, y = w * s - u * r, z = u * t - v * s, length = Math.hypot(x, y, z);
      if (length < 1e-8) throw new Error('A distant profile has a collapsed face.');
      for (const point of corners) position.push(...point);
      for (const point of face) {
        const [a, b, c] = normals.get(point) ?? [0, 0, 0];
        normals.set(point, [a + x / length, b + y / length, c + z / length]);
        at.push(point);
      }
      for (let i = 1; i + 1 < corners.length; i += 1) index.push(start, start + i, start + i + 1);
    }
    for (const point of at) {
      const [x, y, z] = normals.get(point) ?? [0, 0, 1], l = Math.hypot(x, y, z);
      if (l < 1e-8) throw new Error('A distant profile has no surface normal.');
      normal.push(x / l, y / l, z / l);
    }
    const outline = outlineOf({ position: Float32Array.from(position), index: Uint32Array.from(index) }, { w: 1, h: 1, d: 1 });
    return { shape: { position, normal, index }, outline, from: 0, family: 'profile', triangles: index.length / 3 };
  }
}

function standing(m: Profile, high: boolean, four: boolean): void {
  const foot = high ? 0.29 : 0.055, at = (y: number): number => foot + (1 - foot) * y;
  if (high) {
    m.step(0.242, 0.15, 0, 0.048);
    m.step(0.205, 0.13, 0.048, 0.173);
    m.shaft([0.173, 0.156, 0.11], [0.222, 0.152, 0.107], [foot, 0.11, 0.091]);
  } else m.shaft([0, 0.148, 0.12], [foot, 0.125, 0.1]);
  for (const side of [-1, 1]) {
    m.tube([[side * 0.067, foot, 0.015, 0.032], [side * 0.044, at(0.49), 0, 0.058]], 3);
    // Bring the raised hand across the chest so the forearm clears its sleeve at the elbow.
    m.tube([[side * 0.099, at(0.775), 0.02, 0.04], [side * 0.164, at(0.56), 0.024, 0.027], [side > 0 ? 0.095 : -0.034, at(side > 0 ? 0.47 : 0.675), 0.045, 0.021]], 3);
    if (four) m.tube([[side * 0.099, at(0.76), 0, 0.032], [side * 0.21, at(0.756), -0.012, 0.024], [side * 0.252, at(0.868), 0.04, 0.029]], 3);
  }
  m.shaft([at(0.41), 0.091, 0.085], [at(0.64), 0.08, 0.065], [at(0.78), 0.14, 0.084], [at(0.818), 0.043, 0.042], [at(0.91), 0.068, 0.076], [1, four ? 0.012 : 0.038, 0.039]);
}

const robed: Draw = (m) => {
  m.shaft([0, 0.21, 0.172], [0.132, 0.175, 0.16], [0.154, 0.105, 0.09], [0.244, 0.16, 0.112], [0.612, 0.18, 0.112], [0.799, 0.134, 0.089], [0.838, 0.04, 0.041], [0.921, 0.066, 0.07], [1, 0.032, 0.034]);
};

const seated: Draw = (m) => {
  m.shaft([0, 0.414, 0.316], [0.2, 0.425, 0.313], [0.285, 0.504, 0.32], [0.344, 0.269, 0.25], [0.546, 0.185, 0.123], [0.724, 0.208, 0.144], [0.775, 0.075, 0.074], [0.914, 0.106, 0.115], [1, 0.055, 0.054]);
  for (const side of [-1, 1]) m.tube([[side * 0.158, 0.694, 0.01, 0.072], [side * 0.227, 0.487, 0.066, 0.044], [side * 0.09, 0.343, 0.178, 0.056]], 3);
};

/** Trace the same 412 degrees of the loop as the instrument maker (music.ts). The bell flares only after the coil has come up the far side. */
const horn: Draw = (m) => {
  const path = Array.from({ length: 15 }, (_, i): Ring => {
    const a = (200 + (412 * i) / 14) * TAU / 360;
    return [0.37 * Math.cos(a), 0.44 + 0.37 * Math.sin(a), -0.022 + 0.00313 * i, 0.013 + i * 0.00045];
  });
  m.tube([[-0.51, 0.806, -0.029, 0.022], [-0.43, 0.6, -0.025, 0.012], [-0.375, 0.45, -0.022, 0.013], ...path,
    [0.1, 0.075, 0.025, 0.02], [0.24, 0.13, 0.029, 0.021], [0.33, 0.24, 0.029, 0.022], [0.375, 0.4, 0.029, 0.025],
    [0.4, 0.58, 0.029, 0.034], [0.425, 0.81, 0.029, 0.077], [0.444, 0.94, 0.029, 0.235]], 4);
};

const armour: Draw = (m) => {
  for (const s of [-1, 1]) m.tube([[s * 0.12, 0, 0.04, 0.096], [s * 0.111, 0.47, 0, 0.11]]);
  m.shaft([0.404, 0.24, 0.128], [0.52, 0.159, 0.145], [0.78, 0.21, 0.215], [0.942, 0.178, 0.158], [1, 0.135, 0.121]);
};

const joust: Draw = (m) => {
  m.shaft([0.24, 0.168, 0.15], [0.56, 0.24, 0.203], [0.74, 0.209, 0.188], [0.84, 0.122, 0.121], [1, 0.1, 0.09]);
  m.tube([[-0.261, 0.24, 0.084, 0.038], [-0.261, 0.457, 0.127, 0.198, 0.104], [-0.261, 0.673, 0.096, 0.043]], 6);
  m.tube([[0.126, 0.756, 0.01, 0.131], [0.288, 0.448, 0, 0.11], [0.174, 0.227, 0.083, 0.078]]);
  m.tube([[0.069, 0, 0, 0.078], [0, 0.322, 0, 0.105]]);
};

const mask: Draw = (m) => {
  m.shaft([0.0, 0.2, 0.16], [0.06, 0.211, 0.174], [0.075, 0.028, 0.032], [0.18, 0.028, 0.036], [0.405, 0.314, 0.168], [0.646, 0.322, 0.18], [0.85, 0.182, 0.105], [1, 0.031, 0.023]);
  m.tube([[0, 0.42, 0.146, 0.057], [0, 0.657, 0.158, 0.038]], 3);
};

const violin: Draw = (m) => {
  m.shaft([0, 0.077, 0.048], [0.104, 0.18, 0.052], [0.226, 0.152, 0.05], [0.319, 0.088, 0.05], [0.441, 0.145, 0.049], [0.548, 0.12, 0.046], [0.605, 0.035, 0.03], [0.89, 0.023, 0.025], [0.94, 0.062, 0.022], [1, 0.014, 0.018]);
};

/** The Nataraja holds his hands out to the ring of fire and crosses one leg above the dwarf. */
const dancer: Draw = (m) => {
  const hoop = Array.from({ length: 16 }, (_, i): Ring => {
    const a = 0.1 + i * TAU / 15;
    return [0.41 * Math.cos(a), 0.56 + 0.41 * Math.sin(a), -0.046, 0.019];
  });
  m.tube(hoop, 3);
  m.shaft([0, 0.306, 0.2], [0.141, 0.242, 0.17]);
  m.tube([[0.03, 0.136, 0, 0.021], [-0.026, 0.299, 0.014, 0.036], [0.054, 0.507, 0, 0.068]], 3);
  m.tube([[0.024, 0.476, 0, 0.071], [-0.141, 0.428, 0.101, 0.039], [-0.274, 0.275, 0.127, 0.026]], 3);
  m.tube([[0.053, 0.442, 0, 0.074], [0, 0.681, 0, 0.098], [0, 0.705, 0, 0.035], [0, 0.755, 0, 0.055], [0, 0.839, 0, 0.021]]);
  for (const side of [-1, 1]) m.tube([[0, 0.675, 0, 0.039], [0.207 * side, 0.641, 0, 0.02], [0.351 * side, 0.705, -0.01, 0.024]], 3);
};

const trumpet: Draw = (m) => {
  m.shaft([0, 0.051, 0.051], [0.12, 0.022, 0.022], [0.34, 0.014, 0.014], [0.89, 0.009, 0.009], [1, 0.005, 0.005]);
};

const drawings = {
  robed, seated, standing: (m) => { standing(m, false, false); }, saint: (m) => { standing(m, true, false); },
  deity: (m) => { standing(m, true, true); }, horn, armour, joust, mask, violin, dancer, trumpet,
  plinth: (m) => { standing(m, false, true); },
} satisfies Record<string, Draw>;
const names = Object.keys(drawings) as (keyof typeof drawings)[];
export const PROFILES: readonly Far[] = names.map((key) => { const m = new Profile(); drawings[key](m); return m.shape(); });

function profile(words: string, { w, h }: Size): keyof typeof drawings | undefined {
  if (words.includes(' || ')) return undefined;
  if (words.startsWith('gaja ')) return 'dancer';
  if (words.startsWith('wind trumpet straight ')) return 'trumpet';
  if (words.startsWith('wind horn ')) return 'horn';
  if (words.startsWith('strung violin ')) return 'violin';
  if (words.startsWith('warmask ')) return 'mask';
  if (words.startsWith('tourney ')) return 'joust';
  if (/^(halfplate|halfsuit)\b/.test(words)) return 'armour';
  if (/^lotus\b/.test(words) && w < 1.5 * h && !/headless|stele|beast:/.test(words)) return 'seated';
  if (!/^(stand|contra|stride)\b/.test(words) || /\b(headless|stump|beast|elbow|torso|stele|trunk|cross|tree)\b/.test(words) || w > 0.88 * h) return undefined;
  if (/r2:out|l2:out/.test(words)) return words.includes('_steps') ? 'deity' : 'plinth';
  if (/child .+_steps/.test(words)) return 'saint';
  if (/ (wei|habit|wetrobe|gown|chiton|robe|mantle|cloak|toga|suit|shawl) /.test(words)) return 'robed';
  if (/ (nude|trunks|dhoti) /.test(words) && w < 0.53 * h) return 'standing';
  return undefined;
}

export function profileOf(words: string, size: Size): number | null {
  const name = profile(words, size);
  return name === undefined ? null : names.indexOf(name);
}
