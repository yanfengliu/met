/** The surviving painted linen is smaller than the space inside the rails. Centre it on a neutral textile. */
import { LINEN, OPENING, SHROUD } from '../../egypt/shroud.js';
import { Easel, rgb } from './easel.js';
import { shroud } from './shroud.js';

export function mountedPortrait(e: Easel, seed: number): void {
  const cloth = new Easel(LINEN.w / LINEN.h, seed, e.side);
  shroud(cloth);
  const colour = rgb('#786953');
  const scale = OPENING.h / LINEN.h;
  e.ground((x, y) => {
    const u = (x - e.a / 2) * scale + cloth.a / 2, v = (y - 0.5) * scale + 0.5;
    if (u < 0 || v < 0 || u > cloth.a || v > 1) return colour;
    return cloth.seen(u, v);
  });
}

/** A single drawing for the high resolution layer. Variation along the two threads carries across tears. */
export function linenStudy(side: number): Uint8Array {
  const painting = new Easel(OPENING.w / OPENING.h, SHROUD, side);
  mountedPortrait(painting, SHROUD);
  const warp = Array.from({ length: side }, () => painting.near(0, .019));
  const weft = Array.from({ length: side }, () => painting.near(0, .013));
  const { px } = painting;
  for (let row = 0, i = 0; row < side; row++) for (let col = 0; col < side; col++, i += 3) {
    const thread = (warp[col] ?? 0) + (weft[row] ?? 0) + painting.near(0, .029);
    for (let c = 0; c < 3; c++) px[i + c] = (px[i + c] ?? 0) + thread;
  }
  const data = new Uint8Array(4 * side * side);
  painting.into(data, side, 0, 0);
  return data;
}
