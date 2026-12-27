/**
 * Leave a work's distant shape in place while a solid room finish covers the whole of it. No depth readback. A single rectangle has to hide
 * every corner, with a margin at the opening so the detail worker can start before the eye rounds a jamb. The ordinary distance rule handles
 * anything missed here, including works further behind the partition than the local search reaches. Kept forms stay in the normal cache.
 */
import type { Timeline } from '../build/timeline.js';
import { CEILING, FACE, FLOOR } from '../model/galleries/room-shapes.js';
import { ROOMS_STEP } from '../model/galleries/room-types.js';
import type { NearObject, Screened } from './detail-near.js';

type Bounds = NearObject['box'];
type Point = Bounds['min'];
type Axis = 'x' | 'y' | 'z';
export interface Screen {
  readonly bounds: Bounds;
  readonly axis: Axis;
  readonly positive: boolean;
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

function behind({ bounds, axis, positive }: Screen, box: Bounds, eye: Point): boolean {
  const at = bounds.min[axis];
  const e = eye[axis];
  if (positive ? e <= at + MARGIN || box.max[axis] >= at : e >= at - MARGIN || box.min[axis] <= at) return false;
  const t0 = (at - e) / (box.min[axis] - e), t1 = (at - e) / (box.max[axis] - e);
  const u = axis === 'x' ? 'z' : 'x', v = axis === 'y' ? 'z' : 'y';
  return fits(bounds.min[u], bounds.max[u], eye[u], box.min[u], box.max[u], t0, t1)
    && fits(bounds.min[v], bounds.max[v], eye[v], box.min[v], box.max[v], t0, t1);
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
  return (box, eye) => {
    const group = cells.get(cell((box.min.x + box.max.x) / 2) * 1024 + cell((box.min.z + box.max.z) / 2));
    if (group) for (const screen of group) if (behind(screen, box, eye)) return true;
    return false;
  };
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
  return screensOf(screens);
}
