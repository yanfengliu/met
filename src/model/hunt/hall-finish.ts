/**
 * Two finishes of the Great Hall that the shared ones (src/model/finishes.ts) do not have, each a patch over a surfaced material.
 * The arches: the joints between their stones, the row of beads between the two fasciae and the egg-and-dart round the outer moulding (P2), drawn from
 * the arch's own coordinates that ./hall-build.ts `archSweep` writes to uv: u counts stones, v is metres out from the intrados.
 * The floor: buff terrazzo with its pinkish bands, its rows of broken marble and its cracks (P1), drawn from the position in the hall so the pattern lies flush.
 * Four small ones: finer joints for the coursed stone, the ribs of the floor mats, light type thrown on a wall, and the glass of the domes' eyes.
 */
import type { MeshStandardMaterial, Texture } from 'three';

import { seededRandom } from '../lib/organic.js';
import { NAVE_MID_Z, PIER_X } from './dims.js';
import { BAYS, NAVE_HALF, SPRING, WAY } from './hall-dims.js';

/** Where the features lie across an archivolt, metres out from the intrados (./hall-arches.ts draws the profile to them). */
export const ARCH_FACE = { bead: 0.419, carved: [0.87, 1], plainTo: 0.785 } as const;
/** Where v draws a Greek fret instead, over every arch's width: round the domes' eyes (./hall-domes.ts), where u counts its cells, six to each of the glass's eight parts. */
export const FRET = [2, 3] as const;
export const FRET_CELLS = 48;
/** Eggs and beads to a stone. */
const EGGS = 3;
const BEADS = 5;
/** Half the width of the row of beads. */
const BEAD = 0.028;

/** Half the width of the floor's rows of broken marble (P1: 10 cm wide). */
const CHIPS = 0.05;

const n = (v: number): string => v.toFixed(4);

const archFunctions = /* glsl */ `
  varying vec2 vArch;

  vec3 carvedNormal(vec3 at, vec3 nrm, vec2 rise, float side) {
    vec3 sx = dFdx(at);
    vec3 sy = dFdy(at);
    vec3 r1 = cross(sy, nrm);
    vec3 r2 = cross(nrm, sx);
    float det = dot(sx, r1) * side;
    return normalize(abs(det) * nrm - sign(det) * (rise.x * r1 + rise.y * r2));
  }

  /** How far a point lies from a straight line with square ends, one that runs along x or y. */
  float archBar(vec2 q, vec2 a, vec2 b) {
    vec2 d = abs(q - .5 * (a + b)) - .5 * abs(b - a);
    return max(d.x, d.y);
  }
`;

