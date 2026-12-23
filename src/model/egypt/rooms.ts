/**
 * The rooms of the Egyptian galleries beyond the entrance, all finished alike (docs/research/interior-images.md #135): warm buff walls to three metres, a
 * pale metal rail, a dark green wall above that keeps the eye on the works, a painted ceiling, lamps on black track, a dark stone skirting, lintels over
 * the doors and thin blinds, bright with the day, over Fifth Avenue's windows. The colours are read from that photograph and the one of gallery 104 (#140);
 * heights and lamps are estimates.
 */
import type { Kit } from '../../build/types.js';
import { ARCH_CROWN_Y, ARCH_SILL_Y, ARCH_WIDTH, LEVEL_2_FRONT, LEVEL_2_NORTH, OUTER_WALL, PARTITION, SLAB } from '../mmw/dims.js';
import { NORTH_FRONT, placedBays } from '../mmw/facade-layout.js';
import type { Seg } from '../mmw/plan-data.js';
import type { Rect } from '../mmw/wings.js';
import { chapelPassage } from './chapel-room.js';
import { FLOOR, HUNT_CEILING, ROOM, WAY } from './dims.js';
import { FABRIC, put, type Fabric } from './fabric.js';
import { PARTITIONS, WALLS } from './plan.js';
import { tracks, WALL_CASES, type WallCase, type Way } from './tracks.js';
import { FOOT, along } from './walls.js';

/** The link's rooms under its second floor, and the ceilings under the end pavilion's, which lies lower. */
const LINK = { x0: 49.4, x1: 88.6, ceiling: LEVEL_2_FRONT - SLAB - 0.05 } as const;
const PAVILION = LEVEL_2_NORTH - SLAB - 0.05;
const THIN = 0.2;
/** The rail between the two paints, which runs on over the doors as their heads; in gallery 110 it stands over the pyramid temple's name panels, which are 4.3 m high. */
const RAIL = { y: FLOOR + 3, h: 0.07, out: 0.02 } as const;
const TALL = FLOOR + 5.2;

interface Run {
  readonly way: Way;
  readonly line: number;
  readonly from: number;
  readonly to: number;
  readonly thick: number;
}

const runOf = ([x0, z0, x1, z1]: Seg, thick: number): Run => (x0 === x1 ? { way: 'z', line: x0, from: Math.min(z0, z1), to: Math.max(z0, z1), thick } : { way: 'x', line: z0, from: Math.min(x0, x1), to: Math.max(x0, x1), thick });
/** The long gallery begins under the lower ceiling of Hunt's wing. */
const ceilingAt = (x: number): number => (x < LINK.x0 ? HUNT_CEILING - 0.05 : x < LINK.x1 ? LINK.ceiling : PAVILION);
const topAt = ({ way, line, from, to }: Run): number => ceilingAt(way === 'z' ? line : (from + to) / 2);

const railAt = ({ way, line, from }: Run): number => (way === 'x' && line === -3.1 && from > 104 && from < 121 ? TALL : RAIL.y);

/** The buff wall from `foot` to its rail, the rail, and the dark wall over it. */
function raise(kit: Kit, run: Run, foot: number): void {
  const { way, line, from, to, thick } = run;
  const half = thick / 2, rail = railAt(run);
  if (rail > foot) along(kit, FABRIC.buff, way, from, to, foot, rail, line - half, line + half);
  along(kit, FABRIC.fascia, way, from, to, rail, topAt(run), line - half, line + half);
  along(kit, FABRIC.rail, way, from, to, rail - RAIL.h / 2, rail + RAIL.h / 2, line - half - RAIL.out, line + half + RAIL.out);
}

const skirting = (kit: Kit, { way, line, from, to, thick }: Run, more: number): void =>
  { along(kit, FABRIC.base, way, from - more, to + more, FLOOR, FLOOR + FOOT.h, line - thick / 2 - FOOT.out, line + thick / 2 + FOOT.out); };

