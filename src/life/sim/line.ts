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

  constructor(private readonly plan: Plan, private readonly people: readonly Person[], private readonly groupOf: (person: number) => number, private readonly send: (p: Person, x: number, z: number, face: number) => void) {}

  clear(dice: Dice): void {
    this.ids.length = 0;
    this.serving = dice.range(6, 20);
  }

  hasRoom(n: number): boolean {
    return this.ids.length + n <= this.plan.line.length;
  }

  join(p: Person): void {
    this.ids.push(p.id);
  }

  /** Where someone in the line stands: close to those they came with and half turned to them, a step or more behind a stranger, and nobody quite behind the next. */
  place(p: Person): { readonly x: number; readonly z: number; readonly yaw: number } | undefined {
    const { ids, groupOf } = this, marks = this.plan.line, first = marks[0], last = marks[marks.length - 1], i = ids.indexOf(p.id), id = p.id;
    if (first === undefined || last === undefined || i < 0) return undefined;
    /** A number from 0 to 1 that stays with a person. */
    const own = (who: number): number => (who * 0.618034) % 1, near = (k: number): boolean => ids[k] !== undefined && groupOf(ids[k]) === groupOf(id);
    let back = 0;
    for (let k = 1; k <= i; k++) back += groupOf(ids[k] ?? -1) === groupOf(ids[k - 1] ?? -1) ? 0.46 : 0.78 + 0.5 * own(ids[k] ?? 0);
    const long = Math.hypot(last.x - first.x, last.z - first.z), ux = (last.x - first.x) / long, uz = (last.z - first.z) / long, far = Math.min(back, long);
    const pair = near(i + 1) ? 1 : near(i - 1) ? -1 : 0, aside = pair === 0 ? 0.3 * (own(id) - 0.5) : 0.27 * pair;
    return { x: first.x + ux * far - uz * aside, z: first.z + uz * far + ux * aside, yaw: first.yaw + (pair === 0 ? 0.6 * (own(id) - 0.5) : -0.45 * pair) };
  }

  walkTo(p: Person): void {
    const at = this.place(p);
    if (at !== undefined) this.send(p, at.x, at.z, at.yaw);
  }

  /** The first is served for a while, the others move up one after the other. Returns someone of the group that is done and has left the line, if any. */
  step(dice: Dice, around: Spot['see']): Person | undefined {
    const { ids, people, groupOf } = this;
    this.serving -= STEP;
    ids.forEach((id, i) => {
      const p = people[id], at = p === undefined ? undefined : this.place(p), friend = people[ids.find((other) => other !== id && groupOf(other) === groupOf(id)) ?? -1];
      if (p === undefined || at === undefined) return;
      if (!p.going && Math.hypot(p.homeX - at.x, p.homeZ - at.z) > 0.3 && this.serving > (i - 1) * 0.45) this.walkTo(p);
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
    this.serving = dice.chance(0.3) ? dice.range(35, 60) : dice.range(9, 28);
    return front;
  }
}
