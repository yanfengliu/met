/** Doors that open before whoever comes to them and shut behind the last one. */
import type { Person } from './person.js';
import type { Gate } from './plan.js';

/** Metres before a door at which it begins to open: its leaves reach 0.75 m into the way and take 0.7 s. How far past the middle of the door someone still comes to it, and how long it stays open once nobody does, seconds. */
const NEAR = 1.75, ASIDE = 1.1, HELD = 1.1;

export class Gates {
  /** How each stands: 0 shut, 1 open into the building, −1 out of it, away from the first who came. */
  readonly open: Int8Array;
  private readonly alone: Float64Array;

  constructor(private readonly gates: readonly Gate[], private readonly floor: number) {
    this.open = new Int8Array(gates.length);
    this.alone = new Float64Array(gates.length);
  }

  shut(): void {
    this.open.fill(0);
    this.alone.fill(0);
  }

  step(people: readonly Person[], dt: number): void {
    this.gates.forEach((gate, k) => {
      let first = 0, least = NEAR;
      for (const p of people) {
        if (p.floor !== this.floor || !p.going || Math.abs(p.x - gate.x) > ASIDE) continue;
        const before = p.z - gate.z, far = Math.abs(before);
        // In the doorway itself they count until they are clear of the leaves.
        if (far >= least || (far > 0.95 && before * Math.cos(p.way) > 0)) continue;
        least = far;
        first = before > 0 ? 1 : -1;
      }
      if (first !== 0) {
        if (this.open[k] === 0) this.open[k] = first;
        this.alone[k] = 0;
      } else if (this.open[k] !== 0 && (this.alone[k] = (this.alone[k] ?? 0) + dt) > HELD) this.open[k] = 0;
    });
  }
}
