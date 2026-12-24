/**
 * Plan and section of the Robert Lehman Wing (1975), in world metres.
 * Plan: the Met floor map (docs/research/interior.md, "The Robert Lehman Wing court and the Vaux facade"; map features shifted by MAP_Z), checked
 * against the 2018 orthophoto (docs/research/exterior-images.md #9), where the pyramid's apex sits at X −0.4, Z −150.7 and the inner
 * octagon, the glazed gallery ring and the skylight strip along the 1880 front all fall on these lines within about 0.5 m.
 * Section: tagged E (estimates). The eave and apex come from a camera fit to photo P9 (int-lehman-pyramid-up) on the octagon's corners, the eave
 * lines, the apex and seven purlins of the narrow face the camera faces: the pyramid rises 11.1 m (10.3–11.2 m over every fit) over its eave;
 * the eave's height scales with the lens, and the photo's EXIF (Samsung SGH-T959, 3.79 mm, about 2,430 px) puts it 17.1 m over the camera,
 * which stands 1.5 m over the court floor at its south end, tilted 29.5° north. The gallery ring's ceiling slopes up toward the court in the 2011 gallery
 * photograph (interior-images.md #30), and the orthophoto shows it glazed (exterior-images.md #9).
 */
import { GROUND_FLOOR_Y, LEHMAN_PYRAMID_APEX_Y, MAIN_FLOOR_Y, WEST_FACE_Z_CORE } from '../frame.js';
import { LEHMAN_BLOCK, MAP_Z, OUTER_WALL } from './blocks.js';
import { ccw, clipHalfPlane, contains, distanceToEdges, inset, type P2 } from './poly.js';

/** Court centre: the map's court 963 (0, −147.68) on the world frame. */
export const COURT_X = 0;
export const COURT_Z = -147.685 + MAP_Z;
/** Court octagon: a square turned 45° with clipped corners; flats at ±11.58 from the centre, each 4.30 m long (map gallery 963). */
export const COURT_R = 11.58;
export const COURT_CLIP = 2.15;

/** E: main-floor gallery roofs (the period rooms' flat roof, slab top). */
export const LEHMAN_ROOF_Y = 12.0;
/** E: parapet top of the outer walls. */
export const LEHMAN_PARAPET_Y = 12.8;
/** E: low edge of the glazed ceiling over the gallery ring (galleries 961 and 962), on the outer ring wall. */
export const LEHMAN_BAND_LOW_Y = 11.5;
/** E: top of the inner ring wall, where the pyramid starts (P9 fit). */
export const LEHMAN_EAVE_Y = 16.3;
/** Apex of the pyramid (frame.ts, refined from the P9 fit). */
export const LEHMAN_APEX_Y = LEHMAN_PYRAMID_APEX_Y;
/** Ground-floor slab: top at the court floor, 0.6 m deep; footings 1 m under it. */
export const LEHMAN_SLAB_BOTTOM_Y = GROUND_FLOOR_Y - 0.6;
export const LEHMAN_FOOTING_BOTTOM_Y = LEHMAN_SLAB_BOTTOM_Y - 1.0;
/** Main-floor plate: top at the main floor, 0.6 m deep. */
export const MAIN_SLAB = 0.6;

export const INNER_RING_THICKNESS = 0.7;
export const OUTER_RING_THICKNESS = 0.6;

const c = COURT_CLIP;
const R = COURT_R;
const z0 = COURT_Z;

/** The court octagon, counter-clockwise from the north flat's west end (+X north, +Z east). */
export const COURT_OCTAGON: readonly P2[] = [
  [R, z0 - c],
  [R, z0 + c],
  [c, z0 + R],
  [-c, z0 + R],
  [-R, z0 + c],
  [-R, z0 - c],
  [-c, z0 - R],
  [c, z0 - R],
];

