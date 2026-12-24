/** Local stone and metal, in metres. Use the same coordinates for the instanced form and
 * its full resolution carving so the small mineral inclusions stay on the same grain. */
import { ShaderChunk } from 'three';
import type { MeshStandardMaterial } from 'three';
import { grainTile } from '../../finish-grain.js';
import { kingFunctions } from '../../hunt/hall-king-lamps.js';
import { kingGrain, kingLight, kingStone } from '../../hunt/hall-king-surface.js';
import { textureUniform } from '../../texture-uniform.js';
import { eleusisRelief } from './eleusis-texture.js';
import { reliefTile } from './slab-light.js';
import { ROOM_LIGHT, exhibitLamp, exhibitLight } from '../exhibit-light.js';
import { CRYSTAL_FREQUENCY, facets } from './facets.js';
import { KEY } from './occlusion.js';
import { sculptureShadow } from './shadow-filter.js';

interface Shader {
  uniforms: Record<string, { value: unknown }>;
  vertexShader: string;
  fragmentShader: string;
}

const HEAD = /* glsl */ `
varying vec3 carvingPosition;
varying vec3 carvingNormal;
flat varying vec3 sculptureAxis;
flat varying vec3 sculptureUp;
varying vec2 carvingPanel;
`;

const VERTEX = /* glsl */ `
  carvingPanel = uv;
  #ifdef USE_INSTANCING
    vec3 carvingScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    carvingPosition = position * carvingScale;
    carvingNormal = normalize(normal / carvingScale);
    sculptureAxis = normalMatrix * (instanceMatrix[0].xyz / carvingScale.x);
    sculptureUp = normalMatrix * (instanceMatrix[1].xyz / carvingScale.y);
  #else
    carvingPosition = position;
    carvingNormal = normal;
    sculptureAxis = normalMatrix[0];
    sculptureUp = normalMatrix[1];
  #endif
`;

const GRAIN = /* glsl */ `
uniform sampler2D mineral;
uniform sampler2D facets;
vec3 grainAt(vec3 p, vec3 w) {
  return texture(mineral, p.yz).rgb * w.x
       + texture(mineral, p.zx).rgb * w.y
       + texture(mineral, p.xy).rgb * w.z;
}
`;

