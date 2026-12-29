/**
 * On the steps, a sash on 1010 Fifth's return projects to about four pixels across by 25 high. With the old 22 cm cutoff in either direction its frame,
 * reveal and all interior detail vanished. Test the first regular pane on the second floor above the base at the same 1600 by 900 camera.
 */
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { seeded } from '../model/site/random.js';
import { FRONTS, frontRow } from './city-front.js';
import { GROUND_FLOOR, Kit, SIDE } from './city-kit.js';
import { PANE } from './city-openings.js';

it('shows both glass and a recessed jamb looking along East 82nd Street', () => {
  const lot = FRONTS.find(([number]) => number === 1010);
  if (lot === undefined) throw new Error('Missing 1010 Fifth');
  const kit = new Kit(seeded(1811));
  frontRow(kit);
  const house = kit.houses.find((h) => h.x0 === lot[1] && h.x1 === lot[2] && h.h > 30);
  if (house === undefined) throw new Error('Missing the return at 1010 Fifth');
  expect((house.open >> 4) & 3).toBe(SIDE.front);
  const { look, x0, z0, z1 } = house;
  const pier = look.cut % 1;
  const bays = Math.floor((z1 - z0) / look.bay - 2 * pier + 0.35);
  const bay = (z1 - z0) / (bays + 2 * pier);
  const p = new Vector3(x0, house.y + GROUND_FLOOR.tall + 1.53 * look.storey, z0 + (pier + 0.5) * bay);
  const camera = new PerspectiveCamera(45, 1600 / 900, 0.03, 25000);
  const eye = camera.position.set(3.4328, 5.0644, 8.0972);
  camera.lookAt(3.3816, 5.1212, 8.6449);
  camera.updateMatrixWorld();

  // Trace one pixel to the right and one up, intersect both rays with the side wall and measure the footprint as fwidth does.
  const ndc = p.clone().project(camera);
  const step = (dx: number, dy: number): Vector3 => {
    const ray = ndc.clone().add(new Vector3(dx / 800, dy / 450, 0)).unproject(camera).sub(eye);
    return ray.multiplyScalar((x0 - eye.x) / ray.x).add(eye).sub(p);
  };
  const across = step(1, 0), up = step(0, 1);
  const px = Math.abs(across.z) + Math.abs(up.z);
  const py = Math.abs(across.y) + Math.abs(up.y);
  expect(px).toBeGreaterThan(0.22);
  expect(py).toBeLessThan(0.1);
  const width = bay * look.wide / px;
  const retained = MathUtils.smoothstep(width, PANE.lost, PANE.clear);
  const recess = (PANE.side * retained * (p.z - eye.z)) / Math.max(x0 - eye.x, PANE.grazing * p.distanceTo(eye)) / px;
  expect(retained).toBeGreaterThan(0.95);
  expect(recess).toBeGreaterThan(1);
  expect(width - recess).toBeGreaterThan(1);
  expect(MathUtils.smoothstep(1, PANE.lost, PANE.clear)).toBe(0);
});
