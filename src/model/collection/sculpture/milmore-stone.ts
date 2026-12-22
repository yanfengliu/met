/**
 * The Milmore Memorial, 26.120. See docs/research/milmore.md.
 * Measured on a one-third-size view of The Met's DT96, with +Y down.
 * Z runs from 0 on the back to 340 at the front edge of the foot. Project each section back
 * into the stone before finding its normals. The output is in metres, with Y up.
 */
import { Out } from './out.js';
import type { V3 } from './vec.js';
import { cross, mix, sub } from './vec.js';

export type Row = readonly [x: number, y: number, z: number, half: number, depth?: number, cant?: number];
export type Section = readonly [x: number, y: number, z: number, half: number, depth: number, cant: number];
type Surface = (point: V3, angle: number, t: number, row: Section) => V3;
type Tone = number | ((angle: number, t: number) => number);
type Curve = (u: number, v: number) => V3;
interface Panel {
  /** Constant Z at the back of the arched wall or a flat relief. */
  readonly flatBack?: boolean;
  readonly polish?: number;
  readonly roll?: V3;
}
interface Options {
  readonly vertical?: boolean;
  /** Changes to the raw cross-section in picture space. */
  readonly shape?: Surface;
  readonly centre?: (x: number, y: number, z: number) => V3;
  readonly shade?: Tone;
  /** The number of intervals between successive measurements on the near form. */
  readonly steps?: number;
  /** Passes of polish on the interpolated normals of cloth or shallow relief. */
  readonly polish?: number;
  /** Rotation of a section from the vertical downwards towards the right. */
  readonly angle?: number;
}

export const tau = Math.PI * 2;

/** At the two faces of the block the measured centre lines are 624 and 649.5.
 * Front 1,091 × 37 px. The rear arch rises from 100 to 13 px at its crown. */
export function point(x: number, y: number, z: number): V3 {
  const t = z / 340;
  const scale = 2.553 / mix(1014, 1091, t);
  return [(x - mix(624, 649.5, t)) * scale, (mix(958, 981, t) - y) * scale, .826 * (t - .5)];
}

/** Shape-preserving interpolation. Secants of opposite signs meet at a level tangent. */
function slope(a: number, b: number): number {
  return a * b <= 0 ? 0 : 2 * a * b / (a + b);
}

function spline(a: number, b: number, c: number, d: number, f: number, first: boolean, last: boolean): number {
  const p = first ? c - b : slope(b - a, c - b);
  const q = last ? c - b : slope(c - b, d - c);
  return mix(b, c, f * f * (3 - 2 * f)) + f * (1 - f) * ((1 - f) * p - f * q);
}

export function station(rows: readonly Row[], t: number): Section {
  const i = Math.min(rows.length - 2, Math.max(0, Math.floor(t)));
  const b = rows[i];
  const c = rows[i + 1];
  if (b === undefined || c === undefined) throw new Error('A cut needs at least two stations.');
  const a = rows[i - 1] ?? b, d = rows[i + 2] ?? c;
  const s = (v: number, w: number, x: number, y: number): number => spline(v, w, x, y, t - i, a === b, d === c);
  return [s(a[0], b[0], c[0], d[0]), s(a[1], b[1], c[1], d[1]), s(a[2], b[2], c[2], d[2]),
    s(a[3], b[3], c[3], d[3]), s(a[4] ?? a[3], b[4] ?? b[3], c[4] ?? c[3], d[4] ?? d[3]),
    s(a[5] ?? 0, b[5] ?? 0, c[5] ?? 0, d[5] ?? 0)];
}

/** Closed sections and panels. Hard faces at the edges meet the smooth sections on the very same points. */
export class Stone extends Out {
  constructor(near: boolean) {
    super('marble', !near);
  }

  /** A tubular or fluted solid along the chord. The sections lie in parallel planes,
   * even where the centre line curves, keeping the insides of the bends open. */
  cut(rows: readonly Row[], far: number, near: number, opts: Options = {}): void {
    const n = this.far ? far : near;
    const steps = this.far ? 1 : opts.steps ?? 2;
    const m = (rows.length - 1) * steps;
    const first = rows[0], last = rows[rows.length - 1];
    if (first === undefined || last === undefined) throw new Error('Missing profile.');
    const angle = opts.angle ?? (opts.vertical === true ? 0 : Math.atan2(last[0] - first[0], last[1] - first[1]));
    const dx = Math.cos(angle), dy = -Math.sin(angle);
    const sn: number[] = [], cs: number[] = [];
    for (let i = 0; i < n; i++) {
      sn.push(Math.sin(i * tau / n));
      cs.push(Math.cos(i * tau / n));
    }
    const stations = Array.from({ length: m + 1 }, (_, j) => station(rows, j / steps));
    const tone = opts.shade;
    const p = this.grid(n, m + 1, (i, j) => {
      const s = sn[i] ?? 0, c = cs[i] ?? 0;
      const section = stations[j];
      if (!section) throw new Error('No section.');
      const [x, y, z, w, d, h] = section;
      const local: V3 = [x + dx * s * w, y + dy * s * w, z + c * d + h * s];
      return point(...(opts.shape ? opts.shape(local, tau * i / n, j / m, section) : local));
    }, { wrap: true, flip: true, shade: (i, j) => typeof tone === 'function' ? tone(i * tau / n, j / m) : tone ?? 1 });
    if (!this.far && opts.polish) this.polish(p, n, m + 1, opts.polish, true);
    for (const start of [true, false]) {
      const at = start ? p : p + n * m;
      const [x, y, z] = start ? first : last;
      const centre = opts.centre ? point(...opts.centre(x, y, z)) : point(x, y, z);
      const a = this.read(at), b = this.read(at + 1);
      const normal = start ? cross(sub(a, centre), sub(b, centre)) : cross(sub(b, centre), sub(a, centre));
      const base = this.vertexCount;
      for (let i = 0; i < n; i++) this.vertex(...this.read(at + i), ...normal, this.shade[at + i]);
      const mid = this.vertex(...centre, ...normal, typeof tone === 'number' ? tone : 1);
      for (let i = 0; i < n; i++) {
        const left = base + i, right = base + ((i + 1) % n);
        if (start) this.tri(mid, left, right);
        else this.tri(mid, right, left);
      }
    }
  }

