/** Every work's line of words: from the hand-read tables first, else by the rules. */
import { ASIA } from './asia.js';
import { EGYPT } from './egypt.js';
import { EUROPE } from './europe.js';
import { EXTRA } from './extra.js';
import { FAR } from './things-far.js';
import { ISLANDS } from './islands.js';
import { OLD } from './things-old.js';
import { potOf } from './pots.js';
import { pieceOf } from './rooms.js';
import type { Row } from './stuffs.js';
import { SHAPED_THINGS } from './things-shaped.js';
import { WEST } from './west.js';
import { WEST_THINGS } from './things-west.js';

const READ: Readonly<Record<number, string>> = { ...ASIA, ...EGYPT, ...EUROPE, ...ISLANDS, ...WEST, ...OLD, ...FAR, ...WEST_THINGS, ...SHAPED_THINGS, ...EXTRA };

export interface Said { readonly words: string; readonly from: 'read' | 'pot' | 'piece'; /** Measures the line itself gives, metres; 0 leaves an axis open. */ readonly size?: readonly [w: number, h: number, d: number] }

/** The line for a work, or null when it keeps the form the galleries give it now. */
export function lineOf(row: Row): Said | null {
  const read = READ[row.id];
  if (read !== undefined) {
    const [words = '', at] = read.split(' ='), [w = 0, h = 0, d = 0] = (at ?? '').split(',').map(Number);
    return { words, from: 'read', ...(at === undefined ? {} : { size: [w, h, d] as const }) };
  }
  if (row.kind === 'slab') return null;
  if (row.kind === 'vessel') { const pot = potOf(row); if (pot !== null) return { words: pot, from: 'pot' }; }
  const piece = pieceOf(row);
  if (piece !== null) return { words: piece, from: 'piece' };
  const pot = potOf(row);
  return pot === null ? null : { words: pot, from: 'pot' };
}
