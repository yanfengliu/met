/**
 * The etched field's cell (./field.ts draws its motifs in it): its tones and size, and the painter that fills and outlines its pieces texel by texel
 * over the bitten, hatched ground, with arithmetic and square roots alone (a polynomial sine), so its bytes are the same in every engine.
 */
/**
 * The field's tones: the bright steel of leaves and stems (and of the tile's unused texels), an outline, a lobe's shading stroke, an eye, the bitten
 * ground and its hatching's lines.
 */
export const FIELD_TONES = { ground: 0.99, line: 0.25, stroke: 0.55, eye: 0.06, bitten: 0.42, hatch: 0.16 } as const;
/** The share of the cell the ground keeps, at most: the filler's leaves stop there. */
export const BARE = 0.2;
/** The hatching's period, in texels on the diagonal: a power of two. */
const HATCH = 4;
/** Texels a side of a motif's cell. */
export const FIELD_CELL = 128;
export const FIELD_MOTIFS = 4;
const MARGIN = 0.012;
export const N = FIELD_CELL;
/** A measuring switch: the field drawn as plain bright steel. */
const PLAIN = false as boolean;
/** A measuring switch: the bitten ground at its hatching's mean, unhatched. */
const NOHATCH = false as boolean;
const T = 1 / N;
const LINE = 0.0085;
const STROKE = 0.0065;
export const STEM = 0.034;
/** The least share of its length a lobe keeps when it is shortened to fit inside the cell; a shorter one is left out. */
const KEEP = 0.45;
/** A pocket of ground: no disc this round (of the cell) keeps more than `OPEN` of it as ground once the pockets are filled. */
export const POCKET = 0.03;
export const OPEN = 0.6;
/** How a lobe meets the cell's side: cut there, or shortened to fit inside, with leaves lying along the sides. */
export const SIDES = 'cut' as 'cut' | 'fit';
/** The band along the sides, in texels, that leaves lying along them fill as fully as the inside. */
const EDGE = 6;
const BAND: readonly number[] = Array.from({ length: N * N }, (_, i) => i).filter((i) => Math.min(i % N, Math.floor(i / N), N - 1 - (i % N), N - 1 - Math.floor(i / N)) < EDGE);
/** The angle an acanthus leaf's lobes fan over. */
const SPREAD = 1.05;

export function sine(x: number): number {
  let a = x - 2 * Math.PI * Math.floor(x / (2 * Math.PI) + 0.5);
  if (a > Math.PI / 2) a = Math.PI - a;
  else if (a < -Math.PI / 2) a = -Math.PI - a;
  const a2 = a * a;
  return a * (1 + a2 * (-1 / 6 + a2 * (1 / 120 + a2 * (-1 / 5040 + a2 / 362880))));
}
export const cosine = (x: number): number => sine(x + Math.PI / 2);
export function angle(y: number, x: number): number {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const big = Math.max(ax, ay);
  if (big === 0) return 0;
  const z = Math.min(ax, ay) / big;
  const z2 = z * z;
  let a = z * (0.99997726 + z2 * (-0.33262347 + z2 * (0.19354346 + z2 * (-0.11643287 + z2 * (0.05265332 + z2 * -0.0117212)))));
  if (ay > ax) a = Math.PI / 2 - a;
  if (x < 0) a = Math.PI - a;
  return y < 0 ? -a : a;
}
const clamp = (x: number): number => Math.max(0, Math.min(1, x));
const cover = (d: number): number => clamp(0.5 - d / T);
export const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);

export type Point = readonly [number, number];
interface Disc {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** A pointed lobe's half-width along it, of its widest: round at its base, widest a third along, straight to a point at its tip. */
const lobe = (x: number): number => (Math.sqrt(x) * (1 - x)) / 0.3849;

/** A motif's cell: its figure (value and cover, texel by texel, row y across y / (N - 1), column x along (x + 0.5) / N) and the discs its pieces fill. */
export class Cell {
  readonly f = new Float64Array(N * N);
  readonly a = new Float64Array(N * N);
  readonly discs: Disc[] = [];

  private paint(i: number, value: number, c: number): void {
    if (c <= 0) return;
    this.f[i] = (this.f[i] ?? 0) + (value - (this.f[i] ?? 0)) * c;
    this.a[i] = Math.max(this.a[i] ?? 0, c);
  }

  private box(u0: number, y0: number, u1: number, y1: number): readonly [number, number, number, number] {
    return [Math.max(0, Math.floor(u0 * N - 1)), Math.min(N - 1, Math.ceil(u1 * N + 1)), Math.max(0, Math.floor(y0 * (N - 1) - 1)), Math.min(N - 1, Math.ceil(y1 * (N - 1) + 1))];
  }

  fill(x: number, y: number, r: number): void {
    this.discs.push({ x, y, r });
  }