const archColour = /* glsl */ `
  vec2 archStep = fwidth(vArch);
  float archPlain = 1. - step(${n(ARCH_FACE.plainTo)}, vArch.y);
  float archNear = 1. - smoothstep(.12, .5, archStep.x);
  float jointWide = max(archStep.x * .7, .0004);
  float jointAt = abs(fract(vArch.x - .5) - .5);
  float jointHere = (1. - smoothstep(max(0., .0052 - jointWide), .0052 + jointWide, jointAt)) * min(1., .0052 / jointWide);
  float stoneTone = stoneSeed(vec2(floor(vArch.x), 3. + floor(vBuildingPosition.x * .31))) - .5;
  diffuseColor.rgb *= 1. + archPlain * (archNear * .1 * stoneTone - .4 * jointHere);

  // Beads: round grains with dark gaps, fading to their mean tone when they are too small to tell apart.
  vec2 bead = vec2((fract(vArch.x * ${n(BEADS)}) - .5) * 2., (vArch.y - ${n(ARCH_FACE.bead)}) / ${n(BEAD)});
  float beadBand = 1. - smoothstep(.8, 1.2, abs(bead.y));
  float beadNear = 1. - smoothstep(.25, .7, archStep.x * ${n(BEADS)});
  diffuseColor.rgb *= 1. - beadBand * mix(.24, .55 * smoothstep(.5, 1.1, length(bead)), beadNear);

  // Egg and dart.
  vec2 cell = vec2(fract(vArch.x * ${n(EGGS)}) - .5, (vArch.y - ${n(ARCH_FACE.carved[0])}) / ${n(ARCH_FACE.carved[1] - ARCH_FACE.carved[0])});
  // Round the nave the great arches' eggs stop over the drops of leaves at their feet (./hall-arches.ts).
  float overDrop = 1. - (1. - smoothstep(${n(SPRING + 0.87)}, ${n(SPRING + 0.91)}, vBuildingPosition.y)) * step(abs(vBuildingPosition.z - (${n(NAVE_MID_Z)})), ${n(NAVE_HALF + 0.45)}) * step(abs(vBuildingPosition.x), ${n(PIER_X[3])});
  float carved = smoothstep(-.03, .03, cell.y) * (1. - smoothstep(.97, 1.03, cell.y)) * overDrop;
  float carvedNear = 1. - smoothstep(.2, .6, archStep.x * ${n(EGGS)});
  vec2 eggAt = vec2(cell.x / .29, (cell.y - .54) / .44);
  float egg = 1. - dot(eggAt, eggAt);
  float hollow = smoothstep(.08, -.18, egg) * (1. - .8 * smoothstep(.40, .46, abs(cell.x) + .12 * cell.y));
  diffuseColor.rgb *= 1. - carved * mix(.2, .52 * hollow, carvedNear);

  // Greek fret: a line one unit wide on a ground that lies back in the shade, each key eight units long and seven high. At every rib a flower stands in a cell of
  // its own, and the five keys between two of them turn toward the middle one (interior-images.md #161). Too small to tell apart, the fret leaves its mean.
  if (vArch.y > ${n(FRET[0])} && vArch.y < ${n(FRET[1])}) {
    float place = mod(floor(vArch.x + .5) + 3., 6.);
    vec2 key = vec2(fract(vArch.x + .5) * 8., (vArch.y - ${n(FRET[0])}) / ${n(FRET[1] - FRET[0])} * 7.);
    key.x = place < 2.5 ? key.x : place > 3.5 ? 8. - key.x : 2. * min(key.x, 8. - key.x);
    float line = min(abs(key.y - .5), archBar(key, vec2(.5, .5), vec2(.5, 6.5)));
    line = min(line, min(archBar(key, vec2(.5, 6.5), vec2(6.5, 6.5)), archBar(key, vec2(6.5, 6.5), vec2(6.5, 2.5))));
    line = min(line, min(archBar(key, vec2(6.5, 2.5), vec2(2.5, 2.5)), min(archBar(key, vec2(2.5, 2.5), vec2(2.5, 4.5)), archBar(key, vec2(2.5, 4.5), vec2(4.5, 4.5)))));
    float unit = max(archStep.x * 8., archStep.y / ${n(FRET[1] - FRET[0])} * 7.);
    if (place < .5) {
      vec2 flower = vec2(fract(vArch.x + .5) * 8. - 4., key.y - 3.5);
      float petal = 2.1 + 1.1 * cos(4. * atan(flower.y, flower.x));
      line = min(max(length(flower) - petal, .9 - length(flower)) + .5, abs(max(abs(flower.x), abs(flower.y)) - 3.4) + .1);
    }
    float raised = 1. - smoothstep(.5 - min(.5, .6 * unit), .5 + .6 * unit, line);
    diffuseColor.rgb *= mix(.89, mix(.76, 1., raised), 1. - smoothstep(.5, 1.3, unit));
  }
`;

const archNormal = /* glsl */ `
  {
    vec2 du = vec2(dFdx(vArch.x), dFdy(vArch.x));
    vec2 dv = vec2(dFdx(vArch.y), dFdy(vArch.y));
    float swell = step(0., egg) * carved * carvedNear * .034;
    vec2 rise = -2. * swell * (eggAt.x / .29 * ${n(EGGS)} * du + eggAt.y / .44 / ${n(ARCH_FACE.carved[1] - ARCH_FACE.carved[0])} * dv);
    normal = carvedNormal(-vViewPosition, normal, rise, faceDirection);
  }
`;

/** Stone of the great arches; for geometry whose uv ./hall-build.ts `archSweep` wrote. */
export function archStone<T extends MeshStandardMaterial>(material: T): T {
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-hall-arch';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.vertexShader = 'varying vec2 vArch;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvArch = uv;');
    shader.fragmentShader = archFunctions + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', archColour + '\n#include <roughnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + archNormal);
  };
  return material;
}

/**
 * The main floor's pattern (P1, rectified to a plan with its solved camera): a band along each side of the nave, 6.44 to 7.18 m from its middle, and a pair
 * across it at every pier line, 1.47 to 2.21 m either side; in every bay thin lines make an octagon, its sides carried on to the bands, and cut the field's
 * corners. The bands are a redder mix than the field, and their edges and the thin lines are 10 cm rows of redder chips. The middle bay's octagon is a little
 * shorter across the nave than the side bays'.
 */
