/**
 * Hunt facade, the three great arches and the openings: each arch's dressed stone (./arch-parts.ts, ./lunette.ts), the screens inside them (pilasters and
 * two small Ionic columns, the entrance's entablature, the wall behind the banner), the railings on the landing, then all the glazing and the lunettes'
 * lattices.
 * Evidence: S7 (Schneider 2019) at 1:1 (outer order 10.2 m, inner order 8.3 m springing at Y 13.3; screen members and heights), S10 (PerpetualTraveler 2022)
 * for the Ionic screen columns and the Greek key over the doors.
 */
import * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { doorTag } from '../doors.js';
import { palette } from '../palette.js';
import { PLINTH_WIDTH } from '../lib/column.js';
import { doorUnit, MeshBuilder, windowUnit, type WindowParams } from '../lib/index.js';
import { inOpening } from '../lib/shown.js';
import { sweepInto } from '../lib/sweep.js';
import type { DoorParts } from '../lib/window.js';
import { archDressing, entranceDressing } from './arch-parts.js';
import { doorColumn, hallColumn } from './column-parts.js';
import {
  ARCH_INNER_SPAN,
  ARCH_SPRING_Y,
  BAY_X,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_SOUTH_X,
  LANDING,
  MAIN,
  PAIR_X,
  PAVILION_HALF,
  PEDESTAL_BASE_W,
  SCREEN_ENTABLATURE_TOP_Y,
  SCREEN_HEAD_Y,
  SCREEN_PILASTER,
  SCREEN_Z,
  SILL_FOOT_Y,
  WALL_Z,
} from './dims.js';
import { lunetteGlass, lunetteLattice, LUNETTE_FACE_Z } from './lunette.js';
import { hunt } from './materials.js';
import { at, box, UNIT_BOX } from './shapes.js';
import { flankWindow } from './pier-parts.js';
import { EXT_WINDOW } from './walls.js';

const HALF = ARCH_INNER_SPAN / 2;
/** Screen members across the inner opening (S7 at 1:1): side pilasters 0.85 m, Ionic columns of 0.6 m at ±1.2, three equal openings of 1.8 m. */
const SCREEN_COLUMN_X = 1.2;
const SCREEN_COLUMN_D = 0.6;
/** The screen's three openings across each arch, X spans about the arch's centre; in the central arch they are the entrance's doors (src/model/collection/placement.test.ts keeps clear of their swing). */
export const OPENINGS: readonly (readonly [number, number])[] = [
  [-HALF + SCREEN_PILASTER, -SCREEN_COLUMN_X - SCREEN_COLUMN_D / 2],
  [-SCREEN_COLUMN_X + SCREEN_COLUMN_D / 2, SCREEN_COLUMN_X - SCREEN_COLUMN_D / 2],
  [SCREEN_COLUMN_X + SCREEN_COLUMN_D / 2, HALF - SCREEN_PILASTER],
];
/** The doors of the central arch's three openings, from −X (src/model/doors.ts). */
const ENTRANCE_DOORS: readonly string[] = ['hunt-entrance-south', 'hunt-entrance-middle', 'hunt-entrance-north'];
/** Half the side of the screen columns' plinths (1.5 D square, src/model/lib/column.ts). */
const PLINTH_HALF = (PLINTH_WIDTH * SCREEN_COLUMN_D) / 2;
/** The gap the entrance's doors keep from the columns' plinths, and their depth (frame, bars and the bronze beside them), metres. */
const DOOR_CLEAR = 0.004;
const DOOR_DEPTH = 0.14;
/**
 * The entrance's doors stand behind the screen's columns, as at the building: S10 shows each opening's bronze frame in a stone reveal behind its column,
 * and S8 bronze beside the shafts' feet and stone beside their tapering tops. Each door's front face is 4 mm behind the columns' plinths and each door
 * 4 mm clear of them across, so no leaf meets a plinth however it swings (work unit 2, review 8, F31); bronze fills each opening on either side of its
 * door, piers behind the columns and the pilasters' backs close the screen down to the doors, and a lintel spans their heads.
 */
export const ENTRANCE_DOOR_Z = SCREEN_Z - PLINTH_HALF - DOOR_CLEAR;
export const ENTRANCE_DOOR_WIDTH = 2 * (SCREEN_COLUMN_X - PLINTH_HALF) - 2 * DOOR_CLEAR;
/**
 * The entrance doors' transom light, metres from its bar to the head: S8 (Haklai 2012, at full size) shows each opening's leaves up to a transom bar at
 * 119 of its 219 px (54%), a single fixed pane above. Keep 2.60 m for the leaves and sill. The frieze occupies the upper 27 cm of the recess.
 */
