/**
 * The water of the reflecting pool round the Temple of Dendur's terrace (interior-images.md #37 and #38): a hand deep over a black bed, so what is seen of it is what it
 * mirrors, the leaning glass wall with its bars most of all, drawn out of line by slow ripples. No picture of the hall is drawn a second time for it: the hall is a few
 * plain shapes here, met by the mirrored ray, and each gives back the light that the light field holds in front of it (src/viewer/light/field-shader.ts).
 * The papyrus that stands in it is mirrored stem by stem (./dendur-papyrus.ts). Limits: people and the objects beside the water are not, and the ripples stand still.
 */
import { MeshPhysicalMaterial } from 'three';

import type { Kit } from '../../build/types.js';
import { CEILING_GLOW } from './dendur-ceiling.js';
import { CEILING_BARS, CEILING_NORTH_X } from './dendur-lamps.js';
import { reedsMirrored, reedTips } from './dendur-papyrus.js';
import { WALL } from './dendur-platform.js';
import { BACK_WALL_Z, COPING_HEIGHT, DAIS, DAIS_TOP_Y, DENDUR_CEILING_Y, DENDUR_FLOOR_Y, GATE_HEIGHT, GATE_WIDTH, GATE_X, GATE_Y, GATE_Z, PLATFORM, PLATFORM_Y, POOL, POOL_FLOOR_Y, POOL_WATER_Y, SACKLER_BLOCK, TEMPLE_CORNER, TEMPLE_WIDTH, TEMPLE_Y } from './plan.js';
import { BAY, BAY_LINES, GLASS_FOOT_Y, GLASS_GAIN, GLASS_RISE, glassX } from './sackler-glass.js';
import { boxAt } from './shapes.js';

const f = (v: number): string => v.toFixed(4);
const vec = (...v: readonly number[]): string => `vec${String(v.length)}(${v.map(f).join(', ')})`;

const varyings = /* glsl */ `
  varying vec3 vBuildingPosition;
  varying vec3 vBuildingNormal;
`;
const vertex = /* glsl */ `
  vec4 poolAt = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    poolAt = instanceMatrix * poolAt;
  #endif
  vBuildingPosition = (modelMatrix * poolAt).xyz;
  vBuildingNormal = inverseTransformDirection(transformedNormal, viewMatrix);
`;

/** The slope of the ripples: slow swells a few metres long and shorter ones across them, none finer than the pixels that show it. */
const ripples = /* glsl */ `
  vec2 poolWave(vec2 p, vec2 way, float length, float steep, float phase, float pitch) {
    float t = dot(p, way) * 6.2832 / length + phase;
    return way * (steep * cos(t) * clamp(1.6 - 3.2 * pitch / length, 0., 1.));
  }
  vec2 poolSlope(vec2 p, float pitch) {
    // Each set of waves runs through the wander the longer ones make, so no crest is a ruled line.
    vec2 q = p + .22 * vec2(sin(1.3 * p.y + .7), sin(1.1 * p.x + 2.1)) + .06 * vec2(sin(4.3 * p.y + 1.9 * p.x), sin(3.7 * p.x - 2.3 * p.y));
    float calm = .55 + .45 * sin(.31 * p.x + 1.1) * sin(.53 * p.y + .4);
    vec2 s = poolWave(p, vec2(.94, .34), 2.7, .0034, .3, pitch) + poolWave(p, vec2(-.42, .91), 1.9, .0034, 2.1, pitch);
    s += calm * (poolWave(q, vec2(.77, -.64), .92, .0058, 4.2, pitch) + poolWave(q, vec2(.17, .985), .61, .0062, 1.4, pitch) + poolWave(q, vec2(-.87, .49), .43, .0058, 5.3, pitch)
      + poolWave(q, vec2(.6, .8), .27, .005, .9, pitch) + poolWave(q, vec2(-.98, -.2), .19, .004, 3.7, pitch));
    return s;
  }
`;

const [glassFoot, lean] = [glassX(GLASS_FOOT_Y), (glassX(GLASS_FOOT_Y) - glassX(GLASS_FOOT_Y + 1))];
const half = GATE_WIDTH / 2;