/** The inner ring wall's outer face: the octagon pushed out by the wall. */
export const COURT_OCTAGON_OUT: readonly P2[] = inset(COURT_OCTAGON, COURT_OCTAGON.map(() => -INNER_RING_THICKNESS));

/** The Lehman block as a counter-clockwise outline, and the index of its edge on the 1880 front (no wall there). */
export const LEHMAN_OUTLINE: readonly P2[] = ccw(LEHMAN_BLOCK);
export const FRONT_EDGE = LEHMAN_OUTLINE.findIndex((a, i) => {
  const b = LEHMAN_OUTLINE[(i + 1) % LEHMAN_OUTLINE.length] ?? a;
  return Math.abs(a[1] + 138.3) < 1e-6 && Math.abs(b[1] + 138.3) < 1e-6;
});

/** Inner faces of the outer walls; the edge on the 1880 front stays on its line (floors run up to it). */
export const LEHMAN_INNER: readonly P2[] = inset(
  LEHMAN_OUTLINE,
  LEHMAN_OUTLINE.map((_, i) => (i === FRONT_EDGE ? 0 : OUTER_WALL)),
);

/**
 * The glazed gallery ring's low edge on the outer ring wall (map: the walls between galleries 961/962 and the period rooms, and the corridors at
 * X ±18.6), from its north end round the west to its south end.
 */
const OUTER_DIAGONAL = 170.42 - MAP_Z; // X − Z on the north-west outer ring wall (map (17.6, −152.82) to (3.65, −166.77))
const RING_SIDE_X = 18.62;
const RING_EAST_Z = -144.0 + MAP_Z;
const RING_WEST_Z = -166.77 + MAP_Z;
export const BAND_LOW: readonly P2[] = [
  [RING_SIDE_X, RING_EAST_Z],
  [RING_SIDE_X, RING_SIDE_X - OUTER_DIAGONAL],
  [OUTER_DIAGONAL + RING_WEST_Z, RING_WEST_Z],
  [-(OUTER_DIAGONAL + RING_WEST_Z), RING_WEST_Z],
  [-RING_SIDE_X, RING_SIDE_X - OUTER_DIAGONAL],
  [-RING_SIDE_X, RING_EAST_Z],
];

/** The glazed ring's high edge on the inner ring wall's outer face, matching BAND_LOW point for point. */
export const BAND_HIGH: readonly P2[] = [
  COURT_OCTAGON_OUT[1] ?? [0, 0],
  COURT_OCTAGON_OUT[0] ?? [0, 0],
  COURT_OCTAGON_OUT[7] ?? [0, 0],
  COURT_OCTAGON_OUT[6] ?? [0, 0],
  COURT_OCTAGON_OUT[5] ?? [0, 0],
  COURT_OCTAGON_OUT[4] ?? [0, 0],
];
/** The high edge sits this far under the inner ring wall's top. */
export const BAND_HIGH_Y = LEHMAN_EAVE_Y - 0.2;

/** Skylight strip along the 1880 front (orthophoto: Z −139.5 to the front, X ±15.5), between the link's inner walls. */
export const STRIP_WEST_Z = -139.6;
export const STRIP_HALF_X = 16.3 - OUTER_WALL;
/**
 * The strip's head, at the brick face of the 1880 front (core, Z −138.3), and its height there. E: over the front's arches, whose crowns stand at about
 * 14.2 m (core/vaux-arch.ts), and under its string course at 15.9 m (core/vaux-front.ts), on the brick between them. exterior-images.md #60 shows brick
 * over the crowns up to about 17.5 m, over this string course and the pyramid's eave; a head that high needs the court's east end built anew, which is
 * left (exterior.md section 9).
 */
export const STRIP_EAST_Z = WEST_FACE_Z_CORE;
export const STRIP_HEAD_Y = 15.6;

