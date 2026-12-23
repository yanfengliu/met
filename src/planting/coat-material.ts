/** The one material of everything ./coat.ts builds: colour and finish come with each face. Lacquer, glass and metal mirror the sky and the street under it. */
import { THROUGH } from './canvas-material.js';
import { Color, MeshStandardMaterial } from 'three';

const COLOUR = /* glsl */ `
vec3 coatRgb = vCoat.rgb * vCoat.rgb / 65025.;
int finish = int(vCoat.a + .5);
#ifdef USE_COLOR
  if (finish == 1) coatRgb *= vColor.rgb;
#endif
diffuseColor.rgb = coatRgb;
`;

const ROUGH = /* glsl */ `
roughnessFactor = finish == 0 ? .88 : finish == 1 ? .28 : finish == 2 ? .08 : finish == 3 ? .38 : finish == 4 ? .6 : .9;
`;

const LIGHT = /* glsl */ `
if (finish > 0 && finish < 4) {
  vec3 skyLight = reflectedLight.indirectDiffuse / max(material.diffuseContribution, vec3(1e-3));
  vec3 ray = reflect(-geometryViewDir, normal);
  float lift = (vec4(ray, 0.) * viewMatrix).y;
  float look = pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.);
  vec3 mirror = finish == 3 ? coatRgb + (1. - coatRgb) * look : vec3(.045 + .955 * look);
  // Overhead the sky is deeper; the horizon is bright, and under it lies the street.
  float scene = lift > 0. ? mix(1.5, .95, smoothstep(0., .7, lift)) : mix(.42, .22, smoothstep(0., -.5, lift));
  scene = mix(scene, mix(.42, 1.5, smoothstep(-.08, .08, lift)), 1. - smoothstep(.05, .1, abs(lift)));
  // The page may mirror the sky itself: the stronger of the two stands.
  reflectedLight.indirectSpecular = max(reflectedLight.indirectSpecular, skyLight * mirror * scene);
}
if (finish == 5) {
  ${THROUGH}
}
if (finish == 4) totalEmissiveRadiance += coatRgb * coatGlow;
`;

/** What a lit signal lamp gives off, against white in the sun; the caller of the light may set it. */
export const COAT_GLOW = { value: 1.6 };

export function coatMaterial(name: string): MeshStandardMaterial {
  // The plain colour is what light bounced off these things is tinted by where only a material's colour is read.
  const material = new MeshStandardMaterial({ name, color: new Color(0.22, 0.22, 0.22), roughness: 0.6, metalness: 0 });
  material.customProgramCacheKey = () => 'met-coat';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['coatGlow'] = COAT_GLOW;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 coat;\nvarying vec4 vCoat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat = coat;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vCoat;\nuniform float coatGlow;')
      .replace('#include <color_fragment>', COLOUR)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ROUGH}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (finish == 3) metalnessFactor = .8;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIGHT}`);
  };
  return material;
}
