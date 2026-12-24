/**
 * The 1880 building's side walls at X ±14.5, exterior in 1880 and party walls since 1888 (south) and 1894 (north), their openings bricked up since:
 * bay by bay on the hall's pier lines (interior.md: piers 5.65 m apart), three bays of the west end block, the hall's six, and two of the east end block.
 * In 1880 only the hall's six bays had the banded pointed arches, the arch of the west front (vaux-arch.ts), its tall windows under glazed heads over a
 * ground storey of light rusticated stone with small square-headed openings; the end blocks were bare brick with round-headed openings on three tiers
 * (exterior-images.md #49, the north side, read at native size; #65, the south side; exterior.md section 9). The north side's ground storey is hidden by
 * a mound in #49 and taken to match the south's. #49 shows the hall bays' windows wider than the west front's, between light stone piers, with light
 * piers rising between the heads; the model gives them the west front's arch in brick, as exterior.md section 9 records. Today's doors stand on the floor
 * map's openings in these walls: the main floor's in bays' middles, the second floor's where gallery-plan.ts has them.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder } from '../lib/index.js';
import { openWall, type Hole } from './arches.js';
import { A_HALF, HALL_PIER_Z, L1, L2, LG, PARTY_WALL, ROOF_Y, VAUX_ARCH_SPAN, VAUX_INNER_ORDER } from './constants.js';
import { GALLERY_DOORS } from './gallery-plan.js';
import { INNER_EAST_Z, VAUX_INNER_WEST_Z } from './layout.js';
import { core } from './materials.js';
import { FACING, addBox, memo, placed, runsBetween } from './shapes.js';
import { CLEAR, COURSE, JOINT, LINTEL_Y, ORDER_PROUD, RUST_Y0, RUST_Y1, SILL_Y, SPRING_Y, archHoles } from './vaux-arch.js';
import { WALL_BASE_Y } from './vaux-front.js';

/** Pier lines of the side walls: the hall's seven, extended three bays west and two east at the same spacing. */
export const SIDE_BAY = (HALL_PIER_Z[6] - HALL_PIER_Z[0]) / 6;
export const SIDE_LINES: readonly number[] = [-3, -2, -1].map((k) => HALL_PIER_Z[0] + k * SIDE_BAY).concat([...HALL_PIER_Z], [1, 2].map((k) => HALL_PIER_Z[6] + k * SIDE_BAY));
/** Bays of the side walls with a main-floor door (floor map, floor 1 openings in the X ±14.5 walls). */
const DOOR_BAYS: Readonly<Record<Side, readonly number[]>> = { south: [2, 5, 6, 9], north: [4, 5, 6, 9] };
/** The hall's six bays, between the end blocks. */
const isHall = (i: number): boolean => i >= 3 && i <= 8;

type Side = 'south' | 'north';
const SIDES: readonly (readonly [Side, number, number, number])[] = [
  ['south', -A_HALF, FACING.south, -1],
  ['north', A_HALF, FACING.north, 1],
];

/** The second-floor doors through a side wall (gallery-plan.ts), as the brick is cut for their linings: from, to and head, world Z and metres over L2. */
const secondDoors = (side: Side): { readonly z0: number; readonly z1: number; readonly height: number }[] =>
  GALLERY_DOORS.filter((d) => d.axis === 1 && Math.abs(d.at) > PARTY_WALL_INNER && Math.abs(d.at) < A_HALF && d.at > 0 === (side === 'north')).map((d) => ({ z0: d.from - CUT, z1: d.to + CUT, height: d.head + CUT }));
const PARTY_WALL_INNER = A_HALF - PARTY_WALL;
const CUT = 0.03;
/** Blind openings' depth: bricked up flush with the 1880 frames' back. */
const BLIND = 0.2;
/** The hall bays' small square-headed openings in the rusticated ground storey (#65): two courses tall, on the fifth and sixth. */
const SMALL = { width: 1.2, sill: RUST_Y0 + 4 * COURSE, head: RUST_Y0 + 6 * COURSE } as const;
/** The end blocks' round-headed openings, two to a bay on each tier (#49 shows about five on the west block's three bays). */
const PAIR = [-1.4, 1.4] as const;
const TIERS = [
  { sill: LG + 2.0, height: 2.2 },
  { sill: L1 + 1.2, height: 4.0 },
  { sill: L2 + 1.0, height: 3.2 },
] as const;
/** An end block's main-floor door, cut through its bare brick. */
const END_DOOR_HEIGHT = 4.0;

