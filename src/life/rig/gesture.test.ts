/** In the Great Hall two speakers kept lifting both hands to the same height. */
import { Quaternion, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { blank, doing } from '../draw/doing.js';
import { HALL } from '../plan.js';
import { Person } from '../sim/person.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

it('lets a standing speaker lead with one hand and relax it at the end of a reply', () => {
  const { members, parties } = company(), frames = parties.flatMap((party) => party.members);
  const poser = new Poser(), skin = new Float32Array(SKIN);
  // Keep the clip, direction and speech weight the same. These three visitors
  // use the right hand, the left hand and both hands respectively.
  for (const [id, side] of [[131, -1], [133, 1], [132, 0]] as const) {
    const g = members[id]?.guise, frame = frames[id];
    if (!g || !frame) throw new Error('Missing speaker');
    const rig = new Rig(figureOf(FACES[g.face].figure).body.figure);
    const d = doing(new Person(id, HALL, frame, () => 0.5), 1, blank());
    const wrists = (talk: number): Vector3 => {
      d.talk = talk;
      poser.pose(rig, g.build, shoeOf(g), g.manner, d);
      rig.pose(poser.local, 0, 0, 0, g.build, skin, 0);
      const left = new Vector3().fromArray(rig.p, B.hand * 3);
      const right = new Vector3().fromArray(rig.p, (B.hand + RIGHT_ARM) * 3);
      return left.sub(right).applyQuaternion(new Quaternion().fromArray(rig.q, B.spine2 * 4).invert());
    };
    for (let i = 0; i < 32; i++) {
      d.clip = i / 4;
      const atRest = wrists(0), reply = wrists(0.85);
      // One hand should come up and forward at least a palm ahead of the
      // other. A two-handed gesture stays within about a hand's length.
      if (side === 0) expect(Math.hypot(reply.y, reply.z)).toBeLessThan(0.15);
      else {
        expect(side * reply.y).toBeGreaterThan(0.08);
        expect(side * reply.z).toBeGreaterThan(0.08);
      }
      expect(Math.hypot(atRest.y, atRest.z)).toBeLessThan(0.02);
      expect(wrists(0).toArray()).toEqual(atRest.toArray());
    }
  }
});
