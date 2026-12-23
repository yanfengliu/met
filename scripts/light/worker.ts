/**
 * One thread of the light bake (./bake.ts). It takes every n-th probe, sends rays out of it once, keeps what they met, and then for each bounce asks the last
 * result how much light those places get. Every random choice is seeded by the probe's own number, so the result does not depend on how many threads ran.
 */
import { parentPort, workerData } from 'node:worker_threads';

import type * as Daylight from '../../src/viewer/light/daylight.js';
import type * as FieldModule from '../../src/viewer/light/field.js';
import type { Grid } from '../../src/viewer/light/field.js';
import type { Lamp } from '../../src/model/lamps.js';
import type * as TracerModule from './tracer.js';
import type { TriangleSet } from './tracer.js';
import type { LightScene } from './scene.js';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const { Tracer, channel } = await load<typeof TracerModule>('./tracer.ts');
const { ClearSky, GROUND_ALBEDO, SUN_LIGHT } = await load<typeof Daylight>('../../src/viewer/light/daylight.ts');
const { FieldReader, PROBE_FLOATS, REACH } = await load<typeof FieldModule>('../../src/viewer/light/field.ts');

export interface Job {
  readonly set: TriangleSet;
  readonly toSun: readonly [number, number, number];
  readonly lamps: readonly Lamp[];
  readonly rooms: LightScene['rooms'];
  readonly grids: readonly Grid[];
  readonly open: readonly number[];
  readonly rays: number;
  /** More rays for the probes that need them. */
  readonly extra: number;
  readonly seed: number;
  readonly lampGain: number;
  /** Radiance of a gallery's ceiling, standing for its lamps and laylights, and of any other room's. */
  readonly ceilings: readonly [number, number, number];
  /** What daylight gains on its way through glass; see ./bake.ts. */
  readonly glassGain: number;
  readonly groundY: number;
  /** How far each probe's rays disagree: the standard error of its light, squared (./smooth.ts). */
  readonly doubt: Float32Array;
  /** Two copies of every probe's PROBE_FLOATS numbers, read and written in turn. */
  readonly buffers: readonly [Float32Array, Float32Array];
  readonly worker: number;
  readonly workers: number;
}

const job = workerData as Job;
const tracer = new Tracer(job.set);
const sky = new ClearSky(job.toSun);
const groundLight = sky.onGround();
const FAR = 600;

/** A small, fast generator (splitmix32), seeded per probe. */
class Random {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x9e3779b9) >>> 0;
    let z = this.state;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    return ((z ^ (z >>> 15)) >>> 0) / 2 ** 32;
  }
}

/**
 * `rays` even directions over the sphere (Fibonacci), the same for every probe: what error they leave then changes slowly from probe to probe, and does not show as grain.
 */
function evenly(rays: number, seed: number): Float32Array {
  const out = new Float32Array(rays * 3);
  const m = turn(new Random(seed));
  for (let i = 0; i < rays; i += 1) {
    const y = 1 - (2 * i + 1) / rays;
    const side = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const d = [side * Math.cos(a), y, side * Math.sin(a)];
    for (let k = 0; k < 3; k += 1) out[3 * i + k] = (m[3 * k] ?? 0) * (d[0] ?? 0) + (m[3 * k + 1] ?? 0) * (d[1] ?? 0) + (m[3 * k + 2] ?? 0) * (d[2] ?? 0);
  }
  return out;
}
const spread = evenly(job.rays, job.seed);
/** A sun patch on a floor is a small, bright thing in a dim room: a probe that sees one looks again with these, for sun and sky alone. */
const again = evenly(job.extra, job.seed + 1);
/** One ray that brings more than this part of a probe's light says that the rays are too few. */
const STRONG = 0.015;

function turn(random: Random): number[] {
  // A uniform random rotation (Shoemake).
  const u = random.next();
  const a = 2 * Math.PI * random.next();
  const b = 2 * Math.PI * random.next();
  const x = Math.sqrt(1 - u) * Math.sin(a);
  const y = Math.sqrt(1 - u) * Math.cos(a);
  const z = Math.sqrt(u) * Math.sin(b);
  const w = Math.sqrt(u) * Math.cos(b);
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}

interface Source { readonly x: number; readonly y: number; readonly z: number; readonly power: readonly [number, number, number]; readonly ax: number; readonly ay: number; readonly az: number; readonly cone: number; readonly near: number }

