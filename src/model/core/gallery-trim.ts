/**
 * The mouldings of the European Paintings galleries: in every room a skirting with a stepped cap, a stepped casing round each door, a thin bead at the top
 * of the picture walls and a white cove from it up to the laylight's stepped frame, and the air slots in the level strip beside it. The forms and sizes are
 * read in interior-images.md #142, #143, #144 and #145 (galleries 632 and 616 since 2023, and the rooms emptied for the skylight works in 2018), scaled as interior.md
 * gives them; each constant says where it is an estimate.
 *
 * Each moulding is one metre of its section, stretched along its wall and painted by an instance colour, so a moulding of every room draws in one mesh.
 * Lengths run through a room's corners: two of the same section that meet in a corner show their mitre by themselves, the nearer to the room hiding the
 * other's end. So do a casing's jambs and head, whose section only rises outward: the head stands a millimetre proud of them, so that where both are flat
 * one of the two always shows.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { InstanceColour, Kit } from '../../build/types.js';
import { MeshBuilder, ProfilePen, sweep, type Profile, type V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { L2 } from './constants.js';
import { DOOR_FACES, LEAF, LINING, PAINTING_ROOMS, SIDES, TALL, floorOf, laylightOf, openingsIn, roomsOf, runOf, type GalleryRoom, type Opening, type Side } from './gallery-plan.js';
import { paintOf } from './gallery-walls.js';
import { core } from './materials.js';
import { FACING, UNIT_BOX, boxMatrix, memo, placed, runsBetween } from './shapes.js';

/** The coves, the ceilings and the laylights' frames: white paint, about 0.8 (E: #143's cove, the brightest matt surface in each photograph). */
const WHITE = '#e9e7e1';
const STEEL = '#8d8f8f';
/** The hollow behind an air grille's blades. */
const HOLLOW = '#1d1d1e';

const SKIRTING = 0.27; // #142: 0.27 m; #143: 0.058 of the wall's height

/** One metre of a section along X, its d toward +Z and its y up, open at its ends: they end in walls. */
const metre = (name: string, section: Profile): BufferGeometry => memo(`gallery-moulding:${name}`, () => sweep(section, [[-0.5, 0, 0], [0.5, 0, 0]]));

/** The skirting: a board, a groove and a rounded cap (#143). d out from the wall, y over the floor. */
const skirting = (): BufferGeometry =>
  metre('skirting', new ProfilePen(0, 0).to(0.024, 0).to(0.024, 0.205).to(0.017, 0.212).to(0.017, 0.222).to(0.027, 0.228).to(0.027, 0.245).to(0.011, SKIRTING - 0.006).to(0, SKIRTING).open());

/**
 * A casing's section, in three steps outward, the last a raised band (#143, and gallery 600's in #42): d out of the wall's face, y away from the opening in
 * widths of the casing. Closed at its ends, which stand on the floor and end over the head.
 */
const CASING = new ProfilePen(0, 0).to(0.026, 0).to(0.026, 0.37).to(0.036, 0.4).to(0.036, 0.7).to(0.05, 0.74).to(0.05, 1).to(0, 1).close();
const casing = (): BufferGeometry => metre('casing', CASING);

/**
 * The cove, from the bead at the walls' top (y = 0 at the bead's foot) to the level strip round the laylight, `inset` in from the wall and `rise` up: the
 * curve leaves the wall upright and ends level, 0.4 m short of the opening (#143). Gallery 600 has the same over its cornice. A level back over the curve
 * closes it to the walk, which looks along vertical lines (src/model/closure.test.ts).
 */
