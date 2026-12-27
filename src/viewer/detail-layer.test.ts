/**
 * The detail layer (src/viewer/detail-layer.ts; docs/design/spec.md, Page: Detail layer) over the fixture's vessels (./detail-testing.ts), built by
 * the real timeline, their forms by the page's pool over workers that carry jobs and replies as the browser does:
 * - it draws the near set's forms where their pieces stand, two entering a frame and every one at once when the page is still, and the fold's state
 *   marks those objects and no other, the frame they enter and the frame they leave;
 * - it leaves the timeline as it built it: every mesh's bytes, slots, layers, shadow flags and the model's root, however the eye and the cut move;
 * - it is settled once every wanted object is drawn in detail or its form failed, and with no object at all, when it starts no worker;
 * - the cut: an object the cut passes through, or over it, leaves the frame it is cut, its cheap form back, the cut's move alone choosing again;
 * - its meshes cast no shadow, and its material looks the sun's shadow up sunward of the form, which the fold never reaches;
 * - its cache keeps its bytes within the bound, but never a form drawn, the least recently wanted dropped first, and builds equal records once;
 * - a kind the registry does not hold, a form over the budget and a form with more triangles than declared are refused, the last warned of once and
 *   never asked for again, and a failure the pool answers twice warned of once;
 * - its programs: given `compile`, they are linked once, when the first form arrives, and no form enters until they are, so the page is not
 *   ready while one is wanted; each way of drawing on stand-ins of each of its materials made as a form's mesh is (the same shader, program key, side
 *   and shadow flags, and a geometry with a form's attributes); a compile that fails is warned of once and lets its forms in; the stand-ins'
 *   materials end with the layer; with no object, or no form yet, nothing is compiled;
 * - its tile: over a patterned kind it asks the pool for it as it is made, before any frame, and its texture holds nothing until the worker's bytes
 *   come; no form with a pattern enters before, and the layer is not settled while one is wanted; a tile that fails, or comes the wrong size, fails
 *   the patterned forms, warned of once, and the plain ones are drawn. The page's thread never draws it: here its drawing (ornament.ts
 *   `ornamentTile`) throws, and the pool's workers draw a test tile.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { DataTexture, DoubleSide, FrontSide, Mesh, ShaderLib, UniformsUtils, Vector3 } from 'three';
import type { BufferGeometry, Group, Material, Object3D, MeshStandardMaterial, WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { foldState } from '../build/detail.js';
import { buildForm, digest, formKey } from '../build/forms.js';
import type { FormRegistry } from '../build/forms.js';
import { TEST_FORMS, vessel, vesselRecord, vesselTriangles } from '../build/forms-testing.js';
import { firstDifference, noRenderer, snapshot } from '../build/testing.js';
import type { Timeline } from '../build/timeline.js';
import type { FormAnswer, FormBuilds } from './detail-builds.js';
import { DetailLayer } from './detail-layer.js';
import type { DetailOptions } from './detail-layer.js';
import { NEAR } from './detail-near.js';
import { BAND_FADE, PATTERN_COLOUR, PATTERN_FINISHING, PATTERN_METALNESS, PATTERN_NORMAL, PATTERN_ROUGHNESS, PATTERN_SURROUNDINGS, SURROUNDINGS } from './detail-pattern.js';
import { BAND_FADES, BAND_MEAN } from '../model/collection/armour/roles.js';
import { exhibitLight } from '../model/collection/exhibit-light.js';
import { galleryTimeline, localPool, TEST_TILE, TILE_JOB, VASES } from './detail-testing.js';
import type { Vase } from './detail-testing.js';

// The page's thread never draws the tile: a layer that did would throw here.
vi.mock('../model/collection/armour/ornament.js', async (importOriginal) => ({ ...(await importOriginal<Record<string, unknown>>()), ornamentTile: () => { throw new Error('The ornament tile was drawn on the page’s thread.'); } }));

/** The fixture's timeline, a layer over it and its pool's workers; `options` reach the layer, the registry the workers too. */
function setUp(options: DetailOptions = {}, timeline: Timeline = galleryTimeline()) {
  const registry = options.registry ?? TEST_FORMS;
  const local = localPool(registry);
  const warned: string[] = [];
  const layer = new DetailLayer(timeline.details, local.pool, { warn: (m) => warned.push(m), ...options, registry });
  return { timeline, layer, warned, ...local };
}

