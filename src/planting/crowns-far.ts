/**
 * Central Park's trees beyond the site, one entry each: a jittered grid with a crown in every cell where the land map lets one stand. Near the site they grow
 * as real trees (`ring`, drawn like the site's own); farther out they are the bodies of ./far-trees.ts. The same grid as a picture tells the ground where
 * their shade falls (./land-material.ts). Every tree here is filler; how thick they stand follows surveyed totals (surroundings.md [K1], [K2]: about half
 * the park, one per 100 m²).
 */
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { PARK_EDGE_Z } from '../model/site/ground.js';
import { SEEN_BEYOND } from '../model/site/park-seen.js';
import { seeded } from '../model/site/random.js';
import type { Rgb } from './crown.js';
import { STREET_PLANE } from './far-lumps.js';
import { MAP, PARK, RING, wildY } from './land.js';
import { TEXELS } from './land-map.js';
import { ELM, MAPLE, OAK, OPEN, PARK_ACROSS, PARK_KINDS, PINE, SHRUB } from './park-kinds.js';
import { TONES, shaded, tintOf, toneFor, toneOf } from './park-tones.js';
import type { Plant, PlantedShape } from './plants.js';

/** One cell of the grid, metres: a crown to about 90 m² of wood. */
export const CELL = 9.5;
export const COLUMNS = Math.ceil((PARK.x1 - PARK.x0) / CELL);
export const ROWS = Math.ceil((PARK_EDGE_Z - PARK.z0) / CELL);
/** The largest crown radius the table can hold, and the tallest crown, metres: its bytes run from 0 to these. */
export const WIDEST = 9;
export const TALLEST = 25.5;

/** A tree drawn as one body (./far-trees.ts). */
export interface FarTree {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The tree's height and its crown's radius, metres. */
  readonly height: number;
  readonly radius: number;
  /** How far from the eye this body begins to grow in behind the tree's own leaves, metres; 0 for a tree that has none. */
  readonly from: number;
  /** One of the park's kinds (./park-kinds.ts) or STREET_PLANE (./far-lumps.ts). */
  readonly kind: number;
  /** 0 to 1: how it is turned, and a number of its own by which its boughs differ from its neighbours'. */
  readonly turn: number;
  readonly own: number;
  /** What its crown sends back of white light on the whole, linear. */
  readonly tone: Rgb;
}

export interface FarCrowns {
  /** Per cell: the crown's place in the cell (red across, green along), its radius, and its top over the ground, 0 for none. */
  readonly table: Uint8Array<ArrayBuffer>;
  readonly ring: readonly PlantedShape[];
  /** Every tree beyond the ring, the nearest to the museum first. */
  readonly far: readonly FarTree[];
}

/** Reads the land map's trees, and past its ends a wood of the same thickness. */
function thickness(map: Uint8Array, x: number, z: number, chance: number): number {
  const i = Math.floor(((x - MAP.x0) / MAP.side) * TEXELS);
  const j = Math.floor(((z - MAP.z0) / MAP.side) * TEXELS);
  if (i < 0 || i >= TEXELS || j < 0 || j >= TEXELS) return 0.45 + 0.4 * chance;
  const at = 4 * (j * TEXELS + i);
  // On a way the map's blue is not trees.
  return (map[at] ?? 0) > 115 ? 0 : (map[at + 2] ?? 0) / 255;
}

/** Bodies behind the park's leaves begin to grow in from here, and behind the avenue's planes, metres. */
const PARK_FROM = 32;
const STREET_FROM = 52;

/** A tree of the park with leaves of its own as a body. `turn` is any number of its own from 0 to 1. */
export function parkBody({ x, y, z, scale, wide = 1, shape, tint }: PlantedShape, turn: number): FarTree {
  const height = (PARK_KINDS[shape]?.habit.height ?? 16) * scale;
  return { x, y, z, height, radius: ((PARK_ACROSS[shape] ?? 12) / 2) * scale * wide, from: PARK_FROM, kind: shape, turn, own: (turn * 7.31) % 1, tone: toneOf(tint) };
}

/** A plane tree of the avenue as a body: its crown's radius is a little under its boughs' reach, so its own leaves stand out of it. */
export function streetBody({ x, y, z, scale, tint: [r, , b] = [1, 1, 1] }: Plant, turn: number): FarTree {
  const [hue, light] = [Math.min(1, Math.max(0, 0.45 + 1.2 * (r - b))), 0.74 + 0.52 * Math.min(1, Math.max(0, 0.5 + 1.4 * (r - 1)))];
  const tone: Rgb = [0.067 * (0.72 + 0.7 * hue) * light, 0.122 * (0.86 + 0.27 * hue) * light, 0.029 * (0.92 - 0.1 * hue) * light];
  return { x, y, z, height: 10.4 * scale, radius: 2.7 * scale, from: STREET_FROM, kind: STREET_PLANE, turn, own: (turn * 7.31) % 1, tone };
}

/** What stands in the woods, the usual kinds more than once, and what under them. */
const WOOD = [OAK, ELM, MAPLE, OAK, MAPLE, ELM, PINE, OAK, MAPLE, OPEN, ELM, OAK] as const;
/** Trees of one kind keep company over about this far, metres. */
const COMPANY = 46;