const FLOOR = { band: [6.49, 7.135], cross: [1.525, 2.16], octagon: [[3.56, 1.48], [1.53, 3.63]], middle: 3.43, corner: [[6.46, 4.52], [4.53, 6.49]] } as const;
/**
 * The balcony's floor along the outer walls (interior-images.md #151, rectified likewise): in each bay a field `half` to either side of the way's middle, its corners cut
 * off by `cut`, between bands that run along the wall and the balustrade and across the mouths of the passages, `cross` from each pier line.
 */
const WAY_FLOOR = { middle: NAVE_HALF + WAY, half: 2.21, cross: [1.39, 1.96], cut: 1.07 } as const;

/**
 * The nave's cracks, from end to end before they stray (P1 shows one in every few panes of the floor, three to nine metres long): most run across the hall, over the
 * beams that carry the floor.
 */
const CRACKS = ((): (readonly [number, number, number, number])[] => {
  const random = seededRandom(1902);
  return Array.from({ length: 14 }, (_, i) => {
    const [x, z] = [-26 + (52 * (i + random())) / 14, NAVE_MID_Z + 12 * (random() - 0.5)];
    const turn = (i % 3 === 0 ? 0 : Math.PI / 2) + 1.1 * (random() - 0.5);
    const half = 1.5 + 3 * random();
    return [x - half * Math.cos(turn), z - half * Math.sin(turn), x + half * Math.cos(turn), z + half * Math.sin(turn)] as const;
  });
})();

const floorFunctions = /* glsl */ `
  float floorSegment(vec2 q, vec2 a, vec2 b) {
    vec2 along = b - a;
    return length(q - a - along * clamp(dot(q - a, along) / dot(along, along), 0., 1.));
  }
  float floorLine(float d, float halfWide) {
    float soft = max(fwidth(d) * .7, .0004);
    return (1. - smoothstep(max(0., halfWide - soft), halfWide + soft, abs(d))) * min(1., halfWide / soft);
  }
  float floorBetween(float v, float a, float b) {
    float soft = max(fwidth(v) * .6, .0004);
    return smoothstep(a - soft, a + soft, v) * (1. - smoothstep(b - soft, b + soft, v));
  }
`;

const [bandIn, bandOut] = FLOOR.band;
const [crossIn, crossOut] = FLOOR.cross;
const v2 = (p: readonly [number, number]): string => `vec2(${n(p[0])}, ${n(p[1])})`;
const [octA, octB] = FLOOR.octagon;
const [cornerA, cornerB] = FLOOR.corner;

