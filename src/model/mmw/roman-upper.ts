/**
 * The Roman court over its lower cornice: the plaster wall behind the Ionic columns with a grilled window in each bay, the lunettes at the ends and the glass
 * barrel. Sizes and the vault's ribs from docs/research/interior-images.md #113 and #116: a window opening 1.24 m wide and 2.45 m high in an eared
 * frame on a broad sill, behind it a bronze grille of two by four panes, each with a cross in it and a boss at the middle, and close behind that a pale panel;
 * a blind roundel in each lunette; double ribs of white-painted steel every 2.3 m and ten panes from side to side.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { cached } from '../lib/cache.js';
import { MeshBuilder } from '../lib/index.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { panes } from '../roofscape/sky-glass.js';
import { SOUTH_WELL_Y } from './dims.js';
import { SIDES } from './roman-order.js';
import type { Side } from './roman-order.js';
import type { Painted } from './roman-paint.js';
import { TONE } from './roman-paint.js';
import { CEILING_Y, COLUMN_LINE, FLOOR_Y, UPPER_TOP_Y, VAULT, WALL_FACE } from './roman-plan.js';

/** The wall runs from the void over the ambulatory's ceiling to the second floor's own ceiling (./wings.ts), 0.45 m thick, its windows sunk in its front. */
const FOOT_Y = CEILING_Y + 0.15;
const TOP_Y = 20.45;
const THICK = 0.45;
const SUNK = 0.2;
const OPENING = { y0: FLOOR_Y + 9.27, y1: FLOOR_Y + 11.72, half: 0.62 } as const;

const F = -WALL_FACE;

/** The wall behind one side's columns; the long sides carry the corners. */
function wall(into: Painted, s: Side, long: boolean): void {
  // The blind windows in #113 stop at the backing. Its other face belongs to the galleries on floor 2.
  // Side.box omits that face, so the room survey would see through the wall to the Ionic columns.
  const end = WALL_FACE + (long ? THICK : SUNK);
  const [x0, z0] = s.at(s.from - end, F - THICK);
  const [x1, z1] = s.at(s.to + end, F - SUNK);
  into.box(TONE.upperWall, 'plaster', x0, FOOT_Y, z0, x1, TOP_Y, z1);
  const front = WALL_FACE + (long ? SUNK : 0);
  const [b0, b1] = [s.from - front, s.to + front];
  const box = (p0: number, p1: number, y0: number, y1: number, o0: number, o1: number, colour: string = TONE.upperWall): void => { s.box(into, colour, 'plaster', p0, p1, y0, y1, o0, o1); };
  box(b0, b1, FOOT_Y, OPENING.y0, F - SUNK, F);
  box(b0, b1, OPENING.y1, TOP_Y, F - SUNK, F);
  const middles = s.stops.slice(0, -1).map((a, i) => (a + (s.stops[i + 1] ?? a)) / 2);
  let from = b0;
  for (const m of middles) {
    box(from, m - OPENING.half, OPENING.y0, OPENING.y1, F - SUNK, F);
    from = m + OPENING.half;
    frame(into, s, m);
  }
  box(from, b1, OPENING.y0, OPENING.y1, F - SUNK, F);
}

/** A window's panel, grille, eared frame and sill about the place `m` along a side. */
function frame(into: Painted, s: Side, m: number): void {
  const { y0, y1, half } = OPENING;
  const stone = (a0: number, a1: number, b0: number, b1: number, o: number): void => { s.box(into, TONE.upperStone, 'limestone', m + a0, m + a1, b0, b1, F, F + o); };
  s.box(into, TONE.blind, 'plaster', m - half, m + half, y0, y1, F - SUNK, F - SUNK + 0.012);
  for (const d of [-1, 1]) {
    const jamb = (p: number, q: number, o: number, top: number): void => { stone(Math.min(d * p, d * q), Math.max(d * p, d * q), y0, top, o); };
    jamb(half, half + 0.11, 0.035, y1);
    jamb(half + 0.11, half + 0.21, 0.06, y1);
  }
  stone(-half, half, y1, y1 + 0.11, 0.035);
  stone(-half - 0.31, -half, y1, y1 + 0.11, 0.06);
  stone(half, half + 0.31, y1, y1 + 0.11, 0.06);
  stone(-half - 0.31, half + 0.31, y1 + 0.11, y1 + 0.31, 0.06);
  stone(-half - 0.33, half + 0.33, y1 + 0.31, y1 + 0.36, 0.1);
  stone(-1.01, 1.01, y0 - 0.12, y0, 0.14);
  stone(-0.94, 0.94, y0 - 0.34, y0 - 0.12, 0.07);
  const [x, z] = s.at(m, F - 0.09);
  into.add(TONE.bronze, 'metal', grille(), new Matrix4().makeRotationY(s.turn).setPosition(x, y0, z));
}