const at = (x: number, y = 1.6, z = 0): Vector3 => new Vector3(x, y, z);
/** The objects drawn in detail, by the layer's meshes and by the fold's state, which must agree. */
function drawn(layer: DetailLayer): number[] {
  const byMeshes = layer.root.children.map((m) => Number(m.name.replace('detail:', ''))).sort((a, b) => a - b);
  const byState = Array.from(layer.state?.image.data as Uint8Array).flatMap((v, i) => (v === 0 ? [] : [i]));
  expect(byState, 'the fold’s state against the meshes drawn').toEqual(byMeshes);
  expect(Array.from(layer.state?.image.data as Uint8Array).every((v) => v === 0 || v === 255)).toBe(true);
  return byMeshes;
}

describe('the detail layer', () => {
  it('draws the near set’s forms where their pieces stand, two a frame, and the fold’s state marks those objects and no other', () => {
    const { timeline, layer, flush } = setUp();
    expect(foldState.value).toBe(layer.state);
    // From (2, 1.6, 2): the first two vessels 2.73 m off, the one upstairs 4.25 m, the third 6.16 m (ahead), the far one 28 m.
    const eye = at(2, 1.6, 2);
    expect(layer.frame(eye, null, false)).toBe(false);
    expect([drawn(layer), layer.settled, layer.facts.building]).toEqual([[], false, 2]);
    expect(flush()).toBe(3);
    expect(layer.frame(eye, null, false)).toBe(true);
    expect(drawn(layer)).toEqual([0, 1]);
    expect(layer.frame(eye, null, false)).toBe(true);
    expect(drawn(layer)).toEqual([0, 1, 4]);
    expect(layer.settled).toBe(false);
    expect(layer.frame(eye, null, false)).toBe(false);
    expect(layer.settled).toBe(true);
    expect(layer.facts).toEqual({ objects: 5, wanted: 3, drawn: 3, mid: 0, triangles: 3 * vesselTriangles(), calls: 3, building: 0, kept: 3, failed: 0, bytes: layer.facts.bytes });
    for (const mesh of layer.root.children.map(expectMesh)) {
      const object = timeline.details[Number(mesh.name.replace('detail:', ''))];
      const vase = VASES[object?.index ?? -1];
      if (object === undefined || vase === undefined) throw new Error(`${mesh.name}: no object.`);
      expect(mesh.matrixWorld.elements, mesh.name).toEqual(object.place.elements);
      expect(object.place.elements.slice(12, 15), mesh.name).toEqual([...vase.at]);
      const form = buildForm(vesselRecord(vase.seed), TEST_FORMS);
      expect(digest({ ...form, position: mesh.geometry.getAttribute('position').array as Float32Array, normal: mesh.geometry.getAttribute('normal').array as Float32Array, colour: mesh.geometry.getAttribute('color').array as Uint8Array, finish: mesh.geometry.getAttribute('detailFinish').array as Uint8Array, index: mesh.geometry.index?.array as Uint16Array }), mesh.name).toBe(digest(form));
      expect([mesh.material, mesh.castShadow, mesh.receiveShadow], mesh.name).toEqual([layer.material, false, true]);
    }
    // Walked away, every one leaves in one frame, its cheap form back.
    expect(layer.frame(at(100), null, false)).toBe(true);
    expect(drawn(layer)).toEqual([]);
  });

  it('lets every wanted form in at once when the page is still', () => {
    const { layer, flush } = setUp();
    layer.frame(at(2, 1.6, 2), null, true);
    flush();
    expect(layer.frame(at(2, 1.6, 2), null, true)).toBe(true);
    expect(drawn(layer)).toEqual([0, 1, 4]);
    expect(layer.frame(at(2, 1.6, 2), null, true)).toBe(false);
    expect(layer.settled).toBe(true);
  });

  it('leaves the timeline as it built it, however the eye and the cut move', () => {
    const timeline = galleryTimeline();
    const before = snapshot(timeline);
    const flags = (): string[] => timeline.steps.flatMap((s) => s.meshes.map((m) => `${m.name} ${String(m.layers.mask)} ${String(m.castShadow)} ${String(m.receiveShadow)} ${String(m.visible)} ${m.geometry.uuid}`));
    const shown = flags();
    const children = timeline.root.children.length;
    const { layer, flush } = setUp({}, timeline);
    for (const [eye, cut] of [[at(2, 1.6, 2), null], [at(6), null], [at(6), 3], [at(0, 6.6, 1), null], [at(30), 0.3], [at(2, 1.6, 2), null]] as const) {
      for (let i = 0; i < 4; i += 1) {
        layer.frame(eye, cut, i % 2 === 0);
        flush();
      }
    }
    expect(firstDifference(snapshot(timeline), before)).toBeNull();
    expect(flags()).toEqual(shown);
    expect(timeline.root.children.length).toBe(children);
    expect(layer.root.parent).toBeNull();
  });

  it('is settled once every wanted object is drawn or its form failed, and with no object, starting no worker', () => {
    const broken: FormRegistry = { ...TEST_FORMS, broken: () => { throw new Error('the profile does not close'); } };
    const { layer, flush, warned } = setUp({ registry: broken }, galleryTimeline(VASES, 'broken'));
    layer.frame(at(2, 1.6, 2), null, false);
    expect(layer.settled).toBe(false);
    flush();
    expect(layer.frame(at(2, 1.6, 2), null, false)).toBe(false);
    layer.frame(at(2, 1.6, 2), null, false);
    expect([drawn(layer), layer.settled, layer.facts.failed]).toEqual([[], true, 3]);
    expect(warned).toHaveLength(3);
    expect(warned[0]).toMatch(/^Detail layer: the form \{"h":0\.6,"kind":"broken","seed":1,"w":0\.4\} is not drawn: the profile does not close\. Its objects are drawn in their mid forms where it is their detailed form and those are built, and keep their cheap forms otherwise\.$/);
    layer.frame(at(2.5, 1.6, 2), null, false);
    expect(warned).toHaveLength(3);
    layer.dispose();
    expect(foldState.value).toBeNull();

    const none = setUp({}, galleryTimeline([]));
    expect([none.layer.state, foldState.value, none.layer.frame(at(0), null, false), none.layer.settled, none.pool.started]).toEqual([null, null, false, true, 0]);
  });

  it('takes out under the cut an object the cut passes through or stands over, the frame it is cut', () => {
    const { layer, flush } = setUp();
    const eye = at(2, 1.6, 2);
    layer.frame(eye, null, true);
    flush();
    layer.frame(eye, null, true);
    expect(drawn(layer)).toEqual([0, 1, 4]);
    // Each cut comes after a frame that changed nothing, so that the cut's move alone has the layer choose again.
    const quiet = (cut: number | null): void => {
      for (let frames = 0; frames < 4 && layer.frame(eye, cut, true); frames += 1) flush();
      expect(layer.frame(eye, cut, true), 'a frame that changes nothing').toBe(false);
    };
    quiet(null);
    // At 3 m the vessel upstairs (5 to 5.6 m) stands over the cut; at 0.5 m the cut passes through the two below (0 to 0.6 m).
    expect(layer.frame(eye, 3, true)).toBe(true);
    expect(drawn(layer)).toEqual([0, 1]);
    quiet(3);
    expect(layer.frame(eye, 0.5, true)).toBe(true);
    expect(drawn(layer)).toEqual([]);
    quiet(0.5);
    expect(layer.frame(eye, 0.6, true)).toBe(true);
    expect(drawn(layer)).toEqual([0, 1]);
  });

  it('casts no shadow, and its material looks the sun’s shadow up sunward of the form and squares its colours, which the fold never reaches', () => {
    const { layer } = setUp();
    const lib = ShaderLib.standard;
    const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: UniformsUtils.clone(lib.uniforms) } as unknown as WebGLProgramParametersWithUniforms;
    layer.material.onBeforeCompile(shader, noRenderer);
    expect(shader.vertexShader).toContain('#include <shadowmap_vertex>\n\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n  vDirectionalShadowCoord[ 0 ].z -= length(');
    expect(shader.vertexShader).toContain('* detailFinish.z * 8.0;');
    expect(shader.vertexShader).toContain('#include <color_vertex>\nvColor.rgb *= vColor.rgb;');
    expect(shader.vertexShader).not.toContain('detailSlot');
    expect(shader.fragmentShader).toContain('roughnessFactor = vDetailFinish.x;');
    expect([layer.material.vertexColors, layer.material.customProgramCacheKey()]).toEqual([true, 'met-detail-form']);
  });

  it('keeps its cache within its bytes, never a form drawn, the least recently wanted dropped first, and builds equal records once', () => {
    const apart: readonly Vase[] = [{ at: [0, 0, 0], seed: 1, reach: 6 }, { at: [20, 0, 0], seed: 2, reach: 6 }, { at: [40, 0, 0], seed: 3, reach: 6 }];
    const size = setUp().layer.facts;
    expect(size.bytes).toBe(0);
    const one = buildForm(vesselRecord(1), TEST_FORMS);
    const bytes = one.position.byteLength + one.normal.byteLength + one.colour.byteLength + one.finish.byteLength + one.index.byteLength;
    const { layer, flush, workers } = setUp({ cacheBytes: 2 * bytes + 10 }, galleryTimeline(apart));
    const visit = (x: number): string[] => {
      for (let i = 0; i < 3; i += 1) {
        layer.frame(at(x, 1.6, 2), null, true);
        flush();
      }
      expect(drawn(layer)).toEqual([x / 20]);
      return [layer.facts.kept, layer.facts.bytes].map(String);
    };
    expect(visit(0)).toEqual(['1', String(bytes)]);
    expect(visit(20)).toEqual(['2', String(2 * bytes)]);
    // A third form: the first, wanted longest ago, goes.
    expect(visit(40)).toEqual(['2', String(2 * bytes)]);
    const jobs = (): number => workers.reduce((n, w) => n + w.handled, 0);
    const before = jobs();
    expect(visit(20)).toEqual(['2', String(2 * bytes)]);
    expect(jobs(), 'the second form is kept: not built again').toBe(before);
    expect(visit(0)).toEqual(['2', String(2 * bytes)]);
    expect(jobs(), 'the first form was dropped: built again').toBe(before + 1);
    // With no room at all, a form drawn stays.
    const tight = setUp({ cacheBytes: 0 }, galleryTimeline(apart));
    tight.layer.frame(at(0, 1.6, 2), null, true);
    tight.flush();
    tight.layer.frame(at(0, 1.6, 2), null, true);
    expect([drawn(tight.layer), tight.layer.facts.kept]).toEqual([[0], 1]);
    // Equal records: the first and third vessels of the fixture share one form, built once, drawn by both meshes.
    const shared = setUp();
    for (let i = 0; i < 4; i += 1) {
      shared.layer.frame(at(6), null, true);
      shared.flush();
    }
    expect(drawn(shared.layer)).toEqual([0, 1, 2]);
    const meshes = shared.layer.root.children.map(expectMesh);
    expect(meshes.find((m) => m.name === 'detail:0')?.geometry).toBe(meshes.find((m) => m.name === 'detail:2')?.geometry);
    expect(shared.workers.flatMap((w) => w.received).filter((key) => key === formKey(vesselRecord(1)))).toHaveLength(1);
  });

  it('refuses a kind the registry does not hold, a form over the budget, and warns once of a form with more triangles than declared', () => {
    expect(() => setUp({ registry: {} })).toThrow(/^Object 0 with a detailed form \(step 0, mesh room#1, instance 0\) names the kind "vessel", which src\/build\/form-kinds\.ts does not register\.$/);
    expect(() => setUp({ rule: { ...NEAR, triangles: 100 } })).toThrow(/declares 744 triangles, more than the 100 the layer draws at once, so it would never be drawn/);
    // The form of kind "more" is a vessel twice as round as the one its object declares the triangles of.
    const more: FormRegistry = { more: (record) => vessel({ ...record, kind: 'vessel', segments: 48 }) };
    const timeline = galleryTimeline([{ at: [0, 0, 0], seed: 1, reach: 6 }], 'more');
    const { layer, flush, warned, workers } = setUp({ registry: more }, timeline);
    expect(timeline.details[0]?.detail.triangles).toBe(vesselTriangles());
    layer.frame(at(0, 1.6, 2), null, true);
    flush();
    layer.frame(at(0, 1.6, 2), null, true);
    layer.frame(at(0.5, 1.6, 2), null, true);
    expect([drawn(layer), layer.settled, layer.facts.failed]).toEqual([[], true, 1]);
    const key = formKey({ ...vesselRecord(1), kind: 'more' });
    expect(warned).toEqual([`Detail layer: the form ${key} is not drawn: it has ${String(vesselTriangles(48))} triangles, more than the ${String(vesselTriangles())} an object of it declares. Its objects are drawn in their mid forms where it is their detailed form and those are built, and keep their cheap forms otherwise.`]);
    // The eye moving about the vessel, in reach and out and back, never asks for the failed form again.
    for (const x of [1, 3, 9, 2, 0]) {
      layer.frame(at(x, 1.6, 2), null, true);
      flush();
    }
    expect([workers.flatMap((w) => w.received), warned.length]).toEqual([[key], 1]);
    // A pool may answer a key twice: the layer warns of its failure once.
    const answers: FormAnswer[] = [];
    const twice: FormBuilds = { ask: () => undefined, take: () => answers.splice(0), askTile: () => undefined, takeTile: () => null, busy: 0, active: [], dispose: () => undefined };
    const told: string[] = [];
    const again = new DetailLayer(timeline.details, twice, { registry: more, warn: (m) => told.push(m) });
    answers.push({ key, error: 'it broke' }, { key, error: 'it broke' });
    again.frame(at(0, 1.6, 2), null, true);
    answers.push({ key, error: 'it broke again' });
    again.frame(at(0, 1.6, 2), null, true);
    expect(told).toEqual([`Detail layer: the form ${key} is not drawn: it broke. Its objects are drawn in their mid forms where it is their detailed form and those are built, and keep their cheap forms otherwise.`]);
  });
});

function isMesh(child: Object3D): child is Mesh {
  return child instanceof Mesh;
}

function expectMesh(child: Object3D): Mesh {
  if (!isMesh(child)) throw new Error(`Expected ${child.name} to be a mesh.`);
  return child;
}

describe('the patterned material', () => {
  /** A plain vessel and a banded one, both within reach of the eye at (2, 1.6, 2). */
  const MIXED: readonly Vase[] = [
    { at: [0, 0, 0], seed: 1, reach: 6 },
    { at: [4, 0, 0], seed: 2, reach: 6, kind: 'banded-vessel' },
  ];
  const meshOf = (layer: DetailLayer, i: number): Mesh => {
    const mesh = layer.root.getObjectByName(`detail:${String(i)}`);
    if (mesh === undefined) throw new Error(`Object ${String(i)} is not drawn in detail.`);
    return expectMesh(mesh);
  };
  /** `material`'s shader from three.js's standard one, `edit` changing its fragment shader first. */
  const compiled = (material: Material, edit = (source: string) => source): WebGLProgramParametersWithUniforms => {
    const lib = ShaderLib.standard;
    const shader = { vertexShader: lib.vertexShader, fragmentShader: edit(lib.fragmentShader), uniforms: UniformsUtils.clone(lib.uniforms) } as unknown as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, noRenderer);
    return shader;
  };

  it('is made with the layer only when an object names a patterned kind, and draws that kind’s forms with their pattern, from both sides', () => {
    const plainOnly = setUp().layer;
    expect(plainOnly.patterned, 'no patterned kind: no patterned material and no tile').toBeNull();
    plainOnly.dispose();
    const { layer, flush } = setUp({}, galleryTimeline(MIXED));
    const patterned = layer.patterned;
    if (patterned === null) throw new Error('The layer over a banded vessel made no patterned material.');
    expect([patterned.side, layer.material.side]).toEqual([DoubleSide, FrontSide]);
    expect([patterned.customProgramCacheKey(), layer.material.customProgramCacheKey()]).toEqual(['met-detail-form-patterned', 'met-detail-form']);
    // Both are given to the section cut (src/main.ts), so a patterned form that rises over its cheap box is clipped as a plain one is.
    expect([plainOnly.materials, layer.materials]).toEqual([[plainOnly.material], [layer.material, patterned]]);
    const eye = at(2, 1.6, 2);
    layer.frame(eye, null, true);
    flush();
    layer.frame(eye, null, true);
    expect(drawn(layer)).toEqual([0, 1]);
    const [plain, banded] = [meshOf(layer, 0), meshOf(layer, 1)];
    expect([plain.material, plain.geometry.hasAttribute('detailPattern')]).toEqual([layer.material, false]);
    expect(banded.material).toBe(patterned);
    const attribute = banded.geometry.getAttribute('detailPattern');
    expect(attribute.itemSize).toBe(4);
    expect(Array.from(attribute.array)).toEqual(Array.from(buildForm({ ...vesselRecord(2), kind: 'banded-vessel' }, TEST_FORMS).pattern ?? []));
    layer.dispose();
  });

  it('adds the pattern’s look after the standard shader’s places, with the tile, and refuses a shader that lacks one', () => {
    const { layer } = setUp({}, galleryTimeline(MIXED));
    const patterned = layer.patterned;
    if (patterned === null) throw new Error('The layer over a banded vessel made no patterned material.');
    const shader = compiled(patterned);
    expect(shader.vertexShader).toContain('attribute vec4 detailPattern;');
    expect(shader.vertexShader).toContain('#include <begin_vertex>\nvDetailFinish = detailFinish.xy;\nvDetailPattern = detailPattern;\nvDetailPlace = position;');
    expect(shader.fragmentShader).toContain(`#include <color_fragment>\n${PATTERN_COLOUR}`);
    expect(shader.fragmentShader).toContain(`#include <normal_fragment_maps>\n${PATTERN_NORMAL}`);
    expect(shader.fragmentShader).toContain(`#include <roughnessmap_fragment>\n${PATTERN_ROUGHNESS}`);
    expect(shader.fragmentShader).toContain(`#include <metalnessmap_fragment>\n${PATTERN_METALNESS}`);
    expect(shader.fragmentShader).toContain(`#include <lights_fragment_end>\n${PATTERN_SURROUNDINGS}\n${exhibitLight}\n${PATTERN_FINISHING}`);
    // A band fades, as a pixel comes to span its ornament's strokes, to its ornament's mean tone, bitten ground and gilt, each kind by its own fade
    // (BAND_FADES, the running kinds' BAND_FADE) and means (BAND_MEAN), the scales by their own filtering; where it fades, Chrome shows
    // (tests/e2e/detail.spec.ts).
    const four = (values: readonly number[], from: number): string => `vec4(${[0, 1, 2, 3].map((k) => (values[from + k] ?? 0).toFixed(3)).join(', ')})`;
    const byKind = (values: readonly number[]): string => `(dot(ofKind, ${four(values, 0)}) + dot(ofKind2, ${four(values, 4)}))`;
    const meanOf = (key: 'tone' | 'ground' | 'gilt'): string => byKind(BAND_MEAN.map((mean) => mean[key]));
    expect(BAND_FADES.slice(0, 4), 'the running kinds’ fade').toEqual([BAND_FADE, BAND_FADE, BAND_FADE, BAND_FADE]);
    for (const line of [
      'vec4 ofKind = vec4(equal(vec4(kind), vec4(0., 1., 2., 3.)));',
      'vec4 ofKind2 = vec4(equal(vec4(kind), vec4(4., 5., 6., 7.)));',
      'float span = max(length(dFdx(vDetailPattern.xy)), length(dFdy(vDetailPattern.xy)));',
      `float blur = smoothstep(${byKind(BAND_FADES.map((f) => f.from))}, ${byKind(BAND_FADES.map((f) => f.to))}, span) * (1. - scaled);`,
      `float left = mix(sharp, ${meanOf('tone')}, blur);`,
      `float figure = mix(smoothstep(.5, 1., sharp), ${meanOf('gilt')}, blur);`,
      `etchGround = inside * mix(clamp((.98 - sharp) / .45, 0., 1.), ${meanOf('ground')}, blur);`,
    ]) expect(PATTERN_COLOUR).toContain(line);
    const tile: unknown = shader.uniforms.detailOrnament?.value;
    if (!(tile instanceof DataTexture)) throw new Error('The patterned material has no tile.');
    expect([tile.image.width, tile.image.height, shader.uniforms.detailSurroundings?.value]).toEqual([256, 896, SURROUNDINGS]);
    const plain = compiled(layer.material);
    expect(plain.vertexShader + plain.fragmentShader).not.toContain('detailPattern');
    expect(() => compiled(patterned, (source) => source.replace('#include <color_fragment>', ''))).toThrow(/has no "#include <color_fragment>"/);
    layer.dispose();
  });

  /** A geometry's attributes as a program reads them: name, item size, whether normalized, and the array's type. */
  const attributes = (geometry: BufferGeometry): string[] =>
    Object.entries(geometry.attributes).map(([name, a]) => `${name} ${String(a.itemSize)} ${String(a.normalized)} ${a.array.constructor.name}`).sort();
  const settle = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 0); });

  it('links its programs when the first form arrives and lets no form in before, on stand-ins of each material made as a form’s mesh is', async () => {
    let linked = (): void => undefined;
    const ways: Group[] = [];
    let asked = 0;
    const compile = (make: () => unknown): Promise<void> => {
      asked += 1;
      ways.push(make() as Group, make() as Group);
      return new Promise((resolve) => { linked = resolve; });
    };
    const { layer, flush } = setUp({ compile }, galleryTimeline(MIXED));
    const patterned = layer.patterned;
    if (patterned === null) throw new Error('The layer over a banded vessel made no patterned material.');
    // From 100 m off nothing is asked for: nothing compiled, and settled, so the page's readiness waits for no program it does not draw.
    layer.frame(at(100), null, true);
    expect([asked, drawn(layer), layer.settled]).toEqual([0, [], true]);
    // Near, the forms are asked for; until one arrives nothing is compiled, and once one has, no form enters until the programs are linked.
    const eye = at(2, 1.6, 2);
    layer.frame(eye, null, true);
    expect([asked, layer.settled]).toEqual([0, false]);
    flush();
    expect(layer.frame(eye, null, true)).toBe(false);
    expect([asked, drawn(layer), layer.settled]).toEqual([1, [], false]);
    await settle();
    expect([layer.frame(eye, null, true), drawn(layer), layer.settled, asked]).toEqual([false, [], false, 1]);
    linked();
    await settle();
    expect(layer.frame(eye, null, true)).toBe(true);
    expect(drawn(layer)).toEqual([0, 1]);
    layer.frame(eye, null, true);
    expect(layer.settled).toBe(true);
    // Each way of drawing had a stand-in of each material, a new one made as it is, on a mesh as a form's is, its geometry with a form's attributes.
    const ended: Material[] = [];
    expect(ways).toHaveLength(2);
    for (const way of ways) {
      const meshes = way.children.map(expectMesh);
      expect(meshes).toHaveLength(2);
      for (const [i, original] of [layer.material, patterned].entries()) {
        const mesh = meshes[i];
        if (mesh === undefined) throw new Error(`No stand-in of ${original.name}.`);
        const twin = mesh.material as MeshStandardMaterial;
        twin.addEventListener('dispose', () => ended.push(twin));
        expect(twin).not.toBe(original);
        expect([twin.name, twin.customProgramCacheKey(), twin.side, twin.vertexColors, twin.userData]).toEqual([original.name, original.customProgramCacheKey(), original.side, original.vertexColors, original.userData]);
        expect(compiled(twin)).toEqual(compiled(original));
        expect([mesh.castShadow, mesh.receiveShadow]).toEqual([false, true]);
        expect(attributes(mesh.geometry), original.name).toEqual(attributes(meshOf(layer, i).geometry));
      }
    }
    expect([layer.frame(at(100), null, true), drawn(layer), layer.frame(at(100), null, true), layer.settled]).toEqual([true, [], false, true]);
    layer.dispose();
    expect(ended).toHaveLength(4);
  });

  it('warns once and lets its forms in when its programs could not be linked ahead, by a compile that rejects or throws at once, and compiles nothing with no object', async () => {
    const lost = new Error('the context was lost');
    const compiles: Readonly<Record<string, () => Promise<unknown>>> = { rejects: () => Promise.reject(lost), 'throws at once': () => { throw lost; } };
    for (const [how, compile] of Object.entries(compiles)) {
      const { layer, flush, warned } = setUp({ compile }, galleryTimeline(MIXED));
      const eye = at(2, 1.6, 2);
      layer.frame(eye, null, true);
      flush();
      // The frame the first form arrives in starts the compile: whatever the compile throws stays out of it, the page's frame loop.
      expect(() => layer.frame(eye, null, true), how).not.toThrow();
      await settle();
      expect(warned, how).toEqual(["Detail layer: its programs were not linked ahead (Error: the context was lost), so a form's first frame may link one."]);
      layer.frame(eye, null, true);
      expect([drawn(layer), warned.length], how).toEqual([[0, 1], 1]);
      layer.frame(eye, null, true);
      expect(layer.settled, how).toBe(true);
      layer.dispose();
    }
    let asked = 0;
    const none = setUp({ compile: () => { asked += 1; return Promise.resolve(); } }, galleryTimeline([]));
    expect([asked, none.layer.settled]).toEqual([0, true]);
  });

  /** The patterned material's tile, as its shader binds it. */
  const tileOf = (patterned: Material): DataTexture => {
    const tile: unknown = compiled(patterned).uniforms.detailOrnament?.value;
    if (!(tile instanceof DataTexture)) throw new Error('The patterned material has no tile.');
    return tile;
  };

  it('asks for its tile as it is made, and lets no form with a pattern in, nor counts itself settled, until the worker’s bytes are here', () => {
    const { layer, workers } = setUp({}, galleryTimeline(MIXED));
    if (layer.patterned === null) throw new Error('The layer over a banded vessel made no patterned material.');
    const tile = tileOf(layer.patterned);
    // Asked before any frame, of a worker started for it; until it comes the texture holds nothing and is never uploaded.
    expect([workers.map((w) => w.received), tile.version, (tile.image.data as Uint8Array).every((b) => b === 0)]).toEqual([[[TILE_JOB]], 0, true]);
    const eye = at(2, 1.6, 2);
    layer.frame(eye, null, true);
    // Both forms built by the second worker while the first draws the tile: the plain vessel enters; the banded one, its form here, waits.
    for (let round = 0; round < 2; round += 1) workers[1]?.flush();
    layer.frame(eye, null, true);
    layer.frame(eye, null, true);
    expect([drawn(layer), layer.settled, layer.facts.kept]).toEqual([[0], false, 2]);
    workers[0]?.flush();
    expect(layer.frame(eye, null, true)).toBe(true);
    expect([drawn(layer), tile.version > 0, Array.from(tile.image.data as Uint8Array)]).toEqual([[0, 1], true, Array.from(TEST_TILE())]);
    layer.frame(eye, null, true);
    expect(layer.settled).toBe(true);
    layer.dispose();
  });

  it('fails every patterned form when its tile fails or comes the wrong size, warned of once, and draws the plain ones', () => {
    const tiles: Readonly<Record<string, () => Uint8Array>> = {
      'the scroll does not close': () => { throw new Error('the scroll does not close'); },
      'the tile came with 10 bytes, not the 229376 its texture holds': () => new Uint8Array(10),
    };
    for (const [why, draw] of Object.entries(tiles)) {
      const local = localPool(TEST_FORMS, undefined, draw);
      const warned: string[] = [];
      const layer = new DetailLayer(galleryTimeline(MIXED).details, local.pool, { registry: TEST_FORMS, warn: (m) => warned.push(m) });
      const eye = at(2, 1.6, 2);
      for (let i = 0; i < 3; i += 1) {
        layer.frame(eye, null, true);
        local.flush();
      }
      layer.frame(eye, null, true);
      expect([drawn(layer), layer.settled, layer.facts.failed, layer.facts.kept], why).toEqual([[0], true, 1, 1]);
      expect(warned, why).toEqual([`Detail layer: the pattern's tile was not drawn: ${why}. No form with a pattern is drawn: an object of one keeps its cheap form, or its mid form where that has no pattern.`]);
      layer.dispose();
    }
  });

  it('does not draw a form with a pattern when no object of the layer names a patterned kind, and warns of it', () => {
    const timeline = galleryTimeline(MIXED);
    const local = localPool(TEST_FORMS);
    const warned: string[] = [];
    const layer = new DetailLayer(timeline.details, local.pool, { registry: { ...TEST_FORMS, 'banded-vessel': vessel }, warn: (m) => warned.push(m) });
    expect(layer.patterned).toBeNull();
    const eye = at(2, 1.6, 2);
    layer.frame(eye, null, true);
    local.flush();
    layer.frame(eye, null, true);
    expect(drawn(layer)).toEqual([0]);
    expect(warned).toEqual([expect.stringMatching(/has a pattern, but no object the layer was made over names a patterned kind/)]);
    layer.dispose();
  });
});
