/**
 * The fountains' water in the air: small cards that each fly the arc of their jet's push at the moment they left (src/model/site/jets.ts), so when the swell
 * runs on round the ring, the water already up keeps its old way. Near the trough the cards lie end to end as one glassy stream; then each shows a handful of
 * drops, which part, spread and fall, and some splash. The shader works every card's place out from the clock, so nothing is stored from picture to picture.
 */
import { DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, LOD, Mesh, MeshStandardMaterial, Sphere, Vector3 } from 'three';
import type { Camera, Matrix4 } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { FOUNTAIN_JETS } from '../model/frame.js';
import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { JETS_GLSL } from '../model/site/jets.js';
import { CARDS, ROUND } from './drops.js';
import { FOUNTAINS_AT } from './presence.js';
import type { Sight } from './sight.js';

/** Within this distance every card is drawn; farther off fewer, each larger. */
const FULL = 16;
const LEAST = 0.12;

const VERTEX = /* glsl */ `
vec3 transformed = vec3(0.);
{
  vec3 eye = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix);
  float grow = inversesqrt(clamp(${FULL.toFixed(1)} / max(1., length(eye) - 6.), ${LEAST.toFixed(2)}, 1.));
  float age = mod(fountainTime + drop.y * ${ROUND.toFixed(4)}, ${ROUND.toFixed(4)});
  float height = jetHeight(drop.x, fountainTime - age);
  float flight = jetFlight(height, ${(JET_LIP - POOL_Y).toFixed(3)});
  float push = sqrt(${(2 * 9.81).toFixed(2)} * height);
  vec3 outward = vec3(cos(drop.x), 0., -sin(drop.x));
  vec3 aside = vec3(-sin(drop.x), 0., -cos(drop.x));
  float flown = min(age, flight);
  vec2 at = jetAt(height, flown);
  vec3 way = outward * (-push / 3.) + vec3(0., push - 9.81 * flown, 0.);
  // The stream holds together at first; the farther it flies, the wider it is.
  float loose = smoothstep(.36, .58 + .3 * drop.w, age);
  vec2 stray = (.002 + .012 * age + .055 * age * age) * (drop.zw * 2. - 1.) * loose;
  vec3 place = outward * (at.x + stray.y) + aside * stray.x * 1.2 + vec3(0., ${JET_LIP.toFixed(3)} + at.y + stray.y * .5, 0.);
  // Half the card's length and width, metres.
  vec2 half_ = mix(vec2(1.15 * length(way) * ${(ROUND / CARDS).toFixed(6)} + .012, .0165), vec2(.05 + .09 * age, .03 + .075 * age) * (.8 + .5 * drop.z), loose);
  if (age > flight) {
    // A splash: a short hop up from where the jet lands.
    float hop = age - flight;
    float big = sqrt(height / 3.);
    float turn = 6.283 * fract(drop.z * 7.3 + drop.w * 3.1);
    float out_ = (.08 + 1.2 * hop) * big;
    float rise = (.7 + 1.1 * drop.z) * big * hop - 4.905 * hop * hop;
    place = outward * (at.x + out_ * cos(turn)) + aside * out_ * sin(turn) + vec3(0., ${POOL_Y.toFixed(3)} + .03 + rise, 0.);
    way = vec3(cos(turn), 1.5, sin(turn));
    half_ = rise > -.02 ? vec2(.05, .07) * (.4 + .6 * big) : vec2(0.);
    loose = 1.5;
  }
  half_ *= mix(1., grow, .3 + .7 * loose);
  vec3 along = normalize(way);
  vec3 toEye = normalize(eye - place);
  vec3 across = normalize(cross(toEye, along));
  transformed = place + along * (position.x * half_.x) + across * (position.y * half_.y);
  vSpray = position.xy;
  vSprayHalf = half_;
  vSprayRun = drop.y * ${CARDS.toFixed(1)} + 17. * drop.x + position.x * half_.x / max(1e-3, length(way) * ${(ROUND / CARDS).toFixed(6)});
  vSpraySeed = vec3(drop.zw, loose);
  vSprayAge = age;
  vSprayAlong = normalMatrix * along;
  vSprayAcross = normalMatrix * across;
}
`;

