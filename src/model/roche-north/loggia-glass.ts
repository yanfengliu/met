/**
 * The loggia's three drawings of glass as pictures: Northrop's garden behind the arcade, the Favrile tiles and mosaic, and the lanterns' shades. They are drawn in
 * software. The browser would otherwise hand their thousands of little paths to its graphics process, where the garden alone takes 1.7 s, and that process does
 * nothing else for the page meanwhile: it does not even begin on the shaders the page has asked for. In software it takes 0.14 s, by a worker while the page starts
 * (src/viewer/help.ts). No three.js here.
 */
import { lanternGlass, mosaic } from './loggia-enamel.js';
import { garden } from './loggia-garden.js';

interface Drawing {
  readonly draw: (c: CanvasRenderingContext2D) => void;
  readonly width: number;
  readonly height: number;
}

const GLASS = {
  window: { draw: garden, width: 1668, height: 878 },
  favrile: { draw: mosaic, width: 2048, height: 1280 },
  lantern: { draw: lanternGlass, width: 512, height: 768 },
} as const satisfies Record<string, Drawing>;
export type Glass = keyof typeof GLASS;
/** Every drawing, the longest to draw first. */
export const GLASSES: readonly Glass[] = ['window', 'favrile', 'lantern'];

/** Rows from the top, four bytes a pixel, in sRGB. */
export interface Picture {
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
  readonly width: number;
  readonly height: number;
}

export function glassPicture(glass: Glass): Picture {
  const { draw, width, height } = GLASS[glass];
  const canvas = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : new OffscreenCanvas(width, height);
  const c = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;
  if (c === null) throw new Error(`Cannot draw the Tiffany glass "${glass}".`);
  draw(c);
  return { pixels: c.getImageData(0, 0, width, height).data, width, height };
}
