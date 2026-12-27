/**
 * The museum's visitors as a simulation: who is where, on what errand and with whom. It knows nothing of drawing or of the page.
 * One step is 1/60 s. The same seed, company and visitor give the same bytes on the same JavaScript engine. Pausing and single steps are the caller's: nothing here looks at a clock.
 * Its start is a day already under way: some seconds have been lived through before the first step is counted, so everybody is in the middle of something.
 * People come alone or in groups and stay together. Nobody appears or vanishes: whoever leaves a view walks out of it. Limits of the walking itself: ./sim/walkers.ts.
 */
import { Dice } from './sim/dice.js';
import { Gates } from './sim/gates.js';
import { begin, carry, inPlace } from './sim/manners.js';
import { FIELDS, Person, wrap } from './sim/person.js';
import { nextAct, talk, together } from './sim/group.js';
import type { Group, Habit, Party } from './sim/group.js';
import { Line } from './sim/line.js';
import type { Plan, Seat, Use } from './sim/plan.js';
import { Places } from './sim/places.js';
import type { Visitor } from './sim/steer.js';
import { STEP, Walkers } from './sim/walkers.js';

/** Places each habit goes to, with a weight for each use. */
const LIKES: Readonly<Partial<Record<Habit, Readonly<Partial<Record<Use, number>>>>>> = {
  plaza: { view: 3, portrait: 2, talk: 2 },
  climb: { view: 1, talk: 1 },
  visit: { view: 1, far: 1 },
  cross: { far: 3, map: 1, view: 1 },
  look: { view: 3, flowers: 2, map: 2, counter: 2, talk: 1 },
  talk: { talk: 1 },
  ticket: { ticket: 9, map: 1, view: 1 },
  bench: { view: 2, map: 1 },
};
/** Seconds spent at a place by its use, from and to. */
const STAYS: Readonly<Record<Use, readonly [number, number]>> = { talk: [70, 220], view: [22, 70], portrait: [20, 40], map: [25, 60], flowers: [18, 45], far: [15, 50], ticket: [45, 110], counter: [25, 70] };

/** Metres from hip to ankle under which a leg does not reach two treads down from a seat. */
const SHORT = 0.66;
/** Habits of those who sit, and of those who go up the steps and down again. */
const SITS: readonly Habit[] = ['sit', 'bench'], UP_AND_DOWN: readonly Habit[] = ['climb', 'visit'];

/** Steps lived through before the start: two seconds, in which walkers find their stride, arms their place and heads what they look at. */
const BEFORE = 120;

export type { Habit, Party };

export class Crowd {
  readonly people: readonly Person[];
  readonly walkers: Walkers;
  readonly gates: Gates;
  seed = 0;
  private readonly groups: readonly Group[];
  private readonly groupOf: Int32Array;
  private readonly line: Line;
  private readonly places: Places;
  private dice = new Dice(0);

