/**
 * The plaza fountains' water (Hałun 2023, docs/research/exterior-images.md #5): a film that wrinkles as it runs over dark wet slabs, a green-grey pool inside the
 * ring of troughs, white water where each jet of the moment lands (./jets.ts), and in all of it the plaza upside down, broken by the ripples. What it mirrors
 * is worked out and not drawn: the museum's lit front with the bed at its foot, a magnolia, the steps, a grove, the houses across the avenue, and the sky.
 */
import { MeshStandardMaterial } from 'three';

import { FOUNTAINS_AT, givesWay } from '../../planting/presence.js';
import { grainTile } from '../finish-grain.js';
import { STEPS_BOTTOM_Z, STEPS_HALF_WIDTH } from '../frame.js';
import { JET_LIP, POOL_Y } from './fountain.js';
import { JETS_GLSL } from './jets.js';

/** The slabs' size, metres: nine to the fountain's side (E). */
const SLAB = 13.8 / 9;

const PARS = /* glsl */ `
varying vec3 vFountain;
varying vec3 vFountainAt;
uniform sampler2D waterGrain;
uniform float fountainTime;
float waterWhite;
/** How far the water leans, and how rough it is: 1 in the pool. */
vec2 waterSlope;
float waterStir;
/** How far the mirrored picture spreads: a film over rough stone blurs it more than the pool does. */
float waterSpread;
${JETS_GLSL}
/**
 * The light that comes from the plaza's far things along the way of a mirrored ray, given the sky's mean light and the sun's beam. The picture blurs by the spread
 * for each metre the ray goes: ripples too small to see break every edge in it up.
 */
vec3 plazaSeen(vec3 at, vec3 way, vec3 sky, vec3 sun, float spread) {
  vec3 seen = sky * mix(1.4, .85, clamp(1.7 * way.y, 0., 1.));
  float run = max(length(way.xz), 1e-4);
  float side = sign(at.x);
  if (way.z < 0.) {
    float away = (1.4 - at.z) / min(way.z, -1e-3);
    vec3 q = at + way * away;
    float soft = .3 + spread * away;
    // Limestone in the sun, broken by its tall windows and cornices; the wings beside the pavilion are lower.
    float wing = smoothstep(31. - soft, 31. + soft, abs(q.x));
    float roof = mix(22.6, 17.7, wing);
    float window = smoothstep(.7, 1.7, abs(mod(q.x + 2.6, 5.2) - 2.6)) * smoothstep(5., 8., q.y) * smoothstep(15., 12.5, q.y) * (1. - smoothstep(.6, 2.4, soft));
    vec3 front = vec3(.46, .435, .39) * (sun * .6 + sky * .5) * (1. - .3 * window) * (.92 + .08 * sin(1.9 * q.y) * (1. - smoothstep(.4, 1.2, soft)));
    vec3 leaves = vec3(.05, .07, .03) * (sun * .45 + sky);
    front = mix(front, leaves, wing * smoothstep(1. + soft, 1. - soft, q.y + .9 * (texture2D(waterGrain, q.xy * .13).r - .5)));
    seen = mix(front, seen, max(smoothstep(roof - soft, roof + soft, q.y), smoothstep(151. - soft, 151. + soft, abs(q.x))));
    vec2 stem = vec2(side * 34., 1.2) - at.xz;
    float along = max(0., dot(stem, way.xz) / run);
    float high = at.y + along * way.y / run;
    float off = length(stem - way.xz * (along / run)) - 2.3 * (1. - (high - .8) / 8.4);
    float edge = .7 + spread * along;
    seen = mix(seen, leaves * .6, .88 * smoothstep(edge, -edge, off) * smoothstep(-.4, .8, high));
  } else {
    // The houses across the avenue turn their shaded side here; their street trees stand before them.
    float away = (55. - at.z) / max(way.z, 1e-3);
    vec3 q = at + way * away;
    float soft = 1. + spread * away;
    float roof = mix(24. + 26. * fract(sin(floor(q.x / 15.) * 78.23) * 437.5), 37., min(1., 3.5 * spread));
    seen = mix(vec3(.26, .22, .18) * sky, seen, smoothstep(roof - soft, roof + soft, q.y));
    away = (44.4 - at.z) / max(way.z, 1e-3);
    q = at + way * away;
    soft = spread * away;
    vec4 leaf = texture2D(waterGrain, q.xy * .045);
    seen = mix(vec3(.05, .085, .025) * (sun * .1 + sky), seen, max(smoothstep(6.5 - soft, 9.5 + soft, q.y + 6. * (leaf.r - .5)), smoothstep(3.4 + soft, 3. - soft, q.y)));
  }
  // Along the front lie the steps on one side and a grove of planes on the other.
  float away = (side * ${STEPS_HALF_WIDTH.toFixed(2)} - at.x) / (side * min(side * way.x, -1e-3));
  vec3 s = at + way * away;
  float tread = 4.1 * clamp((${STEPS_BOTTOM_Z.toFixed(1)} - s.z) / 11., 0., 1.);
  float soft = .15 + spread * away;
  if (side * way.x < 0.) seen = mix(seen, vec3(.15, .147, .14) * (sun * .55 + sky * .7), smoothstep(-soft, soft, tread - s.y) * smoothstep(-soft, soft, s.z - 3.2) * smoothstep(75., 40., away));
  else {
    away = (side * 52. - at.x) / (side * max(side * way.x, 1e-3));
    s = at + way * away;
    soft = spread * away;
    vec4 leaf = texture2D(waterGrain, s.zy * .07);
    float crowns = smoothstep(10.5 + soft, 8. - soft, s.y + 5. * (leaf.r - .5)) * smoothstep(2.8 - soft, 3.6 + soft, s.y + 1.5 * (leaf.g - .5));
    seen = mix(seen, vec3(.06, .1, .03) * (sun * .25 + sky * .8), crowns * smoothstep(3. - soft, 4.5 + soft, s.z) * smoothstep(20.5 + soft, 19. - soft, s.z) * smoothstep(75., 40., away));
  }
  return seen;
}
`;

