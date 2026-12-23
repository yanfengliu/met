/**
 * The carved plaster and stone of the Arms and Armor Court and the Medieval Sculpture Hall: one material that takes its colour from the mesh and draws the
 * ornament of a moulding by its uv (./armor-mesh.ts): a guilloche, scales, egg and dart, leaves, beads, rosettes, a running scroll, dentils, a plain roll.
 * The ornament bends the shading normal and darkens its own hollows, and fades to its mean as its repeat nears the size of a pixel, so that it neither
 * shimmers nor needs a texture. Patterns after the court's vault and cornice (docs/research/interior-images.md #P7 and #77). Two more kinds are the joints
 * of the hall's cut stone, two the folds of its statues' clothes and one their faces, and both floors share the program, so the page links one.
 */
import { MeshStandardMaterial, Vector3, Vector4 } from 'three';

import { grainTile } from '../finish-grain.js';

/** An ornament's number in a moulding's section (./armor-mesh.ts `section`). */
export const ORNAMENT = { guilloche: 1, scales: 2, eggs: 3, leaves: 4, beads: 5, rosettes: 6, scroll: 7, dentils: 8, roll: 9, blocks: 10, courses: 11, folds: 12, swags: 13, face: 14 } as const;

const carved = /* glsl */ `
  float knoll(vec2 d) { return sqrt(max(0., 1. - dot(d, d))); }

  // Height of an ornament in strip widths; p.x runs along the strip in strip widths, p.y across it from 0 to 1.
  float carving(int kind, vec2 p) {
    float y = p.y - .5;
    if (kind == 1) {
      // Two strands plaited round a row of bosses.
      float t = p.x * 4.833;
      float a = .25 * sin(t);
      float over = .09 * cos(t);
      float boss = knoll(vec2((fract(p.x / .65) - .5) * .65, y) / .1);
      return .17 * max(max(knoll(vec2(0., (y - a) / .15)) * (.86 + over), knoll(vec2(0., (y + a) / .15)) * (.86 - over)), .8 * boss) + .03 * knoll(vec2(0., y * 2.));
    }
    if (kind == 2) {
      // Three rows of round scales, each lapping the next.
      vec2 q = vec2(p.x * 4.2, p.y * 3.);
      float row = floor(q.x);
      vec2 f = vec2(q.x - row, fract(q.y + .5 * mod(row, 2.)) - .5);
      float d = length(vec2(f.x, f.y * 1.75));
      return d < .98 ? .05 + .07 * f.x - .05 * smoothstep(.75, .98, d) : .02;
    }
    if (kind == 3) {
      float x = (fract(p.x / .88) - .5) * .88;
      float e = length(vec2(x / .25, (y + .02) / .43));
      return e < 1. ? .04 + .2 * sqrt(1. - e * e) : .15 * smoothstep(1.08, 1.4, e) - .06 * smoothstep(.05, .0, abs(abs(x) - .4));
    }
    if (kind == 4) {
      float x = (fract(p.x / .74) - .5) * .74;
      float side = .35 * pow(max(p.y, 0.), .55) * (1. - .25 * smoothstep(.7, 1., p.y)) - abs(x);
      return smoothstep(-.01, .06, side) * (.09 + .07 * p.y) - .05 * smoothstep(.035, 0., abs(x)) * smoothstep(0., .05, side);
    }
    if (kind == 5) return .42 * knoll(vec2(fract(p.x) - .5, y) / .44);
    if (kind == 6) {
      vec2 q = vec2((fract(p.x / 1.5) - .5) * 1.5, y);
      float r = length(q);
      float petals = .5 + .5 * abs(cos(3. * atan(q.y, q.x)));
      float flower = r < .42 ? .13 * petals * smoothstep(.42, .3, r) + .1 * knoll(q / .11) : 0.;
      float leaf = .33 * (1. - pow(abs(y) * 2., 1.6)) - abs(abs(q.x) - .75);
      return max(flower, smoothstep(-.02, .07, leaf) * .1);
    }
    if (kind == 7) {
      // A stem winding from curl to curl, a flower in each.
      float side = mod(floor(p.x / 1.1), 2.) < .5 ? 1. : -1.;
      vec2 q = vec2((fract(p.x / 1.1) - .5) * 1.1, (y + .07 * side) * side);
      float r = length(q), turn = atan(q.y, q.x) / 6.2831853;
      float curl = abs(fract(r / .17 - turn) - .5) * .17;
      float stem = abs(y - .33 * side * cos(3.14159 * (q.x / 1.1)));
      float leaf = .5 + .5 * sin(26. * (r - turn));
      float h = .15 * knoll(vec2(0., curl / .06)) * step(.12, r) * step(r, .43) + .16 * knoll(q / .12);
      return max(h, .13 * knoll(vec2(0., stem / .055))) + .035 * leaf * step(r, .47);
    }
    if (kind == 8) return .3 * smoothstep(.33, .29, abs(fract(p.x / .9) - .5));
    if (kind == 12) {
      // Cloth falling in pipes, one to a unit of the length: narrow ridges of uneven height with wide hollows between, shallower toward the top.
      float x = p.x + .2 * sin(2.1 * p.x + 1.3) + .1 * sin(5. * p.y + p.x);
      float f = abs(fract(x) - .5) * 2., own = .5 + .5 * sin(7.3 * floor(x));
      return .08 + (.06 + .09 * own) * pow(1. - f, 1.5) * (1. - .6 * p.y);
    }
    if (kind == 13) {
      // Cloth hung from both sides, x from -1 to 1: folds that sag off the middle, each a lip that falls away steeply below and slowly above, and dies out to one side.
      float x = p.x + .12;
      float s = 5.6 * p.y - 2.5 * pow(abs(x), 1.4) + .4 * sin(2.3 * x + 6. * p.y);
      float f = fract(s), own = .5 + .5 * sin(4.7 * floor(s) + 1.);
      float lip = f < .2 ? smoothstep(0., .2, f) : pow(1. - (f - .2) / .8, 1.7);
      return .09 + (.05 + .1 * own) * lip * (.45 + .55 * sin(2.4 * x + 6.28 * own)) * (1. - .7 * smoothstep(.7, 1.05, abs(p.x)));
    }
    if (kind == 14) {
      // A face, x from ear to ear, y from chin to brow: sunk sockets, lowered lids, a long nose, a small mouth over a round chin.
      float x = abs(p.x);
      vec2 eye = vec2((x - .26) / .15, (p.y - .555) / .05);
      float h = .15 - .045 * exp(-dot(vec2(x - .26, p.y - .585) / vec2(.17, .065), vec2(x - .26, p.y - .585) / vec2(.17, .065)));
      h += .026 * exp(-dot(eye, eye) * 1.3) - .014 * exp(-pow((p.y - .525 - .02 * eye.x * eye.x) / .011, 2.)) * smoothstep(1.15, .6, abs(eye.x));
      h += .075 * exp(-pow(x / .05, 2.)) * smoothstep(.36, .42, p.y) * smoothstep(.72, .45, p.y) + .03 * exp(-dot(vec2(x - .055, p.y - .4) / vec2(.03, .025), vec2(x - .055, p.y - .4) / vec2(.03, .025)));
      h += .035 * exp(-pow(x / .11, 2.) - pow((p.y - .262) / .045, 2.)) - .03 * exp(-pow(x / .13, 2.) - pow((p.y - .264 - .1 * x * x) / .012, 2.));
      return h + .04 * exp(-pow(x / .13, 2.) - pow((p.y - .12) / .07, 2.));
    }
    return .5 * knoll(vec2(0., y * 1.92));
  }
`;

