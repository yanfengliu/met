/**
 * How feet and hips move through a walking cycle. The cycle of a foot runs from its heel's strike (0) through stance to the next strike (1).
 * Angles follow the usual clinical curves for level walking at a natural speed (D. A. Winter, The Biomechanics and Motor Control of Human Gait), from memory and rounded; a slower walk takes a share of them.
 * A planted foot turns about a point on the ground that does not move: the heel until the sole is down, then the ball of the foot. So it cannot slide.
 */
import { curl, spline } from '../body/spline.js';

/** Where a foot stands: its ankle's place over the ground when the sole is flat, the ground's height and the way the toes point. */
export interface Plant {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export const plant = (): Plant => ({ x: 0, y: 0, z: 0, yaw: 0 });
export const copy = (from: Plant, to: Plant): void => {
  to.x = from.x;
  to.y = from.y;
  to.z = from.z;
  to.yaw = from.yaw;
};

export interface Foot {
  /** The place it stands on or has left, and the place it goes to. */
  readonly from: Plant;
  readonly to: Plant;
  /** Where it is in its cycle, 0 to 1. */
  cycle: number;
  /** How much higher than the place before the one it stands on lies: below 0 after a step down. */
  fall: number;
}

/** What the leg is placed by. Pitch is positive with the toes up. */
export interface Ankle {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Bend of the toes against the foot, radians, up. */
  toes: number;
}

/** Heights and lengths of a shod foot, metres: ankle over the ground, and the heel's and the ball's distance behind and ahead of it. */
export interface Shoe {
  readonly high: number;
  readonly heel: number;
  readonly ball: number;
  /** The upper wraps above the ankle and can catch on a projecting tread. */
  readonly highTop?: boolean;
}

/** Share of the cycle a foot stays down: more when walking slowly. */
export const dutyAt = (speed: number): number => 0.62 + 0.06 * Math.max(0, 1 - speed / 1.2);
/** Where in the cycle the body passes over the foot, on the level and on the way down a flight, where the feet land closer under the body. */
export const OVER = 0.212;
export const OVER_DOWN = 0.15;

/** Step length for a speed, metres, for a person `height` tall. Fits 0.74 m at 1.4 m/s and 0.5 m at 0.6 m/s for 1.75 m. */
export const stepLength = (speed: number, height: number): number => 0.63 * Math.max(0.05, speed) ** 0.46 * (height / 1.75) ** 0.7;

/** Longest step on a flight, in lengths of the leg, and the depth of a tread that takes more than one step. */
const STRIDE = 0.62;
export const DEEP = 0.7;
/**
 * The step that treads `depth` deep ask of someone whose way goes `steep` metres up or down the flight for each metre: one tread each, or two steps a tread where that is too far for the legs.
 * A small child takes those, and whoever crosses a flight at a slant. `twice`: they take two now, and do not go to and fro between the two ways.
 */
export function treadStep(depth: number, steep: number, leg: number, twice = false): { readonly long: number; readonly twice: boolean } {
  const across = depth < DEEP ? depth / Math.max(0.01, steep) : Infinity, two = across > STRIDE * leg * (twice ? 0.95 : 1.05);
  return { long: two ? across / 2 : across, twice: two };
}

/** Metres ahead of the other foot, or behind it, up to which a foot keeps to its own side of that one, and past which it may cross its line. */
const BESIDE = 0.15, PAST = 0.3;
/** How far a foot has to move to its own side to pass the other one, metres. It is `out` from that one's line to that side and `ahead` of it; `wide` is the room between the two. */
export function aside(out: number, ahead: number, wide: number): number {
  const near = Math.min(1, Math.max(0, (PAST - Math.abs(ahead)) / (PAST - BESIDE)));
  return Math.max(0, wide - out) * near * near * (3 - 2 * near);
}

/** During a sidestep or a backward step the toes still face broadly
 * forward. Keep an ordinary turn, then taper toward the hips as the
 * direction of travel passes behind. Both ways around meet at the back.
 */
export function heading(yaw: number, travel: number): number {
  let off = travel - yaw;
  off -= Math.round(off / (2 * Math.PI)) * 2 * Math.PI;
  const cross = Math.max(0, (Math.abs(off) - 0.55) / (Math.PI - 0.55));
  return travel - off * cross * cross * (3 - 2 * cross);
}

const RAD = Math.PI / 180;
/** How far a heel can rise over the ball of the foot, radians. */
export const TIPTOE = -1.2;
/** How far a walk lowers the hips of someone 1.76 m tall under a straight leg, metres: `amount` is the size of the steps against a natural one, `now` goes from 0, as the body passes over a foot, to 1, when a foot comes down. */
export const dipOf = (amount: number, now: number): number => 0.022 + 0.034 * amount ** 3.4 * now;
/** Foot against the ground through stance, by share of the stance: heel strike, sole down, heel up, toe off. */
const STANCE = curl([0, 0.06, 0.14, 0.2, 0.6, 0.72, 0.84, 0.93, 1], [20, 12, 2, 0, 0, -7, -23, -42, -58].map((d) => d * RAD));
/** And through the swing. */
const SWING = curl([0, 0.12, 0.28, 0.45, 0.62, 0.78, 0.9, 1], [-58, -60, -44, -24, -5, 10, 19, 20].map((d) => d * RAD));
/** Height of the ankle over the line between where the foot leaves and lands, as a share of the leg's length. */
const LIFT = curl([0, 0.14, 0.32, 0.5, 0.7, 0.86, 1], [0, 0.03, 0.042, 0.026, 0.012, 0.008, 0]);
/** How far along the swing has come. */
const REACH = curl([0, 0.15, 0.35, 0.55, 0.75, 0.9, 1], [0, 0.075, 0.33, 0.62, 0.87, 0.975, 1]);

// On a full two-riser descent the heel can descend partway as soon as it
// clears the first edge. Slow over the middle tread until it clears the next.
const TWO_DOWN = curl([0, 0.15, 0.4, 0.6, 0.75, 0.9, 1], [0, 0.04, 0.32, 0.395, 0.48, 0.79, 1]);

/** The ankle of a standing foot whose sole is tipped by `pitch`. */
function tipped(at: Plant, pitch: number, shoe: Shoe, out: Ankle): void {
  // Tipped back it turns on the heel, tipped forward on the ball.
  const arm = pitch > 0 ? -shoe.heel : shoe.ball, c = Math.cos(pitch), s = Math.sin(pitch);
  // From the point on the ground to the ankle: `arm` behind it and `high` over it before it tips.
  const ahead = arm - arm * c - shoe.high * s, up = -arm * s + shoe.high * c;
  out.x = at.x + Math.sin(at.yaw) * ahead;
  out.z = at.z + Math.cos(at.yaw) * ahead;
  out.y = at.y + up;
  out.yaw = at.yaw;
  out.pitch = pitch;
}

const last: Ankle = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 };

