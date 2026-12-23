/** Landmarks of the actual worker forms, not just their unscaled studies. See
 * docs/research/court-sculpture.md. The retained form provides the pick, contact,
 * cuts and collision at every distance. Changing its extents leaves a phantom hit. */
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest } from '../../../build/forms.js';
import { inwardAlong, partVolumes } from '../../lib/facing.js';
import { ON_VIEW } from '../on-view.js';
import { footing, shadowOf, SHADOW_SIDE } from './contact.js';
import { CARVING_DIGESTS, sculptureRecord } from './digests-testing.js';
import { carvingGeometry } from './far.js';
import { CARVINGS, carving } from './form.js';
import { goddess } from './goddess.js';
import { installedSize } from './installation.js';

describe('the sculptures in Engelhard Court and Gallery 153', () => {
  it('has independent Node and Chrome expectations for every work', () => {
    expect(Object.keys(CARVINGS)).toEqual(Object.keys(CARVING_DIGESTS));
    expect(() => carving({ kind: 'sculpture', id: 248268, h: 0, w: .2, d: .2 }, true)).toThrow(/Invalid sculpture h/u);
    expect(() => carving({ kind: 'sculpture', id: 1 }, false)).toThrow(/Unknown sculpture/u);
  });

  for (const id of Object.keys(CARVING_DIGESTS).map(Number)) {
    it(`keeps ${String(id)} on its mount and within its declared cost, the same bytes as in the browser`, () => {
      const entry = ON_VIEW.find(w => w.id === id);
      if (!entry) throw new Error('Missing sculpture');
      const far = carvingGeometry(entry);
      const near = buildForm(sculptureRecord(id), FORMS);
      const { w, h, d } = installedSize(id, entry.size);
      expect(far?.boundingBox?.min.toArray()).toEqual([-.5, 0, -.5]);
      expect(far?.boundingBox?.max.toArray()).toEqual([.5, 1, .5]);
      expect(near.min).toEqual([Math.fround(-w / 2), 0, Math.fround(-d / 2)]);
      expect(near.max).toEqual([Math.fround(w / 2), Math.fround(h), Math.fround(d / 2)]);
      expect(near.triangles).toBeLessThanOrEqual(CARVINGS[id]?.triangles ?? 0);
      expect(near.triangles).toBeGreaterThan((far?.index?.count ?? Infinity) / 3);
      expect(digest(near)).toBe(CARVING_DIGESTS[id]);
      // The walk and the cut only see the distant form. Check the actual
      // close mesh too. A whole reversed fold can have smooth, locally
      // consistent normals and still disappear from one side.
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(near.position, 3));
      geometry.setIndex(new BufferAttribute(near.index, 1));
      const up = new Vector3(0, 1, 0);
      const parts = partVolumes(geometry, up);
      // A skewed end fan can turn back through a fold without reversing the
      // whole piece. Scan the close version as well as the one used to walk.
      expect(inwardAlong(geometry, up, 208)).toEqual({ lines: 0, worst: 0, at: null });
      expect(parts.length).toBeGreaterThan(0);
      expect(parts.filter(p => p.volume <= p.noise)).toEqual([]);
      geometry.dispose();
    });
  }

  it('keeps 10.142.1 on its collar, with a narrower neck and the three holes left by the missing knot', () => {
    const head = goddess(true);
    const { mount, tenon, face } = head.parts;
    if (!mount || !tenon || !face) throw new Error('Missing part of the head');
    expect(mount.min[1]).toBe(0);
    expect(mount.max[1]).toBeGreaterThan(tenon.min[1]);
    expect(tenon.max[1]).toBeGreaterThan(face.min[1]);
    const { position: p } = head.mesh;
    const rows: [number, number][] = [[.09, 0], [.03, 0]];
    for (let k = 0; k < p.length; k += 3) {
      for (const row of rows) {
        if (Math.abs((p[k + 1] ?? 0) - row[0]) < .003) row[1] = Math.max(row[1], Math.abs(p[k] ?? 0));
      }
    }
    expect((rows[0]?.[1] ?? 1) / (rows[1]?.[1] ?? .001)).toBeLessThan(.77);
    // From behind the missing knot, each drilled centre should lie inside its rim.
    const atBack = (x: number, y: number): number => {
      let z = 0;
      for (let k = 0; k < p.length; k += 3) {
        if (Math.hypot((p[k] ?? 0) - x, (p[k + 1] ?? 0) - y) < .003) z = Math.min(z, p[k + 2] ?? 0);
      }
      return z;
    };
    for (const [x, y] of [[-.025, .249], [.005, .28], [.029, .238]] as const) {
      const a = atBack(x, y), edge = .5 * (atBack(x - .012, y) + atBack(x + .012, y));
      expect(a, `hole at ${String(x)}`).toBeLessThan(-.05);
      expect(a - edge, `depth from ${String(x)}`).toBeGreaterThan(.002);
    }
  });

  it('puts the deepest shadow under the foot and casts away from the light', () => {
    const entry = ON_VIEW.find(w => w.id === 248268);
    const geometry = entry && carvingGeometry(entry);
    if (!entry || !geometry) throw new Error('Missing goddess');
    const shadow = shadowOf(footing(geometry, entry.size, { w: .567, d: .618, h: .9 }));
    const at = (x: number, z: number): number => shadow[z * SHADOW_SIDE + x] ?? -1;
    expect(at(64, 64)).toBeLessThan(40);
    expect(at(2, 125)).toBe(255);
    expect(at(104, 32)).toBeLessThan(at(24, 96));
  });
});
