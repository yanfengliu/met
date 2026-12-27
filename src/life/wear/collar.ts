/** Collars, hoods and buttons: laid on a garment after it has settled, so they follow its shoulders whatever way it hangs. */
import type { V3 } from '../rig/skeleton.js';
import type { Hold } from '../rig/weights.js';
import type { Hit } from '../body/tube.js';
import { valueNoise } from '../../model/lib/organic.js';
import type { MeshBuilder } from '../draw/mesh.js';
import type { Solid } from './cloth.js';
import { lerp, smooth } from './cut.js';
import { sampler } from './finish.js';
import { RING } from './top.js';
import type { Hung } from './top.js';
import { ribbon, unit } from './trim.js';

const add = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

/** Reads the settled yoke by the place on the ring and the metres below the neckline. */
export class Shoulders {
  private readonly place: (row: number, col: number, into: Float64Array) => void;
  private readonly faces: (row: number, col: number, into: Float64Array) => void;
  private readonly p = new Float64Array(3);

  constructor(private readonly hung: Hung, n: Float64Array, private readonly solids: readonly Solid[]) {
    this.place = sampler(hung.yoke, hung.x);
    this.faces = sampler(hung.yoke, n);
  }

  private read(from: (row: number, col: number, into: Float64Array) => void, row: number, ring: number): V3 {
    from(row, this.hung.yokeAt(ring), this.p);
    return [this.p[0] ?? 0, this.p[1] ?? 0, this.p[2] ?? 0];
  }

