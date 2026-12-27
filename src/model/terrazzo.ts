/**
 * The ground of the museum's terrazzo floors: broken marble laid in tinted cement and ground flat, as the Great Hall's shows it at full size (interior-images.md #P1).
 * The chips there are a few millimetres to two centimetres across, ivory, straw, tan and the odd brown one, a tenth lighter or darker than their mean; the rows round its
 * fields are single files of larger broken pieces, six to fourteen centimetres, with brown joints. One seamless tile, read in metres by the finish (./finishes.ts):
 * - red, clouds a hand to half a metre wide, as the shared grain's (./finish-grain.ts);
 * - green, a chip's tone, half of it, so that the mean is about .5;
 * - blue, how yellow it is;
 * - alpha, the tone of the larger pieces, veined, and darkest in their joints.
 * A helper draws it as the page starts (src/viewer/help.ts), so nothing here imports three.js.
 */
import { seededRandom } from './lib/random.js';

export const TERRAZZO_SIDE = 1024;
/** Chips and larger pieces along one side of the tile, which the finish lays over 1.85 m: whole numbers of texels to a cell. */
const CHIPS = 128;
const PIECES = 16;
/** Marbles of the field: how many in a hundred, their light against the floor's own colour, and how yellow they are. */
const MARBLES = [[26, 1.17, 0.2], [38, 1.05, 0.5], [21, 0.9, 0.42], [11, 0.95, 1], [4, 0.74, 0.7]] as const;
const CEMENT = [0.86, 0.62] as const;

const byte = (v: number): number => Math.min(255, Math.max(0, Math.round(v * 255)));

/** Where a grid's stones lie in their cells, and how far each pushes its neighbours back. The grid wraps. */
interface Stones { readonly n: number; readonly x: Float64Array; readonly y: Float64Array; readonly push: Float64Array }
function stones(random: () => number, n: number, stray: number, uneven: number): Stones {
  const [x, y, push] = [new Float64Array(n * n), new Float64Array(n * n), new Float64Array(n * n)];
  for (let i = 0; i < n * n; i += 1) {
    x[i] = 0.5 + stray * (random() - 0.5);
    y[i] = 0.5 + stray * (random() - 0.5);
    push[i] = uneven * random() ** 2;
  }
  return { n, x, y, push };
}

/** For each texel, the stone it lies in, and how far from that stone's edge, in cells. A cell at a time, since its texels meet the same nine stones. */
function lay({ n, x, y, push }: Stones, each: (texel: number, stone: number, edge: number) => void): void {
  const cell = TERRAZZO_SIDE / n;
  const [near, px, py, back] = [new Int32Array(9), new Float64Array(9), new Float64Array(9), new Float64Array(9)];
  // Several texels meet the same pair of stones. In one cell their centres never move.
  const distances = new Float64Array(9 * 9);
  for (let c = 0; c < n * n; c += 1) {
    distances.fill(0);
    const [ci, cj] = [c % n, Math.floor(c / n)];
    for (let k = 0; k < 9; k += 1) {
      const [di, dj] = [(k % 3) - 1, Math.floor(k / 3) - 1];
      const s = ((cj + dj + n) % n) * n + ((ci + di + n) % n);
      near[k] = s;
      px[k] = di + (x[s] ?? 0);
      py[k] = dj + (y[s] ?? 0);
      back[k] = push[s] ?? 0;
    }
    for (let t = 0; t < cell * cell; t += 1) {
      const i = t % cell;
      const j = (t - i) / cell;
      const u = (i + 0.5) / cell;
      const v = (j + 0.5) / cell;
      let first = 99;
      let second = 99;
      let a = 0;
      let b = 0;
      for (let k = 0; k < 9; k += 1) {
        const dx = (px[k] ?? 0) - u;
        const dy = (py[k] ?? 0) - v;
        const d = dx * dx + dy * dy - (back[k] ?? 0);
        if (d < first) {
          second = first;
          b = a;
          first = d;
          a = k;
        } else if (d < second) {
          second = d;
          b = k;
        }
      }
      const pair = 9 * a + b;
      const apart = distances[pair] ||= Math.hypot((px[a] ?? 0) - (px[b] ?? 0), (py[a] ?? 0) - (py[b] ?? 0));
      each((cj * cell + j) * TERRAZZO_SIDE + ci * cell + i, near[a] ?? 0, (0.5 * (second - first)) / Math.max(1e-3, apart));
    }
  }
}

