/** The floor is the same at both distances. Test the bearings of the installed
 * works, including turns, rather than treating a bounding box as their support. */
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, ShaderLib, Vector3 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { expect, it } from 'vitest';
import { collectStep } from '../../../build/kit.js';
import { noRenderer } from '../../../build/testing.js';
import { palette } from '../../palette.js';
import { installDiana } from '../../roche-north/figures.js';
import { COURT_AXIS_Z } from '../../roche-north/plan.js';
import { MAIN_FLOOR_Y } from '../../frame.js';
import { nearObject, nearSet, NEAR } from '../../../viewer/detail-near.js';
import { artworkPieces, entryOf, VITRINE } from '../place.js';
import { engelhardSpace } from '../spaces-a.js';
import { greekGalleriesSpace } from '../spaces-b.js';
import { footing, SHADOW_SIDE, shadowOf } from './contact.js';
import { offsetOf, standAngle } from './installation.js';
import { sculptureShadow } from './shadow-filter.js';

it('bears Diana on the dome, with the bow and arrow to the east as in P5', () => {
  const { pieces } = collectStep({ id: 'diana', title: 'Diana', chapter: 'site', build: installDiana });
  const [plinth, pier, marble, figure] = pieces;
  if (!plinth || !pier || !marble || !figure?.detail) throw new Error('Missing part of 28.101');
  const bounds = pieces.map(({ geometry, matrix }) => {
    geometry.computeBoundingBox();
    if (!geometry.boundingBox) throw new Error('Empty piece');
    return geometry.boundingBox.clone().applyMatrix4(matrix);
  });
  const [slab, pillar, drum, gilt] = bounds;
  if (!slab || !pillar || !drum || !gilt) throw new Error('Missing bounds');
  const floor = MAIN_FLOOR_Y;
  expect(slab.min.y).toBeCloseTo(floor, 6);
  expect(slab.getSize(new Vector3()).x).toBeCloseTo(1.2192, 5);
  expect(slab.max.y).toBeCloseTo(pillar.min.y, 6);
  expect(pillar.max.y).toBeCloseTo(floor + 2.4384, 5);
  expect(pillar.max.y).toBeCloseTo(drum.min.y, 6);
  expect(drum.max.y).toBeCloseTo(gilt.min.y, 6);
  expect(gilt.max.y).toBeCloseTo(floor + 5.15621, 5);
  const axis = drum.getCenter(new Vector3());
  const p = figure.geometry.getAttribute('position'), bearing = new Box3(), arrow = new Box3();
  const v = new Vector3();
  for (let j = 0; j < p.count; j++) {
    v.fromBufferAttribute(p, j).applyMatrix4(figure.matrix);
    if (v.y < gilt.min.y + .0001) bearing.expandByPoint(v);
    if (v.z > axis.z + .97) arrow.expandByPoint(v);
  }
  expect(axis.x).toBeCloseTo(73.8, 5);
  expect(axis.z).toBeCloseTo(COURT_AXIS_Z, 5);
  const centre = bearing.getCenter(v);
  expect(bearing.getSize(new Vector3()).x).toBeCloseTo(.2426, 2);
  expect(Math.hypot(centre.x - axis.x, centre.z - axis.z)).toBeLessThan(.001);
  expect(arrow.max.z - axis.z).toBeCloseTo(1.014, 2);
  expect(arrow.getCenter(v).y - gilt.min.y).toBeCloseTo(1.81, 1);
});

it('seats the thrower’s two pins on the shelf inside the case', () => {
  const at = greekGalleriesSpace.placements.find(p => p.id === 247967);
  if (!at) throw new Error('Missing 07.286.87');
  const [work, shelf, glass] = artworkPieces(entryOf(at.id), at);
  if (!work?.detail || !shelf || !glass) throw new Error('Incomplete case');
  glass.geometry.computeBoundingBox();
  shelf.geometry.computeBoundingBox();
  if (!glass.geometry.boundingBox || !shelf.geometry.boundingBox) throw new Error('Empty case');
  const inside = glass.geometry.boundingBox.clone().applyMatrix4(glass.matrix);
  const top = at.floor + VITRINE.base;
  expect(shelf.geometry.boundingBox.clone().applyMatrix4(shelf.matrix).max.y).toBeCloseTo(top, 6);
  const pos = work.geometry.getAttribute('position'), v = new Vector3();
  const pins = [new Box3(), new Box3()];
  let clearance = Infinity;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(work.matrix);
    clearance = Math.min(clearance, v.x - inside.min.x, inside.max.x - v.x, v.z - inside.min.z, inside.max.z - v.z, inside.max.y - v.y);
    if (v.y - top < .0001) {
      // Exclude the toe, which rests forward of both mounting pins.
      if (pos.getZ(i) < 0) pins[pos.getX(i) < 0 ? 0 : 1]?.expandByPoint(v);
    }
  }
  expect(clearance).toBeGreaterThan(.149);
  for (const pin of pins) expect(pin.min.y).toBeCloseTo(top, 6);
});

