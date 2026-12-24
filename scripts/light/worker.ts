/**
 * One thread of the light bake (./bake.ts). It takes every n-th probe, sends rays out of it once, some of them once more where a neighbour met something bright, keeps
 * what they met, and then for each bounce asks the last result how much light those places get. Every random choice is seeded by the probe's own number, so the result does not depend on how many threads ran.
 */
import { parentPort, workerData } from 'node:worker_threads';

import type * as Daylight from '../../src/viewer/light/daylight.js';
import type * as FieldModule from '../../src/viewer/light/field.js';
import type { Grid } from '../../src/viewer/light/field.js';
import type { Lamp } from '../../src/model/lamps.js';
import type * as LampsModule from './lamp-light.js';
import type * as OutdoorsModule from './outdoors.js';
import type * as PanesModule from './pane-light.js';
import type * as RandomModule from './random.js';
import type * as SightModule from './sight.js';
import type * as StandModule from './stand.js';
import type * as PatchesModule from './sun-patches.js';
import type * as TracerModule from './tracer.js';
import type { TriangleSet } from './tracer.js';
import type { LightScene } from './scene.js';
import type * as WindowsModule from './window-light.js';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const { GLOW_MOST, KIND, PANEL, Tracer, channel } = await load<typeof TracerModule>('./tracer.ts');
const { Random, evenly } = await load<typeof RandomModule>('./random.ts');
const { LampLight } = await load<typeof LampsModule>('./lamp-light.ts');
const { PaneLight } = await load<typeof PanesModule>('./pane-light.ts');
const { WindowLight } = await load<typeof WindowsModule>('./window-light.ts');
const { Outdoors } = await load<typeof OutdoorsModule>('./outdoors.ts');
const { Views, fitBox } = await load<typeof SightModule>('./sight.ts');
const { Stands } = await load<typeof StandModule>('./stand.ts');
const { SunPatches } = await load<typeof PatchesModule>('./sun-patches.ts');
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
  /** Whether each probe's box of sight is fitted (./sight.ts); left out only to measure what that does. */
  readonly fit: boolean;
  /** The grids to trace, or null for all of them; the others' probes stay as they are. */
  readonly only: readonly number[] | null;
  /** What daylight gains on its way into the building through glass; see ./bake.ts. */
  readonly glassGain: number;
  /** How far each probe's rays disagree: the standard error of its light, squared (./smooth.ts). */
  readonly doubt: Float32Array;
  /** The probes that one ray told of something bright and small: they and their neighbours look again. */
  readonly struck: Uint8Array;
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
/**
 * A sun patch on a floor is a small, bright thing in a dim room: a probe that sees one looks again with these, for sun and sky alone, and so do the probes round it. Were it
 * only those whose rays had met it, the patch would lose light, since those that missed it by chance would go on without.
 */
const again = evenly(job.extra, job.seed + 1);
/** One ray that brings more than this part of a probe's light says that the rays are too few. */
const STRONG = 0.015;

const lamps = new LampLight(tracer, job.lamps, job.lampGain);
const { lit } = lamps;
const panes = new PaneLight(tracer, job.set, KIND.diffuser, (word, shift) => channel(word, shift) * GLOW_MOST, job.rays);
const open = new Outdoors(tracer, evenly(80, job.seed + 4));
const windows = new WindowLight(tracer, job.set, new Set([KIND.glass, KIND.leafGlass]), job.rays);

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

/** Which grid a probe belongs to. */
const gridOf = (index: number): number => starts.filter((s) => s <= index).length - 1;

const mine: number[] = [];
for (let i = job.worker; i < total; i += job.workers) if ((job.only === null || job.only.includes(gridOf(i))) && !covered(i)) mine.push(i);

/** What the rays of this thread's probes met: place, facing (in 127ths), reflectance on the way back, the way the ray went (in 32767ths) and its part of the mean. */
let capacity = Math.ceil(mine.length * job.rays * 1.1);
let places = new Float32Array(capacity * 3);
let facings = new Int8Array(capacity * 3);
let backs = new Uint8Array(capacity * 3);
let ways = new Int16Array(capacity * 3);
let shares = new Float32Array(capacity);
function grow(): void {
  capacity = Math.ceil(capacity * 1.25);
  const larger = <T extends Float32Array | Int8Array | Uint8Array | Int16Array>(old: T, fresh: T): T => { fresh.set(old); return fresh; };
  places = larger(places, new Float32Array(capacity * 3));
  facings = larger(facings, new Int8Array(capacity * 3));
  backs = larger(backs, new Uint8Array(capacity * 3));
  ways = larger(ways, new Int16Array(capacity * 3));
  shares = larger(shares, new Float32Array(capacity));
}
const firsts = new Uint32Array(mine.length + 1);
/** Light that needs no bounce beyond the first surface: mean and mean times direction, per colour. */
const fixed = new Float32Array(mine.length * 12);
const reaches = new Float32Array(mine.length * 6);
/** The part of a probe's doubt that no bounce changes. */
const firstDoubt = new Float32Array(mine.length);
/** What sun and sky send along a probe's even rays, summed: the light and its lean, its square, and whether the probe is out of doors. */
const brights = new Float64Array(mine.length * 14);
let kept = 0;

