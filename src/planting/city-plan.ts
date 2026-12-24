/**
 * The city round the park as boxes, metres in the world frame. Which of them are true:
 *   Measured (docs/research/surroundings.md): the fronts on Fifth Avenue from East 78th to 87th Street, their widths, depths, roofs and floors [V2]
 *     (./city-front.ts); the cross streets between them [V3]; the landmarks' places and heights [V12] (./city-far.ts).
 *   Read from the skylight architects' photograph from the air [A2]: the row past 78th Street (./city-past.ts), and the towers and tall houses it shows as
 *     far as the river (./city-towers.ts, set out by ./city-seen.ts).
 *   Generic filler, right in kind and scale only: every other house (./city-blocks.ts). Blocks are cut into lots as the Upper East Side's are: apartment
 *     houses on the avenues, town houses on the side streets with yards between their backs; Midtown and the Upper West Side likewise, coarser with distance.
 */
import { seeded } from '../model/site/random.js';
import { FIFTH, FIRST, LEXINGTON, MADISON, PARK_AVENUE, PARK_WEST_ROW, SECOND, THIRD, WEST_SIDE, YORK, coarse, fill } from './city-blocks.js';
import type { Avenue, Block } from './city-blocks.js';
import { frontRow, inRow, rowDepth } from './city-front.js';
import { bridge, kept, landmarks, level, midtown, overTheRiver } from './city-far.js';
import { Kit } from './city-kit.js';
import type { House, Rect, Tank } from './city-kit.js';
import { clearance, covered, framed, read, seen } from './city-seen.js';
import { streetTrees } from './city-trees.js';
import type { FarTree } from './crowns-far.js';
import { AVENUES, PARK_WEST, RIVER, STREETS } from './land.js';
import { EAST_LINE_Z } from '../model/site/ground.js';

export { CANOPY_OVER, FRONTS, doorOf } from './city-front.js';
export { STYLE } from './city-kit.js';
export type { House, Tank } from './city-kit.js';

export interface City {
  readonly houses: readonly House[];
  readonly tanks: readonly Tank[];
  /** The trees of the streets and yards, and what grows on terraces. */
  readonly green: readonly FarTree[];
}

/** The avenues from Fifth to the river, as the fronts on them are built. */
const EAST_SIDE: readonly Avenue[] = [FIFTH, MADISON, PARK_AVENUE, LEXINGTON, THIRD, SECOND, FIRST, YORK, YORK];
/** The share of each column of blocks' side streets with apartment houses. */
const SIDE_STREETS: readonly number[] = [0.1, 0.16, 0.14, 0.16, 0.2, 0.2, 0.2, 0.24];
/** Up to this far from the museum's block a house is built in full, and up to that in outline, metres. */
const NEAR = 330;
const MIDDLE = 760;

/** Only low houses go up round the foot of one that was read from the photograph, and none before what the photograph shows. */
const most = (rect: Rect): number => (read(rect) ? 0 : clearance(rect));

export function cityPlan(): City {
  // The row and each block grow from seeds of their own, so that a change to one leaves the others as they were.
  const [kit, row] = [new Kit(seeded(1325784936)), new Kit(seeded(1811))];
  frontRow(row);
  kit.take(row);
  const strips = [{ at: EAST_LINE_Z + 1.9 - 0.001, gap: 0 }, ...AVENUES, { at: RIVER.shore - 14, gap: 24 }];
  const west = [PARK_WEST, { at: -1082, gap: 30 }, { at: -1332, gap: 30 }, { at: -1580, gap: 30 }, { at: -1830, gap: 30 }, { at: -2050, gap: 24 }];
  for (let s = 0; s + 1 < STREETS.length; s += 1) {
    const [a, b] = [STREETS[s], STREETS[s + 1]];
    if (a === undefined || b === undefined) continue;
    const [x0, x1] = [a.at + a.gap / 2, b.at - b.gap / 2];
    const mid = (x0 + x1) / 2;
    for (let k = 0; k + 1 < strips.length; k += 1) {
      const [p, q] = [strips[k], strips[k + 1]];
      if (p === undefined || q === undefined) continue;
      const away = Math.hypot(Math.max(0, Math.abs(mid) - 260), Math.max(0, p.at - 60));
      const measured = k === 0 && inRow(mid);
      const block: Block = {
        rect: [x0, x1, p.at + p.gap / 2, q.at - q.gap / 2], park: measured ? null : EAST_SIDE[k] ?? YORK, river: EAST_SIDE[k + 1] ?? YORK, side: measured ? 0 : SIDE_STREETS[k] ?? 0.2,
        walkUps: k > 2, detail: away < NEAR ? 2 : away < MIDDLE ? 1 : 0, level, taken: (rect) => kept(rect) || covered(rect), most, towers: !framed(mid, (p.at + q.at) / 2), ...(measured ? { behind: rowDepth } : {}),
      };
      const own = new Kit(seeded(7919 * (s + 1) + 104729 * (k + 1)));
      if (away < 1150) fill(own, block);
      else coarse(own, block);
      kit.take(own);
    }
    for (let k = 0; k + 1 < west.length; k += 1) {
      const [p, q] = [west[k], west[k + 1]];
      if (p === undefined || q === undefined) continue;
      const own = new Kit(seeded(6007 * (s + 1) + 15485863 * (k + 1)));
      coarse(own, { rect: [x0, x1, q.at + q.gap / 2, p.at - p.gap / 2], park: WEST_SIDE, river: k === 0 ? PARK_WEST_ROW : WEST_SIDE, side: 0.2, walkUps: false, detail: 0, level, taken: kept, most: () => Infinity, towers: true });
      kit.take(own);
    }
  }
  midtown(kit, [...west.map((w) => w.at).reverse(), -555, -275, 36, 190, 345, 501, 656, 872, 1101, 1330, 1650]);
  overTheRiver(kit);
  bridge(kit);
  landmarks(kit);
  seen(kit);
  streetTrees(kit);
  return kit;
}