/** How a foot comes down, against the heel's strike of a level walk: nearly flat on a step up, with the ball first on a step down. */
const strike = (climb: number): number => (climb > 0.02 ? 0.2 : climb < -0.02 ? -1.5 : 1);
const lands = (pitch: number, climb: number): number => (pitch > 0 ? pitch * strike(climb) : pitch);

/** How far a foot that is hard to reach draws the hips of someone 1.76 m tall down, metres: all of the first part, then less and less, up to both together. A foot ahead that comes down on a lower tread may draw them down by this much more, and one that no heel can help is never left farther out of reach than the last length; one left behind on a lower tread draws them down by a third, for whoever climbs pushes off from the ball of that foot. The rest a heel makes up for by rising. */
const SINK = 0.03, MORE = 0.03, LOWER = 0.15, SHORT = 0.012;
/** Metres the hips sink for a foot that a straight leg would miss by `want`. It stands `below` the body's own height and `ahead` of the hip; `walk` says how much of a walk this is and `size` how tall the body is against 1.76 m. */
export function sinks(want: number, below: number, ahead: number, walk: number, size: number): number {
  const left = walk * Math.min(1, below / 0.06) * Math.min(1, Math.max(0, -ahead / 0.2)), first = (SINK * (1 - 0.67 * left) + Math.min(LOWER, below) * (1 - left)) * size, more = MORE * size * (1 - 0.67 * left);
  const down = want < first ? want : first + more * (1 - Math.exp((first - want) / more));
  return down + Math.min(0.1, Math.max(0, want - SHORT * size - down)) * Math.min(1, Math.max(0, ahead / 0.1));
}