function probeAt(index: number): [number, number, number, Grid, readonly [number, number, number]] {
  let g = job.grids.length - 1;
  while (g > 0 && index < (starts[g] ?? 0)) g -= 1;
  const grid = job.grids[g];
  if (grid === undefined) throw new Error('light worker: a probe outside every grid.');
  const local = index - (starts[g] ?? 0);
  const [nx, ny] = grid.size;
  const cell = [local % nx, Math.floor(local / nx) % ny, Math.floor(local / (nx * ny))] as const;
  return [
    grid.origin[0] + grid.spacing[0] * cell[0],
    grid.origin[1] + grid.spacing[1] * cell[1],
    grid.origin[2] + grid.spacing[2] * cell[2],
    grid,
    cell,
  ];
}

const AXES = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]] as const;

const stands = new Stands(tracer, job.set, LIFT, evenly(120, job.seed + 2), evenly(24, job.seed + 3));
const views = new Views(2 * 8 * 120 + 27);
// The beam is raised as the rest of the daylight behind a window is, though the page draws it as it falls: what it lights there sends on by daylight's measure.
const raised = [SUN_LIGHT[0] * job.glassGain, SUN_LIGHT[1] * job.glassGain, SUN_LIGHT[2] * job.glassGain] as const;
const patches = new SunPatches(tracer, job.set, open, KIND, job.toSun, (i) => stands.normal(i), raised, (word, c) => channel(word, 16 - 8 * c));

/**
 * How far a probe that stands on `stand` sees along each axis, in grid steps from its grid point `at`: the middle one of five rays side by side, so that a thin post
 * does not count as a wall. Then the box these make is fitted to what it is asked about (./sight.ts).
 */
function look(slot: number, stand: StandModule.Place, at: StandModule.Place, grid: Grid): void {
  AXES.forEach(([ax, ay, az], i) => {
    const step = Math.abs(ax) * grid.spacing[0] + Math.abs(ay) * grid.spacing[1] + Math.abs(az) * grid.spacing[2];
    const ahead = (ax * (stand[0] - at[0]) + ay * (stand[1] - at[1]) + az * (stand[2] - at[2])) / step;
    const found: number[] = [];
    for (let k = 0; k < 5; k += 1) {
      const a = k === 0 ? 0 : (k & 1 ? 1 : -1) * 0.22;
      const b = k === 0 ? 0 : (k > 2 ? 1 : -1) * 0.22;
      const ox = stand[0] + (ax === 0 ? a : 0) * grid.spacing[0];
      const oy = stand[1] + (ay === 0 ? (ax === 0 ? b : a) : 0) * grid.spacing[1];
      const oz = stand[2] + (az === 0 ? b : 0) * grid.spacing[2];
      const hit = tracer.first(ox, oy, oz, ax, ay, az, step * REACH);
      found.push(hit === -1 ? REACH : tracer.side < 0 && (job.set.words[hit] ?? 0) >>> 24 === KIND.solid ? 0 : Math.max(0, tracer.t / step + ahead));
    }
    found.sort((p, q) => p - q);
    reaches[slot * 6 + i] = found[2] ?? 0;
  });
  if (job.fit) fitBox(stands.viewsFrom(stand, at, grid, views), reaches, slot * 6, REACH);
}

/** What one ray brings: the light of sun and sky, that of lamps and glowing ceilings, and, off a surface, where it struck and how much that sends back this way. */
const day = new Float32Array(3);
const own = new Float32Array(3);
const back = new Float32Array(3);
const struck = new Float32Array(3);
const facing: [number, number, number] = [0, 0, 0];

/** Whether the rays now start out of doors. */
let outside = false;

