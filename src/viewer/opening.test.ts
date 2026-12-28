/**
 * Which batches the first picture waits for (./opening.ts; docs/design/spec.md, First load: Starting up). Rays go from the opening view's camera, at windows from
 * the widest to a phone's, through every pane to the first thing that is not one: nothing they meet may be left for later. The same from sixty places all over the
 * plaza, where an early drag may take the eye: there a window or a doorway may show a room that is still on its way, but hardly any ray may find one.
 * Bound: a ray in every eighth pixel of a 1080 lines high picture. tests/e2e/opening.spec.ts compares the page's own pictures.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, ShaderLib, Vector3 } from 'three';
import type { InstancedMesh, Material, WebGLProgramParametersWithUniforms } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { folds } from '../build/detail.js';
import { SEQUENCE } from '../build/sequence.js';
import { noRenderer, random } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import { SOOT_MARK } from '../model/finishes.js';
import { CREST_FOOT_Y } from '../model/hunt/dims.js';
import { hall } from '../model/hunt/hall-materials.js';
import { stair } from '../model/hunt/stair-materials.js';
import { Loading } from '../ui/loading.js';
import * as builder from './first-model.js';
import { Helpers } from './helpers.js';
import { opens, opensStep } from './opening.js';
import { pageModel } from './page-model.js';
import { DEFAULT_PRESET, presetById, resolvePreset } from './presets.js';
import { parseQuery } from './query.js';
import type { Boot } from './viewer.js';

interface Batch { readonly step: string; readonly mesh: InstancedMesh; readonly material: Material }

let timeline: Timeline;
let batches: Batch[];
let tree: MeshBVH;
/** The batch of each triangle in the tree. */
let owner: Uint16Array;

beforeAll(() => {
  timeline = new Timeline(SEQUENCE);
  batches = timeline.steps.flatMap(({ def, meshes }) => meshes.map((mesh) => ({ step: def.id, mesh, material: mesh.material as Material })));
  const corners = ({ mesh: { geometry } }: Batch): number => geometry.index?.count ?? geometry.getAttribute('position').count;
  const total = batches.reduce((sum, batch) => sum + corners(batch) * batch.mesh.count, 0);
  const at = new Float32Array(3 * total);
  owner = new Uint16Array(total / 3);
  const place = new Matrix4();
  const point = new Vector3();
  let next = 0;
  batches.forEach((batch, k) => {
    const { mesh } = batch;
    const position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, place);
      for (let corner = 0; corner < corners(batch); corner++) {
        point.fromBufferAttribute(position, mesh.geometry.index?.getX(corner) ?? corner).applyMatrix4(place).toArray(at, 3 * next);
        owner[Math.floor(next / 3)] = k;
        next += 1;
      }
    }
  });
  tree = new MeshBVH(new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)), { targetLeafSize: 8, indirect: true });
}, 120_000);

/** What each ray of a picture from `eye` toward `target` meets, panes and all; `fov` is the picture's height in degrees, and it has `rows` lines. */
function met(eye: Vector3, target: Vector3, fov: number, aspect: number, rows: number): Batch[][] {
  const forward = target.clone().sub(eye).normalize();
  const right = new Vector3().crossVectors(forward, new Vector3(0, 1, 0)).normalize();
  const up = new Vector3().crossVectors(right, forward);
  const step = (2 * Math.tan((fov * Math.PI) / 360)) / rows;
  const columns = Math.round(rows * aspect);
  const found: Batch[][] = [];
  for (let y = 0.5; y < rows; y++) {
    for (let x = 0.5; x < columns; x++) {
      const way = forward.clone().addScaledVector(right, (x - columns / 2) * step).addScaledVector(up, (rows / 2 - y) * step).normalize();
      const along: Batch[] = [];
      let near = 0;
      for (let panes = 0; panes < 24; panes++) {
        const hit = tree.raycastFirst(new Ray(eye.clone().addScaledVector(way, near), way), DoubleSide);
        const batch = batches[owner[hit?.faceIndex ?? -1] ?? -1];
        if (hit === null || batch === undefined) break;
        along.push(batch);
        near += hit.distance + 1e-3;
        if (!batch.material.transparent) break;
      }
      found.push(along);
    }
  }
  return found;
}
const late = ({ step, material }: Batch): boolean => !opens(step, material);
const told = ({ step, material }: Batch): string => `${material.name} of ${step}`;

