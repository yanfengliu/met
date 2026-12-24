/**
 * The city's street trees beyond those with leaves of their own (./street-plan.ts): both curbs of the side streets, and the malls of Park Avenue. Filler, but
 * for what the photographs from the air show of them: their crowns nearly meet over the road, and are dark green, for the houses shade them.
 */
import { CROSS_STREETS_X } from '../model/site/ground.js';
import { dim } from './city-kit.js';
import type { Kit } from './city-kit.js';
import type { FarTree } from './crowns-far.js';
import { AVENUES, STREETS, cityY } from './land.js';

/** Trees are set out this far from the museum: beyond, a street is a line or two of pixels. */
const REACH = 900;
/** The five streets by the museum have trees with leaves, and solid cars, up to here. */
export const LEAFY_TO = 180;

export function streetTrees(kit: Kit): void {
  const { random } = kit;
  const plant = (x: number, z: number, low: number, high: number): void => {
    const height = kit.between(low, high);
    kit.bush(x, cityY(x, z), z, height, height * kit.between(0.34, 0.42), kit.between(-0.2, 0.35));
  };
  // Clear of the avenues' corners, where cars turn.
  const clear = (z: number): boolean => AVENUES.every((a) => Math.abs(z - a.at) > a.gap / 2 + 6);
  for (const { at, road, gap } of STREETS) {
    if (Math.abs(at) > REACH) continue;
    // The wide crosstown streets have fewer, for their bus stops and shops.
    const [reach, bare] = gap > 30 ? [560, 0.45] : [REACH, 0.2];
    const from = CROSS_STREETS_X.some((x) => Math.abs(x - at) < 1.5) ? LEAFY_TO : 58;
    for (const side of [-1, 1]) {
      for (let z = from + kit.between(0, 6); Math.hypot(at, z) < reach; z += kit.between(7.5, 11.5)) {
        if (random() > bare && clear(z)) plant(at + side * (road / 2 + 1), z, 8, 13);
      }
    }
  }
  // Madison Avenue has one here and there.
  const { at: madison, road: broad } = AVENUES[0] ?? { at: 190, road: 16.5 };
  for (let x = -420; x < 420; x += kit.between(13, 34)) {
    if (STREETS.some((s) => Math.abs(s.at - x) < s.gap / 2 + 5)) continue;
    plant(x, madison + (random() < 0.5 ? -1 : 1) * (broad / 2 + 0.9), 6, 11);
  }
  const park = AVENUES[1]?.at ?? 345.5;
  for (let x = -REACH; x < REACH; x += kit.between(7, 10)) {
    if (STREETS.some((s) => Math.abs(s.at - x) < s.gap / 2)) continue;
    for (const side of [-1, 1]) if (random() > 0.15) plant(x + kit.between(-1.5, 1.5), park + side * 1.9, 5, 8);
  }
}

/** What is left of a crown's light where the sky alone reaches it. A choice: the crowns' own shader already darkens the side away from the sun. */
const SHADED = 0.55;
/** The same trees, each as dark as the houses' shade makes it. */
export const inShade = (trees: readonly FarTree[], sunOn: (tree: FarTree) => number): FarTree[] => trees.map((tree) => ({ ...tree, tone: dim(tree.tone, SHADED + (1 - SHADED) * sunOn(tree)) }));
