/**
 * The skin of the ground: grass, worn earth, leaf litter, paths and streets, told apart by the land map (./land-map.ts). `turf` gives it to the site's own
 * lawns, and `landMaterial` to the ground beyond, so neither shows where the other begins.
 * Colours are linear reflectances: dense turf sends back about 10% of the green light, trodden earth 10%, worn city asphalt 11%, old concrete 17%.
 */
import { Color, MeshStandardMaterial, Vector3 } from 'three';
import type { DataTexture, IUniform } from 'three';

import { CURB_EAST_Z, CURB_WEST_Z, SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { grainTile } from '../model/finish-grain.js';
import { PARK_EDGE_Z } from '../model/site/ground.js';
import { BLADE_TILE } from './blade-tile.js';
import { CELL, COLUMNS, ROWS, TALLEST, WIDEST } from './crowns-far.js';
import { CITY_ROAD, roadUniforms } from './city-road.js';
import { CITY_SUN } from './city-sun.js';
import { LAWNS, MAP, PARK, RIVER } from './land.js';
import { REACH } from './land-map.js';
import { PICTURES } from './pictures.js';
import { TRAIL_MARKS, WAY_MARKS } from './way-marks.js';

/** How far along East Drive its strip counts from 1 toward 2 in `uv.y`, metres (src/model/site/paths.ts). */
export const DRIVE_ALONG = 2000;

/** The avenue's five lanes (src/model/site/avenue.ts), each this wide, metres. */
const AVENUE_LANES = 5;
const LANE = (CURB_EAST_Z - CURB_WEST_Z) / AVENUE_LANES;

/** What reads the map and paints a lawn, for either kind of shader. */
export const LAND_PARS = /* glsl */ `
uniform sampler2D landMap;
uniform sampler2D landGrain;
/** How worn the ground last painted is, and how lush its grass, 0 to 1. */
float landBare;
float landLush;
/** The blades at this point (./blade-tile.ts); their average, where none are drawn. */
vec4 landBlade = vec4(.5, .5, .5, 0.);
/** The grain at two turned scales at once, so no repeat shows. */
vec4 landLoose(vec2 p) {
  return clamp((texture2D(landGrain, p) + texture2D(landGrain, vec2(.829 * p.x - .559 * p.y, .559 * p.x + .829 * p.y) * .737 + .37) - 1.) * .78 + .5, 0., 1.);
}
/** Metres inside a paved way (r) and a water (g); trees, or the place across a road of the park (b); bare earth under 0.5 and the park's roads over it (a). */
vec4 landAt(vec2 at) {
  vec4 m = texture2D(landMap, (at - vec2(${MAP.x0.toFixed(1)}, ${MAP.z0.toFixed(1)})) / ${MAP.side.toFixed(1)});
  return vec4((m.rg - .5) * ${(2 * REACH).toFixed(1)}, m.ba);
}
/** How far inside one of the park's great mown lawns a point lies: 1 well within it, 0 outside. */
float landMown(vec2 p) {
  float r = 9.;
${LAWNS.slice(0, 3).map(({ at, half }) => `  r = min(r, length((p - vec2(${at[0].toFixed(1)}, ${at[1].toFixed(1)})) / vec2(${half[0].toFixed(1)}, ${half[1].toFixed(1)})));`).join('\n')}
  return 1. - smoothstep(.86, 1.02, r);
}
${TRAIL_MARKS}
/** Grass under trees and by paths: how lush, how worn, and what lies on it. */
vec3 landGrass(vec3 p, vec4 here, float away) {
  vec4 broad = landLoose(p.xz * .0097);
  vec4 middle = landLoose(p.zx * .061 + broad.r * .1);
  vec4 tuft = mix(landLoose(p.xz * .67), vec4(.5), smoothstep(60., 320., away));
  vec4 grit = mix(texture2D(landGrain, p.xz * vec2(3.1, 2.7) + tuft.r * .06), vec4(.45, .5, .35, .5), smoothstep(8., 40., away));
  // North of the museum the lawns are walked on and light; those by East Drive and past it are fenced, long and dark (exterior-images.md #74).
  float kept = 1. - smoothstep(-192., -174., p.z);
  float mown = p.z < -200. ? landMown(p.xz) : 0.;
  float lush = clamp(mix(mix(.32, .96, kept), .64, mown) + (1.5 - 1.1 * mown - .4 * kept) * (broad.r - .5) + (.9 - .5 * mown) * (middle.r - .5), 0., 1.);
  // The mower's stripes, 2.4 m wide, up one and down the next, until a pixel is about as deep as one. Read from the eye's height, since the blades' own shader has no fwidth.
  if (mown > 0.) lush += .13 * mown * (1. - smoothstep(800., 2200., away * away / max(1., cameraPosition.y - p.y))) * (smoothstep(-.35, .35, sin((p.x + .45 * p.z) * 1.194)) - .5);
  vec3 grass = mix(vec3(.07, .097, .0145), vec3(.0195, .04, .0041), lush);
  grass *= (.73 + .5 * tuft.r) * (.18 + 1.64 * landBlade.r);
  grass = mix(grass, grass * vec3(1.35, 1.08, .8), .8 * (landBlade.g - .5));
  grass = mix(grass, vec3(.17, .15, .07) * (.35 + 1.1 * landBlade.r), landBlade.a);
  // Clover and dry blades.
  grass = mix(grass, vec3(.115, .13, .05), .35 * smoothstep(.66, .8, middle.b) * smoothstep(.5, .7, tuft.b));
  // Feet wear the edges of a path, and the shade of a crown thins what grows under it.
  float feet = smoothstep(-2.6, .15, here.r + 2.6 * (middle.r - .5) + 1.2 * (tuft.r - .5)) * (.4 + .6 * smoothstep(.42, .62, broad.r));
  // The woods beyond the site begin raggedly a little past its edge.
  float past = max(max(${SITE_MIN_X.toFixed(1)} - p.x, p.x - ${SITE_MAX_X.toFixed(1)}), ${SITE_MIN_Z.toFixed(1)} - p.z);
  float wood = here.b * (1. - smoothstep(.5, .8, here.a)) * (past > 0. ? smoothstep(1., 9., past + 7. * (middle.r - .5)) : 1.);
  // Ivy and low plants hold part of the ground under the crowns, away from the paths, darker than any grass.
  float ivy = wood > .02 ? wood * smoothstep(.5, .58, landLoose(p.zx * .037 + .63).r + .12 * (tuft.r - .5)) * smoothstep(.3, 1.6, -here.r) : 0.;
  grass = mix(grass, vec3(.03, .054, .011) * (.55 + .9 * tuft.r) * (.4 + 1.2 * grit.r), .75 * ivy);
  float shade = wood * (1. - ivy) * smoothstep(.36, .62, tuft.r * .5 + middle.r * .5 + .08);
  float worn = clamp(1. - 2. * here.a, 0., 1.);
  float bare = clamp(max(feet * .85, max(shade * .72, smoothstep(.34, .6, worn + .8 * (middle.r - .5) + 1.1 * (tuft.r - .5) + .3 * (tuft.b - .5)))), 0., 1.);
  bare = smoothstep(.2, .8, bare + (grit.r - .5) * .5 + (tuft.b - .5) * .3 - .5 * (landBlade.b - .5));
  bare = max(bare, 1. - smoothstep(-.1, .2, landTrail(p.xz) + .55 * (tuft.r - .5) + .4 * (middle.r - .5)));
  landBare = bare;
  landLush = lush;
  vec3 earth = mix(vec3(.14, .105, .062), vec3(.235, .178, .112), middle.r) * (.72 + .55 * grit.r);
  // Last year's leaves, where trees stand.
  float litter = wood * smoothstep(.6, .72, grit.b * .55 + tuft.b * .45);
  earth = mix(earth, vec3(.16, .105, .05) * (.6 + .8 * tuft.g), litter * .7);
  return mix(grass, earth, bare);
}
`;

const PAVED_PARS = /* glsl */ `
uniform sampler2D landBlades;
varying vec3 vLand;
float landRough = 1.;
float landLit = 1.;
float landWet = 0.;
/** How much of the point is grass or earth, which keep none of the sheen that a smooth face shows an eye that looks along it. */
float landDull = 0.;
/** Reads the blades under this point, from one of two turned lays of the tile, so that no repeat shows. */
void landMow(vec2 p, float away) {
  if (away > 60.) return;
  vec2 other = vec2(.731 * p.x - .682 * p.y, .682 * p.x + .731 * p.y) * ${(0.93 / BLADE_TILE).toFixed(3)} + .37;
  vec4 a = texture2D(landBlades, p * ${(1 / BLADE_TILE).toFixed(3)}), b = texture2D(landBlades, other);
  landBlade = mix(mix(a, b, smoothstep(.44, .56, texture2D(landGrain, p * .29).r)), landBlade, smoothstep(30., 60., away));
}
/** How far a point of the avenue lies from the middle of its lane, metres: ${String(AVENUE_LANES)} lanes from curb to curb. */
float landLane(float z) { return abs(fract((z - ${CURB_WEST_Z.toFixed(2)}) / ${LANE.toFixed(3)}) - .5) * ${LANE.toFixed(3)}; }
/** Asphalt: laid in lanes, patched where it was opened, its stones worn bright by wheels and dark between them where engines drip. */
vec3 landTar(vec2 p, float away) {
  vec4 broad = landLoose(p * .023);
  vec4 grit = mix(landLoose(p * .9), vec4(.5), smoothstep(25., 90., away));
  vec4 stones = mix(texture2D(landGrain, p * 2.3), vec4(.5), smoothstep(5., 25., away));
  vec3 tar = vec3(.1, .098, .094) * (.74 + .42 * broad.r + .1 * grit.r) * (1. + .5 * (stones.b - .5));
  if (p.y > ${CURB_WEST_Z.toFixed(2)} && p.y < ${CURB_EAST_Z.toFixed(2)}) {
    float off = landLane(p.y);
    tar *= 1. + .07 * (1. - smoothstep(.12, .34, abs(off - .8))) - .13 * (1. - smoothstep(.1, .42, off)) * (.4 + 1.2 * landLoose(p * vec2(.045, .3)).r);
  }
  vec2 cell = floor(p / vec2(13., 5.2));
  float pick = fract(sin(dot(cell, vec2(41.7, 289.3))) * 4373.1);
  vec2 in_ = abs(p - (cell + .5) * vec2(13., 5.2)) - vec2(1.4 + 4.2 * fract(pick * 7.), .5 + 1.5 * fract(pick * 13.));
  float edge = max(in_.x, in_.y);
  float soft = max(.02, fwidth(p.x) + fwidth(p.y));
  float patch_ = step(.78, pick) * (1. - smoothstep(-soft, soft, edge));
  tar = mix(tar, tar * (pick > .89 ? 1.14 : .85), patch_);
  tar *= 1. - .18 * step(.78, pick) * (1. - smoothstep(.02, .02 + soft, abs(edge))) * (1. - smoothstep(20., 60., away));
  return tar;
}
/** A footpath's asphalt: rolled in one breadth and greyed by weather, its stones laid bare, damp in places, cracked, a fallen leaf here and there. */
vec3 landPath(vec2 p, float away) {
  vec4 broad = landLoose(p * .041);
  vec4 grit = mix(texture2D(landGrain, p * 1.7), vec4(.5), smoothstep(8., 40., away));
  vec3 path = vec3(.19, .163, .135) * (.7 + .4 * broad.r + .22 * grit.b);
  if (away > 45.) return path;
  float near_ = 1. - smoothstep(12., 45., away);
  vec4 cloud = landLoose(p * .31);
  path *= 1. - .2 * near_ * smoothstep(.52, .68, cloud.r);
  path *= 1. + .55 * (texture2D(landGrain, p * 4.7).b - .5) * (1. - smoothstep(2., 12., away));
  // A crack follows one level of the smooth part of the grain, drawn out so that few close on themselves.
  float crack = abs(textureLod(landGrain, vec2(p.x + .4 * p.y, p.y - .4 * p.x) * vec2(.031, .13) + 3., 1.5).r - .5);
  path *= 1. - .3 * near_ * (1. - smoothstep(.001, .006 + .0003 * away, crack)) * smoothstep(.5, .6, broad.r + .3 * (cloud.r - .5));
  float leaf = smoothstep(.9, .95, texture2D(landGrain, p * .097 + .4).b) * smoothstep(.46, .6, cloud.a);
  return mix(path, mix(vec3(.17, .16, .045), vec3(.13, .085, .04), step(.5, fract(p.x * .37 + p.y * .53))), .8 * leaf * near_);
}
/** Concrete flags five feet square, the way the city lays its sidewalks. */
vec3 landWalk(vec2 p, float away) {
  vec4 broad = landLoose(p * .037);
  vec4 grit = mix(landLoose(p * 1.3), vec4(.5), smoothstep(12., 50., away));
  vec2 cell = floor(p / 1.52);
  float tone = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 d = abs(fract(p / 1.52) - .5) * 1.52;
  float soft = max(.006, .7 * max(fwidth(p.x), fwidth(p.y)));
  float joint = smoothstep(.752 - soft, .752 + soft, max(d.x, d.y)) * (1. - smoothstep(.12, .5, soft));
  return vec3(.188, .183, .173) * (.78 + .3 * broad.r + .12 * grit.r) * (.94 + .12 * tone) * (1. - .45 * joint);
}
/** Road paint: greyed by rubber, and worn through to the tar in flecks no wider than a thumb, most where the wheels run. Its edges stay as straight as laid. */
vec3 landPaint(vec3 tar, vec2 p, float away) {
  vec4 broad = landLoose(p * .31);
  vec4 streak = landLoose(p * vec2(.17, 1.9) + 3.);
  float wheels = (1. - smoothstep(.1, .5, abs(landLane(p.y) - .8))) * (.5 + broad.r);
  float left = smoothstep(.06, .24, landLoose(p * vec2(4.1, 6.3) + 1.7).r + .3 * (streak.r - .5) - .1 * wheels);
  left = mix(left, .95 - .1 * wheels, smoothstep(7., 24., away));
  return mix(tar, vec3(.42, .413, .393) * (.8 + .36 * streak.r) * (1. - .2 * wheels), left);
}
/** A painted line off metres from its middle, half_ to either side, worn thin. */
vec3 landLine(vec3 tar, vec3 paint, float off, float half_, vec3 p) {
  float soft = max(.012, .7 * fwidth(off));
  float line = (1. - smoothstep(half_, half_ + soft, abs(off))) * min(1., 2. * half_ / soft);
  return mix(tar, paint, line * (.55 + .5 * texture2D(landGrain, p.xz * .7).r));
}
/** A way's edge: earth and grass creep over the last hand's breadth of it. */
vec3 landEdge(vec3 paved, vec4 here, vec3 p, float away) {
  float ragged = .3 * (texture2D(landGrain, p.xz * .53).r - .5) + .22 * (texture2D(landGrain, p.zx * 2.3).r - .5);
  float soft = max(.03, .7 * fwidth(here.r));
  landMow(p.xz, away);
  float way = smoothstep(-soft, soft, here.r - .1 + ragged - .25 * (landBlade.b - .5));
  landDull = 1. - way;
  return mix(landGrass(p, here, away), paved, way);
}
${WAY_MARKS}`;

/** Where the sun stands, for the shade that the trees and the houses beyond the site throw; not up while the page draws none of them. */
const SUN = { value: new Vector3() };
export function sunLand(toSun: Vector3 | null): void {
  if (toSun === null) SUN.value.set(0, 0, 0);
  else SUN.value.copy(toSun);
}

/** How much sun the trees beyond the site let through to the ground: each crown's shadow is an ellipse drawn out along the sun's way. */
const SHADE = /* glsl */ `
uniform sampler2D farCrowns;
uniform vec3 landSun;
float treeSun(vec2 at, float ragged) {
  if (landSun.y <= 0.) return 1.;
  vec2 lean = landSun.xz / landSun.y;
  float reach = length(lean);
  vec2 along = lean / reach;
  vec2 origin = vec2(${PARK.x0.toFixed(1)}, ${PARK.z0.toFixed(1)});
  ivec2 home = ivec2(floor((at + lean * 9.5 - origin) / ${CELL.toFixed(1)}));
  float shade = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    ivec2 cell = home + ivec2(i, j);
    if (cell.x < 0 || cell.y < 0 || cell.x >= ${String(COLUMNS)} || cell.y >= ${String(ROWS)}) continue;
    vec4 c = texelFetch(farCrowns, cell, 0);
    if (c.a <= 0.) continue;
    float r = c.b * ${WIDEST.toFixed(1)}, top = c.a * ${TALLEST.toFixed(1)};
    vec2 d = at + lean * top * .6 - origin - (vec2(cell) + c.rg) * ${CELL.toFixed(1)};
    vec2 q = vec2(dot(d, along) / length(vec2(r, reach * top * .41)), dot(d, vec2(-along.y, along.x)) / r);
    shade = max(shade, 1. - smoothstep(.74, 1.02, length(q) + ragged));
  }
  return 1. - .9 * shade;
}
/** The same over the site's own ground, along the edges those trees' shade reaches over. */
float landShade(vec3 p) {
  float in_ = min(min(p.x - ${SITE_MIN_X.toFixed(1)}, ${SITE_MAX_X.toFixed(1)} - p.x), p.z - ${SITE_MIN_Z.toFixed(1)});
  if (in_ > 26. || p.z > ${PARK_EDGE_Z.toFixed(1)}) return 1.;
  return treeSun(p.xz, .5 * (texture2D(landGrain, p.xz * .37).r - .5) + .3 * (texture2D(landGrain, p.xz * .021).r - .5));
}
`;
/** The land map and the far crowns' shade, for a shader with `LAND_PARS` and this. */
export const landUniforms = (): Record<string, IUniform> => ({ landMap: { value: PICTURES.land.texture }, farCrowns: { value: PICTURES.crowns.texture }, landSun: SUN });
export { SHADE as LAND_SHADE };

const PLACE = '\n#ifdef USE_INSTANCING\nvLand = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;\n#else\nvLand = (modelMatrix * vec4(transformed, 1.)).xyz;\n#endif';

/**
 * Ripples: an eye that looks low across water sees mostly the sides of them that face it, which mirror less of the sky, and that from higher up. Wind leaves
 * smoother and rougher lanes on it.
 */
const RIPPLES = /* glsl */ `
if (landWet > 0.) {
  float lanes = texture2D(landGrain, vLand.xz * vec2(.0031, .0127), 2.5).r + .6 * texture2D(landGrain, vLand.xz * vec2(.0113, .0371), 2.5).g;
  normal = normalize(normal + mix(.075, .15, smoothstep(.45, 1.15, lanes)) * normalize(vViewPosition));
}
`;

/** Water mirrors the sky, less near a shore, where trees stand between. A page without a sky to mirror lends it the mean of its light. */
const MIRROR = /* glsl */ `
if (landWet > 0.) {
  #ifdef USE_ENVMAP
    reflectedLight.indirectSpecular *= landWet;
  #else
    float mirror = .021 + .979 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.);
    reflectedLight.indirectSpecular = landWet * mirror * reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
  #endif
}
`;

interface Patched {
  uniforms: Record<string, IUniform>;
  vertexShader: string;
  fragmentShader: string;
}

/** `shade` is the city's shade map, for the ground beyond the site; the site's own surfaces have none. */
function hook(shader: Patched, colour: string, shade: DataTexture | null = null): void {
  Object.assign(shader.uniforms, landUniforms());
  if (shade !== null) {
    Object.assign(shader.uniforms, roadUniforms(), { cityShade: { value: shade } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay;\nvarying float vLay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay = lay;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${RIPPLES}`);
  }
  shader.uniforms['landGrain'] = { value: grainTile() };
  shader.uniforms['landBlades'] = { value: PICTURES.blades.texture };
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', `#include <begin_vertex>${PLACE}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${LAND_PARS}${PAVED_PARS}${SHADE}${shade === null ? '' : `varying float vLay;\n${CITY_SUN}${CITY_ROAD}\nfloat landOpen = 1.;`}`)
    .replace('#include <map_fragment>', colour)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = landRough;')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 1. - .7 * landDull;\nmaterial.specularColorBlended *= 1. - .7 * landDull;\nmaterial.specularF90 = 1. - .85 * landDull;')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directDiffuse *= landLit;\nreflectedLight.directSpecular *= landLit;\n${shade === null ? '' : 'reflectedLight.indirectDiffuse *= landOpen;\n'}${MIRROR}`);
}

/** These four grounds share the same light, textures and projections. Choose the finish once per material draw. */
const GROUND = /* glsl */ `
  float away = distance(cameraPosition, vLand);
  if (landFinish == 0) {
    landMow(vLand.xz, away);
    landDull = 1.;
    diffuseColor.rgb = landGrass(vLand, landAt(vLand.xz), away);
    landLit = landShade(vLand);
  } else if (landFinish == 1) {
    diffuseColor.rgb = landPaint(landTar(vLand.xz, away), vLand.xz, away);
    landDull = .5;
    landRough = .8;
  } else if (landFinish == 2) {
    diffuseColor.rgb = landTar(vLand.xz, away) * mix(vec3(.62, .6, .57), vec3(.95), landLoose(vLand.xz * vec2(.21, 1.3)).r);
    landDull = .6;
    landRough = .9;
  } else {
    float court = landCourtIn(vLand.xz);
    diffuseColor.rgb = court > 0. ? landCourt(vLand.xz, court, away) : landEdge(landPath(vLand.xz, away), landAt(vLand.xz), vLand, away);
    landDull = max(landDull, .5);
    landRough = .95;
    landLit = landShade(vLand);
  }
`;

function finish<T extends MeshStandardMaterial>(material: T, id: 0 | 1 | 2 | 3): T {
  material.customProgramCacheKey = () => 'met-ground';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['landFinish'] = { value: id };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform int landFinish;');
    hook(shader, GROUND);
  };
  return material;
}

/** Turns `material` into the site's lawn. Its own colour stays what the traced light bounces off. */
export function turf<T extends MeshStandardMaterial>(material: T): T {
  return finish(material, 0);
}

/**
 * Turns `material` into the city's asphalt: the avenue, inside the site and beyond it, and the park's roads, their edges ragged. A road's own `uv` is metres
 * from its middle, to the west for the East Drive, and, across the park, 1 and more for that drive (DRIVE_ALONG) or 2 for the transverse road and its double
 * yellow line. The avenue's tiles and the two drives' beside the building carry less than 1, and are plain tar to their edges.
 */
export function tarred<T extends MeshStandardMaterial>(material: T): T {
  material.customProgramCacheKey = () => 'met-tar';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = uv;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWay;');
    hook(shader, /* glsl */ `
      float away = distance(cameraPosition, vLand);
      vec3 tar = landTar(vLand.xz, away);
      if (vWay.y > .75 && vLand.z < ${(PARK_EDGE_Z - 0.5).toFixed(1)}) {
        // The lines start, and the edges are ragged, a car's length in from the sidewalk.
        const float START = ${(PARK_EDGE_Z - 6).toFixed(1)};
        if (vLand.z < START) tar = vWay.y < 1.5 ? landDrive(tar, vWay.x, (vWay.y - 1.) * ${DRIVE_ALONG.toFixed(1)}, vLand, away) : landLine(tar, vec3(.5, .33, .05), abs(vWay.x) - .11, .055, vLand);
        tar = mix(landEdge(tar, landAt(vLand.xz), vLand, away), tar, smoothstep(START, START + 5., vLand.z));
        landLit = landShade(vLand);
      }
      diffuseColor.rgb = tar;
      landDull = max(landDull, .6);
      landRough = .93;`);
  };
  return material;
}

/** Turns `material` into the paint on the avenue: lane lines and crosswalks. */
export function painted<T extends MeshStandardMaterial>(material: T): T {
  return finish(material, 1);
}

/** Turns `material` into the strip of road along a curb: the road's own tar, dark with what the rain leaves there. */
export function silted<T extends MeshStandardMaterial>(material: T): T {
  return finish(material, 2);
}

/** Turns `material` into the park's footpaths, old asphalt, paler than a drive, with ragged edges, and the court round Cleopatra's Needle. */
export function trodden<T extends MeshStandardMaterial>(material: T): T {
  return finish(material, 3);
}

/**
 * Turns `material` into Manhattan schist, on the outcrops of src/model/site/rocks.ts: grey layers on edge with paler quartz between them, cracks, lichen where
 * the rock faces up, and the lawn creeping over its foot, a third of the way up each piece.
 */
export function stony<T extends MeshStandardMaterial>(material: T): T {
  material.customProgramCacheKey = () => 'met-schist';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRock;').replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
      vRock = vec2(position.y - .3333, normal.y);
      #ifdef USE_INSTANCING
        vRock.x *= length(instanceMatrix[1].xyz);
      #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRock;\n/** Which way the rock rises here over its plain shape, and how steeply. */\nvec3 landProud = vec3(0.);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - smoothstep(0., .1, vRock.x) * (viewMatrix * vec4(landProud, 0.)).xyz);');
    hook(shader, /* glsl */ `
      float away = distance(cameraPosition, vLand);
      // The layers stand steeply, struck along one line across the whole park.
      float across = dot(vLand, vec3(.66, .38, .65)), along = dot(vLand, vec3(-.7, .1, .7));
      vec4 cloud = landLoose(vLand.xz * .11 + vLand.y * .07);
      // They bend a little, slowly.
      across += .8 * (textureLod(landGrain, vLand.xz * .037 + vLand.y * .05, 4.5).r - .5);
      float layer = texture2D(landGrain, vec2(across * .23, along * .021)).r;
      float leaf = mix(texture2D(landGrain, vec2(across * 1.7, along * .13)).r, .5, smoothstep(6., 30., away));
      vec2 lie = vLand.xz * .55 + vLand.y * .4;
      float rough = landLoose(lie).r;
      // Hard layers stand proud of the soft ones between them, and frost has pitted both.
      landProud = 1.5 * (texture2D(landGrain, vec2((across + .06) * .23, along * .021)).r - layer) * vec3(.66, .38, .65)
        + 1.3 * (1. - smoothstep(15., 60., away)) * vec3(landLoose(lie + vec2(.03, 0.)).r - rough, 0., landLoose(lie + vec2(0., .03)).r - rough);
      float speck = mix(texture2D(landGrain, vLand.xz * 3.1 + vLand.y * 2.).b, .5, smoothstep(4., 18., away));
      vec3 rock = mix(vec3(.082, .079, .075), vec3(.19, .182, .168), smoothstep(.22, .78, .48 * layer + .16 * leaf + .36 * rough)) * (.78 + .44 * speck);
      rock = mix(rock, vec3(.3, .285, .26), .6 * smoothstep(.74, .84, layer) * smoothstep(.4, .7, cloud.g + leaf * .5));
      // Cracks, along one level of the smooth part of the grain.
      float crack = abs(textureLod(landGrain, vec2(across * .23, along * .09) + 5., 3.).r - .5);
      rock *= 1. - .34 * (1. - smoothstep(.004, .016, crack)) * smoothstep(.35, .6, cloud.a) * (1. - smoothstep(20., 60., away));
      rock = mix(rock, vec3(.21, .225, .16) * (.7 + .6 * speck), .55 * smoothstep(.56, .7, cloud.b * .4 + layer * .1 + cloud.r * .5) * smoothstep(.4, .8, vRock.y));
      // Moss and earth in the hollows of the foot, then the lawn.
      float foot = vRock.x + .3 * (cloud.r - .5) + .16 * (leaf - .5);
      rock = mix(vec3(.05, .065, .026), rock, smoothstep(.05, .32, foot));
      landMow(vLand.xz, away);
      diffuseColor.rgb = mix(landGrass(vLand, vec4(-8., -8., 0., .5), away), rock, smoothstep(.0, .05, foot));
      landRough = .82;
      landLit = landShade(vLand);`);
  };
  return material;
}

/** What lies beyond the site: the park's ground and paths and waters, and the city's streets, sidewalks and yards. */
const OUTSIDE = /* glsl */ `
vec4 here = landAt(vLand.xz);
float away = distance(cameraPosition, vLand);
vec4 grit = texture2D(landGrain, vLand.xz * .37);
vec4 patches = texture2D(landGrain, vLand.xz * .021);
float soft = max(.06, .7 * fwidth(here.r));
vec2 wide_ = fwidth(vLand.xz);
float paved = smoothstep(-soft, soft, here.r + .35 * (grit.r - .5));
vec3 tar = landTar(vLand.xz, away);
if (vLand.z < ${PARK_EDGE_Z.toFixed(1)} && vLand.z > ${PARK.z0.toFixed(1)} && vLand.x > ${PARK.x0.toFixed(1)} && vLand.x < ${PARK.x1.toFixed(1)}) {
  // The park. Footpaths are paler than drives.
  landMow(vLand.xz, away);
  diffuseColor.rgb = landGrass(vLand, here, away);
  float road = 2. * here.a - 1.;
  // The map cannot tell the drive's lines apart where a pixel holds a good part of its breadth.
  float breadth = max(fwidth(vLand.x), fwidth(vLand.z));
  if (road > .88 && here.r > .1) tar = mix(landDrive(tar, (here.b - .5) * ${(2 * REACH).toFixed(1)}, 0., vLand, away), tar, smoothstep(.3, .9, breadth));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(landPath(vLand.xz, away), tar, smoothstep(.3, .5, road)), paved);
  landRough = mix(1., .95, paved);
  float wet = smoothstep(-.15, .15, here.g);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.024, .039, .036) * (.85 + .3 * patches.r), wet);
  landRough = mix(landRough, .16, wet);
  landDull = (1. - paved) * (1. - wet);
  // Near a shore the water mirrors the trees on it.
  landWet = wet * mix(.35, 1., smoothstep(0., 7.5, here.g + 2. * (patches.r - .5)));
  landLit = mix(treeSun(vLand.xz, .5 * (grit.r - .5) + .3 * (patches.r - .5)), 1., wet);
} else if (vLand.z < ${RIVER.shore.toFixed(1)} && vLand.z > -2081.) {
  // The city: tar between the curbs, concrete to the building line, yards behind.
  vec3 walk = landWalk(vLand.xz, away);
  float yard = smoothstep(-7.6, -7., here.r);
  // Yards: planted squares and flags between brick walls.
  vec4 plot = landLoose(vLand.xz * .055);
  vec3 back = mix(vec3(.052, .078, .03), vec3(.15, .14, .12), smoothstep(.5, .62, plot.r)) * (.7 + .5 * grit.r);
  // Without its houses, on a floor's plan or in a section, a block is one plain grey.
  bool built = landSun.y > 0.;
  if (!built) back = vec3(.135, .13, .122);
  if (vLay > .5) { yard = 1.; paved = vLay < 1.5 ? 1. : 0.; }
  if (built && paved > 0.) tar = cityRoad(.86 * tar, vLand, away, wide_);
  diffuseColor.rgb = mix(mix(back, walk, yard), tar, paved);
  landDull = .6;
  landRough = .95;
  if (built) { landLit = citySun(vLand + vec3(0., .3, 0.), vec3(0.), 0.); landOpen = mix(1., citySky(vLand, vec3(0.), 0.), smoothstep(50., 80., vLand.z)); }
} else {
  float wet = vLand.z < 0. ? step(-3300., vLand.z) : 1. - step(${RIVER.far.toFixed(1)}, vLand.z) - step(${RIVER.island[0].toFixed(1)}, vLand.z) * step(vLand.z, ${RIVER.island[1].toFixed(1)});
  // Low houses among their trees: dark from afar, paler where yards and sheds lie.
  float lots_ = .4 * patches.r + .6 * landLoose(vLand.xz * vec2(.0043, .0017)).r;
  diffuseColor.rgb = mix(mix(vec3(.04, .054, .032), vec3(.105, .1, .092), smoothstep(.3, .75, lots_)), vec3(.035, .048, .048), wet);
  landRough = mix(1., .18, wet);
  landWet = wet;
}
`;

/** `shade` is where the city's houses keep the sun off its streets (./city-sun.ts). */
export function landMaterial(shade: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'land', color: new Color(1, 1, 1), roughness: 1, metalness: 0 });
  material.customProgramCacheKey = () => 'met-land';
  material.onBeforeCompile = (shader) => {
    hook(shader, OUTSIDE, shade);
  };
  return material;
}
