/**
 * The floor map's galleries as generated (src/model/galleries/floormap-*.ts by scripts/met-floormap.ts; docs/design/spec.md, Galleries). Bounds:
 * - Every numbered gallery has an outline of at least 4 m²: parts, each with an outer ring of positive area and holes inside it, inside the building's outline (frame.ts
 *   `BUILDING_*`, the OpenStreetMap outline) within 2 m; the map's rooms sit about 1.2 m inside it (docs/research/interior.md, Plan source).
 * - Gallery 549 lies where docs/research/interior.md measured it from its own decode, within 0.1 m: the transform needs no shift.
 * - Every gallery the catalogue's placeholders name is a gallery of the map, so the collection and the rooms agree on their numbers.
 * - Galleries of one floor do not overlap: on a 0.5 m grid no point more than 0.3 m inside one gallery's outline is inside another's.
 * - Each floor keeps at least 90% of the numbered galleries the map drew on 2026-12-09 (G 4, 1 200, 1M 10, 2 207), so a regeneration that lost a tile
 *   or a floor fails; a gallery the map adds raises nothing.
 */
import { describe, expect, it } from 'vitest';

import { CATALOGUE } from '../collection/catalogue.js';
import { BUILDING_MAX_X, BUILDING_MAX_Z, BUILDING_MIN_X, BUILDING_MIN_Z } from '../frame.js';
import { FLOOR_MAPS, galleries, polygonHolds, ringArea, ringBox, ringHolds } from './index.js';
import type { MapFloorId, MapPolygon } from './index.js';

const ALL = galleries();

/** The distance from a point to a ring's nearest edge. */
function edgeDistance(ring: readonly number[], x: number, z: number): number {
  let best = Infinity;
  const n = ring.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = ring[2 * i] ?? 0;
    const az = ring[2 * i + 1] ?? 0;
    const bx = ring[2 * j] ?? 0;
    const bz = ring[2 * j + 1] ?? 0;
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return best;
}

const deepInside = (p: MapPolygon, x: number, z: number, margin: number): boolean =>
  polygonHolds(p, x, z) && edgeDistance(p.outer, x, z) > margin && p.holes.every((h) => edgeDistance(h, x, z) > margin);

describe('the floor map galleries', () => {
  it('keeps at least 90% of the numbered galleries of each floor the map drew on 2026-12-09', () => {
    const drawn: Record<MapFloorId, number> = { G: 4, '1': 200, '1M': 10, '2': 207 };
    for (const floor of Object.keys(drawn) as MapFloorId[]) {
      expect(ALL.filter((g) => g.floor === floor).length, `floor ${floor}`).toBeGreaterThanOrEqual(Math.floor(0.9 * drawn[floor]));
    }
  });

  it('gives every gallery an outline inside the building, its holes inside its outer rings', () => {
    for (const g of ALL) {
      expect(g.parts.length, `${g.floor} ${g.number}`).toBeGreaterThan(0);
      // A gallery is a room a person walks into; one part may be small, the corner of a room the tiles' slanted seam cuts off (725, 719, 752, 769).
      expect(g.parts.reduce((s, p) => s + ringArea(p.outer), 0), `${g.floor} ${g.number} area`).toBeGreaterThan(4);
      for (const p of g.parts) {
        expect(ringArea(p.outer), `${g.floor} ${g.number} part area`).toBeGreaterThan(0.01);
        const [minX, minZ, maxX, maxZ] = ringBox(p.outer);
        expect(minX, `${g.floor} ${g.number}`).toBeGreaterThan(BUILDING_MIN_X - 2);
        expect(maxX, `${g.floor} ${g.number}`).toBeLessThan(BUILDING_MAX_X + 2);
        expect(minZ, `${g.floor} ${g.number}`).toBeGreaterThan(BUILDING_MIN_Z - 2);
        expect(maxZ, `${g.floor} ${g.number}`).toBeLessThan(BUILDING_MAX_Z + 2);
        for (const h of p.holes) {
          for (let i = 0; i + 1 < h.length; i += 2) expect(ringHolds(p.outer, h[i] ?? 0, h[i + 1] ?? 0) || edgeDistance(p.outer, h[i] ?? 0, h[i + 1] ?? 0) < 0.05, `${g.floor} ${g.number} hole`).toBe(true);
        }
      }
    }
  });

  it('puts gallery 549 where docs/research/interior.md measured it, within 0.1 m', () => {
    const g549 = ALL.find((g) => g.floor === '1' && g.number === '549');
    expect(g549).toBeDefined();
    const boxes = (g549?.parts ?? []).map((p) => ringBox(p.outer));
    const box = [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
    // interior.md: X −66.16 to −61.42, Z −123.25 to −61.71 in the map's frame, 3.1 m +Z of the world's.
    const expected = [-66.16, -123.25 - 3.1, -61.42, -61.71 - 3.1];
    box.forEach((v, i) => {
      expect(Math.abs(v - (expected[i] ?? 0)), `549 box ${String(i)}`).toBeLessThan(0.1);
    });
  });

  it('holds every gallery the catalogue names', () => {
    const numbers = new Set(ALL.map((g) => g.number));
    const named = new Set(CATALOGUE.map((e) => e.gallery));
    expect(named.size).toBeGreaterThan(0);
    for (const n of named) expect(numbers.has(n), `gallery ${n}`).toBe(true);
  });

  it('lets no two galleries of one floor overlap', () => {
    for (const floor of Object.keys(FLOOR_MAPS) as MapFloorId[]) {
      const here = ALL.filter((g) => g.floor === floor).map((g) => ({ g, boxes: g.parts.map((p) => ringBox(p.outer)) }));
      const overlaps: string[] = [];
      for (let x = BUILDING_MIN_X; x < BUILDING_MAX_X; x += 0.5) {
        for (let z = BUILDING_MIN_Z; z < BUILDING_MAX_Z; z += 0.5) {
          const owners = here.filter(({ g, boxes }) => boxes.some((b, i) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && deepInside(g.parts[i] as MapPolygon, x, z, 0.3)));
          if (owners.length > 1) overlaps.push(`${floor} (${x.toFixed(1)}, ${z.toFixed(1)}): ${owners.map((o) => o.g.number).join(', ')}`);
        }
      }
      expect(overlaps.slice(0, 10), `floor ${floor}: ${String(overlaps.length)} points`).toEqual([]);
    }
  });
});
