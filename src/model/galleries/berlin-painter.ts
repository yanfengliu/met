/** Red-figure terracotta and black slip on the Berlin Painter's amphora (docs/research/berlin-painter.md). */
import { DataTexture, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat, RepeatWrapping } from 'three';
import type { CanvasTexture } from 'three';

import { ROOM_LIGHT, exhibitLight } from '../collection/exhibit-light.js';
import { grainTile } from '../finish-grain.js';
import { seededRandom } from '../lib/organic.js';
import { figureMasks } from './berlin-figures.js';

export { MUSICIAN } from './berlin-profile.js';

/** Small clusters of missing glaze. Build them before filtering so that a fleck narrower
 * than a pixel still contributes its share of the clay colour as the visitor steps back. */
export function chipTile(): DataTexture {
  const random = seededRandom(5617138);
  const n = 256;
  const pixels = new Uint8Array(n * n);
  for (let group = 0; group < 360; group++) {
    const x = random() * n, y = random() * n;
    const patches = 1 + Math.floor(10 * random() ** 2);
    for (let i = 0; i < patches; i++) {
      const cx = x + 14 * random(), cy = y + 9 * random();
      const radius = 0.5 + 1.9 * random() ** 3;
      for (let u = Math.floor(cx - radius); u <= cx + radius; u++) {
        for (let v = Math.floor(cy - radius); v <= cy + radius; v++) {
          if ((u - cx) ** 2 + (v - cy) ** 2 < radius ** 2) pixels[((v + n) % n) * n + (u + n) % n] = 255;
        }
      }
    }
  }
  const tile = new DataTexture(pixels, n, n, RedFormat);
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.generateMipmaps = true;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.needsUpdate = true;
  return tile;
}

const painting = /* glsl */ `
  // Project the two drawings from opposite sides, correcting for the camera looking
  // slightly down at the jar. Only outward-facing parts of the pot take a figure.
  vec3 p = vJar.xyz;
  float depth = abs(p.z);
  vec2 q = vec2(p.x * sign(p.z), 0.5 - p.y + 0.114 * depth) / (1.0 - 0.13 * depth);
  vec2 uvJar = (q + vec2(0.29, 0.365)) / vec2(0.58, 0.6);
  vec2 panel = vec2(0.5 * (clamp(uvJar.x, 0.0, 1.0) + step(p.z, 0.0)), uvJar.y);
  float onBody = smoothstep(0.02, 0.08, vJar.w);
  float reserved = texture(figureInk, panel).r * onBody *
    (1.0 - smoothstep(0.46, 0.5, max(abs(uvJar.x - 0.5), abs(uvJar.y - 0.5))));

  // The slip has worn through at the lip and foot, especially below the judge
  // and on his left. Grain is fixed to the body. Filter the fine grit at distance.
  vec2 grainUv = vec2(p.x + p.z * 0.52, p.y * 1.61);
  vec4 broad = texture(slipGrain, grainUv * 1.85);
  vec4 flecks = texture(slipGrain, grainUv * 4.5);
  float heel = 1.0 - smoothstep(0.044, 0.073, p.y);
  float rim = smoothstep(0.935, 0.96, p.y);
  vec2 loss = (q - vec2(-0.32, -0.17)) / vec2(0.13, 0.18);
  vec2 ground = (q - vec2(-0.04, 0.185)) / vec2(0.19, 0.046);
  float wear = max(heel, rim * 0.35) + step(p.z, 0.0) * max(exp(-dot(loss, loss)), exp(-dot(ground, ground)));
  float end = smoothstep(0.32, 0.73, depth / max(0.01, length(p.xz)));
  float pits = mix(texture(chipMask, vec2(p.z, p.y * 1.61 - p.x * 0.34) * 1.8).r,
                   texture(chipMask, vec2(p.x, p.y * 1.61 + p.z * 0.34) * 1.8).r, end);
  float chips = pits * clamp(wear * (1.25 * broad.r + 0.2) + smoothstep(0.66, 0.87, broad.r), 0.0, 0.94);
  float foot = 1.0 - smoothstep(0.003, 0.008, p.y);
  float bare = max(reserved, max(chips * onBody, foot));
  vec3 slip = vec3(0.004, 0.0045, 0.0052) * (0.56 + broad.r * 0.85 + 0.65 * wear);
  vec3 clay = vec3(1.0, 0.29, 0.041) * (0.78 + 0.29 * broad.r + 0.14 * flecks.b);
  float cavity = smoothstep(-0.19, -0.06, vJar.w);
  diffuseColor.rgb *= mix(slip, clay, bare) * mix(0.08, 1.0, cavity);
`;

let masks: CanvasTexture | undefined;
let pits: DataTexture | undefined;
export const amphora = new MeshStandardMaterial({ name: 'gallery-berlin-painter', roughness: 0.26 });

amphora.customProgramCacheKey = () => 'met-gallery-berlin-painter';
amphora.onBeforeCompile = (shader) => {
  shader.uniforms['figureInk'] = { value: masks ??= figureMasks() };
  shader.uniforms['chipMask'] = { value: pits ??= chipTile() };
  shader.uniforms['slipGrain'] = { value: grainTile() };
  shader.vertexShader = 'varying vec4 vJar;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vJar = vec4(position, dot(position.xz, normal.xz));
  `);
  shader.fragmentShader = 'varying vec4 vJar;\nuniform sampler2D figureInk, slipGrain, chipMask;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', painting)
    .replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor += 0.31 * bare + 0.15 * (broad.r - 0.5) + 0.10 * wear + 0.5 * (1.0 - cavity);
    `)
    .replace('#include <lights_physical_fragment>', `
      #include <lights_physical_fragment>
      // A weak dielectric reflection at normal incidence, still bright at grazing angles.
      material.specularColor *= 0.55;
      material.specularColorBlended = material.specularColor;
    `)
    .replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      ${exhibitLight}
      // Soft fill from the open gallery on the opposite side to the overhead lamp.
      vec3 gallery = mat3(viewMatrix) * vec3(-1.0, 0.0, 0.0);
      ${ROOM_LIGHT}
      reflectedLight.indirectDiffuse += 0.21 * roomLight * max(0.0, dot(geometryNormal, gallery)) * diffuseColor.rgb;
    `);
};
