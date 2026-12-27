/** 10.176.37 in gallery 302. See The Met's public domain front view in docs/research/galleries.md.
 * Millimetres, +Z out of the wall. Each carved surface meets the next at the same closed outline. */
import { MeshStandardMaterial, Vector3 } from 'three';

import { grainTile } from '../finish-grain.js';
import { lazy } from '../hunt/hall-build.js';
import { MeshBuilder, type V2 } from '../lib/builder.js';
import { workLight } from './work-light.js';

export const LINTEL = 456099;
const FACE = 26, BED = 4;
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
const at = (outline: readonly V2[], z: number): Vector3[] => outline.map(([x, y]) => new Vector3(x, y, z));

const EDGE: V2[] = [
  [-485, -67], [-471, -89], [-434, -96], [-405, -108], [-319, -107], [-292, -104], [-274, -109], [-243, -105],
  [-173, -108], [-134, -104], [-89, -107], [-60, -105], [6, -112.5], [56, -110], [77, -104], [144, -103],
  [189, -109], [224, -104], [268, -106], [304, -109], [351, -107], [388, -101], [439, -96], [471, -83],
  [475, -47], [485, -29], [481, 19], [484, 57], [473, 90], [456, 94], [445, 87], [432, 103],
  [392, 106], [372, 101], [328, 106], [295, 105], [255, 109], [210, 104], [187, 107], [121, 103],
  [90, 107], [14, 112.5], [-53, 108], [-97, 109], [-135, 104], [-182, 107], [-223, 103], [-283, 107],
  [-344, 105], [-400, 109], [-422, 103], [-457, 108], [-475, 99], [-484, 72], [-480, 16], [-482, 3],
];

// Suggest the worn inscription with short groups of cuts in its four fields.
const CUTS: [number, number, number, number][] = [
  [-455, 39, -449, 11], [-445, 14, -437, 36], [-433, 34, -425, 12], [-422, 14, -417, 41],
  [-458, -12, -439, -10], [-446, -16, -449, -49], [-430, -11, -421, -39], [-417, -39, -410, -15],
  [-204, 57, -184, 62], [-192, 54, -189, 27], [-173, 60, -181, 30], [-176, 26, -160, 38],
  [-151, 59, -146, 29], [-143, 31, -133, 56], [-126, 53, -115, 38], [-116, 34, -132, 27],
  [-196, -7, -177, -2], [-185, -8, -189, -39], [-180, -40, -162, -27], [-158, -7, -154, -40],
  [-144, 0, -128, -13], [-128, -17, -137, -41], [-123, -26, -112, -8], [-199, -69, -184, -58],
  [112, 53, 130, 60], [122, 53, 120, 24], [137, 57, 142, 25], [148, 25, 158, 50],
  [168, 54, 164, 30], [169, 26, 188, 33], [189, 37, 194, 56], [111, -5, 125, -21],
  [126, -26, 120, -50], [139, -42, 144, -7], [149, -7, 164, -19], [163, -22, 149, -35],
  [177, -4, 189, -36], [194, -36, 199, -19], [176, -63, 194, -58], [405, 52, 428, 54],
  [418, 48, 417, 18], [436, 50, 444, 23], [449, 24, 456, 53], [410, -15, 422, -45],
  [426, -45, 432, -13], [440, -10, 456, -21], [456, -25, 443, -46],
];

function incisions(b: MeshBuilder): V2[][] {
  return CUTS.map(([x, y, u, v], i) => {
    const dx = u - x, dy = v - y, k = (3.8 + .9 * Math.sin(i)) / Math.hypot(dx, dy);
    const a = x + .39 * dx, c = y + .39 * dy;
    const outline: V2[] = [[x, y], [a + k * dy, c - k * dx], [u, v], [a - k * dy, c + k * dx]];
    const edge = at(outline, FACE), tip = new Vector3(a, c, 10 + 3 * Math.sin(7 * i));
    b.grid([edge, edge.map(() => tip)], { wrapU: true, flat: true });
    return outline;
  });
}

