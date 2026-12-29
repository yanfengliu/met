/**
 * Where people sit. On the front steps: in a few knots with gaps between them, close to the handrails and toward the ends, as photographs of the steps show (31 in docs/research/exterior-images.md); in the hall, on its four benches.
 * A knot offers many places that overlap, and ./crowd.ts takes those where nobody's legs or back are in the way. Knees and feet differ from one to the next: both feet two treads below, one of them drawn up on the tread between, knees wide, together or to one side. A child's legs reach the next tread and no farther.
 */
import { LANDING_Y, MAIN_FLOOR_Y, STEPS_TOP_Z } from '../model/frame.js';
import { EAST, EDGE_SET, WEST } from '../model/hunt/hall-dims.js';
import { LANDING_HALF_WIDTH } from '../model/site/steps.js';
import { Dice } from './sim/dice.js';
import type { Tread } from './sim/floor.js';
import type { Seat } from './sim/plan.js';

/** Each knot's centre in metres, highest tread (−1 for the landing), half-width and number of rows.
 * On the middle flight the optional last tread bounds the whole party, including anyone sitting one row lower. */
const KNOTS = [
  [-6.3, 0, 1.4, 4], [-5.9, 8, 1.0, 3], [-10.6, 2, 1.2, 3], [-15.3, 0, 1.3, 3], [-13.6, 6, 1.3, 3, 8], [-10.7, 15, 1.2, 4],
  [6.1, -1, 1.2, 4], [5.8, 13, 0.9, 5], [10.3, 1, 1.3, 3], [8.9, 6, 1.2, 3, 7], [15.0, 1, 1.4, 3], [17.1, 13, 1.5, 4],
] as const;
/** Sets of places for people who came together, by how many they are, that each knot offers. */
const SETS = [1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4] as const;

type Legs = 'easy' | 'wide' | 'together' | 'aside' | 'drawn' | 'short';
/** Metres to the left of the hips' middle and radians out for each foot; and, along the treads, which one it stands on below the seat and how far from the tread's inner edge. */
const LEGS: Readonly<Record<Legs, readonly [readonly [number, number, 1 | 2, number], readonly [number, number, 1 | 2, number]]>> = {
  easy: [[0.1, 0.16, 2, 0.13], [-0.1, -0.2, 2, 0.17]], wide: [[0.19, 0.38, 2, 0.11], [-0.18, -0.34, 2, 0.14]], together: [[0.062, 0.05, 2, 0.17], [-0.058, -0.05, 2, 0.13]],
  aside: [[0.24, 0.3, 2, 0.12], [0.12, 0.24, 2, 0.15]], drawn: [[0.1, 0.2, 2, 0.17], [-0.1, -0.12, 1, 0.17]],
  short: [[0.075, 0.14, 1, 0.2], [-0.07, -0.08, 1, 0.16]],
};

/** A place for hips at x on the edge of tread `k`, turned by `yaw`, with the legs as given or as their mirror image. */
function place(list: readonly Tread[], x: number, k: number, yaw: number, legs: Legs, mirrored: boolean, group: readonly { x: number; k: number }[]): Seat | undefined {
  const under = [list[k + 1], list[k + 2]], y = k < 0 ? LANDING_Y : list[k]?.y, edge = under[0]?.from;
  if (y === undefined || edge === undefined || under.some((t) => t === undefined || t.to - t.from > 0.7)) return undefined;
  // Past the mitre the steps turn to the end; the rails stand at ±4.2.
  if (Math.abs(x) > LANDING_HALF_WIDTH + edge - 0.8 || Math.abs(x) < 4.85) return undefined;
  const restZ = STEPS_TOP_Z + edge - 0.13, s = Math.sin(yaw), c = Math.cos(yaw);
  const sat = (way: Legs): Seat => {
    const feet = LEGS[way].map(([left, turn, below, along]) => {
      const z = STEPS_TOP_Z + (under[below - 1]?.from ?? 0) + along, m = mirrored ? -1 : 1;
      // Straight ahead of the hip that the leg hangs from, wherever the body has turned to.
      return { x: x + c * left * m + Math.tan(yaw) * (z - restZ) * 0.8, z, below, turn: turn * m };
    });
    if (mirrored) feet.reverse();
    // Leave half the space between companions for each shoe on a shared tread. A large shoe
    // reaches 27 cm ahead of the ankle, 8 cm behind and 7 cm to either side.
    for (const other of group) {
      const dx = other.x - x, side = Math.sign(dx), room = Math.abs(dx) / 2 - 0.07;
      if (dx === 0) continue;
      const shared = feet.filter((f) => k + f.below > other.k && k + f.below <= other.k + 2 && side * (f.x - x) > 0);
      const reach = Math.max(...shared.map((f) => side * (f.x - x) + 0.27 * Math.abs(yaw + f.turn)));
      if (reach <= room) continue;
      // When both feet lean that way, ease them back together so one cannot land on the other.
      const draw = (reach - room) / (reach - 0.08);
      for (const f of shared) {
        f.x += draw * (x + (f === feet[0] ? 0.08 : -0.08) - f.x);
        f.turn -= draw * (yaw + f.turn);
      }
    }
    // A short adult near the edge can reach about 75 cm from the seat's centre.
    // Shift both ankles together so a turned pair of shoes keeps its spacing.
    for (const f of feet) {
      const across = Math.sqrt(Math.max(0, 0.745 ** 2 - (f.z - restZ) ** 2)), dx = f.x - x;
      if (Math.abs(dx) > across) for (const foot of feet) foot.x += Math.sign(dx) * across - dx;
    }
    const at = { x: feet.reduce((sum, f) => sum + f.x / 2, 0), z: feet.reduce((sum, f) => sum + f.z / 2, 0) };
    return { ...at, restX: x, restZ, y, yaw, feet: feet.flatMap((f) => [c * (f.x - at.x) - s * (f.z - at.z), s * (f.x - at.x) + c * (f.z - at.z), f.turn]) };
  };
  return { ...sat(legs), short: sat('short') };
}

