/**
 * npm run light:reference: holds the page's light against another renderer. Blender's Cycles path-traces the very triangles, reflectances, glass, sun and sky the
 * bake (../bake.ts) sees, from a few of the page's cameras, and each pixel is compared with what the page's light gives that place: the sun's beam and the
 * traced field. Matt surfaces only, no lamps and no gain, since those are choices of the picture and not of the light's travel.
 * It needs Blender (--blender=<exe>, else the newest under Program Files); nothing the page or its tests use depends on it.
 * Options: --out=<folder> (default tmp/light-reference), --samples=512, --only=<view>, --field=<folder> (a field baked before with --dump), --keep (use the pictures already there).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

import { createServer } from 'vite';

import type * as Daylight from '../../../src/viewer/light/daylight.js';
import type * as FieldModule from '../../../src/viewer/light/field.js';
import type * as FilmModule from '../../../src/viewer/light/film.js';
import type * as SceneModule from '../scene.js';
import type * as TracerModule from '../tracer.js';
import type * as PngModule from './png.js';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const { ClearSky, GROUND_ALBEDO, SUN_LIGHT } = await load<typeof Daylight>('../../../src/viewer/light/daylight.ts');
const { FieldReader } = await load<typeof FieldModule>('../../../src/viewer/light/field.ts');
const { film } = await load<typeof FilmModule>('../../../src/viewer/light/film.ts');
const { GLOW_MOST, KIND, PANEL, Tracer, channel } = await load<typeof TracerModule>('../tracer.ts');
const { png } = await load<typeof PngModule>('./png.ts');

type Triple = readonly [number, number, number];
interface View { readonly name: string; readonly from: Triple; readonly to: Triple; readonly fov: number; readonly exposure: number }

/** The page's cameras (src/viewer/presets.ts), and the exposure each picture is shown at; the figures do not use it. */
const VIEWS: readonly View[] = [
  { name: 'front', from: [0, 1.7, 44], to: [0, 14, 0], fov: 50, exposure: 0.55 },
  { name: 'landing', from: [2.2, 5.6, 8], to: [0, 6.2, -1.2], fov: 45, exposure: 0.55 },
  { name: 'hall-north', from: [6, 5.71, -15.6], to: [30, 13.1, -17.6], fov: 55, exposure: 22 },
  { name: 'hall-doors', from: [0, 5.71, -21], to: [0, 7.2, -2], fov: 60, exposure: 22 },
];
const WIDTH = 800;
const HEIGHT = 450;

const option = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const root = resolve(import.meta.dirname, '../../..');
const out = resolve(option('out') ?? join(root, 'tmp/light-reference'));
const views = VIEWS.filter((v) => option('only') === undefined || option('only') === v.name);
const started = performance.now();
const say = (text: string): void => { console.log(`${((performance.now() - started) / 1000).toFixed(1).padStart(6)} s  ${text}`); };
mkdirSync(out, { recursive: true });

function blender(): string {
  const named = option('blender');
  if (named !== undefined) return named;
  const home = 'C:/Program Files/Blender Foundation';
  const found = (existsSync(home) ? readdirSync(home) : []).map((v) => join(home, v, 'blender.exe')).filter((p) => existsSync(p)).sort();
  return found.at(-1) ?? 'blender';
}

function run(command: string, args: readonly string[], what: string): string {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true });
  if (status !== 0) throw new Error(`${what} failed (${String(status)}):\n${stdout.slice(-2000)}\n${stderr.slice(-2000)}`);
  return stdout;
}

