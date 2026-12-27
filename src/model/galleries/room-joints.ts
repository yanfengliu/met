/**
 * A partition can end in another, the two rooms beside a door can both line its jamb, and parts of an L-shaped room can overlap.
 * Draw each patch of a plane just once, keeping the union of the drawings and the edges that carry the finish (./room-paint.ts).
 */
import type { Kit } from '../../build/types.js';
import { roomFinish } from './room-material.js';
import { CEILING, FACE, FLOOR, turned } from './room-shapes.js';
import { KIND, MARK, PLAIN, code, insets, pair } from './room-table.js';
import type { Axis, Part } from './room-types.js';

/** Across and up on a wall, X and Z on a floor or ceiling. */
interface Rect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}
type Heads = readonly [number, number];
type Level = 'floor' | 'ceiling';
type Drawing = Rect & { at: number; row: number; is: number } & (
  | { way: 0 | 1 | 2 | 3; heads: Heads }
  | { way: Level; sides: Part[5]; light: number }
);
const OPEN: Part[5] = [-1, -1, -1, -1];
const EPS = 1e-8;

// Keep the casing and stone threshold whole. A wall's skirting runs to its end, then the lining inside the opening begins.
// Prefer the larger continuous finish in a tie, and use plain plaster only where a room supplies no finish.
function rank({ row, is }: Drawing): number {
  if (row === PLAIN) return 0;
  if (is & (MARK.start | MARK.end | MARK.over)) return 3;
  return is & MARK.reveal ? 1 : 2;
}
const area = (r: Rect): number => (r.u1 - r.u0) * (r.v1 - r.v0);
const byFinish = (a: Drawing, b: Drawing): number => rank(b) - rank(a) || area(b) - area(a);
const overlaps = (a: Rect, b: Rect): boolean =>
  a.u1 > b.u0 + EPS && a.u0 < b.u1 - EPS && a.v1 > b.v0 + EPS && a.v0 < b.v1 - EPS;

/** Remove a rectangle from the pieces left so far. Keep the full span below and above the cut, then the two ends beside it. */
function subtract(parts: Rect[], cut: Rect): void {
  for (let i = parts.length - 1; i >= 0; i--) {
    const r = parts[i];
    if (!r || !overlaps(r, cut)) continue;
    parts.splice(i, 1);
    const { u0, u1, v0, v1 } = r;
    if (v0 < cut.v0 - EPS) parts.push({ u0, u1, v0, v1: cut.v0 });
    if (v1 > cut.v1 + EPS) parts.push({ u0, u1, v0: cut.v1, v1 });
    const low = Math.max(v0, cut.v0);
    const high = Math.min(v1, cut.v1);
    if (u0 < cut.u0 - EPS) parts.push({ u0, u1: cut.u0, v0: low, v1: high });
    if (u1 > cut.u1 + EPS) parts.push({ u0: cut.u1, u1, v0: low, v1: high });
  }
}

// The plan gives distances in centimetres from an edge to the face of the wall. A cut past the wall makes an open edge.
function inset(cm: number, cut: number): number {
  const left = cm - 100 * cut;
  return left < -EPS ? -1 : Math.round(left);
}
const cm = (metres: number): number => Math.min(511, Math.max(0, Math.round(metres * 100)));

function draw(kit: Pick<Kit, 'add'>, source: Drawing, r: Rect): void {
  const { row, is, at } = source;
  const u = (r.u0 + r.u1) / 2;
  const w = r.u1 - r.u0;
  const h = r.v1 - r.v0;
  if ('sides' in source) {
    const s = source.sides;
    const edges = source === r ? s : [
      inset(s[0], r.u0 - source.u0), inset(s[1], r.v0 - source.v0),
      inset(s[2], source.u1 - r.u1), inset(s[3], source.v1 - r.v1),
    ];
    const place = turned(u, at, (r.v0 + r.v1) / 2, 0, w, 1, h);
    kit.add(source.way === 'floor' ? FLOOR : CEILING, roomFinish, place, code(row, is, source.light, insets(edges)));
    return;
  }
  // A casing belongs to the original door edge alone. The local X runs backwards on a wall looking toward +X or −Z.
  const { way, heads } = source;
  const against = way === 1 || way === 2;
  const start = r.u0 === source.u0;
  const end = r.u1 === source.u1;
  let own = is & ~(MARK.start | MARK.end);
  if (start && (is & MARK.start) !== 0) own |= against ? MARK.end : MARK.start;
  if (end && (is & MARK.end) !== 0) own |= against ? MARK.start : MARK.end;
  if (r.v0 !== source.v0) own &= ~MARK.over;
  const a = start ? cm(heads[0]) : 0;
  const b = end ? cm(heads[1]) : 0;
  const place = way === 1 || way === 3 ? turned(at, r.v0, u, way, w, h, 1) : turned(u, r.v0, at, way, w, h, 1);
  kit.add(FACE, roomFinish, place, code(row, own, against ? pair(b, a) : pair(a, b), 0));
}

/** Only the flat pieces meet this way. Vaults, ribs, coves and laylights go straight to the kit. */
export class RoomJoints {
  private readonly planes = new Map<number, Drawing[]>();

  private add(d: Drawing): void {
    // One key per plane and facing. Round away arithmetic noise in the key alone, well below the plan's precision.
    const way = d.way === 'floor' ? 4 : d.way === 'ceiling' ? 5 : d.way;
    const key = 8 * Math.round(d.at * 1e6) + way;
    const plane = this.planes.get(key);
    if (plane) plane.push(d);
    else this.planes.set(key, [d]);
  }

  face(row: number, axis: Axis, at: number, side: 1 | -1, from: number, to: number, y0: number, y1: number, marks = 0, heads: Heads = [0, 0]): void {
    if (to - from < 0.004 || y1 - y0 < 0.004) return;
    const way = axis === 'x' ? (side > 0 ? 1 : 3) : side > 0 ? 0 : 2;
    this.add({ row, is: KIND.face | marks, way, at, u0: from, u1: to, v0: y0, v1: y1, heads });
  }

  level(way: Level, row: number, is: number, at: number, x0: number, z0: number, x1: number, z1: number, sides: Part[5] = OPEN, light = 0): void {
    this.add({ row, is, way, at, u0: x0, u1: x1, v0: z0, v1: z1, sides, light });
  }

  draw(kit: Pick<Kit, 'add'>): void {
    const parts: Rect[] = [];
    for (const plane of this.planes.values()) {
      if (plane.length > 1) plane.sort(byFinish);
      // Earlier drawings together still cover precisely their original union, even where they have been cut.
      for (let i = 0; i < plane.length; i++) {
        const source = plane[i];
        if (!source) continue;
        parts[0] = source;
        parts.length = 1;
        for (let j = 0; j < i && parts.length > 0; j++) {
          const cut = plane[j];
          if (cut && overlaps(source, cut)) subtract(parts, cut);
        }
        for (let j = 0; j < parts.length; j++) {
          const part = parts[j];
          if (part) draw(kit, source, part);
        }
      }
    }
  }
}
