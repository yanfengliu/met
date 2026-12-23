/**
 * The granite the Temple of Dendur and its gate stand on, in world metres (dendur.md, The room): the platform with its bench of a coping and its stepped face over the
 * pool, the dais with its two short flights, the low plinths beside the gate with old stones laid in them, the pool's edge, and the floors.
 * Stones a visitor comes near are blocks with rubbed arrises (./dendur-stones.ts); long plain faces and the paving are one box each, and the shader draws their joints.
 */
import { seeded } from '../site/random.js';
import { crag, torn } from './dendur-crag.js';
import { stone } from './dendur-outline.js';
import { FACE, GAP, type Colour, type Plane, type Spot, type Stones } from './dendur-stones.js';
import { tint } from './dendur-tints.js';
import { BACK_WALL_Z, COPING_HEIGHT, DAIS, DAIS_STEPS, DAIS_TOP_Y, DENDUR_FLOOR_Y, GATE_PLINTH_HEIGHT, GATE_SLABS, GATE_THRESHOLD, GATE_X, GATE_Y, PLATFORM, PLATFORM_Y, POOL, POOL_FLOOR_Y, SACKLER_BLOCK, SIDE_STEPS, TEMPLE_BASE, TERRACE } from './plan.js';

/**
 * Grey granite: the honed floors of the terrace and the dais, which P4, #13 and #39 put at 0.4, 0.55 and 1 of the stones beside them times the light there; the copings,
 * rubbed paler; and the honed borders of the plinths by the gate, paler still (#13, #39).
 */
export const FLOOR: Colour = [0.25, 0.238, 0.22];
export const GREY: Colour = [0.32, 0.305, 0.282];
const BORDER: Colour = [0.4, 0.382, 0.354];
/** The red-brown granite of the walkways, the platform's west half and the dais's sides; the face in the pool's shade. */
export const RED: Colour = [0.19, 0.122, 0.09];
const PANEL: Colour = [0.35, 0.27, 0.22];
const DARK: Colour = [0.07, 0.066, 0.06];
/** The back wall's limestone. */
export const WALL: Colour = [0.36, 0.31, 0.262];
const F = DENDUR_FLOOR_Y;
const DECK_TOP = F - 0.1;
/** The rough sides of the dais and of the terrace stand in half the tone of the honed tops (P4, #14 and #38); the plinths by the gate are honed all round (#13, #39). */
const SIDES = 0.5;
/** The dais's coping, and the block under the gate, 3.7 m wide. */
const DAIS_COPING = { height: 0.22, width: 0.36 } as const;
const RISER = { minX: GATE_X - 1.85, maxX: GATE_X + 1.85 } as const;

type Rect = readonly [x0: number, x1: number, z0: number, z1: number];

/** A stone lying flat, seen from above: `a` runs north and the second axis west. */
const lying = (top: number): Plane => ({ place: (x, s, d) => [x, top - d, -s] });
const facing = {
  east: (z: number): Plane => ({ place: (x, y, d) => [x, y, z - d] }),
  south: (x: number): Plane => ({ place: (z, y, d) => [x + d, y, z] }),
  north: (x: number): Plane => ({ mirror: true, place: (z, y, d) => [x - d, y, z] }),
} as const;

const shaded = ([r, g, b]: Colour, by: number): Colour => [r * by, g * by, b * by];

/** A row of flat blocks over `rect`, their joints across `along`, about `length` metres apart. */
function flags(b: Stones, rect: Rect, along: 'x' | 'z', length: number, top: number, height: number, colour: Colour, rand: () => number, wear = 0.006, sides = SIDES): void {
  const [x0, x1, z0, z1] = rect;
  const [from, to] = along === 'x' ? [x0, x1] : [z0, z1];
  const count = Math.max(1, Math.round((to - from) / length));
  for (let k = 0; k < count; k++) {
    const [p, q] = [from + ((to - from) * k) / count, from + ((to - from) * (k + 1)) / count];
    const look = { depth: height, tint: shaded(colour, 0.94 + 0.12 * rand()), face: FACE.fill, sides, wear, simple: true, hidden: true } as const;
    // Corners from the south-east one, counter-clockwise from above; the arrises of the run's two sides and of its ends stand free.
    const first = k === 0 ? 'free' : 'joint', last = k === count - 1 ? 'free' : 'joint';
    if (along === 'x') b.block(lying(top), stone(p, q, -z1, -z0), { ...look, edges: ['free', last, 'free', first] });
    else b.block(lying(top), stone(x0, x1, -q, -p), { ...look, edges: [last, 'free', first, 'free'] });
  }
}

