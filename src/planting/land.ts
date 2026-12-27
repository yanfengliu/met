/**
 * The land round the site, as plain numbers: Central Park west, north and south of the museum and the Upper East Side across the avenue, in the world frame
 * (docs/design/spec.md). Two kinds of number stand here, and each table says which it holds.
 *   Measured: docs/research/surroundings.md. The park's outline and named waters [V13], [K2]; the cross streets as gaps between the footprints [V3]; the
 *     grade at the avenue's buildings [V2] and at the landmarks [V12]; East Drive and the paths up to the site's edge (src/model/site/path-lines.ts).
 *   Generic filler, right in scale and kind only: every drive, path, lawn and wood beyond the site, the waters' outlines between their measured extents, the
 *     avenues east of Fifth, and the fall of the ground to the East River.
 */
import { CURB_EAST_Z, CURB_WEST_Z, SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { EAST_LINE_Z, PARK_EDGE_Z, parkY, roadY, streetY, walkEastY, walkWestY } from '../model/site/ground.js';
import { DRIVE_WEST, EAST_DRIVE_WIDTH, beside, curved } from '../model/site/path-lines.js';

export type Point = readonly [x: number, z: number];

/** Measured: the park's outline [K2]. Its avenue side is the wall along the west sidewalk (PARK_EDGE_Z). */
export const PARK = { x0: -1850, x1: 2263, z0: -814, z1: PARK_EDGE_Z } as const;

/** The land the map (./land-map.ts) draws in full: beyond it streets run on and the haze takes over. */
export const MAP = { x0: -1024, z0: -960, side: 2048 } as const;

/** Real trees stand this far beyond the site's edge; farther out each is drawn as a body alone (./far-trees.ts). */
export const RING = { x0: SITE_MIN_X - 105, x1: SITE_MAX_X + 105, z0: SITE_MIN_Z - 105, z1: PARK_EDGE_Z } as const;

// ---------------------------------------------------------------- waters, lawns, drives

export interface Water {
  readonly outline: readonly Point[];
  /** Measured [V13]. */
  readonly y: number;
}

/** Outlines are filler inside measured extents: centre, extent and area hold for the pond, the Reservoir, the Lake and Conservatory Water. */
export const WATERS: readonly Water[] = [
  // Turtle Pond, X −215..−133, Z −500..−323.
  { y: 4.18, outline: [[-133, -352], [-139, -330], [-158, -323], [-181, -331], [-196, -352], [-203, -385], [-214, -420], [-215, -452], [-203, -481], [-185, -499], [-166, -500], [-153, -482], [-151, -455], [-158, -430], [-150, -404], [-137, -380]] },
  // The Reservoir, X 308..1,147, Z −710..−38.
  { y: 8.6, outline: [[308, -168], [330, -96], [392, -54], [520, -38], [668, -44], [812, -62], [930, -100], [1036, -160], [1110, -240], [1147, -338], [1130, -430], [1062, -508], [952, -560], [850, -612], [744, -676], [640, -710], [520, -696], [414, -640], [360, -556], [346, -460], [340, -360], [322, -260]] },
  // The Lake: 7 ha in two arms.
  { y: -9.37, outline: [[-505, -520], [-540, -492], [-590, -486], [-628, -506], [-668, -498], [-712, -470], [-748, -480], [-762, -516], [-742, -556], [-700, -574], [-664, -600], [-640, -652], [-600, -668], [-572, -640], [-580, -596], [-548, -560], [-512, -552]] },
  // Conservatory Water.
  { y: -13.76, outline: [[-600, -66], [-608, -42], [-632, -30], [-664, -29], [-694, -36], [-714, -54], [-714, -78], [-694, -97], [-662, -103], [-630, -100], [-608, -88]] },
];

interface Oval {
  readonly at: Point;
  readonly half: Point;
}

/** Filler, but for the Great Lawn's extent, which holds its eight measured ball fields: open grass where no tree stands. */
export const LAWNS: readonly Oval[] = [
  { at: [125, -403], half: [172, 88] },
  { at: [-330, -128], half: [62, 70] },
  { at: [-430, -250], half: [58, 40] },
  { at: [-420, -640], half: [70, 60] },
  { at: [-880, -330], half: [90, 120] },
  { at: [-1010, -640], half: [110, 80] },
  { at: [160, -640], half: [80, 46] },
  { at: [-160, -640], half: [60, 38] },
  { at: [262, -30], half: [26, 30] },
];

/** The home plates of the Great Lawn's ball fields, each facing its middle: measured as eight fields in the lawn's extent; their places round it are filler. */
export const INFIELDS: readonly Point[] = [[-28, -360], [20, -330], [120, -322], [230, -332], [278, -372], [262, -462], [130, -482], [0, -470]];

interface Way {
  readonly line: readonly Point[];
  /** Half its width, metres. */
  readonly half: number;
}

/** Lines through the points given, bent as a road is, with a point every 6 m. */
const bend = (ways: readonly Way[]): readonly Way[] => ways.map(({ line, half }) => ({ line: curved(line, 6), half }));

/** Half the loop drive's breadth, metres: a little less than the transverse roads', by which the two are told apart. */
export const LOOP_HALF = EAST_DRIVE_WIDTH / 2 - 0.05;
/** Filler beyond the site: the park's drives and its two transverse roads, joined to the ends of the measured ones. */
export const DRIVES: readonly Way[] = [
  // Along +X like the site's own stretch, and beside its line as that is, so that the white lines go on.
  ...bend([
    { half: LOOP_HALF, line: [[-1024, -140], [-860, -120], [-742, -132], [-640, -160], [-560, -172], [-500, -178], [-430, -196], [-372, -204], [-330, -212], [-296, -226], [-255, -228]] },
    { half: LOOP_HALF, line: [[225, -152], [246, -128], [264, -92], [280, -52], [310, -24], [380, -14], [520, -8], [700, -12], [880, -28], [1024, -58]] },
  ]).map(({ line, half }) => ({ line: beside(line, DRIVE_WEST), half })),
  ...bend([
    { half: LOOP_HALF, line: [[-1024, -720], [-900, -742], [-760, -736], [-640, -728], [-520, -744], [-380, -752], [-240, -738], [-90, -742], [60, -752], [220, -758], [380, -752], [560, -760], [760, -764], [1024, -756]] },
    { half: 6, line: [[210, -71], [230, -106], [250, -152], [270, -210], [290, -276], [308, -338], [318, -403], [322, -480], [323, -580], [324, -700], [328, -814]] },
    { half: 6, line: [[-244, 28], [-250, -30], [-262, -110], [-270, -200], [-268, -300], [-262, -420], [-266, -560], [-282, -690], [-300, -814]] },
  ]),
];

/** Filler: where a path comes in through the park's wall, opposite the first street north of the site. */
const PARK_GATE = 242.2;
/** The gaps in the park's wall along the avenue, X from and to: the 79th Street transverse's mouth and the path's gate. */
export const GAPS: readonly Point[] = [[-262, -226], [PARK_GATE - 5.35, PARK_GATE + 5.35]];
/** The lawn lies 15 cm over the sidewalk along the wall, and falls to it over the last 5 m before a gap. */
const overWalk = (x: number): number => 0.01 + 0.14 * Math.min(1, ...GAPS.map(([from, to]) => Math.max(0, from - x, x - to) / 5));

/** Filler beyond the site: footpaths, the ones the site's own paths run into first. */
export const PATHS: readonly Way[] = bend(([
  [[-196, -53], [-200, -44], [-222, -26], [-236, -4], [-240, 20]],
  [[-192, -85], [-200, -88], [-226, -98], [-256, -112], [-300, -190]],
  [[-107, -251], [-104, -260], [-108, -286], [-120, -306], [-150, -312], [-186, -318], [-214, -338], [-228, -376], [-232, -430], [-226, -486], [-196, -512], [-160, -514], [-138, -498], [-132, -450], [-128, -400], [-118, -340], [-120, -306]],
  [[-125, -258], [-133, -260], [-160, -274], [-200, -280], [-240, -268], [-262, -240]],
  [[-66, -253], [-68, -260], [-74, -286], [-86, -302], [-120, -306]],
  [[-13, -259], [-5, -260], [10, -284], [40, -296], [110, -298], [190, -302], [250, -318], [292, -352], [304, -403], [292, -452], [246, -490], [180, -508], [70, -512], [-20, -502], [-74, -470], [-90, -420], [-84, -362], [-52, -322], [10, -284]],
  [[194, -171], [200, -165], [210, -161], [222, -154]],
  [[211, -168], [226, -186], [246, -226], [250, -280], [250, -318]],
  [[PARK_GATE, 21], [PARK_GATE + 1, 11], [252, -6], [270, -16], [290, -18]],
  [[-90, -420], [-132, -450]],
  [[70, -510], [60, -580], [40, -660], [60, -752]],
  [[-160, -514], [-180, -590], [-230, -690], [-240, -738]],
  [[-300, -190], [-350, -270], [-372, -350], [-350, -450], [-360, -560], [-400, -700], [-380, -752]],
  [[-372, -350], [-460, -340], [-560, -390], [-690, -420], [-800, -440], [-900, -500]],
  [[-300, -60], [-360, -54], [-450, -80], [-560, -30], [-600, -14], [-740, -14], [-760, -70], [-740, -132]],
  [[-300, -190], [-330, -128], [-300, -60], [-262, -40]],
  [[296, -36], [420, -30], [660, -26], [830, -44], [960, -92], [1024, -130]],
  [[-900, -500], [-820, -640], [-760, -736]],
  [[-500, -178], [-520, -260], [-560, -390]],
] satisfies Point[][]).map((line) => ({ line, half: 2 })));

// ---------------------------------------------------------------- streets

export interface Street {
  readonly at: number;
  /** Curb to curb, metres. */
  readonly road: number;
  /** Building line to building line. */
  readonly gap: number;
}

/** Measured [V3]: East 79th to 86th Street. */
const MEASURED_STREETS: readonly Street[] = [
  { at: -243.9, road: 18.3, gap: 36.2 },
  { at: -161.05, road: 10.7, gap: 18.1 },
  { at: -80.45, road: 10.7, gap: 17.3 },
  { at: 0.65, road: 10.7, gap: 18.3 },
  { at: 80.3, road: 10.7, gap: 18 },
  { at: 161.35, road: 10.7, gap: 17.9 },
  { at: 242.2, road: 10.7, gap: 17.8 },
  { at: 328.4, road: 18.3, gap: 31 },
];
/** The grid runs on at its own pitch, 79th Street to 59th over the park's measured length and 86th to 110th: filler from there. Wide: 57th, 72nd, 96th, 106th. */
const PITCH_SOUTH = 80.4;
const PITCH_NORTH = 80.6;

export const STREETS: readonly Street[] = [
  ...Array.from({ length: 30 }, (_, k): Street => {
    const number = 78 - k;
    const wide = number === 72 || number === 57;
    return { at: -243.9 - PITCH_SOUTH * (k + 1), road: wide ? 18.3 : 10.7, gap: wide ? 30.5 : 18 };
  }).reverse(),
  ...MEASURED_STREETS,
  ...Array.from({ length: 26 }, (_, k): Street => {
    const number = 87 + k;
    const wide = number === 96 || number === 106;
    return { at: 328.4 + PITCH_NORTH * (k + 1), road: wide ? 18.3 : 10.7, gap: wide ? 30.5 : 18 };
  }),
];

/** The avenues east of Fifth, by their Z: filler from the plan of 1811 (blocks 420 ft, then 400 and 650, less than a metre a block out at Madison). */
export const AVENUES: readonly Street[] = [
  { at: 190, road: 16.5, gap: 24.4 },
  { at: 345.5, road: 34, gap: 42.7 },
  { at: 501.5, road: 15.5, gap: 22.9 },
  { at: 656, road: 21, gap: 30.5 },
  { at: 872, road: 21, gap: 30.5 },
  { at: 1101, road: 21, gap: 30.5 },
  { at: 1330, road: 18, gap: 30.5 },
];
/** Central Park West: its building line [V12] stands at Z −845; the road is filler. */
export const PARK_WEST: Street = { at: -829.5, road: 17, gap: 31 };
/** Measured [V4], [G2]: the East River's near shore, Roosevelt Island and Queens, by Z on the axis. */
export const RIVER = { shore: 1690, island: [1905, 2100], far: 2400, y: -25.6 } as const;

// ---------------------------------------------------------------- the ground's level

/** The avenue's grade past the site's two ends, by X: measured at the buildings [V2] and the landmarks [V12], straight between. */
const GRADE: readonly Point[] = [[-3200, -13.4], [-1904, -11.9], [-1730, -10.7], [-900, -9.5], [-471, -6.4], [-287, -2.8], [SITE_MIN_X, streetY(SITE_MIN_X)], [SITE_MAX_X, streetY(SITE_MAX_X)], [268, 2.4], [343, 3], [700, 4.2], [1200, 5], [2263, 1], [3200, -10]];

function along(table: readonly Point[], x: number): number {
  const first = table[0] ?? [0, 0];
  if (x <= first[0]) return first[1];
  for (let k = 1; k < table.length; k += 1) {
    const [x1, y1] = table[k] ?? first;
    const [x0, y0] = table[k - 1] ?? first;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return (table[table.length - 1] ?? first)[1];
}

/** The west sidewalk's level at the profile line, on past the site's ends. */
const gradeY = (x: number): number => (x >= SITE_MIN_X && x <= SITE_MAX_X ? streetY(x) : along(GRADE, x));

/** The avenue's three surfaces, the site's own functions carried along the grade. */
const onGrade = (surface: (x: number, z: number) => number, x: number, z: number): number => surface(x, z) - streetY(x) + gradeY(x);
export const avenueRoadY = (x: number, z: number): number => onGrade(roadY, x, z);
export const avenueWalkWestY = (x: number, z: number): number => onGrade(walkWestY, x, z);
export const avenueWalkEastY = (x: number, z: number): number => onGrade(walkEastY, x, z);

/** The city's ground east of the avenue: level to Park Avenue, then falling to the river. Filler. */
export const cityY = (x: number, z: number): number => Math.max(RIVER.y + 2.5, onGrade(walkEastY, x, EAST_LINE_Z) - Math.max(0, z - 330) * 0.0165);

/** Levels in the park, (x, z, y): measured at the waters' banks and the landmarks [V12], [V13], filler between them. */
const PARK_LEVELS: readonly (readonly [number, number, number])[] = [
  [-176, -411, 4.9], [-231, -486, 15.5], [-139, -516, 6.2], [125, -403, 6.1], [-30, -330, 5.4], [260, -480, 7], [691, -321, 9.3], [330, -120, 8.4], [640, -30, 8.2], [1147, -338, 9.4],
  [-658, -66, -13], [-651, -544, -8.6], [-330, -128, -1.5], [-440, -90, -6], [-420, -330, 1.5], [-560, -300, -3], [-41, -830, 3], [-617, -830, 0.9], [-778, -830, 0.9], [693, -830, 9.4],
  [-1000, -400, -6], [-1000, -100, -9], [240, -240, 6.2], [250, -40, 3.4], [180, -640, 7], [-300, -640, 3], [1500, -400, 6], [2200, -400, 0], [-1600, -400, -6],
];

// Each park tree and ground vertex reads every level. Keep the triples together in one flat array.
const HEIGHTS = new Float64Array(PARK_LEVELS.flat());

/** Cuts a closed outline's corners twice (Chaikin), so shores run in curves. */
export function rounded(outline: readonly Point[]): Point[] {
  let line = [...outline];
  for (let round = 0; round < 2; round += 1) {
    line = line.flatMap((p, k): Point[] => {
      const q = line[(k + 1) % line.length] ?? p;
      return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
    });
  }
  return line;
}

/** Where the line Z = z crosses a closed outline, sorted. */
export function crossings(outline: readonly Point[], z: number): number[] {
  const out: number[] = [];
  outline.forEach((p, k) => {
    const q = outline[(k + 1) % outline.length] ?? p;
    if (p[1] > z !== q[1] > z) out.push(p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
  });
  return out.sort((a, b) => a - b);
}

/** A water's bank lies level this far from its shore and has turned into the land about it by the second distance, metres: more than the ground mesh's cells by Turtle Pond. */
const BANK = [12, 34] as const;
const SHORES = WATERS.map(({ outline, y }) => {
  const shore = rounded(outline);
  const [xs, zs] = [shore.map((p) => p[0]), shore.map((p) => p[1])];
  return { shore, y, x0: Math.min(...xs) - BANK[1], x1: Math.max(...xs) + BANK[1], z0: Math.min(...zs) - BANK[1], z1: Math.max(...zs) + BANK[1] };
});

/** The land's level `y` at (x, z), or a water's where one lies there. */
function flooded(x: number, z: number, y: number): number {
  for (const s of SHORES) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    const cuts = crossings(s.shore, z);
    for (let c = 0; c + 1 < cuts.length; c += 2) if (x > (cuts[c] ?? 0) && x < (cuts[c + 1] ?? 0)) return s.y;
    let near: number = BANK[1];
    s.shore.forEach((a, k) => {
      const b = s.shore[(k + 1) % s.shore.length] ?? a;
      const ex = b[0] - a[0], ez = b[1] - a[1];
      const dx = x - a[0], dz = z - a[1];
      const t = Math.min(1, Math.max(0, (dx * ex + dz * ez) / (ex * ex + ez * ez || 1)));
      const u = dx - t * ex, v = dz - t * ez;
      if (Math.abs(u) < near && Math.abs(v) < near) near = Math.min(near, Math.hypot(u, v));
    });
    if (near >= BANK[1]) continue;
    const t = Math.max(0, (near - BANK[0]) / (BANK[1] - BANK[0]));
    return s.y + (y - s.y) * t * t * (3 - 2 * t);
  }
  return y;
}

/** The park's ground beyond the site, its waters lying flat in it. */
export const wildY = (x: number, z: number): number => flooded(x, z, dryY(x, z));

/** The park's ground without its waters: the site's own edge carried out, turning into the levels above within 70 m. */
function dryY(x: number, z: number): number {
  const ex = Math.min(SITE_MAX_X, Math.max(SITE_MIN_X, x));
  const ez = Math.min(PARK_EDGE_Z, Math.max(SITE_MIN_Z, z));
  const out = Math.hypot(x - ex, z - ez);
  let sum = 0;
  let all = 0;
  for (let k = 0; k < HEIGHTS.length; k += 3) {
    const dx = x - (HEIGHTS[k] ?? 0), dz = z - (HEIGHTS[k + 1] ?? 0);
    const d = dx * dx + dz * dz + 400;
    const w = 1 / (d * Math.sqrt(Math.sqrt(d)));
    sum += w * (HEIGHTS[k + 2] ?? 0);
    all += w;
  }
  // Low swells, as the glacier and Olmsted left them.
  const swell = 0.9 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.017)) * Math.sin(z * 0.027 + 0.6) + 0.5 * Math.sin(x * 0.083 + z * 0.061);
  const t = Math.min(1, out / 70);
  const share = t * t * (3 - 2 * t);
  let y = (sum / all + swell) * share;
  const edge = share < 1 ? parkY(ex, ez) : 0;
  y += edge * (1 - share);
  const wall = Math.min(1, (PARK_EDGE_Z - z) / 45);
  if (wall === 1 || (x >= SITE_MIN_X && x <= SITE_MAX_X)) return y;
  // Down to the sidewalk's level along the wall, and level with it where a way comes in.
  const s = Math.min(1, out / 34);
  const down = s * s * (3 - 2 * s);
  return y * wall + (1 - wall) * ((avenueWalkWestY(x, PARK_EDGE_Z) + overWalk(x)) * down + edge * (1 - down));
}

/** The avenue's cross section, west to east. */
export const SECTION = { wall: PARK_EDGE_Z, west: CURB_WEST_Z, east: CURB_EAST_Z, line: EAST_LINE_Z } as const;