const sources: readonly Source[] = job.lamps.map((lamp) => {
  const n = parseInt(lamp.colour.slice(1), 16);
  const linear = [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  const bright = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  const cone = lamp.aim === undefined ? -1 : Math.cos(lamp.angle ?? 0.6);
  // Candelas from lumens over the solid angle lit; one unit is 10,000 lux.
  const candela = lamp.lumens / (2 * Math.PI * (1 - cone)) / 10_000 * job.lampGain;
  const to = lamp.aim ?? [lamp.x, lamp.y - 1, lamp.z];
  const d = Math.hypot(to[0] - lamp.x, to[1] - lamp.y, to[2] - lamp.z) || 1;
  return {
    x: lamp.x, y: lamp.y, z: lamp.z, power: [candela * linear[0] / bright, candela * linear[1] / bright, candela * linear[2] / bright],
    ax: (to[0] - lamp.x) / d, ay: (to[1] - lamp.y) / d, az: (to[2] - lamp.z) / d, cone, near: Math.max(0.3, lamp.radius * 2),
  };
});

const lampWeights = new Float32Array(sources.length);
const lit = new Float32Array(3);

/** How much of a source reaches (x, y, z), before walls: its share square to the beam. */
function reach(s: Source, x: number, y: number, z: number): { d: number; dx: number; dy: number; dz: number; at: number } {
  const dx = s.x - x;
  const dy = s.y - y;
  const dz = s.z - z;
  const d = Math.max(1e-3, Math.hypot(dx, dy, dz));
  const u = 1 / d;
  let at = 1 / Math.max(d * d, s.near * s.near);
  if (s.cone > -1) {
    const c = -(dx * s.ax + dy * s.ay + dz * s.az) * u;
    const t = Math.min(1, Math.max(0, (c - s.cone) / Math.max(0.02, (1 - s.cone) * 0.35)));
    at *= t * t * (3 - 2 * t);
  }
  return { d, dx: dx * u, dy: dy * u, dz: dz * u, at };
}

/** Lamp light on a surface, over pi, into `lit`; with many lamps in reach, three drawn by how much each could give. */
function lampLight(x: number, y: number, z: number, nx: number, ny: number, nz: number, random: Random): void {
  lit.fill(0);
  let total = 0;
  let count = 0;
  sources.forEach((s, i) => {
    const r = reach(s, x, y, z);
    const cosine = r.dx * nx + r.dy * ny + r.dz * nz;
    const w = cosine > 0 && r.d < 60 ? r.at * cosine * s.power[1] : 0;
    lampWeights[i] = w;
    if (w > 0) count += 1;
    total += w;
  });
  if (total <= 0) return;
  const one = (i: number, scale: number): void => {
    const s = sources[i];
    if (s === undefined) return;
    const r = reach(s, x, y, z);
    if (!tracer.clear(x, y, z, r.dx, r.dy, r.dz, r.d - s.near * 0.75)) return;
    const e = (r.at * Math.max(0, r.dx * nx + r.dy * ny + r.dz * nz) * scale) / Math.PI;
    for (let c = 0; c < 3; c += 1) lit[c] = (lit[c] ?? 0) + e * (s.power[c] ?? 0) * (tracer.tint[c] ?? 0);
  };
  if (count <= 3) {
    sources.forEach((_, i) => { if ((lampWeights[i] ?? 0) > 0) one(i, 1); });
    return;
  }
  for (let k = 0; k < 3; k += 1) {
    let pick = random.next() * total;
    for (let i = 0; i < sources.length; i += 1) {
      const w = lampWeights[i] ?? 0;
      pick -= w;
      if (w > 0 && pick <= 0) {
        one(i, total / w / 3);
        break;
      }
    }
  }
}

/** The room over whose floor (x, z) lies and whose ceiling y could be: 1 a gallery, 2 another room, 0 none. */
function roomAt(x: number, y: number, z: number): number {
  const { rooms } = job;
  const i = Math.floor((x - rooms.minX) / rooms.cell);
  const j = Math.floor((z - rooms.minZ) / rooms.cell);
  if (i < 0 || j < 0 || i >= rooms.width || j >= rooms.depth) return 0;
  for (const floor of rooms.floors) {
    if (y < floor.level + 2.3 || y > floor.level + 14) continue;
    const kind = floor.cells[i + rooms.width * j] ?? 0;
    if (kind !== 0) return kind;
  }
  return 0;
}

const starts: number[] = [];
let total = 0;
for (const grid of job.grids) {
  starts.push(total);
  total += grid.size[0] * grid.size[1] * grid.size[2];
}

/** Whether a finer grid answers for every point this probe could: the page never reads it, so it is not traced. */
function covered(index: number): boolean {
  const [x, y, z, grid] = probeAt(index);
  const p = [x, y, z];
  return job.grids.slice(0, job.grids.indexOf(grid)).some((finer) => p.every((v, a) => {
    const margin = (finer.spacing[a] ?? 1) + (grid.spacing[a] ?? 1);
    const from = v - (finer.origin[a] ?? 0);
    return from > margin && (finer.spacing[a] ?? 1) * ((finer.size[a] ?? 1) - 1) - from > margin;
  }));
}

const mine: number[] = [];
for (let i = job.worker; i < total; i += job.workers) if (!covered(i)) mine.push(i);

/** What the rays of this thread's probes met: place, facing (in 127ths), reflectance on the way back, and which ray it was. */
const capacity = mine.length * job.rays;
const places = new Float32Array(capacity * 3);
const facings = new Int8Array(capacity * 3);
const backs = new Uint8Array(capacity * 3);
const which = new Uint16Array(capacity);
const firsts = new Uint32Array(mine.length + 1);
/** Light that needs no bounce beyond the first surface: mean and mean times direction, per colour. */
const fixed = new Float32Array(mine.length * 12);
const reaches = new Float32Array(mine.length * 6);
/** The part of a probe's doubt that no bounce changes. */
const firstDoubt = new Float32Array(mine.length);
let kept = 0;

function probeAt(index: number): [number, number, number, Grid] {
  let g = job.grids.length - 1;
  while (g > 0 && index < (starts[g] ?? 0)) g -= 1;
  const grid = job.grids[g];
  if (grid === undefined) throw new Error('light worker: a probe outside every grid.');
  const local = index - (starts[g] ?? 0);
  const [nx, ny] = grid.size;
  return [
    grid.origin[0] + grid.spacing[0] * (local % nx),
    grid.origin[1] + grid.spacing[1] * (Math.floor(local / nx) % ny),
    grid.origin[2] + grid.spacing[2] * Math.floor(local / (nx * ny)),
    grid,
  ];
}

const AXES = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]] as const;