/** A tree of the woods: its kind, its crown's radius and its height, metres. One in six is an old giant, one in three a young one; `size` and `more` are 0 to 1. */
function grown(kind: number, size: number, more: number): { readonly radius: number; readonly top: number } {
  const [radius, top] = size < 0.17 ? [7 + 1.9 * more, 19 + 5.5 * more] : size < 0.68 ? [4.9 + 2.3 * more, 13.5 + 7 * ((size * 7.7) % 1)] : [3.1 + 1.7 * more, 8 + 6 * ((size * 7.7) % 1)];
  if (kind === PINE) return { radius: radius * 0.68, top: Math.min(24.5, top * 1.12) };
  return { radius: kind === MAPLE ? radius * 0.88 : radius, top };
}

/** A tree of the ring round the site, whose leaves and stem are drawn like the site's own. */
const ringTree = (x: number, z: number, kind: number, across: number, top: number, turn: number, tone: Rgb): PlantedShape => {
  const scale = top / (PARK_KINDS[kind]?.habit.height ?? 16);
  return { x, y: wildY(x, z) - 0.15, z, scale, wide: across / (PARK_ACROSS[kind] ?? 12) / scale, yaw: turn * Math.PI * 2, shape: kind, tint: tintOf(tone) };
};

export function farCrowns(map: Uint8Array): FarCrowns {
  const random = seeded(1858);
  const company = seeded(97);
  const table = new Uint8Array(COLUMNS * ROWS * 4);
  // The photograph's own trees first; the others give way to them.
  const ring: PlantedShape[] = SEEN_BEYOND.map(([x, z, kind, across, top, name, light = 1], k) => {
    const [r, g, b] = TONES[name];
    return ringTree(x, z, kind, across, top, (0.37 + 0.618 * k) % 1, shaded([r * light, g * light, b * light], 0.5, 0.5));
  });
  const far: FarTree[] = [];
  // Which kinds and tones keep together: one draw to a square of the park, run into its neighbours' by each tree's own.
  const across = Math.ceil((PARK.x1 - PARK.x0) / COMPANY) + 2;
  const groves = Float32Array.from({ length: across * (Math.ceil((PARK_EDGE_Z - PARK.z0) / COMPANY) + 2) * 2 }, company);
  for (let j = 0; j < ROWS; j += 1) {
    for (let i = 0; i < COLUMNS; i += 1) {
      const [u, v, chance, size, look, turn] = [random(), random(), random(), random(), random(), random()];
      const x = PARK.x0 + (i + 0.1 + 0.8 * u) * CELL;
      const z = PARK.z0 + (j + 0.1 + 0.8 * v) * CELL;
      const thick = thickness(map, x, z, u);
      if (chance >= thick || z > PARK_EDGE_Z - 4) continue;
      const [a, b] = [(look * 13.7) % 1, (turn * 11.3) % 1];
      const grove = 2 * (Math.floor((x - PARK.x0) / COMPANY + 0.9 * a) + across * Math.floor((z - PARK.z0) / COMPANY + 0.9 * b));
      const [their, tones] = [groves[grove] ?? 0, groves[grove + 1] ?? 0];
      const kind = WOOD[Math.floor(((look < 0.45 ? their : (look * 5.3) % 1) * WOOD.length))] ?? OAK;
      const tone = toneFor(kind, turn < 0.4 ? tones : (turn * 7.9) % 1, a, b);
      const tree = grown(kind, size, look);
      const [radius, top] = [Math.min(WIDEST, tree.radius * (0.86 + 0.14 * thick)), tree.top];
      const inSite = x > SITE_MIN_X - 2 && x < SITE_MAX_X + 2 && z > SITE_MIN_Z - 2;
      if (inSite || SEEN_BEYOND.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.6 * (t[3] / 2 + radius))) continue;
      if (x > RING.x0 && x < RING.x1 && z > RING.z0) {
        ring.push(ringTree(x, z, kind, 2 * radius, top, turn, tone));
      } else {
        far.push({ x, y: wildY(x, z) - 0.1, z, height: top, radius, from: 0, kind, turn, own: a, tone });
        // Shrubs and saplings close the view under the crowns of a thick wood.
        if (thick > 0.55 && v < 0.62) {
          const [way, r] = [turn * 6.2832, 2.4 + 2.2 * u];
          const [sx, sz] = [x + 4.6 * Math.cos(way), z + 4.6 * Math.sin(way)];
          if (sz < PARK_EDGE_Z - 4 && thickness(map, sx, sz, u) > 0) far.push({ x: sx, y: wildY(x, z) - 0.6, z: sz, height: 3.4 + 2.2 * look, radius: r, from: 0, kind: SHRUB, turn: u, own: v, tone: toneFor(SHRUB, b, u, a) });
        }
      }
      const at = 4 * (j * COLUMNS + i);
      table[at] = Math.round((0.1 + 0.8 * u) * 255);
      table[at + 1] = Math.round((0.1 + 0.8 * v) * 255);
      table[at + 2] = Math.round((radius / WIDEST) * 255);
      table[at + 3] = Math.round((top / TALLEST) * 255);
    }
  }
  const away = far.map((tree) => ({ tree, d: Math.hypot(tree.x, tree.z + 100) }));
  away.sort((p, q) => p.d - q.d);
  return { table, ring, far: away.map(({ tree }) => tree) };
}
