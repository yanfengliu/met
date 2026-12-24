/**
 * The sun's patches behind the windows as sources, for the light bake. Where the beam comes in by a window it lays a few square metres of floor or cill in a light that outshines
 * the whole room, and a probe's even rays meet them seldom or never: round every sunny window the light came out at half of what a path tracer finds there. So the beam is followed
 * once through all the windows, by rays side by side, and each place where one lands is a small lamp from then on: a probe draws a few of them by chance, each as often as it
 * counts there, and looks whether it sees them. Under a roof of glass the sun floods its whole court, and the even rays meet that. No imports at run time.
 */
import type { Outdoors } from './outdoors.js';
import type { Random } from './random.js';
import type { Tracer, TriangleSet } from './tracer.js';

type Triple = readonly [number, number, number];
type Kinds = Readonly<Record<'solid' | 'diffuser' | 'glass' | 'leafGlass' | 'clear' | 'far', number>>;

/** Metres between the rays that follow the beam, and how far up the beam they start. */
const STEP = 0.1;
const START = 500;
/** How many places a probe draws, and the light, in the field's units, under which it draws none. */
const DRAWS = 40;
const FAINT = 1e-5;
/** Place, facing, and what the beam's landing there sends straight ahead to the mean of a place a metre off, per colour. */
const FLOATS = 9;
/** Places that face one way within a cube of this many metres are one patch. From further than `NEAR` of its reaches, a patch is as good as a point. */
const PATCH = 2;
const NEAR = 4;

interface Patch { readonly from: number; readonly to: number; readonly centre: Triple; readonly reach: number; readonly facing: Triple; readonly power: number }

/** How a small lit place at `from[a…]` that faces `way[b…]` is seen from (x, y, z): the cosine over the square of the distance. */
function ahead(x: number, y: number, z: number, from: ArrayLike<number>, a: number, way: ArrayLike<number>, b: number): number {
  const [vx, vy, vz] = [x - (from[a] ?? 0), y - (from[a + 1] ?? 0), z - (from[a + 2] ?? 0)];
  const along = vx * (way[b] ?? 0) + vy * (way[b + 1] ?? 0) + vz * (way[b + 2] ?? 0);
  if (along <= 0) return 0;
  const square = vx * vx + vy * vy + vz * vz;
  return along / (Math.sqrt(square) * (square + (STEP * STEP) / Math.PI));
}

export class SunPatches {
  readonly patches: readonly Patch[];
  private readonly tracer: Tracer;
  private readonly normal: (triangle: number) => Triple;
  private readonly words: Uint32Array;
  private readonly clear: number;
  private readonly places: Float32Array;
  /** The weights of the patches, and of the places in a near one, up to and with each. */
  private readonly upTo: Float64Array;
  private readonly within: Float64Array;

  /** `normal`: a triangle's, by its number; `sent`: what a place in the beam sends on for each colour of its word: sun, glass and paint apart, that is the sun's light with its gain. */
  constructor(tracer: Tracer, set: TriangleSet, open: Outdoors, kinds: Kinds, toSun: Triple, normal: (triangle: number) => Triple, sent: Triple, paint: (word: number, colour: number) => number) {
    this.tracer = tracer;
    this.normal = normal;
    this.words = set.words;
    this.clear = kinds.clear;
    const [sx, sy, sz] = toSun;
    // Two ways across the beam.
    const side = Math.hypot(sx, sz) || 1;
    const [ax, az] = [sz / side, -sx / side];
    const [bx, by, bz] = [sy * az, sz * ax - sx * az, -sy * ax];
    const found = new Map<string, number[][]>();
    for (const [i, j] of this.panes(set, kinds, (x, y, z) => [(ax * x + az * z) / STEP, (bx * x + by * y + bz * z) / STEP])) {
      const [u, v] = [(i + 0.5) * STEP, (j + 0.5) * STEP];
      let up = START;
      let hit: number = -1;
      const [ox, oy, oz] = [u * ax + v * bx, v * by, u * az + v * bz];
      // The houses across the avenue throw no shadow on the page.
      for (let far = true; far; ) {
        hit = tracer.first(ox + up * sx, oy + up * sy, oz + up * sz, -sx, -sy, -sz, 2 * START);
        up -= tracer.t;
        far = hit !== -1 && (set.words[hit] ?? 0) >>> 24 === kinds.far;
        if (far) up -= 1e-3;
      }
      const word = set.words[hit] ?? 0;
      if (hit === -1 || word >>> 24 === kinds.diffuser || (tracer.side < 0 && word >>> 24 === kinds.solid) || !this.byWindow()) continue;
      const tint = [tracer.tint[0] ?? 0, tracer.tint[1] ?? 0, tracer.tint[2] ?? 0] as const;
      const n = normal(hit).map((c) => c * tracer.side);
      const [nx, ny, nz] = [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0];
      const [x, y, z] = [ox + up * sx + nx * 2e-3, oy + up * sy + ny * 2e-3, oz + up * sz + nz * 2e-3];
      if (open.face(x, y, z, nx, ny, nz)) continue;
      const key = [x / PATCH, y / PATCH, z / PATCH, 1.4 * nx, 1.4 * ny, 1.4 * nz].map((c, k) => (k < 3 ? Math.floor(c) : Math.round(c))).join();
      const own = found.get(key) ?? [];
      found.set(key, own);
      own.push([x, y, z, nx, ny, nz, ...([0, 1, 2] as const).map((k) => (sent[k] * tint[k] * paint(word, k) * STEP * STEP) / (4 * Math.PI * Math.PI))]);
    }
    let from = 0;
    this.patches = [...found.values()].map((own): Patch => {
      const mean = (k: number): number => own.reduce((sum, p) => sum + (p[k] ?? 0), 0) / own.length;
      const centre = [mean(0), mean(1), mean(2)] as const;
      from += own.length;
      return {
        from: from - own.length, to: from, centre, facing: [mean(3), mean(4), mean(5)], power: mean(7) * own.length,
        reach: Math.max(...own.map((p) => Math.hypot((p[0] ?? 0) - centre[0], (p[1] ?? 0) - centre[1], (p[2] ?? 0) - centre[2]))),
      };
    });
    this.places = Float32Array.from([...found.values()].flat(2));
    this.upTo = new Float64Array(this.patches.length);
    this.within = new Float64Array(Math.max(0, ...this.patches.map((p) => p.to - p.from)));
  }