describe('the opening view', () => {
  it('keeps the two indoor ashlar programs free of exterior carving and weather', () => {
    expect(stair.wall.customProgramCacheKey()).toBe(hall.wall.customProgramCacheKey());
    expect(hall.title.customProgramCacheKey()).not.toBe(hall.wall.customProgramCacheKey());
    for (const material of [hall.wall, hall.title, stair.wall]) {
      const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
      material.onBeforeCompile(shader, noRenderer);
      // Every finish declares jointCover. Only the chosen course should call it here.
      const kind: unknown = shader.uniforms['finishKind']?.value;
      const chosen = shader.fragmentShader.split(`if (finishKind == ${String(kind)}) {`)[1]?.split('}')[0];
      expect(chosen, material.name).toContain('jointCover(q, blockSize,');
      expect(chosen, material.name).toContain('diffuseColor.rgb = plain;');
      expect(shader.fragmentShader, material.name).not.toContain('avenueFront(');
      expect(shader.fragmentShader, material.name).not.toContain('leafCuts(');
      const stone = batches.filter((b) => b.material === material);
      expect(stone.length, material.name).toBeGreaterThan(0);
      for (const { mesh, step } of stone) {
        // The rearmost cut in avenueFront is at Z -2.7 below the attic. The rings end at Z -1.32.
        expect(mesh.boundingBox?.max.z, step).toBeLessThan(-2.7);
        expect(mesh.boundingBox?.max.y, step).toBeLessThan(CREST_FOOT_Y - 0.02);
        if (!mesh.geometry.hasAttribute('uv')) continue;
        const uv = mesh.geometry.getAttribute('uv');
        let left = Infinity;
        for (let i = 0; i < uv.count; i++) left = Math.min(left, uv.getX(i));
        expect(left, step).toBeGreaterThanOrEqual(SOOT_MARK / 2);
      }
    }
  });

  it('requests the room and canvas programs with the right instance colours before building any step', async () => {
    // Stop at the start of step collection and reuse the timeline built for the rays.
    const build = vi.spyOn(builder, 'firstModel').mockResolvedValue(timeline);
    const drawn = vi.fn<Boot['drawn']>();
    const unused = (): never => { throw new Error('Unexpected work before the first step'); };
    const helpers = new Helpers(0, unused, unused);
    vi.stubGlobal('document', { getElementById: () => null });
    try {
      await pageModel(SEQUENCE, parseQuery(''), helpers, drawn, new Loading());
      expect(drawn).toHaveBeenCalledBefore(build);
    } finally {
      build.mockRestore();
      vi.unstubAllGlobals();
      helpers.dismiss();
    }
    const [pieces = [], waits] = drawn.mock.calls[0] ?? [];
    const programs = [...pieces].filter((piece) => !waits?.(piece));
    expect(programs.map((p) => p.material.name).sort()).toEqual(['gallery-canvas', 'gallery-room']);
    for (const { material, colour } of programs) {
      const behind = batches.filter((b) => b.material === material && !opensStep(b.step));
      expect(behind.length, material.name).toBeGreaterThan(0);
      expect(behind.every((b) => !late(b) && (b.mesh.instanceColor !== null) === (colour !== null)), material.name).toBe(true);
      expect(folds(material), material.name).toBe(false);
    }
  });

  it('has all it shows in the first picture, through the glass too, in a window of any shape', () => {
    const missing = new Set<string>();
    const seen = new Set<string>();
    const preset = presetById(DEFAULT_PRESET);
    if (preset === undefined) throw new Error('No preset is the default one.');
    // Include a phone held upright and the turn over the avenue on the way to a wide view.
    for (const aspect of [21 / 9, 16 / 9, 4 / 3, 1, 0.9, 3 / 4, 9 / 19.5]) {
      const { position, target, fov } = resolvePreset(preset, timeline.bounds, aspect);
      for (const batch of met(position, target, fov, aspect, 135).flat()) {
        seen.add(told(batch));
        if (late(batch)) missing.add(`${told(batch)} at ${aspect.toFixed(2)}`);
      }
    }
    expect(seen.size, 'the rays meet a good part of the front').toBeGreaterThan(80);
    expect([...missing]).toEqual([]);
  });

  it('may be left at once: from anywhere on the plaza hardly a ray finds a room that is still on its way', () => {
    const chance = random(24);
    const between = (from: number, to: number): number => from + (to - from) * chance();
    let rays = 0;
    let missing = 0;
    for (let i = 0; i < 60; i++) {
      const found = met(new Vector3(between(-90, 90), between(1.7, 25), between(8, 58)), new Vector3(between(-20, 20), between(2, 18), -2), 45, 16 / 9, 54);
      rays += found.length;
      missing += found.filter((along) => along.some(late)).length;
    }
    expect(rays).toBeGreaterThan(300_000);
    expect(missing / rays).toBeLessThan(1e-3);
  });

  it('leaves most of the driver\'s work for later', () => {
    const kinds = new Map(batches.map((batch) => [`${batch.material.uuid} ${String(batch.mesh.instanceColor !== null)}`, batch]));
    const waiting = [...kinds.values()].filter(late).length;
    expect(waiting).toBeGreaterThan(kinds.size / 2);
    expect(SEQUENCE.filter(({ id }) => opensStep(id)).length).toBeGreaterThan(30);
  });
});
