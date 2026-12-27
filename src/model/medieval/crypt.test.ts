/**
 * The map shows both entrances to gallery 302 at Z −50.335. Walk across the furnished crypt on three lines in both directions.
 * The same model must support all 46 treads above it, at the two measured flights' original heights (interior.md, The Grand Staircase).
 */
import { expect, it } from 'vitest';

import { Timeline } from '../../build/timeline.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../../walk/collision.js';
import { NO_INPUT, Walker } from '../../walk/walker.js';
import { medievalHallSteps } from '../core/later.js';
import { GALLERY_OBJECTS } from '../galleries/objects.js';
import { PLACED } from '../galleries/placed.js';
import { buildExhibit } from '../galleries/steps.js';
import { MAIN, SECOND } from '../hunt/dims.js';
import { gallerySteps } from '../hunt/galleries.js';
import { stairSteps } from '../hunt/stair.js';
import { FLOOR } from './tones.js';

it('keeps the Grand Staircase over an open and furnished Byzantine crypt', () => {
  const records = GALLERY_OBJECTS.filter((e) => ['300', '301', '302'].includes(e.gallery));
  const crypt = records.filter((e) => e.gallery === '302');
  expect(crypt).toHaveLength(15);
  expect.soft(crypt.filter((e) => !PLACED.some((p) => p.id === e.id))).toEqual([]);
  const model = new Timeline([
    ...stairSteps.filter((s) => s.id === 'grand-stair-flights'), ...gallerySteps,
    ...medievalHallSteps.filter((s) => s.id === 'medieval-galleries'),
    {
      id: 'crypt-displays', title: 'Objects in and beside the crypt', chapter: 'hunt-1902',
      build(kit) {
        for (const entry of records) {
          const at = PLACED.find((p) => p.id === entry.id);
          if (at) buildExhibit(kit, { entry, at });
        }
      },
    },
  ]);
  const world = new CollisionWorld(new GeometryBvhs());
  world.build(collisionMeshes(model.steps));
  const walker = new Walker(world, -10);
  for (const s of [-1, 1]) for (const offset of [-0.35, 0, 0.35]) {
    const z = -50.335 + offset;
    walker.place(-s * 5.5, FLOOR, z, -s * Math.PI / 2);
    expect(walker.settle(0)).toBe('kept');
    let drift = 0;
    for (let k = 0; k < 338; k++) {
      walker.update(1 / 60, { ...NO_INPUT, forward: 1 });
      drift = Math.max(drift, Math.abs(walker.feet.y - FLOOR), Math.abs(walker.feet.z - z));
    }
    expect(s * walker.feet.x).toBeGreaterThan(5.5);
    expect(drift).toBeLessThan(0.002);
  }
  const hit = { y: 0, normalX: 0, normalY: 0, normalZ: 0 };
  const going = (56.89 - 49.88) / 21;
  for (const x of [-2.9, 0, 2.9]) for (let i = 0; i < 46; i++) {
    const y = MAIN + (SECOND - MAIN) * (i + 1) / 46;
    const z = i < 24 ? -46.87 + (22.5 - i) * going : -49.88 - (i - 23.5) * going;
    expect(world.groundBelow(x, y + 0.05, z, 0.1, hit)).toBe(true);
    expect(hit.y).toBeCloseTo(y, 5);
  }
});
