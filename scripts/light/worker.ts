/**
 * One thread of the light bake (./bake.ts). It takes every n-th probe, sends rays out of it once, keeps what they met, and then for each bounce asks the last
 * result how much light those places get. Every random choice is seeded by the probe's own number, so the result does not depend on how many threads ran.
 */
import { parentPort, workerData } from 'node:worker_threads';

import type * as Daylight from '../../src/viewer/light/daylight.js';
import type * as FieldModule from '../../src/viewer/light/field.js';
import type { Grid } from '../../src/viewer/light/field.js';
import type { Lamp } from '../../src/model/lamps.js';
import type * as LampsModule from './lamp-light.js';
import type * as RandomModule from './random.js';
import type * as SightModule from './sight.js';
import type * as TracerModule from './tracer.js';
import type { TriangleSet } from './tracer.js';
import type { LightScene } from './scene.js';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const { KIND, Tracer, channel } = await load<typeof TracerModule>('./tracer.ts');
const { Random, evenly } = await load<typeof RandomModule>('./random.ts');
const { LampLight } = await load<typeof LampsModule>('./lamp-light.ts');
const { Views, fitBox } = await load<typeof SightModule>('./sight.ts');
const { ClearSky, GROUND_ALBEDO, SUN_LIGHT } = await load<typeof Daylight>('../../src/viewer/light/daylight.ts');
const { FieldReader, LIFT, PROBE_FLOATS, REACH } = await load<typeof FieldModule>('../../src/viewer/light/field.ts');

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
  /** Radiance of a laylight with the day behind it. */
  readonly diffuser: readonly [number, number, number];
  /** Whether each probe's box of sight is fitted (./sight.ts); left out only to measure what that does. */
  readonly fit: boolean;
  /** What daylight gains on its way through glass; see ./bake.ts. */
  readonly glassGain: number;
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
const groundGlow = sky.onGround().map((v, k) => (v * (GROUND_ALBEDO[k] ?? 0)) / Math.PI);
const FAR = 600;

/** The same directions for every probe: what error they leave then changes slowly from probe to probe, and does not show as grain. */
const spread = evenly(job.rays, job.seed);
/** A sun patch on a floor is a small, bright thing in a dim room: a probe that sees one looks again with these, for sun and sky alone. */
const again = evenly(job.extra, job.seed + 1);
/** One ray that brings more than this part of a probe's light says that the rays are too few. */
const STRONG = 0.015;

const lamps = new LampLight(tracer, job.lamps, job.lampGain);
const { lit } = lamps;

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
  if (job.fit) fitBox(viewsFrom(x, y, z, grid), reaches, slot * 6, REACH);
}

/** Where a surface may stand that asks this probe: along these directions, through what is in the way. */
const about = evenly(56, job.seed + 2);
const views = new Views(4 * 56 + 27);

/** The points the page may ask a probe about, as src/viewer/light/field.ts places them: off every surface within a step of it, seen or not; and, for what moves about, a few in the open. */
function viewsFrom(x: number, y: number, z: number, grid: Grid): SightModule.Views {
  const [sx, sy, sz] = grid.spacing;
  const lift = Math.min(sx, sy, sz) * LIFT;
  views.count = 0;
  const ask = (px: number, py: number, pz: number, weight: number): void => {
    if (py < grid.origin[1] - grid.below) return;
    const [ax, ay, az] = [px - x, py - y, pz - z];
    // Under its lowest probes a grid answers as at them.
    const [ox, oy, oz] = [ax / sx, (Math.max(py, grid.origin[1]) - y) / sy, az / sz];
    if (Math.max(Math.abs(ox), Math.abs(oy), Math.abs(oz)) >= 1) return;
    const d = Math.max(1e-6, Math.hypot(ax, ay, az));
    views.add(ox, oy, oz, tracer.clear(x, y, z, ax / d, ay / d, az / d, d), weight);
  };
  for (let i = 0; i < about.length; i += 3) {
    const [dx, dy, dz] = [about[i] ?? 0, about[i + 1] ?? 0, about[i + 2] ?? 0];
    const far = 1.25 / Math.max(Math.abs(dx) / sx, Math.abs(dy) / sy, Math.abs(dz) / sz);
    let from = 0;
    for (let k = 0; k < 4 && from < far; k += 1) {
      const hit = tracer.first(x + dx * from, y + dy * from, z + dz * from, dx, dy, dz, far - from);
      if (hit === -1) break;
      const t = from + tracer.t;
      normalOf(hit, face);
      const cosine = face[0] * dx + face[1] * dy + face[2] * dz;
      // Even over the surfaces, not over the sphere: a far or slanting one is met by fewer rays.
      const weight = Math.min(6, (t / Math.min(sx, sy, sz)) ** 2 / Math.max(0.12, Math.abs(cosine)));
      ask(x + dx * t + face[0] * lift, y + dy * t + face[1] * lift, z + dz * t + face[2] * lift, weight);
      if ((job.set.words[hit] ?? 0) >>> 24 === KIND.sheet) ask(x + dx * t - face[0] * lift, y + dy * t - face[1] * lift, z + dz * t - face[2] * lift, weight);
      from = t + 2e-3;
    }
  }
  for (let i = 0; i < 27; i += 1) if (i !== 13) ask(x + ((i % 3) - 1) * 0.6 * sx, y + ((Math.floor(i / 3) % 3) - 1) * 0.6 * sy, z + (Math.floor(i / 9) - 1) * 0.6 * sz, 0.15);
  return views;
}

