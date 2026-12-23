/**
 * The medieval galleries' materials (docs/research/interior.md, The medieval galleries): they read colour, roughness and metalness off the vertices, and
 * draw the patterns that the lowest steps of metalness name (./tones.ts). One is for the rooms, which the walk meets, and one for the works.
 */
import { Box3, BufferAttribute, BufferGeometry, MeshStandardMaterial, Sphere, Vector3 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';

import { exhibitLamp } from '../collection/exhibit-light.js';
import { grainTile } from '../finish-grain.js';
import { sheet } from '../lib/sheet.js';
import { four, HEAD } from './pen.js';
import { FLOOR, PATTERNS } from './tones.js';

/** Cut stone: how high a course is and how long a stone (docs/research/interior-images.md #180). */
const COURSE = [0.96, 0.48] as const;

const patterns = /* glsl */ `
  varying vec3 vStuffAt;
  varying vec3 vStuffFace;
  varying vec2 vStuff;
  uniform sampler2D stuffGrain;
  float stuffSeed(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // How much of a pixel the lines of a grid cover that stand a whole number apart, each \`wide\` metres of a cell \`size\` metres across.
  float ruledAt(float at, float size, float wide) {
    float soft = max(fwidth(at) * size * .7, 4e-4);
    float off = abs(fract(at + .5) - .5) * size;
    return (1. - smoothstep(wide - soft, wide + soft, off)) * min(1., wide / soft);
  }
`;

const drawn = /* glsl */ `
  int stuffKind = int(floor(vStuff.y * 255. + .5));
  if (stuffKind >= ${String(PATTERNS)}) stuffKind = 0;
  vec3 stuffAxis = abs(vStuffFace);
  vec2 stuffPlace = stuffAxis.y > .65 ? vStuffAt.xz : vec2(stuffAxis.x > stuffAxis.z ? vStuffAt.z : vStuffAt.x, vStuffAt.y);
  vec4 stuffTile = texture(stuffGrain, stuffPlace * .54);
  // Where the place jumps from one pair of axes to another a relief has to have died out, or its slope there is a line of dots. Reliefs swing about zero, so that dying out leaves no step.
  float stuffWhole = stuffAxis.y > .65 ? smoothstep(.65, .75, stuffAxis.y) : smoothstep(.65, .55, stuffAxis.y) * smoothstep(0., .22, abs(stuffAxis.x - stuffAxis.z));
  float stuffBump = 0., stuffRough = 0.;
  if (stuffKind == 1 || stuffKind == 6) {
    vec2 size = stuffKind == 1 ? vec2(${COURSE.map((v) => v.toFixed(2)).join(', ')}) : vec2(.215, .075);
    vec2 cell = vec2(stuffPlace.x, stuffAxis.y > .65 ? stuffPlace.y : vStuffAt.y - ${FLOOR.toFixed(3)}) / size;
    cell.x += .5 * mod(floor(cell.y), 2.);
    float seed = stuffSeed(floor(cell) + (stuffKind == 1 ? 3. : 11.));
    float joint = stuffKind == 1 ? max(ruledAt(cell.x, size.x, .0022), ruledAt(cell.y, size.y, .0022)) : max(ruledAt(cell.x, size.x, .005), ruledAt(cell.y, size.y, .005));
    if (stuffKind == 1) diffuseColor.rgb *= (1. + .13 * (seed - .5) + .16 * (stuffTile.r - .5)) * (1. - .34 * joint);
    else diffuseColor.rgb = mix(diffuseColor.rgb * (1. + .5 * (seed - .5) + .3 * (stuffTile.r - .5)), vec3(.4, .35, .3), .8 * joint);
  } else if (stuffKind == 2) {
    diffuseColor.rgb *= 1. + .045 * (stuffTile.r - .5) + .02 * (stuffTile.b - .5);
  } else if (stuffKind == 3) {
    // Chips of 5 and 12 mm, ochre, cream and brown, in their cement.
    float chip = texture(stuffGrain, stuffPlace * .78).b - .5, stone = texture(stuffGrain, stuffPlace.yx * .33 + .37).b - .5;
    diffuseColor.rgb *= (1. + .4 * chip + .24 * stone) * mix(vec3(1.04, 1., .93), vec3(.97, 1., 1.05), smoothstep(-.2, .2, stone));
    stuffRough = .06 * chip;
  } else if (stuffKind == 4) {
    // Slabs in a floor; what stands is cut from one block.
    vec2 slab = stuffAxis.y > .65 ? floor(stuffPlace / 1.21) : vec2(0.);
    vec4 veins = textureGrad(stuffGrain, stuffPlace.yx * vec2(.37, .62) + 7. * stuffSeed(slab), dFdx(stuffPlace.yx) * vec2(.37, .62), dFdy(stuffPlace.yx) * vec2(.37, .62));
    float dark = step(diffuseColor.r, .2);
    diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .5 * veins.g + .16 * (veins.r - .5)), diffuseColor.rgb + .06 * veins.g * veins.g, dark);
  } else if (stuffKind == 5) {
    vec2 along = stuffAxis.y > .65 ? stuffPlace.xy : stuffPlace.yx;
    float grain = texture(stuffGrain, along * vec2(.35, 1.9)).a;
    diffuseColor.rgb *= .72 + .56 * grain;
    stuffRough = .12 * (.5 - grain);
  } else if (stuffKind == 7) {
    vec2 cell = stuffPlace / .0135 + 1.4 * stuffTile.rg;
    float seen = 1. - smoothstep(.25, .8, max(fwidth(cell.x), fwidth(cell.y)));
    float seed = stuffSeed(floor(cell));
    vec2 in1 = abs(fract(cell) - .5);
    diffuseColor.rgb *= mix(.92, (1. + .42 * (seed - .5)) * (1. - .45 * smoothstep(.38, .48, max(in1.x, in1.y))), seen);
  } else if (stuffKind == 8) {
    // The tool's marks and the wear between them.
    float worn = .6 * texture(stuffGrain, stuffPlace * 1.9).r + .4 * texture(stuffGrain, stuffPlace * 5.3).r;
    stuffBump = .45 * (worn - .5) * stuffWhole;
    diffuseColor.rgb *= .8 + .4 * worn;
  } else if (stuffKind == 12 || stuffKind == 13) {
    // Cloth cut in stone or wood: hanging folds, round on their ridges and dark between, that sway, part and die out. For people as large as life, or a third of it.
    float wide = stuffKind == 12 ? .1 : .026;
    vec2 hang = stuffPlace / wide;
    float run = hang.x + .42 * sin(.47 * hang.y + 2.6 * sin(.31 * hang.x + .4)) + .3 * sin(.21 * hang.y + .9 * hang.x);
    float ridge = 1. - 2. * abs(fract(run) - .5);
    ridge = 1. - (1. - ridge) * (1. - ridge);
    float deep = stuffWhole * (1. - smoothstep(.35, .9, fwidth(hang.x))) * (.6 + .4 * sin(.37 * hang.y + 1.7 * hang.x));
    stuffBump = (stuffKind == 12 ? 1.3 : .36) * deep * (ridge - .67);
    diffuseColor.rgb *= mix(.92, .56 + .5 * ridge, deep) * (.9 + .2 * texture(stuffGrain, stuffPlace * 1.9).r);
  } else if (stuffKind == 11) {
    // Pot-metal glass: panes of no regular shape in their leads, each a shade of its own, shaded with a brush.
    vec4 drift = texture(stuffGrain, stuffPlace * .8);
    vec2 cell = stuffPlace / vec2(.085, .12) + 3.4 * (drift.rg - .5);
    cell.x += .5 * mod(floor(cell.y), 2.);
    float lead = max(ruledAt(cell.x, .085, .0028), ruledAt(cell.y, .12, .0028));
    diffuseColor.rgb *= (.5 + .75 * stuffSeed(floor(cell))) * (.7 + .5 * texture(stuffGrain, stuffPlace * 3.1).r) * (1. - .9 * lead);
  }
`;

const bent = /* glsl */ `
  if (stuffKind == 8 || stuffKind == 12 || stuffKind == 13) {
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1);
    vec3 lean = sign(det) * (dFdx(stuffBump) * r1 + dFdy(stuffBump) * r2) * .011;
    normal = normalize(abs(det) * normal - lean);
  }
`;

const after = (source: string, anchor: string, code: string): string => {
  if (!source.includes(anchor)) throw new Error(`The medieval galleries' material finds no "${anchor}" in three.js's shader.`);
  return source.replace(anchor, `${anchor}\n${code}`);
};

/**
 * The spot on a work, from where the exhibits' lamp stands, in the colour of the light in the room and as strong as that light: on what looks up at it a
 * work is about twice as bright as the wall behind it, as in the pictures. The page's own lamp for exhibits is four times as strong as these rooms.
 */
const spot = /* glsl */ `
  vec3 workSpot = vec3(1.32, 1.22, 1.09);
  #ifdef USE_LIGHT_PROBES_GRID
    workSpot = min(workSpot, 13. * mix(fieldMean, vec3(dot(fieldMean, vec3(.2126, .7152, .0722))), .3));
  #endif
${exhibitLamp('mat3(viewMatrix) * normalize(vec3(.48, .8, .36))', 'workSpot')}
  #ifdef USE_LIGHT_PROBES_GRID
    // Polished metal shows the lamps, which are whiter than what the walls and the floor give back of them: what it mirrors loses a quarter of its colour.
    // The eye's white balance (../../viewer/light/eye.ts) turns silver blue where it loses more.
    vec3 workSeen = reflectedLight.indirectSpecular / max(diffuseColor.rgb, vec3(.04));
    vec3 workWhite = 1.2 * mix(workSeen, vec3(dot(workSeen, vec3(.2126, .7152, .0722))), .25) * diffuseColor.rgb;
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, workWhite, smoothstep(.3, .8, metalnessFactor));
  #endif`;

/** How strongly what glows does, in the page's unit of light, 10,000 lux on white, and old glass with a lamp behind it, whose colours must hold. */
const [GLOW, PANE] = ['1.15', '.13'] as const;

function stuffed(name: string, works: boolean): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: 0xffffff, vertexColors: true });
  if (works) {
    // Glass vessels and crystal are in the same mesh as the metal and the stone: how much each lets through is on its vertices.
    material.transparent = true;
    material.userData['solid'] = false;
  }
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms['stuffGrain'] = { value: grainTile() };
    let vertex = after(shader.vertexShader, '#include <begin_vertex>', 'vStuffAt = position;\nvStuffFace = normal;\nvStuff = armourFinish;');
    vertex = `attribute vec2 armourFinish;\nvarying vec3 vStuffAt;\nvarying vec3 vStuffFace;\nvarying vec2 vStuff;\n${vertex}`;
    let fragment = after(shader.fragmentShader, '#include <color_fragment>', works ? `${drawn}\nif (stuffKind == 10) diffuseColor.a = .36;` : drawn);
    fragment = after(fragment, '#include <roughnessmap_fragment>', 'roughnessFactor = clamp(vStuff.x + stuffRough, .04, 1.);');
    fragment = after(fragment, '#include <metalnessmap_fragment>', `metalnessFactor = vStuff.y * 255. < ${(PATTERNS - 0.5).toFixed(1)} ? 0. : vStuff.y;`);
    fragment = after(fragment, '#include <normal_fragment_maps>', bent);
    fragment = after(fragment, '#include <emissivemap_fragment>', `if (stuffKind == 9) totalEmissiveRadiance += ${GLOW} * diffuseColor.rgb;\nif (stuffKind == 11) totalEmissiveRadiance += ${PANE} * diffuseColor.rgb;`);
    if (works) fragment = after(fragment, '#include <lights_fragment_end>', spot);
    shader.vertexShader = vertex;
    shader.fragmentShader = patterns + fragment;
  };
  material.customProgramCacheKey = () => `met-medieval-${works ? 'works' : 'rooms'}`;
  return material;
}

