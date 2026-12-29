/**
 * The steel environment (./steel-environment.ts; docs/design/spec.md, Page: Detail layer): the court it draws, how polished steel is given it, and
 * that every armour the model places mirrors it in each of its forms, the far one the timeline keeps and the mid and detailed ones the detail layer
 * draws, at one strength, so that none changes tone where one gives way to another, each taking its diffuse light from the room, as every other
 * material does, and from the court only the reflections of what is metal. The last three tests are keyed on the armours the model places
 * (src/model/collection/armour/far.ts `PLACED_ARMOURS`), each found among the timeline's objects with a detailed form, and give the timeline's
 * materials and the layer's the environment as the viewer gives them (./viewer.ts `attach`); the shader each links is read as three.js would
 * assemble it from its chunks.
 * Bound: the PMREM's filtering and what it draws need a GPU, held in the browser by tests/e2e/detail.spec.ts's readings of the armours; the viewer's
 * call and the light the page gives it by detail.spec's reading of `window.__met.steel` (`steelFacts`), and src/main.ts's call for the layer's
 * materials by ./detail-walk.test.ts too.
 */
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderChunk, ShaderLib, Texture, UniformsUtils } from 'three';
import type { Material, WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';

import { noRenderer } from '../build/testing.js';

import { FORMS } from '../build/form-kinds.js';
import { buildForm, formKey } from '../build/forms.js';
import { SEQUENCE } from '../build/sequence.js';
import { ENVIRONMENT_IRRADIANCE, ENVIRONMENT_RADIANCE, METAL_BOUNDS, METAL_RADIANCE, ROOM_IRRADIANCE, isPolishedSteel, polishedSteel, steelRoom } from '../build/steel.js';
import { Timeline } from '../build/timeline.js';
import { ARMOUR_FINISH, armourDetail, PLACED_ARMOURS } from '../model/collection/armour/far.js';
import { screenMetal } from '../model/core/choir-metal.js';
import type { FormBuilds } from './detail-builds.js';
import { DetailLayer } from './detail-layer.js';
import { MIRRORED, STEEL_ENVIRONMENT, mirrorSteel, steelEnvironmentScene, steelFacts, steelRadiance } from './steel-environment.js';
import type { SteelLight } from './steel-environment.js';

/** Builds that never answer: the layer's materials alone are read here. */
const idle: FormBuilds = { ask: () => undefined, take: () => [], askTile: () => undefined, takeTile: () => null, busy: 0, active: [], dispose: () => undefined };

/** A court and a room, the room at the scene's strength (./environment.ts). */
const lightOf = (): SteelLight => ({ court: new Texture(), courtIntensity: MIRRORED, room: new Texture(), roomIntensity: 0.35 });

/** `material`'s fragment shader as three.js links it, its chunks included, and the uniforms it binds: its standard shader through its `onBeforeCompile`. */
function linked(material: Material): { readonly fragment: string; readonly uniforms: WebGLProgramParametersWithUniforms['uniforms'] } {
  const standard = ShaderLib.standard;
  const shader = { vertexShader: standard.vertexShader, fragmentShader: standard.fragmentShader, uniforms: UniformsUtils.clone(standard.uniforms) } as unknown as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, noRenderer);
  const chunks = ShaderChunk as unknown as Record<string, string | undefined>;
  const include = (text: string): string =>
    text.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_line, name: string) => {
      const chunk = chunks[name];
      if (chunk === undefined) throw new Error(`three.js has no shader chunk ${name}.`);
      return include(chunk);
    });
  return { fragment: include(shader.fragmentShader), uniforms: shader.uniforms };
}

