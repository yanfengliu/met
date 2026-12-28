/**
 * Surface details in world metres. See docs/research/interior-images.md #P1, #P4, #P6, #33 and #42
 * for the hall, sandstone, marble, court paving and deep blue gallery. See exterior-images.md #2 and #5
 * for the limestone and planting. Joint spacing, stone veining and the flooring patterns are estimates.
 * A material takes one finish, including on all its instances. No changes to the mesh or its groups.
 */
import type { MeshStandardMaterial } from 'three';

import { grainTile, terrazzoTile } from './finish-grain.js';
import { graniteGrain, indoorAshlar, stoneRamp, weatheredAshlar, weatheredGranite, weatherFunctions } from './finish-weather.js';
import { pressedBrick } from './pressed-brick.js';
import { textureUniform } from './texture-uniform.js';

/**
 * Marks a uv that carries soot: carved stone (src/model/hunt/carve.ts) stores SOOT_MARK less its soot, 0 to 1, in uv.x, and in uv.y which joints may be
 * drawn across it. No finish here reads uv for anything else, and no ordinary uv comes near the mark, so a geometry without it, or without any uv,
 * reads as clean, coursed stone.
 */
export const SOOT_MARK = -64;

const varying = /* glsl */ `
  varying vec3 vBuildingPosition;
  varying vec3 vBuildingNormal;
  varying vec2 vCarving;
  flat varying float vBlock;
`;

const coordinates = /* glsl */ `
  vec4 buildingLocal = vec4(transformed, 1.);
  vBlock = 0.;
  #ifdef USE_INSTANCING
    buildingLocal = instanceMatrix * buildingLocal;
    vBlock = fract(dot(instanceMatrix[3].xyz, vec3(.4357, 2.0783, .6571))) - .5;
  #endif
  vBuildingPosition = (modelMatrix * buildingLocal).xyz;
  vBuildingNormal = inverseTransformDirection(transformedNormal, viewMatrix);
  vCarving = uv.x < ${String(SOOT_MARK / 2)}. ? vec2(clamp(${String(SOOT_MARK)}. - uv.x, 0., 1.), uv.y) : vec2(0.);
`;

const functions = /* glsl */ `
  uniform sampler2D finishGrain;
  uniform int finishKind;

  float stoneSeed(vec2 block) {
    vec3 q = fract(block.xyx * vec3(.1031, .103, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  // Keep sub-pixel joints proportional to their screen coverage. Width is a half-width
  // in metres. Pass the derivatives of the continuous coordinates before the bond offset.
  vec2 jointCover(vec2 q, vec2 size, vec2 footprint, float width) {
    vec2 d = abs(fract(q - .5) - .5) * size;
    vec2 aa = max(footprint * .6, vec2(.0001));
    return (1. - smoothstep(max(vec2(0.), width - aa), width + aa, d)) * min(vec2(1.), width / aa);
  }
  float joint(vec2 q, vec2 size, vec2 footprint, float width) {
    vec2 cover = jointCover(q, size, footprint, width);
    return max(cover.x, cover.y);
  }

  /** A terrazzo floor against its own colour: each chip its tone, ivory to straw, under clouds of wear. */
  vec3 terrazzoGround(vec4 grain) {
    return (.985 + .17 * (grain.r - .5)) * 2. * grain.g * mix(vec3(1.02, 1.005, 1.1), vec3(.99, .985, .8), grain.b);
  }
`;

const setup = /* glsl */ `
  vec3 p = vBuildingPosition;
  vec3 axis = abs(normalize(vBuildingNormal));
  vec2 uv = axis.y > .65 ? p.xz : vec2(axis.x > axis.z ? p.z : p.x, p.y);
  vec2 footprint = fwidth(uv);
  float pitch = max(footprint.x, footprint.y);
  vec4 grain = texture(finishGrain, uv * .54);
  float cloud = grain.r - .5;
  float fleck = grain.b - .5;
  float polish = 0.;
`;

/** Dress broad vertical faces. Curved column shafts and small mouldings keep their unbroken profiles. */
const courses = /* glsl */ `
  float vertical = 1. - smoothstep(.001, .02, axis.y);
  float flatWall = smoothstep(.9998, 1., max(axis.x, axis.z));
  vec2 q = uv / blockSize;
  q.x += .5 * mod(floor(q.y), 2.);
  float near = 1. - smoothstep(.15, .6, pitch / blockSize.y);
  float joints = joint(q, blockSize, footprint, jointWidth);
  float stone = stoneSeed(floor(q)) - .5;
  diffuseColor.rgb *= 1. + cloud * .15 + fleck * .16
    + near * vertical * flatWall * (stone * spread + joints * mortar);
`;

