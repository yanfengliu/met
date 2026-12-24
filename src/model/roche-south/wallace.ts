/**
 * The Lila Acheson Wallace Wing (KRJDA, 1987), chapter `roche-south-1990`: four floors of galleries for modern and contemporary art behind limestone walls,
 * under a slope of glass toward the park. It closed in 2025 and is being replaced by the Tang Wing (history.md, Chronology); it is modelled as it stood until then.
 * Sources: history.md section 8, exterior.md [K6] and section 7, plan and levels in wallace-plan.ts. The wing builds its outer faces and the line X −88.1 it shares
 * with the later Kravis Wing; the line Z −97.2 is the older Rockefeller Wing's wall.
 */
import type { Kit, StepDef } from '../../build/types.js';
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import { wall } from '../lib/index.js';
import { palette } from '../palette.js';
import { roofed } from '../roofscape/sheets.js';
import { wallaceRoofs } from '../roofscape/wallace-roofs.js';
import { OUTER_WALL, WALLACE_BLOCK } from './blocks.js';
import { mat } from './materials.js';
import { segmentCoping, segmentWall, wallSegments, type WallSegment } from './outline.js';
import { ccw, inset, type P2 } from './poly.js';
import { clipEdges, partitionBoxes, sharedEdges } from './rooms.js';
import { at, boxAt, libraryWallOn, prism, solidUnder, UNDERGROUND, UNIT_BOX, wallAlong, wedgeWall, type V3 } from './shapes.js';
import {
  ROOF_LIGHTS,
  TALL_GALLERY_X,
  WALLACE_CORNER_FOOT_Y,
  WALLACE_CORNER_HEAD,
  WALLACE_CORNER_Z,
  WALLACE_CORNERS,
  WALLACE_FACADE_TOP_Y,
  WALLACE_MAIN_ROOMS,
  WALLACE_MEZZANINE_Y,
  WALLACE_ROOF_WEST_Z,
  WALLACE_ROOF_Y,
  WALLACE_SECOND_Y,
  WALLACE_SIDE_CLIMB,
  WALLACE_STRIPS,
  WALLACE_UPPER_ROOMS,
} from './wallace-plan.js';

const CHAPTER = 'roche-south-1990' as const;
const YEAR = '1987';
const SLAB = 0.6;
const FOOTING_Y = GROUND_FLOOR_Y - SLAB - 1.0;
const BASE_Y = GROUND_FLOOR_Y - SLAB;
/** E: top of the stone block at the wing's south-east corner, about 1.5 m over the Rockefeller glass wall's top beside it (photo ref-park-south). */
const TOWER_Y = 22.0;

export const WALLACE_OUTLINE: readonly P2[] = ccw(WALLACE_BLOCK);
/** Edge 0 runs along Z −97.2, the Rockefeller Wing's wall. */
const SHARED_EDGE = WALLACE_OUTLINE.findIndex((a, i) => {
  const b = WALLACE_OUTLINE[(i + 1) % WALLACE_OUTLINE.length] ?? a;
  return Math.abs(a[1] + 97.2) < 1e-6 && Math.abs(b[1] + 97.2) < 1e-6;
});
export const WALLACE_INNER: readonly P2[] = inset(
  WALLACE_OUTLINE,
  WALLACE_OUTLINE.map((_, i) => (i === SHARED_EDGE ? 0 : OUTER_WALL)),
);
const SEGMENTS = wallSegments(WALLACE_OUTLINE, OUTER_WALL, [SHARED_EDGE]);

const isWestFace = (s: WallSegment): boolean => Math.abs(s.a[1] + 160.1) < 1e-6 && Math.abs(s.b[1] + 160.1) < 1e-6;
const isSouthFace = (s: WallSegment): boolean => Math.abs(s.a[0] + 141.2) < 1e-6 && Math.abs(s.b[0] + 141.2) < 1e-6;
const isTower = (s: WallSegment): boolean => Math.max(s.a[1], s.b[1]) > -105 && Math.min(s.a[0], s.b[0]) < -141.3;

const X_IN_NORTH = -88.15 - OUTER_WALL;
const Z_IN_WEST = -160.1 + OUTER_WALL;

