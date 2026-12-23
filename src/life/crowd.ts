/**
 * The museum's visitors as a simulation: who is where, on what errand and with whom. It knows nothing of drawing or of the page.
 * One step is 1/60 s. The same seed, company and visitor give the same bytes on the same JavaScript engine. Pausing and single steps are the caller's: nothing here looks at a clock.
 * Its start is a day already under way: some seconds have been lived through before the first step is counted, so everybody is in the middle of something.
 * People come alone or in groups and stay together. Nobody appears or vanishes: whoever leaves a view walks out of it. Limits of the walking itself: ./sim/walkers.ts.
 */
import { Dice } from './sim/dice.js';
import { begin, carry, inPlace } from './sim/manners.js';
import { FIELDS, Person, wrap } from './sim/person.js';
import { easy, nextAct, talk, together } from './sim/group.js';
import type { Group, Habit, Party } from './sim/group.js';
import type { Plan, Seat, Use } from './sim/plan.js';
import { Places } from './sim/places.js';
import type { Visitor } from './sim/steer.js';
import { STEP, Walkers } from './sim/walkers.js';

/** Places each habit goes to, with a weight for each use. */
const LIKES: Readonly<Partial<Record<Habit, Readonly<Partial<Record<Use, number>>>>>> = {
  plaza: { view: 3, portrait: 2, talk: 2 },
  climb: { view: 1, talk: 1 },
  cross: { far: 3, map: 1, view: 1 },
  look: { view: 3, flowers: 3, map: 2, talk: 1 },
  talk: { talk: 1 },
};
/** Seconds spent at a place by its use, from and to. */
const STAYS: Readonly<Record<Use, readonly [number, number]>> = { talk: [70, 220], view: [22, 70], portrait: [20, 40], map: [25, 60], flowers: [18, 45], far: [15, 50] };

/** Steps lived through before the start: two seconds, in which walkers find their stride, arms their place and heads what they look at. */
const BEFORE = 120;

export type { Habit, Party };

export class Crowd {
  readonly people: readonly Person[];
  readonly walkers: Walkers;
  seed = 0;
  private readonly groups: readonly Group[];
  private readonly groupOf: Int32Array;
  private readonly line: number[] = [];
  private serving = 0;
  private readonly places: Places;
  private dice = new Dice(0);

  /** Without a `seed` nobody stands anywhere yet, and the caller lets the crowd `begin`. */
  constructor(private readonly plan: Plan, company: readonly Party[], seed?: number) {
    this.places = new Places(plan);
    const people: Person[] = [], groups: Group[] = [], groupOf: number[] = [], chance = new Dice(20140909);
    for (const party of company) {
      const id = groups.length, floor = ['sit', 'plaza', 'climb', 'pass'].includes(party.habit) ? plan.seatFloor : plan.lineFloor;
      const members = party.members.map((frame) => {
        const p = new Person(people.length, floor, frame, () => chance.next());
        people.push(p);
        groupOf.push(id);
        return p;
      });
      groups.push({ id, habit: party.habit, members, state: 'there', until: 0, spot: undefined, seats: undefined, way: 1, word: 0, wordFor: 0 });
    }
    this.people = people;
    this.groups = groups;
    this.groupOf = Int32Array.from(groupOf);
    this.walkers = new Walkers(people, plan.floors, (i) => this.groupOf[i] ?? -1);
    if (seed !== undefined) this.reset(seed);
  }

  /** Steps taken since the start. */
  get ticks(): number {
    return this.walkers.ticks;
  }

  /** Back to the start, or to another seed's: everyone where a museum's day already under way would have them. */
  reset(seed: number): void {
    const work = this.begin(seed);
    let done = false;
    while (!done) done = work.next().done === true;
  }

  /** The same in small pieces, one for each group and each step, for a caller that has little time at once. */
  *begin(seed: number): Generator<undefined, void> {
    this.seed = seed;
    this.walkers.ticks = -BEFORE;
    const dice = this.dice = new Dice(seed);
    this.line.length = 0;
    this.serving = dice.range(8, 20);
    for (const g of this.groups) {
      g.spot = g.seats = undefined;
      g.word = dice.below(g.members.length);
      g.wordFor = dice.range(2, 6);
      for (const p of g.members) p.renew(() => dice.next());
    }
    for (const g of this.groups) {
      this.settle(g, dice);
      yield;
    }
    for (const p of this.people) inPlace(p);
    while (this.ticks < 0) {
      this.step();
      yield;
    }
  }

