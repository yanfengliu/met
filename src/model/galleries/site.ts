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
import { FACE } from './room-shapes.js';
import { BUILT } from './room-table.js';
import type { Axis } from './room-types.js';

interface Solid {
  readonly box: Box3;
  readonly geometry: BufferGeometry;
  readonly inverse: Matrix4;
  readonly wall: boolean;
  /** One face of a wall that a gallery's room is built of (./room-shell.ts). */
  readonly face: Omit<WallFace, 'lo' | 'hi' | 'top'> | null;
}

/** A stretch of a room's wall, `side` 1 where the room lies toward more X (or Z): along the wall from `lo` to `hi`, up to `top`. */
export interface WallFace {
  readonly axis: Axis;
  readonly at: number;
  readonly side: 1 | -1;
  readonly lo: number;
  readonly hi: number;
  readonly foot: number;
  readonly top: number;
}

/** The least height of wall that carries a row of pictures. */
const PICTURE_WALL = 2.2;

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

/** Whether a footprint lies in a gallery: inside one of the map's polygons, or on the floor of the room that is built there, whose walls may stand past the map's line. */
export function contains(g: Gallery, b: Box3): boolean {
  return onMap(g, b) || onFloor(g, b);
}

/** A room's rectangles do not overlap, so a footprint is on them where they cover all of it. */
function onFloor(g: Gallery, { min, max }: Box3): boolean {
  const room = BUILT.get(g.number);
  if (room === undefined) return false;
  let covered = 0;
  for (const [x0, z0, x1, z1] of room.parts) covered += Math.max(0, Math.min(x1, max.x) - Math.max(x0, min.x)) * Math.max(0, Math.min(z1, max.z) - Math.max(z0, min.z));
  return covered >= (max.x - min.x) * (max.z - min.z) - 1e-4;
}

/** Test one whole display footprint. Stay inside a single map polygon and clear of its holes, including
 * corners of re-entrant edges. Being conservative at the tile seam loses some space, never borrows a room. */
function onMap(g: Gallery, b: Box3): boolean {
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

  constructor(timeline: Pick<Timeline, 'steps' | 'tagOf'>) {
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
          if (geometry === FACE) {
            const [nx, nz] = [matrix.elements[8], matrix.elements[10]];
            const axis = Math.abs(nx) > Math.abs(nz) ? 'x' : 'z';
            const wall = box.max.y - box.min.y > PICTURE_WALL;
            this.solids.push({ box, geometry, inverse: matrix.invert(), wall, face: wall ? { axis, at: box.max[axis], side: (axis === 'x' ? nx : nz) > 0 ? 1 : -1, foot: box.min.y } : null });
            continue;
          }
          // Only a whole rectangular upright solid can support a row of pictures. Ignore doors, panes and existing art.
          const wall = !mesh.material.transparent && (geometry.index?.count ?? geometry.getAttribute('position').count) === 36
            && box.max.y - box.min.y > PICTURE_WALL && !timeline.tagOf(mesh, i)
            && [1, 2, 4, 6, 8, 9].every((k) => Math.abs(matrix.elements[k] ?? 0) < 1e-6);
          this.solids.push({ box, geometry, inverse: matrix.invert(), wall, face: null });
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
    const faces = joined(solids);
    return {
      gallery,
      faces,
      walls: [
        ...solids.filter((s) => s.wall && s.face === null).map((s) => s.box),
        ...faces.map(({ axis, at, lo, hi, foot, top }) => new Box3(axis === 'x' ? new Vector3(at, foot, lo) : new Vector3(lo, foot, at), axis === 'x' ? new Vector3(at, top, hi) : new Vector3(hi, top, at))),
      ],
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

/** A room's wall is built of a face for each room behind it and each stretch between its windows: those that go on from one another are one wall, as high as the lowest. */
function joined(solids: readonly Solid[]): WallFace[] {
  const done: { -readonly [K in keyof WallFace]: WallFace[K] }[] = [];
  const list = solids.flatMap(({ box, face }): WallFace[] => {
    if (face === null) return [];
    const along = face.axis === 'x' ? 'z' : 'x';
    return [{ ...face, lo: box.min[along], hi: box.max[along], top: box.max.y }];
  });
  for (const one of list.sort((a, b) => a.lo - b.lo)) {
    const last = done.find((f) => f.axis === one.axis && f.side === one.side && Math.abs(f.at - one.at) < 1e-4 && Math.abs(f.foot - one.foot) < 0.06 && one.lo - f.hi < 0.02);
    if (last === undefined) done.push({ ...one });
    else {
      last.hi = Math.max(last.hi, one.hi);
      last.top = Math.min(last.top, one.top);
      last.foot = Math.max(last.foot, one.foot);
    }
  }
  return done;
}

export interface Room {
  readonly gallery: Gallery;
  /** The walls of a room that ./room-shell.ts builds; `walls` has them too. */
  readonly faces: readonly WallFace[];
  readonly walls: readonly Box3[];
  intersects(b: Box3): boolean;
  supported(b: Box3, floor: number): boolean;
}