const face: [number, number, number] = [0, 0, 0];
/** The unit normal of a triangle's front into `out`. */
function normalOf(hit: number, out: [number, number, number]): void {
  const { triangles } = job.set;
  const e = hit * 9;
  const ax = triangles[e + 3] ?? 0;
  const ay = triangles[e + 4] ?? 0;
  const az = triangles[e + 5] ?? 0;
  const bx = triangles[e + 6] ?? 0;
  const by = triangles[e + 7] ?? 0;
  const bz = triangles[e + 8] ?? 0;
  const nx = ay * bz - az * by;
  const ny = az * bx - ax * bz;
  const nz = ax * by - ay * bx;
  const n = 1 / Math.max(1e-20, Math.hypot(nx, ny, nz));
  out[0] = nx * n;
  out[1] = ny * n;
  out[2] = nz * n;
}

/** What one ray brings: the light of sun and sky, that of lamps and glowing ceilings, and, off a surface, where it struck and how much that sends back this way. */
const day = new Float32Array(3);
const own = new Float32Array(3);
const back = new Float32Array(3);
const struck = new Float32Array(3);
const facing: [number, number, number] = [0, 0, 0];

/** Sends a ray and says what it met; `whole` leaves out the lamps and glows. */
function send(x: number, y: number, z: number, dx: number, dy: number, dz: number, whole: boolean, random: RandomModule.Random): 'open' | 'inside' | 'surface' {
  day.fill(0);
  own.fill(0);
  const hit = tracer.first(x, y, z, dx, dy, dz, FAR);
  const t = [tracer.tint[0] ?? 0, tracer.tint[1] ?? 0, tracer.tint[2] ?? 0] as const;
  const gain = t[0] < 1 || t[1] < 1 ? job.glassGain : 1;
  if (hit === -1) {
    const c = dy >= 0 ? sky.mean(dx, dy, dz) : groundGlow;
    for (let k = 0; k < 3; k += 1) day[k] = (c[k] ?? 0) * (t[k] ?? 0) * gain;
    return 'open';
  }
  const word = job.set.words[hit] ?? 0;
  const kind = word >>> 24;
  const front = tracer.side >= 0;
  if (!front && kind === KIND.solid) return 'inside';
  normalOf(hit, facing);
  if (!front) for (let k = 0; k < 3; k += 1) facing[k] = -(facing[k] ?? 0);
  const [nx, ny, nz] = facing;
  const px = x + dx * tracer.t + nx * 2e-3;
  const py = y + dy * tracer.t + ny * 2e-3;
  const pz = z + dz * tracer.t + nz * 2e-3;
  for (let k = 0; k < 3; k += 1) back[k] = channel(word, 16 - 8 * k) * (t[k] ?? 0) * gain;
  struck[0] = px;
  struck[1] = py;
  struck[2] = pz;
  const cosine = nx * job.toSun[0] + ny * job.toSun[1] + nz * job.toSun[2];
  if (cosine > 0 && tracer.clear(px, py, pz, job.toSun[0], job.toSun[1], job.toSun[2], FAR)) {
    for (let k = 0; k < 3; k += 1) day[k] = ((SUN_LIGHT[k] ?? 0) * cosine * (tracer.tint[k] ?? 0) * (back[k] ?? 0)) / Math.PI;
  }
  if (!whole) return 'surface';
  lamps.on(px, py, pz, nx, ny, nz, random);
  const room = kind === KIND.diffuser || ny >= -0.6 ? 0 : roomAt(px, py, pz);
  for (let k = 0; k < 3; k += 1) {
    const glow = kind === KIND.diffuser ? job.diffuser[k] ?? 0 : room === 0 ? 0 : (job.ceilings[k] ?? 0) * (room === 1 ? 1 : 0.6);
    own[k] = (lit[k] ?? 0) * (back[k] ?? 0) + glow * (t[k] ?? 0);
  }
  return 'surface';
}

