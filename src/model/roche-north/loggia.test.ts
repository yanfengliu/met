/** Architectural bounds, site registration, pick tags and sight lines for
 * the current Laurelton installation. The colour and drawing of the glass
 * are checked separately in the rendered court. See docs/research/loggia.md. */
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { attributeProblems, invertedFraction, openAlong, triangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { loggia } from './loggia.js';
import { COURT, COURT_AXIS_Z } from './plan.js';

const installation = () => collectStep({ id: 'engelhard-loggia', title: 'Laurelton Hall', chapter: 'roche-north-1980', build: loggia });

describe('Tiffany loggia above the two court fountains', () => {
  const { pieces, lights } = installation();
  const meshes = pieces.map((p) => {
    const mesh = new Mesh(p.geometry, p.material);
    mesh.applyMatrix4(p.matrix);
    mesh.updateMatrixWorld();
    return mesh;
  });

  function hit(x: number, y: number, z = 2, dx = 0, dy = 0, dz = -1) {
    const from = new Vector3(COURT.minX + z, MAIN_FLOOR_Y + y, COURT_AXIS_Z - x);
    const ray = new Raycaster(from, new Vector3(dz, dy, -dx).normalize());
    const first = ray.intersectObjects(meshes, false)[0];
    return pieces[meshes.findIndex(m => m === first?.object)];
  }

  it('shares the seven finishes across builds and keeps the masonry and window off Tiffany’s object card', () => {
    const next = installation();
    expect(lights).toHaveLength(0);
    expect(pieces.reduce((n, p) => n + triangles(p.geometry), 0)).toBeLessThanOrEqual(23000);
    expect(new Set(pieces.map(p => p.geometry.uuid + '/' + p.material.uuid)).size).toBeLessThanOrEqual(7);
    for (const [i, p] of pieces.entries()) {
      expect(p.material).toBe(next.pieces[i]?.material);
      expect(p.geometry).toBe(next.pieces[i]?.geometry);
      expect(p.matrix.elements).toEqual(next.pieces[i]?.matrix.elements);
      if (/-(?:ashlar|frame)$/.test(p.material.name)) expect(p.tag).toBeNull();
      else if (p.material.name === 'rn-loggia-window') expect(p.tag).toEqual({ kind: 'artwork', id: '899795' });
      else expect(p.tag).toEqual({ kind: 'artwork', id: '133' });
    }
  });

  it('sets the 7.010 × 6.401 m screen across the court axis, on the paving', () => {
    const box = new Box3();
    for (const [i, mesh] of meshes.entries()) if (pieces[i]?.tag?.id === '133') box.expandByObject(mesh);
    expect(box.min.y).toBeCloseTo(MAIN_FLOOR_Y, 5);
    expect(box.max.x).toBeCloseTo(59.32, 5);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(COURT_AXIS_Z, 5);
    expect(box.max.z - box.min.z).toBeCloseTo(7.01, 4);
    expect(box.max.y - box.min.y).toBeCloseTo(6.401, 4);
  });

  it('keeps three clear bays, capped shafts, open lantern mouths and a hanging chain over each light', () => {
    for (const x of [-3.42, -1.14, 1.14, 3.42]) {
      expect(hit(x, 1.6)?.material.name).toBe('rn-loggia-stone');
      expect(hit(x, 4.3)?.material.name).toBe('rn-loggia-favrile');
    }
    for (const x of [-2.28, 0, 2.28]) {
      expect(hit(x, 1.7)?.material.name).toBe('rn-loggia-window');
      expect(hit(x, 1.7)?.tag?.id).toBe('899795');
      expect(hit(x, 2.94)?.material.name).toBe('rn-loggia-lantern');
      expect(hit(x, 3.44)?.material.name).toBe('rn-loggia-bronze');
      expect(hit(x, 2, -.326, 0, 1, 0)?.material.name).toBe('rn-loggia-bronze');
      expect(hit(x, 5.92)?.material.name).toBe('rn-loggia-favrile');
    }
    expect(hit(0, 6.9)?.material.name).toBe('rn-loggia-ashlar');
    expect(hit(0, 1.9, -1, 0, 0, 1)).toBeUndefined();
  });

  it('winds each mosaic stem continuously around the back of the shaft', () => {
    const glass = pieces.find((p) => p.material.name === 'rn-loggia-favrile')?.geometry;
    if (!glass) throw new Error('Missing glass on the capitals.');
    const pos = glass.getAttribute('position'), uv = glass.getAttribute('uv');
    const index = glass.getIndex();
    const corner = (k: number) => index?.getX(k) ?? k;
    let span = 0;
    for (let k = 0; k < triangles(glass) * 3; k += 3) {
      const ids = [corner(k), corner(k + 1), corner(k + 2)];
      // A bud projects over the top part of the band. Include faces
      // continuing from the stems below it, where there are no buds.
      if (ids.every(j => pos.getY(j) > 4.45)) continue;
      const u = ids.map(j => uv.getX(j));
      span = Math.max(span, Math.max(...u) - Math.min(...u));
    }
    expect(span).toBeGreaterThan(.015);
    expect(span).toBeLessThan(.03);
  });

  it('closes the carving, glass, chains and supports with outward faces', () => {
    const up = new Vector3(0, 1, 0);
    for (const g of new Set(pieces.map(p => p.geometry))) {
      expect(attributeProblems(g)).toEqual([]);
      const pos = g.getAttribute('position'), index = g.getIndex();
      const a = new Vector3(), b = new Vector3(), c = new Vector3();
      let smallest = Infinity;
      for (let k = 0; k < triangles(g) * 3; k += 3) {
        a.fromBufferAttribute(pos, index?.getX(k) ?? k);
        b.fromBufferAttribute(pos, index?.getX(k + 1) ?? k + 1);
        c.fromBufferAttribute(pos, index?.getX(k + 2) ?? k + 2);
        smallest = Math.min(smallest, b.sub(a).cross(c.sub(a)).lengthSq());
      }
      expect(smallest).toBeGreaterThan(1e-17);
      expect(invertedFraction(g)).toBe(0);
      expect(openAlong(g, up)).toBeNull();
      expect(inwardAlong(g, up, 64).lines).toBe(0);
      const solids = partVolumes(g, up);
      expect(solids.length).toBeGreaterThan(0);
      expect(solids.filter(s => s.volume <= s.noise)).toEqual([]);
      if (g === pieces.find(p => p.material.name === 'rn-loggia-bronze')?.geometry) {
        for (const x of [-2.28, 0, 2.28]) {
          const links = solids.filter(s => Math.hypot(s.at.x - x, s.at.z + .326) < .02 && s.at.y > 3.4 && s.at.y < 5.41);
          expect(links).toHaveLength(47);
        }
      }
    }
  });
});
