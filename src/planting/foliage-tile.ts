/**
 * The outside of a crown as it looks from the far side of a lawn: a seamless square of leafy sprays, one before the other, with the dark of the crown between
 * them. The trees drawn as whole bodies wear it (./far-trees.ts). Channels:
 *   red: how light the leaf is, 0.5 on average over the tile; green and blue: how the leaf leans along the tile's two sides, 0.5 for not at all;
 *   alpha: how far out the spray stands, 0 in a gap.
 */
import { seeded } from '../model/site/random.js';

const SIDE = 256;
export { SIDE as FOLIAGE_SIDE };
/** The tile's side on a crown, metres: a leaf of 11 cm is then four or five texels long. */
export const FOLIAGE_TILE = 6.4;
/** A choice: sprays about 40 cm long, three or four deep. */
const SPRAYS = 900;
const LEAVES = 9;

/** The tile's bytes: the same every time. */
export function foliageTexels(): Uint8Array<ArrayBuffer> {
  const random = seeded(3307);
  const light = new Float32Array(SIDE * SIDE).fill(0.07);
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let at = 0; at < data.length; at += 4) data[at + 1] = data[at + 2] = 128;
  for (let k = 0; k < SPRAYS; k += 1) {
    const front = k / SPRAYS;
    const [x, y, turn] = [random() * SIDE, random() * SIDE, random() * 2 * Math.PI];
    const own = 0.24 + 0.4 * front + 0.24 * (random() - 0.5);
    const lean = [random() - 0.5, random() - 0.5] as const;
    for (let n = 0; n < LEAVES; n += 1) {
      // Leaves stand to both sides of a twig 34 cm long, one at its tip.
      const along = ((n + 0.5) / LEAVES) * 13.5;
      const side = n === LEAVES - 1 ? 0 : n % 2 === 0 ? 1 : -1;
      const way = turn + side * (0.75 + 0.3 * random());
      const [cx, cy] = [x + along * Math.cos(turn) + 2.3 * Math.cos(way), y + along * Math.sin(turn) + 2.3 * Math.sin(way)];
      const [long, wide] = [2.1 + 0.7 * random(), 1.15 + 0.35 * random()];
      const tone = own * (0.86 + 0.3 * random());
      const tilt = [lean[0] + 0.5 * (random() - 0.5), lean[1] + 0.5 * (random() - 0.5)] as const;
      for (let j = -4; j <= 4; j += 1) {
        for (let i = -4; i <= 4; i += 1) {
          const [px, py] = [Math.round(cx) + i, Math.round(cy) + j];
          const [dx, dy] = [px - cx, py - cy];
          const u = (dx * Math.cos(way) + dy * Math.sin(way)) / long;
          const v = (dy * Math.cos(way) - dx * Math.sin(way)) / wide;
          const at = (py & (SIDE - 1)) * SIDE + (px & (SIDE - 1));
          const out = u * u + v * v;
          if (out > 1) {
            // The shade a leaf throws on what lies under it.
            if (out < 1.9) light[at] = (light[at] ?? 0) * 0.9;
            continue;
          }
          light[at] = tone * (1 + 0.16 * u);
          data[4 * at + 1] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + 0.5 * tilt[0])));
          data[4 * at + 2] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + 0.5 * tilt[1])));
          data[4 * at + 3] = Math.round(255 * (0.25 + 0.75 * front));
        }
      }
    }
  }
  const mean = light.reduce((a, b) => a + b, 0) / light.length;
  light.forEach((value, at) => {
    data[4 * at] = Math.round(255 * Math.min(1, (value * 0.5) / mean));
  });
  return data;
}