const CARVED_HEAD = .27;
const ENTRANCE_TRANSOM = 2.1 - CARVED_HEAD;
/** The entrance's door unit (src/model/lib/window.ts `doorUnit`): each opening's pair of glazed leaves in its bronze frame, under its transom light. */
export function entranceDoor(): DoorParts {
  return doorUnit({ width: ENTRANCE_DOOR_WIDTH, height: SCREEN_HEAD_Y - MAIN - CARVED_HEAD, leaves: 2, glazed: true, lights: 1, transom: ENTRANCE_TRANSOM, frame: 0.09, bar: 0.09, depth: DOOR_DEPTH, entranceFittings: true });
}

/** Short returned brass handrails at the three entrance risers, in pairs before the two
 * columns and singly outside. Positions estimated from exterior.md S8. */
function grips(kit: Kit): void {
  const section = Array.from({ length: 12 }, (_, i) => [.022 * Math.cos(i * Math.PI / 6), .022 * Math.sin(i * Math.PI / 6)] as const);
  const b = new MeshBuilder();
  // Up the lower post, over the slope of the steps and down the upper one, every bend an arc of .1 m.
  const corners = [[0, .185], [.985, .185], [1.262, -.652], [.32, -.652]] as const;
  const path: [number, number, number][] = [[0, 0, .185]];
  for (let k = 1; k < 3; k++) {
    const [a, c, e] = [corners[k - 1], corners[k], corners[k + 1]].map((p) => new THREE.Vector2(...(p ?? [0, 0]))) as [THREE.Vector2, THREE.Vector2, THREE.Vector2];
    const [into, out] = [c.clone().sub(a).normalize(), e.clone().sub(c).normalize()];
    const turn = into.angleTo(out);
    const radius = .1;
    const centre = c.clone().addScaledVector(out.clone().sub(into).normalize(), radius / Math.cos(turn / 2));
    const from = c.clone().addScaledVector(into, -radius * Math.tan(turn / 2)).sub(centre);
    const steps = Math.ceil(turn / .22);
    const hand = Math.sign(into.cross(out));
    for (let i = 0; i <= steps; i++) {
      const p = from.clone().rotateAround(new THREE.Vector2(), (hand * turn * i) / steps).add(centre);
      path.push([0, p.x, p.y]);
    }
  }
  path.push([0, .32, -.652]);
  sweepInto(b, { closed: true, points: section }, path, { up: [1, 0, 0] });
  for (const [y, z] of [[.32, -.652], [0, .185]] as const) {
    b.append(new THREE.CylinderGeometry(.045, .061, .019, 24), new THREE.Matrix4().makeTranslation(0, y + .0095, z));
  }
  const rail = b.build();
  for (const x of [-3.28, -1.31, -1.09, 1.09, 1.31, 3.28]) kit.add(rail, palette.bronze, at(x, LANDING, 0));
}

/** The shadowed Greek key just within the reveal (exterior.md S10). */
function carvedHead(kit: Kit, a: number, b: number): void {
  const z = ENTRANCE_DOOR_Z + .19, y = SCREEN_HEAD_Y - CARVED_HEAD;
  box(kit, palette.limestoneDark, [a, y, ENTRANCE_DOOR_Z - DOOR_DEPTH], [b, SCREEN_HEAD_Y, z]);
  for (const h of [.012, .239]) box(kit, palette.limestone, [a, y + h, z], [b, y + h + .019, z + .035]);
  const pitch = (b - a - .12) / 6;
  const turns = [[0, 0], [5, 0], [5, 4], [2, 4], [2, 2], [3.5, 2], [3.5, 2.65], [3, 2.65]] as const;
  for (let k = 0; k < 6; k++) {
    const x = a + .06 + k * pitch;
    let u = 0, v = 4;
    for (const [r, h] of turns) {
      box(kit, palette.limestone, [x + Math.min(u, r) * pitch / 6, y + .05 + Math.min(v, h) * .036, z],
        [x + Math.max(u, r) * pitch / 6 + .026, y + .076 + Math.max(v, h) * .036, z + .021]);
      u = r;
      v = h;
    }
  }
}
/**
 * The openings of the side arches are walled up, each with one small window behind a bronze frame of two lights (Haklai 2012, exterior-images.md #2, at 60 px a metre). Banners hang
 * over them now, so only the wall's foot and its edges show.
 */