/** The materials that draw armour `id`'s far, mid and detailed forms: its far form's, found among the timeline's objects, and the layer's its kind takes. */
function armourMaterials(byForm: ReadonlyMap<string, Timeline['details']>, layer: DetailLayer, id: number): Material[] {
  const declared = armourDetail(id);
  const objects = byForm.get(formKey(declared.record)) ?? [];
  expect(objects.map((o) => o.tag?.id), `the armour ${String(id)} among the timeline's objects with a detailed form`).toEqual([String(id)]);
  const object = objects[0];
  if (object === undefined) return [];
  expect(object.detail.mid?.record, `the armour ${String(id)}'s mid form`).toEqual(declared.mid?.record);
  const far = object.mesh.material;
  if (Array.isArray(far)) throw new Error(`The armour ${String(id)}'s far form is drawn with several materials.`);
  // Its mid and detailed forms are drawn with the layer's material their kind takes, its patterned one for a patterned kind (./detail-layer.ts).
  const drawn = [declared.record, declared.mid?.record ?? declared.record].map((r) => (FORMS[r.kind]?.patterned === true ? layer.patterned : layer.materials.find((m) => m !== layer.patterned)));
  return [far, ...new Set(drawn.filter((m): m is MeshStandardMaterial => m !== null && m !== undefined))];
}

describe('the court the steel mirrors', () => {
  it('is the court as the page draws it: its floor below, rising to the horizon, its walls with six openings at the eye’s height, its vault overhead, with a skylight and two lamps as the page draws those directions, none brighter than its vault', () => {
    const e = STEEL_ENVIRONMENT;
    const around = (elevation: number): number[] => Array.from({ length: 360 }, (_, k) => steelRadiance(elevation, (k * Math.PI) / 180));
    expect(steelRadiance(-Math.PI / 2, 0)).toBeCloseTo(e.floor, 6);
    expect(steelRadiance(Math.PI / 2, 0)).toBeCloseTo(e.vault, 6);
    const eye = around(0.1);
    expect([Math.min(...eye), Math.max(...eye)].map((v) => Number(v.toFixed(3)))).toEqual([e.wall, e.opening]);
    // Six openings round the walls at the eye's height.
    const open = eye.map((v) => v > (e.wall + e.opening) / 2);
    expect(open.filter((v, k) => v && !open[(k + 359) % 360]).length).toBe(6);
    // The floor more than `rise` below the eye, the same all round, and between it and the horizon above that.
    const floor = around(-1);
    const rising = around(-e.rise / 2);
    expect([Math.min(...floor), Math.max(...floor)].map((v) => Number(v.toFixed(3)))).toEqual([e.floor, e.floor]);
    expect([Math.min(...rising) > e.floor, Math.max(...rising) < e.horizon], 'the floor rising to the horizon').toEqual([true, true]);
    // As the court the page draws reads (./steel-environment.ts `STEEL_ENVIRONMENT`): the floor the darkest of its grades and the vault the lightest.
    expect([Math.min(e.horizon, e.wall, e.opening, e.vault) > e.floor, Math.max(e.floor, e.horizon, e.wall, e.opening) < e.vault], 'the floor darkest, the vault lightest').toEqual([true, true]);
    const scene = steelEnvironmentScene();
    const panels = scene.children.filter((o): o is Mesh => o instanceof Mesh && !(o.material as MeshBasicMaterial).vertexColors);
    expect(panels.map((p) => (p.material as MeshBasicMaterial).color.r).sort((a, b) => a - b)).toEqual([e.skylight, e.lamp, e.lamp].sort((a, b) => a - b));
    // The page draws nothing brighter than its cream vault (./steel-environment.ts `STEEL_ENVIRONMENT`): the photographs' skylight and lamps, brighter than white, are not the page's.
    expect(Math.max(e.skylight, e.lamp), 'the skylight and the lamps under the vault').toBeLessThan(e.vault);
  });
});