/** The bronze grille, facing +Z, its foot's middle at the origin. */
const grille = (): BufferGeometry => cached('roman-court-grille', {}, () => {
  const b = new MeshBuilder();
  const w = OPENING.half;
  const h = OPENING.y1 - OPENING.y0;
  const bar = 0.032;
  const deep = 0.022;
  for (const x of [-w + bar, 0, w - bar]) b.box([x - bar, 0, -deep], [x + bar, h, deep], ['-z']);
  // Between the uprights, so that no bar runs through another.
  const cells: readonly (readonly [number, number])[] = [[-w + 2 * bar, -bar], [bar, w - 2 * bar]];
  for (const [x0, x1] of cells) {
    for (let j = 0; j <= 4; j += 1) {
      const y = Math.min(Math.max((j * h) / 4, bar * 0.8), h - bar * 0.8);
      b.box([x0, y - bar * 0.8, -deep], [x1, y + bar * 0.8, deep], ['-z', '-x', '+x']);
    }
    for (let j = 0; j < 4; j += 1) {
      const [y0, y1] = [(j * h) / 4 + bar * 0.8, ((j + 1) * h) / 4 - bar * 0.8];
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
      // The cross's bars, sheared rather than turned, so that their ends stand flat against the uprights.
      const [half, rise] = [(x1 - x0) / 2, (y1 - y0) / (x1 - x0)];
      const thick = 0.013 * Math.hypot(1, rise);
      for (const d of [1, -1]) {
        const mark = b.vertexCount;
        b.box([-half, -thick, -0.008], [half, thick, 0.008], ['-z', '-x', '+x']);
        b.transform(mark, new Matrix4().set(1, 0, 0, cx, d * rise, 1, 0, cy, 0, 0, 1, d * 0.004, 0, 0, 0, 1));
      }
      const mark = b.vertexCount;
      latheInto(b, { points: [[0.045, 0], [0.012, 0.024], [0, 0.026]], closed: false }, { segments: 6 });
      b.transform(mark, new Matrix4().makeRotationX(Math.PI / 2).setPosition(cx, cy, 0.01));
    }
  }
  return b.build();
});

/** Radius and centre height of the vault's arc through its springing and its crown. */
const RISE = VAULT.crown - VAULT.spring;
const RADIUS = (VAULT.half * VAULT.half + RISE * RISE) / (2 * RISE);
const CENTRE_Y = VAULT.crown - RADIUS;
const LAST = Math.asin(VAULT.half / RADIUS);

/** A place on the arc: `t` from -1 at the west springing to 1 at the east one, `out` over the arc. */
function onArc(t: number, out = 0): readonly [y: number, z: number] {
  const a = t * LAST;
  return [CENTRE_Y + (RADIUS + out) * Math.cos(a), VAULT.z + (RADIUS + out) * Math.sin(a)];
}

/** The wall under an end of the vault, up to its arc, with a sunk roundel. `s` is the south or the north side. */
function lunette(into: Painted, s: Side): void {
  const front = 0.2;
  const arc = Array.from({ length: 21 }, (_, i) => onArc(1 - i / 10));
  const z0 = COLUMN_LINE[1] - WALL_FACE;
  const z1 = COLUMN_LINE[3] + WALL_FACE;
  const outline: [number, number][] = [[z0, UPPER_TOP_Y], [z1, UPPER_TOP_Y], [z1, VAULT.spring], ...arc.map(([y, z]) => [z, y] as [number, number]), [z0, VAULT.spring]];
  const inward = s.turn > 0 ? 1 : -1;
  const face = (o: number): number => s.at(0, o)[0];
  const [cy, r] = [FLOOR_Y + 16.09, 0.625];
  const ring = Array.from({ length: 28 }, (_, i) => [VAULT.z + r * Math.sin((i * Math.PI) / 14), cy + r * Math.cos((i * Math.PI) / 14)] as [number, number]);
  // Local (u, v) is (z, y) seen from the court; its front looks down the side's inward x.
  const flat = (points: readonly (readonly [number, number])[]): [number, number][] => points.map(([z, y]) => [-inward * z, y]);
  const across = new Vector3(0, 0, -inward);
  const up = new Vector3(0, 1, 0);
  into.b.planar(flat(outline), [flat(ring)], new Vector3(face(front), 0, 0), across, up);
  into.b.planar(flat(ring), [], new Vector3(face(front - 0.12), 0, 0), across, up);
  into.b.planar(outline.map(([z, y]) => [inward * z, y]), [], new Vector3(face(F), 0, 0), across.clone().negate(), up);
  const edge = (points: readonly (readonly [number, number])[], o0: number, o1: number): void => {
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length] ?? p;
      const at = (r1: readonly [number, number], o: number): Vector3 => new Vector3(face(o), r1[1], r1[0]);
      const quad = [at(p, o0), at(q, o0), at(q, o1), at(p, o1)];
      into.b.polygon(inward > 0 ? quad.reverse() : quad);
    });
  };
  edge(outline, F, front);
  edge(ring, front - 0.12, front);
  into.as(TONE.upperWall, 'plaster');
  // The roundel's raised rings.
  const mark = into.b.vertexCount;
  latheInto(into.b, { points: [[r, 0], [0.95, 0], [0.95, 0.035], [0.86, 0.06], [0.8, 0.03], [0.7, 0.03], [0.66, 0.05], [r, 0.02], [r, 0]], closed: false }, { segments: 32 });
  into.b.transform(mark, new Matrix4().makeRotationZ(-inward * Math.PI / 2).setPosition(face(front), cy, VAULT.z));
  into.as(TONE.upperStone, 'limestone');
}

