/**
 * A framed work in the galleries without the faces inside it: the rails lie on the canvas's ends, and one sheet is the back of them all. That back shows from a
 * doorway beside the work, for a frame hangs a finger's width off its wall (src/model/collection/place.ts `WALL_GAP`).
 */
import type { BufferGeometry, Matrix4 } from 'three';

import { canvas, unitBox } from '../collection/kinds.js';
import type { ArtPiece } from '../collection/place.js';
import { MeshBuilder, sheet } from '../lib/index.js';

/** The unit box, its foot at the origin, without some of its sides. */
const box = (...left: readonly ('-x' | '+x' | '-y' | '+y' | '-z' | '+z')[]): BufferGeometry => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 1, 0.5], left);
  return b.build();
};
const RAIL = box('-z');
const CANVAS = box('-x', '+x', '-z');
const BACK = sheet(box('-x', '+x', '-y', '+y', '+z'));

/** The level of a piece's foot and its height. */
const upright = ({ elements }: Matrix4): readonly [foot: number, height: number] => [elements[13], elements[5]];

/** The pieces of a work in a frame of four rails (place.ts: top, bottom, left, right) in those forms, and its back; any other work's as they are. */
export function hung(pieces: readonly ArtPiece[]): ArtPiece[] {
  const rails = pieces.filter((p) => p.role === 'gilt' && p.geometry === unitBox());
  const [top, bottom] = rails;
  if (top === undefined || bottom === undefined || rails.length !== 4) return [...pieces];
  const [head, tall] = upright(top.matrix);
  const matrix = bottom.matrix.clone();
  matrix.elements[5] = head + tall - upright(bottom.matrix)[0];
  const thin = pieces.map((p) => (rails.includes(p) ? { ...p, geometry: RAIL } : p.geometry === canvas() ? { ...p, geometry: CANVAS } : p));
  return [...thin, { ...bottom, geometry: BACK, matrix }];
}
