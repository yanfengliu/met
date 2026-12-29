/**
 * Down East 82nd Street both rows are seen almost end-on. Before this change a saloon and an estate had one roof outline beyond 80 m and their wheels
 * were only side discs. Two low rays through the tyre tracks at each end passed straight under every car.
 */
import { InstancedMesh, Mesh, MeshStandardMaterial, PerspectiveCamera, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Fleet } from './fleet.js';
import { Sight } from './sight.js';
import { PLAIN, VEHICLES } from './vehicles.js';

const plain = PLAIN();

describe('parked cars at the far end of the block', () => {
  it('keeps both tyre tracks in contact when seen from ahead or behind', () => {
    for (const body of [plain.parts.position, plain.parts['estate']]) {
      if (body === undefined) throw new Error('Missing distant profile');
      const corner = (k: number): Vector3 => new Vector3().fromArray(body.array, 3 * (plain.index[k] ?? 0));
      for (const end of [-1, 1]) {
        for (const side of [-1, 1]) {
          const ray = new Ray(new Vector3(end, 0.045, side * 0.44), new Vector3(-end, 0, 0));
          const hit = new Vector3();
          let meet = false;
          for (let k = 0; k < plain.index.length; k += 3) {
            if (ray.intersectTriangle(corner(k), corner(k + 1), corner(k + 2), true, hit) === null) continue;
            if (end * hit.x > 0.2) meet = true;
          }
          expect(meet).toBe(true);
        }
      }
    }
  });

  it('keeps the right roof and paint as a saloon leaves the view ahead of an estate', () => {
    const cars = [{ kind: 0, paint: [0.6, 0.6, 0.585] }, { kind: 1, paint: [0.02, 0.045, 0.12] }] as const;
    const paint = new MeshStandardMaterial();
    const fleet = new Fleet('queue', cars, { vehicles: [], plain }, paint, new MeshStandardMaterial());
    const call = fleet.getObjectByName('queue-far');
    if (!(call instanceof InstancedMesh)) throw new Error('No far vehicles');
    const far = call as InstancedMesh;
    const car = new Mesh(far.geometry, paint);
    const eye = new PerspectiveCamera(45, 16 / 9, 0.1, 500);
    eye.position.set(0, 1.7, 43);
    eye.lookAt(0, 1.7, 133);
    eye.updateMatrixWorld();
    const sight = new Sight();
    sight.look(eye);
    fleet.place(0).makeTranslation(-4, 0, 133);
    fleet.place(1).makeTranslation(-4, 0, 140);
    const check = (slot: number, kind: 0 | 1): void => {
      const vehicle = VEHICLES[kind];
      if (vehicle === undefined) throw new Error('Missing vehicle');
      if (far.morphTexture !== null) far.getMorphAt(slot, car);
      const p = new Vector3();
      let rear = Infinity;
      for (let k = 0; k < car.geometry.getAttribute('position').count; k += 1) {
        car.getVertexPosition(k, p);
        if (p.y > 0.94) rear = Math.min(rear, p.x * vehicle.length);
      }
      expect(rear).toBeCloseTo(vehicle.form[4], 2);
      expect(far.instanceColor?.getX(slot)).toBeCloseTo(cars[kind].paint[0], 4);
    };
    fleet.update(sight);
    expect(far.count).toBe(2);
    check(0, 0);
    check(1, 1);
    fleet.place(0).makeTranslation(-240, 0, 133);
    fleet.update(sight);
    expect(far.count).toBe(1);
    check(0, 1);
  });
});