const SMALL_WINDOW = { width: 0.68, height: 1.33, sill: 6.56 } as const;
const SCREEN_D = 0.5;
/** The face of the strips beside the banners, behind the sill's moulding and the cloths. */
const BANNER_WALL_Z = -0.81;

const merged = new Map<string, { metal: THREE.BufferGeometry; glass: THREE.BufferGeometry }>();
/** A window unit's frame and bars as one metal geometry (they share a material, so one mesh), with its glass. */
function glazed(params: WindowParams & { readonly frame: number }): { metal: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const key = JSON.stringify(params);
  const hit = merged.get(key);
  if (hit !== undefined) return hit;
  const unit = windowUnit(params);
  const b = new MeshBuilder();
  b.append(unit.frame);
  b.append(unit.bars);
  const made = { metal: inOpening(b.build(), params.width, params.frame), glass: unit.glass };
  merged.set(key, made);
  return made;
}

/** The stonework of one screen; `doors` leaves its openings down to the floor, otherwise they are walled up round a small window each. */
function screen(kit: Kit, x: number, doors: boolean): void {
  const z0 = SCREEN_Z - SCREEN_D / 2;
  const z1 = SCREEN_Z + SCREEN_D / 2;
  for (const s of [-1, 1]) {
    const xa = x + s * HALF;
    const xb = x + s * (HALF - SCREEN_PILASTER);
    box(kit, palette.limestone, [Math.min(xa, xb), MAIN, z0], [Math.max(xa, xb), SCREEN_HEAD_Y, z1]);
  }
  const column = (doors ? doorColumn : hallColumn)(SCREEN_COLUMN_D, SCREEN_HEAD_Y - MAIN);
  for (const s of [-1, 1]) kit.add(column, palette.limestone, at(x + s * SCREEN_COLUMN_X, MAIN, SCREEN_Z, doors ? 0 : Math.PI));
  if (!doors) {
    // The wall runs into the round of a column beside it, past the hollow of the flute there and the shaft's taper.
    const { width, height, sill } = SMALL_WINDOW;
    for (const [a, b] of OPENINGS) {
      const [x0, x1, c] = [x + (a < -2 ? a : a - 0.12), x + (b > 2 ? b : b + 0.12), x + (a + b) / 2];
      const face = SCREEN_Z + 0.08;
      box(kit, palette.limestone, [x0, MAIN, z0], [x1, sill, face]);
      box(kit, palette.limestone, [x0, sill, z0], [c - width / 2, sill + height, face]);
      box(kit, palette.limestone, [c + width / 2, sill, z0], [x1, sill + height, face]);
      box(kit, palette.limestone, [x0, sill + height, z0], [x1, SCREEN_HEAD_Y, face]);
    }
  }
  if (doors) {
    grips(kit);
    // A granite threshold from the top step to the doors' frames, over the hall's marble.
    box(kit, hunt.threshold, [x - HALF, MAIN - 0.01, ENTRANCE_DOOR_Z + 0.001], [x + HALF, MAIN + 0.004, SCREEN_Z + 0.02]);
    for (const [a, b] of OPENINGS) carvedHead(kit, a, b);
    // Down to the doors' back face, behind the screen: the pilasters' backs, a pier behind each column, and a lintel over the doors' heads.
    const back = ENTRANCE_DOOR_Z - DOOR_DEPTH;
    for (const s of [-1, 1]) {
      const xa = x + s * HALF;
      const xb = x + s * (HALF - SCREEN_PILASTER);
      box(kit, palette.limestone, [Math.min(xa, xb), MAIN, back], [Math.max(xa, xb), SCREEN_HEAD_Y, z0]);
      const pa = x + s * (SCREEN_COLUMN_X - SCREEN_COLUMN_D / 2);
      const pb = x + s * (SCREEN_COLUMN_X + SCREEN_COLUMN_D / 2);
      box(kit, palette.limestone, [Math.min(pa, pb), MAIN, back], [Math.max(pa, pb), SCREEN_HEAD_Y, SCREEN_Z - SCREEN_COLUMN_D / 2]);
    }
    box(kit, palette.limestone, [x - HALF, SCREEN_HEAD_Y, back], [x + HALF, SCREEN_HEAD_Y + 0.5, z0 - 0.05]);
  }
  // Over the openings: the entrance's own entablature (./arch-parts.ts), or behind the side banners, which hide them whole, plain courses. Then the wall
  // the banners hang before, up to the lunette's sill.
  if (doors) kit.add(entranceDressing(), palette.limestone, at(x, ARCH_SPRING_Y, WALL_Z));
  else box(kit, palette.limestone, [x - HALF, SCREEN_HEAD_Y, z0 - 0.05], [x + HALF, SCREEN_ENTABLATURE_TOP_Y, z1 + 0.05]);
  box(kit, palette.limestone, [x - HALF, SCREEN_ENTABLATURE_TOP_Y, z0 - 0.1], [x + HALF, SILL_FOOT_Y, z1 - 0.12]);
  // Beside its banner each arch shows a hand's width of this wall: a plain strip up the jamb, a little before it (Epicgenius 2023, frame 45).
  for (const s of [-1, 1]) {
    const [near, far] = [x + s * 3.8, x + s * HALF];
    for (const [low, high] of doors ? [[SCREEN_ENTABLATURE_TOP_Y - 0.02, SILL_FOOT_Y] as const] : [[MAIN, SCREEN_HEAD_Y] as const, [SCREEN_ENTABLATURE_TOP_Y - 0.02, SILL_FOOT_Y] as const]) {
      box(kit, palette.limestone, [Math.min(near, far), low, z1 - 0.13], [Math.max(near, far), high, BANNER_WALL_Z]);
    }
  }
}

