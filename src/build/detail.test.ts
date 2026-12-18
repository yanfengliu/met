/**
 * Detailed forms in the timeline (src/build/detail.ts, `Kit.addDetailed`; docs/design/spec.md, Build-step API: Detailed forms), on fixture steps:
 * - a detailed piece batches, places, colours and tags as `add` or `addTagged` would: the timeline's meshes hold the same bytes with the declarations
 *   and without them, but for the fold's slots;
 * - the objects are numbered in the order the steps declared them, each with its step, mesh, instance, tag, form, place (its matrix's turn and move)
 *   and world box; its slot is its index plus 1 at its instance, 0 at every other instance of a mesh whose material folds, an earlier step's or
 *   another timeline's too, and no other mesh has slots;
 * - a stand-in geometry shares its source's buffers, groups, draw range, bounds, user data, name and uuid, and the walk's BVH cache gives it its
 *   source's BVH;
 * - the fold on three.js's own shader text: after the material's own changes, its head after `#include <common>` and its body after
 *   `#include <project_vertex>`, the state uniform shared, the fragment shader untouched, its program-cache key apart from the material's own, once
 *   however often it is asked; a material whose own changes take a place away is refused, naming it;
 * - a malformed declaration is refused, its mid form's too (a form of fewer triangles reaching farther, within the material's sight distance),
 *   naming the step, the piece and the fix, and so is a door drawn with a material that folds;
 * - the same steps build the same bytes, slots included, and the declaration is the step's own no longer: the builder's later changes do not reach it.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { Box3, BoxGeometry, Matrix4, MeshStandardMaterial, Quaternion, ShaderLib, SphereGeometry, UniformsUtils, Vector3 } from 'three';
import type { BufferGeometry, InstancedMesh, Material, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { GeometryBvhs } from '../walk/bvh-cache.js';
import { CHAPTERS } from './chapters.js';
import { DETAIL_SLOT, FOLD_KEY, foldMaterial, foldState, folds, placeOf, sourceOf, withFold } from './detail.js';
import { vesselRecord, vesselTriangles } from './forms-testing.js';
import { seenWithin } from './sight.js';
import { firstDifference, snapshot } from './testing.js';
import type { Snapshot } from './testing.js';
import { Timeline } from './timeline.js';
import type { DetailForm, DetailTier, InstanceColour, Kit, PieceTag, StepDef } from './types.js';

const Y = new Vector3(0, 1, 0);
const cube = new BoxGeometry(1, 1, 1);
const ball = new SphereGeometry(0.5, 8, 6);
const at = (x: number, turn = 0, size = new Vector3(0.4, 0.6, 0.4)): Matrix4 => new Matrix4().compose(new Vector3(x, 0.3, 2), new Quaternion().setFromAxisAngle(Y, turn), size);
const vase = (seed: number, reach = 6): DetailForm => ({ record: vesselRecord(seed), triangles: vesselTriangles(), reach });
/** `vase(seed, reach)` with a mid form of 8 segments reaching `mid`, or `tier` in its place. */
const tiered = (seed: number, reach: number, mid: number, tier: Partial<DetailTier> = {}): DetailForm => ({ ...vase(seed, reach), mid: { record: vesselRecord(seed, 0.4, 0.6, 8), triangles: vesselTriangles(8), reach: mid, ...tier } });
const VASE_TAG: PieceTag = { kind: 'artwork', id: '2001' };

interface Materials {
  readonly plinth: Material;
  readonly art: Material;
  readonly glaze: Material;
}
const materials = (): Materials => ({ plinth: new MeshStandardMaterial({ name: 'plinth' }), art: new MeshStandardMaterial({ name: 'art' }), glaze: new MeshStandardMaterial({ name: 'glaze' }) });

const step = (id: string, build: (kit: Kit) => void): StepDef => ({ id, chapter: CHAPTERS[0].id, title: id, build });

