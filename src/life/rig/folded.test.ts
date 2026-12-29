/** A folded speaker in the Great Hall, and the smaller bare-armed visitor nearby.
 * Keep the act fixed so a new choice of conversation cannot bypass either pose. */
import { BufferAttribute, BufferGeometry, Line3, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { blank } from '../draw/doing.js';
import type { Mesh } from '../draw/mesh.js';
import { figureOf } from '../wear/figures.js';
import { makeTop } from '../wear/wardrobe.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

/** Closest distance between elbow-to-wrist segments. For parallel or
 * diverging arms an endpoint is closer than any interior crossing. */
function distance(left: Line3, right: Line3): number {
  const a = left.delta(new Vector3()), b = right.delta(new Vector3()), w = new Vector3().subVectors(left.start, right.start);
  const cross = new Vector3().crossVectors(a, b), area = cross.lengthSq();
  const s = new Vector3().crossVectors(b, w).dot(cross);
  const t = new Vector3().crossVectors(a, w).dot(cross);
  if (area > 0 && s >= 0 && s <= area && t >= 0 && t <= area) return Math.abs(w.dot(cross)) / Math.sqrt(area);
  const gap = (arm: Line3, p: Vector3): number => arm.closestPointToPoint(p, true, new Vector3()).distanceTo(p);
  return Math.min(gap(left, right.start), gap(left, right.end), gap(right, left.start), gap(right, left.end));
}

it.each([
  { id: 131, top: 'jacketM', seconds: 8, ease: 0.02 },
  { id: 136, top: 'teeM', seconds: 2, ease: 0 },
])('keeps folded forearms together without crossing through each other on $top', ({ id, top, seconds, ease }) => {
  const g = company().members[id]?.guise;
  if (!g || !g.parts.some((name) => name.split('.')[1] === top)) throw new Error('Missing folded visitor');
  const rig = new Rig(figureOf(FACES[g.face].figure).body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const d = blank(), joint = (bone: number): Vector3 => new Vector3().fromArray(rig.p, bone * 3);
  d.stanceA = 'folded';
  d.holdA = 1;
  d.clip = seconds;
  for (const talk of [0, 0.85]) {
    d.talk = talk;
    poser.pose(rig, g.build, shoeOf(g), g.manner, d);
    rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, g.build, skin, 0);
    const left = new Line3(joint(B.forearm), joint(B.hand));
    const right = new Line3(joint(B.forearm + RIGHT_ARM), joint(B.hand + RIGHT_ARM));
    // In a fold the wrists have traded sides relative to the elbows.
    const width = left.start.clone().sub(right.start);
    expect(right.end.clone().sub(left.end).dot(width)).toBeGreaterThan(0);
    // The middle of each forearm is roughly 34 mm in radius (body/form.ts).
    // Allow 8 mm of flattening on either arm and half the sleeve ease to
    // compress, or about 12 mm of air per side before the fold looks loose.
    const gap = distance(left, right) / (g.build.size * g.build.limb);
    expect(gap, 'forearm separation in metres at standard size').toBeGreaterThan(0.052 + ease);
    expect(gap).toBeLessThan(0.092 + 2 * ease);
  }
});

/** Apply the same four bone shares as the renderer. Only compare the
 * moving sleeves, since both sides of the coat meet at the chest. */
function sleeve(mesh: Mesh, skin: Float32Array, side: 0 | 1): BufferGeometry {
  const bones = new Set<number>([B.elbowHalf + side, B.twist + side, B.forearm + side * RIGHT_ARM]);
  const position = new Float32Array(mesh.position.length), arm = new Set<number>();
  for (let v = 0; v < position.length / 3; v++) {
    const i = v * 3, x = mesh.position[i] ?? 0, y = mesh.position[i + 1] ?? 0, z = mesh.position[i + 2] ?? 0;
    for (let j = v * 4; j < v * 4 + 4; j++) {
      const share = (mesh.weight[j] ?? 0) / 255, bone = mesh.bone[j] ?? 0;
      if (share === 0) continue;
      // Include the upper sleeve where the fingertips curl past the elbow.
      // A small pull from the shoulder on the chest does not count.
      if (bones.has(bone) || (bone === B.arm + side * RIGHT_ARM && share > 0.5)) arm.add(v);
      for (let c = 0; c < 3; c++) {
        const row = bone * 12 + c * 4;
        const at = x * (skin[row] ?? 0) + y * (skin[row + 1] ?? 0) + z * (skin[row + 2] ?? 0) + (skin[row + 3] ?? 0);
        position[i + c] = (position[i + c] ?? 0) + share * at;
      }
    }
  }
  const faces: number[] = [];
  for (let i = 0; i < mesh.index.length; i += 3) {
    const [a = -1, b = -1, c = -1] = mesh.index.subarray(i, i + 3);
    if (arm.has(a) && arm.has(b) && arm.has(c)) faces.push(a, b, c);
  }
  expect(faces.length).toBeGreaterThan(0);
  return new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3)).setIndex(faces);
}

