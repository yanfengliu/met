/**
 * Hunt wing, the first two steps: excavation and footings (1897), then the podium, basement walls and the main-floor plate (1898).
 * Plan lines: the block outline (exterior.md, hunt-d) and the floor map's room lines in the canonical frame (map Z − 3.1 m).
 */
import type * as THREE from 'three';

import type { StepDef, Vec3 } from '../../build/types.js';
import { palette } from '../palette.js';
import { cached } from '../lib/cache.js';
import { ProfilePen, stairFlight, type V3 } from '../lib/index.js';
import { LANDING_HALF_WIDTH } from '../site/flight.js';
import { siteMaterials } from '../site/materials.js';
import { CarvedBuilder } from './carve.js';
import { sweepSooted } from './hollow.js';
import {
  BACK_Z,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_SOUTH_X,
  EXT_WALL_T,
  FOOTING_Y,
  FRONT_LIMIT_Z,
  GALLERY_OUTER_X,
  GROUND,
  HALL_END_WALL_X,
  HALL_WEST_WALL_Z,
  HALL_WEST_Z,
  LANDING,
  MAIN,
  PAIR_X,
  PAVILION_HALF,
  PEDESTAL_BASE_W,
  PIER_W,
  PIER_X,
  NAVE_EAST_Z,
  NAVE_WEST_Z,
  SCREEN_Z,
  SLAB,
  STAIR_HALF,
  STAIR_OUTER_X,
  WALL_BACK_Z,
  WALL_Z,
  ARCH_INNER_SPAN,
  ARCH_SKIN,
  BAY_X,
} from './dims.js';
import { hunt } from './materials.js';
import { at, box, boxMatrix, UNDERGROUND } from './shapes.js';

/** Wall lines whose walls start on their footings in the walls step (the wings' fronts, a finished face from the excavation up): no basement wall here. */
const WING_FRONTS = 2;
/** Every wall line of the block that carries a footing: [x0, z0, x1, z1] centre lines, thickness. The wings' fronts come first. */
const WALL_LINES: readonly (readonly [number, number, number, number, number])[] = [
  [EXT_SOUTH_X, EXT_FACE_Z - EXT_WALL_T / 2, -PAVILION_HALF, EXT_FACE_Z - EXT_WALL_T / 2, EXT_WALL_T],
  [PAVILION_HALF, EXT_FACE_Z - EXT_WALL_T / 2, EXT_NORTH_X, EXT_FACE_Z - EXT_WALL_T / 2, EXT_WALL_T],
  // Pavilion front wall.
  [-PAVILION_HALF, (WALL_Z + WALL_BACK_Z) / 2, PAVILION_HALF, (WALL_Z + WALL_BACK_Z) / 2, WALL_Z - WALL_BACK_Z],
  // Side walls on the McKim, Mead & White seams, from within the wings' fronts.
  [EXT_SOUTH_X + 0.6, EXT_FACE_Z - EXT_WALL_T / 2, EXT_SOUTH_X + 0.6, BACK_Z, 1.2],
  [EXT_NORTH_X - 0.6, EXT_FACE_Z - EXT_WALL_T / 2, EXT_NORTH_X - 0.6, BACK_Z, 1.2],
  // Great Hall: end walls, long-wall lines, west wall.
  [-HALL_END_WALL_X + 0.6, WALL_BACK_Z, -HALL_END_WALL_X + 0.6, HALL_WEST_WALL_Z, 1.2],
  [HALL_END_WALL_X - 0.6, WALL_BACK_Z, HALL_END_WALL_X - 0.6, HALL_WEST_WALL_Z, 1.2],
  [-PAVILION_HALF, NAVE_EAST_Z, PAVILION_HALF, NAVE_EAST_Z, 1.8],
  [-PAVILION_HALF, NAVE_WEST_Z, PAVILION_HALF, NAVE_WEST_Z, 1.8],
  [-HALL_END_WALL_X, (HALL_WEST_Z + HALL_WEST_WALL_Z) / 2, HALL_END_WALL_X, (HALL_WEST_Z + HALL_WEST_WALL_Z) / 2, HALL_WEST_Z - HALL_WEST_WALL_Z],
  // Grand Staircase hall and the galleries beside it.
  [-(STAIR_HALF + STAIR_OUTER_X) / 2, HALL_WEST_WALL_Z, -(STAIR_HALF + STAIR_OUTER_X) / 2, BACK_Z, STAIR_OUTER_X - STAIR_HALF],
  [(STAIR_HALF + STAIR_OUTER_X) / 2, HALL_WEST_WALL_Z, (STAIR_HALF + STAIR_OUTER_X) / 2, BACK_Z, STAIR_OUTER_X - STAIR_HALF],
  [-GALLERY_OUTER_X, HALL_WEST_WALL_Z, -GALLERY_OUTER_X, BACK_Z, 0.8],
  [GALLERY_OUTER_X, HALL_WEST_WALL_Z, GALLERY_OUTER_X, BACK_Z, 0.8],
];

