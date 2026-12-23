/**
 * A square of mown lawn seen from above, drawn once and laid side by side under every lawn near the eye (./land-material.ts): some thousands of blades, each
 * tapering from its root to its tip, the later ones lying on the earlier. Channels:
 *   red: how light the blade is, 0.5 on average over the tile; green: how yellow; blue: how high it lies in the sward; alpha: a dead, straw-coloured blade.
 */
import { seeded } from '../model/site/random.js';

const SIDE = 512;
export { SIDE as BLADE_SIDE };
/** The tile's side on the ground, metres: a blade is then 3 to 5 mm wide and 3 to 7 cm long. */
export const BLADE_TILE = 0.72;
const BLADES = 5600;

/** The tile's bytes: the same every time. */
export function bladeTexels(): Uint8Array<ArrayBuffer> {
  const random = seeded(977);
  const light = new Float32Array(SIDE * SIDE).fill(0.1);
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let k = 0; k < BLADES; k += 1) {
    const front = k / BLADES;
    let x = random() * SIDE;
    let y = random() * SIDE;
    let turn = random() * 2 * Math.PI;
    const length = 22 + 30 * random();
    const half = 1.05 + 0.75 * random();
    const bend = (random() - 0.5) * 0.05;
    const own = 0.2 + 0.34 * front + 0.16 * (random() - 0.5);
    const yellow = 255 * random();
    const straw = random() < 0.03 ? 190 : 0;
    const steps = Math.ceil(length);
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const [c, d] = [Math.cos(turn), Math.sin(turn)];
      // Broad near the root, drawn out to a point.
      const wide = half * Math.min(1, 0.6 + 2 * t) * Math.min(1, (1 - t) * 2.2 + 0.12);
      for (let n = -2.5; n <= 2.5; n += 0.7) {
        const i = Math.round(x - d * n) & (SIDE - 1);
        const j = Math.round(y + c * n) & (SIDE - 1);
        const at = j * SIDE + i;
        if (Math.abs(n) > wide) {
          // The shade it throws on what lies beside it.
          if (Math.abs(n) < wide + 0.8) light[at] = (light[at] ?? 0) * 0.93;
          continue;
        }
        // Lighter to the tip, and on one side of the fold along its middle.
        light[at] = own * (0.62 + 0.62 * t) * (n > 0 ? 1.12 : 0.9);
        data[4 * at + 1] = yellow;
        data[4 * at + 2] = 255 * Math.min(1, 0.15 + 0.5 * front + 0.35 * t);
        data[4 * at + 3] = straw;
      }
      x += c;
      y += d;
      turn += bend;
    }
  }
  const mean = light.reduce((a, b) => a + b, 0) / light.length;
  light.forEach((value, at) => {
    data[4 * at] = Math.round(255 * Math.min(1, (value * 0.5) / mean));
  });
  return data;
}
