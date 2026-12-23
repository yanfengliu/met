/**
 * The Grand Staircase's two ends and the room at its head (1902). East, toward the Great Hall: the bridge over the way in, a balustrade across it, and the great
 * arch in a broad moulded casing with a woman's mask on its crown. West: an arch on deep imposts that run to the corners. Beyond it the cross hall, whose back
 * wall opens on the axis into gallery 600 between two blind arches, under an entablature of its own and a ceiling lit from behind it.
 * Evidence: interior-images.md #8 and #83 show the east end; P3 and interior-images.md #82 the west end and the cross hall. Sizes in ./stair-dims.ts.
 * An end wall's frame: x across, y over the second floor, z out of the wall into the stair.
 */

import type { Kit } from '../../build/types.js';
import { GALLERY_600_DOOR_CROWN, GALLERY_600_DOOR_HALF_WIDTH } from '../frame.js';
import { MeshBuilder, ProfilePen, type V2, type V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { BACK_Z, CROSS_HALL_BACK_Z, CROSS_HALL_FRONT_Z, GALLERY_OUTER_X, HALL_WEST_WALL_Z, HALL_WEST_Z, PARTITION_T, SECOND, STAIR_EAST_Z, STAIR_WEST_Z } from './dims.js';
import { arc, archSweep, blocks, CLEAN, dust, lazy, Painted, plate, rectPlan, risen } from './hall-build.js';
import { GALLERY_ROOF_Y } from './roof.js';
import { at, box, scaled } from './shapes.js';
import { BALUSTER, turnedBaluster } from './stair-arcade.js';
import { mask } from './stair-carving.js';
import { EAST_ARCH, FOOT, SHELF, VAULT, WALL, WAY_IN, WEST_ARCH } from './stair-dims.js';
import { CEILING } from './stair-galleries.js';
import { stair } from './stair-materials.js';

const EAST = at(0, SECOND, STAIR_EAST_Z, Math.PI);
const WEST = at(0, SECOND, STAIR_WEST_Z);
/** How far the end walls reach into the side walls and the arcades. */
const REACH = WALL.back - 0.06;
const TOP = VAULT.spring + 0.05;

/** The path of a casing up one jamb, round the arch and down the other, on which a profile's d runs out into the wall. */
const round = (half: number, spring: number, foot: number, steps: number): V3[] => [
  [half, foot, 0], ...arc(0, spring, half, half, 0, Math.PI, steps).map(([x, y]): V3 => [x, y, 0]), [-half, foot, 0],
];
/** An outline round an arched opening that stands on the plate's foot. */
const arched = (reach: number, foot: number, top: number, half: number, spring: number, steps: number): V2[] => [
  [-reach, foot], [-half, foot], ...arc(0, spring, half, half, Math.PI, 0, steps), [half, foot], [reach, foot], [reach, top], [-reach, top],
];

/** The great arch's casing as (out from the opening, toward the stair): a cyma, a fascia, a thin moulding, a broad fascia and a bead. */
const CASING: readonly V2[] = [
  [EAST_ARCH.band, -0.02], [EAST_ARCH.band, 0.095], [0.605, 0.1], [0.585, 0.075], [0.555, 0.06], [0.52, 0.052], [0.52, 0.04], [0.4, 0.04], [0.395, 0.056], [0.372, 0.06], [0.355, 0.05], [0.35, 0.026],
  [0.075, 0.022], [0.07, 0.036], [0.04, 0.046], [0.012, 0.034], [0, 0.012], [0, -0.02],
];

/** Coursed stone of both end walls (`stair.wall`), in the world's frame. */
const endWalls = lazy(() => {
  const b = new MeshBuilder();
  const deep = STAIR_EAST_Z - HALL_WEST_WALL_Z;
  plate(b, arched(REACH, -0.02, TOP, EAST_ARCH.half, EAST_ARCH.spring, 32), [], deep - 0.02, 0);
  // Under the bridge, beside the way in, behind the pilasters' own face.
  for (const s of [-1, 1]) {
    const [x0, x1] = [s * (WAY_IN.half + 0.012), s * REACH].sort((p, q) => p - q) as [number, number];
    b.box([x0, FOOT - 0.02, deep - 0.02], [x1, SHELF.foot + 0.02, -0.012]);
  }
  b.transform(0, EAST);

  const mark = b.vertexCount;
  const t = STAIR_WEST_Z - CROSS_HALL_FRONT_Z;
  const { half, spring } = WEST_ARCH;
  for (const s of [-1, 1]) risen(b, s > 0 ? rectPlan(half, -t, REACH, 0) : rectPlan(-REACH, -t, -half, 0), IMPOST(spring));
  plate(b, arched(REACH, spring - 0.012, TOP, half, spring, 28), [], -t, 0);
  b.transform(mark, WEST);
  return b.build();
});

/** A pier with a moulded foot and an impost whose top is at `top`: neck moulding, plain band, ovolo, corona and cyma, as (projection, height). */
function IMPOST(top: number): V2[] {
  const y = top - 0.72;
  return new ProfilePen(0.06, -0.02).to(0.06, 0.2).to(0.045, 0.215).half(0, 0.045, 0.015, 3).to(0.02, 0.29).to(0, 0.33)
    .to(0, y).to(0.022, y + 0.01).half(0, 0.045, 0.012, 3).to(0, y + 0.065).to(0, y + 0.3).to(0.015, y + 0.305).to(0.015, y + 0.33).quarter(0.055, 0.075, true, 3)
    .to(0.085, y + 0.415).to(0.13, y + 0.42).to(0.13, y + 0.54).to(0.14, y + 0.555).cyma(0.05, 0.1, 'recta', 4).to(0.195, y + 0.665).to(0.195, y + 0.7).to(0, y + 0.72)
    .open().points as V2[];
}

const ARCHIVOLT: readonly V2[] = (() => {
  const w = WEST_ARCH.band;
  return [[w, -0.02], [w, 0.085], [w - 0.03, 0.09], [w - 0.06, 0.07], [w - 0.11, 0.045], [w - 0.135, 0.035], [w - 0.15, 0.022], [0.1, 0.018], [0.09, 0.034], [0.055, 0.042], [0.02, 0.03], [0, 0.012], [0, -0.02]];
})();

/** The bridge's balustrade: its foot, rail and pedestal, heights over the second floor (#83, #8). */
const RAIL = { back: -32.42, front: -32.7, foot: 0.33, head: 0.79, top: 0.98, pedestal: 0.315 } as const;
const BRIDGE = Array.from({ length: 12 }, (_, k) => RAIL.pedestal + 0.12 + k * 0.176);

/** Moulded and carved stone of both ends (`stair.carved`), in the world's frame. */
const endTrim = lazy(() => {
  const p = new Painted();
  p.turned(EAST, () => {
    p.paint(CLEAN, (b) => { sweepInto(b, { points: CASING, closed: true }, round(EAST_ARCH.half, EAST_ARCH.spring, -0.01, 28), { up: [0, 0, 1] }); });
    p.paint(dust(0.95), (b) => {
      const mark = b.vertexCount;
      mask(b);
      b.transform(mark, at(0, 5.82, 0.02));
    });
  });
  p.turned(WEST, () => {
    p.paint(CLEAN, (b) => {
      const mark = b.vertexCount;
      const { half, band, spring } = WEST_ARCH;
      archSweep(b, { points: ARCHIVOLT, closed: true }, { inner: [half, half], outer: [half + band, half + band] }, band, 26);
      b.transform(mark, at(0, spring, 0));
    });
  });
  p.paint(CLEAN, (b) => {
    const { back, front, foot, head, top, pedestal } = RAIL;
    const reach = EAST_ARCH.half + 0.02;
    const y = (points: readonly V2[]): V2[] => points.map(([d, h]): V2 => [d, h + SECOND]);
    const plinth = y([[0.05, -0.01], [0.05, 0.19], [0.035, 0.205], [0.035, 0.24], [0.05, 0.26], [0.03, 0.3], [0, foot]]);
    const rail = y([[0, head - 0.02], [0, head], [0.02, head + 0.02], [0.05, head + 0.055], [0.06, head + 0.06], [0.06, top - 0.02], [0.045, top]]);
    for (const s of [-1, 1]) {
      const plan = s < 0 ? rectPlan(-reach, front, -pedestal + 0.02, back) : rectPlan(pedestal - 0.02, front, reach, back);
      for (const profile of [plinth, rail]) risen(b, plan, profile);
      // Half a pedestal against each jamb.
      risen(b, s < 0 ? rectPlan(-reach, front - 0.02, -reach + 0.14, back + 0.02) : rectPlan(reach - 0.14, front - 0.02, reach, back + 0.02), y([[0, foot - 0.02], [0, head + 0.01]]));
    }
    risen(b, rectPlan(-pedestal, front - 0.05, pedestal, back + 0.05), y([[0.03, -0.01], [0.03, 0.21], [0.015, 0.225], [0, 0.26], [0, head - 0.02], [0.03, head + 0.03], [0.045, head + 0.05], [0.045, top], [0.025, top + 0.025]]));
  });
  return p.build();
});

// --- The cross hall ------------------------------------------------------------------------------------------------------------------------------------------
/** Its inner faces, the head of its walls, and its ceiling over the cornice. */
const ROOM = { x: GALLERY_OUTER_X - PARTITION_T / 2, front: CROSS_HALL_FRONT_Z, back: CROSS_HALL_BACK_Z, frieze: 6.72, cornice: 7.42, ceiling: 8.15 } as const;
const DOOR = { half: GALLERY_600_DOOR_HALF_WIDTH, spring: GALLERY_600_DOOR_CROWN - GALLERY_600_DOOR_HALF_WIDTH, band: 0.45 } as const;
/** The blind arches either side of the doorway. */
const BLIND = { x: 5.55, half: 1.25, spring: 3.98, deep: 0.14 } as const;

const crossWall = lazy(() => {
  const b = new MeshBuilder();
  const deep = CROSS_HALL_BACK_Z - BACK_Z;
  // Beside the doorway the impost's lower mouldings die into the jamb, so that no more than its corona stands into the way through.
  const NARROW = 0.145;
  const piers = [[BLIND.x - BLIND.half, DOOR.half, NARROW], [BLIND.x + BLIND.half, ROOM.x, 0]] as const;
  for (const s of [-1, 1]) {
    for (const [p, q, in_] of piers) {
      const plan = (inset: number): V2[] => { const [x0, x1] = [s * p, s * (q + inset)].sort((u, v) => u - v) as [number, number]; return rectPlan(x0, -deep, x1, 0); };
      const whole = IMPOST(DOOR.spring);
      const neck = whole.findIndex(([, y]) => y > DOOR.spring - 0.73);
      risen(b, plan(0), [...whole.slice(0, neck).map(([d, y]): V2 => [d * 0.8, y]), [0, DOOR.spring]]);
      risen(b, plan(in_), whole.slice(neck));
    }
  }
  const foot = DOOR.spring - 0.012;
  const notch = (x: number, half: number, spring: number): V2[] => [[x - half, foot], ...arc(x, spring, half, half, Math.PI, 0, 24), [x + half, foot]];
  plate(b, [[-ROOM.x, foot], ...notch(-BLIND.x, BLIND.half, BLIND.spring), ...notch(0, DOOR.half, DOOR.spring), ...notch(BLIND.x, BLIND.half, BLIND.spring), [ROOM.x, foot], [ROOM.x, GALLERY_ROOF_Y - 0.4 - SECOND], [-ROOM.x, GALLERY_ROOF_Y - 0.4 - SECOND]], [], -deep, 0);
  // The blind arches' field.
  for (const x of [-BLIND.x, BLIND.x]) plate(b, [[x - BLIND.half, -0.02], [x + BLIND.half, -0.02], ...arc(x, BLIND.spring, BLIND.half, BLIND.half, 0, Math.PI, 24)], [], -deep, -BLIND.deep);
  return b.build();
});

const crossTrim = lazy(() => {
  const p = new Painted();
  const w = DOOR.band;
  const ring: readonly V2[] = [[w, -0.02], [w, 0.072], [w - 0.03, 0.072], [w - 0.11, 0.022], [0.075, 0.018], [0.055, 0.035], [0.012, 0.027], [0, 0.005], [0, -0.02]];
  p.paint(CLEAN, (b) => {
    for (const [x, half, spring] of [[-BLIND.x, BLIND.half, BLIND.spring], [0, DOOR.half, DOOR.spring], [BLIND.x, BLIND.half, BLIND.spring]] as const) {
      const mark = b.vertexCount;
      archSweep(b, { points: ring, closed: true }, { inner: [half, half], outer: [half + w, half + w] }, w, 22);
      b.transform(mark, at(x, spring, 0));
    }
  });
  return p.build();
});

/** The entablature round the cross hall and its ceiling (`stair.paint`), in the world's frame. */
const crossCeiling = lazy(() => {
  const p = new Painted();
  const { x, front, back, frieze, cornice: top, ceiling } = ROOM;
  const loop: readonly V2[] = [[x, back], [x, front], [-x, front], [-x, back]];
  const y = (h: number): number => SECOND + h;
  const section = new ProfilePen(-0.04, y(frieze)).to(0.03, y(frieze)).to(0.03, y(frieze + 0.05)).to(0.012, y(frieze + 0.065)).to(0.012, y(frieze + 0.29)).cyma(0.04, 0.05, 'reversa', 2).to(0.06, y(frieze + 0.35))
    .to(0.06, y(frieze + 0.45)).to(0.14, y(frieze + 0.46)).to(0.34, y(frieze + 0.47)).to(0.34, y(frieze + 0.55)).cyma(0.08, 0.1, 'recta', 3).to(0.42, y(top)).to(0.36, y(top)).to(0.36, y(top - 0.06)).to(-0.04, y(top - 0.06)).open().points;
  p.paint(CLEAN, (b) => { sweepInto(b, { points: section, closed: true }, loop.map(([u, z]): V3 => [u, 0, z]), { closed: true }); });
  p.paint(CLEAN, (b) => { blocks(b, loop, true, 0.26, 0.156, 0.055, 0.135, y(frieze + 0.355), y(frieze + 0.455)); });
  p.paint(CLEAN, (b) => { b.box([-x - 0.02, y(ceiling), back - 0.02], [x + 0.02, y(ceiling + 0.12), front + 0.02]); });
  return p.build();
});

/** Both ends, the bridge and the cross hall. */
export function ends(kit: Kit): void {
  const whole = at(0, 0, 0);
  kit.add(endWalls(), stair.wall, whole);
  kit.add(endTrim(), stair.carved, whole);
  // The bridge between the hall's own balcony and the shelf's back.
  box(kit, stair.wall, [-EAST_ARCH.half - 0.5, SECOND + SHELF.foot + 0.004, STAIR_EAST_Z + WALL.back - WALL.face - 0.04], [EAST_ARCH.half + 0.5, SECOND - 0.002, HALL_WEST_Z - 0.01]);
  const tall = (RAIL.head - RAIL.foot + 0.01) / BALUSTER.height;
  for (const x of BRIDGE) for (const s of [-1, 1]) kit.add(turnedBalusters(), stair.wall, scaled(s * x, SECOND + RAIL.foot - 0.005, (RAIL.back + RAIL.front) / 2, 0.9, tall, 0.9));
}
export const turnedBalusters = lazy(turnedBaluster);

export function crossHall(kit: Kit): void {
  const back = at(0, SECOND, CROSS_HALL_BACK_Z);
  kit.add(crossWall(), stair.wall, back);
  kit.add(crossTrim(), stair.carved, back);
  kit.add(crossCeiling(), stair.paint, at(0, 0, 0));
  // Over the openings into the galleries beside the stair, from their ceilings to the roof.
  for (const s of [-1, 1]) {
    const [x0, x1] = [s * (WALL.back - 0.01), s * ROOM.x].sort((p, q) => p - q) as [number, number];
    box(kit, stair.cream, [x0, SECOND + CEILING.foot - 0.05, CROSS_HALL_FRONT_Z], [x1, GALLERY_ROOF_Y - 0.38, STAIR_WEST_Z]);
  }
  box(kit, stair.cream, [-WALL.back, SECOND + TOP - 0.02, CROSS_HALL_FRONT_Z], [WALL.back, GALLERY_ROOF_Y - 0.38, STAIR_WEST_Z - 0.32]);
}
