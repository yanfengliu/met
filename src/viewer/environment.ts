/**
 * The world around the model: the sun with its shadows (./light/sun-shadows.ts), the sky, haze, the traced light that fills the shade (./light/light-field.ts), the reflection map made
 * from that sky, and a neutral workspace ground; and what the armours' polished steel mirrors (./steel-environment.ts).
 * All of it reads one day (./light/daylight.ts), so sun, sky, shade and reflections keep their true proportions.
 * None of this is part of the model: the timeline never touches it, and the model's site chapter lays its own terrain on top of the workspace ground.
 */
import { Color, DirectionalLight, FogExp2, Mesh, MeshStandardMaterial, PlaneGeometry, PMREMGenerator } from 'three';
import type { Box3, DataTexture, Scene, WebGLRenderer } from 'three';

import { Clouds } from './light/clouds.js';
import { ClearSky, SUN_LIGHT } from './light/daylight.js';
import { OPEN_LIGHT } from './light/light-field.js';
import type { LightField } from './light/light-field.js';
import { clearSkyTable, showClouds, skyDome, withReflectedGround } from './light/sky-dome.js';
import { SunShadows } from './light/sun-shadows.js';
import { MIRRORED, STEEL_ENVIRONMENT, steelEnvironment } from './steel-environment.js';
import type { SteelLight } from './steel-environment.js';
import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, fitShadow, sunDirection } from './sun.js';

/**
 * Haze (exponential squared): under 1% at 300 m, 2% at 1 km, a quarter at 4 km and nine tenths by 12 km, so the ground fades into the sky. Blue light; less
 * of the green and of the red (./contact-shading.ts). Set against the city's far side in the architects' aerial photograph (exterior-images.md #74).
 */
export const FOG_DENSITY = 0.00013;
const GROUND_SIZE = 30_000;
/** One grid cell of the workspace ground, in metres. */
const GRID_CELL = 10;
/** The workspace ground lies this far below the lowest point of the model or of grade (y = 0), whichever is lower. */
export const GROUND_GAP = 0.5;
const SHADOW_MAP = 4096;

/** The workspace ground's height for a model with `bounds`: below everything, so model terrain always lies on top of it. */
export function workspaceGroundY(bounds: Box3): number {
  const lowest = bounds.isEmpty() ? 0 : Math.min(0, bounds.min.y);
  return lowest - GROUND_GAP;
}

/**
 * The workspace ground material: a neutral matte colour with a 10 m grid drawn in the shader from world position, anti-aliased with screen-space
 * derivatives and faded out where cells shrink below a few pixels, so it never shimmers or forms moire at a distance (a repeated texture did).
 */