  private settle(g: Group, dice: Dice): void {
    const { plan, walkers } = this;
    if (g.habit === 'staff') {
      g.members.forEach((p, i) => {
        const at = plan.staff[(g.id + i) % plan.staff.length];
        if (at !== undefined) walkers.put(p, at.x, at.z, at.yaw);
        p.fixed = true;
        begin(p, 'serve', dice);
      });
      g.until = Infinity;
      return;
    }
    if (g.habit === 'sit') {
      const free = this.freeSeats(g.members.length);
      if (free.length > 0) {
        g.seats = dice.pick(free);
        g.members.forEach((p, i) => {
          const s = g.seats?.[i];
          if (s === undefined) return;
          walkers.put(p, s.x, s.z, s.yaw);
          walkers.sitDown(p, s.restX, s.restZ, s.y);
          p.sit = 1;
          p.x = p.rest.x;
          p.z = p.rest.z;
          p.feet.held = true;
          nextAct(g, p, true, this.plan.sights, dice);
        });
        g.state = 'sitting';
        g.until = dice.range(40, 420);
        return;
      }
    }
    if (g.habit === 'desk' && this.line.length + g.members.length <= plan.line.length) {
      for (const p of g.members) {
        this.line.push(p.id);
        begin(p, 'wait', dice);
        p.until *= dice.next();
      }
      for (const p of g.members) {
        const at = this.inLine(this.line.indexOf(p.id));
        if (at !== undefined) walkers.put(p, at.x, at.z, at.yaw);
      }
      g.state = 'line';
      return;
    }
    if (g.habit === 'pass') {
      const a = plan.ends[0], b = plan.ends[1];
      if (a === undefined || b === undefined) return;
      g.way = dice.chance(0.5) ? 1 : -1;
      const x = dice.range(a.x * 0.75, b.x * 0.75), z = dice.range(a.z0 + 0.6, a.z1 - 0.6);
      g.members.forEach((p, i) => {
        const spot = this.places.near(p.floor, x, z + (i - (g.members.length - 1) / 2) * 0.72);
        walkers.put(p, spot.x, spot.z, g.way * Math.PI * 0.5);
      });
      this.pass(g, z);
      for (const p of g.members) this.onTheWay(p);
      return;
    }
    this.choose(g, dice);
    // The first choice is up on the landing: more than half start down on the plaza instead, and climb.
    if (g.habit === 'climb' && dice.chance(0.6)) this.choose(g, dice);
    if (g.spot === undefined) return;
    const places = this.places.arrange(g.members.length, g.spot, dice), walking = (g.habit === 'cross' || g.habit === 'climb') && dice.chance(0.7);
    g.members.forEach((p, i) => {
      const at = places[i];
      if (at !== undefined) walkers.put(p, at.x, at.z, at.yaw);
    });
    this.arrive(g);
    g.until *= dice.next();
    for (const p of g.members) p.until *= dice.next();
    // Those who cross are already somewhere on their way.
    if (walking) {
      this.leave(g);
      for (let i = 0, share = dice.range(0.1, 0.8); i < 9 && !g.members.every((p) => this.along(p, share)); i++) share = 0.1 + ((share + 0.13) % 0.7);
      for (const p of g.members) this.onTheWay(p);
    }
  }

  /** Moves someone who has just set out a share of the way to where they go, if there is room. */
  private along(p: Person, share: number): boolean {
    const { route } = p, floor = this.walkers.floorOf(p), home = { x: p.homeX, z: p.homeZ, face: p.face };
    let x = p.x, z = p.z, corner = 0, left = share * route.reduce((sum, q, i) => sum + Math.hypot(q.x - (route[i - 1] ?? p).x, q.z - (route[i - 1] ?? p).z), 0);
    for (; corner < route.length; corner++) {
      const q = route[corner];
      if (q === undefined) break;
      const d = Math.hypot(q.x - x, q.z - z);
      if (d > left) {
        x += ((q.x - x) * left) / d;
        z += ((q.z - z) * left) / d;
        break;
      }
      left -= d;
      x = q.x;
      z = q.z;
    }
    const next = route[corner];
    if (next === undefined || !floor.routes.open(x, z, 0.3) || this.places.laneAt(p.floor, x, z, 0.5) >= 0) return false;
    if (this.people.some((q) => q !== p && q.floor === p.floor && Math.hypot(q.x - x, q.z - z) < (q.sit > 0 ? 1.1 : 0.62))) return false;
    this.walkers.put(p, x, z, Math.atan2(next.x - x, next.z - z));
    this.walkers.send(p, home.x, home.z, home.face);
    return true;
  }

