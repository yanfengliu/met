/**
 * Polished steel, a material's flag (docs/design/spec.md, Build-step API: Materials): `userData.steel === true`, set by `polishedSteel` and read by
 * `isPolishedSteel`. The page has such a material mirror the steel environment, a court drawn in code (src/viewer/steel-environment.ts), in place of
 * the scene's room environment. The armours' far forms' material carries it (src/model/collection/armour/far.ts), and so does the detail layer's
 * patterned material, which draws their mid and detailed forms (src/viewer/detail-material.ts): an armour's every form mirrors the same, and none changes
 * tone where one gives way to another. So does the steel of the court's back rank of placeholder armours (src/model/mmw/materials.ts), so that it
 * reads as theirs beside them. Only a MeshStandardMaterial may carry it; the page refuses any other, naming it.
 * Such a material draws the whole armour, its stand, felt and straps and the horse's coat, saddle and reins as well as its plates; so its diffuse
 * light stays the room's, at the room's strength, as every other material of the page has it, and the court gives the reflections of what is metal
 * alone, the room those of the rest (`roomIrradiance`): only how polished plate mirrors changes.
 */
import { ShaderChunk } from 'three';
import type { IUniform, Material, Texture, WebGLProgramParametersWithUniforms } from 'three';

/** Flags `material` as polished steel and returns it. */
export function polishedSteel<T extends Material>(material: T): T {
  material.userData['steel'] = true;
  return material;
}

/** Whether `material` is flagged as polished steel. */
export const isPolishedSteel = (material: Material): boolean => material.userData['steel'] === true;

/** The room's environment and strength that a material of polished steel takes its diffuse light from: its shader's uniforms, set as the viewer gives it the court. */
export interface SteelRoom {
  readonly steelRoom: IUniform<Texture | null>;
  readonly steelRoomIntensity: IUniform<number>;
}

const rooms = new WeakMap<Material, SteelRoom>();

/** `material`'s room uniforms, one pair for it however often its program is linked: no environment, at no strength, until they are set. */
export function steelRoom(material: Material): SteelRoom {
  let room = rooms.get(material);
  if (room === undefined) {
    room = { steelRoom: { value: null }, steelRoomIntensity: { value: 0 } };
    rooms.set(material, room);
  }
  return room;
}

/** three.js's diffuse light from its environment (`lights_fragment_maps`), from the material's own `envMap`, which for polished steel is the court. */
export const ENVIRONMENT_IRRADIANCE = 'iblIrradiance += getIBLIrradiance( geometryNormal );';
/** Polished steel's in its place, from the room. */
export const ROOM_IRRADIANCE = 'iblIrradiance += steelRoomIBLIrradiance( geometryNormal );';
/** three.js's reflection of its environment, from the material's own `envMap`. */
export const ENVIRONMENT_RADIANCE = 'vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );';
/**
 * Metalness at and under the first is not metal and mirrors the room; at and over the second it is metal and mirrors the court (`METAL_RADIANCE`).
 * Every finish of the armours lies outside the two (./steel-environment.test.ts): their plate, gilt and mail 0.6 and over, the horse's coat, hoof
 * and hair, leather, cloth and felt 0.35 and under; so none is part court, part room, and each mirrors all of one or all of the other.
 */
export const METAL_BOUNDS = [0.4, 0.55] as const;
/** Polished steel's in its place: the court's for what is metal, the room's for what is not. */
export const METAL_RADIANCE = `vec3 iblRadiance = mix( steelRoomIBLRadiance( geometryViewDir, geometryNormal, material.roughness ), getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ), smoothstep( ${METAL_BOUNDS[0].toFixed(2)}, ${METAL_BOUNDS[1].toFixed(2)}, metalnessFactor ) );`;
const PARS = '#include <envmap_physical_pars_fragment>';
const MAPS = '#include <lights_fragment_maps>';

/**
 * three.js's reading of its environment (`envmap_physical_pars_fragment`) again, reading the room: the same functions renamed, the sampler and
 * strength the room's. The room's PMREM and the court's are the same size (src/viewer/steel-environment.ts `STEEL_SIZE`), so the cube-UV layout
 * three.js defines for the material's `envMap` reads either. It turns the room by the material's own `envMapRotation`, which three.js sets from the
 * material's `envMap`, the court, where every other material turns it by the scene's `environmentRotation`: both are the identity, since the page
 * turns neither; a page that turned its room would have to turn the court alike.
 */
function roomReading(): string {
  const pars = ShaderChunk.envmap_physical_pars_fragment.replace(/getIBL/g, 'steelRoomIBL').replace(/\benvMapIntensity\b/g, 'steelRoomIntensity').replace(/\benvMap\b/g, 'steelRoom');
  return `#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )\nuniform sampler2D steelRoom;\nuniform float steelRoomIntensity;\n#endif\n${pars}`;
}

const count = (text: string, part: string): number => text.split(part).length - 1;

/**
 * In `shader`, as three.js hands it to `material`'s `onBeforeCompile`: takes the diffuse light of the environment from the room (`steelRoom`), not
 * from the material's own `envMap`, the court; and its reflection the court's where the surface is metal and the room's where it is not
 * (`METAL_BOUNDS`), so that what is not metal, the horse's coat, the leather and the cloth, is lit and mirrors as every other material of the page.
 * Refuses, naming what is missing, a three.js whose standard shader no longer reads its environment as this replaces it.
 */
export function roomIrradiance(shader: WebGLProgramParametersWithUniforms, material: Material): void {
  const maps = ShaderChunk.lights_fragment_maps;
  const missing = [
    ...[ENVIRONMENT_IRRADIANCE, ENVIRONMENT_RADIANCE].filter((line) => count(maps, line) !== 1).map((line) => `"${line}" once in lights_fragment_maps`),
    ...[PARS, MAPS].filter((anchor) => count(shader.fragmentShader, anchor) !== 1).map((anchor) => `"${anchor}" once`),
  ];
  if (missing.length > 0) throw new Error(`roomIrradiance: three.js's standard shader for ${material.name === '' ? 'a material' : `"${material.name}"`} has no ${missing.join(', ')}.`);
  Object.assign(shader.uniforms, steelRoom(material));
  const reading = roomReading();
  shader.fragmentShader = shader.fragmentShader
    .replace(PARS, () => `${PARS}\n${reading}`)
    .replace(MAPS, () => maps.replace(ENVIRONMENT_IRRADIANCE, () => ROOM_IRRADIANCE).replace(ENVIRONMENT_RADIANCE, () => METAL_RADIANCE));
}
