/**
 * What the planting layer leaves out cannot be seen: rays through the finished model, as ./outlook.ts and ./sight.ts were made from it.
 * - From inside: from no visitor's eye does an opening of two square degrees show the outside in a way the plan says is shut. The test names each place and way
 *   that does: a new window or door is then added to the plan by giving that square, and those 3 m round it, a letter with that way in it.
 * - From outside: no ray reaches a tree that `Sight` takes to be behind one of the museum's walls, but for one in a hundred through two windows of a wing that
 *   chance to line up.
 * Glass, and what is drawn only near by, stops no ray; neither do pieces under 0.9 m, which hide nothing worth a tree.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, PerspectiveCamera, Ray, Sphere, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { collectStep } from '../build/kit.js';
import type { CollectedPiece } from '../build/kit.js';
import { SEQUENCE } from '../build/sequence.js';
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y, SECOND_FLOOR_Y, SITE_MAX_X, SITE_MIN_X } from '../model/frame.js';
import { insideFootprint } from '../model/site/footprint.js';
import { PARK_PLANTS } from '../model/site/park-trees.js';
import { ALLEE_PLANTS, GROVE_PLANTS } from '../model/site/plaza-trees.js';
import { seeded } from '../model/site/random.js';
import { WAYS_ROUND, indoors, outlook } from './outlook.js';
import { Sight } from './sight.js';

const EYE = 1.62;

/** The model's opaque pieces but for its grounds, as one tree of triangles. */
function solid(): MeshBVH {
  const box = new Vector3();
  const large = ({ geometry, material, matrix }: CollectedPiece): boolean => {
    if (Array.isArray(material) || material.transparent || material.userData['solid'] === false || material.userData['sight'] !== undefined) return false;
    if (geometry.boundingBox === null) geometry.computeBoundingBox();
    geometry.boundingBox?.getSize(box);
    const e = matrix.elements;
    return Math.max(Math.hypot(e[0], e[1], e[2]) * box.x, Math.hypot(e[4], e[5], e[6]) * box.y, Math.hypot(e[8], e[9], e[10]) * box.z) > 0.9;
  };
  const pieces = SEQUENCE.filter(({ id }) => !/^(site|plaza|steps)-/.test(id)).flatMap((step) => collectStep(step).pieces.filter(large));
  const position = new Float32Array(9 * pieces.reduce((sum, { geometry }) => sum + (geometry.getIndex()?.count ?? geometry.getAttribute('position').count) / 3, 0));
  const v = new Vector3();
  let at = 0;
  for (const { geometry, matrix } of pieces) {
    const [corners, index] = [geometry.getAttribute('position'), geometry.getIndex()];
    for (let k = 0; k < (index?.count ?? corners.count); k += 1, at += 3) v.fromBufferAttribute(corners, index?.getX(k) ?? k).applyMatrix4(matrix).toArray(position, at);
  }
  const whole = new BufferGeometry();
  whole.setAttribute('position', new BufferAttribute(position, 3));
  return new MeshBVH(whole, { indirect: true });
}

let bvh: MeshBVH;
beforeAll(() => {
  bvh = solid();
}, 60_000);

const ray = new Ray();
/** How far a ray runs before it meets something, metres. */
function free(from: Vector3, way: Vector3): number {
  ray.origin.copy(from);
  ray.direction.copy(way);
  return bvh.raycastFirst(ray, DoubleSide)?.distance ?? Infinity;
}

/** Rays this far apart, five by five, tell how large an opening is. */
const APART = (0.4 * Math.PI) / 180;
const FAN = [-2, -1, 0, 1, 2].flatMap((a) => [-2, -1, 0, 1, 2].map((b) => [a * APART, b * APART] as const));
const toward = (turn: number, rise: number): Vector3 => new Vector3(Math.cos(rise) * Math.cos(turn), Math.sin(rise), Math.cos(rise) * Math.sin(turn));