function structure(kit: Kit): void {
  SEGMENTS.forEach((seg) => {
    kit.add(UNDERGROUND, mat.concrete, segmentWall(seg, FOOTING_Y, BASE_Y, 2.0, OUTER_WALL));
  });
  kit.add(prism(WALLACE_INNER, [], BASE_Y, GROUND_FLOOR_Y), palette.stoneFloor, at(0, 0, 0));
  kit.add(prism(WALLACE_INNER, [], MAIN_FLOOR_Y - SLAB, MAIN_FLOOR_Y), palette.stoneFloor, at(0, 0, 0));
  // The mezzanine (map floor 1M): a strip behind the park face with two arms running east.
  const mezzanine: P2[] = [
    [-139.94, Z_IN_WEST],
    [X_IN_NORTH, Z_IN_WEST],
    [X_IN_NORTH, -132.77],
    [-97.25, -132.77],
    [-97.24, -148.05],
    [-128.89, -148.04],
    [-128.89, -134.42],
    [-139.94, -134.41],
  ];
  kit.add(prism(mezzanine, [], WALLACE_MEZZANINE_Y - 0.5, WALLACE_MEZZANINE_Y), palette.parquet, at(0, 0, 0));
  // The second floor, open over the tall gallery behind the park face.
  const [vx0, vx1] = TALL_GALLERY_X;
  const vista: P2[] = [
    [vx0, Z_IN_WEST + 0.05],
    [vx1, Z_IN_WEST + 0.05],
    [vx1, -148.03],
    [vx0, -148.03],
  ];
  kit.add(prism(WALLACE_INNER, [vista], WALLACE_SECOND_Y - SLAB, WALLACE_SECOND_Y), palette.parquet, at(0, 0, 0));
}

/** Where the side walls stop being level all along: over this they climb with the slope of glass between them. */
const SIDE_Y = WALLACE_FACADE_TOP_Y - 0.6;
/** The south face: a row of small square windows at the mezzanine, about mid-height of the face (photo ref-park-south shows a row of them). */
const SOUTH_WINDOWS = [-152, -146, -140, -134, -128, -122, -116, -110].map((z) => ({ x: z - (-104.7 + WALLACE_CORNER_Z) / 2, y: WALLACE_MEZZANINE_Y + 0.6 - BASE_Y, width: 1.4, height: 1.4 }));
const SOUTH_FACE = wall({ width: -WALLACE_CORNER_Z - 104.7, height: SIDE_Y - BASE_Y, thickness: OUTER_WALL, openings: SOUTH_WINDOWS });

/** A side wall's head: from the cut corner it climbs under the glass; from there on it is level with the galleries' roof, but for a course up to the edge of the glass as far as that runs. */
function sideHead(kit: Kit, { a, b }: WallSegment): void {
  const { foot: [footZ, low], head: [headZ, high] } = WALLACE_SIDE_CLIMB;
  const cut = (z: number): P2 => [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]), z];
  const [foot, head] = [cut(footZ), cut(headZ)];
  const fromPark = a[1] < b[1];
  kit.add(fromPark ? wedgeWall(foot, head, SIDE_Y, low, high, OUTER_WALL) : wedgeWall(head, foot, SIDE_Y, high, low, OUTER_WALL), palette.limestone, at(0, 0, 0));
  kit.add(UNIT_BOX, palette.limestone, fromPark ? wallAlong(head, b, SIDE_Y, WALLACE_ROOF_Y, OUTER_WALL) : wallAlong(a, head, SIDE_Y, WALLACE_ROOF_Y, OUTER_WALL));
  const { north, south, course } = WALLACE_STRIPS;
  kit.add(UNIT_BOX, palette.limestone, fromPark ? wallAlong(head, cut(north), WALLACE_ROOF_Y, high, course) : wallAlong(cut(south), head, WALLACE_ROOF_Y, high, course));
}

/** The park wall: whole up to the corners' foot, and over it between the two cut corners, each closed by a slant wall whose windows and cap are the roofs' (../roofscape/wallace-roofs.ts). */
function parkWall(kit: Kit, seg: WallSegment): void {
  const [north, south] = WALLACE_CORNERS;
  const ends = [north.park, south.park].map((x): P2 => [x, seg.a[1]]).sort((p, q) => (p[0] - q[0]) * (seg.b[0] - seg.a[0]));
  kit.add(UNIT_BOX, palette.limestone, segmentWall(seg, BASE_Y, WALLACE_CORNER_FOOT_Y, OUTER_WALL, OUTER_WALL));
  kit.add(UNIT_BOX, palette.limestone, wallAlong(ends[0] ?? seg.a, ends[1] ?? seg.b, WALLACE_CORNER_FOOT_Y, WALLACE_FACADE_TOP_Y, OUTER_WALL));
  for (const { side, park } of WALLACE_CORNERS) {
    const inside = side + Math.sign(park - side) * OUTER_WALL;
    const slant = ccw([[side, WALLACE_CORNER_Z], [park, seg.a[1]], [park, Z_IN_WEST], [inside, WALLACE_CORNER_Z]]);
    const head = ([x, z]: P2): V3 => [x, WALLACE_CORNER_HEAD.park + ((WALLACE_CORNER_HEAD.side - WALLACE_CORNER_HEAD.park) * (x - park)) / (side - park), z];
    kit.add(solidUnder(slant.map(head), WALLACE_CORNER_FOOT_Y), palette.limestone, at(0, 0, 0));
    kit.add(prism([[side, Z_IN_WEST], [inside, Z_IN_WEST], [inside, WALLACE_CORNER_Z], [side, WALLACE_CORNER_Z]], [], BASE_Y, WALLACE_CORNER_FOOT_Y), palette.limestone, at(0, 0, 0));
  }
}

