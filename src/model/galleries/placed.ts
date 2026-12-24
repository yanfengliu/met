/** The galleries' placements as built: the generated ones (placements.ts), with those of the rooms that are hung by hand in their stead. */
import type { GalleryPlacement, GalleryView } from './display.js';
import { inLehman, LEHMAN_LEFT, LEHMAN_PLACEMENTS, LEHMAN_VIEWS } from './lehman.js';
import { GALLERY_OBJECTS } from './objects.js';
import { GALLERY_LEFT, GALLERY_PLACEMENTS, GALLERY_VIEWS } from './placements.js';

const byHand = new Set(GALLERY_OBJECTS.filter((e) => inLehman(e.gallery)).map((e) => e.id));

export const PLACED: readonly GalleryPlacement[] = [...GALLERY_PLACEMENTS.filter((p) => !byHand.has(p.id)), ...LEHMAN_PLACEMENTS];
export const LEFT: readonly number[] = [...GALLERY_LEFT.filter((id) => !byHand.has(id)), ...LEHMAN_LEFT];
export const VIEWS: readonly GalleryView[] = [...GALLERY_VIEWS.filter((v) => !inLehman(v.number)), ...LEHMAN_VIEWS];
