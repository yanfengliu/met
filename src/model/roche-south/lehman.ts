/**
 * The Robert Lehman Wing (Kevin Roche John Dinkeloo and Associates, 1975), chapter `roche-steps-lehman-1975`: the structure, walls and court.
 * Its glass (the gallery ring's sloped ceiling, the skylight along the 1880 front and the pyramid) is in lehman-glass.ts and comes last.
 * Sources: docs/research/history.md section 6 (steps), interior.md (the court, the two ring walls, the four flights), exterior.md [K2] (plan);
 * plan and section numbers are in lehman-plan.ts. The 1880 west front on Z −138.3 is the core area's: nothing here stands on that line.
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
  BAND_HIGH,
  BAND_HIGH_Y,
  BAND_LOW,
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
  LEHMAN_BAND_LOW_Y,
  LEHMAN_FOOTING_BOTTOM_Y,
  LEHMAN_INNER,
  LEHMAN_OUTLINE,
  LEHMAN_PARAPET_Y,
  LEHMAN_ROOF_Y,
  LEHMAN_SLAB_BOTTOM_Y,
  MAIN_SLAB,
  ROOF_OUTLINE,
  STRIP_FLAT,
  STRIP_HEAD_Y,
} from './lehman-plan.js';
import { PANES } from './lehman-cases.js';
import { courtFitOut } from './lehman-court.js';
import { fitOut } from './lehman-finish.js';
import { ringFitOut, ringShades } from './lehman-ring.js';
import { roomsFitOut } from './lehman-rooms.js';
import { mat } from './materials.js';
import { inwardNormal, type P2 } from './poly.js';
import { at, prism, UNDERGROUND, UNIT_BOX, wallAlong, wedgeWall } from './shapes.js';

const CHAPTER = 'roche-steps-lehman-1975' as const;
const YEAR = '1975';
const G = GROUND_FLOOR_Y;
const M = MAIN_FLOOR_Y;

interface Segment {
  readonly a: P2;
  readonly b: P2;
  readonly extendStart: number;
  readonly extendEnd: number;
  /** A wall at the 1880 front: its end is mitred on the front line, so it is a prism rather than a box. */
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

/** The prism under a front-end wall: the strip between the outline edge and its inset, mitred on the 1880 front. */
function mitredWall(seg: Segment, y0: number, y1: number): ReturnType<typeof prism> {
  const n = LEHMAN_OUTLINE.length;
  const i = LEHMAN_OUTLINE.indexOf(seg.a);
  const a2 = LEHMAN_INNER[i] ?? seg.a;
  const b2 = LEHMAN_INNER[(i + 1) % n] ?? seg.b;
  return prism([seg.a, seg.b, b2, a2], [], y0, y1);
}

function foundations(kit: Kit): void {
  SEGMENTS.forEach((seg) => {
    // A footing under each outer wall, spread inward only: nothing of the wing crosses the block line.
    if (seg.mitred) kit.add(mitredWall(seg, LEHMAN_FOOTING_BOTTOM_Y, LEHMAN_SLAB_BOTTOM_Y), mat.concrete, at(0, 0, 0));
    else kit.add(UNDERGROUND, mat.concrete, wallAlong(seg.a, seg.b, LEHMAN_FOOTING_BOTTOM_Y, LEHMAN_SLAB_BOTTOM_Y, FOOTING_WIDTH, seg.extendStart * (FOOTING_WIDTH / OUTER_WALL), seg.extendEnd * (FOOTING_WIDTH / OUTER_WALL)));
  });
  // The ground-floor plate: the court and the exhibition galleries round it, up to the 1880 front.
  kit.add(prism(LEHMAN_INNER, [], LEHMAN_SLAB_BOTTOM_Y, G), palette.stoneFloor, at(0, 0, 0));
}

function walls(kit: Kit): void {
  SEGMENTS.forEach((seg) => {
    if (seg.mitred) {
      kit.add(mitredWall(seg, LEHMAN_SLAB_BOTTOM_Y, LEHMAN_PARAPET_Y + 0.3), palette.limestone, at(0, 0, 0));
      return;
    }
    kit.add(UNIT_BOX, palette.limestone, wallAlong(seg.a, seg.b, LEHMAN_SLAB_BOTTOM_Y, LEHMAN_PARAPET_Y, OUTER_WALL, seg.extendStart, seg.extendEnd));
    // Coping: 0.3 m deep, 0.15 m proud of the face (a moulding may overstep the outline, docs/design/spec.md, World frame).
    const [nx, nz] = inwardNormal(seg.a, seg.b);
    const a: P2 = [seg.a[0] - nx * 0.15, seg.a[1] - nz * 0.15];
    const b: P2 = [seg.b[0] - nx * 0.15, seg.b[1] - nz * 0.15];
    kit.add(UNIT_BOX, palette.limestone, wallAlong(a, b, LEHMAN_PARAPET_Y, LEHMAN_PARAPET_Y + 0.3, OUTER_WALL + 0.25, seg.extendStart + 0.15, seg.extendEnd + 0.15));
  });
}

