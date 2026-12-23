/**
 * Where the park's trees stand within the site (history.md section 1, `site-trees-park`): OpenStreetMap's tree nodes in the park ([S1]) plus a seeded scatter
 * in its wooded and open parts, kept clear of the building, the paths and the sight lines of the three ref-park-* photographs, so the facades stay visible
 * from those cameras. Only places: ./park.ts plants them, and the worker that grows what lies round the site reads them too (src/planting/grow.ts).
 */
import { PARK_KINDS, PARK_TREE_HEIGHT, topOf } from '../../planting/kinds.js';
import type { PlantedShape } from '../../planting/plants.js';
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../frame.js';
import { footprintClearance } from './footprint.js';
import type { Point } from './footprint.js';
import { terrainY, zoneAt } from './ground.js';
import { EAST_DRIVE, FOOTPATHS, NEEDLE, OUTCROPS, TRANSVERSE, polylineDistance, segmentDistance } from './path-lines.js';
import { seeded } from './random.js';

/** OpenStreetMap's tree nodes in the park within the site (world frame, 1 cm), not counting the plaza's 52 allée trees. */
const OSM_TREES: readonly Point[] = [
  [179.24, 20.17], [168.1, -10.33], [181.22, -56.06], [77.89, -235.89], [83.96, -242.98], [81.52, -248.16], [76.34, -254.86], [61.6, -239.36], [66.28, -224.04],
  [53.23, -230.77], [58.49, -225.13], [45.46, -241.33], [23.11, -233.44], [23.07, -246.27], [6.89, -257.01], [14.36, -259.92], [2.35, -250.22], [-3.37, -232.61],
  [-27.24, -231.31], [140.72, -258.02], [136.46, -237.18], [158.18, -235.47], [155.73, -220.48], [158.91, -227.88], [180.13, -213.73], [174.62, -210.9],
  [103.56, -240.22], [99.78, -246.23], [99.85, -255.41], [111.51, -253.42], [116.32, -255.87], [179.35, -205.63], [29.85, -222.52], [34.13, -220.28],
  [41.19, -220.48], [-34.21, -254.6], [-22.87, -247.71], [-22.4, -238.17], [-36.42, -221.14], [121.44, -235.82], [120.77, -244.09], [-168.82, -69.94],
  [-179.83, -49.33], [-173.6, -36.73], [-41.38, -162.42], [-44.46, -147.51], [-58.34, -179.94], [75.66, -163.94], [37.09, -145.12], [41.38, -153.19],
  [39.86, -162.45], [63.58, -171.74], [153.89, -163.33],
];

/** Where the seeded scatter goes: a polygon and the mean spacing of its trees (E, from the 2018 orthophoto). */
const GROVES: readonly { readonly polygon: readonly Point[]; readonly spacing: number }[] = [
  // The wood south-west of the building (OSM natural=wood 1424812139), thick along the avenue's park edge.
  { polygon: [[-200, -30], [-186, -40], [-170, -60], [-163, -95], [-170, -150], [-185, -175], [-200, -185]], spacing: 9 },
  // Between the south-west corner and East Drive.
  { polygon: [[-150, -170], [-100, -185], [-130, -205], [-170, -215], [-200, -222], [-200, -190]], spacing: 13 },
  // North and north-east of the American Wing, past the path.
  { polygon: [[172, -95], [200, -80], [200, -200], [182, -200], [176, -160], [170, -125]], spacing: 11 },
  // The planted island inside the garage drive's loop (orthophoto 2018).
  { polygon: [[-178, -22], [-165.5, -22], [-165.5, 14], [-178, 14]], spacing: 8 },
  // The park north of the building, east of the transverse road.
  { polygon: [[190, 18], [200, 18], [200, -60], [196, -40]], spacing: 9 },
  // West of the building beyond East Drive: open lawns with clumps.
  { polygon: [[-190, -232], [190, -232], [190, -260], [-190, -260]], spacing: 22 },
  // Between the building and East Drive, west of the Kravis and Wallace wings and the American Wing.
  { polygon: [[-125, -163], [-35, -168], [-35, -185], [-125, -182]], spacing: 16 },
  { polygon: [[40, -165], [140, -165], [140, -195], [40, -195]], spacing: 18 },
];

/** Sight lines of the park photographs (exterior-images.md #6, #7 and #8): no tree within `clear` metres of the segment camera → target. */
const SIGHT_LINES: readonly { readonly from: Point; readonly to: Point; readonly clear: number }[] = [
  { from: [-200, -92], to: [-151.6, -68], clear: 9 },
  { from: [175, -140], to: [140, -125], clear: 9 },
  { from: [230, -110], to: [153, -72], clear: 6 },
];

