/** The line at the desk: who stands in it, where, and who is served. */
import type { Dice } from './dice.js';
import { easy } from './group.js';
import { begin } from './manners.js';
import type { Person } from './person.js';
import type { Plan, Spot } from './plan.js';
import { STEP } from './walkers.js';

export class Line {
  /** By their numbers, the first at the counter. */
  private readonly ids: number[] = [];
  private serving = 0;
  private elapsed = 0;
  private seed = 0;

  constructor(private readonly plan: Plan, private readonly people: readonly Person[], private readonly groupOf: (person: number) => number, private readonly send: (p: Person, x: number, z: number, face: number) => void) {}

  clear(dice: Dice): void {
    this.ids.length = 0;
    this.seed = dice.state;
    this.elapsed = 0;
    this.serving = dice.range(6, 20);
  }

  /** A steady preference for each visitor on this day, independent of how often we ask for a place. */
  private preference(id: number): number {
    return ((id + this.seed) * 0.618034) % 1;
  }

  hasRoom(n: number): boolean {
    return this.ids.length + n <= this.plan.line.length;
  }

  join(p: Person): void {
    this.ids.push(p.id);
  }

  /** Where someone in the line stands: close to those they came with and half turned to them, a step or more behind a stranger, and nobody quite behind the next. */
  place(p: Person): { readonly x: number; readonly z: number; readonly yaw: number } | undefined {
    const { ids, groupOf } = this, i = ids.indexOf(p.id), mark = this.plan.line[i];
    if (mark === undefined) return undefined;
    const near = (k: number): boolean => ids[k] !== undefined && groupOf(ids[k]) === groupOf(p.id);
    const pair = near(i + 1) ? 1 : near(i - 1) ? -1 : 0;
    const own = this.preference(p.id) - 0.5;
    const side = this.preference(groupOf(p.id)) < 0.5 ? 1 : -1;
    // Step out to either side of the local direction. A pair waits almost
    // shoulder to shoulder. Whoever reaches the counter faces the attendant.
    const back = i === 0 ? 0 : pair === 0 ? 0.24 * own : 0.29 * pair;
    const aside = pair === 0 ? 0.5 * own : 0.38 * pair * side;
    const turn = i === 0 ? 0 : pair === 0 ? 0.88 * own : side * (pair > 0 ? -0.78 : 0.48);
    const x = Math.sin(mark.yaw), z = Math.cos(mark.yaw);
    return { x: mark.x - x * back + z * aside, z: mark.z - z * back - x * aside, yaw: mark.yaw + turn };
  }

  walkTo(p: Person): void {
    const at = this.place(p);
    if (at !== undefined) this.send(p, at.x, at.z, at.yaw);
  }

  /** The first is served for a while, the others move up one after the other. Returns someone of the group that is done and has left the line, if any. */
  step(dice: Dice, around: Spot['see']): Person | undefined {
    const { ids, people, groupOf } = this;
    this.elapsed += STEP;
    // Each party sees the one ahead move before it steps up. Count from
    // the previous departure so a long talk makes no difference.
    let delay = 0;
    ids.forEach((id, i) => {
      const p = people[id], at = p === undefined ? undefined : this.place(p), friend = people[ids.find((other) => other !== id && groupOf(other) === groupOf(id)) ?? -1];
      if (p === undefined || at === undefined) return;
      if (i === 0 || groupOf(ids[i - 1] ?? -1) !== groupOf(id)) delay += 0.25 + 0.28 * this.preference(id);
      if (!p.going) {
        const there = Math.hypot(p.homeX - at.x, p.homeZ - at.z) <= 0.3;
        // Start the appointment once the visitor reaches the desk.
        if (there && i === 0) this.serving -= STEP;
        if (!there && this.elapsed >= delay) this.walkTo(p);
      }
      p.until -= STEP;
      if (p.until > 0 || p.going) return;
      begin(p, i === 0 ? 'talk' : 'wait', dice, ids.slice(Math.max(0, i - 2), i + 3).flatMap((other) => people[other] ?? []));
      p.see = i === 0 ? [0.8, 5.65, at.z] : dice.chance(0.4) ? dice.pick(easy(p, around)) : undefined;
      p.who = i > 0 && friend !== undefined && !friend.going && dice.chance(0.6) ? friend.id : -1;
      p.talking = i === 0;
    });
    const front = people[ids[0] ?? -1];
    if (this.serving > 0 || front === undefined || front.going) return undefined;
    // People who came together leave together. Some have a long talk at the counter and the line grows behind them, others are quick.
    const g = groupOf(front.id);
    for (let i = ids.length - 1; i >= 0; i--) if (groupOf(ids[i] ?? -1) === g) ids.splice(i, 1);
    this.elapsed = 0;
    this.serving = dice.chance(0.3) ? dice.range(35, 60) : dice.range(9, 28);
    return front;
  }
}
