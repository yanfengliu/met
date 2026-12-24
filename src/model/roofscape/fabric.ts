/**
 * What the roofs are covered with, as one material: membranes, seamed metal, roof glass between its bars, and the walls, plant and windows that stand up
 * out of them. A roof is one geometry painted face by face (./sheets.ts): a face's vertex colour holds its own colour's three sRGB bytes, what it is, and
 * one number for that kind of thing, as the galleries' boxes pack theirs; its uv is in metres, u level along the face and v up it or north to south.
 * Seams, laps, bars, ponds and rust are drawn from those metres, each gone by the time it is narrower than a pixel.
 * Evidence: docs/research/exterior.md section 7, from the architects' aerial photograph of the skylights and the state's orthophoto.
 */
import { MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';

/** What a face is made of. */
export const KIND = { plain: 0, membrane: 1, seamed: 2, glass: 3, brick: 4, stone: 5, pane: 6, louvre: 7, curtain: 8, clean: 9, leaf: 10 } as const;
export type Cover = readonly [number, number, number];

const pack = (hex: string, kind: number, more = 0): Cover => {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [((rgb >>> 16) * 256 + kind) / 65536, (((rgb >>> 8) & 255) * 256 + more) / 65536, (rgb & 255) / 256];
};

/**
 * Roof glass is laid out in bays: the bars' pitch along the face and the cross bars' up it, metres, how rough its panes are, half a bar's width, and how much of
 * white paint its bars have kept (a bar without any is only a paler strip of the glass). A face's uv is stretched a little so that a whole number of bays fits
 * (./sheets.ts `face`), so no pane is cut by an edge.
 */
export const GLAZING = [
  { bar: 0.68, cross: 2.05, rough: 0.4, half: 0.03, paint: 0.35 },
  { bar: 1.1, cross: 1.1, rough: 0.28, half: 0.036, paint: 1 },
  { bar: 1.22, cross: 1.45, rough: 0.85, half: 0.036, paint: 0.3 },
  { bar: 0.6, cross: 3.2, rough: 0.16, half: 0.03, paint: 0.6 },
  { bar: 1.3, cross: 0.85, rough: 0.16, half: 0.036, paint: 1 },
  { bar: 0.57, cross: 1.42, rough: 0.42, half: 0.036, paint: 0.8 },
  // The Sackler's ridges: a pale strip and a dark one by turns, which stop short of the ridge.
  { bar: 0.92, cross: 2.7, rough: 0.8, half: 0.22, paint: 0 },
  // The wall of Kravis' upper storeys: wide panes between level bars, the upright ones hardly seen. The lounge's under the roof garden: tall ones.
  { bar: 3.4, cross: 1.72, rough: 0.22, half: 0.012, paint: 0 },
  { bar: 1.02, cross: 2.2, rough: 0.14, half: 0.05, paint: 1 },
  // The strips that turn round Wallace's corners, barred across only.
  { bar: 40, cross: 0.86, rough: 0.8, half: 0.03, paint: 0.2 },
] as const;

/** The covers, by what they lie on. The colours are the surfaces' own, set from the photograph's by the pale decks beside them. */
export const COVER = {
  /** The pale membrane of the galleries' decks and the American Wing. */
  pale: pack('#c4c4c6', KIND.membrane),
  /** Kravis' and Wallace's grey one. */
  grey: pack('#96938f', KIND.membrane),
  /** The tan one of Hunt's block and the southern wings, and McKim, Mead and White's buff decks. */
  tan: pack('#957f72', KIND.membrane),
  buff: pack('#94867d', KIND.membrane),
  /** The brown standing seams on the galleries' ridges, the medieval hall's greyer ones. */
  brown: pack('#6f5a50', KIND.seamed, 45),
  nave: pack('#574e4b', KIND.seamed, 60),
  /** Hunt's mansards, and the tan tiles and metal of the northern roofs. */
  mansard: pack('#8f7361', KIND.seamed, 40),
  fawn: pack('#7c7069', KIND.seamed, 60),
  /** The low hips of Hunt's bulkheads. */
  clay: pack('#ab8d6f', KIND.plain),
  /** The Great Hall's roof: old lead, streaked. */
  lead: pack('#63594f', KIND.seamed, 75),
  /** White painted metal: flashings, beams, vents, the hipped ends of the glass ridges. */
  white: pack('#dcdcda', KIND.clean),
  steel: pack('#9ba1a5', KIND.plain),
  dark: pack('#4a4b4c', KIND.plain),
  /** The backs between the Sackler's ridges, and the wet, sooty gutters between the glass court's. */
  shadow: pack('#3a4047', KIND.plain),
  gutter: pack('#1b1f23', KIND.plain),
  louvre: pack('#6d7073', KIND.louvre),
  stone: pack('#cfcabf', KIND.stone),
  parkStone: pack('#b9aea0', KIND.stone),
  buffStone: pack('#b7a698', KIND.stone),
  brick: pack('#c2a47f', KIND.brick),
  stucco: pack('#d8d5cf', KIND.stone),
  pane: pack('#1c2126', KIND.pane),
  /** The galleries' new roof glass, milky; the older, dull glass of the Great Hall, the wings and the aisles; the blue slopes and the ridges between them. */
  milk: pack('#b4c6ca', KIND.glass, 1),
  milkGable: pack('#a9b1b5', KIND.plain),
  blue: pack('#6f90b4', KIND.glass, 4),
  sea: pack('#6d7a7c', KIND.glass, 2),
  ridge: pack('#5d7290', KIND.glass, 3),
  /** The slope over the American Wing's galleries, milky blue-green; the Sackler's ridges; the pavilion's ranges, dull to the park and cream in the sun. */
  milkSlope: pack('#a3bdc2', KIND.glass, 5),
  sackler: pack('#4b5864', KIND.glass, 6),
  range: pack('#6f736e', KIND.glass, 0),
  frosted: pack('#bdb4a8', KIND.glass, 1),
  bottle: pack('#46574f', KIND.glass, 1),
  /** Air handlers and their hoods. */
  plant: pack('#8b7f76', KIND.louvre),
  /** Dark glass walls and lean-tos. */
  curtain: pack('#2a323f', KIND.curtain, 0),
  clerestory: pack('#46636b', KIND.curtain, 1),
  green: pack('#33433c', KIND.pane),
  hedge: pack('#4d6832', KIND.leaf),
  /** The south wings': the brown of the pavilion's deck, the warm tan of the block over gallery 153, the dull glass let into both, paler and darker. */
  umber: pack('#7c6a5e', KIND.membrane),
  clayDeck: pack('#96795f', KIND.membrane),
  dull: pack('#6d8288', KIND.glass, 2),
  dusk: pack('#4c5453', KIND.glass, 2),
  /** The brown metal at the foot of the pavilion's northern slope. */
  russet: pack('#4f4039', KIND.seamed, 45),
  /** The plant frame's blue-grey steel, its cream units, the well's green grilles; the windows high in the Roman court's well, lit from behind. */
  girder: pack('#76828f', KIND.plain),
  frame: pack('#c9bda9', KIND.plain),
  louvreGreen: pack('#5f6b62', KIND.louvre),
  ochre: pack('#ffdb94', KIND.clean, 8),
  /** The wings of 1987 and 1990: Kravis' grey deck and Wallace's darker one, the Lehman Wing's brown-grey one; Wallace's ridge of grey metal, the glass that turns its corners and the plain panel at that glass's end; the navy, the slate and the pale gleam of Kravis' glass wall; rust along a gutter, blue-grey plant. */
  wing: pack('#8d8c8e', KIND.membrane),
  drab: pack('#787575', KIND.membrane),
  gravel: pack('#544f4a', KIND.membrane),
  zinc: pack('#7a767a', KIND.seamed, 60),
  strip: pack('#5f7690', KIND.glass, 9),
  slate: pack('#56626f', KIND.plain),
  court: pack('#153a66', KIND.curtain, 7),
  courtTop: pack('#4f7bab', KIND.curtain, 7),
  courtStrip: pack('#9ec7ef', KIND.curtain, 7),
  rust: pack('#7a4a35', KIND.plain),
  blueGrey: pack('#6f8096', KIND.plain),
  /** The roof garden's: its lounge's dark glass wall, pinkish paving and the grey one, hedges' shaded sides, purple flowers, a tree in yellow leaf, bark, blue parasols. */
  shed: pack('#6d635c', KIND.membrane),
  lounge: pack('#22272d', KIND.curtain, 8),
  paving: pack('#b3aba2', KIND.stone),
  terrace: pack('#7d7976', KIND.stone),
  box: pack('#36430e', KIND.leaf),
  hedgeSide: pack('#252d10', KIND.leaf),
  blossom: pack('#80697f', KIND.leaf),
  leaf: pack('#7c7a35', KIND.leaf),
  bark: pack('#54463b', KIND.plain),
  parasol: pack('#26334c', KIND.plain),
} as const;

const varyings = 'varying vec3 vRoof, vRoofN;\nvarying vec2 vRoofUv;\n';
const table = GLAZING.map(({ bar, cross, rough }) => `vec3(${bar.toFixed(3)}, ${cross.toFixed(3)}, ${rough.toFixed(3)})`).join(', ');
const barTable = GLAZING.map(({ half, paint }) => `vec2(${half.toFixed(3)}, ${paint.toFixed(2)})`).join(', ');

const cover = /* glsl */ `
  vec2 packed = round(vColor.rg * 65536.);
  vec2 more = mod(packed, 256.);
  vec3 srgb = vec3(floor(packed / 256.), round(vColor.b * 256.)) / 255.;
  int kind = int(more.x + .5);
  vec3 own = sRGBTransferEOTF(vec4(srgb, 1.)).rgb;
  vec2 at = vRoofUv, wide = max(fwidth(vRoofUv), vec2(1e-4));
  float level = abs(vRoofN.y);
  // The same grain for every roof, taken from the world so that two sheets side by side share their weather.
  vec2 ground = level > .3 ? vRoof.xz : vec2(vRoof.x + vRoof.z, vRoof.y);
  vec4 broad = texture(grain, ground * .021), tone = texture(grain, ground * .13), grit = texture(grain, ground * 1.1);
  float roofRough = .88, roofMetal = 0., roofTilt = 0., roofLean = 0.;
  vec3 leafy = vec3(0.);
  if (kind == 1) {
    // Sheets three metres wide lapped along their length, no two quite the same grey; water stands and dries in the hollows; feet and patches wear it.
    float lane = at.x / 3.05, sheet = floor(lane);
    float run = (at.y + 7.3 * roofHash(vec2(sheet, 2.))) / 15.2;
    float seed = roofHash(vec2(sheet, floor(run)));
    own *= .95 + .1 * seed;
    float lap = roofLine((fract(lane) - .02) * 3.05, .035, wide.x) + roofLine((fract(lane) - .98) * 3.05, .02, wide.x) * .6;
    lap = max(lap, roofLine((fract(run) - .5) * 15.2, .035, wide.y));
    own *= 1. - .16 * lap;
    float pond = smoothstep(.56, .72, broad.r * .72 + tone.r * .28);
    float rim = smoothstep(.02, .0, abs(broad.r * .72 + tone.r * .28 - .57));
    own *= mix(vec3(1.), vec3(.86, .85, .83), pond) * (1. - .08 * rim);
    vec2 cell = floor(at / vec2(9.1, 7.7));
    float some = roofHash(cell + 11.);
    vec2 patchAt = (at / vec2(9.1, 7.7) - cell - .2 - .6 * vec2(roofHash(cell + 3.), roofHash(cell + 5.))) * vec2(9.1, 7.7);
    vec2 patchHalf = vec2(.5 + 1.3 * roofHash(cell + 7.), .4 + .9 * roofHash(cell + 9.));
    vec2 inside = smoothstep(-wide, wide, patchHalf - abs(patchAt));
    own *= mix(1., some > .62 ? 1.12 : .87, step(.45, some) * inside.x * inside.y);
    own *= .93 + .14 * tone.r + .1 * (grit.b - .5);
    roofRough = mix(.92, .7, pond);
  } else if (kind == 2) {
    // Long pans off one roll between standing seams, so nearly one tone: rain draws broad, soft streaks down from the ridge, soot lies along the seams' feet, and
    // a seam's two flanks lean the surface, so that the sun finds one of them.
    float pitch = more.y * .01, lane = at.x / pitch;
    own *= .95 + .05 * roofHash(vec2(floor(lane), 1.)) + .06 * roofHash(vec2(floor(lane / 7.), 4.));
    float streak = texture(grain, vec2(at.x * .083, at.y * .013)).r;
    own *= mix(vec3(1.05), vec3(.82, .79, .77), smoothstep(.4, .74, streak)) * (.9 + .2 * broad.r);
    own *= .95 + .1 * tone.r;
    float beside = (fract(lane) - .5) * pitch, off = pitch * .5 - abs(beside);
    own *= 1. - .16 * smoothstep(.11, .02, off) * (1. - smoothstep(.12, .5, wide.x / pitch));
    roofLean = roofLine(off - .014, .014, wide.x) * sign(beside) * -1.1;
    roofRough = .6;
    roofMetal = .12;
  } else if (kind == 3 || kind == 8) {
    // Panes between bars: each pane its own shade and its own hair of tilt, dust along its lower edge, a few newly set.
    int glazed = int(more.y + .5);
    vec2 bay = glazing[glazed].xy, bar = glazingBar[glazed];
    vec2 q = at / bay, pane = floor(q), f = (fract(q) - .5) * bay;
    float seed = roofHash(pane + 17.), lone = roofHash(pane + 31.);
    float shut = kind == 8 ? 1. : smoothstep(.35, 1.3, max(wide.x / bay.x, wide.y / bay.y));
    vec3 glass = own * (.9 + .2 * seed * (1. - .6 * shut) + .1 * shut);
    glass *= .9 + .2 * tone.r;
    if (kind == 3) {
      glass = mix(glass, glass * 1.5 + .03, step(.955, lone) * .7);
      glass *= 1. - .16 * smoothstep(.25, .5, -f.y / bay.y) * (1. - shut);
      glass = mix(glass, vec3(dot(glass, vec3(.33))) * 1.1, .25 * smoothstep(.55, .8, broad.r));
    }
    float bars = roofLine(abs(f.x) - bay.x * .5, bar.x, wide.x);
    if (glazed == 6) bars *= 1. - smoothstep(.76 - wide.y / bay.y, .76 + wide.y / bay.y, fract(q.y));
    else bars = max(bars, roofLine(abs(f.y) - bay.y * .5, glazed == 7 ? .06 : .028, wide.y) * .8);
    vec3 strip = mix(own * vec3(1.6, 1.45, 1.28), vec3(.62, .64, .65), bar.y);
    // A curtain wall's bars are its own dark metal, the lounge's under the roof garden white.
    own = mix(glass, kind == 3 || glazed == 8 ? strip : own * 2.2 + .03, bars * (kind == 8 && glazed != 8 ? .55 : .8));
    roofRough = mix(glazing[glazed].z * (.8 + .4 * tone.r), .5, bars);
    roofTilt = (1. - bars) * .012;
    // Kravis' wall is coated glass: it sends the sky back in its own colour, and the sun does not paint it.
    if (glazed == 7) roofMetal = .85 * (1. - bars);
  } else if (kind == 4) {
    // Buff brick: courses near at hand, and from farther off the blotches of its firing, with soot under the copings.
    vec2 q = vec2(at.x / .215, at.y / .075);
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 one = floor(q), f = (fract(q) - .5) * vec2(.215, .075);
    float near = 1. - smoothstep(.2, .7, wide.y / .075);
    float joint = max(roofLine(abs(f.x) - .1075, .006, wide.x), roofLine(abs(f.y) - .0375, .006, wide.y));
    own *= mix(1., (.8 + .4 * roofHash(one)) * (1. - .28 * joint), near);
    own *= .82 + .3 * tone.r + .12 * (broad.r - .5);
    own *= mix(vec3(1.), vec3(.66, .62, .6), smoothstep(.55, .85, texture(grain, vec2(at.x * .3, at.y * .05)).r));
  } else if (kind == 5) {
    vec2 q = vec2(at.x / 1.2, at.y / .6);
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 one = floor(q), f = (fract(q) - .5) * vec2(1.2, .6);
    float joint = max(roofLine(abs(f.x) - .6, .008, wide.x), roofLine(abs(f.y) - .3, .008, wide.y));
    own *= (.93 + .12 * roofHash(one)) * (1. - .3 * joint) * (.88 + .22 * tone.r);
    own *= mix(vec3(1.), vec3(.72, .7, .69), smoothstep(.56, .86, texture(grain, vec2(at.x * .23, at.y * .04)).r));
  } else if (kind == 6) {
    // A window from outside: the room behind is dark, its blind drawn to a height of its own.
    own *= .8 + .5 * tone.r;
    roofRough = .08;
  } else if (kind == 7) {
    float slat = roofLine((fract(at.y / .16) - .5) * .16, .045, wide.y);
    own *= mix(1., .45, slat) * (.9 + .2 * tone.r);
    roofRough = .55;
    roofMetal = .25;
  } else if (kind == 10) {
    // Leaves: clumps that catch the light, each leaning its own way, and dark gaps between them.
    float clump = texture(grain, ground * .9).r, leaf = texture(grain, ground * 4.3).r;
    own *= .3 + 1.4 * smoothstep(.3, .72, .4 * clump + .6 * leaf);
    leafy = vec3(leaf, clump, texture(grain, ground.yx * 4.3 + .37).r) - .5;
    roofRough = .95;
  } else {
    own *= .86 + .2 * tone.r + .08 * (grit.b - .5) + (kind == 9 ? .04 : 0.);
    own *= mix(vec3(1.), vec3(.8, .77, .73), smoothstep(.6, .9, texture(grain, vec2(at.x * .37, at.y * .06)).r));
    roofRough = kind == 9 ? .6 : .85;
    // A clean cover's number is how brightly it is lit from behind, in tenths of its own colour.
    if (kind == 9) totalEmissiveRadiance += own * more.y * .1;
  }
  diffuseColor.rgb = own;
`;

const helpers = /* glsl */ `
  uniform sampler2D grain;
  const vec3 glazing[${String(GLAZING.length)}] = vec3[](${table});
  const vec2 glazingBar[${String(GLAZING.length)}] = vec2[](${barTable});
  float roofHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  /** How much of a pixel a line \`half_\` wide to each side covers, \`off\` metres from its middle, a pixel being \`wide\` metres. */
  float roofLine(float off, float half_, float wide) {
    float reach = .5 * wide;
    return clamp((half_ + reach - abs(off)) / max(wide, 1e-4), 0., min(1., 2. * half_ / wide));
  }
`;

export const roofFabric = new MeshStandardMaterial({ name: 'roof-fabric', color: 0xffffff, vertexColors: true, envMapIntensity: 1 });
roofFabric.customProgramCacheKey = () => 'met-roof-fabric';
roofFabric.onBeforeCompile = (shader) => {
  shader.uniforms['grain'] = { value: grainTile() };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 roofPlace = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      roofPlace = instanceMatrix * roofPlace;
    #endif
    vRoof = (modelMatrix * roofPlace).xyz;
    vRoofN = inverseTransformDirection(transformedNormal, viewMatrix);
    vRoofUv = uv;`);
  shader.fragmentShader = varyings + helpers + shader.fragmentShader
    .replace('#include <color_fragment>', cover)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roofRough;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = roofMetal;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (roofTilt > 0.) {
        vec2 lean = vec2(roofHash(floor(vRoofUv / glazing[int(more.y + .5)].xy) + 41.), roofHash(floor(vRoofUv / glazing[int(more.y + .5)].xy) + 43.)) - .5;
        normal = normalize(normal + mat3(viewMatrix) * vec3(lean.x, 0., lean.y) * roofTilt * 2.);
      }
      if (kind == 10) normal = normalize(normal + mat3(viewMatrix) * leafy * 2.);
      vec2 roofDx = dFdx(vRoofUv), roofDy = dFdy(vRoofUv);
      vec3 across = (dFdx(vViewPosition) * roofDy.y - dFdy(vViewPosition) * roofDx.y) * -sign(roofDx.x * roofDy.y - roofDy.x * roofDx.y);
      normal = normalize(normal + across / max(length(across), 1e-9) * roofLean);`);
};
reflects(roofFabric, [0.4, 0.36, 0.33]);