function insidePolygon(polygon: readonly Point[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, zi] = polygon[i] ?? [0, 0];
    const [xj, zj] = polygon[j] ?? [0, 0];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Whether a tree of crown radius `r` may stand at p: in the park, off the paths, clear of the building, the outcrops and the sight lines, and with its
 * crown's box inside the site (a turned crown's box reaches √2 r).
 */
function open(p: Point, r: number): boolean {
  const [x, z] = p;
  const box = r * Math.SQRT2 + 1.3;
  if (x < SITE_MIN_X + box || x > SITE_MAX_X - box || z < SITE_MIN_Z + box) return false;
  const zone = zoneAt(x, z);
  if (zone !== 'park' && zone !== 'islandSouth') return false;
  if (footprintClearance(x, z) < r + 2) return false;
  if (polylineDistance(p, EAST_DRIVE) < 6.5 || polylineDistance(p, TRANSVERSE) < 10) return false;
  if (FOOTPATHS.some((line) => polylineDistance(p, line) < 3.5)) return false;
  if (Math.hypot(x - NEEDLE.x, z - NEEDLE.z) < NEEDLE.terrace + 1 + r * 0.6) return false;
  if (OUTCROPS.some((o) => Math.hypot(x - o.x, z - o.z) < Math.max(o.sx, o.sz) / 2 + 1.5)) return false;
  return !SIGHT_LINES.some((s) => segmentDistance(p, s.from, s.to) < s.clear + r * 0.5);
}

/** A tree's draw picks one of six numbers, its habit and its leaves' colour with it. */
const VARIANTS = 6;

export interface PlacedTree {
  readonly x: number;
  readonly z: number;
  readonly scale: number;
  readonly yaw: number;
  readonly variant: number;
}

function scatter(): PlacedTree[] {
  const random = seeded(1872);
  const placed: PlacedTree[] = [];
  const far = (x: number, z: number, d: number): boolean => placed.every((t) => Math.hypot(t.x - x, t.z - z) >= d);
  // Each candidate draws its size first, so the clearance tests use its own crown.
  const tryAdd = (x: number, z: number, spacing: number): void => {
    const scale = 0.7 + 0.65 * random();
    const yaw = random() * Math.PI * 2;
    const variant = Math.floor(random() * VARIANTS);
    const radius = (PARK_TREE_HEIGHT * 0.8 * scale) / 2;
    if (open([x, z], radius) && far(x, z, spacing)) placed.push({ x, z, scale, yaw, variant });
  };
  for (const [x, z] of OSM_TREES) tryAdd(x, z, 5);
  for (const grove of GROVES) {
    const xs = grove.polygon.map((p) => p[0]);
    const zs = grove.polygon.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    const tries = Math.ceil(((x1 - x0) * (z1 - z0)) / (grove.spacing * grove.spacing)) * 3;
    for (let k = 0; k < tries; k += 1) {
      const x = x0 + (x1 - x0) * random();
      const z = z0 + (z1 - z0) * random();
      if (insidePolygon(grove.polygon, x, z)) tryAdd(x, z, grove.spacing * 0.8);
    }
  }
  return placed;
}

/** The park's trees, placed once. */
export const PARK_TREES: readonly PlacedTree[] = scatter();

/** No tree rises over this level: the floor picker cuts the roof garden at 27.4 m, and one tree over the cut would hide every other of its shape. */
const CLEAR_Y = 27.3;
const TOPS = PARK_KINDS.map(topOf);

/** The same trees as plants of src/planting/kinds.ts: their feet a little into the ground, their colours by turns deeper, yellower and as they come. */
export const PARK_PLANTS: readonly PlantedShape[] = PARK_TREES.map((t, k) => {
  const light = 1 + 0.12 * Math.sin(k * 2.4);
  const warm = ([0, 0.16, -0.14] as const)[t.variant % 3] ?? 0;
  const [y, shape] = [terrainY(zoneAt(t.x, t.z), t.x, t.z) - 0.15, (t.variant + (t.variant > 2 ? 1 : 0)) % PARK_KINDS.length];
  return { x: t.x, y, z: t.z, scale: Math.min(t.scale, (CLEAR_Y - y) / (TOPS[shape] ?? 1)), yaw: t.yaw, shape, tint: [light * (1 + 0.9 * warm), light * (1 + 0.3 * warm), light * (1 - 0.5 * warm)] };
});