/** |X| where the inner ring wall's outer face crosses the strip's west edge, each side of the court's east tip. */
function ringCrossingX(): number {
  let best = 0;
  COURT_OCTAGON_OUT.forEach((a, i) => {
    const b = COURT_OCTAGON_OUT[(i + 1) % COURT_OCTAGON_OUT.length] ?? a;
    if (a[1] === b[1] || (a[1] - STRIP_WEST_Z) * (b[1] - STRIP_WEST_Z) > 0) return;
    const t = (STRIP_WEST_Z - a[1]) / (b[1] - a[1]);
    best = Math.max(best, Math.abs(a[0] + (b[0] - a[0]) * t));
  });
  return best;
}

/**
 * The court's east tip comes within 0.2 m of the 1880 front, so the inner ring wall that carries the pyramid's east eave stands across the strip's line.
 * The strip stops this far each side of the axis, clear of that wall, and a lead flat at its head closes the gap between the wall and the old front.
 */
export const STRIP_GAP_HALF_X = ringCrossingX() + 0.25;
const TIP_Z = Math.max(...COURT_OCTAGON_OUT.map((p) => p[1]));
const TIP_HALF_X = Math.max(...COURT_OCTAGON_OUT.filter((p) => Math.abs(p[1] - TIP_Z) < 1e-6).map((p) => Math.abs(p[0])));
export const STRIP_FLAT: readonly P2[] = [
  [STRIP_GAP_HALF_X, STRIP_WEST_Z],
  [STRIP_GAP_HALF_X, STRIP_EAST_Z],
  [-STRIP_GAP_HALF_X, STRIP_EAST_Z],
  [-STRIP_GAP_HALF_X, STRIP_WEST_Z],
  [-ringCrossingX(), STRIP_WEST_Z],
  [-TIP_HALF_X, TIP_Z],
  [TIP_HALF_X, TIP_Z],
  [ringCrossingX(), STRIP_WEST_Z],
];

const ROOF_BASE: readonly P2[] = clipHalfPlane(LEHMAN_INNER, (p) => p[1] - STRIP_WEST_Z);
const onStripEdge = (p: P2): boolean => Math.abs(p[1] - STRIP_WEST_Z) < 1e-6;
const courtEast = clipHalfPlane(COURT_OCTAGON_OUT, (p) => p[1] - STRIP_WEST_Z).filter((p) => p[1] > (BAND_HIGH[0]?.[1] ?? 0) - 1e-6 || onStripEdge(p));
/** The opening the roof leaves round the court and the glazed gallery ring; the court's east tip reaches the strip's edge. */
const ROOF_OPENING: readonly P2[] = [...BAND_LOW, ...[...courtEast].sort((p, q) => p[0] - q[0])];

/**
 * The opening meets the roof's edge at the strip, where the court's east tip crosses it, so it is a bay in the outline rather than a hole: walk the
 * outline to that edge, round the opening the long way between its two points on the edge, and on. (A hole stopped short of the edge left a 0.1 m
 * sliver of roof across the top of the court's east opening, seen from the court as a beam in front of the 1880 front.) A corner of the opening outside
 * the outline moves along Z, the way the gallery ring's sides run, onto the outline: the ring's band reaches the outline's edge at Z −147.1 on the
 * north side, and on the south, whose edge the map puts 0.1 m further out, it would cross the edge and back, an outline earcut cannot cover (it left a
 * triangle out of the roof's top and another out of its bottom).
 */
