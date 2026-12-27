/** Which works are painted anew (./pictures.ts, ./carved.ts), and what the easel is told of each: its record's words, its size and colour. */
import type { PlaceholderEntry } from '../../collection/types.js';
import { face } from './carved.js';
import { Easel, SIDE } from './easel.js';
import { picture } from './pictures.js';

/** What the easel needs of a record; plain data, so a page's helper can be asked. */
export interface Brief {
  readonly id: number;
  readonly title: string;
  readonly maker: string;
  readonly date: string;
  readonly medium: string;
  readonly name: string;
  readonly department: string;
  readonly colour: string;
  /** The panel's width and height as it hangs, metres. */
  readonly w: number;
  readonly h: number;
  /** It hangs in a frame; else it is a slab, whose face is carved, woven or glazed. */
  readonly framed: boolean;
}

/** The question for the easel, for a work as the galleries show it (../display.ts). */
export const briefOf = (entry: PlaceholderEntry): Brief => ({
  id: entry.id, title: entry.title, maker: entry.maker, date: entry.date, medium: entry.medium, name: entry.objectName, department: entry.department, colour: entry.colour,
  w: entry.size.w, h: entry.size.h, framed: entry.kind === 'frame',
});

/** Slabs that are things and not faces: shields, armour, a table. */
const THINGS = /shield|adarga|targone|phub|cuirass|breastplate|reinforcing|cavalryman|belt|helmet|mask|mirrors|mail and plate|table/i;
/** Whether a work shown so is painted anew: it hangs in a frame or lies flat, and its record has no image free to sample (the caller asks for those first). */
export const repainted = (shown: PlaceholderEntry): boolean =>
  shown.kind === 'frame' || (shown.kind === 'slab' && !THINGS.test(shown.objectName));

/** The work's picture on an easel: a canvas or a sheet, or the face of its slab. */
export function paint(brief: Brief): Easel {
  const e = new Easel(brief.w / brief.h, brief.id);
  (brief.framed ? picture : face)(e, brief);
  return e;
}

/** One row of the atlas (../atlas.ts): up to `across` easels' pictures side by side. */
export interface PaintedRow {
  readonly across: number;
  readonly briefs: readonly Brief[];
}
export function paintRow({ across, briefs }: PaintedRow): Uint8Array {
  const stride = across * SIDE, data = new Uint8Array(4 * stride * SIDE);
  briefs.forEach((brief, k) => { paint(brief).into(data, stride, k, 0); });
  return data;
}