  /** Whether the sun's beam, right after the tracer has followed it, came in by windows alone. The glass of a case on its way is none. */
  byWindow(): boolean {
    let upright = this.tracer.glazed > 0;
    this.tracer.passed((i) => { if ((this.words[i] ?? 0) >>> 24 !== this.clear && Math.abs(this.normal(i)[1]) > 0.5) upright = false; });
    return upright;
  }

  /** Hands over the light that the patches send to (x, y, z), as parts of the mean over all directions, with the ways it comes from; says how uncertain its sum is, squared. */
  aim(x: number, y: number, z: number, random: Random, each: (light: Triple, dx: number, dy: number, dz: number) => void): number {
    const { places, upTo } = this;
    let sum = 0;
    this.patches.forEach((p, n) => {
      const away = Math.hypot(x - p.centre[0], y - p.centre[1], z - p.centre[2]);
      sum += away < NEAR * p.reach + STEP ? this.spread(p, x, y, z) : p.power * ahead(x, y, z, p.centre, 0, p.facing, 0);
      upTo[n] = sum;
    });
    if (sum < FAINT) return 0;
    const first = random.next();
    let once = 0;
    let squares = 0;
    let n = 0;
    for (let k = 0; k < DRAWS; k += 1) {
      const want = ((k + first) / DRAWS) * sum;
      while (n < upTo.length - 1 && (upTo[n] ?? 0) <= want) n += 1;
      const p = this.patches[n];
      if (p === undefined) break;
      const whole = this.spread(p, x, y, z);
      if (whole <= 0) continue;
      // A patch is drawn as often as it counts for much; then one of its places, as often as that counts in it.
      const pick = random.next() * whole;
      let i = 0;
      while (i < p.to - p.from - 1 && (this.within[i] ?? 0) <= pick) i += 1;
      const o = (p.from + i) * FLOATS;
      const [vx, vy, vz] = [(places[o] ?? 0) - x, (places[o + 1] ?? 0) - y, (places[o + 2] ?? 0) - z];
      const d = Math.max(1e-3, Math.hypot(vx, vy, vz));
      if (!this.tracer.clear(x, y, z, vx / d, vy / d, vz / d, d - 5e-3)) continue;
      const share = (upTo[n] ?? 0) - (n === 0 ? 0 : (upTo[n - 1] ?? 0));
      const part = ((whole / share) * sum) / DRAWS / (places[o + 7] || 1);
      const { tint } = this.tracer;
      const light = [(places[o + 6] ?? 0) * (tint[0] ?? 0) * part, (places[o + 7] ?? 0) * (tint[1] ?? 0) * part, (places[o + 8] ?? 0) * (tint[2] ?? 0) * part] as const;
      each(light, vx / d, vy / d, vz / d);
      once += light[1];
      squares += light[1] * light[1];
    }
    return Math.max(0, squares - (once * once) / DRAWS);
  }

  /** What a patch would send, place by place, to one that saw all of it, in green; `within` then holds the sums on the way. */
  private spread(p: Patch, x: number, y: number, z: number): number {
    let sum = 0;
    for (let i = p.from; i < p.to; i += 1) {
      const o = i * FLOATS;
      sum += (this.places[o + 7] ?? 0) * ahead(x, y, z, this.places, o, this.places, o + 3);
      this.within[i - p.from] = sum;
    }
    return sum;
  }

  /** The cells of a net across the beam that an upright pane of glazing may cover. */
  private panes(set: TriangleSet, kinds: Kinds, across: (x: number, y: number, z: number) => readonly [number, number]): (readonly [number, number])[] {
    const cells = new Map<number, readonly [number, number]>();
    set.words.forEach((word, t) => {
      if ((word >>> 24 !== kinds.glass && word >>> 24 !== kinds.leafGlass) || Math.abs(this.normal(t)[1]) > 0.5) return;
      const c = Array.from(set.triangles.subarray(9 * t, 9 * t + 9));
      const corners = [[0, 0], [1, 0], [0, 1]].map(([a = 0, b = 0]) => across(...([0, 1, 2].map((k) => (c[k] ?? 0) + a * (c[3 + k] ?? 0) + b * (c[6 + k] ?? 0)) as [number, number, number])));
      const [us, vs] = [corners.map((p) => p[0]), corners.map((p) => p[1])];
      for (let i = Math.floor(Math.min(...us)); i <= Math.max(...us); i += 1) for (let j = Math.floor(Math.min(...vs)); j <= Math.max(...vs); j += 1) cells.set(i * 65536 + j, [i, j]);
    });
    return [...cells.values()];
  }
}
