/**
 * The galleries' objects as generated (src/model/galleries/objects*.ts by scripts/met-galleries.ts; docs/research/galleries.md, Objects). Bounds:
 * - Each object sits in a numbered gallery of the floor map, its record's `GalleryNumber`, and its space names that gallery (`gallery-<number>`).
 * - No gallery holds more than 15 (owner, 2026-12-09), none is a gallery the collection's hand-built spaces fit out alone, and no object is twice in the data
 *   or also among the catalogue's placeholders.
 * - Each has a size within the catalogue's bounds (0.005 to 25 m an axis), a kind and a display, and its provenance (an API URL, a fetch day).
 * - At least 4,000 objects in at least 300 galleries, the run of 2026-12-11 having written 4,626 in 357, so a run that lost most of them fails.
 */
import { describe, expect, it } from 'vitest';

import { CATALOGUE } from '../collection/catalogue.js';
import { SPACES } from '../collection/picks.js';
import { galleries } from './index.js';
import { GALLERY_OBJECTS } from './objects.js';

describe('the galleries’ objects', () => {
  const numbers = new Set(galleries().map((g) => g.number));
  const byGallery = new Map<string, number>();
  for (const e of GALLERY_OBJECTS) byGallery.set(e.gallery, (byGallery.get(e.gallery) ?? 0) + 1);

  it('holds thousands of objects across most galleries', () => {
    expect(GALLERY_OBJECTS.length).toBeGreaterThanOrEqual(4000);
    expect(byGallery.size).toBeGreaterThanOrEqual(300);
  });

  it('puts each object in a gallery of the map, its own space, at most 15 a gallery, none in a hand-built space’s gallery', () => {
    const fitted = new Set(SPACES.flatMap((s) => s.galleries.filter((n) => s.shared?.includes(n) !== true)));
    for (const e of GALLERY_OBJECTS) {
      expect(numbers.has(e.gallery), `${String(e.id)} gallery ${e.gallery}`).toBe(true);
      expect(e.space, String(e.id)).toBe(`gallery-${e.gallery}`);
      expect(fitted.has(e.gallery), `${String(e.id)} in ${e.gallery}, which a hand-built space fits out`).toBe(false);
    }
    for (const [g, n] of byGallery) expect(n, `gallery ${g}`).toBeLessThanOrEqual(15);
  });

  it('lists each object once, apart from the catalogue', () => {
    const ids = GALLERY_OBJECTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const catalogue = new Set(CATALOGUE.map((e) => e.id));
    expect(ids.filter((id) => catalogue.has(id))).toEqual([]);
  });

  it('gives each object a size, a kind, a display and its provenance', () => {
    for (const e of GALLERY_OBJECTS) {
      for (const v of [e.size.h, e.size.w, e.size.d]) expect(v >= 0.005 && v <= 25, `${String(e.id)} size`).toBe(true);
      expect(['figure', 'bust', 'vessel', 'slab', 'frame', 'plinth']).toContain(e.kind);
      expect(['plinth', 'vitrine', 'wall', 'floor']).toContain(e.display);
      expect(e.source.url).toBe(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${String(e.id)}`);
      expect(e.source.fetched).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
