/**
 * The gilt rails catch a narrow highlight on each bead. Their relief is in the finish and stays within
 * the case dimensions. The Berlin Painter's amphora has its own black slip and a terracotta silhouette
 * of a musician on the front (Met 254896, photograph DP-16774-001). Shapes below are drawn by hand.
 */
import { DataTexture, LinearFilter, MeshStandardMaterial, RedFormat } from 'three';

import { exhibitLight } from '../collection/exhibit-light.js';

export const gilt = new MeshStandardMaterial({ name: 'gallery-frame', color: 0xd8ad63, roughness: 0.47, metalness: 0.26 });
gilt.customProgramCacheKey = () => 'met-gallery-gilt';
gilt.onBeforeCompile = (shader) => {
  const varying = 'varying vec3 vRail;';
  shader.vertexShader = varying + '\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vec2 railSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
    vec2 uvRail = (position.xy + vec2(0.5, 0.0)) * railSize / min(railSize.x, railSize.y);
    vRail = vec3(railSize.x > railSize.y ? uvRail : uvRail.yx, normal.z);
  `);
  shader.fragmentShader = varying + '\n' + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    if (vRail.z > 0.5) {
      float q = abs(vRail.y - 0.5);
      float rim = smoothstep(0.26, 0.355, q) * (1.0 - smoothstep(0.36, 0.46, q));
      float bead = length(vec2(fract(vRail.x * 6.0) - 0.5, (q - 0.14) * 6.0));
      float fluting = 0.22 * cos(vRail.y * 25.1327) + 0.65 * (1.0 - smoothstep(0.1, 0.41, bead));
      float groove = 1.0 - smoothstep(0.01, 0.04, abs(q - 0.24));
      float detail = 0.82 + fluting + 1.32 * rim - 0.53 * groove;
      diffuseColor.rgb *= mix(detail, 1.0, smoothstep(0.06, 0.25, fwidth(vRail.y)));
    } else diffuseColor.rgb *= 0.48;
  `);
};

export const MUSICIAN = 254896;

/** Local view of the kithara player, in a 160 by 256 drawing measured up from the foot. */
function slip(): DataTexture {
  const data = new Uint8Array(160 * 256);
  const polygon = (pigment: number, ...points: [number, number][]): void => {
    for (let y = 0; y < 256; y++) {
      const crossings: number[] = [];
      for (const [i, [x0, y0]] of points.entries()) {
        const [x1, y1] = points[(i + 1) % points.length] ?? [x0, y0];
        if ((y1 > y) !== (y0 > y)) crossings.push(x0 + (x1 - x0) * (y - y0) / (y1 - y0));
      }
      crossings.sort((a, b) => a - b);
      for (let k = 1; k < crossings.length; k += 2) {
        data.fill(pigment, y * 160 + Math.round(crossings[k - 1] ?? 0), y * 160 + Math.round(crossings[k] ?? 0));
      }
    }
  };
  // Flowing tunic and feet, face in profile and the dark curls against the brow.
  polygon(240, [45, 91], [60, 113], [67, 143], [57, 148], [61, 170], [70, 181], [78, 177], [84, 154], [80, 127], [76, 89], [61, 88]);
  polygon(205, [64, 182], [66, 191], [78, 195], [79, 191], [83, 186], [79, 185], [78, 174], [70, 173], [71, 180]);
  polygon(30, [64, 180], [60, 187], [64, 195], [73, 198], [77, 193], [71, 189], [70, 181]);
  for (const x of [55, 73]) polygon(250, [x, 89], [x + 3, 83], [x + 11, 82], [x + 11, 84], [x + 6, 87], [x + 6, 91]);
  for (const x of [52, 58, 65, 72]) polygon(60, [x, 91], [x + 2, 91], [73, 130]);
  // Sound box, arms, crossbar, strings and the musician's sleeve.
  polygon(240, [85, 156], [81, 173], [107, 173], [104, 156]);
  for (const x of [84, 102]) polygon(240, [x, 170], [x - 2, 204], [x + 2, 204], [x + 2, 170]);
  polygon(255, [80, 193], [107, 193], [107, 196], [80, 196]);
  for (let x = 88; x < 102; x += 3) polygon(218, [x, 171], [x, 194], [x + 1, 194], [x + 1, 171]);
  polygon(255, [65, 168], [78, 158], [98, 166], [104, 160], [79, 150], [65, 154]);
  polygon(80, [62, 147], [78, 143], [93, 159], [77, 146]);
  const pigment = new DataTexture(data, 160, 256, RedFormat);
  pigment.magFilter = LinearFilter;
  pigment.minFilter = LinearFilter;
  pigment.needsUpdate = true;
  return pigment;
}

export const amphora = new MeshStandardMaterial({ name: 'gallery-berlin-painter', roughness: 0.31 });
amphora.customProgramCacheKey = () => 'met-gallery-berlin-painter';
amphora.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + exhibitLight);
  shader.uniforms['pigment'] = { value: slip() };
  shader.vertexShader = 'varying vec3 vClay;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvClay = position;');
  shader.fragmentShader = 'varying vec3 vClay;\nuniform sampler2D pigment;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
    float ink = vClay.z > 0.0 ? texture2D(pigment, vClay.xy + vec2(0.5, 0.0)).r : 0.0;
    float rim = 1.0 - smoothstep(0.002, 0.007, min(abs(vClay.y - 0.031), abs(vClay.y - 0.965)));
    diffuseColor.rgb *= mix(vec3(0.018, 0.014, 0.012), vec3(1.0, 0.355, 0.085), max(ink, 0.45 * rim));
  `);
};
