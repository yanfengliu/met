/**
 * The one material of the galleries' walls, floors and ceilings (./room-shell.ts). A piece carries the numbers of its rooms where others carry a colour
 * (./room-table.ts), and the shader draws what the room's row says over it, in metres from the piece's own edges and the room's floor: paint, dado, rails,
 * skirting and the frames of doorways, with the surface leaning as their mouldings do; herringbone, boards, slabs or carpet inside a border. So hundreds of
 * rooms share a handful of meshes and one program, and mouldings cost no triangles. ./room-paint.ts holds the shader's words.
 */
import { MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { textureUniform } from '../texture-uniform.js';
import { caseType, typeCase } from './case-labels.js';
import { FLOORS, PLACE, SHARED, WALLS } from './room-paint.js';
import { reflected, roomTable } from './room-table.js';

const VARYING = /* glsl */ `
varying vec3 vRoomPlace;
varying vec3 vRoomAt;
flat varying vec3 vRoomPiece;
flat varying ivec4 vRoomIs;
uniform highp sampler2D roomTable;
`;

/** The walls' and floors' own light: a third of the reflection the traced light would lay on a floor (../core/gallery-floor.ts says why). */
const SHEEN = /* glsl */ `
  if (vRoomIs.y % 8 == 2 || vRoomIs.y % 8 == 4) {
    material.specularColor *= .35;
    material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor);
    material.specularF90 = .35;
  }
`;

export const roomFinish: MeshStandardMaterial = (() => {
  const material = new MeshStandardMaterial({ name: 'gallery-room', color: '#ffffff', roughness: 0.9 });
  const table = textureUniform(material, roomTable);
  const letters = textureUniform(material, () => typeCase().letters);
  const walls = textureUniform(material, () => typeCase().walls);
  material.customProgramCacheKey = () => 'met-gallery-room';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['roomTable'] = table;
    shader.uniforms['caseLetters'] = letters;
    shader.uniforms['caseLines'] = walls;
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.vertexShader = `${VARYING}${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}`)}`;
    shader.fragmentShader = `${VARYING}uniform sampler2D finishGrain;\n${caseType}\n${SHARED}\n${WALLS}\n${FLOORS}\n${shader.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = roomPaint();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roomRough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += roomGlow * vec3(1., .94, .84);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
    normal = normalize(normal + roomLean.y * up + roomLean.x * normalize(cross(up, normal) + vec3(1e-5)) + (viewMatrix * vec4(roomTilt.x, 0., roomTilt.y, 0.)).xyz);
  }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${SHEEN}`)}`;
  };
  return reflects(material, reflected);
})();
