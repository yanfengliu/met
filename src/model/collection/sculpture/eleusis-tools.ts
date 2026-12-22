/**
 * Carving tools for 14.130.9. Lay out the front in the 429 × 624 study frame in docs/research/eleusis.md.
 * The depth of the carving above the field is in millimetres. A loft is cut across the body or
 * down the arm. The narrower chisel follows a path, leaving a furrow or a ridge along it.
 */
import { clamp, mix, smooth } from './vec.js';

type Pleat = readonly [at: number, edge: number, height: number, width: number];

type Row = readonly [at: number, left: number, right: number, height: number, shoulder?: number];

export class Relief {
  readonly near: boolean;
  readonly size: number;
  readonly w: number;
  readonly h: number;
  readonly stride: number;
  readonly z: Float32Array;
  readonly fragment: Uint8Array;
  readonly stain: Float32Array;
  private readonly scratch: Float32Array;
  private readonly changed: Int32Array;
  readonly dx: number;
  readonly dy: number;

  constructor(near: boolean, tile?: number) {
    this.near = near;
    this.size = tile ?? (near ? 256 : 64);
    this.w = 2 * this.size;
    this.h = 3 * this.size;
    this.stride = this.w + 1;
    const n = (this.w + 1) * (this.h + 1);
    this.z = new Float32Array(n);
    this.fragment = new Uint8Array(n);
    this.stain = new Float32Array(n);
    this.scratch = new Float32Array(n);
    this.changed = new Int32Array(n);
    this.dx = 424 / this.w;
    this.dy = 620 / this.h;
  }

  x(i: number): number { return 2.5 + i * this.dx; }
  y(j: number): number { return 1.5 + j * this.dy; }
  private i(x: number): number { return clamp(Math.floor((x - 2.5) / this.dx), 0, this.w); }
  private j(y: number): number { return clamp(Math.floor((y - 1.5) / this.dy), 0, this.h); }

  /** Each station gives a left and right edge, the level of the ridge and a shoulder below it.
   * If transverse, each station gives the upper and lower edges as one moves across the relief.
   */
  loft(rows: readonly Row[], transverse = false, feather = 1.3): void {
    const { z, stride } = this;
    for (let n = 1; n < rows.length; n++) {
      const a = rows[n - 1];
      const b = rows[n];
      if (!a || !b) continue;
      const before = rows[n - 2], after = rows[n + 1];
      // Monotone Hermite profiles keep the limbs rounded between measured stations.
      const span = b[0] - a[0];
      const derivative = (j: 1 | 2 | 3): [number, number] => {
        const d = (b[j] - a[j]) / span;
        const slope = (v: number): number => v * d > 0 ? 2 * v * d * span / (v + d) : 0;
        return [
          before ? slope((a[j] - before[j]) / (a[0] - before[0])) : d * span,
          after ? slope((after[j] - b[j]) / (after[0] - b[0])) : d * span,
        ];
      };
      const [l0,l1] = derivative(1), [r0,r1] = derivative(2), [h0,h1] = derivative(3);
      const lo = transverse ? this.i(a[0]) : this.j(a[0]);
      const hi = transverse ? this.i(b[0]) : this.j(b[0]);
      for (let v = lo; v <= hi; v++) {
        const at = transverse ? this.x(v) : this.y(v);
        if (at < a[0] || at > b[0]) continue;
        const t = (at - a[0]) / (b[0] - a[0]);
        const q = t * t * (3 - 2 * t), u0 = t * (1 - t) * (1 - t), u1 = -t * t * (1 - t);
        const left = mix(a[1], b[1], q) + l0 * u0 + l1 * u1;
        const right = mix(a[2], b[2], q) + r0 * u0 + r1 * u1;
        if (right <= left) continue;
        const ridge = mix(a[3], b[3], q) + h0 * u0 + h1 * u1;
        const shoulder = .72 * mix(a[4] ?? 0, b[4] ?? 0, t);
        const start = transverse ? this.j(left) : this.i(left);
        const stop = transverse ? this.j(right) : this.i(right);
        const inv = 2 / (right - left);
        for (let u = start; u <= stop; u++) {
          const p = transverse ? this.y(u) : this.x(u);
          if (p < left) continue;
          const s = (p - left) * inv - 1;
          const circle = Math.max(0, 1 - s * s);
          const round = .48 * Math.sqrt(circle) + .52 * circle;
          const bevel = Math.min(1, (p - left) / feather, (right - p) / feather);
          const h = shoulder * bevel + (ridge - shoulder) * round;
          const k = transverse ? u * stride + v : v * stride + u;
          z[k] = Math.max(z[k] ?? 0, h);
        }
      }
    }
  }

