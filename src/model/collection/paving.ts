/** Cool honed stone at 153, warmer paving around the court. All positions
 * are in building metres, including the separate landing below the bank.
 * Keep one linear-light program and one two-channel tile for each room. */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RGFormat, Vector4 } from 'three';

import { surfaced } from '../finishes.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { asksInside, floorAsks } from '../mmw/jaharis-light.js';
import { CENTRE, HALFWIDTH, NORTH, SOUTH } from '../mmw/jaharis-plan.js';
import { COURT_AXIS_Z, COURT_POOL } from '../roche-north/plan.js';
import { textureUniform } from '../texture-uniform.js';
import { BOUNDS, installations } from './floor-casters.js';
import { floorReflection, gloss } from './paving-gloss.js';
import type { FloorRoom } from './floor-casters.js';
import { pavingShade, SCALE } from './sculpture/paving-shade.js';

const shades = new Map<FloorRoom, Uint8Array>();
/** Takes the shade on `room`'s floor from whoever has worked it out (src/viewer/first-model.ts). */
export function shadeFloor(room: FloorRoom, shade: Uint8Array): void {
  shades.set(room, shade);
}

function illumination(room: FloorRoom): DataTexture {
  const r = BOUNDS[room];
  const map = new DataTexture(shades.get(room) ?? pavingShade(r, installations(room)), r.width, r.height, RGFormat);
  map.name = room + '-exhibit-light';
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

const { minX, maxX, minZ, maxZ } = COURT_POOL;
const colour = /* glsl */ `
  if (vBuildingNormal.y > .98) {
    bool greek = p.x < 0.;
    float h = p.y - ${MAIN_FLOOR_Y.toFixed(3)};
    vec2 floorSlot = (p.xz - plate.xy) * plate.zw;
    vec2 shadow = texture(exhibitShade, floorSlot).rg;
    vec2 floorUV = vec2(p.x, p.z - (greek ? ${CENTRE.toFixed(5)} : ${COURT_AXIS_Z.toFixed(5)}));
    vec2 course = greek ? vec2(1.187, 1.235) : vec2(1.512, 1.483);
    vec2 blocks = floorUV / course + vec2(.312, .5);
    vec2 footprintXZ = fwidth(floorUV);
    float pore = joint(blocks, course, footprintXZ, greek ? .00172 : .0027);
    float lip = joint(blocks, course, footprintXZ, greek ? .0035 : .0041);
    float tint = stoneSeed(floor(blocks)) - .5;
    vec2 face = floorUV * mat2(.594,.28,-.27,.627) + tint * 2.715;
    vec4 plateGrain = texture(finishGrain, face);
    vec4 streak = texture(finishGrain, face * vec2(.71, .87) + .33 * plateGrain.r);
    float polishMark = (.82 - .55 * smoothstep(.01,.12,pitch)) * (.051 * streak.g + .049 * plateGrain.g);
    float vein = plateGrain.r - .5;
    float ash = (greek ? .088 : .142) * tint + .135 * vein + .09 * cloud + .064 * fleck + polishMark;
    float edge = .21 * lip - .735 * pore;
    vec3 stone = greek ? vec3(.5,.478,.452) : vec3(.52,.451,.343);
    stone *= vec3(1. + ash + edge) + ((greek ? .04 : .077) * tint + .07 * cloud) * vec3(.84,.28,-.43);
    // The traced light fills the room. What it is too coarse for is painted: the foot of each wall, jamb, pier and the pool's kerb, and under each work.
    float shade = shadow.r;
    if (greek) {
      float offset = abs(floorUV.y);
      float ends = min(p.x - (${SOUTH.toFixed(3)}), ${NORTH.toFixed(3)} - p.x);
      float doorX = abs(mod(p.x + 67.325 + 5.4,10.8) - 5.4);
      float room = max(${HALFWIDTH.toFixed(4)} - offset, .91 - doorX);
      float pier = length(vec2(ends - .165, offset - 2.626));
      float jamb = length(vec2(ends, max(0., 3.71 - offset)));
      float contact = max(0., min(room, min(pier - .51, jamb)));
      shade *= (1. - .3 * exp(-contact * 14.)) * (1. - .1 * exp(-contact * 1.81));
    } else {
      vec2 edgePool = abs(floorUV - vec2(${((minX + maxX) / 2).toFixed(4)}, ${((minZ + maxZ) / 2 - COURT_AXIS_Z).toFixed(4)}))
        - vec2(${((maxX - minX) / 2).toFixed(4)}, ${((maxZ - minZ) / 2).toFixed(4)});
      float pool = length(max(vec2(0.),edgePool));
      float wall = min(p.x - 59.17, 92.33 - p.x);
      float contact = max(0., min(pool, abs(wall)));
      shade *= (1. - .28 * exp(-18. * contact)) * (1. - .09 * exp(-contact * 2.4));
    }
    vec3 spill = vec3(.34,.222,.105) * shadow.g;
    diffuseColor.rgb = stone * shade * (greek ? vec3(.88,.87,.85) : vec3(.94,.93,.91)) * (1. + spill);
    roughnessFactor = clamp((greek ? .39 : .47) + .15 * tint + .08 * vein + .07 * pore + .06 * abs(h), .31, .63);
  }
`;

const cache = new Map<FloorRoom, MeshStandardMaterial>();
export function paving(room: FloorRoom): MeshStandardMaterial {
  const hit = cache.get(room);
  if (hit) return hit;
  const material = surfaced(new MeshStandardMaterial({
    name: room + '-paving', color: room === 'greek' ? 0xaca79e : 0xc3b298, roughness: .62,
  }), 'plaster');
  const prepare = material.onBeforeCompile.bind(material);
  const light = textureUniform(material, () => illumination(room));
  const r = BOUNDS[room];
  material.customProgramCacheKey = () => 'met-paving';
  material.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer);
    shader.uniforms['exhibitShade'] = light;
    shader.uniforms['plate'] = { value: new Vector4(r.x, r.z, SCALE / r.width, SCALE / r.height) };
    shader.fragmentShader = 'uniform sampler2D exhibitShade; uniform vec4 plate;\n' +
      shader.fragmentShader.replace('#include <metalnessmap_fragment>', colour + '\n#include <metalnessmap_fragment>');
    shader.fragmentShader = asksInside(shader.fragmentShader, floorAsks);
    floorReflection(shader, gloss[room], gloss.landing);
  };
  cache.set(room, material);
  return material;
}
