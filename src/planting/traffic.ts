/**
 * The avenue's traffic as a model of its own, apart from its drawing: one way south (toward −X) in four lanes, each car following the one ahead and stopping at
 * red. It moves in fixed steps from one starting state, so a run repeats step for step; the start is the still picture's, when the lights at 82nd to 84th
 * Street hold the cars and the block before the steps lies empty. Cars that leave at the south end come in again at the north, out of sight in the haze.
 * The following rule is the intelligent-driver model (Treiber, Hennecke and Helbing 2000) with town values; the lights turn green one after the other down
 * the avenue at the speed the traffic drives, as the city sets them. Every number is a choice.
 */
import { seeded } from '../model/site/random.js';
import { CORNERS, YELLOW, paintOf } from './street-plan.js';
import type { Car } from './street-plan.js';

export const STEP = 1 / 20;
const NORTH = 600;
const LOOP = 1200;
/** The lanes' middles by Z: buses and stopping cabs keep to the museum's curb; the lane along the far curb is parked. */
export const LANES: readonly number[] = [30.38, 33.12, 35.92, 38.62];

const SPEED = 11.2;
const PICKUP = 1.2;
const BRAKE = 2;
const GAP = 2;
const HEADWAY = 1.4;

const CYCLE = 90;
const GO = 50;
const CLEARING = 3;
/** When the avenue's light at a corner turns green, seconds after the start. */
const greenAt = (corner: number): number => 6 + (161.35 - corner) / SPEED;

/** What the avenue's light says at a corner: 0 stop, 1 clear the crossing, 2 go. */
export function light(corner: number, seconds: number): 0 | 1 | 2 {
  const into = (((seconds - greenAt(corner)) % CYCLE) + CYCLE) % CYCLE;
  return into < GO ? 2 : into < GO + CLEARING ? 1 : 0;
}

/** A car's nose waits this far north of a corner's middle, before the crosswalk. */
const STOP_LINE = 10.6;
/** How far ahead of a car a place lies that is `metres` from it down the avenue: behind it if less than none, and round the loop's end if that is nearer. */
const ahead = (metres: number): number => ((((metres + LOOP / 2) % LOOP) + LOOP) % LOOP) - LOOP / 2;

interface Mover extends Car {
  readonly lane: number;
  readonly length: number;
  /** Where it pulls up for passengers, by X, or none. */
  readonly stop: number | null;
  /** How far it has come from the north end, metres: one loop more each time it comes in again. */
  s: number;
  v: number;
  /** How long it still stands at its stop. */
  dwell: number;
}

const CAR = { saloon: [0, 4.9], estate: [1, 5.2], cab: [2, 4.9], tallCab: [3, 5.2], van: [4, 6.3], bus: [5, 12.2] } as const;

function start(): Mover[] {
  const random = seeded(1966);
  const out: Mover[] = [];
  const add = (lane: number, nose: number, v: number, type: readonly [number, number], stop: number | null = null): number => {
    const [kind, length] = type;
    const colour = random();
    const paint = kind === 2 || kind === 3 ? YELLOW : kind === 5 ? ([1, 1, 1] as const) : kind === 4 ? ([0.56, 0.55, 0.53] as const) : paintOf(colour);
    out.push({ lane, length, stop, kind, paint, s: NORTH - nose - length / 2, v, dwell: 0 });
    return nose + length;
  };
  const any = (): readonly [number, number] => {
    const r = random();
    return r < 0.3 ? CAR.saloon : r < 0.62 ? CAR.estate : r < 0.8 ? CAR.cab : r < 0.94 ? CAR.tallCab : CAR.van;
  };
  for (let lane = 1; lane < LANES.length; lane += 1) {
    // Waiting at 81st, 83rd and 84th Street, nose to tail.
    for (const [corner, cars] of [[-81, 2], [80, 3], [162, 4]] as const) {
      let nose = corner + STOP_LINE + 0.5 * random();
      for (let k = 0; k < cars - (random() < 0.4 ? 1 : 0); k += 1) nose = add(lane, nose, 0, any()) + GAP + 0.7 * random();
    }
    // Under way beyond them.
    for (let x = -575 + 20 * random(); x < -190; x += 30 + 22 * random()) add(lane, x, SPEED * 0.9, any());
    for (let x = 262 + 14 * random(); x < 580; x += 27 + 20 * random()) add(lane, x, SPEED * 0.8, any());
  }
  add(0, 100.5, 0, CAR.bus, 100.5);
  add(0, 330, SPEED * 0.8, CAR.bus, -20.5);
  add(0, -330, SPEED * 0.8, CAR.bus, 100.5);
  add(0, 172.8, 0, CAR.cab, 45);
  add(0, 240, SPEED * 0.6, CAR.tallCab, -36);
  add(0, 420, SPEED * 0.8, CAR.cab, 36);
  add(0, -200, SPEED * 0.8, CAR.tallCab, 45);
  return out;
}

