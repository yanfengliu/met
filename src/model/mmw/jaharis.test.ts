/** Regressions for the white slab through the gallery and the roof deck
 * filling the tops of the octagons. Probe the completed surface in metres. */
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { LEVEL_1, LINK_ROOF_Y } from './dims.js';
import { BAYS, CENTRE, DECK, LIGHT_LENGTH, PITCH, RADIUS, ROWS, SOUTH, SPRING, STOPS, VAULT_WELL } from './jaharis-plan.js';
import { jaharisVault } from './jaharis-vault.js';
import { WINGS } from './wings.js';

const vault = jaharisVault();
const up = new Vector3(0, 1, 0);

it('keeps a closed barrel under the existing skylight with no slab across the arch', () => {
  const floor = WINGS.find(w => w.block === 'south-j')?.storeys.find(s => s.level === '2');
  expect(floor?.voids).toContainEqual(VAULT_WELL);
  expect(vault.boundingBox?.min.x).toBeCloseTo(VAULT_WELL[0], 4);
  expect(vault.boundingBox?.max.x).toBeCloseTo(VAULT_WELL[2], 4);
  expect(vault.boundingBox?.min.z).toBeCloseTo(VAULT_WELL[1], 4);
  expect(vault.boundingBox?.max.z).toBeCloseTo(VAULT_WELL[3], 4);
  expect(vault.boundingBox?.max.y).toBeCloseTo(DECK, 5);
  expect(DECK + LEVEL_1).toBeCloseTo(LINK_ROOF_Y - .516, 5);
  expect(SPRING + RADIUS + .092).toBeLessThan(DECK);
  const volumes = partVolumes(vault, up);
  expect(volumes).toHaveLength(1);
  expect(volumes[0]?.volume).toBeGreaterThan(300);
  expect(inwardAlong(vault, up, 203).lines).toBe(0);
});

it('passes light through three ten-bay panels and recesses each of the surrounding 430 coffers', () => {
  const mesh = new Mesh(vault, new MeshBasicMaterial({ side: DoubleSide }));
  const ray = new Raycaster();
  let recesses = 0;
  for (let i = 0; i < BAYS; ++i) {
    ray.ray.origin.set(SOUTH + (i + .5) * PITCH, SPRING, CENTRE);
    for (let j = 0; j < ROWS; ++j) {
      const angle = Math.PI * ((j + .5) / ROWS - .5);
      ray.ray.direction.set(0, Math.cos(angle), Math.sin(angle));
      const distance = ray.intersectObject(mesh)[0]?.distance ?? 0;
      const light = Math.abs(j - 6) <= 1 && STOPS.some(a => i >= a && i < a + LIGHT_LENGTH);
      if (light) expect(distance).toBeCloseTo(RADIUS * Math.cos(Math.PI / (2 * ROWS)), 4);
      else {
        expect(distance).toBeCloseTo(RADIUS + .092, 4);
        recesses++;
      }
    }
  }
  expect(recesses).toBe(430);
});
