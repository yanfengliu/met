/** For ./met-rooms-run.ts: how the walls and linings of a floor meet once they stand: doorways through both, corners closed, linings clear of the masonry's relief. */
import { BARE, STOREY, cm, holds, type Known, type Lined, type Wall } from './met-rooms-parts.js';
import { jambs, type Probe } from './met-rooms-probe.js';
import type { Axis, Stretch } from './met-rooms-rules.js';
import { THICK, type Hole } from '../src/model/galleries/room-types.js';
import { ROMAN_WELL } from '../src/model/mmw/wings.js';

/** The farthest that a room goes on to masonry past its corner on the map: the fronts of 1880 and 1888 stand up to 2.6 m back from the lines. */
const CORNER = 2.8;
/** The deepest relief of a wall that a lining covers. */
const RELIEF = 0.2;
/** Between two walls that nearly meet, a chink too narrow to walk through. */
const CHINK = 1.2;
/** The narrowest doorway, and how far behind a wall another must stand for a doorway in the first to lead anywhere. */
export const NARROW = 0.6;
const STEP_IN = 1;

/** How far behind a face at `at` the way through is free, at `u` along it. */
function freeBehind(probe: Probe, axis: Axis, at: number, side: 1 | -1, u: number, y: number): number {
  const before = 0.4;
  const back = -side as 1 | -1;
  const met = axis === 'x' ? probe.cast(at + side * before, y, u, 'x', back, 4) : probe.cast(u, y, at + side * before, 'z', back, 4);
  return met === null || met.glass ? 9 : met.far - before;
}

/** A doorway in masonry is no wider than the masonry leaves it, and is none where another wall stands a step behind: the map draws a few doors beside the building's own. */
export function led(probe: Probe, l: Lined): void {
  l.holes = l.holes.flatMap((hole): Hole[] => {
    const [from, to, sill, head, deep, glazed] = hole;
    if (sill > 0.3 || glazed === 1) return [hole];
    const y = l.floor + 1.1;
    const n = Math.max(3, Math.ceil((to - from) / 0.1));
    const at = (i: number): number => from + ((i + 0.5) / n) * (to - from);
    const free = Array.from({ length: n }, (_, i) => freeBehind(probe, l.axis, l.at, l.side, at(i), y));
    if (free.filter((d) => d < deep + STEP_IN).length > 0.85 * n) return [];
    // Its longest stretch with no masonry of this very wall in it.
    const clear = (d: number): boolean => d > deep + 0.1;
    let [low, high, first] = [0, -1, 0];
    free.forEach((d, i) => {
      if (!clear(d)) first = i + 1;
      else if (i - first > high - low) [low, high] = [first, i];
    });
    if (low === 0 && high === n - 1) return [hole];
    const edge = (inner: number, outer: number): number => {
      let [p, q] = [inner, outer];
      for (let k = 0; k < 6; k += 1) {
        const m = (p + q) / 2;
        if (clear(freeBehind(probe, l.axis, l.at, l.side, m, y))) p = m;
        else q = m;
      }
      return p;
    };
    const [a, b] = [low === 0 ? from : edge(at(low), at(low - 1)), high === n - 1 ? to : edge(at(high), at(high + 1))];
    if (b - a < NARROW) return [];
    return [[cm(a), cm(b), sill, head, cm(jambs(probe, { axis: l.axis, face: l.at, side: l.side, from: a, to: b, y: l.floor + 1.5 })), glazed]];
  });
}

/** A door in a wall that masonry covers on its far side is none. */
export function blind(probe: Probe, wall: Wall): void {
  const covered = ([a, b]: readonly [number, number]): boolean => ([[wall.low, 1], [wall.high, -1]] as const).some(([name, side]) => name === '' && [0.2, 0.35, 0.5, 0.65, 0.8].every((t) => freeBehind(probe, wall.axis, wall.at, side, a + t * (b - a), wall.floor + 1.1) < STEP_IN));
  for (let i = wall.doors.length - 1; i >= 0; i -= 1) if (covered(wall.doors[i] ?? [0, 0])) wall.doors.splice(i, 1);
}

