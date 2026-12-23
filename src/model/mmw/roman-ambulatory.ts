/**
 * The covered walk round the Roman court: its flat ceiling with the lighting, its walls with their doorways, and the glazed cases along the west wall.
 * Read in docs/research/interior-images.md #P6, #113, #114, #115 and #120: a warm grey-brown ceiling with rows of small lamps and sunk tracks, plain warm walls with a fine
 * double line under the ceiling and a dark skirting, cases in the wall's own colour that stand out from the west wall. The floor map has no wall on that side, where
 * the building's party wall runs 5.6 m farther out, so the wall here is this court's own.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { cached } from '../lib/cache.js';
import { MeshBuilder, ProfilePen } from '../lib/index.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { LEVEL_1, LEVEL_2_FRONT, SLAB } from './dims.js';
import { endBeam } from './roman-order.js';
import { SPOT_LAMPS, SQUARE_LAMPS, TRACKS } from './roman-lamps.js';
import type { Painted } from './roman-paint.js';
import { TONE } from './roman-paint.js';
import { CEILING_Y, COLUMN_LINE, DOOR_HEAD, DORIC_Y, EAST_DOORS, END_X, FLOOR_Y, LOWER_FACE, NORTH_DOORS, NORTH_OPENING, ROW_X, SOUTH_OPENING, WALLS, WEST_DOORS } from './roman-plan.js';
import { ROMAN_COURT } from './wings.js';

const [CX0, CZ0, CX1, CZ1] = ROMAN_COURT;
/** The rooms beside the court reach this high under the second floor. */
const WALL_TOP = LEVEL_2_FRONT - SLAB;
const THICK = 0.225;
const HEAD_Y = FLOOR_Y + DOOR_HEAD;
/** The walls' facing stands this far before the masonry the partitions build. */
const FACING = 0.03;
const PARTITION = '#e4dccd';

interface Wall {
  /** Where its masonry's middle runs, and which way the court lies from it. */
  readonly line: number;
  readonly inward: 1 | -1;
  readonly isX: boolean;
  readonly from: number;
  readonly to: number;
  readonly doors: readonly (readonly [number, number])[];
  /** A gap from floor to ceiling that columns divide. */
  readonly opening?: readonly [number, number];
}
const WALL_RUNS: readonly Wall[] = [
  { line: CZ0, inward: 1, isX: true, from: WALLS.south, to: WALLS.north, doors: WEST_DOORS },
  { line: CZ1, inward: -1, isX: true, from: WALLS.south, to: WALLS.north, doors: EAST_DOORS },
  { line: CX0, inward: 1, isX: false, from: WALLS.west, to: WALLS.east, doors: [], opening: SOUTH_OPENING },
  { line: CX1, inward: -1, isX: false, from: WALLS.west, to: WALLS.east, doors: NORTH_DOORS, opening: NORTH_OPENING },
];

/** A box on a wall: `a` along it, `o` from its bare face into the room (negative: into the masonry). */
function onWall(into: Painted, wall: Wall, colour: string, work: 'plaster' | 'limestone' | 'slate' | 'metal', a0: number, a1: number, y0: number, y1: number, o0: number, o1: number): void {
  if (a1 - a0 < 1e-6) return;
  const face = wall.line + wall.inward * THICK;
  const p0 = face + wall.inward * o0;
  const p1 = face + wall.inward * o1;
  if (wall.isX) into.box(colour, work, a0, y0, p0, a1, y1, p1);
  else into.box(colour, work, p0, y0, a0, p1, y1, a1);
}

/** The piers at an opening's jambs: how wide they are along the wall, and their mouldings' reach. */
const PIER = 1.19;
const LIP = 0.06;

/** The stretches of a wall between its openings and the piers beside them. */
function solid(wall: Wall): [number, number][] {
  const open = wall.opening ? [[wall.opening[0] - PIER - LIP, wall.opening[1] + PIER + LIP] as const] : [];
  const gaps = [...wall.doors, ...open].sort((p, q) => p[0] - q[0]);
  const out: [number, number][] = [];
  let from = wall.from;
  for (const [a, b] of gaps) {
    out.push([from, a]);
    from = b;
  }
  out.push([from, wall.to]);
  return out;
}

