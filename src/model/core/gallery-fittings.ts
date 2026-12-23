/**
 * What stands and hangs in the European Paintings galleries beside the pictures: oak benches in the larger rooms, as in gallery 632 and through the door of
 * 616 (interior-images.md #142 and #143); in gallery 600 the two pedestals and their busts before the Triumph of Marius, and the glass doors behind it
 * (interior-images.md #42); and the passages' light panels.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { InstanceColour, Kit } from '../../build/types.js';
import { carvingGeometry, sculptureMaterial } from '../collection/sculpture/far.js';
import { vec } from '../lib/builder.js';
import { MeshBuilder, type V2 } from '../lib/index.js';
import { L2 } from './constants.js';
import { GALLERY_BUSTS } from './gallery-busts.js';
import { DOOR_FACES, PAINTING_ROOMS, SIDES, floorOf, laylightOf, openingsIn, roomNumbered, roomsOf, type GalleryRoom } from './gallery-plan.js';
import { paintOf } from './gallery-walls.js';
import { core, glassBoth } from './materials.js';
import { UNIT_BOX, boxMatrix, memo, placed } from './shapes.js';
import { UNIT_PANE, paneMatrix } from './skylights.js';

/** The bench of #142, sized by the two people on it: 2.3 m long and 0.48 m deep, on two scrolled boards 0.45 m in from its ends. */
export const BENCH = { length: 2.3, depth: 0.48, height: 0.455, seat: 0.05, leg: 0.085, inset: 0.45 } as const;
/** How far a bench stands from any doorway, and the narrowest room that has one. */
const BENCH_CLEAR = 1.9;
const BENCH_ROOM = 5.8;

export interface Bench {
  readonly room: number;
  readonly x: number;
  readonly z: number;
  /** It lies along X; otherwise along Z. */
  readonly alongX: boolean;
}

/** The benches: one in the middle of each larger room along its length, two end to end in a long one, moved along it clear of the doorways. */
export const BENCHES: readonly Bench[] = PAINTING_ROOMS.flatMap((room): Bench[] => {
  if (laylightOf(room) === null || room.number === 600) return [];
  const [x0, z0, x1, z1] = floorOf(room);
  const alongX = x1 - x0 >= z1 - z0;
  const [long, short] = alongX ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  if (short < BENCH_ROOM || long < 6.5) return [];
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const at = (t: number): Bench => ({ room: room.number, x: alongX ? cx + t : cx, z: alongX ? cz : cz + t, alongX });
  const free = (bench: Bench): boolean => clearOfDoors(room, bench);
  const pairs = long > 13 ? [[-1.9, 1.9], [-2.6, 2.6], [-3.4, 3.4]] : [];
  for (const pair of pairs) if (pair.map(at).every(free)) return pair.map(at);
  for (const t of [0, 0.7, -0.7, 1.4, -1.4]) if (free(at(t))) return [at(t)];
  return [];
});

function clearOfDoors(room: GalleryRoom, { x, z, alongX }: Bench): boolean {
  const [hx, hz] = alongX ? [BENCH.length / 2, BENCH.depth / 2] : [BENCH.depth / 2, BENCH.length / 2];
  const gap = (a: number, b: number, lo: number, hi: number): number => Math.max(0, lo - b, a - hi);
  return SIDES.every((side) =>
    openingsIn(room, side).every(({ from, to }) => {
      const { face } = room.sides[side];
      const wall = side === 'west' || side === 'east';
      const dx = wall ? gap(x - hx, x + hx, from, to) : Math.max(0, Math.abs(x - face) - hx);
      const dz = wall ? Math.max(0, Math.abs(z - face) - hz) : gap(z - hz, z + hz, from, to);
      return Math.hypot(dx, dz) >= BENCH_CLEAR;
    }),
  );
}

/** A bench's leg in the unit box: a board across the bench, its thickness along x, its two edges in a scroll, wide under the seat and at the foot. */
const benchLeg = (): BufferGeometry =>
  memo('gallery-bench:leg', () => {
    // Half its width from the floor up, as shares of the seat's depth (#142, read against the seat).
    const edge: readonly V2[] = [[0.37, 0], [0.37, 0.09], [0.31, 0.16], [0.26, 0.28], [0.25, 0.42], [0.285, 0.56], [0.35, 0.68], [0.42, 0.79], [0.45, 0.9], [0.45, 1]];
    const ring: V2[] = [...edge, ...[...edge].reverse().map(([z, y]): V2 => [-z, y])];
    const b = new MeshBuilder();
    // Seen from +x, z runs to the left.
    b.planar(ring.map(([z, y]): V2 => [-z, y]), [], vec(0.5, 0, 0), vec(0, 0, -1), vec(0, 1, 0));
    b.planar(ring, [], vec(-0.5, 0, 0), vec(0, 0, 1), vec(0, 1, 0));
    ring.forEach(([z0, y0], k) => {
      const [z1, y1] = ring[(k + 1) % ring.length] ?? [0, 0];
      b.polygon([vec(0.5, y0, z0), vec(-0.5, y0, z0), vec(-0.5, y1, z1), vec(0.5, y1, z1)].reverse());
    });
    return b.build();
  });