  /** A local rounded mass on the ground plane, or an adjustment blended into the work already there. */
  oval(x: number, y: number, rx: number, ry: number, height: number, add = false, lean = 0): void {
    const { z, stride } = this;
    const stop = this.j(y + ry);
    for (let v = this.j(y - ry); v <= stop; v++) {
      const t = (this.y(v) - y) / ry;
      const cx = x + t * lean;
      const r = 1 - t * t;
      const hi = this.i(cx + rx);
      for (let u = this.i(cx - rx); u <= hi; u++) {
        const s = (this.x(u) - cx) / rx;
        const d = r - s * s;
        if (d <= 0) continue;
        const k = v * stride + u;
        const old = z[k] ?? 0;
        z[k] = add ? old + height * d * d : Math.max(old, height * Math.sqrt(d));
      }
    }
  }

  /** Pass the tool over a rectangular part of the relief, updating its depth in millimetres. */
  patch(left: number, top: number, right: number, bottom: number, depth: (x: number, y: number, old: number, k: number) => number): void {
    const l = this.i(left), h = this.j(bottom), w = this.i(right);
    for (let j = this.j(top); j <= h; j++) {
      const y = this.y(j);
      for (let i = l; i <= w; i++) {
        const k = j * this.stride + i;
        this.z[k] = depth(this.x(i), y, this.z[k] ?? 0, k);
      }
    }
  }