const server = await createServer({ configFile: false, root, cacheDir: join(root, 'node_modules/.vite-met/light-reference'), appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
let scene: SceneModule.LightScene;
try {
  const { lightScene } = await server.ssrLoadModule('/scripts/light/scene.ts') as typeof SceneModule;
  scene = lightScene(KIND, new Set(['hunt-entrance-south', 'hunt-entrance-middle', 'hunt-entrance-north']), true);
} finally {
  await server.close();
}
const { triangles, words } = scene.set;
const tracer = new Tracer(scene.set);
const sky = new ClearSky(scene.toSun);
const ground = sky.onGround().map((v, k) => (v * (GROUND_ALBEDO[k] ?? 0)) / Math.PI);
say(`${String(scene.count)} triangles`);

const folder = option('field') ?? join(out, 'field');
if (!existsSync(join(folder, 'field.f32'))) {
  run(process.execPath, ['scripts/light/bake.ts', '--alone', '--lamp-gain=0', '--glass-gain=1', '--glow=0', '--rays=224', '--bounces=6', '--threads=20', '--dump', `--out=${folder}`], 'the bake');
  say(`field without gains baked to ${folder}`);
}
const shape = readFileSync(join(folder, 'field-shape.ts'), 'utf8');
const constant = (name: string): unknown => JSON.parse(new RegExp(`${name}[^=]*= (.*?)( as const)?;`).exec(shape)?.[1] ?? 'null') as unknown;
const bytes = readFileSync(join(folder, 'field.f32'));
const reader = new FieldReader(constant('FIELD_GRIDS') as FieldModule.Grid[], new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4), constant('FIELD_OPEN') as number[]);

/** Of a pane's two faces each passes the root, so that both together pass what the bake lets through once. */
function faces(): Uint8Array {
  const twin = new Uint8Array(words.length);
  const glass: number[] = [];
  const seeThrough: ReadonlySet<number> = new Set([KIND.glass, KIND.leafGlass, KIND.clear]);
  for (let i = 0; i < words.length; i += 1) if (seeThrough.has((words[i] ?? 0) >>> 24)) glass.push(i);
  const alone = { corners: new Float32Array(glass.length * 9) };
  glass.forEach((i, n) => { for (let k = 0; k < 9; k += 1) alone.corners[9 * n + k] = triangles[9 * i + k] ?? 0; });
  // Glass is few enough to look through directly: the other face of a pane lies within a hand's breadth along the normal, over the same middle.
  const cells = new Map<string, number[]>();
  const middle = (n: number): Triple => [0, 1, 2].map((k) => (alone.corners[9 * n + k] ?? 0) + ((alone.corners[9 * n + 3 + k] ?? 0) + (alone.corners[9 * n + 6 + k] ?? 0)) / 3) as unknown as Triple;
  const key = (p: Triple): string => p.map((v) => Math.floor(v / 2)).join();
  const reach = (n: number): string[] => {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const [a, b] of [[0, 0], [1, 0], [0, 1]] as const) for (let k = 0; k < 3; k += 1) {
      const v = (alone.corners[9 * n + k] ?? 0) + a * (alone.corners[9 * n + 3 + k] ?? 0) + b * (alone.corners[9 * n + 6 + k] ?? 0);
      lo[k] = Math.min(lo[k] ?? v, v - 0.12);
      hi[k] = Math.max(hi[k] ?? v, v + 0.12);
    }
    const keys: string[] = [];
    for (let x = Math.floor((lo[0] ?? 0) / 2); x <= Math.floor((hi[0] ?? 0) / 2); x += 1) for (let y = Math.floor((lo[1] ?? 0) / 2); y <= Math.floor((hi[1] ?? 0) / 2); y += 1) for (let z = Math.floor((lo[2] ?? 0) / 2); z <= Math.floor((hi[2] ?? 0) / 2); z += 1) keys.push([x, y, z].join());
    return keys;
  };
  glass.forEach((_, n) => { for (const k of reach(n)) { const list = cells.get(k) ?? []; list.push(n); cells.set(k, list); } });
  glass.forEach((i, n) => {
    const p = middle(n);
    const at = 9 * n;
    const c = alone.corners;
    const normal = [(c[at + 4] ?? 0) * (c[at + 8] ?? 0) - (c[at + 5] ?? 0) * (c[at + 7] ?? 0), (c[at + 5] ?? 0) * (c[at + 6] ?? 0) - (c[at + 3] ?? 0) * (c[at + 8] ?? 0), (c[at + 3] ?? 0) * (c[at + 7] ?? 0) - (c[at + 4] ?? 0) * (c[at + 6] ?? 0)];
    const l = Math.hypot(...normal) || 1;
    for (const m of cells.get(key(p)) ?? []) {
      if (m === n) continue;
      const t = crossing(c, 9 * m, p, [(normal[0] ?? 0) / l, (normal[1] ?? 0) / l, (normal[2] ?? 0) / l]);
      if (Math.abs(t) > 1e-4 && Math.abs(t) < 0.12) { twin[i] = 1; break; }
    }
  });
  return twin;
}

/** Where a line crosses the triangle at `at`, along its direction; NaN where it does not. */
function crossing(c: Float32Array, at: number, o: Triple, d: Triple): number {
  const g = (k: number): number => c[at + k] ?? 0;
  const p = [d[1] * g(8) - d[2] * g(7), d[2] * g(6) - d[0] * g(8), d[0] * g(7) - d[1] * g(6)] as const;
  const det = g(3) * p[0] + g(4) * p[1] + g(5) * p[2];
  if (Math.abs(det) < 1e-12) return NaN;
  const s = [o[0] - g(0), o[1] - g(1), o[2] - g(2)] as const;
  const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det;
  const q = [s[1] * g(5) - s[2] * g(4), s[2] * g(3) - s[0] * g(5), s[0] * g(4) - s[1] * g(3)] as const;
  const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
  return u < 0 || v < 0 || u + v > 1 ? NaN : (g(6) * q[0] + g(7) * q[1] + g(8) * q[2]) / det;
}

