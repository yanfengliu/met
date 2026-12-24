/**
 * The galleries in the finished building, one batch per form across all storeys. The gallery number
 * comes from the object's record. Its position within the room comes from npm run met-place.
 * Compare the gilt frames of interior-images.md #30 and the blue gallery wall of interior-images.md #42.
 */
import { Color, Matrix4, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { brushedCanvas, pictureMarks } from '../collection/brushwork.js';
import { unitBox } from '../collection/kinds.js';
import { giltMaterial, vitrineGlass } from '../collection/material.js';
import { artworkTag } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { statuary } from '../egypt/statuary.js';
import { limestoneBlocks } from '../egypt/stone.js';
import { drawnOn, rockOf } from '../egypt/works.js';
import { MeshBuilder } from '../lib/index.js';
import { cubiculum } from './cubiculum.js';
import { amphora, MUSICIAN } from './berlin-painter.js';
import { contact, deck } from './deck.js';
import { GEOMETRIC_KRATERS, geometricClay } from './geometric.js';
import { labelCode } from './case-labels.js';
import { LION_CUB } from './lion-cub.js';
import { quartzite } from './quartzite.js';
import { displayOf, panelMatrix, piecesOf } from './display.js';
import type { GalleryPlacement } from './display.js';
import { atlasSlots, canvasMaterial, finishColour, finishMaterial, paintingAtlas, paintingGrids, slotColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { shapedIn } from './picture-window.js';
import { PLACED } from './placed.js';
import { SARDIS } from './sardis-plan.js';
import { sardisStone } from './sardis-stone.js';
import { PERNEB } from './perneb.js';
import { RAEMKAI, RELIEFS } from './raemkai.js';
import type { Atlas } from './samples-decode.js';

export const GALLERY_STEP_PREFIX = 'galleries-objects-';
const ENTRIES = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
const SLOTS = atlasSlots(GALLERY_OBJECTS);
let atlasCanvas: Material | null = null;
/** Every hung work's colours and its slot, for the page's helpers to unpack. */
export const paintings = (): Atlas => ({ ...paintingGrids(GALLERY_OBJECTS, SLOTS), shaped: shapedIn(SLOTS) });
const canvas = (): Material => (atlasCanvas ??= brushedCanvas(canvasMaterial(() => paintingAtlas(paintings()), 'gallery-canvas')));

const panels = new MeshStandardMaterial({ name: 'gallery-partition', color: new Color('#64757a'), roughness: 0.92 });

/** The same footprint as the catalogue's base, with a recessed toe and a narrow joint under a projecting cap. */
function pedestal(glazed: boolean) {
  const b = new MeshBuilder();
  b.box([-0.44, 0, -0.44], [0.44, 0.085, glazed ? 0.37 : 0.44]);
  b.box([-0.495, 0.085, -0.495], [0.495, 0.927, glazed ? 0.405 : 0.495]);
  if (glazed) {
    // Rake the plaque back into the pedestal just under the cap. Even the projecting
    // bottom edge lies inside the footprint of the glass (docs/research/galleries.md).
    const start = b.vertexCount;
    b.box([-.417, .754, .476], [.417, .913, .49]);
    b.transform(start, new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, -.5, 1, .377, 0, 0, 0, 1));
  }
  b.box([-0.47, 0.927, -0.47], [0.47, 0.946, 0.47]);
  b.box([-0.5, 0.946, -0.5], [0.5, 1, 0.5]);
  return b.build();
}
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
  for (const { role, geometry, matrix, colour } of pieces) {
    if (role === 'object') {
      if (entry.id === MUSICIAN) kit.addTagged(geometry, amphora, matrix, tag);
      else if (GEOMETRIC_KRATERS.has(entry.id)) kit.addTagged(geometry, geometricClay(), matrix, tag);
      else if (entry.id === LION_CUB) kit.addTagged(geometry, quartzite, matrix, tag);
      else if (entry.id === SARDIS) kit.addTagged(geometry, sardisStone, matrix, tag);
      else if (entry.id === RAEMKAI) kit.addTagged(geometry, canvas(), matrix, tag, RELIEFS);
      else if (entry.id === PERNEB) kit.addTagged(geometry, limestoneBlocks, matrix, tag);
      else if (rockOf(entry)) kit.addTagged(geometry, statuary, matrix, tag, rockOf(entry));
      else if (display.finish) kit.addTagged(geometry, display.finish, matrix, tag, display.tint);
      else if (slot !== undefined) kit.addTagged(geometry, canvas(), matrix, tag, pictureMarks(slotColour(slot, entry), display.entry));
      else if (drawnOn(entry)) kit.addTagged(geometry, canvas(), matrix, tag, drawnOn(entry));
      else kit.addTagged(geometry, finishMaterial, matrix, tag, finishColour(entry.colour, entry.medium, display.entry.kind));
    } else if (role === 'plinth') {
      const work = pieces[0];
      if (work?.role !== 'object') throw new Error('Missing object on gallery pedestal.');
      const glazed = display.entry.display === 'vitrine';
      const code = glazed ? labelCode(entry.id) : 0;
      kit.addTagged(glazed ? caseBase : openBase, deck, matrix, tag, contact(work.geometry, work.matrix, matrix, code));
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
    for (const at of PLACED) {
      const entry = ENTRIES.get(at.id);
      if (!entry) throw new Error(`Missing record for object ${String(at.id)}. Run npm run met-place again.`);
      buildExhibit(kit, { at, entry });
    }
  },
}];