function cove(inset: number, rise: number): BufferGeometry {
  const section = new ProfilePen(0, 0)
    .to(0.02, 0)
    .to(0.026, 0.015)
    .to(0.026, 0.037)
    .to(0.016, 0.049)
    .to(0.004, 0.055)
    .quarter(inset - 0.404, rise - STRIP_UNDER - 0.055, false, 8)
    .to(inset - 0.1, rise - STRIP_UNDER)
    .to(inset - 0.1, rise - STRIP_UNDER + 0.02)
    .to(0, rise - STRIP_UNDER + 0.02);
  return memo('gallery-moulding:cove', () => sweep(section.open(), [[-0.5, 0, 0], [0.5, 0, 0]], { profileCreaseDeg: 20 }));
}
/** How far the level strip lies under the laylight's level. */
const STRIP_UNDER = 0.11;
/** The laylight's frame, in two steps: how far each reaches from the opening's edge, out and in, and its underside and top about the laylight's level (#143). */
const LAYLIGHT_FRAME = [
  { out: 0.15, into: -0.06, y0: -0.145, y1: -0.03 },
  { out: 0.07, into: 0.03, y0: -0.1, y1: 0.04 },
] as const;

/**
 * Gallery 600's white cornice (#42, read at 0.16 px a millimetre): a bead at the wall's top, a fascia, a small cyma, a second fascia under a fillet, a deep
 * hollow, the corona over it and a cyma at the top. d out from the wall, y over the wall's top.
 */
const cornice = (): BufferGeometry =>
  metre(
    'cornice',
    new ProfilePen(0, -0.02)
      .to(0.03, -0.02)
      .to(0.036, 0.005)
      .to(0.03, 0.03)
      .to(0.012, 0.036)
      .to(0.012, 0.06)
      .to(0.045, 0.06)
      .to(0.045, 0.185)
      .to(0.052, 0.205)
      .to(0.078, 0.23)
      .to(0.095, 0.26)
      .to(0.095, 0.4)
      .to(0.13, 0.405)
      .to(0.13, 0.425)
      .to(0.06, 0.43)
      .to(0.07, 0.5)
      .to(0.11, 0.54)
      .to(0.29, 0.545)
      .to(0.29, 0.635)
      .to(0.31, 0.64)
      .to(0.32, 0.675)
      .to(0.355, 0.7)
      .to(0.37, 0.735)
      .to(0.37, TALL.cornice - TALL.wall)
      .to(0, TALL.cornice - TALL.wall)
      .open(),
  );

/**
 * An air grille (#143, #144 and #145: four or five dark slots side by side, one to two metres long): its slots alone, a millimetre under the white strip they are
 * cut in, as closed wedges, one metre along X.
 */
const GRILLE = { length: 1.5, slots: 4, pitch: 0.036, half: 0.01, every: 4.2 } as const;
const grille = (): BufferGeometry =>
  memo('gallery-moulding:grille', () => {
    const b = new MeshBuilder();
    for (let k = 0; k < GRILLE.slots; k += 1) {
      const d = (k - (GRILLE.slots - 1) / 2) * GRILLE.pitch;
      sweepInto(b, new ProfilePen(d - GRILLE.half, 0).to(d + GRILLE.half, 0).to(d, 0.03).close(), [[-0.5, 0, 0], [0.5, 0, 0]], { caps: false });
    }
    return b.build();
  });

/** The way each side's wall faces into its room, as the turn that points a part's front there. */
const YAW: Readonly<Record<Side, number>> = { west: FACING.east, east: FACING.west, south: FACING.north, north: FACING.south };
const alongX = (side: Side): boolean => side === 'west' || side === 'east';
/** A frame on a side's wall face: its origin at `along` and `y` over the floor, its X along the wall and its Z into the room. */
function onWall(room: GalleryRoom, side: Side, along: number, y: number, scale?: V3): Matrix4 {
  const { face } = room.sides[side];
  return alongX(side) ? placed(along, L2 + y, face, YAW[side], scale) : placed(face, L2 + y, along, YAW[side], scale);
}

/** Adds painted pieces to a kit. */
class Painter {
  private readonly paints = new Map<string, InstanceColour>();
  constructor(private readonly kit: Kit) {}

  add(geometry: BufferGeometry, colour: string, matrix: Matrix4): void {
    let paint = this.paints.get(colour);
    if (paint === undefined) this.paints.set(colour, (paint = paintOf(colour)));
    this.kit.add(geometry, core.galleryTrim, matrix, paint);
  }

  box(colour: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    this.add(UNIT_BOX, colour, boxMatrix(x0, y0, z0, x1, y1, z1));
  }

