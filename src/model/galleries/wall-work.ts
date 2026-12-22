/** Wall-mounted works on paper and textiles among the catalogue's generic block records.
 * Respect the measured depth when the record gives one. Keep a thick object on its stand. */
import type { PlaceholderEntry } from '../collection/types.js';

const WALL_WORK = /^(?:drawing|photograph|print|woodblock print|etching|engraving|lithograph|watercolor|pastel|poster|illustrated single work|folio from an illustrated manuscript|carpet|rug|tapestry|quilt|wall hanging|coverlet|hanging|embroidered picture|carte-de-visite)$/i;

export function wallWork(entry: PlaceholderEntry): boolean {
  return entry.kind === 'plinth' && WALL_WORK.test(entry.objectName) && (entry.sizeFrom.d === 'estimate' || entry.size.d <= 0.12);
}

/** A relief can carry a grid on its existing raised face. Leave installation photographs out.
 * The Raemkai installation, for instance, has its own model of the carved walls. */
export function sampledPanel(entry: PlaceholderEntry): boolean {
  if (entry.id === 248899) return false; // Carved fragments of the Great Eleusinian Relief.
  return entry.kind === 'slab' && entry.display === 'wall' && /^(?:relief|panel|stele|stela|frieze)\b/i.test(entry.objectName)
    && entry.publicDomain && entry.image !== undefined && !/gallery/i.test(entry.image.url)
    && Math.min(entry.image.width, entry.image.height) >= 128; // Each cell needs at least one source pixel.
}

/** Require the same public-domain source as a painting. */
export function sampledWallWork(entry: PlaceholderEntry): boolean {
  return sampledPanel(entry) || (wallWork(entry) && entry.publicDomain && entry.image !== undefined);
}