/** Where a wall crosses a doorway in the masonry beside it, it has that doorway too. */
export function through(walls: readonly Wall[], linings: readonly Lined[]): void {
  for (const wall of walls) {
    const beside = linings.filter((l) => l.axis === wall.axis && Math.abs(l.at - wall.at) < 0.6 && Math.abs(l.floor - wall.floor) < STOREY && (l.name === wall.low || l.name === wall.high));
    for (const [a, b, sill] of beside.flatMap((l) => l.holes)) {
      if (sill > 0.3 || wall.doors.some(([c, d]) => c < b && d > a)) continue;
      const [from, to] = [Math.max(a, wall.from), Math.min(b, wall.to)];
      if (to - from > NARROW) wall.doors.push([from, to]);
    }
  }
}

/** Doorways of a wall that touch are one (723 and 729, where the map draws a door beside an open stretch). */
export function touching(doors: Wall['doors']): Wall['doors'] {
  const all: Wall['doors'] = [];
  for (const [from, to] of [...doors].sort((a, b) => a[0] - b[0])) {
    const last = all.at(-1);
    if (last && from - last[1] < 0.1) all[all.length - 1] = [last[0], Math.max(last[1], to)];
    else all.push([from, to]);
  }
  return all;
}

/** Two doorways side by side with no masonry between them are one; a doorway at a wall's end has no jamb there; and a slit too narrow for a doorway is covered. */
export function jambless(probe: Probe, l: Lined): void {
  const holes: Hole[] = [];
  for (const hole of [...l.holes].sort((a, b) => a[0] - b[0])) {
    const last = holes.at(-1);
    if (last && last[2] < 0.05 && hole[2] < 0.05 && hole[0] - last[1] < 0.1) holes[holes.length - 1] = [last[0], hole[1], 0, Math.min(last[3], hole[3]), Math.min(last[4], hole[4]), last[5]];
    else holes.push(hole);
  }
  l.holes = holes.flatMap((hole): Hole[] => {
    const [from, to, sill, head, deep, glazed] = hole;
    if (sill > 0.05) return [hole];
    const slit = glazed === 0 && to - from < NARROW;
    if (deep < 0.03) return slit ? [] : [hole];
    const [u, v] = [(from + to) / 2, l.at - (l.side * deep) / 2];
    const stands = (sign: 1 | -1): boolean => {
      const met = l.axis === 'x' ? probe.cast(v, l.floor + 1.5, u, 'z', sign, (to - from) / 2 + 0.3) : probe.cast(u, l.floor + 1.5, v, 'x', sign, (to - from) / 2 + 0.3);
      return met !== null && !met.glass;
    };
    const open = (stands(-1) ? 0 : 1) + (stands(1) ? 0 : 2);
    if (open === 0) return slit ? [] : [hole];
    return [[from, to, sill, head, deep, glazed, open]];
  });
}

/** A lining stands before the pilasters and courses of the masonry behind it. */
export function forward(probe: Probe, l: Lined): void {
  const START = 0.6;
  let out = 0;
  for (let u = l.from + 0.15; u < l.to - 0.15; u += 0.1) {
    if (l.holes.some(([a, b]) => u > a - 0.12 && u < b + 0.12)) continue;
    const from = l.at + l.side * START;
    for (const y of [0.1, 0.6, 1.6, 2.6]) {
      const back = -l.side as 1 | -1;
      const met = l.axis === 'x' ? probe.cast(from, l.floor + y, u, 'x', back, START) : probe.cast(u, l.floor + y, from, 'z', back, START);
      if (met !== null && !met.glass && BARE.has(met.name) && START - met.far < RELIEF) out = Math.max(out, START - met.far);
    }
  }
  if (out < 0.012) return;
  l.at = cm(l.at + l.side * (out + 0.004));
  l.holes = l.holes.map(([a, b, sill, head, deep, glazed]) => [a, b, sill, head, deep < 0.03 ? deep : cm(deep + out), glazed]);
}

/** Whether a wall built for a room stands before most of a lining: the map's line runs there twice, and the room ends at the wall. */
export const covered = (l: Lined, walls: readonly Wall[]): boolean => walls.some((w) => {
  const near = (l.at - w.at) * (w.low === l.name ? 1 : -1);
  return !w.blind && w.axis === l.axis && Math.abs(w.floor - l.floor) < STOREY && (l.side < 0 ? w.low : w.high) === l.name && near > 0.25 && near < CORNER
    && Math.min(w.to, l.to) - Math.max(w.from, l.from) > 0.6 * (l.to - l.from);
});

