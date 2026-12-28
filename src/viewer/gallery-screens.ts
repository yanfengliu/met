/**
 * Leave a work's distant shape in place while a solid room finish covers the whole of it. No depth readback. A single rectangle has to hide
 * every corner, with a margin at the opening so the detail worker can start before the eye rounds a jamb. The ordinary distance rule handles
 * anything missed here, including works further behind the partition than the local search reaches. Kept forms stay in the normal cache.
 */
import type { PerspectiveCamera } from 'three';
import type { Timeline } from '../build/timeline.js';
import { FLOOR as EGYPT_FLOOR, ROOM } from '../model/egypt/dims.js';
import { fabric } from '../model/egypt/fabric.js';
import { CEILING, FACE, FLOOR } from '../model/galleries/room-shapes.js';
import { ROOMS_STEP } from '../model/galleries/room-types.js';
import { UNIT_BOX } from '../model/mmw/shapes.js';
import type { NearObject, Screened } from './detail-near.js';

type Bounds = NearObject['box'];
type Point = Bounds['min'];
type Axis = 'x' | 'y' | 'z';
export interface Screen {
  readonly bounds: Bounds;
  readonly axis: Axis;
  readonly positive: boolean;
}

/** Farthest point on the rig's centred near plane. A face beyond this radius survives clipping even at a corner of a wide view. */
export function nearRadius(camera: PerspectiveCamera): number {
  const p = camera.projectionMatrix.elements;
  return camera.near * Math.hypot(1, 1 / p[0], 1 / p[5]);
}

const MARGIN = 0.35;
const CELL = 8;
const BESIDE = 4;
const cell = (x: number): number => Math.floor(x / CELL);

// At each of the two depths the least and greatest projections of one coordinate come from its least and greatest corners.
function fits(lo: number, hi: number, eye: number, a: number, b: number, t0: number, t1: number): boolean {
  const from = lo + MARGIN - eye, to = hi - MARGIN - eye;
  return (a - eye) * t0 > from && (a - eye) * t1 > from && (b - eye) * t0 < to && (b - eye) * t1 < to;
}

// Use fixed coordinates for the wall, floor and ceiling tests. Each candidate projects an entire box, so repeated string lookups here dominate crowded rooms.
function behind({ bounds, axis, positive }: Screen, box: Bounds, eye: Point, clearance: number): boolean {
  const { min, max } = box, lo = bounds.min, hi = bounds.max;
  let at: number, e: number, a: number, b: number;
  if (axis === 'x') {
    at = lo.x; e = eye.x; a = min.x; b = max.x;
  } else if (axis === 'y') {
    at = lo.y; e = eye.y; a = min.y; b = max.y;
  } else {
    at = lo.z; e = eye.z; a = min.z; b = max.z;
  }
  if (positive ? e <= at + clearance || b >= at : e >= at - clearance || a <= at) return false;
  const t0 = (at - e) / (a - e), t1 = (at - e) / (b - e);
  const u = axis === 'x'
    ? fits(lo.z, hi.z, eye.z, min.z, max.z, t0, t1)
    : fits(lo.x, hi.x, eye.x, min.x, max.x, t0, t1);
  if (!u) return false;
  return axis === 'y'
    ? fits(lo.z, hi.z, eye.z, min.z, max.z, t0, t1)
    : fits(lo.y, hi.y, eye.y, min.y, max.y, t0, t1);
}

/** Index by the object's cell. Moving the eye never changes which nearby rectangles are checked. */
export function screensOf(screens: readonly Screen[]): Screened {
  const cells = new Map<number, Screen[]>();
  for (const screen of screens) {
    const { min, max } = screen.bounds;
    for (let i = cell(min.x - BESIDE); i <= cell(max.x + BESIDE); i++) {
      for (let j = cell(min.z - BESIDE); j <= cell(max.z + BESIDE); j++) {
        const key = i * 1024 + j;
        const group = cells.get(key);
        if (group) group.push(screen);
        else cells.set(key, [screen]);
      }
    }
  }
  return (box, eye, radius = 0) => {
    const clearance = Math.max(MARGIN, radius);
    const group = cells.get(cell((box.min.x + box.max.x) / 2) * 1024 + cell((box.min.z + box.max.z) / 2));
    if (group) for (const screen of group) if (behind(screen, box, eye, clearance)) return true;
    return false;
  };
}

/** The Egyptian side of the Great Hall's north wall (egypt/entrance.ts, hallSide). Each painted box has its own complete
 * face toward the hall at min.x. Keep the gaps between boxes, even where two finishes almost meet under the soffit. */
function northWall(timeline: Timeline, screens: Screen[]): void {
  const wing = timeline.steps.find((s) => s.def.id === 'hunt-galleries');
  if (!wing || fabric.transparent || fabric.opacity !== 1 || fabric.alphaTest > 0 || fabric.wireframe) return;
  for (const { mesh, matrix, box } of timeline.restingPieces(wing.index)) {
    const batch = wing.meshes[mesh];
    if (batch?.geometry !== UNIT_BOX || batch.material !== fabric) continue;
    const { min, max } = box;
    if (Math.abs(min.x - ROOM.x0) > 1e-6 || Math.abs(min.y - EGYPT_FLOOR) > 1e-6) continue;
    if (max.y - min.y <= 2 * MARGIN || max.z - min.z <= 2 * MARGIN) continue;
    if (wing.tags[mesh]?.some((tag) => tag?.kind === 'door')) continue;
    // A turned or sheared box need not fill its bounds.
    if (matrix[1] !== 0 || matrix[2] !== 0 || matrix[4] !== 0 || matrix[6] !== 0 || matrix[8] !== 0 || matrix[9] !== 0) continue;
    screens.push({ bounds: box, axis: 'x', positive: false });
  }
}

/** Only the front faces of complete, axis-aligned, opaque rectangles. Never infer a wall from a room's outline. */
export function galleryScreens(timeline: Timeline): Screened {
  const rooms = timeline.steps.find((s) => s.def.id === ROOMS_STEP);
  if (!rooms) return () => false;
  const screens: Screen[] = [];
  for (const { mesh, matrix, box } of timeline.restingPieces(rooms.index)) {
    const geometry = rooms.meshes[mesh]?.geometry;
    if (geometry === FACE) {
      const nx = matrix[8] ?? 0, nz = matrix[10] ?? 0;
      const axis = Math.abs(nx) > .5 ? 'x' : 'z';
      if (box.max[axis] - box.min[axis] < 1e-6 && box.max.y - box.min.y > MARGIN * 2) {
        screens.push({ bounds: box, axis, positive: (axis === 'x' ? nx : nz) > 0 });
      }
    } else if (geometry === FLOOR || geometry === CEILING) {
      screens.push({ bounds: box, axis: 'y', positive: geometry === FLOOR });
    }
  }
  northWall(timeline, screens);
  return screensOf(screens);
}
