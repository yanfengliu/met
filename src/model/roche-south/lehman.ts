/**
 * The Robert Lehman Wing (Kevin Roche John Dinkeloo and Associates, 1975), chapter `roche-steps-lehman-1975`: the structure, walls and court.
 * Its glass (the gallery ring's sloped ceiling, the light along the 1880 front and the pyramid) is in lehman-glass.ts and comes last.
 * Sources: docs/research/history.md section 6 (steps), interior.md (the court, the two ring walls, the four flights), exterior.md [K2] (plan);
 * plan and section numbers are in lehman-plan.ts. The 1880 west front is the core area's (../core/vaux-front.ts): the floors run up to its face.
 */
import { Matrix4 } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import { stairFlight } from '../lib/index.js';
import { palette } from '../palette.js';
import { unitBox } from '../collection/kinds.js';
import { vitrineGlass } from '../collection/material.js';
import { OUTER_WALL } from './blocks.js';
import {
  COURT_OCTAGON,
  COURT_X,
  COURT_Z,
  FLIGHT_RISER,
  FLIGHT_RISERS,
  FLIGHT_TREAD,
  FLIGHT_WIDTH,
  FLIGHTS,
  FRONT_EDGE,
  LANDING,
  LEHMAN_FLOOR,
  LEHMAN_FOOTING_BOTTOM_Y,
  LEHMAN_INNER,
  LEHMAN_OUTLINE,
  LEHMAN_PARAPET_Y,
  LEHMAN_ROOF_Y,
  LEHMAN_SLAB_BOTTOM_Y,
  MAIN_SLAB,
  ROOF_OUTLINE,
} from './lehman-plan.js';
import { PANES } from './lehman-cases.js';
import { courtFitOut } from './lehman-court.js';
import { fitOut, PLAIN, skin } from './lehman-finish.js';
import { Fit } from './lehman-fit.js';
import { ringFitOut, ringShades } from './lehman-ring.js';
import { roomsFitOut } from './lehman-rooms.js';
import { mat } from './materials.js';
import { inset } from './poly.js';
import type { P2 } from './poly.js';
import { at, prism, UNDERGROUND, wallAlong } from './shapes.js';

const CHAPTER = 'roche-steps-lehman-1975' as const;
const YEAR = '1975';
const G = GROUND_FLOOR_Y;
const M = MAIN_FLOOR_Y;

interface Segment {
  readonly a: P2;
  readonly b: P2;
  readonly extendStart: number;
  readonly extendEnd: number;
  /** A wall beside the 1880 front: its end is mitred on the line of the wings there, so it is a prism rather than a box. */
  readonly mitred: boolean;
}

/** Lengthening that closes the inside of a reflex corner of a counter-clockwise outline (0 at a convex one). */
function reflexExtension(prev: P2, v: P2, next: P2, thickness: number): number {
  const d0x = v[0] - prev[0];
  const d0z = v[1] - prev[1];
  const d1x = next[0] - v[0];
  const d1z = next[1] - v[1];
  const cross = d0x * d1z - d0z * d1x;
  if (cross >= 0) return 0;
  const turn = Math.acos((d0x * d1x + d0z * d1z) / (Math.hypot(d0x, d0z) * Math.hypot(d1x, d1z)));
  return thickness * Math.tan(turn / 2);
}

/** The outer walls: every edge of the block but the one on the 1880 front, in order round the wing from its north end. */
function outerSegments(): Segment[] {
  const n = LEHMAN_OUTLINE.length;
  const out: Segment[] = [];
  for (let k = 1; k < n; k++) {
    const i = (FRONT_EDGE + k) % n;
    const prev = LEHMAN_OUTLINE[(i - 1 + n) % n] ?? [0, 0];
    const a = LEHMAN_OUTLINE[i] ?? [0, 0];
    const b = LEHMAN_OUTLINE[(i + 1) % n] ?? [0, 0];
    const next = LEHMAN_OUTLINE[(i + 2) % n] ?? [0, 0];
    const mitred = k === 1 || k === n - 1;
    out.push({ a, b, mitred, extendStart: mitred ? 0 : reflexExtension(prev, a, b, OUTER_WALL), extendEnd: mitred ? 0 : reflexExtension(a, b, next, OUTER_WALL) });
  }
  return out;
}

