/**
 * What an eye in the air sees on the city's roads east of Fifth Avenue, painted on the ground (./land-material.ts) at no cost in triangles: crosswalks and
 * stop lines, lane lines, the planted mall of Park Avenue, and cars at the curbs and in the lanes. A car is drawn as its outlines at the heights of its
 * sills, its body, its windows and its roof, each where the line of sight passes that height, so it stands off the road as the eye goes round it. A low eye
 * would see the outlines slide apart, so the cars fade before it comes down to the street.
 * The roads' places and widths are ./land.ts's; how many cars there are, and of what colours, is a choice.
 */
import { Vector2 } from 'three';
import type { IUniform } from 'three';

import { CROSS_STREETS_X } from '../model/site/ground.js';
import { LEAFY_TO } from './city-trees.js';
import { AVENUES, STREETS } from './land.js';

/** The streets lie almost evenly: the shader takes the nearest for the one it counts from the first, or for a neighbour of that one. */
export const COUNTED = { first: STREETS[0]?.at ?? 0, pitch: ((STREETS[STREETS.length - 1]?.at ?? 0) - (STREETS[0]?.at ?? 0)) / (STREETS.length - 1) } as const;

/** By the museum, up to `LEAFY_TO`, the side streets' parked cars are solid (./street-plan.ts). */
const SOLID_X = Math.max(...CROSS_STREETS_X) + 8;

/** The middle of each road and half its width between the curbs. */
const lines = (roads: readonly { readonly at: number; readonly road: number }[]): Vector2[] => roads.map(({ at, road }) => new Vector2(at, road / 2));
export const roadUniforms = (): Record<string, IUniform> => ({ cityStreets: { value: lines(STREETS) }, cityAvenues: { value: lines(AVENUES) } });

