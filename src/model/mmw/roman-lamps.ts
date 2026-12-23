/**
 * The electric light of the Roman court: what the light bake reads (src/model/lamps.ts) and what ./roman-ambulatory.ts models the fittings from. Photograph P6
 * shows, in the ambulatory's flat ceiling, a row of small square lamps along each wall and two sunk tracks nearer the columns, with white spotlights in groups of
 * two and three. Lumens are an estimate from usual museum fittings: a square downlight, and a group's spotlights together. Gallery 153's lamps are here too.
 */
import type { Lamp } from '../lamps.js';
import { LEVEL_1 } from './dims.js';
import { CENTRE, HALFWIDTH, PITCH, RADIUS, ROWS, SOUTH, SPRING, STOPS } from './jaharis-plan.js';
import { CEILING_Y, COLUMN_LINE, FLOOR_Y, WALLS } from './roman-plan.js';

const WARM = '#ffdcae';
/** Rows' distances from the walls. By eye from P6. */
const SQUARES = 1.25;
const TRACK_OUTER = 2.7;
const TRACK_INNER = 4.9;

/** A straight run of the ceiling: the wall it follows, and its two ends along that wall. */
interface Run { readonly wall: 'south' | 'west' | 'north' | 'east'; readonly from: number; readonly to: number }
const RUNS: readonly Run[] = [
  { wall: 'west', from: WALLS.south, to: WALLS.north },
  { wall: 'east', from: WALLS.south, to: WALLS.north },
  { wall: 'south', from: COLUMN_LINE[1], to: COLUMN_LINE[3] },
  { wall: 'north', from: COLUMN_LINE[1], to: COLUMN_LINE[3] },
];

/** World x and z of the place `along` a run, `off` from its wall into the room. */
function at(run: Run, along: number, off: number): [number, number] {
  switch (run.wall) {
    case 'west': return [along, WALLS.west + off];
    case 'east': return [along, WALLS.east - off];
    case 'south': return [WALLS.south + off, along];
    case 'north': return [WALLS.north - off, along];
  }
}

const spaced = (run: Run, pitch: number): number[] => {
  const n = Math.round((run.to - run.from) / pitch);
  return Array.from({ length: n }, (_, i) => run.from + ((i + 0.5) * (run.to - run.from)) / n);
};

/** The square lamps, flush in the ceiling. */
export const SQUARE_LAMPS: readonly Lamp[] = RUNS.flatMap((run) => spaced(run, 2.45).map((a) => {
  const [x, z] = at(run, a, SQUARES);
  return { x, y: CEILING_Y - 0.03, z, colour: WARM, lumens: 1500, radius: 0.08, aim: [x, FLOOR_Y, z], angle: 0.75 } as const;
}));

/** The groups of spotlights: the outer track's on the walls and their cases, the inner track's on the marbles between and before the columns. */
export const SPOT_LAMPS: readonly Lamp[] = RUNS.flatMap((run) => spaced(run, 4.9).flatMap((a, i) => {
  const [ox, oz] = at(run, a, TRACK_OUTER);
  const [wx, wz] = at(run, a + (i % 2 === 0 ? 0.5 : -0.5), 0);
  const [ix, iz] = at(run, a, TRACK_INNER);
  const [mx, mz] = at(run, a + (i % 2 === 0 ? -0.7 : 0.7), 7.6);
  const lamp = { y: CEILING_Y - 0.14, colour: WARM, lumens: 2600, radius: 0.05, angle: 0.4 } as const;
  return [
    { ...lamp, x: ox, z: oz, aim: [wx, FLOOR_Y + 1.7, wz] as const },
    { ...lamp, x: ix, z: iz, aim: [mx, FLOOR_Y + 1.4, mz] as const },
  ];
}));

/** The tracks: straight dark slots, each from end to end of a run. */
export const TRACKS: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = RUNS.flatMap((run) => [TRACK_OUTER, TRACK_INNER].map((off) => {
  const [x0, z0] = at(run, run.from + 0.6, off);
  const [x1, z1] = at(run, run.to - 0.6, off);
  return [x0, z0, x1, z1] as const;
}));

/** Gallery 153's daylight, five lamps under each of its three laylights, and the warm lamps in the sockets of its vault, turned to the wall across the room. */
const JAHARIS_LAMPS: readonly Lamp[] = [
  ...STOPS.flatMap((stop) => Array.from({ length: 5 }, (_, i): Lamp => {
    const x = SOUTH + PITCH * (stop + 1 + 2 * i);
    return { x, y: LEVEL_1 + SPRING + RADIUS - 0.4, z: CENTRE, colour: '#eef2f7', lumens: 13000, radius: 0.5, aim: [x, LEVEL_1, CENTRE], angle: 1.25 };
  })),
  ...Array.from({ length: 13 }, (_, i) => SOUTH + PITCH * (3 * i + 2)).flatMap((x) => [-1, 1].map((side): Lamp => {
    const turn = (2.5 * Math.PI) / ROWS;
    return {
      x, y: LEVEL_1 + SPRING + (RADIUS - 0.15) * Math.cos(turn), z: CENTRE + side * (RADIUS - 0.15) * Math.sin(turn),
      colour: WARM, lumens: 3400, radius: 0.05, aim: [x, LEVEL_1 + 1.9, CENTRE - side * (HALFWIDTH - 0.7)], angle: 0.42,
    };
  })),
];

export const ROMAN_LAMPS: readonly Lamp[] = [...SQUARE_LAMPS, ...SPOT_LAMPS, ...JAHARIS_LAMPS];