/** Slabs under the film, the pool's green, and the jets' white water with the rings that run from it. */
const COLOUR = /* glsl */ `
{
  vec2 p = vFountain.xz;
  float r = length(p);
  float t = fountainTime;
  float near = 1. - smoothstep(9., 34., distance(cameraPosition, vFountainAt));
  vec4 broad = texture2D(waterGrain, p * .061 + .37);
  vec4 middle = texture2D(waterGrain, p * .23 + .11);
  vec2 cell = floor(p / ${SLAB.toFixed(4)});
  vec2 across = abs(p / ${SLAB.toFixed(4)} - cell - .5) * ${SLAB.toFixed(4)};
  float fine = max(.004, .8 * max(fwidth(p.x), fwidth(p.y)));
  float joint = smoothstep(${(SLAB / 2 - 0.004).toFixed(4)} - fine, ${(SLAB / 2 - 0.004).toFixed(4)}, max(across.x, across.y)) * (1. - smoothstep(.1, .4, fine));
  vec3 slab = vec3(.07, .06, .052) * (.72 + .28 * fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5) + .5 * (middle.r - .5) + .45 * (texture2D(waterGrain, p * 1.7).b - .3));
  slab *= 1. - .7 * joint;
  float pool = 1. - smoothstep(5.15, 5.85, r + .5 * (broad.r - .5) + .25 * (middle.g - .5));
  // The sun draws a net of light on the floor under the ripples.
  float net = min(texture2D(waterGrain, p * .47 + vec2(.016, .011) * t, 1.).g, texture2D(waterGrain, p.yx * .41 - vec2(.013, .017) * t, 1.).g);
  vec3 deep = vec3(.05, .067, .057) * (.62 + .5 * broad.r + 2.2 * net);
  diffuseColor.rgb = mix(slab, deep, .9 * pool);
  waterWhite = 0.;
  waterSlope = vec2(0.);
  float a = atan(-p.y, p.x);
  for (int i = -1; i <= 1; i++) {
    float jet = (floor(a / JET_STEP) + float(i) + .5) * JET_STEP;
    float height = jetHeight(jet, t);
    float flight = jetFlight(height, ${(JET_LIP - POOL_Y).toFixed(3)});
    height = jetHeight(jet, t - flight);
    vec2 from = p - jetAt(height, flight).x * vec2(cos(jet), -sin(jet));
    float away = length(from);
    float big = sqrt(height / 3.);
    waterWhite = max(waterWhite, (.35 + .65 * big) * (1. - smoothstep(.1 * big, .16 + .62 * big, away + .5 * (middle.b - .4))));
    waterSlope += from / max(away, .03) * sin(26. * away - 9. * t) * exp(-2.1 * away) * big;
  }
  waterWhite *= smoothstep(.25, .7, texture2D(waterGrain, p * 1.35 + vec2(.13, .09) * floor(t * 9.)).b + .75 * waterWhite);
  // Foam drifts off the middle in threads.
  float thread = 1. - smoothstep(.0, .055, abs(texture2D(waterGrain, p * .17 + vec2(.004, .003) * t + .09 * middle.rg).r - .5));
  waterWhite = max(waterWhite, thread * .34 * pool * smoothstep(.35, .75, middle.b) * smoothstep(6.6, 3.2, r));
  // The film runs off the square in long low ripples that lie along the ring.
  vec4 bend = texture2D(waterGrain, p * .043 + .21, 3.);
  vec4 bend2 = texture2D(waterGrain, p.yx * .097 + .63, 3.);
  float front_ = r + .9 * (bend.r - .5) + .22 * (bend2.r - .5) - .11 * t;
  float wave = abs(fract(front_ / .74) - .5) * .74;
  float film = (1. - pool) * near;
  waterSpread = mix(.3, .08, pool);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .65, .66), waterWhite);
  // Ripples a metre, a hand and two fingers long; the tile's finest grain would break the picture in the water up into dust, so its blurred copies are read.
  vec2 swell = texture2D(waterGrain, p * .19 + vec2(.011, -.008) * t, 2.).ra;
  vec2 chop = vec2(texture2D(waterGrain, p * .83 - vec2(.03, .021) * t, 1.1).r, texture2D(waterGrain, p.yx * .79 + vec2(.37, .022 * t), 1.1).r);
  vec2 fret = vec2(texture2D(waterGrain, p.yx * 1.87 + vec2(-.05, .043) * t, .8).r, texture2D(waterGrain, p * 1.71 + vec2(.053 * t, .61), .8).r);
  waterStir = mix(.42, 1., pool) + .8 * exp(-.5 * abs(r - 2.6));
  waterSlope = .3 * waterSlope + ((swell - .5) * .4 + (chop - .5) * .6 + (fret - .5) * .42) * waterStir;
  waterSlope += film * .1 * (1. - smoothstep(.0, .16, wave)) * p / max(r, .1);
}
`;

