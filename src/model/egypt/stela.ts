/**
 * The Stela of King Raneb (Met 545799, gallery 100), about 2880 BC: a boulder of pink-grey granite a metre high, dressed on its face, where the falcon of
 * Horus stands in low relief on the palace front that frames the king's name. Outline and relief are read from The Met's picture of its face
 * (docs/research/interior-images.md #138), to about 5 mm; its thickness and its back are estimates.
 */
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { boxed, skin } from './loft.js';
import { PART } from './statuary.js';

export const RANEB = 545799;
export const STELA_SIZE = { w: 0.42, h: 1, d: 0.26 } as const;

/** Its outline, counter-clockwise from the foot's right corner: across from the middle, and up. */
const OUTLINE = [
  [0.06, 0], [0.14, 0.035], [0.184, 0.15], [0.193, 0.25], [0.2, 0.35], [0.206, 0.46], [0.21, 0.59], [0.2, 0.7], [0.193, 0.79], [0.184, 0.89], [0.16, 0.945], [0.134, 0.97], [0.09, 0.995], [0.044, 1], [0, 0.99], [-0.026, 0.98],
  [-0.075, 0.95], [-0.13, 0.905], [-0.175, 0.872], [-0.2, 0.84], [-0.21, 0.79], [-0.206, 0.72], [-0.202, 0.65], [-0.2, 0.55], [-0.196, 0.45], [-0.193, 0.35], [-0.189, 0.25], [-0.185, 0.15], [-0.182, 0.06], [-0.126, 0.012], [-0.06, 0.004],
] as const;
/** From its rough back to its dressed face: how far forward each ring is, and how much of the outline it fills. */
const DEEP = [[-0.13, 0.7], [-0.112, 0.86], [-0.06, 0.95], [0.02, 0.99], [0.08, 1], [0.108, 0.985], [0.124, 0.955], [0.13, 0.93]] as const;

let cutStone: BufferGeometry | undefined;
export function stelaForm(): BufferGeometry {
  if (cutStone) return cutStone;
  const b = new MeshBuilder();
  skin(b, OUTLINE.length, DEEP.length, (i, j, to, k) => {
    const [x = 0, y = 0] = OUTLINE[i] ?? [];
    const [z = 0, share = 0] = DEEP[j] ?? [];
    // It stands flat on its foot; a boulder's sides are never quite even.
    const uneven = 1 + 0.02 * Math.sin(i * 2.3 + j * 1.7) * (j < DEEP.length - 2 ? 1 : 0.2);
    to[k] = x * share * uneven;
    to[k + 1] = y < 0.05 ? y * share : 0.5 + (y - 0.5) * (1 - (1 - share) * 0.45) * uneven;
    to[k + 2] = z;
  }, PART.stela);
  cutStone = boxed(b, STELA_SIZE.w, STELA_SIZE.h, STELA_SIZE.d);
  return cutStone;
}