/** The hall as the water meets it. Reflectances are the ones the hall's own materials carry, evened over their joints and tints. */
const hall = /* glsl */ `
  void poolBox(vec3 p, vec3 d, vec3 low, vec3 high, vec3 colour, inout float far, inout vec3 side, inout vec3 stone) {
    vec3 a = (low - p) / d, b = (high - p) / d;
    vec3 lo = min(a, b), hi = max(a, b);
    float from = max(lo.x, max(lo.y, lo.z));
    if (from < .001 || from > far || from > min(hi.x, min(hi.y, hi.z))) return;
    far = from;
    side = from == lo.x ? vec3(-sign(d.x), 0., 0.) : from == lo.y ? vec3(0., -sign(d.y), 0.) : vec3(0., 0., -sign(d.z));
    stone = colour;
  }
  // How much of a line "wide" across is in a pixel "pitch" across, "at" in units of "every" metres from one line to the next.
  float poolBar(float at, float every, float wide, float pitch) {
    float p = clamp(pitch, .004, every);
    float far = abs(fract(at + .5) - .5) * every;
    return clamp((min(.5 * wide, far + .5 * p) - max(-.5 * wide, far - .5 * p)) / p, 0., 1.);
  }
  vec3 poolHall(vec3 sky, vec3 p, vec3 d) {
    float far = (${f(DENDUR_CEILING_Y)} - p.y) / d.y;
    vec3 side = vec3(0., -1., 0.);
    vec3 stone = vec3(.4, .43, .4);
    bool ceiling = true, pane = false;
    float t = d.x < 0. ? (${f(SACKLER_BLOCK.minX)} - p.x) / d.x : 1e4;
    if (t < far) { far = t; side = vec3(1., 0., 0.); stone = vec3(.55, .52, .46); ceiling = false; }
    t = ((d.z > 0. ? ${f(SACKLER_BLOCK.maxZ)} : ${f(BACK_WALL_Z)}) - p.z) / d.z;
    if (t < far) { far = t; side = vec3(0., 0., -sign(d.z)); stone = ${vec(...WALL)}; ceiling = false; }
    t = d.x + ${f(lean)} * d.y;
    t = t > 0. ? (${f(glassFoot)} - ${f(lean)} * (p.y - ${f(GLASS_FOOT_Y)}) - p.x) / t : 1e4;
    if (t < far) { far = t; side = ${vec(-Math.cos(Math.atan(lean)), -Math.sin(Math.atan(lean)), 0)}; ceiling = false; pane = true; }
    float before = far;
    // The terrace over its dark recess; the dais; the gate's two jambs and its lintel; the temple.
    poolBox(p, d, ${vec(PLATFORM.minX - 0.05, DENDUR_FLOOR_Y + 0.45, BACK_WALL_Z)}, ${vec(PLATFORM.maxX + 0.05, PLATFORM_Y + COPING_HEIGHT, PLATFORM.maxZ + 0.05)}, vec3(.2, .195, .185), far, side, stone);
    poolBox(p, d, ${vec(PLATFORM.minX + 0.35, POOL_FLOOR_Y, BACK_WALL_Z)}, ${vec(PLATFORM.maxX - 0.35, DENDUR_FLOOR_Y + 0.45, PLATFORM.maxZ - 0.35)}, vec3(.05), far, side, stone);
    poolBox(p, d, ${vec(DAIS.minX, PLATFORM_Y, DAIS.minZ)}, ${vec(DAIS.maxX, DAIS_TOP_Y, DAIS.maxZ)}, vec3(.29, .23, .19), far, side, stone);
    poolBox(p, d, ${vec(GATE_X - half, GATE_Y, GATE_Z - 1.75)}, ${vec(GATE_X - 0.83, GATE_Y + 4.4, GATE_Z + 1.55)}, vec3(.48, .345, .265), far, side, stone);
    poolBox(p, d, ${vec(GATE_X + 0.83, GATE_Y, GATE_Z - 1.75)}, ${vec(GATE_X + half, GATE_Y + 4.4, GATE_Z + 1.55)}, vec3(.48, .345, .265), far, side, stone);
    poolBox(p, d, ${vec(GATE_X - half - 0.1, GATE_Y + 4.4, GATE_Z - 1.75)}, ${vec(GATE_X + half + 0.1, GATE_Y + GATE_HEIGHT, GATE_Z + 1.6)}, vec3(.44, .315, .24), far, side, stone);
    poolBox(p, d, ${vec(TEMPLE_CORNER.x, TEMPLE_Y, TEMPLE_CORNER.z - 12.4)}, ${vec(TEMPLE_CORNER.x + TEMPLE_WIDTH, TEMPLE_Y + 4.9, TEMPLE_CORNER.z)}, vec3(.32, .215, .165), far, side, stone);
    vec3 at = p + d * far;
    vec3 pitch = fwidth(at);
    // Past the ceiling's north edge the glass goes on.
    if (ceiling && at.x > ${f(CEILING_NORTH_X)}) { pane = true; ceiling = false; }
    // What stands there gives back the light before it.
    vec3 light = getLightProbeGridIrradiance(at + .35 * side, side) * .31831;
    if (far < before || !(ceiling || pane)) return stone * light;
    if (ceiling) {
      float bars = max(poolBar((at.x - ${f(TEMPLE_CORNER.x + (CEILING_BARS[6] ?? 0))}) / 1.93, 1.93, .07, pitch.x), poolBar(at.z / .845, .845, .03, pitch.z));
      return (stone * light + ${vec(...CEILING_GLOW)}) * (1. - .45 * bars);
    }
    float up = (at.y - ${f(GLASS_FOOT_Y)}) / ${f(GLASS_RISE / 11)};
    float bars = max(poolBar((at.z - ${f(BAY_LINES[0] ?? 0)}) / ${f(BAY / 6)}, ${f(BAY / 6)}, .06, pitch.z), poolBar(up, ${f(GLASS_RISE / 11)}, .07, pitch.y));
    float fin = poolBar((at.z - ${f(BAY_LINES[0] ?? 0)} + .2 * sign(d.z)) / ${f(BAY)}, ${f(BAY)}, .5, pitch.z);
    // The park's trees stand up to a tenth of the way over the horizon, and hold the sky back.
    float trees = 1. - smoothstep(.11, .2, d.y + .03 * sin(37. * d.z / d.x) + .02 * sin(91. * d.z / d.x + 1.));
    vec3 day = sky * mix(vec3(1.), vec3(.3, .34, .24), trees) * ${f(GLASS_GAIN)};
    return mix(mix(day, vec3(.4) * light, bars), vec3(.6) * light, fin);
  }
  vec3 poolMirrored(vec3 sky, vec3 d) {
    vec3 p = vBuildingPosition;
    float eye = distance(cameraPosition, p), pitch = min(length(dFdx(p)), length(dFdy(p))) / eye;
    d = normalize(vec3(d.x, max(d.y, .012), d.z) + vec3(1e-5));
    vec3 seen = poolHall(sky, p, d);
    float reeds = reedsBefore(p, d, pitch, eye);
    // The undersides of the rays, in the light from this side.
    return reeds > 0. ? mix(seen, vec3(.05, .1, .03) * getLightProbeGridIrradiance(REED_FOOT + vec3(0., 1., 0.), -d) * .31831, reeds) : seen;
  }
`;

