/**
 * Works out the galleries' rooms from the floor map and the model as built, offline (./met-rooms.ts, docs/research/galleries.md): each room's floor, the height
 * over it and its rectangles; the walls that the map draws and the building lacks; and linings on the masonry that is there, with its windows and doors left
 * open. Which rooms it does this for says src/model/galleries/room-finishes.ts.
 */
import { SEQUENCE } from '../src/build/sequence.js';
import { Timeline } from '../src/build/timeline.js';
import { FLOOR_MAPS, GALLERY_NUMBER, ringHolds } from '../src/model/galleries/index.js';
import { FINISH, LEVELS } from '../src/model/galleries/levels.js';
import { HALLS, PASSAGES, finishOf, type Finish } from '../src/model/galleries/room-finishes.js';
import { OVER_WINDOWS, ROOMS_STEP, THICK, type Hole, type Lining, type Partition, type RoomPlan } from '../src/model/galleries/room-types.js';
import { GALLERY_STEP_PREFIX } from '../src/model/galleries/steps.js';
import type { FloorMap, MapPolygon } from '../src/model/galleries/types.js';
import { AW1924 } from '../src/model/roche-north/plan.js';
import { COURT_WALL, COURT_X0 } from '../src/model/roche-south/kravis.js';
import { NARROW, blind, covered, forward, jambless, led, reach, romanReturns, through, touching } from './met-rooms-corners.js';
import { STOREY, apart, cm, holds, partsOf, within, type Known, type Lined, type Wall } from './met-rooms-parts.js';
import { Probe, jambs, runsOf, type Run } from './met-rooms-probe.js';
import { LEVEL_STEPS, Plan, clipped, joined, rectangles, straightened, type Axis, type Outline, type Stretch } from './met-rooms-rules.js';

const HALF = THICK / 2;
/** Petrie Court already has finished limestone on both faces, round shafts and carved reveals.
 * Keep that masonry in the survey, but do not put flat panels over the shafts, arches or upper windows. */
function petrieStone({ name, axis, at, from, to }: Lined): boolean {
  if (name !== '549' && name !== 'hall-899') return false;
  const [x0, x1] = axis === 'x' ? [at, at] : [from, to];
  return x0 >= COURT_X0 - COURT_WALL - HALF && x1 <= COURT_X0;
}

/** Areas of the map that are no rooms. */
const NO_ROOM = new Set(['section', 'floor', 'vista', 'column']);
const STAIR = /^(stairs|steps|escalator)#/;
/** What the map calls the spaces that PASSAGES and HALLS name. */
const UNNUMBERED = new Set(['corridor', 'exhibition', 'restaurant', 'gallery']);
/** Behind these doors the model has nothing to show: they stay shut, as a lift's do, and a wall has no face there. */
const STAFF = /^(back_of_house|vacant|lift|toilet)#/;
/** A space without a name on the map, no deeper than this behind a wall, is a hollow between two rooms. */
const HOLLOW = 1.6;
/** A room with a floor under less of it than this is a balcony or a void. */
const FLOORED = 0.5;
/** Doors that the map draws and the model cannot have. */
const SHUT: readonly { readonly floor: string; readonly axis: Axis; readonly at: number; readonly from: number; readonly to: number }[] = [
  { floor: '2', axis: 'x', at: -45.6, from: -32, to: -3 }, // beyond them stands the wall between two wings
  { floor: '1', axis: 'z', at: -65.2, from: 98, to: 100.4 }, { floor: '2', axis: 'z', at: -65.2, from: 92.4, to: 95.4 }, // the stair from 372 up to 682, which the model lacks
];

/** Openings without a door symbol. The three period rooms (738, 739, 741) are seen from the passage.
 * The long threshold at the east end of 377 opens on the axis of its opposite door into 370. */
const THRESHOLDS: readonly { readonly axis: Axis; readonly at: number; readonly middle: number }[] = [
  { axis: 'x', at: 131.24, middle: -148.4 }, { axis: 'x', at: 127.88, middle: -148.4 }, { axis: 'x', at: 125.06, middle: -156.6 },
  { axis: 'z', at: -65.25, middle: 54.41 },
];

