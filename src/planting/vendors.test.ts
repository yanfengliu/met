/**
 * The smallest parts support the carts. Check each tyre and foot on the finished granite and the steel connections
 * between cabinet, axle and bottle rack. The wheel's side on a slope can sit up to 8 mm into the stone, the rubber foot 18 mm.
 */
import { Box3, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Timeline } from '../build/timeline.js';
import { OUTSIDE, museumPlan } from '../life/plan.js';
import { PAVING_GAP, walkWestY } from '../model/site/ground.js';
import { furnitureStep, pavingStep } from '../model/site/plaza.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../walk/collision.js';
import { Walker } from '../walk/walker.js';
import { CoatBuilder } from './coat.js';
import type { Coat } from './coat.js';
import { assembleBare } from './street-pieces.js';
import { WEST_SIDE, coreOf, coresOf } from './street-plan.js';
import { CART_BLUE, CART_RED } from './vendors.js';

const top = (x: number, z: number): number => walkWestY(x, z) + PAVING_GAP;
const carts = WEST_SIDE.filter(({ piece }) => piece === CART_RED || piece === CART_BLUE);

it('stands every food cart on three supports and keeps its walk block inside its body', () => {
  expect(carts).toHaveLength(8);
  for (const cart of carts) {
    const { x, y, z } = cart;
    expect(y).toBeCloseTo(top(x, z), 5);
    const core = coreOf(cart);
    if (!core) throw new Error('A food cart needs a walk block.');
    const standing = new Box3(new Vector3(-0.5, 0, -0.5), new Vector3(0.5, 1, 0.5)).applyMatrix4(core);
    const body = new Box3(new Vector3(x - 0.95, y + 0.34, z - 0.42), new Vector3(x + 0.95, y + 1.06, z + 0.42));
    expect(body.containsBox(standing)).toBe(true);
    const attr = assembleBare([cart]).getAttribute('position');
    // Viewed from the avenue, the two tyres lie to the right, the single foot to the left.
    let front = Infinity, back = Infinity, foot = Infinity;
    for (let i = 0; i < attr.count; i += 1) {
      const dx = attr.getX(i) - x, dz = attr.getZ(i) - z;
      const gap = attr.getY(i) - top(attr.getX(i), attr.getZ(i));
      if (dx > 0 && dz < -0.42) front = Math.min(front, gap);
      if (dx > 0 && dz > 0.42) back = Math.min(back, gap);
      if (dx < -0.65 && Math.abs(dz) < 0.1) foot = Math.min(foot, gap);
    }
    expect(Math.max(front, back, foot)).toBeLessThan(0.0001);
    expect(Math.min(front, back)).toBeGreaterThan(-0.008);
    expect(foot).toBeGreaterThan(-0.018);
  }
});

it('hides the two end blocks inside the grip and bottle', () => {
  expect(carts).toHaveLength(8);
  for (const cart of carts) {
    const { x, y, z } = cart;
    // The four corners of each cross section must lie inside the fitting's inscribed circle.
    const fittings = coresOf(cart).slice(1);
    expect(fittings).toHaveLength(2);
    for (const matrix of fittings) {
      const box = new Box3(new Vector3(-0.5, 0, -0.5), new Vector3(0.5, 1, 0.5)).applyMatrix4(matrix);
      for (const u of [box.min.x, box.max.x]) for (const { y: v, z: w } of [box.min, box.max]) {
        if (u > x) {
          expect(Math.hypot(u - x - 1.39, v - y - 0.85)).toBeLessThan(0.032 * Math.cos(Math.PI / 6));
          expect(Math.abs(w - z)).toBeLessThan(0.29);
        } else {
          expect(Math.hypot(u - x + 1.13, w - z - 0.12)).toBeLessThan(0.145 * Math.cos(Math.PI / 10));
          expect(v - y).toBeGreaterThan(0.22);
          expect(v - y).toBeLessThan(0.52);
        }
      }
    }
  }
});

it('keeps visitors clear of the fittings on either side of a cart along their route', () => {
  const { floors, ends } = museumPlan();
  const outside = floors[OUTSIDE];
  if (!outside) throw new Error('Missing plaza.');
  const limit = Math.max(...ends.map(({ x }) => Math.abs(x)));
  const onRoute = carts.filter(({ x }) => Math.abs(x) < limit);
  expect(onRoute).toHaveLength(7);
  for (const { x, z } of onRoute) {
    // Use a point probe. The usual shoulder allowance could hide a missing obstacle near the cabinet.
    expect(outside.routes.open(x + 1.39, z, 0.001)).toBe(false);
    expect(outside.routes.open(x - 1.13, z + 0.12, 0.001)).toBe(false);
    expect(outside.routes.open(x + 1.39, z - 0.65, 0.001)).toBe(true);
    expect(outside.routes.open(x - 1.13, z - 0.38, 0.001)).toBe(true);
  }
});

it('stops the walker at the grip and bottle, leaving the pavement beside the fittings clear', () => {
  const world = new CollisionWorld(new GeometryBvhs());
  world.build(collisionMeshes(new Timeline([pavingStep, furnitureStep]).steps));
  const walker = new Walker(world, -4);
  expect(carts).toHaveLength(8);
  for (const { x, y, z } of carts) {
    // Run into each end, then repeat beside each fitting where the walker can still reach the cabinet.
    for (const [side, dz, low, high] of [[1, 0, 1.74, 1.77], [-1, 0.12, 1.49, 1.58], [1, 0.65, 1.1, 1.34], [-1, -0.38, 1.26, 1.3]] as const) {
      walker.place(x + 2.15 * side, y, z + dz, side * Math.PI / 2);
      walker.update(0.25, { forward: 1, right: 0, run: true });
      const reach = side * (walker.feet.x - x);
      expect(reach).toBeGreaterThan(low);
      expect(reach).toBeLessThan(high);
    }
  }
});

it('attaches the axle and the end shelf to both carts', () => {
  for (const cart of [CART_RED, CART_BLUE]) {
    const fittings: Box3[] = [];
    class Parts extends CoatBuilder {
      override box(x: number, y: number, z: number, u: number, h: number, w: number, coat: Coat): void {
        fittings.push(new Box3(new Vector3(x, y, z), new Vector3(u, h, w)).applyMatrix4(this.at));
        super.box(x, y, z, u, h, w, coat);
      }
    }
    cart(new Parts());
    const cabinet = fittings.find((box) => box.containsPoint(new Vector3(0, 0.55, 0.2)));
    const shelf = fittings.find((box) => box.max.x > 1.25 && box.max.y < 0.25);
    if (!cabinet || !shelf) throw new Error('Missing body or bottle shelf.');
    const touching = fittings.filter((part) => part !== cabinet && part !== shelf && part.intersectsBox(cabinet));
    expect(touching.some((part) => part.intersectsBox(shelf))).toBe(true);
    expect(touching.some((part) => [-0.44, 0.44].every((z) => part.containsPoint(new Vector3(-0.35, 0.3, z))))).toBe(true);
  }
});
