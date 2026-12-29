/**
 * Bare knees beneath fleece sleeves on the steps, and seed 31 with both relaxed hands on a lap in chinos. On the steps one knee is up, on the bench they are level.
 * Wrists and knuckles cleared the cloth even when the curled fingertips went over 20 mm through it.
 */
import { BufferAttribute, BufferGeometry, Matrix4 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { expect, it } from 'vitest';
import { RISER, TREAD_DEPTH } from '../../model/site/flight.js';
import { GRIPS, SUPPORT, bareArm, hand } from '../body/hand.js';
import { company } from '../cast/company.js';
import { dress } from '../cast/dress.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { Crowd } from '../crowd.js';
import { SHEET_H, SHEET_W } from '../draw/atlas.js';
import { blank, doing } from '../draw/doing.js';
import { MeshBuilder, type Mesh } from '../draw/mesh.js';
import { museumPlan } from '../plan.js';
import { Dice } from '../sim/dice.js';
import { figureOf } from '../wear/figures.js';
import { Poser, type Doing } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

/** Bend each vertex with the four bone shares sent to the renderer. */
function posed(mesh: Mesh, skin: Float32Array): BufferGeometry {
  const position = new Float32Array(mesh.position.length);
  for (let i = 0, j = 0; i < position.length; i += 3, j += 4) {
    const x = mesh.position[i] ?? 0, y = mesh.position[i + 1] ?? 0, z = mesh.position[i + 2] ?? 0;
    for (let k = j; k < j + 4; k++) {
      const weight = (mesh.weight[k] ?? 0) / 255;
      if (weight === 0) continue;
      for (let c = 0; c < 3; c++) {
        const b = 12 * (mesh.bone[k] ?? 0) + 4 * c;
        const value = x * (skin[b] ?? 0) + y * (skin[b + 1] ?? 0) + z * (skin[b + 2] ?? 0) + (skin[b + 3] ?? 0);
        position[i + c] = (position[i + c] ?? 0) + weight * value;
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  // Building the tree may reorder triangles. Keep the shared mesh in its original order.
  geometry.setIndex(new BufferAttribute(mesh.index.slice(), 1));
  return geometry;
}

function checkHands(stance: 'behind' | 'front'): void {
  const { members } = company(), poser = new Poser(), skin = new Float32Array(SKIN), identity = new Matrix4();
  const frames: Partial<Doing>[] = [
    { stanceA: stance, holdA: 1 }, { stanceA: stance, holdA: 0.75 }, { stanceA: stance, holdA: 0.95 },
    { stanceA: stance, holdA: 1, stanceB: 'folded', holdB: 0.78 },
  ];
  if (stance === 'front') frames.push(
    { stanceA: 'folded', holdA: 1, stanceB: stance, holdB: 0.22 },
    { stanceA: 'hip', holdA: 1, stanceB: stance, holdB: 0.85 },
    { stanceA: stance, holdA: 0.92, walk: 1, amount: 1 },
  );
  // Include narrow and wide shoulders, a child and the longer index of a visitor who taps the ticket screen.
  for (const [name, grip, ids] of [['man', 'relaxed', [86, 14, 40, 9]], ['woman', 'relaxed', [44, 19, 82]], ['man', 'tap', [108]]] as const) {
    const { body, weights } = figureOf(name), rig = new Rig(body.figure);
    for (const every of [1, 2, 4]) {
      const palm = (side: 0 | 1): Mesh => {
        const out = new MeshBuilder();
        hand(out, body, weights, side, side === 0 && grip === 'tap' ? SUPPORT : GRIPS[grip], 0, every);
        return out.done();
      };
      const left = palm(0), right = palm(1);
      for (const id of ids) {
        const g = members[id]?.guise;
        if (!g?.parts.some((part) => part.startsWith(`arms.${name}.${grip}.`))) throw new Error('Missing hands for the clasp');
        const shoe = shoeOf(g);
        for (const [i, frame] of frames.entries()) {
          poser.pose(rig, g.build, shoe, g.manner, { ...blank(), ...frame });
          rig.pose(poser.local, 0, 0, 0, g.build, skin, 0);
          const a = new MeshBVH(posed(left, skin)), b = posed(right, skin);
          b.boundsTree = new MeshBVH(b);
          const where = `visitor ${String(id)}, detail ${String(every)}, ${stance} frame ${String(i)}`;
          expect(a.intersectsGeometry(b, identity), where).toBe(false);
          if (i !== 0) continue;
          // Even a clean miss is wrong if there is daylight between the hands.
          const gap = a.closestPointToGeometry(b, identity)?.distance ?? Infinity;
          expect(gap / g.build.size, where).toBeLessThan(every === 4 ? 0.012 : 0.006);
          for (const side of [0, 1]) {
            const z = rig.p[(B.hand + side * RIGHT_ARM) * 3 + 2] ?? 0;
            expect(stance === 'front' ? z : -z, where).toBeGreaterThan(0.15 * g.build.size);
          }
        }
      }
    }
  }
}

// Looking up the steps at seed 31, step 381, visitor 86's two palms occupied the same space.
it('brings the hands together behind the back without crossing through each other', () => { checkHands('behind'); });
// At the same step visitor 40's left fingers emerged from inside the right hand in front of his jacket.
it('rests the left fingers over the right hand in front without cutting through it', () => { checkHands('front'); });

it('rests both hands close to the trousers without the fingers cutting through a thigh', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const { body, weights } = figureOf('man'), rig = new Rig(body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const name = 'bottom.chinosM.low', trousers = makeParts([name], () => 0).get(name)?.meshes[0];
  if (!trousers) throw new Error('Missing near mesh for the chinos');
  const hands = ([0, 1] as const).map((side) => {
    const out = new MeshBuilder();
    hand(out, body, weights, side, GRIPS.relaxed, 0, 1);
    const mesh = out.done();
    // A palm without its nail-bearing fingers cannot reproduce this defect.
    expect(mesh.chart.some((v, i) => i % 2 === 1 && v > 0)).toBe(true);
    return mesh;
  });
  const seen = new Set<string>(), identity = new Matrix4();
  for (const p of crowd.people) {
    const member = members[p.id];
    if (!member || p.sit < 1 || (member.habit !== 'sit' && member.habit !== 'bench')) continue;
    const { guise } = member;
    if (!guise.parts.includes(name) || !guise.parts.some((part) => part.startsWith('arms.man.relaxed.'))) continue;
    const d = doing(p, 0, blank());
    poser.pose(rig, guise.build, shoeOf(guise), guise.manner, { ...d, talk: 0, stanceA: 'lap', holdA: 1, stanceB: undefined, holdB: 0 });
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
    const cloth = new MeshBVH(posed(trousers, skin));
    for (const [side, mesh] of hands.entries()) {
      const fingers = posed(mesh, skin), label = `visitor ${String(p.id)}, ${side === 0 ? 'left' : 'right'} hand`;
      fingers.boundsTree = new MeshBVH(fingers);
      expect(cloth.intersectsGeometry(fingers, identity), label).toBe(false);
      // The nearest skin should stay within a finger's breadth of the cloth.
      expect(cloth.closestPointToGeometry(fingers, identity)?.distance ?? Infinity, label).toBeLessThan(0.015);
    }
    seen.add(member.habit);
  }
  expect(seen).toEqual(new Set(['sit', 'bench']));
});

/** The near mesh, at its actual cut and fold depth. */
function near(name: string): Mesh {
  const mesh = makeParts([name], () => 0).get(name)?.meshes[0];
  if (!mesh) throw new Error(`Missing near mesh for ${name}`);
  return mesh;
}

/** The pullover hem is meant to overlap the waistband. Keep only the part of each sleeve that moves with the elbow or forearm. */
function sleeve(top: Mesh, side: 0 | 1): Mesh {
  const arm = new Set<number>([B.elbowHalf + side, B.twist + side, B.forearm + side * RIGHT_ARM]);
  const moves = (i: number): boolean => {
    for (let j = i * 4; j < i * 4 + 4; j++) if ((top.weight[j] ?? 0) > 0 && arm.has(top.bone[j] ?? -1)) return true;
    return false;
  };
  const index: number[] = [];
  for (let j = 0; j < top.index.length; j += 3) {
    const [a = -1, b = -1, c = -1] = top.index.subarray(j, j + 3);
    if (moves(a) && moves(b) && moves(c)) index.push(a, b, c);
  }
  expect(index.length).toBeGreaterThan(0);
  return { ...top, index: Uint32Array.from(index) };
}

it('keeps the bent sweatshirt sleeves outside bare knees with both feet down and either foot drawn up', () => {
  const top = near('top.sweatM'), sleeves = [sleeve(top, 0), sleeve(top, 1)], legs = near('shoes.sneaker.man.bare.0.3');
  const rig = new Rig(figureOf('man').body.figure), poser = new Poser(), skin = new Float32Array(SKIN), identity = new Matrix4();
  for (const [build, tall] of [['slim', 1.9], ['stout', 1.78]] as const) {
    const g = dress({ head: ['bearded', 'fair', 'tousled', 'brown'], build, tall, top: ['sweatM', 'navy'], low: ['shortsM', 'grey'], shoes: ['sneaker', 'white'] }, new Dice(1));
    const shoe = shoeOf(g);
    for (const up of ['neither', 'left', 'right'] as const) {
      const d = blank();
      d.sit = d.holdA = 1;
      d.stanceA = 'elbows';
      d.seat = 2 * RISER;
      // An actual pair's ankles rounded in the hip frame, then seats.ts's drawn foot and its mirror.
      for (const k of [0, 1] as const) {
        const foot = d.ankles[k], sign = k === 0 ? 1 : -1, raised = up === (k === 0 ? 'left' : 'right');
        foot.y = shoe.high + (raised ? RISER : 0);
        if (up === 'neither') {
          foot.x = k === 0 ? 0.082 : -0.195;
          foot.z = k === 0 ? 0.655 : 0.646;
          foot.yaw = k === 0 ? 0.13 : -0.34;
        } else {
          foot.x = sign * 0.1;
          foot.z = 0.13 + 0.17 + (raised ? 0 : TREAD_DEPTH);
          foot.yaw = sign * (raised ? 0.12 : 0.2);
        }
      }
      poser.pose(rig, g.build, shoe, { ...g.manner, stoop: 1.25 }, d);
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, skin, 0);
      const knees = new MeshBVH(posed(legs, skin));
      for (const [side, part] of sleeves.entries()) {
        const cloth = posed(part, skin), label = `${build}, ${up} raised, ${side === 0 ? 'left' : 'right'} sleeve`;
        cloth.boundsTree = new MeshBVH(cloth);
        expect.soft(knees.intersectsGeometry(cloth, identity), label).toBe(false);
      }
    }
  }
});

// In the view behind the steps the dress showed skin above a closed hem. The other two cap sleeves have the same seam and a different cut.
// At the fountain the woman with her hands behind her back showed a spot above the left hem at medium detail.
it.each([['dressW', 48, 1, 0], ['teeW', 82, 1, 0], ['tuckedW', 103, 1, 0], ['tuckedW', 44, 31, 305]] as const)('keeps the bare arm inside the short sleeve of %s on visitor %i', (cut, id, seed, tick) => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, seed);
  while (crowd.ticks < tick) crowd.step();
  const g = members[id]?.guise, person = crowd.people[id], name = g?.parts.find((s) => s.startsWith('top.') && s.split('.')[1] === cut);
  const from = Number(g?.parts.find((s) => s.startsWith('arms.woman.'))?.split('.').slice(3).join('.'));
  if (!g || !person || !name || !(from > 0 && from < 0.2)) throw new Error('Missing short sleeve or upper arm');
  const { body, weights } = figureOf('woman'), rig = new Rig(body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const meshes = makeParts([name], () => 0).get(name)?.meshes, shoe = shoeOf(g);
  poser.pose(rig, g.build, shoe, g.manner, doing(person, 0, blank()));
  rig.pose(poser.local, 0, 0, 0, g.build, skin, 0, shoe);
  for (const [level, step] of [1, 2].entries()) {
    const top = meshes?.[level];
    if (!top) throw new Error('Missing top');
    // The two sleeve rectangles start at (336, 72) on the sheet (wear/finish-top.ts).
    // Each triangle lies in one rectangle. A facing turned under the hem may touch skin.
    const index = top.index.filter((i) => top.kind[i * 4 + 3] === 1 && (top.chart[i * 2] ?? 0) / 65535 > 336 / SHEET_W && (top.chart[i * 2 + 1] ?? 0) / 65535 > 72 / SHEET_H);
    expect(index.length).toBeGreaterThan(0);
    const sleeves = new MeshBVH(posed({ ...top, index }, skin));
    for (const side of [0, 1] as const) {
      const out = new MeshBuilder();
      bareArm(out, body, weights, side, from, 0, step);
      const arm = posed(out.done(), skin);
      arm.boundsTree = new MeshBVH(arm);
      expect.soft(sleeves.intersectsGeometry(arm, new Matrix4()), `${cut}, level ${String(level)}, ${side === 0 ? 'left' : 'right'} arm`).toBe(false);
    }
  }
});
