/** The cards of one fountain's water in the air, as numbers for the shader that flies them (./spray.ts). */
import { FOUNTAIN_JETS } from '../model/frame.js';
import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { JET_HIGH, jetAngle, jetFlight } from '../model/site/jets.js';
import { seeded } from '../model/site/random.js';

/** Cards to a jet, and the seconds a card's round takes: a little longer than the highest jet's flight, for its splash. */
export const CARDS = 210;
export const ROUND = jetFlight(JET_HIGH, JET_LIP - POOL_Y) + 0.14;

/** Four numbers to a card: its jet's angle round the ring, when in the round it leaves, and two of its own. Shuffled, so that any first part of them is every jet, thinner. */
export function sprayDrops(): Float32Array<ArrayBuffer> {
  const random = seeded(4848);
  const count = FOUNTAIN_JETS * CARDS;
  const order = Array.from({ length: count }, (_, k) => ({ k, key: random() })).sort((a, b) => a.key - b.key);
  const drop = new Float32Array(count * 4);
  order.forEach(({ k }, at) => {
    drop.set([jetAngle(k % FOUNTAIN_JETS), (Math.floor(k / FOUNTAIN_JETS) + 0.6 * random()) / CARDS, random(), random()], 4 * at);
  });
  return drop;
}