function benches(kit: Kit): void {
  const { length, depth, height, seat, leg, inset } = BENCH;
  for (const { x, z, alongX } of BENCHES) {
    const box = (hl: number, hd: number, y0: number, y1: number): void => {
      const [hx, hz] = alongX ? [hl, hd] : [hd, hl];
      kit.add(UNIT_BOX, core.galleryOak, boxMatrix(x - hx, L2 + y0, z - hz, x + hx, L2 + y1, z + hz));
    };
    // The seat's plank with its moulded edge in two steps.
    box(length / 2, depth / 2, height - seat * 0.6, height);
    box(length / 2 - 0.018, depth / 2 - 0.018, height - seat, height - seat * 0.6);
    for (const s of [-1, 1]) {
      const along = s * (length / 2 - inset);
      kit.add(benchLeg(), core.galleryOak, placed(alongX ? x + along : x, L2, alongX ? z : z + along, alongX ? 0 : Math.PI / 2, [leg, height - seat, depth]));
    }
  }
}

/** The pedestals of #42, sized where their fronts meet the floor, the camera taken 13.35 m from the wall and 1.45 m up: 0.65 m square and 1.11 m high. */
const PEDESTAL = { side: 0.65, height: 1.11 } as const;
const PEDESTAL_PAINT = '#5a5c5f';
/** Where the two stand, their middles, to each side of route R5: the woman's 0.7 m farther out from the wall than the man's (#42). */
export const PEDESTALS = ([[-0.85, 4.72], [0.86, 4.02]] as const).map(([x, out]) => ({ x, z: floorOf(roomNumbered(600))[1] + out, side: PEDESTAL.side, height: PEDESTAL.height }));

/** The sloped plate for a label on a pedestal's front (#42): its width, its length down the slope, its thickness, how far its top is under the pedestal's, its lean. */
export const HOLDER = { width: 0.28, long: 0.132, thick: 0.012, under: 0.1, lean: 0.62 } as const;
/** Where its lower edge's middle stands, so that its top rests against the pedestal. */
export const holderAt = ({ x, z, side, height }: (typeof PEDESTALS)[number]): Matrix4 => {
  const { long, under, lean } = HOLDER;
  return new Matrix4().makeRotationX(-lean).setPosition(x, L2 + height - under - long * Math.cos(lean), z + side / 2 + long * Math.sin(lean) - 0.003);
};

/** Gallery 600's two pedestals, each with a holder for its label, and the busts. */
function busts(kit: Kit): void {
  const [paint, plate] = [paintOf(PEDESTAL_PAINT), paintOf('#6f6e6c')];
  for (const [k, pedestal] of PEDESTALS.entries()) {
    const { x, z, side, height } = pedestal;
    kit.add(UNIT_BOX, core.galleryWall, boxMatrix(x - side / 2, L2, z - side / 2, x + side / 2, L2 + height, z + side / 2), paint);
    kit.add(UNIT_BOX, core.galleryTrim, holderAt(pedestal).scale(new Vector3(HOLDER.width, HOLDER.long, HOLDER.thick)), plate);
    const bust = GALLERY_BUSTS[k];
    const geometry = bust && carvingGeometry(bust);
    if (bust === undefined || geometry === undefined) throw new Error('A pedestal of gallery 600 has no bust.');
    const { off, size, turn } = bust;
    const at = new Matrix4().makeRotationY(turn).setPosition(x, L2 + height, z);
    kit.add(geometry, sculptureMaterial, at.multiply(new Matrix4().makeTranslation(off[0], 0, off[1])).scale(new Vector3(size.w, size.h, size.d)));
  }
}