  /** Sweep a round tool along joined quadratic arcs. Positive heights raise, negative ones cut.
   * An absolute cut makes a freestanding rod with its lower faces still embedded in the field.
   * Fade the tips by narrowing the tool and tapering the rise. One pass touches each point once.
   */
  line(height: number, radius: number, p: readonly number[], fade = 0, absolute = false, mark = 0, broken = false): void {
    const { scratch, changed, z, stride, stain } = this;
    const count = (p.length >> 1) - 1;
    if (count < 1) return;
    let used = 0;
    let ax = p[0] ?? 0;
    let ay = p[1] ?? 0;
    let af = fade > 0 ? 0 : 1;
    // Keep thin grooves visible when the coarse cut samples their flanks.
    const reach = Math.max(radius, this.dx * .68);
    const rise = height * (absolute ? 1 : radius / reach);
    const stroke = (bx: number, by: number, bf: number): void => {
      const ex = bx - ax, ey = by - ay;
      const fixed = af === 1 && bf === 1;
      const scale = 1 / Math.max(1e-8, ex * ex + ey * ey);
      const w2 = reach * reach;
      const inv = 1 / w2;
      const i0 = this.i(Math.min(ax, bx) - reach), i1 = this.i(Math.max(ax, bx) + reach);
      const j0 = this.j(Math.min(ay, by) - reach), j1 = this.j(Math.max(ay, by) + reach);
      for (let j = j0; j <= j1; j++) {
        const y = this.y(j) - ay;
        for (let i = i0; i <= i1; i++) {
          const x = this.x(i) - ax;
          const t = clamp((ex * x + ey * y) * scale, 0, 1);
          const dx = x - t * ex, dy = y - t * ey;
          const distance = dx * dx + dy * dy;
          if (distance >= w2) continue;
          const f = fixed ? 1 : mix(af, bf, t);
          const taper = .55 + .45 * f;
          const d = fixed ? 1 - distance * inv : 1 - distance * inv / (taper * taper);
          if (d <= 0) continue;
          const a = f * (absolute ? Math.sqrt(d) : d * d);
          const k = j * stride + i;
          const last = scratch[k] ?? 0;
          if (last >= a) continue;
          if (last === 0) changed[used++] = k;
          scratch[k] = a;
        }
      }
      ax = bx;
      ay = by;
      af = bf;
    };
    const taper = (n: number): number => fade > 0 ? Math.min(1, Math.min(n, count - n) / fade) : 1;
    if (count === 1) {
      if (fade > 0) stroke(mix(ax, p[2] ?? 0, .5), mix(ay, p[3] ?? 0, .5), 1);
      stroke(p[2] ?? 0, p[3] ?? 0, taper(1));
    } else {
      for (let n = 1; n < count; n++) {
        const x = p[2 * n] ?? 0, y = p[2 * n + 1] ?? 0;
        const b = n === count - 1 ? 1 : .5;
        if (broken) {
          stroke(x, y, 1);
          if (n === count - 1) stroke(p[2 * n + 2] ?? 0, p[2 * n + 3] ?? 0, 1);
          continue;
        }
        const bx = mix(x, p[2 * n + 2] ?? 0, b);
        const by = mix(y, p[2 * n + 3] ?? 0, b);
        const startX = ax, startY = ay;
        const startT = n === 1 ? 0 : n - .5;
        const bend = Math.abs(x - .5 * (startX + bx)) + Math.abs(y - .5 * (startY + by));
        const steps = this.near ? Math.min(5, Math.ceil(.8 + Math.sqrt(bend))) : 3;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const u = 1 - t;
          stroke(u * u * startX + 2 * u * t * x + t * t * bx, u * u * startY + 2 * u * t * y + t * t * by, taper(mix(startT, n + b, t)));
        }
      }
    }
    for (let n = 0; n < used; n++) {
      const k = changed[n] ?? 0;
      const a = scratch[k] ?? 0;
      const old = z[k] ?? 0;
      z[k] = absolute ? Math.max(old, rise * a) : old + rise * a;
      if (mark) stain[k] = (stain[k] ?? 0) + mark * a;
      scratch[k] = 0;
    }
  }

  /** A folded edge with a distinct crest and an incised shadow just clear of the crest. */
  fold(path: readonly number[], rise: number, width: number, x: number, y: number): void {
    this.line(rise, width, path, .52);
    this.line(-rise * .8, width * .66, path.map((n, i) => n + (i % 2 === 0 ? x : y)), .48, false, .12);
  }

  /** At high sampling rates a cut crosses several texels. Round its sharp corners
   * over roughly a millimetre, reusing the tool's scratch space once carving ends.
   */
  soften(scale: number): void {
    const { z, scratch, stride } = this;
    const inner = Math.min(.25, scale * .085), outer = Math.min(.06, (scale - 1) * .027);
    const middle = 1 - 2 * (inner + outer);
    const sample = (a: Float32Array, k: number, d: number): number =>
      middle * (a[k] ?? 0) + inner * ((a[k - d] ?? 0) + (a[k + d] ?? 0))
      + outer * ((a[k - 2 * d] ?? 0) + (a[k + 2 * d] ?? 0));
    scratch.set(z);
    for (let row = 0; row < z.length; row += stride) {
      for (let k = row + 2; k < row + stride - 2; k++) scratch[k] = sample(z, k, 1);
    }
    for (let k = stride * 2; k < z.length - stride * 2; k++) z[k] = sample(scratch, k, stride);
  }

  /** A wide rising plane on one side of a pleat, then a narrow return into its shadow.
   * Each cut varies its edge, height and spread independently along the cloth.
   * The ordinary cut runs down the cloth. Transverse cuts run from left to right.
   */
  pleat(rows: readonly Pleat[], transverse = false, reverse = false): void {
    const { z, stain, stride } = this;
    for (let n = 1; n < rows.length; n++) {
      const a = rows[n - 1], b = rows[n], before = rows[n - 2], after = rows[n + 1];
      if (!a || !b) continue;
      const span = b[0] - a[0], slope = (b[1] - a[1]) / span;
      const ease = (s: number): number => slope * s > 0 ? 2 * slope * s / (slope + s) : 0;
      const m0 = before ? ease((a[1] - before[1]) / (a[0] - before[0])) : slope;
      const m1 = after ? ease((after[1] - b[1]) / (after[0] - b[0])) : slope;
      const start = transverse ? this.i(a[0]) : this.j(a[0]);
      const end = transverse ? this.i(b[0]) : this.j(b[0]);
      for (let v = start; v <= end; v++) {
        const at = transverse ? this.x(v) : this.y(v);
        if (at < a[0] || at >= b[0]) continue;
        const t = (at - a[0]) / span, u = t * t * (3 - 2 * t);
        const crest = mix(a[1], b[1], u) + span * t * (1 - t) * (m0 * (1 - t) - m1 * t);
        const height = mix(a[2], b[2], u) * (transverse ? .72 : .92), width = mix(a[3], b[3], u);
        const edge = Math.max(.57 * this.dx, Math.min(2.15, .28 * width));
        const reach = Math.max(width, 2.5 * edge);
        const l = transverse ? this.j(crest - reach) : this.i(crest - reach);
        const h = transverse ? this.j(crest + reach) : this.i(crest + reach);
        for (let i = l; i <= h; i++) {
          const d = ((transverse ? this.y(i) : this.x(i)) - crest) * (reverse ? -1 : 1);
          if (d <= -width || d >= 2.5 * edge) continue;
          const k = transverse ? i * stride + v : v * stride + i;
          const shape = d < -.6 * edge ? smooth(-width, -.6 * edge, d)
            : d < .75 * edge ? 1 - 1.76 * smooth(-.6 * edge, .75 * edge, d)
            : -.76 * (1 - smooth(.75 * edge, 2.5 * edge, d));
          const rise = height * shape;
          z[k] = (z[k] ?? 0) + rise;
          if (rise < 0) stain[k] = (stain[k] ?? 0) - .026 * rise;
        }
      }
    }
  }

  /** The join between the cast and the Roman stone in a small polygon, taken from the fracture map. */
  piece(id: number, p: readonly number[]): void {
    const cuts: number[] = [];
    let min = this.h, max = 0;
    for (let i = 1; i < p.length; i += 2) {
      const row = this.j(p[i] ?? 0);
      min = Math.min(min, row);
      max = Math.max(max, row);
    }
    for (let j = min; j <= max; j++) {
      cuts.length = 0;
      const y = this.y(j);
      for (let i = 0; i < p.length; i += 2) {
        const a = i || p.length;
        const y0 = p[a - 1] ?? 0, y1 = p[i + 1] ?? 0;
        if ((y0 <= y) === (y1 <= y)) continue;
        cuts.push(mix(p[a - 2] ?? 0, p[i] ?? 0, (y - y0) / (y1 - y0)));
      }
      cuts.sort((a, b) => a - b);
      for (let c = 0; c < cuts.length; c += 2) {
        const left = this.i(cuts[c] ?? 0), right = this.i(cuts[c + 1] ?? 0);
        this.fragment.fill(id, j * this.stride + left + 1, j * this.stride + right + 1);
      }
    }
    this.line(-1.15, 1.09, [...p, p[0] ?? 0, p[1] ?? 0], 0, false, this.near ? .19 : .08, true);
  }
}
