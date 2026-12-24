/**
 * The Lehman Wing's electric light, for the light tracer (../lamps.ts): one spot for each picture, others that wash the walls where nothing hangs or stand
 * over the cases and the floor, and the lights in the lit cases. One photograph shows small round spots on the beam over the west landing and in the ring's
 * ceiling, another the pools such spots make on the velvet of gallery 956 (interior-images.md #30 and #170). By day the ring's shades lead; the rooms
 * behind it have no daylight. Lumens and beams are estimates, a pair of halogen spots to a picture in the ring. The fittings are drawn from this list, so
 * there is none without its light.
 */
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import type { Lamp } from '../lamps.js';
import { CASE_LIGHTS, CASE_WALLS } from './lehman-cases.js';
import { FACE, type Fit } from './lehman-fit.js';
import { skin } from './lehman-finish.js';
import { HUNG, WALLS, WASH, WASHES } from './lehman-hang.js';
import { COURT_X, COURT_Z, LEHMAN_ROOF_Y, MAIN_SLAB } from './lehman-plan.js';
import { CEILING_HIGH, CEILING_HIGH_Y, CEILING_Y, HEAD_Y, RING_SIDES, STAIR_BEAMS } from './lehman-ring-plan.js';
import { middleOf, ROOM_CEILING_Y, type RoomId } from './lehman-room-plan.js';
import type { Run, V3 } from './lehman-run.js';

const M = MAIN_FLOOR_Y;
/** A museum's picture light, near 3000 K; in the ring it is paler beside the day, where #30's lit wall is a pale gold. */
const WARM = '#ffe0b4';
const RING = '#ffeace';
/** Paler still: the ground floor's lights, seen from the daylit court, the cases, the corridors and the rooms with pale walls, which #170 and #171 show nearly white. */
const PALE = '#fff5e8';
const paleRoom = (wall: string): boolean => /^(?:9(?:5[0457]|60)\/|corridor)/.test(wall);
const colourIn = (wall: string): string => (paleRoom(wall) ? PALE : WARM);

/** Half the width of the cluster a room's spot stands for: the tracer's probes a hand's breadth under it must not take it for a point. */
const ROOM_RADIUS = 0.35;

export interface Spot extends Lamp {
  readonly aim: V3;
  readonly angle: number;
  /** Height of the ceiling or beam it hangs from. */
  readonly hung: number;
}

const spot = (at: V3, aim: V3, lumens: number, angle: number, hung: number, colour = WARM, radius = 0.045): Spot => ({ x: at[0], y: at[1], z: at[2], colour, lumens, radius, aim, angle, hung });

const ringDepth = RING_SIDES.southwest.locate(CEILING_HIGH[3] ?? [0, 0]).d;
/** Height of the ring's boards this far off its picture wall. */
const boardsAt = (d: number): number => CEILING_Y + ((CEILING_HIGH_Y - CEILING_Y) * d) / ringDepth;
const LINK_CEILING = LEHMAN_ROOF_Y - MAIN_SLAB - 0.05;

/** The spots that light what hangs, each square before its picture. */
const pictures: readonly { readonly wall: string; readonly spot: Spot }[] = HUNG.flatMap((h) => {
  const run = WALLS.get(h.wall);
  if (!run) return [];
  const s = run.length / 2 + h.at;
  const aim = (ds: number, y = M + h.centre): V3 => run.at(s + ds, y, 0);
  const put = (ds: number, off: number, ceiling: number, lumens: number, angle: number, colour = colourIn(h.wall)): { wall: string; spot: Spot } => ({ wall: h.wall, spot: spot(run.at(s + ds, ceiling - 0.24, off), aim(ds), lumens, angle, ceiling, colour, h.wall.startsWith('9') ? ROOM_RADIUS : undefined) });
  // In the ring the beams are broad: they run together, reach nearly to the band over the cloth and light the carpet along the wall (#30).
  if (h.wall.startsWith('ring/')) return h.id === 459117 ? [] : [put(0, 2.5, boardsAt(2.5), 4400, 0.4, RING)];
  if (h.wall.startsWith('link/')) return [put(0, 2.4, LINK_CEILING, 2800, 0.38, RING)];
  // A tapestry or a wide canvas takes two.
  const off = 1.75;
  if (h.w > 2) return [-0.27, 0.27].map((k) => put(k * h.w, 2.05, ROOM_CEILING_Y, 1800, 0.55));
  // Gold ground and white robes: the main picture of 956 takes less.
  const lumens = h.w * h.h < 0.4 ? 1000 : h.id === 458978 ? 750 : 1800;
  return [put(0, off, ROOM_CEILING_Y, lumens, h.h > 1.4 ? 0.46 : 0.4)];
});

