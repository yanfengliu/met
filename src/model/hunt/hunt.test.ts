/**
 * The Hunt chapter's own checks, headless (collectStep and Timeline, no WebGL): step ids, titles and order; every piece inside block hunt-d with the pavilion's
 * projection; the eight columns at the settled pair positions; the area's budget; finite matrices; every lunette grille bar inside its aperture, as a part
 * (vertices within the outline, by at most half a bar at the bars' end corners) and as placed (within the arch's intrados, above its springing).
 * Bounds: the block test checks each piece's world bounding box (a box overstepping a corner of an L-shaped edge counts against the nearer edge only);
 * the wings' front allowance is the spec's moulding rule (up to 1.5 m beyond the line), which the crowning cornice over the columns has too, and pieces of the
 * walls step get 2 cm. The new carving uses part of the allowance released by the gallery works
 * (830,000 triangles counting instances, 170 instanced meshes, 2 step lights). The whole building stays under its original limits.
 * The walk routes (plan docs/work/1_first-person-walk, M2; the whole walks are in routes.test.ts): the central doors' glazing is passable to the walk mode
 * and uses the entrance finishes, while the palette and the other glazing stay solid. The floor is whole behind the three arches' screens and under the
 * Grand Staircase's end arch, flush with the main and the second floor (a 10 cm plan grid over each area, against this area's walk collision,
 * src/walk/collision.ts).
 * The 1880 east front's openings (work unit 23, reviews 0 and 1): a 9 by 9 grid of lines through each clear opening the front lists
 * (src/model/core/vaux-east.ts eastOpenings: the main floor passage, the corridors, the outer passages, the north second-floor door, gallery 600's
 * doorway below its springing), 5 cm in from its edges, from the wall's inner face to 0.5 m past its outer face, meets no piece of the core's or this
 * wing's steps. Red with the second-floor door back at X 10.3, 2.6 m wide (the cross hall's side partition in it), and with the north outer head
 * not cut for the door (its stones in it). Bound: only the openings the module lists; a hole cut in the wall without being listed is not seen.
 */
import { Box3, Vector3 } from 'three';
import type { Material } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import type { CollectedPiece } from '../../build/kit.js';
import { Timeline } from '../../build/timeline.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../../walk/collision.js';
import type { GroundHit } from '../../walk/collision.js';
import { HUNT_COLUMN_AXIS_Z, HUNT_COLUMN_COUNT, HUNT_PAIR_AXIS_SPACING, HUNT_PAIR_CENTRE_X_INNER, HUNT_PAIR_CENTRE_X_OUTER } from '../frame.js';
import { segmentMeets, worldTriangles } from '../lib/check.js';
import { HUNT_COLUMN_DIAMETER_LOWER, HUNT_COLUMN_DIAMETER_UPPER, HUNT_COLUMN_HEIGHT } from '../frame.js';
import { palette } from '../palette.js';
import { ENTRANCE_DOOR_Z } from './arches.js';
import { greatColumn } from './column-parts.js';
import { ARCH_INNER_SPAN, ARCH_SPRING_Y, BACK_Z, BAY_X, COLUMN_TOP_Y, CROSS_HALL_FRONT_Z, LUNETTE_SILL_Y, MAIN, SCREEN_HEAD_Y, SCREEN_Z, SECOND, STAIR_TOP_Z, WALL_BACK_Z, WALL_END_X } from './dims.js';
import { clearPane } from './entrance-finish.js';
import { greatHallDesk1970Steps, huntSteps } from './index.js';
import { lightOutline, LUNETTE, lunetteLattice } from './lunette.js';
import { vauxSteps, westonTuckermanSteps } from '../core/index.js';
import { INNER_EAST_Z } from '../core/layout.js';
import { eastOpenings } from '../core/vaux-east.js';

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TOLERANCE = 0.3;
/** Block hunt-d (exterior.md section 2), the pavilion's sides where its wall's banded ends stand (dims.ts), and its allowed projection (coordinator, 2026-10-11). */
const BLOCK = { south: -49.7, north: 49.4, back: BACK_Z, wingFrontSouth: -1.9, wingFrontNorth: -2.0, pavilion: WALL_END_X, pavilionFront: 1.2, projection: 3.5 } as const;
const MOULDING_ALLOWANCE = 1.5;
const BUDGET = { triangles: 830_000, meshes: 170, lights: 2 } as const;

