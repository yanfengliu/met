/**
 * One seamless tile of weathered stone's own surface, for the Temple of Dendur and the granite round it: how it slopes, not how high it is, so that a shader turns its
 * normal with one read and a far view, which averages the slopes, comes out smooth. Red and green are the slope along and up the tile (128 is level, 100 more is one in
 * one), blue is how deep a point lies in a pit, alpha the speckle of the grain. Pits are 1.6 to 9 texels in radius, most of them small: laid at 1.35 tiles to the metre
 * they are 5 to 25 mm, as interior-images.md #13 and #41 show them on the plinth's old stones and, thinly, on the walls.
 * No three.js here: a helper can draw it (./dendur-work.ts).
 */
import { seeded } from '../site/random.js';

/** Texels along a side of the tile. */
export const GRAIN_SIDE = 256;
const SIDE = GRAIN_SIDE;
const MASK = SIDE - 1;
const PITS = 230;
/** A choice: it sets where the pits fall. */
const SEED = 0xe3d2e57f;

/** Adds a smooth periodic field of `n` knots a side, `high` texels from its middle to its peaks. */
function swell(height: Float32Array, knots: Float32Array, n: number, high: number): void {
  const cell = SIDE / n;
  const eased = Float32Array.from({ length: cell }, (_, k) => { const t = k / cell; return t * t * (3 - 2 * t); });
  for (let j = 0; j < SIDE; j++) {
    const row = Math.floor(j / cell);
    const ty = eased[j % cell] ?? 0;
    const above = (row * n) % knots.length, below = (((row + 1) % n) * n) % knots.length;
    for (let c = 0; c < n; c++) {
      const next = (c + 1) % n;
      const left = (knots[above + c] ?? 0) * (1 - ty) + (knots[below + c] ?? 0) * ty;
      const right = (knots[above + next] ?? 0) * (1 - ty) + (knots[below + next] ?? 0) * ty;
      const at = j * SIDE + c * cell;
      for (let i = 0; i < cell; i++) height[at + i] = (height[at + i] ?? 0) + high * (left + (right - left) * (eased[i] ?? 0));
    }
  }
}

/** Four bytes a texel, row after row. */
export function stoneTexels(): Uint8Array {
  const random = seeded(SEED);
  const knots = Float32Array.from({ length: 128 * 128 }, () => 2 * random() - 1);
  const height = new Float32Array(SIDE * SIDE);
  const hollow = new Float32Array(SIDE * SIDE);
  swell(height, knots, 8, 2.2);
  swell(height, knots, 32, 0.6);
  swell(height, knots, 128, 0.3);
  for (let k = 0; k < PITS; k++) {
    const [x, y] = [random() * SIDE, random() * SIDE];
    const r = 1.6 + 7.4 * random() ** 4;
    const deep = r * (0.4 + 0.45 * random());
    const [turn, wide] = [random() * 6.283, 0.65 + 0.35 * random()];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const reach = Math.ceil(r * 1.3);
    for (let j = -reach; j <= reach; j++) {
      for (let i = -reach; i <= reach; i++) {
        const dx = Math.floor(x) + i - x, dy = Math.floor(y) + j - y;
        // An oval with a lobe on one side: no pit is round.
        const [u, v] = [(dx * c + dy * s) / r, (dy * c - dx * s) / (r * wide)];
        const q = u * u * (1 + 0.35 * v) + v * v;
        if (q >= 1) continue;
        const at = ((Math.floor(y) + j) & MASK) * SIDE + ((Math.floor(x) + i) & MASK);
        const low = 1 - q;
        height[at] = (height[at] ?? 0) - deep * low * low;
        hollow[at] = Math.min(1, (hollow[at] ?? 0) + low * Math.min(1, 0.3 + r / 7));
      }
    }
  }
  const data = new Uint8Array(SIDE * SIDE * 4);
  const byte = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
  for (let j = 0; j < SIDE; j++) {
    const up = ((j + 1) & MASK) * SIDE, down = ((j - 1) & MASK) * SIDE, row = j * SIDE;
    for (let i = 0; i < SIDE; i++) {
      const at = 4 * (row + i);
      data[at] = byte(128 + 50 * ((height[row + ((i + 1) & MASK)] ?? 0) - (height[row + ((i - 1) & MASK)] ?? 0)));
      data[at + 1] = byte(128 + 50 * ((height[up + i] ?? 0) - (height[down + i] ?? 0)));
      data[at + 2] = byte(255 * (hollow[row + i] ?? 0));
      data[at + 3] = byte(128 + 105 * (random() + random() - 1) + 40 * (knots[(row + i) & 16383] ?? 0));
    }
  }
  return data;
}