const picture = (name: string): string => join(out, `${name}.f32`);
if (!process.argv.includes('--keep') || views.some((v) => !existsSync(picture(v.name)))) {
  const [w, h] = [1024, 512];
  const dome = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    // Blender's map: across from -pi to pi backwards, up from the nadir; its z is our y and its y our -z.
    const a = -((i + 0.5) / w - 0.5) * 2 * Math.PI;
    const e = ((j + 0.5) / h - 0.5) * Math.PI;
    const d = [Math.cos(e) * Math.cos(a), Math.sin(e), -Math.cos(e) * Math.sin(a)] as const;
    dome.set([...(d[1] >= 0 ? sky.mean(...d) : ground), 1], 4 * (i + w * j));
  }
  writeFileSync(join(out, 'triangles.f32'), new Uint8Array(triangles.buffer.slice(0)));
  writeFileSync(join(out, 'words.u32'), new Uint8Array(words.buffer.slice(0)));
  writeFileSync(join(out, 'twins.u8'), faces());
  writeFileSync(join(out, 'sky.f32'), new Uint8Array(dome.buffer));
  writeFileSync(join(out, 'job.json'), JSON.stringify({ views, width: WIDTH, height: HEIGHT, sky: [w, h], sun: SUN_LIGHT, toSun: scene.toSun, samples: Number(option('samples') ?? 512), glowMost: GLOW_MOST, panel: PANEL, kinds: KIND }));
  say(run(blender(), ['-b', '--factory-startup', '-P', join(import.meta.dirname, 'cycles.py'), '--', out], 'Blender').split('\n').filter((l) => l.startsWith('met:')).join('\n          '));
}

const facing: [number, number, number] = [0, 0, 0];
/** What the page's light gives the pixel: nothing where the ray meets the sky. */
function ours(o: Triple, d: Triple, into: Float32Array): 'sky' | 'surface' {
  const hit = tracer.first(...o, ...d, 900);
  if (hit === -1) return 'sky';
  const seen = [tracer.tint[0] ?? 0, tracer.tint[1] ?? 0, tracer.tint[2] ?? 0];
  const word = words[hit] ?? 0;
  const e = hit * 9;
  const g = (k: number): number => triangles[e + k] ?? 0;
  facing[0] = g(4) * g(8) - g(5) * g(7);
  facing[1] = g(5) * g(6) - g(3) * g(8);
  facing[2] = g(3) * g(7) - g(4) * g(6);
  const l = (tracer.side < 0 ? -1 : 1) / (Math.hypot(...facing) || 1);
  for (let k = 0; k < 3; k += 1) facing[k] = (facing[k] ?? 0) * l;
  const p = [0, 1, 2].map((k) => (o[k] ?? 0) + (d[k] ?? 0) * tracer.t + (facing[k] ?? 0) * 2e-3) as unknown as Triple;
  const light = new Float32Array(3);
  reader.irradiance(...p, ...facing, light);
  const cosine = facing[0] * scene.toSun[0] + facing[1] * scene.toSun[1] + facing[2] * scene.toSun[2];
  const sun = cosine > 0 && tracer.clear(...p, ...scene.toSun, 600);
  for (let k = 0; k < 3; k += 1) {
    const beam = sun ? ((SUN_LIGHT[k] ?? 0) * cosine * (tracer.tint[k] ?? 0)) / Math.PI : 0;
    const own = channel(word, 16 - 8 * k);
    into[k] = (word >>> 24 === KIND.diffuser ? own * GLOW_MOST + ((light[k] ?? 0) + beam) * PANEL : ((light[k] ?? 0) + beam) * own) * (seen[k] ?? 0);
  }
  return 'surface';
}

