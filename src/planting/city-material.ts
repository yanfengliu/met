/**
 * The city's walls and roofs, drawn per pixel on plain boxes (./city.ts): storeys and bays counted out from a wall's own size, windows with sashes, blinds
 * and the sky in their glass, stone joints, parapets and roof skins. Each fades to its average before it is finer than a pixel, so distant walls lie still.
 * Styles are ./city-plan.ts's. Colours are linear reflectances.
 */
import { Color, MeshStandardMaterial } from 'three';
import type { DataTexture } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { CEILING, CITY_SUN } from './city-sun.js';

const VARYINGS = /* glsl */ `
varying vec3 vFace;
varying vec3 vCity;
flat varying vec4 vHouse;
flat varying vec4 vPaint;
flat varying float vOpen;
varying vec3 vWall;
`;

const VERTEX_PARS = /* glsl */ `
attribute vec4 boxAt;
attribute vec4 boxSize;
attribute vec4 boxTint;
attribute vec3 boxHost;
${VARYINGS}
${CEILING}
`;

const VERTEX = /* glsl */ `
float over = max(0., boxHost.z - cityCeiling(boxHost.xy));
float standing = step(boxAt.w, 4.5);
vec3 inBox = vec3(position.x + .5, position.y, position.z + .5) * boxSize.xyz;
// What stands on a roof of the front row folds away as its house sinks, out of the plaza's view.
if (boxAt.y > boxHost.z - .01) inBox.y *= 1. - smoothstep(0., 7., over) * (1. - smoothstep(95., 130., boxHost.y));
inBox.y -= standing * (1. - position.y) * 3.;
vec3 transformed = boxAt.xyz + inBox - vec3(0., over, 0.);
vCity = transformed;
vWall = normal;
vFace = vec3(abs(normal.y) > .5 ? inBox.xz : vec2(abs(normal.x) > .5 ? inBox.z : inBox.x, inBox.y), over);
vHouse = vec4(abs(normal.x) > .5 ? boxSize.z : boxSize.x, abs(normal.y) > .5 ? boxSize.z : boxSize.y, boxAt.w, boxAt.y - over);
vPaint = boxTint;
int walls = int(boxSize.w + .5);
int own = normal.z < -.5 ? 1 : normal.z > .5 ? 2 : normal.x < -.5 ? 4 : 8;
vOpen = float((walls / own) % 2);
`;

const PARS = /* glsl */ `
${VARYINGS}
${CITY_SUN}
uniform sampler2D landGrain;
float cityGlass;
float cityOpen;
float cityLit;
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/** The share of a strip w wide about x that lies within half_ of 0. */
float strip(float x, float half_, float w) { return clamp((half_ - abs(x)) / w + .5, 0., 1.); }
`;