const intoOldWing = (axis: Axis, at: number, u: number): boolean => {
  const [x, z] = axis === 'x' ? [at, u] : [u, at];
  return x > AW1924.minX && x < AW1924.maxX && z > AW1924.minZ && z < AW1924.maxZ;
};

export interface Rooms {
  readonly rooms: RoomPlan[];
  readonly partitions: Partition[];
  readonly linings: Lining[];
}

interface Look {
  readonly known: Known;
  readonly side: 1 | -1;
  readonly runs: readonly Run[];
}

/** A door on the map, and what its rooms find there. */
interface Doorway {
  readonly s: Stretch;
  readonly looks: readonly Look[];
}

/** A gap in masonry no wider than an arch, with masonry on either side of it, is an opening of the building's own: the arcade of a court, a door of an old front. */
const ownOpening = (runs: readonly Run[], i: number): boolean => {
  const [before, run, after] = [runs[i - 1], runs[i], runs[i + 1]];
  return run?.behind === null && before !== undefined && after !== undefined && run.to - run.from < 4.5;
};

class Floor {
  readonly known = new Map<string, Known>();
  readonly walls: Wall[] = [];
  private linings: Lined[] = [];
  private readonly plan: Plan;
  private readonly stretches: readonly Stretch[];

  constructor(private readonly map: FloorMap, private readonly probe: Probe, private readonly say: (line: string) => void) {
    const parts = new Map<string, MapPolygon[]>();
    map.rooms.forEach((room, i) => {
      if (room.category === 'area' || NO_ROOM.has(room.type)) return;
      const known = UNNUMBERED.has(room.type) ? [...PASSAGES, ...HALLS].find(({ floor, at }) => floor === map.floor && room.parts.some((p) => ringHolds(p.outer, ...at)))?.name : undefined;
      const level = map.floor === '1' && room.type === 'steps' ? LEVEL_STEPS.find(([x, z]) => room.parts.some((p) => ringHolds(p.outer, x, z)))?.[2] : undefined;
      const name = known ?? level ?? (room.type === 'gallery' && room.name !== null ? room.name : `${room.type}#${String(i)}`);
      parts.set(name, [...(parts.get(name) ?? []), ...room.parts]);
    });
    this.plan = new Plan(new Map([...parts].map(([name, p]) => [name, clipped(name, joined(p).map(straightened))])));
    this.stretches = this.plan.stretches(this.map);
    for (const [name, rings] of this.plan.outlines) {
      const finish = finishOf(name);
      if (finish !== null) this.survey(name, rings, finish);
    }
    this.stand();
  }