const PARS = /* glsl */ `
varying vec2 vSpray;
varying vec2 vSprayHalf;
varying float vSprayRun;
flat varying vec3 vSpraySeed;
varying vec3 vSprayAlong;
varying vec3 vSprayAcross;
varying float vSprayAge;
uniform sampler2D waterGrain;
vec2 sprayTilt;
/** How much of a point is clear water, which shows what stands round it and has no colour of its own. */
float sprayClear;
/** The light along a way out into the plaza, in its broad things: the dark pool below, the museum's sunlit front, the houses and trees over the avenue, the sky. */
vec3 sprayAround(vec3 way, vec3 sky, vec3 sun) {
  float rise = way.y / max(.05, length(way.xz));
  vec3 far = mix(vec3(.12, .12, .09) * (.2 * sun + sky), vec3(.46, .435, .39) * (.6 * sun + .5 * sky), smoothstep(.15, -.15, way.z));
  far = mix(far, 1.4 * sky, smoothstep(.45, .8, rise));
  float patch_ = texture2D(waterGrain, way.xz * .6 + .17).r;
  return mix((vec3(.05, .056, .051) * (.75 * sun + sky) + .12 * sky) * (.25 + 1.8 * patch_), far, smoothstep(-.12, .06, way.y));
}
vec3 sprayHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
`;

/** The stream's rounded skin, or the drops of one card; `sprayTilt` is how the water's face turns from the eye there. */
const SHAPE = /* glsl */ `
{
  vec2 at = vSpray * vSprayHalf;
  float pixel = max(length(dFdx(at)), length(dFdy(at))) + 1e-5;
  float loose = vSpraySeed.z;
  // The stream swells and thins along its run; as it comes loose it parts at the thin places and is gone.
  float thick = .0125 * (.92 + .08 * sin(1.7 * vSprayRun + 2.4 * sin(.37 * vSprayRun))) * clamp(2. + sin(2.6 * vSprayRun + 1.3 * sin(.9 * vSprayRun)) - 6. * loose, 0., 1.);
  float stream = clamp(.5 + (thick - abs(at.y)) / pixel, 0., 1.) * min(1., 2.2 * thick / pixel);
  // One drop to a cell, whole inside it, drawn out along its way as an eye sees falling water. Cells and drops grow with the pixel, so that from afar the
  // spray is still made of points and as dense; an eye close by sees how small they are.
  float step_ = exp2(floor(2. * log2(pixel) + .5) * .5);
  float cell = max(loose > 1.2 ? .012 : .015, 2.7 * step_);
  float long_ = mix(2.6, 1.3, smoothstep(.004, .012, pixel)) * (loose > 1.2 ? .6 : 1.);
  vec2 cells = max(vec2(1.), floor(2. * vSprayHalf / (cell * vec2(sqrt(long_), 1.))));
  vec2 g = (vSpray * .5 + .5) * cells;
  vec2 id = min(floor(g), cells - 1.);
  vec3 pick = sprayHash(id + floor(vSpraySeed.xy * 911.));
  vec2 size = 2. * vSprayHalf / cells;
  float round_ = min(size.x / long_, size.y) * (.12 + .3 * pick.z * pick.z) * clamp(pixel / .003, .3, 1.);
  vec2 off = ((g - id - .5) * size - (pick.xy - .5) * (size - 2. * round_ * vec2(long_, 1.))) / vec2(long_, 1.);
  // Fewer toward the card's edge, so that no card has one.
  float body_ = 1. - dot(vSpray, vSpray);
  float drops = clamp(.5 + (round_ - length(off)) / pixel, 0., 1.) * step(pick.x * .9, body_) * smoothstep(.1, .5, loose);
  bool skin = stream > drops;
  sprayTilt = skin ? vec2(0., clamp(at.y / thick, -1., 1.)) : clamp(off / round_, -1., 1.);
  diffuseColor.a = max(stream, drops);
  // Water is clear: what is seen in it is the plaza (below). The stream leaves its trough like that and whitens with the air it takes in; its skin is ruffled.
  float airy = 0.;
  if (skin) {
    vec2 ruffle = texture2D(waterGrain, vec2(.06 * vSprayRun, .13 * sprayTilt.y + .31)).ra - vec2(.44, .47);
    sprayTilt = clamp(sprayTilt + ruffle.yx * vec2(1.5, 1.8) * (.35 + .65 * smoothstep(0., .3, vSprayAge)), -.98, .98);
    airy = .8 * smoothstep(.08, .6, vSprayAge + .5 * ruffle.x);
  }
  sprayClear = (1. - airy) * (skin ? 1. : .8 * smoothstep(.6, .2, pixel / round_));
  diffuseColor.rgb = mix(vec3(.5, .52, .53), vec3(.66, .68, .69), skin ? min(1., loose) : 1.);
}
`;

function sprayMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'fountain-spray', color: 0xffffff, roughness: 0.2, metalness: 0, side: DoubleSide, alphaTest: 0.04 });
  material.alphaToCoverage = true;
  material.userData['castShadow'] = false;
  material.customProgramCacheKey = () => 'met-spray';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['fountainTime'] = FOUNTAINS_AT;
    shader.uniforms['waterGrain'] = { value: grainTile() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 drop;\nuniform float fountainTime;\nvarying vec2 vSpray;\nvarying vec2 vSprayHalf;\nvarying float vSprayRun;\nflat varying vec3 vSpraySeed;\nvarying vec3 vSprayAlong;\nvarying vec3 vSprayAcross;\nvarying float vSprayAge;\n${JETS_GLSL}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', SHAPE)
      // The mask is already as wide as a pixel: it is the coverage itself.
      .replace('#include <alphatest_fragment>', 'if (diffuseColor.a < .04) discard;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .09, sprayClear);')
      .replace('#include <normal_fragment_begin>', /* glsl */ `
        vec3 sprayX = normalize(vSprayAlong);
        vec3 sprayY = normalize(vSprayAcross);
        vec3 sprayZ = normalize(vViewPosition);
        vec3 normal = normalize(sprayX * sprayTilt.x + sprayY * sprayTilt.y + sprayZ * sqrt(max(.05, 1. - dot(sprayTilt, sprayTilt))));
        vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        {
          vec3 sky = reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
          float rim = .04 + .96 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 4.);
          reflectedLight.indirectSpecular = max(reflectedLight.indirectSpecular, rim * 1.2 * sky);
          if (sprayClear > 0.) {
            // A rod or a bead of water is a strong lens: the farther from its middle a ray enters, the more it is turned to the other side, so all the plaza stands
            // in it, left for right, and in a bead upside down as well.
            vec3 sun = vec3(0.);
            vec3 toSun = vec3(0.);
            #if NUM_DIR_LIGHTS > 0
              sun = directionalLights[0].color * RECIPROCAL_PI;
              toSun = directionalLights[0].direction;
            #endif
            float off = clamp(length(sprayTilt), .001, .98);
            float turn = 2. * (asin(off) - asin(off / 1.33));
            vec3 out_ = -cos(turn) * sprayZ - sin(turn) * (sprayX * sprayTilt.x + sprayY * sprayTilt.y) / off;
            vec3 seen = sprayAround(inverseTransformDirection(out_, viewMatrix), sky, sun) + 6. * sun * pow(max(0., dot(out_, toSun)), 40.);
            // Water sends back half as much straight on as the solids this material is made for.
            reflectedLight.directSpecular *= 1. - .5 * sprayClear;
            rim = mix(rim, .02 + .98 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.), sprayClear);
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, rim * 1.2 * sky, sprayClear);
            reflectedLight.directDiffuse *= 1. - sprayClear;
            reflectedLight.indirectDiffuse *= 1. - sprayClear;
            reflectedLight.indirectSpecular += sprayClear * (1. - rim) * seen;
          }
        }`);
  };
  return material;
}

/** The spray of every fountain, one call each: fewer and larger cards the farther the eye. */
export class Spray extends LOD {
  private readonly sight: Sight;
  private readonly basins: readonly { readonly mesh: Mesh<InstancedBufferGeometry>; readonly ball: Sphere }[];
  private sorted = -1;

  /** `frames` place each fountain: its middle on the paving, tilted with it; `drops` are one's cards (./drops.ts). */
  constructor(sight: Sight, frames: readonly Matrix4[], drops: Float32Array<ArrayBuffer>) {
    super();
    this.name = 'fountain-spray';
    this.sight = sight;
    const material = sprayMaterial();
    this.basins = frames.map((frame, k) => {
      const geometry = new InstancedBufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      geometry.setAttribute('drop', new InstancedBufferAttribute(drops, 4));
      const mesh = new Mesh(geometry, material);
      mesh.name = `spray-${String(k)}`;
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(frame);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      this.add(mesh);
      return { mesh, ball: new Sphere(new Vector3(0, 1.4, 0).applyMatrix4(frame), 6.6) };
    });
  }

  /** Whether the last picture shows a fountain. */
  get stirs(): boolean {
    return this.basins.some(({ mesh }) => mesh.visible);
  }

  override update(camera: Camera): void {
    const turn = this.sight.look(camera);
    if (turn === this.sorted) return;
    this.sorted = turn;
    for (const { mesh, ball } of this.basins) {
      const away = Math.max(1, ball.center.distanceTo(this.sight.eye) - 6);
      mesh.visible = away < 420 && this.sight.sees(ball);
      mesh.geometry.instanceCount = Math.ceil(FOUNTAIN_JETS * CARDS * Math.min(1, Math.max(LEAST, FULL / away)));
    }
  }
}
