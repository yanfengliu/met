/** The crowd's plan against the page's own collision geometry: wherever the plan lets people stand there is a floor at the plan's height and room for a body, and so at every place they are sent to. */
import { Line3, Matrix4, Plane, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { SEQUENCE } from '../build/sequence.js';
import { Timeline } from '../build/timeline.js';
import type { BuiltStep } from '../build/timeline.js';
import { END_WAYS, HALL_END_WALL_X, NAVE_MID_Z } from '../model/hunt/dims.js';
import { CROSSES } from '../model/hunt/hall-dims.js';
import { FOUNTAINS, MAGNOLIA_X, MAGNOLIA_Z } from '../model/site/plaza.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../walk/collision.js';
import { HALL, OUTSIDE, museumPlan } from './plan.js';
import { isRound } from './sim/shapes.js';
import { GATES, WAY } from './way.js';

const plan = museumPlan();
let world: CollisionWorld, steps: readonly BuiltStep[];
const line = new Line3(new Vector3(), new Vector3()), hit = { y: 0, normalX: 0, normalY: 1, normalZ: 0 };

beforeAll(() => {
  world = new CollisionWorld(new GeometryBvhs());
  steps = new Timeline(SEQUENCE).steps;
  world.build(collisionMeshes(steps));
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
  it('leaves all three passages at each end of the hall open, with walls between them and under the balcony', () => {
    const floor = plan.floors[HALL];
    for (const sign of [-1, 1]) for (const z of END_WAYS.at) {
      const x = sign * HALL_END_WALL_X;
      expect(floor?.routes.open(x, NAVE_MID_Z + z)).toBe(true);
      expect(floor?.routes.open(x, NAVE_MID_Z + z + END_WAYS.half)).toBe(false);
    }
    for (const { ends: [x0, x1], z: [z0, z1] } of CROSSES) expect(floor?.routes.open((x0 + x1) / 2, (z0 + z1) / 2)).toBe(false);
  });

  it('keeps walkers clear of the fountains and both magnolia beds even on the way to the doors', () => {
    for (const i of [OUTSIDE, WAY]) {
      const routes = plan.floors[i]?.routes;
      for (const { x0, x1, z0, z1 } of FOUNTAINS) expect(routes?.open(x0 > 0 ? x0 : x1, (z0 + z1) / 2)).toBe(false);
      for (const x of [-MAGNOLIA_X, MAGNOLIA_X]) {
        expect(routes?.nearby(x, MAGNOLIA_Z).some((s) => !isRound(s) && x >= s.x0 && x <= s.x1 && MAGNOLIA_Z >= s.z0 && MAGNOLIA_Z <= s.z1)).toBe(true);
      }
    }
  });

  it('has a floor and room wherever people may walk', () => {
    const wrong: string[] = [];
    let open = 0;
    // The way in and out is the other two floors' ground but for the arch and what is just before and behind it.
    for (const [floor, x0, x1, z0, z1, by] of [[HALL, -36, 36, -38, -2, 0.45], [OUTSIDE, -106, 106, 3, 29, 0.65], [WAY, -5, 5, -6, 22, 0.19]] as const)
      for (let x = x0 + 0.0713; x < x1; x += by)
        for (let z = z0 + 0.0531; z < z1; z += by) {
          const f = plan.floors[floor];
          // Right at a nosing the slab over the riser and the plan's tread differ by the nosing's 3 cm.
          if (f?.routes.open(x, z) !== true || (floor !== HALL && f.flight?.treads.some((t) => Math.abs((f.flight?.down(x, z) ?? 0) - t.from) < 0.04 || Math.abs((f.flight?.down(x, z) ?? 0) - t.to) < 0.04) === true)) continue;
          // The doors stand shut here; ./crowd.test.ts sees to it that nobody comes to one that does.
          if (floor === WAY && Math.abs(z - (GATES[0]?.z ?? 0)) < 0.35) continue;
          open++;
          const bad = fault(floor, x, z, 0.24);
          if (bad !== undefined) wrong.push(`${floor === HALL ? 'hall' : floor === WAY ? 'way' : 'outside'} (${x.toFixed(2)}, ${z.toFixed(2)}): ${bad}`);
        }
    expect(wrong).toEqual([]);
    expect(open).toBeGreaterThan(9000);
  });

  it('knows what thin things lie on its floors, for the marks under people must lie over them', () => {
    const at = new Matrix4(), [a, b, c] = [new Vector3(), new Vector3(), new Vector3()], face = new Plane(), hidden = new Set<string>();
    let mats = 0;
    // Mats and gravel are nothing to walk against, so ./walk/collision.ts leaves the first out; the drawn triangles have both.
    for (const mesh of steps.flatMap((s) => s.meshes)) {
      const name = Array.isArray(mesh.material) ? '' : mesh.material.name, { index } = mesh.geometry, points = mesh.geometry.getAttribute('position');
      if (name !== 'huntHallMat' && name !== 'siteGravel') continue;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, at);
        for (let k = 0; k < (index?.count ?? points.count); k += 3) {
          for (const [n, v] of [a, b, c].entries()) v.fromBufferAttribute(points, index?.getX(k + n) ?? k + n).applyMatrix4(at);
          const [x, y, z] = [(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3];
          if (face.setFromCoplanarPoints(a, b, c).normal.y < 0.9) continue;
          for (const f of plan.floors) {
            const over = y - f.height(x, z);
            if (!f.routes.open(x, z) || over < 0.003 || over > 0.03) continue;
            mats++;
            if (f.over(x, z, 0) < over - 0.0015) hidden.add(`${name} (${x.toFixed(1)}, ${z.toFixed(1)}) ${(over * 1000).toFixed(0)} mm`);
          }
        }
      }
    }
    expect([...hidden]).toEqual([]);
    expect(mats).toBeGreaterThan(40);
    // And nothing where nothing lies.
    expect([plan.floors[HALL]?.over(0, -20, 1), plan.floors[OUTSIDE]?.over(0, 20, 1)]).toEqual([0, 0]);
  });

  it('has room at every place it sends people to, outside the lanes', () => {
    for (const s of plan.spots) {
      expect(plan.floors[s.floor]?.routes.open(s.x, s.z), `(${String(s.x)}, ${String(s.z)})`).toBe(true);
      expect(plan.lanes.some((l) => l.floor === s.floor && s.x > l.x0 && s.x < l.x1 && s.z > l.z0 && s.z < l.z1)).toBe(false);
    }
    for (const s of plan.line) expect(fault(plan.lineFloor, s.x, s.z, 0.22)).toBeUndefined();
    for (const s of plan.staff) expect(fault(plan.lineFloor, s.x, s.z, 0.18)).toBeUndefined();
  });

  it('seats people on treads and benches that are there, with a tread for each foot one or two below', () => {
    expect(plan.seats.length).toBeGreaterThan(60);
    for (const [floor, sets] of [[plan.seatFloor, plan.seats], [plan.lineFloor, plan.benches]] as const)
      for (const s of sets.flat()) {
        const f = plan.floors[floor], where = `(${s.restX.toFixed(2)}, ${s.restZ.toFixed(2)})`, foot = { x: 0, y: 0, z: 0, yaw: 0 };
        expect(world.groundBelow(s.restX, s.y + 0.5, s.restZ, 1, hit), where).toBe(true);
        // The benches' boards have gaps between them.
        if (floor === plan.seatFloor) expect(Math.abs(hit.y - s.y), where).toBeLessThan(0.02);
        for (const k of [0, 3]) {
          const [left = 0, ahead = 0, turn = 0] = s.feet?.slice(k, k + 3) ?? [], sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
          Object.assign(foot, { x: s.x + cos * left + sin * ahead, z: s.z - sin * left + cos * ahead, yaw: s.yaw + turn });
          f?.fit(foot, foot, 0);
          const rise = s.y - foot.y;
          if (floor === plan.seatFloor) expect((rise > 0.15 && rise < 0.18) || (rise > 0.3 && rise < 0.36), `${where}: a foot ${rise.toFixed(3)} m below`).toBe(true);
          else expect(rise).toBeCloseTo(0.45, 2);
          expect(world.groundBelow(foot.x, foot.y + 0.3, foot.z, 1, hit) && Math.abs(hit.y - foot.y) < 0.03, where).toBe(true);
        }
        expect(plan.lanes.some((l) => l.floor === floor && s.x > l.x0 - 0.4 && s.x < l.x1 + 0.4 && s.z > l.z0 && s.z < l.z1), where).toBe(false);
      }
  });

  it('finds a way from every place to every other', () => {
    for (const floor of [HALL, OUTSIDE, WAY]) {
      const f = plan.floors[floor], spots = plan.spots.filter((s) => s.floor === floor);
      for (const a of spots)
        for (const b of spots) {
          if (f === undefined || a === b) continue;
          let x = a.x, z = a.z;
          for (const c of f.trip(a.x, a.z, b.x, b.z)) {
            expect(f.routes.clear(x, z, c.x, c.z, 0.35), `(${String(a.x)}, ${String(a.z)}) to (${String(b.x)}, ${String(b.z)})`).toBe(true);
            x = c.x;
            z = c.z;
          }
        }
    }
  });
});