  /** Someone already walking has their speed and swing. */
  private onTheWay(p: Person): void {
    p.pace = p.speed;
    p.vx = Math.sin(p.way) * p.pace;
    p.vz = Math.cos(p.way) * p.pace;
  }

  step(visitor?: Visitor): void {
    const { dice } = this;
    for (const g of this.groups) this.live(g, dice);
    this.queue(dice);
    for (const p of this.people) {
      p.waiting = p.going && this.mustWait(p, visitor);
      if (!p.going) p.pass = -1;
      carry(p, this.people, visitor, dice);
    }
    this.walkers.step(visitor);
  }

  private live(g: Group, dice: Dice): void {
    const dt = STEP;
    if (g.state === 'line') return;
    if (g.state === 'going') {
      together(g, this.ticks);
      if (g.members.some((p) => p.going)) return;
      if (g.seats === undefined) this.arrive(g);
      else {
        // Turned round and standing quietly: sit down, one after the other.
        const { seats } = g;
        g.members.forEach((p, i) => {
          const s = seats[i];
          if (s === undefined || p.sitting || p.going || p.feet.still < 0.25 + i * 0.5 || Math.abs(wrap(p.face - p.yaw)) > 0.08) return;
          // Jostled off the place: step back to it first, and make do with a little beside it if that fails.
          if (Math.abs(p.x - s.x) + Math.abs(p.z - s.z) > 0.12 + 0.06 * g.word) {
            g.word++;
            this.walkers.send(p, s.x, s.z, s.yaw);
          } else {
            p.arms = 'lap';
            this.walkers.sitDown(p, s.restX, s.restZ, s.y);
          }
        });
        if (g.members.every((p) => p.sit === 1)) {
          g.state = 'sitting';
          g.word = 0;
          g.until = dice.range(90, 420);
        }
      }
      return;
    }
    if (g.habit !== 'staff') {
      g.until -= dt;
      if (g.until <= 0) {
        this.leave(g);
        return;
      }
    }
    talk(g, dice);
    for (const p of g.members) {
      p.until -= dt;
      if (p.until <= 0) nextAct(g, p, false, this.plan.sights, dice);
    }
  }

  /** The group has come to its place. */
  private arrive(g: Group): void {
    const { dice } = this, stay = STAYS[g.spot?.use ?? 'far'];
    g.state = 'there';
    g.until = dice.range(stay[0], stay[1]);
    if (g.habit === 'desk') {
      if (this.line.length + g.members.length <= this.plan.line.length && g.spot === undefined) {
        g.state = 'line';
        for (const p of g.members) begin(p, 'wait', dice);
        return;
      }
    }
    if (g.habit === 'pass') g.until = dice.range(3, 14);
    for (const p of g.members) {
      p.hurry = 1;
      nextAct(g, p, true, this.plan.sights, dice);
    }
  }

