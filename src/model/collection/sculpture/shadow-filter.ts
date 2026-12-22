import { ShaderChunk } from 'three';

/** A stationary tent over the sun's shadow map for the close-ups. Rotating
 * a coarse kernel from pixel to pixel speckled polished metal, especially
 * at grazing angles in the court. The sun's penumbra is three texels wide
 * on either side. Across the texel centres the weights are 1,2,3,4,3,2,1.
 * Linear interpolation between neighbouring tents gives eight weights.
 * Pair adjacent taps using hardware PCF, four reads per axis. */
const tent = /* glsl */ `
    vec2 grid = shadowCoord.xy * shadowMapSize - .5;
    vec2 f = fract(grid);
    vec2 base = floor(grid) + .5;
    vec2 weight[4];
    weight[0] = 3. - 2. * f;
    weight[1] = 7. - 2. * f;
    weight[2] = 5. + 2. * f;
    weight[3] = 1. + 2. * f;
    vec2 point[4];
    point[0] = base - 3. + (2. - f) / weight[0];
    point[1] = base - 1. + (4. - f) / weight[1];
    point[2] = base + 1. + (2. + f) / weight[2];
    point[3] = base + 3. + f / weight[3];
    shadow = 0.;
    for (int j = 0; j < 4; ++j) {
      for (int i = 0; i < 4; ++i) {
        vec2 uv = vec2(point[i].x, point[j].y) / shadowMapSize;
        shadow += weight[i].x * weight[j].y * texture(shadowMap, vec3(uv, shadowCoord.z));
      }
    }
    shadow *= 1. / 256.;
`;

export function sculptureShadow(shader: { fragmentShader: string }): void {
  const chunk = ShaderChunk.shadowmap_pars_fragment;
  const first = chunk.indexOf('vec2 texelSize =', chunk.indexOf('float getShadow( sampler2DShadow'));
  const end = chunk.indexOf('}', first);
  const name = '#include <shadowmap_pars_fragment>';
  if (first < 0 || end < 0 || !chunk.slice(first, end).includes('vogelDiskSample') || !shader.fragmentShader.includes(name)) {
    throw new Error('The three.js directional shadow filter changed');
  }
  shader.fragmentShader = shader.fragmentShader.replace(name, () => chunk.slice(0, first) + tent + chunk.slice(end));
}
