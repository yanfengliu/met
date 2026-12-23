/**
 * The Roman court's floor, one polished plane that its material draws from the place on it. Measured and read in docs/research/interior-images.md #P6, #113,
 * #114, #115 and #117:
 * - under and between the columns, slabs of blue-black slate, a joint across them at each bay's middle;
 * - in each of the five by three bays a panel, its edge 0.58 m from the column axes: a thin band of dark breccia, a band of cream marble 16 cm wide, then a
 *   field. In the corner panels and every other one that field is purple-red breccia with a disc of green in it, 2.8 m across; in the others green, with a square of red;
 * - round that rectangle the covered walk's mosaic of dark tesserae, edged by a broad and a narrow white band, and sown with small crosses of five white
 *   squares, half a metre apart in rows that step sideways. The walk's four corners are squares of their own, with white lines one inside the other;
 * - in the middle of each side of the walk, a mosaic mat.
 * Each stone has the colour a polished slab of it has in even light, as a linear reflectance; the pebbles are drawn at random and are no copy of the real ones.
 */
import { Color, MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { polished } from '../floor-gloss.js';
import { reflects } from '../reflects.js';
import { BAY_Z, COLUMN_LINE, DORIC, ROW_X, WALLS, grown } from './roman-plan.js';

const list = (values: readonly number[]): string => values.map((v) => v.toFixed(3)).join(', ');
const SLABS = grown(COLUMN_LINE, DORIC.plinth);

const declarations = /* glsl */ `
  varying vec3 vBuildingPosition;
  varying vec3 vBuildingNormal;
  uniform sampler2D finishGrain;

  const float bayX[6] = float[6](${list(ROW_X)});
  const float bayZ[4] = float[4](${list(BAY_Z)});
  const vec4 slabs = vec4(${list(SLABS)});
  const vec4 walk = vec4(${list([WALLS.south, WALLS.west, WALLS.north, WALLS.east])});

  // Linear reflectances.
  const vec3 slate = vec3(.031, .036, .045);
  const vec3 cream = vec3(.56, .41, .30);
  const vec3 darkStone = vec3(.034, .037, .040);
  const vec3 whiteStone = vec3(.50, .48, .43);

  // Three even numbers from 0 to 1 for a cell, the same on every machine.
  vec3 chance(ivec2 cell, int salt) {
    uvec3 v = uvec3(uvec2(cell + 65536), uint(salt)) * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return vec3(v >> 8u) / 16777215.;
  }

  // The part of a pixel, f wide, that a strip from a to b covers.
  float strip(float d, float a, float b, float f) {
    return clamp((min(d + .5 * f, b) - max(d - .5 * f, a)) / f, 0., 1.);
  }

  // The deepest pebble over p among those sown one to a cell: how far inside it p lies, in its radii, that radius, and two numbers of its own.
  // Four cells are enough: a pebble's farthest edge is within one cell's width of its cell's middle.
  vec4 pebble(vec2 p, float size, vec2 radii, int salt) {
    ivec2 at = ivec2(floor(p / size - .5));
    vec4 best = vec4(-9., 1., 0., 0.);
    for (int j = 0; j <= 1; j++) for (int i = 0; i <= 1; i++) {
      ivec2 cell = at + ivec2(i, j);
      vec3 a = chance(cell, salt);
      vec3 b = chance(cell, salt + 1);
      vec2 d = p / size - (vec2(cell) + .5 + .5 * (a.xy - .5));
      vec2 e = normalize(b.xy - .4999);
      d = vec2(dot(d, e), dot(d, vec2(-e.y, e.x)) * (1. + .9 * fract(7. * b.x)));
      float r = mix(radii.x, radii.y, a.z);
      float deep = r - length(d);
      if (deep > best.x) best = vec4(deep, r, b.z, fract(9. * b.y));
    }
    return vec4(best.x / best.y, best.y * size, best.zw);
  }

  // Gravel packed close: how far inside its stone p lies, in cells, and two numbers of that stone's own.
  vec3 gravel(vec2 p, float size, int salt) {
    vec2 q = p / size;
    ivec2 at = ivec2(floor(q));
    float near = 9., next = 9.;
    vec3 own = vec3(0.);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      ivec2 cell = at + ivec2(i, j);
      vec3 a = chance(cell, salt);
      float d = length(q - vec2(cell) - .14 - .72 * a.xy) + .16 * a.z;
      if (d < near) { next = near; near = d; own = vec3(a.z, a.x, a.y); }
      else next = min(next, d);
    }
    return vec3(next - near, own.xy);
  }

  // A pebble's own colour: n picks its kind, m varies it. Green breccia (kind 0) or red (1).
  vec3 pebbleColour(float n, float m, float kind) {
    vec3 green = n < .3 ? vec3(.060, .083, .072) : n < .52 ? vec3(.105, .138, .118) : n < .7 ? vec3(.019, .027, .026) : n < .8 ? vec3(.056, .078, .028)
      : n < .93 ? vec3(.19, .22, .19) : vec3(.40, .42, .36);
    vec3 red = n < .3 ? vec3(.084, .044, .039) : n < .55 ? vec3(.023, .023, .028) : n < .74 ? vec3(.135, .078, .069) : n < .88 ? vec3(.056, .050, .050)
      : n < .96 ? vec3(.24, .18, .15) : vec3(.38, .34, .29);
    return mix(green, red, kind) * (.72 + .56 * m);
  }

  // Breccia, close-packed from gravel to a hand's breadth. Each size goes over to the stone's mean as a pixel grows past it; \`pixel\` is the side of a square as
  // large as the pixel's patch of floor, since a pebble seen at a slant is still drawn across the view.
  vec3 breccia(vec2 p, float kind, float pixel, vec4 grain) {
    vec4 warp = texture(finishGrain, p * .9 + .31);
    vec2 q = p + .03 * (warp.rb - .5);
    // The red stone has stretches where the ground shows and only a third of the gravel lies in it.
    float full = mix(1., smoothstep(.2, .36, texture(finishGrain, p * .16 + .7).r), kind);
    vec3 mean = mix(vec3(.077, .099, .083), mix(vec3(.047, .022, .020), vec3(.076, .049, .045), full), kind);
    vec3 ground = mix(vec3(.026, .038, .032), vec3(.047, .022, .020), kind) * (1. + .9 * (grain.r - .5) + 1.1 * (warp.b - .5));
    vec3 g = gravel(q + 5.3, .034, 41);
    vec3 stone = mix(ground, pebbleColour(g.y, g.z, kind), max(full, step(.66, g.z)) * smoothstep(.05, .12 + pixel / .034, g.x));
    stone = mix(stone, mean, smoothstep(.007, .026, pixel));
    vec4 b = pebble(q + 3.7, .085, vec2(.08, .56), 23);
    float on = smoothstep(-.02, .05 + pixel / b.y, b.x) * (1. - smoothstep(.028, .09, pixel));
    stone = mix(stone, pebbleColour(b.z, b.w, kind) * (1. - .3 * (1. - smoothstep(.0, .2, b.x))) * (1. + 1.2 * (warp.g - .1)), on);
    b = pebble(q, .27, vec2(-.25, .42), 11);
    on = smoothstep(-.02, .03 + pixel / b.y, b.x) * (1. - smoothstep(.07, .24, pixel));
    return mix(stone, pebbleColour(b.z * .97, b.w, kind) * (1. - .3 * (1. - smoothstep(.0, .12, b.x))) * (1. + 1.8 * (texture(finishGrain, p * 1.7 + b.zw).g - .1)), on);
  }

  // How much of the pixel the walk's white crosses cover: five squares of side a, at the corners and the middle of one three times as wide.
  float crosses(vec2 p, vec2 f) {
    const float a = .033;
    // Points at whole and at half steps both ways, whichever is nearer.
    vec2 q = p / .51;
    vec2 u = fract(q) - .5;
    vec2 v = fract(q + .5) - .5;
    vec2 d = abs(dot(u, u) < dot(v, v) ? u : v) * .51;
    float middle = strip(d.x, -.5 * a, .5 * a, f.x) * strip(d.y, -.5 * a, .5 * a, f.y);
    float corner = strip(d.x, .5 * a, 1.5 * a, f.x) * strip(d.y, .5 * a, 1.5 * a, f.y);
    return min(1., middle + corner);
  }

  // A mosaic's tesserae, 14 mm wide in rows: x the tone of each one, y the mortar between them. Even where they are too small to see.
  vec2 tesserae(vec2 p, float pixel) {
    vec2 q = p / .0145;
    q.x += .5 * chance(ivec2(int(floor(q.y)), 3), 5).x;
    vec2 e = abs(fract(q) - .5);
    float see = 1. - smoothstep(.003, .011, pixel);
    float tone = chance(ivec2(floor(q)), 7).x - .5;
    return vec2(tone, smoothstep(.36, .5, max(e.x, e.y))) * vec2(see, see) + vec2(0., .28 * (1. - see));
  }

  // The nested bands of the walk's fields, by the distance in from the field's edge.
  float bands(float d, float f) {
    return strip(d, .07, .235, f) + strip(d, .328, .425, f);
  }

  // A mat of half size h about its middle: a white line, a row of scallops, a broad band, and hexagons inside.
  float mat(vec2 p, vec2 h, vec2 f) {
    vec2 e = h - abs(p);
    float d = min(e.x, e.y);
    float w = e.x < e.y ? f.x : f.y;
    float along = e.x < e.y ? p.y : p.x;
    float white = strip(d, 0., .035, w) + strip(d, .2, .3, w);
    float scallop = length(vec2(mod(along, .15) - .075, d - .19));
    white += (d > .06 && d < .19 ? 1. : 0.) * strip(scallop, .055, .085, w);
    if (d > .36) {
      vec2 q = p / .42;
      q = vec2(q.x * 1.1547, q.y + mod(floor(q.x * 1.1547), 2.) * .5);
      vec2 c = abs(mod(q, 1.) - .5);
      float hex = abs(max(c.x * 1.5 + c.y, c.y * 2.) - 1.) * .18;
      white += strip(hex, 0., .012, w) + strip(length((fract(q) - .5) * .42), 0., .045, w);
    }
    return min(1., white);
  }
`;

const paint = /* glsl */ `
  #include <color_fragment>
  vec2 p = vBuildingPosition.xz;
  vec2 f = max(vec2(1e-5), abs(dFdx(p)) + abs(dFdy(p)));
  float pixel = max(f.x, f.y);
  vec2 px = dFdx(p), py = dFdy(p);
  float across = 1.2 * sqrt(max(1e-10, abs(px.x * py.y - px.y * py.x)));
  vec4 grain = texture(finishGrain, p * .54);
  float ground = .2;
  vec3 stone;
  vec2 inset = min(p - slabs.xy, slabs.zw - p);
  if (min(inset.x, inset.y) > 0.) {
    // Which bay, and how far inside its panel.
    int i = p.x < bayX[1] ? 0 : p.x < bayX[2] ? 1 : p.x < bayX[3] ? 2 : p.x < bayX[4] ? 3 : 4;
    int j = p.y < bayZ[1] ? 0 : p.y < bayZ[2] ? 1 : 2;
    vec2 low = vec2(bayX[i], bayZ[j]);
    vec2 high = vec2(bayX[i + 1], bayZ[j + 1]);
    vec2 middle = .5 * (low + high);
    vec2 h = .5 * (high - low) - ${DORIC.plinth.toFixed(2)};
    vec2 e = h - abs(p - middle);
    float d = min(e.x, e.y);
    float w = e.x < e.y ? f.x : f.y;
    vec2 off = abs(p - middle);
    if (d > -w) {
      bool disc = (i + j) % 2 == 0;
      // The disc nearly fills its field; the square leaves a border of 38 cm.
      float round = length(p - middle) - .868 * (min(h.x, h.y) - .2405);
      float inner = disc ? strip(round, -9., 0., pixel) : strip(d - .6255, 0., 9., w);
      float edge = strip(d, -9., .078, w);
      // Red in the disc panels' field and the squares, green round them; the outer edge is the other of the two.
      float red = disc ? mix(1., 0., inner) : mix(0., 1., inner);
      red = mix(red, disc ? 0. : 1., edge);
      stone = breccia(p + vec2(7.3 * inner, 0.), red, across, grain);
      // Its streaks run along the band.
      vec2 run = e.x < e.y ? p.yx : p;
      vec4 streak = texture(finishGrain, run * vec2(.35, 3.1));
      vec3 veined = cream * (1. + vec3(.5, .8, 1.) * (.5 * (streak.r - .5) + .3 * (streak.b - .5)));
      stone = mix(stone, veined, strip(d, .078, .2405, w));
      // Hair joints: round the inner figure, and one across the middle of each slab.
      float seam = strip(abs(disc ? round : d - .6255), 0., .0022, disc ? pixel : w);
      seam = max(seam, d > .2405 ? strip(off.y, 0., .002, f.y) : 0.);
      stone = mix(stone, vec3(.3, .29, .27), .7 * seam);
      ground = .16;
      if (d < 0.) stone = mix(slate, stone, clamp(d / w + 1., 0., 1.));
    } else {
      vec3 tone = chance(ivec2(i + (p.x > middle.x ? 1 : 0), j + (p.y > middle.y ? 1 : 0)), e.x < e.y ? 31 : 37);
      stone = slate * (1. + .3 * (tone.x - .5) + .55 * (grain.r - .5) + .5 * (grain.b - .5));
      float joint = max(e.x < 0. ? strip(off.y, 0., .0022, f.y) : 0., e.y < 0. ? strip(off.x, 0., .0022, f.x) : 0.);
      stone = mix(stone, vec3(.36, .37, .38), .8 * joint);
      ground = .15;
    }
  } else {
    // The covered walk: a field on each side, and a square at each corner.
    vec2 low = vec2(p.x < slabs.x ? walk.x : p.x < slabs.z ? slabs.x : slabs.z, p.y < slabs.y ? walk.y : p.y < slabs.w ? slabs.y : slabs.w);
    vec2 high = vec2(p.x < slabs.x ? slabs.x : p.x < slabs.z ? slabs.z : walk.z, p.y < slabs.y ? slabs.y : p.y < slabs.w ? slabs.w : walk.w);
    vec2 middle = .5 * (low + high);
    vec2 h = .5 * (high - low);
    vec2 e = h - abs(p - middle);
    float d = min(e.x, e.y);
    float w = e.x < e.y ? f.x : f.y;
    bool corner = (p.x < slabs.x || p.x > slabs.z) && (p.y < slabs.y || p.y > slabs.w);
    float white = bands(d, w);
    if (corner) {
      white += strip(d, .95, 1.05, w) + strip(d, 1.18, 1.24, w) + strip(d, 1.95, 2.05, w);
      if (d > 2.2) white += crosses(p - middle, f);
    } else {
      vec2 size = h.x > h.y ? vec2(2.1, 1.35) : vec2(1.35, 2.1);
      vec2 q = p - middle;
      if (all(lessThan(abs(q), size + .06))) white += all(lessThan(abs(q), size)) ? mat(q, size, f) : 0.;
      else if (d > .47) {
        // The second row out from the slabs has a cross on the side's middle.
        vec2 out2 = max(slabs.xy - p, p - slabs.zw);
        white += crosses(out2.x > out2.y ? vec2(out2.x - .785, q.y) : vec2(q.x, out2.y - .785), f);
      }
    }
    white = min(1., white);
    // Rows run along the white bands and slantwise over the dark ground.
    vec2 rows = white > .5 ? p : mat2(.7071, .7071, -.7071, .7071) * p;
    vec2 bits = tesserae(rows, pixel);
    stone = mix(darkStone * (1. + .9 * bits.x), whiteStone * (1. + .22 * bits.x), white);
    stone = mix(stone, mix(vec3(.11, .11, .105), vec3(.3, .29, .26), white), .5 * bits.y) * (1. + .25 * (grain.r - .5));
    ground = .34;
  }
  diffuseColor.rgb *= stone;
`;

/** The floor's material, which mirrors the room as the museum's other polished floors do (../polished-floors.ts). */
export const romanFloor = ((): MeshStandardMaterial => {
  const material = new MeshStandardMaterial({ name: 'romanCourtFloor', color: new Color('#ffffff'), roughness: 0.2, metalness: 0 });
  material.customProgramCacheKey = () => 'met-roman-floor';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.vertexShader = `varying vec3 vBuildingPosition;\nvarying vec3 vBuildingNormal;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 buildingLocal = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        buildingLocal = instanceMatrix * buildingLocal;
      #endif
      vBuildingPosition = (modelMatrix * buildingLocal).xyz;
      vBuildingNormal = inverseTransformDirection(transformedNormal, viewMatrix);`)}`;
    shader.fragmentShader = declarations + shader.fragmentShader
      .replace('#include <color_fragment>', paint)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = ground;');
  };
  // By area: a sixth slate, a sixth panels, the rest mosaic, a sixth of that white.
  return reflects(polished(material, 'both'), [0.105, 0.1, 0.092]);
})();
