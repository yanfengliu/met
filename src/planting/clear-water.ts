/**
 * How water in the air takes the light, for the streams and the drops alike (./stream-shader.ts, ./drop-shader.ts). A rope or a bead of water is a strong lens: the farther
 * from its middle a ray enters, the more it is turned to the other side, by up to 82 degrees at the rim, so all the plaza stands in it left for right and upside
 * down, the sky at its foot and the dark pool at its top. Its skin sends back little straight on and nearly all at the rim, and the sun as a spark.
 */
import type { WebGLProgramParametersWithUniforms } from 'three';

import { jetTime } from '../model/site/jets.js';
import { chanceTile } from '../model/site/wave-tiles.js';
import { BEHIND } from './behind.js';
import { FOUNTAINS_AT, FOUNTAINS_BEAT } from './presence.js';

/** How long the picture is exposed, seconds: whatever flies is drawn out along its way by as much as it goes in this time. */
export const SHUTTER = 1 / 125;

/** Smooth lines of numbers without order, which the water's shapes and the drops' fates are read from. */
export const CHANCES_GLSL = /* glsl */ `
uniform float fountainTime;
/** The same clock, come round every BEAT seconds (./presence.ts): what moves with a frequency of a whole four in a second does not notice. */
uniform float fountainBeat;
uniform sampler2D chances;
/** Four numbers from -1 to 1 at place x of a line, and how fast they change there. */
vec4 chanceAt(float x, int row, out vec4 slope) {
  float cell = floor(x);
  float f = x - cell;
  int i = int(cell);
  vec4 a = 2. * texelFetch(chances, ivec2(i & 255, row & 63), 0) - 1.;
  vec4 b = 2. * texelFetch(chances, ivec2((i + 1) & 255, row & 63), 0) - 1.;
  slope = (b - a) * 6. * f * (1. - f);
  return mix(a, b, f * f * (3. - 2. * f));
}
/** Neighbouring strands travel together in clumps. Read the same packet at launch, in flight and at impact. */
vec4 jetPacket(float left, float jet, out vec4 slope) {
  return chanceAt(left * 12. + 17. * jet, int(jet) + 5, slope);
}
`;

export const CLEAR_WATER_GLSL = /* glsl */ `
uniform mat4 projectionMatrix;
uniform sampler2D roomBehind;
uniform float behindShown;

/** A moving facet catches the sun briefly. Ease into and out of the flash without a jump as it turns. */
float waterFlash(float phase) {
  float catch_ = .5 - .5 * cos(6.2831853 * fract(phase + 4. * fountainBeat));
  catch_ *= catch_ * catch_;
  return .22 + 2.84 * catch_ * catch_;
}

/** The light along a way out into the plaza, in its broad things: the dark pool below, the museum's sunlit front, the houses and trees over the avenue, the sky. */
vec3 plazaRound(vec3 way, vec3 sky, vec3 sun) {
  float rise = way.y / max(.05, length(way.xz));
  vec3 far = mix(vec3(.12, .12, .09) * (.2 * sun + sky), vec3(.46, .435, .39) * (.6 * sun + .5 * sky), smoothstep(.15, -.15, way.z));
  far = mix(far, 1.4 * sky, smoothstep(.5, .75, rise));
  return mix(vec3(.05, .056, .051) * (.75 * sun + sky) + .15 * sky, far, smoothstep(-.1, .04, way.y));
}

/** What the eye sees along "way", in the eye's own axes, from the point p there, taken together over "spread" radians: the frame's own picture where that holds it. */
vec3 seenAlong(vec3 way, float spread, vec3 p, vec3 sky, vec3 sun) {
  vec3 seen = plazaRound(inverseTransformDirection(way, viewMatrix), sky, sun);
  #ifdef SQUEEZED
    if (behindShown > 0.) {
      vec4 q = projectionMatrix * vec4(p + 9. * way, 1.);
      vec2 uv = .5 + .5 * q.xy / max(q.w, 1e-3);
      vec2 edge = min(uv, 1. - uv);
      float inside = smoothstep(0., .04, min(edge.x, edge.y)) * step(.2, q.w);
      float level = log2(max(1., spread * .5 * projectionMatrix[1][1] * float(textureSize(roomBehind, 0).y)));
      if (inside > 0.) seen = mix(seen, releaseLight(textureLod(roomBehind, uv, level).rgb, toneMappingExposure), inside);
    }
  #endif
  return seen;
}

/**
 * The light from a point of a rounded face of water. x, y: the face's axes across the sight, z: to the eye; tilt: how far the skin leans from the eye there, -1 to 1
 * along x and y; wide: how much of a turn of the skin one pixel holds, which spreads the sun's spark over it; glint: how much of that spark there is.
 */
vec3 waterLight(vec3 x, vec3 y, vec3 z, vec2 tilt, float wide, float glint, vec3 p, vec3 sky, vec3 sun, vec3 toSun) {
  float lean = length(tilt);
  float off = clamp(lean, .001, .985);
  vec3 side = (x * tilt.x + y * tilt.y) / max(lean, .001);
  float faces = sqrt(1. - off * off);
  vec3 skin = side * off + z * faces;
  float rim = .02 + .98 * pow(1. - faces, 5.);
  // A pixel holds as much of the plaza as the skin turns within it: three looks across that, each at a third of it.
  float spread = wide / faces;
  vec3 light = vec3(0.);
  vec3 through;
  for (int i = -1; i <= 1; i++) {
    float at = clamp(off + .33 * wide * float(i), -.985, .985);
    float turn = 2. * (asin(at) - asin(at / 1.33));
    vec3 out_ = -cos(turn) * z - sin(turn) * side;
    light += seenAlong(out_, .16 * spread + .004, p, sky, sun);
    if (i == 0) through = out_;
  }
  light *= .3333 * (1. - rim);
  light += rim * seenAlong(reflect(-z, skin), spread, p, sky, sun);
  // The sun off the skin, and off the back of it once more, and through it.
  float grain = max(1.5e-4, .12 * wide * wide);
  float c = dot(skin, normalize(toSun + z));
  float d = c * c * (grain - 1.) + 1.;
  light += sun * (.04 + rim) * step(0., c) * grain / (d * d) / (4. * max(.25, faces));
  // Through it as a spark where the skin turns the look to the sun; and where a pixel holds all of a drop, as much as a ball of water sends that far aside.
  float sharp = min(900., 2. / (wide * wide + 1e-4));
  float spark = min(20., .5 * sharp * pow(max(0., dot(through, toSun)), sharp));
  float aside = acos(clamp(-dot(z, toSun), -1., 1.));
  light += sun * glint * mix(spark, exp(1.36 - 2.5 * pow(aside, 1.4)), smoothstep(.25, .8, wide));
  return light;
}
`;

