/** The hang and the typesetter read the same rows. A row identifies the work, even when two works share a title. */
import { plainText } from '../collection/plain-text.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { ON_TABLE } from '../medieval/works.js';
import { displayOf, type GalleryPlacement } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED } from './placed.js';
import { BUILT } from './room-table.js';

/** A card's size, the height of its middle and how far it hangs to the right of the frame: as in the finished picture galleries (../core/gallery-labels.ts). */
export const CARD = { width: 0.22, height: 0.145, middle: 1.36, beside: 0.19, off: 0.006 } as const;

interface WallCard {
  readonly at: GalleryPlacement;
  readonly entry: PlaceholderEntry;
}

let known: readonly WallCard[] | undefined;

/** One label immediately to the right of each work on these walls. Freestanding partitions have none. */
export function wallCards(): readonly WallCard[] {
  if (known) return known;
  const cards: WallCard[] = [];
  const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  for (const at of PLACED) {
    const record = records.get(at.id);
    if (record === undefined || at.panel === true || !BUILT.has(record.gallery)) continue;
    const { entry } = displayOf(record);
    if (entry.display !== 'wall') continue;
    cards.push({ at, entry });
  }
  return known = cards;
}

/** From the west, X decreases from left to right across the two tables in Gallery 303. */
export function tableCards(): PlaceholderEntry[] {
  const wanted = new Set<number>(ON_TABLE), records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  return PLACED.filter((at) => wanted.has(at.id)).sort((a, b) => b.x - a.x).map(({ id }) => {
    const work = records.get(id);
    if (!work) throw new Error('No record for the apse case ' + String(id));
    return work;
  });
}

/** The maker heads the card. Without a named maker the title takes its place. The full record is on the clickable artwork. */
export function wallLines(work: PlaceholderEntry): string[] {
  const words = (s: string): string => plainText(s).normalize();
  const maker = words(work.maker), title = words(work.title), date = words(work.date), medium = words(work.medium);
  return maker
    ? [maker, title, [date, medium].filter(Boolean).join('   '), words(work.accession)]
    : [title, date, medium, words(work.accession)];
}
