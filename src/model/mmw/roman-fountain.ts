/**
 * The fountain at the middle of the Roman court, a shallow bowl of near-black polished stone on a turned foot, and its low bubbling jet. Outline by eye from
 * two photographs (docs/research/interior-images.md #117 and #118), with the bowl as wide as the floor map's circle and the rim at the height of a visitor's hip.
 */
import { Color, CylinderGeometry, Float32BufferAttribute, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { latheInto } from '../lib/sweep.js';
import { MeshBuilder } from '../lib/index.js';
import type { V2 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { reflects } from '../reflects.js';
import { Painted, TONE } from './roman-paint.js';
import { FOUNTAIN } from './roman-plan.js';

const R = FOUNTAIN.radius;
const WATER = 0.795;
/** The foot, the bowl's underside, the rolled rim and the inside. */
const BOWL: readonly V2[] = [
  [0, 0.12], [0.45, 0.12], [0.478, 0.15], [0.45, 0.19], [0.36, 0.205], [0.3, 0.25], [0.265, 0.32], [0.275, 0.4], [0.35, 0.455], [0.4, 0.47], [0.4, 0.5],
  [0.58, 0.525], [0.86, 0.57], [1.12, 0.645], [1.29, 0.73], [R - 0.05, 0.8], [R - 0.005, 0.825], [R + 0.01, 0.86], [R - 0.01, 0.89], [R - 0.055, 0.9], [R - 0.1, 0.88],
  [1.24, 0.81], [1.04, 0.71], [0.72, 0.635], [0.3, 0.605], [0, 0.6],
];

/** The bowl and its square plinth. Origin on the floor under its middle. */
export function fountainStone(): BufferGeometry {
  return cached('roman-fountain-stone', {}, () => {
    const paint = new Painted();
    latheInto(paint.b, { points: BOWL, closed: false }, { segments: 56, profileCreaseDeg: 50 });
    paint.as(TONE.blackStone, 'polished');
    paint.box(TONE.blackStone, 'polished', -0.5, 0, -0.5, 0.5, 0.12, 0.5);
    return paint.build();
  });
}

/** Water: a dark sheet over the bowl's black stone, with visitors' coins on the bottom, most of them under the jet, and the jet's white boil. */
export const romanWater = ((): MeshStandardMaterial => {
  const material = new MeshStandardMaterial({ name: 'romanCourtWater', color: new Color('#ffffff'), roughness: 0.07, metalness: 0, vertexColors: true });
  material.customProgramCacheKey = () => 'met-roman-water';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vBowl;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBowl = vec3(position.xz, uv.x);')}`;
    shader.fragmentShader = `varying vec3 vBowl;\n${shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        if (vBowl.z > .5) {
          vec2 cell = floor(vBowl.xy / .031);
          vec3 a = fract(sin(vec3(dot(cell, vec2(12.99, 78.23)), dot(cell, vec2(39.35, 11.14)), dot(cell, vec2(73.16, 52.24)))) * 4375.85);
          vec2 d = fract(vBowl.xy / .031) - .5 - .2 * (a.xy - .5);
          float thrown = 1. - smoothstep(.2, 1.15, length(vBowl.xy));
          float edge = max(fwidth(d.x), fwidth(d.y));
          float coin = step(1. - .75 * thrown, a.z) * (1. - smoothstep(.31 - edge, .31 + edge, length(d)));
          diffuseColor.rgb = mix(diffuseColor.rgb, a.x < .6 ? vec3(.19, .085, .04) : vec3(.24, .23, .2), coin);
        }`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        if (vBowl.z > .5) {
          // Rings that run out from the jet, dying away to the rim.
          float r = length(vBowl.xy);
          vec2 out2 = vBowl.xy / max(r, 1e-3) * .05 * sin(r * 46. - 2. * sin(3. * atan(vBowl.y, vBowl.x))) * exp(-1.7 * r);
          normal = normalize(normal + (viewMatrix * vec4(out2.x, 0., out2.y, 0.)).xyz);
        }`)}`;
  };
  return reflects(material, [0.03, 0.029, 0.027]);
})();

/** The sheet of water and, at its middle, the low boil the jet throws up, a lump of white water a hand and a half high. */
export function fountainWater(): BufferGeometry {
  return cached('roman-fountain-water', {}, () => {
    const b = new MeshBuilder();
    b.append(new CylinderGeometry(1.21, 1.21, 0.012, 48), new Matrix4().makeTranslation(0, WATER - 0.006, 0));
    const sheet = b.vertexCount;
    const sides = 22;
    const outline: readonly V2[] = [[0.24, -0.004], [0.225, 0.012], [0.15, 0.02], [0.1, 0.05], [0.074, 0.105], [0.064, 0.16], [0.052, 0.205], [0.03, 0.232]];
    const rows = outline.map(([r, y], j) => Array.from({ length: sides }, (_, i) => {
      const a = (2 * Math.PI * i) / sides;
      // Lumps, more of them the higher the water is thrown.
      const lump = 1 + (0.1 + 0.03 * j) * Math.sin(3 * a + 1.7 * j) * Math.cos(5 * a - 2.3 * j) + 0.07 * Math.sin(8 * a + 4.1 * j);
      return new Vector3(r * lump * Math.cos(a), WATER + y * (1 + 0.1 * Math.sin(2 * a + j)), -r * lump * Math.sin(a));
    }));
    b.grid(rows, { wrapU: true });
    const crest = new Vector3(0.004, WATER + 0.25, 0);
    const last = rows.at(-1) ?? [];
    last.forEach((p, i) => { b.polygon([crest, p, last[(i + 1) % sides] ?? p]); });
    const first = rows[0] ?? [];
    b.polygon([...first].reverse());
    const geometry = b.build();
    const position = geometry.getAttribute('position');
    const colour = new Float32Array(position.count * 3);
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i += 1) {
      const up = Math.min(1, Math.max(0, (position.getY(i) - WATER - 0.004) / 0.06));
      const white = i < sheet ? 0 : 0.12 + 0.5 * up;
      colour.set(i < sheet ? [0.017, 0.02, 0.02] : [0.9 * white, 0.97 * white, white], i * 3);
      uv[i * 2] = i < sheet ? 1 : 0;
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colour, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    return geometry;
  });
}