const FRAGMENT = /* glsl */ `
vec3 wall = vPaint.rgb;
float seed = vPaint.a;
int style = int(vHouse.z + .5);
vec2 at = vFace.xy;
vec2 px = max(fwidth(at), 1e-3);
float dot_ = max(px.x, px.y);
vec4 broad = texture2D(landGrain, at * .031 + seed * 9.);
vec4 fine = texture2D(landGrain, at * .43 + seed * 5.);
cityGlass = 0.;
cityOpen = 1.;
if (style == 6) {
  // Clipped box and yew at the foot of a house.
  vec4 leaf = texture2D(landGrain, (vCity.xz + vCity.y * vec2(.7, .4)) * 1.9);
  wall *= .35 + 1.3 * leaf.b + .5 * (leaf.r - .5) + .25 * vWall.y;
} else if (vWall.y > .5) {
  // A roof: its skin inside a parapet.
  if (style < 5) {
    vec3 skin = seed < .34 ? vec3(.42, .42, .41) : seed < .6 ? vec3(.12, .118, .115) : seed < .85 ? vec3(.29, .27, .24) : vec3(.25, .16, .12);
    skin *= .72 + .34 * broad.r + .2 * fine.r;
    vec2 edge = min(at, vHouse.xy - at);
    float rim = min(edge.x, edge.y);
    skin *= mix(.62, 1., smoothstep(.3, 2.2, rim));
    // Seams of the roofing, and old patches.
    float seam = 1. - strip((fract(at.x / 3.1) - .5) * 3.1, 1.5, dot_);
    skin *= 1. - .14 * seam * (1. - smoothstep(.2, .8, dot_));
    skin *= mix(1., .78, step(.8, hash21(floor(at / vec2(5.1, 3.7)) + seed * 31.)));
    wall = mix(skin, wall * 1.05, clamp((.45 - rim) / dot_ + .5, 0., 1.));
  } else wall *= .8 + .4 * broad.r;
} else if (style < 5 && abs(vWall.y) < .5) {
  // A bay's width, a storey's height, and the shares of them a window takes.
  vec4 plan = style == 0 ? vec4(3.25, 3.55, .4, .58) : style == 1 ? vec4(3.05, 3.2, .42, .55) : style == 2 ? vec4(2.45, 3.9, .46, .62) : style == 3 ? vec4(3.8, 2.95, .64, .54) : vec4(1.55, 3.9, .92, .8);
  float W = vHouse.x, H = vHouse.y;
  float base = style == 2 ? 3.4 : 4.4;
  float cap = style == 2 ? 1.1 : 1.7;
  float bays = max(1., floor(W / plan.x + .35)), bay = W / bays;
  float rows = max(1., floor((H - base - cap) / plan.y + .5)), storey = max(1., (H - base - cap) / rows);
  bool ground = at.y < base;
  float up = ground ? at.y / base : (at.y - base) / storey;
  vec2 id = vec2(floor(at.x / bay), ground ? -1. : floor(up));
  float high_ = ground ? base : storey;
  bool masonry = style < 3;
  // The parts of an old front: a base two floors over the street, a shaft, and two floors under the cornice.
  bool grand = style < 2 && rows > 7.;
  bool inBase = grand && id.y < 2., inTop = grand && id.y > rows - 2.5;
  vec2 share = ground ? vec2(style == 2 ? .5 : .56, .62) : plan.zw;
  // Bays differ by the house: all alike, broad and narrow by turns, or broad ones at the corners.
  float rhythm = fract(seed * 17.3);
  if (masonry && !ground && bays > 3.) {
    float edge_ = min(id.x, bays - 1. - id.x);
    share.x *= rhythm < .4 ? 1. : rhythm < .7 ? (mod(id.x, 2.) < .5 ? 1.32 : .82) : (edge_ < .5 ? 1.4 : .94);
  }
  vec2 d = vec2(fract(at.x / bay) - .5, fract(up) - .5) * vec2(bay, high_);
  d.y -= (ground ? -.02 : .03) * high_;
  vec2 half_ = .5 * share * vec2(bay, high_);
  float r1 = hash21(id + seed * 77.), r2 = hash21(id.yx * 1.7 + seed * 53.), r3 = hash21(id * 2.3 + seed * 19.);
  float inside = vOpen * step(0., at.y) * step(at.y, H - cap) * step(0., at.x);
  vec2 cover = vec2(strip(d.x, half_.x, px.x), strip(d.y, half_.y, px.y));
  cover = mix(cover, share, smoothstep(vec2(.4), vec2(.85), px / vec2(bay, high_)));
  float window = cover.x * cover.y * inside;
  float close_ = 1. - smoothstep(.05, .22, dot_);
  // Stone, or brick over a stone base. Red town houses are brick to the ground.
  bool red = style == 2 && vPaint.r > 1.75 * vPaint.b;
  bool brick = (style == 1 && at.y > base + 2. * storey) || (red && at.y > .9);
  if (style == 1 && !brick) wall = vec3(.47, .43, .355);
  if (red && at.y < .9) wall = vec3(.36, .33, .28);
  wall *= .82 + .22 * broad.r + .14 * fine.r;
  // Rain streaks below ledges and a dirtier foot.
  wall *= 1. - .16 * smoothstep(.45, .75, texture2D(landGrain, at * vec2(.21, .013) + seed).r) - .14 * smoothstep(5., 0., at.y);
  if (brick) {
    vec2 b = at / vec2(.215, .076);
    b.x += .5 * mod(floor(b.y), 2.);
    float tone = hash21(floor(b));
    float mortar = max(1. - strip((fract(b.y) - .5) * .076, .033, px.y), 1. - strip((fract(b.x) - .5) * .215, .102, px.x));
    float seen = 1. - smoothstep(.01, .035, dot_);
    wall *= mix(1., (.82 + .36 * tone), seen);
    wall = mix(wall, vec3(.33, .3, .26), .55 * mortar * seen);
  } else if (masonry && close_ > 0.) {
    // Coursed stone; the base is cut in deep channels.
    float course = inBase || ground ? .55 : .62, long_ = 1.3, gap = (inBase || ground) && grand ? .022 : .008;
    float k = floor(at.y / course);
    float bed = 1. - strip((fract(at.y / course) - .5) * course, course * .5 - gap, px.y);
    float rise = 1. - strip((fract(at.x / long_ + .5 * mod(k, 2.)) - .5) * long_, long_ * .5 - gap, px.x);
    wall *= 1. - close_ * (gap > .01 ? .52 : .26) * max(bed, .7 * rise);
    wall *= .95 + .1 * hash21(vec2(k, floor(at.x / long_ + .5 * mod(k, 2.))) + seed);
  }
  // Belts between the parts, each with its shadow under it.
  if (grand) {
    float belt = min(abs(at.y - base - 2. * storey), abs(at.y - base - (rows - 2.) * storey));
    float under = min(at.y < base + 2. * storey ? base + 2. * storey - at.y : 9., at.y < base + (rows - 2.) * storey ? base + (rows - 2.) * storey - at.y : 9.);
    wall *= 1. - .34 * (1. - smoothstep(.2, .62, under)) * step(.16, belt);
    wall = mix(wall, vec3(.5, .465, .39), .7 * strip(belt, .17, px.y));
  }
  // Sills, lintels and frames stand lighter than the wall; under some windows a sunk panel.
  vec2 trim = half_ + (masonry ? vec2(.14, .17) : vec2(.02));
  float surround = strip(d.x, trim.x, px.x) * strip(d.y, trim.y, px.y) * inside * close_;
  if (masonry) wall = mix(wall, mix(wall, vec3(.5, .465, .39), .62) * (d.y < -half_.y ? 1.1 : 1.), surround * (1. - window));
  if (inTop || (style == 2 && id.y < 1.)) {
    float head = strip(d.x, trim.x + .12, px.x) * strip(d.y - half_.y - .3, .12, px.y) * inside * close_;
    wall = mix(wall, vec3(.52, .485, .41), .8 * head);
  }
  wall *= 1. - .3 * close_ * inside * strip(d.y + half_.y + .32, .1, px.y) * strip(d.x, trim.x, px.x) * (masonry ? 1. : 0.);
  float under = H - at.y;
  wall *= 1. - (masonry ? .36 : .1) * smoothstep(cap + 1.1, cap * .55, under) * step(cap * .55, under);
  // Glass: a dark room, a blind drawn part of the way, a bright curtain, the bars of the sash.
  vec3 room = vec3(.016, .017, .018) + .03 * r3 * vec3(1., .85, .6);
  float drawn = style == 4 ? .25 * r2 * step(.6, r1) : (r1 < .46 ? .15 + .75 * r2 : 0.);
  float blind = smoothstep(-px.y, px.y, d.y - half_.y * (1. - 2. * drawn));
  room = mix(room, mix(vec3(.3, .275, .23), vec3(.4, .39, .37), r3) * .62, blind * .9);
  float curtain = step(.5, r2) * step(.35, abs(d.x) / half_.x) * step(drawn, .3) * step(float(style), 3.5);
  room = mix(room, vec3(.17, .155, .13), .75 * curtain);
  // The reveal's shade falls on the glass from above and from the south.
  room *= 1. - .6 * smoothstep(half_.y - .34, half_.y - .02, d.y) * close_;
  vec3 frame = style == 4 ? vec3(.09) : style == 3 ? vec3(.2) : mix(vec3(.05, .055, .05), vec3(.42, .41, .38), step(.45, fract(seed * 13.)));
  float bars = 1. - strip(d.x, half_.x - .06, px.x) * strip(d.y, half_.y - .07, px.y);
  if (masonry) bars = max(bars, strip(d.y - .04 * high_, .035, px.y));
  if (share.x * bay > 1.75 || style == 3) bars = max(bars, strip(abs(d.x) - half_.x * .42, .035, px.x));
  if (style == 1 || style == 2) bars = max(bars, .8 * strip(d.x, .018, px.x));
  // An air conditioner in a sash, here and there.
  float cooler = step(.88, r3) * (style == 1 || style == 3 ? 1. : 0.) * (ground ? 0. : 1.) * strip(d.x, .33, px.x) * strip(d.y + half_.y - .22, .2, px.y) * close_;
  bars *= close_;
  // A street door in the middle of a ground floor.
  if (ground && abs(id.x - floor(bays * .5)) < .5) {
    room = mix(vec3(.05, .032, .02), vec3(.02, .035, .03), step(.5, seed));
    bars = max(bars, close_ * strip(d.x, .03, px.x));
  }
  vec3 filled = mix(mix(room, frame, bars), vec3(.33, .33, .32) * mix(.7 + .3 * step(.5, fract(d.y * 22.)), .85, smoothstep(.006, .016, px.y)), cooler);
  wall = mix(wall, filled, window);
  cityGlass = window * (1. - bars) * (1. - cooler) * (1. - .45 * blind);
  // Iron rails before the tall windows of the first floor over the base.
  if (grand && id.y > 1.5 && id.y < 2.5) {
    float rail = max(strip(d.y + half_.y - .95, .03, px.y), strip((fract(d.x / .13) - .5) * .13, .012, px.x) * step(d.y, .95 - half_.y)) * strip(d.x, trim.x + .06, px.x) * step(-half_.y, d.y) * step(.45, fract(seed * 5.1));
    wall = mix(wall, vec3(.025), rail * close_ * inside);
    cityGlass *= 1. - rail * close_;
  }
  // Between houses little of the sky is seen near the ground; the row on the park has all of it.
  float park = step(vWall.z, -.5) * step(vCity.z, 60.) + step(.5, vWall.z) * step(vCity.z, -800.);
  cityOpen = mix(.5 + .5 * smoothstep(0., 24., at.y), 1., clamp(park, 0., 1.)) * (1. - .35 * window);
} else {
  wall *= .8 + .25 * broad.r + .15 * fine.r;
}
cityLit = citySun(vCity, vWall, vFace.z);
diffuseColor.rgb = wall;
`;

const LIGHT = /* glsl */ `
reflectedLight.directDiffuse *= cityLit;
{
  // Panes mirror the sky, or from above the street.
  vec3 skyLight = reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
  vec3 back_ = reflect(-geometryViewDir, normal);
  float lift = (vec4(back_, 0.) * viewMatrix).y;
  // Old panes hang uneven in their frames, behind a reveal: seen along the wall they mirror less than one flat sheet would.
  float mirror = .05 + .5 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.);
  reflectedLight.indirectDiffuse *= cityOpen;
  // The page may mirror the sky itself: the stronger of the two stands.
  reflectedLight.indirectSpecular = max(reflectedLight.indirectSpecular, skyLight * mirror * cityGlass * mix(.3, 1.5, smoothstep(-.12, .3, lift)));
}
`;

/** `shade` is ./city-sun.ts's map. */
export function cityMaterial(shade: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'city', color: new Color(1, 1, 1), roughness: 0.95, metalness: 0 });
  material.customProgramCacheKey = () => 'met-city';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['cityShade'] = { value: shade };
    shader.uniforms['landGrain'] = { value: grainTile() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_PARS}`).replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', FRAGMENT)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(0.);\nmaterial.specularF90 = 0.;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIGHT}`);
  };
  return material;
}