  /** A box by its extent along a side's wall, its heights over the floor and its depths behind the wall's face. */
  behind(colour: string, room: GalleryRoom, side: Side, [a0, a1]: readonly [number, number], [y0, y1]: readonly [number, number], [d0, d1]: readonly [number, number]): void {
    const { face } = room.sides[side];
    const out = side === 'west' || side === 'south' ? -1 : 1;
    const [p, q] = [face + out * d0, face + out * d1];
    if (alongX(side)) this.box(colour, a0, L2 + y0, p, a1, L2 + y1, q);
    else this.box(colour, p, L2 + y0, a0, q, L2 + y1, a1);
  }
}

/** The casing of an opening on a side's wall: two jambs and a head, or gallery 600's round one in a piece with its lining. */
function casings(p: Painter, room: GalleryRoom, side: Side, o: Opening): void {
  const [mid, width] = [(o.from + o.to) / 2, o.to - o.from];
  const colour = room.scheme.trim;
  if (o.round === true) {
    p.add(roundCasing(width, o.head, o.casing, o.depth), colour, onWall(room, side, mid, 0));
    return;
  }
  const at = onWall(room, side, mid, 0);
  p.add(casing(), colour, at.clone().multiply(new Matrix4().makeTranslation(0, o.head, 0)).scale(new Vector3(width + 2 * o.casing, o.casing, 1.03)));
  for (const s of [-1, 1]) {
    const jamb = new Matrix4().makeRotationZ((-s * Math.PI) / 2).setPosition((s * width) / 2, (o.head + o.casing) / 2, 0);
    p.add(casing(), colour, at.clone().multiply(jamb).scale(new Vector3(o.head + o.casing, o.casing, 1)));
  }
}
/** A round-headed opening's casing and its lining, swept over its jambs and head: the wall's face on z = 0, the opening's middle on x = 0. */
function roundCasing(width: number, head: number, band: number, depth: number): BufferGeometry {
  return memo('gallery-moulding:round', () => {
    // Its edge stands 16 mm into the opening, over the granite lining behind it, whose arch is cut in twelve straight pieces up to 15 mm inside the round.
    const half = width / 2 - 0.016;
    const segments = 24;
    const arc = Array.from({ length: segments + 1 }, (_, k): V3 => [half * Math.cos((Math.PI * k) / segments), head - width / 2 + half * Math.sin((Math.PI * k) / segments), 0]);
    // Up the right jamb, over and down the left one: so the sweep's d points out of the opening and its y out of the wall.
    const section = new ProfilePen(0, -depth).to(LINING, -depth).to(LINING, 0).to(band, 0);
    for (const [out, away] of CASING.points.slice(1, 7).reverse()) section.to(away * band, out);
    return sweep(section.close(), [[half, 0, 0], ...arc, [-half, 0, 0]], { up: [0, 0, 1] });
  });
}

/** The boards that line a doorway through its wall, face to face, in the trim of the room its lower side opens on. */
function linings(p: Painter): void {
  const line = (colour: string, along: boolean, from: number, to: number, head: number, [f0, f1]: readonly [number, number]): void => {
    const box = (a0: number, a1: number, y0: number, y1: number): void => {
      if (along) p.box(colour, a0, L2 + y0, f0, a1, L2 + y1, f1);
      else p.box(colour, f0, L2 + y0, a0, f1, L2 + y1, a1);
    };
    box(from - LINING, from, 0, head + LINING);
    box(to, to + LINING, 0, head + LINING);
    box(from, to, head, head + LINING);
  };
  for (const [door, faces] of DOOR_FACES) line(roomsOf(door)[0].scheme.trim, door.axis === 0, door.from, door.to, door.head, faces);
}