/** Sends a ray and says what it met: an `even` one, one `aimed` at a window, which leaves the laylights' glow to ./pane-light.ts, or one that looks `again` for sun and sky alone. */
function send(x: number, y: number, z: number, dx: number, dy: number, dz: number, ray: 'even' | 'aimed' | 'again', random: RandomModule.Random): 'open' | 'inside' | 'surface' {
  day.fill(0);
  own.fill(0);
  const hit = tracer.first(x, y, z, dx, dy, dz, FAR);
  windows.note(dx, dy, dz);
  const t = [tracer.tint[0] ?? 0, tracer.tint[1] ?? 0, tracer.tint[2] ?? 0] as const;
  const glazed = tracer.glazed > 0;
  if (hit === -1) {
    const c = dy >= 0 ? sky.mean(dx, dy, dz) : groundGlow;
    for (let k = 0; k < 3; k += 1) day[k] = (c[k] ?? 0) * (t[k] ?? 0) * (glazed && !outside ? job.glassGain : 1);
    return 'open';
  }
  const word = job.set.words[hit] ?? 0;
  const kind = word >>> 24;
  const front = tracer.side >= 0;
  if (!front && kind === KIND.solid) return 'inside';
  [facing[0], facing[1], facing[2]] = stands.normal(hit);
  if (!front) for (let k = 0; k < 3; k += 1) facing[k] = -(facing[k] ?? 0);
  const [nx, ny, nz] = facing;
  const px = x + dx * tracer.t + nx * 2e-3;
  const py = y + dy * tracer.t + ny * 2e-3;
  const pz = z + dz * tracer.t + nz * 2e-3;
  const pane = kind !== KIND.diffuser || ray === 'aimed' ? 0 : panes.counts(hit, tracer.t, nx * dx + ny * dy + nz * dz) * GLOW_MOST;
  // The day gains on its way in, and a room's light, which holds that gain, loses it on its way out.
  const there = !glazed ? outside : open.face(px, py, pz, nx, ny, nz);
  const gain = there === outside ? 1 : outside ? 1 / job.glassGain : job.glassGain;
  for (let k = 0; k < 3; k += 1) back[k] = (kind === KIND.diffuser ? PANEL : channel(word, 16 - 8 * k)) * (t[k] ?? 0) * gain;
  struck[0] = px;
  struck[1] = py;
  struck[2] = pz;
  const cosine = nx * job.toSun[0] + ny * job.toSun[1] + nz * job.toSun[2];
  if (cosine > 0 && tracer.clear(px, py, pz, job.toSun[0], job.toSun[1], job.toSun[2], FAR)) {
    // The page draws the beam as it is, so on its way out it has no gain to lose. What its patches behind the windows send into the room, ./sun-patches.ts has counted.
    const beam = there ? 1 : outside ? job.glassGain : patches.byWindow() ? 0 : 1;
    for (let k = 0; k < 3; k += 1) day[k] = ((SUN_LIGHT[k] ?? 0) * cosine * (tracer.tint[k] ?? 0) * (back[k] ?? 0) * beam) / Math.PI;
  }
  if (ray === 'again') return 'surface';
  lamps.on(px, py, pz, nx, ny, nz, random);
  const room = kind === KIND.diffuser || ny >= -0.6 ? 0 : roomAt(px, py, pz);
  for (let k = 0; k < 3; k += 1) {
    const glow = kind === KIND.diffuser ? channel(word, 16 - 8 * k) * pane : room === 0 ? 0 : (job.ceilings[k] ?? 0) * (room === 1 ? 1 : 0.6);
    own[k] = (lit[k] ?? 0) * (back[k] ?? 0) + glow * (t[k] ?? 0) * (outside && !there ? 1 / job.glassGain : 1);
  }
  return 'surface';
}

/** Adds the light `v` that comes along (dx, dy, dz) and its lean to the twelve numbers at `base`. */
function put(v: ArrayLike<number>, dx: number, dy: number, dz: number, into: Float32Array | Float64Array, base: number, share: number): void {
  for (let c = 0; c < 3; c += 1) {
    const e = (v[c] ?? 0) * share;
    const to = base + 4 * c;
    into[to] = (into[to] ?? 0) + e;
    into[to + 1] = (into[to + 1] ?? 0) + e * dx;
    into[to + 2] = (into[to + 2] ?? 0) + e * dy;
    into[to + 3] = (into[to + 3] ?? 0) + e * dz;
  }
}

/** Keeps the place the last ray struck, for the bounces. */
function keep(dx: number, dy: number, dz: number, share: number): void {
  if (kept === capacity) grow();
  const k = kept * 3;
  for (let c = 0; c < 3; c += 1) {
    places[k + c] = struck[c] ?? 0;
    facings[k + c] = Math.round((facing[c] ?? 0) * 127);
    backs[k + c] = Math.min(255, Math.round(Math.sqrt((back[c] ?? 0) / 8) * 255));
    ways[k + c] = Math.round((c === 0 ? dx : c === 1 ? dy : dz) * 32767);
  }
  shares[kept] = share;
  kept += 1;
}