function walls(into: Painted): void {
  // The west wall between the partitions the floor map has, and the short one missing at the north-east corner.
  into.box(PARTITION, 'plaster', -131.65, LEVEL_1, CZ0 - THICK, CX1 + THICK, WALL_TOP, CZ0 + THICK);
  into.box(PARTITION, 'plaster', -102.65, LEVEL_1, CZ1 - THICK, CX1 - THICK, WALL_TOP, CZ1 + THICK);
  for (const wall of WALL_RUNS) {
    const top = CEILING_Y;
    for (const [a, b] of solid(wall)) {
      onWall(into, wall, TONE.wall, 'plaster', a, b, FLOOR_Y + 0.24, top, 0, FACING);
      onWall(into, wall, TONE.slate, 'slate', a, b, FLOOR_Y, FLOOR_Y + 0.24, 0, FACING + 0.02);
      for (const y of [top - 0.36, top - 0.27]) onWall(into, wall, TONE.wall, 'plaster', a, b, y, y + 0.03, FACING, FACING + 0.022);
    }
    for (const [a, b] of wall.doors) {
      // The wall over the doorway, which the partitions leave open to the slab.
      onWall(into, wall, PARTITION, 'plaster', a, b, HEAD_Y, WALL_TOP, -2 * THICK, 0);
      onWall(into, wall, TONE.wall, 'plaster', a, b, HEAD_Y, top, 0, FACING);
      for (const y of [top - 0.36, top - 0.27]) onWall(into, wall, TONE.wall, 'plaster', a, b, y, y + 0.03, FACING, FACING + 0.022);
      // Its limestone frame: an outer and an inner band, a frieze and a small cornice.
      for (const [c0, c1, o] of [[a - 0.22, a - 0.08, 0.075], [a - 0.08, a, 0.05], [b, b + 0.08, 0.05], [b + 0.08, b + 0.22, 0.075]] as const) {
        onWall(into, wall, TONE.limestone, 'limestone', c0, c1, FLOOR_Y + 0.24, HEAD_Y, FACING, o);
        onWall(into, wall, TONE.limestone, 'limestone', c0, c1, FLOOR_Y, FLOOR_Y + 0.24, FACING + 0.02, o + 0.012);
      }
      onWall(into, wall, TONE.limestone, 'limestone', a - 0.22, b + 0.22, HEAD_Y, HEAD_Y + 0.08, FACING, 0.05);
      onWall(into, wall, TONE.limestone, 'limestone', a - 0.22, b + 0.22, HEAD_Y + 0.08, HEAD_Y + 0.22, FACING, 0.075);
      onWall(into, wall, TONE.limestone, 'limestone', a - 0.22, b + 0.22, HEAD_Y + 0.22, HEAD_Y + 0.42, FACING, 0.045);
      onWall(into, wall, TONE.limestone, 'limestone', a - 0.27, b + 0.27, HEAD_Y + 0.42, HEAD_Y + 0.48, FACING, 0.1);
      onWall(into, wall, TONE.limestone, 'limestone', a - 0.33, b + 0.33, HEAD_Y + 0.48, HEAD_Y + 0.56, FACING, 0.17);
    }
  }
}

/** The square piers at the jambs of the end openings, with the columns' plinth and a moulded capital, under the beam. */
function endPiers(into: Painted): void {
  const half = 0.42;
  for (const [x, opening] of [[END_X[0], SOUTH_OPENING], [END_X[1], NORTH_OPENING]] as const) {
    for (const [z, wide, dir] of [[opening[0], PIER, -1], [opening[1], PIER, 1]] as const) {
      const z0 = Math.min(z, z + dir * wide);
      const z1 = Math.max(z, z + dir * wide);
      const box = (y0: number, y1: number, d: number): void => { into.box(TONE.limestone, 'limestone', x - half - d, y0, z0 - d, x + half + d, y1, z1 + d); };
      box(FLOOR_Y, FLOOR_Y + 0.22, LIP);
      box(FLOOR_Y + 0.22, FLOOR_Y + 0.36, 0.035);
      box(FLOOR_Y + 0.36, DORIC_Y - 0.42, 0);
      box(DORIC_Y - 0.42, DORIC_Y - 0.37, 0.025);
      box(DORIC_Y - 0.37, DORIC_Y - 0.2, 0);
      box(DORIC_Y - 0.2, DORIC_Y - 0.13, 0.045);
      box(DORIC_Y - 0.13, DORIC_Y, 0.08);
    }
    endBeam(into, x, opening[0] - PIER, opening[1] + PIER, WALL_TOP);
  }
}

function ceiling(into: Painted): void {
  const [x0, z0, x1, z1] = COLUMN_LINE;
  const b = LOWER_FACE;
  const [y0, y1] = [CEILING_Y, CEILING_Y + 0.15];
  into.box(TONE.ceiling, 'plaster', CX0, y0, CZ0 + THICK, CX1, y1, z0 - b);
  into.box(TONE.ceiling, 'plaster', CX0, y0, z1 + b, CX1, y1, CZ1);
  into.box(TONE.ceiling, 'plaster', CX0, y0, z0 - b, x0 - b, y1, z1 + b);
  into.box(TONE.ceiling, 'plaster', x1 + b, y0, z0 - b, CX1, y1, z1 + b);
  // Air slots along the walls, the tracks, and the square lamps' rims.
  for (const x of [-129, -119, -109]) for (const z of [WALLS.west + 0.45, WALLS.east - 0.45]) into.box(TONE.shadowGap, 'plaster', x - 1.6, y0 - 0.004, z - 0.05, x + 1.6, y0, z + 0.05);
  for (const [tx0, tz0, tx1, tz1] of TRACKS) into.box(TONE.shadowGap, 'metal', tx0 - 0.02, y0 - 0.008, tz0 - 0.02, tx1 + 0.02, y0, tz1 + 0.02);
  for (const { x, z } of SQUARE_LAMPS) into.box(TONE.shadowGap, 'metal', x - 0.1, y0 - 0.006, z - 0.1, x + 0.1, y0, z + 0.1);
}