/** Two flush leaves in a shut opening, a hair apart, with a steel pull on each, and the lining before them. */
function leaves(p: Painter, room: GalleryRoom, side: Side, o: Opening): void {
  const mid = (o.from + o.to) / 2;
  const colour = room.scheme.trim;
  for (const [a0, a1] of [[o.from - LINING, o.from], [o.to, o.to + LINING]] as const) p.behind(colour, room, side, [a0, a1], [0, o.head + LINING], [0, o.depth]);
  p.behind(colour, room, side, [o.from, o.to], [o.head, o.head + LINING], [0, o.depth]);
  if (!o.shut) return;
  p.behind(colour, room, side, [o.from, mid - 0.004], [0.008, o.head], [LEAF.front, LEAF.back]);
  p.behind(colour, room, side, [mid + 0.004, o.to], [0.008, o.head], [LEAF.front, LEAF.back]);
  for (const s of [-1, 1]) {
    const a = mid + s * 0.09;
    p.behind(STEEL, room, side, [a - 0.011, a + 0.011], [0.85, 1.35], [LEAF.front - 0.05, LEAF.front - 0.028]);
    for (const y of [0.9, 1.3]) p.behind(STEEL, room, side, [a - 0.008, a + 0.008], [y - 0.008, y + 0.008], [LEAF.front - 0.028, LEAF.front]);
  }
}

/** A room's cove and laylight frame with the air grilles along its longer sides, under them gallery 600's cornice; or a passage's flat ceiling. */
function ceiling(p: Painter, room: GalleryRoom): void {
  const [x0, z0, x1, z1] = floorOf(room);
  const lit = laylightOf(room);
  if (lit === null) {
    const y = L2 + (typeof room.ceiling === 'number' ? room.ceiling : 0);
    p.box(WHITE, x0 - 0.05, y, z0 - 0.05, x1 + 0.05, y + 0.12, z1 + 0.05);
    return;
  }
  const rise = lit.y - L2 - lit.foot;
  const long = x1 - x0 >= z1 - z0;
  const [ox0, oz0, ox1, oz1] = lit.opening;
  for (const { out, into, y0, y1 } of LAYLIGHT_FRAME) {
    const [low, high] = [lit.y + y0, lit.y + y1];
    p.box(WHITE, ox0 - out, low, oz0 - out, ox0 + into, high, oz1 + out);
    p.box(WHITE, ox1 - into, low, oz0 - out, ox1 + out, high, oz1 + out);
    p.box(WHITE, ox0 + into, low, oz0 - out, ox1 - into, high, oz0 + into);
    p.box(WHITE, ox0 + into, low, oz1 - into, ox1 - into, high, oz1 + out);
  }
  for (const side of SIDES) {
    const [lo, hi] = runOf(room, side);
    const mid = (lo + hi) / 2;
    p.add(cove(lit.inset, rise), WHITE, onWall(room, side, mid, lit.foot, [hi - lo, 1, 1]));
    if (room.ceiling === 'tall') p.add(cornice(), WHITE, onWall(room, side, mid, TALL.wall, [hi - lo, 1, 1]));
    if (alongX(side) !== long) continue;
    const span = hi - lo - 2 * lit.inset;
    const count = Math.max(1, Math.round(span / GRILLE.every));
    for (let k = 0; k < count; k += 1) {
      const along = lo + lit.inset + (span * (k + 0.5)) / count;
      const strip = new Matrix4().makeTranslation(0, 0, lit.inset - 0.27);
      p.add(grille(), HOLLOW, onWall(room, side, along, lit.y - L2 - STRIP_UNDER - 0.001).multiply(strip).scale(new Vector3(GRILLE.length, 1, 1)));
    }
  }
}

/** Every room's skirting, casings and shut doors, and its ceiling. */
export function galleryTrim(kit: Kit): void {
  const p = new Painter(kit);
  linings(p);
  for (const room of PAINTING_ROOMS) {
    for (const side of SIDES) {
      const openings = openingsIn(room, side);
      const [lo, hi] = runOf(room, side);
      for (const [a, b] of runsBetween(lo, hi, openings.map((o) => [o.from - o.casing, o.to + o.casing] as const))) p.add(skirting(), room.scheme.trim, onWall(room, side, (a + b) / 2, 0, [b - a, 1, 1]));
      for (const o of openings) {
        casings(p, room, side, o);
        if (o.alone === true) leaves(p, room, side, o);
      }
    }
    ceiling(p, room);
  }
}
