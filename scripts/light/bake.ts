/**
 * npm run light traces the museum's light and writes the field the page reads (src/viewer/light/field-data-*.ts).
 * The full 224-ray, six-bounce check took 20 min 24 s on 20 threads sharing a busy i9-13900KF on 27 December 2026.
 * It builds the model the page builds, sends rays from every probe of its grids, follows the light through its bounces until they stop changing the
 * result, and packs the probes. No browser, no graphics card, no network; the same model and seed give the same bytes.
 * Options: --rays=256 --extra=1024 --seed=1 --threads=16 --out=<folder> --draft (a coarser field for a quick look), --check (afterwards, holds the field
 * against rays at places on the surfaces; ./check.ts) and --check=only (nothing written), --grid=1,2 (traces only these of GRIDS, counted from 0, and keeps
 * the light the field already has for the others, whose shape must be what it was: to try one room's lamps in a minute or two; end with a whole one). For ./reference/run.ts: --lamp-gain, --glass-gain and --glow (of ceilings),
 * --alone (without the houses across the avenue), --dump.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { Worker } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';

import { createServer } from 'vite';

import type * as GainModule from '../../src/model/lamp-gain.js';
import type * as Daylight from '../../src/viewer/light/daylight.js';
import type * as FieldModule from '../../src/viewer/light/field.js';
import type { Grid, Triple } from '../../src/viewer/light/field.js';
import type * as LoadModule from '../../src/viewer/light/light-field.js';
import type * as PackModule from '../../src/viewer/light/pack.js';
import type * as CheckModule from './check.js';
import type * as SceneModule from './scene.js';
import type * as SmoothModule from './smooth.js';
import type * as TracerModule from './tracer.js';
import type { Job } from './worker.js';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const { ClearSky, GROUND_ALBEDO } = await load<typeof Daylight>('../../src/viewer/light/daylight.ts');
const { PROBE_FLOATS, WORDS, decodeProbe, encodeProbe, probesOf } = await load<typeof FieldModule>('../../src/viewer/light/field.ts');
const { packWords } = await load<typeof PackModule>('../../src/viewer/light/pack.ts');
const { KIND } = await load<typeof TracerModule>('./tracer.ts');
const { smooth } = await load<typeof SmoothModule>('./smooth.ts');
const { LAMP_GAIN: gain } = await load<typeof GainModule>('../../src/model/lamp-gain.ts');

const option = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const draft = process.argv.includes('--draft');
const root = resolve(import.meta.dirname, '../..');
const out = resolve(option('out') ?? join(root, 'src/viewer/light'));
const rays = Number(option('rays') ?? (draft ? 96 : 256));
const extra = Number(option('extra') ?? (draft ? 0 : 4 * rays));
const seed = Number(option('seed') ?? 1);
const threads = Number(option('threads') ?? Math.max(2, Math.min(16, Math.floor(cpus().length / 2))));
const bounces = Number(option('bounces') ?? 8);
const only = option('grid')?.split(',').map(Number) ?? null;
/** Past this many characters a data file is split: the repository holds no file over a mebibyte. */
const PART = 900_000;

/** How many times over lamps, and daylight that has come through glass, count (src/model/lamp-gain.ts). */
const LAMP_GAIN = Number(option('lamp-gain') ?? gain);
const GLASS_GAIN = Number(option('glass-gain') ?? gain);
/** A gallery's lamps as an even glow of its ceiling: about 1,800 lux on the floor in these units, 400 in the room. */
const GLOW = Number(option('glow') ?? 1);
const CEILINGS = [0.059 * GLOW, 0.054 * GLOW, 0.047 * GLOW] as const;