/** How far a probe sees along each axis, in grid steps: the middle one of five rays side by side, so that a thin post does not count as a wall. */
function look(slot: number, x: number, y: number, z: number, grid: Grid): void {
  AXES.forEach(([ax, ay, az], i) => {
    const step = Math.abs(ax) * grid.spacing[0] + Math.abs(ay) * grid.spacing[1] + Math.abs(az) * grid.spacing[2];
    const found: number[] = [];
    for (let k = 0; k < 5; k += 1) {
      const a = k === 0 ? 0 : (k & 1 ? 1 : -1) * 0.22;
      const b = k === 0 ? 0 : (k > 2 ? 1 : -1) * 0.22;
      const ox = x + (ax === 0 ? a : 0) * grid.spacing[0];
      const oy = y + (ay === 0 ? (ax === 0 ? b : a) : 0) * grid.spacing[1];
      const oz = z + (az === 0 ? b : 0) * grid.spacing[2];
      const hit = tracer.first(ox, oy, oz, ax, ay, az, step * REACH);
      found.push(hit === -1 ? REACH : tracer.side < 0 && (job.set.words[hit] ?? 0) >>> 24 === 0 ? 0 : tracer.t / step);
    }
    found.sort((p, q) => p - q);
    reaches[slot * 6 + i] = found[2] ?? 0;
  });
}

