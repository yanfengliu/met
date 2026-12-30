/** Exercise the page's crowd without a graphics context. Mesh data is immaterial here, but the poses, doors and ground marks are real. */
import { DataTexture, InstancedBufferGeometry, Matrix4, Mesh, PerspectiveCamera, ShaderLib, Vector3 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { noRenderer } from '../build/testing.js';
import { headFrame } from './body/head.js';
import { company } from './cast/company.js';
import { FACES } from './cast/faces.js';
import { LIVE, PARTS, ROW } from './draw/material.js';
import type { People } from './draw/people.js';
import { B } from './rig/skeleton.js';
import { Visitors } from './visitors.js';
import { figureOf } from './wear/figures.js';

function scene(): { camera: PerspectiveCamera; steps: number; share: number; height: number; cut: null } {
  const camera = new PerspectiveCamera(45, 16 / 9, 0.1, 500);
  camera.position.set(0, 10, 52);
  camera.lookAt(0, 4, 0);
  return { camera, steps: 0, share: 0, height: 900, cut: null };
}

function marks(life: Visitors): Float32Array {
  const ground = life.root.getObjectByName('visitors-ground');
  if (!(ground instanceof Mesh) || !(ground.geometry instanceof InstancedBufferGeometry)) throw new Error('Missing visitor ground');
  const g = ground.geometry;
  return Float32Array.from(g.getAttribute('aFootL').array.slice(0, g.instanceCount * 4));
}

const parts = Promise.resolve({ names: [], pictures: [], meshes: [] });

/** Read what the body shader receives after the frame has posed both visitors. */
function boneTable(life: Visitors): Float32Array {
  const body = life.materials.find((m) => m.name === 'visitors');
  const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  body?.onBeforeCompile(shader, noRenderer);
  const texture: unknown = shader.uniforms.uBones?.value;
  if (!(texture instanceof DataTexture) || !(texture.image.data instanceof Float32Array)) throw new Error('Missing visitor bone table');
  return texture.image.data;
}

describe('visitors in the frame', () => {
  it('reports a failed visitor order without waiting for a still or stopping live frames', async () => {
    const error = new Error('visitor order failed'), failed = Promise.reject(error);
    const report = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const link = vi.fn(() => Promise.resolve()), m = { ...scene(), steps: 1 };
      const live = new Visitors(1, null, failed, link), still = new Visitors(1, 0, failed, link);
      await Promise.resolve();
      expect(() => still.frame(m)).toThrow(error);
      expect(still.settled).toBe(false);
      expect(still.facts.ready).toBe(false);
      for (let k = 0; k < 15; k++) expect(live.frame(m)).toBe('none');
      expect(live.facts.ready).toBe(false);
      expect(live.facts.step).toBe(0);
      expect(link).not.toHaveBeenCalled();
      expect(report).toHaveBeenCalledOnce();
      expect(report).toHaveBeenCalledWith(error);
    } finally {
      report.mockRestore();
    }
  });

  it('sends the direction of nearby shoulders to the visitor shader in the hall', async () => {
    const life = new Visitors(1, 0, parts), m = { ...scene(), share: 1 };
    m.camera.position.set(1, 6, -16);
    m.camera.lookAt(22, 6, -18);
    m.camera.updateMatrixWorld();
    await parts;
    for (let k = 0; !life.settled && k < 12; k++) life.frame(m);
    const data = boneTable(life);
    const read = (): number[][] => Array.from({ length: data.length / ROW }, (_, i) => {
      const at = i * ROW + LIVE * 4 + 8;
      return Array.from(data.slice(at, at + 4));
    }).filter((v) => v[3] === 1 && (v[0] ?? 0) > 0);
    const first = read();
    expect(first.length, 'hall side light').toBeGreaterThan(5);
    for (const [sum = 0, x = 0, z = 0] of first) expect(Math.hypot(x, z)).toBeLessThanOrEqual(sum + 1e-6);
    // The same instant, seen on either side of the 60 Hz boundary.
    life.frame({ ...m, steps: 1, share: 0 });
    expect(read()).toEqual(first);
  });

  it('keeps a full outfit and its hair in their own slots through a turn', async () => {
    const { members } = company(), names = [...new Set(members.flatMap((m) => m.guise.parts))];
    const clothes = names.filter((n) => !n.startsWith('hair.')), styles = names.filter((n) => n.startsWith('hair.'));
    // Give every part a distinct geometry id at each of the three distances.
    const stock = Promise.resolve({ names, pictures: [], meshes: Array.from({ length: names.length * 3 }, () => ({
      position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normal: new Int16Array(12), bone: new Uint8Array(12), weight: new Uint8Array(12),
      chart: new Uint16Array(6), kind: new Uint8Array(12), index: new Uint32Array([0, 1, 2]),
    })) });
    const life = new Visitors(1, 0, stock), m = scene();
    m.camera = new PerspectiveCamera(50, 16 / 9, 0.1, 25000);
    m.camera.position.set(0, 1.7, 44);
    await stock;
    for (let k = 0; !life.facts.ready && k < 10; k++) life.frame(m);
    const dressed: number[][] = [];
    for (const z of [0, 100, 0]) {
      m.camera.lookAt(0, 14, z);
      m.camera.updateMatrixWorld();
      life.frame(m);
      const body = life.root.children.find((o) => o.name === 'visitors') as People['body'];
      const hair = life.root.children.find((o) => o.name === 'visitors-hair') as People['hair'];
      body.before?.(undefined, m.camera, m.height);
      hair.before?.(undefined, m.camera, m.height);
      const full: number[] = [];
      members.forEach((member, i) => {
        const want = hair.getVisibleAt(i) ? member.guise.parts.filter((n) => !n.startsWith('hair.')) : [];
        const style = hair.getGeometryIdAt(i);
        if (hair.getVisibleAt(i)) expect(styles[Math.floor(style / 3)]).toBe(member.guise.parts.find((n) => n.startsWith('hair.')));
        const drawn: (string | undefined)[] = [];
        for (let id = i * PARTS; id < (i + 1) * PARTS; id++) {
          if (!body.getVisibleAt(id)) continue;
          const geometry = body.getGeometryIdAt(id);
          expect(geometry % 3).toBe(style % 3);
          drawn.push(clothes[Math.floor(geometry / 3)]);
        }
        expect(drawn, 'visitor ' + String(i)).toEqual(want);
        if (want.length === PARTS) full.push(i);
      });
      dressed.push(full);
    }
    expect(dressed[0]?.length).toBeGreaterThan(0);
    expect(dressed[1]).toEqual([]);
    expect(dressed[2]).toEqual(dressed[0]);
  });

  // At step 70 a north-door party is leaving in the first crowd and arriving in the second.
  it.each([{ seed: 1, north: -1, south: 0 }, { seed: 4, north: 1, south: 1 }])(
    'waits for the first posed picture after uploading, including both doors for seed $seed', async ({ seed, north, south }) => {
      const life = new Visitors(seed, 70, parts), m = scene();
      await parts;
      for (let k = 0; !life.facts.ready && k < 10; k++) life.frame(m);
      expect(life.facts.ready).toBe(true);
      expect(life.settled).toBe(false);
      expect(life.facts.drawn).toEqual([0, 0, 0]);
      const doors = new Map<string, number>();
      life.hold({ attend: (id, way) => { doors.set(id, way); return true; } });
      expect(doors.get('hunt-entrance-north')).toBe(north);
      expect(doors.get('hunt-entrance-south')).toBe(south);
      expect([...doors.keys()].sort()).toEqual(['hunt-entrance-north', 'hunt-entrance-south']);
      life.frame(m);
      expect(life.settled).toBe(true);
      expect(marks(life).length).toBeGreaterThan(0);
      expect(life.frame(m)).toBe('none');
    },
  );

  it.each([
    // Changing listeners, raising a phone, then continuing a conversation through a new gesture.
    { seed: 31, tick: 385, id: 131, x: -6.2, y: 5.7, z: -15.9 },
    { seed: 1, tick: 378, id: 79, x: -13.5, y: 1.6, z: 22.9 },
    { seed: 31, tick: 378, id: 32, x: -33.45, y: 1.54, z: 24.99 },
  ])('keeps the same gaze on both sides of step $tick for visitor $id', async ({ seed, tick, id, x, y, z }) => {
    const life = new Visitors(seed, tick, parts), m = { ...scene(), share: 1 };
    m.camera.position.set(x, y, z + 5);
    m.camera.lookAt(x, y, z);
    m.camera.updateMatrixWorld();
    await parts;
    for (let k = 0; !life.settled && k < 12; k++) life.frame(m);
    expect(life.settled).toBe(true);
    const bones = boneTable(life), live = id * ROW + LIVE * 4;
    const gaze = (): Vector3 => new Vector3(bones[live], bones[live + 1], bones[live + 4]);
    let prior = gaze();
    expect(prior.z).toBeGreaterThan(0.4);
    for (let k = 0; k < 4; k++) {
      // The same instant, seen as the end of one interval and as the start of the next.
      life.frame({ ...m, steps: 1, share: 0 });
      expect(gaze().distanceTo(prior)).toBeLessThan(0.001);
      life.frame({ ...m, share: 0.5 });
      const halfway = gaze();
      life.frame(m);
      const next = gaze();
      // No more than a third of the full lateral sweep in half a step.
      expect(Math.max(halfway.distanceTo(prior), halfway.distanceTo(next))).toBeLessThan(3);
      if (id === 32) expect(next.z).toBeGreaterThan(0.4);
      prior = next;
    }
    if (id !== 32) expect(prior.x).toBeLessThan(-3);
  });

  it('keeps sight of a seated companion in the drawn pose, on hold and after restart', async () => {
    const life = new Visitors(31, null, parts), { members } = company();
    const near = { ...scene(), height: 2304, held: true, share: 1 };
    await parts;
    let time = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => time);
    try {
      // Let the entrance fade finish below the section cut without posing the whole crowd on every frame.
      for (let k = 0; k < 50; k++) {
        time += 50;
        life.frame({ ...near, cut: -1 });
      }
      expect(life.settled).toBe(true);
      const bones = boneTable(life), live = 42 * ROW + LIVE * 4;
      const head = (id: number): Matrix4 => {
        const at = id * ROW + B.head * 12;
        return new Matrix4().fromArray([...bones.subarray(at, at + 12), 0, 0, 0, 1]).transpose();
      };
      const eyes = (id: number): Vector3 => {
        const member = members[id];
        if (!member) throw new Error('Missing seated visitor');
        const { eyes: centre, scale } = headFrame(figureOf(FACES[member.guise.face].figure).body);
        return new Vector3().fromArray(centre).add(new Vector3(0, 0, 0.056 * scale)).applyMatrix4(head(id));
      };
      // At step 381 visitor 41 leans forward. The gaze should pass within 6 cm of the bridge of the nose.
      life.frame({ ...near, steps: 381 });
      const target = eyes(41).sub(eyes(42)), x = (bones[live] ?? 0) / 12, y = (bones[live + 1] ?? 0) / 12;
      const gaze = new Vector3(x, y, Math.sqrt(1 - x * x - y * y)).transformDirection(head(42));
      expect(target.length()).toBeGreaterThan(0.3);
      expect(gaze.angleTo(target)).toBeLessThan(Math.atan2(0.06, target.length()));
      expect(bones[live + 4]).toBeGreaterThan(0.5);
      // Neither companion is blinking here. Their final pupil positions drive
      // how far each upper lid travels, including after the seated lean.
      for (const id of [41, 42]) {
        const at = id * ROW + LIVE * 4, down = bones[at + 2] ?? -1;
        expect(down, 'upper lid at rest').toBeGreaterThan(0.02);
        expect(down).toBeLessThan(0.55);
      }
      const pair = (): number[][] => [41, 42].map((id) => {
        const at = id * ROW + LIVE * 4;
        return [...head(id).elements, ...bones.subarray(at, at + 5)];
      });
      const held = pair();
      expect(life.frame(near)).toBe('none');
      life.frame({ ...near, height: near.height + 1 });
      expect(pair()).toEqual(held);

      // At 26–52 pixels per metre these neighbours take turns to move. One head must keep its drawn pose.
      life.frame({ ...near, height: 1260, held: false, steps: 1 });
      expect(pair().filter((pose, i) => pose.every((v, j) => v === held[i]?.[j]))).toHaveLength(1);
      life.restart();
      life.frame({ ...near, steps: 381 });
      expect(pair()).toEqual(held);

      // Move just far enough that only the listener is posed every other picture.
      let skipped = false;
      for (let k = 0; k < 3; k++) {
        const [listener, speaker] = pair();
        life.frame({ ...near, height: 1876, held: false, steps: 1 });
        const [other, current] = pair();
        expect(current).not.toEqual(speaker);
        if (other?.every((v, j) => v === listener?.[j])) {
          skipped = true;
          const u = (bones[live] ?? 0) / 12, v = (bones[live + 1] ?? 0) / 12;
          const ray = new Vector3(u, v, Math.sqrt(1 - u * u - v * v)).transformDirection(head(42));
          const face = eyes(41).sub(eyes(42));
          expect(ray.angleTo(face)).toBeLessThan(Math.atan2(0.06, face.length()));
          expect(bones[live + 4]).toBeGreaterThan(0.5);
        }
      }
      expect(skipped).toBe(true);
      life.restart();
      life.frame({ ...near, steps: 381 });
      expect(pair()).toEqual(held);
    } finally {
      clock.mockRestore();
    }
  });

  it('poses even the distant feet on a single step and restores the first picture on restart', async () => {
    const life = new Visitors(1, null, parts), m = scene();
    await parts;
    let time = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => time);
    try {
      for (let k = 0; k < 60; k++) {
        time += 50;
        life.frame(m);
      }
      const start = marks(life), digest = life.facts.digest;
      expect(start.length).toBeGreaterThan(0);
      for (let i = 0; i < 5; i++) life.frame({ ...m, steps: 1, held: true });
      const feet = marks(life);
      expect(feet).not.toEqual(start);
      // Asking for the same picture at another height forces a fresh pose of every visible person.
      life.frame({ ...m, height: 901, held: true });
      expect(marks(life)).toEqual(feet);
      life.restart();
      life.frame({ ...m, held: true });
      expect(life.facts.digest).toBe(digest);
      expect(marks(life)).toEqual(start);
    } finally {
      clock.mockRestore();
    }
  });
});