/** The palm and fingers move rigidly with the hand. Skip the blend into
 * the wrist so a near cuff cannot stand in for the fingers. */
function handGap(arms: Mesh, skin: Float32Array, side: 0 | 1, opposite: MeshBVH): number {
  const bone = B.hand + side * RIGHT_ARM, rows = skin.subarray(12 * bone, 12 * bone + 12);
  const pose = new Matrix4().fromArray([...rows, 0, 0, 0, 1]).transpose(), point = new Vector3();
  let nearest = Infinity;
  for (let v = 0; v < arms.position.length / 3; v++) {
    if (arms.bone[4 * v] !== bone || arms.weight[4 * v] !== 255) continue;
    point.fromArray(arms.position, 3 * v).applyMatrix4(pose);
    nearest = Math.min(nearest, opposite.closestPointToPoint(point)?.distance ?? Infinity);
  }
  return nearest;
}

it('keeps the folded trench coat sleeves clear of each other during speech', () => {
  const { members } = company(), coats = makeTop('trenchW').part(0).meshes;
  const rig = new Rig(figureOf('woman').body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const d = blank(), identity = new Matrix4();
  d.stanceA = 'folded';
  d.holdA = 1;
  d.clip = 8;
  // Seed 1 opens with visitor 118 already folded. The same cut also
  // fits two narrower builds. Check all three without redrawing the crowd.
  for (const id of [118, 60, 119]) {
    const g = members[id]?.guise;
    if (!g?.parts.includes('top.trenchW')) throw new Error('Missing visitor in a trench coat');
    const arms = g.parts.find((part) => part.startsWith('arms.'));
    if (!arms) throw new Error('Missing arms for coat wearer');
    const pair = makeParts([arms], () => 0).get(arms);
    for (const talk of [0, 0.85]) {
      d.talk = talk;
      poser.pose(rig, g.build, shoeOf(g), g.manner, d);
      rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, g.build, skin, 0);
      for (const level of [0, 1]) {
        const coat = coats[level], hands = pair?.meshes[level];
        if (!coat || !hands) throw new Error('Missing sleeve or hand mesh');
        const left = new MeshBVH(sleeve(coat, skin, 0)), cloth = sleeve(coat, skin, 1);
        const right = new MeshBVH(cloth);
        cloth.boundsTree = right;
        const where = `visitor ${String(id)}, speech ${String(talk)}, detail ${String(level)}`;
        expect.soft(left.intersectsGeometry(cloth, identity), where).toBe(false);
        // A loose fold can show about a finger's width of air, even with
        // the coarser mesh. Each hand must reach the opposite sleeve.
        const limit = 0.02 * g.build.size;
        expect.soft(handGap(hands, skin, 0, right), `left hand, ${where}`).toBeLessThan(limit);
        expect.soft(handGap(hands, skin, 1, left), `right hand, ${where}`).toBeLessThan(limit);
      }
    }
  }
});
