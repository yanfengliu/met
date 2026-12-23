/**
 * Central Park's trees beyond the site, one entry each: a jittered grid with a crown in every cell where the land map lets one stand. Near the site they grow
 * as real trees (`ring`, drawn like the site's own); farther out they are the bodies of ./far-trees.ts. The same grid as a picture tells the ground where
 * their shade falls (./land-material.ts). Every tree here is filler; how thick they stand follows surveyed totals (surroundings.md [K1], [K2]: about half
 * the park, one per 100 m²).
 */
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { PARK_EDGE_Z } from '../model/site/ground.js';
import { seeded } from '../model/site/random.js';
import { PARK_TREE_HEIGHT } from './kinds.js';
import { MAP, PARK, RING, wildY } from './land.js';
import { TEXELS } from './land-map.js';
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
  /** Whether it has leaves of its own near by, so that this body only grows in as the eye draws off. */
  readonly leafy: boolean;
  /** 0 to 1: a turn that also picks the shape, a hue from blue-green to yellow-green, and how light it is. */
  readonly turn: number;
  readonly hue: number;
  readonly light: number;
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

/** A tree of the leaf layer as a body: its crown's radius is a little under its boughs' reach, so its own leaves stand out of it. `tall` and `wide` are its kind's. */
export function bodyOf(p: Plant, turn: number, tall = PARK_TREE_HEIGHT * 0.97, wide = 5.6): FarTree {
  const [r, , b] = p.tint ?? [1, 1, 1];
  return { x: p.x, y: p.y, z: p.z, height: tall * p.scale, radius: wide * p.scale, leafy: true, turn, hue: Math.min(1, Math.max(0, 0.45 + 1.2 * (r - b))), light: Math.min(1, Math.max(0, 0.5 + 1.4 * (r - 1))) };
}

export function farCrowns(map: Uint8Array): FarCrowns {
  const random = seeded(1858);
  const table = new Uint8Array(COLUMNS * ROWS * 4);
  const ring: PlantedShape[] = [];
  const far: FarTree[] = [];
  for (let j = 0; j < ROWS; j += 1) {
    for (let i = 0; i < COLUMNS; i += 1) {
      const [u, v, chance, size, look, turn] = [random(), random(), random(), random(), random(), random()];
      const x = PARK.x0 + (i + 0.1 + 0.8 * u) * CELL;
      const z = PARK.z0 + (j + 0.1 + 0.8 * v) * CELL;
      const thick = thickness(map, x, z, u);
      if (chance >= thick || z > PARK_EDGE_Z - 4) continue;
      let radius = (4.3 + 3.1 * size) * (0.8 + 0.2 * thick);
      let top = 12 + 5 * size + 3 * look;
      const light = 0.5 + (turn - 0.5) * 0.9;
      if (x > RING.x0 && x < RING.x1 && z > RING.z0) {
        const inSite = x > SITE_MIN_X - 3 && x < SITE_MAX_X + 3 && z > SITE_MIN_Z - 3;
        // Seven in ten of the ring's cells: real crowns are wider than the grid's.
        if (inSite || look >= 0.7) continue;
        const warm = 0.3 * (u - 0.5);
        const l = 0.86 + 0.28 * turn;
        const scale = 0.78 + 0.42 * size;
        ring.push({ x, y: wildY(x, z) - 0.15, z, scale, yaw: turn * Math.PI * 2, shape: Math.floor(v * 3) % 3, tint: [l * (1 + warm), l * (1 + 0.3 * warm), l * (1 - 0.5 * warm)] });
        radius = 5.6 * scale;
        top = PARK_TREE_HEIGHT * scale;
      } else {
        far.push({ x, y: wildY(x, z) - 0.1, z, height: top, radius, leafy: false, turn, hue: (u + look) / 2, light });
        // Shrubs and saplings close the view under the crowns of a thick wood.
        if (thick > 0.55 && v < 0.62) {
          const [a, r] = [turn * 6.2832, 2.4 + 2.2 * u];
          const [sx, sz] = [x + 4.6 * Math.cos(a), z + 4.6 * Math.sin(a)];
          if (sz < PARK_EDGE_Z - 4 && thickness(map, sx, sz, u) > 0) far.push({ x: sx, y: wildY(x, z) - 1, z: sz, height: 3.4 + 2.2 * look, radius: r, leafy: false, turn: u, hue: v, light: 0.3 * light });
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
  away.sort((a, b) => a.d - b.d);
  return { table, ring, far: away.map(({ tree }) => tree) };
}