/** Where the masonry stands back from the map's line a room goes out to it, and the walls and linings beside it go on to its corner, but not past an opening on the map nor across the room. */
export function reach(probe: Probe, stretches: readonly Stretch[], rooms: ReadonlyMap<string, Known>, walls: readonly Wall[], linings: readonly Lined[]): void {
  const opens = (axis: Axis, at: number, end: number, sign: 1 | -1): boolean => stretches.some((s) => s.kind !== 'wall' && s.axis === axis && Math.abs(s.at - at) < 1.2 && Math.abs((sign > 0 ? s.from : s.to) - end) < 0.4);
  /** Whether a room lies behind the way on from `end` to `to` too, on the side `behind` of the line: the way on would part it. */
  const parts = (name: string, axis: Axis, at: number, end: number, to: number, behind: 1 | -1): boolean => {
    const rings = rooms.get(name)?.rings ?? [];
    return [0.2, 0.5, 0.8].some((t) => {
      const u = end + t * (to - end);
      return axis === 'x' ? holds(rings, at + behind * 0.35, u) : holds(rings, u, at + behind * 0.35);
    });
  };
  /** The faces of a room's linings, and of the walls built for it. */
  type Face = Pick<Lined, 'name' | 'floor' | 'axis' | 'at' | 'side' | 'from' | 'to'>;
  const built = (): Face[] => walls.flatMap((w) => ([[w.low, -1], [w.high, 1]] as const).map(([name, side]): Face => ({ name, floor: w.floor, axis: w.axis, at: w.at + (side * THICK) / 2, side, from: w.from, to: w.to })));
  /** The nearest face of a room across the way on, looking back at it. */
  const corner = (faces: readonly Face[], names: readonly string[], axis: Axis, at: number, end: number, sign: 1 | -1, floor: number): number | null => {
    const ends = faces.flatMap((f) => {
      const far = (f.at - end) * sign;
      return names.includes(f.name) && Math.abs(f.floor - floor) < STOREY && f.axis !== axis && f.side === -sign && far > 0.03 && far < CORNER && f.from - 0.6 < at && f.to + 0.6 > at ? [f.at] : [];
    });
    return ends.sort((a, b) => (a - b) * sign)[0] ?? null;
  };
  for (const wall of walls) {
    for (const sign of [-1, 1] as const) {
      const end = sign < 0 ? wall.from : wall.to;
      // The threshold at Z −93.45 continues across the west end of the partition from 373 to 374.
      // Leave its return exposed and the passage to Engelhard Court clear of that last 1.75 m of wall.
      if (sign < 0 && wall.low === '373' && wall.high === '374' && wall.axis === 'x') {
        wall.start = wall.low;
        continue;
      }
      const to = opens(wall.axis, wall.at, end, sign) ? null : corner(linings, [wall.low, wall.high], wall.axis, wall.at, end, sign, wall.floor);
      if (to === null || parts(wall.low, wall.axis, wall.at, end, to, 1) || parts(wall.high, wall.axis, wall.at, end, to, -1)) continue;
      if (sign < 0) [wall.from, wall.start] = [to - 0.03, ''];
      else [wall.to, wall.end] = [to + 0.03, ''];
    }
  }
  const ends = new Map(linings.map((l) => [l, [l.from, l.to] as const]));
  /** Whether the masonry between two rooms stops short here: both their linings end, and nothing but the outer wall is past them. */
  const short = (l: Lined, sign: 1 | -1): boolean => linings.some((o) => {
    const [a, b] = [ends.get(l), ends.get(o)];
    return a !== undefined && b !== undefined && o.axis === l.axis && o.side !== l.side && (l.at - o.at) * l.side > 0 && Math.abs(l.at - o.at) < 0.8 && Math.abs(o.floor - l.floor) < STOREY
      && Math.abs(sign < 0 ? a[0] - b[0] : a[1] - b[1]) < 0.4;
  });
  const stood = built();
  /** Whether a wall built for the room stands before the way on. */
  const fronted = (l: Lined, a: number, b: number): boolean => stood.some((f) => f.name === l.name && f.axis === l.axis && f.side === l.side && Math.abs(f.floor - l.floor) < STOREY
    && (f.at - l.at) * l.side > 0.1 && (f.at - l.at) * l.side < CORNER && f.from < Math.max(a, b) - 0.05 && f.to > Math.min(a, b) + 0.05);
  for (const l of linings) {
    for (const sign of [-1, 1] as const) {
      const end = sign < 0 ? l.from : l.to;
      // A doorway at the end leads on; past a window the masonry may go on.
      if (l.holes.some(([a, b, sill]) => sill < 0.3 && Math.abs((sign < 0 ? a : b) - end) < 0.1)) continue;
      const to = corner([...linings, ...stood], [l.name], l.axis, l.at, end, sign, l.floor);
      if (to === null || fronted(l, end, to) || parts(l.name, l.axis, l.at, end, to, -l.side as 1 | -1)) continue;
      // The masonry goes on there, no farther forward than the lining.
      const stands = [0.25, 0.75].every((t) => {
        const u = end + t * (to - end);
        const from = l.at + l.side * 0.4;
        const met = l.axis === 'x' ? probe.cast(from, l.floor + 1.55, u, 'x', -l.side as 1 | -1, 0.9) : probe.cast(u, l.floor + 1.55, from, 'z', -l.side as 1 | -1, 0.9);
        return met !== null && !met.glass && met.far > 0.36;
      });
      const chink = (Math.abs(to - end) < CHINK || short(l, sign)) && !opens(l.axis, l.at, end, sign);
      if (!stands && !chink) continue;
      if (sign < 0) l.from = to;
      else l.to = to;
    }
  }
}