const levels = [0.05, 0.25, 0.5, 0.75, 0.95];
for (const view of views) {
  const raw = readFileSync(picture(view.name));
  const cycles = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const mine = new Float32Array(WIDTH * HEIGHT * 3);
  const theirs = new Float32Array(WIDTH * HEIGHT * 3);
  const surface = new Uint8Array(WIDTH * HEIGHT);
  const ahead = [view.to[0] - view.from[0], view.to[1] - view.from[1], view.to[2] - view.from[2]] as const;
  const length = Math.hypot(...ahead);
  const f = [ahead[0] / length, ahead[1] / length, ahead[2] / length] as const;
  const flat = Math.hypot(f[0], f[2]);
  const r = [-f[2] / flat, 0, f[0] / flat] as const;
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]] as const;
  const tan = Math.tan((view.fov * Math.PI) / 360);
  const one = new Float32Array(3);
  for (let j = 0; j < HEIGHT; j += 1) for (let i = 0; i < WIDTH; i += 1) {
    const x = ((2 * (i + 0.5)) / WIDTH - 1) * tan * (WIDTH / HEIGHT);
    const y = (1 - (2 * (j + 0.5)) / HEIGHT) * tan;
    const d = [0, 1, 2].map((k) => (f[k] ?? 0) + (r[k] ?? 0) * x + (u[k] ?? 0) * y);
    const l = Math.hypot(...d);
    const at = i + WIDTH * j;
    one.fill(0);
    surface[at] = ours(view.from, [(d[0] ?? 0) / l, (d[1] ?? 0) / l, (d[2] ?? 0) / l], one) === 'surface' ? 1 : 0;
    for (let k = 0; k < 3; k += 1) {
      theirs[3 * at + k] = cycles[4 * (i + WIDTH * (HEIGHT - 1 - j)) + k] ?? 0;
      mine[3 * at + k] = surface[at] === 1 ? one[k] ?? 0 : theirs[3 * at + k] ?? 0;
    }
  }
  // Pixels away from every edge and shadow line: there one ray's answer and the mean of a pixel mean the same.
  const ratios: number[] = [];
  const at = (a: Float32Array, i: number, j: number): number => a[3 * (i + WIDTH * j) + 1] ?? 0;
  for (let j = 2; j < HEIGHT - 2; j += 2) for (let i = 2; i < WIDTH - 2; i += 2) {
    const here = [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]] as const;
    if (here.some(([a, b]) => surface[i + a + WIDTH * (j + b)] !== 1)) continue;
    const [m, c] = [at(mine, i, j), at(theirs, i, j)];
    if (c < 1e-5 || here.some(([a, b]) => Math.abs(at(mine, i + a, j + b) / m - 1) > 0.15 || Math.abs(at(theirs, i + a, j + b) / c - 1) > 0.15)) continue;
    ratios.push(m / c);
  }
  ratios.sort((a, b) => a - b);
  const share = (test: (r: number) => boolean): string => ((100 * ratios.filter(test).length) / ratios.length).toFixed(1);
  say(`${view.name}: ${String(ratios.length)} pixels; ours over Cycles ${levels.map((q) => (ratios[Math.floor(q * (ratios.length - 1))] ?? 0).toFixed(2)).join(' ')} at 5, 25, 50, 75, 95 %; within a quarter ${share((v) => v > 0.8 && v < 1.25)} %, over twice ${share((v) => v > 2)} %, under half ${share((v) => v < 0.5)} %`);
  const show = (light: Float32Array): Uint8Array => {
    const rgb = new Uint8Array(WIDTH * HEIGHT * 3);
    for (let n = 0; n < rgb.length; n += 3) film([(light[n] ?? 0) * view.exposure, (light[n + 1] ?? 0) * view.exposure, (light[n + 2] ?? 0) * view.exposure]).forEach((v, k) => { rgb[n + k] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); });
    return rgb;
  };
  // Blue where ours is darker, red where it is brighter; full colour at a factor of two.
  const apart = new Uint8Array(WIDTH * HEIGHT * 3);
  for (let n = 0; n < WIDTH * HEIGHT; n += 1) {
    const stops = surface[n] === 1 ? Math.max(-1, Math.min(1, Math.log2(((mine[3 * n + 1] ?? 0) + 1e-5) / ((theirs[3 * n + 1] ?? 0) + 1e-5)))) : 0;
    apart.set([255 * (1 + Math.min(0, stops)), 255 * (1 - Math.abs(stops)), 255 * (1 - Math.max(0, stops))].map(Math.round), 3 * n);
  }
  writeFileSync(join(out, `${view.name}-ours.png`), png(show(mine), WIDTH, HEIGHT));
  writeFileSync(join(out, `${view.name}-cycles.png`), png(show(theirs), WIDTH, HEIGHT));
  writeFileSync(join(out, `${view.name}-apart.png`), png(apart, WIDTH, HEIGHT));
}
say(`pictures in ${out}`);