/** The stretches a side wall is built in, as the lines they run between: a bay each, but one for each pair of bays whose line a second-floor door crosses. */
function stretches(side: Side): (readonly [from: number, to: number])[] {
  const crossed = SIDE_LINES.map((z) => secondDoors(side).some((d) => d.z0 < z + 0.05 && d.z1 > z - 0.05));
  const out: (readonly [number, number])[] = [];
  let from = 0;
  for (let k = 1; k < SIDE_LINES.length; k += 1) {
    if (crossed[k] === true && k + 1 < SIDE_LINES.length) continue;
    out.push([from, k]);
    from = k;
  }
  return out;
}

/**
 * A stretch of the wall from `z0` to `z1` over bays [from, to): each hall bay's arch, blind or a door, each end bay's round-headed openings, and today's
 * doors on both floors. In the wall's frame x runs along +Z on the south side and along −Z on the north.
 */
function sideStretch(side: Side, [from, to]: readonly [number, number], z0: number, z1: number): BufferGeometry {
  const base = WALL_BASE_Y;
  const holes: Hole[] = [];
  const sign = side === 'south' ? 1 : -1;
  const local = (z: number): number => sign * (z - (z0 + z1) / 2);
  const second = secondDoors(side)
    .filter((d) => d.z0 > z0 && d.z1 < z1)
    .map((d): Hole => ({ x: local((d.z0 + d.z1) / 2), y: L2 - base, width: d.z1 - d.z0, height: d.height }));
  // A blind niche gives way to a second-floor door that meets it.
  const clear = (x: number, width: number): boolean => second.every((d) => Math.abs((d.x ?? 0) - x) > (d.width + width) / 2 + 0.05);
  for (let i = from; i < to; i += 1) {
    const x = local(bayZ(i));
    const door = DOOR_BAYS[side].includes(i);
    if (isHall(i)) {
      holes.push({ x, y: SMALL.sill - base, width: SMALL.width, height: SMALL.head - SMALL.sill, depth: BLIND });
      holes.push(...archHoles(x, base, { sill: door ? L1 : SILL_Y, through: door }, clear(x, CLEAR)));
      continue;
    }
    TIERS.forEach((tier, level) => {
      if (level === 1 && door) return;
      for (const off of PAIR) if (level < 2 || clear(x + off, 1.3)) holes.push({ head: 'round', x: x + off, y: tier.sill - base, width: 1.3, height: tier.height, depth: BLIND });
    });
    if (door) holes.push({ x, y: L1 - base, width: CLEAR, height: END_DOOR_HEIGHT });
  }
  return openWall({ width: z1 - z0, height: ROOF_Y - WALL_BASE_Y, thickness: PARTY_WALL, holes: [...holes, ...second], openEnds: true });
}

/** One side's wall from its west end to its corner door, in a piece: its stretches end to end, x along the wall from the first line, its outer face on z = 0. */
function sideRun(side: Side): { readonly geometry: BufferGeometry; readonly z0: number } {
  const first = SIDE_LINES[0] ?? 0;
  // The west end's plain stretch belongs to the first bays' piece where a door crosses the line between them.
  const z0 = secondDoors(side).some((d) => d.z0 < first && d.z1 > first) ? VAUX_INNER_WEST_Z : first;
  const sign = side === 'south' ? 1 : -1;
  const geometry = memo(`vaux-side:${side}`, () => {
    const b = new MeshBuilder();
    for (const bays of stretches(side)) {
      const from = bays[0] === 0 ? z0 : (SIDE_LINES[bays[0]] ?? 0);
      const to = SIDE_LINES[bays[1]] ?? 0;
      b.append(sideStretch(side, bays, from, to), new Matrix4().makeTranslation(sign * ((from + to) / 2 - z0), 0, 0));
    }
    return b.build();
  });
  return { geometry, z0 };
}