/** One flaring arm turned four times. The high flat face is bounded by a short bevel. */
function cross(b: MeshBuilder): V2[] {
  const arm: V2[] = [[14, -14], [34, -12], [63, -19], [66, -15], [65, 16], [62, 19], [33, 12]];
  const outline: V2[] = [];
  for (let i = 0; i < 4; ++i) {
    const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2);
    for (const [x, y] of arm) outline.push([x * c - y * s, y * c + x * s]);
  }
  const inset = (n: number): V2[] => outline.map(([x, y]) => [x - n * Math.sign(x), y - n * Math.sign(y)]);
  const face = inset(5);
  b.grid([at(outline, BED), at(inset(1.5), 43), at(face, 50)], { wrapU: true });
  b.planar(face, [], new Vector3(0, 0, 50), X, Y);
  return outline;
}

/** Shallow ridges meet at the heart. A deep scoop separates each pair out towards the ring. */
function flower(b: MeshBuilder, x: number): V2[] {
  const leaf: V2[] = [[10, -4], [20, -9], [32, -13], [47, -14], [60, -9], [69, 0], [58, 9], [46, 13], [29, 12], [14, 6]];
  const shape = (length: number, width: number): V2[] => Array.from({ length: 6 }, (_, i) => {
    const a = (i + .5) * Math.PI / 3 + .046 * Math.sin(x + 3 * i);
    const c = Math.cos(a), s = Math.sin(a);
    return leaf.map(([u, v]): V2 => {
      const d = 35 + (u - 35) * length;
      return [x + d * c - v * width * s, d * s + v * width * c];
    });
  }).flat();
  const outline = shape(1, 1), crest = shape(.9, .44);
  b.grid([at(outline, BED), at(shape(.97, .84), 34), at(crest, 46)], { wrapU: true, flat: true });
  b.planar(crest, [], new Vector3(0, 0, 46), X, Y);
  return outline;
}

function medallion(b: MeshBuilder, x: number): V2[] {
  const rim = (r: number): V2[] => Array.from({ length: 36 }, (_, i) => {
    const a = i * Math.PI / 18 + .03, d = r + 1.7 * Math.sin(3 * a + x) + .9 * Math.cos(8 * a);
    return [x + d * Math.cos(a), d * Math.sin(a)];
  });
  const edge = rim(x === 0 ? 98 : 94), inside = rim(73);
  const high = at(rim(85), 49);
  for (const p of high) p.z -= 3.5 * Math.sin(.055 * p.x + .1 * p.y) ** 4;
  b.grid([at(edge, FACE), at(rim(90), 41), high], { wrapU: true });
  b.grid([high, at(rim(79), 42), at(rim(76), 39), at(inside, BED)], { wrapU: true });
  b.planar(inside, [x === 0 ? cross(b) : flower(b, x)], new Vector3(0, 0, BED), X, Y);
  return edge;
}

export const lintel = lazy(() => {
  const b = new MeshBuilder();
  const front: V2[] = EDGE.map(([x, y]) => [.983 * x, .95 * y]);
  b.planar(EDGE.map(([x, y]) => [y, x]), [], new Vector3(0, 0, -50), Y, X);
  b.grid([at(EDGE, -50), at(EDGE, 10), at(front, FACE)], { wrapU: true, flat: true });
  const rims = [-310, 0, 304].map((x) => medallion(b, x));
  b.planar(front, [...rims, ...incisions(b)], new Vector3(0, 0, FACE), X, Y);
  return b.build().scale(1 / 970, 1 / 225, 1 / 100).translate(0, .5, 0);
});

/** Reuse the architectural stone grain at the scale of the chisel marks. Less light reaches the deep cuts. */
export const lintelStone = new MeshStandardMaterial({ name: 'gallery-lintel', color: '#d9c39f', roughness: .9 });
lintelStone.customProgramCacheKey = () => 'met-lintel';
lintelStone.onBeforeCompile = (shader) => {
  shader.uniforms['mineral'] = { value: grainTile() };
  const varying = 'varying vec3 vLintel;\n';
  shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vLintel = position * vec3(.97, .225, .1);');
  shader.fragmentShader = varying + 'uniform sampler2D mineral;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', /* glsl */ `{
      vec2 p = vLintel.xy + vec2(.53, .32) * vLintel.z;
      vec3 grain = texture(mineral, 3.42 * p).rgb;
      float tooth = texture(mineral, 7.8 * p).b;
      float light = smoothstep(.005, .032, vLintel.z);
      diffuseColor.rgb *= mix(vec3(.31, .25, .21), vec3(1.), light);
      diffuseColor.rgb *= 1. + dot(grain - .5, vec3(.39, -.08, .38)) + .37 * (tooth - .5);
    }`)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + workLight);
};