/** Footings' tops, where the basement walls, the podium and the wings' fronts start: below the site's pad at GROUND_FLOOR_Y − 0.1. */
export const FOUNDATION_TOP = GROUND - SLAB;

/** The landing's paving: 6 cm of granite over the podium, one floor with the front steps' (Schneider 2019: one grey from the steps to the doors). */
const PAVING = 0.06;
/** The podium and its paving run this far back under the facade wall, so that the paving floors the arches' outer order too (./walls.ts, ARCH_SKIN deep). */
const UNDER_WALL = ARCH_SKIN + 0.1;
/**
 * The podium where the 1970 landing (X ±12.47) leaves it bare, under the outer bays. Under each outer pair it stands `PROUD` before the rest, as wide as the
 * pedestal's base course. Its section, read from the landing down (Schneider 2019 at full size, 40 px to a metre there; Hałun 2023 for the coping's
 * underside): a coping 0.39 m high that is the darkest stone of the base, a hollow and a fillet under it, 0.25 m; three bands 0.5 m high with their edges
 * rounded off, over channels 0.1 m high and black; a course that spreads outward to a roll, with a black line under it; a plinth of 0.26 m; and one course of
 * grey granite, 0.47 m, on the plaza.
 */
const PODIUM = { x: PAVILION_HALF + 0.05, z: FRONT_LIMIT_Z + 0.08, proud: 0.08, inner: PAIR_X[3] - PEDESTAL_BASE_W / 2 } as const;
/** How far the course that spreads stands out more at the ends than before the pairs, where the steps leave it no room. */
const SPREAD = 2;
/** The top of the granite course, and the height under which the section spreads. */
const GRANITE_TOP = LANDING - 3.095;
const SPREAD_TOP = LANDING - 2.43;