/** The fixture: three steps; with `detailed` false each declared piece goes through `add` or `addTagged` instead. */
function steps(m: Materials, detailed: boolean): StepDef[] {
  const piece = (kit: Kit, geometry: BufferGeometry, material: Material, matrix: Matrix4, tag: PieceTag | null, detail: DetailForm, colour?: InstanceColour): void => {
    if (detailed) kit.addDetailed(geometry, material, matrix, tag, detail, colour);
    else if (tag !== null) kit.addTagged(geometry, material, matrix, tag, colour);
    else kit.add(geometry, material, matrix, colour);
  };
  return [
    step('hall', (kit) => {
      kit.add(cube, m.art, at(-4));
      kit.add(cube, m.plinth, at(0));
    }),
    step('gallery', (kit) => {
      piece(kit, cube, m.art, at(1, 0.5), null, vase(1));
      kit.add(cube, m.art, at(2));
      piece(kit, cube, m.art, at(3, 1), VASE_TAG, vase(2));
      kit.add(cube, m.plinth, at(5));
    }),
    step('annex', (kit) => {
      piece(kit, ball, m.glaze, at(7), null, vase(3, 9), [0.6, 0.5, 0.4]);
      kit.add(ball, m.glaze, at(8), [0.2, 0.2, 0.2]);
    }),
  ];
}

const materialOf = (mesh: InstancedMesh): Material => mesh.material as Material;
const slotsOf = (mesh: InstancedMesh): number[] | null => (mesh.geometry.hasAttribute(DETAIL_SLOT) ? Array.from(mesh.geometry.getAttribute(DETAIL_SLOT).array) : null);
const withoutSlots = (s: Snapshot): Snapshot => ({ ...s, meshes: s.meshes.map((mesh) => ({ ...mesh, slots: null })) });
const tagsOf = (timeline: Timeline): (PieceTag | null)[] => timeline.steps.flatMap((s) => s.meshes.flatMap((mesh) => Array.from({ length: mesh.count }, (_, i) => timeline.tagOf(mesh, i))));

/** A one-step timeline of `build`. */
const one = (build: (kit: Kit) => void): Timeline => new Timeline([step('bad', build)]);

