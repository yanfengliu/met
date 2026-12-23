/**
 * The leaded glass of the Medieval Sculpture Hall's clerestory (docs/research/interior-images.md #72 and #P8): pale panes in a fine square leading, with the
 * sky behind them, in a black iron frame: a narrow light down each side and round the head, bars across, and pairs of rings between the bars. The iron and
 * the leading are painted by the shader, at a pixel's width where they are finer, so a window costs its outline alone. The glass spreads the day: like a
 * laylight (../palette.ts) it glows and lets no beam through, on its inner side; from the roofs it is dark glass.
 */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import { drawn } from '../mmw/armor-mesh.js';
import { SILL, WINDOW, WINDOW_ARC } from './medieval-dims.js';
import { patch } from './medieval-shell.js';

/** The glass's height from its sill to its arch's centre, and its half width. */
const RISE = WINDOW.y - SILL[1];
const HALF_WIDTH = WINDOW.glass;

const f = (v: number): string => v.toFixed(3);
const lines = /* glsl */ `
  varying vec2 vLight;
  // How much of the pixel a line covers that runs where d is 0 and is 2w wide.
  float ruled(float d, float w) {
    float soft = max(fwidth(d) * .7, 1e-5);
    return (1. - smoothstep(max(w - soft, 0.), w + soft, abs(d))) * min(1., w / soft);
  }
  // The iron, and the leading.
  vec2 leaded(vec2 p) {
    float out1 = p.y > ${f(RISE)} ? length(p - vec2(0., ${f(RISE)})) : abs(p.x);
    float iron = max(ruled(out1 - ${f(HALF_WIDTH - 0.03)}, .045), ruled(out1 - ${f(HALF_WIDTH - 0.3)}, .013));
    iron = max(iron, ruled(p.y - .02, .04));
    float side = step(${f(HALF_WIDTH - 0.3)}, out1);
    // Bars across the whole light, 1.85 m apart, and the side lights' own between them.
    float bay = p.y - 1.1;
    float bar = abs(fract(bay / 1.85 - .5) - .5) * 1.85;
    iron = max(iron, step(p.y, 5.7) * ruled(bar, .016));
    iron = max(iron, side * step(p.y, 5.) * ruled(abs(fract(bay / 1.85) - .5) * 1.85, .012));
    // Two rings in each field, the outer resting on the bar.
    float field = clamp(floor(bay / 1.85), 0., 2.);
    vec2 q = p - vec2(0., 1.1 + 1.85 * field + .86);
    iron = max(iron, (1. - side) * max(ruled(length(q) - .84, .015), ruled(length(q - vec2(0., .1)) - .6, .012)));
    iron = max(iron, (1. - side) * step(p.y, 1.1) * ruled(abs(p.x) - .42, .011));
    vec2 lead = abs(fract(p / vec2(.17, .215) - .5) - .5) * vec2(.17, .215);
    return vec2(iron, max(ruled(lead.x, .004), ruled(lead.y, .004)));
  }
`;

export const hallGlass = (() => {
  const material = new MeshStandardMaterial({ name: 'core.hallGlass', color: new Color('#dfe5e4'), roughness: 0.6, side: DoubleSide, emissive: new Color('#fbf0dc'), emissiveIntensity: 0.95 });
  material.userData['diffuses'] = true;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec2 vLight;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLight = uv;')}`;
    shader.fragmentShader = lines + shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 lead1 = leaded(vLight);
        float open1 = (1. - lead1.x) * (1. - .55 * lead1.y);
        diffuseColor.rgb = mix(vec3(.012), gl_FrontFacing ? diffuseColor.rgb : vec3(.05, .06, .065), open1);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= gl_FrontFacing ? open1 * (.86 + .14 * sin(31. * floor(vLight.x / .17 + .5) + 17. * floor(vLight.y / .215 + .5))) : 0.;');
  };
  material.customProgramCacheKey = () => 'met-hall-glass';
  return material;
})();

/** One window's glass in its bay's frame. */
export const windowGlass = (): BufferGeometry => drawn('hall-glass', (pen) => {
  const [w, arc] = [HALF_WIDTH + 0.02, WINDOW_ARC];
  patch(pen, 1, 1, (i, j) => [(2 * i - 1) * w, j === 0 ? SILL[1] : WINDOW.y, -WINDOW.deep], () => [0, 0, 1], (i, j) => [(2 * i - 1) * w, j * RISE]);
  patch(pen, arc, 1, (i, j) => { const a = (Math.PI * i) / arc; return [w * j * Math.cos(a), WINDOW.y + w * j * Math.sin(a), -WINDOW.deep]; }, () => [0, 0, 1],
    (i, j) => { const a = (Math.PI * i) / arc; return [w * j * Math.cos(a), RISE + w * j * Math.sin(a)]; });
});
