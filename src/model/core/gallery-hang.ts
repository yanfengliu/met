/**
 * What hangs on the walls of the European Paintings galleries and stands on their floors, as the steps that place the pictures have it: the numbered galleries'
 * arrangement (galleries/placements.ts) and the three rooms the collection's own step hangs (collection/spaces-b.ts). The labels (gallery-labels.ts) and the
 * shade under frames and furniture (gallery-shade.ts) follow it.
 */
import { Vector3 } from 'three';

import { artworkPieces, entryOf, frameBorder, hangOf, type Placement } from '../collection/place.js';
import { shapedFrame } from '../collection/shaped-canvas.js';
import { europeanPaintingsSpace } from '../collection/spaces-b.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { displayOf } from '../galleries/display.js';
import { GALLERY_OBJECTS } from '../galleries/objects.js';
import { GALLERY_PLACEMENTS } from '../galleries/placements.js';
import { wallWork } from '../galleries/wall-work.js';
import { L2 } from './constants.js';
import { BENCH, BENCHES, PEDESTALS } from './gallery-fittings.js';
import { PAINTING_ROOMS, runOf, type GalleryRoom, type Side } from './gallery-plan.js';
import type { Casters, HungCaster, StandingCaster } from './gallery-shade-maps.js';
import { memo } from './shapes.js';

/** A work of these rooms, its middle along the wall it faces away from, and half its frame's width. */
export interface Hung {
  readonly entry: PlaceholderEntry;
  readonly at: Placement;
  readonly middle: number;
  readonly half: number;
  /** The wall it hangs on: a side of a room whose face it stands at. */
  readonly wall: { readonly room: GalleryRoom; readonly side: Side } | undefined;
}

const alongX = (side: Side): boolean => side === 'west' || side === 'east';

/** The placements of the numbered galleries that stand in these rooms, with their records: north of X 50, on the same level, other galleries begin. */
const placed = (): readonly { readonly at: (typeof GALLERY_PLACEMENTS)[number]; readonly record: PlaceholderEntry }[] =>
  memo('gallery-hang:placed', () => {
    const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
    return GALLERY_PLACEMENTS.flatMap((at) => {
      if (Math.abs(at.floor - L2) > 0.01 || at.z > -66 || at.x > 50) return [];
      const record = records.get(at.id);
      return record === undefined ? [] : [{ at, record }];
    });
  });

function picture(entry: PlaceholderEntry, at: Placement): Hung {
  const frame = shapedFrame(entry.id);
  const half = frame === undefined ? entry.size.w / 2 + (entry.kind === 'frame' ? frameBorder(entry) : 0) : frame.size[0] / 2;
  const side: Side = Math.abs(Math.cos(at.facing)) > 0.5 ? (Math.cos(at.facing) > 0 ? 'west' : 'east') : Math.sin(at.facing) > 0 ? 'south' : 'north';
  const [middle, out] = alongX(side) ? [at.x, at.z] : [at.z, at.x];
  const room = PAINTING_ROOMS.find((r) => {
    if (Math.abs(r.sides[side].face - out) >= 0.03) return false;
    const [lo, hi] = runOf(r, side);
    return middle > lo && middle < hi;
  });
  return { entry, at, middle, half, wall: room === undefined ? undefined : { room, side } };
}

/** Every work of these rooms that hangs on a wall. */
export const hungWorks = (): readonly Hung[] =>
  memo('gallery-hang:hung', () => [
    ...europeanPaintingsSpace.placements.map((at) => picture(entryOf(at.id), at)),
    ...placed().flatMap(({ at, record }): Hung[] => {
      if (at.panel === true) return [];
      const shown = displayOf(record).entry;
      return shown.display === 'wall' ? [picture(shown, at)] : [];
    }),
  ]);

/** What keeps the light off the walls and the floors: every hung work, by its frame's foot; the benches; and the blocks that stand on the floors. */
export function galleryCasters(): Casters {
  const hung = hungWorks().flatMap(({ entry, at, middle, half, wall }): HungCaster[] => {
    if (wall === undefined) return [];
    const { bottom, border } = hangOf(entry, at);
    const shaped = shapedFrame(entry.id);
    const under = shaped === undefined ? { foot: bottom - border - L2 } : { foot: bottom - shaped.under - L2, arched: entry.id };
    return [{ side: wall.side, face: wall.room.sides[wall.side].face, from: middle - half, to: middle + half, ...under }];
  });
  const benches = BENCHES.map(({ x, z, alongX: lengthways }): StandingCaster => {
    const [long, short] = [BENCH.length / 2, BENCH.depth / 2];
    return { x, z, turn: 0, half: lengthways ? [long, short] : [short, long], rise: BENCH.height - BENCH.seat, top: BENCH.height };
  });
  const pedestals = PEDESTALS.map(({ x, z, side, height }): StandingCaster => ({ x, z, turn: 0, half: [side / 2, side / 2], rise: 0, top: height }));
  const blocks = placed().flatMap(({ at, record }): StandingCaster[] => {
    if (record.display === 'wall' || wallWork(record)) return [];
    return artworkPieces(record, at).filter(({ role }) => role === 'plinth').map(({ matrix }): StandingCaster => {
      const size = new Vector3().setFromMatrixScale(matrix);
      const e = matrix.elements;
      return { x: e[12], z: e[14], turn: Math.atan2(-e[2], e[0]), half: [size.x / 2, size.z / 2], rise: 0, top: size.y };
    });
  });
  return { hung, standing: [...benches, ...pedestals, ...blocks] };
}