  private leave(g: Group): void {
    const { dice } = this;
    for (const p of g.members) {
      p.talking = false;
      p.who = -1;
      p.see = undefined;
      p.hurry = 1;
      // A bag's strap may be held on the way; everything else is let go.
      p.arms = p.can('strap') && dice.chance(0.3) ? 'strap' : undefined;
    }
    if (g.state === 'sitting') for (const p of g.members) this.walkers.getUp(p);
    g.seats = undefined;
    if (g.habit === 'pass') {
      g.way = -g.way;
      this.pass(g, undefined);
      return;
    }
    if (g.habit === 'desk' && g.spot !== undefined && this.line.length + g.members.length <= this.plan.line.length && dice.chance(0.75)) {
      g.spot = undefined;
      for (const p of g.members) {
        this.line.push(p.id);
        this.toLine(p, this.line.length - 1);
      }
      g.state = 'line';
      return;
    }
    if (g.habit === 'sit') {
      const free = this.freeSeats(g.members.length);
      g.spot = undefined;
      if (free.length > 0 && dice.chance(0.5)) {
        const seats = g.seats = dice.pick(free);
        g.state = 'going';
        // Counts the tries to get to the very seat; nobody talks on the way.
        g.word = 0;
        g.members.forEach((p, i) => {
          const s = seats[i];
          if (s !== undefined) this.walkers.send(p, s.x, s.z, s.yaw);
        });
        return;
      }
    }
    this.choose(g, dice);
    if (g.spot === undefined) {
      g.until = 8;
      return;
    }
    const places = this.places.arrange(g.members.length, g.spot, dice);
    g.state = 'going';
    g.members.forEach((p, i) => {
      const at = places[i];
      if (at !== undefined) this.walkers.send(p, at.x, at.z, at.yaw);
    });
  }

  private pass(g: Group, z: number | undefined): void {
    const end = this.plan.ends[g.way > 0 ? 1 : 0], { dice } = this;
    if (end === undefined) return;
    g.state = 'going';
    const to = z ?? dice.range(end.z0 + 0.6, end.z1 - 0.6);
    g.members.forEach((p, i) => {
      this.walkers.send(p, end.x - Math.sign(end.x) * dice.range(0, 6), to + (i - (g.members.length - 1) / 2) * 0.72, g.way * Math.PI * 0.5);
    });
  }

  /** The line at the desk: the first is served for a while and leaves, the others move up one after the other. */
  private queue(dice: Dice): void {
    const { line } = this;
    this.serving -= STEP;
    line.forEach((id, i) => {
      const p = this.people[id], at = this.inLine(i), friend = this.people[line.find((other) => other !== id && this.groupOf[other] === this.groupOf[id]) ?? -1];
      if (p === undefined || at === undefined) return;
      if (!p.going && Math.hypot(p.homeX - at.x, p.homeZ - at.z) > 0.3 && this.serving > (i - 1) * 0.45) this.toLine(p, i);
      p.until -= STEP;
      if (p.until > 0 || p.going) return;
      begin(p, i === 0 ? 'talk' : 'wait', dice);
      p.see = i === 0 ? [0.8, 5.65, at.z] : dice.chance(0.4) ? dice.pick(easy(p, AROUND)) : undefined;
      p.who = i > 0 && friend !== undefined && !friend.going && dice.chance(0.6) ? friend.id : -1;
      p.talking = i === 0;
    });
    const first = line[0];
    if (this.serving > 0 || first === undefined) return;
    const g = this.groups[this.groupOf[first] ?? -1], front = this.people[first];
    // People who came together leave together.
    if (g === undefined || front === undefined || front.going) return;
    for (const p of g.members) {
      const at = line.indexOf(p.id);
      if (at >= 0) line.splice(at, 1);
    }
    this.serving = dice.range(16, 38);
    g.state = 'there';
    this.choose(g, dice);
    g.until = 0;
    const { spot } = g;
    if (spot === undefined) return;
    const places = this.places.arrange(g.members.length, spot, dice);
    g.state = 'going';
    g.members.forEach((p, i) => {
      const at = places[i];
      p.talking = false;
      p.who = -1;
      p.see = p.arms = undefined;
      if (at !== undefined) this.walkers.send(p, at.x, at.z, at.yaw);
    });
  }

  /** Where someone in the line stands: close to those they came with and half turned to them, a step or more behind a stranger, and nobody quite behind the next. */
  private inLine(i: number): { readonly x: number; readonly z: number; readonly yaw: number } | undefined {
    const { line, groupOf } = this, marks = this.plan.line, first = marks[0], last = marks[marks.length - 1], id = line[i];
    if (first === undefined || last === undefined || id === undefined) return undefined;
    /** A number from 0 to 1 that stays with a person. */
    const own = (who: number): number => (who * 0.618034) % 1, near = (k: number): boolean => line[k] !== undefined && groupOf[line[k]] === groupOf[id];
    let back = 0;
    for (let k = 1; k <= i; k++) back += groupOf[line[k] ?? -1] === groupOf[line[k - 1] ?? -1] ? 0.46 : 0.78 + 0.5 * own(line[k] ?? 0);
    const long = Math.hypot(last.x - first.x, last.z - first.z), ux = (last.x - first.x) / long, uz = (last.z - first.z) / long, far = Math.min(back, long);
    const pair = near(i + 1) ? 1 : near(i - 1) ? -1 : 0, aside = pair === 0 ? 0.3 * (own(id) - 0.5) : 0.27 * pair;
    return { x: first.x + ux * far - uz * aside, z: first.z + uz * far + ux * aside, yaw: first.yaw + (pair === 0 ? 0.6 * (own(id) - 0.5) : -0.45 * pair) };
  }

