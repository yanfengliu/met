/**
 * What the medieval galleries are lined with and what the works in them are made of, as numbers for ./pen.ts; ./stuff.ts draws them. The lowest steps of
 * metalness stand for no metal but for a pattern drawn in place, in metres: the joints of cut stone, terrazzo's chips, marble's veins, the grain of wood,
 * tesserae, rough carving, hanging cloth, and what glows or lets light through.
 */
import { tone } from './pen.js';
import type { Tone } from './pen.js';

/** The patterns, by the step of metalness that names them. */
export const PATTERN = { ashlar: 1, plaster: 2, terrazzo: 3, marble: 4, wood: 5, brick: 6, tesserae: 7, carved: 8, glow: 9, clear: 10, pane: 11, draped: 12, pleated: 13 } as const;
export const PATTERNS = 16;

/** Something that is no metal, with its pattern. */
export const stuff = (colour: string, rough: number, pattern: keyof typeof PATTERN, times = 1): Tone => tone(colour, rough, PATTERN[pattern] / 255, times);

/** The floors' level: a finish laid 4 mm over the slabs either side, flush through the doors between them. */
export const FLOOR = 4.114;