function gather(slot: number, index: number): void {
  const [x, y, z, grid] = probeAt(index);
  const random = new Random(Math.imul(index + 1, 0x9e3779b1) ^ job.seed);
  firsts[slot] = kept;
  const at = slot * 12;
  const put = (r: number, g: number, b: number, dx: number, dy: number, dz: number, share: number): void => {
    [r, g, b].forEach((v, c) => {
      const e = v * share;
      fixed[at + 4 * c] = (fixed[at + 4 * c] ?? 0) + e;
      fixed[at + 4 * c + 1] = (fixed[at + 4 * c + 1] ?? 0) + e * dx;
      fixed[at + 4 * c + 2] = (fixed[at + 4 * c + 2] ?? 0) + e * dy;
      fixed[at + 4 * c + 3] = (fixed[at + 4 * c + 3] ?? 0) + e * dz;
    });
  };
  // Sun and sky, summed over every ray sent; the rest over the first ones.
  const bright = new Float64Array(12);
  let squares = 0;
  let peak = 0;
  const shine = (r: number, g: number, b: number, dx: number, dy: number, dz: number): void => {
    [r, g, b].forEach((v, c) => {
      bright[4 * c] = (bright[4 * c] ?? 0) + v;
      bright[4 * c + 1] = (bright[4 * c + 1] ?? 0) + v * dx;
      bright[4 * c + 2] = (bright[4 * c + 2] ?? 0) + v * dy;
      bright[4 * c + 3] = (bright[4 * c + 3] ?? 0) + v * dz;
    });
    peak = Math.max(peak, g);
    squares += g * g;
  };
  const share = 1 / job.rays;
  let sent = job.rays;
  let inside = 0;
  let solid = 0;
  for (let i = 0; i < sent; i += 1) {
    if (i === job.rays - 1 && sent === job.rays && job.extra > 0 && inside < 0.25 * job.rays && peak > STRONG * (bright[4] ?? 0)) sent += job.extra;
    const more = i - job.rays;
    const from = more < 0 ? spread : again;
    const at3 = 3 * (more < 0 ? i : more);
    const dx = from[at3] ?? 0;
    const dy = from[at3 + 1] ?? 0;
    const dz = from[at3 + 2] ?? 0;
    const hit = tracer.first(x, y, z, dx, dy, dz, FAR);
    const t0 = tracer.tint[0] ?? 0;
    const t1 = tracer.tint[1] ?? 0;
    const t2 = tracer.tint[2] ?? 0;
    const gain = t0 < 1 || t1 < 1 ? job.glassGain : 1;
    if (hit === -1) {
      if (dy >= 0) {
        const c = sky.mean(dx, dy, dz);
        shine(c[0] * t0 * gain, c[1] * t1 * gain, c[2] * t2 * gain, dx, dy, dz);
      } else {
        const k = gain / Math.PI;
        shine(groundLight[0] * GROUND_ALBEDO[0] * k * t0, groundLight[1] * GROUND_ALBEDO[1] * k * t1, groundLight[2] * GROUND_ALBEDO[2] * k * t2, dx, dy, dz);
      }
      continue;
    }
    const w = job.set.words[hit] ?? 0;
    const sheet = w >>> 24 === 1;
    if (more < 0) solid += 1;
    if (tracer.side < 0 && !sheet) {
      if (more < 0) inside += 1;
      continue;
    }
    const { triangles } = job.set;
    const e = hit * 9;
    const ax = triangles[e + 3] ?? 0;
    const ay = triangles[e + 4] ?? 0;
    const az = triangles[e + 5] ?? 0;
    const bx = triangles[e + 6] ?? 0;
    const by = triangles[e + 7] ?? 0;
    const bz = triangles[e + 8] ?? 0;
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const n = (tracer.side < 0 ? -1 : 1) / Math.max(1e-20, Math.hypot(nx, ny, nz));
    nx *= n;
    ny *= n;
    nz *= n;
    const px = x + dx * tracer.t + nx * 2e-3;
    const py = y + dy * tracer.t + ny * 2e-3;
    const pz = z + dz * tracer.t + nz * 2e-3;
    const r = channel(w, 16) * t0 * gain;
    const g = channel(w, 8) * t1 * gain;
    const b = channel(w, 0) * t2 * gain;
    const cosine = nx * job.toSun[0] + ny * job.toSun[1] + nz * job.toSun[2];
    if (cosine > 0 && tracer.clear(px, py, pz, job.toSun[0], job.toSun[1], job.toSun[2], FAR)) {
      const e = cosine / Math.PI;
      shine(SUN_LIGHT[0] * e * (tracer.tint[0] ?? 0) * r, SUN_LIGHT[1] * e * (tracer.tint[1] ?? 0) * g, SUN_LIGHT[2] * e * (tracer.tint[2] ?? 0) * b, dx, dy, dz);
    }
    if (more >= 0) continue;
    lampLight(px, py, pz, nx, ny, nz, random);
    put((lit[0] ?? 0) * r, (lit[1] ?? 0) * g, (lit[2] ?? 0) * b, dx, dy, dz, share);
    if (ny < -0.6) {
      const room = roomAt(px, py, pz);
      if (room !== 0) {
        const glow = room === 1 ? 1 : 0.6;
        put(job.ceilings[0] * glow * t0, job.ceilings[1] * glow * t1, job.ceilings[2] * glow * t2, dx, dy, dz, share);
      }
    }
    const k = kept * 3;
    places[k] = px;
    places[k + 1] = py;
    places[k + 2] = pz;
    facings[k] = Math.round(nx * 127);
    facings[k + 1] = Math.round(ny * 127);
    facings[k + 2] = Math.round(nz * 127);
    backs[k] = Math.min(255, Math.round(Math.sqrt(r / 8) * 255));
    backs[k + 1] = Math.min(255, Math.round(Math.sqrt(g / 8) * 255));
    backs[k + 2] = Math.min(255, Math.round(Math.sqrt(b / 8) * 255));
    which[kept] = i;
    kept += 1;
  }
  for (let c = 0; c < 12; c += 1) fixed[at + c] = (fixed[at + c] ?? 0) + (bright[c] ?? 0) / sent;
  firstDoubt[slot] = Math.max(0, squares / sent - ((bright[4] ?? 0) / sent) ** 2) / sent;
  // The lamps themselves, seen from the probe.
  for (const s of sources) {
    const r = reach(s, x, y, z);
    if (r.d > 60 || r.at <= 0) continue;
    if (!tracer.clear(x, y, z, r.dx, r.dy, r.dz, r.d - s.near * 0.75)) continue;
    const e = r.at / (4 * Math.PI);
    put(s.power[0] * e * (tracer.tint[0] ?? 0), s.power[1] * e * (tracer.tint[1] ?? 0), s.power[2] * e * (tracer.tint[2] ?? 0), r.dx, r.dy, r.dz, 1);
  }
  if (inside > 0.25 * job.rays && inside > 0.35 * solid) reaches.fill(0, slot * 6, slot * 6 + 6);
  else look(slot, x, y, z, grid);
}