function gather(slot: number, index: number): void {
  const [gx, gy, gz, grid, cell] = probeAt(index);
  const stand = stands.of(grid, ...cell);
  const [x, y, z] = stand;
  const random = new Random(Math.imul(index + 1, 0x9e3779b1) ^ job.seed);
  firsts[slot] = kept;
  const at = slot * 12;
  outside = open.place(x, y, z);
  let aimedDoubt = 0;
  // Out of doors a room's lights are faint beside the day: chance finds them.
  if (outside) {
    panes.rest();
    windows.rest();
  } else {
    panes.aim(x, y, z, (light, dx, dy, dz, part) => { put(light, dx, dy, dz, fixed, at, part); });
    const sums = new Map<number, [number, number, number]>();
    windows.aim(x, y, z, random, (window, dx, dy, dz) => {
      const met = send(x, y, z, dx, dy, dz, 'aimed', random);
      const sum = sums.get(window) ?? [0, 0, 0];
      sums.set(window, sum);
      sum[0] += 1;
      if (windows.owner !== window || met === 'inside') return;
      const share = windows.share(false);
      put(day, dx, dy, dz, fixed, at, share);
      if (met === 'surface') {
        put(own, dx, dy, dz, fixed, at, share);
        keep(dx, dy, dz, share);
      }
      sum[1] += (day[1] ?? 0) * share;
      sum[2] += ((day[1] ?? 0) * share) ** 2;
    });
    for (const [n, once, squares] of sums.values()) aimedDoubt += Math.max(0, squares - (once * once) / n);
    aimedDoubt += patches.aim(x, y, z, random, (light, dx, dy, dz) => { put(light, dx, dy, dz, fixed, at, 1); });
  }
  // Sun and sky, summed over every ray sent; the rest over the first ones.
  const base = slot * 14;
  let peak = 0;
  let inside = 0;
  let solid = 0;
  for (let i = 0; i < job.rays; i += 1) {
    const [dx, dy, dz] = [spread[3 * i] ?? 0, spread[3 * i + 1] ?? 0, spread[3 * i + 2] ?? 0];
    const met = send(x, y, z, dx, dy, dz, 'even', random);
    const share = windows.share(true);
    peak = Math.max(peak, sunAndSky(base, dx, dy, dz, share * job.rays));
    if (met === 'open') continue;
    solid += 1;
    if (met === 'inside') {
      inside += 1;
      continue;
    }
    // The laylights' glow has its own part of the count (./pane-light.ts); all else is the window's where the ray passed one.
    put(own, dx, dy, dz, fixed, at, share);
    keep(dx, dy, dz, share);
  }
  firstDoubt[slot] = aimedDoubt;
  brights[base + 13] = outside ? 1 : 0;
  if (inside < 0.25 * job.rays && peak > STRONG * (brights[base + 4] ?? 0)) job.struck[index] = 1;
  if (!outside) lamps.seenFrom(x, y, z, (r, g, b, dx, dy, dz) => { put([r, g, b], dx, dy, dz, fixed, at, 1); });
  if ((inside > 0.25 * job.rays && inside > 0.35 * solid) || stands.solid(x, y, z)) reaches.fill(0, slot * 6, slot * 6 + 6);
  else look(slot, stand, [gx, gy, gz], grid);
}

/** Adds what sun and sky sent along the last ray to a probe's sums, as `part` of a ray, and says how much it was. */
function sunAndSky(base: number, dx: number, dy: number, dz: number, part: number): number {
  const green = (day[1] ?? 0) * part;
  if (green > 0) {
    put(day, dx, dy, dz, brights, base, part);
    brights[base + 12] = (brights[base + 12] ?? 0) + green * green;
  }
  return green;
}