  /** A point `d` metres below the neckline and `off` metres over the cloth. */
  at(ring: number, d: number, off: number): V3 {
    const a = this.read(this.place, 0, ring), b = this.read(this.place, 3, ring), row = Math.min(11.5, (3 * d) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    return add(this.read(this.place, row, ring), unit(this.read(this.faces, row, ring)), off);
  }

  /** Straight up along the neck from the neckline, and away from it. */
  frame(ring: number): { readonly base: V3; readonly up: V3; readonly away: V3 } {
    const base = this.at(ring, 0, 0), below = this.at(ring, 0.02, 0);
    const up = unit(add([base[0] - below[0], base[1] - below[1], base[2] - below[2]], [0, 1, 0], 0.03));
    return { base, up, away: unit([base[0], 0, base[2] + 0.016]) };
  }

  /** Keeps a point off the neck and the shoulders. */
  clear(q: V3, gap: number): V3 {
    const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
    let r = q;
    for (const s of this.solids) {
      s.hit(r[0], r[1], r[2], hit);
      if (hit.d < gap) r = [r[0] + hit.nx * (gap - hit.d), r[1] + hit.ny * (gap - hit.d), r[2] + hit.nz * (gap - hit.d)];
    }
    return r;
  }
}

export interface CollarCut {
  /** Metres: height of the stand behind the neck and at its ends, then the fall of the leaf behind and at its points. */
  readonly stand: readonly [back: number, ends: number];
  readonly leaf: readonly [back: number, points: number];
  /** Where the ends sit, in columns from the middle of the front, and how many columns the points lean away from it. */
  readonly from: number;
  readonly lean: number;
  /** How far the leaf stands off the shoulders. */
  readonly thick: number;
  /** Lapels: they run out to a point where the coat closes, and not end in the air at `from`. */
  readonly lapels?: boolean;
}

interface Sewn {
  readonly slot: number;
  readonly sheet: number;
  readonly hold: (p: V3) => Hold;
  /** Where on the garment's sheet the print lies `d` metres below the neckline. */
  readonly print?: (ring: number, d: number) => readonly [number, number];
}

const COLS = 48;
/** More of them for each lapel, below the collar's end. */
const POINT = 4;

/** A stand round the neck and a leaf that folds over it onto the shoulders. */
export function collar(out: MeshBuilder, on: Shoulders, cut: CollarCut, o: Sewn, step: number): void {
  const rows: V3[][] = Array.from({ length: 11 }, () => []), more = cut.lapels === true ? POINT : 0, rings: number[] = [];
  for (let c = -more; c <= COLS + more; c++) {
    // How much of the collar is left: all of it up to its end, and less and less from there to where the coat closes.
    const t = Math.min(1, Math.max(0, c / COLS)), left = more === 0 ? 1 : 1 - Math.max(0, -c, c - COLS) / more, end = Math.abs(2 * t - 1), sign = t < 0.5 ? 1 : -1, ring = cut.from + (RING - 2 * cut.from) * t - sign * cut.from * (1 - left);
    rings.push(ring);
    const stand = (cut.stand[0] + (cut.stand[1] - cut.stand[0]) * smooth(0.3, 1, end)) * left, leaf = (cut.leaf[0] + (cut.leaf[1] - cut.leaf[0]) * smooth(0.5, 1, end) ** 1.4) * left;
    const { base, up, away } = on.frame(ring), thick = cut.thick * (0.4 + 0.6 * left), lean = (d: number): number => ring + sign * cut.lean * smooth(0.7, 1, end) * d * left;
    const rise = (h: number, off: number, gap: number): V3 => on.clear(add(add(base, up, h), away, off - h * 0.12), gap);
    const past = Math.max(0.006, leaf - stand);
    const line: V3[] = [
      rise(-0.004, 0.0005, 0.003), rise(stand * 0.5, 0.0005, 0.0035), rise(stand, 0.0015, 0.004), rise(stand + thick * 0.8, 0.003 + thick * 0.5, 0.006),
      rise(stand * 0.8, 0.005 + thick, 0.008), rise(stand * 0.25, 0.007 + thick, 0.01),
      on.at(lean(0.3), past * 0.2, 0.003 + thick), on.at(lean(0.55), past * 0.48, 0.002 + thick), on.at(lean(0.8), past * 0.76, 0.001 + thick),
      on.at(lean(1), past, 0.0005 + thick), on.at(lean(0.97), past * 0.95, -0.001),
    ];
    // The very end is all but one point on the cloth: a true point would have no facing and be drawn black.
    line.forEach((q, i) => rows[i]?.push(left > 0 ? q : on.at(ring, 0.001 + 0.0006 * i, 0.0012)));
  }
  const holds = (rows[0] ?? []).map(o.hold), print = o.print;
  // The leaf shows the cloth of the shoulders again, a little lower down.
  const from = [0.05, 0.035, 0.02, 0.01, 0.02, 0.035, 0.045, 0.055, 0.07, 0.085, 0.085];
  ribbon(out, rows, false, false, { slot: o.slot, sheet: o.sheet, ...(print === undefined ? {} : { print: (i: number, j: number) => print(rings[j] ?? 0, 0.02 + (from[i] ?? 0) * 0.8) }), hold: (_i, j) => holds[Math.min(holds.length - 1, Math.max(0, j))] ?? o.hold([0, 1.4, 0]), shade: (i) => [0.4, 0.5, 0.7, 0.95, 1, 1, 1, 1, 1, 0.9, 0.4][i] ?? 1 }, step);
}

/** A hood that lies on the back: cloth that rises round the neck, rolls over and hangs in a pouch between the shoulder blades. */
export function hood(out: MeshBuilder, on: Shoulders, o: Sewn & { readonly seed: number }, step: number): void {
  const rows: V3[][] = Array.from({ length: 17 }, () => []), from = 3;
  for (let c = 0; c <= COLS; c++) {
    const t = c / COLS, end = Math.abs(2 * t - 1), ring = from + (RING - 2 * from) * t;
    // How far down the back this column falls: a rounded point between the shoulder blades.
    const { base, up, away } = on.frame(ring), back = Math.cos(Math.min(1, end / 0.58) * Math.PI * 0.5) ** 0.8, ends = 1 - smooth(0.7, 1, end);
    const high = 0.012 + 0.02 * ends, fall = 0.03 + 0.045 * ends + 0.115 * back, puff = 0.005 + 0.011 * ends + 0.014 * back;
    const fold = (k: number): number => (valueNoise(t * 7 + 3, k * 0.4, 0, o.seed) + 0.7 * valueNoise(t * 17, k * 0.5, 4, o.seed) - 0.85) * 0.017 * (0.25 + ends);
    rows.forEach((row, k) => {
      if (k < 3) row.push(on.clear(add(add(base, up, high * (k / 3)), away, 0.004 + 0.005 * k), 0.005));
      else if (k < 6) {
        const a = ((k - 3) / 2) * Math.PI * 0.75;
        row.push(on.clear(add(add(base, up, high + puff * 0.7 * Math.sin(a) + fold(k) * 0.4), away, 0.014 + puff * (1 - Math.cos(a)) * 0.9), 0.012));
      } else {
        const u = Math.min(1, (k - 6) / 8), stands = Math.max(0.006, 0.003 + puff * 1.5 * Math.sin(Math.PI * (0.3 + 0.55 * u)) ** 0.8 + fold(k) * Math.min(1, (1 - u) * 3));
        // The pouch is full to its lower edge, turns in there and goes well under the cloth it lies on: so the edge is a clean line however coarse the two meshes are.
        const low = k < 15 ? on.at(ring, fall * u, stands) : k === 15 ? on.at(ring, fall + stands * 0.25, stands * 0.35) : on.at(ring, fall - 0.004, -0.014);
        // The roll comes down onto the shoulders within the first rows.
        const start = add(add(base, up, high * 0.55 - 0.02 * u), away, 0.02 + puff * 1.6);
        row.push(lerp(start, low, smooth(-0.12, 0.34, u)));
      }
    });
  }
  const holds = (rows[7] ?? []).map(o.hold);
  ribbon(out, rows, false, false, { slot: o.slot, sheet: o.sheet, hold: (_i, j) => holds[Math.min(COLS, Math.max(0, j))] ?? o.hold([0, 1.4, 0]), shade: (i) => [0.35, 0.4, 0.55, 0.8, 0.95, 1, 0.97, 0.97, 1, 1, 1, 1, 1, 0.95, 0.85, 0.6, 0.4][i] ?? 1 }, step);
}

/** Small round buttons that stand on the cloth. */
export function button(out: MeshBuilder, p: V3, n: V3, r: number, hold: Hold, slot: number, sheet: number): void {
  const f = unit(n), a = unit([f[2], 0, -f[0]]), b: V3 = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
  const rows: V3[][] = [[r, 0], [r, 0.0022], [r * 0.86, 0.003], [r * 0.7, 0.0023], [0.0002, 0.0023]].map(([out2 = 0, up = 0]) => Array.from({ length: 10 }, (_, i) => {
    const t = (i / 10) * 2 * Math.PI;
    return add(add(add(p, a, Math.cos(t) * out2), b, Math.sin(t) * out2), f, up);
  }));
  ribbon(out, rows, true, true, { slot, sheet, second: true, hold: () => hold, shade: (i) => (i === 0 ? 0.6 : 1) }, 1);
}
