/** The crowd's plan against the page's own collision geometry: wherever the plan lets people stand there is a floor at the plan's height and room for a body, and so at every place they are sent to. */
import { Line3, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { SEQUENCE } from '../build/sequence.js';
import { Timeline } from '../build/timeline.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../walk/collision.js';
import { HALL, OUTSIDE, museumPlan } from './plan.js';

const plan = museumPlan();
let world: CollisionWorld;
const line = new Line3(new Vector3(), new Vector3()), hit = { y: 0, normalX: 0, normalY: 1, normalZ: 0 };

beforeAll(() => {
  world = new CollisionWorld(new GeometryBvhs());
  world.build(collisionMeshes(new Timeline(SEQUENCE).steps));
}, 60_000);

/** What is wrong with a place on a floor, if anything. A body is taken from the knees up: feet find their own treads. */
function fault(floor: number, x: number, z: number, radius: number): string | undefined {
  const f = plan.floors[floor], y = f?.height(x, z) ?? 0;
  if (!world.groundBelow(x, y + 1, z, 3, hit)) return 'no floor';
  if (Math.abs(hit.y - y) > 0.03) return `floor at ${hit.y.toFixed(3)}, planned ${y.toFixed(3)}`;
  line.start.set(x, y + 0.5 + radius, z);
  line.end.set(x, y + 1.7 - radius, z);
  return world.meets(line, radius) ? 'no room' : undefined;
}

describe('the plan', () => {
  it('has a floor and room wherever people may walk', () => {
    const wrong: string[] = [];
    let open = 0;
    for (const [floor, x0, x1, z0, z1, by] of [[HALL, -36, 36, -38, -2, 0.45], [OUTSIDE, -106, 106, 3, 29, 0.65]] as const)
      for (let x = x0 + 0.0713; x < x1; x += by)
        for (let z = z0 + 0.0531; z < z1; z += by) {
          const f = plan.floors[floor];
          // Right at a nosing the slab over the riser and the plan's tread differ by the nosing's 3 cm.
          if (f?.routes.open(x, z) !== true || (floor === OUTSIDE && f.flight?.treads.some((t) => Math.abs((f.flight?.down(x, z) ?? 0) - t.from) < 0.04 || Math.abs((f.flight?.down(x, z) ?? 0) - t.to) < 0.04) === true)) continue;
          open++;
          const bad = fault(floor, x, z, 0.24);
          if (bad !== undefined) wrong.push(`${floor === HALL ? 'hall' : 'outside'} (${x.toFixed(2)}, ${z.toFixed(2)}): ${bad}`);
        }
    expect(wrong).toEqual([]);
    expect(open).toBeGreaterThan(9000);
  });

  it('has room at every place it sends people to, outside the lanes', () => {
    for (const s of plan.spots) {
      expect(plan.floors[s.floor]?.routes.open(s.x, s.z), `(${String(s.x)}, ${String(s.z)})`).toBe(true);
      expect(plan.lanes.some((l) => l.floor === s.floor && s.x > l.x0 && s.x < l.x1 && s.z > l.z0 && s.z < l.z1)).toBe(false);
    }
    for (const s of plan.line) expect(fault(plan.lineFloor, s.x, s.z, 0.22)).toBeUndefined();
    for (const s of plan.staff) expect(fault(plan.lineFloor, s.x, s.z, 0.18)).toBeUndefined();
  });

  it('seats people on treads that are there', () => {
    expect(plan.seats.length).toBeGreaterThan(25);
    for (const s of plan.seats.flat()) {
      expect(world.groundBelow(s.restX, s.y + 0.5, s.restZ, 1, hit)).toBe(true);
      expect(Math.abs(hit.y - s.y)).toBeLessThan(0.02);
      const f = plan.floors[plan.seatFloor], rise = s.y - (f?.height(s.x, s.z) ?? 0);
      expect(rise).toBeGreaterThan(0.3);
      expect(rise).toBeLessThan(0.36);
      expect(plan.lanes.some((l) => l.floor === plan.seatFloor && s.x > l.x0 - 0.4 && s.x < l.x1 + 0.4)).toBe(false);
    }
  });

  it('finds a way from every place to every other', () => {
    for (const floor of [HALL, OUTSIDE]) {
      const f = plan.floors[floor], spots = plan.spots.filter((s) => s.floor === floor);
      for (const a of spots)
        for (const b of spots) {
          if (f === undefined || a === b) continue;
          let x = a.x, z = a.z;
          for (const c of f.routes.find(a.x, a.z, b.x, b.z)) {
            expect(f.routes.clear(x, z, c.x, c.z, 0.35), `(${String(a.x)}, ${String(a.z)}) to (${String(b.x)}, ${String(b.z)})`).toBe(true);
            x = c.x;
            z = c.z;
          }
        }
    }
  });
});
