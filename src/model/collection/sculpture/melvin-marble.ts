/**
 * Measurements on The Met's DT11598, see docs/research/melvin.md.
 * X and Y in the photograph (down is positive). Z in 800 divisions from the
 * bed of the stone to the raised elbow. The axes are metric before shading.
 */
import { type Row, type Section, station, tau } from './milmore-stone.js';
import { Out } from './out.js';
import { cross, sub, type V3 } from './vec.js';

export type { Row } from './milmore-stone.js';
export type Patch = (u: number, v: number) => V3;
type Tint = number | ((a: number, t: number) => number);
type Cut = {
  readonly angle?: number;
  readonly steps?: number;
  /** Squeeze the back half of the sampling, leaving more of the cut for the face. */
  readonly front?: boolean | 'both';
  readonly shade?: Tint;
  readonly carve?: (p: V3, a: number, t: number, row: Section) => V3;
};

export const bell = (x: number): number => Math.exp(-x * x);

export function point(x: number, y: number, z: number): V3 {
  return [(x - 1275) * (1.454 / 1617), (3500 - y) * (3.061 / 3343), (z - 400) * (.730 / 800)];
}

export class Marble extends Out {
  constructor(near: boolean) {
    super('marble', !near);
  }

  private read(i: number): V3 {
    return [this.pos[3 * i] ?? 0, this.pos[3 * i + 1] ?? 0, this.pos[3 * i + 2] ?? 0];
  }

  /**
   * Closed, parallel cuts across an arm, fold or stem. Only their end rings
   * share positions with the sawn faces. The rim keeps its own hard normal.
   */
  cut(rows: readonly Row[], far: number, near: number, options: Cut = {}): void {
    if (this.far && far === 0) return;
    const first = rows[0], last = rows[rows.length - 1];
    if (!first || !last) throw new Error('Missing contour.');
    const turn = options.angle ?? Math.atan2(last[0] - first[0], last[1] - first[1]);
    const dx = Math.cos(turn), dy = -Math.sin(turn);
    const n = this.far ? far : near;
    const steps = this.far ? 1 : options.steps ?? 2;
    const m = (rows.length - 1) * steps;
    const profile = Array.from({ length: m + 1 }, (_, j) => station(rows, j / steps));
    const angles = Array.from({ length: n }, (_, i) => {
      const a = i * tau / n;
      return options.front && (!this.far || options.front === 'both') ? a - .67 * Math.sin(a) : a;
    });
    const { shade, carve } = options;
    const start = this.grid(n, m + 1, (i, j) => {
      const s = profile[j];
      if (!s) throw new Error('Missing section.');
      const a = angles[i] ?? 0;
      const w = s[3] * Math.sin(a);
      const p: V3 = [s[0] + dx * w, s[1] + dy * w, s[2] + s[4] * Math.cos(a) + s[5] * Math.sin(a)];
      return point(...(carve ? carve(p, a, j / m, s) : p));
    }, { wrap: true, flip: true, shade: (i, j) => typeof shade === 'function' ? shade(angles[i] ?? 0, j / m) : shade ?? 1 });
    for (const head of [true, false]) {
      const k = head ? start : start + m * n;
      const [x, y, z] = head ? first : last;
      const centre = point(x, y, z);
      const a = sub(this.read(k), centre), b = sub(this.read(k + 1), centre);
      const normal = head ? cross(a, b) : cross(b, a);
      const at = this.vertex(...centre, ...normal, this.shade[k]);
      for (let i = 0; i < n; i++) this.vertex(...this.read(k + i), ...normal, this.shade[k + i]);
      for (let i = 0; i < n; i++) {
        const l = at + 1 + i, r = at + 1 + (i + 1) % n;
        if (head) this.tri(at, l, r);
        else this.tri(at, r, l);
      }
    }
  }

  /** Longitudinal fold or anatomy with horizontal sections. */
  body(rows: readonly Row[], far: number, near: number, options: Cut = {}): void {
    this.cut(rows, far, near, { angle: 0, ...options });
  }

