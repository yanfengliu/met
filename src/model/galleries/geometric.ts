/**
 * The great Geometric kraters that stood over graves in Athens (14.130.14, 14.130.15 and 34.11.2): a deep bowl on a tall flaring foot, two pairs of looped
 * handles, and bands of brown-black slip on orange clay: a meander, mourners, chariots and shield bearers, dotted and plain lines. The profile and the heights of the
 * bands are measured on a photograph of 14.130.14 (docs/research/interior-images.md #124); the figures are drawn by the shader in the shapes seen there.
 */
import { MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import { exhibitLight } from '../collection/exhibit-light.js';
import { grainTile } from '../finish-grain.js';
import { MeshBuilder, lathe, sweep } from '../lib/index.js';
import type { V2, V3 } from '../lib/index.js';
import { reflects } from '../reflects.js';

export const GEOMETRIC_KRATERS: ReadonlySet<number> = new Set([248904, 248905, 253422]);

/** Radius over the greatest radius, and height over the whole height. */
const PROFILE: readonly V2[] = [
  [0, 0], [0.49, 0], [0.485, 0.02], [0.41, 0.06], [0.355, 0.11], [0.335, 0.17], [0.335, 0.25], [0.355, 0.295], [0.45, 0.345], [0.6, 0.405], [0.75, 0.47],
  [0.87, 0.54], [0.955, 0.62], [0.99, 0.7], [0.995, 0.76], [0.96, 0.835], [0.9, 0.88], [0.855, 0.895], [0.845, 0.94], [0.86, 0.985], [0.875, 0.993], [0.865, 1],
  [0.83, 1], [0.8, 0.98], [0.8, 0.9], [0.9, 0.8], [0.9, 0.68], [0.7, 0.49], [0.4, 0.38], [0, 0.35],
];

/** One loop of a handle: up from the shoulder and round to the shoulder again, standing off the bowl on the side `turn`. */
function loop(b: MeshBuilder, turn: number): void {
  const section: V2[] = Array.from({ length: 6 }, (_, i) => [0.017 * Math.cos((i * Math.PI) / 3), 0.012 * Math.sin((i * Math.PI) / 3)]);
  const path: V3[] = Array.from({ length: 8 }, (_, i) => {
    const t = Math.PI * (i / 7);
    const a = turn + 0.3 * Math.cos(t), r = 0.466 + 0.026 * Math.sin(t);
    return [r * Math.cos(a), 0.745 + 0.13 * Math.sin(t), r * Math.sin(a)];
  });
  b.append(sweep({ closed: true, points: section }, path, { up: [Math.cos(turn), 0, Math.sin(turn)], profileCreaseDeg: 110, pathCreaseDeg: 95 }));
}

export function geometricKrater(): BufferGeometry {
  const b = new MeshBuilder();
  b.append(lathe({ closed: false, points: PROFILE.map(([r, y]): V2 => [r / 2, y]) }, { segments: 40 }));
  for (const side of [0, Math.PI]) for (const s of [-1, 1]) loop(b, side + 0.36 * s);
  const form = b.build();
  const box = form.boundingBox;
  if (box === null) throw new Error('No bounds for the Geometric krater.');
  return form.scale(1 / (box.max.x - box.min.x), 1 / box.max.y, 1 / (box.max.z - box.min.z));
}

const painting = /* glsl */ `
  float high = vPot.y;
  float around = atan(vPot.z, vPot.x) / 6.2831853 + .5;
  // The seam of the angle would show as a line of the coarsest grain: the finer of two readings has no jump.
  vec2 span = vec2(min(fwidth(around), fwidth(fract(around + .5))), fwidth(high));
  vec4 worn = texture(potGrain, vec2(around * 3., high * 1.4));
  float slip = 0.;
  #define BAND(a, b) (smoothstep(a - span.y, a + span.y, high) * (1. - smoothstep(b - span.y, b + span.y, high)))
  #define LINE(a) (min(1., .006 / max(span.y, .006)) * (1. - smoothstep(.0028, .0028 + span.y, abs(high - (a)))))
  slip = max(slip, BAND(.984, 1.1));
  // Meander.
  {
    vec2 p = vec2(around * 26., (high - .905) / .072);
    vec2 w = vec2(span.x * 26., span.y / .072);
    float x = fract(p.x), y = p.y;
    float key = max(max(step(.72, y) * step(x, .78), step(y, .28) * step(.22, x)), max(step(x, .22) * step(.28, y), step(.6, x) * step(x, .82) * step(.28, y)));
    slip = max(slip, BAND(.908, .974) * mix(key, .5, smoothstep(.15, .5, max(w.x, w.y))));
  }
  slip = max(slip, max(LINE(.901), max(LINE(.893), LINE(.858))));
  // Zigzag, and its fellow on the foot.
  {
    bool foot = high < .5;
    float tall = foot ? .04 : .026;
    float mid = foot ? .208 : .875;
    float n = foot ? 22. : 40.;
    float y = (high - mid) / tall;
    float z = abs(abs(fract(around * n) - .5) * 2. - .5 - y * .9);
    float w = span.x * n * 2. + span.y / tall;
    slip = max(slip, step(abs(y), .5) * mix(1. - smoothstep(.13 - w, .13 + w, z), .3, smoothstep(.2, .7, w)));
  }
  // Mourners with their arms to their heads.
  if (high > .742 && high < .853) {
    float n = 34.;
    vec2 p = vec2((fract(around * n) - .5) * 1.05, (high - .745) / .104);
    float w = max(span.x * n, span.y / .104) * .7;
    float legs = max(abs(abs(p.x) - .07 - .05 * smoothstep(.5, .0, p.y)) - .055 - .05 * exp(-32. * (p.y - .36) * (p.y - .36)), max(-p.y, p.y - .52));
    float chest = max(abs(p.x) - .02 - 1.02 * (p.y - .5), max(.5 - p.y, p.y - .78));
    float crown = length((p - vec2(0., .89)) * vec2(1., 1.2)) - .075;
    float arms = max(abs(abs(p.x) + (p.y - .78) * 1.45 - .29) - .035, max(.77 - p.y, p.y - .97));
    float man = min(min(legs, chest), min(crown, arms));
    slip = max(slip, mix(1. - smoothstep(-w, w, man), .3, smoothstep(.25, .8, w * 2.)));
  }
  slip = max(slip, max(max(LINE(.738), LINE(.729)), max(LINE(.703), LINE(.694))));
  // Chariot horses by turns with the bearers of hourglass shields.
  if (high > .572 && high < .69) {
    float n = 13.;
    float cell = around * n;
    vec2 p = vec2((fract(cell) - .5) * 2.2, (high - .575) / .11);
    float w = max(span.x * n * 2.2, span.y / .11) * .7;
    float body;
    if (p.x < .32) {
      vec2 q = p + vec2(.42, 0.);
      float trunk = length((q - vec2(0., .5)) * vec2(.52, 1.9)) - .2;
      float neck = max(abs(q.x - .3 - .32 * (q.y - .55)) - .07 + .03 * q.y, max(.5 - q.y, q.y - .93));
      float nose = length((q - vec2(.52, .86)) * vec2(.6, 1.5)) - .075;
      float legs = max(min(min(abs(q.x + .32), abs(q.x + .22)), min(abs(q.x - .25), abs(q.x - .36))) - .028, max(-q.y, q.y - .5));
      float tail = max(abs(q.x + .42 + .1 * (q.y - .3)) - .02, max(.12 - q.y, q.y - .55));
      body = min(min(trunk, neck), min(min(nose, legs), tail));
    } else {
      vec2 q = p - vec2(.72, 0.);
      float shield = max(abs(q.x) - .11 - 1.05 * abs(q.y - .52) , max(.24 - q.y, q.y - .8));
      shield = max(shield, length((q - vec2(0., .52)) * vec2(.86, 1.)) - .3);
      float legs = max(abs(abs(q.x) - .07) - .035, max(-q.y, q.y - .3));
      body = min(min(shield, legs), length(q - vec2(0., .9)) - .07);
    }
    slip = max(slip, mix(1. - smoothstep(-w, w, body), .33, smoothstep(.25, .8, w * 2.)));
  }
  slip = max(slip, max(max(LINE(.566), LINE(.557)), max(LINE(.53), LINE(.521))));
  // The rows of dots between their lines.
  {
    float y = high > .6 ? (high - .716) / .013 : (high - .5435) / .013;
    float n = 90.;
    float d = length(vec2((fract(around * n) - .5) * 1.6, y * .5));
    float w = span.x * n + span.y / .013;
    slip = max(slip, step(abs(y), .8) * mix(1. - smoothstep(.2, .3 + w, d), .25, smoothstep(.4, 1.2, w)));
  }
  slip = max(slip, max(LINE(.505), max(LINE(.492), LINE(.479))));
  slip = max(slip, BAND(.415, .468));
  slip = max(slip, max(LINE(.406), LINE(.396)));
  slip = max(slip, BAND(.24, .387) * (1. - .9 * max(LINE(.282), max(LINE(.271), LINE(.26)))));
  slip = max(slip, BAND(.068, .178));
  slip = max(slip, max(LINE(.06), step(high, .046) * step(.004, high) * step(abs(fract(around * 44.) - .5) * 2., 1. - (high - .004) / .042)));
  // The handles are banded slip too. The slip has flaked and burnt brown in places.
  slip = mix(slip, step(.45, fract(high * 34.)), smoothstep(.496, .5, length(vPot.xz)) * step(.74, high));
  float loss = smoothstep(.6, .8, texture(potGrain, vec2(around * 2.3 + .4, high * 1.9)).r) * (.35 + .5 * worn.b);
  slip *= 1. - loss;
  vec3 clay = vec3(.56, .27, .1) * (.82 + .36 * worn.r) * (1. - .12 * worn.b);
  vec3 dark = mix(vec3(.018, .012, .009), vec3(.09, .03, .012), smoothstep(.45, .75, worn.r));
  float inside = step(vPotNormal, -.02) * step(.36, high);
  diffuseColor.rgb = mix(clay, dark, slip) * mix(1., .4, inside);
`;

let once: MeshStandardMaterial | undefined;
export function geometricClay(): MeshStandardMaterial {
  if (once) return once;
  const material = reflects(new MeshStandardMaterial({ name: 'gallery-geometric-krater', roughness: 0.72 }), [0.3, 0.145, 0.055]);
  material.customProgramCacheKey = () => 'met-gallery-geometric';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['potGrain'] = { value: grainTile() };
    shader.vertexShader = 'varying vec3 vPot; varying float vPotNormal;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPot = position; vPotNormal = dot(position.xz, normal.xz);`);
    shader.fragmentShader = 'varying vec3 vPot; varying float vPotNormal; uniform sampler2D potGrain;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', painting)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor -= .2 * slip;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${exhibitLight}`);
  };
  once = material;
  return material;
}