/** One more bounce: the fixed light, and what each place met sends back of the light the last result says it gets. */
function bounce(from: Float32Array, to: Float32Array, first: boolean): number {
  const reader = new FieldReader(job.grids, from, job.open);
  const e = new Float32Array(3);
  const sum = new Float32Array(12);
  let change = 0;
  mine.forEach((index, slot) => {
    for (let c = 0; c < 12; c += 1) sum[c] = fixed[slot * 12 + c] ?? 0;
    let back1 = 0;
    let back2 = 0;
    if (!first) {
      for (let h = firsts[slot] ?? 0; h < (firsts[slot + 1] ?? 0); h += 1) {
        const k = h * 3;
        const d = (which[h] ?? 0) * 3;
        reader.irradiance(places[k] ?? 0, places[k + 1] ?? 0, places[k + 2] ?? 0, (facings[k] ?? 0) / 127, (facings[k + 1] ?? 0) / 127, (facings[k + 2] ?? 0) / 127, e);
        for (let c = 0; c < 3; c += 1) {
          const back = (backs[k + c] ?? 0) / 255;
          const v = ((e[c] ?? 0) * back * back * 8) / job.rays;
          if (c === 1) {
            back1 += v;
            back2 += v * v;
          }
          sum[4 * c] = (sum[4 * c] ?? 0) + v;
          sum[4 * c + 1] = (sum[4 * c + 1] ?? 0) + v * (spread[d] ?? 0);
          sum[4 * c + 2] = (sum[4 * c + 2] ?? 0) + v * (spread[d + 1] ?? 0);
          sum[4 * c + 3] = (sum[4 * c + 3] ?? 0) + v * (spread[d + 2] ?? 0);
        }
      }
    }
    job.doubt[index] = (firstDoubt[slot] ?? 0) + Math.max(0, back2 - (back1 * back1) / job.rays);
    const at = index * PROBE_FLOATS;
    for (let c = 0; c < 3; c += 1) {
      const mean = sum[4 * c] ?? 0;
      change += Math.abs(mean - (from[at + 4 * c] ?? 0));
      to[at + 4 * c] = mean;
      for (let a = 1; a < 4; a += 1) to[at + 4 * c + a] = mean > 1e-9 ? (sum[4 * c + a] ?? 0) / mean : 0;
    }
    for (let i = 0; i < 6; i += 1) to[at + 12 + i] = reaches[slot * 6 + i] ?? 0;
  });
  return change;
}

const port = parentPort;
if (port === null) throw new Error('light worker: started without a parent.');
port.on('message', (message: { readonly pass: number }) => {
  const { pass } = message;
  if (pass === -1) {
    mine.forEach((index, slot) => { gather(slot, index); });
    firsts[mine.length] = kept;
    bounce(job.buffers[1], job.buffers[0], true);
    port.postMessage({ rays: tracer.rays, kept });
    return;
  }
  const change = bounce(job.buffers[pass & 1] ?? job.buffers[0], job.buffers[(pass + 1) & 1] ?? job.buffers[1], false);
  port.postMessage({ change });
});
