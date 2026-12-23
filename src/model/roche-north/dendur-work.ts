/**
 * The long work that gallery 131 needs done before the page shows it: the relief's drawing, the stones of the temple, its gate, the old paving beside it and the bank
 * behind it, and the grain of worn stone. Each depends on nothing but this code, so a helper can do it while the page starts (src/viewer/help.ts, first-model.ts), and
 * its bytes are the page's own (../prepared.ts). No three.js here nor in anything this imports.
 */
import { cliffStones } from './dendur-cliff.js';
import { gateStones } from './dendur-gate.js';
import { stoneTexels } from './dendur-grain.js';
import { plinthStones } from './dendur-platform.js';
import { reliefTexels } from './dendur-scenes.js';
import { packedStones, type Stones } from './dendur-stones.js';
import { templeStones } from './temple.js';

const PICTURES = { 'dendur-relief': reliefTexels, 'dendur-grain': stoneTexels } as const satisfies Record<string, () => Uint8Array>;
const STONES = { 'dendur-temple': templeStones, 'dendur-gate': gateStones, 'dendur-plinths': plinthStones, 'dendur-bank': cliffStones } as const satisfies Record<string, (b: Stones) => void>;
export type DendurPicture = keyof typeof PICTURES;
export type DendurStones = keyof typeof STONES;
export type DendurWork = DendurPicture | DendurStones;

/** What can be asked of a helper, the longest first. The relief needs something to draw on, which Node has not. */
export const dendurWork = (): readonly DendurWork[] => [
  ...(typeof OffscreenCanvas === 'undefined' ? [] : ['dendur-relief'] as const), 'dendur-temple', 'dendur-gate', 'dendur-plinths', 'dendur-grain', 'dendur-bank',
];

export const doDendurWork = (work: DendurWork): Uint8Array => (work in PICTURES ? PICTURES[work as DendurPicture]() : packedStones(STONES[work as DendurStones]));