const NORMAL = /* glsl */ `
normal = normalize(normal + (viewMatrix * vec4(waterSlope.x, 0., waterSlope.y, 0.)).xyz);
`;

/** Water sends back little of what falls on it from above and most of what skims it; ripples too small to see turn a part of that away. */
const MIRROR = /* glsl */ `
#include <lights_fragment_end>
{
  vec3 sky = reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
  vec3 sun = vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    sun = directionalLights[0].color * RECIPROCAL_PI;
  #endif
  vec3 facing = inverseTransformDirection(normal, viewMatrix);
  vec3 look = normalize(vFountainAt - cameraPosition);
  vec3 way = reflect(look, facing);
  // A ripple that would mirror the water beyond it sends the eye up from there again.
  way.y = sqrt(way.y * way.y + .016);
  float skim = pow(1. - min(1., abs(dot(facing, -look))), 5.) / (1. + 1.1 * waterStir);
  float share = (.02 + .98 * skim) * (1. - .85 * waterWhite);
  reflectedLight.indirectSpecular = share * plazaSeen(vFountainAt, normalize(way), sky, sun, waterSpread);
  reflectedLight.indirectDiffuse *= 1. - share;
  reflectedLight.directDiffuse *= 1. - share;
}
`;

/** The fountains' water, one material for both: it lies in each fountain's own metres. Landscape, walked through, and no shadow of its own. */
export function poolMaterial(name: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: 0x3a4540, roughness: 0.09, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  material.userData['castShadow'] = false;
  material.userData['sectionCut'] = false;
  material.userData['solid'] = false;
  material.customProgramCacheKey = () => 'met-fountain-pool';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['waterGrain'] = { value: grainTile() };
    shader.uniforms['fountainTime'] = FOUNTAINS_AT;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFountain;\nvarying vec3 vFountainAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFountain = position;
        #ifdef USE_INSTANCING
          vFountainAt = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
        #else
          vFountainAt = (modelMatrix * vec4(position, 1.)).xyz;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', COLOUR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.09 + .1 * smoothstep(12., 70., distance(cameraPosition, vFountainAt)), .8, waterWhite);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`)
      .replace('#include <lights_fragment_end>', MIRROR);
  };
  return material;
}

/** The model's plain streams, which give way to the page's spray where it is drawn (src/planting/spray.ts). */
export function streamMaterial(name: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: 0xeef5f8, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.7, depthWrite: false });
  material.userData['castShadow'] = false;
  material.userData['sectionCut'] = false;
  material.userData['solid'] = false;
  return givesWay(material);
}