const sprayTime = {
  get value(): number {
    return jetTime(FOUNTAINS_AT.value);
  },
};

// Texture speeds on the pool are whole thousandths of a tile per second. Ring packs travel
// .22 m/s through the 256 cells of chanceAt, each .17 m wide. Wrap both before conversion to float.
const poolTime = {
  get value(): number {
    return FOUNTAINS_AT.value % 1000;
  },
};
const packPhase = {
  get value(): number {
    return (FOUNTAINS_AT.value * (0.22 / 0.17)) % 256;
  },
};

/** The jets repeat with the pumps. The pool's travelling waves keep their own time. */
export function giveWater(shader: WebGLProgramParametersWithUniforms, water: 'pool' | 'spray'): void {
  shader.uniforms['fountainTime'] = water === 'spray' ? sprayTime : poolTime;
  if (water === 'pool') shader.uniforms['packPhase'] = packPhase;
  shader.uniforms['fountainBeat'] = FOUNTAINS_BEAT;
  shader.uniforms['chances'] = { value: chanceTile() };
  shader.uniforms['roomBehind'] = BEHIND.picture;
  shader.uniforms['behindShown'] = BEHIND.shown;
}

/** In place of three's normal: the face's own, from its axes and its tilt. */
export const WATER_NORMAL = /* glsl */ `
vec3 waterX = normalize(vWaterX);
vec3 waterY = normalize(vWaterY);
vec3 waterZ = normalize(vViewPosition);
vec3 normal = normalize(waterX * waterTilt.x + waterY * waterTilt.y + waterZ * sqrt(max(.03, 1. - dot(waterTilt, waterTilt))));
vec3 nonPerturbedNormal = normal;
`;

/** After three's lights: clear water in place of a solid's skin, whitened by the air it holds ("waterAir", 0 to 1). */
export const WATER_LIGHT = /* glsl */ `
#include <lights_fragment_end>
{
  vec3 sky = reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
  vec3 sun = vec3(0.);
  vec3 toSun = vec3(0., 1., 0.);
  #if NUM_DIR_LIGHTS > 0
    sun = directionalLights[0].color * RECIPROCAL_PI;
    toSun = directionalLights[0].direction;
  #endif
  vec3 clear = waterLight(waterX, waterY, waterZ, waterTilt, waterWide, waterGlint, -vViewPosition, sky, sun, toSun);
  vec3 white = vec3(.78, .8, .81) * (sun * (.35 + .4 * max(0., dot(normal, toSun))) + sky);
  reflectedLight.directDiffuse = reflectedLight.directSpecular = reflectedLight.indirectDiffuse = vec3(0.);
  reflectedLight.indirectSpecular = mix(clear, white, waterAir);
}
`;