const UP = new Vector3(0, 1, 0);

/** Where a group's spotlights hang on their track, and the way each one looks. */
function spots(): { readonly foot: Vector3; readonly aim: Vector3 }[] {
  return SPOT_LAMPS.flatMap((lamp, i) => {
    const [ax, ay, az] = lamp.aim ?? [lamp.x, FLOOR_Y, lamp.z];
    const centre = new Vector3(lamp.x, CEILING_Y, lamp.z);
    const aim = new Vector3(ax, ay, az).sub(centre).normalize();
    // Along the track, which runs square to the plan of the aim, near enough.
    const line = Math.abs(aim.x) > Math.abs(aim.z) ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
    const n = i % 3 === 0 ? 3 : 2;
    return Array.from({ length: n }, (_, k) => {
      const step = (k - (n - 1) / 2) * 0.32;
      return { foot: centre.clone().addScaledVector(line, step), aim: aim.clone().addScaledVector(line, -step * 0.5).normalize() };
    });
  });
}

const BARREL = 0.17;
const barrel = (): BufferGeometry => cached('roman-court-barrel', {}, () => {
  const b = new MeshBuilder();
  latheInto(b, { points: [[0, 0], [0.036, 0], [0.047, 0.03], [0.047, BARREL], [0, BARREL]], closed: false }, { segments: 7 });
  return b.build();
});

/** Along a spotlight's barrel, `out` metres from its middle towards what it lights. */
const aimed = (foot: Vector3, aim: Vector3, out: number): Matrix4 =>
  new Matrix4().compose(foot.clone().addScaledVector(UP, -0.14).addScaledVector(aim, out), new Quaternion().setFromUnitVectors(UP, aim), new Vector3(1, 1, 1));

/** One spotlight on a track at `foot`: the stem, then the barrel, tilted to its aim and hung by its middle. */
export function spotlight(into: Painted, foot: Vector3, aim: Vector3): void {
  into.box(TONE.white, 'metal', foot.x - 0.012, foot.y - 0.11, foot.z - 0.012, foot.x + 0.012, foot.y - 0.008, foot.z + 0.012);
  into.add(TONE.white, 'metal', barrel(), aimed(foot, aim, -BARREL / 2));
}

function fittings(into: Painted): void {
  for (const { foot, aim } of spots()) spotlight(into, foot, aim);
}

/** A disc as wide as a barrel's mouth, its axis up. */
const lens = (): BufferGeometry => cached('roman-court-lens', {}, () => {
  const b = new MeshBuilder();
  const rim = (y: number): Vector3[] => Array.from({ length: 7 }, (_, i) => new Vector3(0.038 * Math.cos((2 * Math.PI * i) / 7), y, -0.038 * Math.sin((2 * Math.PI * i) / 7)));
  const [low, high] = [rim(0), rim(0.004)];
  b.polygon(high);
  b.polygon([...low].reverse());
  low.forEach((p, i) => { const j = (i + 1) % 7; b.polygon([p, low[j] ?? p, high[j] ?? p, high[i] ?? p]); });
  return b.build();
});

/** The lamps' bright faces: the squares in the ceiling and the mouths of the spotlights. */
export function lenses(into: Painted): void {
  for (const { x, z } of SQUARE_LAMPS) into.box('#ffffff', 'plaster', x - 0.075, CEILING_Y - 0.012, z - 0.075, x + 0.075, CEILING_Y - 0.006, z + 0.075);
  for (const { foot, aim } of spots()) into.add('#ffffff', 'plaster', lens(), aimed(foot, aim, BARREL / 2 - 0.002));
}

/** The cases before the west wall: one to a bay, out from the wall by CASE_DEPTH. Sizes from P6 and #114. */
export const CASES = ROW_X.slice(0, -1).map((x, i) => ({ x: (x + (ROW_X[i + 1] ?? x)) / 2, half: 1.95 }));
export const CASE_DEPTH = 1;
export const CASE_BASE = 0.36;
export const CASE_GLASS = 2.0;