/** Walls, ceilings, piers, cases and what is fixed in them. */
export const roomStuff = stuffed('medieval.rooms', false);
/** The polished floors: gallery 304's marble and slate, and the Byzantine galleries' terrazzo, their top at `FLOOR`. */
export const floorStuff = stuffed('medieval.floor', false);
/** The works of art, drawn over the plain pieces that carry their labels (./works.ts). */
export const workStuff = stuffed('medieval.works', true);

/** A pen's bytes (./pen.ts `packed`) as a mesh for these materials: its faces enclose nothing. */
export function unpacked({ buffer, byteOffset }: Uint8Array): BufferGeometry {
  const [count = 0, used = 0, x0, y0, z0, x1, y1, z1, far] = new Float64Array(buffer, byteOffset, HEAD);
  const geometry = new BufferGeometry();
  let at = byteOffset + 8 * HEAD;
  const next = (bytes: number): number => { const from = at; at += four(bytes); return from; };
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(buffer, next(12 * count), 3 * count), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(buffer, next(12 * count), 3 * count), 3));
  geometry.setAttribute('color', new BufferAttribute(new Uint16Array(buffer, next(6 * count), 3 * count), 3, true));
  geometry.setAttribute('armourFinish', new BufferAttribute(new Uint8Array(buffer, next(2 * count), 2 * count), 2, true));
  geometry.setIndex(new BufferAttribute(new Uint32Array(buffer, at, used), 1));
  const box = new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
  geometry.boundingBox = box;
  geometry.boundingSphere = new Sphere(box.getCenter(new Vector3()), far);
  return sheet(geometry);
}
