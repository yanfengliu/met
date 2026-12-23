/**
 * What the Egyptian galleries' rooms are finished with: painted walls and ceilings, stone skirtings and door cases, the pale paving of the mastaba's court,
 * black lighting track, its lamps, and the light of a cove. All of it is boxes of one mesh. A box's instance colour holds its own colour's three sRGB
 * bytes, what it is, and one number for that kind of thing, as the galleries' objects pack theirs (src/model/galleries/material.ts `finishColour`).
 */
import { MeshStandardMaterial } from 'three';

import type { InstanceColour, Kit } from '../../build/types.js';
import { grainTile } from '../finish-grain.js';
import { UNIT_BOX, boxMatrix } from '../mmw/shapes.js';
import { reflects } from '../reflects.js';
import { FLOOR, FRONT } from './dims.js';

/** What a box is made of. One that shines has the square root of its light in hundredths of the page's unit for its number. */
const KIND = { paint: 0, stone: 1, paving: 2, metal: 3, glow: 4, cloth: 5, cove: 6, slate: 7, lamp: 8, blind: 9 } as const;
export type Fabric = InstanceColour;

const pack = (hex: string, kind: number, more = 0): Fabric => {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [((rgb >>> 16) * 256 + kind) / 65536, (((rgb >>> 8) & 255) * 256 + more) / 65536, (rgb & 255) / 256];
};

/** The rooms' colours, as the finishes themselves are (interior-images.md #131, #132, #134 and #135); estimates from pictures under gallery light. */
export const FABRIC = {
  /** Gallery 100 and the bays beside it: a pale yellow green. */
  wall: pack('#c9c4a4', KIND.paint),
  /** Ceilings and soffits. */
  ceiling: pack('#e6e2d6', KIND.paint),
  /** The inside of the cove over the tomb's court, and the wall over the tomb. */
  cove: pack('#efe4c4', KIND.cove, 27),
  /** Rooms farther on: walls behind the cases, their granite skirting (interior-images.md #140), and the dark green fascias and upper walls over them. */
  buff: pack('#ad9775', KIND.paint),
  base: pack('#6f655c', KIND.stone),
  fascia: pack('#4d5348', KIND.paint),
  ceilingDim: pack('#8f8c7c', KIND.paint),
  rail: pack('#8d8c80', KIND.metal),
  /** Wall cases: their pale fascias, their kerbs, the strip of lamps inside and the edges of their glass. */
  metal: pack('#a7a89f', KIND.metal),
  kerb: pack('#b5a88b', KIND.paint),
  strip: pack('#ffe9c4', KIND.glow, 90),
  glassEdge: pack('#35483d', KIND.metal),
  /** The chapel of Raemkai's room. */
  brown: pack('#4a3a2c', KIND.paint),
  dark: pack('#2f2a24', KIND.paint),
  skirting: pack('#8f8a80', KIND.stone),
  casing: pack('#a39c8d', KIND.stone),
  relief: pack('#b3a987', KIND.stone),
  /** The tomb's blocks, where a plain slab closes a crevice between them. */
  block: pack('#d3b68c', KIND.stone),
  paving: pack('#c3b594', KIND.paving),
  slate: pack('#525a55', KIND.slate),
  track: pack('#1d1c1b', KIND.metal),
  /** Lamps, each lens drawn on the underside of its box: a black can, and a trim painted with its ceiling. */
  can: pack('#1d1c1b', KIND.lamp),
  downlight: pack('#e6e2d6', KIND.lamp),
  /** Drawn blinds, bright with the day behind them. */
  blind: pack('#dcdcd2', KIND.blind, 25),
  /** The plaster of the building's other partitions (src/model/palette.ts). */
  plaster: pack('#e4dccd', KIND.paint),
  linen: pack('#b9ab8d', KIND.cloth),
} as const;

const varyings = 'varying vec3 vFabric, vFabricN;\nvarying vec3 vLamp;\n';

/**
 * The cove over the tomb's court is a quarter round, laid in flat boards and shaded as the round it stands for. Strips of lamps hidden on the walls' tops
 * wash up it: brightest at its foot, and gone within a metre and a half (interior-images.md #131 and #P2: in 2025 a warm white).
 */
export const COVE = { foot: FLOOR + FRONT.height + 0.012, radius: 1.5, x: FRONT.x + 0.4, z0: FRONT.z0 - 0.36, z1: FRONT.z1 + 0.36 } as const;
const n = (v: number): string => v.toFixed(3);
const coved = /* glsl */ `
  if (kind == 6) {
    vec3 into = vec3(${n(COVE.x - COVE.radius)}, ${n(COVE.foot)}, clamp(vFabric.z, ${n(COVE.z0 + COVE.radius)}, ${n(COVE.z1 - COVE.radius)})) - vFabric;
    into.x = min(into.x, 0.);
    into.y = min(into.y, 0.);
    if (dot(into, into) > .01) normal = normalize(mat3(viewMatrix) * into);
  }
`;