  /** A ribbon along `points`: `w0` wide at its start to `w1` at its end, filled bright and outlined; its course marked filled. */
  ribbon(points: readonly Point[], w0: number, w1: number, line = LINE): void {
    let u0 = 1;
    let u1 = 0;
    let v0 = 1;
    let v1 = 0;
    for (const [x, y] of points) {
      u0 = Math.min(u0, x);
      u1 = Math.max(u1, x);
      v0 = Math.min(v0, y);
      v1 = Math.max(v1, y);
    }
    const reach = Math.max(w0, w1) / 2 + line;
    const [x0, x1, r0, r1] = this.box(u0 - reach, v0 - reach, u1 + reach, v1 + reach);
    const n = points.length - 1;
    for (let r = r0; r <= r1; r++) {
      const py = r / (N - 1);
      for (let col = x0; col <= x1; col++) {
        const px = (col + 0.5) / N;
        let best = Infinity;
        let at = 0;
        for (let k = 0; k < n; k++) {
          const [ax, ay] = points[k] ?? [0, 0];
          const [bx, by] = points[k + 1] ?? [0, 0];
          const ex = bx - ax;
          const ey = by - ay;
          const s = clamp(((px - ax) * ex + (py - ay) * ey) / Math.max(1e-12, ex * ex + ey * ey));
          const d = hypot(px - ax - s * ex, py - ay - s * ey);
          if (d < best) {
            best = d;
            at = (k + s) / n;
          }
        }
        const half = (w0 + (w1 - w0) * at) / 2;
        if (best > half + line) continue;
        const i = r * N + col;
        this.paint(i, FIELD_TONES.ground, cover(best - half));
        this.paint(i, FIELD_TONES.line, cover(Math.abs(best - half) - line / 2));
      }
    }
    let last: Point | undefined;
    for (const p of points) {
      if (last !== undefined && hypot(p[0] - last[0], p[1] - last[1]) < 0.02) continue;
      this.fill(p[0], p[1], Math.max(w0, w1) / 2 + 0.01);
      last = p;
    }
  }

  /** The share of its length a lobe keeps so that it and its outline stay inside the cell, in steps of 0.05; 0 if that is under `KEEP`. */
  fit(base: Point, heading: number, length: number, width: number, bend: number): number {
    if (SIDES === 'cut') return 1;
    const c = cosine(heading);
    const s = sine(heading);
    for (let k = 1; k >= KEEP - 1e-9; k -= 0.05) {
      let ok = true;
      for (let j = 1; j <= 10 && ok; j++) {
        const x = j / 10;
        const q = bend * length * k * x * x;
        const px = base[0] + x * length * k * c - q * s;
        const py = base[1] + x * length * k * s + q * c;
        const r = x >= 0.85 ? 0 : width * k * lobe(x) + LINE / 2;
        ok = px - r >= 0 && px + r <= 1 && py - r >= 0 && py + r <= 1;
      }
      if (ok) return k;
    }
    return 0;
  }

  /**
   * A lobe from `base`, its axis at `heading`, `full` long and `fullWidth` its half-width at the widest, its tip bent `bend` of its length aside,
   * shortened toward its base to fit inside the cell (`fit`): filled bright and outlined, with a shading stroke along it on the side `stroke`
   * (none at 0).
   */
  finger(base: Point, heading: number, full: number, fullWidth: number, bend: number, stroke: number): void {
    const keep = this.fit(base, heading, full, fullWidth, bend);
    if (keep === 0) return;
    const length = full * keep;
    const width = fullWidth * keep;
    const [bx, by] = base;
    const c = cosine(heading);
    const s = sine(heading);
    const reach = length + width + Math.abs(bend) * length;
    const [x0, x1, r0, r1] = this.box(bx - reach, by - reach, bx + reach, by + reach);
    for (let r = r0; r <= r1; r++) {
      const dy = r / (N - 1) - by;
      for (let col = x0; col <= x1; col++) {
        const dx = (col + 0.5) / N - bx;
        const x = (dx * c + dy * s) / length;
        if (x <= 0 || x >= 1) continue;
        const q = -dx * s + dy * c - bend * length * x * x;
        const hw = width * lobe(x);
        if (Math.abs(q) > hw + LINE) continue;
        const i = r * N + col;
        this.paint(i, FIELD_TONES.ground, cover(Math.abs(q) - hw));
        if (stroke !== 0 && x > 0.14 && x < 0.82) {
          const along = Math.min(1, (x - 0.14) / 0.12, (0.82 - x) / 0.2);
          this.paint(i, FIELD_TONES.stroke, cover(Math.abs(q - stroke * 0.42 * hw) - STROKE / 2) * along);
        }
        this.paint(i, FIELD_TONES.line, cover(Math.abs(Math.abs(q) - hw) - LINE / 2));
      }
    }
  }

  /** A dark eye `r` across at (x, y): an opening of the ground the lobes leave. */
  eye(x: number, y: number, r: number): void {
    if (x - r < MARGIN || x + r > 1 - MARGIN || y - r < MARGIN || y + r > 1 - MARGIN) return;
    const [x0, x1, r0, r1] = this.box(x - r - T, y - r - T, x + r + T, y + r + T);
    for (let row = r0; row <= r1; row++) {
      for (let col = x0; col <= x1; col++) this.paint(row * N + col, FIELD_TONES.eye, cover(hypot((col + 0.5) / N - x, row / (N - 1) - y) - r));
    }
  }

