/**
 * What the armours' polished steel mirrors (docs/design/spec.md, Page: Detail layer; work unit 35, 6(b)): a court drawn in code, made once at load
 * and filtered by three.js's PMREM, and given to every material of polished steel (src/build/steel.ts) as the viewer attaches it (./viewer.ts
 * `attach`): an armour's far form's material and the detail layer's for its mid and detailed forms, so that each of its forms mirrors the same and
 * none changes tone where one gives way to another (./steel-environment.test.ts). The page's room environment, even and light, made every plate a
 * pale mirror, and the etching alone stood for the dark.
 * A sphere graded by height, its grades the court's own light as the page draws it: the warm stone floor below, rising to the horizon, the walls
 * with lighter openings at the eye's height, the vault; a skylight overhead and two lamps to the sides, as the page draws those directions, none
 * brighter than its vault. Its grades were read once from the page (`STEEL_ENVIRONMENT`); nothing in it is read from the model as the page runs.
 */
import { BackSide, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Scene, SphereGeometry } from 'three';
import type { PMREMGenerator } from 'three';
import type { Material, Texture } from 'three';

import { materialName } from '../build/sight.js';
import { isPolishedSteel, steelRoom } from '../build/steel.js';

/**
 * Its radiances, linear: the floor, the floor at the horizon, which it rises to over the `rise` radians below it, the walls and their openings, the
 * vault, the skylight and the lamps. The floor's, the walls' and the vault's are the court's as the page draws it, so that the steel mirrors the
 * court it stands in, read from 72 frames at three places on the parade platform, six ways round at four pitches, the page's ACES and sRGB undone
 * (work unit 35, the steel room pass, 2026-12-19): the floor 0.18 more than 30 degrees below the eye and 0.25 just under the horizon; the walls'
 * band 0.13 to 0.50 round the court, 0.22 its middle and 0.46 its light south side; the vault 0.70 more than 60 degrees up. Before, a darker court
 * (0.04, 0.16, 0.12, 0.36 and 0.5) stood for the photographs' dark reflections, and seen from above the plates mirrored its floor near black. The
 * skylight and the lamps are the page's own light in their directions, read the same way from 28 frames at the front pair's two places (x 69.4
 * and 70.0, 1.5 m over the paving, beside 35739 and 22874), six ways round at 20 and 60 degrees up and twice at 85 (work unit 35, the parade's
 * pass, 2026-12-19): 0.64 within 21 degrees of the zenith, the skylight's patch, and 0.20 and 0.42 in the lamps' two patches, 34 degrees up
 * toward the north-east and the south-west, their mean 0.31. The page draws nothing brighter than its cream vault: the lunettes are bluish glass
 * and the chandeliers gilt rings. Before, the photographs' skylight (3) and lamps (7) stood there, brighter than white, and the riders' peytrals
 * read 1.5 to 3.7 times their photographs; the real court's bright clerestory windows and lamps, which the page does not draw, are why its
 * photographs' breastplates read lighter than these (DP272451's 0.545 of the wall against 0.33).
 */
export const STEEL_ENVIRONMENT = { floor: 0.18, horizon: 0.25, rise: 0.35, wall: 0.22, opening: 0.46, vault: 0.7, skylight: 0.64, lamp: 0.31 } as const;
/** Its sphere's radius, in metres; the panels hang a metre inside it. */
const RADIUS = 10;
/**
 * The PMREM's face size, in texels: the room's (./environment.ts, three.js's default), so that the room's generator filters it with the PMREM filter
 * programs it linked for the room, and it links no PMREM filter program of its own; its sphere and panels, drawn into it once, link two cheap ones. The steel's roughness, 0.22 at its least (src/model/collection/armour/roles.ts), reads only
 * the PMREM's levels of 16 texels a face, and at 128 the armours read the same at 2 m (a pixel at most 29 of 255 apart, 0.4 to 0.6% of the
 * armours' pixels over 8, the mean 0.2 to 0.3 darker) at a quarter of the memory, 1.6 against 6.3 MB; but at a size of its own the generator
 * linked a blur program of its own, 417 to 516 ms on a browser's first page against 32 to 47 ms at the room's (work unit 35, 2026-12-18).
 */
export const STEEL_SIZE = 256;

/** The strength at which polished steel mirrors it; the scene's room is mirrored at 0.35 (./environment.ts), and the steel's own shader scales either by its gain, 1 (src/model/collection/armour/metal-light.ts `SURROUNDINGS`). */
export const MIRRORED = 1;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The radiance of the sphere toward `elevation` and `azimuth` (radians): the floor, lighter toward the walls; the walls, with six openings at the eye's height; the vault. */
export function steelRadiance(elevation: number, azimuth: number): number {
  const e = STEEL_ENVIRONMENT;
  let v = e.floor + (e.horizon - e.floor) * smooth(-e.rise, 0, elevation);
  const wall = e.wall + (e.opening - e.wall) * smooth(0.55, 0.8, Math.cos(6 * azimuth + 0.4)) * (1 - smooth(0.2, 0.36, elevation));
  v += (wall - v) * smooth(-0.02, 0.06, elevation);
  v += (e.vault - v) * smooth(0.55, 1.1, elevation);
  return v;
}