const COLOUR = /* glsl */ `
  mat3 sculptureFrame = mat3(sculptureAxis, sculptureUp, cross(sculptureAxis, sculptureUp));
  bool reliefFront = carvingPanel.x > .2;
  bool goldLeaf = carvingPanel.x > .025 && carvingPanel.x < .074;
  bool caseBronze = carvingPanel.x > .09 && carvingPanel.x < .16;
  bool hallStone = carvingPanel.x > .16 && carvingPanel.x < .2;
  ${kingStone}
  vec4 reliefPoint;
  if (reliefFront) {
    reliefPoint = eleusisSample(vec2((carvingPanel.x - .25) / .75, carvingPanel.y));
    diffuseColor.rgb *= reliefPoint.a;
  }
  vec3 q = carvingPosition;
  vec3 w = pow(abs(carvingNormal), vec3(4.));
  w /= max(.0001, dot(w, vec3(1.)));
  vec3 cloud = grainAt(q * 1.93, w) - vec3(.5, .16, .5);
  vec3 grit = grainAt(q * 13.16, w) - vec3(.5, .16, .5);
  // Roughly finished ancient stone keeps more mineral stain than a polished marble.
  float stoneAge = smoothstep(.415, .57, vDetailFinish.x);
  float bronze = hallStone ? 0. : smoothstep(.36, .61, vDetailFinish.y);
  float weather = mix(.25 + .86 * stoneAge, .77, bronze);
  if (reliefFront) weather *= .34;
  // Use the same footprints for height, colour and normal, including
  // the minified faces of the form that is drawn from the aisle.
  vec3 cell = q * ${String(CRYSTAL_FREQUENCY)} + .12;
  vec4 cx = texture(facets, cell.yz);
  vec4 cy = texture(facets, cell.zx);
  vec4 cz = texture(facets, cell.xy);
  vec2 flecks = cx.ba * w.x + cy.ba * w.y + cz.ba * w.z;
  vec2 yz = (cx.rg * 255. - 128.) * (w.x / 512.);
  vec2 zx = (cy.rg * 255. - 128.) * (w.y / 512.);
  vec2 xy = (cz.rg * 255. - 128.) * (w.z / 512.);
  vec3 slope = vec3(zx.y + xy.x, xy.y + yz.x, yz.y + zx.x);
  float variance = max(0., flecks.y * (255. / 4096.) - dot(slope, slope));
  float crystal = flecks.x - .5;
  float pitting = max(0., -crystal - .265) * 1.2;
  if (caseBronze) {
    // Dark green oxide with minute specks of warmer metal at its
    // worn edges. Sample in metres on both the viewing and return sides.
    vec3 skin = grainAt(q * 34.9 + .37, w) - vec3(.5, .16, .5);
    float cut = smoothstep(.19, .42, -crystal + .36 * skin.r + .21 * grit.r);
    float oxide = smoothstep(.06, .46, grit.r * .63 + skin.r + .41 * skin.b);
    float wear = smoothstep(.22, .51, skin.b + .69 * crystal - .39 * grit.r);
    diffuseColor.rgb *= 1. + vec3(-.14, .23, .15) * oxide
                            + vec3(.47, .24, -.09) * wear + .34 * skin.r;
    pitting += .19 * cut;
    weather = .94 + .23 * cut + .21 * oxide;
  }
  if (goldLeaf) {
    // The leaf remains bright over broad areas. Minute pinholes expose
    // darker bronze, with a few fine scratches along the forearm and back.
    float edgeWear = 1. - smoothstep(.014, .072, q.y);
    vec3 rub = grainAt(vec3(q.x * 1.3, q.y * 1.14, q.z) * 7.57 + .67, w) - vec3(.5, .16, .5);
    vec3 scuff = grainAt(q * vec3(2.71, 22.8, 8.9), w) - vec3(.5, .16, .5);
    float aged = .8 * rub.r + .32 * cloud.r + .39 * grit.r + .15 * edgeWear;
    float wear = smoothstep(.26, .47, aged + .33 * grit.b + .22 * crystal);
    float pore = smoothstep(.37, .52, -crystal - .38 * grit.b + .35 * aged);
    float hairline = smoothstep(.28, .44, scuff.b + .37 * scuff.r) * smoothstep(.05, .28, aged);
    float base = min(.91, .61 * wear + .89 * pore + .48 * hairline);
    diffuseColor.rgb *= vec3(1.02, 1.085, 1.04) - base * vec3(.93, 1.04, .97);
    pitting += .74 * base;
    weather = .48 + .56 * base + .13 * aged;
  }
  float inclusions = .22 * cloud.r - .1 * cloud.g + .18 * grit.r + .14 * grit.b + .2 * crystal - pitting;
  diffuseColor.rgb *= max(.36, 1. + weather * inclusions);
  diffuseColor.rgb *= 1. + weather * vec3(.03, -.068, -.155) * (cloud.g + .42 * grit.r);
`;

const NORMAL = /* glsl */ `
  if (reliefFront) normal = normalize(sculptureFrame * reliefPoint.xyz);
  vec3 localSlope = sculptureFrame * (slope * weather + pleat);
  normal = normalize(normal - (localSlope - normal * dot(normal, localSlope)));
`;

/** Wide, filtered reflections of the glass roof, west wall and limestone paving.
 * The broad lobes include the diffusing glass. Keep the normal and the reflected
 * ray in building axes, so the highlights travel as one walks around the bronze.
 * The room and direct sources still supply the small highlights. */
