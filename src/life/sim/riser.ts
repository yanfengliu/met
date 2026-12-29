/** A step in progress can swing into the higher tread even with both landings clear.
 * Check the shoe after it has turned and passed the other foot (./feet.ts). */
import type { Ankle, Shoe } from '../rig/gait.js';
import type { Floor } from './floor.js';

/** Give the heel and toe clearance around the two nearest granite edges. */
export function clearRisers(floor: Floor, at: Ankle, shoe: Shoe, part: number): void {
  const f = floor.flight;
  if (f === undefined || !floor.onStairs(at.x, at.z)) return;
  const { treads } = f, top = treads[0];
  if (top === undefined) return;
  const u = f.down(at.x, at.z), [dx, dz] = f.way(at.x, at.z), facing = dx * Math.sin(at.yaw) + dz * Math.cos(at.yaw);
  // The outline in wear/shoes.ts fits between two rounded ends. Tip the
  // back with the foot and the front with the toes about the ball.
  const scale = shoe.ball / 0.135, c = Math.cos(at.pitch), s = Math.sin(at.pitch);
  const ball = shoe.ball * c + shoe.high * s, sole = at.y + shoe.ball * s - shoe.high * c;
  const heel = shoe.high * s - 0.073 * scale * c, toe = ball + 0.102 * scale * Math.cos(at.pitch + at.toes);
  const back = facing * (heel + 0.053 * scale) - 0.053 * scale;
  const front = facing * (toe - 0.058 * scale) - 0.058 * scale;
  const near = u + Math.min(back, front);
  const low = Math.min(at.y - 0.073 * scale * s - shoe.high * c, sole, sole + 0.102 * scale * Math.sin(at.pitch + at.toes));
  // Project up and out together. Which way reaches free space first
  // changes continuously as a heel rounds the lip (model/site/steps.ts).
  const on = floor.treadAt(at.x, at.z), k = on >= 0 ? on : u < top.from ? -1 : treads.length;
  let shift = 0;
  for (let i = Math.max(-1, k - 1); i <= k && i < treads.length; i++) {
    const t = treads[i], edge = t?.to ?? top.from, y = t?.y ?? top.y + (top.y - (treads[1]?.y ?? top.y));
    shift = Math.max(shift, Math.min(edge + 0.033 - near, y + 0.003 - low));
  }
  if (shift <= 0) return;
  // Keep the actual points of toe-off and touchdown fixed.
  const a = Math.max(0, Math.min(1, 8 * part, 8 * (1 - part))), clear = shift * a * a * (3 - 2 * a);
  at.x += dx * clear;
  at.z += dz * clear;
  at.y += clear;
}
