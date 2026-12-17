/**
 * The standing armour's walk proxy (./far.ts) against the real walker: the Arms and Armor Court's collection step as the timeline builds it, its
 * solid pieces as a collision world (src/walk/collision.ts), and the walk mode's own walker (src/walk/walker.ts) on the court's floor, stepped at 60
 * frames a second. From each of 16 bearings round armour 22973 the walker starts 0.6 m outside the armour's plan box grown by its body's radius and
 * walks 3 s toward the box's middle. Each walk meets the proxy, coming within 2 cm of the grown box, and no frame of it has the body's axis more than
 * COLLISION_MARGIN inside that grown box, so the walker is held a body's radius off the armour's plan box, never between its plates or on its stand.
 * The world is the court's collection step alone on a floor at the strip's level (the walker's workspace ground), so what stops it is the armour's
 * and nothing of the court; src/model/reach.test.ts and src/model/collection/placement.test.ts read the armour in the finished model.
 * The walk reads the proxy alone of the armour: its far form's material is passed (`userData.solid === false`), so its 3,938 triangles cost the
 * collision nothing.
 * Red with the proxy left out (the far form walked through): each walk passes the plan box; with the proxy drawn half as wide; and with the far
 * form's material solid.
 * Bound: a box in plan, the far form's own box; its corners are met as the rounded corners of the grown box, read as the distance to the box.
 */
import { Box3, Vector3 } from 'three';
import type { Material } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';

import { Timeline } from '../../../build/timeline.js';
import { GeometryBvhs } from '../../../walk/bvh-cache.js';
import { COLLISION_MARGIN, CollisionWorld, collisionMeshes } from '../../../walk/collision.js';
import { BODY, Walker } from '../../../walk/walker.js';
import type { WalkInput } from '../../../walk/walker.js';
import { armorSpace } from '../spaces-a.js';
import { collectionStep } from '../place.js';
import { armourFarGeometry, armourFarMaterial, armourProxyMaterial, armourProxyMatrix } from './far.js';

const ID = 22973;
const FPS = 60;
const BEARINGS = 16;
/** How far outside the grown box each walk starts, metres. */
const START = 0.6;
const W: WalkInput = { forward: 1, right: 0, run: false };

const placement = armorSpace.placements.find((p) => p.id === ID);
let world: CollisionWorld;
let walked: readonly Material[];

beforeAll(() => {
  const timeline = new Timeline([collectionStep(armorSpace)]);
  const meshes = collisionMeshes(timeline.steps);
  walked = meshes.map((m) => m.material).flat();
  world = new CollisionWorld(new GeometryBvhs());
  world.build(meshes);
}, 60_000);

/** Distance in plan from (x, z) to the armour's plan box in the world, zero inside it. */
function toBox(box: Box3, x: number, z: number): number {
  const dx = Math.max(box.min.x - x, 0, x - box.max.x);
  const dz = Math.max(box.min.z - z, 0, z - box.max.z);
  return Math.hypot(dx, dz);
}

describe("the standing armour's walk proxy", () => {
  it('is what the walk reads of the armour: its proxy, never its far form', () => {
    expect(walked).toContain(armourProxyMaterial);
    expect(walked).not.toContain(armourFarMaterial);
  });

  it(`holds the walker a body's radius off armour ${String(ID)}'s plan box from ${String(BEARINGS)} bearings`, () => {
    if (placement === undefined) throw new Error(`The Arms and Armor Court places no armour ${String(ID)}.`);
    expect(placement.facing, 'the plan box below is read square to the world').toBe(0);
    // The plan box: the far form's box in the armour's frame, moved to its place (facing 0), the same as the proxy's footprint.
    const local = armourFarGeometry(ID).boundingBox ?? new Box3();
    const box = new Box3(new Vector3(placement.x + local.min.x, 0, placement.z + local.min.z), new Vector3(placement.x + local.max.x, 0, placement.z + local.max.z));
    const proxy = new Box3(new Vector3(-0.5, 0, -0.5), new Vector3(0.5, 1, 0.5)).applyMatrix4(armourProxyMatrix(ID));
    expect([proxy.min.x, proxy.min.z, proxy.max.x, proxy.max.z].map((v) => v.toFixed(4))).toEqual([local.min.x, local.min.z, local.max.x, local.max.z].map((v) => v.toFixed(4)));
    const middle = box.getCenter(new Vector3());
    const reach = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + BODY.radius + START;
    const problems: string[] = [];
    for (let k = 0; k < BEARINGS; k += 1) {
      const bearing = (2 * Math.PI * k) / BEARINGS;
      // Out along the bearing until START outside the grown box, then facing the middle (yaw 0 faces −Z and grows turning left).
      let out = 0;
      while (toBox(box, middle.x + Math.sin(bearing) * out, middle.z + Math.cos(bearing) * out) < BODY.radius + START && out < reach) out += 0.005;
      const x = middle.x + Math.sin(bearing) * out;
      const z = middle.z + Math.cos(bearing) * out;
      const walker = new Walker(world, placement.floor);
      walker.place(x, placement.floor, z, bearing);
      let nearest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 3 * FPS; i += 1) {
        walker.update(1 / FPS, W);
        nearest = Math.min(nearest, toBox(box, walker.feet.x, walker.feet.z));
      }
      const name = `bearing ${String(k)} (${((bearing * 180) / Math.PI).toFixed(1)}°) from (${x.toFixed(2)}, ${z.toFixed(2)})`;
      if (nearest < BODY.radius - COLLISION_MARGIN) problems.push(`${name}: the body's axis came ${nearest.toFixed(3)} m from the plan box`);
      if (nearest > BODY.radius + 0.02) problems.push(`${name}: never met the armour, ${nearest.toFixed(3)} m from its plan box at the nearest`);
    }
    expect(problems).toEqual([]);
  });
});
