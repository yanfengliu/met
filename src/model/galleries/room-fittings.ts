/**
 * What the numbered galleries have beside their works: oak benches along the middle of the larger rooms (interior-images.md #192), a room's text by its door
 * (./room-texts.ts), and beside each picture a card. Where the benches stand is worked out with the hang (npm run met-place); a card's place follows from its picture's.
 */
import type { BufferGeometry } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { frameBorder } from '../collection/place.js';
import { core } from '../core/materials.js';
import { MeshBuilder } from '../lib/index.js';
import { displayOf } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED } from './placed.js';
import { GALLERY_BENCHES } from './placements.js';
import { roomFinish } from './room-material.js';
import { FACE, turned } from './room-shapes.js';
import { BUILT, KIND, code, paintRow } from './room-table.js';
import { roomTexts } from './room-texts.js';
import { BENCH } from './room-types.js';

/** A bench along X. The seat and both legs are solids so that a low orbit and a section show the joinery. */
const BENCH_SHAPE: BufferGeometry = (() => {
  const b = new MeshBuilder();
  const [end, half, under] = [BENCH.length / 2, BENCH.depth / 2, BENCH.height - BENCH.thick];
  b.box([-end, under, -half], [end, BENCH.height, half]);
  for (const side of [-1, 1]) {
    const x = side * (end - BENCH.inset);
    b.box([x - BENCH.leg / 2, 0, -half + BENCH.in], [x + BENCH.leg / 2, under, half - BENCH.in]);
  }
  return b.build();
})();

function benches(kit: Kit): void {
  for (const [, x, z, floor, alongX] of GALLERY_BENCHES) kit.add(BENCH_SHAPE, core.galleryOak, turned(x, floor, z, alongX === 1 ? 0 : 1, 1, 1, 1));
}

/** A card's size, the height of its middle and how far it hangs to the right of the frame: as in the finished picture galleries (../core/gallery-labels.ts). */
const CARD = { width: 0.22, height: 0.145, middle: 1.36, beside: 0.19, off: 0.006 } as const;

function cards(kit: Kit): void {
  const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  for (const at of PLACED) {
    const record = records.get(at.id);
    if (record === undefined || at.panel === true || !BUILT.has(record.gallery)) continue;
    const { entry } = displayOf(record);
    if (entry.display !== 'wall') continue;
    const [sin, cos] = [Math.round(Math.sin(at.facing)), Math.round(Math.cos(at.facing))];
    const out = entry.size.w / 2 + (entry.kind === 'frame' ? frameBorder(entry) : 0) + CARD.beside + CARD.width / 2;
    const quarter = sin > 0 ? 1 : sin < 0 ? 3 : cos > 0 ? 0 : 2;
    kit.add(FACE, roomFinish, turned(at.x + cos * out + sin * CARD.off, at.floor + CARD.middle - CARD.height / 2, at.z - sin * out + cos * CARD.off, quarter, CARD.width, CARD.height, 1), code(paintRow('white'), KIND.card, at.id % 511, 0));
  }
}

export const galleryFittingsStep: StepDef = {
  id: 'galleries-objects-fittings',
  chapter: 'koch-plaza-2014',
  requiresCompleteBuilding: true,
  year: '2023',
  title: 'Benches and labels in the numbered galleries',
  detail: 'Oak benches along the middle of the larger rooms, a card beside each picture, and a room’s text on the wall by its door.',
  build(kit: Kit) {
    benches(kit);
    cards(kit);
    roomTexts(kit);
  },
};