describe('the planting as the museum hides it', () => {
  it('lies in the ways the plan gives, from random places on every floor', () => {
    const random = seeded(4711);
    const down = new Vector3(0, -1, 0);
    const missed = new Set<string>();
    const eyes = [0, 0, 0];
    let blind = 0;
    [GROUND_FLOOR_Y, MAIN_FLOOR_Y, SECOND_FLOOR_Y].forEach((level, floor) => {
      while ((eyes[floor] ?? 0) < 200) {
        const eye = new Vector3(-150 + 300 * random(), level + EYE, -178 + 186 * random());
        if (!insideFootprint(eye.x, eye.z) || Math.abs(free(eye, down) - EYE) > 0.9) continue;
        eyes[floor] = (eyes[floor] ?? 0) + 1;
        expect(indoors(eye.x, eye.y, eye.z)).toBe(true);
        const ways = outlook(eye.x, eye.y, eye.z);
        if (ways === 0) blind += 1;
        for (let k = 0; k < 64; k += 1) {
          const turn = (2 * Math.PI * (k + random())) / 64;
          const rise = ((random() < 0.6 ? 14 : 58) * (random() - 0.42) * Math.PI) / 180;
          const sector = Math.floor((turn / (2 * Math.PI)) * WAYS_ROUND);
          if ((ways >> sector) & 1) continue;
          const way = toward(turn, rise);
          const far = free(eye, way);
          // The last of the museum the ray passes over.
          let last = 0;
          for (let s = 0; s < Math.min(far, 330); s += 1) if (insideFootprint(eye.x + way.x * s, eye.z + way.z * s)) last = s;
          if (far < last + 2) continue;
          // Out there it can meet a tree near by or a house over the avenue, or else the sky alone.
          const [y, flat] = [eye.y + way.y * last, Math.hypot(way.x, way.z)];
          const tree = y + (4 * way.y) / flat < 29;
          const house = way.z > 0.05 && y + (way.y / way.z) * (50 - eye.z - way.z * last) < 95;
          if (!tree && !house) continue;
          if (FAN.filter(([a, b]) => free(eye, toward(turn + a, rise + b)) > last + 2).length < 13) continue;
          missed.add(`floor ${String(floor)}, X ${eye.x.toFixed(1)}, Z ${eye.z.toFixed(1)}: way ${String(sector)}`);
        }
      }
    });
    expect([...missed]).toEqual([]);
    // The plan is worth its keep: many places face no window.
    expect(blind).toBeGreaterThan(0.25 * 600);
  });

  it('is never seen past a wall that Sight says hides it', () => {
    const random = seeded(815);
    const trees = [...PARK_PLANTS, ...GROVE_PLANTS, ...ALLEE_PLANTS].map(({ x, y, z, scale }) => new Sphere(new Vector3(x, y + 8 * scale, z), 7 * scale));
    const [sight, camera] = [new Sight(), new PerspectiveCamera(60, 16 / 9, 0.1, 5000)];
    const seen: string[] = [];
    let hidden = 0;
    for (let n = 0; n < 90; n += 1) {
      // A third on the ground, the rest over it, up to where the roofs hide little.
      const [x, z] = [SITE_MIN_X + (SITE_MAX_X - SITE_MIN_X) * random(), random() < 0.5 ? 4 + 60 * random() : -230 + 230 * random()];
      const eye = new Vector3(x, n % 3 === 0 ? 1.7 : 4 + 60 * random(), z);
      if (insideFootprint(x, z)) continue;
      for (const tree of trees) {
        if (random() < 0.5 || tree.distanceToPoint(eye) < 5) continue;
        camera.position.copy(eye);
        camera.lookAt(tree.center);
        camera.updateMatrixWorld();
        sight.look(camera);
        if (sight.sees(tree)) continue;
        hidden += 1;
        for (let k = 0; k < 6; k += 1) {
          const to = new Vector3(2 * random() - 1, 2 * random() - 1, 2 * random() - 1).setLength(tree.radius * random()).add(tree.center);
          const long = to.distanceTo(eye);
          if (free(eye, to.sub(eye).normalize()) > long) seen.push(`from ${eye.toArray().map((v) => v.toFixed(1)).join()} a tree at ${tree.center.toArray().map((v) => v.toFixed(1)).join()}`);
        }
      }
    }
    expect(seen.length, seen.slice(0, 5).join('; ')).toBeLessThan(0.01 * 6 * hidden);
    expect(hidden).toBeGreaterThan(200);
  });
});