/** Every wall on the map's lines, and where a wall goes on in the same line within a door's breadth, the wall over that door. */
function walls(kit: Kit): void {
  const runs = [...WALLS.map((s) => runOf(s, PARTITION)), ...PARTITIONS.map((s) => runOf(s, THIN))];
  for (const run of runs) {
    raise(kit, run, FLOOR);
    skirting(kit, run, FOOT.out);
  }
  runs.sort((a, b) => a.from - b.from);
  runs.forEach((run, i) => {
    const next = runs.slice(i + 1).find((r) => r.way === run.way && Math.abs(r.line - run.line) < 0.12 && r.to > run.to + 0.1);
    if (next === undefined) return;
    const gap = next.from - run.to;
    if (gap < 0.02 || gap > 4.7) return;
    const over: Run = { way: run.way, line: run.thick < next.thick ? run.line : next.line, from: run.to, to: next.from, thick: Math.min(run.thick, next.thick) };
    // A gap no door fits in is a joint between two of the map's lines, and is closed.
    const closed = gap < 1.3;
    raise(kit, over, closed ? FLOOR : RAIL.y);
    if (closed) skirting(kit, over, 0);
  });
}

/** Painted boards close under the floors above, and the step between the link's ceiling and the pavilion's lower floor. */
export const CEILINGS: readonly (readonly [Rect, number])[] = [
  [[LINK.x0, -38.5, 88.35, -3.2], LINK.ceiling], [[88.6, -35.75, 118, -3.2], PAVILION], [[118, -35.75, 151.93, -3.2], PAVILION], [[89.8, -3.2, 151.93, 8.65], PAVILION], [[103.2, -51.75, 114.35, -35.75], PAVILION],
];
function ceilings(kit: Kit): void {
  for (const [[x0, z0, x1, z1], y] of CEILINGS) put(kit, FABRIC.ceilingDim, x0, y, z0, x1, y + 0.05, z1);
  put(kit, FABRIC.fascia, LINK.x1 - 0.25, PAVILION, -38.5, LINK.x1, LINK.ceiling + 0.05, -3.2);
}

const SKIN = 0.03;
/** A face of another part's wall, painted like the rooms' own up to `top`, from `a` to `b` along it and from `at` out the way `out` points. */
function face(kit: Kit, way: Way, a: number, b: number, at: number, out: 1 | -1, top: number): void {
  const layer = (what: Fabric, y0: number, y1: number, c0: number, c1: number): void => {
    along(kit, what, way, a, b, y0, y1, Math.min(at + out * c0, at + out * c1), Math.max(at + out * c0, at + out * c1));
  };
  layer(FABRIC.buff, FLOOR, RAIL.y, 0, SKIN);
  layer(FABRIC.fascia, RAIL.y, top, 0, SKIN);
  layer(FABRIC.rail, RAIL.y - RAIL.h / 2, RAIL.y + RAIL.h / 2, SKIN, SKIN + RAIL.out);
  layer(FABRIC.base, FLOOR, FLOOR + FOOT.h, SKIN, SKIN + FOOT.out);
}

/** The inner face of the wall on the avenue. */
const AVENUE = -2 - OUTER_WALL;

/**
 * The long gallery begins inside the end of Hunt's wing: gallery 101's wall with the way in, the avenue's with the half of a window that wall leaves it, the
 * lower ceiling, and the step up from it at the old end wall.
 */