const colour = /* glsl */ `
  vec2 packed = round(vColor.rg * 65536.);
  vec2 more = mod(packed, 256.);
  vec3 srgb = vec3(floor(packed / 256.), round(vColor.b * 256.)) / 255.;
  int kind = int(more.x + .5);
  vec3 own = sRGBTransferEOTF(vec4(srgb, 1.)).rgb;
  vec3 facing = abs(vFabricN);
  vec2 at = facing.y > .5 ? vFabric.xz : vec2(facing.x > .5 ? vFabric.z : vFabric.x, vFabric.y);
  vec4 tone = texture(grain, at * .37);
  float fabricRough = .9;
  float fabricMetal = 0.;
  float shine = more.y * more.y * .0001;
  float fabricGlow = kind == 4 ? shine : 0.;
  if (kind == 0) {
    own *= 1. + .05 * (tone.r - .5) + .05 * (texture(grain, at * 2.3).b - .5);
  } else if (kind == 1) {
    vec4 flecks = texture(grain, at * 1.9);
    float seam = abs(fract(at.x / 1.22) - .5) * 1.22;
    float edge = max(.0015, fwidth(at.x));
    own *= .86 + .36 * tone.r + .3 * (flecks.b - .5);
    if (facing.y < .5) own *= 1. - .5 * (1. - smoothstep(.0015, .0015 + edge, .61 - seam)) * min(1., .003 / edge);
    fabricRough = .55;
  } else if (kind == 2) {
    // Slabs of about a metre by six tenths, in courses across the way in, each a little different.
    vec2 q = at / vec2(.62, 1.02);
    q.y += .5 * mod(floor(q.x), 2.);
    vec2 slab = floor(q);
    float seed = fract(sin(dot(slab, vec2(12.99, 78.23))) * 4375.5);
    vec2 d = (.5 - abs(fract(q) - .5)) * vec2(.62, 1.02);
    float line = min(d.x, d.y), wide = max(.002, fwidth(at.x) + fwidth(at.y));
    own *= (.9 + .16 * seed + .24 * (tone.r - .5) + .16 * (texture(grain, at * 1.7 + seed).b - .5));
    own *= 1. - .5 * (1. - smoothstep(.002, .002 + wide, line)) * min(1., .006 / wide);
    fabricRough = .62;
  } else if (kind == 3) {
    fabricRough = .42;
    fabricMetal = .3;
  } else if (kind == 5) {
    own *= .9 + .2 * texture(grain, at * 6.).b;
  } else if (kind == 7) {
    own *= .8 + .4 * tone.r + .35 * (texture(grain, at * vec2(1.1, 3.4)).r - .5);
    fabricRough = .42;
  } else if (kind == 8) {
    float out_ = vLamp.z < 0. ? length(vLamp.xy) : 1.;
    if (out_ < .3) {
      own = vec3(1., .87, .64);
      fabricGlow = 1.2;
    } else if (out_ < .42) own = vec3(.012);
    fabricRough = .45;
  } else if (kind == 9) {
    // Slats two inches apart, the shadow of the window's bars and of the arch it ends in, and more light from the sky than from the street.
    float x = vLamp.x * 2.94, y = vFabric.y;
    float slat = y / .05, seen = 1. - smoothstep(.3, .8, fwidth(slat));
    float slats = 1. - .3 * seen * smoothstep(.2, .5, abs(fract(slat) - .5)) - .1 * (1. - seen);
    float bars = max(1. - smoothstep(.02, .055, abs(abs(x) - .46)), 1. - smoothstep(.02, .055, abs(fract((y - .2) / 1.18) - .5) * 1.18));
    float reach = y > 10.35 ? length(vec2(x, y - 10.35)) : abs(x);
    fabricGlow = shine * slats * (1. - .3 * bars) * mix(.34, 1., 1. - smoothstep(1.27, 1.4, reach)) * mix(.82, 1.12, clamp((y - 5.8) / 6., 0., 1.));
    own *= slats;
  } else if (kind == 6) {
    float up = max(0., vFabric.y - ${n(COVE.foot)});
    fabricGlow = shine * (exp(-up / .3) + .22 * exp(-up / .8));
    own *= vec3(1.04, 1., .9);
  }
  diffuseColor.rgb = own;
`;

export const fabric = new MeshStandardMaterial({ name: 'egypt-fabric', color: 0xffffff });
fabric.customProgramCacheKey = () => 'met-egypt-fabric';
fabric.onBeforeCompile = (shader) => {
  shader.uniforms['grain'] = { value: grainTile() };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 fabricPlace = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      fabricPlace = instanceMatrix * fabricPlace;
    #endif
    vFabric = (modelMatrix * fabricPlace).xyz;
    vFabricN = inverseTransformDirection(transformedNormal, viewMatrix);
    // A lamp looks along its box's own down.
    vLamp = vec3(position.xz, normal.y < -.5 ? -1. : 1.);`);
  shader.fragmentShader = varyings + 'uniform sampler2D grain;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', colour)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fabricRough;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fabricMetal;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + coved)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += own * fabricGlow;');
};
const linear = (byte: number): number => (byte <= 10 ? byte / 3294.6 : ((byte / 255 + 0.055) / 1.055) ** 2.4);
reflects(fabric, ([r, g, b]) => [linear(Math.floor((r * 65536) / 256)), linear(Math.floor((g * 65536) / 256)), linear(Math.round(b * 256))]);

/** A box of `what` from one corner to the other. */
export function put(kit: Kit, what: Fabric, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
  kit.add(UNIT_BOX, fabric, boxMatrix(x0, y0, z0, x1, y1, z1), what);
}