  /** Without a `seed` nobody stands anywhere yet, and the caller lets the crowd `begin`. */
  constructor(private readonly plan: Plan, company: readonly Party[], seed?: number) {
    this.places = new Places(plan);
    this.gates = new Gates(plan.gates, plan.wayFloor);
    const people: Person[] = [], groups: Group[] = [], groupOf: number[] = [], chance = new Dice(20140909);
    for (const party of company) {
      const id = groups.length, floor = party.habit === 'visit' ? plan.wayFloor : ['sit', 'plaza', 'climb', 'pass'].includes(party.habit) ? plan.seatFloor : plan.lineFloor;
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
    this.line = new Line(plan, people, (i) => this.groupOf[i] ?? -1, (p, x, z, face) => {
      this.walkers.send(p, x, z, face);
    });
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
    this.line.clear(dice);
    this.gates.shut();
    for (const g of this.groups) {
      g.spot = g.seats = undefined;
      g.until = 0;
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
    if (SITS.includes(g.habit)) {
      g.seats = this.freeSeats(g, dice);
      if (g.seats !== undefined) {
        g.members.forEach((p, i) => {
          const s = g.seats?.[i];
          if (s === undefined) return;
          p.stand.set(s.feet ?? p.own);
          walkers.put(p, s.x, s.z, s.yaw);
          walkers.sitDown(p, s.restX, s.restZ, s.y);
          p.sit = 1;
          p.x = p.rest.x;
          p.z = p.rest.z;
          p.feet.held = true;
          nextAct(g, p, true, this.sights(p), dice);
        });
        g.state = 'sitting';
        g.until = dice.range(40, 420);
        return;
      }
    }
    if (g.habit === 'desk' && this.line.hasRoom(g.members.length)) {
      for (const p of g.members) {
        this.line.join(p);
        begin(p, 'wait', dice);
        p.until *= dice.next();
      }
      for (const p of g.members) {
        const at = this.line.place(p);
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
    // The first choice is up on the landing, or in the hall: more than half start down on the plaza instead, and climb.
    if (UP_AND_DOWN.includes(g.habit) && dice.chance(0.6)) this.choose(g, dice);
    if (g.spot === undefined) return;
    const places = this.places.arrange(g.members.length, g.spot, dice), walking = (g.habit === 'cross' || UP_AND_DOWN.includes(g.habit)) && dice.chance(g.habit === 'visit' ? 0.9 : 0.7);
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
    if (next === undefined || !floor.routes.open(x, z, 0.3) || this.places.laneAt(x, z, 0.5) >= 0) return false;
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
    const served = this.line.step(dice, AROUND), done = served === undefined ? undefined : this.groups[this.groupOf[served.id] ?? -1];
    if (done !== undefined) this.leaveLine(done);
    for (const p of this.people) {
      p.waiting = p.going && this.mustWait(p, visitor);
      if (!p.going) p.pass = -1;
      carry(p, this.people, visitor, dice, p.floor === this.plan.lineFloor ? AROUND : undefined);
    }
    this.walkers.step(visitor);
    this.gates.step(this.people, STEP);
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
      if (g.until <= 0 && g.members.some((p) => p.settled && g.state === 'there')) for (const p of g.members) p.lowering = false;
      else if (g.until <= 0) {
        this.leave(g);
        return;
      }
    }
    talk(g, dice);
    for (const p of g.members) {
      p.until -= dt;
      if (p.act === 'kneel') this.kneels(p);
      else if (p.until <= 0) nextAct(g, p, false, this.sights(p), dice);
    }
  }

  /** Turned to the child, down on one knee; up again when that is over, and only then on to something else. */
  private kneels(p: Person): void {
    if (p.until > 0) {
      if (!p.settled && this.walkers.canKneel(p)) this.walkers.kneelDown(p);
    } else if (p.lowering) p.lowering = false;
    else if (p.low === 0) begin(p, 'rest', this.dice);
  }

  /** The group has come to its place. */
  private arrive(g: Group): void {
    const { dice } = this, stay = STAYS[g.spot?.use ?? 'far'];
    g.state = 'there';
    g.until = dice.range(stay[0], stay[1]);
    if (g.habit === 'desk') {
      if (this.line.hasRoom(g.members.length) && g.spot === undefined) {
        g.state = 'line';
        for (const p of g.members) begin(p, 'wait', dice);
        return;
      }
    }
    // Nobody stands about at the curb for long.
    if (g.habit === 'pass' || (g.habit === 'visit' && g.spot?.high !== true)) g.until = dice.range(3, 14);
    for (const p of g.members) {
      p.hurry = 1;
      nextAct(g, p, true, this.sights(p), dice);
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
    if (g.state === 'sitting')
      for (const p of g.members) {
        p.stand.set(p.own);
        this.walkers.getUp(p);
      }
    g.seats = undefined;
    if (g.habit === 'pass') {
      g.way = -g.way;
      this.pass(g, undefined);
      return;
    }
    if (g.habit === 'desk' && g.spot !== undefined && this.line.hasRoom(g.members.length) && dice.chance(0.75)) {
      g.spot = undefined;
      for (const p of g.members) this.line.join(p);
      for (const p of g.members) this.line.walkTo(p);
      g.state = 'line';
      return;
    }
    if (SITS.includes(g.habit)) {
      const seats = dice.chance(0.6) ? this.freeSeats(g, dice) : undefined;
      g.spot = undefined;
      if (seats !== undefined) {
        g.seats = seats;
        g.state = 'going';
        // Counts the tries to get to the very seat; nobody talks on the way.
        g.word = 0;
        g.members.forEach((p, i) => {
          const s = seats[i];
          if (s === undefined) return;
          p.stand.set(s.feet ?? p.own);
          this.walkers.send(p, s.x, s.z, s.yaw);
        });
        return;
      }
    }
    this.goTo(g, dice);
  }

  /** Off to a place that nobody has taken. */
  private goTo(g: Group, dice: Dice): void {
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

  /** Served at the desk: on to something else. */
  private leaveLine(g: Group): void {
    g.state = 'there';
    g.until = 0;
    for (const p of g.members) {
      p.talking = false;
      p.who = -1;
      p.see = p.arms = undefined;
    }
    this.goTo(g, this.dice);
  }

  /** Picks a place nobody has taken. */
  private choose(g: Group, dice: Dice): void {
    const floor = g.members[0]?.floor, likes = LIKES[g.habit] ?? (g.habit === 'desk' ? LIKES.look : LIKES.plaza) ?? {}, was = g.spot;
    const list = this.plan.spots.filter((s) => s.floor === floor && s !== was && s.room >= g.members.length && (likes[s.use] ?? 0) > 0
      && (s.use !== 'portrait' || g.members.length === 2)
      && (UP_AND_DOWN.includes(g.habit) ? (s.high === true) !== (was?.high === true) : s.high !== true || g.habit === 'sit')
      // Tickets bought, they go and look at something; and come back for more of them.
      && (g.habit !== 'ticket' || (s.use === 'ticket') !== (was?.use === 'ticket'))
      && !this.groups.some((other) => other !== g && other.spot === s));
    let sum = list.reduce((a, s) => a + (likes[s.use] ?? 0), 0) * dice.next();
    g.spot = list.find((s) => (sum -= likes[s.use] ?? 0) < 0) ?? list[list.length - 1] ?? was;
  }

  /** Seats for a group where nobody's legs or back are in the way; more often than not close to others who sit. */
  private freeSeats(g: Group, dice: Dice): readonly Seat[] | undefined {
    const taken = this.groups.flatMap((other) => (other === g ? [] : [...(other.seats ?? [])])), floor = g.members[0]?.floor;
    const list = (floor === this.plan.seatFloor ? this.plan.seats : this.plan.benches).filter((s) => s.length === g.members.length && !s.some((u) => taken.some((t) => Math.abs(t.restZ - u.restZ) < 1 && Math.abs(t.restX - u.restX) < 0.66)));
    const weight = (s: readonly Seat[]): number => (s.some((u) => taken.some((t) => Math.hypot(t.restX - u.restX, t.restZ - u.restZ) < 1.7)) ? 3.5 : 1);
    let sum = list.reduce((all, s) => all + weight(s), 0) * dice.next();
    const seats = list.find((s) => (sum -= weight(s)) < 0) ?? list[0];
    return seats?.map((s, i) => ((g.members[i]?.leg ?? 1) < SHORT ? s.short : undefined) ?? s);
  }

  /** What there is to look at for whoever has no place of their own to tell. */
  private sights(p: Person): Plan['sights'] {
    return p.floor === this.plan.seatFloor ? this.plan.sights : AROUND;
  }

  /** Before a lane: two may cross at a time, and nobody sets out across it close before the visitor. */
  private mustWait(p: Person, visitor: Visitor | undefined): boolean {
    const s = Math.sin(p.way), c = Math.cos(p.way), ahead = 0.35 + p.pace * p.pace * 0.24 + p.pace * 0.1, inside = this.places.laneAt(p.x, p.z);
    let next = inside;
    for (const d of [ahead, ahead + 0.35]) if (next < 0 && p.left > d) next = this.places.laneAt(p.x + s * d, p.z + c * d);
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
    if (visitor !== undefined && lane !== undefined && visitor.floor === lane.floor && visitor.x > lane.x0 - 0.6 && visitor.x < lane.x1 + 0.6) {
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

/** The hall's vaults, as seen from the line at the desk and from the benches. */
const AROUND = [[-17, 21, -17.6], [0.6, 11, -27], [-26, 11, -17.6], [2, 10, -9]] as const;