const names = /* glsl */ `
  varying vec3 vCourtPlace;
  varying vec3 vCourtNormal;
  varying vec2 vCarved;
`;

/** How a floor is laid: its slabs' length and its courses' width, how much the lengths differ, half a joint, and the two tints its slabs lie between. */
interface Laying {
  readonly slab: readonly [number, number];
  readonly uneven: number;
  readonly joint: number;
  readonly tints: readonly [readonly [number, number, number], readonly [number, number, number]];
  /** How far a slab's lightness may stand from the mean, as a share. */
  readonly mottle: number;
}

/**
 * Slabs in courses along x, each a little warmer or greyer than the next, with faint veins along them and fine dark joints; and the joints of cut stone
 * (`ORNAMENT.blocks`: an arch's voussoirs, one to a unit of the uv's x; `ORNAMENT.courses`: courses 0.46 m high of blocks 0.7 m long, the uv's x in metres).
 * The grain is the shared tile's.
 */
const slabs = /* glsl */ `
  uniform vec4 laySlab;
  uniform vec3 layTintA;
  uniform vec3 layTintB;
  uniform float layMottle;
  float slabSeed(vec2 block) {
    vec3 q = fract(block.xyx * vec3(.1031, .103, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // How dark the joints of a wall are, and how light the block is against the rest.
  vec2 cutStone(int kind, float x, float height) {
    vec2 size = kind == 10 ? vec2(1.) : vec2(.7, .46);
    vec2 q = kind == 10 ? vec2(x, .5) : vec2(x, height) / size;
    vec2 across = max(fwidth(q), vec2(1e-5));
    if (kind == 11) q.x += .5 * mod(floor(q.y), 2.);
    vec2 edge = abs(fract(q - .5) - .5), half1 = .004 / size;
    if (kind == 10) half1 = vec2(.008, 0.);
    vec2 soft = across * .7;
    vec2 cover = (1. - smoothstep(max(half1 - soft, vec2(0.)), half1 + soft, edge)) * min(vec2(1.), half1 / soft);
    return vec2(max(cover.x, cover.y), slabSeed(floor(q) + 11.) - .5);
  }
  // The slab's colour against the floor's mean, and in alpha what its veins and joints add to the roughness.
  vec4 slab(sampler2D tile, vec2 at) {
    vec2 size = laySlab.xy;
    vec2 across = max(fwidth(at), vec2(1e-5));
    vec2 q = at / size;
    float row = floor(q.y);
    float stretch1 = 1. + laySlab.z * (slabSeed(vec2(row, 9.)) - .5);
    size.x *= stretch1;
    q.x = q.x / stretch1 + slabSeed(vec2(row, 3.));
    vec2 block = vec2(floor(q.x), row);
    float a = slabSeed(block), b = slabSeed(block + 17.3);
    vec2 stretch = vec2(.31, 1.7);
    vec4 grain = textureGrad(tile, at * stretch + 7. * vec2(a, b), dFdx(at) * stretch, dFdy(at) * stretch);
    vec4 fine = texture(tile, at * 2.3);
    vec2 edge = abs(fract(q - .5) - .5) * size;
    vec2 soft = max(across * .6, vec2(.0003));
    vec2 cover = (1. - smoothstep(vec2(laySlab.w) - soft, vec2(laySlab.w) + soft, edge)) * min(vec2(1.), laySlab.w / soft);
    float joint = max(cover.x, cover.y);
    vec3 tint = mix(layTintA, layTintB, a) * (1. + layMottle * (b - .5));
    tint *= 1. + .2 * (grain.r - .5) - .16 * (grain.g - .09) + .07 * (fine.b - .5);
    return vec4(tint * (1. - .5 * joint), .12 * (grain.r - .5) + .3 * joint);
  }
`;

