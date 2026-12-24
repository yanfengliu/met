/**
 * The rooms round the Lehman ring (lehman-room-plan.ts): floors, walls, skirtings, cornices, ceilings and doors, each room in its own cloth and wood.
 * interior-images.md #170 shows gallery 956 hung with crimson velvet over a dark skirting and an oak floor, and 957 beyond it pale blue-grey over dark
 * panelling; #171 shows cream walls and golden oak in 954. The other rooms' colours are choices: crimson for the Italian and Northern pictures (952, 953 a
 * darker claret, 959 a browner red behind the tapestries), olive for the seventeenth century (958), a green cabinet (951), ivory, pale grey and sage elsewhere.
 */
import type { BufferGeometry } from 'three';

import { MAIN_FLOOR_Y } from '../frame.js';
import { drawCases } from './lehman-cases.js';
import { doorCase, richDoorCase, RICH_WIDTH } from './lehman-doors.js';
import { SKIN, skin, standing } from './lehman-finish.js';
import { Fit, FACE } from './lehman-fit.js';
import { drawFrames } from './lehman-frames.js';
import { furnishings } from './lehman-furnish.js';
import { poolsOn } from './lehman-hang.js';
import { drawRoomLights } from './lehman-lamps.js';
import { panel } from './lehman-joinery.js';
import { doorsIn, middleOf, ROOM_CEILING_Y, ROOM_FLOOR_Y, ROOMS, type Room, type RoomId, type Side } from './lehman-room-plan.js';
import type { Band, Skin } from './lehman-run.js';
import type { P2 } from './poly.js';

const M = MAIN_FLOOR_Y;

export interface Look {
  readonly wall: Skin;
  readonly floor: Skin;
  readonly skirting: Skin;
  /** Doors, jambs and any panelling. */
  readonly wood: Skin;
  readonly cornice: Skin;
  /** Height of the panelling round the room, where it has one. */
  readonly dado?: number;
}

const oak = skin('planks', '#b07f48');
const goldenOak = skin('planks', '#bd8540', 2);
const darkOak = skin('planks', '#8f6438', 4);
const plaster = skin('paint', '#ebe4d4');
const walnut = skin('wood', '#5b3a26', 1);
const mahogany = skin('wood', '#512a1b', 2);
const ebony = skin('wood', '#33271f', 3);
const paleWood = skin('wood', '#a57a4c', 4);
const painted = skin('paint', '#ded8c9');
const dark = skin('wood', '#463a30', 5);
/** Paler than the ring's cream: in so narrow a passage the light goes from wall to wall and takes on their colour. */
const corridorCloth = skin('cloth', '#e8dfcc');

export const LOOKS: Readonly<Record<RoomId, Look>> = {
  '950': { wall: skin('cloth', '#ede7d9'), floor: oak, skirting: dark, wood: walnut, cornice: plaster },
  '951': { wall: skin('velvet', '#3d5a49', 6), floor: darkOak, skirting: walnut, wood: walnut, cornice: plaster, dado: 0.86 },
  '952': { wall: skin('velvet', '#920a2b', 1), floor: oak, skirting: dark, wood: walnut, cornice: plaster },
  '953': { wall: skin('velvet', '#6f0d25', 2), floor: darkOak, skirting: ebony, wood: ebony, cornice: plaster },
  '954': { wall: skin('cloth', '#f1ece2'), floor: goldenOak, skirting: paleWood, wood: paleWood, cornice: plaster },
  '955': { wall: skin('cloth', '#dedacf'), floor: oak, skirting: painted, wood: painted, cornice: plaster },
  '956': { wall: skin('velvet', '#94092b', 3), floor: oak, skirting: dark, wood: walnut, cornice: plaster },
  '957': { wall: skin('cloth', '#d6dee0'), floor: oak, skirting: mahogany, wood: mahogany, cornice: plaster, dado: 0.76 },
  '958': { wall: skin('velvet', '#5c6043', 4), floor: darkOak, skirting: ebony, wood: ebony, cornice: plaster },
  '959': { wall: skin('velvet', '#7a2a28', 5), floor: oak, skirting: dark, wood: walnut, cornice: plaster },
  '960': { wall: skin('cloth', '#b4bfa6'), floor: oak, skirting: dark, wood: painted, cornice: plaster },
  'corridor-n': { wall: corridorCloth, floor: SKIN.carpet, skirting: SKIN.band, wood: SKIN.band, cornice: plaster },
  'corridor-s': { wall: corridorCloth, floor: SKIN.carpet, skirting: SKIN.band, wood: SKIN.band, cornice: plaster },
};

/** Doors framed as #170 shows the one from 956 to 957, between half columns on tall pedestals: and in 952 (a choice). */
const RICH: ReadonlySet<string> = new Set(['956/957', '952/953']);
const CASE_WIDTH = 0.145;

