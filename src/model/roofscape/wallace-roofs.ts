/**
 * The roofs of the Wallace Wing (1987) round its roof garden, read on the architects' aerial photograph with its camera solved (docs/research/exterior.md section 7;
 * heights are ±0.7 m). A slope of mirror glass climbs from the head of the park wall over the tall gallery behind it, and turns both corners in strips barred across
 * only, which run on level along the wing's sides. Behind it a raised deck carries two long monitors; behind that a second slope climbs to the garden (./roof-garden.ts).
 * Only the first slope is glass to a room: the others lie on solid bodies, over the galleries' own laylights. ../roche-south/wallace-garden.ts places the glass.
 * Not seen in the photograph, so guesses: the second slope's leg toward 80th Street and the monitors' far sides.
 */
import type { V3 } from '../lib/index.js';
import { COVER } from './fabric.js';
import { WALLACE_CORNERS, WALLACE_CORNER_HEAD, WALLACE_CORNER_Z, WALLACE_STRIPS } from '../roche-south/wallace-plan.js';
import { flightWithBlind, type Pane } from './sky-glass.js';
import { facing, type Roof } from './sheets.js';

/** A hair over the galleries' roof (../roche-south/wallace.ts), the raised deck on it, and the sunk gutter between that deck's monitors and the second slope. */
const [ROOF, DECK, TROUGH] = [18.01, 20.45, 20.05];
/** The slope to the park between its corners: its foot on the park wall's head, its own head at the raised deck. */
const SLOPE = { south: -138.4, north: -91.5, foot: [-159.75, 12.6], head: [-151.3, 20.5] } as const;
/** The corner strips' outer edge, on the wing's side walls, a hair inside their faces: its foot and where it stops climbing. */
const OUTER = { foot: [-158.8, 13], head: [-152.1, 18.95], south: -141.18, north: -88.21 } as const;
/** The northern strip's end beside the Kravis Wing: the glass stops on one slant line and a plain panel on another, each given at the inner and the outer edge. */
const [GLASS_END, PANEL_END] = [[-137.95, -139.4], [-134.8, WALLACE_STRIPS.north]] as const;
/** The second slope, toward the park and, past its corner, toward 80th Street: its foot's line and its head's, and its two ends. */
const INNER = { foot: [-134.45, 20.05], head: [-128.6, 24.6], south: [-128.4, -123.7], north: -90, east: -119.82 } as const;

const UP: V3 = [0, 1, 0];

/** The second slope's faces: over the raised deck, a corner that runs down past the deck's end, and the leg toward 80th Street. */
function innerSlope(up = 0): [[V3, V3, V3, V3], ...V3[][]] {
  const { foot: [z0, y0], head: [z1, y1], south: [x0, x1], north, east } = INNER;
  const past = north - SLOPE.north;
  const [low, high] = [y0 + up, y1 + up];
  return [
    [[x0, low, z0], [north, low, z0], [north, high, z1], [x1, high, z1]],
    [[SLOPE.north, low, z0], [north, low - (past * (y1 - y0)) / (z1 - z0), z0 - past], [north, low, z0]],
    [[x0, low, z0], [x1, high, z1], [x1, high, east], [x0, low, east]],
  ];
}

/**
 * The level strips along the wing's sides, into which the corner strips run out: the northern one, its plain panel, and the southern one, narrower beside the
 * garden's lounge. `up` lifts them, `inset` draws their outer edge in along their slope.
 */
function levelStrips(up = 0, inset = 0): { readonly panel: V3[]; readonly glass: V3[][] } {
  const { south, north, head: [z1, y1] } = SLOPE;
  const [oz1, oy1] = OUTER.head;
  const [lounge, beside] = [INNER.east, -139.42];
  const height = oy1 + ((y1 - oy1) * (beside - OUTER.south)) / (south - OUTER.south);
  const strip = (inner: number, top: number, outer: number, from: readonly [number, number], to: readonly [number, number]): V3[] => {
    const t = inset / Math.abs(inner - outer);
    const edge = ([z, oz]: readonly [number, number]): V3 => [outer + (inner - outer) * t, oy1 + (top - oy1) * t + up, oz + (z - oz) * t];
    return [[inner, top + up, from[0]], edge(from), edge(to), [inner, top + up, to[0]]];
  };
  return {
    panel: strip(north, y1, OUTER.north, GLASS_END, PANEL_END),
    glass: [
      strip(north, y1, OUTER.north, [z1, oz1], GLASS_END),
      strip(south, y1, OUTER.south, [z1, oz1], [lounge, lounge]),
      strip(beside, height, OUTER.south, [lounge, lounge], [WALLACE_STRIPS.south, WALLACE_STRIPS.south]),
    ],
  };
}

