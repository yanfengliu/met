/**
 * Chapter `site`: East Drive, the park's paths and the 86th Street transverse road (history.md section 1, `site-park-paths`).
 * Centrelines are OpenStreetMap ways (exterior.md [S1]; extract of 2026-10-11) converted to the world frame and rounded to 1 m; widths are estimates (E)
 * from the 2018 orthophoto ([S5]). Each class of path is one draped strip lying just above the park's terrain, broken wherever it leaves the park.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { StepDef } from '../../build/types.js';
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../frame.js';
import { MeshBuilder, sheet } from '../lib/index.js';
import { insideFootprint } from './footprint.js';
import type { Point } from './footprint.js';
import { DRIVE_LIFT, PARK_EDGE_Z, terrainY, zoneAt } from './ground.js';
import { EAST_DRIVE, EAST_DRIVE_WIDTH, FOOTPATHS, FOOTPATH_WIDTH, NEEDLE, ROAD_KERB, TRANSVERSE, TRANSVERSE_KERB, TRANSVERSE_WIDTH } from './path-lines.js';
import { DRIVE_ALONG } from '../../planting/land-material.js';
import { siteMaterials } from './materials.js';

type Line = readonly Point[];

export { EAST_DRIVE, FOOTPATHS, TRANSVERSE };

/** Ways lie this far above the park's terrain, clear of its 2.5 m facets, and the drives a little over the footpaths that run into them. */
const LIFT = { path: 0.045, drive: DRIVE_LIFT } as const;
/** Strips are cut at most this fine along and across, metres, so they follow the terrain. */
const SAMPLE = 2;
/** A row across a way is left out where all of it lies this near the straight strip between the rows beside it, metres, up and down and in plan: under a pixel for whoever walks there. */
const NEAR = 0.002;
/** At most this many rows are left out in turn. */
const MOST = 7;
/** Past its edge a way dips under the ground within this far, metres, so that no step shows there. */
const DIP = { out: 0.4, down: 0.03 } as const;

const onPark = (x: number, z: number): boolean => !insideFootprint(x, z) && zoneAt(x, z) === 'park';
/** The nearest point of the site's part of the park, which the strips end on: the ground beyond carries them on (src/planting/land-ground.ts), or the avenue's sidewalk. */
const within = ([x, z]: Point): Point => [Math.min(SITE_MAX_X, Math.max(SITE_MIN_X, x)), Math.min(PARK_EDGE_Z - 0.001, Math.max(SITE_MIN_Z, z))];

/** Points of a polyline resampled every SAMPLE metres or less. */
function resample(line: Line): Point[] {
  const out: Point[] = [];
  for (let k = 1; k < line.length; k += 1) {
    const a = line[k - 1] ?? [0, 0];
    const b = line[k] ?? a;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SAMPLE));
    for (let s = k === 1 ? 0 : 1; s <= n; s += 1) out.push([a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]);
  }
  return out;
}

/**
 * Appends a draped strip of `width` along each line to `builder`, broken where it leaves the park. Its `uv` is metres from the strip's middle, to the left of
 * someone who walks along it, and `kind`, by which the asphalt draws the road's lines (src/planting/land-material.ts); East Drive's grows along it.
 */