/**
 * The iron railing on the landing in front of a side arch, between the pedestals: thirteen cells about 0.8 m square, each crossed eight ways, between
 * stout posts after the second, fifth, eighth and eleventh (front-axis at 1:1; 0.92 m tall).
 */
function railing(kit: Kit, x0: number, x1: number): void {
  const z = 3.2;
  const [y0, top, foot] = [LANDING, LANDING + 0.94, LANDING + 0.12];
  const cells = 13;
  const w = (x1 - x0) / cells;
  const bar = (a: readonly [number, number, number], c: readonly [number, number, number]): void => {
    box(kit, hunt.latticeBronze, a, c);
  };
  bar([x0, top - 0.06, z - 0.035], [x1, top, z + 0.035]);
  bar([x0, foot - 0.02, z - 0.025], [x1, foot + 0.025, z + 0.025]);
  const middle = (top - 0.06 + foot) / 2;
  bar([x0, middle - 0.013, z - 0.012], [x1, middle + 0.013, z + 0.012]);
  const rise = top - 0.06 - foot;
  const turn = Math.atan2(rise, w);
  for (let k = 0; k <= cells; k++) {
    const x = x0 + k * w;
    const post = k === 0 || k === cells || (k - 2) % 3 === 0;
    const half = post ? 0.075 : 0.016;
    const c = Math.min(x1 - half, Math.max(x0 + half, x));
    bar([c - half, post ? y0 : foot, z - (post ? 0.075 : 0.014)], [c + half, post ? top + 0.03 : top - 0.03, z + (post ? 0.075 : 0.014)]);
    if (k === cells) break;
    bar([x + w / 2 - 0.013, foot, z - 0.011], [x + w / 2 + 0.013, top - 0.03, z + 0.011]);
    for (const s of [-1, 1]) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * turn);
      kit.add(UNIT_BOX, hunt.latticeBronze, new THREE.Matrix4().compose(new THREE.Vector3(x + w / 2, middle, z), q, new THREE.Vector3(Math.hypot(w, rise), 0.026, 0.02)));
    }
  }
}

