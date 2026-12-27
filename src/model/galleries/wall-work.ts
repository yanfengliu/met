/** Wall-mounted works on paper and textiles among the catalogue's generic block records.
 * Respect the measured depth when the record gives one. Keep a thick object on its stand. */
import type { PlaceholderEntry } from '../collection/types.js';

const WALL_WORK = /^(?:drawing|photograph|print|woodblock print|etching|engraving|lithograph|watercolor|pastel|poster|illustrated single work|folio from an illustrated manuscript|carpet|rug|tapestry|quilt|wall hanging|coverlet|hanging|embroidered picture|carte-de-visite)$/i;

/** A carpet whose only picture is of the room it lies in: the makers weave it (./forms/lines.ts). */
const WOVEN: ReadonlySet<number> = new Set([206492]);

export function wallWork(entry: PlaceholderEntry): boolean {
  return !WOVEN.has(entry.id) && entry.kind === 'plinth' && WALL_WORK.test(entry.objectName) && (entry.sizeFrom.d === 'estimate' || entry.size.d <= 0.12);
}

/** A relief can carry a grid on its existing raised face. Leave installation photographs out.
 * The Raemkai installation, for instance, has its own model of the carved walls. */
export function sampledPanel(entry: PlaceholderEntry): boolean {
  if (entry.id === 248899) return false; // Carved fragments of the Great Eleusinian Relief.
  return entry.kind === 'slab' && entry.display === 'wall' && /^(?:relief|panel|stele|stela|frieze)\b/i.test(entry.objectName)
    && entry.publicDomain && entry.image !== undefined && !/gallery/i.test(entry.image.url)
    && Math.min(entry.image.width, entry.image.height) >= 128; // Each cell needs at least one source pixel.
}

/** Works of the European Paintings galleries, 600 to 644, whose records would show something else than what hangs there. */
const MISLEADING: ReadonlySet<number> = new Set([
  239226, 239227, 239228, // the gilt leather of 637: their images show the room it was once fitted in
  834145, // an empty picture frame, which would stand as a block
  888078, // a painting inlaid with mother-of-pearl, not sampled yet, which would stand as a block
]);
/** Whether the model leaves a work of those galleries out: one of these, or a painting without an image free to sample, which would hang as a blank board. */
export function unshown({ id, gallery, kind, image }: PlaceholderEntry): boolean {
  return MISLEADING.has(id) || (/^6[0-4]\d$/.test(gallery) && kind === 'frame' && image === undefined);
}

/** Require the same public-domain source as a painting. */
export function sampledWallWork(entry: PlaceholderEntry): boolean {
  return sampledPanel(entry) || (wallWork(entry) && entry.publicDomain && entry.image !== undefined);
}