function strips(builder: MeshBuilder, lines: readonly Line[], width: number, lift: number, kind: number): void {
  const half = width / 2;
  const cuts = Math.ceil(width / (1.25 * SAMPLE));
  const offsets = [half + DIP.out, ...Array.from({ length: cuts + 1 }, (_, c) => half * (1 - (2 * c) / cuts)), -half - DIP.out];
  const across = offsets.length - 1;
  const height = (x: number, z: number, n: number): number => terrainY('park', x, z) + (n === 0 || n === across ? -DIP.down : lift);
  for (const line of lines) {
    const pts = resample(line);
    // Points across the way at each sample, held to the site; two neighbouring rows join when all of both lie on the park.
    const rows = pts.map((p, k) => {
      const before = pts[Math.max(0, k - 1)] ?? p;
      const after = pts[Math.min(pts.length - 1, k + 1)] ?? p;
      const len = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
      const n: Point = [-(after[1] - before[1]) / len, (after[0] - before[0]) / len];
      const free = offsets.map((o): Point => [p[0] + n[0] * o, p[1] + n[1] * o]);
      const points = free.map(within);
      const [x, z] = within(p);
      // Any of the row on the site keeps it, so the way reaches the site's edge at both its sides, however it meets it.
      const own = points.filter(([u, v], i) => u === free[i]?.[0] && v === free[i][1]).length;
      const ok = points.every((q) => onPark(q[0], q[1])) && onPark(x, z);
      return { points, levels: ok ? points.map(([u, v], i) => height(u, v, i)) : [], off: points.map((q) => (p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1]), inside: own > 0, ok, plain: ok && own === points.length };
    });
    type Row = (typeof rows)[number];
    /** Whether `row` lies on the straight strip from `a` to `b`, near enough. */
    const between = (row: Row, a: Row, b: Row): boolean =>
      row.points.every(([x, z], n) => {
        const [[ax, az], [bx, bz]] = [a.points[n] ?? [0, 0], b.points[n] ?? [0, 0]];
        const [dx, dz] = [bx - ax, bz - az];
        const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
        const [low = 0, high = 0, own = 0] = [a.levels[n], b.levels[n], row.levels[n]];
        return Math.abs(own - low - (high - low) * t) < NEAR && Math.abs((x - ax) * dz - (z - az) * dx) < NEAR * Math.hypot(dx, dz);
      });
    /** The row that follows the k-th: the last one so far on that all between can be left out. */
    const after = (k: number): number => {
      const from = rows[k];
      let next = k + 1;
      if (from?.plain !== true) return next;
      for (let m = k + 2; m <= k + 1 + MOST; m += 1) {
        const to = rows[m];
        if (to?.plain !== true || rows[m - 1]?.plain !== true) break;
        if (rows.slice(k + 1, m).every((row) => between(row, from, to))) next = m;
      }
      return next;
    };
    let gone = 0;
    const along = pts.map((p, k) => (gone += Math.hypot(p[0] - (pts[k - 1] ?? p)[0], p[1] - (pts[k - 1] ?? p)[1])));
    const ids = new Map<number, readonly number[]>();
    const vertices = (k: number): readonly number[] => {
      let v = ids.get(k);
      if (v === undefined) {
        const row = rows[k];
        v = (row?.points ?? []).map(([x, z], n) => builder.vertex(x, row?.levels[n] ?? 0, z, 0, 1, 0, row?.off[n] ?? 0, kind + (kind === 1 ? (along[k] ?? 0) / DRIVE_ALONG : 0)));
        ids.set(k, v);
      }
      return v;
    };
    for (let from = 0, k = after(0); k < rows.length; from = k, k = after(k)) {
      const [last, next] = [rows[from], rows[k]];
      if (last === undefined || next === undefined || !last.ok || !next.ok || !(last.inside || next.inside)) continue;
      const [before, here] = [vertices(from), vertices(k)];
      // Quads from the previous row of points to this one, facing up; none where the site's edge has pressed one flat.
      for (let n = 0; n < across; n += 1) {
        const [a, b, c, d] = [last.points[n] ?? [0, 0], next.points[n] ?? [0, 0], next.points[n + 1] ?? [0, 0], last.points[n + 1] ?? [0, 0]];
        if (Math.abs((c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0])) > 0.01) builder.quad(before[n] ?? 0, here[n] ?? 0, here[n + 1] ?? 0, before[n + 1] ?? 0);
      }
    }
  }
}

/** A draped round of paving, or an octagon whose corners are `radius` from its middle, the first of them `turn` radians from +X toward +Z. */
function round(builder: MeshBuilder, x: number, z: number, radius: number, lift: number, turn: number | null = null): void {
  const [rings, sectors] = [Math.ceil(radius / 1.4), turn === null ? 36 : 40];
  const at = (r: number, s: number): number => {
    const a = (s * 2 * Math.PI) / sectors + (turn ?? 0);
    const rim = turn === null ? radius : (radius * Math.cos(Math.PI / 8)) / Math.cos(((s % 5) / 5 - 0.5) * (Math.PI / 4));
    const out = r > rings ? rim + DIP.out : (rim * r) / rings;
    const [px, pz] = [x + out * Math.cos(a), z + out * Math.sin(a)];
    return builder.vertex(px, terrainY('park', px, pz) + (r > rings ? -DIP.down : lift), pz, 0, 1, 0);
  };
  const middle = at(0, 0);
  const rows = Array.from({ length: rings + 1 }, (_, r) => Array.from({ length: sectors }, (__, s) => at(r + 1, s)));
  rows.forEach((row, r) => {
    row.forEach((a, s) => {
      const b = row[(s + 1) % sectors] ?? a;
      const inner = rows[r - 1];
      if (inner === undefined) builder.triangle(middle, b, a);
      else builder.quad(inner[s] ?? 0, inner[(s + 1) % sectors] ?? 0, b, a);
    });
  });
}