  private toLine(p: Person, i: number): void {
    const at = this.inLine(i);
    if (at !== undefined) this.walkers.send(p, at.x, at.z, at.yaw);
  }

  /** Picks a place nobody has taken. */
  private choose(g: Group, dice: Dice): void {
    const floor = g.members[0]?.floor, likes = LIKES[g.habit] ?? (g.habit === 'desk' ? LIKES.look : LIKES.plaza) ?? {}, was = g.spot;
    const list = this.plan.spots.filter((s) => s.floor === floor && s !== was && s.room >= g.members.length && (likes[s.use] ?? 0) > 0
      && (s.use !== 'portrait' || g.members.length === 2)
      && (g.habit === 'climb' ? (s.high === true) !== (was?.high === true) : s.high !== true || g.habit === 'sit')
      && !this.groups.some((other) => other !== g && other.spot === s));
    let sum = list.reduce((a, s) => a + (likes[s.use] ?? 0), 0) * dice.next();
    g.spot = list.find((s) => (sum -= likes[s.use] ?? 0) < 0) ?? list[list.length - 1] ?? was;
  }

  /** Clusters of seats for so many, with nobody's legs or back in the way. */
  private freeSeats(n: number): (readonly Seat[])[] {
    const taken = this.groups.flatMap((g) => [...(g.seats ?? [])]);
    return this.plan.seats.filter((s) => s.length === n && !s.some((u) => taken.some((t) => Math.abs(t.restZ - u.restZ) < 1.25 && Math.abs(t.restX - u.restX) < 1.15)));
  }

  /** Before a lane: two may cross at a time, and nobody sets out across it close before the visitor. */
  private mustWait(p: Person, visitor: Visitor | undefined): boolean {
    const s = Math.sin(p.way), c = Math.cos(p.way), ahead = 0.35 + p.pace * p.pace * 0.24 + p.pace * 0.1, inside = this.places.laneAt(p.floor, p.x, p.z);
    let next = inside;
    for (const d of [ahead, ahead + 0.35]) if (next < 0 && p.left > d) next = this.places.laneAt(p.floor, p.x + s * d, p.z + c * d);
    if (next < 0) {
      p.pass = -1;
      return false;
    }
    if (inside >= 0 || p.pass === next) {
      p.pass = next;
      return false;
    }
    let others = 0;
    for (const q of this.people) if (q.pass === next) others++;
    if (others >= 2) return true;
    const lane = this.plan.lanes[next];
    if (visitor !== undefined && lane !== undefined && visitor.floor === p.floor && visitor.x > lane.x0 - 0.6 && visitor.x < lane.x1 + 0.6) {
      // Time to be across against the time the visitor needs to come here.
      const gap = Math.abs(visitor.z - (p.z + c * ahead)), toward = Math.max(1.2, Math.abs(visitor.vz)), across = (lane.x1 - lane.x0 + 0.8) / Math.max(0.5, p.speed);
      if (gap < 1.4 + toward * (across + 0.6)) return true;
    }
    p.pass = next;
    return false;
  }

  /** A fingerprint of everyone's state: FNV-1a over the bytes of what is drawn. */
  digest(): string {
    let h = 0x811c9dc5;
    for (const p of this.people) {
      const bytes = new Uint8Array(p.now.buffer, 0, FIELDS * 8);
      for (const b of bytes) h = Math.imul(h ^ b, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
}

/** The hall's vaults over the line at the desk. */
const AROUND = [[-17, 21, -17.6], [0.6, 11, -27], [-26, 11, -17.6], [2, 10, -9]] as const;
