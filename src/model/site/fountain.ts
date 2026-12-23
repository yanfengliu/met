/**
 * The Koch Plaza fountains (2014, Fluidity Design for OLIN; exterior.md [P6]): a square of dark granite flush with the paving, a round basin inside it over a
 * shallow stone dome, and 48 troughs on the rim whose jets arc inward (./jets.ts). Hałun 2023 shows the water running over the whole square, so the slabs
 * outside the ring lie under a thin film too, and the troughs as long dark wedges, thick at the outer end where the water leaves them.
 * Built locally because the parts library's fountain is a raised rectangular basin with vertical jets. Origin at the square's centre, y = 0 at the
 * plaza paving; every geometry is built once and shared by both fountains.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { CoatBuilder, FINISH, coat } from '../../planting/coat.js';
import { FOUNTAIN_JETS, FOUNTAIN_SIZE } from '../frame.js';
import { MeshBuilder } from '../lib/index.js';
import { NOZZLE_RADIUS, jetAngle, jetAt, jetFlight, jetHeight } from './jets.js';

/** The square's top stands this far above the paving round it (E: a 2 cm arris). */
export const FOUNTAIN_TOP = 0.02;
/** Basin radius: the orthophoto's ring of spray is about 11 m across inside the 13.8 m square (E). */
const BASIN_RADIUS = 6.0;
/** The pool lies this far below the square's top, over a floor 5 cm deeper. */
const WATER_DROP = 0.035;
const FLOOR_DROP = WATER_DROP + 0.05;
/** The film over the slabs, and the dry margin it leaves at the square's edge (E). */
const FILM = 0.006;
const MARGIN = 0.1;
/** The water leaves a trough this far above the pool. */
export const JET_LIP = FOUNTAIN_TOP + 0.105;
export const POOL_Y = FOUNTAIN_TOP - WATER_DROP;
const SEGMENTS = 64;

/** Points round a circle of `radius` at height y, counter-clockwise seen from above. */
function ring(radius: number, y: number, n = SEGMENTS): Vector3[] {
  return Array.from({ length: n }, (_, k) => new Vector3(radius * Math.cos((2 * Math.PI * k) / n), y, -radius * Math.sin((2 * Math.PI * k) / n)));
}

/** The same points pushed out to the square `half` metres from its middle to its sides. */
function square(half: number, y: number): Vector3[] {
  return ring(1, y).map((p) => new Vector3(p.x, 0, p.z).multiplyScalar(half / Math.max(Math.abs(p.x), Math.abs(p.z))).setY(y));
}

export interface FountainParts {
  /** The granite square with its round hole, its sides, and the basin's wall and floor (dark granite). */
  readonly stone: BufferGeometry;
  /** The 48 troughs on the rim, faces in their own colours (src/planting/coat.ts). */
  readonly nozzles: BufferGeometry;
  /** The film over the slabs and the pool (water). */
  readonly water: BufferGeometry;
  /** The 48 jets of second 0 in one geometry (jet): plain streams, drawn where the page's spray (src/planting/spray.ts) is not. */
  readonly jets: BufferGeometry;
}

function buildStone(): BufferGeometry {
  const b = new MeshBuilder();
  const h = FOUNTAIN_SIZE / 2;
  const hole = Array.from({ length: SEGMENTS }, (_, k): readonly [number, number] => [BASIN_RADIUS * Math.cos((2 * Math.PI * k) / SEGMENTS), BASIN_RADIUS * Math.sin((2 * Math.PI * k) / SEGMENTS)]);
  // The top face in the plane y = FOUNTAIN_TOP; (u, v) map to (x, −z), so u × v = +Y and the face looks up.
  const outline: readonly (readonly [number, number])[] = [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ];
  b.planar(outline, [hole], new Vector3(0, FOUNTAIN_TOP, 0), new Vector3(1, 0, 0), new Vector3(0, 0, -1));
  // Outer sides, down into the paving, and the underside there.
  b.box([-h, -0.3, -h], [h, FOUNTAIN_TOP, h], ['+y']);
  // The basin's wall from the rim down to the floor, facing the centre, and the floor.
  b.grid([ring(BASIN_RADIUS, FOUNTAIN_TOP - FLOOR_DROP), ring(BASIN_RADIUS, FOUNTAIN_TOP)], { wrapU: true, flip: true });
  b.polygon(ring(BASIN_RADIUS, FOUNTAIN_TOP - FLOOR_DROP));
  return b.build();
}