/** Every step this area builds: Hunt's chapter and, composed into the 1975 chapter, Roche's desk in the Great Hall. */
const AREA = [...huntSteps, ...greatHallDesk1970Steps];

function boxes(stepIndex: number, only?: Material): Box3[] {
  const step = AREA[stepIndex];
  if (step === undefined) return [];
  return collectStep(step).pieces.filter((piece) => only === undefined || piece.material === only).map((piece) => {
    const g = piece.geometry;
    if (g.boundingBox === null) g.computeBoundingBox();
    return (g.boundingBox ?? new Box3()).clone().applyMatrix4(piece.matrix);
  });
}

/**
 * How far a world box oversteps the block's outline (0 when inside), and along which edge. On the building's outer outline (the wings' fronts and the
 * pavilion's sides in front of them) mouldings may project up to 1.5 m (spec, Build-step API); walls get the 0.3 m tolerance only. The seams on X −49.7
 * and +49.4 and the back on Z −66.79 (dims.ts BACK_Z, the core's east face) get the tolerance only, and so does the pavilion's projection line at Z +3.5 below
 * the columns' tops; the cornice over them may stand out as other mouldings do (its gutter to Z +4.19, its lions to +4.5).
 */
function overstep(b: Box3, stepId: string): { by: number; edge: string } {
  const allowance = stepId === 'hunt-walls' ? 0 : MOULDING_ALLOWANCE - TOLERANCE;
  const out: { by: number; edge: string }[] = [
    { by: BLOCK.south - b.min.x, edge: 'south seam X −49.7' },
    { by: b.max.x - BLOCK.north, edge: 'north seam X +49.4' },
    { by: BLOCK.back - b.min.z, edge: 'back Z −66.79' },
    { by: b.max.z - BLOCK.projection - (b.min.y >= COLUMN_TOP_Y - 1e-6 ? allowance : 0), edge: 'pavilion projection Z +3.5' },
  ];
  for (const side of [-1, 1] as const) {
    const front = side < 0 ? BLOCK.wingFrontSouth : BLOCK.wingFrontNorth;
    const beyond = side < 0 ? -BLOCK.pavilion - b.min.x : b.max.x - BLOCK.pavilion;
    if (beyond <= TOLERANCE) continue;
    // Part of the box lies in front of a wing: either it stays behind the wing's face (with the allowance), or it is a moulding returning off the pavilion's side.
    const inFront = b.max.z - front - allowance;
    const offSide = beyond - allowance;
    out.push({ by: Math.min(inFront, offSide), edge: `${side < 0 ? 'south' : 'north'} wing front Z ${String(front)} / pavilion side X ${String(side * BLOCK.pavilion)}` });
  }
  return out.reduce((worst, o) => (o.by > worst.by ? o : worst), { by: 0, edge: '' });
}

