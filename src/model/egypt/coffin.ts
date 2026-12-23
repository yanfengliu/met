/**
 * An anthropoid coffin or a stone sarcophagus of its shape, lying on its back: a box with upright sides that swells to the shoulders, and on it a lid that
 * rises over the feet and the face and sinks at the shins. One form serves two dozen of them and three wrapped mummies, at each record's own size; what is
 * painted on it is drawn by its material (./statuary.ts). Its outline is read from The Met's pictures of the sarcophagi of Usermontu (547688) and
 * Harkhebit (548211), to about a twentieth of its length.
 */
import { Matrix4, type BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { boxed, skin } from './loft.js';
import { PART } from './statuary.js';

/** Where the lid meets the box, as a share of its height. */
const LID = 0.42;
/** From the feet to the crown: how far along, the half width and the height, as shares of its length, width and height. */
const RINGS = [
  [0, 0.3, 0.8], [0.012, 0.325, 0.88], [0.07, 0.338, 0.9], [0.12, 0.33, 0.75], [0.3, 0.365, 0.66], [0.5, 0.445, 0.69], [0.66, 0.49, 0.74], [0.755, 0.5, 0.76], [0.822, 0.45, 0.77],
  [0.862, 0.36, 0.86], [0.91, 0.335, 1], [0.96, 0.28, 0.93], [1, 0.16, 0.72],
] as const;
/** Round it from one lower edge to the other: how far across, and how high on the box (up to 1) or on the lid's arch (1 to 2). */
const SECTION = [[-0.95, 0], [-1, 0.12], [-1, 1], [-0.9, 1.52], [-0.6, 1.87], [-0.2, 2], [0.2, 2], [0.6, 1.87], [0.9, 1.52], [1, 1], [1, 0.12], [0.95, 0]] as const;

let cut: BufferGeometry | undefined;
/** Its head lies toward −Z. */
export function coffinForm(): BufferGeometry {
  if (cut) return cut;
  const b = new MeshBuilder();
  skin(b, SECTION.length, RINGS.length, (i, j, to, k) => {
    const [t = 0, w = 0, top = 0] = RINGS[j] ?? [];
    const [x = 0, y = 0] = SECTION[i] ?? [];
    to[k] = w * x;
    to[k + 1] = y < 1 ? LID * y : LID + (top - LID) * (y - 1);
    to[k + 2] = 0.5 - t;
  }, PART.coffin);
  cut = boxed(b, 1, 1, 1);
  return cut;
}

/** Its turns inside the unit box a record's size scales: laid along the box's width, or stood on its feet with its face to the front. */
export const ALONG_WIDTH = new Matrix4().makeRotationY(Math.PI / 2);
export const STANDING = new Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0.5, 0, 1, 0, -0.5, 0, 0, 0, 1);
