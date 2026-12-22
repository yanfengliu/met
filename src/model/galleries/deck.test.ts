/** A small foot casts its own contact shadow. Check the actual instanced supports across the building. */
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { Timeline } from '../../build/timeline.js';
import { vitrineGlass } from '../collection/material.js';
import { MUSICIAN } from './berlin-profile.js';
import { deck } from './deck.js';
import { galleryObjectSteps } from './steps.js';

it('matches every glazed gallery deck to its own hood and fits the shadow to the foot of the amphora', () => {
  const timeline = new Timeline(galleryObjectSteps);
  const hoods = new Set<string>(), glazed = new Set<string>();
  let foot = 0;
  const tint = new Vector3();
  const m = new Matrix4();
  for (const step of timeline.steps) {
    for (const mesh of step.meshes) {
      if (mesh.material !== deck && mesh.material !== vitrineGlass) continue;
      for (let i = 0; i < mesh.count; i++) {
        const id = timeline.tagOf(mesh, i)?.id;
        if (!id) throw new Error('Untagged support');
        if (mesh.material === vitrineGlass) {
          hoods.add(id);
          continue;
        }
        if (!mesh.instanceColor) throw new Error('Missing object footprint');
        tint.fromBufferAttribute(mesh.instanceColor, i);
        if (tint.z === 1) glazed.add(id);
        if (id === String(MUSICIAN)) {
          mesh.getMatrixAt(i, m);
          foot = tint.x * new Vector3().setFromMatrixScale(m).x * 2;
        }
      }
    }
  }
  expect(hoods.size).toBeGreaterThan(1400);
  expect(glazed).toEqual(hoods);
  // The foot is about 42% of the full 25.7 cm diameter in DP-16774-001.
  expect(foot).toBeGreaterThan(.09);
  expect(foot).toBeLessThan(.13);
  expect(vitrineGlass.depthWrite).toBe(false);
  expect(vitrineGlass.transparent).toBe(true);
  expect(vitrineGlass.userData['castShadow']).toBe(false);
});