/** Sets of seats on the steps for one to four. */
export function stepSeats(list: readonly Tread[]): Seat[][] {
  const dice = new Dice(1902), out: Seat[][] = [];
  const seat = (x: number, k: number, yaw: number) => ({ x, k, yaw: yaw + dice.range(-0.2, 0.2), legs: dice.pick(['easy', 'easy', 'wide', 'together', 'aside', 'drawn', 'drawn'] as const), mirrored: dice.chance(0.5) });
  for (const [cx, top, wide, rows, last = Infinity] of KNOTS)
    for (const n of SETS) {
      const x = cx + dice.range(-wide, wide), k = top + dice.below(rows), apart = dice.range(0.56, 0.68), side = dice.chance(0.5) ? 1 : -1;
      // Side by side and half turned to each other; one of three or four sits lower and looks back up at the others.
      const set = n === 1 ? [seat(x, k, dice.range(-0.25, 0.25))]
        : n === 2 && dice.chance(0.75) ? [seat(x - apart / 2, k, 0.2), seat(x + apart / 2, k, -0.2)]
          : n === 2 ? [seat(x, k, -0.35 * side), seat(x - side * 0.68, k + 1, 0.3 * side)]
            : n === 3 && dice.chance(0.45) ? [-1, 0, 1].map((i) => seat(x + i * apart, k, -0.2 * i))
              : n === 3 ? [seat(x - apart / 2, k, 0.12), seat(x + apart / 2, k, -0.12), seat(x + side * 0.98, k + 1, -0.5 * side)]
                : [seat(x - apart, k, 0.25), seat(x, k, 0), seat(x + apart, k, -0.2), seat(x - side * (apart + 0.66), k + 1, 0.5 * side)];
      // Draw the whole party before checking its fit, so the next party gets the same dice.
      if (set.some((p) => p.k > last)) continue;
      const whole = set.map(({ x, k, yaw, legs, mirrored }) => place(list, x, k, yaw, legs, mirrored, set)).filter((s) => s !== undefined);
      if (whole.length === set.length) out.push(whole);
    }
  return out;
}

/** The hall's benches along the south bay's walls (src/model/hunt/hall-lobby.ts): the middle of each, how high its boards lie and how far their front edge stands from the line of the wall. */
const BENCHES = [-15.2, -19.4], BOARDS = 0.45, FRONT_EDGE = 0.845;

/** Sets of seats on them for one and for two. */
export function benchSeats(): Seat[][] {
  const dice = new Dice(1903), out: Seat[][] = [];
  for (const { z, out: way } of [EAST, WEST])
    for (const middle of BENCHES)
      for (const xs of [[-0.68], [0.05], [0.7], [-0.72, -0.12], [0.1, 0.74], [-0.3, 0.36]]) {
        const edge = z + way * (EDGE_SET - FRONT_EDGE), face = way > 0 ? Math.PI : 0;
        out.push(xs.map((x, i) => {
          const yaw = face + (xs.length === 1 ? dice.range(-0.2, 0.2) : (i === 0 ? way : -way) * -0.16), open = dice.range(0.07, 0.15), ahead = dice.range(-0.05, 0.05);
          return { x: middle + x, z: edge - way * 0.3, restX: middle + x, restZ: edge + way * 0.17, y: MAIN_FLOOR_Y + BOARDS, yaw, feet: [open, ahead, dice.range(0.02, 0.3), -open, -ahead, -dice.range(0.02, 0.3)] };
        }));
      }
  return out;
}
