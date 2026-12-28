/** The mounted shroud in 138. It stands on its bottom rail with its centre at the same height as other upright works. */
import { Matrix4, Vector3 } from 'three';

import { railColour } from '../collection/frames.js';
import { canvas, unitBox } from '../collection/kinds.js';
import { artworkPieces } from '../collection/place.js';
import type { ArtPiece, Placement } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { MOUNT, OPENING, RAIL } from '../egypt/shroud.js';
import { hung } from './hung.js';

export function mountedShroud(entry: PlaceholderEntry, at: Placement): ArtPiece[] {
  const [board, ...stand] = artworkPieces({ ...entry, kind: 'slab', size: MOUNT }, at, canvas());
  if (!board) throw new Error('Missing mount for 08.202.8a');
  const { w, h, d } = MOUNT;
  const base = board.matrix.clone().scale(new Vector3(1 / w, 1 / h, 1 / d));
  const box = (x: number, y: number, width: number, height: number, depth: number = d): Matrix4 =>
    base.clone().multiply(new Matrix4().makeTranslation(x, y, (depth - d) / 2)).scale(new Vector3(width, height, depth));
  const rail = (side: 'top' | 'bottom' | 'left' | 'right', matrix: Matrix4): ArtPiece =>
    ({ role: 'gilt', matrix, geometry: unitBox(), colour: railColour(entry, side) });
  const side = (w - RAIL) / 2;
  return hung([
    { ...board, matrix: box(0, RAIL, OPENING.w, OPENING.h, OPENING.d) },
    rail('top', box(0, h - RAIL, OPENING.w, RAIL)),
    rail('bottom', box(0, 0, OPENING.w, RAIL)),
    rail('left', box(-side, 0, RAIL, h)),
    rail('right', box(side, 0, RAIL, h)),
    ...stand,
  ]);
}