export function firstBay(kit: Kit): void {
  const [x0, x1, z0, z1] = [ROOM.x1 + 0.2, LINK.x0, -10.89, AVENUE];
  for (const [a, b] of [[z0, WAY.from], [WAY.to, z1]] as const) face(kit, 'z', a, b, x0, 1, HUNT_CEILING);
  put(kit, FABRIC.fascia, x0, FLOOR + WAY.head, WAY.from, x0 + SKIN, HUNT_CEILING, WAY.to);
  const pane = { to: 46.41, sill: 5.34, head: 9.18 } as const;
  face(kit, 'x', pane.to, x1, z1, -1, HUNT_CEILING);
  put(kit, FABRIC.buff, x0, FLOOR, z1 - SKIN, pane.to, pane.sill, z1);
  put(kit, FABRIC.base, x0, FLOOR, z1 - SKIN - FOOT.out, pane.to, FLOOR + FOOT.h, z1 - SKIN);
  put(kit, FABRIC.fascia, x0, pane.head, z1 - SKIN, pane.to, HUNT_CEILING, z1);
  put(kit, FABRIC.blind, x0, pane.sill, z1 - 0.018, pane.to, pane.head, z1);
  put(kit, FABRIC.rail, x0 + SKIN, pane.sill - 0.05, z1 - 0.06, pane.to + 0.03, pane.sill, z1 - SKIN);
  put(kit, FABRIC.rail, x0 + SKIN, pane.head, z1 - 0.06, pane.to + 0.03, pane.head + 0.06, z1 - SKIN);
  put(kit, FABRIC.rail, pane.to - 0.03, pane.sill, z1 - 0.06, pane.to + 0.03, pane.head, z1 - 0.018);
  put(kit, FABRIC.ceilingDim, x0, HUNT_CEILING - 0.05, z0, x1 + SKIN, HUNT_CEILING, z1);
  put(kit, FABRIC.fascia, x1, HUNT_CEILING, z0, x1 + SKIN, LINK.ceiling, z1);
  tracks(kit, ceilingAt, true);
}

/** Two faces of the building's old walls in the link's rooms: a pier's breadth of the avenue's at its far end, and Hunt's end wall at the side of gallery 137. */
function ends(kit: Kit): void {
  face(kit, 'x', LINK.x1, 89.67, AVENUE, -1, PAVILION);
  face(kit, 'z', -32.05, -24.4, LINK.x0, 1, LINK.ceiling);
}

/**
 * The avenue's side of the link: the front's stone painted like the other walls, and a scrim of thin cloth in a plain frame before each arched window.
 */
function avenueSide(kit: Kit): void {
  const z1 = AVENUE;
  const z = z1 - 0.03;
  const windows = placedBays(NORTH_FRONT).filter(({ run, bay }) => run === NORTH_FRONT.runs[0] && bay.kind !== 'pier').map(({ centre }) => LINK.x0 + centre);
  const half = ARCH_WIDTH / 2 + 0.12;
  const [sill, head] = [ARCH_SILL_Y - 0.15, ARCH_CROWN_Y + 0.12];
  put(kit, FABRIC.buff, LINK.x0, FLOOR, z, LINK.x1, sill, z1);
  put(kit, FABRIC.base, LINK.x0, FLOOR, z - FOOT.out, LINK.x1, FLOOR + FOOT.h, z);
  put(kit, FABRIC.fascia, LINK.x0, head, z, LINK.x1, LINK.ceiling, z1);
  let from = LINK.x0;
  for (const x of [...windows, LINK.x1 + half]) {
    const to = x - half;
    put(kit, FABRIC.buff, from, sill, z, to, RAIL.y, z1);
    put(kit, FABRIC.fascia, from, RAIL.y, z, to, head, z1);
    put(kit, FABRIC.rail, from, RAIL.y - RAIL.h / 2, z - RAIL.out, to, RAIL.y + RAIL.h / 2, z);
    from = x + half;
    if (from > LINK.x1) break;
    put(kit, FABRIC.blind, x - half, sill, z + 0.01, from, head, z1);
    for (const side of [x - half, from]) put(kit, FABRIC.rail, side - 0.03, sill, z - 0.03, side + 0.03, head, z);
    put(kit, FABRIC.rail, x - half - 0.03, sill - 0.05, z - 0.06, from + 0.03, sill, z);
    put(kit, FABRIC.rail, x - half - 0.03, head, z - 0.03, from + 0.03, head + 0.06, z);
  }
}