export function wallaceGlass(): Pane[] {
  const { south, north, foot: [z0, y0], head: [z1, y1] } = SLOPE;
  const { foot: [oz0, oy0], head: [oz1, oy1] } = OUTER;
  const list: Pane[] = [{ bay: 'flight', corners: [[south, y0, z0], [north, y0, z0], [north, y1, z1], [south, y1, z1]] }];
  for (const [inner, outer] of [[north, OUTER.north], [south, OUTER.south]] as const) {
    // Two faces that start from one corner, so that their bars meet on the line between them.
    list.push({ bay: 'ladder', corners: [[inner, y0, z0], [outer, oy0, oz0], [outer, oy1, oz1]] }, { bay: 'ladder', corners: [[inner, y0, z0], [outer, oy1, oz1], [inner, y1, z1]] });
  }
  const [main, corner = [], leg = []] = innerSlope(0.05);
  list.push(...flightWithBlind(main, -122.6, -116.8, 0.8), { bay: 'flight', corners: corner }, { bay: 'leg', corners: leg });
  for (const corners of levelStrips(0.05).glass) list.push({ bay: 'strip', corners });
  return list.map(({ bay, corners }) => ({ bay, corners: facing(corners, UP) }));
}

/** The steel under the slope to the park: lines on its glass that the rafters and beams follow. */
export function wallaceSteel(): (readonly [V3, V3])[] {
  const { south, north, foot: [z0, y0], head: [z1, y1] } = SLOPE;
  const lines: [V3, V3][] = [];
  const bays = 21;
  for (let k = 0; k <= bays; k += 1) {
    const x = south + 0.05 + ((north - south - 0.1) * k) / bays;
    lines.push([[x, y0, z0], [x, y1, z1]]);
  }
  for (const t of [0.01, 1 / 3, 2 / 3, 0.99]) lines.push([[south, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], [north, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]]);
  return lines;
}

/** The raised deck, the level strips along the wing's sides, the white edges between them and the dark gutter at the first slope's foot. */
function deck(roof: Roof): void {
  const { south, north, head: [z1, y1] } = SLOPE;
  const { foot: [oz0, oy0], head: [oz1, oy1] } = OUTER;
  const { foot: [seam], south: [corner], east } = INNER;
  const trough = -135.6;
  roof.box(COVER.steel, south, ROOF, z1 + 0.1, north, DECK, trough, COVER.drab).box(COVER.steel, south, ROOF, trough, corner, DECK, east, COVER.drab);
  roof.box(COVER.steel, corner, ROOF, trough, north, TROUGH, seam, COVER.drab);
  roof.rail(COVER.white, [south - 0.1, y1 + 0.13, z1 + 0.12], [north + 0.1, y1 + 0.13, z1 + 0.12], 0.26, 0.26);
  // Their bodies stand behind the course on the side walls, which the edges cover, a little proud of its face.
  const { panel, glass } = levelStrips(0, 0.25);
  roof.under(COVER.slate, panel, ROOF, COVER.parkStone);
  for (const corners of glass) roof.under(COVER.dark, corners, ROOF, COVER.parkStone);
  for (const [x, end] of [[OUTER.north - 0.09, WALLACE_STRIPS.north], [OUTER.south + 0.09, WALLACE_STRIPS.south]] as const) {
    roof.rail(COVER.white, [x, oy0 + 0.12, oz0], [x, oy1 + 0.12, oz1], 0.3, 0.34);
    // Its level part is grey on top and white on its sides.
    const [near, far, y] = [x - 0.15, x + 0.15, oy1 + 0.1];
    roof.sheet(COVER.slate, [[near, y, oz1], [near, y, end], [far, y, end], [far, y, oz1]], 0.24);
  }
  roof.rail(COVER.white, [north, y1 + 0.1, z1], [north, y1 + 0.1, GLASS_END[0]], 0.2, 0.2);
  // The gutter at the first slope's foot, on the park wall's head, its lip a hand down the wall's face.
  const [face, lip, bed, brim] = [-160.1, -160.13, SLOPE.foot[1] - 0.05, SLOPE.foot[1] + 0.02];
  roof.extrude('x', [[lip, bed - 0.27], [face, bed - 0.27], [face, bed], [SLOPE.foot[0], bed], [SLOPE.foot[0], brim], [lip, brim]], south, north, COVER.steel, COVER.steel);
}

