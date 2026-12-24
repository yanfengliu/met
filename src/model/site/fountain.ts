/**
 * The Koch Plaza fountains (2014, Fluidity Design for OLIN; exterior.md [P6]): a level block of dark granite as high as a seat, a round basin in it over a shallow
 * stone dome, and 48 small bronze nozzles on the rim whose jets arc inward (./jets.ts). The water stands level with the block's top and runs over it in a thin
 * film, out to the edge on the avenue's side (Hałun 2023, Adam Jones 2018 and the view of 12 June 2022, docs/research/exterior-images.md #5, #106, #107).
 * Built locally because the parts library's fountain is a raised rectangular basin with vertical jets. Origin at the square's centre, y = 0 two centimetres
 * under the block's top; every geometry is built once and shared by both fountains.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { CoatBuilder, FINISH, coat } from '../../planting/coat.js';
import type { P3 } from '../../planting/coat.js';
import { FOUNTAIN_JETS, FOUNTAIN_SIZE } from '../frame.js';
import { MeshBuilder } from '../lib/index.js';
import { NOZZLE_RADIUS, jetAngle, jetAt, jetFlight, jetHeight } from './jets.js';

/** The block's top over y = 0. */
export const FOUNTAIN_TOP = 0.02;
/**
 * How high y = 0 stands over the paving at the block's middle. In the view of 12 June 2022 the side toward the avenue stands 0.355 of the way from its own foot to
 * the eyes of the people beside it, 0.53 to 0.58 m; the paving falls 1% toward the curb, so the side toward the museum shows some 0.14 m less, and people sit on it.
 */
export const FOUNTAIN_RISE = 0.45;
/** The arris round the top is taken off by this much, a pale line in every photograph of the block. */
export const ARRIS = 0.014;
/** The pool ends a little inside the nozzles' thin tips, where Hałun 2023 has its rim. */
export const BASIN_RADIUS = 5.5;
/** The basin's floor under the water (E). */
const FLOOR_DROP = 0.16;
/** The film over the slabs, level with the pool. */
const FILM = 0.004;
export const POOL_Y = FOUNTAIN_TOP + FILM;
/** The water leaves a nozzle at the height of its lid. */
export const JET_LIP = FOUNTAIN_TOP + 0.036;
const SEGMENTS = 64;

/** Points round a circle of `radius` at height y, counter-clockwise seen from above. */
function ring(radius: number, y: number, n = SEGMENTS): Vector3[] {
  return Array.from({ length: n }, (_, k) => new Vector3(radius * Math.cos((2 * Math.PI * k) / n), y, -radius * Math.sin((2 * Math.PI * k) / n)));
}

/** The corners of a square `half` metres from its middle to its sides, counter-clockwise seen from above. */
const square = (half: number, y: number): Vector3[] => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x = 0, z = 0]) => new Vector3(x * half, y, z * half));

export interface FountainParts {
  /** The granite block with its round hole, its sides, and the basin's wall and floor (dark granite). */
  readonly stone: BufferGeometry;
  /** The 48 nozzles on the rim, faces in their own colours (src/planting/coat.ts). */
  readonly nozzles: BufferGeometry;
  /** The block's top as it is seen: the film over the slabs with its dry margin, and the pool (water). */
  readonly water: BufferGeometry;
  /** The 48 jets of second 0 in one geometry (jet): plain streams, drawn where the page's spray (src/planting/spray.ts) is not. */
  readonly jets: BufferGeometry;
}

function buildStone(): BufferGeometry {
  const b = new MeshBuilder();
  const h = FOUNTAIN_SIZE / 2;
  const top = square(h - ARRIS, FOUNTAIN_TOP);
  const hole = Array.from({ length: SEGMENTS }, (_, k): readonly [number, number] => [BASIN_RADIUS * Math.cos((2 * Math.PI * k) / SEGMENTS), BASIN_RADIUS * Math.sin((2 * Math.PI * k) / SEGMENTS)]);
  // The top face in the plane y = FOUNTAIN_TOP; (u, v) map to (x, −z), so u × v = +Y and the face looks up.
  b.planar(top.map((p): readonly [number, number] => [p.x, -p.z]), [hole], new Vector3(0, FOUNTAIN_TOP, 0), new Vector3(1, 0, 0), new Vector3(0, 0, -1));
  // The arris and the sides, down into the paving wherever it falls to.
  const [edge, foot] = [square(h, FOUNTAIN_TOP - ARRIS), square(h, -FOUNTAIN_RISE - 0.3)];
  for (let k = 0; k < 4; k += 1) {
    const next = (k + 1) % 4;
    for (const [low, high] of [[edge, top], [foot, edge]] as const) {
      const face = [low[k], low[next], high[next], high[k]].filter((p) => p !== undefined);
      b.polygon(face);
    }
  }
  // The underside, in the ground: the walk reads the block as closed.
  b.polygon([...foot].reverse());
  // The basin's wall from the rim down to the floor, facing the centre, and the floor.
  b.grid([ring(BASIN_RADIUS, FOUNTAIN_TOP - FLOOR_DROP), ring(BASIN_RADIUS, FOUNTAIN_TOP)], { wrapU: true, flip: true });
  b.polygon(ring(BASIN_RADIUS, FOUNTAIN_TOP - FLOOR_DROP));
  return b.build();
}

