/** Surface response to the falling water. A damped linear wave model for
 * short rings, with a single representative phase speed. No-flux boundaries
 * follow the curb and the two cylindrical piers. This does not attempt a
 * three-dimensional simulation of turbulent mixing below the surface. */
import { Vector3 } from 'three';
import { COURT_POOL, DUCK_BASE, FROG_BASE, POOL_CAP_LIP } from './plan.js';
import { GRAVITY, packet, parcelAt, POOL_START } from './fountain-flow.js';
import type { Jet } from './fountain-flow.js';

const cells = 194;
const rows = 436;
const x0 = COURT_POOL.minX + .3, z0 = COURT_POOL.minZ + .3;
const width = COURT_POOL.maxX - .3 - x0, length = COURT_POOL.maxZ - .3 - z0;
export const BASIN = { x0, z0, width, length, cells, rows } as const;
const hx = width / cells, hz = length / rows;
export const RIPPLE_HZ = 120;
/** Phase speed at a wavelength of about 76 mm in deep water. */
const speed = .354;
const qx = (speed / (RIPPLE_HZ * hx)) ** 2, qz = (speed / (RIPPLE_HZ * hz)) ** 2;
const drag = Math.exp(-1.31 / RIPPLE_HZ);
const start = Math.round(POOL_START * RIPPLE_HZ);

function wet(i: number, j: number): boolean {
  const x = x0 + (i + .5) * hx, z = z0 + (j + .5) * hz;
  return Math.hypot(x - FROG_BASE.x, z - FROG_BASE.z) > FROG_BASE.radius - POOL_CAP_LIP
    && Math.hypot(x - DUCK_BASE.x, z - DUCK_BASE.z) > DUCK_BASE.radius - POOL_CAP_LIP;
}

/** One neighbour for each face. At a wall reflect the value at the wet
 * cell. Each internal exchange is equal and opposite for its two cells. */
function connect(): Int32Array {
  const grid = new Int32Array(4 * cells * rows);
  const mask = Uint8Array.from({ length: cells * rows }, (_, k) => +wet(k % cells, Math.floor(k / cells)));
  for (let k = 0; k < mask.length; k++) {
    grid[4 * k] = mask[k] && k % cells && mask[k - 1] ? k - 1 : k;
    grid[4 * k + 1] = mask[k] && (k + 1) % cells && mask[k + 1] ? k + 1 : k;
    grid[4 * k + 2] = mask[k] && mask[k - cells] ? k - cells : k;
    grid[4 * k + 3] = mask[k] && mask[k + cells] ? k + cells : k;
  }
  return grid;
}

export class PoolWaves {
  private readonly links = connect();
  private surface = new Float32Array(cells * rows);
  private previous = new Float32Array(cells * rows);
  private readonly hit = new Vector3();
  private tick = start;
  private elapsed = 0;
  private readonly cursor: number[] = [];
  readonly pixels = new Uint8ClampedArray(cells * rows * 4);

  constructor(readonly jets: readonly Jet[]) {
    this.reset();
  }

  /** Begin with two seconds of preceding impacts, including the water
   * already in flight. The clock advances only by explicit calls to step. */
  reset(): void {
    this.surface.fill(0);
    this.previous.fill(0);
    this.elapsed = 0;
    this.tick = start - 2 * RIPPLE_HZ;
    for (const [i, jet] of this.jets.entries()) {
      const t = this.time - jet.flight;
      let j = 2 * (Math.floor(t / jet.period) - 1);
      while (packet(jet, j).time <= t) j++;
      this.cursor[i] = j;
    }
    while (this.tick < start) this.once();
  }

  get time(): number {
    return this.tick / RIPPLE_HZ;
  }

  get heights(): Readonly<Float32Array> {
    return this.surface;
  }

  step(seconds: number): boolean {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 2) throw new RangeError('Expected a water step between zero and two seconds');
    this.elapsed += seconds;
    const end = start + Math.floor(this.elapsed * RIPPLE_HZ + 1e-8);
    if (this.tick >= end) return false;
    while (this.tick < end) this.once();
    return true;
  }

  /** Submerge the centre and displace equal water into the surrounding
   * annulus. Scatter a fraction of each drop's downward momentum, before
   * the following step propagates it outwards. */
  private strike(k: number, impulse: number): void {
    const a = this.surface;
    if (this.links[4 * k] === k && this.links[4 * k + 1] === k) return;
    a[k] = (a[k] ?? 0) - impulse;
    for (const d of [-2 * cells - 2, -3 * cells, -2 * cells + 2, -3, 3, 2 * cells - 2, 3 * cells, 2 * cells + 2]) {
      const l = k + d;
      const target = this.links[4 * l] === l && this.links[4 * l + 1] === l ? k : l;
      a[target] = (a[target] ?? 0) + impulse / 8;
    }
  }

  private once(): void {
    this.tick++;
    const a = this.surface, b = this.previous, f = this.links;
    for (let k = 0; k < a.length; k++) {
      const h = a[k] ?? 0;
      const dx = (a[f[4 * k] ?? k] ?? h) + (a[f[4 * k + 1] ?? k] ?? h) - 2 * h;
      const dz = (a[f[4 * k + 2] ?? k] ?? h) + (a[f[4 * k + 3] ?? k] ?? h) - 2 * h;
      b[k] = h + drag * (h - (b[k] ?? 0)) + qx * dx + qz * dz;
    }
    this.previous = a;
    this.surface = b;
    for (const [i, jet] of this.jets.entries()) {
      let j = this.cursor[i] ?? 0;
      for (;;) {
        const drop = packet(jet, j);
        if (drop.time + jet.flight > this.time) break;
        const p = parcelAt(jet, drop, jet.flight, this.hit);
        const x = (p.x - x0) / hx - .5, z = (p.z - z0) / hz - .5;
        const u = Math.floor(x), v = Math.floor(z);
        const k = v * cells + u;
        // Assume 44% of normal momentum goes into the upper 50 mm.
        const momentum = (4 * Math.PI / 3) * drop.radius ** 3 * (GRAVITY * jet.flight - jet.velocity.y);
        const amount = .44 * momentum / (.05 * hx * hz * RIPPLE_HZ);
        this.strike(k, amount * (1 - x + u) * (1 - z + v));
        this.strike(k + 1, amount * (x - u) * (1 - z + v));
        this.strike(k + cells, amount * (1 - x + u) * (z - v));
        this.strike(k + cells + 1, amount * (x - u) * (z - v));
        j++;
      }
      this.cursor[i] = j;
    }
  }

  /** Filterable slopes per metre, water height and local agitation. */
  pack(): Uint8ClampedArray {
    const a = this.surface, b = this.previous, f = this.links, out = this.pixels;
    for (let k = 0; k < a.length; k++) {
      const h = a[k] ?? 0;
      const sx = ((a[f[4 * k + 1] ?? k] ?? h) - (a[f[4 * k] ?? k] ?? h)) / (2 * hx);
      const sz = ((a[f[4 * k + 3] ?? k] ?? h) - (a[f[4 * k + 2] ?? k] ?? h)) / (2 * hz);
      out[4 * k] = 128 + 760 * sx;
      out[4 * k + 1] = 128 + 760 * sz;
      out[4 * k + 2] = 128 + 18000 * h;
      out[4 * k + 3] = 180000 * Math.abs(h - (b[k] ?? 0));
    }
    return out;
  }
}