/** #30's five spots on the beam over the west landing: they look down at the stairs and the landing. */
const beam = STAIR_BEAMS[3];
const onBeam: readonly Spot[] = beam
  ? [-0.36, -0.18, 0, 0.18, 0.36].map((k) => spot(beam.at(beam.length * (0.5 + k), HEAD_Y - 0.22, -0.3), beam.at(beam.length * (0.5 + 3.1 * k), M, -3.4), 2000, 0.42, HEAD_Y))
  : [];

/** Downlights over the floor by a wall: where along it from its middle, and how far out. */
const FLOOR: readonly (readonly [RoomId, string, number, number])[] = [
  ['951', '950', 0, 2.85],
  ['956', 'ring', -1.3, 1.9], ['956', 'ring', 1.3, 1.9], ['956', '955', -1.9, 1.7], ['956', '957', 2.2, 1.7],
  ['959', '960', -2.9, 1.9],
  ['corridor-n', 'ring', -1.7, 0.8], ['corridor-n', 'ring', 1.7, 0.8], ['corridor-s', 'ring', -2, 0.8], ['corridor-s', 'ring', 2, 0.8],
];
const along = (wall: string, at: number, off: number, y: number, out: number, lumens: number, angle: number): { readonly wall: string; readonly spot: Spot } => {
  const run = WALLS.get(wall);
  if (!run) throw new Error(`lehman-lamps.ts: no wall ${wall}`);
  const s = run.length / 2 + at;
  return { wall, spot: spot(run.at(s, ROOM_CEILING_Y - 0.24, off), run.at(s, y, out), lumens, angle, ROOM_CEILING_Y, colourIn(wall), ROOM_RADIUS) };
};
const floors = FLOOR.map(([room, wall, at, off]) => along(`${room}/${wall}`, at, off, M, off + 0.05, 1400, 0.62));

/** The spots that wash the bare walls (lehman-hang.ts). */
const washes = WASHES.map(({ wall, at, lumens }) => along(wall, at, WASH.out, M + WASH.aim, 0, lumens, WASH.angle));

/** One on each case's front and the wall over it. */
const cases: readonly { readonly wall: string; readonly spot: Spot }[] = CASE_WALLS.map(({ wall, run, s }) => ({ wall, spot: spot(run.at(s, ROOM_CEILING_Y - 0.24, 1.75), run.at(s, M + 2.1, 0.3), paleRoom(wall) ? 2200 : 1400, 0.6, ROOM_CEILING_Y, colourIn(wall), ROOM_RADIUS) }));

/**
 * The ground floor's lights, square panels in its ceiling, each standing for a track of a few: in the ring behind the court's doors, in the exhibition space
 * round it, whose galleries have no works in the records, and one toward each title wall (lehman-court.ts). From the daylit court one sees a lit gallery
 * through the doors (#30). Each has a line it lies along.
 */
interface GroundLight {
  readonly spot: Spot;
  readonly run: Run;
}
const UNDER = M - MAIN_SLAB;
const under = (run: Run, s: number, d: number, lumens: number, aim?: V3): GroundLight => {
  const [x, , z] = run.at(s, 0, d);
  return { run, spot: spot([x, UNDER - 0.03, z], aim ?? [x + 0.02, GROUND_FLOOR_Y, z], lumens, aim ? 0.62 : 0.95, UNDER, PALE) };
};
const [RING_LIGHT, OUTER_LIGHT, TITLE_LIGHT] = [12000, 14000, 22000];
export const GROUND_LIGHTS: readonly GroundLight[] = [
  ...[RING_SIDES.northwest, RING_SIDES.southwest].flatMap((run) => [0.2, 0.5, 0.8].flatMap((k) => [under(run, k * run.length, 2.8, RING_LIGHT), under(run, k * run.length, -4, OUTER_LIGHT)])),
  under(RING_SIDES.west, RING_SIDES.west.length / 2, 2.8, RING_LIGHT),
  under(RING_SIDES.west, RING_SIDES.west.length / 2, -5, OUTER_LIGHT),
  ...[RING_SIDES.north, RING_SIDES.south].flatMap((run) => {
    const way = Math.sign(run.a[0] - COURT_X);
    const place = (x: number, z: number, lumens: number, aim?: V3): GroundLight => {
      const { s, d } = run.locate([COURT_X + way * x, COURT_Z + z]);
      return under(run, s, d, lumens, aim);
    };
    return [place(15, -2.6, RING_LIGHT), place(15, 2.6, RING_LIGHT), place(12.6, 8.2, RING_LIGHT), place(24.7, 0, TITLE_LIGHT, [COURT_X + way * 27.8, GROUND_FLOOR_Y + 1.9, COURT_Z])];
  }),
];

