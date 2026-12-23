/**
 * The medieval galleries of the main floor, 300 to 304, 306 and 307 (docs/research/interior.md, The medieval galleries): their linings, their polished floors
 * and the works that stand in them, a mesh each (./drawn.ts), which the page's helpers draw (../prepared.ts), and the glass of two cases.
 */
import { BoxGeometry, Matrix4, Quaternion, Vector3 } from 'three';

import type { Kit } from '../../build/types.js';
import { vitrineGlass } from '../collection/material.js';
import { artworkPieces, plinthHeight } from '../collection/place.js';
import { displayOf } from '../galleries/display.js';
import { GALLERY_OBJECTS } from '../galleries/objects.js';
import { GALLERY_PLACEMENTS } from '../galleries/placements.js';
import { sheet } from '../lib/sheet.js';
import { drawnOnce } from '../mmw/armor-mesh.js';
import { texelsOf } from '../prepared.js';
import { TREASURE } from './byzantine.js';
import { drawMedieval } from './drawn.js';
import type { Drawing, Placed } from './drawn.js';
import { floorStuff, roomStuff, unpacked, workStuff } from './stuff.js';
import { FLOOR } from './tones.js';
import { CHERVES, WORKS } from './works.js';

/** Every medieval work at the place the galleries' step gives it, at its real size. */
function placed(): Placed[] {
  const [at, turn, size, even] = [new Vector3(), new Quaternion(), new Vector3(), new Vector3(1, 1, 1)];
  const records = new Map(GALLERY_OBJECTS.filter((e) => WORKS[e.id] !== undefined).map((e) => [e.id, e]));
  return GALLERY_PLACEMENTS.flatMap((place) => {
    const record = records.get(place.id);
    if (record === undefined) return [];
    const { entry, form } = displayOf(record);
    const [body] = artworkPieces(entry, place, form);
    if (body === undefined) return [];
    body.matrix.decompose(at, turn, size);
    // A foot in the stand's own plane would flicker with it.
    at.y += 0.0005;
    return [{ id: place.id, colour: record.colour, size: { ...entry.size }, at: new Matrix4().compose(at, turn, even).toArray() }];
  });
}

/** What the helpers draw of these galleries (../../viewer/first-model.ts). */
export const medievalDrawings = (): readonly Drawing[] => [{ mesh: 'medieval-rooms', works: [] }, { mesh: 'medieval-floors', works: [] }, { mesh: 'medieval-works', works: placed() }];

export function medievalGalleries(kit: Kit): void {
  const mesh = (name: Drawing['mesh']) => drawnOnce(name, () => unpacked(texelsOf(name, () => drawMedieval({ mesh: name, works: name === 'medieval-works' ? placed() : [] }))));
  kit.add(mesh('medieval-rooms'), roomStuff, new Matrix4());
  kit.add(mesh('medieval-floors'), floorStuff, new Matrix4());
  kit.add(mesh('medieval-works'), workStuff, new Matrix4());
  // Glass: the case before the apse, from its plinth to its top, and a hood over the pedestal under the ciborium.
  const hood = drawnOnce('medieval-glass', () => {
    const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    // It has no bottom: the fourth of a box's six faces.
    box.setIndex(Array.from(box.index?.array ?? []).filter((_, k) => k < 18 || k > 23));
    box.clearGroups();
    return sheet(box);
  });
  const glass = (x: number, z: number, wide: number, deep: number, y0: number, y1: number): void => { kit.add(hood, vitrineGlass, new Matrix4().makeTranslation(x, FLOOR + y0, z).multiply(new Matrix4().makeScale(wide, y1 - y0, deep))); };
  const { x, z, wide, deep, plinth, high } = TREASURE;
  glass(x, z, wide, deep, plinth, high);
  const shrine = GALLERY_PLACEMENTS.find((p) => p.id === CHERVES);
  const record = GALLERY_OBJECTS.find((e) => e.id === CHERVES);
  if (!shrine || !record) return;
  const { entry } = displayOf(record);
  const top = plinthHeight(entry);
  glass(shrine.x, shrine.z, entry.size.w + 0.21, entry.size.d + 0.21, top, top + entry.size.h + 0.18);
}
