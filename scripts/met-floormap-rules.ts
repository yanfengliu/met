/**
 * The floor map's rules (scripts/met-floormap.ts): where its tiles lie, how a tile pixel becomes a point of the world frame, how each feature is kept, and
 * the generated source. Pure: it reads decoded tiles and returns data and text, so `scripts/met-floormap.test.ts` runs it without the network.
 * The transform is docs/research/surroundings.md [T1] (exterior.md [F1], [F2]): WGS84 to ECEF, east and north in the tangent plane at 40.7794 N 73.9632 W,
 * shifted to the origin and turned by the grid bearing. It needs no shift of its own: gallery 549 comes out at X −66.19..−61.47, Z −126.35..−64.80, where
 * docs/research/interior.md has X −66.16..−61.42 and, less its 3.1 m, Z −126.35..−64.81 (2026-12-09).
 */
import type { FloorMap, MapFloorId, MapLine, MapPolygon, MapRoom } from '../src/model/galleries/types.js';
import type { TileFeature, TileLayer } from './met-floormap-mvt.js';

/** The frame's constants the transform needs (src/model/frame.ts; the script loads that file and passes them, since a script imports only types from src/). */
export interface FrameConstants {
  readonly GRID_BEARING_DEG: number;
  readonly ORIGIN_LAT: number;
  readonly ORIGIN_LON: number;
}

/** The map's floors the model builds, by the map's `floor_name` (docs/research/interior.md: map floors G, 1, 1M, 2, 3, 4, 5). */
export const FLOORS: Readonly<Record<string, MapFloorId>> = { 'Floor G': 'G', 'Floor 1': '1', 'Floor 1M': '1M', 'Floor 2': '2' };

/** Zoom 16: two tiles cover the building, each pixel about 11 cm (a tile's 4096 pixels over about 460 m), well inside the map's own ±1 m. */
export const ZOOM = 16;
export const TILES: readonly { readonly x: number; readonly y: number }[] = [
  { x: 19303, y: 24623 },
  { x: 19303, y: 24624 },
];
export const tileUrl = (t: { readonly x: number; readonly y: number }): string => `https://prod.cdn.livingmap.com/tiles/the_met/${String(ZOOM)}/${String(t.x)}/${String(t.y)}.pbf`;

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
/** [T1] step 3: the tangent plane's point. */
const TANGENT_LAT = 40.7794;
const TANGENT_LON = -73.9632;
const rad = (deg: number): number => (deg * Math.PI) / 180;

function ecef(lat: number, lon: number): [number, number, number] {
  const p = rad(lat);
  const l = rad(lon);
  const n = A / Math.sqrt(1 - E2 * Math.sin(p) ** 2);
  return [n * Math.cos(p) * Math.cos(l), n * Math.cos(p) * Math.sin(l), n * (1 - E2) * Math.sin(p)];
}

const T0 = ecef(TANGENT_LAT, TANGENT_LON);

/** [T1] steps 2 and 3: east and north of the tangent point, metres. */
export function eastNorth(lat: number, lon: number): [number, number] {
  const [x, y, z] = ecef(lat, lon);
  const dx = x - T0[0];
  const dy = y - T0[1];
  const dz = z - T0[2];
  const p0 = rad(TANGENT_LAT);
  const l0 = rad(TANGENT_LON);
  const e = -Math.sin(l0) * dx + Math.cos(l0) * dy;
  const n = -Math.sin(p0) * Math.cos(l0) * dx - Math.sin(p0) * Math.sin(l0) * dy + Math.cos(p0) * dz;
  return [e, n];
}

/** [T1] steps 2 to 5: a WGS84 point as the world frame's X (north up Fifth Avenue) and Z (east toward it), metres. */
export function worldTransform(frame: FrameConstants): (lat: number, lon: number) => [number, number] {
  const origin = eastNorth(frame.ORIGIN_LAT, frame.ORIGIN_LON);
  const theta = rad(frame.GRID_BEARING_DEG);
  return (lat, lon) => {
    const [e, n] = eastNorth(lat, lon);
    const de = e - origin[0];
    const dn = n - origin[1];
    return [de * Math.sin(theta) + dn * Math.cos(theta), de * Math.cos(theta) - dn * Math.sin(theta)];
  };
}

/** A tile pixel as WGS84 latitude and longitude (Web Mercator, the tiles' projection). */
export function lonLatOf(z: number, tx: number, ty: number, px: number, py: number, extent: number): [number, number] {
  const n = 2 ** z;
  const lon = ((tx + px / extent) / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (ty + py / extent)) / n))) * 180) / Math.PI;
  return [lat, lon];
}

type P = readonly [number, number];

/** A closed ring clipped to the square [0, e]² (Sutherland–Hodgman, one side at a time): a tile's own pixels, not its buffer, which its neighbour holds. */
export function clipRing(ring: readonly P[], e: number): P[] {
  let pts: P[] = [...ring];
  const sides: ((p: P) => number)[] = [(p) => p[0], (p) => e - p[0], (p) => p[1], (p) => e - p[1]];
  for (const inside of sides) {
    if (pts.length === 0) break;
    const out: P[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i] as P;
      const b = pts[(i + 1) % pts.length] as P;
      const da = inside(a);
      const db = inside(b);
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    }
    pts = out;
  }
  return pts;
}