export function upperWalls(into: Painted): void {
  SIDES.forEach((s, i) => { wall(into, s, i < 2); });
  for (const s of SIDES.slice(2)) lunette(into, s);
}

const PANES = 10;
const BAYS = 11;

/** The barrel's steel: double ribs along the arc and bars from end to end, with the metal lining of the shaft of light over its sides. */
export function vaultSteel(into: Painted): void {
  const x0 = COLUMN_LINE[0] - 0.2;
  const x1 = COLUMN_LINE[2] + 0.2;
  const path = Array.from({ length: 13 }, (_, i) => onArc(-1 + i / 6));
  const wide = 0.055;
  for (let k = 0; k <= BAYS; k += 1) {
    const middle = x0 + ((x1 - x0) * k) / BAYS;
    for (const d of [-0.085, 0.085]) {
      const x = middle + d;
      // Swept about the x axis: the profile's d is over or under the arc, its y along the vault.
      sweepInto(into.b, { points: [[-0.09, -wide / 2], [0.09, -wide / 2], [0.09, wide / 2], [-0.09, wide / 2]], closed: true }, path.map(([y, z]) => [x, y, z] as const), { up: [1, 0, 0] });
      into.as(TONE.white, 'metal');
    }
  }
  for (let j = 0; j <= PANES; j += 1) {
    const [y, z] = onArc(-1 + (2 * j) / PANES);
    for (let k = 0; k < BAYS; k += 1) {
      const a = x0 + ((x1 - x0) * k) / BAYS + 0.085 + wide / 2;
      const b = x0 + ((x1 - x0) * (k + 1)) / BAYS - 0.085 - wide / 2;
      into.box(TONE.white, 'metal', a, y - 0.05, z - 0.022, b, y + 0.03, z + 0.022, ['-x', '+x']);
    }
  }
  // The curbs the ribs stand on, behind the cornice.
  for (const [z, d] of [[VAULT.z - VAULT.half, -1], [VAULT.z + VAULT.half, 1]] as const) {
    into.box(TONE.white, 'metal', x0, UPPER_TOP_Y, Math.min(z + d * 0.25, z - d * 0.1), x1, VAULT.spring - 0.09, Math.max(z + d * 0.25, z - d * 0.1));
  }
  // Grey sheet metal on the shaft's walls, from the cornice to the well's rim, and in the gutters between them and the curbs.
  const top = SOUTH_WELL_Y;
  const out = WALL_FACE - 0.05;
  const [ax0, az0, ax1, az1] = [COLUMN_LINE[0] - out, COLUMN_LINE[1] - out, COLUMN_LINE[2] + out, COLUMN_LINE[3] + out];
  for (const [bx0, bz0, bx1, bz1] of [[ax0 - 0.04, az0 - 0.04, ax1 + 0.04, az0], [ax0 - 0.04, az1, ax1 + 0.04, az1 + 0.04], [ax0 - 0.04, az0, ax0, az1], [ax1, az0, ax1 + 0.04, az1]] as const) {
    into.box(TONE.roofMetal, 'metal', bx0, UPPER_TOP_Y, bz0, bx1, top, bz1);
  }
  const [curb0, curb1] = [VAULT.z - VAULT.half - 0.25, VAULT.z + VAULT.half + 0.25];
  for (const [z0, z1] of [[az0, curb0], [curb1, az1]] as const) into.box(TONE.roofMetal, 'metal', ax0, UPPER_TOP_Y + 0.25, z0, ax1, UPPER_TOP_Y + 0.29, z1);
}

/** The barrel's glass, a pane from bar to bar lying on the ribs; its own bays are drawn over them, for the view from the air (../roofscape/sky-glass.ts). */
export function vaultGlass(): BufferGeometry {
  const [x0, x1] = [COLUMN_LINE[0] - 0.32, COLUMN_LINE[2] + 0.32];
  return panes(Array.from({ length: PANES }, (_, j) => {
    const [[y0, z0], [y1, z1]] = [onArc(-1 + (2 * j) / PANES, 0.1), onArc(-1 + (2 * (j + 1)) / PANES, 0.1)];
    return { bay: 'barrel' as const, corners: [[x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0]] as const };
  }));
}
