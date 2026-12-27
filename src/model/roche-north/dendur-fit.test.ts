/**
 * Dendur, seen at walking height. Two posts stood off the dais and the rear chamber showed daylight beside the top courses.
 * Check against the built stone, including the bevels. A disc may sink 3 mm into the paving. No part may hang in the air.
 * The wall check samples the face, including both margins and the last bed. It cannot detect a crack between the rays.
 */
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { rocheNorthSteps } from './index.js';
import { DAIS_TOP_Y, GATE_THRESHOLD, TEMPLE_WIDTH } from './plan.js';

const dendur = rocheNorthSteps.filter((step) => step.id.startsWith('dendur-')).map((def) => ({ def, pieces: collectStep(def).pieces }));
const pieces = dendur.flatMap((step) => step.pieces);
const both = new MeshBasicMaterial({ side: DoubleSide });

it('sits every edge of the cable posts on stone and keeps the approach clear', () => {
  const paving = pieces.filter((p) => p.material.name === 'rn-dendurFloor' || p.material.name === 'rn-dendurGranite').map((p) => {
    const mesh = new Mesh(p.geometry, both);
    mesh.matrixWorld.copy(p.matrix);
    return mesh;
  });
  const steel = pieces.find((p) => p.material.name === 'rn-dendurSteel');
  if (!steel) throw new Error('Missing cable posts');
  const points = steel.geometry.getAttribute('position');
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.04);
  const q = new Vector3();
  let contacts = 0;
  for (let i = 0; i < points.count; i++) {
    q.fromBufferAttribute(points, i).applyMatrix4(steel.matrix);
    if (q.z > -76.6 && q.x > 130.8 && q.x < 135.7) throw new Error('Cable across the porch');
    if (Math.abs(q.y - DAIS_TOP_Y) > 0.004) continue;
    ray.ray.origin.copy(q);
    ray.ray.origin.y += 0.03;
    const depth = ray.intersectObjects(paving, false)[0]?.distance;
    if (depth === undefined || depth > 0.0301 || depth < 0.0269) throw new Error('Unsupported post at ' + q.toArray().join(', '));
    contacts++;
  }
  expect(contacts).toBeGreaterThanOrEqual(8 * 16);
});

it('closes the rear chamber up to the ceiling and out to both sides', () => {
  const stone = dendur.find((step) => step.def.id === 'dendur-temple')?.pieces.find((p) => p.material.name === 'sandstone');
  if (!stone) throw new Error('Missing temple');
  const room = new Mesh(stone.geometry, both);
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1), 0, 1.02);
  for (let i = -4; i <= 4; i++) {
    for (let j = 0; j <= 7; j++) {
      // The temple mesh is in its own frame. Its back wall stands 10 m behind its front, 1 m behind the eye here.
      ray.ray.origin.set(TEMPLE_WIDTH / 2 + i * 0.54, 0.09 + j * 0.533, -9);
      if (ray.intersectObject(room, false).length === 0) throw new Error('Open wall from ' + ray.ray.origin.toArray().join(', '));
    }
  }
});

it('keeps a clear passage between the two low glass screens in the gate', () => {
  const gate = dendur.find((step) => step.def.id === 'dendur-gate');
  if (!gate) throw new Error('Missing gate');
  const panes = gate.pieces.filter((p) => p.material.name === 'rn-clearGlass').map((p) => {
    p.geometry.computeBoundingBox();
    if (!p.geometry.boundingBox) throw new Error('Missing glass bounds');
    return p.geometry.boundingBox.clone().applyMatrix4(p.matrix);
  })
    .filter((box) => box.min.z > GATE_THRESHOLD.minZ && box.max.z < GATE_THRESHOLD.maxZ).sort((a, b) => a.min.x - b.min.x);
  const [left, right] = panes;
  if (!left || !right) throw new Error('Missing gate screen');
  expect(panes).toHaveLength(2);
  expect(right.min.x - left.max.x).toBeGreaterThan(1.4);
  for (const pane of panes) expect(pane.min.y).toBeCloseTo(DAIS_TOP_Y, 3);
});