/** A plaster cornice: a fillet, a cove and a corona under the ceiling. Its last face lies against the ceiling and closes it. */
const C = ROOM_CEILING_Y;
const CORNICE: readonly P2[] = [[0, C - 0.27], [0.022, C - 0.27], [0.022, C - 0.245], [0.035, C - 0.235], [0.06, C - 0.17], [0.115, C - 0.1], [0.165, C - 0.07], [0.165, C - 0.045], [0.19, C - 0.035], [0.19, C], [0, C]];
const F = ROOM_FLOOR_Y;
const SKIRTING: readonly P2[] = [[0, F], [0.028, F], [0.028, F + 0.15], [0.012, F + 0.172], [0, F + 0.178]];

/** The stretches of a wall clear of its doors and of what frames them, `margin` wide on each side. */
function clearOf(length: number, doors: ReturnType<typeof doorsIn>, margin: number): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  for (const d of [...doors].sort((p, q) => p.s0 - q.s0)) {
    if (d.s0 - margin > from + 0.01) out.push([from, d.s0 - margin]);
    from = d.s1 + margin;
  }
  if (from < length - 0.01) out.push([from, length]);
  return out;
}

/** Panelling: a plinth, panels between stiles, and a moulded rail on top. The panels are drawn (lehman-surface.ts). */
function dado(fit: Fit, side: Side, from: number, to: number, look: Look, height: number): void {
  const { run } = side;
  const panels = Math.max(1, Math.round((to - from) / 0.95));
  const wide = (to - from) / panels;
  const [lo, hi] = [F + 0.178, F + height - 0.07];
  const drawn: Skin = { ...skin('panel', '#000000'), rgb: look.wood.rgb };
  for (let i = 0; i < panels; i++) {
    const s = from + wide * i;
    panel(fit, run, [s, s + wide, lo, hi], 0.012, { s: s + wide / 2, y: (lo + hi) / 2, w: wide - 0.17, h: hi - lo - 0.13 }, drawn);
  }
  fit.box(run, from, to, lo, hi, 0, 0.012, look.wood, FACE.top | FACE.bottom);
  const cut: [number, number] = [from < 0.01 ? side.cut[0] : 0, to > run.length - 0.01 ? side.cut[1] : 0];
  fit.moulding(run, from, to, [[0, hi], [0.03, hi], [0.036, hi + 0.03], [0.052, hi + 0.045], [0.052, hi + 0.062], [0.02, hi + 0.07], [0, hi + 0.07]], look.wood, cut);
}

function shell(fit: Fit, room: Room): void {
  fit.within(middleOf(`${room.id}/`));
  const look = LOOKS[room.id];
  const outer = room.sides.find((s) => s.key === 'outer') ?? room.sides[0];
  const dir: P2 = outer ? [outer.run.ux, outer.run.uz] : [1, 0];
  fit.plate(room.outline, [], M, ROOM_FLOOR_Y, look.floor, look.floor, null, dir);
  fit.plate(room.outline, [], ROOM_CEILING_Y, ROOM_CEILING_Y + 0.05, SKIN.ceiling, SKIN.ceiling, null);
  const bands: Band[] = [{ to: 100, skin: look.wall }];
  for (const side of room.sides) {
    const { run, depth, cut } = side;
    const wall = `${room.id}/${side.key}`;
    const holes = doorsIn(side);
    // Each wall runs 2 mm on behind the next, so no light shows between their edges.
    fit.wall({ run, s0: -0.002, s1: run.length + 0.002, y0: M, y1: ROOM_CEILING_Y, depth, front: bands, holes, reveal: look.wood, jamb: standing(look.wood), pools: poolsOn(wall), ends: [null, null] });
    fit.moulding(run, 0, run.length, CORNICE, look.cornice, cut);
    const rich = RICH.has(wall);
    for (const [from, to] of clearOf(run.length, holes, rich ? RICH_WIDTH : CASE_WIDTH)) {
      const ends: [number, number] = [from < 0.01 ? cut[0] : 0, to > run.length - 0.01 ? cut[1] : 0];
      fit.moulding(run, from, to, SKIRTING, look.skirting, ends);
      if (look.dado) dado(fit, side, from, to, look, look.dado);
    }
    for (const d of holes) {
      fit.box(run, d.s0, d.s1, M, ROOM_FLOOR_Y, -depth, 0, look.wood, FACE.top | FACE.bottom);
      if (rich) richDoorCase(fit, run, d.s0, d.s1, d.y1);
      else doorCase(fit, run, d.s0, d.s1, d.y1, look.wood);
    }
  }
}

/** Every room's shell in one geometry. */
export function roomsFitOut(): BufferGeometry {
  const fit = new Fit(36_000);
  for (const room of ROOMS) shell(fit, room);
  drawRoomLights(fit);
  drawFrames(fit, (wall) => !wall.startsWith('ring/') && !wall.startsWith('link/'));
  furnishings(fit);
  drawCases(fit);
  return fit.build();
}