const SEGMENTS = outerSegments();
const FOOTING_WIDTH = 2.0;

/** The plan of a front-end wall: the strip between the outline edge and its inset, mitred on the line of the wings beside the 1880 front. */
function mitredPlan(seg: Segment): readonly P2[] {
  const n = LEHMAN_OUTLINE.length;
  const i = LEHMAN_OUTLINE.indexOf(seg.a);
  const a2 = LEHMAN_INNER[i] ?? seg.a;
  const b2 = LEHMAN_INNER[(i + 1) % n] ?? seg.b;
  return [seg.a, seg.b, b2, a2];
}

function foundations(kit: Kit): void {
  SEGMENTS.forEach((seg) => {
    // A footing under each outer wall, spread inward only: nothing of the wing crosses the block line.
    if (seg.mitred) kit.add(prism(mitredPlan(seg), [], LEHMAN_FOOTING_BOTTOM_Y, LEHMAN_SLAB_BOTTOM_Y), mat.concrete, at(0, 0, 0));
    else kit.add(UNDERGROUND, mat.concrete, wallAlong(seg.a, seg.b, LEHMAN_FOOTING_BOTTOM_Y, LEHMAN_SLAB_BOTTOM_Y, FOOTING_WIDTH, seg.extendStart * (FOOTING_WIDTH / OUTER_WALL), seg.extendEnd * (FOOTING_WIDTH / OUTER_WALL)));
  });
  // The ground-floor plate: the court and the exhibition galleries round it, up to the 1880 front.
  kit.add(prism(LEHMAN_FLOOR, [], LEHMAN_SLAB_BOTTOM_Y, G), palette.stoneFloor, at(0, 0, 0));
}

/** The colour of the building's limestone in the wing's own finish, which lays its courses along a wall at any angle; the building's lays them square to the avenue only. */
const OUTER_STONE = skin('ashlar', '#c2bbad');

/**
 * The plans of the outer walls: strips from the block's edges, moved out by `proud`, to `deep` inside them, mitred where two meet. The two short walls beside
 * the 1880 front keep to the wall's own lines, for the building stands against them; so do the lobby's outer walls on their inner side, for that room rises
 * past the coping on them.
 */
function strips(proud: number, deep: number): readonly (readonly P2[])[] {
  const n = LEHMAN_OUTLINE.length;
  /** The outline with each edge moved by `by`, the edges nearest the front by figures of their own: the front, then those next to it on either side, and so on. */
  const moved = (by: number, near: readonly number[]): readonly P2[] =>
    inset(LEHMAN_OUTLINE, LEHMAN_OUTLINE.map((_, i) => near[Math.min((i - FRONT_EDGE + n) % n, (FRONT_EDGE - i + n) % n)] ?? by));
  const [out, inner] = [moved(-proud, [0, 0]), moved(deep, [0, OUTER_WALL, OUTER_WALL, OUTER_WALL])];
  return LEHMAN_OUTLINE.map((p, i) => [out[i] ?? p, out[(i + 1) % n] ?? p, inner[(i + 1) % n] ?? p, inner[i] ?? p]).filter((_, i) => i !== FRONT_EDGE);
}

function walls(kit: Kit): void {
  const fit = new Fit(700);
  const raise = (plans: readonly (readonly P2[])[], y0: number, y1: number): void => {
    plans.forEach((plan, i) => {
      const own = { ...OUTER_STONE, seed: i };
      fit.plate(plan, [], y0, y1, own, own, own);
    });
  };
  raise(strips(0, OUTER_WALL), LEHMAN_SLAB_BOTTOM_Y, LEHMAN_PARAPET_Y);
  // Coping: 0.3 m deep, 0.15 m proud of the face (a moulding may overstep the outline, docs/design/spec.md, World frame).
  raise(strips(0.15, OUTER_WALL + 0.1), LEHMAN_PARAPET_Y, LEHMAN_PARAPET_Y + 0.3);
  kit.add(fit.build(), fitOut, at(0, 0, 0), PLAIN);
}

/** The landing at the east tip; the west one is the same shape turned 180° about the court centre. */
const LANDING_GEOMETRY = prism(LANDING, [], M - MAIN_SLAB, M);