/** Where a car is: its middle by X, its lane's by Z, between the last two steps. */
export interface Place {
  x: number;
  z: number;
}

export class Traffic {
  private readonly movers: Mover[] = start();
  private readonly first = this.movers.map(({ s, v }) => ({ s, v }));
  private readonly ahead: readonly number[];
  private readonly was: number[];
  private steps = 0;

  constructor() {
    // Nobody changes lane, so who follows whom never changes: the next one down the loop.
    this.ahead = this.movers.map((m, k) => {
      let best = k;
      let least = Infinity;
      this.movers.forEach((o, j) => {
        const gap = (o.s - m.s + LOOP) % LOOP;
        if (o.lane === m.lane && j !== k && gap < least) [best, least] = [j, gap];
      });
      return best;
    });
    this.was = this.movers.map((m) => m.s);
  }

  get cars(): readonly Car[] {
    return this.movers;
  }

  /** Seconds of the run so far. */
  get time(): number {
    return this.steps * STEP;
  }

  /** Back to the start. */
  restart(): void {
    this.steps = 0;
    this.movers.forEach((m, k) => {
      Object.assign(m, this.first[k], { dwell: 0 });
      this.was[k] = m.s;
    });
  }

  /** One step on. */
  tick(): void {
    const now = this.time;
    const before = this.movers.map((m) => ({ s: m.s, v: m.v }));
    this.movers.forEach((m, k) => {
      this.was[k] = m.s;
      const own = before[k] ?? m;
      const lead = this.movers[this.ahead[k] ?? k] ?? m;
      const front = before[this.ahead[k] ?? k] ?? own;
      let push = 1 - (own.v / SPEED) ** 4;
      const heed = (gap: number, closing: number, least: number): void => {
        const want = least + Math.max(0, own.v * HEADWAY * (least === GAP ? 1 : 0.35) + (own.v * closing) / (2 * Math.sqrt(PICKUP * BRAKE)));
        push = Math.min(push, 1 - (own.v / SPEED) ** 4 - (want / Math.max(0.05, gap)) ** 2);
      };
      if (lead !== m) heed(((front.s - own.s + LOOP) % LOOP) - (lead.length + m.length) / 2, own.v - front.v, GAP);
      const nose = NORTH - own.s - m.length / 2;
      for (const corner of CORNERS) {
        const to = ahead(nose - corner - STOP_LINE);
        if (to < -0.2 || to > 60 || light(corner, now) === 2) continue;
        // Too near to stop: drive on through the yellow.
        if (own.v ** 2 / (2 * 3.4) > Math.max(to, 0.3)) continue;
        heed(to + 0.6, own.v, 0.6);
      }
      if (m.stop !== null) {
        const to = ahead(nose - m.stop);
        if (to > -0.5 && to < 50) {
          if (own.v < 0.05 && to < 1.2) m.dwell += STEP;
          if (m.dwell < 16) heed(to + 0.6, own.v, 0.6);
        } else if (to < -20) m.dwell = 0;
      }
      m.v = Math.max(0, own.v + STEP * Math.max(-5, PICKUP * push));
      if (m.v < 0.02 && push < 0) m.v = 0;
      m.s = own.s + (STEP * (own.v + m.v)) / 2;
    });
    this.steps += 1;
  }

  /** Car k's place, `part` of the way from the last step to this one. */
  place(k: number, part: number, out: Place): Place {
    const m = this.movers[k];
    const was = this.was[k] ?? 0;
    const s = m === undefined ? 0 : was + (m.s - was) * part;
    out.x = NORTH - (((s % LOOP) + LOOP) % LOOP);
    out.z = LANES[m?.lane ?? 0] ?? 0;
    return out;
  }
}
