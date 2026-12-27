/**
 * What the collection keeps clear of (docs/design/spec.md, Collection: Placement): the walking routes R1 to R9 and the zones of doors, passages, the
 * Dendur pool and gate, the choir screen's gate and the 1880 fronts' openings, each on its floor level. Shared by the placement gate
 * (src/model/collection/placement.test.ts) and the galleries' placement (work unit 34), so both keep to one list.
 */
import { BODY } from '../../walk/walker.js';
import { GATE_CLEAR } from '../core/choir-screen.js';
import { B_SOUTH_X, EAST_Z, OUTER_WALL, SCREEN_Z, VAUX_BAY, VAUX_WEST_Z } from '../core/constants.js';
import { INNER_EAST_Z, VAUX_INNER_WEST_Z } from '../core/layout.js';
import { CLEAR } from '../core/vaux-arch.js';
import { eastCorridor } from '../core/vaux-east.js';
import { WESTON_DOOR } from '../core/weston-facade.js';
import { GALLERY_600_DOOR_HALF_WIDTH, GALLERY_600_DOOR_LINING, MAIN_FLOOR_Y, SACKLER_MAX_Z, SECOND_FLOOR_Y } from '../frame.js';
import { ENTRANCE_DOOR_Z, OPENINGS } from '../hunt/arches.js';
import { CROSS_HALL_BACK_Z, CRYPT } from '../hunt/dims.js';
import { ROUTE_R1, ROUTE_R2, ROUTE_R3, ROUTE_R4, ROUTE_R5, ROUTE_R6, ROUTE_R7, ROUTE_R8, ROUTE_R9 } from '../hunt/routes.js';
import type { Route } from '../hunt/routes.js';
import { MORGAN, PARTY_WALL, SOUTH_LINK } from '../mmw/dims.js';
import { ENGELHARD_PASSAGE, PETRIE_PASSAGE } from '../mmw/party-walls.js';
import { GATE_RAIL, GATE_THRESHOLD, PLATFORM_Y, POOL } from '../roche-north/plan.js';
import { COURT_DOORWAYS, COURT_WALL, COURT_X0 } from '../roche-south/kravis.js';

/** Clearance from a corridor beyond the walker's body, and from a door's swing (metres). */
export const CLEARANCE = 1;
export const ROUTES: readonly Route[] = [ROUTE_R1, ROUTE_R2, ROUTE_R3, ROUTE_R4, ROUTE_R5, ROUTE_R6, ROUTE_R7, ROUTE_R8, ROUTE_R9];

/** A plan rectangle on a floor level, kept clear by `margin`: a door's swing, a passage through a door. */
export interface Zone {
  readonly name: string;
  readonly y: number;
  readonly min: readonly [number, number];
  readonly max: readonly [number, number];
  readonly margin: number;
}