function mainFloor(kit: Kit): void {
  kit.add(prism(LEHMAN_FLOOR, [COURT_OCTAGON], M - MAIN_SLAB, M), palette.stoneFloor, at(0, 0, 0));
  kit.add(LANDING_GEOMETRY, palette.stoneFloor, at(COURT_X, 0, COURT_Z));
  kit.add(LANDING_GEOMETRY, palette.stoneFloor, at(COURT_X, 0, COURT_Z).multiply(rotY(Math.PI)));
}

function rotY(angle: number): Matrix4 {
  return new Matrix4().makeRotationY(angle);
}

function courtFloor(kit: Kit): void {
  kit.add(courtFitOut(), fitOut, at(0, 0, 0), PLAIN);
}

const FLIGHT = stairFlight({ width: FLIGHT_WIDTH, steps: FLIGHT_RISERS, riser: FLIGHT_RISER, tread: FLIGHT_TREAD, nosing: 0.02, ends: false });

function courtStairs(kit: Kit): void {
  FLIGHTS.forEach((f) => {
    const dx = f.top[0] - f.foot[0];
    const dz = f.top[1] - f.foot[1];
    const length = Math.hypot(dx, dz);
    // The flight climbs toward its local −Z: turn local −Z onto foot→top.
    const angle = Math.atan2(-dx / length, -dz / length);
    kit.add(FLIGHT.steps, palette.limestone, at(f.foot[0], G, f.foot[1]).multiply(rotY(angle)));
  });
}

// --- Ring walls -----------------------------------------------------------------------------------------------------------------------

function ringWalls(kit: Kit): void {
  kit.add(ringFitOut(), fitOut, at(0, 0, 0), PLAIN);
  kit.add(ringShades(), mat.shades, at(0, 0, 0));
}

// --- Period rooms ---------------------------------------------------------------------------------------------------------------------

function galleries(kit: Kit): void {
  kit.add(roomsFitOut(), fitOut, at(0, 0, 0), PLAIN);
  // The cases' panes: untagged, so a visitor points at what stands behind them.
  for (const pane of PANES) kit.add(unitBox(), vitrineGlass, pane);
}

// --- Roof -------------------------------------------------------------------------------------------------------------------------------

function roof(kit: Kit): void {
  kit.add(prism(ROOF_OUTLINE, [], LEHMAN_ROOF_Y - 0.6, LEHMAN_ROOF_Y), mat.roof, at(0, 0, 0));
}

export const lehmanStructureSteps: readonly StepDef[] = [
  { id: 'lehman-foundations', chapter: CHAPTER, year: YEAR, title: 'Lehman Wing foundations', detail: 'Footings and the ground-floor plate on the axis, against the 1880 west front of Vaux and Mould, which forms the wing’s east wall.', build: foundations },
  { id: 'lehman-walls', chapter: CHAPTER, year: YEAR, title: 'Limestone walls with the cut corners', detail: 'A square pavilion 58 m across whose two western corners are cut at 45°, leaving an 11 m face to the park.', build: walls },
  { id: 'lehman-main-floor', chapter: CHAPTER, year: YEAR, title: 'Main floor round the open court', detail: 'The main-floor plate rings a court turned 45° to the old front and sunk to the ground floor.', build: mainFloor },
  { id: 'lehman-court-floor', chapter: CHAPTER, year: YEAR, title: 'Ground-floor court and fountain', detail: 'The court floor, an octagon 23 m across its points, paved in pale stone, with potted trees round the fountain’s square base.', build: courtFloor },
  { id: 'lehman-court-stairs', chapter: CHAPTER, year: YEAR, title: 'Four flights down into the court', detail: 'One flight on each long side of the court, from the main-floor landings at its east and west tips down to the court floor.', build: courtStairs },
  { id: 'lehman-ring-walls', chapter: CHAPTER, year: YEAR, title: 'Two concentric ring walls', detail: 'Two walls with large openings separate the court from the galleries; through them the court looks east to the old brick front.', build: ringWalls },
  { id: 'lehman-galleries', chapter: CHAPTER, year: YEAR, title: 'Galleries and period rooms', detail: 'Walls of the rooms round the court that house the Robert Lehman Collection, among them rooms from the Lehman house.', build: galleries },
  { id: 'lehman-roof', chapter: CHAPTER, year: YEAR, title: 'Flat roofs over the outer rooms', detail: 'A flat roof over the period rooms, left open over the court and its gallery ring.', build: roof },
];
