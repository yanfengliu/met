/** Hats and glasses. Millimetres from between the pupils, like the face (../body/face.ts), laid over the skull they are worn on. */
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { facePoint } from '../body/face.js';
import type { Face } from '../body/face.js';
import { MeshBuilder, SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { MIDDLE, skullOf, along } from '../hair/skull.js';
import { smooth } from './cut.js';
import { ribbon, unit } from './trim.js';

export const HATS = ['cap', 'bucket', 'sun'] as const;
export type HatName = (typeof HATS)[number];

const HEAD = rigid(B.head), COLS = 48, RINGS = 16;
const UP: V3 = [0, 1, 0];
const bell = (t: number): number => Math.exp(-t * t);

interface Hat {
  /** Heights of the edge over the pupils in front and behind. */
  readonly front: number;
  readonly back: number;
  /** Millimetres off the skull from the top (0) to the edge (1), by the turn from the front. */
  readonly lift: (s: number, turn: number) => number;
  /** How flat the top is: 0 follows the skull. */
  readonly flat: number;
  /** The brim's width by turn, how far it drops over that width, and its waves. */
  readonly brim: (turn: number) => number;
  readonly drop: (turn: number) => number;
  /** Rings of the crown, from the edge up, that a ribbon covers: as many as the coarsest mesh skips. */
  readonly band: 0 | 4;
}

const SHAPES: Readonly<Record<HatName, Hat>> = {
  cap: {
    front: 47, back: 6, flat: 0, band: 0, lift: (s, t) => 13 + 13 * Math.cos(t / 2) ** 2 * Math.sin(Math.PI * Math.min(1, s * 1.08)) ** 1.2 - 5 * smooth(0.8, 1, s),
    brim: (t) => 74 * Math.sqrt(Math.max(0, 1 - (t / 1.22) ** 2)), drop: (t) => 7 + 22 * (t / 1.22) ** 2,
  },
  bucket: { front: 38, back: 4, flat: 0.55, band: 0, lift: (s) => 23 - 4 * smooth(0.4, 1, s), brim: () => 54, drop: (t) => 30 + 3 * Math.sin(t * 3 + 1) },
  sun: { front: 40, back: 2, flat: 0.35, band: 4, lift: (s) => 23 - 4 * s + 4 * Math.sin(Math.PI * s), brim: (t) => 92 + 6 * Math.sin(t * 2), drop: (t) => 14 + 9 * Math.sin(t * 2 + 0.6) + 6 * Math.sin(t * 5) },
};

/** A hat over the hair, for a head whose pupils are at `eyes` in metres. */
export function hatPart(name: HatName, face: Face, eyes: V3, scale: number): Mesh[] {
  const o = SHAPES[name], skull = skullOf(face), k = scale / 1000;
  const metres = (p: V3): V3 => [p[0] * k + eyes[0], p[1] * k + eyes[1], p[2] * k + eyes[2]];
  /** The way to the hat's edge, which lies in a plane that tips back. */
  const ways = Array.from({ length: COLS }, (_, j): V3 => {
    const t = (j / COLS) * 2 * Math.PI;
    let lo = 0.6, hi = 2.2;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2, d: V3 = [Math.sin(m) * Math.sin(t), Math.cos(m), Math.sin(m) * Math.cos(t)], p = skull.point(d, 0);
      const edge = (o.front + o.back) / 2 + ((o.front - o.back) / 2) * Math.min(1, Math.max(-1, (p[2] - MIDDLE[2]) / 95));
      if (p[1] > edge) lo = m;
      else hi = m;
    }
    return [Math.sin(lo) * Math.sin(t), Math.cos(lo), Math.sin(lo) * Math.cos(t)];
  });
  const turnOf = (j: number): number => {
    const t = (j / COLS) * 2 * Math.PI;
    return t > Math.PI ? t - 2 * Math.PI : t;
  };
  // Six cloth panels. Pinch the seams and let the cloth gather as it meets the band.
  const panelAt = (s: number, t: number): number => {
    const seam = Math.sin(3 * t) ** 2;
    return smooth(0.08, 0.4, s) * (1 - smooth(0.95, 1, s)) *
      (0.92 * seam - 0.64 * (1 - seam) + bell((s - 0.82) * 8) * (0.85 * Math.sin(13 * t + 2.4 * s) + 0.67 * Math.cos(9 * t - 0.15)));
  };
  const crownAt = (s: number, j: number, off = 0): V3 => {
    const d = along(UP, ways[j % COLS] ?? UP, s), p = skull.point(d, o.lift(s, turnOf(j)) + off + (name === 'cap' ? panelAt(s, turnOf(j)) : 0));
    // A flat top: what rises over a level is pressed down to it.
    const over = p[1] - (113.5 + 24 - 12 * o.flat);
    return o.flat > 0 && over > 0 ? [p[0] * (1 + 0.1 * o.flat * smooth(0, 20, over)), p[1] - over * o.flat * 0.8, p[2]] : p;
  };
  // The rings start a millimetre from the middle: at one point they would have no way to face.
  const ring = (i: number, off = 0): V3[] => Array.from({ length: COLS }, (_, j) => metres(crownAt(Math.max(0.012, i / RINGS), j, off)));
  const crown = Array.from({ length: RINGS + 1 - o.band }, (_, i) => ring(i)), band = o.band === 0 ? [] : Array.from({ length: o.band + 1 }, (_, i) => ring(RINGS - o.band + i, i === 0 ? 0 : 1.6));
  const out3 = (j: number): V3 => {
    const w = ways[j % COLS] ?? UP;
    return unit([w[0], 0, w[2]]);
  };
  /** From the edge outward: `u` across the brim, `under` its lower side. */
  const brimAt = (u: number, j: number, under: number): V3 => {
    const t = turnOf(j), wide = o.brim(t) * u, e = crownAt(1, j), f = name === 'cap' ? ([0.35 * (out3(j)[0]), 0, 1] as V3) : out3(j), d = name === 'cap' ? unit(f) : f;
    return [e[0] + d[0] * wide, e[1] - o.drop(t) * u ** 1.25 - 2.2 * under - (name === 'cap' ? 5 * Math.sin(Math.PI * u) : 0), e[2] + d[2] * wide];
  };
  const isCap = name === 'cap', cols = isCap ? Array.from({ length: 13 }, (_, i) => (i - 6 + COLS) % COLS).map((j, i) => ({ j, i })) : Array.from({ length: COLS }, (_, i) => ({ j: i, i }));
  const brim = [[0, 0], [0.35, 0], [0.7, 0], [0.97, 0], [1, 0.5], [0.97, 1], [0.5, 1], [0, 1.6]].map(([u = 0, under = 0]) => cols.map(({ j, i }) => {
    // A cap's visor ends in two corners on the edge, blunt ones: a single point has no way to face.
    const share = isCap ? Math.sqrt(Math.max(0.004, 1 - ((i - 6) / 6) ** 2)) : 1;
    return metres(brimAt(isCap ? u * Math.min(1, share * 1.15) : u, j, under));
  }));
  // On the closest crown keep a narrow ridge either side of the join. The last row follows the brim exactly.
  const tailoring = (out: MeshBuilder): void => {
    const how = { slot: SLOT.hat, sheet: 0, hold: () => HEAD }, panels: V3[][] = [];
    const at = (i: number, j: number): V3 => crown[i]?.[(j + COLS) % COLS] ?? UP;
    for (let i = 0; i <= RINGS; i++) {
      const row: V3[] = [], s = i / RINGS;
      for (let j = 0; j < COLS; j++) {
        const a = at(i, j), b = at(i, j + 1);
        row.push(a);
        if (j % 8 !== 0 && j % 8 !== 7) continue;
        const t = Math.min(0.38, 1.9 * k / Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
        const w = j % 8 === 0 ? t : 1 - t, d = along(UP, ways[(j % 8 === 0 ? j : j + 1) % COLS] ?? UP, s);
        const ridge = 0.65 * k * smooth(0.03, 0.28, s) * (1 - smooth(0.9, 1, s));
        const coord = (c: 0 | 1 | 2): number => a[c] + (b[c] - a[c]) * w + ridge * d[c];
        row.push([coord(0), coord(1), coord(2)]);
      }
      panels.push(row);
    }
    ribbon(out, panels, true, false, { ...how, shade: (i, j) => (i === RINGS ? 0.83 : j % 10 === 0 ? 0.61 : 1) }, 1);

    // A small eyelet high on each panel, its stitched edge projecting less than a millimetre.
    const direction = (a: V3, b: V3): V3 => unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
    for (let j = 4; j < COLS; j += 8) {
      const i = 6, p = at(i, j), down = direction(at(i + 1, j), at(i - 1, j)), across = direction(at(i, j + 1), at(i, j - 1));
      const up = along(UP, ways[j] ?? UP, i / RINGS);
      const rings = [[0.15, 0.2], [1.3, 0.35], [2, 0.82], [2.9, -0.46]].map(([radius = 0, rise = 0]) =>
        Array.from({ length: 8 }, (_, c): V3 => {
          const t = c * Math.PI / 4;
          const v = (u: 0 | 1 | 2): number => p[u] + k * (up[u] * rise + radius * (Math.cos(t) * down[u] + Math.sin(t) * across[u]));
          return [v(0), v(1), v(2)];
        }));
      ribbon(out, rings, true, false, { ...how, shade: (r) => (r < 2 ? 0.14 : r === 2 ? 1 : 0.7) }, 1);
    }
  };
  return [1, 2, 4].map((every) => {
    const out = new MeshBuilder(), how = { slot: SLOT.hat, sheet: 0, hold: () => HEAD };
    if (isCap && every === 1) tailoring(out);
    else ribbon(out, crown, true, false, { ...how, shade: (i) => (isCap && i === RINGS ? 0.9 : 1) }, every);
    ribbon(out, brim, !isCap, false, { ...how, shade: (i) => (i < 1 ? 0.8 : i > 4 ? 0.62 : 1) }, isCap ? Math.min(2, every) : every);
    if (band.length > 0) ribbon(out, band, true, false, { ...how, second: true, shade: (i) => (i === 0 || i === o.band ? 0.85 : 0.95) }, every);
    // The button on a cap's crown.
    if (isCap && every < 4) ribbon(out, [0, 1, 2].map((i) => Array.from({ length: 8 }, (_c, j) => {
      const top = crownAt(0, 0), r = [0.5, 6, 7][i] ?? 7, t = (j / 8) * 2 * Math.PI;
      return metres([top[0] + r * Math.sin(t), top[1] + ([3.6, 2.6, -0.5][i] ?? 0), top[2] + r * Math.cos(t)]);
    })), true, false, { ...how, second: true, shade: () => 1 }, 1);
    return out.done();
  });
}

export const GLASSES = ['clear', 'dark', 'round'] as const;
export type GlassesName = (typeof GLASSES)[number];

/** Glasses: two rims, a bridge and the sides that go back to the ears; dark ones have lenses that show. */
export function glassesPart(name: GlassesName, face: Face, eyes: V3, scale: number): Mesh[] {
  const k = scale / 1000, metres = (p: V3): V3 => [p[0] * k + eyes[0], p[1] * k + eyes[1], p[2] * k + eyes[2]];
  // Row 24 passes 4.5 mm above the pupils, where the back of the bridge rests.
  const nose = new Float64Array(3);
  facePoint(24, 0, face, nose);
  const wide = name === 'round' ? 22 : 25, tall = name === 'round' ? 21 : name === 'dark' ? 22 : 17.5, power = name === 'round' ? 2 : 3.2, thin = name === 'dark' ? 1.9 : 1.5;
  // Allow room for the nose between the deeper sunglass rims. The rear of
  // the bridge sits 2.7 mm behind the frame, pressing in about 0.1 mm.
  const middle = name === 'dark' ? 36.5 : 34.5, front = (nose[2] ?? 70) + 2.6;
  /** The rims lie on a shallow bow round the face. */
  const bow = (x: number, y: number): V3 => [x, y - 2, front - 0.0035 * x * x + 0.06 * (y - 2)];
  const rim = (side: number, grow: number, n: number): V3[] => Array.from({ length: n }, (_, j) => {
    const t = (j / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), r = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power);
    // Lower toward the cheek, higher at the temple.
    return bow(side * (middle + (wide + grow) * c * r), (tall + grow) * s * r + 1.6 * c * r);
  });
  return [1, 2, 4].map((every) => {
    const out = new MeshBuilder(), n = every === 1 ? 24 : every === 2 ? 16 : 8, sides = every === 1 ? 5 : 3, how = { slot: SLOT.glass, sheet: 0, hold: () => HEAD, shade: () => 1 };
    for (const side of [1, -1]) {
      const tube = Array.from({ length: sides + 1 }, (_, i) => {
        const a = (i / sides) * 2 * Math.PI;
        return rim(side, thin * Math.cos(a), n).map((p): V3 => metres([p[0], p[1], p[2] + thin * 1.2 * Math.sin(a)]));
      });
      ribbon(out, tube, true, side < 0, how, 1);
      if (name === 'dark') {
        // Both radii shrink together to a single centre point, so even a wide lens closes.
        const centre = side * middle, edge = rim(side, 0, n);
        if (side < 0) edge.reverse();
        const lens = (x: number, y: number, radius: number): number => {
          const z = bow(x, y)[2] + 1.5 * (1 - radius * radius);
          const normal = unit([0.007 * x + 3 * (x - centre) / (wide * wide), -0.06 + 3 * y / (tall * tall), 1]);
          return out.vertex(metres([x, y - 2, z]), normal, HEAD, SLOT.glass, 0, undefined, 1, 3);
        };
        const mid = lens(centre, 0, 0);
        const rings = edge.map(([x, y]) => [lens((x + centre) / 2, (y + 2) / 2, 0.5), lens(x, y + 2, 1)] as const);
        rings.forEach(([a, b], j) => {
          const [c, d] = rings[(j + 1) % n] ?? [a, b];
          out.triangle(mid, a, c);
          out.triangle(a, b, c);
          out.triangle(c, b, d);
        });
      }
      const hinge = bow(side * (middle + wide + 1), 4), temple: V3[] = [hinge, [side * 73.5 * face.wide, 6, 38], [side * 77 * face.wide, 6, 2], [side * 77 * face.wide, 3, -16], [side * 74 * face.wide, -16, -30]];
      // In the smallest mesh keep the hinge and the bend over the ear.
      if (every === 4) temple.splice(2, 1);
      ribbon(out, [[1.1, 2], [-1.1, 2], [-1.1, -2], [1.1, -2], [1.1, 2]].map(([x = 0, y = 0]) => temple.map((p) => metres([p[0] + x, p[1] + y, p[2]]))), false, side > 0, how, 1);
    }
    // Meet the actual rim 3 mm above the pupil. Its coarsest polygon is
    // farther from the nose here than its innermost point.
    const ring = rim(1, 0, n), i = ring.findIndex(([x, y]) => x < middle && y <= 3), a = ring[i - 1], b = ring[i];
    if (!a || !b) throw new Error('Missing bridge joint');
    const from = a[0] + (b[0] - a[0]) * (3 - a[1]) / (b[1] - a[1]);
    // The back of the bridge rests on the nose while its front bows out.
    ribbon(out, [[0, 1.6], [1.6, 0], [0, -1.6], [-1.6, 0], [0, 1.6]].map(([z = 0, y = 0]) => (every === 4 ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1]).map((u) => metres([u * from, 3 + 2.6 * (bell(u) - bell(1)) + y, bow(u * from, 2)[2] + (z < 0 ? -1.1 : 1.4) * bell(u * 1.4) + z]))), false, true, how, 1);
    return out.done();
  });
}