/**
 * A wall case, its reliefs hung on the wall itself: a low kerb, a deep pale fascia with a strip of lamps behind it, and between them sheets of glass from
 * end to end, of which one sees the green edges where they meet.
 */
function wallCase(kit: Kit, { joints, wall, out, deep }: WallCase): void {
  const x0 = joints[0] ?? 0, x1 = joints.at(-1) ?? 0;
  const box = (what: (typeof FABRIC)[keyof typeof FABRIC], a: number, b: number, y0: number, y1: number, c0: number, c1: number): void => {
    put(kit, what, a, FLOOR + y0, Math.min(wall + out * c0, wall + out * c1), b, FLOOR + y1, Math.max(wall + out * c0, wall + out * c1));
  };
  box(FABRIC.kerb, x0, x1, 0, 0.16, 0, deep);
  box(FABRIC.metal, x0 - 0.02, x1 + 0.02, 2.86, 3.22, deep - 0.02, deep + 0.03);
  box(FABRIC.metal, x0 - 0.02, x1 + 0.02, 3.18, 3.22, 0, deep - 0.02);
  for (const x of [x0 - 0.02, x1 - 0.02]) box(FABRIC.metal, x, x + 0.04, 2.86, 3.18, 0, deep - 0.02);
  box(FABRIC.strip, x0 + 0.1, x1 - 0.1, 3.12, 3.16, deep - 0.18, deep - 0.08);
  for (const x of joints) box(FABRIC.glassEdge, x - 0.006, x + 0.006, 0.16, 2.86, deep - 0.012, deep);
}

/**
 * The end pavilion's outer walls, stone inside as well as out: the rooms' two paints round the arched windows, which stay open to the avenue and the park.
 * The ceiling runs across them where their arches spring.
 */
function pavilionSides(kit: Kit): void {
  const { runs } = NORTH_FRONT;
  const sides = [[runs[1], 'z', 89.8, 1, -2.9, 8.65], [runs[2], 'x', 8.65, -1, 89.8, 151.93], [runs[3], 'z', 151.93, -1, -35.5, 8.65]] as const;
  for (const [run, way, at, out, from, to] of sides) {
    if (run === undefined) continue;
    const { line } = run;
    const layer = (what: Fabric, a: number, b: number, y0: number, y1: number, c0: number, c1: number): void => {
      along(kit, what, way, a, b, y0, y1, Math.min(at + out * c0, at + out * c1), Math.max(at + out * c0, at + out * c1));
    };
    layer(FABRIC.buff, from, to, FLOOR, ARCH_SILL_Y, 0, SKIN);
    layer(FABRIC.base, from, to, FLOOR, FLOOR + FOOT.h, SKIN, SKIN + FOOT.out);
    const middles = placedBays(NORTH_FRONT).filter((b) => b.run === run && (b.bay.kind === 'arch' || b.bay.kind === 'giant'))
      .map(({ centre }) => (way === 'x' ? line.x + line.dir[0] * centre : line.z + line.dir[1] * centre)).sort((p, q) => p - q);
    let a = from;
    for (const middle of [...middles, to + ARCH_WIDTH / 2]) {
      const b = Math.min(to, middle - ARCH_WIDTH / 2);
      if (b > a) {
        layer(FABRIC.buff, a, b, ARCH_SILL_Y, RAIL.y, 0, SKIN);
        layer(FABRIC.fascia, a, b, RAIL.y, PAVILION, 0, SKIN);
        layer(FABRIC.rail, a, b, RAIL.y - RAIL.h / 2, RAIL.y + RAIL.h / 2, SKIN, SKIN + RAIL.out);
      }
      a = middle + ARCH_WIDTH / 2;
    }
  }
}

export function rooms(kit: Kit): void {
  walls(kit);
  ceilings(kit);
  avenueSide(kit);
  ends(kit);
  pavilionSides(kit);
  chapelPassage(kit);
  tracks(kit, ceilingAt, false);
  for (const each of WALL_CASES) wallCase(kit, each);
}
