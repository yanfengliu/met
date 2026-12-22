/**
 * The galleries in the finished building, one batch per form and finish across all storeys. The gallery number
 * comes from the object's record. Its position within the room comes from npm run met-place.
 * Compare the gilt frames of interior-images.md #30 and the blue gallery wall of interior-images.md #42.
 */
import { Color, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { unitBox } from '../collection/kinds.js';
import { giltMaterial, vitrineGlass } from '../collection/material.js';
import { artworkTag } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { MeshBuilder } from '../lib/index.js';
import { cubiculum } from './cubiculum.js';
import { amphora, MUSICIAN } from './berlin-painter.js';
import { contact, deck } from './deck.js';
import { displayOf, panelMatrix, piecesOf } from './display.js';
import type { GalleryPlacement } from './display.js';
import { atlasSlots, canvasMaterial, finishMaterial, linearOf, paintingAtlas, slotColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { GALLERY_PLACEMENTS } from './placements.js';
import { limestone, RAEMKAI } from './raemkai.js';

export const GALLERY_STEP_PREFIX = 'galleries-objects-';
const ENTRIES = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
const SLOTS = atlasSlots(GALLERY_OBJECTS);
let atlasCanvas: Material | null = null;
const canvas = (): Material => (atlasCanvas ??= canvasMaterial(() => paintingAtlas(GALLERY_OBJECTS, SLOTS), 'gallery-canvas'));

const panels = new MeshStandardMaterial({ name: 'gallery-partition', color: new Color('#64757a'), roughness: 0.92 });

/** The same footprint as the catalogue's base, with a recessed toe and a narrow joint under a projecting cap. */
const pedestal = (() => {
  const b = new MeshBuilder();
  b.box([-0.44, 0, -0.44], [0.44, 0.085, 0.44]);
  b.box([-0.495, 0.085, -0.495], [0.495, 0.927, 0.495]);
  b.box([-0.47, 0.927, -0.47], [0.47, 0.946, 0.47]);
  b.box([-0.5, 0.946, -0.5], [0.5, 1, 0.5]);
  return b.build();
})();

/** The object ID on the mount, case and four rails is also the card a visitor sees when pointing at them. */
interface Exhibit {
  readonly at: GalleryPlacement;
  readonly entry: PlaceholderEntry;
}

export function buildExhibit(kit: Kit, { at, entry }: Exhibit): void {
  const display = displayOf(entry);
  const tag = artworkTag(entry.id);
  const slot = SLOTS.get(entry.id);
  if (at.panel) kit.add(unitBox(), panels, panelMatrix(display, at));
  const pieces = piecesOf(display, at);
  for (const { role, geometry, matrix, colour } of pieces) {
    if (role === 'object') {
      if (entry.id === MUSICIAN) kit.addTagged(geometry, amphora, matrix, tag);
      else if (entry.id === RAEMKAI) kit.addTagged(geometry, limestone, matrix, tag);
      else if (slot !== undefined) kit.addTagged(geometry, canvas(), matrix, tag, slotColour(slot, entry));
      else kit.addTagged(geometry, finishMaterial(entry.medium, display.entry.kind), matrix, tag, linearOf(entry.colour));
    } else if (role === 'plinth') {
      const work = pieces[0];
      if (work?.role !== 'object') throw new Error('Missing object on gallery pedestal.');
      kit.addTagged(pedestal, deck, matrix, tag, contact(work.geometry, work.matrix, matrix, display.entry.display === 'vitrine'));
    } else kit.addTagged(geometry, role === 'glass' ? vitrineGlass : giltMaterial, matrix, tag, colour);
  }
}

export const galleryObjectSteps: readonly StepDef[] = [{
  id: GALLERY_STEP_PREFIX + 'on-view',
  chapter: 'koch-plaza-2014',
  requiresCompleteBuilding: true,
  year: '2023',
  title: 'Objects in the numbered galleries',
  detail: 'Works on view from The Met’s Open Access records, arranged by gallery on all four mapped levels.',
  build(kit: Kit) {
    cubiculum(kit);
    for (const at of GALLERY_PLACEMENTS) {
      const entry = ENTRIES.get(at.id);
      if (!entry) throw new Error(`Missing record for object ${String(at.id)}. Run npm run met-place again.`);
      buildExhibit(kit, { at, entry });
    }
  },
}];
