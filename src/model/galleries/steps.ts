/**
 * The galleries in the finished building, one batch per form across all storeys. The gallery number
 * comes from the object's record. Its position within the room comes from npm run met-place.
 * Compare the gilt frames of interior-images.md #30 and the blue gallery wall of interior-images.md #42.
 */
import { Color, MeshStandardMaterial } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { pictureMarks } from '../collection/brushwork.js';
import { unitBox } from '../collection/kinds.js';
import { giltMaterial, vitrineGlass } from '../collection/material.js';
import { artworkTag } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { SHROUD } from '../egypt/shroud.js';
import { statuary } from '../egypt/statuary.js';
import { limestoneBlocks } from '../egypt/stone.js';
import { drawnOn, rockOf } from '../egypt/works.js';
import { canvas, isPainted, SLOTS } from './atlas.js';
import { cubiculum } from './cubiculum.js';
import { amphora, MUSICIAN } from './berlin-painter.js';
import { contact, deck } from './deck.js';
import { GEOMETRIC_KRATERS, geometricClay } from './geometric.js';
import { labelCode } from './case-labels.js';
import { IN_SUN } from './in-sun.js';
import { LION_CUB } from './lion-cub.js';
import { quartzite } from './quartzite.js';
import { displayOf, panelMatrix, piecesOf } from './display.js';
import { toned } from './forms/far-material.js';
import type { GalleryPlacement } from './display.js';
import { faceColour, finishColour, finishMaterial, slotColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { boxed, pedestal } from './pedestal.js';
import { galleryFittingsStep } from './room-fittings.js';
import { galleryRoomsStep } from './room-shell.js';
import { PLACED } from './placed.js';
import { SARDIS } from './sardis-plan.js';
import { sardisStone } from './sardis-stone.js';
import { PERNEB } from './perneb.js';
import { RAEMKAI, RELIEFS } from './raemkai.js';
import { NESPEKASHUTY } from './painted/blocks.js';
import { PROCESSION } from './study-atlas.js';

export const GALLERY_STEP_PREFIX = 'galleries-objects-';
const ENTRIES = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));

const panels = new MeshStandardMaterial({ name: 'gallery-partition', color: new Color('#64757a'), roughness: 0.92 });

const openBase = pedestal(false), caseBase = pedestal(true);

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
  for (const { role, geometry, matrix, colour, material } of pieces) {
    if (role === 'object') {
      if (display.made) kit.addDetailed(geometry, finishMaterial, matrix, tag, display.made.detail, display.made.colour);
      else if (entry.id === MUSICIAN) kit.addTagged(geometry, amphora, matrix, tag);
      else if (GEOMETRIC_KRATERS.has(entry.id)) kit.addTagged(geometry, geometricClay(), matrix, tag);
      else if (entry.id === LION_CUB) kit.addTagged(geometry, quartzite, matrix, tag);
      else if (entry.id === SARDIS) kit.addTagged(geometry, sardisStone, matrix, tag);
      else if (entry.id === RAEMKAI) kit.addTagged(geometry, canvas(), matrix, tag, RELIEFS);
      else if (entry.id === NESPEKASHUTY) kit.addTagged(geometry, canvas(), matrix, tag, PROCESSION);
      else if (entry.id === PERNEB) kit.addTagged(geometry, limestoneBlocks, matrix, tag);
      else if (rockOf(entry)) kit.addTagged(geometry, statuary, matrix, tag, rockOf(entry));
      else if (display.finish) kit.addTagged(geometry, material ?? display.finish, matrix, tag, display.tint);
      else if (slot !== undefined && isPainted(entry.id) && display.entry.kind === 'slab') kit.addTagged(geometry, canvas(), matrix, tag, faceColour(slot));
      else if (slot !== undefined) kit.addTagged(geometry, canvas(), matrix, tag, pictureMarks(slotColour(slot, entry), display.entry));
      else if (drawnOn(entry)) kit.addTagged(geometry, canvas(), matrix, tag, drawnOn(entry));
      else kit.addTagged(toned(geometry), finishMaterial, matrix, tag, finishColour(entry.colour, entry.medium, display.entry.kind));
    } else if (role === 'plinth') {
      // In 138 the shroud bears on its frame. The back covers the whole footprint of the rails.
      const work = entry.id === SHROUD ? pieces.at(-1) : pieces[0];
      if (work?.role !== (entry.id === SHROUD ? 'gilt' : 'object')) throw new Error('Missing object on gallery pedestal.');
      const glazed = display.entry.display === 'vitrine';
      const code = glazed ? labelCode(entry.id) : 0;
      const footing = contact(work.geometry, work.matrix, matrix, code);
      if (IN_SUN.has(entry.id)) kit.addTagged(glazed ? caseBase : openBase, deck, matrix, tag, footing);
      else kit.addTagged(unitBox(), boxed, matrix, tag, footing);
    } else kit.addTagged(geometry, role === 'glass' ? vitrineGlass : giltMaterial, matrix, tag, colour);
  }
}

/** The removable displays. The placement checks keep the rooms in place when they remove these. */
export const galleryDisplaySteps: readonly StepDef[] = [{
  id: GALLERY_STEP_PREFIX + 'on-view',
  chapter: 'koch-plaza-2014',
  requiresCompleteBuilding: true,
  year: '2023',
  title: 'Objects in the numbered galleries',
  detail: 'Works on view from The Met’s Open Access records, arranged by gallery on all four mapped levels.',
  build(kit: Kit) {
    cubiculum(kit);
    for (const at of PLACED) {
      const entry = ENTRIES.get(at.id);
      if (!entry) throw new Error(`Missing record for object ${String(at.id)}. Run npm run met-place again.`);
      buildExhibit(kit, { at, entry });
    }
  },
}, galleryFittingsStep];

/** The entire installation needs the finished building. An isolated chapter has neither the rooms nor their contents. */
export const galleryObjectSteps: readonly StepDef[] = [galleryRoomsStep, ...galleryDisplaySteps];