export const CITY_ROAD = /* glsl */ `
uniform vec2 cityStreets[${String(STREETS.length)}];
uniform vec2 cityAvenues[${String(AVENUES.length)}];
/** The share of a stretch w long about x that lies within h of 0. */
float roadStrip(float x, float h, float w) { return clamp((min(x + .5 * w, h) - max(x - .5 * w, -h)) / w, 0., 1.); }
float roadCell(float x, float wide) { return (fract(x / wide) - .5) * wide; }
float roadHash(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 4373.1); }
vec2 roadNearer(vec2 a, vec2 b, float x) { return abs(x - a.x) < abs(x - b.x) ? a : b; }
/** Most cars are black, white or grey, as ./street-plan.ts has them; in the lanes one in six is a cab. */
vec3 roadPaint(float r, float lanes) {
  if (lanes > .5) { if (r < .16) return vec3(.78, .4, .01); r = (r - .16) / .84; }
  return r < .3 ? vec3(.012) : r < .52 ? vec3(.6, .6, .585) : r < .67 ? vec3(.33, .34, .35) : r < .8 ? vec3(.075, .077, .08) : r < .87 ? vec3(.02, .045, .12)
    : r < .92 ? vec3(.2, .014, .013) : r < .96 ? vec3(.02, .05, .035) : vec3(.33, .29, .22);
}
/** One road's lanes: half its width, where the first lane begins beside the parked cars or the mall, how many there are, and their breadth. */
struct Road { float half_; float from; float count; float wide; float key; float other; float reach; };
/**
 * How much of a point the outline of a car covers. \`q\` runs along the road and across it, \`size\` is half the outline, \`aft\` how far it lies behind the
 * car's middle; \`look\` tells the cars apart, \`lanes\` whether this one stands in a lane.
 */
float roadCar(Road road, vec2 q, vec2 size, float aft, vec2 px, out float look, out float lanes) {
  bool mall = road.half_ > 16.;
  float c = abs(q.y) - road.half_ + 1.2, cell = 6., row = q.y < 0. ? 31. : 47., share = .87;
  lanes = 0.;
  if (c < -1.3) {
    float y = (mall ? abs(q.y) : q.y) - road.from, k = clamp(floor(y / road.wide), 0., road.count - 1.);
    c = y - (k + .5) * road.wide;
    row = k + (mall && q.y < 0. ? 9. : 0.);
    cell = 11.;
    share = road.half_ < 6. ? .07 : .3;
    lanes = 1.;
  }
  float n = floor(q.x / cell + .37 * row), middle = (n + .5 - .37 * row) * cell;
  float a = roadHash(vec2(n, row + road.key)), b = roadHash(vec2(n * 1.7, row + road.key + 5.));
  look = b;
  // Few lengths are the same, and nobody parks to a rule. The corners stay clear.
  float along = q.x - middle - (a - .5) * (cell - 5.1) + aft;
  float long_ = size.x * (.92 + .2 * fract(b * 7.3));
  float there = step(fract(a * 17.), share) * step(7.5, abs(middle - road.other) - road.reach);
  return there * roadStrip(along, long_, px.x) * roadStrip(c, size.y, px.y);
}
/** \`tar\` with what is painted on it and stands on it at p. \`wide\` is how much ground a pixel takes along X and along Z. */
vec3 cityRoad(vec3 tar, vec3 p, float away, vec2 wide) {
  if (p.z < 64.) return tar;
  int k = clamp(int(floor((p.x - ${COUNTED.first.toFixed(2)}) / ${COUNTED.pitch.toFixed(4)} + .5)), 1, ${String(STREETS.length - 2)});
  vec2 s = roadNearer(roadNearer(cityStreets[k - 1], cityStreets[k], p.x), cityStreets[k + 1], p.x), a = cityAvenues[0];
  for (int n = 1; n < ${String(AVENUES.length)}; n += 1) a = roadNearer(a, cityAvenues[n], p.z);
  float offStreet = abs(p.x - s.x) - s.y, offAvenue = abs(p.z - a.x) - a.y;
  bool street = offStreet < 0.;
  // Where two roads cross nothing is painted or parked.
  if (street == (offAvenue < 0.)) return tar;
  vec2 q = street ? vec2(p.z, p.x - s.x) : vec2(p.x, p.z - a.x);
  vec2 px = max(street ? wide.yx : wide, 1e-3);
  float gap = street ? offAvenue : offStreet;
  Road road;
  road.half_ = street ? s.y : a.y;
  bool mall = road.half_ > 16.;
  road.from = mall ? 3.3 : 2.5 - road.half_;
  float breadth = road.half_ - 2.5 - road.from;
  road.count = max(1., floor(breadth / 3.1));
  road.wide = breadth / road.count;
  road.key = street ? s.x : a.x + 13.;
  road.other = street ? a.x : s.x;
  road.reach = street ? a.y : s.y;

  // White paint, worn: the bars of a crosswalk, the line cars stop at, the dashes between lanes.
  float lane = ((mall ? abs(q.y) : q.y) - road.from) / road.wide;
  float white = roadStrip(gap - 2.7, 1.6, px.x) * mix(roadStrip(roadCell(q.y, 1.25), .3, px.y), .48, smoothstep(.5, 1., px.y / 1.25));
  white = max(white, roadStrip(gap - 5.6, .2, px.x));
  float dashes = mix(roadStrip(roadCell(q.x, 12.), 1.5, px.x), .25, smoothstep(.5, 1., px.x / 12.));
  if (road.count > 1.5 && lane > .5 && lane < road.count - .5) white = max(white, roadStrip(roadCell(lane + .5, 1.) * road.wide, .07, px.y) * dashes * step(6., gap));
  tar = mix(tar, vec3(.4, .395, .38), .72 * white);
  // Lawn and bulbs between the curbs of Park Avenue's mall.
  if (mall) {
    vec3 green = mix(vec3(.05, .085, .024), vec3(.1, .07, .05), .6 * smoothstep(.55, .7, texture2D(landGrain, q * .07).r));
    tar = mix(mix(tar, vec3(.2, .19, .175), roadStrip(q.y, 3., px.y)), green, roadStrip(q.y, 2.8, px.y));
  }

  vec2 lean = (cameraPosition.xz - p.xz) / max(1., cameraPosition.y - p.y);
  float seen = smoothstep(.07, .16, (cameraPosition.y - p.y) / away) * (1. - smoothstep(1300., 1900., away));
  if (seen <= 0. || (street && p.z < ${LEAFY_TO.toFixed(1)} && abs(p.x) < ${SOLID_X.toFixed(1)})) return tar;
  if (street) lean = lean.yx;
  vec2 sun = vec2(-.31, .81);
  if (street) sun = sun.yx;
  float look, lanes;
  float shade_ = roadCar(road, q + sun, vec2(2.35, .95), 0., px, look, lanes);
  tar *= 1. - .62 * seen * shade_;
  // Farther off than a car's length to a pixel or two the row is one grey band.
  float blur = smoothstep(.3, .75, px.x / 6.);
  float low = roadCar(road, q + lean * .4, vec2(2.35, .92), 0., px, look, lanes);
  vec3 paint = mix(roadPaint(look, lanes), vec3(.2, .2, .2), blur);
  tar = mix(tar, .3 * paint + .012, seen * low);
  float body = roadCar(road, q + lean * .92, vec2(2.35, .92), 0., px, look, lanes);
  tar = mix(tar, mix(roadPaint(look, lanes), vec3(.2, .2, .2), blur), seen * body);
  if (away < 700.) {
    float glass = roadCar(road, q + lean * 1.2, vec2(1.45, .78), .2, px, look, lanes);
    tar = mix(tar, vec3(.02, .024, .028), seen * glass);
    float roof = roadCar(road, q + lean * 1.46, vec2(.88, .68), .3, px, look, lanes);
    tar = mix(tar, mix(roadPaint(look, lanes), vec3(.2, .2, .2), blur), seen * roof);
  }
  return tar;
}
`;
