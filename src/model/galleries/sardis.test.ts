/** The column on the sightline out of Gallery 153. Check the actual cut
 * and profile, including the break between old and new stone. The museum
 * photo supplies the shape of the restored station, not a measured survey. */
import { Box3, Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { MAIN_FLOOR_Y } from '../frame.js';
import { attributeProblems, invertedFraction, openAlong, triangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { displayOf, piecesOf } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED, VIEWS } from './placed.js';
import { sardis } from './sardis.js';
import { CENTRE, FOOT, HEIGHT, PLATFORM, SARDIS } from './sardis-plan.js';

describe('26.59.1, from the Temple of Artemis at Sardis', () => {
  const g = sardis();
  const mesh = new Mesh(g);
  mesh.scale.set(PLATFORM, HEIGHT + FOOT, PLATFORM);
  mesh.updateMatrixWorld();
  const radius = (y: number, turn: number) => {
    const a = Math.PI * turn / 12;
    const source = new Vector3(2 * Math.sin(a), FOOT + y, 2 * Math.cos(a));
    const hit = new Raycaster(source, new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(mesh)[0];
    if (!hit) throw Error('No stone on this radius');
    return 2 - hit.distance;
  };

  it('keeps the recorded height above the clipped support and the face along the central aisle', () => {
    const entry = GALLERY_OBJECTS.find(e => e.id === 252453), at = PLACED.find(p => p.id === SARDIS);
    if (!entry || !at) throw Error('The Sardis column left the gallery');
    expect(entry.size.h).toBe(3.61);
    const shown = piecesOf(displayOf(entry), at);
    expect(shown).toHaveLength(1);
    const object = shown[0];
    if (!object) throw Error('No column');
    expect(object.geometry).toBe(g);
    expect(at.facing).toBeCloseTo(Math.PI / 2);
    const bounds = (g.boundingBox ?? new Box3()).clone().applyMatrix4(object.matrix);
    // Gallery 160 now has the same 8 mm finish over the slab as its neighbours (room-shell.ts).
    const paving = MAIN_FLOOR_Y + .008;
    expect(bounds.min.y).toBeCloseTo(paving, 5);
    expect(bounds.max.y).toBeCloseTo(paving + .365 + 3.61, 5);
    expect(bounds.getCenter(new Vector3())).toMatchObject(CENTRE);
    const view = VIEWS.find(v => v.number === '160');
    expect(view?.id).toBe(SARDIS);
    if (!view) throw new Error('Missing view of the Sardis column');
    // At the gallery picker's 55 degrees both the carved edge of the capital
    // and the front of the support need room. Project the stone and its support.
    const camera = new PerspectiveCamera(55, 16 / 9, 0.1, 900);
    camera.position.set(...view.eye);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    const position = g.getAttribute('position');
    const p = new Vector3();
    let edge = 0;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(object.matrix).project(camera);
      edge = Math.max(edge, Math.abs(p.y));
    }
    expect(edge).toBeLessThan(0.97);
  });

  it('separates the two fluted fragments by a plain band with a step down on the left', () => {
    for (const [y, phase] of [[1, .014], [2.41, .106]] as const) {
      for (let n = 0; n < 24; n++) {
        expect(radius(y, n + phase + .5) - radius(y, n + phase)).toBeGreaterThan(.048);
      }
    }
    expect(radius(1.463, 0)).toBeCloseTo(.49, 2);
    // Aim at a ridge (half a pitch past a channel) on each side.
    expect(radius(1.557, .106 - 4.5)).toBeGreaterThan(.52);
    expect(radius(1.557, .106 + 4.5)).toBeLessThan(.494);
    expect(radius(.54, 0)).toBeGreaterThan(.85);
  });

  it('closes the four scrolls, carved beads, shaft and base with outward shading', () => {
    expect(sardis()).toBe(g);
    expect(triangles(g)).toBeLessThanOrEqual(95_000);
    expect(attributeProblems(g)).toEqual([]);
    expect(invertedFraction(g)).toBe(0);
    for (const axis of [new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1)]) {
      expect(partVolumes(g, axis).filter(p => p.volume < -p.noise)).toEqual([]);
      expect(openAlong(g, axis)).toBeNull();
      expect(inwardAlong(g, axis, 39).lines).toBe(0);
    }
  });
});