const floorColour = /* glsl */ `
  {
    float fromMiddle = abs(p.z - (${n(NAVE_MID_Z)}));
    float along = abs(p.x);
    float pierLine = min(abs(along - ${n(PIER_X[2])}), abs(along - ${n(PIER_X[3])}));
    vec2 q = vec2(abs(along - (along > ${n(PIER_X[2])} ? ${n(BAYS[2]?.x ?? 0)} : 0.)), fromMiddle);
    float up = step(.5, vBuildingNormal.y);
    float inHall = up * step(p.y, 6.) * step(along, ${n(PIER_X[3])}) * step(fromMiddle, ${n(bandOut + 0.03)});
    float inBay = inHall * step(${n(crossOut - 0.03)}, pierLine) * step(fromMiddle, ${n(bandIn + 0.03)});
    // A row's edge wanders by a few millimetres round the chips that it was laid against.
    float ragged = .05 * (grain.g - .5);
    float band = max(floorBetween(fromMiddle, ${n(bandIn)}, ${n(bandOut)}), floorBetween(pierLine, ${n(crossIn)}, ${n(crossOut)}) * step(fromMiddle, ${n(bandIn)}));
    float edge = max(max(floorLine(fromMiddle - ${n(bandIn)} + ragged, ${n(CHIPS)}), floorLine(fromMiddle - ${n(bandOut)} + ragged, ${n(CHIPS)})),
      max(floorLine(pierLine - ${n(crossIn)} + ragged, ${n(CHIPS)}), floorLine(pierLine - ${n(crossOut)} + ragged, ${n(CHIPS)})) * step(fromMiddle, ${n(bandIn)}));
    vec2 octagonB = vec2(${n(octB[0])}, along > ${n(PIER_X[2])} ? ${n(octB[1])} : ${n(FLOOR.middle)});
    float d = floorSegment(q, vec2(${n(octA[0])}, 0.), ${v2(octA)});
    d = min(d, floorSegment(q, vec2(0., octagonB.y), octagonB));
    d = min(d, floorSegment(q, ${v2(octA)}, octagonB));
    d = min(d, floorSegment(q, ${v2(octA)}, vec2(${n(cornerA[0])}, ${n(octA[1])})));
    d = min(d, floorSegment(q, octagonB, vec2(octagonB.x, ${n(bandIn)})));
    d = min(d, floorSegment(q, ${v2(cornerA)}, ${v2(cornerB)}));
    float line = max(inHall * edge, inBay * floorLine(d + ragged, ${n(CHIPS)}));
    float onWay = up * step(6., p.y) * step(${n(NAVE_HALF)}, fromMiddle) * step(along, ${n(PIER_X[3])});
    vec2 field = vec2(pierLine - ${n(WAY_FLOOR.cross[1])}, ${n(WAY_FLOOR.half)} - abs(fromMiddle - ${n(WAY_FLOOR.middle)}));
    float rim = min(abs(pierLine - ${n(WAY_FLOOR.cross[0])}), min(field.x, field.y) > 0. ? min(min(field.x, field.y), .7071 * abs(field.x + field.y - ${n(WAY_FLOOR.cut)})) : length(min(field, 0.)));
    line = max(line, onWay * floorLine(rim + ragged, ${n(CHIPS)}));
    band = mix(band, step(min(field.x, field.y), 0.) * step(${n(WAY_FLOOR.cross[0])}, pierLine), onWay);
    // Hairline joints between the pours: down the middle of the pier strips, and a coarse grid where there is no pattern.
    vec2 pour = abs(fract(p.xz / vec2(2.9, 2.75) + vec2(.5, .12)) - .5) * vec2(2.9, 2.75);
    float hair = mix(max(floorLine(pour.x, .0016), floorLine(pour.y, .0016)), floorLine(pierLine, .0016), inHall) * up * (1. - onWay);
    vec3 inlay = mix(vec3(1.), vec3(.975, .87, .8), max(inHall, onWay) * band);
    // The rows' pieces, brown to orange and cream, with dark joints; from afar their mean, which P1 has at .89, .76 and .54 of the field beside them.
    inlay = mix(inlay, (vec3(.3, .16, .07) + grain.a * vec3(.87, .9, .71)) / terrazzoGround(grain), line);
    // Cracks wander across the old pours, a millimetre or two wide with dust worn into their edges.
    vec2 strayed = p.xz + (texture(finishGrain, p.xz * .11 + .21).r - .55) * vec2(1.1, .8) + cloud * vec2(.06, -.05);
    float slit = 9.;
${CRACKS.map(([x0, z0, x1, z1]) => `    slit = min(slit, floorSegment(strayed, ${v2([x0, z0])}, ${v2([x1, z1])}));`).join('\n')}
    float crack = up * step(p.y, 6.) * (.4 * floorLine(slit, .0011) + .13 * floorLine(slit, .007));
    // The balcony's mix is greyer than the hall's, no warmer than its stone.
    inlay *= mix(vec3(1.), vec3(.97, 1.03, 1.24), up * step(6., p.y));
    diffuseColor.rgb *= inlay * (1. - .34 * hair) * (1. - crack);
    // Feet have polished the way from the doors round the desk to the stair, and the nave's middle line.
    vec2 walk = vec2(along, p.z);
    float path = min(min(floorSegment(walk, vec2(0., -3.), vec2(0., -10.5)), floorSegment(walk, vec2(0., -10.5), vec2(4.3, -14.8))),
      min(floorSegment(walk, vec2(4.3, -14.8), vec2(4.3, -20.4)), floorSegment(walk, vec2(4.3, -20.4), vec2(0., -25.))));
    path = min(path, floorSegment(walk, vec2(4.3, ${n(NAVE_MID_Z)}), vec2(29., ${n(NAVE_MID_Z)})));
    float worn = up * (1. - smoothstep(.4, 2.6, path));
    diffuseColor.rgb *= 1. - .035 * worn;
    polish += .05 - .085 * worn + .1 * hair;
  }
`;

/** The Great Hall's floor: patterned over the terrazzo finish. */
export function hallTerrazzo<T extends MeshStandardMaterial>(material: T): T {
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-hall-floor';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', floorFunctions + '\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', floorColour + '\n#include <roughnessmap_fragment>');
  };
  return material;
}

/** Floor mats: ribs a centimetre apart along the hall, matted and paler where most feet fall. */
export function matRibs<T extends MeshStandardMaterial>(material: T): T {
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-hall-mat';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */ `
      {
        float ribAt = p.z / .0105;
        float ribNear = 1. - smoothstep(.18, .6, fwidth(ribAt));
        float tuft = stoneSeed(floor(vec2(p.x / .013, ribAt))) - .5;
        diffuseColor.rgb *= 1. + .5 * cloud + ribNear * (.62 * abs(fract(ribAt) - .5) - .16 + .22 * tuft);
      }
      #include <roughnessmap_fragment>`);
  };
  return material;
}