describe('detailed forms in the timeline', () => {
  it('batches, places, colours and tags a detailed piece as add and addTagged would, the fold’s slots apart', () => {
    const plain = new Timeline(steps(materials(), false));
    const detailed = new Timeline(steps(materials(), true));
    expect(firstDifference(withoutSlots(snapshot(detailed)), withoutSlots(snapshot(plain)))).toBeNull();
    expect(tagsOf(detailed)).toEqual(tagsOf(plain));
    expect(plain.details).toEqual([]);
    expect(plain.steps.flatMap((s) => s.meshes.map(slotsOf))).toEqual([null, null, null, null, null]);
  });

  it('numbers the objects as declared, with their step, mesh, instance, tag, form, place and box, and gives every mesh of a folding material its slots', () => {
    const m = materials();
    const timeline = new Timeline(steps(m, true));
    const [hall, gallery, annex] = timeline.steps;
    if (hall === undefined || gallery === undefined || annex === undefined) throw new Error('The fixture builds three steps.');
    const found = timeline.details.map((o) => [o.index, o.step, o.mesh.name, o.instance, o.tag, o.detail.record['seed'], o.detail.reach]);
    expect(found).toEqual([
      [0, 1, 'gallery#0', 0, null, 1, 6],
      [1, 1, 'gallery#0', 2, VASE_TAG, 2, 6],
      [2, 2, 'annex#0', 0, null, 3, 9],
    ]);
    // The hall's art mesh comes before any declaration and holds none, yet its material folds: it has slots, all 0.
    expect([hall, gallery, annex].map((s) => s.meshes.map((mesh) => [materialOf(mesh).name, slotsOf(mesh)]))).toEqual([
      [['art', [0]], ['plinth', null]],
      [['art', [1, 0, 2]], ['plinth', null]],
      [['glaze', [3, 0]]],
    ]);
    expect([m.art, m.glaze, m.plinth].map(folds)).toEqual([true, true, false]);
    for (const [k, x, turn] of [[0, 1, 0.5], [1, 3, 1], [2, 7, 0]] as const) {
      const object = timeline.details[k];
      if (object === undefined) throw new Error(`No object ${String(k)}.`);
      const rigid = new Matrix4().compose(new Vector3(x, 0.3, 2), new Quaternion().setFromAxisAngle(Y, turn), new Vector3(1, 1, 1));
      object.place.elements.forEach((e, i) => { expect(e, `object ${String(k)} place element ${String(i)}`).toBeCloseTo(rigid.elements[i] ?? NaN, 12); });
      const geometry = sourceOf(object.mesh.geometry);
      expect(object.box).toEqual((geometry.boundingBox ?? new Box3()).clone().applyMatrix4(at(x, turn)));
    }
    // Another timeline drawn with the same materials gets slots too, though it declares nothing.
    const again = new Timeline(steps(m, false));
    expect(again.steps.flatMap((s) => s.meshes.map(slotsOf))).toEqual([[0], null, [0, 0, 0], null, [0, 0]]);
  });

  it('gives a stand-in its source’s buffers, groups, draw range, bounds, user data, name and uuid, and the BVH cache its source’s BVH', () => {
    const sheet = new BoxGeometry(1, 2, 3);
    sheet.name = 'sheet box';
    sheet.userData['sheet'] = true;
    const timeline = one((kit) => {
      kit.addDetailed(sheet, new MeshStandardMaterial(), at(0), null, vase(1));
    });
    const stand = timeline.details[0]?.mesh.geometry;
    if (stand === undefined) throw new Error('The step declares one object.');
    expect(stand).not.toBe(sheet);
    expect(sourceOf(stand)).toBe(sheet);
    expect(sourceOf(sheet)).toBe(sheet);
    for (const name of Object.keys(sheet.attributes)) expect(stand.getAttribute(name), name).toBe(sheet.getAttribute(name));
    expect(stand.index).toBe(sheet.index);
    expect([stand.groups, stand.drawRange, stand.boundingBox, stand.boundingSphere, stand.userData, stand.name, stand.uuid]).toEqual([
      sheet.groups, sheet.drawRange, sheet.boundingBox, sheet.boundingSphere, sheet.userData, sheet.name, sheet.uuid,
    ]);
    const bvhs = new GeometryBvhs();
    expect(bvhs.get(stand)).toBe(bvhs.get(sheet));
    expect(bvhs.geometries).toBe(1);
  });

  it('builds the same bytes, slots included, and keeps its own copy of each declaration', () => {
    const m = materials();
    expect(firstDifference(snapshot(new Timeline(steps(m, true))), snapshot(new Timeline(steps(m, true))))).toBeNull();
    const record = { kind: 'vessel', seed: 4, w: 0.4, h: 0.6, at: [1, 2] };
    const timeline = one((kit) => {
      kit.addDetailed(cube, m.art, at(0), null, { record, triangles: 9, reach: 2 });
    });
    record.at[0] = 5;
    record.seed = 6;
    const kept = timeline.details[0]?.detail;
    expect(kept?.record).toEqual({ kind: 'vessel', seed: 4, w: 0.4, h: 0.6, at: [1, 2] });
    expect([Object.isFrozen(kept), Object.isFrozen(kept?.record), Object.isFrozen(kept?.record['at'])]).toEqual([true, true, true]);
    // A mid form's declaration likewise.
    const midRecord = { kind: 'vessel', seed: 4, w: 0.4, h: 0.6, segments: 8, at: [1, 2] };
    const mid = { record: midRecord, triangles: 5, reach: 7 };
    const withMid = one((kit) => {
      kit.addDetailed(cube, m.art, at(0), null, { record: { kind: 'vessel', seed: 4 }, triangles: 9, reach: 2, mid });
    });
    midRecord.at[0] = 5;
    mid.reach = 9;
    const keptMid = withMid.details[0]?.detail.mid;
    expect(keptMid).toEqual({ record: { kind: 'vessel', seed: 4, w: 0.4, h: 0.6, segments: 8, at: [1, 2] }, triangles: 5, reach: 7 });
    expect([Object.isFrozen(keptMid), Object.isFrozen(keptMid?.record), Object.isFrozen(keptMid?.record['at'])]).toEqual([true, true, true]);
  });
});

