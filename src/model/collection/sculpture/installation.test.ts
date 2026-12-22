/** The floor is the same at both distances. Test the bearings of the installed
 * works, including turns, rather than treating a bounding box as their support. */
import { Box3, ShaderLib, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { nearObject, nearSet, NEAR } from '../../../viewer/detail-near.js';
import { artworkPieces, entryOf } from '../place.js';
import { engelhardSpace } from '../spaces-a.js';
import { greekGalleriesSpace } from '../spaces-b.js';
import { SHADOW_SIDE, shadowOf } from './contact.js';
import { offsetOf, standAngle } from './installation.js';
import { sculptureShadow } from './shadow-filter.js';

function installation(id: number) {
  const at = engelhardSpace.placements.find(work => work.id === id);
  if (!at) throw new Error('No such installation');
  const [work, base] = artworkPieces(entryOf(id), at);
  if (!work?.detail || !base?.geometry.boundingBox || !work.geometry.boundingBox) throw new Error('Incomplete work');
  const support = base.geometry.boundingBox.clone().applyMatrix4(base.matrix);
  const shape = work.geometry.boundingBox.clone().applyMatrix4(work.matrix);
  const bearing = new Box3();
  const p = new Vector3(), pos = work.geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < .0009) bearing.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(work.matrix));
  }
  return { at, support, bearing, shape, object: nearObject(shape, work.detail) };
}

for (const [id, h, diameter] of [[11476, .610, .838], [11952, .765, .787], [11951, .641, .813], [11477, .55, .464], [12547, .55, .486]] as const) {
  it('centres the foot of ' + String(id) + ' on its pedestal', () => {
    const { at, support, bearing, shape } = installation(id);
    const axis = support.getCenter(new Vector3()), ring = bearing.getCenter(new Vector3());
    expect(support.min.y).toBeCloseTo(at.floor, 6);
    expect(support.max.y).toBeCloseTo(at.floor + h, 6);
    expect(bearing.min.y).toBeCloseTo(support.max.y, 6);
    expect(support.getSize(new Vector3()).x).toBeCloseTo(diameter, 5);
    expect(Math.hypot(ring.x - axis.x, ring.z - axis.z)).toBeLessThan(.003);
    expect(shape.max.y - bearing.min.y).toBeCloseTo(entryOf(id).size.h + (id === 11477 ? .41275 : 0), 6);
  });
}

for (const [id, w, h, d, card] of [
  [10105, 2.8, .276, 1.6, 0], [12004, .694, .73025, 1.006, 0],
  [247173, .765, .66, .68, .056], [251838, 1, .72, .66, .016], [251929, .91, .54, 1, .061], [253373, .78, .88, .694, .056],
] as const) {
  it('keeps the actual bearing of ' + String(id) + ' and its shadow within the dressed top', () => {
    const at = [...engelhardSpace.placements, ...greekGalleriesSpace.placements].find(work => work.id === id);
    if (!at) throw new Error('No such installation');
    const entry = entryOf(id), [work, stand] = artworkPieces(entry, at);
    if (!work || !stand) throw new Error('Missing work');
    const tile = shadowOf(work.geometry, entry.size, { w, h, d }, offsetOf(id), standAngle(id));
    const transform = stand.matrix.clone().invert().multiply(work.matrix);
    const pos = work.geometry.getAttribute('position'), p = new Vector3();
    let faces = 0, dark = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > .00005) continue;
      p.fromBufferAttribute(pos, i).applyMatrix4(transform);
      expect(p.y).toBeCloseTo(1, 5);
      const rim = id === 12004 ? .039 : .003;
      expect(Math.abs(p.x) * w).toBeLessThan(w / 2 - rim);
      expect(Math.abs(p.z) * d).toBeLessThan(d / 2 - rim);
      expect(p.z * d).toBeLessThan(d / 2 - rim - card);
      const x = Math.floor((p.x + .5) * SHADOW_SIDE), z = Math.floor((p.z + .5) * SHADOW_SIDE);
      if ((tile[z * SHADOW_SIDE + x] ?? 255) < 208) dark++;
      faces++;
    }
    expect(faces).toBeGreaterThan(2);
    expect(dark / faces).toBeGreaterThan(.74);
  });
}

it('draws both fountain groups at full resolution together from the pool edge', () => {
  const west = installation(11477), east = installation(12547);
  const eye = { x: west.at.x - 1.8, y: west.at.floor + 1.63, z: .5 * (west.at.z + east.at.z) };
  const selection = nearSet([west.object, east.object], eye, new Map(), null);
  expect([...selection.wanted].sort((a, b) => a - b)).toEqual([0, 1]);
  expect(selection.tiers).toEqual(['near', 'near']);
  expect(selection.triangles).toBeLessThanOrEqual(NEAR.triangles);
});

it('uses a fixed, normalized shadow tent in the standard shader', () => {
  const shader = { fragmentShader: ShaderLib.standard.fragmentShader };
  sculptureShadow(shader);
  expect(shader.fragmentShader).toContain('shadow *= 1. / 256.');
  expect(shader.fragmentShader).not.toContain('#include <shadowmap_pars_fragment>');
  expect(() => { sculptureShadow(shader); }).toThrow(/directional shadow/u);
  // Hardware PCF interpolates two adjacent samples. Across a texel the
  // separable weights must integrate to one and keep the same centroid.
  for (const f of [0, .13, .5, .81, 1]) {
    const weights = [3 - 2 * f, 7 - 2 * f, 5 + 2 * f, 1 + 2 * f];
    const second = [2 - f, 4 - f, 2 + f, f];
    const taps = weights.flatMap((w, i) => [w - (second[i] ?? 0), second[i] ?? 0]);
    expect(taps.reduce((a, b) => a + b, 0) ** 2).toBeCloseTo(256, 10);
    expect(taps.reduce((a, b, i) => a + b * (i - 3), 0) / 16).toBeCloseTo(f, 10);
  }
});