function gather(slot: number, index: number): void {
  const [x, y, z, grid] = probeAt(index);
  const random = new Random(Math.imul(index + 1, 0x9e3779b1) ^ job.seed);
  firsts[slot] = kept;
  const at = slot * 12;
  const put = (v: ArrayLike<number>, dx: number, dy: number, dz: number, into: Float32Array | Float64Array, base: number, share: number): void => {
    for (let c = 0; c < 3; c += 1) {
      const e = (v[c] ?? 0) * share;
      const to = base + 4 * c;
      into[to] = (into[to] ?? 0) + e;
      into[to + 1] = (into[to + 1] ?? 0) + e * dx;
      into[to + 2] = (into[to + 2] ?? 0) + e * dy;
      into[to + 3] = (into[to + 3] ?? 0) + e * dz;
    }
  };
  // Sun and sky, summed over every ray sent; the rest over the first ones.
  const bright = new Float64Array(12);
  let squares = 0;
  let peak = 0;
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
    const met = send(x, y, z, dx, dy, dz, more < 0, random);
    const green = day[1] ?? 0;
    if (green > 0) {
      put(day, dx, dy, dz, bright, 0, 1);
      peak = Math.max(peak, green);
      squares += green * green;
    }
    if (more >= 0 || met === 'open') continue;
    solid += 1;
    if (met === 'inside') {
      inside += 1;
      continue;
    }
    put(own, dx, dy, dz, fixed, at, share);
    const k = kept * 3;
    for (let c = 0; c < 3; c += 1) {
      places[k + c] = struck[c] ?? 0;
      facings[k + c] = Math.round((facing[c] ?? 0) * 127);
      backs[k + c] = Math.min(255, Math.round(Math.sqrt((back[c] ?? 0) / 8) * 255));
    }
    which[kept] = i;
    kept += 1;
  }
  for (let c = 0; c < 12; c += 1) fixed[at + c] = (fixed[at + c] ?? 0) + (bright[c] ?? 0) / sent;
  firstDoubt[slot] = Math.max(0, squares / sent - ((bright[4] ?? 0) / sent) ** 2) / sent;
  lamps.seenFrom(x, y, z, (r, g, b, dx, dy, dz) => { put([r, g, b], dx, dy, dz, fixed, at, 1); });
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

/** The field against rays: at places on surfaces, drawn evenly by area among this thread's share, the light the field gives and the light `rays` rays find. */
function check(from: Float32Array, points: Float32Array, rays: number): Float32Array {
  const reader = new FieldReader(job.grids, from, job.open);
  const out = new Float32Array((points.length / 6) * 2);
  const e = new Float32Array(3);
  const random = new Random(job.seed + 77 + job.worker);
  for (let i = job.worker * 6; i < points.length; i += job.workers * 6) {
    const [x, y, z] = [points[i] ?? 0, points[i + 1] ?? 0, points[i + 2] ?? 0];
    const n = [points[i + 3] ?? 0, points[i + 4] ?? 0, points[i + 5] ?? 0] as const;
    lamps.on(x, y, z, n[0], n[1], n[2], random);
    let sum = (lit[1] ?? 0) * rays;
    let inside = 0;
    let near = 0;
    for (let r = 0; r < rays; r += 1) {
      // A point on the unit sphere added to the normal spreads by the cosine.
      const up = 1 - (2 * r + 1) / rays;
      const side = Math.sqrt(1 - up * up);
      const a = r * Math.PI * (3 - Math.sqrt(5)) + i;
      const d = [n[0] + side * Math.cos(a), n[1] + up, n[2] + side * Math.sin(a)] as const;
      const l = Math.hypot(...d);
      if (l < 1e-4) continue;
      const met = send(x, y, z, d[0] / l, d[1] / l, d[2] / l, true, random);
      if (met === 'inside') inside += 1;
      if (met !== 'open' && Math.hypot((struck[0] ?? 0) - x, (struck[1] ?? 0) - y, (struck[2] ?? 0) - z) < 0.5) near += 1;
      if (met === 'surface') {
        reader.irradiance(struck[0] ?? 0, struck[1] ?? 0, struck[2] ?? 0, facing[0], facing[1], facing[2], e);
        sum += (e[1] ?? 0) * (back[1] ?? 0);
      }
      sum += (day[1] ?? 0) + (own[1] ?? 0);
    }
    reader.irradiance(x, y, z, n[0], n[1], n[2], e);
    out[i / 3] = e[1] ?? 0;
    // Inside a solid, or in a gap between two walls, nobody sees it.
    out[i / 3 + 1] = inside > 0.1 * rays || near > 0.7 * rays ? -1 : sum / rays;
  }
  return out;
}

const port = parentPort;
if (port === null) throw new Error('light worker: started without a parent.');
port.on('message', (message: { readonly pass: number; readonly points?: Float32Array; readonly rays?: number }) => {
  const { pass } = message;
  if (message.points !== undefined) {
    port.postMessage({ pairs: check(job.buffers[pass & 1] ?? job.buffers[0], message.points, message.rays ?? 256) });
    return;
  }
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
