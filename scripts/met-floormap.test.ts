/**
 * The floor map's script (scripts/met-floormap.ts) without the network: the tile decoder on tiles this file encodes by hand, the transform against the
 * points docs/research/surroundings.md [T2] checks, the clips, and the build on two made-up tiles whose room runs across both.
 * Bounds: the encoder here writes what the decoder reads (MVT 2.1's layers, features, keys, values and commands); a real tile's extras are not tested here,
 * and src/model/galleries/floormap.test.ts holds the generated data.
 */
import { describe, expect, it } from 'vitest';

import * as frame from '../src/model/frame.js';
import { decodeTile, geometry } from './met-floormap-mvt.js';
import { buildFloorMaps, clipLine, clipRing, lonLatOf, renderFloorMap, signedArea2, worldTransform, ZOOM } from './met-floormap-rules.js';
import type { SourceTile } from './met-floormap-rules.js';

// --- A minimal protobuf writer for the fixtures -------------------------------------------------------------------------------------------------------
const varint = (n: number): number[] => {
  const out: number[] = [];
  let v = n;
  while (v >= 0x80) {
    out.push((v % 0x80) | 0x80);
    v = Math.floor(v / 0x80);
  }
  out.push(v);
  return out;
};
const key = (field: number, wire: number): number[] => varint(field * 8 + wire);
const bytes = (field: number, b: readonly number[]): number[] => [...key(field, 2), ...varint(b.length), ...b];
const int = (field: number, n: number): number[] => [...key(field, 0), ...varint(n)];
const text = (field: number, s: string): number[] => bytes(field, [...new TextEncoder().encode(s)]);
const zz = (n: number): number => (n >= 0 ? n * 2 : -n * 2 - 1);

/** Geometry commands for rings: a move-to and line-tos per ring, a close-path for a polygon. */
function commands(rings: readonly (readonly (readonly [number, number])[])[], closed: boolean): number[] {
  const out: number[] = [];
  let x = 0;
  let y = 0;
  for (const ring of rings) {
    const [first, ...rest] = ring;
    if (!first) continue;
    out.push(1 | (1 << 3), zz(first[0] - x), zz(first[1] - y));
    [x, y] = first;
    out.push(2 | (rest.length << 3));
    for (const p of rest) {
      out.push(zz(p[0] - x), zz(p[1] - y));
      [x, y] = p;
    }
    if (closed) out.push(7 | (1 << 3));
  }
  return out;
}

interface FixtureFeature {
  readonly type: 2 | 3;
  readonly props: Record<string, string | number>;
  readonly rings: readonly (readonly (readonly [number, number])[])[];
}

function encodeTile(layer: string, features: readonly FixtureFeature[], extent = 4096): Uint8Array {
  const keys: string[] = [];
  const values: (string | number)[] = [];
  const index = <T>(list: T[], v: T): number => {
    const i = list.indexOf(v);
    if (i >= 0) return i;
    list.push(v);
    return list.length - 1;
  };
  const feats = features.map((f, i) => {
    const tags = Object.entries(f.props).flatMap(([k, v]) => [index(keys, k), index(values, v)]);
    return bytes(2, [...int(1, i + 1), ...bytes(2, tags.flatMap(varint)), ...int(3, f.type), ...bytes(4, commands(f.rings, f.type === 3).flatMap(varint))]);
  });
  const vals = values.map((v) => bytes(4, typeof v === 'string' ? text(1, v) : int(5, v)));
  const body = [...int(15, 2), ...text(1, layer), ...feats.flat(), ...keys.flatMap((k) => text(3, k)), ...vals.flat(), ...int(5, extent)];
  return new Uint8Array(bytes(3, body));
}

describe('the tile decoder', () => {
  it('reads layers, keys, values and the three geometry types back', () => {
    const tile = encodeTile('indoor', [
      { type: 3, props: { floor_name: 'Floor 1', type: 'gallery', name: '549', uid: 7 }, rings: [[[0, 0], [10, 0], [10, 10], [0, 10]]] },
      { type: 2, props: { floor_name: 'Floor 1', type: 'wall', uid: 8 }, rings: [[[5, 5], [-3, 40]]] },
    ]);
    const [layer] = decodeTile(tile);
    expect(layer?.name).toBe('indoor');
    expect(layer?.extent).toBe(4096);
    expect(layer?.features.map((f) => [f.id, f.type, f.props])).toEqual([
      [1, 3, { floor_name: 'Floor 1', type: 'gallery', name: '549', uid: 7 }],
      [2, 2, { floor_name: 'Floor 1', type: 'wall', uid: 8 }],
    ]);
    expect(layer?.features[0]?.rings).toEqual([[[0, 0], [10, 0], [10, 10], [0, 10]]]);
    expect(layer?.features[1]?.rings).toEqual([[[5, 5], [-3, 40]]]);
  });

  it('starts a new ring at each move-to, the cursor carried on from the last ring (MVT 4.3.1), and refuses a command it does not know', () => {
    expect(geometry([9, 2, 2, 10, 4, 4, 9, 0, 0, 10, 6, 6])).toEqual([
      [[1, 1], [3, 3]],
      [[3, 3], [6, 6]],
    ]);
    expect(() => geometry([3])).toThrow(/geometry command 3/);
  });
});