const TROUGH = coat(0.07, 0.078, 0.068, FINISH.metal);
const INSIDE = coat(0.012, 0.014, 0.013, FINISH.glass);

/** One trough: a hollow wedge 0.62 m long, its thin end toward the middle. Local +Z runs outward and +X along the ring, y = 0 on the slab. */
function trough(b: CoatBuilder): void {
  const [z0, z1] = [-0.38, 0.24];
  const [w0, w1] = [0.02, 0.066];
  const [h0, h1] = [0.022, 0.13];
  const rail = 0.012;
  const sunk = 0.02;
  b.face([[-w0, 0, z0], [w0, 0, z0], [w1, 0, z1], [-w1, 0, z1]], TROUGH);
  b.face([[w0, 0, z0], [w0, h0, z0], [w1, h1, z1], [w1, 0, z1]], TROUGH);
  b.face([[-w1, 0, z1], [-w1, h1, z1], [-w0, h0, z0], [-w0, 0, z0]], TROUGH);
  b.face([[-w1, 0, z1], [w1, 0, z1], [w1, h1, z1], [-w1, h1, z1]], TROUGH);
  b.face([[w0, 0, z0], [-w0, 0, z0], [-w0, h0, z0], [w0, h0, z0]], TROUGH);
  // The two rails along the top, the lip at the outer end, and the channel between them.
  const [z2, h2] = [z1 - 0.02, h1 - ((h1 - h0) * 0.02) / (z1 - z0)];
  b.face([[w0 - rail, h0, z0], [w1 - rail, h2, z2], [w1, h2, z2], [w0, h0, z0]], TROUGH);
  b.face([[-w0, h0, z0], [-w1, h2, z2], [-w1 + rail, h2, z2], [-w0 + rail, h0, z0]], TROUGH);
  b.face([[-w1, h2, z2], [-w1, h1, z1], [w1, h1, z1], [w1, h2, z2]], TROUGH);
  b.face([[-w0 + rail, h0, z0], [-w1 + rail, h2 - sunk, z2], [w1 - rail, h2 - sunk, z2], [w0 - rail, h0, z0]], INSIDE);
  b.face([[w0 - rail, h0, z0], [w1 - rail, h2 - sunk, z2], [w1 - rail, h2, z2]], INSIDE);
  b.face([[-w1 + rail, h2, z2], [-w1 + rail, h2 - sunk, z2], [-w0 + rail, h0, z0]], INSIDE);
  b.face([[w1 - rail, h2 - sunk, z2], [-w1 + rail, h2 - sunk, z2], [-w1 + rail, h2, z2], [w1 - rail, h2, z2]], INSIDE);
}

function buildNozzles(): BufferGeometry {
  const b = new CoatBuilder();
  for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
    const [c, s] = [Math.cos(jetAngle(k)), Math.sin(jetAngle(k))];
    b.at = new Matrix4().makeBasis(new Vector3(-s, 0, -c), new Vector3(0, 1, 0), new Vector3(c, 0, -s)).setPosition(NOZZLE_RADIUS * c, FOUNTAIN_TOP - 0.004, -NOZZLE_RADIUS * s);
    // The pool's edge runs under the troughs' inner ends: each stands on the slab.
    b.at.multiply(new Matrix4().makeTranslation(0, 0, 0.42));
    trough(b);
  }
  return b.build();
}

function buildWater(): BufferGeometry {
  const b = new MeshBuilder();
  // The film from the square's edge to the rim, the lip it runs over, and the pool, level over the dome that shows when the water is off; all face up.
  b.grid([square(FOUNTAIN_SIZE / 2 - MARGIN, FOUNTAIN_TOP + FILM), ring(BASIN_RADIUS, FOUNTAIN_TOP + FILM), ring(BASIN_RADIUS - 0.7, POOL_Y)], { wrapU: true });
  b.polygon(ring(BASIN_RADIUS - 0.7, POOL_Y));
  const water = b.build();
  // Water lies level whatever it runs over: no edge of the mesh shows in what it mirrors.
  const normal = water.getAttribute('normal');
  for (let k = 0; k < normal.count; k += 1) normal.setXYZ(k, 0, 1, 0);
  return water;
}

function buildJets(): BufferGeometry {
  const b = new MeshBuilder();
  const steps = 9;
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
      const w = 0.022 * (1 + 1.6 * (i / steps) ** 2);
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
