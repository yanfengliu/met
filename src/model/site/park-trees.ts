/**
 * Where the park's trees stand within the site (history.md section 1, `site-trees-park`): those the photograph from the air shows (./park-seen.ts), then
 * OpenStreetMap's tree nodes in the park ([S1]) and a seeded scatter in its wooded and open parts, kept clear of the building, the paths and the views of the
 * three ref-park-* photographs, so the facades stay visible from those cameras. Only places: ./park.ts plants them, and the worker that grows what lies round
 * the site reads them too (src/planting/grow.ts).
 */
import { ELM, MAPLE, OAK, OPEN, PARK_ACROSS, PARK_TOPS, PINE, SHRUB } from '../../planting/park-kinds.js';
import { TONES, shaded, tintOf, toneFor } from '../../planting/park-tones.js';
import type { PlantedShape } from '../../planting/plants.js';
import type { Rgb } from '../../planting/crown.js';
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../frame.js';
import { footprintRoom } from './footprint.js';
import type { Point } from './footprint.js';
import { terrainY, zoneAt } from './ground.js';
import { SEEN } from './park-seen.js';
import { EAST_DRIVE, EAST_DRIVE_WIDTH, FOOTPATHS, FOOTPATH_WIDTH, NEEDLE, OUTCROPS, TRANSVERSE, polylineDistance } from './path-lines.js';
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

/** Where the seeded scatter goes, outside what the photograph shows: a polygon and how close its crowns stand, 1 where their edges just meet (E, from the photograph's edges and the 2018 orthophoto). */
const GROVES: readonly { readonly polygon: readonly Point[]; readonly close: number }[] = [
  // The wood south-west of the building (OSM natural=wood 1424812139), thick along the avenue's park edge.
  { polygon: [[-200, -30], [-186, -40], [-170, -60], [-163, -95], [-170, -150], [-185, -175], [-208, -185], [-208, -30]], close: 0.76 },
  // Between the south-west corner and East Drive.
  { polygon: [[-150, -170], [-100, -185], [-130, -205], [-170, -215], [-208, -222], [-208, -190]], close: 0.86 },
  // North and north-east of the American Wing, past the path.
  { polygon: [[172, -95], [194, -80], [194, -200], [182, -200], [176, -160], [170, -125]], close: 0.92 },
  // The planted island inside the garage drive's loop (orthophoto 2018).
  { polygon: [[-178, -22], [-165.5, -22], [-165.5, 14], [-178, 14]], close: 0.8 },
  // The park north of the building, east of the transverse road.
  { polygon: [[190, 18], [200, 18], [200, -60], [196, -40]], close: 0.8 },
  // West of the building beyond East Drive: a wood of old trees, crown to crown as far as the Great Lawn, open lawn between it and the drive.
  { polygon: [[-208, -232], [-90, -230], [-90, -254], [-208, -254]], close: 0.8 },
  { polygon: [[-90, -247], [60, -240], [60, -254], [-90, -254]], close: 0.8 },
  { polygon: [[60, -221], [192, -212], [192, -254], [60, -254]], close: 0.82 },
];

/** The views of the park photographs (exterior-images.md #6, #7 and #8) as the page takes them (src/viewer/presets.ts): the camera and what it looks at. The scatter leaves each open, the wider the farther off. */
const VIEWS: readonly { readonly from: Point; readonly to: Point }[] = [
  { from: [-207, -104], to: [-151.6, -96.7] },
  { from: [163.2, -144], to: [144.3, -98.7] },
  { from: [178, -118], to: [145, -68] },
];
/** Room on either side of a view's middle at the camera, metres, and what it gains with every metre from it. */
const VIEW_ROOM = 3;
const VIEW_WIDENS = 0.3;

