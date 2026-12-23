/**
 * Gallery 102, the chapel of Raemkai: a low dark brown room with slots of light in its ceiling and a strip of paler stone down its granite floor
 * (docs/research/interior-images.md #139). The old north wall of Hunt's wing stands in the middle of it, as it does in the model of gallery 103, so it is
 * a room with the chapel's reliefs (src/model/galleries/raemkai.ts) and, on the other side of that wall, the passage on to the galleries behind.
 */
import type { Kit } from '../../build/types.js';
import { FLOOR, HUNT_CEILING, HUNT_SLAB, ROOM } from './dims.js';
import { FABRIC, put } from './fabric.js';
import { lay } from './granite-floor.js';
import { FOOT, HEAD } from './walls.js';

/** The room's sides, the wall in its middle (hunt/walls.ts `seamWall`), and its passage's far side, on the map's wall. */
const X0 = ROOM.x1 + 0.2, SEAM = { x0: 48.2, x1: 49.4 } as const, X1 = 51.85 - 0.225;
const Z0 = -16.4, Z1 = -11.05;
const LOW = FLOOR + 3.9;
const SKIN = 0.03;
/** How high over the floor the chapel's reliefs stand (src/model/galleries/placements.ts, 590874). */
const CHAPEL_FOOT = 0.195;

export function chapelFloor(kit: Kit): void {
  lay(kit, X0 - 0.2, Z0, 46.75, Z1 + 0.5, HUNT_SLAB, FLOOR);
  lay(kit, 47.75, Z0, SEAM.x0, Z1 + 0.5, HUNT_SLAB, FLOOR);
  lay(kit, 46.75, Z1 - 0.2, 47.75, Z1 + 0.5, HUNT_SLAB, FLOOR);
}

/** Where gallery 103's paint lies on the walls over the ways in. */
const FACE = Z1 + 0.16;

/** The room and the passage alike, between walls at `a` and `b`: a low dark ceiling with two slots of light, and over the way in the wall up to gallery 103's ceiling, with that room's paint. */
function low(kit: Kit, a: number, b: number, south: number, top: number): void {
  put(kit, FABRIC.dark, a, LOW, south, b, LOW + 0.05, Z1 + 0.1);
  put(kit, FABRIC.brown, a, FLOOR + HEAD, Z1 + 0.02, b, LOW + 0.05, Z1 + 0.1);
  put(kit, FABRIC.fascia, a, FLOOR + HEAD, Z1 + 0.1, b, top, FACE);
  for (const x of [a + 0.55, b - 0.55]) put(kit, FABRIC.strip, x - 0.02, LOW - 0.004, Math.max(south, -23) + 0.6, x + 0.02, LOW, Z1 - 0.6);
}
const skirting = (kit: Kit, x: number, from: number, to: number): void => { put(kit, FABRIC.dark, x, FLOOR, from, x + 0.05, FLOOR + FOOT.h, to); };
const rail = (kit: Kit, a: number, b: number): void => { put(kit, FABRIC.rail, a, FLOOR + HEAD - 0.07, FACE, b, FLOOR + HEAD, FACE + 0.02); };

export function chapelRoom(kit: Kit): void {
  put(kit, FABRIC.paving, 46.75, HUNT_SLAB, Z0, 47.75, FLOOR, Z1 - 0.2);
  // The kerb the reliefs stand on, with the edges of the glass before them.
  put(kit, FABRIC.kerb, X0, FLOOR, -15.92, X0 + 1.26, FLOOR + CHAPEL_FOOT, -11.45);
  for (const z of [-15.91, -14.45, -12.92, -11.46]) put(kit, FABRIC.glassEdge, X0 + 1.22, FLOOR + CHAPEL_FOOT, z - 0.006, X0 + 1.232, FLOOR + 2.62, z + 0.006);
  // The wall the reliefs stand against; its other side is in the mastaba's lobby.
  put(kit, FABRIC.brown, X0 - 0.19, FLOOR, Z0, X0, HUNT_CEILING, Z1 + 0.1);
  put(kit, FABRIC.wall, X0 - 0.4, FLOOR, -14.4, X0 - 0.19, HUNT_CEILING, Z1 + 0.1);
  put(kit, FABRIC.brown, X0, FLOOR, Z0 - 0.1, SEAM.x0, LOW, Z0);
  put(kit, FABRIC.brown, SEAM.x0 - SKIN, FLOOR, Z0, SEAM.x0, LOW, Z1 + 0.1);
  low(kit, X0, SEAM.x0, Z0, HUNT_CEILING);
  // The skirting stops at the kerb.
  skirting(kit, SEAM.x0 - 0.05, Z0, Z1 + 0.1);
  skirting(kit, X0, Z0, -15.92);
  skirting(kit, X0, -11.45, Z1 + 0.1);
  // The old wall's end between the two ways in, painted like the walls of gallery 103 on either side.
  const end = Z1 + 0.1;
  put(kit, FABRIC.buff, SEAM.x0 - SKIN, FLOOR, end, SEAM.x1 + SKIN, FLOOR + HEAD, FACE);
  put(kit, FABRIC.fascia, SEAM.x0, FLOOR + HEAD, end, SEAM.x1, HUNT_CEILING, FACE);
  put(kit, FABRIC.base, SEAM.x0 - SKIN, FLOOR, FACE, SEAM.x1 + SKIN, FLOOR + FOOT.h, FACE + FOOT.out);
  rail(kit, X0, SEAM.x1);
}

/** The passage, which lies in the McKim, Mead & White wing. */
export function chapelPassage(kit: Kit): void {
  const south = -24.2;
  put(kit, FABRIC.brown, SEAM.x1, FLOOR, -24.4, SEAM.x1 + SKIN, LOW, Z1 + 0.1);
  put(kit, FABRIC.brown, X1 - SKIN, FLOOR, south, X1, LOW, Z1 - 0.15);
  low(kit, SEAM.x1, X1, south, 13.1);
  for (const x of [SEAM.x1, X1 - 0.05]) skirting(kit, x, south, Z1 + 0.1);
  rail(kit, SEAM.x1, X1);
}
