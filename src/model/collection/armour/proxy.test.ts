/**
 * The kit armours' walk proxies (./far.ts) against the real walker: the step that places each armour as the timeline builds it, its solid pieces as
 * a collision world (src/walk/collision.ts), and the walk mode's own walker (src/walk/walker.ts) on a ground at the armour's floor, stepped at 60
 * frames a second: the standing armour 22973 in the Arms and Armor Court's collection step, on the court's strip, and the armours for man and horse
 * 22874 and 35739 as the court's parade step adds each (src/model/mmw/armor-court.ts `addKitRider`), on the platform's top, turned to face the
 * court's west end. From each of 16
 * bearings round each armour the walker starts 0.6 m outside the armour's plan box grown by its body's radius and walks 3 s toward the box's middle.
 * Each walk meets the proxy, coming within 2 cm of the grown box, and no frame of it has the body's axis more than COLLISION_MARGIN inside that grown
 * box, so the walker is held a body's radius off the armour's plan box, never between its plates, on its stand or under its horse.
 * The world is the armour's step alone (a mounted armour's pieces of the parade's step, apart from the other's beside it) on the walker's workspace
 * ground at the armour's floor, so what stops it is the armour's and nothing of the court. The stage the parade stands on is 0.33 m over the court's paving, within the walker's 0.35 m step, so in the finished model a visitor walks up to 22874 as here;
 * src/model/reach.test.ts and src/model/collection/placement.test.ts read the armours in the finished model.
 * The walk reads the proxy alone of each armour: its far form's material is passed (`userData.solid === false`), so the far form's triangles cost
 * the collision nothing.
 * Red with the proxy left out (the far form walked through): each walk passes the plan box; with the proxy drawn half as wide; and with the far
 * form's material solid. For 22874 (2026-12-17), red with its proxy left out of the parade step: all 16 walks reach its plan box, and the parade walks no proxy.
 * Bound: a box in plan, the far form's own box turned to the armour's place by a whole or a half turn; its corners are met as the rounded corners of
 * the grown box, read as the distance to the box.
 */
import { Box3, Vector3 } from 'three';
import type { Material, Matrix4 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';

import { Timeline } from '../../../build/timeline.js';
import type { Kit, StepDef } from '../../../build/types.js';
import { GeometryBvhs } from '../../../walk/bvh-cache.js';
import { COLLISION_MARGIN, CollisionWorld, collisionMeshes } from '../../../walk/collision.js';
import { BODY, Walker } from '../../../walk/walker.js';
import type { WalkInput } from '../../../walk/walker.js';
import { FREYBERG, LOCHNER, addKitRider, armorCourtSteps } from '../../mmw/armor-court.js';
import { placed } from '../../mmw/shapes.js';
import { armorSpace } from '../spaces-a.js';
import { collectionStep } from '../place.js';
import { armourFarGeometry, armourFarMaterial, armourProxyMaterial, armourProxyMatrix } from './far.js';

const FPS = 60;
const BEARINGS = 16;
/** How far outside the grown box each walk starts, metres. */
const START = 0.6;
const W: WalkInput = { forward: 1, right: 0, run: false };

/** An armour the kit builds, where it is placed: the step that adds it, its frame's matrix in the world and the floor it stands on. */
interface Placed {
  readonly id: number;
  readonly step: StepDef;
  readonly at: Matrix4;
  readonly floor: number;
}

const standing = armorSpace.placements.find((p) => p.id === 22973);
const parade = armorCourtSteps.find((s) => s.id === 'armor-court-parade');
if (standing === undefined) throw new Error('The Arms and Armor Court places no armour 22973.');
if (parade === undefined) throw new Error('The Arms and Armor Court has no parade step.');
const ARMOURS: readonly Placed[] = [
  { id: standing.id, step: collectionStep(armorSpace), at: placed(standing.x, standing.floor, standing.z, standing.facing), floor: standing.floor },
  ...[FREYBERG, LOCHNER].map((rider) => ({
    id: rider.id,
    step: { ...parade, id: `${parade.id}-${String(rider.id)}`, build: (kit: Kit): void => { addKitRider(kit, rider); } },
    at: placed(rider.x, rider.y, rider.z, rider.turn),
    floor: rider.y,
  })),
];

interface Walked {
  readonly world: CollisionWorld;
  readonly materials: readonly Material[];
}

const worlds = new Map<number, Walked>();

beforeAll(() => {
  for (const armour of ARMOURS) {
    const meshes = collisionMeshes(new Timeline([armour.step]).steps);
    const world = new CollisionWorld(new GeometryBvhs());
    world.build(meshes);
    worlds.set(armour.id, { world, materials: meshes.map((m) => m.material).flat() });
  }
}, 60_000);

function walkedOf(id: number): Walked {
  const found = worlds.get(id);
  if (found === undefined) throw new Error(`No world was built for armour ${String(id)}.`);
  return found;
}

/** Distance in plan from (x, z) to the armour's plan box in the world, zero inside it. */
function toBox(box: Box3, x: number, z: number): number {
  const dx = Math.max(box.min.x - x, 0, x - box.max.x);
  const dz = Math.max(box.min.z - z, 0, z - box.max.z);
  return Math.hypot(dx, dz);
}

const plan = (box: Box3): string[] => [box.min.x, box.min.z, box.max.x, box.max.z].map((v) => v.toFixed(4));

describe.each(ARMOURS)("armour $id's walk proxy", ({ id, at, floor }) => {
  it('is what the walk reads of the armour: its proxy, never its far form', () => {
    const { materials } = walkedOf(id);
    expect(materials).toContain(armourProxyMaterial);
    expect(materials).not.toContain(armourFarMaterial);
  });

  it(`holds the walker a body's radius off the armour's plan box from ${String(BEARINGS)} bearings`, () => {
    const { world } = walkedOf(id);
    // The plan box: the far form's box in the armour's frame, turned and moved to its place, the same as the proxy's footprint.
    const box = (armourFarGeometry(id).boundingBox ?? new Box3()).clone().applyMatrix4(at);
    const proxy = new Box3(new Vector3(-0.5, 0, -0.5), new Vector3(0.5, 1, 0.5)).applyMatrix4(at.clone().multiply(armourProxyMatrix(id)));
    expect(plan(proxy)).toEqual(plan(box));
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
      const walker = new Walker(world, floor);
      walker.place(x, floor, z, bearing);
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
