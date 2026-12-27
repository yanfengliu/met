/**
 * A covered work has a picture, a worked surface or geometry of its own. Check the actual placement and display tables together so a change of mounting
 * cannot silently send a work back to the plain block. Four French frames really are empty, with a clear opening all the way through at both distances.
 * These checks cannot judge how well a likeness reads in a room.
 */
import { BufferAttribute, BufferGeometry, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { Timeline } from '../../../build/timeline.js';
import { canvas } from '../../collection/kinds.js';
import { drawnOn, rockOf } from '../../egypt/works.js';
import { paintedRows, SLOTS } from '../atlas.js';
import { displayOf } from '../display.js';
import { GALLERY_OBJECTS } from '../objects.js';
import { SIDE } from '../painted/easel.js';
import { paintRow } from '../painted/read.js';
import { PLACED } from '../placed.js';
import { galleryObjectSteps } from '../steps.js';
import { madeOf } from './made.js';
import { nearWork } from './near.js';
import { workAddress, workLit } from './near-light.js';

const PLATES = [24660, 24661, 35827, 35942, 35961, 39433, 27799, 24793, 22011, 199013];
const OPEN = [461351, 460701, 461066, 461358, 503703];

function open(position: ArrayLike<number>, index: ArrayLike<number>, height: number): boolean {
  const ray = new Ray(new Vector3(0, height / 2, 2), new Vector3(0, 0, -1)), hit = new Vector3();
  const point = (k: number): Vector3 => new Vector3().fromArray(position, (index[k] ?? 0) * 3);
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(point(i), point(i + 1), point(i + 2), false, hit)) return false;
  }
  return true;
}

describe('the works in the numbered galleries', () => {
  it('gives the Contreras relief its upper corners and the two recesses flanking the centre column', () => {
    const made = madeOf(443170);
    if (!made) throw new Error('Missing Contreras model 86.15.2.');
    expect(made.size).toEqual({ w: 0.295, h: 0.419, d: 0.025 });
    const { position, index } = nearWork(made.detail.record);
    const point = (i: number): Vector3 => new Vector3().fromArray(position, 3 * (index[i] ?? 0));
    const front = (x: number, y: number): number => {
      const ray = new Ray(new Vector3(x, y, 1), new Vector3(0, 0, -1)), hit = new Vector3();
      let z = -Infinity;
      for (let i = 0; i < index.length; i += 3) {
        if (ray.intersectTriangle(point(i), point(i + 1), point(i + 2), true, hit)) z = Math.max(z, hit.z);
      }
      expect(Number.isFinite(z)).toBe(true);
      return z;
    };
    // DP-14193-001 shows the two dark bays just above the lower band. The depth is inferred.
    const column = front(0, 0.126);
    for (const side of [-1, 1]) {
      expect(front(side * 0.14, 0.409)).toBeGreaterThan(0);
      expect(front(side * 0.022, 0.126)).toBeLessThan(column - 0.005);
    }
  });

  it('gives every placed work a picture, worked surface or form', () => {
    const byId = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
    const blank = PLACED.filter(({ id }) => {
      const e = byId.get(id);
      if (!e) return true;
      if (SLOTS.has(id) || drawnOn(e) || rockOf(e)) return false;
      const display = displayOf(e);
      return (!display.form || display.form === canvas()) && !display.parts && !display.finish;
    });
    expect(blank.map(({ id }) => id)).toEqual([]);
  });

  // A frame, a border or a slot number by itself cannot fill an empty mat. Check the inner three quarters of each new picture.
  for (const [k, row] of paintedRows().entries()) it(`puts marks inside every painted work in row ${String(k + 1)}`, () => {
    const pixels = paintRow(row), side = SIDE, rim = side / 8, stride = row.across * side;
    row.briefs.forEach(({ id }, col) => {
      let low = Infinity, high = -Infinity;
      for (let y = rim; y < side - rim; y += 1) for (let x = rim; x < side - rim; x += 1) {
        const i = 4 * (stride * y + side * col + x);
        if (pixels[i + 3] !== 255) throw new Error(`Missing paint on ${String(id)}`);
        const light = (pixels[i] ?? 0) + 2 * (pixels[i + 1] ?? 0) + (pixels[i + 2] ?? 0);
        low = Math.min(low, light);
        high = Math.max(high, light);
      }
      expect(high - low, String(id)).toBeGreaterThan(4);
    });
  });

  it('stands the Schastey chairs on the floor at their full height and hangs a reduced view of the panorama', () => {
    for (const id of [20498, 20499]) {
      const record = GALLERY_OBJECTS.find((e) => e.id === id);
      if (!record) throw new Error('Missing a Schastey side chair.');
      const { entry } = displayOf(record);
      expect(entry.display).toBe('floor');
      expect(entry.size).toEqual({ w: 0.489, h: 0.937, d: 0.584 });
    }
    const panorama = GALLERY_OBJECTS.find((e) => e.id === 13052);
    if (!panorama?.image) throw new Error('Missing the reduced view of Versailles.');
    const { size } = displayOf(panorama).entry;
    expect(size.w / size.h).toBeCloseTo(panorama.image.width / panorama.image.height);
  });

  it('allows space for both dishes and the body under the lid of the snuffbox', () => {
    // See scripts/forms/extra.ts. A single shell or just the lid leaves an undersized case after re-hanging.
    expect(madeOf(200354)?.size).toEqual({ w: 0.268, h: 0.048, d: 0.133 });
    expect(madeOf(207075)?.size).toEqual({ w: 0.095, h: 0.04, d: 0.095 });
  });

  it('draws the armour plates and sculpted shield and keeps the four frames and hunting horn open through the middle', () => {
    for (const id of PLATES) expect(madeOf(id), String(id)).toBeDefined();
    for (const id of OPEN) {
      const made = madeOf(id);
      if (!made?.form.index) throw new Error('Missing a frame, the hunting horn or its mesh index.');
      const near = nearWork(made.detail.record);
      expect(open(made.form.getAttribute('position').array, made.form.index.array, 1), String(id)).toBe(true);
      expect(open(near.position, near.index, made.size.h), String(id)).toBe(true);
    }
  });

  it('keeps the gallery work light separate from gold leaf, case bronze, stone and reliefs', () => {
    const form = new BufferGeometry();
    form.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
    workAddress(form);
    const address = form.getAttribute('uv').getX(0);
    expect(address).toBeGreaterThan(0.074);
    expect(address).toBeLessThan(0.09);
    for (const prefix of ['', 'hallStone ? vec3(0.) : ']) {
      const shader = { fragmentShader: 'exhibit.color = ' + prefix + 'vec3(3.05, 2.94, 2.73);\nif (bronze > 0.) {' };
      workLit(shader);
      expect(shader.fragmentShader).toContain('carvingPanel.x * 255. - ' + (255 * address).toFixed(1));
      expect(shader.fragmentShader).toContain('if (bronze > 0. && !galleryWork)');
    }
  });

  it('keeps the objects and all their supports within their drawing limits', () => {
    // Benches and room labels have their own share with the rooms (../rooms.test.ts).
    const exhibits = galleryObjectSteps.filter((step) => step.id === 'galleries-objects-on-view');
    expect(exhibits).toHaveLength(1);
    const cost = new Timeline(exhibits).stats();
    expect(cost.meshes).toBeLessThanOrEqual(100);
    expect(cost.triangles).toBeLessThanOrEqual(260_000);
  });
});
