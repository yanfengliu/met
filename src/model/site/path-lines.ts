/**
 * The centrelines and widths of the park's drive, transverse road and footpaths within the site: OpenStreetMap ways (exterior.md [S1]; extract of 2026-10-11)
 * in the world frame, rounded to 1 m and run through in curves; widths are estimates (E) from the 2018 orthophoto ([S5]). Only lines and places: ./paths.ts
 * lays the strips, and src/planting/land-map.ts draws the same lines into the map the lawns read.
 */
import { SITE_MAX_X } from '../frame.js';
import type { Point } from './footprint.js';

type Line = readonly Point[];

/** A smooth line through every point given (Catmull-Rom), with a point about every `every` metres: people walk no corners. */
export function curved(line: Line, every = 3): Point[] {
  const out: Point[] = [];
  const at = (k: number): Point => line[Math.min(line.length - 1, Math.max(0, k))] ?? [0, 0];
  for (let k = 0; k + 1 < line.length; k += 1) {
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    const parts = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / every));
    // Tangents no longer than this stretch, or a short one next to a long one would loop.
    const long = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const tangent = (p: Point, q: Point): Point => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [((q[0] - p[0]) / l) * long, ((q[1] - p[1]) / l) * long];
    };
    const [m, n] = [tangent(a, c), tangent(b, d)];
    for (let s = 0; s < parts; s += 1) {
      const t = s / parts;
      const [h, i, j, l] = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
      out.push([h * b[0] + i * m[0] + j * c[0] + l * n[0], h * b[1] + i * m[1] + j * c[1] + l * n[1]]);
    }
  }
  out.push(at(line.length - 1));
  return out;
}

/** The square of the distance from a point to the stretch a to b. */
function segmentSquare(p: Point, a: Point, b: Point): number {
  const ex = b[0] - a[0];
  const ez = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / (ex * ex + ez * ez || 1)));
  const dx = p[0] - (a[0] + t * ex);
  const dz = p[1] - (a[1] + t * ez);
  return dx * dx + dz * dz;
}

/** How far a point lies from the stretch a to b, and from a whole line, metres. */
export const segmentDistance = (p: Point, a: Point, b: Point): number => Math.sqrt(segmentSquare(p, a, b));

export function polylineDistance(p: Point, line: readonly Point[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (let k = 1; k < line.length; k += 1) best = Math.min(best, segmentSquare(p, line[k - 1] ?? p, line[k] ?? p));
  return Math.sqrt(best);
}

/**
 * East Drive (OSM 46613691, 1081021577, 1081021576). In the photograph from the air (exterior-images.md #74) it is 12 m from edge to edge, and OSM's line runs
 * along the white line between its two dark lanes, 2.8 m on the museum's side of its middle.
 */
export const DRIVE_WEST = 2.8;
export const EAST_DRIVE: Line = beside(curved([
  [-255, -228], [-212, -229], [-194, -227], [-174, -224], [-152, -218], [-126, -210], [-109, -206], [-92, -203], [-71, -200], [-51, -199], [-30, -199], [-8, -200], [4, -202],
  [36, -207], [56, -208], [89, -208], [114, -207], [133, -205], [151, -201], [167, -195], [180, -187], [194, -178], [210, -166], [225, -152],
]), DRIVE_WEST);
export const EAST_DRIVE_WIDTH = 12;

/**
 * The 86th Street transverse road from 84th Street (OSM 489090277), from the sidewalk's park edge north-west, about 12 m wide (orthophoto).
 * Its line is moved 3 m east of the OSM way so that the footway along its west side (OSM 739699911) fits between it and the north drive's fence (E).
 * It begins under the sidewalk, so that its slanting end is cut square along the park's edge.
 */
export const TRANSVERSE: Line = curved([[168.7, 27], [170.5, 21.45], [175, 7], [182, -11], [187, -23], [192, -35], [197, -46], [200, -53], [205, -62], [210, -71]]);
export const TRANSVERSE_WIDTH = 12;
/** Footpaths are about 4 m wide. */
export const FOOTPATH_WIDTH = 4;

/** The line `by` metres to the left of someone who walks along `line`. */
export function beside(line: Line, by: number): Point[] {
  return line.map((p, k): Point => {
    const [a, b] = [line[Math.max(0, k - 1)] ?? p, line[Math.min(line.length - 1, k + 1)] ?? p];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + ((b[1] - a[1]) / l) * by, p[1] - ((b[0] - a[0]) / l) * by];
  });
}

/** The kerb along the transverse's west side (E), from the avenue to the site's edge, and the footway beside it, to where the two part near Z −50. */
export const ROAD_KERB = 0.2;
export const TRANSVERSE_KERB: Line = beside(TRANSVERSE, TRANSVERSE_WIDTH / 2 + ROAD_KERB / 2).filter(([x, z]) => x < SITE_MAX_X - 1 && z < 21);
const FOOTWAY: Line = beside(TRANSVERSE, TRANSVERSE_WIDTH / 2 + ROAD_KERB + FOOTPATH_WIDTH / 2).filter(([, z]) => z > -50 && z < 6);