/** Adds clouds to `sum`: the knots of a grid that wraps, eased from one to the next. */
function cloud(random: () => number, n: number, weight: number, sum: Float64Array): void {
  const side = TERRAZZO_SIDE;
  const knots = Float64Array.from({ length: n * n }, () => (random() - 0.5) * weight);
  const ease = Float64Array.from({ length: side / n }, (_, i) => { const t = (i + 0.5) / (side / n); return t * t * (3 - 2 * t); });
  const step = side / n;
  for (let j = 0; j < side; j += 1) {
    const low = Math.floor(j / step) * n;
    const high = (low + n) % (n * n);
    const t = ease[j % step] ?? 0;
    for (let k = 0; k < n; k += 1) {
      const next = (k + 1) % n;
      const left = (knots[low + k] ?? 0) * (1 - t) + (knots[high + k] ?? 0) * t;
      const rise = (knots[low + next] ?? 0) * (1 - t) + (knots[high + next] ?? 0) * t - left;
      for (let i = 0, at = j * side + k * step; i < step; i += 1) sum[at + i] = (sum[at + i] ?? 0) + left + rise * (ease[i] ?? 0);
    }
  }
}

export function terrazzoTexels(): Uint8Array {
  const random = seededRandom(1901);
  const texels = new Uint8Array(TERRAZZO_SIDE * TERRAZZO_SIDE * 4);
  const clouds = new Float64Array(TERRAZZO_SIDE * TERRAZZO_SIDE).fill(0.5);
  for (const [n, weight] of [[4, 0.63], [16, 0.36], [64, 0.24]] as const) cloud(random, n, weight, clouds);
  for (let i = 0; i < clouds.length; i += 1) texels[4 * i] = byte(clouds[i] ?? 0);

  const chips = stones(random, CHIPS, 0.95, 0.42);
  const light = new Float64Array(CHIPS * CHIPS);
  const yellow = new Float64Array(CHIPS * CHIPS);
  for (let i = 0; i < light.length; i += 1) {
    let draw = random() * 100;
    const [, l, y] = MARBLES.find(([share]) => (draw -= share) < 0) ?? MARBLES[1];
    light[i] = l + 0.09 * (random() - 0.5);
    yellow[i] = y + 0.24 * (random() - 0.5);
  }
  lay(chips, (texel, stone, edge) => {
    // Between two chips lies a millimetre of cement.
    const bare = Math.min(1, Math.max(0, 1 - (edge - 0.015) / 0.07));
    const [l, y] = [light[stone] ?? 1, yellow[stone] ?? 0.5];
    texels[4 * texel + 1] = byte(0.5 * (l + (CEMENT[0] - l) * bare));
    texels[4 * texel + 2] = byte(y + (CEMENT[1] - y) * bare);
  });

  const pieces = stones(random, PIECES, 0.9, 0.3);
  const tones = Float64Array.from({ length: PIECES * PIECES }, () => 0.4 + 0.5 * random() ** 0.7);
  const veins = new Float64Array(TERRAZZO_SIDE * TERRAZZO_SIDE);
  for (const [n, weight] of [[32, 0.3], [128, 0.22], [256, 0.12]] as const) cloud(random, n, weight, veins);
  lay(pieces, (texel, stone, edge) => {
    const joint = Math.min(1, Math.max(0, 1 - (edge - 0.008) / 0.022));
    const tone = (tones[stone] ?? 0.7) + (veins[texel] ?? 0) - 0.12 * Math.max(0, 1 - Math.abs(veins[texel] ?? 0) / 0.012);
    texels[4 * texel + 3] = byte(tone + (0.26 - tone) * joint);
  });
  return texels;
}
