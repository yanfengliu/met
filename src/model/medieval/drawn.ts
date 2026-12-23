/**
 * The medieval galleries' three meshes, drawn from numbers alone so that a helper of the page's can draw them (../../viewer/help.ts): the skins that stand
 * before the building's bare brick and plain partitions; the polished floors; and the works, drawn over the plain pieces that carry their labels.
 */
import { byzantineRooms } from './byzantine.js';
import { ciborium } from './ciborium.js';
import { mourners } from './entombment.js';
import { polishedFloors } from './floors.js';
import { gallery304 } from './gallery-304.js';
import { tracks } from './lamps.js';
import { Pen } from './pen.js';
import { treasury } from './treasury.js';
import type { Size } from './work-parts.js';
import { WORKS } from './works.js';

/** A work, the size it is shown at, and the frame of the place it stands at, column by column. */
export interface Placed { readonly id: number; readonly colour: string; readonly size: Size; readonly at: readonly number[] }
export interface Drawing { readonly mesh: 'medieval-rooms' | 'medieval-floors' | 'medieval-works'; readonly works: readonly Placed[] }

const PARTS: Readonly<Record<Drawing['mesh'], readonly ((pen: Pen) => void)[]>> = {
  'medieval-rooms': [byzantineRooms, gallery304, ciborium, treasury, tracks],
  'medieval-floors': [polishedFloors],
  'medieval-works': [mourners],
};

/** A mesh's bytes (./stuff.ts `unpacked`). */
export function drawMedieval({ mesh, works }: Drawing): Uint8Array {
  const pen = new Pen();
  for (const part of PARTS[mesh]) part(pen);
  for (const { id, colour, size, at } of works) WORKS[id]?.draw(pen.at({ elements: at }), size, colour);
  return pen.packed();
}
