/**
 * The Medieval Sculpture Hall (interior.md, "The Medieval Sculpture Hall"; gallery 305): Otto R. Eggers's hall of 1936-39 inside Vaux's central hall,
 * X ±14.2, Z −117.6..−83.3: a nave of six bays between two rows of square piers, slightly pointed arches to the aisles under the second-floor galleries, a
 * clerestory of tall windows, and a smooth white barrel vault with a cross vault to each. The parts are drawn in ./medieval-shell.ts, ./medieval-glass.ts
 * and ./medieval-ends.ts, from two photographs whose cameras were solved (./medieval-dims.ts); this file stands them in place.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { drawn, drawnSolid, tone } from '../mmw/armor-mesh.js';
import { hallFlags, hallStone } from '../mmw/armor-relief.js';
import { HALL_NAVE_ROOF_EAVES_Y, HALL_NAVE_ROOF_PITCH_DEG, HALL_NAVE_WALL, L1, L2, ROOF_Y, VAUX_HALL_EAST_Z, VAUX_HALL_WEST_Z } from './constants.js';
import { INTERIOR } from './layout.js';
import { core } from './materials.js';
import { FACE, HALF, LINES, MIDDLES, STRETCH, WINDOW } from './medieval-dims.js';
import { hallLining } from './medieval-ends.js';
import { hallGlass, windowGlass } from './medieval-glass.js';
import { arcadeBay, clerestoryBay, patch, pier, PLASTER, wallOver } from './medieval-shell.js';
import { FACING, placed } from './shapes.js';
import { NAVE_RIDGE_Y } from './vaux-shell.js';

const [AX0, , AX1] = INTERIOR.a;

/** The place of a piece of a side wall, drawn with the nave before it, `z` along the hall; the bays are drawn out a little to fill the hall's length. */
const places = (at: readonly number[], stretch = 1): Matrix4[] =>
  at.flatMap((z) => [placed(-FACE, L1, z, FACING.north, [stretch, 1, 1]), placed(FACE, L1, z, FACING.south, [stretch, 1, 1])]);

/** Flagstones over the whole hall, one slab whose shader lays them. */
export function hallFloor(kit: Kit): void {
  const slab = drawnSolid('hall-floor', (pen) => {
    pen.use(tone('#6b5c46'));
    pen.box(AX0, L1 - 0.06, VAUX_HALL_WEST_Z, AX1, L1, VAUX_HALL_EAST_Z);
  });
  kit.add(slab, hallFlags, new Matrix4());
}

/** Both rows of piers; the end ones stand half in the end walls. */
export function hallPiers(kit: Kit): void {
  for (const at of places(LINES)) kit.add(pier(), hallStone, at);
}

/** The arcades and the wall over them, to the string course. */
export function hallArcades(kit: Kit): void {
  for (const at of places(MIDDLES, STRETCH)) kit.add(arcadeBay(), hallStone, at);
}

/** The nave walls' outer faces in a bay's frame: brick over the aisles' roofs, round the windows. */
const outside = (): BufferGeometry => drawn('hall-outside', (pen) => {
  const [z, foot, eaves, arc] = [-HALL_NAVE_WALL - 0.04, ROOF_Y - L1, HALL_NAVE_ROOF_EAVES_Y - L1, 12];
  const head = Array.from({ length: arc + 1 }, (_, i) => [WINDOW.glass * Math.cos((Math.PI * i) / arc), WINDOW.y + WINDOW.glass * Math.sin((Math.PI * i) / arc)] as const);
  pen.use(PLASTER);
  wallOver(pen, head, eaves, z, -1);
  for (const s of [-1, 1]) {
    patch(pen, 1, 1, (i, j) => [s * (i === 0 ? WINDOW.glass : HALF), j === 0 ? foot : eaves, z], () => [0, 0, -1]);
    patch(pen, 1, 1, (i, j) => [s * WINDOW.glass, j === 0 ? foot : WINDOW.y, i === 0 ? z : -WINDOW.deep], () => [-s, 0, 0]);
  }
  patch(pen, arc, 1, (i, j) => { const [x, y] = head[i] ?? [0, 0]; return [x, y, j === 0 ? z : -WINDOW.deep]; }, (i) => [-(head[i]?.[0] ?? 0), WINDOW.y - (head[i]?.[1] ?? 0), 0]);
});
/** Under those roofs they are the second-floor galleries' inner walls, in one length a side; and boards over the vault, under the roof, which keep the dark of the attic out of the hall's traced light. */
const inside = (): BufferGeometry => drawn('hall-inside', (pen) => {
  pen.use(PLASTER);
  for (const s of [-1, 1]) {
    const x = s * (FACE + HALL_NAVE_WALL);
    patch(pen, 1, 1, (i, j) => [x, j === 0 ? L2 : ROOF_Y, i === 0 ? VAUX_HALL_WEST_Z : VAUX_HALL_EAST_Z], () => [s, 0, 0]);
  }
  const fall = Math.tan((HALL_NAVE_ROOF_PITCH_DEG * Math.PI) / 180);
  for (const s of [-1, 1]) {
    patch(pen, 1, 1, (i, j) => { const x = (s < 0 ? i - 1 : i) * FACE; return [x, NAVE_RIDGE_Y - 0.29 - Math.abs(x) * fall, j === 0 ? VAUX_HALL_WEST_Z : VAUX_HALL_EAST_Z]; }, () => [s * fall, 1, 0]);
  }
});

/** The clerestory with its windows, the vault, the end walls and the aisles' linings. */
export function hallClerestoryVault(kit: Kit): void {
  for (const at of places(MIDDLES, STRETCH)) {
    kit.add(clerestoryBay(), hallStone, at);
    kit.add(windowGlass(), hallGlass, at);
    kit.add(outside(), core.vauxBrick, at);
  }
  kit.add(inside(), hallStone, new Matrix4());
  kit.add(hallLining(), hallStone, new Matrix4());
}