/** Bronze gone pale green on top, where feet and hands rub it, and near black below, where it is always wet. */
const LID = coat(0.074, 0.098, 0.089);
const SIDE = coat(0.026, 0.036, 0.031, FINISH.glass);
const INSIDE = coat(0.03, 0.052, 0.043, FINISH.glass);

/**
 * One nozzle: a small open channel, 33 cm long and 7.5 wide, that rises from its tip at the pool's edge to 4.2 cm at its outer end, where a lid covers it; the
 * water leaves at the lid's inner edge. Sizes solved from Hałun 2023 (./jets.ts `NOZZLE_RADIUS`). Local +Z runs outward from the jet's foot, +X along the ring.
 */
function nozzle(b: CoatBuilder): void {
  const [tip, end] = [-0.24, 0.09];
  const high = (z: number): number => 0.009 + (0.033 * (z - tip)) / (end - tip);
  const half = (z: number): number => 0.034 + (0.0035 * (z - tip)) / (end - tip);
  /** The plates' thickness, and the channel's floor. */
  const [plate, floor] = [0.0045, 0.006];
  const at = (side: number, z: number, y: number, inward = 0): P3 => [side * (half(z) - inward), y, z];
  b.face([at(-1, end, 0), at(1, end, 0), at(1, end, high(end)), at(-1, end, high(end))], SIDE);
  b.face([at(-1, end, high(end)), at(1, end, high(end)), at(1, 0, high(0)), at(-1, 0, high(0))], LID);
  // The end of the channel under the lid.
  b.face([at(1, 0, floor), at(-1, 0, floor), at(-1, 0, high(0)), at(1, 0, high(0))], INSIDE);
  b.face([at(-1, 0, floor, plate), at(1, 0, floor, plate), at(1, tip, floor, plate), at(-1, tip, floor, plate)], INSIDE);
  for (const s of [-1, 1]) {
    /** Turns a face of the right side into the left one's, which is its mirror image. */
    const face = (points: P3[], c: typeof LID): void => {
      b.face(s > 0 ? points : points.reverse(), c);
    };
    face([at(s, end, 0), at(s, tip, 0), at(s, tip, high(tip)), at(s, end, high(end))], SIDE);
    face([at(s, 0, high(0), plate), at(s, 0, high(0)), at(s, tip, high(tip)), at(s, tip, high(tip), plate)], LID);
    face([at(s, tip, floor, plate), at(s, 0, floor, plate), at(s, 0, high(0), plate), at(s, tip, high(tip), plate)], INSIDE);
  }
}

function buildNozzles(): BufferGeometry {
  const b = new CoatBuilder();
  for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
    const [c, s] = [Math.cos(jetAngle(k)), Math.sin(jetAngle(k))];
    b.at = new Matrix4().makeBasis(new Vector3(-s, 0, -c), new Vector3(0, 1, 0), new Vector3(c, 0, -s)).setPosition(NOZZLE_RADIUS * c, FOUNTAIN_TOP, -NOZZLE_RADIUS * s);
    nozzle(b);
  }
  return b.build();
}

function buildWater(): BufferGeometry {
  const b = new MeshBuilder();
  // One level face: what is film, pool, wet stone or dry is worked out at each point of it (src/planting/pool-shader.ts).
  b.polygon(square(FOUNTAIN_SIZE / 2 - ARRIS, POOL_Y));
  return b.build();
}

function buildJets(): BufferGeometry {
  const b = new MeshBuilder();
  // An even number, so that one of its corners is an arc's top.
  const steps = 8;
  const sides = 3;
  for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
    const a = jetAngle(k);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const height = jetHeight(a, 0);
    const flight = jetFlight(height, JET_LIP - POOL_Y);
    const path = Array.from({ length: steps + 1 }, (_, i) => {
      const [out, up] = jetAt(height, (flight * i) / steps);
      return new Vector3(out * c, JET_LIP + up, -out * s);
    });
    const side = new Vector3(-s, 0, -c);
    const rings: Vector3[][] = path.map((p, i) => {
      const next = path[Math.min(steps, i + 1)] ?? p;
      const prev = path[Math.max(0, i - 1)] ?? p;
      const up = new Vector3().crossVectors(side, next.clone().sub(prev).normalize()).normalize();
      // The solid stream spreads into spray as it falls.
      const w = 0.014 * (1 + 1.6 * (i / steps) ** 2);
      return Array.from({ length: sides }, (_, j) => {
        const q = (2 * Math.PI * j) / sides;
        return p.clone().addScaledVector(side, w * Math.cos(q)).addScaledVector(up, w * Math.sin(q));
      });
    });
    // Rings run round from `side` toward `up`, so the grid's natural front is inward; flip it to face out.
    b.grid(rings, { wrapU: true, flip: true });
  }
  return b.build();
}

let parts: FountainParts | null = null;

/** The fountain's geometries, built on first use. */
export function fountainParts(): FountainParts {
  parts ??= { stone: buildStone(), nozzles: buildNozzles(), water: buildWater(), jets: buildJets() };
  return parts;
}