/**
 * Finest first with overlaps at the entrances. The front extends past the projecting cornice. The Great Hall, the brick crypt and the Grand Staircase,
 * the entrance to the Egyptian galleries, the upper Asian rooms along the avenue, the rest of Egypt in two boxes,
 * the steps and the roof over them, the vaults of the Medieval Sculpture Hall and
 * of the Arms and Armor Court, the Lehman Wing with its court, Gallery 526, the upper rooms along the Roman court,
 * both gallery floors and their lower rooms, then the whole
 * building and the plaza. The gallery floors' step is less than the narrowest room is wide, so that every room has probes of its own. A room's own grid goes
 * a step past its walls and its vault, since a grid gives way to the next over its last step and the next ones reach into the rooms behind. No grid lays
 * a plane of probes on a large face, where they stand half in the stone and leave black marks: the front's pass 5 cm before the arches' recessed rings (Z −0.35),
 * the last one's 1 m before the front of Hunt's flanks (Z −2). The gallery grid reaches over the highest cove, 19.37 m in the American Wing. Over its
 * last step it gives way to the coarse one, whose probes stand on the roofs and lit the coves' corners.
 * The six lamps under the low vaults in the crypt need probes in each bay just below the spring and near the crown.
 * At 101 carry the grid through the front wall with a row just inside the plaster. Along the courts a coarse cell can
 * span a tall lit void and an entire corridor. Use the smaller cells on the room side before the general gallery grid.
 * Across 218, 167–168, 403, 511, 703 and the passage beside Petrie Court a probe beyond a return used to light
 * a narrow strip along the skirting board. Put rows inside those walls before either the wing or the court answers.
 * The first row in the rooms above the Rockefeller windows is 35 mm in from the plaster. At a step of 435 mm
 * the most that Stands can move a probe out of a frame is 196 mm along X, short of the 215 mm to the passage.
 * The step along Z clears all five cross walls. Mirror the finer grid in 511 across the stairs to cover 523.
 * Only the lower rooms 599, 980 and 981 require an additional layer underground.
 */
const GRIDS: readonly Grid[] = [
  { origin: [-34.2, 3.45, -3.3], spacing: [0.6, 0.6, 0.5], size: [115, 43, 18], below: 0.2 },
  { origin: [-32.8, 4.45, -34.2], spacing: [0.8, 0.75, 0.8], size: [83, 31, 44], below: 0.65 },
  { origin: [-4.1175, 4.265, -56.53], spacing: [0.305, 0.35, 0.3], size: [28, 10, 35], below: 0.35 },
  { origin: [-10.875, 4.7, -68], spacing: [0.75, 0.85, 0.9], size: [30, 24, 42], below: 0.95 },
  { origin: [30.7, 4.45, -33.645], spacing: [0.8, 0.75, 0.8], size: [22, 11, 41], below: 0.65 },
  { origin: [107.93, 11.4, 1.03], spacing: [1.08, 0.83, 1.08], size: [44, 7, 10], below: 0.78 },
  { origin: [130.13, 11.4, -26], spacing: [0.99, 0.83, 1.03], size: [13, 8, 18], below: 0.78 },
  { origin: [-152.04, 4.55, -4.083], spacing: [0.98, 0.84, 0.954], size: [23, 8, 16], below: 0.79 },
  { origin: [-60.72, 14.04, -15.2], spacing: [1.02, 0.64, 0.98], size: [14, 6, 15], below: 0.82 },
  { origin: [13.24, 4.47, -138.1], spacing: [0.69, 0.71, 0.71], size: [18, 9, 22], below: 0.71 },
  { origin: [99.32, 14.43, -97.16], spacing: [0.76, 0.69, 0.78], size: [10, 8, 6], below: 0.76 },
  { origin: [-67.44, 4.57, -128.04], spacing: [0.98, 0.88, 1.02], size: [9, 9, 65], below: 0.79 },
  { origin: [-145.12, 12.74, -97.896], spacing: [0.435, 0.79, 1.012], size: [12, 10, 56], below: 0.74 },
  { origin: [-24.97, 4.47, -138.1], spacing: [0.69, 0.71, 0.71], size: [18, 9, 22], below: 0.71 },
  { origin: [47, 4.7, -40.4], spacing: [1.5, 1.4, 1.5], size: [72, 7, 35], below: 0.9 },
  { origin: [101, 4.7, -54.4], spacing: [1.5, 1.4, 1.5], size: [11, 7, 14], below: 0.9 },
  { origin: [-34.5, 0.4, -34.6], spacing: [1.5, 1.45, 1.5], size: [47, 23, 39], below: 0.75 },
  { origin: [-16.5, 15.1, -121.55], spacing: [1.65, 1.55, 1.65], size: [21, 9, 26], below: 0.7 },
  { origin: [48.9, 14.9, -91.1], spacing: [1.9, 1.6, 1.9], size: [30, 10, 13], below: 0.85 },
  { origin: [-31, -1.71, -181.93], spacing: [1.25, 1.4, 1.25], size: [51, 21, 39], below: 0.97 },
  { origin: [-52.82, 4.55, -138.6], spacing: [1.08, 0.84, 0.98], size: [10, 6, 9], below: 0.79 },
  { origin: [-141.14, 14.04, -33.54], spacing: [1.09, 0.83, 1.1], size: [39, 8, 31], below: 0.82 },
  { origin: [-153.775, 4.9, -183.275], spacing: [2.2, 2.2, 2.2], size: [141, 9, 90], below: 1.15 },
  { origin: [-22.4, -1.71, -84.7], spacing: [1.1, 1.1, 1.1], size: [10, 5, 12], below: 1 },
  { origin: [88.25, -1.71, -23.9], spacing: [1.25, 1.1, 1.25], size: [26, 5, 19], below: 1 },
  { origin: [-160, -3.6, -185], spacing: [4, 2.9, 4], size: [81, 13, 57], below: 0 },
];

