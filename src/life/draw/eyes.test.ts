/** The direction in which the drawn pupils turn should meet the displayed surface in the posed hand. */
import { Box3, Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { headFrame } from '../body/head.js';
import { handFrame } from '../body/hand.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { museumPlan } from '../plan.js';
import { Dice } from '../sim/dice.js';
import { carry } from '../sim/manners.js';
import { Poser } from '../rig/pose.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import { Rig, SKIN } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { heldPart } from '../wear/held.js';
import { blank, doing } from './doing.js';
import { meetEyes, writeEyes } from './eyes.js';

function matrix(skin: Float32Array, b: number): Matrix4 {
  return new Matrix4().fromArray([...skin.subarray(b * 12, b * 12 + 12), 0, 0, 0, 1]).transpose();
}

it('reads the raised phone on the steps and follows the subject when turning the camera', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  for (let i = 0; i < 381; i++) crowd.step();
  const poser = new Poser(), bones = new Float32Array(SKIN), live = new Float32Array(4);
  for (const [id, stance, yaw, pitch] of [
    [26, 'phone', 0, -0.533], [3, 'phoneTwo', 0, -0.533], [102, 'phoneTwo', 0, -0.533],
    [85, 'photo', 0, 0.37], [144, 'photo', -0.94, 0.27], [145, 'photo', 0.94, 0.45],
  ] as const) {
    const member = members[id], p = crowd.people[id];
    if (member?.wearing.held !== 'phone' || !p) throw new Error('Missing reader');
    const g = member.guise, f = FACES[g.face].figure, { body } = figureOf(f);
    const rig = new Rig(body.figure), d = doing(p, 1, blank());
    Object.assign(d, { stanceA: stance, holdA: 1, stanceB: undefined, holdB: 0, lookYaw: yaw, lookPitch: pitch, gazeX: yaw * 0.16 / 0.84, gazeY: pitch * 0.14 / 0.86 });
    poser.pose(rig, g.build, shoeOf(g), g.manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, bones, 0);
    const head = matrix(bones, B.head), hand = matrix(bones, B.hand + RIGHT_ARM);
    const { eyes, scale } = headFrame(body), mesh = heldPart('phone', body)[0];
    if (!mesh) throw new Error('Missing display');
    const target = new Box3().setFromArray(mesh.position).getCenter(new Vector3()).applyMatrix4(hand);
    const normal = new Vector3().fromArray(handFrame(body, 1).back).transformDirection(hand);
    const mid = new Vector3().fromArray(eyes).add(new Vector3(0, 0, 0.056 * scale)).applyMatrix4(head);
    const ray = target.clone().sub(mid);
    expect(ray.length()).toBeGreaterThan(0.16);
    expect(ray.length()).toBeLessThan(0.5);
    expect(ray.angleTo(normal), 'angle ' + String(id)).toBeLessThan(0.38);
    if (stance === 'photo') {
      const yawTo = d.yaw + yaw / 0.84, elevation = pitch / 0.86;
      const subject = new Vector3(Math.sin(yawTo) * Math.cos(elevation), Math.sin(elevation), Math.cos(yawTo) * Math.cos(elevation));
      expect(normal.angleTo(subject), 'subject ' + String(id)).toBeLessThan(0.02);
    }
    const convergence = writeEyes(live, 0, bones, 0, d, f, 381 / 60, id, 'phone');
    expect(convergence).toBeGreaterThan(0.6);
    // Test each eye separately. A 3.5-degree error at 40 cm would miss the middle by 24 mm.
    for (const side of [-1, 1]) {
      const origin = new Vector3().fromArray(eyes).add(new Vector3(side * 0.0315 * scale, 0, 0.056 * scale)).applyMatrix4(head);
      const x = ((live[0] ?? 0) - side * convergence) / 12, y = (live[1] ?? 0) / 12;
      const look = new Vector3(x, y, Math.sqrt(1 - x * x - y * y)).transformDirection(head);
      expect(look.angleTo(target.clone().sub(origin)), stance + ' ' + String(id)).toBeLessThan(0.061);
    }
  }
});

