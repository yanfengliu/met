/**
 * How the water on a fountain's block takes the light (what it is at each point: ./pool-shader.ts). Water sends back little of what falls on it from above and
 * most of what skims it. What it sends back is looked for in the page's own frame, along the way of the mirrored ray, until that goes behind something; where the
 * frame does not hold it, in the picture taken once all round (./behind.ts). The waves a pixel cannot tell apart draw what is mirrored out upright, as they do
 * to the eye. The jets are not in the frame yet when the water is drawn; what they whiten in it is reckoned from their arcs.
 */
import { MeshStandardMaterial, NoBlending } from 'three';

import { STEPS_BOTTOM_Z, STEPS_HALF_WIDTH, FOUNTAIN_CENTRE_X, FOUNTAIN_CENTRE_Z } from '../model/frame.js';
import { grainTile } from '../model/finish-grain.js';
import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { G, NOZZLE_RADIUS } from '../model/site/jets.js';
import { waveTile } from '../model/site/wave-tiles.js';
import { BEHIND, ROUND, ROUND_UP } from './behind.js';
import { CHANCES_GLSL, CLEAR_WATER_GLSL, giveWater } from './clear-water.js';
import { AGES, LANDINGS, SPUME } from './landings.js';
import { POOL_PARS, POOL_SURFACE } from './pool-shader.js';

const f = (x: number, digits = 3): string => x.toFixed(digits);

const MIRROR_PARS = /* glsl */ `
uniform sampler2D behindDepth;
uniform samplerCube roundPicture;
uniform float roundShown;
/** 1 for the fountain the picture all round was taken over, -1 for the other. */
uniform float roundSide;
/** Whether the frame is asked at all: from far off the picture all round does. */
uniform float poolNear;

#ifdef SQUEEZED
float frameDepth(vec2 uv) {
  return projectionMatrix[3][2] / (2. * texture2D(behindDepth, uv).x - 1. + projectionMatrix[2][2]);
}
vec3 inFrame(vec3 q) {
  vec4 c = projectionMatrix * vec4(q, 1.);
  return vec3(.5 + .5 * c.xy / max(c.w, 1e-3), c.w);
}
/** Whether what the frame holds at uv stands over the water that p, in the eye's axes, lies on: 1 or 0. */
float standsOver(vec2 uv, vec3 p) {
  float away = frameDepth(uv);
  vec3 there = vec3((2. * uv - 1.) * away / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -away);
  return step(.02, dot(there - p, viewMatrix[1].xyz));
}
/** How far along "way" from p, both in the eye's axes, the ray meets something the frame holds; 0 where it finds nothing there. */
float meets(vec3 p, vec3 way) {
  float from = 0., to = .1;
  for (int i = 0; i < 13; i++) {
    vec3 q = p + way * to;
    vec3 at = inFrame(q);
    if (at.z < .1 || at.x < 0. || at.x > 1. || at.y < 0. || at.y > 1.) return 0.;
    float past = at.z - frameDepth(at.xy);
    // Behind something, but not far behind: there it went in.
    if (past > 0. && past < .3 + .9 * (to - from)) {
      for (int k = 0; k < 4; k++) {
        float middle = .5 * (from + to);
        vec3 half_ = inFrame(p + way * middle);
        if (half_.z > frameDepth(half_.xy)) to = middle; else from = middle;
      }
      return to;
    }
    from = to;
    to *= 1.55;
  }
  // What stands farther off than the last step lies as good as in the ray's own direction.
  vec3 at = inFrame(p + way * 60.);
  return at.x > 0. && at.x < 1. && at.y > 0. && at.y < 1. && frameDepth(at.xy) > 18. ? 60. : 0.;
}
#endif

/** What the picture all round holds along "way" from the place "at", in the fountain's own metres: met on the front, the steps' side, or far off. */
vec3 seenRound(vec3 at, vec3 way, float spread, vec3 sky, vec3 sun) {
  if (roundShown == 0.) return plazaRound(way, sky, sun);
  float away = 34.;
  if (way.z < 0.) away = min(away, (${f(1.2 - FOUNTAIN_CENTRE_Z)} - at.z) / way.z);
  float side = roundSide * way.x;
  if (side < 0.) {
    float steps_ = (${f(STEPS_HALF_WIDTH - FOUNTAIN_CENTRE_X)} - roundSide * at.x) / side;
    vec3 q = at + way * steps_;
    if (q.y < 4.5 * clamp((${f(STEPS_BOTTOM_Z - FOUNTAIN_CENTRE_Z)} - q.z) / 11., 0., 1.)) away = min(away, steps_);
  }
  vec3 d = at + way * away - vec3(0., ${f(ROUND_UP)}, 0.);
  d.x *= roundSide;
  return textureLod(roundPicture, d, log2(max(1., spread * 163.))).rgb;
}

/** How far q stands over the arc of the water that flies over its place; half that water's width; how far beside the nearest jet q lies; and what part of the sight that jet stops. */
vec4 jetOver(vec3 q) {
  float r = length(q.xz);
  float way = atan(-q.z, q.x);
  vec4 jet = texture2D(landings, vec2(way / 6.283185, ${f(0.5 / AGES, 5)}));
  // Estimate the push at launch from how far the water has flown. The ray starts at the pool surface.
  float run = ${f(NOZZLE_RADIUS)} - r;
  float height = mix(jet.z, jet.w, clamp(run / (${f(NOZZLE_RADIUS)} - jet.x), 0., 1.));
  float age = run / jetInward(height);
  float up = ${f(JET_LIP - POOL_Y)} + sqrt(${f(2 * G)} * height) * age - ${f(G / 2)} * age * age;
  // Ropes a few centimetres wide leave the lips, stand apart from each other and fray into one cloud.
  float wide = .017 + .3 * jet.y * jet.y * max(0., age - .15);
  return vec4(q.y - up, wide, abs(fract(way / JET_STEP) - .5) * JET_STEP * r, .75 * pow(.017 / wide, .8) * smoothstep(jet.x - .5, jet.x + .1, r));
}
/** The error function, nearly. */
float gathered(float x) { return sign(x) * sqrt(1. - exp(-1.27 * x * x)); }

/** What part of the mirrored ray's sight the jets stop: between two places on its way it goes from one side of their arcs to the other, or it does not. */
float veil(vec3 at, vec3 way, float spread) {
  float open_ = 1., from = 0., to = .2;
  vec4 last = jetOver(at);
  for (int i = 0; i < 9; i++) {
    vec4 next = jetOver(at + way * to);
    float wide = .5 * (last.y + next.y);
    float passed = .5 * abs(gathered(next.x / wide) - gathered(last.x / wide));
    if (passed > .004) {
      float met = mix(from, to, clamp(last.x / (last.x - next.x + (last.x > next.x ? 1e-4 : -1e-4)), 0., 1.));
      vec4 there = jetOver(at + way * met);
      // The waves a pixel cannot tell apart spread it sideways, as far as to its neighbours.
      float blur = min(length(vec2(there.y, spread * met)), max(there.y, .56 * JET_STEP * ${f(NOZZLE_RADIUS)}));
      open_ *= 1. - passed * there.w * there.y / blur * exp(-there.z * there.z / (blur * blur)) * smoothstep(3.3, 2.3, met);
    }
    last = next;
    from = to;
    to *= 1.42;
  }
  return 1. - open_;
}
`;

