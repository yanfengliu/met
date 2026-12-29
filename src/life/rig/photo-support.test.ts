/** A two-handed photograph. Check the moving support hand against
 * the actual case and the hand holding it, down to the fingertips. */
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { expect, it } from 'vitest';
import { GRIPS, SUPPORT, hand, handFrame } from '../body/hand.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { MeshBuilder } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { heldPart, readingPoint } from '../wear/held.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

function surface(mesh: Mesh) {
  const shape = new BufferGeometry(), points = new BufferAttribute(mesh.position.slice(), 3);
  shape.setAttribute('position', points);
  shape.setIndex(Array.from(mesh.index));
  const tree = new MeshBVH(shape);
  shape.boundsTree = tree;
  // The fingers go with the hand. The base of the palm shares its
  // movement with the forearm, so use the same byte weights as the page.
  const pose = (skin: Float32Array): void => {
    const p = new Vector3();
    for (let i = 0; i < points.count; i++) {
      p.fromArray(mesh.position, 3 * i);
      let x = 0, y = 0, z = 0;
      for (let j = 4 * i; j < 4 * i + 4; j++) {
        const w = (mesh.weight[j] ?? 0) / 255;
        if (!w) continue;
        const b = 12 * (mesh.bone[j] ?? NaN);
        const row = (r: number): number => (skin[r] ?? NaN) * p.x + (skin[r + 1] ?? NaN) * p.y + (skin[r + 2] ?? NaN) * p.z + (skin[r + 3] ?? NaN);
        x += w * row(b);
        y += w * row(b + 4);
        z += w * row(b + 8);
      }
      points.setXYZ(i, x, y, z);
    }
    shape.computeBoundingBox();
    tree.refit();
  };
  return { shape, tree, pose };
}

it.each(['man', 'woman'] as const)('braces a raised phone from below with the free hand on the %s', (name) => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const p = crowd.people.find((actor) => {
    const m = members[actor.id];
    return m?.wearing.held === 'phone' && FACES[m.guise.face].figure === name &&
      m.guise.parts.some((part) => part.startsWith('arms.' + name + '.phone.')) && !doing(actor, 1, blank()).oneHand;
  });
  const g = p && members[p.id]?.guise;
  if (!p || !g) throw new Error('No two-handed photographer');
  const { body, weights } = figureOf(name), rig = new Rig(body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const palm = (side: 0 | 1) => {
    const out = new MeshBuilder();
    hand(out, body, weights, side, side === 0 ? SUPPORT : GRIPS.phone, 0, 1);
    return surface(out.done());
  };
  const device = heldPart('phone', body)[0];
  if (!device) throw new Error('Missing phone');
  const phone = surface(device), left = palm(0), right = palm(1), same = new Matrix4();
  const { along, thumb } = handFrame(body, 1);
  const centre = new Vector3(...readingPoint('phone', body));
  const up = new Vector3(...thumb).multiplyScalar(0.8).addScaledVector(new Vector3(...along), 0.6);

  const check = (hold: number, yaw: number, pitch: number, reading: boolean): void => {
    const d = doing(p, 1, blank());
    d.sit = d.walk = d.talk = d.low = d.shift = 0;
    d.stanceA = reading ? 'phoneTwo' : undefined;
    d.holdA = reading ? 1 : 0;
    d.stanceB = 'photo';
    d.holdB = hold;
    d.lookYaw = 0.84 * yaw;
    d.gazeX = 0.16 * yaw;
    d.lookPitch = 0.86 * pitch;
    d.gazeY = 0.14 * pitch;
    poser.pose(rig, g.build, shoeOf(g), g.manner, d);
    rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, g.build, skin, 0);
    left.pose(skin);
    right.pose(skin);
    // The rigid case turns with the right wrist. Measure in its build coordinates.
    const at = (B.hand + RIGHT_ARM) * 12;
    const toCase = new Matrix4().fromArray([...skin.subarray(at, at + 12), 0, 0, 0, 1]).transpose().invert();
    const stamp = [name, hold, yaw, pitch, reading ? 'reading' : 'raising'].join(' ');
    expect(right.tree.intersectsGeometry(left.shape, same), 'hands ' + stamp).toBe(false);
    expect(phone.tree.intersectsGeometry(left.shape, toCase), 'case ' + stamp).toBe(false);
    if (hold < 1) return;
    const near = phone.tree.closestPointToGeometry(left.shape, toCase);
    if (!near) throw new Error('Missing support hand');
    // Within the width of the bezel, against the lowest third of the 148 mm case.
    expect(near.distance, 'support gap ' + stamp).toBeLessThan(0.002);
    expect(near.point.sub(centre).dot(up), 'support height ' + stamp).toBeLessThan(-0.025);
  };
  for (const reading of [false, true]) for (let i = 0; i < 8; i++) check(i / 8, -0.47, 0.36, reading);
  for (const yaw of [-1.2, 0, 1.2]) for (const pitch of [-0.4, 0.36, 0.72]) check(1, yaw, pitch, true);
});