/** #P7, #77 and #78: honed marble in courses 0.475 m wide of slabs about 0.72 m long, rosier and greyer. */
const MARBLE: Laying = { slab: [0.72, 0.475], uneven: 0, joint: 0.0011, tints: [[1.05, 0.965, 0.965], [0.95, 1.015, 1.03]], mottle: 0.2 };

function carvedStone(name: string, roughness: number, floor: Laying | null = null): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, roughness, vertexColors: true });
  const lay = floor ?? MARBLE;
  material.onBeforeCompile = (shader) => {
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.uniforms['slabbed'] = { value: floor === null ? 0 : 1 };
    shader.uniforms['laySlab'] = { value: new Vector4(lay.slab[0], lay.slab[1], lay.uneven, lay.joint) };
    shader.uniforms['layTintA'] = { value: new Vector3(...lay.tints[0]) };
    shader.uniforms['layTintB'] = { value: new Vector3(...lay.tints[1]) };
    shader.uniforms['layMottle'] = { value: lay.mottle };
    shader.vertexShader = names + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
      vec4 courtPlace = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        courtPlace = instanceMatrix * courtPlace;
      #endif
      vCourtPlace = (modelMatrix * courtPlace).xyz;
      vCourtNormal = inverseTransformDirection(transformedNormal, viewMatrix);
      vCarved = uv;`);
    shader.fragmentShader = `${names}uniform sampler2D finishGrain;\nuniform int slabbed;\n${carved}${slabs}` + shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 axis = abs(vCourtNormal);
        vec2 face = axis.y > .65 ? vCourtPlace.xz : vec2(axis.x > axis.z ? vCourtPlace.z : vCourtPlace.x, vCourtPlace.y);
        vec4 grain = texture(finishGrain, face * .54);
        vec4 marble = vec4(0.);
        if (slabbed > 0) {
          marble = slab(finishGrain, face);
          diffuseColor.rgb *= marble.rgb;
        } else diffuseColor.rgb *= 1. + .07 * (grain.r - .5) + .08 * (grain.b - .5);
        int kind = int(floor(vCarved.y * .5 + .001));
        vec2 place = vec2(vCarved.x, vCarved.y - 2. * float(kind));
        vec2 acrossX = dFdx(vCarved), acrossY = dFdy(vCarved);
        float pixel = sqrt(max(dot(acrossX, acrossX), dot(acrossY, acrossY)));
        if (kind == 10 || kind == 11) {
          vec2 cut = cutStone(kind, vCarved.x, vCourtPlace.y - 4.11);
          diffuseColor.rgb *= (1. + .09 * cut.y) * (1. - .4 * cut.x);
          kind = 0;
        }
        float shown = kind > 0 ? 1. - smoothstep(.11, .42, pixel) : 0.;
        float height = shown > 0. ? carving(kind, place) : 0.;
        if (kind > 0) diffuseColor.rgb *= mix(.86, mix(.6, 1.03, smoothstep(0., .15, height)), shown);
        if (kind == 14) {
          // What is left of the paint: the line of the lashes, the brows, and red on the lips.
          float eye = (abs(place.x) - .26) / .15;
          float lash = exp(-pow((place.y - .527 - .02 * eye * eye) / .009, 2.)) * smoothstep(1.2, .75, abs(eye));
          float brow = exp(-pow((place.y - .665 + .022 * eye * eye) / .011, 2.)) * smoothstep(1.35, .8, abs(eye));
          float mouth = exp(-pow(place.x / .1, 2.) - pow((place.y - .264) / .034, 2.));
          float parted = exp(-pow(place.x / .12, 2.) - pow((place.y - .264 - .1 * place.x * place.x) / .008, 2.));
          diffuseColor.rgb *= (1. - shown * (.55 * lash + .3 * brow + .4 * parted)) * mix(vec3(1.), vec3(1., .72, .66), .55 * shown * mouth);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + marble.a, .1, 1.);')
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        if (shown > 0.) {
          float step1 = max(.012, .5 * pixel);
          vec2 slope = vec2(carving(kind, place + vec2(step1, 0.)), carving(kind, place + vec2(0., step1))) - height;
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec3 px = cross(dy, normal), py = cross(normal, dx);
          vec3 alongStrip = px * acrossX.x + py * acrossY.x, overStrip = px * acrossX.y + py * acrossY.y;
          vec3 bend = slope.x * alongStrip / max(length(alongStrip), 1e-9) + slope.y * overStrip / max(length(overStrip), 1e-9);
          normal = normalize(normal - shown * .8 * bend / step1);
          // The undercut side of a fold keeps no polish: bent past the eye's edge it would shine as glass does at a glance.
          roughnessFactor = mix(roughnessFactor, 1., shown * smoothstep(1.2, 2.6, length(slope) / step1));
        }`);
  };
  material.customProgramCacheKey = () => 'met-carved-stone';
  return material;
}

/** The court's plaster, limestone and painted trim. */
export const courtStone = carvedStone('mmwCourtStone', 0.84);
/** The court's floor: a satin polish that shows the windows as soft patches (#78). */
export const courtFloor = carvedStone('mmwCourtFloor', 0.36, MARBLE);
/** The Medieval Sculpture Hall's plaster, warm grey stone and door cases. */
export const hallStone = carvedStone('core.hallStone', 0.88);
/** Its statues, stone and wood, painted and rubbed: they shine where the lamps strike them (#72). */
export const hallStatue = carvedStone('core.hallStatue', 0.5);
/** The hall's floor (#72): dull flagstones of many lengths in courses about 0.6 m wide, olive, taupe and a pinkish brown, with wide joints. */
export const hallFlags = carvedStone('core.hallFlags', 0.62, { slab: [1.02, 0.61], uneven: 0.8, joint: 0.004, tints: [[1.12, 0.96, 0.86], [0.95, 1.01, 0.98]], mottle: 0.24 });
