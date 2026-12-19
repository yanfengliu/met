/**
 * 35739's saddle bolsters as the photographs show them (DT271714, DP272451): in place of the war saddle's cream panel, a fat roll of nearly
 * black velvet down each side of the seat behind the rider's lower thigh, and one before it under the tasset, each rounded at its foot and
 * fringed along its top.
 */
import { smooth, span } from './curve.js';
import type { HorseLofts } from './horse.js';
import { plate } from './loft.js';
import type { Sculpt } from './sculpt.js';

/** Each roll's place along the horse (metres, the trunk's t) and its depth: behind the lower thigh, and before the thigh under the tasset. */
const ROLLS: readonly (readonly [number, number, number])[] = [
  [-0.135, 0.0, 0.085],
  [0.285, 0.39, 0.06],
];

/** The rolls each side from `top` to `bottom` radians round from the horse's back. */
export function bolsters(sc: Sculpt, h: HorseLofts, top: number, bottom: number): void {
  const far = sc.level === 'far';
  for (const [from, to, depth] of ROLLS) {
    const across = (x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));
    const down = (a: number): number => Math.min(1, Math.max(0, (Math.abs(a) - top) / (bottom - top)));
    // Round across, full down its length and rounded at its foot: a roll, not a cushion.
    const length = (d: number): number => (d < 0.12 ? Math.sin((Math.PI / 2) * (d / 0.12)) : d > 0.75 ? Math.cos((Math.PI / 2) * ((d - 0.75) / 0.25)) : 1);
    const puff = (x: number, a: number): number => Math.sin(Math.PI * across(x)) ** 0.55 * length(down(a)) ** 0.5;
    // The velvet's folds: shallow creases aslant, every 7 cm down the roll; and its wear, streaks of pile rubbed thin across the roll.
    const fold = (x: number, a: number): number => 0.5 + 0.5 * Math.cos(((Math.abs(a) - top) * 0.42 + 0.3 * (x - from)) * ((2 * Math.PI) / 0.07));
    const wear = (x: number, a: number): number => {
      const d = (Math.abs(a) - top) * 0.42;
      return Math.max(0, Math.sin(d * 97 + 1.3 * Math.sin(x * 61)) * Math.sin(d * 41 + 2.1)) ** 2;
    };
    for (const side of [-1, 1]) {
      plate(sc, {
        loft: h.trunk,
        ts: span(from, to, far ? 4 : 17),
        as: span(top, bottom, far ? 4 : 31).map((a) => side * a),
        off: (x, a) => 0.006 + depth * puff(x, a) * (1 - 0.06 * fold(x, a)),
        shade: (x, a) => (0.55 + 0.45 * puff(x, a)) * (1 - 0.28 * fold(x, a)) * (1 + 1.1 * wear(x, a)),
        refine: false,
        edge: 0.01,
        roll: 0.006,
        farRows: 3,
        farColumns: 3,
      });
      if (far) continue;
      // The fringe: strands 4 mm apart hanging 9 cm from under the seat's edge over the roll's top.
      const strands = Math.round((to - from) / 0.004);
      plate(sc, {
        loft: h.trunk,
        ts: span(from + 0.005, to - 0.005, strands + 1),
        as: [top - 0.06, top + 0.03, top + 0.15].map((a) => side * a),
        off: (_x, a) => 0.04 + 0.04 * smooth((Math.abs(a) - top + 0.06) / 0.21),
        shade: (x, a) => (Math.round((x - from) / 0.004) % 2 === 0 ? 1.25 : 0.5) * (Math.abs(a) > top + 0.1 ? 0.85 : 1),
        refine: false,
        smooth: false,
      });
    }
  }
}
