/** Room for people at the places of a plan: how a group stands there, and whether a place lies in a lane that stays open. */
import type { Dice } from './dice.js';
import { wrap } from './person.js';
import type { Plan, Spot } from './plan.js';

export class Places {
  constructor(private readonly plan: Plan) {}

  /** The lane a place lies in, by number, or −1. */
  laneAt(x: number, z: number, room = 0): number {
    return this.plan.lanes.findIndex((l) => x > l.x0 - room && x < l.x1 + room && z > l.z0 - room && z < l.z1 + room);
  }

  /** Where each member of a group stands at a place, and which way they face. */
  arrange(n: number, s: Spot, dice: Dice): { x: number; z: number; yaw: number }[] {
    const first = s.see[0] ?? [0, 0, 0], to = Math.atan2(first[0] - s.x, first[2] - s.z), out: { x: number; z: number; yaw: number }[] = [];
    const turn = dice.range(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      let x = s.x, z = s.z, yaw = to + dice.range(-0.25, 0.25);
      if (s.use === 'talk' && n > 1) {
        // An open horseshoe, one a little closer than the next, each turned to a point toward its mouth and not to its middle; two stand at an angle, not nose to nose.
        const arc = n === 2 ? 2.35 : n === 3 ? 3.3 : 4, a = turn + (i / (n - 1) - 0.5) * arc + (n === 2 ? 0 : dice.range(-0.14, 0.14)), r = (n === 2 ? 0.5 : n === 3 ? 0.62 : 0.8) + dice.range(-0.05, 0.09);
        x += Math.sin(a) * r;
        z += Math.cos(a) * r;
        yaw = Math.atan2(s.x - Math.sin(turn) * 0.2 - x, s.z - Math.cos(turn) * 0.2 - z) + dice.range(-0.3, 0.3);
      } else if (s.use === 'ticket' || s.use === 'counter') {
        // One deals with it, the others look on from behind the shoulder.
        yaw = to + (i === 0 ? 0 : i % 2 === 1 ? -0.4 : 0.4);
        if (i > 0) {
          const across = (i % 2 === 1 ? 1 : -1) * dice.range(0.52, 0.62), back = dice.range(0.22, 0.4) + (i > 2 ? 0.5 : 0);
          x += Math.cos(to) * across - Math.sin(to) * back;
          z += -Math.sin(to) * across - Math.cos(to) * back;
        }
      } else if (s.use === 'portrait' && n === 2) {
        // One stands with the museum behind, the other steps back to take the picture.
        x -= Math.sin(to) * (i === 0 ? 2.9 : 0);
        z -= Math.cos(to) * (i === 0 ? 2.9 : 0);
        yaw = i === 0 ? to : to + Math.PI;
      } else if (n > 1) {
        // Beside each other, but not in line: some hang back, and each is turned a little their own way.
        const across = (i - (n - 1) / 2) * 0.72 + dice.range(-0.06, 0.06), back = dice.range(0, 0.45);
        x += Math.cos(to) * across - Math.sin(to) * back;
        z += -Math.sin(to) * across - Math.cos(to) * back;
        yaw += dice.range(-0.2, 0.2) - Math.sign(across) * 0.2;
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
        if (f.routes.open(px, pz) && this.laneAt(px, pz, 0.45) < 0 && f.treadAt(px, pz) < 0) return { x: px, z: pz };
        if (r === 0) break;
      }
    return { x, z };
  }
}