export function platformStones(b: Stones): void {
  const rand = seeded(1978);
  const { minX, maxX, minZ, maxZ } = PLATFORM;
  const c = TERRACE.coping;
  const top = PLATFORM_Y + COPING_HEIGHT;
  const lap = 0.05;
  // The coping round the terrace: a bench inside, and outside the first of three courses over the water, each set back from the one above it.
  const course = COPING_HEIGHT + 0.07;
  flags(b, [minX - lap, maxX + lap, maxZ - c, maxZ + lap], 'x', 1.75, top, course, GREY, rand);
  flags(b, [minX - lap, minX + c, TERRACE.returnZ, maxZ - c], 'z', 1.75, top, course, GREY, rand);
  flags(b, [maxX - c, maxX + lap, TERRACE.returnZ, maxZ - c], 'z', 1.75, top, course, GREY, rand);
  const [under, foot] = [top - course, F + 0.45];
  const second = { tint: shaded(GREY, 0.9), face: FACE.ribbed, pitch: 0.69, sides: SIDES } as const;
  const third = { tint: DARK, face: FACE.ribbed, pitch: 2.45 } as const;
  const back = 0.35;
  b.box([minX, foot, maxZ - 0.5], [maxX, under, maxZ], second);
  b.box([minX, foot, POOL.armMinZ], [minX + 0.5, under, maxZ - 0.5], second);
  b.box([maxX - 0.5, foot, POOL.armMinZ], [maxX, under, maxZ - 0.5], second);
  b.box([minX + back, POOL_FLOOR_Y, POOL.armMinZ], [maxX - back, foot, maxZ - back], third);
  // West of the pool's arms its sides come down to the walkways; behind them all, the body.
  const deck = PLATFORM_Y - 0.08;
  b.box([minX, DECK_TOP, minZ], [maxX, deck, POOL.armMinZ], { tint: PANEL, face: FACE.ribbed, pitch: 1.6 });
  b.box([minX + 0.5, foot, POOL.armMinZ], [maxX - 0.5, deck, maxZ - 0.5], second);
  // Six risers up each long side, from the walkways.
  const rise = (PLATFORM_Y - F) / 6;
  for (const [outer, inner] of [[SIDE_STEPS.south[0], SIDE_STEPS.south[1]], [SIDE_STEPS.north[1], SIDE_STEPS.north[0]]] as const) {
    for (let k = 0; k < 6; k++) {
      const x = outer + ((inner - outer) * k) / 6;
      b.box([Math.min(x, inner), F + rise * k, SIDE_STEPS.minZ], [Math.max(x, inner), F + rise * (k + 1), SIDE_STEPS.maxZ], { tint: shaded(PANEL, 1.05 + 0.06 * rand()), face: FACE.ribbed, pitch: 1.55, sides: 0.7 });
    }
  }
  dais(b, rand);
}

