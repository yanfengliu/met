/**
 * The armours cut down for the Arms and Armor Court's cases (./armor-parts.ts) name runs of vertices of the kit's far forms. Each run must begin and end
 * where one of the kit's plates does, and draw the plates its name says: a change in the kit's armours moves the runs and turns this red.
 */
import { describe, expect, it } from 'vitest';

import { MOUNTED, mountedArmour } from '../collection/armour/mounted.js';
import { STANDING, standingArmour } from '../collection/armour/standing.js';
import { FREYBERGS, ITALIAN, LOCHNERS } from './armor-parts.js';
import type { Cut } from './armor-parts.js';

const ARM = ['pauldron', 'upper cannon', 'couter', 'lower cannon', 'gauntlet'];
const HELM = ['helmet', 'bevor', 'visor', 'helmet rim'];
/** The cloth and mail between a trunk's plates have no name of their own in the kit: an empty one. */
const TRUNK = ['', 'backplate', 'gorget', 'breastplate', 'fauld', ...HELM];
const both = (names: readonly string[]): string[] => ['left', 'right'].flatMap((side) => names.map((name) => `${side} ${name}`));
const HALF = [...TRUNK.filter((name) => name !== 'backplate'), ...both([...ARM, 'tasset'])];
const BUST = [...TRUNK, ...both(['pauldron'])];
const LEGS = ['foreL', 'foreR', 'hindL', 'hindR'].flatMap((leg) => [`horse ${leg}`, `horse hoof ${leg}`]);
const HORSE = ['horse trunk', 'horse neck', 'horse head', 'horse tail', ...LEGS, 'shaffron', 'crinet', 'peytral', 'crupper', 'saddle', 'reins', 'girth', 'stirrups'];

const built = (id: number): { readonly partOf: ArrayLike<number>; readonly partNames: readonly string[] } => {
  const mounted = MOUNTED.find((one) => one.id === id);
  const standing = STANDING.find((one) => one.id === id);
  if (mounted) return mountedArmour(mounted, {}, 'far');
  if (standing) return standingArmour(standing, {}, 'far');
  throw new Error(`the kit has no armour ${String(id)}`);
};

const CUTS: readonly (readonly [string, Cut, readonly string[]])[] = [
  ['the Italian half armour', ITALIAN.half, HALF],
  ['the Italian bust', ITALIAN.bust, BUST],
  ['the Italian helm', ITALIAN.helm, HELM],
  ['the Italian gauntlets', ITALIAN.gauntlets, both(['lower cannon', 'gauntlet'])],
  ['Freyberg’s half armour', FREYBERGS.half, HALF],
  ['Freyberg’s bust', FREYBERGS.bust, BUST],
  ['Freyberg’s shaffron', FREYBERGS.shaffron, ['shaffron']],
  ['Freyberg’s horse', FREYBERGS.horse, HORSE],
  ['Lochner’s half armour', LOCHNERS.half, HALF],
  ['Lochner’s bust', LOCHNERS.bust, BUST],
  ['Lochner’s helm', LOCHNERS.helm, HELM],
  ['Lochner’s shaffron', LOCHNERS.shaffron, ['shaffron']],
  ['Lochner’s horse', LOCHNERS.horse, HORSE],
];

describe('the armours cut down for the court’s cases', () => {
  it.each(CUTS)('%s draws whole plates, and those it is named for', (_, cut, plates) => {
    const { partOf, partNames } = built(cut.id);
    const drawn = new Set<string>();
    for (const [from, to] of cut.runs) {
      expect(partOf[from - 1], `a plate is cut at vertex ${String(from)}`).not.toBe(partOf[from]);
      expect(partOf[to], `a plate is cut at vertex ${String(to)}`).not.toBe(partOf[to - 1]);
      for (let k = from; k < to; k += 1) drawn.add(partNames[partOf[k] ?? -1] ?? '');
    }
    expect([...drawn].sort()).toEqual([...plates].sort());
  });
});