const started = performance.now();
const say = (text: string): void => { console.log(`${((performance.now() - started) / 1000).toFixed(1).padStart(6)} s  ${text}`); };

const server = await createServer({ configFile: false, root, cacheDir: join(root, 'node_modules/.vite-met/light'), appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
let scene: SceneModule.LightScene;
let old: Awaited<ReturnType<typeof LoadModule.loadField>> | null = null;
try {
  const { lightScene } = await server.ssrLoadModule('/scripts/light/scene.ts') as typeof SceneModule;
  scene = lightScene(KIND, new Set(['hunt-entrance-south', 'hunt-entrance-middle', 'hunt-entrance-north']), process.argv.includes('--alone'));
  if (only !== null) old = await (await server.ssrLoadModule('/src/viewer/light/light-field.ts') as typeof LoadModule).loadField();
} finally {
  await server.close();
}
say(`${String(scene.count)} triangles in the tree`);

const sky = new ClearSky(scene.toSun);

/** What an open place sees: the mean sky over the lit ground. */
function openAir(): number[] {
  const ground = sky.onGround();
  const n = 4096;
  const sum = new Float64Array(12);
  for (let i = 0; i < n; i += 1) {
    const y = 1 - (2 * i + 1) / n;
    const side = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const d = [side * Math.cos(a), y, side * Math.sin(a)] as const;
    const c = y >= 0 ? sky.mean(d[0], d[1], d[2]) : ground.map((g, k) => (g * (GROUND_ALBEDO[k] ?? 0)) / Math.PI);
    for (let k = 0; k < 3; k += 1) {
      const v = (c[k] ?? 0) / n;
      sum[4 * k] = (sum[4 * k] ?? 0) + v;
      for (let axis = 0; axis < 3; axis += 1) sum[4 * k + 1 + axis] = (sum[4 * k + 1 + axis] ?? 0) + v * (d[axis] ?? 0);
    }
  }
  return Array.from(sum, (v, i) => Number((i % 4 === 0 ? v : v / (sum[i - (i % 4)] ?? 1)).toFixed(5)));
}
const open = openAir();

const probes = GRIDS.reduce((n, g) => n + probesOf(g), 0);
const buffer = (): Float32Array => new Float32Array(new SharedArrayBuffer(probes * PROBE_FLOATS * 4));
const buffers = [buffer(), buffer()] as const;
if (old !== null) {
  // A grid whose shape has changed since the last field has no light to keep, so it must be one of those traced now.
  const starts = new Map<string, number>();
  let from = 0;
  for (const grid of old.grids) {
    starts.set(JSON.stringify(grid), from);
    from += probesOf(grid);
  }
  let to = 0;
  GRIDS.forEach((grid, g) => {
    const start = starts.get(JSON.stringify(grid));
    if (start === undefined && only?.includes(g) !== true) throw new Error(`light: grid ${String(g)} has changed since the last field, so --grid must name it.`);
    if (start !== undefined) for (let i = 0; i < probesOf(grid); i += 1) for (const b of buffers) decodeProbe(old.texels, (start + i) * WORDS, b, (to + i) * PROBE_FLOATS);
    to += probesOf(grid);
  });
}
const doubt = new Float32Array(new SharedArrayBuffer(probes * 4));
const struck = new Uint8Array(new SharedArrayBuffer(probes));
const workers = Array.from({ length: threads }, (_, worker) => new Worker(new URL('./worker.ts', import.meta.url), {
  workerData: {
    set: scene.set, toSun: scene.toSun, lamps: scene.lamps, rooms: scene.rooms, grids: GRIDS, open, rays, extra, seed, lampGain: LAMP_GAIN, glassGain: GLASS_GAIN,
    ceilings: CEILINGS, fit: option('fit') !== 'no', only, doubt, struck, buffers, worker, workers: threads,
  } satisfies Job,
}));

/** Sends one message to every thread and waits for all their answers. */
function ask<T>(message: object): Promise<T[]> {
  return Promise.all(workers.map((w) => new Promise<T>((done, fail) => {
    const answered = (value: T): void => { w.off('error', fail); done(value); };
    w.once('message', answered);
    w.once('error', fail);
    w.postMessage(message);
  })));
}
const pass = (n: number): Promise<Record<string, number>[]> => ask({ pass: n });

const result = buffers[bounces & 1] ?? buffers[0];
let buried = 0;

/**
 * A place shut in on every side, in a hollow of the wall or under a floor, holds less than this part of the open air's light: it has nothing to tell the probes round it.
 * Of all probes in the open hardly one lies between a hundred-thousandth and three (2026-12-24). Above that come dim rooms, which keep the light they have: taken for
 * hollows too, those behind the hall's last piers were filled with the day outside their walls.
 */
const UNLIT = 2e-5;
const NEAR_ONE: readonly Triple[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** Two steps, so that a probe in a roof takes the light of the room under it and not of the sky over it. */
const NEAR_TWO: readonly Triple[] = Array.from({ length: 125 }, (_, i): Triple => [(i % 5) - 2, (Math.floor(i / 5) % 5) - 2, Math.floor(i / 25) - 2]);

/**
 * Probes inside solids take the light of the darkest lit one within two steps, the rest ring by ring, so that a point whose every probe is buried still reads something near. The
 * darkest: in a wall between a bright court and a dim room a corner of the court that is a little dark passes for shade, a corner of the room that glows does not.
 */
function fill(): void {
  let base = 0;
  GRIDS.forEach((grid, g) => {
    const start = base;
    base += probesOf(grid);
    if (only === null || only.includes(g)) fillGrid(grid, start);
  });
}

function fillGrid(grid: Grid, base: number): void {
  const [nx, ny, nz] = grid.size;
  const known = new Uint8Array(probesOf(grid));
  for (let i = 0; i < known.length; i += 1) {
    const at = (base + i) * PROBE_FLOATS;
    known[i] = [12, 13, 14, 15, 16, 17].some((k) => (result[at + k] ?? 0) > 0) && (result[at + 4] ?? 0) > UNLIT * (open[4] ?? 0) ? 1 : 0;
    if (known[i] === 0) buried += 1;
  }
  for (let ring = 0; ring < 6; ring += 1) {
    const around = ring === 0 ? NEAR_TWO : NEAR_ONE;
    const found: (readonly [number, number])[] = [];
    for (let i = 0; i < known.length; i += 1) {
      if (known[i] !== 0) continue;
      const x = i % nx;
      const y = Math.floor(i / nx) % ny;
      const z = Math.floor(i / (nx * ny));
      let darkest = -1;
      let least = Infinity;
      for (const [dx, dy, dz] of around) {
        const [a, b, c] = [x + dx, y + dy, z + dz];
        if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue;
        const j = a + nx * (b + ny * c);
        const light = result[(base + j) * PROBE_FLOATS + 4] ?? 0;
        if (known[j] === 0 || light >= least) continue;
        least = light;
        darkest = j;
      }
      if (darkest !== -1) found.push([i, darkest]);
    }
    for (const [i, from] of found) {
      known[i] = 1;
      for (let k = 0; k < 12; k += 1) result[(base + i) * PROBE_FLOATS + k] = result[(base + from) * PROBE_FLOATS + k] ?? 0;
    }
  }
}

try {
  await pass(-2);
  const first = await pass(-1);
  const total = (key: string, from: Record<string, number>[]): number => from.reduce((n, r) => n + (r[key] ?? 0), 0);
  say(`${String(probes)} probes, ${(total('rays', first) / 1e6).toFixed(1)} million rays`);
  smooth(GRIDS, buffers[0], doubt, PROBE_FLOATS, 2);
  for (let i = 0; i < bounces; i += 1) {
    await pass(i);
    const now = buffers[(i + 1) & 1] ?? buffers[0];
    const before = buffers[i & 1] ?? buffers[1];
    smooth(GRIDS, now, doubt, PROBE_FLOATS, i === bounces - 1 ? 4 : 2);
    let moved = 0;
    let light = 0;
    for (let at = 4; at < now.length; at += PROBE_FLOATS) {
      moved += Math.abs((now[at] ?? 0) - (before[at] ?? 0));
      light += now[at] ?? 0;
    }
    say(`bounce ${String(i + 1)}: ${((100 * moved) / light).toFixed(2)} % of the light changed`);
  }
  fill();
  if (process.argv.some((a) => a.startsWith('--check'))) {
    const { surfacePoints, report } = await load<typeof CheckModule>('./check.ts');
    const { points, regions } = surfacePoints(scene.set, scene.rooms, seed, 2400);
    const pairs = await ask<{ readonly pairs: Float32Array }>({ pass: bounces, points, rays: 384 });
    const whole = new Float32Array(points.length / 3);
    pairs.forEach((p) => { p.pairs.forEach((v, i) => { if (v !== 0) whole[i] = v; }); });
    report(points, whole, regions).forEach(say);
  }
} finally {
  await Promise.all(workers.map((w) => w.terminate()));
}
if (option('check') === 'only') process.exit(0);

const texels = new Uint32Array(probes * WORDS);
for (let i = 0; i < probes; i += 1) encodeProbe(result.subarray(i * PROBE_FLOATS, (i + 1) * PROBE_FLOATS), texels, i * WORDS);
const text = gzipSync(packWords(texels), { level: 9 }).toString('base64');
mkdirSync(out, { recursive: true });
// An earlier, longer field left more parts than this one has.
for (const name of readdirSync(out)) if (/^field-data-\d+\.ts$/.test(name)) rmSync(join(out, name));
const parts = Math.ceil(text.length / PART);
const names: string[] = [];
for (let i = 0; i < parts; i += 1) {
  const name = `field-data-${String(i + 1)}`;
  names.push(name);
  writeFileSync(join(out, `${name}.ts`), `// Generated by npm run light (scripts/light/bake.ts): the traced light field, part ${String(i + 1)} of ${String(parts)}. Gzipped probes in base64.\nexport default '${text.slice(i * PART, (i + 1) * PART)}';\n`);
}
writeFileSync(join(out, 'field-shape.ts'), [
  '// Generated by npm run light (scripts/light/bake.ts): the shape of the traced light field and the light of open air.',
  "import type { Grid } from './field.js';",
  '',
  `export const FIELD_GRIDS: readonly Grid[] = ${JSON.stringify(GRIDS)};`,
  `export const FIELD_OPEN: readonly number[] = ${JSON.stringify(open)};`,
  `export const FIELD_BAKE = ${JSON.stringify({ triangles: scene.count, rays, seed, bounces, lamps: scene.lamps.length })} as const;`,
  '/** The packed probes, each part a module of its own that the page loads beside the model. */',
  `export const FIELD_PARTS: readonly (() => Promise<{ readonly default: string }>)[] = [${names.map((n) => `() => import('./${n}.js')`).join(', ')}];`,
  '',
].join('\n'));
say(`${String(buried)} probes stand inside solids; ${(text.length / 1024).toFixed(0)} KiB in ${String(parts)} parts, to ${out}`);
if (process.argv.includes('--dump')) writeFileSync(join(out, 'field.f32'), Buffer.from(result.buffer as ArrayBuffer));