/** At the four outside corners of the Roman court the map follows the well, while the finish stands on the back of the masonry (mmw/roman-upper.ts). */
export function romanReturns(rooms: Map<string, Known>, linings: Lined[]): void {
  if (!rooms.has('454')) return;
  const [south, west, north, east] = ROMAN_WELL;
  const face = (name: string, axis: Axis, edge: number): Lined => {
    const found = linings.find((l) => l.name === name && l.axis === axis && Math.abs(l.at - edge) < THICK);
    if (!found) throw new Error('Missing court wall in gallery ' + name);
    return found;
  };
  // The two L-shaped rooms wrap the south end. Split their floors and ceilings on the measured return too.
  for (const [name, edge] of [['454', west], ['455', east]] as const) {
    const room = rooms.get(name);
    if (!room) continue;
    const end = face(name, 'x', south);
    const long = face(name, 'z', edge);
    end[long.side < 0 ? 'from' : 'to'] = long.at;
    long.from = end.at;
    const rings = room.rings.map((ring) => ring.map(([x, z]) => [Math.abs(x - south) < THICK ? end.at : x, z] as const));
    rooms.set(name, { ...room, rings });
  }
  // At the north end the east return meets the partition between 450 and 457.
  face('450', 'x', north).to = face('457', 'z', east).at;
  // The west return is one jamb of the passage from 453 to 451. The partition by 452 is the other.
  // Finish the lintel from both rooms and bridge the threshold between their floor edges.
  const end = face('451', 'x', north);
  const long = face('453', 'z', west);
  const i = long.holes.findIndex(([a]) => Math.abs(a - end.at) < 0.03);
  const hole = long.holes[i];
  if (!hole) throw new Error('Missing passage between galleries 453 and 451');
  const [from, to, sill, head] = hole;
  const at = end.from;
  end.from = long.at;
  const opening: Hole = [from, to, sill, head, cm((at - long.at) / 2 + 0.01), 0, 3];
  long.holes[i] = opening;
  linings.push({ name: end.name, floor: end.floor, axis: 'z', at, side: 1, from, to, holes: [opening] });
  // The casing stops at the masonry. A plain end laps it by one survey centimetre and turns the last
  // lining thickness to meet 451. RoomJoints keeps the casing on the overlap.
  linings.push({ ...long, from: end.at - 0.01, to: end.at, holes: [] });
}