function dais(b: Stones, rand: () => number): void {
  const { minX, maxX, minZ, maxZ } = DAIS;
  const { height, width } = DAIS_COPING;
  const top = DAIS_TOP_Y;
  // Panels of red-brown granite under a coping of grey: both long sides, and what shows of the west side beside the temple.
  b.box([minX + 0.015, PLATFORM_Y - 0.08, minZ + 0.015], [maxX - 0.015, top - height, maxZ], { tint: PANEL, face: FACE.ribbed, pitch: 1.7 });
  const sides = SIDES * 1.3;
  const lay = (rect: Rect, along: 'x' | 'z', length: number): void => { flags(b, rect, along, length, top, height, FLOOR, rand, 0.006, sides); };
  lay([minX, minX + width, minZ, maxZ], 'z', 1.7);
  lay([maxX - width, maxX, minZ, maxZ], 'z', 1.7);
  // The west side's run on to the temple's plinth.
  lay([minX + width, TEMPLE_BASE.minX + 0.05, minZ, minZ + width], 'x', 1.7);
  lay([TEMPLE_BASE.maxX - 0.07, maxX - width, minZ, minZ + width], 'x', 1.7);
  // A bed close under the top, so that no worn corner between copings and paving opens on nothing.
  b.box([minX + 0.1, top - height, minZ + 0.1], [maxX - 0.1, top - 0.012, maxZ - 0.1], { tint: shaded(FLOOR, 0.6), face: FACE.fill });
  lay([minX + width, RISER.minX, maxZ - width, maxZ], 'x', 1.2);
  lay([RISER.maxX, maxX - width, maxZ - width, maxZ], 'x', 1.2);
  b.box([RISER.minX, top - height, maxZ - width], [RISER.maxX, top, maxZ], { tint: FLOOR, face: FACE.fill, sides });
  // The two flights at its east end, going down south and north between sloped cheeks.
  const { run, minZ: z0, maxZ: z1, cheek, risers } = DAIS_STEPS;
  const rise = (top - PLATFORM_Y) / risers;
  const mirrorX = minX + maxX;
  for (const north of [false, true]) {
    const at = (x: number): number => (north ? mirrorX - x : x);
    const span = (p: number, q: number): readonly [number, number] => (north ? [mirrorX - q, mirrorX - p] : [p, q]);
    for (let k = 0; k < risers - 1; k++) {
      const [p, q] = span(minX - 0.52 * (risers - 1 - k), minX);
      b.block(lying(PLATFORM_Y + rise * (k + 1)), stone(p, q, -(z1 - cheek), -(z0 + cheek)), { depth: rise, tint: shaded(GREY, 0.95 + 0.08 * rand()), face: FACE.fill, sides: SIDES, wear: 0.007, edges: ['joint', north ? 'free' : 'joint', 'joint', north ? 'joint' : 'free'], hidden: true, simple: true });
    }
    const outline = [[minX - run, 0], [minX, 0], [minX, top - PLATFORM_Y], [minX - 0.16, top - PLATFORM_Y], [minX - run + 0.2, 0.2], [minX - run, 0.2]] as const;
    const ring = outline.map(([x, y]) => [at(x), PLATFORM_Y + y] as const);
    if (north) ring.reverse();
    for (const z of [z0 + cheek, z1]) b.block(facing.east(z), ring, { depth: cheek, tint: shaded(GREY, 0.62 + 0.06 * rand()), face: FACE.fill, wear: 0.007, edges: ['free', 'free', 'free', 'free', 'free', 'free'], simple: true });
  }
}

/** A plinth's border: granite along its east side, and round its outer end as far as the old masonry that shows there. */
function border(b: Stones, [x0, x1, z0, z1]: Rect, end: 'south' | 'north', rand: () => number): void {
  const w = 0.24;
  const top = PLATFORM_Y + GATE_PLINTH_HEIGHT;
  flags(b, [x0, x1, z1 - w, z1], 'x', 1.45, top - 0.02, GATE_PLINTH_HEIGHT - 0.02, BORDER, rand, 0.012, 1);
  const x = end === 'south' ? x0 : x1 - w;
  flags(b, [x, x + w, z0, z0 + 1.1], 'z', 1.1, top - 0.02, GATE_PLINTH_HEIGHT - 0.02, BORDER, rand, 0.012, 1);
}