export const archSteps: readonly StepDef[] = [
  {
    id: 'hunt-arches',
    chapter: 'hunt-1902',
    year: '1900',
    title: 'Turn the three great arches',
    detail: 'Carved archivolts spring from dentilled imposts; inside each arch a moulded ring runs down the jambs, and a screen of pilasters and two Ionic columns stands under a three-light lunette.',
    build(kit) {
      BAY_X.forEach((x) => {
        kit.add(archDressing(), palette.limestone, at(x, ARCH_SPRING_Y, WALL_Z));
        screen(kit, x, x === 0);
      });
      // Railings between the pedestals, in front of the side arches.
      for (const s of [-1, 1]) {
        const a = s * (PAIR_X[2] + PEDESTAL_BASE_W / 2 + 0.1);
        const b = s * (PAIR_X[3] - PEDESTAL_BASE_W / 2 - 0.1);
        railing(kit, Math.min(a, b), Math.max(a, b));
      }
    },
  },
  {
    id: 'hunt-windows',
    chapter: 'hunt-1902',
    year: '1901',
    title: 'Glaze the doors, lunettes and windows',
    detail: 'Bronze-framed glass doors fill the central arch, small windows pierce the walls in the side arches; dark bronze lattices of crossed squares cover the lunettes, and the wings get pedimented windows.',
    build(kit) {
      for (const x of BAY_X) {
        const doors = x === 0;
        kit.add(lunetteLattice(), hunt.lunetteBronze, at(x, ARCH_SPRING_Y, LUNETTE_FACE_Z));
        kit.add(lunetteGlass(), hunt.lunetteGlass, at(x, ARCH_SPRING_Y, LUNETTE_FACE_Z));
        OPENINGS.forEach(([a, b], i) => {
          if (doors) {
            // The entrance's doors (src/model/doors.ts): in a bronze frame, a pair of glazed leaves, one tall pane each in a bronze frame, which open, under
            // a transom bar at 54% of the opening and a fixed transom light (S8, Haklai 2012, at full size), behind the columns (ENTRANCE_DOOR_Z) with
            // bronze filling the opening either side. The leaves are solid, held by the walk's collision where the door layer turns them
            // (src/walk/door-world.ts); the frame, the bronze beside it and the transom light are passable copies of the palette's, as the fixed glazing
            // before them was. The leaves' bronze casts no shadow, so their swing needs no shadow pass (hunt.doorLeafBronze).
            const cx = x + (a + b) / 2;
            const m = at(cx, MAIN, ENTRANCE_DOOR_Z);
            const door = entranceDoor();
            const tag = doorTag(ENTRANCE_DOORS[i] ?? '');
            kit.add(door.frame, hunt.doorBronze, m);
            if (door.glass !== undefined) kit.add(door.glass, hunt.doorGlass, m);
            kit.addTagged(door.leaf, hunt.doorLeafBronze, m, tag);
            if (door.leafGlass !== undefined) kit.addTagged(door.leafGlass, hunt.doorLeafGlass, m, tag);
            for (const [inner, outer] of [[cx - ENTRANCE_DOOR_WIDTH / 2, x + a], [cx + ENTRANCE_DOOR_WIDTH / 2, x + b]] as const) {
              box(kit, hunt.doorBronze, [Math.min(inner, outer), MAIN, ENTRANCE_DOOR_Z - DOOR_DEPTH], [Math.max(inner, outer), SCREEN_HEAD_Y - CARVED_HEAD, ENTRANCE_DOOR_Z]);
            }
            return;
          }
          const m = at(x + (a + b) / 2, SMALL_WINDOW.sill, SCREEN_Z + 0.05);
          const unit = glazed({ width: SMALL_WINDOW.width, height: SMALL_WINDOW.height, cols: 2, rows: 1, frame: 0.09, bar: 0.09, depth: 0.12 });
          kit.add(unit.metal, hunt.latticeBronze, m);
          kit.add(unit.glass, palette.glassDark, m);
        });
      }
      // The wings: two tall pedimented windows over two ground-floor windows each (S7 at the pavilion's ends).
      const tall = glazed({ width: EXT_WINDOW.width, height: EXT_WINDOW.height, cols: 2, rows: 4, frame: 0.08, bar: 0.04 });
      const ground = glazed({ width: EXT_WINDOW.groundWidth, height: EXT_WINDOW.groundHeight, cols: 2, rows: 2, frame: 0.07, bar: 0.04 });
      const aedicule = flankWindow(EXT_WINDOW.width, EXT_WINDOW.height);
      for (const [x0, x1] of [
        [EXT_SOUTH_X, -PAVILION_HALF],
        [PAVILION_HALF, EXT_NORTH_X],
      ] as const) {
        const cx = (x0 + x1) / 2;
        for (const s of [-1, 1]) {
          const x = cx + s * EXT_WINDOW.offset;
          kit.add(tall.metal, hunt.latticeBronze, at(x, EXT_WINDOW.sill, EXT_FACE_Z - 0.3));
          kit.add(tall.glass, palette.glassDark, at(x, EXT_WINDOW.sill, EXT_FACE_Z - 0.3));
          kit.add(aedicule, palette.limestone, at(x, EXT_WINDOW.sill, EXT_FACE_Z));
          kit.add(ground.metal, hunt.latticeBronze, at(x, EXT_WINDOW.groundSill, EXT_FACE_Z - 0.3));
          kit.add(ground.glass, palette.glassDark, at(x, EXT_WINDOW.groundSill, EXT_FACE_Z - 0.3));
        }
      }
    },
  },
];