/** Nearly black, as over a black bed; it is no more than what it mirrors. */
const water = new MeshPhysicalMaterial({ name: 'rn-dendurWater', color: '#0a0f0f', roughness: 0.035, metalness: 0, ior: 1.333 });
water.userData['castShadow'] = false;
water.userData['solid'] = false;
water.customProgramCacheKey = () => 'met-dendur-water';
water.onBeforeCompile = (shader) => {
  const tips = reedTips();
  shader.uniforms['reedTips'] = { value: tips };
  shader.uniforms['reedCount'] = { value: tips.length };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`);
  shader.fragmentShader = varyings + shader.fragmentShader
    .replace('void main() {', `${ripples}\n${reedsMirrored}\n${hall}\nvoid main() {`)
    .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
  if (vBuildingNormal.y > .9) {
    vec2 poolTurn = poolSlope(vBuildingPosition.xz, length(fwidth(vBuildingPosition.xz)));
    normal = normalize((viewMatrix * vec4(-poolTurn.x, 1., -poolTurn.y, 0.)).xyz);
  }`)
    // three turns the reflection map's picture into this place's light with this call; the water asks the hall instead.
    .replace('#include <lights_fragment_maps>', /* glsl */ `
  #define fieldMirrored( picture, intensity, way, metal ) poolMirrored( picture * intensity, way )
  #include <lights_fragment_maps>
  #undef fieldMirrored`);
};

/** The water's sheets: the south arm, the north arm and the main basin, up to the granite round them and to the recess under the terrace's face. */
export function addWater(kit: Kit): void {
  const [x0, x1, z1] = [SACKLER_BLOCK.minX + 0.3, POOL.maxX - 0.3, SACKLER_BLOCK.maxZ - 0.3];
  const under = 0.35;
  const rects = [
    [x0, PLATFORM.minX + under, POOL.armMinZ + 0.3, PLATFORM.maxZ - under],
    [PLATFORM.maxX - under, x1, POOL.armMinZ + 0.3, PLATFORM.maxZ - under],
    [x0, x1, PLATFORM.maxZ - under, z1],
  ] as const;
  for (const [a, b, c, d] of rects) boxAt(kit, water, [a, POOL_FLOOR_Y, c], [b, POOL_WATER_Y, d]);
}