describe('polished steel', () => {
  it('mirrors the court at one strength in place of the scene’s environment and is lit by the room at the room’s; other materials keep the scene’s, and with neither nothing changes', () => {
    const steel = polishedSteel(new MeshStandardMaterial());
    const other = new MeshStandardMaterial();
    const light = lightOf();
    // The scene's own room at its own strength, as ./environment.ts sets them, which the facts read the steel's room against.
    const scene = { environment: light.room, environmentIntensity: light.roomIntensity };
    expect(steelFacts([steel, other], light, scene), 'before the light is given').toEqual({ reflections: true, materials: [''], court: 0, room: 0 });
    mirrorSteel([steel, other], null);
    expect([steel.envMap, other.envMap, steelRoom(steel).steelRoom.value, steelRoom(steel).steelRoomIntensity.value]).toEqual([null, null, null, 0]);
    mirrorSteel(new Set<Material>([steel, other]), light);
    expect(steel.envMap).toBe(light.court);
    expect([steel.defines?.['MET_COURT'], other.defines?.['MET_COURT']]).toEqual([1, undefined]);
    expect(steelRoom(steel).steelRoom.value).toBe(light.room);
    expect([steel.envMapIntensity, steelRoom(steel).steelRoomIntensity.value, other.envMap, steelRoom(other).steelRoom.value]).toEqual([MIRRORED, 0.35, null, null]);
    expect([steelFacts([steel, other], light, scene), steelFacts([steel], null, { environment: null, environmentIntensity: 1 })], 'once given, and with none').toEqual([{ reflections: true, materials: [''], court: 1, room: 1 }, { reflections: false, materials: [''], court: 0, room: 0 }]);
    // A room or a strength the steel was given and the scene does not have is no room: the page's diffuse light on the steel would not be the rest's.
    expect([steelFacts([steel], light, { ...scene, environmentIntensity: 1 }), steelFacts([steel], light, { ...scene, environment: new Texture() })], 'the scene’s strength or room not the steel’s').toEqual([
      { reflections: true, materials: [''], court: 1, room: 0 },
      { reflections: true, materials: [''], court: 1, room: 0 },
    ]);
    expect(() => { mirrorSteel([polishedSteel(new MeshBasicMaterial({ name: 'plain' }))], light); }).toThrow(/"plain" is polished steel \(userData\.steel\) but no MeshStandardMaterial/);
    const court = new Texture({ width: 768, height: 1024 });
    expect(() => { mirrorSteel([steel], { court, courtIntensity: MIRRORED, room: new Texture({ width: 768, height: 512 }), roomIntensity: 0.35 }); }).toThrow(/1024 texels high and the room 512/);
  });

  describe('the placed armours', () => {
    // Share the finished geometry. Each lighting test still creates its own light and layer.
    function buildArmours(): { timeline: Timeline; byForm: ReadonlyMap<string, Timeline['details']> } {
      const timeline = new Timeline(SEQUENCE);
      const byForm = new Map<string, Timeline['details'][number][]>();
      for (const object of timeline.details) {
        const key = formKey(object.detail.record);
        const matches = byForm.get(key);
        if (matches) matches.push(object);
        else byForm.set(key, [object]);
      }
      return { timeline, byForm };
    }
    let shared: ReturnType<typeof buildArmours> | undefined;

    it('is every armour the model places, in its far, mid and detailed forms, and the choir screen’s metal, each mirroring the one environment at one strength, and nothing else of the model or the layer', () => {
      const { timeline, byForm } = shared ??= buildArmours();
      const layer = new DetailLayer(timeline.details, idle);
      const light = lightOf();
      // As the viewer attaches them: the model's materials as it is made, the layer's as the page gives them (src/main.ts).
      mirrorSteel(timeline.materials, light);
      mirrorSteel(layer.materials, light);
      const ids = Object.keys(PLACED_ARMOURS).map(Number);
      expect(ids.length, 'the model places armours').toBeGreaterThan(0);
      const farMaterials = new Set<Material>();
      const layerMaterials = new Set<Material>();
      for (const id of ids) {
        const forms = armourMaterials(byForm, layer, id);
        expect(forms.length, `the armour ${String(id)}'s far form's material and its mid and detailed forms' one`).toBe(2);
        if (forms[0] !== undefined) farMaterials.add(forms[0]);
        for (const m of forms.slice(1)) layerMaterials.add(m);
        expect(forms.map((m) => [m.name, isPolishedSteel(m), m instanceof MeshStandardMaterial ? m.envMap === light.court : false, m instanceof MeshStandardMaterial ? m.envMapIntensity : null]), `the armour ${String(id)}`).toEqual(
          forms.map((m) => [m.name, true, true, MIRRORED]),
        );
      }
      // The Valladolid choir screen's metal is drawn by the far forms' shader (src/model/core/choir-metal.ts), and mirrors the same court.
      expect([screenMetal.name, isPolishedSteel(screenMetal), screenMetal.envMap === light.court, screenMetal.envMapIntensity], 'the choir screen').toEqual(['core.screenMetal', true, true, MIRRORED]);
      expect([...timeline.materials].filter(isPolishedSteel).map((m) => m.name).sort(), 'the model’s polished steel is the armours’ far forms’ and the choir screen’s alone').toEqual([...farMaterials, screenMetal].map((m) => m.name).sort());
      expect(layer.materials.filter(isPolishedSteel), 'the layer’s polished steel is what draws the armours’ forms alone').toEqual([...layerMaterials]);
      layer.dispose();
    });

    it('lights every armour the model places, in each of its forms, by the room at the room’s strength, as every other material is, and takes from the court only the reflections of what is metal', () => {
      const { timeline, byForm } = shared ??= buildArmours();
      const layer = new DetailLayer(timeline.details, idle);
      const light = lightOf();
      mirrorSteel(timeline.materials, light);
      mirrorSteel(layer.materials, light);
      const ids = Object.keys(PLACED_ARMOURS).map(Number);
      expect(ids.length, 'the model places armours').toBeGreaterThan(0);
      for (const id of ids) {
        for (const material of armourMaterials(byForm, layer, id)) {
          const { fragment, uniforms } = linked(material);
          // Its diffuse light from the environment the room's, read through a sampler of its own at the room's strength; its reflection the court's, its
          // envMap, as much as it is metal, and the room's for the rest.
          const read = {
            irradiance: [fragment.split(ROOM_IRRADIANCE).length - 1, fragment.split(ENVIRONMENT_IRRADIANCE).length - 1],
            radiance: [fragment.split(METAL_RADIANCE).length - 1, fragment.split(ENVIRONMENT_RADIANCE).length - 1],
            sampled: [/vec3 steelRoomIBLIrradiance\([^}]*textureCubeUV\( steelRoom, envMapRotation \* worldNormal, 1\.0 \);\s*return PI \* envMapColor\.rgb \* steelRoomIntensity;/.test(fragment), /vec3 steelRoomIBLRadiance\([^}]*textureCubeUV\( steelRoom, envMapRotation \* reflectVec, roughness \);\s*return envMapColor\.rgb \* steelRoomIntensity;/.test(fragment)],
            room: uniforms['steelRoom']?.value === light.room,
            strength: uniforms['steelRoomIntensity']?.value as unknown,
            court: material instanceof MeshStandardMaterial && material.envMap === light.court,
          };
          expect(read, `the armour ${String(id)}'s material "${material.name}"`).toEqual({ irradiance: [1, 0], radiance: [1, 0], sampled: [true, true], room: true, strength: 0.35, court: true });
        }
      }
      layer.dispose();
    });

    it('mirrors the court by what is metal alone: every finish of every armour the model places, in each of its forms, is metal or not, none between', () => {
      const { byForm } = shared ??= buildArmours();
      const ids = Object.keys(PLACED_ARMOURS).map(Number);
      expect(ids.length, 'the model places armours').toBeGreaterThan(0);
      // A finish's metalness is its second byte, times 255: two bytes a vertex in the far form, three in the mid and detailed ones (../build/forms.ts).
      const metalness = (finish: ArrayLike<number>, stride: number): number[] => [...new Set(Array.from({ length: finish.length / stride }, (_, k) => finish[k * stride + 1] ?? -1))].sort((a, b) => a - b).map((byte) => byte / 255);
      const [low, high] = METAL_BOUNDS;
      for (const id of ids) {
        const declared = armourDetail(id);
        const far = byForm.get(formKey(declared.record))?.[0]?.mesh.geometry.getAttribute(ARMOUR_FINISH);
        expect(far, `the armour ${String(id)}'s far form`).toBeDefined();
        const forms = { far: metalness(far?.array ?? [], 2), mid: metalness(buildForm(declared.mid?.record ?? declared.record, FORMS).finish, 3), detailed: metalness(buildForm(declared.record, FORMS).finish, 3) };
        for (const [form, values] of Object.entries(forms)) {
          // Keyed on what each form must hold: steel that mirrors the court and what is not metal beside it, the stand's felt or the horse's coat.
          expect([values.some((m) => m >= high), values.some((m) => m <= low), values.filter((m) => m > low && m < high)], `the armour ${String(id)}'s ${form} form's metalness`).toEqual([true, true, []]);
        }
      }
    });
  });
});