describe('the fold', () => {
  /** `material`'s shader as three.js would hand it over for `lib`, after its onBeforeCompile. */
  function compiled(material: Material, lib = ShaderLib.standard): WebGLProgramParametersWithUniforms {
    const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: UniformsUtils.clone(lib.uniforms) } as unknown as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    return shader;
  }

  it('goes after the material’s own changes, its head after the common chunk and its body after the projection, reading the shared state', () => {
    const material = new MeshStandardMaterial({ name: 'own' });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += 1.0;');
    };
    material.customProgramCacheKey = () => 'own';
    foldMaterial(material);
    foldMaterial(material);
    const shader = compiled(material);
    const text = shader.vertexShader;
    expect(text).toContain('#include <begin_vertex>\ntransformed.y += 1.0;');
    expect(text).toContain('#include <common>\n\n#ifdef USE_INSTANCING\nattribute float detailSlot;\nuniform sampler2D detailState;\n#endif');
    const body = text.indexOf('texelFetch(detailState, ivec2(detailObject % 1024, detailObject / 1024), 0).r > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);');
    expect(body).toBeGreaterThan(text.indexOf('#include <project_vertex>'));
    expect(text.indexOf('#include <project_vertex>')).toBeGreaterThan(0);
    expect(text.split('attribute float detailSlot;').length).toBe(2);
    expect(shader.uniforms['detailState']).toBe(foldState);
    expect(foldState.value).toBeNull();
    expect(shader.fragmentShader).toBe(ShaderLib.standard.fragmentShader);
    expect(material.customProgramCacheKey()).toBe(`own|${FOLD_KEY}`);
  });

  it('keeps apart the program-cache keys of materials whose own changes differ, when three.js keys them by those changes', () => {
    const a = new MeshStandardMaterial();
    const b = new MeshStandardMaterial();
    a.onBeforeCompile = (shader) => {
      shader.vertexShader += '\n// a';
    };
    b.onBeforeCompile = (shader) => {
      shader.vertexShader += '\n// b';
    };
    const [ownA, ownB] = [a.customProgramCacheKey(), b.customProgramCacheKey()];
    expect(ownA).not.toBe(ownB);
    foldMaterial(a);
    foldMaterial(b);
    expect([a.customProgramCacheKey(), b.customProgramCacheKey()]).toEqual([`${ownA}|${FOLD_KEY}`, `${ownB}|${FOLD_KEY}`]);
    const plain = new MeshStandardMaterial();
    const key = plain.customProgramCacheKey();
    foldMaterial(plain);
    expect(plain.customProgramCacheKey()).toBe(`${key}|${FOLD_KEY}`);
  });

  it('finds its two places in every lit and unlit shader of three.js, and refuses a material whose own changes take one away, naming it', () => {
    for (const lib of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap'] as const) {
      // A library three.js no longer has holds no places either, so it fails here too.
      expect(() => withFold(ShaderLib[lib]?.vertexShader ?? '', new MeshStandardMaterial()), lib).not.toThrow();
    }
    const odd = new MeshStandardMaterial({ name: 'odd' });
    odd.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', 'gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);');
    };
    foldMaterial(odd);
    expect(() => compiled(odd)).toThrow(/Material "odd": its vertex shader has no "#include <project_vertex>" once its own onBeforeCompile has run/);
  });
});