const finish = {
  ashlar: weatheredAshlar,
  brick: `vec2 blockSize = vec2(.224, .077); float jointWidth = .004; float spread = .29; float mortar = .67;` + courses,
  plaster: /* glsl */ `
    diffuseColor.rgb *= 1. + .054 * cloud + .08 * fleck;
  `,
  // At Dendur (#P4), both the paving and the wall blocks are separate pieces.
  // Follow the bedding of the stone and vary the blocks without drawing a second grid.
  sandstone: /* glsl */ `
    float strata = texture(finishGrain, uv * vec2(.22, 1.24)).r - .5;
    diffuseColor.rgb *= 1. + .28 * cloud + .31 * fleck + .14 * strata + vBlock * vec3(.36, .4, .46);
  `,
  foliage: /* glsl */ `
    // Fade each projection as it turns edge-on. Fixed oblique projections stretched
    // the grain into long stripes on the underside of a canopy.
    vec3 weights = axis * axis;
    vec3 q = p * .27;
    vec4 leaves = weights.x * texture(finishGrain, q.yz)
                + weights.y * texture(finishGrain, q.zx)
                + weights.z * texture(finishGrain, q.xy);
    float shade = 1.9 * (leaves.r - .5) + .95 * (leaves.b - .5);
    float tips = smoothstep(.08, .39, shade);
    diffuseColor.rgb *= clamp(.86 + shade + tips * vec3(.52, .32, .16), .17, 2.3);
    polish = -.14 * tips;
  `,
  granite: weatheredGranite,
  paving: /* glsl */ `
    vec2 size = vec2(1.2, .8);
    vec2 tile = uv / size;
    float seam = joint(tile, size, footprint, .0045);
    float tint = stoneSeed(floor(tile)) - .5;
    float floorMask = smoothstep(.97, 1., axis.y) * (1. - smoothstep(.08, .5, pitch));
    diffuseColor.rgb *= 1. + .2 * cloud + .25 * fleck + floorMask * (vec3(.19, .24, .32) * tint - .51 * seam);
    polish = .09 * cloud + .17 * floorMask * seam;
  `,
  terrazzo: /* glsl */ `
    // Its grain is a tile of its own, broken marble in cement (./terrazzo.ts).
    diffuseColor.rgb *= terrazzoGround(grain);
    polish = .1 + .06 * cloud - .3 * (grain.g - .5);
  `,
  // White marble on the square pier and turned adapter. The slab edges
  // are in the profile, so no tile joints should cross the shaft.
  statuary: /* glsl */ `
    vec2 q = mat2(.73, .49, -.52, .83) * uv;
    vec4 field = texture(finishGrain, q * .55);
    vec4 detail = texture(finishGrain, q * 2.81 + .29);
    float silk = field.g * (.15 + .85 * field.r);
    float stain = max(0., detail.g - .35) * smoothstep(.36, .8, field.r);
    float milk = .067 * (field.r - .5) + .053 * cloud + .041 * (detail.r - .5) + .044 * fleck;
    diffuseColor.rgb *= 1. + milk - vec3(.087, .108, .14) * silk
        - vec3(.085, .126, .161) * stain;
    polish = .026 * cloud + .047 * silk + .008 * fleck;
  `,
  // The recuperated facade is built of broad, greyed coursed blocks.
  // Mouldings, returns and shafts keep a finer uninterrupted grain.
  bank: /* glsl */ `
    vec2 unit = vec2(1.14, .46);
    vec2 q = (uv - vec2(.28, .18)) / unit;
    q.x += .5 * mod(floor(q.y), 2.);
    float salt = stoneSeed(floor(q));
    float jointCover = joint(q, unit, footprint, .0047);
    float wall = smoothstep(.9998, 1., axis.x) * (1. - smoothstep(.075, .6, pitch));
    vec2 cut = mat2(.45, .077, -.31, .51) * uv;
    vec4 field = textureGrad(finishGrain, cut + vec2(.83, 1.17) * salt, dFdx(cut), dFdy(cut));
    float veil = field.g * (.22 + .8 * field.r);
    diffuseColor.rgb *= 1. + .138 * cloud + .082 * fleck + .126 * (field.r - .5)
      - .118 * veil + wall * (.117 * (salt - .5) - .53 * jointCover);
    polish = .07 * cloud + .18 * jointCover * wall + .04 * veil;
  `,
  marble: /* glsl */ `
    vec2 size = vec2(1.02, 1.02);
    vec2 tile = uv / size;
    float t = stoneSeed(floor(tile));
    float seam = joint(tile, size, footprint, .003);
    vec2 q = vec2(uv.x + .35 * uv.y, uv.y - .19 * uv.x) * .36;
    vec4 mineral = textureGrad(finishGrain, q + vec2(t, t * 3.), dFdx(q), dFdy(q));
    float fade = 1. - smoothstep(.1, .45, pitch);
    float vein = mineral.g - .094;
    diffuseColor.rgb *= 1. + .33 * (mineral.r - .5) + .23 * fleck + .88 * vein
                       + fade * (.12 * (t - .5) - .58 * seam);
    polish = .075 * (mineral.r - .5) + .18 * seam;
  `,
  parquet: /* glsl */ `
    // Five board widths per stave. In diagonal coordinates each band alternates direction.
    // Move the origin to the short end of each board before sampling its grain.
    vec2 q = mat2(.70710678, -.70710678, .70710678, .70710678) * uv / .115;
    vec2 cell = floor(q);
    float phase = mod(cell.x - cell.y, 10.);
    bool across = phase < 5.;
    vec2 origin = across ? cell - vec2(phase, 0.) : cell - vec2(0., 9. - phase);
    vec2 local = q - origin;
    vec2 st = across ? local : local.yx;
    vec2 dx = dFdx(q), dy = dFdy(q);
    vec2 unit = vec2(.14, .36);
    float seed = stoneSeed(origin);
    vec2 grainUV = st * unit + vec2(seed * 5., seed * 1.6);
    float fibre = textureGrad(finishGrain, grainUV, (across ? dx : dx.yx) * unit, (across ? dy : dy.yx) * unit).a;
    vec2 size = vec2(5., 1.);
    vec2 aa = abs(dx) + abs(dy);
    float seam = joint(st / size, size, across ? aa : aa.yx, .0095);
    float fade = smoothstep(.98, 1., vBuildingNormal.y) * (1. - smoothstep(.025, .18, pitch));
    float tone = .42 * (seed - .5) + .58 * (fibre - .5);
    diffuseColor.rgb *= 1. + .14 * cloud + fade * (tone * vec3(.84, 1., 1.12) - .52 * seam);
    polish = fade * (.13 * tone + .25 * seam);
  `,
  boards: /* glsl */ `
    // Boards a seventh of a metre wide along x on the floor's plane, twelve widths long, each row's ends offset; sloped faces carry them too.
    vec2 q = uv / .14;
    float row = floor(q.y);
    q.x += 12. * stoneSeed(vec2(row, 7.));
    vec2 cell = vec2(floor(q.x / 12.), row);
    vec2 st = vec2(q.x - 12. * cell.x, q.y - row);
    vec2 dx = dFdx(q), dy = dFdy(q);
    vec2 unit = vec2(.14, .36);
    float seed = stoneSeed(cell);
    float fibre = textureGrad(finishGrain, st * unit + vec2(seed * 5., seed * 1.6), dx * unit, dy * unit).a;
    vec2 size = vec2(12., 1.);
    float seam = joint(st / size, size, abs(dx) + abs(dy), .0095);
    float fade = 1. - smoothstep(.025, .18, pitch);
    float tone = .2 * (seed - .5) + .5 * (fibre - .5);
    diffuseColor.rgb *= 1. + .1 * cloud + fade * (tone * vec3(.84, 1., 1.12) - .52 * seam);
    polish = fade * (.13 * tone + .25 * seam);
  `,
  // The first building's smooth face brick, on upright faces (pressed-brick.ts).
  pressed: `if (axis.y < .65) diffuseColor.rgb *= pressedBrick(uv, dFdx(uv), dFdy(uv));`,
  indoorAshlar,
} as const;