export function groundMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'workspace', color: new Color('#a19e95'), roughness: 1, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGrid;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGrid = (modelMatrix * vec4(transformed, 1.0)).xz / ${GRID_CELL.toFixed(1)};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGrid;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 gridWidth = fwidth(vGrid);
        vec2 gridDistance = abs(fract(vGrid - 0.5) - 0.5) / max(gridWidth, vec2(1e-6));
        float gridLine = 1.0 - min(min(gridDistance.x, gridDistance.y), 1.0);
        float gridFade = 1.0 - smoothstep(0.06, 0.2, max(gridWidth.x, gridWidth.y));
        diffuseColor.rgb *= 1.0 - 0.1 * gridLine * gridFade;`,
      );
  };
  material.customProgramCacheKey = () => 'met-workspace-grid';
  return material;
}

export interface Environment {
  readonly sky: Mesh;
  /** The clear sky's radiance by direction, for the haze (./contact-shading.ts). */
  readonly clearSky: DataTexture;
  readonly ground: Mesh;
  readonly sun: DirectionalLight;
  readonly shadows: SunShadows;
  readonly field: LightField;
  /** Paints more of the clouds, or all the rest of them; says whether the sky now looks different. */
  readonly paintClouds: (all: boolean) => boolean;
  /** Whether the large picture has fully replaced the small one, ready for the avenue mirror. */
  readonly skyWhole: () => boolean;
  readonly groundY: number;
  /**
   * What polished steel mirrors (./steel-environment.ts) and the room it takes its diffuse light from, given to its materials as the viewer attaches
   * them (./viewer.ts); null where the room's reflections are not drawn either.
   */
  readonly steel: SteelLight | null;
}

/** PMREM only needs a single-sample RGBA16F colour attachment. Both extensions provide it. */
export function supportsRoomReflections(extensions: Pick<WebGLRenderer['extensions'], 'has'>): boolean {
  return extensions.has('EXT_color_buffer_float') || extensions.has('EXT_color_buffer_half_float');
}

/** Adds sky, haze, sun, traced light, reflections and the workspace ground to `scene`, with the sun's shadow camera fitted to `casters`. */
export function createEnvironment(renderer: WebGLRenderer, scene: Scene, bounds: Box3, casters: Box3, field: LightField): Environment {
  const toSun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
  const groundY = workspaceGroundY(bounds);
  const day = new ClearSky([toSun.x, toSun.y, toSun.z]);
  // The horizon to the north, across the sun: what the haze takes on where one colour must do for every direction.
  const horizon = new Color(...day.drawn(1, 0.03, 0));
  scene.background = horizon.clone();
  scene.fog = new FogExp2(0, FOG_DENSITY);
  scene.fog.color.copy(horizon);

  const clearSky = clearSkyTable(day);
  const clouds = supportsRoomReflections(renderer.extensions) ? new Clouds(toSun) : null;
  const sky = skyDome(clearSky, clouds?.first(renderer) ?? null, toSun, day.onGround());
  scene.add(sky);

  // PMREM itself renders to RGBA16F. WebGL 2 alone only guarantees sampling it. Without that target nothing mirrors; the field still lights every surface.
  let steel: SteelLight | null = null;
  if (supportsRoomReflections(renderer.extensions)) {
    const pmrem = new PMREMGenerator(renderer);
    const open = withReflectedGround(sky, (dome) => pmrem.fromScene(dome, 0, 0.1, 5000).texture);
    scene.environment = open;
    // The steel's own, by the same generator at the same size, so it links no PMREM filter program of its own (./steel-environment.ts `STEEL_SIZE`). The field
    // scales every reflection by the light here over the sky's; the court's picture is brought to the sky's mean first.
    const mean = 0.2126 * OPEN_LIGHT.mean[0] + 0.7152 * OPEN_LIGHT.mean[1] + 0.0722 * OPEN_LIGHT.mean[2];
    steel = { court: steelEnvironment(pmrem), courtIntensity: (MIRRORED * mean) / STEEL_ENVIRONMENT.opening, room: open, roomIntensity: scene.environmentIntensity };
    pmrem.dispose();
  }

  const brightest = Math.max(...SUN_LIGHT);
  const sun = new DirectionalLight(new Color(...SUN_LIGHT).multiplyScalar(1 / brightest), brightest);
  sun.name = 'sun';
  sun.castShadow = true;
  const fit = fitShadow(casters.isEmpty() ? bounds : casters, toSun, groundY);
  sun.position.copy(fit.position);
  sun.target.position.copy(fit.target);
  const camera = sun.shadow.camera;
  camera.left = fit.left;
  camera.right = fit.right;
  camera.bottom = fit.bottom;
  camera.top = fit.top;
  camera.near = fit.near;
  camera.far = fit.far;
  camera.updateProjectionMatrix();
  const mapSize = Math.min(SHADOW_MAP, renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.bias = -0.02 / (fit.far - fit.near);
  scene.add(sun, sun.target);
  const shadows = new SunShadows(renderer, scene, sun, toSun, casters.isEmpty() ? bounds : casters);

  const ground = new Mesh(new PlaneGeometry(GROUND_SIZE, GROUND_SIZE), groundMaterial());
  ground.name = 'workspace-ground';
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = groundY;
  ground.receiveShadow = true;
  scene.add(ground);
  const paintClouds = (all: boolean): boolean => {
    if (!clouds) return false;
    const whole = clouds.next(renderer, all);
    if (whole !== null) showClouds(sky, whole, clouds.share);
    return whole !== null;
  };
  return { sky, clearSky, ground, sun, shadows, field, paintClouds, skyWhole: () => clouds?.done ?? true, groundY, steel };
}
