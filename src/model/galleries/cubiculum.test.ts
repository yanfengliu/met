/** Gallery 165, the Boscoreale room. Check the dimensions and footprints of the actual mesh instances, the finished building's support and
 * clearance, a visitor's path from the map doorway and the look target from the gallery view. The pigment's likeness is a visual check. */
import { Box3, Layers, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import { cardContent } from '../../ui/art-card.js';
import { ModelPicker } from '../../viewer/pick.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { lookTarget } from '../../walk/look.js';
import { BODY } from '../../walk/walker.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { openAlong } from '../lib/check.js';
import { CUBICULUM_VIEW, cubiculum } from './cubiculum.js';
import { galleries } from './index.js';
import { GALLERY_OBJECTS } from './objects.js';
import { contains, Site } from './site.js';

const view = CUBICULUM_VIEW;
const room = galleries().find((g) => g.number === view.number);
const record = GALLERY_OBJECTS.find((e) => e.id === view.id);
if (!room || !record) throw new Error('Gallery 165 and its Cubiculum must be in the map and object records.');
const installation = new Timeline([{ id: 'cubiculum', title: 'Cubiculum', chapter: 'koch-plaza-2014', build: cubiculum }]);
const meshes = installation.steps.flatMap((step) => step.meshes);
const bounds = new Box3();

describe('the Boscoreale cubiculum', () => {
  it('fills the recorded dimensions with closed solids, each carrying the same card', () => {
    expect(view.number).toBe('165');
    expect(record.id).toBe(247017);
    expect(room.floor).toBe('1');
    expect(record.gallery).toBe(room.number);
    expect(cardContent(record).title).toBe('Cubiculum (bedroom) from the Villa of P. Fannius Synistor at Boscoreale');
    expect(meshes.length).toBeLessThanOrEqual(12);
    expect(meshes.length).toBeGreaterThan(0);
    const matrix = new Matrix4();
    for (const mesh of meshes) {
      expect(openAlong(mesh.geometry, new Vector3(0, 1, 0))).toBeNull();
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        expect(matrix.determinant()).toBeGreaterThan(0);
        expect(installation.tagOf(mesh, i)).toEqual({ kind: 'artwork', id: '247017' });
        bounds.union((mesh.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(matrix));
      }
    }
    expect(contains(room, bounds)).toBe(true);
    expect(bounds.min.y).toBeCloseTo(MAIN_FLOOR_Y, 5);
    const { w, h, d } = record.size;
    expect(bounds.getSize(new Vector3()).toArray()).toEqual([expect.closeTo(w, 4), expect.closeTo(h, 4), expect.closeTo(d, 4)]);
  });

  it('has space and floor under the whole installation, and leaves its entrance and sightline open', () => {
    const building = new Timeline(SEQUENCE.filter((s) => !s.id.startsWith('galleries-objects-')));
    const shell = new Site(building).room(room);
    const envelope = new Box3().setFromObject(installation.root);
    envelope.min.y += 0.001;
    expect(shell.supported(envelope, MAIN_FLOOR_Y)).toBe(true);
    expect(shell.intersects(envelope)).toBe(false);
    const eye = new Vector3(...view.eye);
    const floor = eye.y - BODY.eye;
    const approach = new Box3(
      new Vector3(eye.x - BODY.radius, floor + 0.005, -0.2),
      new Vector3(eye.x + BODY.radius, floor + BODY.height, view.target[2] - 0.25),
    );
    expect(shell.intersects(approach)).toBe(false);
    expect(new Site(installation).room(room).intersects(approach)).toBe(false);
    const all = [...building.steps.flatMap((s) => s.meshes), ...meshes];
    for (const mesh of all) mesh.computeBoundingSphere();
    const picker = new ModelPicker(all, new GeometryBvhs(), -10, { enabled: false, height: 0 }, new Layers(), (mesh, i) => installation.tagOf(mesh, i) ?? building.tagOf(mesh, i));
    const target = new Vector3(...view.target);
    const hit = lookTarget((ray, query) => picker.hit(ray, query), eye, target.clone().sub(eye).normalize());
    expect(hit?.id).toBe(String(record.id));
    expect(hit?.distance).toBeCloseTo(eye.distanceTo(target), 0);
  });
});
