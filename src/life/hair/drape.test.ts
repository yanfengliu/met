/** The back of the trench collar used to come through the centre of the hair. */
import { Matrix4, Quaternion, Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import type { Mesh } from '../draw/mesh.js';
import { museumPlan } from '../plan.js';
import { Poser } from '../rig/pose.js';
import { B } from '../rig/skeleton.js';
import { Rig, SKIN } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';

/** Cast through the middle of the nape from behind. A loose strand cannot cover a hole. */
function surface(mesh: Mesh, bones: Matrix4[], neck: Vector3, turn: Quaternion): number[] {
  const point = new Vector3();
  const points = Array.from({ length: mesh.position.length / 3 }, (_, i) => {
    const p = new Vector3();
    for (let j = 4 * i; j < 4 * i + 4; j++) {
      const w = mesh.weight[j] ?? 0, m = bones[mesh.bone[j] ?? 0];
      if (w > 0 && m) p.addScaledVector(point.fromArray(mesh.position, i * 3).applyMatrix4(m), w / 255);
    }
    return p.sub(neck).applyQuaternion(turn).multiplyScalar(1000);
  });
  const at = (i: number): Vector3 => {
    const v = points[mesh.index[i] ?? -1];
    if (!v) throw Error('Missing drape vertex');
    return v;
  };
  // Exclude triangles outside the sample rectangle once for all the rays.
  const triangles: [Vector3, Vector3, Vector3][] = [];
  for (let i = 0; i < mesh.index.length; i += 3) {
    if (mesh.kind[4 * (mesh.index[i] ?? -1) + 3] === 5) continue;
    const a = at(i), b = at(i + 1), c = at(i + 2);
    if (Math.max(a.x, b.x, c.x) < -40 || Math.min(a.x, b.x, c.x) > 40) continue;
    if (Math.max(a.y, b.y, c.y) < 12 || Math.min(a.y, b.y, c.y) > 48) continue;
    triangles.push([a, b, c]);
  }
  const ray = new Ray(new Vector3(), new Vector3(0, 0, 1)), result: number[] = [];
  for (let y = 12; y <= 48; y += 4) for (let x = -40; x <= 40; x += 10) {
    ray.origin.set(x, y, -250);
    let z = Infinity;
    for (const [a, b, c] of triangles) if (ray.intersectTriangle(a, b, c, false, point)) z = Math.min(z, point.z);
    if (!Number.isFinite(z)) throw Error('Missing nape surface');
    result.push(z);
  }
  return result;
}

it('keeps the collar behind long hair as it crosses the nape', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 1);
  const top = 'top.trenchW', hair = 'hair.long.trenchW', made = makeParts([top, hair], () => 0);
  const rig = new Rig(figureOf('woman').body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const builds = new Set<number>();
  for (const p of crowd.people) {
    const g = members[p.id]?.guise;
    if (!g?.parts.includes(hair) || !g.parts.includes(top)) continue;
    builds.add(g.build.deep);
    // A glance up and to the side at seed 1, step 900, brought the collar
    // through the hair again. Replay those angles on both sides of each build.
    const shoe = shoeOf(g), current = doing(p, 0, blank());
    for (const target of [current, ...[-0.774, 0.774].map((lookYaw) => ({ ...current, lookYaw, lookPitch: 0.214 }))]) {
      poser.pose(rig, g.build, shoe, g.manner, target);
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, skin, 0, shoe);
      const bones = Array.from({ length: SKIN / 12 }, (_, i) => new Matrix4().fromArray([...skin.subarray(i * 12, i * 12 + 12), 0, 0, 0, 1]).transpose());
      const neck = new Vector3().fromArray(rig.p, B.neck * 3), turn = new Quaternion().fromArray(rig.q, B.spine2 * 4).invert();
      for (const level of [0, 1, 2]) {
        const cloth = made.get(top)?.meshes[level], locks = made.get(hair)?.meshes[level];
        if (!cloth || !locks) throw Error('Missing coat or hair');
        const coat = surface(cloth, bones, neck, turn), back = surface(locks, bones, neck, turn);
        const gap = Math.min(...coat.map((z, i) => z - (back[i] ?? Infinity)));
        expect.soft(gap, `visitor ${String(p.id)} at level ${String(level)} yaw ${String(target.lookYaw)}`).toBeGreaterThan(0);
      }
    }
  }
  expect(builds.size).toBeGreaterThanOrEqual(3);
});