function strip(lines: readonly Line[], width: number, lift: number, kind = 0): MeshBuilder {
  const builder = new MeshBuilder();
  strips(builder, lines, width, lift, kind);
  return builder;
}

/** The footpaths, each with round ends, so that two which meet at an angle leave no notch between them, and the Needle's terrace. */
function footpaths(): MeshBuilder {
  const builder = strip(FOOTPATHS, FOOTPATH_WIDTH, LIFT.path);
  const half = FOOTPATH_WIDTH / 2;
  const ends = new Map(FOOTPATHS.flatMap((line) => [line[0], line[line.length - 1]]).flatMap((p) => (p === undefined ? [] : [[p.join(), p] as const])));
  for (const [x, z] of ends.values()) {
    const rim = Array.from({ length: 12 }, (_, k): Point => [x + (half + DIP.out) * Math.cos((k * Math.PI) / 6), z + (half + DIP.out) * Math.sin((k * Math.PI) / 6)]);
    if (rim.every((p) => onPark(...p) && within(p).every((v, i) => v === p[i]))) round(builder, x, z, half, LIFT.path);
  }
  round(builder, NEEDLE.x, NEEDLE.z, NEEDLE.terrace, LIFT.path + 0.01, NEEDLE.turn);
  return builder;
}

function laid(builder: MeshBuilder): BufferGeometry {
  const geometry = builder.build();
  geometry.computeVertexNormals();
  return sheet(geometry);
}

/**
 * The kerb between the transverse and its footway, its top 14 cm over the road (E): one run mitred at each bend, whole, since a floor's plan leaves only
 * pieces as wide as the ground in place (src/viewer/floor-view.ts).
 */
function kerb(): BufferGeometry {
  const builder = new MeshBuilder();
  const rows = TRANSVERSE_KERB.map((p, k) => {
    const [a, b] = [TRANSVERSE_KERB[k - 1] ?? p, TRANSVERSE_KERB[k + 1] ?? p];
    const sides = [[a, p], [p, b]].flatMap(([u, v]) => {
      const [dx, dz] = [(v?.[0] ?? 0) - (u?.[0] ?? 0), (v?.[1] ?? 0) - (u?.[1] ?? 0)];
      const long = Math.hypot(dx, dz);
      return long > 0 ? [new Vector3(-dz / long, 0, dx / long)] : [];
    });
    const [first, last] = [sides[0] ?? new Vector3(), sides[sides.length - 1] ?? new Vector3()];
    const mitre = first.clone().add(last).normalize();
    const out = mitre.multiplyScalar(ROAD_KERB / 2 / mitre.dot(first));
    const top = terrainY('park', ...p) + LIFT.drive + 0.14;
    const at = (side: number, y: number): Vector3 => new Vector3(p[0] + side * out.x, y, p[1] + side * out.z);
    return [at(1, top), at(-1, top), at(-1, top - 0.5), at(1, top - 0.5)] as const;
  });
  rows.forEach((here, k) => {
    const next = rows[k + 1];
    if (next === undefined) return;
    for (let n = 0; n < 4; n += 1) builder.polygon([next[n] ?? new Vector3(), next[(n + 1) % 4] ?? new Vector3(), here[(n + 1) % 4] ?? new Vector3(), here[n] ?? new Vector3()]);
  });
  const [head, foot] = [rows[0], rows[rows.length - 1]];
  if (head !== undefined && foot !== undefined) {
    builder.polygon([...head]);
    builder.polygon([...foot].reverse());
  }
  return builder.build();
}

const IDENTITY = new Matrix4();

export const pathsStep: StepDef = {
  id: 'site-park-paths',
  chapter: 'site',
  title: 'Lay East Drive and the park paths',
  detail: 'East Drive curves round the west side; asphalt paths cross the lawns, and the 86th Street transverse leaves the avenue at 84th Street.',
  build(kit) {
    kit.add(laid(strip([EAST_DRIVE], EAST_DRIVE_WIDTH, LIFT.drive, 1)), siteMaterials.asphalt, IDENTITY);
    kit.add(laid(strip([TRANSVERSE], TRANSVERSE_WIDTH, LIFT.drive, 2)), siteMaterials.asphalt, IDENTITY);
    kit.add(kerb(), siteMaterials.granite, IDENTITY);
    kit.add(laid(footpaths()), siteMaterials.pathAsphalt, IDENTITY);
  },
};
