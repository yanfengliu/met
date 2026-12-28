/** Exercise the page's crowd without a graphics context. Mesh data is immaterial here, but the poses, doors and ground marks are real. */
import { InstancedBufferGeometry, Mesh, PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Visitors } from './visitors.js';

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

describe('visitors in the frame', () => {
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