/** The plinths beside the gate and at the ends of the terrace's coping, and which end of each shows its old masonry. */
const PLINTHS: readonly { readonly rect: Rect; readonly end: 'south' | 'north' }[] = [
  { rect: [GATE_SLABS.minX, RISER.minX, GATE_SLABS.minZ, GATE_SLABS.maxZ], end: 'south' },
  { rect: [RISER.maxX, GATE_SLABS.maxX, GATE_SLABS.minZ, GATE_SLABS.maxZ], end: 'north' },
  { rect: [PLATFORM.minX - 0.05, TERRACE.returnSouthX, TERRACE.minZ, TERRACE.returnZ], end: 'north' },
  { rect: [TERRACE.returnNorthX, PLATFORM.maxX + 0.05, TERRACE.minZ, TERRACE.returnZ], end: 'south' },
];

/** The granite at the gate's foot: the plinths' borders, the block the gate stands on and the floor of its passage. */
export function gateGranite(b: Stones): void {
  const rand = seeded(1979);
  for (const { rect, end } of PLINTHS) border(b, rect, end, rand);
  const { minZ, maxZ } = GATE_SLABS;
  flags(b, [RISER.minX, RISER.maxX, maxZ - 0.4, maxZ], 'x', 1.24, GATE_Y, GATE_Y - PLATFORM_Y, BORDER, rand, 0.006, 1);
  b.box([RISER.minX, PLATFORM_Y, minZ], [RISER.maxX, GATE_Y, maxZ - 0.4], { tint: GREY, face: FACE.fill });
  const t = GATE_THRESHOLD;
  flags(b, [t.minX, t.maxX, t.minZ, t.maxZ], 'z', 1.2, t.topY, t.topY - GATE_Y, GREY, rand);
}

/** The old stones laid in the plinths: worn paving in bands that run east and west, and two low courses of small stones at each open end. */
export function plinthStones(b: Stones): void {
  const rand = seeded(1980);
  const top = PLATFORM_Y + GATE_PLINTH_HEIGHT;
  const w = 0.24;
  for (const { rect: [x0, x1, z0, z1], end } of PLINTHS) {
    const [a0, a1] = end === 'south' ? [x0 + w, x1] : [x0, x1 - w];
    const bands = Math.round((a1 - a0) / 0.74);
    for (let i = 0; i < bands; i++) {
      const [p, q] = [a0 + ((a1 - a0) * i) / bands, a0 + ((a1 - a0) * (i + 1)) / bands];
      let z = z0;
      while (z < z1 - w - 0.05) {
        const long = 0.62 + 0.75 * rand();
        const next = z1 - w - (z + long) < 0.45 ? z1 - w : z + long;
        // Laid flat: `a` runs north and the second axis west. Worn hollow and unevenly sunk, its edges rubbed low (interior-images.md #12).
        const [low, high, seed] = [-next + GAP, -z - GAP, Math.round(1000 * rand())];
        const worn = torn(-0.018, 0.026, seed);
        crag(b, lying(top - 0.022 + 0.044 * rand()), p + GAP, q - GAP, {
          foot: () => low, head: () => high, rise: worn, along: 3, up: Math.max(2, Math.round((next - z) / 0.23)), depth: 0.3, wear: 0.034, face: FACE.picked,
          tint: tint(rand() < 0.5 ? 'a' : 'w', x0 + i * 7 + z), grain: rand(), joints: [true, true, true, true],
        });
        z = next;
      }
    }
    // The open end: from the border's return to the east side.
    const plane = end === 'south' ? facing.south(x0 + 0.03) : facing.north(x1 - 0.03);
    const [from, to] = [z0 + 1.1, z1 - w];
    for (const [y0, y1, count] of [[0, 0.15, 6], [0.15, 0.31, 5]] as const) {
      for (let k = 0; k < count; k++) {
        crag(b, plane, from + ((to - from) * k) / count + 0.001, from + ((to - from) * (k + 1)) / count - 0.001, {
          foot: () => PLATFORM_Y + y0, head: () => PLATFORM_Y + y1 - 0.001, rise: torn(0, 0.02, k * 7 + Math.round(y1 * 100)), along: 4, up: 1, depth: 0.2, wear: 0.022, face: FACE.picked,
          tint: tint('g', k + y1 * 9 + x0), grain: rand(), joints: [true, true, true, true],
        });
      }
    }
  }
}