function bayed(outline: readonly P2[], within: readonly P2[]): P2[] {
  const onOutline = (p: P2): P2 => {
    if (contains(outline, p) || distanceToEdges(outline, p) < 1e-9) return p;
    // Where the outline's edges cross the line X = p's X, the crossing nearest p.
    const zs = outline.flatMap((a, i) => {
      const b = outline[(i + 1) % outline.length] ?? a;
      if (a[0] === b[0] || (p[0] - a[0]) * (p[0] - b[0]) > 0) return [];
      return [a[1] + ((b[1] - a[1]) * (p[0] - a[0])) / (b[0] - a[0])];
    });
    const z = zs.reduce((best, c) => (Math.abs(c - p[1]) < Math.abs(best - p[1]) ? c : best), Number.POSITIVE_INFINITY);
    if (!Number.isFinite(z)) throw new Error(`lehman-plan.ts: the opening's corner at X ${p[0].toFixed(3)}, Z ${p[1].toFixed(3)} lies outside the roof outline, which no edge crosses at that X; keep the opening inside the outline.`);
    return [p[0], z];
  };
  const opening = within.map(onOutline);
  const n = opening.length;
  const ends = opening.map((p, i) => (onStripEdge(p) ? i : -1)).filter((i) => i >= 0);
  const edge = outline.findIndex((a, i) => onStripEdge(a) && onStripEdge(outline[(i + 1) % outline.length] ?? a));
  const [i0, i1] = ends;
  if (ends.length !== 2 || i0 === undefined || i1 === undefined || edge < 0) throw new Error(`lehman-plan.ts: the court's opening meets the strip edge at ${String(ends.length)} points and the roof outline has ${edge < 0 ? 'no' : 'an'} edge on Z ${String(STRIP_WEST_Z)}; expected 2 and one.`);
  const a = outline[edge] ?? [0, 0];
  // Start from the opening's end nearer the outline edge's first point; leave by the neighbour that is not the other end.
  const first = Math.abs((opening[i0] ?? a)[0] - a[0]) < Math.abs((opening[i1] ?? a)[0] - a[0]) ? i0 : i1;
  const last = first === i0 ? i1 : i0;
  const step = (first + 1) % n === last ? -1 : 1;
  const path: P2[] = [];
  for (let i = first; ; i = (i + step + n) % n) {
    path.push(opening[i] ?? a);
    if (i === last) break;
  }
  return [...outline.slice(0, edge + 1), ...path, ...outline.slice(edge + 1)];
}

/** The flat roof: inside the outer walls, short of the skylight strip, round the glazed ring and the court. */
export const ROOF_OUTLINE: readonly P2[] = bayed(ROOF_BASE, ROOF_OPENING);

/** One stair flight: foot on the court floor, top at the main floor, along the court's long side. */
export interface Flight {
  readonly foot: P2;
  readonly top: P2;
}
export const FLIGHT_START = 1.66;
export const FLIGHT_LENGTH = 10.0;
export const FLIGHT_WIDTH = 2.42;
export const FLIGHT_RISERS = 36;
export const FLIGHT_RISER = (MAIN_FLOOR_Y - GROUND_FLOOR_Y) / FLIGHT_RISERS;
export const FLIGHT_TREAD = FLIGHT_LENGTH / FLIGHT_RISERS;

function flight(a: P2, b: P2): Flight {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  // Toward the court centre.
  const nx = -Math.sign(a[0] + b[0]) * Math.SQRT1_2;
  const nz = -Math.sign(a[1] + b[1] - 2 * z0) * Math.SQRT1_2;
  const off = FLIGHT_WIDTH / 2;
  const at = (s: number): P2 => [a[0] + ux * s + nx * off, a[1] + uz * s + nz * off];
  return { foot: at(FLIGHT_START), top: at(FLIGHT_START + FLIGHT_LENGTH) };
}

/** The four flights: from the north and south corners up to the east and west tips (map stairs, Floor G and Floor 1). */
export const FLIGHTS: readonly Flight[] = [
  flight([R, z0 + c], [c, z0 + R]),
  flight([R, z0 - c], [c, z0 - R]),
  flight([-R, z0 + c], [-c, z0 + R]),
  flight([-R, z0 - c], [-c, z0 - R]),
];

/** The main-floor landing at the east tip, relative to the court centre (map corridor at the tip); the west one is it turned 180°. */
export const LANDING: readonly P2[] = [
  [3.32, 10.4],
  [c, R],
  [-c, R],
  [-3.32, 10.4],
  [-1.6, 8.67],
  [1.6, 8.67],
];
