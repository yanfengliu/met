/**
 * Structure of the McKim, Mead & White blocks: footings and the ground-floor slab, the upper floor slabs with their voids, and the interior walls on the
 * floor map's room lines (plan-data.ts). Every builder takes the wings it builds, so the north (1906–1913) and south (1914–1926) campaigns are separate steps.
 */
import type { Material } from 'three';

import type { Kit } from '../../build/types.js';
import { paving } from '../collection/paving.js';
import { FABRIC, put } from '../egypt/fabric.js';
import { egyptian, GRANITE } from '../egypt/plan.js';
import { palette } from '../palette.js';
import { FOOTING_DEPTH, LEVEL_G, OUTER_WALL, PARTITION, SLAB, SOUTH_LINK } from './dims.js';
import { buildJaharis, jaharisWall } from './jaharis.js';
import { MAP_WALLS } from './plan-data.js';
import { addBox, boxMatrix, UNDERGROUND } from './shapes.js';
import { ARMOR_COURT, ASTOR_COURT, ROMAN_COURT, insideAny, subtract } from './wings.js';
import type { Rect, Storey, Wing } from './wings.js';

/** Interior masonry partitions on the map's room lines, centred on them. E: the section cut reads them as solid. The collection hangs a relief on one (src/model/collection/spaces-b.ts). */
export { PARTITION } from './dims.js';

/** Lays one slab: the union of `rects` less `voids`, its top at `y`. */
function slab(kit: Kit, material: Material, rects: readonly Rect[], voids: readonly Rect[], y: number, thickness: number): void {
  for (const rect of rects) {
    for (const [x0, z0, x1, z1] of subtract(rect, voids)) addBox(kit, material, x0, y - thickness, z0, x1, y, z1);
  }
}

/** Footings under each block's outline and the ground-floor slab over them. */
export function buildFoundations(kit: Kit, wings: readonly Wing[]): void {
  wings.forEach((wing) => {
    for (const [x0, z0, x1, z1] of wing.outline) {
      // A strip footing under each outer edge, then the mat.
      const y0 = LEVEL_G - SLAB - FOOTING_DEPTH;
      const y1 = LEVEL_G - SLAB;
      const t = OUTER_WALL + 0.8;
      for (const [a, b, c, d] of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1, z1 - t]] as const) kit.add(UNDERGROUND, palette.granite, boxMatrix(a, y0, b, c, y1, d));
    }
    const ground = wing.storeys.find((s) => s.level === 'G');
    if (ground !== undefined) slab(kit, palette.sidewalk, ground.slab, ground.voids ?? [], ground.y, SLAB);
  });
}

/** The upper floor slabs (main floor and up) of each wing, lowest first. */
export function buildFloors(kit: Kit, wings: readonly Wing[]): void {
  wings.forEach((wing) => {
    wing.storeys.forEach((storey) => {
      if (storey.level === 'G') return;
      if (wing.block === 'south-j' && storey.level === '1') {
        const gallery: Rect = [SOUTH_LINK.x0, -22.1, SOUTH_LINK.x1, -13];
        slab(kit, palette.stoneFloor, storey.slab, [...(storey.voids ?? []), gallery], storey.y, SLAB);
        slab(kit, paving('greek'), [gallery], storey.voids ?? [], storey.y, SLAB);
      } else slab(kit, palette.stoneFloor, storey.slab, wing.block.startsWith('north') && storey.level === '1' ? GRANITE : storey.voids ?? [], storey.y, SLAB);
    });
  });
}

/** Where a wall standing on `storey` stops: under the first slab above that covers its midpoint, else at the storey's own top (the roof deck). */
function wallTop(wing: Wing, index: number, storey: Storey, x: number, z: number): number {
  for (const above of wing.storeys.slice(index + 1)) {
    if (insideAny(above.slab, x, z) && !insideAny(above.voids ?? [], x, z)) return above.y - SLAB;
  }
  return storey.top;
}

/** The courts, and on the second floor the well over the Roman court, which are finished by hand inside the walls that stand on their lines. */
const COURTS: readonly Rect[] = [ASTOR_COURT, ROMAN_COURT, ARMOR_COURT, [-132.1, -25.6, -106.5, -9.65]];
const roundCourt = (x: number, z: number): boolean => COURTS.some(([x0, z0, x1, z1]) => {
  const near = (v: number, ...lines: readonly number[]): boolean => lines.some((line) => Math.abs(v - line) < 0.3);
  return (near(x, x0, x1) && z > z0 - 0.3 && z < z1 + 0.3) || (near(z, z0, z1) && x > x0 - 0.3 && x < x1 + 0.3);
});

/** Interior walls on the floor map's lines, storey by storey. On the galleries' floors only those round the courts: the others are the rooms' own (../galleries/room-shell.ts). */
export function buildPartitions(kit: Kit, wings: readonly Wing[], skip: readonly Rect[] = []): void {
  wings.forEach((wing) => {
    const walls = MAP_WALLS[wing.block];
    if (wing.block === 'south-j') buildJaharis(kit);
    wing.storeys.forEach((storey, s) => {
      for (const [x0, z0, x1, z1] of walls[storey.level] ?? []) {
        if (wing.block === 'south-j' && storey.level === '1' && jaharisWall(z0, z1)) continue;
        const mx = (x0 + x1) / 2;
        const mz = (z0 + z1) / 2;
        if (insideAny(skip, mx, mz) || egyptian(wing.block, storey.level, mx, mz)) continue;
        if (['1', '1M', '2'].includes(storey.level) && !roundCourt(mx, mz)) continue;
        const top = wallTop(wing, s, storey, mx, mz);
        const half = PARTITION / 2;
        const box = x0 === x1 ? [x0 - half, storey.y, Math.min(z0, z1), x0 + half, top, Math.max(z0, z1)] as const : [Math.min(x0, x1), storey.y, z0 - half, Math.max(x0, x1), top, z0 + half] as const;
        // The north campaign's share the batch of the Egyptian galleries' finishes.
        if (wing.block.startsWith('north')) put(kit, FABRIC.plaster, ...box);
        else addBox(kit, palette.plaster, ...box);
      }
    });
  });
}
