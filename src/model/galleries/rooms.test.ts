/**
 * The rooms that ./room-shell.ts builds from ./room-plan.ts, in the finished building without the hang. What a green result proves:
 *   1. The numbers a piece carries in place of a colour come back whole from a Float32, for every row, kind, pair of heights and set of insets in use.
 *   2. No wall crosses a space of the floor map: at no point do both its sides lie well inside one gallery, passage, stair or shaft. (Red with the plan that
 *      carried gallery 549's south wall on across its way in from Exhibition Gallery 199, 2026-12-23.) But for the two flights of steps from 206 up to 207:
 *      the model has none, and 206's wall stands before them.
 *   3. No wall ends in a window or runs through one: no glass lies on its line, but for doorways.
 *   4. Each door the map draws between two such rooms on one level is open, a visitor's width, but for those named in SHUT; and each room has a way in.
 *   5. The rooms, their benches and their cards stay within their share of triangles, meshes and pieces.
 * Bounds: 2 and 4 read the map and rays at 1.1 m, not a walk: src/model/reach.test.ts walks the main ways, and ./placement.test.ts sets the walker down in each
 * gallery with works. Doors to passages and to rooms finished by hand are not read, nor is any gallery without a finish in ./room-finishes.ts.
 */
import { describe, expect, it } from 'vitest';

import { Probe } from '../../../scripts/met-rooms-probe.js';
import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import { FLOOR_MAPS, galleries, polygonHolds } from './index.js';
import { GALLERY_BENCHES } from './placements.js';
import { HALLS, PASSAGES, finishOf } from './room-finishes.js';
import { galleryFittingsStep } from './room-fittings.js';
import { LININGS, PARTITIONS, ROOMS } from './room-plan.js';
import { galleryRoomsStep, shown } from './room-shell.js';
import { BUILT, COLUMNS, KIND, MARK, code, insets, pair, roomTable } from './room-table.js';
import { inside } from './site.js';
import { GALLERY_STEP_PREFIX } from './steps.js';
import type { MapFloorId } from './types.js';

/** Doors of the map that the building keeps shut between two of these rooms on one level, and why. */
const SHUT: Readonly<Record<string, string>> = {
  '521|511': 'the brick front of 1888, whose doors stand farther along',
  '522|520': 'the brick front of 1888, whose door stands 2 m farther along',
  '731|733': 'the door of the lift that stands between them',
};

const floorOf = new Map<string, MapFloorId>([...galleries().map((g) => [g.number, g.floor] as const), ...[...PASSAGES, ...HALLS].map((p) => [p.name, p.floor] as const)]);