it('looks up at the approaching visitor and leaves other poses free to look around', () => {
  const d = blank(), skin = new Float32Array(SKIN), live = new Float32Array(4);
  d.stanceA = 'phone';
  d.holdA = 1;
  d.lookPitch = 0.1;
  d.gazeX = 0.14;
  d.gazeY = -0.06;
  for (const held of ['phone', 'cup', undefined] as const) {
    expect(writeEyes(live, 0, skin, 0, d, 'woman', 13, 8, held)).toBe(0);
    expect(live[0]).toBeCloseTo(12 * Math.sin(0.14));
    expect(live[1]).toBeCloseTo(12 * Math.sin(-0.06));
  }
});

it('keeps the same listener when a conversation continues past the end of a gesture', () => {
  const { parties } = company(), crowd = new Crowd(museumPlan(), parties, 31), p = crowd.people[32];
  if (!p) throw new Error('Missing companion');
  for (let i = 0; i < 378; i++) crowd.step();
  const left = p.until;
  for (let i = 0; i < 3; i++) {
    expect(p.act).toBe('talk');
    expect(p.who).toBe(31);
    if (i < 2) crowd.step();
  }
  expect(p.until).toBeGreaterThan(left);
});

it('keeps sight of a listener while talking, seated or standing', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const poser = new Poser(), bones = new Float32Array(SKIN), live = new Float32Array(4);
  let worst = 0, count = 0;
  for (const id of [25, 26, 118, 119]) {
    const member = members[id], p = crowd.people[id];
    if (!member || !p) throw new Error('Missing speaker');
    const g = member.guise, f = FACES[g.face].figure, rig = new Rig(figureOf(f).body.figure);
    for (const across of [-2, -1.54, -0.8, 0.25, 1.54, 2]) for (let k = 0; k < 13; k++) {
      const d = doing(p, 1, blank()), elevation = 0.21 * Math.sin(k), azimuth = d.yaw + across;
      d.walk = d.holdA = d.holdB = 0;
      d.motion = d.sit > 0 ? 'sitting-talking' : 'talking';
      d.talk = 0.85;
      d.clip = k / 3;
      d.lookYaw = across * (Math.abs(across) > 1.54 ? 0.875 : 0.84);
      d.gazeX = across - d.lookYaw;
      d.lookPitch = elevation * 0.86;
      d.gazeY = elevation - d.lookPitch;
      poser.pose(rig, g.build, shoeOf(g), g.manner, d);
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, bones, 0);
      writeEyes(live, 0, bones, 0, d, f, d.clip, id);
      const x = (live[0] ?? 0) / 12, y = (live[1] ?? 0) / 12;
      const look = new Vector3(x, y, Math.sqrt(1 - x * x - y * y)).transformDirection(matrix(bones, B.head));
      const listener = new Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));
      worst = Math.max(worst, look.angleTo(listener));
      count++;
    }
  }
  expect(count).toBe(312);
  // A 6 cm margin to either side of the bridge of the nose at conversational distance (80 cm).
  expect(worst).toBeLessThan(Math.atan(0.06 / 0.8));
});

it('turns toward a friend at the edge of the conversation and lets strangers go past', () => {
  const { parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const dice = new Dice(19), p = crowd.people[25], friend = crowd.people[26];
  if (!p || !friend) throw new Error('Missing pair');
  p.act = 'talk';
  p.arms = undefined;
  p.who = 26;
  p.yaw = 0;
  for (const sit of [0, 1]) {
    p.sit = sit;
    for (const side of [-1, 1]) {
      const angle = side * 1.999;
      friend.x = p.x + 0.8 * Math.sin(angle);
      friend.z = p.z + 0.8 * Math.cos(angle);
      for (let n = 0; n < 90; n++) carry(p, crowd.people, undefined, dice);
      expect(p.lookYaw + p.gazeX).toBeCloseTo(angle, 2);
      expect(Math.abs(p.gazeX)).toBeLessThan(0.29);
      p.glance = 2;
      p.glanced = true;
      const visitor = { x: friend.x, z: friend.z, vx: 0, vz: 0, floor: p.y };
      for (let n = 0; n < 90; n++) carry(p, crowd.people, visitor, dice);
      expect(Math.abs(p.lookYaw)).toBeLessThan(0.002);
      p.glance = 0;
    }
  }
});

it('keeps the same grip through a change of pose and frees the other arm', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const p = crowd.people[85], g = members[85]?.guise;
  if (!g || !p) throw new Error('Missing photographer');
  const rig = new Rig(figureOf(FACES[g.face].figure).body.figure), poser = new Poser();
  p.sit = 0;
  p.record();
  const d = doing(p, 1, blank());
  expect(d.oneHand).toBe(true);
  p.sit = 0.001;
  p.record();
  expect(doing(p, 1, blank()).oneHand).toBe(true);
  const left = (reading: number): Vector3 => {
    d.holdA = reading;
    const bones = new Float32Array(SKIN);
    poser.pose(rig, g.build, shoeOf(g), g.manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, bones, 0);
    return new Vector3().setFromMatrixPosition(matrix(bones, B.hand));
  };
  d.stanceA = 'phoneTwo';
  d.stanceB = 'photo';
  d.holdB = 1;
  expect(left(0).distanceTo(left(1))).toBeLessThan(0.001);
});