const NORMAL = /* glsl */ `
vec3 normal = normalize((viewMatrix * vec4(-poolLean.x, 1., -poolLean.y, 0.)).xyz);
vec3 nonPerturbedNormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
`;

const LIGHT = /* glsl */ `
#include <lights_fragment_end>
{
  // Light on a level matt thing that would send all of it back: the sky's, and the sun's with every shadow in it.
  vec3 sky = reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
  vec3 sun = vec3(0.);
  vec3 beam = vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    vec3 toSun = directionalLights[0].direction;
    beam = directionalLights[0].color * RECIPROCAL_PI;
    sun = reflectedLight.directDiffuse / max(material.diffuseColor * max(.05, dot(normal, toSun)), vec3(1e-3)) * max(0., dot(nonPerturbedNormal, toSun));
  #endif

  vec3 look = normalize(vPoolAt - cameraPosition);
  vec2 ahead = normalize(look.xz + 1e-5);
  float spread = sqrt(poolLoose + 1.6e-5);
  vec3 p = -vViewPosition;
  vec3 mirror = vec3(0.);
  float share = 0., faces = 0.;
  vec3 straight = reflect(look, normalize(vec3(-poolLean.x, 1., -poolLean.y)));
  straight = normalize(vec3(straight.x, abs(straight.y) + .012, straight.z));
  float met = 0.;
  float inside = 0.;
  // A hollow in the water gathers much of what it mirrors into a few pixels: each of them shows the mean of its part.
  float gathers = .5 * length(fwidth(straight));
  #ifdef SQUEEZED
    if (poolNear * behindShown > 0.) {
      met = meets(p, normalize((viewMatrix * vec4(straight, 0.)).xyz));
      if (met > 0.) {
        vec2 uv = inFrame(p + normalize((viewMatrix * vec4(straight, 0.)).xyz) * met).xy;
        vec2 rim = min(uv, 1. - uv);
        inside = poolNear * smoothstep(0., .05, min(rim.x, rim.y));
      }
    }
  #endif
  for (int i = 0; i < 4; i++) {
    // The waves a pixel holds lean to and from the eye by this much; each counts by how much of its face the eye sees.
    vec2 lean = poolLean + ahead * spread * (float(i) - 1.5) * .9;
    vec3 face = normalize(vec3(-lean.x, 1., -lean.y));
    float facing = max(.004, -dot(look, face));
    float back = pow(1. - facing, 5.);
    float part = .02 + .98 * back;
    vec3 way = reflect(look, face);
    way = normalize(vec3(way.x, abs(way.y) + .012, way.z));
    vec3 light = vec3(0.);
    float held = 0.;
    vec3 q = vec3(0.);
    #ifdef SQUEEZED
      if (inside > 0.) {
        q = inFrame(p + normalize((viewMatrix * vec4(way, 0.)).xyz) * met);
        q.xy = clamp(q.xy, vec2(.002), vec2(.998));
        held = inside * standsOver(q.xy, p);
      }
    #endif
    if (held < 1.) light = seenRound(vPool, way, .01 + .5 * spread + gathers, sky, beam);
    #ifdef SQUEEZED
      if (held > 0.) {
        float level = log2(max(1., (spread * .45 + .5 * gathers) * projectionMatrix[1][1] * float(textureSize(roomBehind, 0).y) * met / max(.5, q.z)));
        light = mix(light, releaseLight(textureLod(roomBehind, q.xy, level).rgb, toneMappingExposure), held);
      }
    #endif
    mirror += facing * part * light;
    share += facing * part;
    faces += facing;
  }
  mirror /= faces;
  share /= faces;
  mirror = mix(mirror, share * vec3(.62) * (.5 * beam + sky), veil(vec3(vPool.x, 0., vPool.z), straight, spread));

  // Under it the stone, darker than in air: what it sends up is partly turned back by the water's own skin.
  vec3 milk = vec3(.24, .265, .25);
  vec3 bare = poolStone * (sky + sun);
  vec3 sunk = mix(poolStone, milk, .6 * poolAir);
  vec3 drowned = .62 * sunk * (sky + sun * mix(poolNet, 1., poolAir)) * mix(vec3(1.), vec3(.84, .95, .92), poolDeep);
  // Foam and spray are white, but one sees between their bubbles and into their own shade.
  vec3 foam = vec3(.72, .74, .75) * (.62 + .38 * poolFoam);
  float clear = poolWet * (1. - poolFoam) * (1. - poolHaze);
  vec3 low = mix(bare, (1. - share) * drowned, poolWet);
  float sunny = dot(sun, vec3(1.)) / max(1e-5, dot(sun + sky, vec3(1.)));
  low = mix(low, foam * (sky + sun), poolFoam);
  low = mix(low, vec3(.6, .62, .635) * (sky + .62 * beam), poolHaze);
  reflectedLight.directDiffuse = low * sunny;
  reflectedLight.indirectDiffuse = low * (1. - sunny);
  reflectedLight.indirectSpecular = clear * mirror;
  reflectedLight.directSpecular *= .5 * clear;
}
`;