/** An open line clipped to the square [0, e]² (Liang–Barsky per segment): the pieces inside, each with at least two points. */
export function clipLine(line: readonly P[], e: number): P[][] {
  const pieces: P[][] = [];
  let cur: P[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i] as P;
    const b = line[i + 1] as P;
    let t0 = 0;
    let t1 = 1;
    const d = [b[0] - a[0], b[1] - a[1]] as const;
    const tests: [number, number][] = [
      [-d[0], a[0]],
      [d[0], e - a[0]],
      [-d[1], a[1]],
      [d[1], e - a[1]],
    ];
    let keep = true;
    for (const [p, q] of tests) {
      if (p === 0) {
        if (q < 0) keep = false;
      } else {
        const r = q / p;
        if (p < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
      }
    }
    if (!keep || t0 > t1) {
      if (cur.length > 1) pieces.push(cur);
      cur = [];
      continue;
    }
    const s: P = [a[0] + t0 * d[0], a[1] + t0 * d[1]];
    const f: P = [a[0] + t1 * d[0], a[1] + t1 * d[1]];
    if (cur.length === 0 || t0 > 0) {
      if (cur.length > 1) pieces.push(cur);
      cur = [s];
    }
    cur.push(f);
    if (t1 < 1) {
      pieces.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) pieces.push(cur);
  return pieces;
}

/** Twice the signed area of a ring (shoelace). */
export function signedArea2(ring: readonly P[]): number {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as P;
    const b = ring[(i + 1) % ring.length] as P;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s;
}

const cm = (v: number): number => Math.round(v * 100) / 100;

/** Points rounded to the centimetre, repeats and points on a straight run dropped (a clip leaves both). */
function tidy(points: readonly P[], closed: boolean): P[] {
  const r: P[] = [];
  for (const p of points) {
    const q: P = [cm(p[0]), cm(p[1])];
    const last = r[r.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) r.push(q);
  }
  if (closed && r.length > 1) {
    const f = r[0] as P;
    const l = r[r.length - 1] as P;
    if (f[0] === l[0] && f[1] === l[1]) r.pop();
  }
  if (!closed) return r;
  let changed = true;
  while (changed && r.length > 3) {
    changed = false;
    for (let i = 0; i < r.length; i++) {
      const a = r[(i + r.length - 1) % r.length] as P;
      const b = r[i] as P;
      const c = r[(i + 1) % r.length] as P;
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(cross) < 1e-4) {
        r.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return r;
}

const flat = (ring: readonly P[]): number[] => ring.flatMap((p) => [p[0], p[1]]);

/** One tile's decoded layers, with where the tile lies. */
export interface SourceTile {
  readonly x: number;
  readonly y: number;
  readonly layers: readonly TileLayer[];
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

/** A polygon feature's rings, clipped to its tile and turned into the world, as outer rings each with its holes (MVT 4.3.4.4: an outer ring, then its holes). */
function polygonsOf(f: TileFeature, tile: SourceTile, extent: number, worldOf: (lat: number, lon: number) => [number, number]): MapPolygon[] {
  const toWorld = (p: P): P => worldOf(...lonLatOf(ZOOM, tile.x, tile.y, p[0], p[1], extent));
  const out: { outer: P[]; holes: P[][] }[] = [];
  // The outer ring the holes that follow belong to, or null where the clip left nothing of it (its holes then go with it).
  let current: { outer: P[]; holes: P[][] } | null = null;
  for (const ring of f.rings) {
    // In tile pixels (y down) an outer ring has a positive shoelace area by the spec's reckoning, a hole a negative one.
    const isOuter = signedArea2(ring) > 0;
    const clipped = tidy(clipRing(ring, extent).map(toWorld), true);
    const kept = clipped.length >= 3 && Math.abs(signedArea2(clipped)) >= 2e-4;
    if (isOuter) current = null;
    if (!kept) continue;
    // In the world's X, Z an outer ring is kept with a positive shoelace area in (X, Z), a hole with a negative one.
    const area = signedArea2(clipped);
    if (isOuter) {
      current = { outer: area > 0 ? clipped : clipped.reverse(), holes: [] };
      out.push(current);
    } else current?.holes.push(area < 0 ? clipped : clipped.reverse());
  }
  return out.map((p) => ({ outer: flat(p.outer), holes: p.holes.map(flat) }));
}

/** Every floor's rooms, columns and lines from the decoded tiles, each feature's pieces in both tiles joined by its `uid`. */
export function buildFloorMaps(tiles: readonly SourceTile[], frame: FrameConstants): Record<MapFloorId, FloorMap> {
  const worldOf = worldTransform(frame);
  const rooms = new Map<string, MapRoom & { parts: MapPolygon[] }>();
  const maps: Record<MapFloorId, { rooms: MapRoom[]; lines: MapLine[] }> = { G: { rooms: [], lines: [] }, '1': { rooms: [], lines: [] }, '1M': { rooms: [], lines: [] }, '2': { rooms: [], lines: [] } };
  for (const tile of tiles) {
    for (const layer of tile.layers) {
      if (layer.name !== 'indoor') continue;
      for (const f of layer.features) {
        const floor = FLOORS[String(f.props['floor_name'])];
        if (!floor) continue;
        const category = String(f.props['category'] ?? '');
        const type = String(f.props['type'] ?? '');
        if (category === 'living_map' || category === 'route') continue;
        if (f.type === 3) {
          const parts = polygonsOf(f, tile, layer.extent, worldOf);
          if (parts.length === 0) continue;
          const key = `${floor}:${String(f.props['uid'] ?? f.id)}`;
          const known = rooms.get(key);
          if (known) known.parts.push(...parts);
          else {
            const room = { category, type, name: str(f.props['name']), title: str(f.props['popup_header']), parts };
            rooms.set(key, room);
            maps[floor].rooms.push(room);
          }
        } else if (f.type === 2) {
          const toWorld = (p: P): P => worldOf(...lonLatOf(ZOOM, tile.x, tile.y, p[0], p[1], layer.extent));
          for (const line of f.rings) {
            for (const piece of clipLine(line, layer.extent)) {
              const pts = tidy(piece.map(toWorld), false);
              if (pts.length > 1) maps[floor].lines.push({ type, points: flat(pts) });
            }
          }
        }
      }
    }
  }
  const order = (a: MapRoom, b: MapRoom): number => `${a.type}:${a.name ?? ''}`.localeCompare(`${b.type}:${b.name ?? ''}`) || (a.parts[0]?.outer[0] ?? 0) - (b.parts[0]?.outer[0] ?? 0) || (a.parts[0]?.outer[1] ?? 0) - (b.parts[0]?.outer[1] ?? 0);
  const lineOrder = (a: MapLine, b: MapLine): number => a.type.localeCompare(b.type) || (a.points[0] ?? 0) - (b.points[0] ?? 0) || (a.points[1] ?? 0) - (b.points[1] ?? 0);
  const result = {} as Record<MapFloorId, FloorMap>;
  for (const floor of Object.values(FLOORS)) {
    const m = maps[floor];
    for (const r of m.rooms) (r.parts as MapPolygon[]).sort((a, b) => (a.outer[0] ?? 0) - (b.outer[0] ?? 0) || (a.outer[1] ?? 0) - (b.outer[1] ?? 0));
    result[floor] = { floor, rooms: [...m.rooms].sort(order), lines: [...m.lines].sort(lineOrder) };
  }
  return result;
}

/** Where the generated data came from, written into each file's header. */
export interface Provenance {
  readonly fetched: string;
  readonly tiles: readonly { readonly url: string; readonly sha256: string }[];
}

const num = (v: number): string => (Object.is(v, -0) ? '0' : String(v));
const nums = (a: readonly number[]): string => `[${a.map(num).join(',')}]`;

/** The source of one floor's generated file: deterministic, one room or line a line. */
export function renderFloorMap(map: FloorMap, provenance: Provenance): string {
  const head = [
    '// Generated by scripts/met-floormap.ts from The Met\u2019s floor map (docs/research/interior.md, Plan source; docs/research/galleries.md). Do not edit.',
    `// Fetched ${provenance.fetched}: ${provenance.tiles.map((t) => `${t.url} sha256 ${t.sha256}`).join('; ')}.`,
    '// Points are world X, Z in metres (src/model/frame.ts), flat [x0, z0, x1, z1, ...]; an outer ring has a positive shoelace area in (X, Z), a hole a negative one.',
    "import type { FloorMap } from './types.js';",
    '',
    `export const FLOOR_MAP_${map.floor}: FloorMap = {`,
    `  floor: ${JSON.stringify(map.floor)},`,
    '  rooms: [',
  ];
  const rooms = map.rooms.map(
    (r) =>
      `{ category: ${JSON.stringify(r.category)}, type: ${JSON.stringify(r.type)}, name: ${JSON.stringify(r.name)}, title: ${JSON.stringify(r.title)}, parts: [${r.parts
        .map((p) => `{ outer: ${nums(p.outer)}, holes: [${p.holes.map(nums).join(', ')}] }`)
        .join(', ')}] },`,
  );
  const lines = map.lines.map((l) => `{ type: ${JSON.stringify(l.type)}, points: ${nums(l.points)} },`);
  return [...head, ...packed(rooms), '  ],', '  lines: [', ...packed(lines), '  ],', '};', ''].join('\n');
}

/** Records packed several to a line, each line up to about `PACK` characters (a longer record has its own), so a floor's thousands of records keep the file
 * under the 500 lines src/repo-conventions.test.ts allows. */
const PACK = 2000;
function packed(records: readonly string[]): string[] {
  const out: string[] = [];
  let line = '';
  for (const r of records) {
    if (line.length > 0 && line.length + r.length + 1 > PACK) {
      out.push(`    ${line}`);
      line = '';
    }
    line = line.length > 0 ? `${line} ${r}` : r;
  }
  if (line.length > 0) out.push(`    ${line}`);
  return out;
}