/** The pool's edge along the walkways: a square granite lip over a dark face set back under it (interior-images.md #37), and the far wall's foot. */
export function poolStones(b: Stones): void {
  const rand = seeded(1981);
  const { minX: X0, maxZ: Z1 } = SACKLER_BLOCK;
  const lip = 0.11;
  const width = 0.42;
  const [x1, z0] = [POOL.maxX, POOL.armMinZ];
  const wall = (r: Rect): void => { b.box([r[0], POOL_FLOOR_Y, r[2]], [r[1], F - lip, r[3]], { tint: DARK, face: FACE.fill }); };
  flags(b, [X0, x1, Z1 - width, Z1], 'x', 1.6, F, lip, RED, rand);
  wall([X0, x1, Z1 - 0.3, Z1]);
  flags(b, [X0, X0 + width, z0, Z1 - width], 'z', 1.6, F, lip, RED, rand);
  wall([X0, X0 + 0.3, z0, Z1 - 0.3]);
  flags(b, [x1 - width, x1, z0, Z1 - width], 'z', 1.6, F, lip, RED, rand);
  wall([x1 - 0.3, x1, z0, Z1 - 0.3]);
  // The arms' west ends.
  for (const [from, to] of [[X0 + width, POOL.armSouthMaxX], [POOL.armNorthMinX, x1 - width]] as const) {
    flags(b, [from, to, z0, z0 + width], 'x', 1.6, F, lip, RED, rand);
    wall([from - 0.12 * (from < 130 ? 1 : 0), to + 0.12 * (to > 130 ? 1 : 0), z0, z0 + 0.3]);
  }
}

/** The floors: a box each, whose slabs the shader draws; grey east of the gate and on the dais, red-brown elsewhere. `walks` are the walkways' rectangles. */
export function floors(b: Stones, walks: readonly Rect[]): void {
  const lay = ([x0, x1, z0, z1]: Rect, y: number, colour: Colour, thick: number): void => { b.box([x0, y - thick, z0], [x1, y, z1], { tint: colour, face: FACE.ribbed, pitch: 1 }); };
  for (const rect of walks) lay(rect, F, RED, 0.1);
  lay([PLATFORM.minX, PLATFORM.maxX, BACK_WALL_Z, TERRACE.minZ], PLATFORM_Y, RED, 0.08);
  lay([PLATFORM.minX, PLATFORM.maxX, TERRACE.minZ, PLATFORM.maxZ], PLATFORM_Y, FLOOR, 0.08);
  const w = DAIS_COPING.width;
  lay([DAIS.minX + w, DAIS.maxX - w, DAIS.minZ + w, DAIS.maxZ - w], DAIS_TOP_Y, FLOOR, 0.08);
}

/** The low granite sill the glass wall stands on, one course of blocks. */
export function sill(b: Stones, min: Spot, max: Spot): void {
  b.box(min, max, { tint: GREY, face: FACE.ribbed, pitch: 1.8, sides: SIDES });
}

/**
 * A wall from `x0` north to `end(y)`, from `y0` up to `y1`, its face on `z` at the walkways and leaning back by `lean` for each metre of height. The wall square to it
 * at `x0` stops upright at `stop`: above the height where the face passes behind that, a strip closes the corner.
 */
export function leaningWall(b: Stones, x0: number, y1: number, y0: number, end: (y: number) => number, z: number, lean: number, stop: number): void {
  const face = (y: number): number => z - (y - F) * lean;
  const ring = (back: number): (readonly [number, number, number])[] => [[x0, y0, face(y0) - back], [end(y0), y0, face(y0) - back], [end(y1), y1, face(y1) - back], [x0, y1, face(y1) - back]];
  const look = { tint: WALL, face: FACE.ribbed, pitch: 1.45 };
  b.solid([...ring(0), ...ring(1)], look);
  b.box([x0 - 0.1, F + (z - stop) / lean - 0.1, face(y1) - 0.1], [x0, y1, stop], look);
}