/**
 * Footpaths (OSM highway=footway and steps in the park). A path that leaves the site has its next points past the edge here too, the same as in
 * src/planting/land.ts, so that both draw one curve and the paving meets on the edge.
 */
export const FOOTPATHS: readonly Line[] = ([
  // 37183215: west of the building, between it and East Drive.
  [[-127, -184], [-109, -185], [-96, -180], [-84, -174], [-70, -172], [-57, -173], [-45, -178], [-37, -182], [-27, -186], [-15, -191], [-1, -195], [14, -196], [28, -195], [40, -193], [55, -187]],
  // 739699911: from 84th Street along the transverse and round the American Wing to the west side. At its mouth the road and the north drive's wall leave
  // 1.5 m between them, and the footway lies under the road's edge.
  [[165.5, 21.45], [165.5, 13.5], ...FOOTWAY, [190, -58], [189, -67], [187, -81], [182, -100], [177, -113], [172, -125], [168, -133], [167, -140], [166, -149], [167, -158], [169, -170], [169, -174], [162, -176], [154, -174], [139, -169], [129, -167], [110, -167], [97, -170], [86, -174], [76, -178], [62, -184], [55, -187]],
  // 332132154: from 79th Street north-west to the building's south-west corner.
  [[-236, -4], [-222, -26], [-200, -44], [-196, -53], [-195, -62], [-193, -76], [-192, -85], [-188, -94], [-182, -103], [-176, -114], [-171, -129], [-166, -147], [-161, -158], [-155, -165]],
  // 104910782 Wallach Walk, its east end.
  [[-192, -85], [-200, -88], [-226, -98], [-256, -112]],
  // 318474842, 318474843 Greywacke Arch, 33890613.
  [[-155, -165], [-141, -177], [-127, -184], [-124, -196], [-122, -203], [-118, -219], [-115, -226], [-113, -234], [-107, -251], [-104, -260], [-108, -286], [-120, -306]],
  // 318474841, 893417435.
  [[-79, -172], [-72, -183], [-66, -191], [-61, -199]],
  [[-84, -143], [-84, -174]],
  // 179685273 and the steps 429887440/445 by Cleopatra's Needle, each run on 3 m to the paved ground round it.
  [[-55, -237.5], [-53, -240], [-48, -246], [-42, -249], [-31, -252], [-23, -258], [-13, -259], [-5, -260], [10, -284], [40, -296]],
  [[-86, -302], [-74, -286], [-68, -260], [-66, -253], [-64, -243], [-63, -239]],
  // 39991944, the paths beyond East Drive near the site's west edge. Points past Z −260 are filler, to where the paths of src/planting/land.ts meet them;
  // the second runs 9 m further west in OSM, to an end in the grass that is left out.
  [[-200, -280], [-160, -274], [-133, -260], [-125, -258], [-117, -255], [-107, -251], [-100, -250], [-80, -258], [-72, -270], [-74, -286]],
  [[190, -302], [172, -276], [163, -251], [173, -243], [182, -235], [187, -225], [187, -215], [186, -207], [184, -198], [180, -187], [177, -180], [169, -174]],
  [[177, -180], [183, -179], [194, -171], [200, -165], [210, -161], [222, -154]],
] satisfies Point[][]).map((line) => curved(line));
/**
 * Cleopatra's Needle (surroundings.md, OSM way 179685272) and the court round it, which the paths above run up to: a regular octagon in the photograph from the
 * air (exterior-images.md #74), its corners 14 m from the middle, the first of them `turn` radians from +X toward +Z; within a border 2.9 m wide its field is
 * brick, cut in four by pale bands from the corners of the monument's steps.
 */
export const NEEDLE = { x: -60.49, z: -229.33, terrace: 14, border: 2.9, turn: 0.15 } as const;

/** Outcrops: centre, plan size (x, z), height and yaw. The big sheet north of the American Wing and a few smaller ones beside it, two on the Needle's knoll ([S5], E): ./rocks.ts. */
export const OUTCROPS: readonly { x: number; z: number; sx: number; sz: number; h: number; yaw: number }[] = [
  { x: 150.5, z: -133.5, sx: 14, sz: 10, h: 2.4, yaw: 0.35 },
  { x: 147, z: -125.6, sx: 7.6, sz: 5.4, h: 1.7, yaw: -0.4 },
  { x: 155, z: -141, sx: 6.6, sz: 5, h: 1.3, yaw: 1.1 },
  { x: 157.6, z: -127.4, sx: 4.4, sz: 3.3, h: 1, yaw: 2.2 },
  { x: 176, z: -152, sx: 6.6, sz: 4.4, h: 1.4, yaw: 0.8 },
  { x: -43.5, z: -222.5, sx: 8.6, sz: 5.6, h: 1.6, yaw: -0.6 },
  { x: -80, z: -239, sx: 5.6, sz: 4, h: 1.2, yaw: 0.9 },
];
