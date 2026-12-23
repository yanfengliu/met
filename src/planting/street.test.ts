/**
 * Fifth Avenue's things and its traffic as plans (./street-plan.ts, ./vehicles.ts, ./traffic.ts): nothing stands in anything else or in the way, and the
 * traffic drives as a run of its own does, the same every time. How it looks: the shots.
 */
import { Box3, Ray, Triangle, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { CURB_EAST_Z, CURB_WEST_Z } from '../model/frame.js';
import { CROSS_STREETS_X, CROSS_STREET_HALF_WIDTH, PARK_EDGE_Z } from '../model/site/ground.js';
import { seeded } from '../model/site/random.js';
import { UNIT_BLOCK } from '../model/site/tiles.js';
import type { Arrays } from './arrays.js';
import { CANOPY_OVER, FRONTS, doorOf } from './city-plan.js';
import { ART_A, ART_B, ART_C, CART_BLUE, CART_RED } from './vendors.js';
import { BASKET, BUS_STOP, HYDRANT, assemble } from './street-pieces.js';
import { CORNERS, EAST_SIDE, PARKED, STREET_TREES, WEST_SIDE, coreOf } from './street-plan.js';
import { LANES, STEP, Traffic, light } from './traffic.js';
import { VEHICLES } from './vehicles.js';

/** The box round a mesh's points below `top`. */
const boxOf = ({ parts: { position: { array } } }: Arrays, top = Infinity): Box3 => {
  const [box, v] = [new Box3(), new Vector3()];
  for (let k = 0; k < array.length; k += 3) if ((array[k + 1] ?? 0) < top) box.expandByPoint(v.fromArray(array, k));
  return box;
};
const at = (x: number, z = NaN): string => `X ${x.toFixed(1)}${Number.isNaN(z) ? '' : `, Z ${z.toFixed(1)}`}`;

/** The length and width of a kind of vehicle. */
const sizeOf = (kind: number): readonly [length: number, width: number] => [VEHICLES[kind]?.length ?? NaN, VEHICLES[kind]?.width ?? NaN];

const RAYS = 400;
/** Where `RAYS` looks at a thing from round about, at a walker's height or a window's, first meet a face from behind. */
function insides({ parts: { position }, index }: Arrays): string[] {
  const corner = (k: number): Vector3 => new Vector3().fromArray(position.array, 3 * (index[k] ?? 0));
  const faces = Array.from({ length: index.length / 3 }, (_, t) => new Triangle(corner(3 * t), corner(3 * t + 1), corner(3 * t + 2)));
  const box = new Box3().setFromPoints(faces.flatMap((f) => [f.a, f.b, f.c]));
  const [size, middle] = [box.getSize(new Vector3()), box.getCenter(new Vector3())];
  const [ray, hit, spot, normal] = [new Ray(), new Vector3(), new Vector3(), new Vector3()];
  const random = seeded(4711);
  const out: string[] = [];
  for (let n = 0; n < RAYS; n += 1) {
    const turn = 2 * Math.PI * random();
    const far = 0.75 * Math.hypot(size.x, size.z) + 1.5;
    ray.origin.set(middle.x + far * Math.cos(turn), 0.6 + 4 * random(), middle.z + far * Math.sin(turn));
    faces[Math.floor(random() * faces.length)]?.getMidpoint(spot);
    ray.direction.copy(spot).sub(ray.origin).normalize();
    let [first, front] = [Infinity, true];
    for (const face of faces) {
      if (ray.intersectTriangle(face.a, face.b, face.c, false, hit) === null) continue;
      const away = hit.distanceTo(ray.origin);
      if (away > first - 1e-4) continue;
      first = away;
      front = face.getNormal(normal).dot(ray.direction) < 0;
    }
    if (!front) out.push(ray.at(first, hit).toArray().map((v) => v.toFixed(2)).join(' '));
  }
  return out;
}

describe('the vehicles', () => {
  it('are as large as ./vehicles.ts says and stand with their wheels on the road', () => {
    for (const { name, length, width, height, mesh } of VEHICLES) {
      const { min, max } = boxOf(mesh());
      expect(Math.abs(max.x - min.x - length), `${name}'s length`).toBeLessThan(0.12);
      expect(Math.abs(max.y - height), `${name}'s height`).toBeLessThan(0.12);
      // The mirrors stand out on either side.
      expect(max.z - min.z, `${name}'s width`).toBeGreaterThan(width - 0.02);
      expect(max.z - min.z, `${name}'s width with its mirrors`).toBeLessThan(width + 0.6);
      expect(Math.abs(min.y), `${name}'s wheels`).toBeLessThan(0.005);
    }
  });

  it('show their outsides from wherever a walker looks at them, but for a glimpse past the floor: no face is missing or turned inward', () => {
    for (const { name, mesh } of VEHICLES) expect(insides(mesh()).length, `${name}, faces seen from behind`).toBeLessThan(0.01 * RAYS);
  });
});

describe('what stands along the avenue', () => {
  it('shows its outside too, but for the back of a print or a plate seen past its edge', () => {
    const pieces = [...new Set([...WEST_SIDE, ...EAST_SIDE].map((p) => p.piece))];
    expect(pieces.length).toBeGreaterThan(10);
    pieces.forEach((piece, k) => { expect(insides(assemble([{ piece, x: 0, y: 0, z: 0, turn: 0 }]).arrays()).length, `piece ${String(k)}, faces seen from behind`).toBeLessThan(0.02 * RAYS); });
  });

  it('parks cars apart, clear of corners, hydrants and canopied doors, and none opposite the steps', () => {
    const problems: string[] = [];
    const avenue = PARKED.filter((c) => c.z < CURB_EAST_Z);
    expect(avenue.length).toBeGreaterThan(80);
    const hydrants = EAST_SIDE.filter((p) => p.piece === HYDRANT).map((p) => p.x);
    const doors = FRONTS.filter((f) => f[4] > CANOPY_OVER).map(doorOf);
    avenue.forEach((car, k) => {
      const reach = sizeOf(car.kind)[0] / 2;
      const next = avenue[k + 1];
      if (next !== undefined && next.x - sizeOf(next.kind)[0] / 2 - car.x - reach < 0.6) problems.push(`two cars touch at ${at(car.x)}`);
      if (hydrants.some((x) => Math.abs(x - car.x) < reach + 3)) problems.push(`a car at a hydrant, ${at(car.x)}`);
      if (doors.some((x) => Math.abs(x - car.x) < reach + 1)) problems.push(`a car before a door, ${at(car.x)}`);
      // A crosswalk is 3.6 m wide beside each street.
      if (CORNERS.some((x) => Math.abs(x - car.x) < reach + CROSS_STREET_HALF_WIDTH + 4.5)) problems.push(`a car on a crossing, ${at(car.x)}`);
      if (car.x + reach > -16 && car.x - reach < 40) problems.push(`a car opposite the steps, ${at(car.x)}`);
      if (car.z + sizeOf(car.kind)[1] / 2 > CURB_EAST_Z) problems.push(`a car on the curb, ${at(car.x)}`);
    });
    for (const x of CROSS_STREETS_X) {
      for (const side of [-1, 1]) {
        const row = PARKED.filter((c) => c.z > CURB_EAST_Z && Math.abs(c.x - x) < 6 && Math.sign(c.x - x) === side).sort((a, b) => a.z - b.z);
        expect(row.length).toBeGreaterThan(8);
        row.forEach((car, k) => {
          const next = row[k + 1];
          if (next !== undefined && next.z - sizeOf(next.kind)[0] / 2 - car.z - sizeOf(car.kind)[0] / 2 < 0.6) problems.push(`two cars touch at ${at(car.x, car.z)}`);
          // A lane is left between the two rows for the street's own traffic.
          if (Math.abs(car.x - x) - sizeOf(car.kind)[1] / 2 < 1.5) problems.push(`a car in the lane, ${at(car.x, car.z)}`);
        });
      }
    }
    expect(problems).toEqual([]);
  });

  it('stands the museum’s side on its sidewalk, no piece in another, each round the block a walker meets', () => {
    const problems: string[] = [];
    // What each takes up below 2 m, where a walker is.
    const boxes = WEST_SIDE.map((p) => ({ p, box: boxOf(assemble([p]).arrays(), p.y + 2) }));
    boxes.forEach(({ p, box }, k) => {
      if (box.min.z < PARK_EDGE_Z || box.max.z > CURB_WEST_Z + 0.35) problems.push(`off the sidewalk: ${at(p.x, p.z)}, Z ${box.min.z.toFixed(2)}..${box.max.z.toFixed(2)}`);
      for (const other of boxes.slice(k + 1)) if (box.intersectsBox(other.box)) problems.push(`one in another: ${at(p.x, p.z)} and ${at(other.p.x, other.p.z)}`);
      const m = coreOf(p);
      if (m === null) {
        problems.push(`a walker goes through what stands at ${at(p.x, p.z)}`);
        return;
      }
      UNIT_BLOCK.computeBoundingBox();
      const core = (UNIT_BLOCK.boundingBox ?? new Box3()).clone().applyMatrix4(m);
      if (!boxOf(assemble([p]).arrays()).expandByScalar(1e-3).containsBox(core)) problems.push(`its block shows at ${at(p.x, p.z)}`);
    });
    expect(problems).toEqual([]);
  });

  it('keeps the vendors and the street’s things off the steps’ own width, and trees off the wires and doors', () => {
    const vendors = WEST_SIDE.filter(({ piece }) => [CART_RED, CART_BLUE, ART_A, ART_B, ART_C].includes(piece));
    expect(vendors).toHaveLength(15);
    expect(vendors.filter((p) => Math.abs(p.x) < 23.6).map((p) => at(p.x))).toEqual([]);
    expect(WEST_SIDE.filter((p) => p.piece === BUS_STOP)).toHaveLength(2);
    expect(WEST_SIDE.filter((p) => p.piece === BASKET).length).toBeGreaterThan(4);
    const problems: string[] = [];
    for (const tree of STREET_TREES.filter((t) => t.z < 50)) {
      if (tree.x > -16 && tree.x < 40) problems.push(`a tree opposite the steps, ${at(tree.x)}`);
      for (const p of EAST_SIDE) if (Math.hypot(p.x - tree.x, p.z - tree.z) < 0.6) problems.push(`a tree in a piece at ${at(tree.x)}`);
      if (CORNERS.some((x) => Math.abs(x - tree.x) < CROSS_STREET_HALF_WIDTH + 1)) problems.push(`a tree in a street at ${at(tree.x)}`);
    }
    expect(problems).toEqual([]);
  });
});

describe('the traffic', () => {
  /** Everything about a car that shows. */
  const places = (traffic: Traffic): { x: number; z: number }[] => traffic.cars.map((_, k) => ({ ...traffic.place(k, 1, { x: 0, z: 0 }) }));

  it('leaves the block before the steps empty in the still picture', () => {
    const near = places(new Traffic()).filter(({ x }) => x > -40 && x < 80);
    expect(near).toEqual([]);
  });

  it('goes south only, never into the car ahead and never over a stop line at red, for six minutes', () => {
    const traffic = new Traffic();
    const { cars } = traffic;
    const reach = cars.map((car) => sizeOf(car.kind)[0] / 2);
    const gone = cars.map(() => 0);
    const problems = new Set<string>();
    let was = places(traffic);
    for (let step = 0; step < 6 * 60 / STEP; step += 1) {
      const now = traffic.time;
      traffic.tick();
      const is = places(traffic);
      is.forEach(({ x, z }, k) => {
        const [half, before] = [reach[k] ?? 0, was[k]?.x ?? x];
        // At the south end it goes on at the north, 1,200 m up.
        const on = (((before - x) % 1200) + 1200) % 1200;
        if (on > 1) problems.add(`car ${String(k)} goes back or leaps at ${at(x)}`);
        gone[k] = (gone[k] ?? 0) + on;
        for (const corner of CORNERS) {
          const line = corner + 9.8;
          if (light(corner, now) === 0 && before - half > line && x - half <= line) problems.add(`car ${String(k)} runs the red light at ${at(corner)}`);
        }
        is.forEach((other, j) => {
          if (j > k && other.z === z && Math.abs(other.x - x) < half + (reach[j] ?? 0) + 0.3) problems.add(`cars ${String(k)} and ${String(j)} touch at ${at(x)}`);
        });
      });
      was = is;
    }
    expect([...problems].slice(0, 10)).toEqual([]);
    // The lights hold it no longer than they should: the slowest, a bus with its stops, still gets more than two blocks a minute.
    expect(Math.min(...gone)).toBeGreaterThan(6 * 2 * 80);
  });

  it('keeps to lanes that clear the curbs, the parked cars and each other', () => {
    const widest = Math.max(...VEHICLES.map((v) => v.width));
    LANES.forEach((z, k) => {
      const next = LANES[k + 1];
      if (next !== undefined) expect(next - z).toBeGreaterThan(VEHICLES[4]?.width ?? widest);
    });
    expect((LANES[0] ?? 0) - widest / 2).toBeGreaterThan(CURB_WEST_Z);
    const parked = Math.min(...PARKED.filter((c) => c.z < CURB_EAST_Z).map((c) => c.z - sizeOf(c.kind)[1] / 2));
    expect((LANES[LANES.length - 1] ?? 0) + (VEHICLES[4]?.width ?? 0) / 2).toBeLessThan(parked);
  });

  it('begins again from its start, and repeats step for step', () => {
    const run = (traffic: Traffic): number[] => {
      const out: number[] = [];
      for (let step = 0; step < 90 / STEP; step += 1) {
        traffic.tick();
        if (step % 40 === 0) out.push(...places(traffic).map(({ x }) => x));
      }
      return out;
    };
    const traffic = new Traffic();
    const [start, first] = [places(traffic), run(traffic)];
    traffic.restart();
    expect(traffic.time).toBe(0);
    expect(places(traffic)).toEqual(start);
    expect(run(traffic)).toEqual(first);
    expect(run(new Traffic())).toEqual(first);
  });

  it('turns each corner’s light from green to red by yellow, and every corner gives the cross street its turn', () => {
    for (const corner of CORNERS) {
      let before = light(corner, 0);
      const held = [0, 0, 0];
      for (let s = 0; s < 180; s += 0.1) {
        const says = light(corner, s);
        held[says] = (held[says] ?? 0) + 0.1;
        if (says !== before) expect([before, says], `${at(corner)} at ${s.toFixed(1)} s`).toEqual([before, before === 2 ? 1 : before === 1 ? 0 : 2]);
        before = says;
      }
      expect(held[0]).toBeGreaterThan(50);
      expect(held[2]).toBeGreaterThan(90);
    }
  });
});
