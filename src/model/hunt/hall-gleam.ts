/**
 * Lets the seated king's two lamps (./hall-king-lamps.ts) light what stands and lies round him: his platform with its rail, base and labels and the signs on his block, which are
 * drawn with the hall's fittings, and the hall's floor. What is polished there also mirrors the pale eyes of the two domes nearest him.
 */
import type { MeshStandardMaterial } from 'three';

import { inThePool, kingFunctions, kingLamps } from './hall-king-lamps.js';

/** A step off the face, so that a face does not lie in its own box's shadow. */
const shaded = (place: string): string => `kingShade(kingOwn(${place} + .012 * poolFace), kingTurned(way))`;

const lit = (place: string, polish: string): string => /* glsl */ `
  if (${inThePool(place)}) {
    vec3 poolFace = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix);
    ${kingLamps(place, () => shaded(place))}
    ${polish}
  }
`;

/** A colour of its own for each fitting: the smooth dark ones are his stone. */
const EYES = /* glsl */ `
    if (metalnessFactor < .1 && roughnessFactor < .5) {
      vec3 toEye = transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
      reflectedLight.directSpecular += kingEyes(vHallPlace, poolFace, toEye, pow2(material.roughness), vec2(1.));
      reflectedLight.directSpecular *= KING_WAX;
      reflectedLight.indirectSpecular *= KING_WAX * kingRoom(reflect(-toEye, poolFace));
    }
`;

/** The hall's fittings. The material keeps its own program's name. */
export function gleaming<T extends MeshStandardMaterial>(material: T): T {
  const finish = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.vertexShader = 'varying vec3 vHallPlace;\n' + shader.vertexShader.replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
      vec4 hallPlace = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        hallPlace = instanceMatrix * hallPlace;
      #endif
      vHallPlace = (modelMatrix * hallPlace).xyz;`);
    shader.fragmentShader = 'varying vec3 vHallPlace;\n' + shader.fragmentShader
      .replace('void main() {', `${kingFunctions}\nvoid main() {`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + lit('vHallPlace', EYES));
  };
  return material;
}

/** The hall's floor, a surfaced material (src/model/finishes.ts), in the pool of light round him. */
export function poolLit<T extends MeshStandardMaterial>(floor: T): T {
  const finish = floor.onBeforeCompile.bind(floor);
  const key = floor.customProgramCacheKey();
  floor.customProgramCacheKey = () => `${key}-pool`;
  floor.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${kingFunctions}\nvoid main() {`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + lit('vBuildingPosition', ''));
  };
  return floor;
}