it('leaves the entire printed face of each small label exposed', () => {
  const paper = new MeshBasicMaterial({ side: DoubleSide });
  const ray = new Raycaster();
  let count = 0;
  for (const at of [...engelhardSpace.placements, ...greekGalleriesSpace.placements]) {
    const [work, base] = artworkPieces(entryOf(at.id), at);
    if (!work?.detail || base?.role !== 'plinth') continue;
    const pos = base.geometry.getAttribute('position'), uv = base.geometry.getAttribute('uv');
    const corners: Vector3[] = [];
    for (let i = 0; i < pos.count; i++) {
      if (uv.getX(i) >= 1) corners.push(new Vector3().fromBufferAttribute(pos, i).applyMatrix4(base.matrix));
    }
    if (!corners.length) continue; // Wall cards and the pool
    const [a, b, c, d] = corners;
    if (!a || !b || !c || !d) throw new Error('Incomplete text face');
    const n = new Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize();
    const block = new Mesh(base.geometry, paper);
    block.applyMatrix4(base.matrix);
    block.updateMatrixWorld();
    for (const u of [.04, .5, .96]) for (const v of [.04, .5, .96]) {
      const point = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
      ray.set(point.addScaledVector(n, 1), n.clone().negate());
      const hit = ray.intersectObject(block)[0];
      expect(hit?.distance, String(at.id)).toBeCloseTo(1, 5);
      expect(hit?.uv?.x).toBeCloseTo(1 + u, 4);
    }
    count++;
  }
  expect(count).toBeGreaterThanOrEqual(14);
});

function installation(id: number) {
  const at = engelhardSpace.placements.find(work => work.id === id);
  if (!at) throw new Error('No such installation');
  const [work, base] = artworkPieces(entryOf(id), at);
  if (!work?.detail || !base?.geometry.boundingBox || !work.geometry.boundingBox) throw new Error('Incomplete work');
  // Transform the stone itself. The corners of a turned local bounding box
  // can project well outside the circular section of the actual support.
  const support = new Box3(), ring = base.geometry.getAttribute('position'), point = new Vector3();
  for (let i = 0; i < ring.count; i++) support.expandByPoint(point.fromBufferAttribute(ring, i).applyMatrix4(base.matrix));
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
    // Half a 56-sided segment at most separates a tangent from a vertex.
    const width = support.getSize(new Vector3()).x;
    expect(width).toBeLessThanOrEqual(diameter + 1e-6);
    expect(width).toBeGreaterThanOrEqual(diameter * Math.cos(Math.PI / 56) - 1e-6);
    expect(Math.hypot(ring.x - axis.x, ring.z - axis.z)).toBeLessThan(.003);
    expect(shape.max.y - bearing.min.y).toBeCloseTo(entryOf(id).size.h + (id === 11477 ? .41275 : 0), 6);
  });
}

for (const [id, w, h, d, card] of [
  [247004, .75, .667, .735, .0925], [250556, .51, .95, .50, .028], [10912, 1.58, .608, .847, 0],
  [10909, 2.673, .618, .941, 0], [10105, 2.8, .276, 1.6, 0], [12004, .694, .73025, 1.006, 0],
  [247173, .765, .66, .68, .056], [251838, 1, .72, .66, .016], [251929, .91, .82, 1, .061], [253373, .78, .88, .694, .056],
] as const) {
  it('keeps the actual bearing of ' + String(id) + ' and its shadow within the dressed top', () => {
    const at = [...engelhardSpace.placements, ...greekGalleriesSpace.placements].find(work => work.id === id);
    if (!at) throw new Error('No such installation');
    const entry = entryOf(id), [work, stand] = artworkPieces(entry, at);
    if (!work || !stand) throw new Error('Missing work');
    const tile = shadowOf(footing(work.geometry, entry.size, { w, h, d }, offsetOf(id), standAngle(id)));
    const transform = stand.matrix.clone().invert().multiply(work.matrix);
    const pos = work.geometry.getAttribute('position'), p = new Vector3();
    let faces = 0, dark = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > .00005) continue;
      p.fromBufferAttribute(pos, i).applyMatrix4(transform);
      expect(p.y).toBeCloseTo(1, 5);
      const rim = id === 12004 ? .039 : .003;
      if (id === 247004) {
        expect(Math.abs(p.x) * w).toBeLessThan(.325 - rim);
        expect(Math.abs(p.z) * d).toBeLessThan(.275 - rim);
      }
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

it('uses the same shader source for all stands that share a program and keeps plaster distinct from granite', () => {
  const sources = new Map<string, string>();
  const stands = new Map<number, { key: string; kind: unknown }>();
  for (const id of [247004, 10912, 11951, 12004]) {
    const where = [...engelhardSpace.placements, ...greekGalleriesSpace.placements].find((p) => p.id === id);
    if (!where) throw new Error('No such installation');
    const [, stand] = artworkPieces(entryOf(id), where);
    if (!stand?.material || stand.role !== 'plinth') throw new Error('Missing stand');
    const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
    stand.material.onBeforeCompile(shader, noRenderer);
    const key = stand.material.customProgramCacheKey();
    const code = shader.vertexShader + '\n' + shader.fragmentShader;
    const prior = sources.get(key);
    if (prior !== undefined) expect(code === prior, key + ' must be independent of draw order').toBe(true);
    sources.set(key, code);
    const kind: unknown = shader.uniforms['finishKind']?.value;
    expect(typeof kind).toBe('number');
    const reference = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
    const finish = id === 247004 ? palette.plaster : palette.granite;
    finish.onBeforeCompile(reference, noRenderer);
    expect(kind, String(id)).toBe(reference.uniforms['finishKind']?.value);
    stands.set(id, { key, kind });
    const inscribed: unknown = shader.uniforms['inscribed']?.value;
    expect(inscribed, String(id)).toBe(id === 12004 ? true : id === 11951 ? false : undefined);
  }
  const plaster = stands.get(247004), granite = stands.get(10912);
  expect(plaster?.key).toBe(granite?.key);
  expect(plaster?.kind).not.toBe(granite?.kind);
  expect(stands.get(11951)?.key).toBe(stands.get(12004)?.key);
  for (const id of [11951, 12004]) expect(stands.get(id)?.kind).toBe(granite?.kind);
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
