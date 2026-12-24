/** The drops of one fountain's water in the air, as numbers for the shader that flies them (./drop-shader.ts). */
import { FOUNTAIN_JETS } from '../model/frame.js';
import { jetAngle } from '../model/site/jets.js';
import { seeded } from '../model/site/random.js';

/**
 * Drops to a jet that leave its way, beside those its ribbon carries (./stream-shader.ts), and the seconds after which each starts anew: longer than the highest
 * jet's water flies, and a whole part of the clock's round (./presence.ts).
 */
export const DROPS = 500;
export const ROUND = 1.6;

/** The share that parts from the streams in flight, and the share that a landing throws up; the rest hops off the nozzles' lips. */
export const PARTED = 0.72;
export const THROWN = 0.24;

/**
 * Four numbers to a drop: its jet's angle round the ring, when in the round it leaves the nozzle, what becomes of it (0 to 1: see `PARTED`), and one of its own.
 * Shuffled, so that any first part of them is every jet, thinner.
 */
export function sprayDrops(): Float32Array<ArrayBuffer> {
  const random = seeded(4848);
  const count = FOUNTAIN_JETS * DROPS;
  const order = Array.from({ length: count }, (_, k) => ({ k, key: random() })).sort((a, b) => a.key - b.key);
  const drop = new Float32Array(count * 4);
  order.forEach(({ k }, at) => {
    drop.set([jetAngle(k % FOUNTAIN_JETS), (Math.floor(k / FOUNTAIN_JETS) + random()) / DROPS, random(), random()], 4 * at);
  });
  return drop;
}