/** The landing at the east tip; the west one is the same shape turned 180° about the court centre. */
const LANDING_GEOMETRY = prism(LANDING, [], M - MAIN_SLAB, M);

function mainFloor(kit: Kit): void {
  kit.add(prism(LEHMAN_INNER, [COURT_OCTAGON], M - MAIN_SLAB, M), palette.stoneFloor, at(0, 0, 0));
  kit.add(LANDING_GEOMETRY, palette.stoneFloor, at(COURT_X, 0, COURT_Z));
  kit.add(LANDING_GEOMETRY, palette.stoneFloor, at(COURT_X, 0, COURT_Z).multiply(rotY(Math.PI)));
}

function rotY(angle: number): Matrix4 {
  return new Matrix4().makeRotationY(angle);
}

function courtFloor(kit: Kit): void {
  kit.add(courtFitOut(), fitOut, at(0, 0, 0));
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
  kit.add(ringFitOut(), fitOut, at(0, 0, 0));
  kit.add(ringShades(), mat.shades, at(0, 0, 0));
}

// --- Period rooms ---------------------------------------------------------------------------------------------------------------------

function galleries(kit: Kit): void {
  kit.add(roomsFitOut(), fitOut, at(0, 0, 0));
  // The cases' panes: untagged, so a visitor points at what stands behind them.
  for (const pane of PANES) kit.add(unitBox(), vitrineGlass, pane);
}

// --- Roof -------------------------------------------------------------------------------------------------------------------------------

function roof(kit: Kit): void {
  kit.add(prism(ROOF_OUTLINE, [], LEHMAN_ROOF_Y - 0.6, LEHMAN_ROOF_Y), mat.roof, at(0, 0, 0));
  // The lead flat at the skylight strip's head over the court's east tip, between the inner ring wall and the 1880 front.
  kit.add(prism(STRIP_FLAT, [], STRIP_HEAD_Y, STRIP_HEAD_Y + 0.06), mat.roof, at(0, 0, 0));
  // Gables under the two east ends of the gallery ring's sloped glass, standing on the flat roof, thin enough to stay out of the ring's ceiling.
  const north: [P2, P2] = [BAND_HIGH[0] ?? [0, 0], BAND_LOW[0] ?? [0, 0]];
  const south: [P2, P2] = [BAND_LOW[5] ?? [0, 0], BAND_HIGH[5] ?? [0, 0]];
  kit.add(wedgeWall(north[0], north[1], LEHMAN_ROOF_Y - 0.6, BAND_HIGH_Y, LEHMAN_BAND_LOW_Y, 0.12), palette.limestone, at(0, 0, 0));
  kit.add(wedgeWall(south[0], south[1], LEHMAN_ROOF_Y - 0.6, LEHMAN_BAND_LOW_Y, BAND_HIGH_Y, 0.12), palette.limestone, at(0, 0, 0));
}


export const lehmanStructureSteps: readonly StepDef[] = [
  { id: 'lehman-foundations', chapter: CHAPTER, year: YEAR, title: 'Lehman Wing foundations', detail: 'Footings and the ground-floor plate on the axis, against the 1880 west front of Vaux and Mould, which forms the wing’s east wall.', build: foundations },
  { id: 'lehman-walls', chapter: CHAPTER, year: YEAR, title: 'Limestone walls with the cut corners', detail: 'A square pavilion 58 m across whose two western corners are cut at 45°, leaving an 11 m face to the park.', build: walls },
  { id: 'lehman-main-floor', chapter: CHAPTER, year: YEAR, title: 'Main floor round the open court', detail: 'The main-floor plate rings a court turned 45° to the old front and sunk to the ground floor.', build: mainFloor },
  { id: 'lehman-court-floor', chapter: CHAPTER, year: YEAR, title: 'Ground-floor court and fountain', detail: 'The court floor, an octagon 23 m across its points, paved in pale stone, with potted trees round the fountain’s square base.', build: courtFloor },
  { id: 'lehman-court-stairs', chapter: CHAPTER, year: YEAR, title: 'Four flights down into the court', detail: 'One flight on each long side of the court, from the main-floor landings at its east and west tips down to the court floor.', build: courtStairs },
  { id: 'lehman-ring-walls', chapter: CHAPTER, year: YEAR, title: 'Two concentric ring walls', detail: 'Two walls with large openings separate the court from the galleries; through them the court looks east to the old brick front.', build: ringWalls },
  { id: 'lehman-galleries', chapter: CHAPTER, year: YEAR, title: 'Galleries and period rooms', detail: 'Walls of the rooms round the court that house the Robert Lehman Collection, among them rooms from the Lehman house.', build: galleries },
  { id: 'lehman-roof', chapter: CHAPTER, year: YEAR, title: 'Flat roofs over the outer rooms', detail: 'Flat roofs over the period rooms and the link to the old building, left open over the court and its gallery ring.', build: roof },
];