/**
 * A row of dentils too small to build: on upright faces between two heights the hollows between them, `pitch` apart from middle to middle, lie in shade.
 * Where a pixel holds several, their mean.
 */
export function dentils<T extends MeshStandardMaterial>(material: T, { foot, top, pitch, wide }: { readonly foot: number; readonly top: number; readonly pitch: number; readonly wide: number }): T {
  const finish = material.onBeforeCompile.bind(material);
  const share = 1 - wide / pitch;
  material.customProgramCacheKey = () => 'met-hall-dentils';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */ `
      {
        vec2 rowAt = p.zx / ${n(pitch)};
        vec2 rowWide = fwidth(rowAt);
        vec2 row = abs(vBuildingNormal.x) > abs(vBuildingNormal.z) ? vec2(rowAt.x, rowWide.x) : vec2(rowAt.y, rowWide.y);
        float blur = max(row.y, .04);
        float hollow = clamp((${n(share / 2)} - abs(fract(row.x) - .5)) / blur + .5, 0., 1.);
        hollow = mix(hollow, ${n(share)}, smoothstep(.45, 1., blur));
        float inRow = step(${n(foot)}, p.y) * step(p.y, ${n(top)}) * step(abs(vBuildingNormal.y), .5);
        diffuseColor.rgb *= 1. - inRow * hollow * (.62 + .2 * smoothstep(${n(foot)}, ${n(top)}, p.y));
      }
      #include <roughnessmap_fragment>`);
  };
  return material;
}

/** Coursed stone whose joints are pointed in a mortar close to its own tone, as P2 shows the hall's: half as dark as the shared finish draws them. */
export function fineJoints<T extends MeshStandardMaterial>(material: T): T {
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-hall-joints';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */ `
      {
        // The same joints as the shared finish's courses, on the same faces.
        vec2 stoneSize = vec2(1.34, .53);
        vec2 stoneAt = uv / stoneSize;
        stoneAt.x += .5 * mod(floor(stoneAt.y), 2.);
        float dressed = (1. - smoothstep(.001, .02, axis.y)) * smoothstep(.9998, 1., max(axis.x, axis.z)) * (1. - smoothstep(.15, .6, pitch / stoneSize.y));
        diffuseColor.rgb *= 1. + .27 * dressed * joint(stoneAt, stoneSize, footprint, .005);
      }
      #include <roughnessmap_fragment>`);
  };
  return material;
}

/**
 * The glass of the domes' eyes, its uv metres from the middle (./hall-domes.ts): a pale blue against the lamps' light, whiter inside the middle ring and in the strip along
 * the edge that the lamps stand in front of (interior-images.md #161). It is drawn at a small share of the glow it lights the hall with, as a camera set
 * for the glass shows it: at its full glow it is blank paper, as in interior-images.md #150.
 */
export function eyeGlass<T extends MeshStandardMaterial>(material: T): T {
  material.customProgramCacheKey = () => 'met-hall-eye';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec2 vPane;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = uv;');
    shader.fragmentShader = 'varying vec2 vPane;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */ `
      #include <emissivemap_fragment>
      {
        float r = length(vPane);
        float soft = fwidth(r) + .004;
        float pale = max(1. - smoothstep(.9 - soft, .9 + soft, r), smoothstep(2.36 - soft, 2.36 + soft, r));
        totalEmissiveRadiance *= .383 * mix(vec3(.56, .8, 1.), vec3(.86, .98, 1.08), pale);
      }`);
  };
  return material;
}

/** Light type on a wall's own finish (P2, thrown there by a projector): the texture's share of light, in the material's alpha map. The wall stays opaque. */
export function lightType<T extends MeshStandardMaterial>(material: T, type: Texture | null): T {
  const finish = material.onBeforeCompile.bind(material);
  material.alphaMap = type;
  material.customProgramCacheKey = () => 'met-hall-type';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', /* glsl */ `
      #ifdef USE_ALPHAMAP
        float typeHere = texture2D(alphaMap, vAlphaMapUv).g;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88, .87, .84), .92 * typeHere);
      #endif`).replace('#include <emissivemap_fragment>', /* glsl */ `
      #include <emissivemap_fragment>
      #ifdef USE_ALPHAMAP
        totalEmissiveRadiance += vec3(.046, .045, .042) * typeHere;
      #endif`);
  };
  return material;
}