/** The central arch's doors' plane: their front face (src/model/hunt/arches.ts), behind the screen's columns. */
const HUNT_DOOR_Z = ENTRANCE_DOOR_Z;
const widest = Math.max(...OPENINGS.map(([a, b]) => b - a));
export const ZONES: readonly Zone[] = [
  // Keep the two facing doorways of gallery 302 joined by a clear passage across the crypt.
  { name: 'crypt passage', y: MAIN_FLOOR_Y, min: [-CRYPT.x, CRYPT.z - CRYPT.south], max: [CRYPT.x, CRYPT.z + CRYPT.south], margin: 0.02 },
  // The central arch's doors swing either way, each leaf at most an opening wide.
  { name: 'Hunt central doors swing', y: MAIN_FLOOR_Y, min: [OPENINGS[0]?.[0] ?? 0, HUNT_DOOR_Z - widest], max: [OPENINGS[2]?.[1] ?? 0, HUNT_DOOR_Z + widest], margin: CLEARANCE },
  { name: 'Weston door swing', y: MAIN_FLOOR_Y, min: [WESTON_DOOR.x - WESTON_DOOR.width, WESTON_DOOR.z - WESTON_DOOR.width / 2], max: [WESTON_DOOR.x + WESTON_DOOR.width, WESTON_DOOR.z + WESTON_DOOR.width / 2], margin: CLEARANCE },
  // The Weston door's passage, from its frame near the porch's front through the porch and the old front, 6 m out each side, as the party walls' passages.
  { name: 'Weston door passage', y: MAIN_FLOOR_Y, min: [WESTON_DOOR.x - 6, WESTON_DOOR.z - WESTON_DOOR.width / 2], max: [B_SOUTH_X + OUTER_WALL + 6, WESTON_DOOR.z + WESTON_DOOR.width / 2], margin: CLEARANCE + BODY.radius },
  // The doorway from the cross hall into gallery 600 with its passage's lining, through both walls; the Dendur gate's threshold and the rail before it.
  { name: 'gallery 600 doorway', y: SECOND_FLOOR_Y, min: [-GALLERY_600_DOOR_HALF_WIDTH - GALLERY_600_DOOR_LINING, INNER_EAST_Z], max: [GALLERY_600_DOOR_HALF_WIDTH + GALLERY_600_DOOR_LINING, CROSS_HALL_BACK_Z], margin: CLEARANCE },
  { name: 'Dendur gate', y: GATE_THRESHOLD.topY, min: [GATE_RAIL.minX, GATE_THRESHOLD.minZ], max: [GATE_RAIL.maxX, GATE_RAIL.z], margin: CLEARANCE },
  // The Dendur pool's basin and its arms along the terrace.
  { name: 'Dendur pool', y: PLATFORM_Y - 0.5, min: [POOL.minX, POOL.basinMinZ], max: [POOL.maxX, SACKLER_MAX_Z], margin: CLEARANCE },
  { name: 'Dendur pool, south arm', y: PLATFORM_Y - 0.5, min: [POOL.minX, POOL.armMinZ], max: [POOL.armSouthMaxX, POOL.basinMinZ], margin: CLEARANCE },
  { name: 'Dendur pool, north arm', y: PLATFORM_Y - 0.5, min: [POOL.armNorthMinX, POOL.armMinZ], max: [POOL.maxX, POOL.basinMinZ], margin: CLEARANCE },
  // The passages through the party walls on Z −96.0 (into the Engelhard Court) and the south link's park end, Z −64.94 (into the Petrie Court's wing), 6 m out each side, as Weston's.
  { name: 'Engelhard Court passage', y: MAIN_FLOOR_Y, min: [ENGELHARD_PASSAGE.a, MORGAN.z0 - 6], max: [ENGELHARD_PASSAGE.b, MORGAN.z0 + PARTY_WALL + 6], margin: CLEARANCE + BODY.radius },
  { name: 'Petrie Court passage', y: MAIN_FLOOR_Y, min: [PETRIE_PASSAGE.a, SOUTH_LINK.z0 - 6], max: [PETRIE_PASSAGE.b, SOUTH_LINK.z0 + PARTY_WALL + 6], margin: CLEARANCE + BODY.radius },
  // The Petrie Court's doors from gallery 549 (work unit 24) and its opening onto the café (work unit 25), between their jambs, through the court's
  // south wall and 1 m out each side of it.
  ...COURT_DOORWAYS.map((d): Zone => ({ name: `Petrie Court ${d.name}`, y: MAIN_FLOOR_Y, min: [COURT_X0 - COURT_WALL - 1, d.z0], max: [COURT_X0 + 1, d.z1], margin: CLEARANCE + BODY.radius })),
  // The Valladolid choir screen's open gate, between its jambs (core/choir-screen.ts), 6 m out each side, as Weston's.
  { name: 'choir screen gate', y: MAIN_FLOOR_Y, min: [-GATE_CLEAR, SCREEN_Z - 6], max: [GATE_CLEAR, SCREEN_Z + 6], margin: CLEARANCE + BODY.radius },
  // The 1880 west front's doorways beside the entrance, between their jambs, 6 m out to the west and 4.35 m in, where gallery 521's cases begin; and the
  // corridors in its east front's inner arches, 6 m out each side.
  ...[-1, 1].map((s): Zone => ({ name: `west front doorway at X ${(s * VAUX_BAY).toFixed(1)}`, y: MAIN_FLOOR_Y, min: [s * VAUX_BAY - CLEAR / 2, VAUX_WEST_Z - 6], max: [s * VAUX_BAY + CLEAR / 2, VAUX_INNER_WEST_Z + 4.35], margin: CLEARANCE + BODY.radius })),
  ...[-1, 1].map((s): Zone => {
    const [x0, x1] = eastCorridor(s);
    return { name: `east front corridor at X ${x0.toFixed(2)}..${x1.toFixed(2)}`, y: MAIN_FLOOR_Y, min: [x0, INNER_EAST_Z - 6], max: [x1, EAST_Z + 6], margin: CLEARANCE + BODY.radius };
  }),
];

/** The distance from (x, z) to the segment a–b in plan. */
function segmentDistance(x: number, z: number, a: readonly [number, number], b: readonly [number, number]): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + t * dx - x, a[1] + t * dz - z);
}

/**
 * Whether a point on a floor at height y keeps the collection's clearances with `extra` metres more (an object's plan radius): CLEARANCE beyond the
 * walker's body from each route whose floors lie within 1 m of y, and each zone's margin from each zone within 1 m of y, as the placement gate reads them.
 */
export function clearAt(x: number, z: number, y: number, extra: number): boolean {
  for (const route of ROUTES) {
    if (y < Math.min(route.startY, route.endY) - 1 || y > Math.max(route.startY, route.endY) + 1) continue;
    for (let i = 0; i + 1 < route.points.length; i++) {
      const a = route.points[i];
      const b = route.points[i + 1];
      if (a !== undefined && b !== undefined && segmentDistance(x, z, a, b) < CLEARANCE + BODY.radius + extra) return false;
    }
  }
  // A visitor through either bay of a columned Petrie doorway continues well beyond the jamb.
  // Reserve the lanes for the full 10 m walk from 2.5 m inside the court (court-bays.test.ts).
  if (Math.abs(y - MAIN_FLOOR_Y) < 1 && x < COURT_X0 + 3 + extra && x > COURT_X0 - 8 - extra) {
    for (const door of COURT_DOORWAYS) {
      if (door.column === null) continue;
      const west = (door.z0 + door.column - 0.53) / 2;
      const east = (door.z1 + door.column + 0.53) / 2;
      if (Math.min(Math.abs(z - west), Math.abs(z - east)) < BODY.radius + 0.05 + extra) return false;
    }
  }
  for (const zone of ZONES) {
    if (Math.abs(y - zone.y) > 1) continue;
    const dx = Math.max(zone.min[0] - x, 0, x - zone.max[0]);
    const dz = Math.max(zone.min[1] - z, 0, z - zone.max[1]);
    if (Math.hypot(dx, dz) < zone.margin + extra) return false;
  }
  return true;
}
