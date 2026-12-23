/**
 * The maps of the soft shade in the European Paintings galleries (gallery-shade.ts), from where the frames hang and what stands on the floors. The page's helpers
 * can make them while the model is built (src/model/prepared.ts), so they are numbers in and bytes out, and nothing here imports three.js.
 */
import { archOver } from '../collection/canvas-shapes.js';
import type { Side } from './gallery-plan.js';

/** A hung work: the wall it hangs on, its two edges along it, and its frame's foot over the floor. */
export interface HungCaster {
  readonly side: Side;
  readonly face: number;
  readonly from: number;
  readonly to: number;
  readonly foot: number;
  /** The work, where its foot is an arch that rises over that (../collection/canvas-shapes.ts). */
  readonly arched?: number;
}
/** Something on the floor, as a box turned about its middle: solid from the floor up (`rise` 0), or a board that high over it on slight legs. */
export interface StandingCaster {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly half: readonly [number, number];
  readonly rise: number;
  readonly top: number;
}
export interface Casters {
  readonly hung: readonly HungCaster[];
  readonly standing: readonly StandingCaster[];
}

/** The plan the maps cover, from its low corner, and their steps, metres: along the walls and over the floors. */
export const PLAN = { x: -50, z: -138, width: 100, depth: 72 } as const;
export const STEP = 0.05;
const CELL = 0.1;
/** The feet's heights are stored as shares of this. */
export const RISE = 5.1;
/** A wire: how far it hangs in from its frame's edge (#142: 0.07 to 0.15 m), but no more than this share of the frame's width; its width (E); its steel's albedo (E). */
export const WIRE = { in: 0.12, share: 0.2, width: 0.003, colour: 0.2 } as const;
/** A frame wider than this hangs by cables: in #42 two dark lines run up from the Triumph's frame, together as dark as black ones a centimetre wide. */
export const CABLE = { over: 3, width: 0.01, colour: 0.02 } as const;

const LENGTH = PLAN.width / STEP;
const [COLUMNS, ROWS] = [Math.round(PLAN.width / CELL), Math.round(PLAN.depth / CELL)];
const ORDER: readonly Side[] = ['south', 'north', 'west', 'east'];

export interface ShadeMap {
  readonly texels: Uint8Array;
  readonly width: number;
  readonly height: number;
}
export interface ShadeMaps {
  /** The share of the light from overhead that reaches the floor, a byte a cell. */
  readonly ground: ShadeMap;
  /** For each step across the plan and each way a wall can face, the row of `feet` that tells of the wall there, or 0 for none. */
  readonly rows: ShadeMap;
  /** Along each wall, four bytes a step: a frame's foot over the floor and how much of the step it covers, for the lower picture and the one over it. */
  readonly feet: ShadeMap;
  /** Two bytes a step: where in it a wire hangs, as a share of 255, 0 for none; and whether the picture there is a wide one, on cables and in a deep frame. */
  readonly wires: ShadeMap;
}

/** The maps in the bytes that `shadeMaps` gives, one after another. */
export function mapsIn(all: Uint8Array): ShadeMaps {
  const [ground, rows] = [COLUMNS * ROWS, LENGTH * ORDER.length];
  const walls = (all.length - ground - rows) / (6 * LENGTH);
  const feet = ground + rows;
  return {
    ground: { texels: all.subarray(0, ground), width: COLUMNS, height: ROWS },
    rows: { texels: all.subarray(ground, feet), width: LENGTH, height: ORDER.length },
    feet: { texels: all.subarray(feet, feet + 4 * LENGTH * walls), width: LENGTH, height: walls },
    wires: { texels: all.subarray(feet + 4 * LENGTH * walls), width: LENGTH, height: walls },
  };
}

export function shadeMaps({ hung, standing }: Casters): Uint8Array {
  const walls = new Map<string, HungCaster[]>();
  for (const work of hung) {
    const key = `${work.side}:${work.face.toFixed(2)}`;
    const found = walls.get(key);
    if (found === undefined) walls.set(key, [work]);
    else found.push(work);
  }
  const all = new Uint8Array(COLUMNS * ROWS + LENGTH * ORDER.length + 6 * LENGTH * (walls.size + 1));
  const maps = mapsIn(all);
  shadeFloor(maps.ground.texels, standing);
  shadeWalls(maps, [...walls.values()]);
  return all;
}