describe('the transform', () => {
  const worldOf = worldTransform(frame);
  it('puts the origin at (0, 0) and the south plaza fountain where docs/research/surroundings.md [T2] does', () => {
    const [x0, z0] = worldOf(frame.ORIGIN_LAT, frame.ORIGIN_LON);
    expect(Math.hypot(x0, z0)).toBeLessThan(1e-6);
    const [x, z] = worldOf(40.7787483, -73.9627574);
    expect(x).toBeCloseTo(-38.57, 1);
    expect(z).toBeCloseTo(13.28, 1);
  });

  it('turns a tile pixel into latitude and longitude by Web Mercator', () => {
    const [lat, lon] = lonLatOf(ZOOM, 19303, 24624, 0, 0, 4096);
    expect(lon).toBeCloseTo((19303 / 2 ** 16) * 360 - 180, 9);
    expect(lat).toBeGreaterThan(40.77);
    expect(lat).toBeLessThan(40.79);
  });
});

describe('the clips', () => {
  it('keeps the part of a ring inside the tile, its area exact', () => {
    const clipped = clipRing([[-10, 10], [20, 10], [20, 20], [-10, 20]], 4096);
    expect(Math.abs(signedArea2(clipped)) / 2).toBeCloseTo(200, 9);
    expect(clipped.every(([x]) => x >= 0)).toBe(true);
  });

  it('cuts a line where it leaves the tile and starts a piece where it comes back', () => {
    const pieces = clipLine([[10, 10], [10, -10], [20, -10], [20, 10]], 4096);
    expect(pieces).toEqual([
      [[10, 10], [10, 0]],
      [[20, 0], [20, 10]],
    ]);
  });
});

describe('the build', () => {
  // A room that runs across the seam of two tiles one above the other, each tile carrying it with 64 pixels of buffer, as the map's tiles do.
  const room = (y0: number, y1: number): FixtureFeature => ({ type: 3, props: { floor_name: 'Floor 2', category: 'room', type: 'gallery', name: '600', popup_header: 'Head', uid: 42 }, rings: [[[100, y0], [900, y0], [900, y1], [100, y1]], [[200, y0 + 10], [200, y0 + 20], [300, y0 + 20], [300, y0 + 10]]] });
  const north: SourceTile = { x: 19303, y: 24623, layers: decodeTile(encodeTile('indoor', [room(3900, 4096 + 64)])) };
  const south: SourceTile = { x: 19303, y: 24624, layers: decodeTile(encodeTile('indoor', [room(-64, 100), { type: 2, props: { floor_name: 'Floor 3', type: 'wall', uid: 9 }, rings: [[[0, 0], [5, 5]]] }])) };
  const maps = buildFloorMaps([north, south], frame);

  it('joins a room’s pieces in both tiles by its uid, without the buffer counted twice', () => {
    const rooms = maps['2'].rooms;
    expect(rooms).toHaveLength(1);
    const [only] = rooms;
    expect(only?.name).toBe('600');
    expect(only?.title).toBe('Head');
    expect(only?.parts).toHaveLength(2);
    const area = (ring: readonly number[]): number => {
      const pts: [number, number][] = [];
      for (let i = 0; i + 1 < ring.length; i += 2) pts.push([ring[i] ?? 0, ring[i + 1] ?? 0]);
      return signedArea2(pts) / 2;
    };
    for (const p of only?.parts ?? []) expect(area(p.outer)).toBeGreaterThan(0);
    // 800 × 296 pixels of room, a pixel about 11 cm on a side here: the parts' areas add up to the room's, not to its buffer too.
    const total = (only?.parts ?? []).reduce((s, p) => s + area(p.outer), 0);
    const [ax, az] = worldTransform(frame)(...lonLatOf(ZOOM, 19303, 24624, 0, 0, 4096));
    const [bx, bz] = worldTransform(frame)(...lonLatOf(ZOOM, 19303, 24624, 1, 0, 4096));
    const pixel = Math.hypot(bx - ax, bz - az);
    expect(total / (pixel * pixel)).toBeGreaterThan(800 * 296 * 0.97);
    expect(total / (pixel * pixel)).toBeLessThan(800 * 296 * 1.03);
    // The hole sits in the northern tile's part alone, wound the other way.
    const holes = (only?.parts ?? []).flatMap((p) => p.holes);
    expect(holes).toHaveLength(1);
    expect(area(holes[0] ?? [])).toBeLessThan(0);
  });

  it('leaves out the floors the model does not build, and writes the same text twice', () => {
    expect(maps['1'].lines).toHaveLength(0);
    const provenance = { fetched: '2026-12-10', tiles: [{ url: 'u', sha256: 's' }] };
    expect(renderFloorMap(maps['2'], provenance)).toBe(renderFloorMap(buildFloorMaps([north, south], frame)['2'], provenance));
    expect(renderFloorMap(maps['2'], provenance)).toContain('export const FLOOR_MAP_2: FloorMap');
  });
});
