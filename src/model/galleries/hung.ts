/**
 * A framed work in the galleries without the faces inside it: the rails lie on the canvas's ends, and one sheet is the back of them all. That back shows from a
 * doorway beside the work, for a frame hangs a finger's width off its wall (src/model/collection/place.ts `WALL_GAP`).
 */
import type { BufferGeometry } from 'three';

import { canvas, unitBox } from '../collection/kinds.js';
import type { ArtPiece } from '../collection/place.js';
import { MeshBuilder, sheet } from '../lib/index.js';

/** The unit box, its foot at the origin, without some of its sides. */
const box = (...left: readonly ('-x' | '+x' | '-y' | '+y' | '-z' | '+z')[]): BufferGeometry => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 1, 0.5], left);
  return b.build();
};
const UPRIGHT = box('-z');
const BETWEEN = box('-x', '+x', '-z');
const BACK = sheet(box('-x', '+x', '-y', '+y', '+z'));

/** The pieces of a work in a frame of four rails (place.ts: top, bottom, left, right) in those forms, and its back; any other work's as they are. */
export function hung(pieces: readonly ArtPiece[]): ArtPiece[] {
  const rails = pieces.filter((p) => p.role === 'gilt' && p.geometry === unitBox());
  const [top, bottom, left, right] = rails;
  if (!top || !bottom || !left || !right || rails.length !== 4) return [...pieces];
  // The uprights cover both ends of each short rail and the canvas. Each solid keeps its horizontal faces for the cut.
  const matrix = bottom.matrix.clone();
  const stile = left.matrix.elements;
  matrix.elements[0] += 2 * stile[0];
  matrix.elements[2] += 2 * stile[2];
  matrix.elements[5] = stile[5];
  const thin = pieces.map((p) => {
    if (p === left || p === right) return { ...p, geometry: UPRIGHT };
    if (p === top || p === bottom || p.geometry === canvas()) return { ...p, geometry: BETWEEN };
    return p;
  });
  return [...thin, { ...bottom, geometry: BACK, matrix }];
}