/** Looks again for sun and sky where the probe or one beside it met something bright, and closes the sums. */
function refine(slot: number, index: number): void {
  const [, , , grid, [cx, cy, cz]] = probeAt(index);
  const [nx, ny, nz] = grid.size;
  const start = index - (cx + nx * (cy + ny * cz));
  const base = slot * 14;
  let look = false;
  for (let i = 0; i < 27 && !look; i += 1) {
    const [a, b, c] = [cx + (i % 3) - 1, cy + (Math.floor(i / 3) % 3) - 1, cz + Math.floor(i / 9) - 1];
    look = a >= 0 && b >= 0 && c >= 0 && a < nx && b < ny && c < nz && job.struck[start + a + nx * (b + ny * c)] === 1;
  }
  let sent = job.rays;
  if (look && job.extra > 0 && [0, 1, 2, 3, 4, 5].some((k) => (reaches[slot * 6 + k] ?? 0) > 0)) {
    const [x, y, z] = stands.of(grid, cx, cy, cz);
    const random = new Random(Math.imul(index + 1, 0x9e3779b1) ^ (job.seed + 5));
    outside = brights[base + 13] === 1;
    // The same windows are aimed at as before, so that these rays count beside those.
    if (outside) windows.rest();
    else windows.aim(x, y, z, new Random(Math.imul(index + 1, 0x9e3779b1) ^ job.seed), null);
    for (let i = 0; i < job.extra; i += 1) {
      const [dx, dy, dz] = [again[3 * i] ?? 0, again[3 * i + 1] ?? 0, again[3 * i + 2] ?? 0];
      send(x, y, z, dx, dy, dz, 'again', random);
      sunAndSky(base, dx, dy, dz, windows.share(true) * job.rays);
    }
    sent += job.extra;
  }
  for (let c = 0; c < 12; c += 1) fixed[slot * 12 + c] = (fixed[slot * 12 + c] ?? 0) + (brights[base + c] ?? 0) / sent;
  firstDoubt[slot] = (firstDoubt[slot] ?? 0) + Math.max(0, (brights[base + 12] ?? 0) / sent - ((brights[base + 4] ?? 0) / sent) ** 2) / sent;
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
        const share = shares[h] ?? 0;
        reader.irradiance(places[k] ?? 0, places[k + 1] ?? 0, places[k + 2] ?? 0, (facings[k] ?? 0) / 127, (facings[k + 1] ?? 0) / 127, (facings[k + 2] ?? 0) / 127, e);
        for (let c = 0; c < 3; c += 1) {
          const back = (backs[k + c] ?? 0) / 255;
          const v = (e[c] ?? 0) * back * back * 8 * share;
          if (c === 1) {
            back1 += v;
            back2 += v * v;
          }
          sum[4 * c] = (sum[4 * c] ?? 0) + v;
          sum[4 * c + 1] = (sum[4 * c + 1] ?? 0) + (v * (ways[k] ?? 0)) / 32767;
          sum[4 * c + 2] = (sum[4 * c + 2] ?? 0) + (v * (ways[k + 1] ?? 0)) / 32767;
          sum[4 * c + 3] = (sum[4 * c + 3] ?? 0) + (v * (ways[k + 2] ?? 0)) / 32767;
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
  panes.rest();
  windows.rest();
  for (let i = job.worker * 6; i < points.length; i += job.workers * 6) {
    const [x, y, z] = [points[i] ?? 0, points[i + 1] ?? 0, points[i + 2] ?? 0];
    const n = [points[i + 3] ?? 0, points[i + 4] ?? 0, points[i + 5] ?? 0] as const;
    outside = open.place(x, y, z);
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
      const met = send(x, y, z, d[0] / l, d[1] / l, d[2] / l, 'even', random);
      if (met === 'inside') inside += 1;
      if (met !== 'open' && Math.hypot((struck[0] ?? 0) - x, (struck[1] ?? 0) - y, (struck[2] ?? 0) - z) < 0.5) near += 1;
      if (met === 'surface') {
        reader.irradiance(struck[0] ?? 0, struck[1] ?? 0, struck[2] ?? 0, facing[0], facing[1], facing[2], e);
        sum += (e[1] ?? 0) * (back[1] ?? 0);
      }
      sum += (day[1] ?? 0) + (own[1] ?? 0);
    }
    if (!outside) patches.aim(x, y, z, random, (light, dx, dy, dz) => { sum += 4 * rays * light[1] * Math.max(0, n[0] * dx + n[1] * dy + n[2] * dz); });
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
  if (pass === -2) {
    mine.forEach((index, slot) => { gather(slot, index); });
    firsts[mine.length] = kept;
    port.postMessage({ kept });
    return;
  }
  if (pass === -1) {
    mine.forEach((index, slot) => { refine(slot, index); });
    bounce(job.buffers[1], job.buffers[0], true);
    port.postMessage({ rays: tracer.rays, kept });
    return;
  }
  const change = bounce(job.buffers[pass & 1] ?? job.buffers[0], job.buffers[(pass + 1) & 1] ?? job.buffers[1], false);
  port.postMessage({ change });
});