it('follows the face after the listener leans forward on the steps', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  for (let i = 0; i < 381; i++) crowd.step();
  const row = SKIN + 8, pair = new Float32Array(2 * row), poser = new Poser();
  const eyes = (id: number, offset: number) => {
    const member = members[id], p = crowd.people[id];
    if (!member || !p) throw new Error('Missing seated visitor');
    const g = member.guise, f = FACES[g.face].figure, body = figureOf(f).body;
    const rig = new Rig(body.figure), d = doing(p, 1, blank());
    poser.pose(rig, g.build, shoeOf(g), g.manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, pair, offset);
    const { eyes: centre, scale } = headFrame(body), head = matrix(pair.subarray(offset), B.head);
    return { f, head, mid: new Vector3().fromArray(centre).add(new Vector3(0, 0, 0.056 * scale)).applyMatrix4(head) };
  };
  expect(crowd.people[42]?.who).toBe(41);
  const person = eyes(42, 0), friend = eyes(41, row);
  meetEyes(pair, SKIN, 0, person.f, row, friend.f);
  const x = (pair[SKIN] ?? 0) / 12, y = (pair[SKIN + 1] ?? 0) / 12;
  const look = new Vector3(x, y, Math.sqrt(1 - x * x - y * y)).transformDirection(person.head);
  expect(look.angleTo(friend.mid.sub(person.mid))).toBeLessThan(0.06);
  expect(pair[SKIN + 4]).toBeGreaterThan(0.5);
});

it('blends a near gaze toward a face without dropping convergence at the edge of a glance', () => {
  // Identical head frames 0.6 m apart. A passer-by moves through the edge of the gaze.
  const data = new Float32Array(2 * SKIN + 8), at = 2 * SKIN, separation = 0.6;
  const first = B.head * 12, second = SKIN + first;
  for (const a of [first, second]) data[a] = data[a + 5] = data[a + 10] = 1;
  const trace: number[] = [];
  for (let k = 0; k <= 50; k++) {
    const toward = 0.5 + k * 0.008;
    data[second + 3] = separation * Math.sqrt(1 - toward * toward);
    data[second + 11] = separation * toward;
    data[at + 4] = 0.95;
    meetEyes(data, at, 0, 'man', SKIN, 'man');
    trace.push(data[at + 4] ?? 0);
  }
  expect(trace[0]).toBeCloseTo(0.95);
  expect(trace.at(-1)).toBeCloseTo(12 * 0.0315 / separation);
  for (let k = 1; k < trace.length; k++) expect(Math.abs((trace[k] ?? 0) - (trace[k - 1] ?? 0))).toBeLessThan(0.025);
});

it('follows a companion through a side glance even with a narrow or broad skull', () => {
  const at = 2 * SKIN, first = B.head * 12, second = SKIN + first;
  for (const [x, z] of [[0.925, 1.035], [1.076, 0.98]] as const) for (const side of [-1, 1]) {
    const data = new Float32Array(at + 8);
    for (const a of [first, second]) {
      data[a] = x;
      data[a + 5] = 1;
      data[a + 10] = z;
    }
    const aim = new Vector3(0.23 * side, -0.11, 0.76);
    data[second + 3] = aim.x;
    data[second + 7] = aim.y;
    data[second + 11] = aim.z;
    meetEyes(data, at, 0, 'man', SKIN, 'man');
    const u = (data[at] ?? 0) / 12, v = (data[at + 1] ?? 0) / 12;
    const ray = new Vector3(u, v, Math.sqrt(1 - u * u - v * v)).transformDirection(matrix(data, B.head));
    expect(ray.angleTo(aim)).toBeLessThan(1e-5);
    expect(data[at + 4]).toBeCloseTo((12 * 0.0315) / Math.hypot(aim.x / x, aim.y, aim.z / z), 5);
  }
});