const COURT = /* glsl */ `
  if (bronze > 0.) {
    ${ROOM_LIGHT}
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
    float blur = .085 + .85 * material.roughness * material.roughness;
    float sky = smoothstep(.54 - blur, .54 + blur, ray.y - .22 * abs(ray.z));
    float glass = smoothstep(.59 - blur, .59 + blur, -ray.z)
                * smoothstep(.06 - blur, .06 + blur, ray.y);
    float floorLight = 1. - smoothstep(-.31 - blur, -.31 + blur, ray.y);
    float balconies = 1. - smoothstep(.025, .19 + blur, abs(ray.y - .18));
    vec3 stone = mix(vec3(.26, .232, .19), vec3(.58, .49, .38), floorLight);
    vec3 court = stone * (1. - .42 * balconies) + vec3(.92, 1.02, 1.18) * glass
               + vec3(1.19, 1.23, 1.29) * sky;
    if (caseBronze) {
      // A white case floor, a pair of pale reveals and the high side light.
      float reveals = 1. - smoothstep(.036, .072 + blur, abs(abs(ray.x) - .72));
      court = mix(vec3(.48, .455, .421), vec3(1.24, 1.14, 1.05), floorLight)
              + vec3(.93, .95, .98) * sky + vec3(.52, .52, .5) * reveals;
      reflectedLight.indirectDiffuse += .43 * roomLight * diffuseColor.rgb;
    }
    if (goldLeaf) {
      // Broken bands of sky between the ribs read across the curved
      // metal. The reflected pattern stays in the room as the eye moves.
      float rib = .5 + .5 * cos(19. * atan(ray.x, max(.02, ray.y)));
      court *= mix(.95, 1.16 - .31 * rib, sky);
    }
    vec3 response = EnvironmentBRDF(geometryNormal, geometryViewDir, material.specularColor,
                                     material.specularF90, material.roughness);
    float cavity = smoothstep(.005, .082, max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b));
    reflectedLight.indirectSpecular += bronze * mix(.31, .94, cavity) * roomLight * response * court;
  }
`;

/** Supply a constant zero to the shared program on shapes without an address,
 * as ShaderMaterial does. This avoids a second UV buffer for every statue. */
export function plainAddress(material: MeshStandardMaterial): void {
  Object.assign(material, { defaultAttributeValues: { uv: [0, 0] } });
}

/**
 * The stone's colour, read at the part of a pixel its triangle covers. Read at the pixel's centre, as three.js reads it, the colour of a narrow triangle in a dark
 * fold runs on past the triangle's edge to less than none, and the light it gave back drew single black dots on the marbles.
 */
const covered = (chunk: 'color_pars_vertex' | 'color_pars_fragment'): string => ShaderChunk[chunk].replaceAll('varying vec', 'centroid varying vec');

/** The colour and the finish have already been read in the material's vertex shader. */
export function surface(shader: Shader, material: MeshStandardMaterial, scale: 'far' | 'near' = 'near'): void {
  sculptureShadow(shader);
  const lamp = exhibitLamp(`sculptureFrame * normalize(vec3(${KEY.join(', ')}))`, 'hallStone ? vec3(0.) : vec3(3.05, 2.94, 2.73)');
  shader.uniforms['mineral'] = { value: grainTile() };
  // The distant forms share the coarse relief forever. A near material needs
  // its live slot, which follows uploads and evictions in slab-light.ts.
  shader.uniforms['facets'] = scale === 'far' ? textureUniform(material, facets) : { value: facets() };
  shader.uniforms['eleusisTile'] = scale === 'far' ? textureUniform(material, () => reliefTile().value) : reliefTile(material);
  shader.vertexShader = HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERTEX)
    .replace('#include <color_pars_vertex>', covered('color_pars_vertex'));
  shader.fragmentShader = HEAD + GRAIN + eleusisRelief + shader.fragmentShader
    .replace('void main() {', `${kingFunctions}${kingGrain}\nvoid main() {`)
    .replace(exhibitLight, `${lamp}\n${COURT}\n${kingLight}`)
    .replace('metalnessFactor = vDetailFinish.y;', 'metalnessFactor = hallStone ? 0. : vDetailFinish.y;')
    .replace('#include <color_pars_fragment>', covered('color_pars_fragment'))
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOUR)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORMAL)
    .replace('roughnessFactor = vDetailFinish.x;', 'roughnessFactor = vDetailFinish.x;\nroughnessFactor = clamp(roughnessFactor + weather * (.14 * grit.r - .06 * grit.b + .11 * pitting + 1.8 * weather * variance), .15, 1.);');
}