describe('refusing a detailed piece', () => {
  const lawn = new MeshStandardMaterial({ name: 'lawn' });
  lawn.userData['sectionCut'] = false;
  const vitrine = seenWithin(new MeshStandardMaterial({ name: 'vitrine' }), 4);
  const art = new MeshStandardMaterial({ name: 'art' });
  const cases: readonly (readonly [string, (kit: Kit) => void, RegExp])[] = [
    ['no form', (kit) => { kit.addDetailed(cube, art, at(0), null, null as unknown as DetailForm); }, /Step "bad": piece 0 has no detailed form; kit\.addDetailed takes \{ record, triangles, reach \}/],
    ['no kind', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), record: { w: 1 } as unknown as DetailForm['record'] }); }, /piece 0 has a record with no kind/],
    ['a NaN', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), record: { kind: 'vessel', w: Number.NaN } }); }, /piece 0 has a record that is not plain data: the record\.w is NaN/],
    ['no triangles', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), triangles: 0 }); }, /piece 0 declares 0 triangles for its detailed form/],
    ['part of a triangle', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), triangles: 1.5 }); }, /piece 0 declares 1\.5 triangles/],
    ['no reach', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), reach: 0 }); }, /piece 0 has a detailed form whose reach is 0/],
    ['an endless reach', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), reach: Infinity }); }, /whose reach is Infinity/],
    ['landscape', (kit) => { kit.addDetailed(cube, lawn, at(0), null, vase(1)); }, /piece 0 is landscape \(its material "lawn" is not cut by the section/],
    ['past its sight', (kit) => { kit.addDetailed(cube, vitrine, at(0), null, vase(1, 6)); }, /piece 0 has a detailed form reaching 6 m, past its material "vitrine"'s sight distance of 4 m/],
    ['a mid form of no shape', (kit) => { kit.addDetailed(cube, art, at(0), null, { ...vase(1), mid: 5 as unknown as DetailTier }); }, /piece 0 has a mid form that is a number; give it as \{ record, triangles, reach \}, or give none/],
    ['a mid form with no kind', (kit) => { kit.addDetailed(cube, art, at(0), null, tiered(1, 2, 10, { record: { w: 1 } as unknown as DetailTier['record'] })); }, /piece 0 has a mid form, which has a record with no kind/],
    ['a mid form as fine', (kit) => { kit.addDetailed(cube, art, at(0), null, tiered(1, 2, 10, { triangles: vesselTriangles() })); }, /piece 0 declares 744 triangles for its mid form; give the most triangles it has, a whole number above 0 and below the detailed form's 744/],
    ['a mid form of part of a triangle', (kit) => { kit.addDetailed(cube, art, at(0), null, tiered(1, 2, 10, { triangles: 0.5 })); }, /piece 0 declares 0\.5 triangles for its mid form/],
    ['a mid form reaching no farther', (kit) => { kit.addDetailed(cube, art, at(0), null, tiered(1, 2, 2)); }, /piece 0 has a mid form whose reach is 2; give the metres within which the page draws it, past the detailed form's reach of 2 m/],
    ['a mid form past its sight', (kit) => { kit.addDetailed(cube, vitrine, at(0), null, tiered(1, 2, 6)); }, /piece 0 has a mid form reaching 6 m, past its material "vitrine"'s sight distance of 4 m/],
    ['a shear', (kit) => { kit.addDetailed(cube, art, new Matrix4().set(1, 0.5, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), null, vase(1)); }, /piece 0 has a detailed form and a matrix that shears or mirrors/],
    ['a mirror', (kit) => { kit.addDetailed(cube, art, new Matrix4().makeScale(-1, 1, 1), null, vase(1)); }, /shears or mirrors/],
    ['a lost axis', (kit) => { kit.addDetailed(cube, art, new Matrix4().makeScale(1, 0, 1), null, vase(1)); }, /shears or mirrors/],
    ['a door’s piece', (kit) => { kit.addDetailed(cube, art, at(0), { kind: 'door', id: 'north' }, vase(1)); }, /piece 0 is door "north"'s and has a detailed form/],
    ['a bad tag', (kit) => { kit.addDetailed(cube, art, at(0), { kind: 'artwork', id: '' }, vase(1)); }, /piece 0 has a artwork tag with no id/],
    ['a door of a folding material', (kit) => {
      kit.addTagged(cube, art, at(0), { kind: 'door', id: 'west' });
      kit.addDetailed(ball, art, at(1), null, vase(1));
    }, /Step "bad": door "west" is drawn with material "art", which folds for detailed forms/],
  ];
  for (const [what, build, message] of cases) {
    it(`refuses ${what}, naming the step, the piece and the fix`, () => {
      expect(() => one(build)).toThrow(message);
    });
  }

  it('places a form by its piece’s turn and move alone, and finds no place for a matrix that shears, mirrors or loses an axis', () => {
    const matrix = new Matrix4().compose(new Vector3(1, 2, 3), new Quaternion().setFromAxisAngle(new Vector3(1, 1, 0).normalize(), 0.7), new Vector3(2, 0.5, 3));
    const rigid = new Matrix4().compose(new Vector3(1, 2, 3), new Quaternion().setFromAxisAngle(new Vector3(1, 1, 0).normalize(), 0.7), new Vector3(1, 1, 1));
    placeOf(matrix)?.elements.forEach((e, i) => { expect(e).toBeCloseTo(rigid.elements[i] ?? NaN, 12); });
    expect(placeOf(matrix)).not.toBeNull();
    expect([new Matrix4().makeShear(0.1, 0, 0, 0, 0, 0), new Matrix4().makeScale(1, 1, -1), new Matrix4().makeScale(0, 1, 1)].map(placeOf)).toEqual([null, null, null]);
  });
});