/** The court as a scene for the PMREM: the graded sphere and its emissive panels, the skylight overhead and the two lamps. */
export function steelEnvironmentScene(): Scene {
  const e = STEEL_ENVIRONMENT;
  const scene = new Scene();
  const sphere = new SphereGeometry(RADIUS, 128, 64);
  const position = sphere.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const v = steelRadiance(Math.asin(Math.max(-1, Math.min(1, position.getY(i) / RADIUS))), Math.atan2(position.getZ(i), position.getX(i)));
    colours.set([v, v, v], i * 3);
  }
  sphere.setAttribute('color', new Float32BufferAttribute(colours, 3));
  scene.add(new Mesh(sphere, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  const panel = (width: number, height: number, radiance: number, elevation: number, azimuth: number): void => {
    const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: new Color().setRGB(radiance, radiance, radiance) }));
    const out = RADIUS - 1;
    mesh.position.set(out * Math.cos(elevation) * Math.cos(azimuth), out * Math.sin(elevation), out * Math.cos(elevation) * Math.sin(azimuth));
    // Its face toward the middle.
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel(7, 7, e.skylight, Math.PI / 2 - 1e-3, 0);
  panel(3.2, 2.2, e.lamp, 0.6, 0.7);
  panel(3.2, 2.2, e.lamp, 0.6, 0.7 + Math.PI);
  return scene;
}

/** The court filtered for every roughness by `pmrem`, three.js's PMREM generator, `size` texels a face; its scene is released once it is made. */
export function steelEnvironment(pmrem: PMREMGenerator, size = STEEL_SIZE): Texture {
  const scene = steelEnvironmentScene();
  const target = pmrem.fromScene(scene, 0.02, 0.1, 100, { size });
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      (object.geometry as SphereGeometry | PlaneGeometry).dispose();
      (object.material as MeshBasicMaterial).dispose();
    }
  });
  target.texture.name = 'steel-environment';
  return target.texture;
}

/** What polished steel is given (./environment.ts): the court it mirrors, and the room it takes its diffuse light from, at the room's strength. */
export interface SteelLight {
  readonly court: Texture;
  /** How strongly the court is mirrored, once its picture is brought to the mean of the scene's own map (./environment.ts). */
  readonly courtIntensity: number;
  readonly room: Texture;
  readonly roomIntensity: number;
}

/**
 * Has each material of `materials` that is polished steel (src/build/steel.ts) mirror `light`'s court at `MIRRORED` in place of the scene's
 * environment, and take its diffuse light from `light`'s room at the room's strength, as every other material does (src/build/steel.ts
 * `roomIrradiance`); with no light, as where the room's reflections are not drawn either, it leaves them as they are. A material of polished steel
 * that is no MeshStandardMaterial is refused, named, and so is a court not the room's size, whose cube-UV layout the shader would misread.
 */
export function mirrorSteel(materials: Iterable<Material>, light: SteelLight | null): void {
  const size = (texture: Texture): unknown => (texture.image as { height?: number } | null | undefined)?.height;
  if (light !== null && size(light.court) !== size(light.room)) throw new Error(`The steel environment is ${String(size(light.court))} texels high and the room ${String(size(light.room))}: polished steel reads the room through the court's cube-UV layout.`);
  for (const material of materials) {
    if (!isPolishedSteel(material)) continue;
    if (!(material instanceof MeshStandardMaterial)) throw new Error(`Material ${materialName(material)} is polished steel (userData.steel) but no MeshStandardMaterial, the one material that mirrors the steel environment here.`);
    if (light === null) continue;
    material.envMap = light.court;
    material.envMapIntensity = light.courtIntensity;
    const room = steelRoom(material);
    room.steelRoom.value = light.room;
    room.steelRoomIntensity.value = light.roomIntensity;
  }
}

/** What the page's polished steel mirrors and is lit by (`window.__met.steel`; src/viewer/facts.ts). */
export interface SteelFacts {
  /** Whether the page mirrors its room at all: without the RGBA16F target it has no environment, and nothing mirrors (./environment.ts). */
  readonly reflections: boolean;
  /** The polished-steel materials among those the page draws, by name. */
  readonly materials: readonly string[];
  /** How many of them mirror the court at `MIRRORED`. */
  readonly court: number;
  /**
   * How many take their diffuse light from the scene's own room at the scene's own strength, the light every other material takes
   * (src/build/steel.ts `roomIrradiance`): a room or a strength the page gave polished steel alone counts as none.
   */
  readonly room: number;
}

/** The scene's own environment and its strength, which every material but polished steel mirrors and is lit by (./environment.ts). */
export interface SceneLight {
  readonly environment: Texture | null;
  readonly environmentIntensity: number;
}

/**
 * What polished steel among `materials` mirrors and is lit by: the court `light` gives it (`mirrorSteel`), and the room as `scene` has it, read
 * from the scene itself and not from `light`, so that the page handing the steel another room or strength than the scene's own fails the reading.
 */
export function steelFacts(materials: Iterable<Material>, light: SteelLight | null, scene: SceneLight): SteelFacts {
  const steel = [...materials].filter(isPolishedSteel);
  const court = steel.filter((m) => m instanceof MeshStandardMaterial && light !== null && m.envMap === light.court && m.envMapIntensity === light.courtIntensity);
  const room = steel.filter((m) => scene.environment !== null && steelRoom(m).steelRoom.value === scene.environment && steelRoom(m).steelRoomIntensity.value === scene.environmentIntensity);
  return { reflections: scene.environment !== null, materials: steel.map((m) => m.name), court: court.length, room: room.length };
}