/** How far a passage's light panel stays in from its walls, the width of its rim, and how far that hangs under the ceiling. */
const LIGHT_PANEL = { in: 0.12, rim: 0.05, deep: 0.05 } as const;
/** The passages beside galleries 600 and 619 have no laylight: a glowing panel nearly as large as each flat ceiling lights them, and no smaller one makes them as light as the rooms (a choice: no photograph found shows one). */
function passageLights(kit: Kit): void {
  const white = paintOf('#e9e7e1');
  for (const room of PAINTING_ROOMS) {
    if (typeof room.ceiling !== 'number') continue;
    const [x0, z0, x1, z1] = floorOf(room);
    const [a0, b0, a1, b1] = [x0 + LIGHT_PANEL.in, z0 + LIGHT_PANEL.in, x1 - LIGHT_PANEL.in, z1 - LIGHT_PANEL.in];
    const { rim, deep } = LIGHT_PANEL;
    const top = L2 + room.ceiling;
    const strip = (p0: number, q0: number, p1: number, q1: number): void => {
      kit.add(UNIT_BOX, core.galleryTrim, boxMatrix(p0, top - deep, q0, p1, top, q1), white);
    };
    strip(a0 - rim, b0 - rim, a1 + rim, b0);
    strip(a0 - rim, b1, a1 + rim, b1 + rim);
    strip(a0 - rim, b0, a0, b1);
    strip(a1, b0, a1 + rim, b1);
    kit.add(UNIT_PANE, core.laylight, paneMatrix(new Vector3((a0 + a1) / 2, top - deep * 0.6, (b0 + b1) / 2), new Vector3(a1 - a0, 0, 0), new Vector3(0, 0, b0 - b1)));
  }
}

/**
 * The glass doors from gallery 600 to 601 (#42, read against the casing's 3.2 m): two leaves in dark stiles with a steel kick plate and push bar, under a steel
 * bar with a fixed pane over it. They hang at 601's side of the wall and stand open into that room (a choice: the photograph has them shut).
 */
const GLASS_DOOR = { head: 2.65, bar: 0.075, stile: 0.055, thick: 0.045, rail: 0.07, kick: 0.25, push: 1.08 } as const;
function glassDoors(kit: Kit): void {
  const [dark, steel] = [paintOf('#2b2d30'), paintOf('#a4a7a9')];
  const box = (paint: InstanceColour, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void => {
    kit.add(UNIT_BOX, core.galleryTrim, boxMatrix(x0, L2 + y0, z0, x1, L2 + y1, z1), paint);
  };
  const { head, bar, stile, thick, rail, kick, push } = GLASS_DOOR;
  for (const [door, [low]] of DOOR_FACES) {
    const numbers = roomsOf(door).map((room) => room.number);
    if (!numbers.includes(600) || !numbers.includes(601)) continue;
    const [middle, half] = [(door.from + door.to) / 2, (door.to - door.from) / 2];
    box(steel, door.from, head, low + 0.01, door.to, head + bar, low + 0.01 + thick);
    kit.add(UNIT_PANE, glassBoth, paneMatrix(new Vector3(middle, L2 + (head + bar + door.head) / 2, low + 0.01 + thick / 2), new Vector3(2 * half, 0, 0), new Vector3(0, door.head - head - bar, 0)));
    const [hung, free] = [low - 0.01, low - 0.01 - (half - 0.006)];
    for (const s of [-1, 1]) {
      const at = (d: number): number => middle + s * (half - d);
      const [x0, x1] = [Math.min(at(0), at(thick)), Math.max(at(0), at(thick))];
      for (const z of [free, hung - stile]) box(dark, x0, 0.012, z, x1, head - 0.01, z + stile);
      box(dark, x0, head - 0.01 - rail, free + stile, x1, head - 0.01, hung - stile);
      box(steel, x0, 0.012, free + stile, x1, kick, hung - stile);
      box(steel, Math.min(at(thick + 0.03), at(thick + 0.055)), push, free + stile / 2, Math.max(at(thick + 0.03), at(thick + 0.055)), push + 0.035, hung - stile / 2);
      const [y0, y1] = [kick, head - 0.01 - rail];
      kit.add(UNIT_PANE, glassBoth, paneMatrix(new Vector3(at(thick / 2), L2 + (y0 + y1) / 2, (free + hung) / 2), new Vector3(0, 0, hung - free - 2 * stile), new Vector3(0, y1 - y0, 0)));
    }
  }
}

/** The galleries' benches, busts, glass doors and light panels. */
export function galleryFittings(kit: Kit): void {
  benches(kit);
  busts(kit);
  glassDoors(kit);
  passageLights(kit);
}
