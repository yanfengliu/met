/** Room for people at the places of a plan: how a group stands there, and whether a place lies in a lane that stays open. */
import type { Dice } from './dice.js';
import { wrap } from './person.js';
import type { Plan, Spot } from './plan.js';

export class Places {
  constructor(private readonly plan: Plan) {}

  /** The lane a place lies in, by number, or −1. */
  laneAt(floor: number, x: number, z: number, room = 0): number {
    return this.plan.lanes.findIndex((l) => l.floor === floor && x > l.x0 - room && x < l.x1 + room && z > l.z0 - room && z < l.z1 + room);
  }

  /** Where each member of a group stands at a place, and which way they face. */
  arrange(n: number, s: Spot, dice: Dice): { x: number; z: number; yaw: number }[] {
    const first = s.see[0] ?? [0, 0, 0], to = Math.atan2(first[0] - s.x, first[2] - s.z), out: { x: number; z: number; yaw: number }[] = [];
    const turn = dice.range(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      let x = s.x, z = s.z, yaw = to + dice.range(-0.25, 0.25);
      if (s.use === 'talk' && n > 1) {
        // A ring a little open to one side; two stand at an angle, not nose to nose.
        const a = n === 2 ? turn + (i === 0 ? 0 : 2.35) : turn + (i * 2 * Math.PI) / n + dice.range(-0.16, 0.16), r = n === 2 ? 0.5 : n === 3 ? 0.64 : 0.76;
        x += Math.sin(a) * r;
        z += Math.cos(a) * r;
        yaw = Math.atan2(s.x - x, s.z - z) + dice.range(-0.12, 0.12);
      } else if (s.use === 'portrait' && n === 2) {
        // One stands with the museum behind, the other steps back to take the picture.
        x -= Math.sin(to) * (i === 0 ? 2.9 : 0);
        z -= Math.cos(to) * (i === 0 ? 2.9 : 0);
        yaw = i === 0 ? to : to + Math.PI;
      } else if (n > 1) {
        const across = (i - (n - 1) / 2) * 0.74;
        x += Math.cos(to) * across - Math.sin(to) * dice.range(0, 0.22);
        z += -Math.sin(to) * across - Math.cos(to) * dice.range(0, 0.22);
      }
      const at = this.near(s.floor, x, z);
      out.push({ ...at, yaw: wrap(yaw) });
    }
    return out;
  }

  /** The nearest place with room to stand that is in nobody's way. */
  near(floor: number, x: number, z: number): { x: number; z: number } {
    const f = this.plan.floors[floor];
    if (f === undefined) return { x, z };
    for (let r = 0; r < 4; r += 0.2)
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
        if (f.routes.open(px, pz) && this.laneAt(floor, px, pz, 0.45) < 0 && (f.treadAt(px, pz) < 0 || floor !== this.plan.seatFloor)) return { x: px, z: pz };
        if (r === 0) break;
      }
    return { x, z };
  }
}
