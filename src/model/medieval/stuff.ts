/**
 * The medieval galleries' materials (docs/research/interior.md, The medieval galleries): they read colour, roughness and metalness off the vertices, and
 * draw the patterns that the lowest steps of metalness name (./tones.ts). One is for the rooms, which the walk meets, and one for the works.
 */
import { Box3, BufferAttribute, BufferGeometry, MeshStandardMaterial, Sphere, Vector3 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';

import { exhibitLamp } from '../collection/exhibit-light.js';
import { grainTile } from '../finish-grain.js';
import { CRYPT, STAIR_OUTER_X } from '../hunt/dims.js';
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

  // Signed fraction along a half ellipse, from -.5 to .5. The first three harmonics of arc length in
  // q = (a - b) / (a + b) keep even the shallow aisle arch within 2% of equal spacing on the curve.
  float cryptArc(vec2 uv, vec2 radii) {
    vec2 d = normalize(uv);
    float q = (radii.x - radii.y) / (radii.x + radii.y), q2 = q * q, c = 1. - 2. * d.x * d.x;
    float correction = q * (1. - q2 * (.125 + q2 / 64.)) + c * q2 * (-.25 + q2 / 16.)
      + (4. * c * c - 1.) * q2 * q * (.125 - .0390625 * q2) / 3.;
    return (atan(d.x, max(d.y, 1e-6)) + d.x * d.y * correction / (1. + q2 * (.25 + q2 / 64.))) / 3.14159265;
  }

  // The brick surfaces in crypt.ts. Return position in brick lengths and courses, and metres to the outer bed of an arch.
  vec3 cryptBond(vec3 p, vec3 face) {
    p.y -= ${FLOOR.toFixed(3)};
    const float span = ${((CRYPT.x - 0.004) / 3).toFixed(7)};
    const float door = ${CRYPT.spring.toFixed(3)}, aisle = 2.05, vault = 2.72;
    // Fit 23, 4 and 9 courses between the floor and successive spring lines. Each successive slope is steeper.
    float row = max(p.y * (23. / door), 23. + (p.y - door) * (4. / (aisle - door)));
    row = max(row, 27. + (p.y - aisle) * (9. / (vault - aisle)));
    vec3 bond = vec3((abs(face.x) > .5 ? p.z : p.x) / .215, row, .25);

    // Three barrels. The longest edges of these bricks follow the length of each vault.
    if (p.y > vault - .01 && abs(p.x) <= ${CRYPT.x.toFixed(3)} && face.y < -.05) {
      float bay = clamp(floor(.5 * p.x / span + .5), -1., 1.);
      vec2 axes = vec2(span, .5);
      float turn = cryptArc(vec2(p.x - 2. * bay * span, p.y - vault) / axes, axes);
      return vec3(p.z / .215, 36. + 38. * (turn + .5 + bay), .25);
    }
    // Behind the apse the wall goes round in plan. Carry the same bond onto the two straight ends.
    const float back = ${(CRYPT.west + 0.01).toFixed(2)};
    if (p.z < back + 2.36 && face.z > .01) {
      vec2 axes = vec2(2.57, 2.35);
      float turn = cryptArc(vec2(p.x, p.z - back) / axes, axes);
      bond.x = (7.732 * turn + sign(p.x) * max(abs(p.x) - axes.x, 0.)) / .215;
      return bond;
    }

    // Round doorways through the stair walls and segmental openings through the two thinner dividers.
    bool entry = abs(p.x) > 2.;
    float radius = p.x < 0. ? ${CRYPT.south.toFixed(3)} : ${CRYPT.north.toFixed(3)};
    vec2 axes = entry ? vec2(radius) : vec2(1.89, .57);
    vec2 head = p.zy - (entry ? vec2(${CRYPT.z.toFixed(3)}, door) : vec2(-51.36, aisle));
    if (head.y < 0. || abs(head.x) > axes.x + .26 || head.y > axes.y + .26) return bond;
    vec2 inner = head / axes;
    if (abs(face.x) > .9) {
      // The projecting entrance band already has real edges. Leave the wall behind it in horizontal courses.
      if (abs(p.x) > ${STAIR_OUTER_X.toFixed(3)}) {
        if (abs(p.x) < ${(STAIR_OUTER_X + 0.07).toFixed(3)}) return bond;
      } else {
        // On the room side of the door only 85 mm separate the south arch from the vault.
        vec2 outerAxes = axes + (entry ? .075 : .215);
        vec2 outer = head / outerAxes;
        float b = length(outer);
        bond.z = clamp((b - 1.) / length(outer / outerAxes), -.25, .25);
        if (b > 1.) return bond;
        if (!entry) {
          // On a shallow arch the outer ellipse is wider and taller. Interpolate the offset t, then
          // refine length(head / (axes + t)) = 1 once so that the joints run straight across the ring.
          float a = length(inner), t = .215 * b * max(0., a - 1.) / (a - b);
          vec2 r = axes + t, d = head / r;
          t += .5 * (dot(d, d) - 1.) / dot(d, d / r);
          inner = head / (axes + clamp(t, 0., .215));
        }
      }
    }
    // Odd counts put one brick astride the crown. On a divider one length spans the whole 22 cm reveal.
    float count = entry ? (p.x < 0. ? 37. : 35.) : 55.;
    bond.y = (entry ? 23. : 27.) + count * (.5 - abs(cryptArc(inner, axes)));
    bond.x = entry ? p.x / .215 + .25 : sign(p.x) * 6. + .25;
    return bond;
  }
`;

const drawn = /* glsl */ `
  int stuffKind = int(floor(vStuff.y * 255. + .5));
  if (stuffKind >= ${String(PATTERNS)}) stuffKind = 0;
  vec3 stuffAxis = abs(vStuffFace);
  vec2 stuffPlace = stuffAxis.y > .65 ? vStuffAt.xz : vec2(stuffAxis.x > stuffAxis.z ? vStuffAt.z : vStuffAt.x, vStuffAt.y);
  // Grain stays in one frame as the masonry turns the corners and rolls overhead.
  if (stuffKind == 6) stuffPlace = vStuffAt.zy + vStuffAt.x * vec2(.93, .67);
  vec4 stuffTile = texture(stuffGrain, stuffPlace * .54);
  // Where the place jumps from one pair of axes to another a relief has to have died out, or its slope there is a line of dots. Reliefs swing about zero, so that dying out leaves no step.
  float stuffWhole = stuffAxis.y > .65 ? smoothstep(.65, .75, stuffAxis.y) : smoothstep(.65, .55, stuffAxis.y) * smoothstep(0., .22, abs(stuffAxis.x - stuffAxis.z));
  float stuffBump = 0., stuffRough = 0.;
  if (stuffKind == 1) {
    vec2 size = vec2(${COURSE.map((v) => v.toFixed(2)).join(', ')});
    vec2 cell = vec2(stuffPlace.x, stuffAxis.y > .65 ? stuffPlace.y : vStuffAt.y - ${FLOOR.toFixed(3)}) / size;
    cell.x += .5 * mod(floor(cell.y), 2.);
    float seed = stuffSeed(floor(cell) + 3.);
    float joint = max(ruledAt(cell.x, size.x, .0022), ruledAt(cell.y, size.y, .0022));
    diffuseColor.rgb *= (1. + .13 * (seed - .5) + .16 * (stuffTile.r - .5)) * (1. - .34 * joint);
  } else if (stuffKind == 6) {
    vec3 bond = cryptBond(vStuffAt, vStuffFace);
    float cloud = stuffTile.r - .5, grit = stuffTile.b - .5;
    vec2 cell = bond.xy + vec2(.005 * cloud, .016 * cloud + .004 * grit);
    cell.x += .5 * mod(floor(cell.y), 2.);
    float seed = stuffSeed(floor(cell) + 11.);
    float width = .0039 + .0018 * cloud + .0007 * grit;
    float joint = max(ruledAt(bond.z, 1., width), max(ruledAt(cell.x, .215, width), ruledAt(cell.y, .075, width)));
    vec3 clay = diffuseColor.rgb * (1. + .42 * (seed - .5) + .37 * cloud + .085 * grit);
    vec3 mortar = vec3(.34, .266, .205) * (1. + .29 * cloud + .12 * grit);
    diffuseColor.rgb = mix(clay, mortar, .66 * joint);
    stuffRough = .07 * grit;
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

/** A soft indoor reflection for the metalwork, before three.js applies its specular response. */
const mirror = /* glsl */ `
  #if defined(USE_LIGHT_PROBES_GRID) && defined(RE_IndirectSpecular)
    // The cases are inside the building. Across their metal, the lit vault yields to the darker sides
    // at the horizon. A pair of openings break the band. Broader reflections soften the edges.
    if (metalnessFactor > .3) {
      vec3 workMirror = transformNormalByInverseViewMatrix(reflect(-geometryViewDir, geometryNormal), viewMatrix);
      vec3 workTint = mix(fieldMean, fieldToward(workMirror), .6);
      vec3 workGrey = vec3(dot(workTint, vec3(.2126, .7152, .0722)));
      float blur = .056 + .62 * material.roughness;
      float rim = smoothstep(.17 - blur, .17 + blur, abs(workMirror.y - .065));
      float hollow = smoothstep(.87 - blur, .98 + blur, abs(dot(workMirror.xz, vec2(.8, -.6))));
      float room = mix(.26 + 2.96 * hollow, .84 + 1.06 * smoothstep(-.63, .72, workMirror.y), rim);
      vec3 local = room * mix(workTint, workGrey, .29);
      radiance = mix(radiance, local, smoothstep(.3, .8, metalnessFactor));
    }
  #endif`;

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
`;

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
    if (works) {
      fragment = after(fragment, '#include <lights_fragment_maps>', mirror);
      fragment = after(fragment, '#include <lights_fragment_end>', spot);
    }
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
