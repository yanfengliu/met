/** Offline view of a gallery's built surroundings. The generator probes near known storeys for a room's
 * prevailing floor and checks the entire volume of a display against the model, including its existing art. */
import { Box3, Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { Timeline } from '../../build/timeline.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes, isSolid } from '../../walk/collision.js';
import { polygonHolds, ringBox } from './index.js';
import type { Gallery } from './index.js';
import { FINISH, LEVELS } from './levels.js';

interface Solid {
  readonly box: Box3;
  readonly geometry: BufferGeometry;
  readonly inverse: Matrix4;
  readonly wall: boolean;
}

export function bounds(g: Gallery): Box3 {
  const result = new Box3();
  for (const part of g.parts) {
    const [x0, z0, x1, z1] = ringBox(part.outer);
    result.expandByPoint(new Vector3(x0, -4, z0));
    result.expandByPoint(new Vector3(x1, 25, z1));
  }
  return result;
}

export const inside = (g: Gallery, x: number, z: number): boolean => g.parts.some((p) => polygonHolds(p, x, z));

/** Test one whole display footprint. Stay inside a single map polygon and clear of its holes, including
 * corners of re-entrant edges. Being conservative at the tile seam loses some space, never borrows a room. */
export function contains(g: Gallery, b: Box3): boolean {
  const { min, max } = b;
  const crosses = (ring: readonly number[]): boolean => {
    for (let i = 0; i < ring.length; i += 2) {
      const x = ring[i] ?? 0;
      const z = ring[i + 1] ?? 0;
      const dx = (ring[(i + 2) % ring.length] ?? 0) - x;
      const dz = (ring[(i + 3) % ring.length] ?? 0) - z;
      if (dx === 0 && (x < min.x || x > max.x)) continue;
      if (dz === 0 && (z < min.z || z > max.z)) continue;
      const x0 = dx === 0 ? 0 : ((dx > 0 ? min.x : max.x) - x) / dx;
      const x1 = dx === 0 ? 1 : ((dx > 0 ? max.x : min.x) - x) / dx;
      const z0 = dz === 0 ? 0 : ((dz > 0 ? min.z : max.z) - z) / dz;
      const z1 = dz === 0 ? 1 : ((dz > 0 ? max.z : min.z) - z) / dz;
      if (Math.max(0, x0, z0) <= Math.min(1, x1, z1)) return true;
    }
    return false;
  };
  return g.parts.some((p) => polygonHolds(p, min.x, min.z) && !crosses(p.outer) && !p.holes.some(crosses));
}

/** The walking world's geometry, indexed once and shared across rooms. */
export class Site {
  private readonly cache = new GeometryBvhs();
  private readonly world = new CollisionWorld(this.cache);
  private readonly solids: Solid[] = [];
  private readonly hit = { y: 0, normalX: 0, normalY: 0, normalZ: 0 };

  constructor(timeline: Timeline) {
    this.world.build(collisionMeshes(timeline.steps));
    for (const step of timeline.steps) {
      for (const mesh of step.meshes) {
        if (!isSolid(mesh.material) || Array.isArray(mesh.material)) continue;
        const geometry = mesh.geometry;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        for (let i = 0; i < mesh.count; i++) {
          const matrix = new Matrix4();
          mesh.getMatrixAt(i, matrix);
          const box = (geometry.boundingBox ?? new Box3()).clone().applyMatrix4(matrix);
          // Only a whole rectangular upright solid can support a row of pictures. Ignore doors, panes and existing art.
          const wall = !mesh.material.transparent && (geometry.index?.count ?? geometry.getAttribute('position').count) === 36
            && box.max.y - box.min.y > 2.2 && !timeline.tagOf(mesh, i)
            && [1, 2, 4, 6, 8, 9].every((k) => Math.abs(matrix.elements[k] ?? 0) < 1e-6);
          this.solids.push({ box, geometry, inverse: matrix.invert(), wall });
        }
      }
    }
  }

  /** Returns the surface height on the named storey, including its floor finish. */
  floorAt(x: number, z: number, level: number): number | null {
    if (!this.world.groundBelow(x, level + 0.12, z, 0.24, this.hit) || this.hit.normalY < 0.999 || Math.abs(this.hit.y - level) > FINISH) return null;
    return Math.round(this.hit.y * 10000) / 10000;
  }

  room(gallery: Gallery): Room {
    const limit = bounds(gallery).expandByScalar(1);
    const solids = this.solids.filter((s) => limit.intersectsBox(s.box));
    const intersects = (b: Box3): boolean => {
      for (const s of solids) {
        if (!s.box.intersectsBox(b)) continue;
        if (s.wall || this.cache.get(s.geometry).intersectsBox(b, s.inverse)) return true;
      }
      // With no surface crossing the box it may still lie wholly inside a solid.
      return this.world.crossings((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, b.min.y, b.max.y)
        .some((line) => !line.sheet && line.heights.filter((y) => y < b.min.y).length % 2 !== 0);
    };
    return {
      gallery,
      walls: solids.filter((s) => s.wall).map((s) => s.box),
      intersects,
      supported: (b, y) => {
        for (const x of [b.min.x, (b.min.x + b.max.x) / 2, b.max.x]) {
          for (const z of [b.min.z, (b.min.z + b.max.z) / 2, b.max.z]) {
            const h = this.floorAt(x, z, y);
            if (h === null || Math.abs(h - y) > 0.005) return false;
          }
        }
        return true;
      },
    };
  }

  /** Vote on the slab shared by the room, favouring the level with most usable samples. */
  cells(room: Room): Vector3[] {
    const { min, max } = bounds(room.gallery);
    const votes = new Map<number, Vector3[]>();
    const body = new Box3();
    for (let x = Math.floor(min.x * 2) / 2 + 0.25; x < max.x; x += 0.5) {
      for (let z = Math.floor(min.z * 2) / 2 + 0.25; z < max.z; z += 0.5) {
        if (!inside(room.gallery, x, z)) continue;
        for (const level of LEVELS[room.gallery.floor]) {
          const y = this.floorAt(x, z, level);
          if (y === null) continue;
          body.min.set(x - 0.2, y + 0.02, z - 0.2);
          body.max.set(x + 0.2, y + 2, z + 0.2);
          if (room.intersects(body)) continue;
          let cells = votes.get(y);
          if (!cells) votes.set(y, cells = []);
          cells.push(new Vector3(x, y, z));
        }
      }
    }
    return [...votes.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  }
}

export interface Room {
  readonly gallery: Gallery;
  readonly walls: readonly Box3[];
  intersects(b: Box3): boolean;
  supported(b: Box3, floor: number): boolean;
}