function facades(kit: Kit): void {
  SEGMENTS.forEach((whole) => {
    // The side walls start at the cut corners.
    const cut = ([x, z]: P2): P2 => [x, Math.max(z, WALLACE_CORNER_Z)];
    const seg = isWestFace(whole) ? whole : { ...whole, a: cut(whole.a), b: cut(whole.b) };
    if (isWestFace(seg)) {
      parkWall(kit, seg);
      return;
    }
    if (isTower(seg)) {
      kit.add(UNIT_BOX, palette.limestone, segmentWall(seg, BASE_Y, TOWER_Y, OUTER_WALL, OUTER_WALL));
      kit.add(UNIT_BOX, palette.limestone, segmentCoping(seg, TOWER_Y, TOWER_Y + 0.3, OUTER_WALL, 0.15));
      return;
    }
    // The library wall runs a→b with its front to the left; the south face runs north to south with the park to its west.
    if (isSouthFace(seg)) kit.add(SOUTH_FACE, palette.limestone, libraryWallOn(seg.b, seg.a, BASE_Y));
    else kit.add(UNIT_BOX, palette.limestone, segmentWall(seg, BASE_Y, SIDE_Y, OUTER_WALL, OUTER_WALL));
    sideHead(kit, seg);
  });
  // The tower's two inner sides above the roofs: on its own side of the line X −141.2 and of the Rockefeller wall.
  kit.add(UNIT_BOX, palette.limestone, wallAlong([-141.2, -104.7], [-141.2, -97.2], WALLACE_ROOF_Y, TOWER_Y + 0.3, 0.8));
  kit.add(UNIT_BOX, palette.limestone, wallAlong([-141.2, -97.2], [-151.6, -97.2], WALLACE_ROOF_Y, TOWER_Y + 0.3, 0.8));
}

function galleries(kit: Kit): void {
  const box: readonly [number, number, number, number] = [-140.0, Z_IN_WEST, X_IN_NORTH, -96.0];
  clipEdges(sharedEdges(WALLACE_MAIN_ROOMS), box).forEach((edge) => {
    const underMezzanine = Math.max(edge.a[1], edge.b[1]) < -147.5;
    const y1 = underMezzanine ? WALLACE_MEZZANINE_Y - 0.5 : WALLACE_SECOND_Y - SLAB;
    for (const m of partitionBoxes(edge, { y0: MAIN_FLOOR_Y, y1, openingHeight: 3.4 })) kit.add(UNIT_BOX, palette.plaster, m);
  });
  clipEdges(sharedEdges(WALLACE_UPPER_ROOMS), box).forEach((edge) => {
    for (const m of partitionBoxes(edge, { y0: WALLACE_SECOND_Y, y1: WALLACE_ROOF_Y - SLAB, openingHeight: 3.6 })) kit.add(UNIT_BOX, palette.plaster, m);
  });
}

function roof(kit: Kit): void {
  const roofOutline: P2[] = WALLACE_INNER.map((p) => [p[0], Math.max(p[1], WALLACE_ROOF_WEST_Z)] as P2);
  const holes = ROOF_LIGHTS.map(([x0, z0, x1, z1]): P2[] => [
    [x0 + 0.2, z0 + 0.2],
    [x1 - 0.2, z0 + 0.2],
    [x1 - 0.2, z1 - 0.2],
    [x0 + 0.2, z1 - 0.2],
  ]);
  kit.add(prism(roofOutline, holes, WALLACE_ROOF_Y - SLAB, WALLACE_ROOF_Y), mat.roof, at(0, 0, 0));
  // The tower's roof.
  kit.add(UNIT_BOX, palette.limestone, boxAt([-151.6 + OUTER_WALL, TOWER_Y - 0.5, -104.7 + OUTER_WALL], [-141.2, TOWER_Y, -97.2]));
  roofed(kit, 'wallace', wallaceRoofs);
}

export const wallaceSteps: readonly StepDef[] = [
  { id: 'wallace-structure', chapter: CHAPTER, year: YEAR, title: 'Wallace Wing floors', detail: 'Footings and floor plates for four floors in the south-west corner: ground, main, a mezzanine behind the park face, and second.', build: structure },
  { id: 'wallace-facades', chapter: CHAPTER, year: YEAR, title: 'Limestone faces on the park', detail: 'The Wallace Wing closed in 2025 and is being replaced by the Tang Wing; it is shown as it stood from 1987, with a tall stone block at its south-east corner.', build: facades },
  { id: 'wallace-galleries', chapter: CHAPTER, year: YEAR, title: 'Galleries for modern art', detail: 'Gallery walls on the main and second floors (map galleries 900 to 925), and the tall mezzanine gallery under the glass to the park.', build: galleries },
  { id: 'wallace-roof', chapter: CHAPTER, year: YEAR, title: 'Wallace Wing roofs', detail: 'A roof over the second floor with openings for its laylights, a raised deck with two long monitors, and the slopes that climb to the roof garden.', build: roof },
];