/** One fountain's water. `side` is 1 for the fountain that the picture all round is taken over, −1 for the other; `near` the uniform `poolNear`. */
export function poolWater(side: number, near: { value: number }): MeshStandardMaterial {
  // It is drawn after everything solid, so that it finds that in the frame, but covers what lies under it as a solid thing does.
  const material = new MeshStandardMaterial({ name: 'fountain-pool', color: 0x808080, roughness: 0.1, metalness: 0, transparent: true, blending: NoBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  material.defines = { ...material.defines, OPAQUE: '' };
  material.userData['castShadow'] = false;
  material.customProgramCacheKey = () => 'met-fountain-pool-fine';
  material.onBeforeCompile = (shader) => {
    giveWater(shader, 'pool');
    shader.uniforms['waves'] = { value: waveTile() };
    shader.uniforms['poolGrain'] = { value: grainTile() };
    shader.uniforms['landings'] = LANDINGS;
    shader.uniforms['spume'] = SPUME;
    shader.uniforms['behindDepth'] = BEHIND.depth;
    shader.uniforms['roundPicture'] = ROUND.picture;
    shader.uniforms['roundShown'] = ROUND.shown;
    shader.uniforms['roundSide'] = { value: side };
    shader.uniforms['poolNear'] = near;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPool;\nvarying vec3 vPoolAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvPool = vec3(position.x, position.y - ${f(POOL_Y, 4)}, position.z);\nvPoolAt = (modelMatrix * vec4(position, 1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${CHANCES_GLSL}\n${POOL_PARS}\n${CLEAR_WATER_GLSL}\n${MIRROR_PARS}`)
      .replace('#include <map_fragment>', POOL_SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.75, clamp(pow(2. * poolLoose + 4e-5, .25), .06, .5), poolWet);')
      .replace('#include <normal_fragment_begin>', NORMAL)
      .replace('#include <lights_fragment_end>', LIGHT);
  };
  return material;
}
