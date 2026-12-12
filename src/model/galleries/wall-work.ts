/** Wall-mounted works on paper and textiles among the catalogue's generic block records.
 * Respect the measured depth when the record gives one. Keep a thick object on its stand. */
import type { PlaceholderEntry } from '../collection/types.js';

const WALL_WORK = /^(?:drawing|photograph|print|woodblock print|etching|engraving|lithograph|watercolor|pastel|poster|illustrated single work|folio from an illustrated manuscript|carpet|rug|tapestry|quilt|wall hanging|coverlet|hanging|embroidered picture|carte-de-visite)$/i;

export function wallWork(entry: PlaceholderEntry): boolean {
  return entry.kind === 'plinth' && WALL_WORK.test(entry.objectName) && (entry.sizeFrom.d === 'estimate' || entry.size.d <= 0.12);
}

/** A grid for the mounted paper or textile requires the same public-domain source as a painting. */
export function sampledWallWork(entry: PlaceholderEntry): boolean {
  return wallWork(entry) && entry.publicDomain && entry.image !== undefined;
}