  bead(x: number, y: number, z: number, rx: number, ry: number, rz: number, shade = 1, far = 0, near = 12): void {
    if (!far && this.far) return;
    const m = this.far ? 4 : 8;
    const rows = Array.from({ length: m + 1 }, (_, j): Row => {
      const a = (j / m - .5) * 2.98;
      return [x, y + ry * Math.sin(a), z, rx * Math.cos(a), rz * Math.cos(a)];
    });
    this.body(rows, far, near, { shade, steps: 1 });
  }

  /** A closed panel. U goes to the right, V down. The back may be a plane,
   * e.g. on the wall, or an independent profile on the underside of a flag. */
  slab(w: number, h: number, front: Patch, back: Patch, shade: Tint = 1, plane = false,
    roll: readonly number[] = []): void {
    const tone = (i: number, j: number): number => typeof shade === 'number' ? shade : shade(i / w, j / h);
    const top = this.grid(w + 1, h + 1, (i, j) => point(...front(i / w, j / h)), { flip: true, shade: tone });
    const bottom = plane ? undefined : this.grid(w + 1, h + 1, (i, j) => point(...back(i / w, j / h)), { shade: () => .85 });
    const mid = bottom === undefined ? this.vertex(...point(...back(.5, .5)), 0, 0, -1) : 0;
    const end = (w + 1) * (h + 1) - 1;
    let edgeNumber = 0;
    for (const [n, base, step] of [[w, 0, 1], [h, w, w + 1], [w, end, -1], [h, h * (w + 1), -w - 1]] as const) {
      const radius = roll[edgeNumber++] ?? 0;
      const steps = radius && !this.far ? 5 : 1;
      const edge = this.grid(n + 1, steps + 1, (i, j) => {
        const k = base + i * step;
        if (j === 0) return this.read(top + k);
        const q = bottom === undefined ? point(...back((k % (w + 1)) / w, Math.floor(k / (w + 1)) / h)) : this.read(bottom + k);
        if (j === steps) return q;
        const p = this.read(top + k);
        const a = Math.PI * j / steps, t = .5 * (1 - Math.cos(a));
        // Roll the selvage around a tangent to its own edge. Leave each
        // corner on the intersection of its two returns.
        const r = radius * .00091 * Math.sin(a) * Math.min(1, i / 3, (n - i) / 3);
        const d = i === 0 || i === n ? [1, 0, 0] as const : sub(this.read(top + k + step), this.read(top + k - step));
        const scale = r / Math.max(1e-9, Math.hypot(d[0], d[1]));
        return [p[0] + (q[0] - p[0]) * t - d[1] * scale,
          p[1] + (q[1] - p[1]) * t + d[0] * scale, p[2] + (q[2] - p[2]) * t];
      });
      if (bottom === undefined) {
        const offset = this.vertexCount;
        for (let i = 0; i <= n; i++) this.vertex(...this.read(edge + (n + 1) * steps + i), 0, 0, -1);
        for (let i = 0; i < n; i++) this.tri(mid, offset + i, offset + i + 1);
      }
    }
  }
}

/** A surface measured along a sequence of transverse ribs. Each column is
 * shared by the front and return of the same fold. */
export function silk(ribs: readonly (readonly V3[])[]): Patch {
  const count = ribs[0]?.length ?? 0;
  const rows = ribs.map(rib => rib.map(([x, y, z]): Row => [x, y, z, 0]));
  const cache = new Map<number, Section[]>();
  return (u, v) => {
    let column = cache.get(u);
    if (!column) {
      column = rows.map(r => station(r, u * (count - 1)));
      cache.set(u, column);
    }
    const [x, y, z] = station(column, v * (ribs.length - 1));
    return [x, y, z];
  };
}

/** Turn a free edge under, with a rounded, raised selvage. */
export function cloth(b: Marble, w: number, h: number, front: Patch, depth: number, tone = 1): void {
  b.slab(w, h, front, (u, v) => {
    const [x, y, z] = front(u, v);
    return [x, y, z - depth];
  }, (u, v) => tone - .057 * bell((v - .07) / .053) - .045 * bell((u - .014) / .03), false, [0, 0, 5, 4]);
}