const podiumFace = (): THREE.BufferGeometry =>
  cached('hunt-podium-face', {}, () => {
    const b = new CarvedBuilder();
    const pen = new ProfilePen(-0.25, GRANITE_TOP - LANDING).to(0.195, GRANITE_TOP - LANDING).to(0.195, -2.85).to(0.18, -2.835).to(0.11, -2.835).to(0.11, -2.785)
      .to(0.15, -2.785).half(0.005, 0.075, 0.03, 4).to(0.15, -2.695).quarter(-0.135, 0.225, false, 5).to(0.015, -2.43).to(-0.12, -2.43).to(-0.12, -2.33);
    const r = 0.04;
    // The bands, each let back a little from the one below it.
    for (const [y0, y1, d] of [[-2.33, -1.84, 0.04], [-1.73, -1.24, 0.02], [-1.14, -0.645, 0]] as const) {
      pen.to(d - r, y0).quarter(r, r, true, 3).to(d, y1 - r).quarter(-r, r, true, 3);
      if (y1 < -1) pen.to(-0.12, y1).to(-0.12, y1 + (y1 < -1.5 ? 0.11 : 0.1));
    }
    // The dark recess under the coping, its fillet and its hollow.
    const section = pen.to(-0.05, -0.645).to(-0.05, -0.585).to(0.045, -0.585).to(0.045, -0.51).to(0.065, -0.5).quarter(0.085, 0.095, false, 4).to(0.15, -0.39).to(0.2, -0.39).to(0.2, -0.02).to(0.185, 0).to(-0.25, 0).close();
    const { x, z, proud, inner } = PODIUM;
    const [near, set] = [LANDING_HALF_WIDTH + 0.03, z - proud];
    // The coping over the pairs is black with what grows on it, in the bays between it is paler; rain that drips from it leaves the bands clean.
    b.soot = (px, y, pz) => (y > LANDING - 0.392 ? (Math.abs(px) > x || pz > z + 0.13 ? 0.68 : 0.3) : y > LANDING - 0.59 ? 0.42 : y < SPREAD_TOP + 0.01 ? 0.12 : 0.02);
    // Beyond the corner the lowest courses stand out further.
    b.warp = (px, y, pz) => {
      const out = Math.abs(px) - x;
      return out <= 0 || y >= SPREAD_TOP ? [px, y, pz] : [px + Math.sign(px) * out * (SPREAD - 1), y, pz];
    };
    const y = LANDING;
    const shelterOf = { line: 0.02, reach: 0.25, spare: 0.12, gain: 2.6, most: 0.72 } as const;
    // The section's back stands in the podium's core, and its ends on the wall and on the steps' landing.
    const [south, north]: [V3[], V3[]] = [
      [[-x, y, WALL_Z], [-x, y, z], [-inner, y, z], [-inner, y, set], [-near, y, set]],
      [[near, y, set], [inner, y, set], [inner, y, z], [x, y, z], [x, y, WALL_Z]],
    ];
    sweepSooted(b, section, south, { caps: false, omit: [-1], ...shelterOf }, north);
    b.warp = undefined;
    return b.build();
  });

/** A footing strip under one wall line: twice the wall's thickness wide. */
function footing(line: readonly [number, number, number, number, number], top: number, bottom: number): [readonly [number, number, number], readonly [number, number, number]] {
  const [x0, z0, x1, z1, t] = line;
  const w = t + 0.8;
  // Kept inside the block: the seams' footings widen inward only.
  const clampX = (x: number): number => Math.min(Math.max(x, EXT_SOUTH_X), EXT_NORTH_X);
  if (Math.abs(z1 - z0) < 1e-6) return [[clampX(Math.min(x0, x1)), bottom, z0 - w / 2], [clampX(Math.max(x0, x1)), top, Math.min(z0 + w / 2, FRONT_LIMIT_Z)]];
  return [[clampX(x0 - w / 2), bottom, Math.min(z0, z1)], [clampX(x0 + w / 2), top, Math.max(z0, z1)]];
}

