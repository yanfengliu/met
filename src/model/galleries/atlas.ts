/**
 * The slots of the galleries' pictures in their atlas (./material.ts): first every work with an image free to sample, then, in rows of their own, the works whose
 * records have none and which are painted anew (./painted/read.ts). A page's helper paints those while the page builds (src/viewer/first-model.ts).
 */
import type { Material } from 'three';

import { brushedCanvas } from '../collection/brushwork.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { drawnOn, rockOf } from '../egypt/works.js';
import { displayOf, ORGAN } from './display.js';
import { hasMaker } from './forms/made.js';
import { LINTEL } from './lintel.js';
import { LION_CUB } from './lion-cub.js';
import { ATLAS_SIDE, atlasSlots, canvasMaterial, paintingAtlas, paintingGrids } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { briefOf, repainted } from './painted/read.js';
import type { PaintedRow } from './painted/read.js';
import { PERNEB } from './perneb.js';
import { shapedIn } from './picture-window.js';
import { PLACED } from './placed.js';
import { SARDIS } from './sardis-plan.js';
import type { Atlas } from './samples-decode.js';

type Slot = readonly [col: number, row: number];
const SAMPLED = atlasSlots(GALLERY_OBJECTS);
/** The first row of the painted works. */
const FIRST = Math.ceil(SAMPLED.size / ATLAS_SIDE);

// These always have a form of their own in display.ts. Leave their stonework to the display step,
// after the page has sent the rows of paintings to its helpers.
const SCULPTED = new Set([ORGAN, LINTEL, LION_CUB, PERNEB, SARDIS]);

/** The works painted anew, as the galleries show them. */
function anew(): PlaceholderEntry[] {
  const placed = new Set(PLACED.map((at) => at.id)), out: PlaceholderEntry[] = [], seen = new Set<number>();
  for (const entry of GALLERY_OBJECTS) {
    if (!placed.has(entry.id) || SAMPLED.has(entry.id) || seen.has(entry.id)) continue;
    if (SCULPTED.has(entry.id) || hasMaker(entry.id) || rockOf(entry) || drawnOn(entry)) continue;
    const display = displayOf(entry);
    if (display.form !== undefined || !repainted(display.entry)) continue;
    seen.add(entry.id);
    out.push(display.entry);
  }
  return out;
}
const PAINTED = anew();
/** Every picture's column and row. */
export const SLOTS: ReadonlyMap<number, Slot> = new Map<number, Slot>([...SAMPLED, ...PAINTED.map((entry, k): [number, Slot] => [entry.id, [k % ATLAS_SIDE, FIRST + Math.floor(k / ATLAS_SIDE)]])]);
/** Whether a work's picture is painted anew. */
export const isPainted = (id: number): boolean => (SLOTS.get(id)?.[1] ?? 0) >= FIRST;

/** The painted rows, a question each for the helpers. */
export const paintedRows = (): PaintedRow[] =>
  Array.from({ length: Math.ceil(PAINTED.length / ATLAS_SIDE) }, (_, row) => ({ across: ATLAS_SIDE, briefs: PAINTED.slice(row * ATLAS_SIDE, (row + 1) * ATLAS_SIDE).map(briefOf) }));
/** The sampled works for the helper that unpacks them, in an atlas with room for the painted ones below. */
export const paintings = (): Atlas => {
  const sampled = paintingGrids(GALLERY_OBJECTS, SAMPLED);
  return { ...sampled, height: (sampled.height / FIRST) * (FIRST + Math.ceil(PAINTED.length / ATLAS_SIDE)), shaped: shapedIn(SAMPLED) };
};

let atlasCanvas: Material | null = null;
/** The one material of every picture in the galleries. */
export const canvas = (): Material => (atlasCanvas ??= brushedCanvas(canvasMaterial(() => paintingAtlas(paintings(), paintedRows()), 'gallery-canvas')));
