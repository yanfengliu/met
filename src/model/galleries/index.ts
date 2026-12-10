/**
 * The floor map's galleries as the model reads them (docs/design/spec.md, Galleries): every floor's generated map, and the numbered galleries on it, each
 * with its outline's parts. The data is scripts/met-floormap.ts's; this module only reads it.
 */
import { FLOOR_MAP_1 } from './floormap-1.js';
import { FLOOR_MAP_1M } from './floormap-1m.js';
import { FLOOR_MAP_2 } from './floormap-2.js';
import { FLOOR_MAP_G } from './floormap-g.js';
import type { FloorMap, MapFloorId, MapPolygon } from './types.js';

export type { FloorMap, FlatRing, MapFloorId, MapLine, MapPolygon, MapRoom } from './types.js';

export const FLOOR_MAPS: Readonly<Record<MapFloorId, FloorMap>> = { G: FLOOR_MAP_G, '1': FLOOR_MAP_1, '1M': FLOOR_MAP_1M, '2': FLOOR_MAP_2 };

/** A gallery's number as the map and The Met's records write it: digits, with a letter after some ("774a"). */
export const GALLERY_NUMBER = /^\d{3}[a-z]?$/i;

/** One numbered gallery: its floor, number, the map's heading for it, and its outline's parts (a gallery the map draws in pieces has them all). */
export interface Gallery {
  readonly floor: MapFloorId;
  readonly number: string;
  readonly title: string | null;
  readonly parts: readonly MapPolygon[];
}

/** Every numbered gallery on the floors the model builds, a gallery the map draws as several rooms joined into one, in floor and number order. */
export function galleries(): readonly Gallery[] {
  const out = new Map<string, { floor: MapFloorId; number: string; title: string | null; parts: MapPolygon[] }>();
  for (const map of Object.values(FLOOR_MAPS)) {
    for (const room of map.rooms) {
      if (room.type !== 'gallery' || room.name === null || !GALLERY_NUMBER.test(room.name)) continue;
      const key = `${map.floor}:${room.name}`;
      const known = out.get(key);
      if (known) {
        known.parts.push(...room.parts);
        known.title ??= room.title;
      } else out.set(key, { floor: map.floor, number: room.name, title: room.title, parts: [...room.parts] });
    }
  }
  return [...out.values()];
}

/** Whether a ring (flat X, Z) holds the point, by the even-odd rule. */
export function ringHolds(ring: readonly number[], x: number, z: number): boolean {
  let inside = false;
  const n = ring.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[2 * i] ?? 0;
    const zi = ring[2 * i + 1] ?? 0;
    const xj = ring[2 * j] ?? 0;
    const zj = ring[2 * j + 1] ?? 0;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether a polygon's outer ring holds the point and none of its holes does. */
export const polygonHolds = (p: MapPolygon, x: number, z: number): boolean => ringHolds(p.outer, x, z) && !p.holes.some((h) => ringHolds(h, x, z));

/** The plan box of a polygon's outer ring: [minX, minZ, maxX, maxZ]. */
export function ringBox(ring: readonly number[]): [number, number, number, number] {
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i + 1 < ring.length; i += 2) {
    const x = ring[i] ?? 0;
    const z = ring[i + 1] ?? 0;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return [minX, minZ, maxX, maxZ];
}

/** A ring's area in square metres (its sign dropped). */
export function ringArea(ring: readonly number[]): number {
  let s = 0;
  const n = ring.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    s += (ring[2 * i] ?? 0) * (ring[2 * j + 1] ?? 0) - (ring[2 * j] ?? 0) * (ring[2 * i + 1] ?? 0);
  }
  return Math.abs(s) / 2;
}