  /** A room's floor: the level that lies under most of it. */
  private survey(name: string, rings: readonly Outline[], finish: Finish): void {
    const places: [number, number][] = [];
    for (const [x0, z0, x1, z1] of rectangles(rings)) {
      for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.7) for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.7) if (holds(rings, x, z)) places.push([x, z]);
    }
    let [floor, most] = [0, 0];
    for (const level of LEVELS[this.map.floor]) {
      const on = places.flatMap(([x, z]) => {
        const met = this.probe.cast(x, level + 1.1, z, 'y', -1, 1.3);
        const y = level + 1.1 - (met?.far ?? 9);
        return Math.abs(y - level) <= FINISH ? [y] : [];
      }).sort((a, b) => a - b);
      if (on.length > most) [floor, most] = [Math.round((on[Math.floor(on.length / 2)] ?? level) * 10000) / 10000, on.length];
    }
    const share = most / Math.max(1, places.length);
    if (share < FLOORED) {
      this.say(`${name}: a floor under ${(share * 100).toFixed(0)} % of it only, left as it is`);
      return;
    }
    if (share < 0.8) this.say(`${name}: a floor under ${(share * 100).toFixed(0)} % of it`);
    const over = (x: number, z: number): number => {
      const met = this.probe.cast(x, floor + 1.2, z, 'y', 1, 18);
      return met === null ? 18 : met.far + 1.2;
    };
    this.known.set(name, { name, rings, floor, over, height: finish.height, sky: finish.sky === true, passage: name.startsWith('passage') });
  }

  /** Every stretch of the map's lines beside a room: the walls to build, and the masonry to line. */
  private stand(): void {
    const doors: Doorway[] = [];
    const opens: Doorway[] = [];
    const gaps: { readonly s: Stretch; readonly known: Known; readonly side: 1 | -1 }[] = [];
    for (const mapped of this.stretches) {
      const s: Stretch = mapped.kind === 'door' && [mapped.low, mapped.high].some((name) => name !== null && STAFF.test(name)) ? { ...mapped, kind: 'wall' } : mapped;
      const look = (room: string | null, side: 1 | -1): Look | null => {
        const known = room === null ? undefined : this.known.get(room);
        if (known === undefined) return null;
        const outer = (side > 0 ? s.low : s.high) === null;
        return { known, side, runs: runsOf(this.probe, { ...s, side, floor: known.floor, top: Math.min(8.6, this.heightBeside(known, s, side)), inside: this.depthBeside(known, s, side), outer }) };
      };
      const [low, high] = [look(s.low, -1), look(s.high, 1)];
      const looks = [low, high].filter((l) => l !== null);
      for (const { known, side, runs } of looks) {
        for (const run of runs) {
          const { behind } = run;
          if (behind === null) continue;
          // The 1924 wing's windows have looked into the rooms round it since the wing of 1980 closed them in; walls cover them there.
          const inward = run.holes.filter((h) => !(h.sill > 0.3 && intoOldWing(s.axis, s.at - side * 1.2, (h.from + h.to) / 2)));
          const led = inward.filter((h) => h.sill > 0.1 || h.head < 2 || h.glazed || this.leads(s.axis, s.at - side * (behind + h.deep + 0.6), side, h.from, h.to, known.floor));
          const holes = led.map((h): Hole => [cm(h.from), cm(h.to), cm(h.sill), cm(h.head), cm(h.deep), h.glazed ? 1 : 0]);
          this.linings.push({ name: known.name, floor: known.floor, axis: s.axis, at: s.at - side * behind, side, from: run.from, to: run.to, holes });
        }
      }
      if (s.kind === 'open') {
        if (low && high) opens.push({ s: { ...s, kind: 'door' }, looks });
        continue;
      }
      if (s.kind === 'door' && looks.some((l) => l.runs.every((r) => r.behind === null))) doors.push({ s, looks });
      else {
        this.close(s, low, high);
        for (const { known, side, runs } of looks) runs.forEach((run, i) => { if (ownOpening(runs, i)) gaps.push({ s: { ...s, from: run.from, to: run.to }, known, side }); });
      }
    }
    this.together();
    for (const { s, known, side } of gaps) this.opened(s, [{ known, side, runs: [] }]);
    for (const { s, looks } of [...doors, ...opens.filter((o) => this.stepped(o))]) {
      const [low, high] = [looks.find((l) => l.side < 0) ?? null, looks.find((l) => l.side > 0) ?? null];
      // Where a wall stands beside the door on the map's line the door is in it too, whatever masonry one of the rooms finds farther back (747 and 748).
      const beside = this.walls.some((w) => w.axis === s.axis && w.at === s.at && w.low === low?.known.name && w.high === high?.known.name && (Math.abs(w.to - s.from) < 0.1 || Math.abs(w.from - s.to) < 0.1));
      if (!this.opened(s, looks) || beside) this.close(s, low, high);
    }
    this.join();
    for (const { axis, at, middle } of this.map.floor === '1' ? THRESHOLDS : []) this.walls.find((w) => w.axis === axis && Math.abs(w.at - at) < 0.1 && w.from < middle && w.to > middle)?.doors.push([middle - 0.9, middle + 0.9]);
    this.meet();
    this.linings = this.linings.filter((l) => !covered(l, this.walls));
    for (const known of this.known.values()) this.linings.push(...within(this.probe, known, { walls: this.walls, linings: this.linings, partitions: [] }));
    reach(this.probe, this.stretches, this.known, this.walls, this.linings);
    for (const l of this.linings) led(this.probe, l);
    through(this.walls, this.linings);
    for (const wall of this.walls) blind(this.probe, wall);
    for (const l of this.linings) forward(this.probe, l);
  }

  /** Builds a wall on a stretch wherever the rooms beside it find no masonry there. */
  private close(s: Stretch, low: Look | null, high: Look | null): void {
    const shut = SHUT.some((d) => d.floor === this.map.floor && d.axis === s.axis && Math.abs(d.at - s.at) < 0.3 && s.from > d.from - 0.3 && s.to < d.to + 0.3);
    const door = s.kind === 'door' && !shut;
    // A room open to a slope of glass has that for its wall.
    const bare = (look: Look): [number, number][] => look.runs.filter((r, i) => r.behind === null && !(look.known.sky && r.glass) && !ownOpening(look.runs, i)).map((r) => [r.from, r.to]);
    if (low?.known.passage === true && high?.known.passage === true) return;
    if (low && high && Math.abs(low.known.floor - high.known.floor) < STOREY) {
      // Both rooms look at the same place: a wall stands where neither finds masonry.
      for (const [a, b] of bare(low)) {
        for (const [c, d] of bare(high)) {
          const [from, to] = [Math.max(a, c), Math.min(b, d)];
          if (to - from > 0.1) this.walls.push({ axis: s.axis, at: s.at, from, to, low: low.known.name, high: high.known.name, start: '', end: '', floor: Math.min(low.known.floor, high.known.floor), doors: door ? [[from, to]] : [], blind: false });
        }
      }
      return;
    }
    for (const look of [low, high]) {
      if (look === null) continue;
      const { known, side } = look;
      const other = side < 0 ? s.high : s.low;
      // A passage stands open to its stairs.
      if (known.passage && other !== null && STAIR.test(other)) continue;
      // A room that is finished by hand has the walls it wants: where it lies open to this one, it is meant to.
      if (other !== null && GALLERY_NUMBER.test(other) && finishOf(other) === null) continue;
      for (const [from, to] of bare(look)) {
        // Where nothing lies beyond the wall either, its face is all of it, and a door on the map stays shut.
        const blind = this.nothingBeyond(s, side, known.floor, from, to);
        this.walls.push({ axis: s.axis, at: s.at, from, to, low: side < 0 ? known.name : '', high: side < 0 ? '' : known.name, start: '', end: '', floor: known.floor, doors: door && !blind ? [[from, to]] : [], blind });
      }
    }
  }

  /** Makes a door on the map a hole in the masonry on either side of it, where there is some; whether there was. */
  private opened(s: Stretch, looks: readonly Look[]): boolean {
    let found = false;
    for (const { known, side } of looks) {
      const near = this.linings.filter((l) => l.name === known.name && l.axis === s.axis && l.side === side && Math.abs(l.at - s.at) < 2.7);
      const before = near.filter((l) => Math.abs(l.to - s.from) < 0.6).sort((a, b) => Math.abs(a.to - s.from) - Math.abs(b.to - s.from))[0];
      const after = near.filter((l) => l !== before && Math.abs(l.from - s.to) < 0.6).sort((a, b) => Math.abs(a.from - s.to) - Math.abs(b.from - s.to))[0];
      const own = before ?? after;
      if (own === undefined) continue;
      found = true;
      const [from, to] = [before?.to ?? s.from, after?.from ?? s.to];
      const deep = jambs(this.probe, { axis: s.axis, face: own.at, side, from, to, y: known.floor + 1.5 });
      const hole: Hole = [cm(from), cm(to), 0, 9, cm(deep), 0];
      if (before) {
        before.holes.push(hole, ...(after && Math.abs(after.at - before.at) < 0.1 ? after.holes : []));
        before.to = to;
        if (after && Math.abs(after.at - before.at) < 0.1) {
          before.to = after.to;
          this.linings.splice(this.linings.indexOf(after), 1);
        }
      } else {
        own.from = from;
        own.holes.unshift(hole);
      }
    }
    return found;
  }

  /** How far into the room rays may start: well before its middle, and clear of what stands in it. */
  private depthBeside({ rings }: Known, s: Stretch, side: 1 | -1): number {
    const u = (s.from + s.to) / 2;
    let deep = 0.4;
    while (deep < 9 && (s.axis === 'x' ? holds(rings, s.at + side * deep, u) : holds(rings, u, s.at + side * deep))) deep += 0.2;
    return Math.min(4, 0.45 * deep);
  }

  /** Whether a doorway of the building leads anywhere: a floor lies a step beyond it, at most 3 m under the room's own, and the map names a space there. One beside gallery 200 opens on a drop, and three in the halls on places the map leaves blank. */
  private leads(axis: Axis, beyond: number, side: 1 | -1, from: number, to: number, floor: number): boolean {
    const place = (at: number, u: number): [number, number] => (axis === 'x' ? [at, u] : [u, at]);
    const [x, z] = place(beyond, (from + to) / 2);
    if (this.probe.cast(x, floor + 1.1, z, 'y', -1, 4.1) === null) return false;
    const spaces = this.map.rooms.filter((r) => r.category !== 'area' && !NO_ROOM.has(r.type));
    // Read a little past its ends too: the map may draw the door beside it.
    return [0, 0.6, 1.2, 1.8].some((d) => [from - 0.3, (from + to) / 2, to + 0.3].some((u) => spaces.some((r) => r.parts.some((p) => ringHolds(p.outer, ...place(beyond - side * d, u))))));
  }

  /** Whether a wall between a room on its `side` and none has no floor to stand on behind it. */
  private nothingBeyond(s: Stretch, side: 1 | -1, floor: number, from: number, to: number): boolean {
    let [met, asked] = [0, 0];
    for (const t of [0.2, 0.5, 0.8]) for (const out of [0.6, 1.3]) {
      const [u, at] = [from + t * (to - from), s.at - side * out];
      const [x, z] = s.axis === 'x' ? [at, u] : [u, at];
      const under = this.probe.cast(x, floor + 1.1, z, 'y', -1, 1.6);
      asked += 1;
      if (under !== null && !under.glass && under.far > 0.3) met += 1;
    }
    return met < 0.4 * asked;
  }

  /** Whether two rooms that lie open to one another have their ceilings at different heights there: a lintel parts them (723 and 729). */
  private stepped({ s, looks }: Doorway): boolean {
    const heights = looks.map(({ known, side }) => Math.min(this.ceiling(known), this.heightBeside(known, s, side)));
    return s.to - s.from > NARROW && Math.max(...heights) - Math.min(...heights) > 0.15;
  }

  /** The height that a room's ceiling is to have: its finish's, or as much as its tall windows ask for (src/model/galleries/room-table.ts). */
  private ceiling({ name, height }: Known): number {
    return Math.max(height, ...this.linings.flatMap((l) => (l.name === name ? l.holes.flatMap(([, , , head, , glazed]) => (glazed === 1 ? [head + OVER_WINDOWS] : [])) : [])));
  }

  private heightBeside(known: Known, s: Stretch, side: 1 | -1): number {
    const heights: number[] = [];
    for (const t of [0.15, 0.5, 0.85]) {
      const u = s.from + t * (s.to - s.from);
      const at = s.at + side * 0.7;
      heights.push(s.axis === 'x' ? known.over(at, u) : known.over(u, at));
    }
    return Math.max(...heights);
  }

  /** Stretches that go on from one another between the same rooms are one wall; the space on either side of a door into a passage counts as the passage. */
  private join(): void {
    const room = (name: string): string => (this.known.get(name)?.passage === true ? '' : name);
    const sorted = this.walls.splice(0).sort((a, b) => a.axis.localeCompare(b.axis) || a.at - b.at || a.floor - b.floor || room(a.low).localeCompare(room(b.low)) || room(a.high).localeCompare(room(b.high)) || a.from - b.from);
    const one = (a: string, b: string): boolean => a === b || (room(a) === room(b) && (a === '' || b === ''));
    for (const wall of sorted) {
      const last = this.walls.at(-1);
      if (last?.axis === wall.axis && last.at === wall.at && last.floor === wall.floor && one(last.low, wall.low) && one(last.high, wall.high) && last.blind === wall.blind && Math.abs(last.to - wall.from) < 0.05) {
        this.walls[this.walls.length - 1] = { ...last, low: last.low || wall.low, high: last.high || wall.high, to: wall.to, doors: [...last.doors, ...wall.doors] };
      } else this.walls.push(wall);
    }
    // Slips of a line between two others, too short for a wall.
    for (let i = this.walls.length - 1; i >= 0; i -= 1) {
      const wall = this.walls[i];
      if (wall && wall.to - wall.from < 0.12) this.walls.splice(i, 1);
    }
  }

  /** Brings the walls' ends together: the walls of 'x' run on through a corner, those of 'z' stop at their faces, and either goes on to masonry it nearly meets. */
  private meet(): void {
    const roomAt = (x: number, z: number, floor: number): string => {
      for (const known of this.known.values()) if (Math.abs(known.floor - floor) < STOREY && holds(known.rings, x, z)) return known.name;
      return '';
    };
    const onWall = (axis: Axis, floor: number, x: number, z: number): Wall | undefined => this.walls.find((w) => w.axis === axis && Math.abs(w.floor - floor) < STOREY
      && Math.abs((axis === 'x' ? x : z) - w.at) < 0.06 && (axis === 'x' ? z : x) > w.from - HALF - 0.06 && (axis === 'x' ? z : x) < w.to + HALF + 0.06);
    for (const axis of ['x', 'z'] as const) {
      for (const wall of this.walls.filter((w) => w.axis === axis)) {
        const place = (u: number): [number, number] => (axis === 'x' ? [wall.at, u] : [u, wall.at]);
        for (const sign of [-1, 1] as const) {
          const end = sign < 0 ? wall.from : wall.to;
          const goesOn = this.walls.some((w) => w !== wall && w.axis === axis && w.floor === wall.floor && w.at === wall.at && Math.abs((sign < 0 ? w.to : w.from) - end) < 0.06);
          let to = end;
          if (!goesOn) {
            const [x, z] = place(end);
            const crosses = onWall(axis === 'x' ? 'z' : 'x', wall.floor, x, z);
            const inner = place(end - sign * 0.3);
            const met = this.probe.cast(inner[0], wall.floor + 1.55, inner[1], axis === 'x' ? 'z' : 'x', sign, 1.4);
            if (crosses) to = axis === 'x' ? crosses.at + sign * HALF : crosses.at - sign * HALF;
            else if (met !== null && !met.glass) to = end + sign * (met.far - 0.3 + 0.03);
            const beyond = place(to + sign * 0.12);
            const room = crosses !== undefined ? (axis === 'z' ? '' : roomAt(...beyond, wall.floor)) : met !== null ? '' : roomAt(...beyond, wall.floor);
            if (sign < 0) wall.start = room;
            else wall.end = room;
          }
          if (sign < 0) wall.from = to;
          else wall.to = to;
        }
      }
    }
  }

  /** A wall under a ceiling that drops is as many walls. */
  private clearances(wall: Wall): Partition[] {
    const known = [wall.low, wall.high].flatMap((name) => this.known.get(name) ?? []);
    // Over its rooms' ceilings a wall has no more to clear.
    const enough = Math.max(...known.map((k) => this.ceiling(k))) + 0.1;
    // Each face goes up as far as its own room lets it; toward a space that is no finished room, as far as that is free, or not at all where no visitor can stand before it: masonry covers it, or it closes a shaft, a staff room or a hollow.
    const height = (name: string, side: 1 | -1, u: number): number => {
      const room = this.known.get(name);
      const at = wall.at + side * (HALF + 0.05);
      const [x, z] = wall.axis === 'x' ? [at, u] : [u, at];
      if (room !== undefined && (!room.passage || holds(room.rings, x, z))) return Math.min(enough, room.over(x, z));
      const space = [...this.plan.outlines].find(([, rings]) => (wall.axis === 'x' ? holds(rings, at + side * 0.3, u) : holds(rings, u, at + side * 0.3)))?.[0];
      if (space !== undefined && STAFF.test(space)) return 0;
      if (space === undefined && this.walls.some((w) => w.axis === wall.axis && (w.at - wall.at) * side > 0 && (w.at - wall.at) * side < HOLLOW + THICK && w.from <= u && w.to >= u && Math.abs(w.floor - wall.floor) < STOREY)) return 0;
      const behind = this.probe.cast(x, wall.floor + 1.5, z, wall.axis, side, 4);
      const under = this.probe.cast(x, wall.floor + 1.2, z, 'y', -1, 1.9);
      if (behind !== null && !behind.glass && (behind.far < (space === undefined ? HOLLOW : 0.7) || under === null)) return 0;
      const over = this.probe.cast(x, wall.floor + 1.2, z, 'y', 1, 18);
      return Math.min(enough, (over?.far ?? 18) + 1.2);
    };
    type Clear = [low: number, high: number];
    // A slope is a flight of long steps; anything else ends where it ends. What is covered goes with either.
    const near = (a: number, b: number): boolean => Math.min(a, b) === 0 || Math.abs(a - b) < 0.1 || (Math.max(a, b) < enough - 0.05 && Math.min(a, b) > 0.8 * Math.max(a, b));
    const least = (a: number, b: number): number => (Math.min(a, b) === 0 ? Math.max(a, b) : Math.min(a, b));
    const steps: { from: number; to: number; clear: Clear }[] = [];
    for (let u = wall.from + 0.1; u < wall.to; u += 0.3) {
      const v = Math.min(wall.to - 0.1, Math.max(wall.from + 0.1, u));
      const clear: Clear = [height(wall.low, -1, v), height(wall.high, 1, v)];
      const last = steps.at(-1);
      const end = Math.min(wall.to, u + 0.2);
      // A doorway lies in one piece of its wall.
      const inDoor = last !== undefined && wall.doors.some(([a, b]) => last.to > a - 0.1 && last.to < b + 0.1);
      if (last && (inDoor || (near(last.clear[0], clear[0]) && near(last.clear[1], clear[1])))) {
        last.to = end;
        last.clear = [least(last.clear[0], clear[0]), least(last.clear[1], clear[1])];
      } else steps.push({ from: last?.to ?? wall.from, to: end, clear });
    }
    const last = steps.at(-1);
    if (last) last.to = wall.to;
    return steps.map(({ from, to, clear }, i): Partition => [wall.axis, wall.at, cm(from), cm(to), wall.low, wall.high, i === 0 ? wall.start : '', i === steps.length - 1 ? wall.end : '', [cm(clear[0]), cm(clear[1])],
      touching(wall.doors).map(([a, b]) => [cm(Math.max(a, from)), cm(Math.min(b, to))] as const).filter(([a, b]) => b - a > NARROW)]);
  }

  /** A door through masonry between two rooms that are both lined: each lines half of its depth. */
  private share(): void {
    for (const lining of this.linings) {
      lining.holes = lining.holes.map((hole): Hole => {
        const [from, to, sill, head, deep, glazed] = hole;
        const twin = this.linings.some((l) => l.axis === lining.axis && l.side !== lining.side && (lining.at - l.at) * lining.side > 0 && (lining.at - l.at) * lining.side < deep + 0.3 && Math.abs(l.floor - lining.floor) < STOREY && l.from < (from + to) / 2 && l.to > (from + to) / 2);
        return twin && sill < 0.05 ? [from, to, sill, head, cm(deep / 2 + 0.01), glazed] : hole;
      });
    }
  }

  /** Linings that go on from one another before the same masonry are one, clear of all that stands forward in it: a wall with shallow panels has one face. */
  private together(gap = 0.03): void {
    const done: Lined[] = [];
    for (const one of this.linings.sort((a, b) => a.from - b.from)) {
      const last = done.find((l) => l.name === one.name && l.axis === one.axis && l.side === one.side && Math.abs(l.at - one.at) < 0.3 && Math.abs(l.to - one.from) < gap);
      if (last) {
        last.to = one.to;
        last.at = one.side > 0 ? Math.max(last.at, one.at) : Math.min(last.at, one.at);
        last.holes.push(...one.holes);
      } else done.push(one);
    }
    this.linings = done.sort((a, b) => a.name.localeCompare(b.name) || a.axis.localeCompare(b.axis) || a.side - b.side || a.at - b.at || a.from - b.from);
  }

  result(): Rooms {
    const partitions = this.walls.filter((w) => !w.blind).flatMap((w) => this.clearances(w));
    for (const w of this.walls) {
      if (!w.blind) continue;
      const side = w.high === '' ? -1 : 1;
      this.linings.push({ name: side < 0 ? w.low : w.high, floor: w.floor, axis: w.axis, at: w.at + side * HALF, side, from: w.from, to: w.to, holes: [] });
    }
    this.together(0.12);
    this.share();
    for (const l of this.linings) jambless(this.probe, l);
    romanReturns(this.known, this.linings);
    const built = { walls: this.walls, linings: this.linings, partitions };
    return {
      rooms: apart([...this.known.values()].map((k) => ({ known: k, parts: partsOf(k, built) })), this.walls).map(({ known, parts }): RoomPlan => [known.name, known.floor, parts]),
      partitions,
      linings: this.linings.filter((l) => !petrieStone(l)).map((l): Lining => [l.axis, cm(l.at), l.side, cm(l.from), cm(l.to), l.name, l.holes]),
    };
  }
}