export type Finish = keyof typeof finish;

// A uniform per material lets the GPU compile the scene's lighting loop once for all
// the finishes of a program. It is constant across a draw, including across derivative groups.
const kinds = Object.keys(finish) as Finish[];
/** The two stones that carry the front's weather. It takes half as long again to link, so they have a program of their own and no other stone waits for it. */
const WEATHERED: readonly Finish[] = ['ashlar', 'granite'];
const chooseAmong = (names: readonly Finish[]): string => names.map((name) => `if (finishKind == ${String(kinds.indexOf(name))}) {\n${finish[name]}\n}`).join(' else ');
const weathered = { key: 'met-surface-weathered', functions: functions + weatherFunctions, choose: chooseAmong(WEATHERED) };
const sheltered = { key: 'met-surface-indoors', functions: functions + stoneRamp, choose: chooseAmong(['indoorAshlar']) };
const plain = { key: 'met-surface', functions: functions + pressedBrick('finishGrain'), choose: chooseAmong(kinds.filter((name) => name !== 'indoorAshlar' && !WEATHERED.includes(name))) };

/** Attach only at creation. The finishes share one mipmapped tile except for terrazzo, which has its own. */
export function surfaced<T extends MeshStandardMaterial>(material: T, kind: Finish): T {
  return coat(material, kind, kind === 'indoorAshlar' ? sheltered : WEATHERED.includes(kind) ? weathered : plain);
}

/** Stands with the same program key can be either plaster or granite. Indoors only the grain of the granite reaches them. */
export function standFinish<T extends MeshStandardMaterial>(material: T, kind: 'granite' | 'plaster'): T {
  const choose = `if (finishKind == ${String(kinds.indexOf('granite'))}) {${graniteGrain}} else {${finish.plaster}}`;
  return coat(material, kind, { key: 'met-surface-stand', functions, choose });
}

function coat<T extends MeshStandardMaterial>(material: T, kind: Finish, program: typeof plain): T {
  material.customProgramCacheKey = () => program.key;
  material.onBeforeCompile = (shader) => {
    shader.uniforms['finishGrain'] = kind === 'terrazzo' ? textureUniform(material, terrazzoTile) : { value: grainTile() };
    shader.uniforms['finishKind'] = { value: kinds.indexOf(kind) };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + coordinates);
    shader.fragmentShader = varying + program.functions + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + setup + program.choose)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + polish, .12, 1.);');
  };
  return material;
}