/** The side walls, from the footings to the roof, with the plain stretches beyond the end bays. */
export function vauxSideWalls(kit: Kit): void {
  const height = ROOF_Y - WALL_BASE_Y;
  const last = SIDE_LINES[SIDE_LINES.length - 1] ?? 0;
  for (const [side, x, facing] of SIDES) {
    const inner = side === 'south' ? x + PARTY_WALL : x - PARTY_WALL;
    const { geometry, z0 } = sideRun(side);
    kit.add(geometry, core.vauxBrick, placed(x, WALL_BASE_Y, z0, facing));
    if (z0 > VAUX_INNER_WEST_Z) addBox(kit, core.vauxBrick, x, WALL_BASE_Y, VAUX_INNER_WEST_Z, inner, WALL_BASE_Y + height, z0);
    // Beyond the last bay, the second-floor door in the corner of the east wall, into gallery 603 or 633: open to that wall's inner face.
    const corner = secondDoors(side).find((d) => d.z0 > last);
    if (corner === undefined) throw new Error(`The ${side} side wall has no door at its east end.`);
    addBox(kit, core.vauxBrick, x, WALL_BASE_Y, last, inner, WALL_BASE_Y + height, corner.z0);
    addBox(kit, core.vauxBrick, x, WALL_BASE_Y, corner.z0, inner, L2, INNER_EAST_Z);
    addBox(kit, core.vauxBrick, x, L2 + corner.height, corner.z0, inner, WALL_BASE_Y + height, INNER_EAST_Z);
  }
}

/** The middle of bay i along Z. */
const bayZ = (i: number): number => ((SIDE_LINES[i] ?? 0) + (SIDE_LINES[i + 1] ?? 0)) / 2;
const HALL_Z0 = SIDE_LINES[3] ?? 0;
const HALL_Z1 = SIDE_LINES[9] ?? 0;
const HALL_BAYS = [3, 4, 5, 6, 7, 8] as const;

/**
 * Granite trim of the side walls' hall bays (#49, #65): the rusticated ground storey round its small openings, the main floor's band, the windows'
 * aprons, the jambs' inner order and the impost band; the end blocks stay bare brick. The heads over the band have no voussoirs: they stand above the
 * second floor, where the picture galleries' walls cover them from every side.
 */
export function vauxSideArcadeTrim(kit: Kit): void {
  for (const [side, x, , out] of SIDES) {
    const face = (z0: number, z1: number, y0: number, y1: number, back: number, proud: number): void => {
      addBox(kit, core.granite, x + out * back, y0, z0, x + out * (back + proud), y1, z1);
    };
    const doors = HALL_BAYS.filter((i) => DOOR_BAYS[side].includes(i));
    for (let j = 0; j < 10; j++) {
      const y0 = RUST_Y0 + j * COURSE;
      const y1 = y0 + COURSE;
      const small = y0 < SMALL.head - 1e-6 && y1 > SMALL.sill + 1e-6;
      const gaps = small ? HALL_BAYS.map((i): [number, number] => [bayZ(i) - SMALL.width / 2, bayZ(i) + SMALL.width / 2]) : [];
      for (const [z0, z1] of runsBetween(HALL_Z0, HALL_Z1, gaps)) {
        face(z0, z1, y0, y1, 0, 0.06);
        face(z0, z1, y0, y1 - JOINT, 0.06, 0.04);
      }
    }
    const doorGaps = doors.map((i): [number, number] => [bayZ(i) - CLEAR / 2, bayZ(i) + CLEAR / 2]);
    for (const [z0, z1] of runsBetween(HALL_Z0, HALL_Z1, doorGaps)) face(z0, z1, RUST_Y1, L1 + 0.12, 0, 0.08);
    face(HALL_Z0, HALL_Z1, LINTEL_Y, SPRING_Y, 0, 0.08);
    for (const i of HALL_BAYS) {
      const door = doors.includes(i);
      const z = bayZ(i);
      if (!door) face(z - VAUX_ARCH_SPAN / 2, z + VAUX_ARCH_SPAN / 2, L1 + 0.12, SILL_Y, 0, 0.05);
      for (const s of [-1, 1]) {
        const edge = z + s * (CLEAR / 2);
        face(Math.min(edge, edge + s * VAUX_INNER_ORDER), Math.max(edge, edge + s * VAUX_INNER_ORDER), door ? L1 : SILL_Y, LINTEL_Y, 0, ORDER_PROUD);
      }
    }
  }
}