describe('the numbered galleries’ rooms', () => {
  it('places the floor shadow under every bench, with its length along the same axis', () => {
    const texels = roomTable().image.data as Float32Array;
    const shadows: [string, number, number, number][] = [];
    for (const { row, name } of BUILT.values()) {
      for (const column of [8, 9]) {
        const at = (row * COLUMNS + column) * 4;
        const [x, z, axis] = texels.slice(at, at + 3);
        if (x !== undefined && z !== undefined && axis !== undefined && axis !== 0) shadows.push([name, x, z, axis]);
      }
    }
    const positions = GALLERY_BENCHES.map(([name, x, z, , alongX]) => [name, Math.fround(x), Math.fround(z), alongX === 1 ? 1 : -1]);
    expect(shadows.map((v) => v.join(' ')).sort()).toEqual(positions.map((v) => v.join(' ')).sort());
  });

  it('has a plan for each room with a finish, and gives each a row', () => {
    expect(BUILT.size).toBeGreaterThanOrEqual(285);
    expect(ROOMS.map(([name]) => name).filter((name) => finishOf(name) === null)).toEqual([]);
    expect(ROOMS.length).toBeLessThan(500);
    expect([...roomTable().image.data as Float32Array].every(Number.isFinite)).toBe(true);
  });

  it('carries its codes through a Float32 unchanged', () => {
    const WHOLE = 2 ** 24;
    const back = (values: readonly number[]): number[] => [...new Float32Array(values)].map((v) => v * WHOLE);
    const most = Object.values(MARK).reduce((a, b) => a + b, 0) + KIND.ceiling;
    for (const row of [0, 1, 255, 257, 511]) {
      for (const [first, second] of [[pair(0, 0), insets([-1, -1, -1, -1])], [pair(511, 511), insets([62, 62, 62, 62])], [pair(275, 330), insets([20, 0, -1, 41])]] as const) {
        for (const is of [KIND.card, KIND.floor, most]) expect(back(code(row, is, first, second))).toEqual([row + 512 * 512 * is, first, second]);
      }
    }
  });

  it('runs no wall across a gallery, a passage or a stair of the floor map', () => {
    const crossed: string[] = [];
    for (const [axis, at, from, to, low, high] of PARTITIONS) {
      const floor = floorOf.get(low) ?? floorOf.get(high);
      if (floor === undefined) throw new Error(`A wall of no gallery: ${low}|${high}`);
      const spaces = FLOOR_MAPS[floor].rooms.filter((r) => r.type !== 'section' && r.type !== 'floor' && r.type !== 'vista' && r.type !== 'column' && r.category !== 'area');
      // A wall's ends may lie past the map's lines, where the masonry stands a metre off them, as the north wall of the Rockefeller Wing does. A piece as short as
      // a wall is thick is the end of one in another.
      const places = to - from > 0.6 ? [(from + to) / 2] : [];
      for (let u = from + 1.1; u < to - 1.05; u += 0.4) places.push(u);
      for (const u of places) {
        const sides = [-0.55, 0.55].map((d): [number, number] => (axis === 'x' ? [at + d, u] : [u, at + d]));
        const space = spaces.find((r) => sides.every(([x, z]) => r.parts.some((p) => polygonHolds(p, x, z))));
        if (space && !(low === '206' && space.type === 'steps')) crossed.push(`${axis} ${String(at)} at ${u.toFixed(1)} (${low}|${high}) through ${space.name ?? space.type}`);
      }
    }
    expect(crossed).toEqual([]);
  });

  describe('in the building', () => {
    const probe = new Probe(new Timeline(SEQUENCE.filter((s) => !s.id.startsWith(GALLERY_STEP_PREFIX))));

    it('stands no wall in a window', () => {
      const glazed: string[] = [];
      for (const [axis, at, from, to, low, high, , , , doors] of PARTITIONS) {
        const floor = Math.min(...[low, high].flatMap((name) => BUILT.get(name)?.floor ?? []));
        for (const y of [1.3, 2.2]) {
          const met = axis === 'x' ? probe.cast(at, floor + y, from + 0.05, 'z', 1, to - from - 0.1) : probe.cast(from + 0.05, floor + y, at, 'x', 1, to - from - 0.1);
          if (met?.glass === true && !doors.some(([a, b]) => from + met.far > a - 0.05 && from + met.far < b + 0.05)) glazed.push(`${axis} ${String(at)} ${String(from)}..${String(to)} (${low}|${high}): ${met.name}`);
        }
      }
      expect(glazed).toEqual([]);
    });

    it('opens the floor map’s doors between its rooms', () => {
      const all = galleries();
      const [open, shut] = [new Set<string>(), new Set<string>()];
      for (const map of Object.values(FLOOR_MAPS)) {
        for (const { type, points } of map.lines) {
          if (type !== 'door') continue;
          for (let i = 0; i + 3 < points.length; i += 2) {
            const [ax = 0, az = 0, bx = 0, bz = 0] = points.slice(i, i + 4);
            const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
            if (Math.hypot(bx - ax, bz - az) < 0.75 || Math.min(Math.abs(bx - ax), Math.abs(bz - az)) > 0.3) continue;
            const place = (t: number, d: number): [number, number] => (alongX ? [ax + t * (bx - ax), az + d] : [ax + d, az + t * (bz - az)]);
            const beside = (side: number): string | undefined => [0.7, 1.2, 1.8].flatMap((d) => all.find((g) => g.floor === map.floor && inside(g, ...place(0.5, side * d))) ?? [])[0]?.number;
            const [one, other] = [BUILT.get(beside(-1) ?? ''), BUILT.get(beside(1) ?? '')];
            if (!one || !other || one === other || Math.abs(one.floor - other.floor) > 0.3) continue;
            const free = [0.3, 0.4, 0.5, 0.6, 0.7].some((t) => ([1, -1] as const).every((sign) => {
              const [x, z] = place(t, -0.9 * sign);
              return probe.cast(x, one.floor + 1.1, z, alongX ? 'z' : 'x', sign, 1.8) === null;
            }));
            (free ? open : shut).add(`${one.name}|${other.name}`);
          }
        }
      }
      expect(open.size).toBeGreaterThan(250);
      expect([...shut].filter((pair) => !open.has(pair)).sort()).toEqual(Object.keys(SHUT).sort());
    });
  });

  it('leaves a clear crossing wherever two mapped openings meet at a partition end', () => {
    const probe = new Probe(new Timeline([galleryRoomsStep]));
    // The two ends of the opening between 166 and 164, and the west end between 912 and 911.
    // A jamb here would stand unsupported in the other passage.
    for (const [x, z, axis] of [[-119.31, -2.47, 'z'], [-119.31, 0.11, 'z'], [-97.29, -138.21, 'x']] as const) {
      for (const sign of [-1, 1] as const) {
        const hit = probe.cast(x - (axis === 'x' ? sign * 0.05 : 0), 4.11 + 1.1, z - (axis === 'z' ? sign * 0.05 : 0), axis, sign, 0.1);
        expect(hit, [x, z, sign].join(', ')).toBeNull();
      }
    }
  });

  it('carries floor and soffit round the Roman court and through the opening between 451 and 453', () => {
    const probe = new Probe(new Timeline([galleryRoomsStep]));
    // The 23 cm strips at the turns in rooms 454 and 455, and the 27 cm return in the doorway.
    for (const [x, z] of [[-132.3, -27.33], [-132.3, -6.4], [-105.33, -25.65]] as const) {
      expect(probe.cast(x, 14.608, z, 'y', -1, 1.1)?.far, String([x, z])).toBeCloseTo(1, 4);
      expect(probe.cast(x, 14.608, z, 'y', 1, 4), String([x, z])).not.toBeNull();
    }
    // At the west casing, the last 12 mm back to the adjoining wall must also be solid.
    expect(probe.cast(-106.274, 15.2, -26.812, 'z', 1, 1.1)?.far).toBeCloseTo(1, 4);
    for (const x of [-106.26, -106.1, -105.33, -104.6]) {
      for (const sign of [-1, 1] as const) {
        const z = -25.65 - sign * 0.6;
        for (const y of [13.8, 15.2, 16.1]) expect(probe.cast(x, y, z, 'z', sign, 1.2)).toBeNull();
        expect(probe.cast(x, 17.2, z, 'z', sign, 1.2)).not.toBeNull();
      }
    }
  });

  it('leaves each room a way in', () => {
    const entered = new Set<string>();
    for (const [, , , , low, high, , , , doors] of PARTITIONS) if (doors.length > 0) entered.add(low).add(high);
    for (const [, , , , , name, holes] of LININGS) if (holes.some((h) => shown(h) && h[2] < 0.3)) entered.add(name);
    // A side with no wall, where the room goes on into the next, and not only into another part of its own.
    for (const [name, , parts] of ROOMS) {
      for (const [x0, z0, x1, z1, , sides] of parts) {
        const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
        const past = [[x0 - 0.2, z], [x, z0 - 0.2], [x1 + 0.2, z], [x, z1 + 0.2]] as const;
        if (past.some(([u, v], i) => sides[i] === -1 && !parts.some((p) => u > p[0] && u < p[2] && v > p[1] && v < p[3]))) entered.add(name);
      }
    }
    expect([...BUILT.keys()].filter((name) => !entered.has(name))).toEqual([]);
  });

  it('keeps to its share', () => {
    const { triangles, meshes, pieces } = new Timeline([galleryRoomsStep, galleryFittingsStep]).stats();
    expect(meshes).toBeLessThanOrEqual(9);
    expect(triangles).toBeLessThanOrEqual(35_000);
    expect(pieces).toBeLessThanOrEqual(11_000);
  });
});
