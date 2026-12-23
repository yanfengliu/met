/**
 * Chapter `roche-steps-lehman-1975`: Roche Dinkeloo's front steps of 1969–70 (history.md section 6: `steps-landing`, `steps-flight`, `steps-railings`).
 * Form, from interior.md "How the front steps reach the main floor" (map shifted 3.1 m, spec World frame) and the 2018 orthophoto: a stepped platform that
 * descends on three sides, front and both ends, in three flights split by two landings about 1.7 m deep; each step is a U that runs back to the Hunt
 * pavilion's podium at Z +3.5 (the hunt worker builds everything nearer the facade). Levels and extents are frame.ts's: the landing at LANDING_Y from
 * Z +3.5 to STEPS_TOP_Z, the foot at STEPS_BOTTOM_Z and ±STEPS_HALF_WIDTH, STEP_RISER_COUNT risers; the ends run as far out as the front runs forward,
 * so the landing's half-width is STEPS_HALF_WIDTH − (STEPS_BOTTOM_Z − STEPS_TOP_Z) (12.5 m; the map reads 11.3, the orthophoto 11.6).
 * Handrails (exterior.md [P4]; Schneider 2019 enlarged, orthophoto): on each flight a pair of dark tubes at X ±4.2, and a pair down each end at Z +5.8.
 */
import { Matrix4, Vector3, type BufferGeometry } from 'three';