/** A pot's outline as turned: radius and height in parts of its height. */
const POTS: readonly (readonly (readonly [number, number])[])[] = [
  // Neck amphora, krater, hydria's body, cup on a foot, oinochoe.
  [[0, 0], [0.15, 0], [0.16, 0.03], [0.08, 0.07], [0.2, 0.25], [0.28, 0.48], [0.26, 0.64], [0.12, 0.75], [0.1, 0.9], [0.17, 0.96], [0.17, 1], [0, 1]],
  [[0, 0], [0.2, 0], [0.21, 0.05], [0.12, 0.1], [0.22, 0.28], [0.31, 0.45], [0.32, 0.7], [0.4, 0.95], [0.41, 1], [0, 0.98]],
  [[0, 0], [0.16, 0], [0.12, 0.05], [0.24, 0.3], [0.33, 0.55], [0.3, 0.7], [0.12, 0.78], [0.11, 0.92], [0.19, 1], [0, 1]],
  [[0, 0], [0.32, 0], [0.3, 0.06], [0.1, 0.14], [0.1, 0.4], [0.35, 0.55], [0.75, 0.86], [0.8, 1], [0, 0.95]],
  [[0, 0], [0.18, 0], [0.18, 0.04], [0.3, 0.25], [0.32, 0.45], [0.2, 0.66], [0.11, 0.78], [0.13, 0.95], [0.16, 1], [0, 1]],
];
/** A pot of that outline, one metre high. */
const pot = (shape: number): BufferGeometry => cached('roman-court-pot', { shape }, () => {
  const b = new MeshBuilder();
  latheInto(b, { points: POTS[shape] ?? [], closed: false }, { segments: 11, profileCreaseDeg: 60 });
  return b.build();
});
const CLAY = ['#8c4a2c', '#2a211d', '#9c5836', '#3a2a22', '#a9927a'] as const;

/** Five cases with pots on blocks of different heights, all painted a little lighter than the wall: the kind of thing they hold in P6, no work in particular. */
function cases(into: Painted): void {
  const back = WALLS.west + FACING;
  const front = back + CASE_DEPTH;
  CASES.forEach(({ x, half }, c) => {
    const top = FLOOR_Y + CASE_BASE + CASE_GLASS;
    into.box(TONE.shadowGap, 'plaster', x - half + 0.06, FLOOR_Y, back, x + half - 0.06, FLOOR_Y + 0.05, front - 0.06);
    into.box(TONE.case, 'plaster', x - half, FLOOR_Y + 0.05, back, x + half, FLOOR_Y + CASE_BASE, front);
    into.box(TONE.case, 'plaster', x - half + 0.03, FLOOR_Y + CASE_BASE, back, x + half - 0.03, top, back + 0.03);
    into.box(TONE.case, 'plaster', x - half, top, back, x + half, top + 0.12, front);
    for (let k = 0; k < 6; k += 1) {
      const px = x + (k - 2.5) * 0.6 + 0.08 * Math.sin(5.1 * k + c);
      const pz = back + 0.52 + 0.14 * Math.sin(2.3 * k + 1.7 * c);
      const block = 0.12 + 0.17 * ((k * 2 + c) % 4);
      const base = FLOOR_Y + CASE_BASE;
      into.box(TONE.case, 'plaster', px - 0.19, base, pz - 0.19, px + 0.19, base + block, pz + 0.19);
      const shape = (k * 3 + c * 2) % POTS.length;
      const tall = 0.26 + 0.09 * ((k + 2 * c) % 4);
      const wide = Math.max(...(POTS[shape] ?? []).map(([r]) => r));
      const s = Math.min(tall, 0.17 / wide);
      into.add(CLAY[(k + 2 * c) % CLAY.length] ?? CLAY[0], 'metal', pot(shape), new Matrix4().makeScale(s, s, s).setPosition(px, base + block, pz));
    }
  });
}

/** The face of the mezzanine that crosses the south opening behind its columns, with the rail's track on it. */
function mezzanineFace(into: Painted): void {
  const [z0, z1] = SOUTH_OPENING;
  const x = END_X[0] - 0.42;
  const profile = new ProfilePen(0, 0).to(0.05, 0).to(0.05, 0.12).to(0.02, 0.14).to(0.02, 1.32).to(0.07, 1.36).to(0.07, 1.46).to(0, 1.46).close();
  sweepInto(into.b, profile, [[x, MEZZANINE_FACE_Y, z1], [x, MEZZANINE_FACE_Y, z0]]);
  into.as(TONE.wall, 'plaster');
}
/** Under the floor of the galleries that look down from it (./dims.ts LEVEL_1M_SOUTH), whose edge it covers. */
export const MEZZANINE_FACE_Y = 9.36 - 1.46;

export function ambulatory(into: Painted): void {
  ceiling(into);
  walls(into);
  endPiers(into);
  mezzanineFace(into);
  fittings(into);
  cases(into);
}
