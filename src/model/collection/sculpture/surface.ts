/** Local stone and metal, in metres. Use the same coordinates for the instanced form and
 * its full resolution carving so the small mineral inclusions stay on the same grain. */
import type { MeshStandardMaterial } from 'three';
import { grainTile } from '../../finish-grain.js';
import { eleusisRelief } from './eleusis-texture.js';
import { reliefTile } from './slab-light.js';
import { exhibitLamp, exhibitLight } from '../exhibit-light.js';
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
  float bronze = smoothstep(.36, .61, vDetailFinish.y);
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
  float inclusions = .22 * cloud.r - .1 * cloud.g + .18 * grit.r + .14 * grit.b + .2 * crystal - pitting;
  diffuseColor.rgb *= max(.36, 1. + weather * inclusions);
  diffuseColor.rgb *= 1. + weather * vec3(.03, -.068, -.155) * (cloud.g + .42 * grit.r);
`;

const NORMAL = /* glsl */ `
  if (reliefFront) normal = normalize(sculptureFrame * reliefPoint.xyz);
  vec3 localSlope = sculptureFrame * slope * weather;
  normal = normalize(normal - (localSlope - normal * dot(normal, localSlope)));
`;

/** Wide, filtered reflections of the glass roof, west wall and limestone paving.
 * The broad lobes include the diffusing glass. Keep the normal and the reflected
 * ray in building axes, so the highlights travel as one walks around the bronze.
 * The room and direct sources still supply the small highlights. */
const COURT = /* glsl */ `
  if (bronze > 0.) {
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
    vec3 response = EnvironmentBRDF(geometryNormal, geometryViewDir, material.specularColor,
                                     material.specularF90, material.roughness);
    float cavity = smoothstep(.005, .082, max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b));
    reflectedLight.indirectSpecular += bronze * mix(.31, .94, cavity) * response * court;
  }
`;

/** Supply a constant zero to the shared program on shapes without an address,
 * as ShaderMaterial does. This avoids a second UV buffer for every statue. */
export function plainAddress(material: MeshStandardMaterial): void {
  Object.assign(material, { defaultAttributeValues: { uv: [0, 0] } });
}

/** The colour and the finish have already been read in the material's vertex shader. */
export function surface(shader: Shader, material?: MeshStandardMaterial): void {
  sculptureShadow(shader);
  const lamp = exhibitLamp(`sculptureFrame * normalize(vec3(${KEY.join(', ')}))`, 'vec3(3.05, 2.94, 2.73)');
  shader.uniforms['mineral'] = { value: grainTile() };
  shader.uniforms['facets'] = { value: facets() };
  shader.uniforms['eleusisTile'] = reliefTile(material);
  shader.vertexShader = HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERTEX);
  shader.fragmentShader = HEAD + GRAIN + eleusisRelief + shader.fragmentShader
    .replace(exhibitLight, `reflectedLight.indirectDiffuse *= .69;\n${lamp}\n${COURT}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOUR)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORMAL)
    .replace('roughnessFactor = vDetailFinish.x;', 'roughnessFactor = vDetailFinish.x;\nroughnessFactor = clamp(roughnessFactor + weather * (.14 * grit.r - .06 * grit.b + .11 * pitting + 1.8 * weather * variance), .15, 1.);');
}
