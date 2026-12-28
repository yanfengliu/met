/**
 * The sky the page draws, in the same units as every other light (./daylight.ts): the clear sky from a small table of its radiance, fair-weather clouds painted once at
 * the start (./clouds.ts), and the sun's disc with the glow round it. Nothing in it moves. The reflection map is made from the same dome over the ground's colour.
 */
import { BackSide, ClampToEdgeWrapping, Color, DataTexture, DataUtils, HalfFloatType, LinearFilter, Mesh, RGBAFormat, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { Texture } from 'three';

import { GROUND_ALBEDO, SUN_LIGHT } from './daylight.js';
import type { ClearSky } from './daylight.js';

const TURNS = 128;
const ROWS = 48;

/** The clear sky's radiance by bearing (across) and height (up; the square root of its sine, for finer steps at the horizon), the first row level and the last overhead. */
export function clearSkyTable(sky: ClearSky): DataTexture {
  const data = new Uint16Array(TURNS * ROWS * 4);
  for (let j = 0; j < ROWS; j += 1) {
    const up = (j / (ROWS - 1)) ** 2;
    const side = Math.sqrt(1 - up * up);
    for (let i = 0; i < TURNS; i += 1) {
      const a = (2 * Math.PI * (i + 0.5)) / TURNS;
      const c = sky.blue(side * Math.cos(a), up, side * Math.sin(a));
      const at = 4 * (i + TURNS * j);
      data[at] = DataUtils.toHalfFloat(c[0]);
      data[at + 1] = DataUtils.toHalfFloat(c[1]);
      data[at + 2] = DataUtils.toHalfFloat(c[2]);
      data[at + 3] = DataUtils.toHalfFloat(1);
    }
  }
  const map = new DataTexture(data, TURNS, ROWS, RGBAFormat, HalfFloatType);
  map.name = 'clear-sky';
  map.wrapS = RepeatWrapping;
  map.wrapT = ClampToEdgeWrapping;
  map.minFilter = LinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** GLSL: where a direction falls in the clouds' picture, and in the clear sky's table, whose outer rows' middles are its ends. */
export const skyPlace = /* glsl */ `
  vec2 skyPlace(vec3 d) {
    return vec2(atan(d.z, d.x) * .15915494, sqrt(clamp(d.y, 0., 1.)));
  }
  vec2 clearSkyPlace(vec3 d) {
    vec2 at = skyPlace(d);
    return vec2(at.x, (at.y * ${(ROWS - 1).toFixed(1)} + .5) / ${ROWS.toFixed(1)});
  }
`;

/** The sun's disc, a half degree wide, is some 45,000 times the zenith; this much of it is kept, enough to be white and to glint in water and glass. */
const DISC = 60;

export function skyDome(clear: Texture | null, clouds: Texture | null, toSun: Vector3, onGround: readonly number[]): Mesh {
  const ground = new Vector3(...GROUND_ALBEDO.map((v, i) => (v * (onGround[i] ?? 0)) / Math.PI));
  const material = new ShaderMaterial({
    name: 'sky',
    side: BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: true,
    uniforms: {
      clear: { value: clear },
      cloudPreview: { value: clouds },
      clouds: { value: null },
      cloudShare: { value: 0 },
      covered: { value: clouds === null ? 0 : 1 },
      sunColour: { value: new Color(...SUN_LIGHT) },
      toSun: { value: toSun.clone().normalize() },
      ground: { value: ground },
      withGround: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position.z = gl_Position.w; // on the far plane, behind everything
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D clear;
      uniform sampler2D cloudPreview;
      uniform sampler2D clouds;
      uniform float cloudShare;
      uniform float covered;
      uniform vec3 sunColour;
      uniform vec3 toSun;
      uniform vec3 ground;
      uniform float withGround;
      varying vec3 vDirection;
      #include <fog_pars_fragment>
      ${skyPlace}
      vec4 previewAt(vec2 at) {
        // The reflection maps and mirrors keep the original small picture (./frame-shader.ts).
        if (toneMappingExposure == 0.) return textureLod(cloudPreview, at, 0.);
        vec2 a = .3 / vec2(textureSize(cloudPreview, 0));
        vec2 b = vec2(a.x, -a.y);
        return .25 * (textureLod(cloudPreview, at + a, 0.) + textureLod(cloudPreview, at - a, 0.)
                    + textureLod(cloudPreview, at + b, 0.) + textureLod(cloudPreview, at - b, 0.));
      }
      vec4 cloudAt(vec2 at) {
        if (cloudShare >= 1.) return textureLod(clouds, at, 0.);
        vec4 small = previewAt(at);
        if (cloudShare <= 0.) return small;
        // Both pictures carry premultiplied light and opacity along the same ray.
        return mix(small, textureLod(clouds, at, 0.), cloudShare);
      }
      void main() {
        vec3 d = normalize(vDirection);
        vec2 at = skyPlace(d);
        // The table's two ends meet behind the viewer; reading it without a level of detail leaves no seam there.
        vec3 light = textureLod(clear, clearSkyPlace(d), 0.).rgb;
        float toward = max(dot(d, toSun), 0.);
        vec3 disc = sunColour * (${DISC.toFixed(1)} * smoothstep(.99996, .99999, toward) + .35 * pow(toward, 1800.) + .05 * pow(toward, 90.));
        if (covered > .5) {
          vec4 cloud = cloudAt(at);
          light = light * (1. - cloud.a) + cloud.rgb;
          disc *= 1. - cloud.a;
        }
        light += disc;
        light = mix(light, mix(light, ground, smoothstep(.0, -.05, d.y)), withGround);
        gl_FragColor = vec4(light, 0.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifdef TONE_MAPPING
          gl_FragColor.a = 1.;
        #endif
      }`,
  });
  const dome = new Mesh(new SphereGeometry(1, 48, 24), material);
  dome.name = 'sky';
  dome.frustumCulled = false;
  dome.renderOrder = -1000;
  dome.scale.setScalar(1000);
  dome.onBeforeRender = (_renderer, _scene, camera) => {
    dome.position.setFromMatrixPosition(camera.matrixWorld);
    dome.updateMatrixWorld();
  };
  return dome;
}

/** Gives the dome the completed picture and its share of the sky. Release the preview with its target. */
export function showClouds(dome: Mesh, clouds: Texture, share: number): void {
  const { uniforms } = dome.material as ShaderMaterial;
  if (uniforms['clouds']) uniforms['clouds'].value = clouds;
  if (uniforms['cloudShare']) uniforms['cloudShare'].value = share;
  if (share === 1 && uniforms['cloudPreview']) uniforms['cloudPreview'].value = null;
}

/** A scene of the sky over the plain ground, for the reflection map: `dome`'s own material, asked for its ground while `draw` runs. */
export function withReflectedGround<T>(dome: Mesh, draw: (scene: Scene) => T): T {
  const uniforms = (dome.material as ShaderMaterial).uniforms;
  const scene = new Scene();
  const parent = dome.parent;
  if (uniforms['withGround']) uniforms['withGround'].value = 1;
  scene.add(dome);
  try {
    return draw(scene);
  } finally {
    if (uniforms['withGround']) uniforms['withGround'].value = 0;
    if (parent) parent.add(dome);
    else scene.remove(dome);
  }
}