function shadeWalls({ rows, feet: { texels: feet }, wires: { texels: wires } }: ShadeMaps, walls: readonly (readonly HungCaster[])[]): void {
  walls.forEach((works, k) => {
    const row = k + 1;
    const [first] = works;
    if (first === undefined) return;
    const at = first.face - (first.side === 'south' || first.side === 'north' ? PLAN.x : PLAN.z);
    // Both cells beside the face, so that no rounding of the wall's place misses it.
    for (const d of [-0.012, 0.012]) rows.texels[ORDER.indexOf(first.side) * LENGTH + Math.floor((at + d) / STEP)] = row;
    // The lower pictures first: one over another takes the second place.
    for (const { side, from, to, foot, arched } of [...works].sort((a, b) => a.foot - b.foot)) {
      const origin = side === 'west' || side === 'east' ? PLAN.x : PLAN.z;
      const [a, b] = [(from - origin) / STEP, (to - origin) / STEP];
      const under = (feet[(row * LENGTH + Math.floor((a + b) / 2)) * 4 + 1] ?? 0) === 0 ? 0 : 2;
      const inside = Math.min(WIRE.in, WIRE.share * (to - from)) / STEP;
      for (const wire of [a + inside, b - inside]) wires[(row * LENGTH + Math.floor(wire)) * 2] = Math.max(1, Math.round(255 * (wire - Math.floor(wire))));
      for (let i = Math.floor(a) - 2; i <= Math.ceil(b) + 1; i += 1) {
        if (to - from > CABLE.over) wires[(row * LENGTH + i) * 2 + 1] = 255;
        const cell = (row * LENGTH + i) * 4 + under;
        const covers = Math.max(0, Math.min(b, i + 1) - Math.max(a, i));
        // Past its ends the foot's height goes on, so that what is drawn between two steps keeps it.
        if (covers > 0 || (feet[cell + 1] ?? 0) === 0) {
          const over = arched === undefined ? 0 : archOver(arched, (i + 0.5 - (a + b) / 2) * STEP);
          feet[cell] = Math.round((255 * (foot + over)) / RISE);
        }
        if (covers > 0) feet[cell + 1] = Math.round(255 * covers);
      }
    }
  });
}

/** The laylights reach this far down from overhead, as the sine of the angle off the vertical: past it a caster hides walls, not light. */
const WIDE = 0.8;
const reach = (t: number): number => Math.max(-WIDE, Math.min(WIDE, t / Math.sqrt(1 + t * t)));
/** The share of the light across one axis that a board from −half to half, `up` over the floor, hides from a point `p` along it. */
const band = (p: number, half: number, up: number): number => Math.max(0, reach((half - p) / up) + reach((half + p) / up)) / (2 * WIDE);

/** How much of the light over a floor point, `u` and `v` from its middle along its two sides, a caster hides. */
function hides({ half, rise, top }: StandingCaster, u: number, v: number): number {
  const [a, b] = half;
  if (rise > 0) return band(u, a, rise) * band(v, b, rise);
  const du = Math.max(0, Math.abs(u) - a);
  const dv = Math.max(0, Math.abs(v) - b);
  const off = Math.sqrt(du * du + dv * dv);
  if (off === 0) return 0.5;
  // Past the reach of the light that its top could hide, before the longer reckoning.
  const left = WIDE - reach(off / top);
  if (left <= 0) return 0;
  const share = (dv * dv) / (off * off);
  return (left / (2 * WIDE)) * (share * band(u, a, dv + 0.15) + (1 - share) * band(v, b, du + 0.15));
}

function shadeFloor(light: Uint8Array, standing: readonly StandingCaster[]): void {
  light.fill(255);
  for (const it of standing) {
    const [c, s] = [Math.cos(it.turn), Math.sin(it.turn)];
    const far = Math.hypot(...it.half) + 1.4 * Math.max(it.rise, it.top);
    const cell = (at: number, origin: number, count: number): number => Math.max(0, Math.min(count, Math.round((at - origin) / CELL)));
    const [i0, i1] = [cell(it.x - far, PLAN.x, COLUMNS), cell(it.x + far, PLAN.x, COLUMNS)];
    const [j0, j1] = [cell(it.z - far, PLAN.z, ROWS), cell(it.z + far, PLAN.z, ROWS)];
    for (let j = j0; j < j1; j += 1) {
      const dz = PLAN.z + (j + 0.5) * CELL - it.z;
      for (let i = i0; i < i1; i += 1) {
        const dx = PLAN.x + (i + 0.5) * CELL - it.x;
        // Walls and floor send back a little light under everything.
        const left = 1 - 0.8 * hides(it, dx * c - dz * s, dx * s + dz * c);
        light[j * COLUMNS + i] = Math.round((light[j * COLUMNS + i] ?? 255) * left);
      }
    }
  }
}
