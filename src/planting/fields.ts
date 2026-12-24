/**
 * Thousands of small things as plain arrays, laid out by squares of ground, the squares nearest the museum first: the park's far trees and the city's houses.
 * ./tiles.ts draws the squares in sight.
 */
import type { Part } from './arrays.js';
import type { House, Tank } from './city-kit.js';
import type { FarTree } from './crowns-far.js';

export interface Field {
  readonly count: number;
  /** Each thing's own numbers, by the names the shaders know them by. */
  readonly parts: Readonly<Record<string, Part>>;
  /** Five numbers to a square of ground: the ball round all that stands on it, and how many things that is. They follow one another in `parts`. */
  readonly squares: Float32Array<ArrayBuffer>;
}

/** Numbers in a square's entry. */
export const SQUARE_SIZE = 5;

/** The room a thing takes up, metres. */
type Room = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

/** `sizeAt` gives the side of the squares about a place, metres; `parts` give each thing's numbers in `list`'s order. */
function field<T>(list: readonly T[], room: (thing: T) => Room, sizeAt: (x: number, z: number) => number, parts: Readonly<Record<string, (thing: T) => readonly number[]>>): Field {
  const squares = new Map<string, { readonly things: T[]; readonly low: [number, number, number]; readonly high: [number, number, number] }>();
  for (const thing of list) {
    const [x0, y0, z0, x1, y1, z1] = room(thing);
    const size = sizeAt((x0 + x1) / 2, (z0 + z1) / 2);
    const key = `${String(size)} ${String(Math.floor((x0 + x1) / (2 * size)))} ${String(Math.floor((z0 + z1) / (2 * size)))}`;
    let square = squares.get(key);
    if (square === undefined) {
      square = { things: [], low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] };
      squares.set(key, square);
    }
    const { things, low, high } = square;
    things.push(thing);
    low[0] = Math.min(low[0], x0);
    low[1] = Math.min(low[1], y0);
    low[2] = Math.min(low[2], z0);
    high[0] = Math.max(high[0], x1);
    high[1] = Math.max(high[1], y1);
    high[2] = Math.max(high[2], z1);
  }
  const sorted = [...squares.values()].map(({ things, low, high }) => {
    const [x, y, z] = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];
    return { things, x, y, z, r: Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2, away: Math.hypot(x, y, z) };
  });
  sorted.sort((a, b) => a.away - b.away);
  const order = sorted.flatMap((s) => s.things);
  return {
    count: list.length,
    parts: Object.fromEntries(Object.entries(parts).map(([name, numbers]) => {
      const first = order[0];
      const each = first === undefined ? 1 : numbers(first).length;
      const array = new Float32Array(order.length * each);
      order.forEach((thing, k) => { array.set(numbers(thing), k * each); });
      return [name, { array, size: each }];
    })),
    squares: new Float32Array(sorted.flatMap(({ things, x, y, z, r }) => [x, y, z, r, things.length])),
  };
}

/** The far trees (./far-trees.ts), on squares of 160 m. */
export const treeField = (trees: readonly FarTree[]): Field => field(trees, (t) => [t.x - t.radius, t.y, t.z - t.radius, t.x + t.radius, t.y + t.height, t.z + t.radius], () => 160, {
  treeAt: (t) => [t.x, t.y, t.z, t.height],
  treeLook: (t) => [t.from > 0 ? -t.radius : t.radius, t.turn, t.kind, t.own],
  treeTone: (t) => [...t.tone, t.from],
});

/** The squares of the city's ground, metres: of about a block each near the museum, where the eye looks past one house at the next, and larger beyond. */
const cityGround = (x: number, z: number): number => (Math.abs(x) < 800 && z > 0 && z < 800 ? 80 : 240);

/** The houses' boxes (./city.ts), each in the square of its own middle. */
export const houseField = (houses: readonly House[]): Field => field(houses, (b) => [b.x0, b.y, b.z0, b.x1, b.y + b.h, b.z1], cityGround, {
  boxAt: (b) => [b.x0, b.y, b.z0, b.look.style],
  boxSize: (b) => [b.x1 - b.x0, b.h, b.z1 - b.z0, b.open],
  boxTint: (b) => [...b.look.tint, b.seed],
  boxHost: (b) => [...b.host, b.look.cut],
  boxPlan: (b) => [b.look.bay, b.look.storey, b.look.wide, b.look.tall],
  boxLean: (b) => b.lean,
});

/** The water tanks on the roofs, in the houses' own terms. */
export const tankField = (tanks: readonly Tank[]): Field => houseField(tanks.map(({ x, y, z, r, h, style, tint, host }, k) => ({
  x0: x - r, x1: x + r, z0: z - r, z1: z + r, y, h, seed: (k * 0.618034) % 1, open: 0, host, lean: [0, 0, 0, 0], look: { style, tint, bay: 1, storey: 1, wide: 0, tall: 0, cut: 0 },
})));
