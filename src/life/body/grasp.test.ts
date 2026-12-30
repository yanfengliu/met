/** At seed 4, step 60 visitor 143 put both hands through the map. Test
 * the actual paired grips, including the trip from carrying to reading. */
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { dress } from '../cast/dress.js';
import { FACES } from '../cast/faces.js';
import { shoeOf, type Guise } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { blank } from '../draw/doing.js';
import type { Mesh } from '../draw/mesh.js';
import { Poser } from '../rig/pose.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import { Rig, SKIN } from '../rig/skin.js';
import { Dice } from '../sim/dice.js';
import { figureOf } from '../wear/figures.js';
import { heldPart } from '../wear/held.js';
import { handFrame } from './hand.js';

function surface(mesh: Mesh, index = Array.from(mesh.index)): MeshBVH {
  const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(mesh.position, 3)).setIndex(index);
  const tree = new MeshBVH(geometry);
  geometry.boundsTree = tree;
  return tree;
}

// Each digit is connected and entirely on the hand bone. Include the
// palm in the crossing test, omitting only the blend into the wrist.
function grip(mesh: Mesh, bone: number) {
  const parent = Int32Array.from({ length: mesh.position.length / 3 }, (_, i) => i);
  const root = (v: number): number => {
    let next = parent[v];
    while (next !== undefined && next !== v) {
      v = next;
      next = parent[v];
    }
    return v;
  };
  const rigid = (v: number): boolean => mesh.bone[4 * v] === bone && mesh.weight[4 * v] === 255;
  const hand: number[] = [], parts = new Map<number, number[]>();
  for (let i = 0; i < mesh.index.length; i += 3) {
    const [a = -1, b = -1, c = -1] = mesh.index.subarray(i, i + 3);
    parent[root(b)] = root(a);
    parent[root(c)] = root(a);
    if (rigid(a) && rigid(b) && rigid(c)) hand.push(a, b, c);
  }
  for (const v of mesh.index) {
    const id = root(v), part = parts.get(id) ?? [];
    part.push(v);
    parts.set(id, part);
  }
  const digits = [...parts.values()].filter(p => p.every(rigid)).map(p => surface(mesh, p));
  return { skin: surface(mesh, hand), digits };
}

function check(part: MeshBVH, holding: ReturnType<typeof grip>, relative: Matrix4, level: number, towardFingers: Vector3): void {
  expect(part.intersectsGeometry(holding.skin.geometry, relative), 'skin through prop').toBe(false);
  expect(holding.digits).toHaveLength(level === 2 ? 2 : 5);
  let opposing = 0;
  for (const digit of holding.digits) {
    const pad = { point: new Vector3(), distance: Infinity, faceIndex: -1 };
    const touch = part.closestPointToGeometry(digit.geometry, relative, undefined, pad);
    if (!touch) throw new Error('Missing contact');
    expect(touch.distance, 'clear of the surface').toBeGreaterThan(0);
    expect(touch.distance, 'pad supporting the prop').toBeLessThan(0.0025);
    if (pad.point.applyMatrix4(relative).sub(touch.point).dot(towardFingers) < 0) opposing++;
  }
  expect(opposing, 'thumb on the other side').toBe(1);
}

function arms(guise: Guise): readonly Mesh[] {
  const name = guise.parts.find(p => p.startsWith('arms.'));
  if (!name) throw new Error('Missing arms');
  return makeParts([name], () => 0).get(name)?.meshes ?? [];
}

const { members } = company();
it.each([38, 87, 94, 143])('holds both leaves as visitor %i raises the map', id => {
  const g = members[id]?.guise;
  if (!g || !g.parts.some(p => p.startsWith('held.map.'))) throw new Error('Missing map reader');
  const { body } = figureOf(FACES[g.face].figure), map = heldPart('map', body), hands = arms(g);
  const back = new Vector3(...handFrame(body, 1).back);
  const poser = new Poser(), rig = new Rig(body.figure), skin = new Float32Array(SKIN), shoe = shoeOf(g);
  const at = (j: number): Matrix4 => new Matrix4().fromArray([...skin.subarray(12 * j, 12 * j + 12), 0, 0, 0, 1]).transpose();
  const poses = [0, 0.5, 0.9, 1].map(t => {
    const d = blank();
    d.stanceA = 'hip';
    if (id === 38) {
      d.sit = 1;
      d.seat = 0.42;
      d.stanceA = 'lap';
    }
    d.holdA = 1;
    d.stanceB = 'map';
    d.holdB = t;
    poser.pose(rig, g.build, shoe, g.manner, d);
    rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, g.build, skin, 0, shoe);
    const right = at(B.hand + RIGHT_ARM);
    const wrist = new Vector3().fromArray(rig.p, 3 * (B.hand + RIGHT_ARM));
    return { relative: right.invert().multiply(at(B.hand)), wrist };
  });
  expect((poses[3]?.wrist.y ?? 0) - (poses[0]?.wrist.y ?? 0), 'lift to read').toBeGreaterThan(0.035);
  for (const level of [0, 1, 2]) {
    const pair = hands[level], sheet = map[level];
    if (!pair || !sheet) throw new Error('Missing level of detail');
    const paper = surface(sheet), left = grip(pair, B.hand), right = grip(pair, B.hand + RIGHT_ARM);
    check(paper, right, new Matrix4(), level, back);
    for (const { relative } of poses) {
      expect(right.skin.intersectsGeometry(left.skin.geometry, relative), 'hands through each other').toBe(false);
      check(paper, left, relative, level, back);
    }
  }
});

// There is no cup in the current cast. Give one reader of each build a
// cup through the wardrobe, exercising the grip selected for the worker.
it.each([87, 143])('supports the cup by its sleeve on visitor %i', id => {
  const clothes = members[id]?.wearing;
  if (!clothes) throw new Error('Missing cup fixture');
  const g = dress({ ...clothes, held: 'cup' }, new Dice(3));
  const { body } = figureOf(FACES[g.face].figure), cup = heldPart('cup', body), hands = arms(g);
  const along = new Vector3(...handFrame(body, 1).along);
  for (const level of [0, 1, 2]) {
    const pair = hands[level], shell = cup[level];
    if (!pair || !shell) throw new Error('Missing level of detail');
    check(surface(shell), grip(pair, B.hand + RIGHT_ARM), new Matrix4(), level, along);
  }
});