export const podiumSteps: readonly StepDef[] = [
  {
    id: 'hunt-foundations',
    chapter: 'hunt-1902',
    year: '1897',
    title: 'Dig and pour the Fifth Avenue foundations',
    detail: "Excavation began in 1897: concrete footings under every wall line of Hunt's wing, pads under the Great Hall's piers and the column pedestals, and the ground-floor slab.",
    build(kit) {
      const pour = (min: Vec3, max: Vec3): void => { kit.add(UNDERGROUND, hunt.concrete, boxMatrix(min, max)); };
      WALL_LINES.forEach((line) => { pour(...footing(line, GROUND - SLAB, FOOTING_Y)); });
      // Pads under the hall's piers (both long walls) and under the four pedestals.
      for (const x of PIER_X) {
        for (const z of [NAVE_EAST_Z, NAVE_WEST_Z]) pour([x - PIER_W, FOOTING_Y - 0.6, z - 2.4], [x + PIER_W, GROUND - SLAB, z + 2.4]);
      }
      for (const x of [-26.4, -8.8, 8.8, 26.4]) pour([x - 4.2, FOOTING_Y - 0.6, WALL_Z - 1], [x + 4.2, GROUND - SLAB, FRONT_LIMIT_Z]);
      // Ground-floor slab over the whole block behind the front walls.
      pour([EXT_SOUTH_X, GROUND - SLAB, BACK_Z], [EXT_NORTH_X, GROUND, WALL_BACK_Z]);
    },
  },
  {
    id: 'hunt-podium',
    chapter: 'hunt-1902',
    year: '1898',
    title: 'Raise the podium and the main-floor plate',
    detail: 'Basement walls rise to the main floor; in front, a coursed limestone podium carries the landing level the column pedestals stand on, and three steps climb inside the central doorway.',
    build(kit) {
      // Basement walls on their footings up to the main floor, reaching below the site's excavation pad (GROUND_FLOOR_Y − 0.1); the front one starts behind
      // the podium.
      for (const line of WALL_LINES.slice(WING_FRONTS)) {
        const [x0, z0, x1, z1, t] = line;
        if (Math.abs(z1 - z0) < 1e-6) box(kit, palette.limestoneDark, [Math.min(x0, x1), FOUNDATION_TOP, z0 - t / 2], [Math.max(x0, x1), MAIN - SLAB, Math.min(z0 + t / 2, WALL_Z - UNDER_WALL)]);
        else box(kit, palette.limestoneDark, [x0 - t / 2, FOUNDATION_TOP, Math.min(z0, z1)], [x0 + t / 2, MAIN - SLAB, Math.max(z0, z1)]);
      }
      // The podium in front of the pavilion, from the facade wall to the landing's edge at Z +3.5: a finished limestone face in courses from the
      // excavation to a coping at the landing, seen over the steps' descending ends and down to the plaza beyond them (site, 2026-10-11; photos above).
      kit.add(podiumFace(), palette.limestone, at(0, 0, 0));
      const [bare, behind] = [LANDING_HALF_WIDTH + 0.03, PODIUM.z - PODIUM.proud - 0.2];
      box(kit, palette.limestoneDark, [-PODIUM.x + 0.2, FOUNDATION_TOP, WALL_Z - UNDER_WALL], [PODIUM.x - 0.2, LANDING - PAVING, behind]);
      box(kit, siteMaterials.stepTread, [-bare, LANDING - PAVING, WALL_Z - UNDER_WALL], [bare, LANDING, FRONT_LIMIT_Z]);
      for (const s of [-1, 1]) {
        // Up to the coping's back, which steps forward with it at the pair.
        const step = PODIUM.inner + 0.25;
        for (const [a, c, z] of [[bare, step, behind - 0.05], [step, PODIUM.x - 0.25, behind - 0.05 + PODIUM.proud]] as const) {
          box(kit, siteMaterials.stepTread, [Math.min(s * a, s * c), LANDING - PAVING, WALL_Z - UNDER_WALL], [Math.max(s * a, s * c), LANDING, z]);
        }
        // The granite course on the plaza: along the pair's front and round the end.
        for (const [a, c, z0, z1] of [[PODIUM.inner - 0.2, PODIUM.x + 0.42, PODIUM.z - 0.4, PODIUM.z + 0.215], [PODIUM.x - 0.2, PODIUM.x + 0.42, WALL_Z, PODIUM.z - 0.4]] as const) {
          box(kit, siteMaterials.stepTread, [Math.min(s * a, s * c), -0.4, z0], [Math.max(s * a, s * c), GRANITE_TOP, z1]);
        }
      }
      // Main-floor plate over the whole block behind the front walls; the stair and the hall's floor finish stand on it.
      box(kit, palette.limestoneDark, [EXT_SOUTH_X, MAIN - SLAB, BACK_Z], [EXT_NORTH_X, MAIN - 0.03, WALL_BACK_Z]);
      // Under each arch it runs on through the facade wall to the screen, where the steps inside the arch end, so the floor behind every screen is whole.
      for (const x of BAY_X) box(kit, palette.limestoneDark, [x - ARCH_INNER_SPAN / 2, MAIN - SLAB, WALL_BACK_Z], [x + ARCH_INNER_SPAN / 2, MAIN - 0.03, SCREEN_Z]);
      // Three steps inside each arch's reveal, from the landing up to the main floor at the screen, let 1 cm into the jambs.
      const rise = (MAIN - LANDING) / 3;
      const steps = stairFlight({ width: ARCH_INNER_SPAN + 0.02, steps: 3, riser: rise, tread: -SCREEN_Z / 3, nosing: 0.02 });
      for (const x of BAY_X) kit.add(steps.steps, palette.granite, at(x, LANDING, WALL_Z));
    },
  },
];