import type { StepDef } from '../../build/types.js';
import { LANDING_Y, STEP_RISER_COUNT, STEPS_TOP_Z } from '../frame.js';
import { hunt } from '../hunt/materials.js';
import { cached } from '../lib/cache.js';
import { MeshBuilder, type V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { palette } from '../palette.js';
import { LANDING_DEPTH, LANDING_HALF_WIDTH, LANDING_ROWS, RISER, TREAD_DEPTH } from './flight.js';
import { siteMaterials } from './materials.js';
import { UNIT_BLOCK, blockMatrix } from './tiles.js';

/** The hunt worker's podium ends here; the steps start at its face. */
export const STEPS_BACK_Z = 3.5;
/** Step blocks reach this far below grade, under any paving laid against them later. */
const BLOCK_BOTTOM = -0.8;
/** Each tread is a separate 6 cm slab of lighter granite with a 3 cm nosing over the riser below. */
const TREAD = 0.06;
const NOSING = 0.03;
export { LANDING_HALF_WIDTH };
/** Handrails: 0.93 m above the nosings, tubes 4.2 cm across. */
const RAIL_HEIGHT = 0.93;
const RAIL_RADIUS = 0.021;
const CENTRAL_RAIL_X = 4.2;
const END_RAIL_Z = 5.8;

export interface StepRow {
  /** 1-based from the top. */
  readonly k: number;
  /** Top of this step. */
  readonly y: number;
  /** Its front edge (nosing line) and its end's outer edge. */
  readonly z: number;
  readonly x: number;
  /** The edges of the step above it (the landing for k = 1). */
  readonly zIn: number;
  readonly xIn: number;
}

/** The rows of the flight, top to bottom: risers of equal height from the landing to the sidewalk at the foot on the axis. */
export function stepRows(): StepRow[] {
  const rows: StepRow[] = [];
  let z = STEPS_TOP_Z;
  let x = LANDING_HALF_WIDTH;
  for (let k = 1; k < STEP_RISER_COUNT; k += 1) {
    const d = LANDING_ROWS.includes(k) ? LANDING_DEPTH : TREAD_DEPTH;
    rows.push({ k, y: LANDING_Y - k * RISER, z: z + d, x: x + d, zIn: z, xIn: x });
    z += d;
    x += d;
  }
  return rows;
}

export const landingStep: StepDef = {
  id: 'steps-landing',
  chapter: 'roche-steps-lehman-1975',
  year: '1970',
  title: 'Build the landing before the doors',
  detail: 'A granite terrace 25 m wide and 3.6 m above the avenue spreads before the three doorways of the Great Hall.',
  build(kit) {
    const depth = STEPS_TOP_Z - STEPS_BACK_Z;
    kit.add(UNIT_BLOCK, palette.granite, blockMatrix(0, BLOCK_BOTTOM, STEPS_BACK_Z + depth / 2, 2 * LANDING_HALF_WIDTH, LANDING_Y - TREAD - BLOCK_BOTTOM, depth));
    kit.add(UNIT_BLOCK, siteMaterials.stepTread, blockMatrix(0, LANDING_Y - TREAD, STEPS_BACK_Z + (depth + NOSING) / 2, 2 * (LANDING_HALF_WIDTH + NOSING), TREAD, depth + NOSING));
  },
};

export const flightStep: StepDef = {
  id: 'steps-flight',
  chapter: 'roche-steps-lehman-1975',
  year: '1970',
  title: 'Lay the broad flight of steps',
  detail: 'Twenty-two granite steps in three flights, with two landings, fall to the avenue at the front and at both ends: a three-way slope 47 m wide.',
  build(kit) {
    for (const row of stepRows()) {
      const h = row.y - TREAD - BLOCK_BOTTOM;
      const y = row.y - TREAD;
      // The front band, and the two ends running back to the podium; each a block with its tread on top, nosed over the riser below.
      kit.add(UNIT_BLOCK, palette.granite, blockMatrix(0, BLOCK_BOTTOM, (row.zIn + row.z) / 2, 2 * row.x, h, row.z - row.zIn));
      kit.add(UNIT_BLOCK, siteMaterials.stepTread, blockMatrix(0, y, (row.zIn + row.z + NOSING) / 2, 2 * (row.x + NOSING), TREAD, row.z - row.zIn + NOSING));
      for (const s of [-1, 1]) {
        const cx = (s * (row.xIn + row.x)) / 2;
        const cz = (STEPS_BACK_Z + row.zIn) / 2;
        kit.add(UNIT_BLOCK, palette.granite, blockMatrix(cx, BLOCK_BOTTOM, cz, row.x - row.xIn, h, row.zIn - STEPS_BACK_Z));
        kit.add(UNIT_BLOCK, siteMaterials.stepTread, blockMatrix(cx + (s * NOSING) / 2, y, cz, row.x - row.xIn + NOSING, TREAD, row.zIn - STEPS_BACK_Z));
      }
    }
  },
};

/** One flight between two levels along `u`, Z in the middle and X at the ends: the edge it starts from and the foot of its last riser. */
interface Flight {
  readonly head: readonly [u: number, y: number];
  readonly foot: readonly [u: number, y: number];
}
type Point = readonly [across: number, y: number, u: number];

/** The path through `points` with its corners turned into bends of radius `radius`. */
function bent(points: readonly Point[], radius: number): Point[] {
  const at = (k: number): Vector3 => new Vector3(...(points[k] ?? [0, 0, 0]));
  const out: Point[] = [points[0] ?? [0, 0, 0]];
  for (let k = 1; k + 1 < points.length; k++) {
    const c = at(k);
    const [back, on] = [at(k - 1).sub(c), at(k + 1).sub(c)];
    const turn = Math.PI - back.angleTo(on);
    const reach = Math.min(radius * Math.tan(turn / 2), 0.45 * back.length(), 0.45 * on.length());
    const [a, e] = [back.setLength(reach).add(c), on.setLength(reach).add(c)];
    const steps = Math.max(2, Math.ceil(turn / 0.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const q = a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(e, t * t);
      out.push([q.x, q.y, q.z]);
    }
  }
  out.push(points.at(-1) ?? [0, 0, 0]);
  return out;
}

/**
 * The pair of round handrails on one flight: two posts stand together on the line `across` = 0 at its head, their tubes bend over, part to either side,
 * follow the flight down and meet again at two short posts at its foot.
 */
function railPairInto(b: MeshBuilder, { head, foot }: Flight, place: (across: number, y: number, u: number) => V3, up: V3): void {
  const sign = Math.sign(foot[0] - head[0]);
  const section = Array.from({ length: 8 }, (_, i) => [RAIL_RADIUS * Math.cos((i * Math.PI) / 4), RAIL_RADIUS * Math.sin((i * Math.PI) / 4)] as const);
  for (const s of [-1, 1]) {
    const [together, apart] = [0.085 * s, 0.23 * s];
    const path = bent([
      [together, head[1] - 0.03, head[0] - 0.16 * sign],
      [together, head[1] + RAIL_HEIGHT, head[0] - 0.16 * sign],
      [apart, head[1] + RAIL_HEIGHT, head[0] + 0.14 * sign],
      [apart, foot[1] + RAIL_HEIGHT, foot[0] + 0.02 * sign],
      [together, foot[1] + RAIL_HEIGHT - 0.12, foot[0] + 0.36 * sign],
      [together, foot[1] - 0.03, foot[0] + 0.36 * sign],
    ], 0.11);
    sweepInto(b, { closed: true, points: section }, path.map((p) => place(...p)), { up, pathCreaseDeg: 60, profileCreaseDeg: 50 });
  }
}

/** Every handrail in one piece: down each of the three flights, a pair either side of the axis and a pair at each end. */
const railings = (): BufferGeometry =>
  cached('steps-handrails', {}, () => {
    const b = new MeshBuilder();
    const rows = stepRows();
    const flightsAlong = (edge: number, inner: (r: StepRow) => number, outer: (r: StepRow) => number): Flight[] => {
      let head: readonly [number, number] = [edge, LANDING_Y];
      const out: Flight[] = [];
      for (const k of LANDING_ROWS) {
        const row = rows[k - 1];
        if (row === undefined) continue;
        out.push({ head, foot: [inner(row), row.y] });
        head = [outer(row), row.y];
      }
      const last = rows.at(-1);
      if (last !== undefined) out.push({ head, foot: [outer(last), last.y - RISER] });
      return out;
    };
    for (const s of [-1, 1]) {
      for (const f of flightsAlong(STEPS_TOP_Z, (r) => r.zIn, (r) => r.z)) railPairInto(b, f, (across, y, u) => [s * CENTRAL_RAIL_X + across, y, u], [1, 0, 0]);
      for (const f of flightsAlong(LANDING_HALF_WIDTH, (r) => r.xIn, (r) => r.x)) railPairInto(b, f, (across, y, u) => [s * u, y, END_RAIL_Z + across], [0, 0, 1]);
    }
    return b.build();
  });

export const railingsStep: StepDef = {
  id: 'steps-railings',
  chapter: 'roche-steps-lehman-1975',
  year: '1970',
  title: 'Fix the handrails',
  detail: 'Dark tubular handrails in pairs run down each flight, two pairs in the middle and one at each stepped end.',
  build(kit) {
    kit.add(railings(), hunt.latticeBronze, new Matrix4());
  },
};
