/**
 * The parts the medieval galleries' linings are drawn from (./stuff.ts): skins in front of the building's own walls, each in a wall's frame: x along it to
 * the right of someone who faces it, y up from the finished floor, z out of it into the room. An opening is a way up one jamb, over its head and down the
 * other.
 */
import { Matrix4 } from '../collection/armour/vec.js';
import { section } from './pen.js';
import type { Moulding, P2, Pen, Tone } from './pen.js';
import { FLOOR, stuff } from './tones.js';

/** Someone at (x, z) with this at their back looks out of the wall that way: the wall faces +Z, +X, −Z, −X. */
export const FACES = { east: 0, north: Math.PI / 2, west: Math.PI, south: -Math.PI / 2 } as const;
export const wallAt = (x: number, z: number, faces: keyof typeof FACES, y = FLOOR): Matrix4 => new Matrix4().makeRotationY(FACES[faces]).setPosition(x, y, z);

/** How many flats a round head is drawn with. */
const ARC = 14;

/** A round-headed opening's way: `half` wide either side of `x`, from `foot` up to `spring` and over; `rise` where the head is no half circle. */
export function arched(x: number, half: number, foot: number, spring: number, rise = half, steps = ARC): P2[] {
  const head = Array.from({ length: steps + 1 }, (_, k): P2 => { const a = Math.PI * (1 - k / steps); return [x + half * Math.cos(a), spring + rise * Math.sin(a)]; });
  return [[x - half, foot], ...head, [x + half, foot]];
}
export const square = (x0: number, x1: number, foot: number, head: number): P2[] => [[x0, foot], [x0, head], [x1, head], [x1, foot]];

/** A flat field from (x0, y0) to (x1, y1), `z` out: `doors` are openings that reach its foot, from left to right, `holes` any others. */
export function field(pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number, doors: readonly (readonly P2[])[] = [], holes: readonly (readonly P2[])[] = []): void {
  pen.board([[x0, y0], ...doors.flat(), [x1, y0], [x1, y1], [x0, y1]], z, z, 'f', holes);
}

/** The sides and the underside of an opening, from `back` out to `front`. */
export function reveal(pen: Pen, way: readonly P2[], back: number, front: number): void {
  if (way.length <= 4) {
    for (let k = 0; k + 1 < way.length; k += 1) {
      const [a, b] = [way[k], way[k + 1]];
      if (a !== undefined && b !== undefined) pen.face([[a[0], a[1], front], [a[0], a[1], back], [b[0], b[1], back], [b[0], b[1], front]]);
    }
    return;
  }
  pen.skin(way.length - 1, 1, (i, j) => { const q = way[i] ?? [0, 0]; return [q[0], q[1], j === 0 ? back : front]; });
}

/** The flat between two ways of as many points, the first inside the second, `z` out: a stepped arch's face, a door case. */
export function band(pen: Pen, inner: readonly P2[], outer: readonly P2[], z: number): void {
  for (let k = 0; k + 1 < inner.length; k += 1) {
    const [a, b, c, d] = [inner[k], inner[k + 1], outer[k + 1], outer[k]];
    if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) pen.face([[a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z]]);
  }
}

/** The outside of a band that stands proud of its wall, from `back` out to `front`. */
export function rim(pen: Pen, way: readonly P2[], back: number, front: number): void {
  for (let k = 0; k + 1 < way.length; k += 1) {
    const [a, b] = [way[k], way[k + 1]];
    if (a !== undefined && b !== undefined) pen.face([[a[0], a[1], back], [a[0], a[1], front], [b[0], b[1], front], [b[0], b[1], back]]);
  }
}

/** How far a door's case stands into its opening: in the opening's own plane it would flicker with whatever lines the wall there. */
const LIP = 0.004;

/** A case round a door, `wide` across and `proud` of the wall's `z`, its inside running back into the opening. */
export function casing(pen: Pen, x0: number, x1: number, head: number, wide: number, z: number, proud: number, back = z): void {
  const [inner, outer] = [square(x0 + LIP, x1 - LIP, 0, head - LIP), square(x0 - wide, x1 + wide, 0, head + wide)];
  band(pen, inner, outer, z + proud);
  rim(pen, outer, z, z + proud);
  reveal(pen, inner, back, z + proud);
}

/** A box against a wall, `z` from its back to its front; its back, and its foot on the floor, are not drawn. */
export const strip = (pen: Pen, x0: number, y0: number, x1: number, y1: number, back: number, front: number, skip = 'z'): void => { pen.box(x0, y0, back, x1, y1, front, skip); };

/** A cornice under a ceiling `high`: how far down and out it goes. */
const cornice = (down: number, out: number): Moulding => section([
  [0, -down], [out * 0.18, -down * 0.86], [out * 0.18, -down * 0.8], [out * 0.34, -down * 0.72], [out * 0.42, -down * 0.5], [out * 0.62, -down * 0.4], [out * 0.62, -down * 0.28], [out * 0.92, -down * 0.16], [out, -down * 0.1], [out, 0],
], false);
export const CORNICE = cornice(0.42, 0.34);
export const COVE = cornice(0.3, 0.22);
/** The moulding round the stone piers of gallery 303 (#180): its lower edge at 0. */
export const PIER_CAP = section([[0, 0], [0.025, 0.02], [0.025, 0.07], [0.05, 0.1], [0.075, 0.17], [0.12, 0.21], [0.12, 0.28], [0.1, 0.3], [0, 0.32]], false);
export const PIER_FOOT = section([[0.07, 0], [0.07, 0.14], [0.05, 0.17], [0.02, 0.2], [0, 0.23]], false);
/** Two boards, one over the other, that stand out from a boxed pier (#183). */
export const PIER_COLLAR = section([[0, 0], [0.1, 0.02], [0.1, 0.09], [0.13, 0.13], [0.13, 0.28], [0.2, 0.36], [0.2, 0.44], [0.24, 0.48], [0.24, 0.6], [0.19, 0.64], [0, 0.65]], false);

/** Smooth buff limestone, plaster, white ceilings and the paints, read by eye on the photographs named, against white in the same light. */
export const LIMESTONE = stuff('#b9a78c', 0.78, 'ashlar');
export const DRESSED = stuff('#b9a78c', 0.72, 'plaster');
export const CREAM = stuff('#e2dccb', 0.9, 'plaster');
export const WHITE = stuff('#ece8de', 0.9, 'plaster');
export const BLUE_GREY = stuff('#7f8c93', 0.82, 'plaster');
export const ROSE = stuff('#a8765b', 0.86, 'plaster');
export const BLACK_MARBLE = stuff('#17171a', 0.14, 'marble');
export const MAHOGANY = stuff('#5a2a19', 0.34, 'wood');
export const DARK_WOOD = stuff('#4a3022', 0.4, 'wood');
export const BRICK = stuff('#96604a', 0.92, 'brick');
export const CASE_CREAM = stuff('#ddd5c3', 0.62, 'plaster');
export const LINING = stuff('#b7a68c', 0.95, 'plaster');
export const LIT = (colour: string, times = 1): Tone => stuff(colour, 0.6, 'glow', times);
