import { Box3, DirectionalLight, DoubleSide, Layers, Mesh, MeshStandardMaterial, PlaneGeometry, Scene, ShaderLib, UniformsUtils, Vector3 } from 'three';
import type { Camera, Light, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { WAITING_LAYER } from '../arrivals.js';
import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, sunDirection } from '../sun.js';
import { castShadows } from './glazing.js';
import { SunShadows, installSunShadows } from './sun-shadows.js';

const toSun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
const museum = new Box3(new Vector3(-160, 0, -190), new Vector3(160, 33, 10));

/** The maps on a renderer that only writes down which lights' maps were drawn, frame by frame. */
function maps() {
  const drawn: string[] = [];
  const seen: Layers[] = [];
  const shadowMap = { needsUpdate: false, render: (lights: Light[], _scene?: Scene, camera?: Camera): void => { drawn.push(...lights.map((l) => l.name)); if (camera !== undefined) seen.push(camera.layers); } };
  const renderer = { capabilities: { maxTextureSize: 16384 }, shadowMap } as unknown as WebGLRenderer;
  const scene = new Scene();
  const sun = new DirectionalLight();
  sun.name = 'sun';
  scene.add(sun);
  const shadows = new SunShadows(renderer, scene, sun, toSun, museum);
  const visitor = scene.getObjectByName('sun-visitor');
  if (!(visitor instanceof DirectionalLight)) throw new Error('No map follows the visitor.');
  const frame = (): string[] => {
    drawn.length = 0;
    shadowMap.render([sun]);
    return [...drawn].sort();
  };
  return { shadows, visitor, frame, seen };
}

describe('which shadow maps a frame draws', () => {
  it('shares all six matrices in draw order, including changes made while redrawing a subset', () => {
    installSunShadows();
    installSunShadows();
    const packed: unknown = UniformsUtils.clone(ShaderLib.physical.uniforms)['metSunMatrices']?.value;
    if (!(packed instanceof Float32Array)) throw new Error('Missing packed sun matrices.');
    for (const shader of [ShaderLib.standard, ShaderLib.physical]) {
      expect(UniformsUtils.clone(shader.uniforms)['metSunMatrices']?.value).toBe(packed);
      expect(shader.vertexShader.match(/#define directionalShadowMatrix metSunMatrices/g)).toHaveLength(1);
      expect(shader.vertexShader).toContain('#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS == 6\n  #define directionalShadowMatrix metSunMatrices\n#endif');
    }
    let serial = 0;
    const shadowMap = { needsUpdate: false, render: (drawn: DirectionalLight[]): void => {
      for (const light of drawn) light.shadow.matrix.fromArray(Array.from({ length: 16 }, () => ++serial / 7));
    } };
    const scene = new Scene(), sun = new DirectionalLight();
    sun.castShadow = true;
    scene.add(sun);
    const renderer = { capabilities: { maxTextureSize: 16384 }, shadowMap } as unknown as WebGLRenderer;
    const shadows = new SunShadows(renderer, scene, sun, toSun, museum);
    const lights = scene.children.filter((child) => child instanceof DirectionalLight);
    expect(lights).toHaveLength(6);
    const check = (): void => {
      renderer.shadowMap.render(lights, scene, sun.shadow.camera);
      expect(packed).toEqual(new Float32Array(lights.flatMap((light) => light.shadow.matrix.elements)));
    };
    check();
    shadows.moved();
    check();
    lights.reverse();
    check();
  });

  it('draws all at first, then only what changed: nothing at rest, two maps for what moves, and for a visitor who has walked on the one round them, or the two', () => {
    const { shadows, frame } = maps();
    shadows.follow(new Vector3(0, 5.7, 8));
    expect(shadows.needsBuilding).toBe(true);
    expect(frame()).toEqual(['sun', 'sun-entrance', 'sun-front', 'sun-moving', 'sun-moving-near', 'sun-visitor']);
    expect(frame()).toEqual([]);
    shadows.moved();
    expect(shadows.needsBuilding).toBe(false);
    expect(frame()).toEqual(['sun-moving', 'sun-moving-near']);
    shadows.follow(new Vector3(0, 5.7, 6));
    expect(shadows.needsBuilding).toBe(false);
    expect(frame()).toEqual([]);
    shadows.follow(new Vector3(0, 5.7, -4));
    expect(shadows.needsBuilding).toBe(true);
    expect(frame()).toEqual(['sun-moving-near', 'sun-visitor']);
    shadows.changed();
    expect(shadows.needsBuilding).toBe(true);
    expect(frame()).toHaveLength(6);
  });

  it('draws the shadow of what waits for its own program too', () => {
    const { frame, seen } = maps();
    frame();
    expect(seen.length).toBeGreaterThan(0);
    const [drawn, waiting, hidden] = [new Layers(), new Layers(), new Layers()];
    waiting.set(WAITING_LAYER);
    hidden.disableAll();
    for (const layers of seen) expect([drawn, waiting, hidden].map((of) => of.test(layers))).toEqual([true, true, false]);
  });

  it('moves the visitor\'s map by whole pairs of texels, so that still shadows stay where they are', () => {
    const { shadows, visitor } = maps();
    const { camera, mapSize } = visitor.shadow;
    const right = new Vector3().crossVectors(camera.up, toSun);
    const pair = (2 * (camera.right - camera.left)) / mapSize.x;
    shadows.follow(new Vector3(3.3, 5.71, -17.2));
    const first = visitor.position.clone();
    shadows.follow(new Vector3(-9.1, 5.71, -30.4));
    const steps = visitor.position.clone().sub(first).dot(right) / pair;
    expect(Math.abs(steps)).toBeGreaterThan(100);
    expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-3);
    expect(visitor.position.clone().sub(visitor.target.position).normalize().dot(toSun)).toBeCloseTo(1, 6);
  });

  it('leaves the visitor\'s map where it was for a camera high over the city', () => {
    const { shadows, visitor, frame } = maps();
    shadows.follow(new Vector3(0, 5.7, 8));
    frame();
    const at = visitor.position.clone();
    shadows.follow(new Vector3(150, 180, 260));
    // The one for what moves stays with the people, at the edge of where they go.
    expect(frame()).toEqual(['sun-moving-near']);
    expect(visitor.position).toEqual(at);
  });
});

describe('what throws a shadow', () => {
  it('is the face the sun meets first; glazing throws half of one and a laylight a whole one', () => {
    const make = (data: Record<string, unknown>): Mesh => {
      const mesh = new Mesh(new PlaneGeometry(), Object.assign(new MeshStandardMaterial(), { userData: data }));
      return mesh;
    };
    const [wall, pane, clear, laylight] = [make({}), make({ sunThrough: 0.5 }), make({ sunThrough: 0.75 }), make({ diffuses: true })] as const;
    castShadows([wall, pane, clear, laylight]);
    for (const mesh of [wall, pane, clear, laylight]) expect((mesh.material as MeshStandardMaterial).shadowSide).toBe(DoubleSide);
    expect([wall.castShadow, pane.castShadow, clear.castShadow, laylight.castShadow]).toEqual([false, true, true, true]);
    expect(wall.customDepthMaterial).toBeUndefined();
    expect(laylight.customDepthMaterial).toBeUndefined();
    expect(pane.customDepthMaterial?.name).toBe('glazing-half');
    expect(clear.customDepthMaterial?.name).toBe('glazing-quarter');
  });
});