const inRing = (wall: string): boolean => wall.startsWith('ring/') || wall.startsWith('link/');
/** Spots whose fittings hang in the ring and over the court, and those in the rooms. */
export const RING_SPOTS: readonly Spot[] = [...pictures.filter((p) => inRing(p.wall)).map((p) => p.spot), ...onBeam];
const roomLights = [...pictures.filter((p) => !inRing(p.wall)), ...cases, ...washes, ...floors];
export const ROOM_SPOTS: readonly Spot[] = roomLights.map((p) => p.spot);

export const LEHMAN_LAMPS: readonly Lamp[] = [
  ...[...RING_SPOTS, ...GROUND_LIGHTS.map((g) => g.spot), ...ROOM_SPOTS].map(({ x, y, z, colour, lumens, radius, aim, angle }) => ({ x, y, z, colour, lumens, radius, aim, angle })),
  ...CASE_LIGHTS.map(([x, y, z]) => ({ x, y, z, colour: PALE, lumens: 320, radius: 0.04 })),
];

const METAL = skin('paint', '#26241f');
const LENS = skin('glow', '#fff0d8', 2.4);

/** A spot's five corners round its beam, 48 mm off. */
const FIVE = Array.from({ length: 5 }, (_, k): readonly [number, number] => [0.048 * Math.cos((k * Math.PI * 2) / 5), 0.048 * Math.sin((k * Math.PI * 2) / 5)]);

/** A small five-sided spot on a stem, its lit face toward what it lights. */
export function drawSpot(fit: Fit, { x, y, z, aim, hung }: Spot): void {
  const [dx, dy, dz] = [aim[0] - x, aim[1] - y, aim[2] - z];
  const l = Math.hypot(dx, dy, dz);
  const f: V3 = [dx / l, dy / l, dz / l];
  // Two directions across the beam.
  const flat = Math.hypot(f[0], f[2]);
  const u: V3 = flat < 1e-3 ? [1, 0, 0] : [-f[2] / flat, 0, f[0] / flat];
  const v: V3 = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
  const ring = (along: number): V3[] => FIVE.map(([c, s]) => [x + f[0] * along + u[0] * c + v[0] * s, y + f[1] * along + u[1] * c + v[1] * s, z + f[2] * along + u[2] * c + v[2] * s]);
  const [near, far] = [ring(0.07), ring(-0.1)];
  const none: readonly [number, number] = [0, 0];
  near.forEach((p, k) => {
    const next = (k + 1) % 5;
    fit.quad(p, near[next] ?? p, far[next] ?? p, far[k] ?? p, METAL, none, none, none, none);
  });
  for (const [rim, skinOf, way] of [[near, LENS, 1], [far, METAL, -1]] as const) {
    const ids = rim.map((p) => fit.vertex(p, f[0] * way, f[1] * way, f[2] * way, skinOf, 0, 0));
    for (let k = 1; k < 4; k++) {
      const [a, b, c] = [ids[0] ?? 0, ids[k] ?? 0, ids[k + 1] ?? 0];
      if (way > 0) fit.triangle(a, c, b);
      else fit.triangle(a, b, c);
    }
  }
  fit.plate([0, 1, 2].map((k): readonly [number, number] => [x + 0.011 * Math.sin(k * 2.0944), z + 0.011 * Math.cos(k * 2.0944)]), [], y + 0.02, hung, METAL, METAL, METAL);
}

/** A light panel 0.6 m square under the ground floor's ceiling. */
export function drawPanel(fit: Fit, { run, spot: { x, z, hung } }: GroundLight): void {
  const { s, d } = run.locate([x, z]);
  fit.box(run, s - 0.3, s + 0.3, hung - 0.015, hung, d - 0.3, d + 0.3, LENS, FACE.top | FACE.bottom);
}

/** The tracks the rooms' spots hang on, one along each lit wall. */
export function drawRoomLights(fit: Fit): void {
  const byWall = new Map<string, Spot[]>();
  for (const { wall, spot: s } of roomLights) byWall.set(wall, [...(byWall.get(wall) ?? []), s]);
  for (const [wall, spots] of byWall) {
    const run = WALLS.get(wall);
    if (!run) continue;
    fit.within(middleOf(wall));
    const places = spots.map((s) => run.locate([s.x, s.z]));
    const d = Math.max(...places.map((p) => p.d));
    const [s0, s1] = [Math.min(...places.map((p) => p.s)) - 0.35, Math.max(...places.map((p) => p.s)) + 0.35];
    fit.box(run, s0, s1, ROOM_CEILING_Y - 0.035, ROOM_CEILING_Y, d - 0.018, d + 0.018, METAL, FACE.front | FACE.back | FACE.left | FACE.right | FACE.bottom | FACE.top);
    for (const s of spots) drawSpot(fit, { ...s, hung: ROOM_CEILING_Y - 0.035 });
  }
}