  private read(i: number): V3 {
    return [this.pos[3 * i] ?? 0, this.pos[3 * i + 1] ?? 0, this.pos[3 * i + 2] ?? 0];
  }

  /** Front and back along a panel, U to the right, V down. The four returns give it a cut edge. */
  panel(w: number, h: number, front: Curve, back: Curve, shade: Tone = 1, details: Panel = {}): void {
    const { polish = 0, roll, flatBack } = details;
    const surface = (face: Curve) => (i: number, j: number): V3 => point(...face(i / w, j / h));
    const tone = (i: number, j: number): number => typeof shade === 'number' ? shade : shade(i / w, j / h);
    const f = this.grid(w + 1, h + 1, surface(front), { flip: true, shade: tone });
    const backPoint = surface(back);
    const b = flatBack ? undefined : this.grid(w + 1, h + 1, backPoint, { shade: tone });
    const centre = flatBack ? this.vertex(...point(...back(.5, .5)), 0, 0, -1, tone(0, 0)) : undefined;
    if (!this.far && polish > 0) {
      this.polish(f, w + 1, h + 1, polish);
      if (b !== undefined) this.polish(b, w + 1, h + 1, polish);
    }
    const rows = this.far || !roll ? 1 : 5;
    const bottom = (w + 1) * (h + 1) - 1;
    for (const [count, left, stride] of [[w, 0, 1], [h, w, w + 1], [w, bottom, -1], [h, h * (w + 1), -w - 1]] as const) {
      const side = this.grid(count + 1, rows + 1, (i, j) => {
        const k = left + i * stride;
        if (j === 0) return this.read(f + k);
        const q = b === undefined ? backPoint(k % (w + 1), Math.floor(k / (w + 1))) : this.read(b + k);
        if (j === rows) return q;
        const p = this.read(f + k);
        const a = Math.PI * j / rows;
        const t = .5 - .5 * Math.cos(a);
        // The hem turns back on itself in a rounded lip. Taper at both ends so
        // that the neighbouring returns share the very same corner vertices.
        const rim = left === bottom && i > 0 && i < count ? Math.sin(a) * Math.sin(i * Math.PI / count) : 0;
        return [mix(p[0], q[0], t) + rim * (roll?.[0] ?? 0), mix(p[1], q[1], t) + rim * (roll?.[1] ?? 0),
          mix(p[2], q[2], t) + rim * (roll?.[2] ?? 0)];
      }, { shade: () => typeof shade === 'number' ? shade : .96 });
      // Reuse each return's rear edge. The convex plane needs no inner grid.
      if (centre !== undefined) {
        const row = side + rows * (count + 1);
        const start = this.vertexCount;
        for (let i = 0; i <= count; i++) this.vertex(...this.read(row + i), 0, 0, -1, tone(0, 0));
        for (let i = 0; i < count; i++) this.tri(centre, start + i, start + i + 1);
      }
    }
  }

  /** Soften fine carving marks across each continuous face only, preserving the
   * separate normals at the edge of a return and at carved ridges. */
  private polish(start: number, w: number, h: number, passes: number, wrap = false): void {
    const v = this.nor, next = new Float32Array(3 * w * h);
    for (let pass = 0; pass < passes; pass++) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const index = j * w + i;
        const base = 3 * (start + index);
        const nx = v[base] ?? 0, ny = v[base + 1] ?? 1, nz = v[base + 2] ?? 0;
        let x = 1.54 * nx, y = 1.54 * ny, z = 1.54 * nz;
        for (const k of [i > 0 ? index - 1 : wrap ? index + w - 1 : -1,
          i < w - 1 ? index + 1 : wrap ? index - w + 1 : -1, index - w, index + w]) {
          if (k < 0 || k >= w * h) continue;
          const q = 3 * (start + k);
          const u = v[q] ?? 0, a = v[q + 1] ?? 1, b = v[q + 2] ?? 0;
          const weight = Math.max(0, nx * u + ny * a + nz * b);
          x += u * weight;
          y += a * weight;
          z += b * weight;
        }
        const length = Math.hypot(x, y, z);
        next[index * 3] = x / length;
        next[index * 3 + 1] = y / length;
        next[index * 3 + 2] = z / length;
      }
      for (let k = 0; k < next.length; k++) v[start * 3 + k] = next[k] ?? 0;
    }
  }
  /** A small rounded stone or a detail at the tip of a cut. */
  oval(x: number, y: number, z: number, w: number, h: number, d: number, shade = 1, angle = 0, sides = 8): void {
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (t: number, k: number): Row => [x + h * t * s, y + h * t * c, z, w * k, d * k];
    this.cut([at(-.97, .23), at(-.63, .78), at(0, 1), at(.63, .78), at(.97, .23)], sides, 2 * sides, { angle, shade });
  }

  /** Profiles whose first coordinate is the vertical level. */
  body(rows: readonly Row[], far: number, near: number, opts: Options = {}): void {
    this.cut(rows, far, near, { ...opts, vertical: true });
  }
}