/** How little the hips mind a foot that is in the air: 0 while it is down, 1 halfway through its swing. */
export function aloft(cycle: number, duty: number): number {
  const t = (cycle - Math.floor(cycle) - duty) / (1 - duty);
  return t <= 0 ? 0 : Math.sin(Math.PI * t) ** 2;
}

/** Places an ankle. `amount` is the size of the step against a natural one (0 to 1), `leg` the leg's length in metres. */
export function ankleOf(foot: Foot, duty: number, amount: number, leg: number, shoe: Shoe, out: Ankle): Ankle {
  if (foot.cycle < duty) {
    const pitch = lands(spline(STANCE, foot.cycle / duty), foot.fall) * amount;
    tipped(foot.from, pitch, shoe, out);
    // The toes stay on the ground while the heel lifts.
    out.toes = pitch < 0 ? -pitch * 0.92 : 0;
    return out;
  }
  const t = Math.min(1, (foot.cycle - duty) / (1 - duty)), { from, to } = foot;
  const s = spline(REACH, t), climb = to.y - from.y;
  tipped(from, spline(STANCE, 1) * amount, shoe, last);
  tipped(to, lands(spline(STANCE, 0), climb) * amount, shoe, out);
  // Lift the trailing toe past the lip of the next step before swinging the
  // foot forward. On the way down carry the heel over the lip before lowering it.
  const up = climb > 0.02, down = climb < -0.02;
  const rise = up ? Math.min(1, t * 1.9) : climb < -0.24 ? spline(TWO_DOWN, s) : down ? Math.max(0, s * 2.1 - 1.1) : s;
  const reach = up ? spline(REACH, t * (1 - 0.85 * (1 - t))) : down ? spline(REACH, t * (1 + 0.35 * (1 - t))) : s;
  const clear = up || down ? 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.08)) : 0;
  const flat0 = last.y - from.y, flat1 = out.y - to.y;
  out.x = last.x + (out.x - last.x) * reach;
  out.z = last.z + (out.z - last.z) * reach;
  if (up && t < 0.45) {
    // Draw back by about half a foot's arch, easing out as the knee lifts.
    const back = shoe.ball * 0.5 * Math.sin(Math.PI * t / 0.45) ** 2;
    out.x -= back * Math.sin(from.yaw);
    out.z -= back * Math.cos(from.yaw);
  }
  out.y = from.y + climb * rise * rise * (3 - 2 * rise) + flat0 + (flat1 - flat0) * s + spline(LIFT, t) * leg * (0.35 + 0.65 * amount) + clear;
  let turn = to.yaw - from.yaw;
  turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
  out.yaw = from.yaw + turn * s;
  out.pitch = lands(spline(SWING, t), climb) * amount;
  // Let the toes straighten as the foot levels. Straightening earlier
  // drives the tip through the floor. On a step down they bend again
  // for the landing, to the same angle as the first instant of stance.
  out.toes = Math.max(0, -out.pitch * 0.92);
  if (up) {
    // The knee flexes as it lifts the shin over a riser. Point the shoe
    // down with the shin and let the toes unbend once clear of the lip.
    const swing = Math.sin(Math.PI * t) ** 2;
    out.pitch -= Math.min(0.72, 1.75 * climb / leg) * swing;
    out.toes = Math.max(0, -out.pitch * 0.92) * (1 - 0.48 * swing * swing);
  }
  return out;
}