/** The building without the rooms this makes and without the works that hang in them. */
export const asBuilt = (): Timeline => new Timeline(SEQUENCE.filter((s) => s.id !== ROOMS_STEP && !s.id.startsWith(GALLERY_STEP_PREFIX)));

export function survey(say: (line: string) => void, floors: readonly FloorMap[] = Object.values(FLOOR_MAPS)): Rooms {
  const probe = new Probe(asBuilt());
  const all: Rooms = { rooms: [], partitions: [], linings: [] };
  for (const map of floors) {
    const { rooms, partitions, linings } = new Floor(map, probe, say).result();
    all.rooms.push(...rooms);
    all.partitions.push(...partitions);
    all.linings.push(...linings);
    say(`${map.floor}: ${String(rooms.length)} rooms, ${String(partitions.length)} walls, ${String(linings.length)} linings after ${String(probe.casts)} rays`);
  }
  return all;
}

const packed = (list: readonly (readonly unknown[])[]): string[] => {
  const lines: string[] = [];
  for (const one of list) {
    const text = `${JSON.stringify(one)},`;
    const last = lines.at(-1);
    if (last !== undefined && last.length + text.length < 1500) lines[lines.length - 1] = `${last} ${text}`;
    else lines.push(`  ${text}`);
  }
  return lines;
};

/** The whole file anew. */
export function generate(say: (line: string) => void): string {
  const { rooms, partitions, linings } = survey(say);
  return [
    '// Generated by npm run met-rooms from the floor map and the building. See docs/research/galleries.md.',
    "import type { Lining, Partition, RoomPlan } from './room-types.js';",
    '',
    'export const ROOMS: readonly RoomPlan[] = [',
    ...packed(rooms),
    '];',
    '',
    'export const PARTITIONS: readonly Partition[] = [',
    ...packed(partitions),
    '];',
    '',
    'export const LININGS: readonly Lining[] = [',
    ...packed(linings),
    '];',
    '',
  ].join('\n');
}