describe('Hunt steps', () => {
  it('has unique kebab-case ids in chapter hunt-1902 (the 1970 desk in roche-steps-lehman-1975), titles of at most 48 characters and details of at most 200', () => {
    const ids = AREA.map((s) => s.id);
    expect(ids.filter((id) => !KEBAB.test(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(huntSteps.filter((s) => s.chapter !== 'hunt-1902').map((s) => s.id)).toEqual([]);
    expect(greatHallDesk1970Steps.map((s) => [s.id, s.chapter, s.year])).toEqual([['great-hall-desk', 'roche-steps-lehman-1975', '1970']]);
    expect(AREA.filter((s) => s.title.length === 0 || s.title.length > 48).map((s) => s.id)).toEqual([]);
    expect(AREA.filter((s) => (s.detail?.length ?? 0) > 200).map((s) => s.id)).toEqual([]);
  });

  it('builds in constructional order: foundations first, the Great Hall and staircase before the roof, the roof last of 1902', () => {
    const ids = huntSteps.map((s) => s.id);
    expect(ids[0]).toBe('hunt-foundations');
    const roof = ids.indexOf('hunt-roof');
    for (const id of ['hunt-walls', 'hunt-columns', 'great-hall-floor', 'great-hall-domes', 'grand-stair-vault', 'hunt-galleries']) expect(ids.indexOf(id), id).toBeLessThan(roof);
    expect(ids[ids.length - 1], 'the roof is the last step of 1902').toBe('hunt-roof');
  });

  it('keeps a 5 cm sheet of lead over the cross hall and under each office cut', () => {
    // The widest 81-pixel square in floors.spec.ts spans less than 4.70 m either side of its axis at Y 20.5.
    // A thicker plaster ceiling alone would pass the pixel checks without testing the cap bias against a thin roof.
    const roof = boxes(AREA.findIndex((step) => step.id === 'hunt-roof'), palette.roofLead);
    const skins = roof.filter((b) => Math.abs(b.min.y - 20.45) < 1e-5 && Math.abs(b.max.y - 20.5) < 1e-5);
    // The centre sheet lies beyond the stair and appears in none of the three roof views.
    const centre = new Box3(new Vector3(-4.7, 20.475, -65), new Vector3(4.7, 20.475, -61));
    expect(skins.some((b) => b.containsBox(centre)), 'lead over the cross hall').toBe(true);
    for (const x of [-22, 30, 35]) {
      const patch = new Box3(new Vector3(x - 4.7, 20.475, -59.7), new Vector3(x + 4.7, 20.475, -50.3));
      expect(skins.some((b) => b.containsBox(patch)), `thin roof under X ${String(x)}`).toBe(true);
    }
  });

  it('keeps every piece inside block hunt-d, the pavilion front below its cornice within Z +3.5', () => {
    const offenders: string[] = [];
    AREA.forEach((step, i) => {
      boxes(i).forEach((b, k) => {
        const o = overstep(b, step.id);
        if (o.by > TOLERANCE + 1e-6) offenders.push(`${step.id} piece ${String(k)}: ${o.by.toFixed(2)} m past the ${o.edge}`);
      });
    });
    expect(offenders).toEqual([]);
  });

  it(`raises ${String(HUNT_COLUMN_COUNT)} columns in four coupled pairs at the settled positions`, () => {
    const index = huntSteps.findIndex((s) => s.id === 'hunt-columns');
    const step = huntSteps[index];
    if (step === undefined) throw new Error('no hunt-columns step');
    const column = greatColumn(HUNT_COLUMN_DIAMETER_LOWER, HUNT_COLUMN_DIAMETER_UPPER, HUNT_COLUMN_HEIGHT);
    const axes = collectStep(step)
      .pieces.filter((p) => p.geometry === column)
      .map((p) => new Vector3().setFromMatrixPosition(p.matrix))
      .sort((a, b) => a.x - b.x);
    expect(axes).toHaveLength(HUNT_COLUMN_COUNT);
    const half = HUNT_PAIR_AXIS_SPACING / 2;
    const expected = [-HUNT_PAIR_CENTRE_X_OUTER, -HUNT_PAIR_CENTRE_X_INNER, HUNT_PAIR_CENTRE_X_INNER, HUNT_PAIR_CENTRE_X_OUTER].flatMap((c) => [c - half, c + half]);
    axes.forEach((a, i) => {
      expect(a.x).toBeCloseTo(expected[i] ?? Number.NaN, 6);
      expect(a.z).toBeCloseTo(HUNT_COLUMN_AXIS_Z, 6);
    });
    // Equal bays and the photographed spacing (0.225 of a bay in S7).
    expect(HUNT_PAIR_CENTRE_X_OUTER / HUNT_PAIR_CENTRE_X_INNER).toBeCloseTo(3, 6);
    expect(HUNT_PAIR_AXIS_SPACING / (2 * HUNT_PAIR_CENTRE_X_INNER)).toBeCloseTo(0.2254, 2);
  });

  it(`stays within ${String(BUDGET.triangles)} triangles, ${String(BUDGET.meshes)} instanced meshes and ${String(BUDGET.lights)} step lights, with finite matrices`, () => {
    const timeline = new Timeline(AREA);
    const stats = timeline.stats();
    expect(stats.triangles).toBeLessThanOrEqual(BUDGET.triangles);
    expect(stats.meshes).toBeLessThanOrEqual(BUDGET.meshes);
    expect(stats.lights).toBeLessThanOrEqual(BUDGET.lights);
    const bad = timeline.steps.flatMap((s) => s.meshes).filter((m) => !Array.from(m.instanceMatrix.array).every(Number.isFinite));
    expect(bad.map((m) => m.name)).toEqual([]);
  });
});

/** How far (x, y) lies outside a convex, counter-clockwise outline; negative inside it. */
function outsideOutline(x: number, y: number, outline: readonly (readonly [number, number])[]): number {
  return outline.reduce((worst, [ax, ay], k) => {
    const [bx, by] = outline[(k + 1) % outline.length] ?? [ax, ay];
    return Math.max(worst, ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / Math.hypot(bx - ax, by - ay));
  }, -Infinity);
}

describe('lunette lattices', () => {
  it('ends each arched head exactly over the foot of its mullion, including the hollow surround', () => {
    for (const [inset, foot, side] of [[-0.13, 0, 0], [0, 0, 0], [0.002, 0.002, 0.002], [0.12, 0.2, 0.12]] as const) {
      const centre = lightOutline(0, inset, foot, side);
      expect(centre[2]?.[0]).toBe(LUNETTE.inner - side);
      expect(centre.at(-1)?.[0]).toBe(side - LUNETTE.inner);
      expect(centre[2]?.[1]).toBe(centre.at(-1)?.[1]);
      expect(lightOutline(1, inset, foot, side).at(-1)?.[0]).toBe(LUNETTE.outer + side);
      expect(lightOutline(-1, inset, foot, side)[0]?.[0]).toBe(-(LUNETTE.outer + side));
    }
  });

  it('keeps every frame, bar and rosette inside one of the three lights, so none runs into a mullion or the tympanum', () => {
    const position = lunetteLattice().getAttribute('position');
    const lights = ([-1, 0, 1] as const).map((l) => lightOutline(l, 0, 0));
    expect(position.count).toBeGreaterThan(0);
    let worst = -Infinity;
    const met = [0, 0, 0];
    for (let i = 0; i < position.count; i++) {
      const out = lights.map((outline) => outsideOutline(position.getX(i), position.getY(i), outline));
      const least = Math.min(...out);
      worst = Math.max(worst, least);
      met[out.indexOf(least)] = (met[out.indexOf(least)] ?? 0) + 1;
    }
    expect(worst, 'furthest any vertex lies outside its light, metres').toBeLessThanOrEqual(0);
    expect(met.every((n) => n > 100), `vertices in each light: ${met.join(', ')}`).toBe(true);
    expect(met[0], 'the two side lights mirror each other').toBe(met[2]);
  });

  it('places one in each arch, over its sill and within the intrados', () => {
    const step = huntSteps.find((s) => s.id === 'hunt-windows');
    if (step === undefined) throw new Error('The Hunt chapter has no step hunt-windows.');
    const pieces = collectStep(step).pieces.filter((p) => p.geometry === lunetteLattice());
    expect(pieces.map((p) => p.matrix.elements[12]).sort((a, b) => a - b)).toEqual([...BAY_X]);
    for (const piece of pieces) {
      const b = worldBox(piece);
      const x = piece.matrix.elements[12];
      expect(b.min.y).toBeGreaterThanOrEqual(LUNETTE_SILL_Y);
      expect(b.max.y).toBeLessThanOrEqual(ARCH_SPRING_Y + LUNETTE.radius);
      expect(Math.max(b.max.x - x, x - b.min.x)).toBeLessThanOrEqual(ARCH_INNER_SPAN / 2);
    }
  });
});

function worldBox(piece: CollectedPiece): Box3 {
  if (piece.geometry.boundingBox === null) piece.geometry.computeBoundingBox();
  return (piece.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(piece.matrix);
}

/** What a material looks like: everything its JSON records but its identity (uuid, name) and its flags (userData). */
const IDENTITY = new Set(['uuid', 'name', 'userData', 'metadata']);
function look(material: Material): string {
  return JSON.stringify(Object.entries(material.toJSON()).filter(([key]) => !IDENTITY.has(key)));
}

let area: CollisionWorld | undefined;
/** This area's walk collision, built as the page builds it (src/walk/collision.ts). */
function areaWorld(): CollisionWorld {
  if (area === undefined) {
    const timeline = new Timeline(AREA);
    area = new CollisionWorld(new GeometryBvhs());
    area.build(collisionMeshes(timeline.steps));
  }
  return area;
}

/**
 * Points of a 10 cm plan grid over [x0, x1] × [z0, z1] where the first solid surface below `level` (5 mm slack) is not at `level`. The grid sits 3 mm
 * off round coordinates, so no point falls exactly on a seam between two pieces, where float32 instance matrices can leave a sliver of 1e-7 m.
 */
function holes(x0: number, x1: number, z0: number, z1: number, level: number): string[] {
  const out: string[] = [];
  const hit: GroundHit = { y: 0, normalX: 0, normalY: 1, normalZ: 0 };
  for (let i = 0; x0 + 0.003 + i * 0.1 <= x1; i++) {
    for (let j = 0; z0 + 0.003 + j * 0.1 <= z1; j++) {
      const [x, z] = [x0 + 0.003 + i * 0.1, z0 + 0.003 + j * 0.1];
      const found = areaWorld().groundBelow(x, level + 0.005, z, 10, hit);
      if (!found || hit.y < level - 0.005) out.push(`(${x.toFixed(2)}, ${z.toFixed(2)}): ${found ? `floor at Y ${hit.y.toFixed(3)}` : 'nothing within 10 m below'}`);
    }
  }
  return out;
}

describe('the walk routes through the wing', () => {
  it('opens the central doors with solid leaves and passable surrounds, leaving the palette and other glazing solid', () => {
    const step = huntSteps.find((s) => s.id === 'hunt-windows');
    if (step === undefined) throw new Error('The Hunt chapter has no step hunt-windows.');
    const pieces = collectStep(step).pieces;
    const half = ARCH_INNER_SPAN / 2;
    const doors = pieces.filter((p) => {
      const b = worldBox(p);
      return b.min.x >= -half && b.max.x <= half && b.min.y >= MAIN - 1e-6 && b.max.y <= SCREEN_HEAD_Y + 1e-6 && Math.abs(b.getCenter(new Vector3()).z - ENTRANCE_DOOR_Z) < 0.3;
    });
    expect(doors, "the central arch's door pieces: three doors, each a bronze frame, its transom light, the bronze of its leaves and their glass, and bronze either side").toHaveLength(18);
    expect(doors.filter((p) => p.tag !== null).map((p) => p.tag?.id), 'the leaves, metal and glass, tagged as their doorway').toEqual(['hunt-entrance-south', 'hunt-entrance-south', 'hunt-entrance-middle', 'hunt-entrance-middle', 'hunt-entrance-north', 'hunt-entrance-north']);
    // The leaves are solid wherever the door layer turns them (src/walk/door-world.ts, work unit 2, M2b); what is fixed round them stays open to a walker.
    expect(doors.filter((p) => (p.tag !== null) === (p.material.userData['solid'] === false)).map((p) => `${p.material.name}${p.tag === null ? '' : ' (a leaf)'}`), 'leaves a walker passes, or fixed door pieces it cannot').toEqual([]);
    const aged = palette.bronze.clone();
    aged.color.set('#443e38');
    aged.roughness = .43;
    aged.metalness = .79;
    expect(new Set(doors.map((p) => look(p.material))), "the doors' looks: aged bronze and clear dark glass").toEqual(new Set([look(aged), look(clearPane(palette.glassDark.clone(), { key: 'test' }))]));
    const others = pieces.filter((p) => !doors.includes(p) && p.material.userData['solid'] === false);
    expect(others.map((p) => p.material.name), 'passable pieces of hunt-windows other than the doors').toEqual([]);
    // Only the glazing and frame entries: the palette's water and foliage are passable on purpose (src/model/palette.ts, Walking).
    const glazing = { glass: palette.glass, glassDark: palette.glassDark, bronze: palette.bronze, metalDark: palette.metalDark };
    expect(Object.entries(glazing).flatMap(([key, m]) => (m.userData['solid'] === false ? [key] : [])), 'passable palette materials of glazing and frames').toEqual([]);
  });

  it("lays the floor whole behind each arch's screen, flush with the main floor from the top step to the hall's marble", () => {
    const half = ARCH_INNER_SPAN / 2;
    const found = BAY_X.flatMap((x) => holes(x - half + 0.05, x + half - 0.05, WALL_BACK_Z - 0.3, SCREEN_Z - 0.02, MAIN));
    expect(found.slice(0, 4), `${String(found.length)} points behind the screens with no floor at Y ${MAIN.toFixed(2)}`).toEqual([]);
  });

  it("carries the second floor whole from the Grand Staircase's top landing under the end wall's arch into the cross hall", () => {
    // The end wall's arch is 5.4 m wide (stair.ts); the cross hall runs on west of it.
    const found = holes(-2.6, 2.6, CROSS_HALL_FRONT_Z - 2, STAIR_TOP_Z - 0.02, SECOND);
    expect(found.slice(0, 4), `${String(found.length)} points at the head of the stair with no floor at Y ${SECOND.toFixed(2)}`).toEqual([]);
  });
});

describe("the 1880 east front's openings", () => {
  it('are clear through the core’s east wall and half a metre on into the Hunt wing (work unit 23, reviews 0 and 1)', () => {
    // A grid of 9 by 9 lines through each clear opening the front lists (src/model/core/vaux-east.ts eastOpenings), 5 cm in from its edges, from the
    // wall's inner face to 0.5 m past its outer face, against every piece of the core's and the wing's steps: a piece there stands in the opening.
    const openings = eastOpenings();
    expect(openings.map((o) => o.name).length, 'openings: the main floor passage on the axis, a corridor and a passage each side, the north second-floor door, the doorway').toBe(7);
    const z0 = INNER_EAST_Z + 0.01;
    const length = BACK_Z + 0.5 - z0;
    const steps = [...AREA, ...vauxSteps, ...westonTuckermanSteps];
    const problems = new Set<string>();
    const along = new Vector3(0, 0, 1);
    for (const step of steps) {
      collectStep(step).pieces.forEach((piece, i) => {
        const g = piece.geometry;
        if (g.boundingBox === null) g.computeBoundingBox();
        const box = (g.boundingBox ?? new Box3()).clone().applyMatrix4(piece.matrix);
        if (box.min.z > z0 + length || box.max.z < z0) return;
        const near = openings.filter((o) => box.max.x > o.x0 && box.min.x < o.x1 && box.max.y > o.y0 && box.min.y < o.y1);
        if (near.length === 0) return;
        const triangles = worldTriangles(g, piece.matrix);
        for (const o of near) {
          for (let ix = 0; ix < 9; ix++) {
            for (let iy = 0; iy < 9; iy++) {
              const x = o.x0 + 0.05 + ((o.x1 - o.x0 - 0.1) * ix) / 8;
              const y = o.y0 + 0.05 + ((o.y1 - o.y0 - 0.1) * iy) / 8;
              const from = new Vector3(x, y, z0);
              if (triangles.some(([a, b, c]) => segmentMeets(from, along, length, a, b, c))) problems.add(`${step.id} piece ${String(i)} (${piece.material.name}) in the ${o.name}`);
            }
          }
        }
      });
    }
    expect([...problems]).toEqual([]);
  });
});
