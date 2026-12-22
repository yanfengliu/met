/** Cloudy white quartzite, with an iron-stained fracture from the crown past the muzzle.
 * Reference in docs/research/galleries.md, The Met 66.99.2. */
import { MeshStandardMaterial } from 'three';
import { exhibitLight } from '../collection/exhibit-light.js';
import { grainTile } from '../finish-grain.js';

const quartz = /* glsl */ `
  vec3 p = vCub * vec3(1.25, 1.2, 2.34);
  vec3 w = pow(abs(normalize(vCubN)), vec3(4.));
  w /= dot(w, vec3(1.));
  vec3 crystal = texture(sand, p.xy).rgb * w.z
    + texture(sand, p.zy).rgb * w.x + texture(sand, p.xz).rgb * w.y;
  float inclusion = dot(crystal - .5, vec3(.22, .09, .25));
  // A narrow plane through the stone. Widen the line over the fragment footprint.
  float joint = p.x - .42 * p.y + .24 * p.z + .23 + .047 * (crystal.r - .5);
  float aa = max(.001, fwidth(joint));
  float rust = (1. - smoothstep(.001, .008 + aa, abs(joint))) * min(1., .018 / aa);
  float stain = (.16 * (1. - smoothstep(.0, .046, abs(joint))) + .27 * rust)
    * smoothstep(.33, .96, p.y) * smoothstep(-.1, .55, p.z);
  vec3 milk = mix(vec3(.6, .5, .415), vec3(.795, .727, .649), smoothstep(.18, .81, crystal.r));
  diffuseColor.rgb *= mix(milk, vec3(.25, .10, .022), stain) * (1. + inclusion);
  diffuseColor.rgb *= .69 + .31 * smoothstep(.01, .18, p.y);
`;

export const quartzite = new MeshStandardMaterial({ name: 'gallery-quartzite', roughness: .3 });
quartzite.customProgramCacheKey = () => 'met-lion-cub';
quartzite.onBeforeCompile = (shader) => {
  shader.uniforms['sand'] = { value: grainTile() };
  const varyings = 'varying vec3 vCub, vCubN;\n';
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vCub = position; vCubN = normal / vec3(1.25, 1.2, 2.34);');
  shader.fragmentShader = varyings + 'uniform sampler2D sand;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', quartz)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor -= .22 * inclusion;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + exhibitLight);
};
