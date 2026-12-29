/** A little relief cutter. Keep signed depth and ochre separate until the last pass.
 * The drawing uses the main section's coordinates, including on the joined edges. */
import { HEIGHT, LEFT, TOP, WIDTH } from './fragments.js';
import type { Point } from './fragments.js';

export interface Incisions {
  line(points: readonly Point[], width?: number, depth?: number): void;
  red(points: readonly Point[], width?: number, opacity?: number): void;
  oval(x: number, y: number, rx: number, ry: number, depth?: number): void;
  shape(points: readonly Point[], depth?: number): void;
}

type Field = Float32Array;

export class Stone {
  readonly cut: Field;
  readonly ochre: Field;
  readonly lime: Field;
  private readonly du: number;
  private readonly dv: number;

  private readonly w: number;
  private readonly h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.du = w / WIDTH;
    this.dv = h / HEIGHT;
    this.cut = new Float32Array(w * h);
    this.ochre = new Float32Array(w * h);
    this.lime = new Float32Array(w * h);
  }

  /** The isolated bearer is measured in the plane of the close study. */
  pen(map: (p: Point) => Point = (p) => p): Incisions {
    const u = (x: number): number => (x + LEFT) * this.du;
    const v = (y: number): number => (y + TOP) * this.dv;
    return {
      line: (ps, width = 4, depth = .8) => { this.stroke(this.cut, ps.map(map), width, depth); },
      red: (ps, width = 3, opacity = .8) => { this.stroke(this.ochre, ps.map(map), width, opacity); },
      shape: (ps, depth = .8) => { this.fill(this.cut, ps.map(map), depth); },
      oval: (x, y, rx, ry, depth = .75) => {
        const [a, b] = map([x, y]);
        const cx = u(a), cy = v(b), dx = rx * this.du + .35, dy = ry * this.dv + .35;
        for (let j = Math.max(0, Math.floor(cy - dy)); j < Math.min(this.h, cy + dy); j++) {
          for (let i = Math.max(0, Math.floor(cx - dx)); i < Math.min(this.w, cx + dx); i++) {
            const r = ((i + .5 - cx) / dx) ** 2 + ((j + .5 - cy) / dy) ** 2;
            if (r < 1) this.cut[j * this.w + i] = depth * Math.min(1, 2 * (1 - r));
          }
        }
      },
    };
  }

  /** Darken the fracture faces and give each stone a small shift in tone. */
  block(points: readonly Point[], tone: number): void {
    const start = points[0];
    if (!start) return;
    this.fill(this.lime, points, tone);
    const boundary = [...points, start];
    this.stroke(this.cut, boundary, 10, .28);
    this.stroke(this.cut, boundary, 4, .85);
  }

  private fill(field: Field, points: readonly Point[], value: number): void {
    const xs: number[] = [];
    const x = points.map((q) => (q[0] + LEFT) * this.du), y = points.map((q) => (q[1] + TOP) * this.dv);
    for (let row = Math.max(0, Math.floor(Math.min(...y))); row < Math.min(this.h, Math.max(...y)); row++) {
      xs.length = 0;
      for (let i = 0; i < points.length; i++) {
        const j = (i + 1) % points.length;
        const a = y[i] ?? 0, b = y[j] ?? 0, h = row + .5;
        if ((a > h) === (b > h)) continue;
        const left = x[i] ?? 0;
        xs.push(left + ((x[j] ?? 0) - left) * (h - a) / (b - a));
      }
      xs.sort((a, b) => a - b);
      const at = row * this.w;
      for (let j = 1; j < xs.length; j += 2) {
        field.fill(value, at + Math.max(0, Math.ceil((xs[j - 1] ?? 0) - .5)), at + Math.min(this.w, Math.ceil((xs[j] ?? 0) - .5)));
      }
    }
  }

  /** Antialiased stroke with round ends. The deepest cut wins at each junction. */
  private stroke(field: Field, points: readonly Point[], width: number, strength: number): void {
    let before: Point | undefined;
    for (const after of points) {
      if (before) {
        const a = (before[0] + LEFT) * this.du, b = (before[1] + TOP) * this.dv;
        const dx = (after[0] - before[0]) * this.du, dy = (after[1] - before[1]) * this.dv;
        const length = Math.max(.00001, dx * dx + dy * dy);
        const r = .25 * width * (this.du + this.dv) + .52;
        const right = Math.min(this.w, a + Math.max(0, dx) + r), bottom = Math.min(this.h, b + Math.max(0, dy) + r);
        const left = Math.max(0, Math.floor(a + Math.min(0, dx) - r));
        for (let y = Math.max(0, Math.floor(b + Math.min(0, dy) - r)); y < bottom; y++) {
          const v = y + .5 - b;
          for (let x = left; x < right; x++) {
            const u = x + .5 - a;
            const t = Math.max(0, Math.min(1, (u * dx + v * dy) / length));
            const distance = Math.sqrt((u - dx * t) ** 2 + (v - dy * t) ** 2);
            if (distance >= r) continue;
            const at = y * this.w + x;
            const amount = strength * Math.min(1, r - distance);
            field[at] = strength > 0 ? Math.max(field[at] ?? 0, amount) : Math.min(field[at] ?? 0, amount);
          }
        }
      }
      before = after;
    }
  }
}
