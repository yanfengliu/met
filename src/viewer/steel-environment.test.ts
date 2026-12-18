/**
 * The steel environment (./steel-environment.ts; docs/design/spec.md, Page: Detail layer): the court it draws, how polished steel is given it, and
 * that every armour the model places mirrors it in each of its forms, the far one the timeline keeps and the mid and detailed ones the detail layer
 * draws, at one strength, so that none changes tone where one gives way to another. The last test is keyed on the armours the model places
 * (src/model/collection/armour/far.ts `PLACED_ARMOURS`), each found among the timeline's objects with a detailed form, and gives the timeline's
 * materials and the layer's the environment as the viewer gives them (./viewer.ts `attach`).
 * Bound: the PMREM's filtering and what it draws need a GPU, held in the browser by tests/e2e/detail.spec.ts's readings of the armours; the viewer's
 * call is held by its source alone, and src/main.ts's call for the layer's materials by ./detail-walk.test.ts.
 */
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, Texture } from 'three';
import type { Material } from 'three';
import { describe, expect, it } from 'vitest';

import { formKey } from '../build/forms.js';
import { SEQUENCE } from '../build/sequence.js';
import { isPolishedSteel, polishedSteel } from '../build/steel.js';
import { Timeline } from '../build/timeline.js';
import { armourDetail, PLACED_ARMOURS } from '../model/collection/armour/far.js';
import type { FormBuilds } from './detail-builds.js';
import { DetailLayer } from './detail-layer.js';
import { MIRRORED, STEEL_ENVIRONMENT, mirrorSteel, steelEnvironmentScene, steelRadiance } from './steel-environment.js';

/** Builds that never answer: the layer's materials alone are read here. */
const idle: FormBuilds = { ask: () => undefined, take: () => [], busy: 0, dispose: () => undefined };

describe('the court the steel mirrors', () => {
  it('is dark below the eye, lighter at the walls’ openings and the vault, with a skylight and two lamps brighter than white', () => {
    const e = STEEL_ENVIRONMENT;
    const around = (elevation: number): number[] => Array.from({ length: 360 }, (_, k) => steelRadiance(elevation, (k * Math.PI) / 180));
    expect(steelRadiance(-Math.PI / 2, 0)).toBeCloseTo(e.floor, 6);
    expect(steelRadiance(Math.PI / 2, 0)).toBeCloseTo(e.vault, 6);
    const eye = around(0.1);
    expect([Math.min(...eye), Math.max(...eye)].map((v) => Number(v.toFixed(3)))).toEqual([e.wall, e.opening]);
    // Six openings round the walls at the eye's height.
    const open = eye.map((v) => v > (e.wall + e.opening) / 2);
    expect(open.filter((v, k) => v && !open[(k + 359) % 360]).length).toBe(6);
    // Below the eye darker than the walls, and the floor darkest of all.
    expect(Math.max(...around(-0.2))).toBeLessThan(e.wall);
    expect(Math.max(...around(-1))).toBeLessThan(e.horizon);
    const scene = steelEnvironmentScene();
    const panels = scene.children.filter((o): o is Mesh => o instanceof Mesh && !(o.material as MeshBasicMaterial).vertexColors);
    expect(panels.map((p) => (p.material as MeshBasicMaterial).color.r).sort((a, b) => a - b)).toEqual([e.skylight, e.lamp, e.lamp]);
    expect(Math.min(e.skylight, e.lamp)).toBeGreaterThan(1);
  });
});

describe('polished steel', () => {
  it('mirrors the environment at one strength, its own in place of the scene’s; other materials keep the scene’s, and with none nothing changes', () => {
    const steel = polishedSteel(new MeshStandardMaterial());
    const other = new MeshStandardMaterial();
    const environment = new Texture();
    mirrorSteel([steel, other], null);
    expect([steel.envMap, other.envMap]).toEqual([null, null]);
    mirrorSteel(new Set<Material>([steel, other]), environment);
    expect(steel.envMap).toBe(environment);
    expect([steel.envMapIntensity, other.envMap]).toEqual([MIRRORED, null]);
    expect(() => { mirrorSteel([polishedSteel(new MeshBasicMaterial({ name: 'plain' }))], environment); }).toThrow(/"plain" is polished steel \(userData\.steel\) but no MeshStandardMaterial/);
  });

  it('is every armour the model places, in its far, mid and detailed forms, each mirroring the one environment at one strength, and nothing else of the model', () => {
    const timeline = new Timeline(SEQUENCE);
    const layer = new DetailLayer(timeline.details, idle);
    const environment = new Texture();
    // As the viewer attaches them: the model's materials as it is made, the layer's as the page gives them (src/main.ts).
    mirrorSteel(timeline.materials, environment);
    mirrorSteel(layer.materials, environment);
    const ids = Object.keys(PLACED_ARMOURS).map(Number);
    expect(ids.length, 'the model places armours').toBeGreaterThan(0);
    const farMaterials = new Set<Material>();
    for (const id of ids) {
      const declared = armourDetail(id);
      const objects = timeline.details.filter((o) => formKey(o.detail.record) === formKey(declared.record));
      expect(objects.map((o) => o.tag?.id), `the armour ${String(id)} among the timeline's objects with a detailed form`).toEqual([String(id)]);
      const object = objects[0];
      if (object === undefined) continue;
      expect(object.detail.mid?.record, `the armour ${String(id)}'s mid form`).toEqual(declared.mid?.record);
      const far = object.mesh.material;
      if (Array.isArray(far)) throw new Error(`The armour ${String(id)}'s far form is drawn with several materials.`);
      farMaterials.add(far);
      // Its mid and detailed forms are drawn with the layer's materials, whichever their forms take.
      const forms = [far, ...layer.materials];
      expect(forms.map((m) => [m.name, isPolishedSteel(m), m instanceof MeshStandardMaterial ? m.envMap === environment : false, m instanceof MeshStandardMaterial ? m.envMapIntensity : null]), `the armour ${String(id)}`).toEqual(
        forms.map((m) => [m.name, true, true, MIRRORED]),
      );
    }
    expect([...timeline.materials].filter(isPolishedSteel), 'the model’s polished steel is the armours’ far forms’ alone').toEqual([...farMaterials]);
    layer.dispose();
  });
});