  /**
   * An acanthus leaf from `base`, its middle at `heading`, `length` long and `width` its half-width with its lobes, curling `bend` of its length
   * aside: `lobes` lobes fanned from its base over `SPREAD`, the middle one longest, each curling the same way toward `first` (1 or -1), shaded
   * along its inner side, with a dark eye between each two where they part.
   */
  acanthus(base: Point, heading: number, length: number, width: number, bend: number, lobes: number, first = 1): void {
    const [bx, by] = base;
    const fan = Array.from({ length: lobes }, (_, j) => (lobes === 1 ? 0 : j / (lobes - 1) - 0.5));
    for (const t of fan) {
      const h = heading + first * t * SPREAD;
      const len = length * (1 - 0.5 * Math.abs(t));
      const start: Point = [bx + 0.08 * length * Math.abs(t) * cosine(heading), by + 0.08 * length * Math.abs(t) * sine(heading)];
      this.finger(start, h, len, Math.min(width, len * 0.24), bend - first * 0.1, -first);
    }
    for (let j = 0; j + 1 < lobes; j++) {
      const t = ((fan[j] ?? 0) + (fan[j + 1] ?? 0)) / 2;
      const h = heading + first * t * SPREAD;
      this.eye(bx + 0.58 * length * cosine(h), by + 0.58 * length * sine(h), 0.011);
    }
    for (const x of [0.2, 0.45, 0.7, 0.9]) this.fill(bx + x * length * cosine(heading), by + x * length * sine(heading), width * 1.6);
  }

  nearest(x: number, y: number): Disc {
    let best: Disc = { x: 0, y: 0.5, r: 0 };
    let gap = Infinity;
    for (const d of this.discs) {
      const g = hypot(x - d.x, y - d.y) - d.r;
      if (g < gap) {
        gap = g;
        best = d;
      }
    }
    return best;
  }

  free(x: number, y: number, r: number): boolean {
    if (x < MARGIN || x > 1 - MARGIN || y < MARGIN || y > 1 - MARGIN) return false;
    for (const d of this.discs) if (hypot(x - d.x, y - d.y) < r + d.r) return false;
    return true;
  }

  /**
   * Whether a leaf from `base` at `heading`, `length` long, keeps its base and middle `MARGIN` inside the cell: its lobes may cross the cell's sides
   * and are cut there, so that no strip of bare ground runs along the sides to draw the cells' grid.
   */
  inside(base: Point, heading: number, length: number): boolean {
    for (const t of [0, 0.5]) {
      const x = base[0] + t * length * cosine(heading);
      const y = base[1] + t * length * sine(heading);
      if (x < MARGIN || x > 1 - MARGIN || y < MARGIN || y > 1 - MARGIN) return false;
    }
    return true;
  }

  /** The share of the ground under a disc `r` round (x, y), as the figure is drawn so far. */
  open(x: number, y: number, r: number): number {
    let bare = 0;
    let n = 0;
    const [x0, x1, r0, r1] = this.box(x - r, y - r, x + r, y + r);
    for (let row = r0; row <= r1; row++) {
      for (let col = x0; col <= x1; col++) {
        if (hypot((col + 0.5) / N - x, row / (N - 1) - y) > r) continue;
        bare += 1 - (this.a[row * N + col] ?? 0);
        n++;
      }
    }
    return n === 0 ? 0 : bare / n;
  }

  /** The share of the band along the sides (`EDGE`) the ground keeps. */
  edgeBare(): number {
    let bare = 0;
    for (const i of BAND) bare += 1 - (this.a[i] ?? 0);
    return bare / BAND.length;
  }

  bare(): number {
    let bare = 0;
    for (let i = 0; i < N * N; i++) bare += 1 - (this.a[i] ?? 0);
    return bare / (N * N);
  }

  /** The cell's values: the figure over the bitten ground, hatched one texel in `HATCH` on the diagonal. */
  values(): { readonly v: Float64Array; readonly ground: number; readonly bare: number } {
    let bare = 0;
    const v = new Float64Array(N * N);
    for (let r = 0; r < N; r++) {
      for (let col = 0; col < N; col++) {
        const i = r * N + col;
        const a = this.a[i] ?? 0;
        const ground = NOHATCH ? (FIELD_TONES.hatch + (HATCH - 1) * FIELD_TONES.bitten) / HATCH : (col + r) % HATCH === 0 ? FIELD_TONES.hatch : FIELD_TONES.bitten;
        v[i] = PLAIN ? FIELD_TONES.ground : a * (this.f[i] ?? 0) + (1 - a) * ground;
        bare += 1 - a;
      }
    }
    return { v, ground: (FIELD_TONES.hatch + (HATCH - 1) * FIELD_TONES.bitten) / HATCH, bare: bare / (N * N) };
  }
}
