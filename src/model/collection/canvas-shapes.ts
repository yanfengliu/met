/**
 * The outlines of the three canvases of gallery 600 that Tiepolo painted for shaped panels of a Venetian saloon (437788, 437794, 437795), as numbers alone: the
 * page's helpers read them too (core/gallery-shade-maps.ts). The catalogue gives each one's greatest height and width. The outline inside them follows the edge of
 * the painted surface in The Met's CC0 images (./samples.ts holds them at 128 cells a side, so a point is good to 3 to 4 cm).
 *
 * The Triumph's horns and the arch in its foot follow its frame on interior-images.md #42 (22 mm a pixel over the horns, 6 mm at the foot), where the samples round
 * them off.
 *
 * The two upright battle pieces are a pair of one size, and their edges agree within the 6 cm that the Carthage's image shows beyond its canvas, so both
 * take one outline that stays inside either.
 */
import type { V2 } from '../lib/index.js';

export interface Shape {
  /** The catalogue's width and height, metres. */
  readonly w: number;
  readonly h: number;
  /** Half the width in use, as a share of the whole. */
  readonly side: number;
  /** The upper edge and the foot, from the side to the middle: shares of the width from the middle, and of the height. */
  readonly top: readonly V2[];
  readonly foot: readonly V2[];
}

const TRIUMPH: Shape = {
  w: 3.267,
  h: 5.588,
  side: 0.497,
  top: [
    [0.4, 0.8315], [0.368, 0.837], [0.342, 0.844], [0.315, 0.8525], [0.288, 0.865], [0.268, 0.88], [0.251, 0.9], [0.2385, 0.9175], [0.2247, 0.9345], [0.2127, 0.9465],
    [0.1993, 0.956], [0.1844, 0.9655], [0.171, 0.973], [0.154, 0.981], [0.1365, 0.988], [0.117, 0.994], [0.0995, 0.9855], [0.083, 0.9797], [0.0597, 0.974], [0.0326, 0.9715], [0, 0.971],
  ],
  foot: [[0.153, 0.0005], [0.145, 0.003], [0.1316, 0.0072], [0.1163, 0.0118], [0.101, 0.0145], [0.0826, 0.0174], [0.0673, 0.019], [0.052, 0.0206], [0.0367, 0.0213], [0, 0.0218]],
};
const BATTLE: Shape = {
  w: 3.769,
  h: 4.115,
  side: 0.492,
  top: [[0.4, 0.932], [0.355, 0.93], [0.315, 0.922], [0.28, 0.911], [0.25, 0.905], [0.22, 0.909], [0.19, 0.924], [0.16, 0.943], [0.125, 0.96], [0.085, 0.971], [0.045, 0.976], [0, 0.978]],
  foot: [[0.22, 0.004], [0.18, 0.017], [0.14, 0.033], [0.095, 0.042], [0.045, 0.046], [0, 0.047]],
};
export const SHAPES: ReadonlyMap<number, Shape> = new Map([[437788, TRIUMPH], [437794, BATTLE], [437795, BATTLE]]);

/** How far the arch in a shaped canvas's foot rises over its ends, `u` metres from the middle; 0 for a work that is not one of the three. */
export function archOver(id: number, u: number): number {
  const shape = SHAPES.get(id);
  const x = Math.abs(u) / (shape?.w ?? 1);
  const foot = shape?.foot ?? [];
  for (let k = 1; k < foot.length; k += 1) {
    const [[x1, y1] = [0, 0], [x0, y0] = [0, 0]] = [foot[k - 1], foot[k]];
    if (x >= x0 && x < x1) return (y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)) * (shape?.h ?? 0);
  }
  return 0;
}