function insidePolygon(polygon: readonly Point[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, zi] = polygon[i] ?? [0, 0];
    const [xj, zj] = polygon[j] ?? [0, 0];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether a crown of radius `r` at (x, z) stands in one of the photographs' views. */
function inView(x: number, z: number, r: number): boolean {
  return VIEWS.some(({ from, to }) => {
    const [ex, ez] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(ex, ez);
    const along = ((x - from[0]) * ex + (z - from[1]) * ez) / long;
    const off = Math.abs((x - from[0]) * ez - (z - from[1]) * ex) / long;
    return along > -r - 1 && along < long + r && off < r + VIEW_ROOM + VIEW_WIDENS * Math.max(0, along);
  });
}

/** A trunk stands this far from the middle of a path and of the drive, metres; a bush keeps its leaves off them. */
const OFF_PATH = FOOTPATH_WIDTH / 2 + 1.2;
const OFF_DRIVE = EAST_DRIVE_WIDTH / 2 + 1.5;

/** Whether the box of a crown of radius `r` stays inside the site however the crown is turned: it reaches √2 r. */
const turns = (x: number, z: number, r: number): boolean => {
  const box = r * Math.SQRT2 + 1.3;
  return x >= SITE_MIN_X + box && x <= SITE_MAX_X - box && z >= SITE_MIN_Z + box;
};

/** Whether a tree of `kind` and crown radius `r` may stand at p: in the park, off the paths, clear of the building, the outcrops and the photographs' views, and with its crown's box inside the site. */
function open(p: Point, r: number, kind: number): boolean {
  const [x, z] = p;
  if (!turns(x, z, r)) return false;
  const zone = zoneAt(x, z);
  if (zone !== 'park' && zone !== 'islandSouth') return false;
  if (Math.hypot(x - NEEDLE.x, z - NEEDLE.z) < NEEDLE.terrace + 1 + r * 0.6) return false;
  if (OUTCROPS.some((o) => Math.hypot(x - o.x, z - o.z) < Math.max(o.sx, o.sz) / 2 + 1.5)) return false;
  if (inView(x, z, r) || footprintRoom(x, z) < r + 0.6) return false;
  const bush = kind === SHRUB ? r - 0.8 : 0;
  if (polylineDistance(p, EAST_DRIVE) < OFF_DRIVE + bush || polylineDistance(p, TRANSVERSE) < 10) return false;
  return FOOTPATHS.every((line) => polylineDistance(p, line) >= OFF_PATH + bush);
}

export interface PlacedTree {
  readonly x: number;
  readonly z: number;
  /** Which of the park's kinds it is (src/planting/park-kinds.ts). */
  readonly kind: number;
  /** Its crown's breadth and its height, metres. */
  readonly across: number;
  readonly tall: number;
  readonly yaw: number;
  readonly tone: Rgb;
}

/** What the scatter plants, the usual kinds more than once, and between what sizes: breadth, then height, metres. */
const MIXED = [OAK, ELM, MAPLE, OAK, SHRUB, ELM, OAK, MAPLE, OPEN, ELM, SHRUB, MAPLE, PINE, OAK] as const;
const SIZES: Readonly<Record<number, readonly [narrow: number, broad: number, low: number, high: number]>> = {
  [ELM]: [11, 18, 14.5, 21.5], [MAPLE]: [7.5, 13, 11.5, 20], [OAK]: [11.5, 19.5, 13, 21], [PINE]: [8, 12, 14, 21], [OPEN]: [8, 14, 8.5, 17], [SHRUB]: [3.4, 7, 2.2, 5.2],
};

function scatter(): PlacedTree[] {
  const random = seeded(1872);
  const placed: PlacedTree[] = SEEN.map(([x, z, kind, across, tall, tone, light = 1]) => {
    const [r, g, b] = TONES[tone];
    // The broadest and those by the site's edge stand at a quarter turn, their boxes no wider than they are: the floor view takes a piece 30 m across for ground.
    const quarter = across > 20 || !turns(x, z, across / 2);
    const turn = 4 * random();
    return { x, z, kind, across, tall, yaw: ((quarter ? Math.round(turn) : turn) * Math.PI) / 2, tone: shaded([r * light, g * light, b * light], random(), random()) };
  });
  // Each candidate draws its kind and size first, so the clearance tests use its own crown.
  const tryAdd = (x: number, z: number, close: number): void => {
    const kind = MIXED[Math.floor(random() * MIXED.length)] ?? OAK;
    const [narrow, broad, low, high] = SIZES[kind] ?? [8, 12, 10, 16];
    const size = random();
    const across = narrow + (broad - narrow) * (0.75 * size + 0.25 * random());
    const tall = low + (high - low) * (0.6 * size + 0.4 * random());
    const tree = { x, z, kind, across, tall, yaw: random() * Math.PI * 2, tone: toneFor(kind, random(), random(), random()) };
    const near = (t: PlacedTree): boolean => {
      const low_ = kind === SHRUB || t.kind === SHRUB;
      // Bushes grow in under a crown's edge.
      const apart = (low_ && kind !== t.kind ? 0.3 : 0.5 * close) * (t.across + across);
      return (t.x - x) ** 2 + (t.z - z) ** 2 < apart ** 2;
    };
    // Its neighbours first: the paths take far longer to ask, and this runs on the page's own thread.
    if (!placed.some(near) && open([x, z], across / 2, kind)) placed.push(tree);
  };
  for (const [x, z] of OSM_TREES) tryAdd(x, z, 0.75);
  for (const { polygon, close } of GROVES) {
    const [xs, zs] = [polygon.map((p) => p[0]), polygon.map((p) => p[1])];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const tries = Math.ceil(((x1 - x0) * (z1 - z0)) / 11);
    for (let k = 0; k < tries; k += 1) {
      const [x, z] = [x0 + (x1 - x0) * random(), z0 + (z1 - z0) * random()];
      if (insidePolygon(polygon, x, z)) tryAdd(x, z, close);
    }
  }
  return placed;
}

/** The park's trees, placed once. */
export const PARK_TREES: readonly PlacedTree[] = scatter();

/** No tree rises over this level: the floor picker cuts the roof garden at 27.4 m, and one tree over the cut would hide every other of its shape. */
const CLEAR_Y = 27.3;

/** The same trees as plants of src/planting/park-kinds.ts, their feet a little into the ground. */
export const PARK_PLANTS: readonly PlantedShape[] = PARK_TREES.map(({ x, z, kind, across, tall, yaw, tone }) => {
  const y = terrainY(zoneAt(x, z), x, z) - 0.15;
  const scale = Math.min(tall, CLEAR_Y - y) / (PARK_TOPS[kind] ?? 1);
  return { x, y, z, scale, wide: across / (PARK_ACROSS[kind] ?? across) / scale, yaw, shape: kind, tint: tintOf(tone) };
});