/** The two long monitors over the second floor's galleries: the nearer a ridge of grey seamed metal, the farther a white wall toward the park with a strip of blue glass on top. */
function monitors(roof: Roof): void {
  roof.tent({ slope: COVER.zinc, end: COVER.blueGrey }, [-134.6, -146.6, -94.6, -142], DECK, [-134.6, -144.3, -94.6, -144.3], 22.15).box(COVER.white, -134.6, DECK, -147.1, -94.6, DECK + 0.06, -146.62);
  roof.extrude('x', [[-139.7, DECK], [-139.7, 22.15], [-138.4, 22.25], [-135.7, DECK]], -134.9, -94.3, [COVER.white, COVER.blue, COVER.milkGable, COVER.steel], COVER.blueGrey);
  roof.box(COVER.white, -134.9, 22.26, -138.62, -94.3, 22.35, -138.3);
}

/** The second slope's bodies, and the dark valley between it and the Kravis Wing's lower slope. */
function inner(roof: Roof): void {
  for (const corners of innerSlope()) roof.under(COVER.dark, corners, ROOF, COVER.dark);
}

/** The corners of the park wall, cut off under the strips: two windows of dark glass between bands of stone, on a full stone foot (../roche-south/wallace.ts), and a white cap on the wall's head, up to the strip's foot. */
function corners(roof: Roof): void {
  for (const { side, park } of WALLACE_CORNERS) {
    const run = Math.hypot(park - side, -160.1 - WALLACE_CORNER_Z);
    const along = [(park - side) / run, (-160.1 - WALLACE_CORNER_Z) / run] as const;
    const out = [side > park ? -along[1] : along[1], side > park ? along[0] : -along[0]] as const;
    const at = (t: number, proud: number): [number, number] => [side + along[0] * t + out[0] * proud, WALLACE_CORNER_Z + along[1] * t + out[1] * proud];
    const section = [at(0.22, 0.03), at(run - 0.22, 0.03), at(run - 0.22, 0), at(0.22, 0)];
    for (const [y0, y1] of [[5.65, 6.9], [9.6, 11.2]] as const) roof.extrude('y', section, y0, y1, COVER.curtain, COVER.dark);
    const { park: low, side: high, cap } = WALLACE_CORNER_HEAD;
    const strip = side > park ? OUTER.north : OUTER.south;
    const top = ([x, z]: readonly [number, number]): V3 => [x, low + cap + ((high - low) * (x - park)) / (side - park), z];
    roof.sheet(COVER.white, ([[park, -160.13], [side, WALLACE_CORNER_Z - 0.03], [strip, OUTER.foot[0]], [park, SLOPE.foot[0]]] as const).map(top), cap);
  }
}

/** The stone tower at the wing's south-east corner: a kerb round a dark opening on its roof, and a leaning cover of grey-blue metal. */
function tower(roof: Roof): void {
  const y = 22.01;
  roof.tray(COVER.stone, COVER.shadow, [-150.6, -103.4, -146.5, -98.6], y, y + 0.52, y + 0.75, 0.35);
  roof.sheet(COVER.blueGrey, [[-145.9, y + 0.12, -103.2], [-143.2, y + 1.3, -103.2], [-143.2, y + 1.3, -100.4], [-145.9, y + 0.12, -100.4]], 0.1, COVER.steel);
}

export function wallaceRoofs(roof: Roof): void {
  deck(roof);
  monitors(roof);
  inner(roof);
  corners(roof);
  tower(roof);
}
