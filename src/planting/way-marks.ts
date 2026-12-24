/**
 * What is painted and paved on two of the park's ways, as the photograph from the air shows them (docs/research/exterior-images.md #74): East Drive's lanes, and
 * the court round Cleopatra's Needle. For the shaders of ./land-material.ts, whose `landLoose`, `landGrain` and `landLine` they read. Colours are linear reflectances,
 * the photograph's over its pale roof deck's in the same sun.
 */
import { NEEDLE } from '../model/site/path-lines.js';

/** Metres along East Drive between two signs that tell riders their lane; the photograph shows two, 60 m apart. */
const SIGNS = 60;

/** How far the court's edges lie from its middle, metres, where its corners are `terrace` away. */
const COURT_EDGE = NEEDLE.terrace * Math.cos(Math.PI / 8);
const EIGHTH = (Math.PI / 4).toFixed(5);

/** The trails that feet have worn across the lawns between the drive and the Needle, by the same photograph: a line and half its breadth, metres. */
const TRAILS: readonly { readonly line: readonly (readonly [x: number, z: number])[]; readonly half: number }[] = [
  { line: [[5.2, -211.6], [0.7, -217.5], [-2.6, -223.2], [-7.6, -229]], half: 0.45 },
  { line: [[3.5, -214.4], [-10.2, -212.2], [-21, -210.3], [-34.9, -210.8], [-41.1, -208.4]], half: 0.24 },
  { line: [[-28.2, -222.6], [-31.2, -227.8], [-35.7, -234], [-42.6, -240]], half: 0.42 },
];
const point = ([x, z]: readonly [x: number, z: number]): string => `vec2(${x.toFixed(1)}, ${z.toFixed(1)})`;

/** For the lawns' shaders of either kind: metres from the nearest trail's edge, less than 0 on it. */
export const TRAIL_MARKS = /* glsl */ `
float landSegment(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, q = p - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); }
float landTrail(vec2 p) {
  if (p.x < -46. || p.x > 9. || p.y < -244. || p.y > -205.) return 9.;
  float d = 9.;
${TRAILS.flatMap(({ line, half }) => line.slice(1).map((b, k) => `  d = min(d, landSegment(p, ${point(line[k] ?? b)}, ${point(b)}) - ${half.toFixed(2)});`)).join('\n')}
  return d;
}
`;

export const WAY_MARKS = /* glsl */ `
/** A bicycle and two arrow heads, q metres across and along the lane, drawn long for those who ride up to them: 1 on the paint. */
float landSign(vec2 q, float soft) {
  if (abs(q.x) > .75 || abs(q.y) > 3.) return 0.;
  vec2 b = vec2(q.x, (q.y + 1.5) * .55);
  float wheels = min(abs(length(b - vec2(-.36, -.18)) - .24), abs(length(b - vec2(.36, -.18)) - .24));
  vec2 f = vec2(abs(b.x), b.y - .06);
  float frame = max(abs(f.y - .24 + .9 * abs(f.x - .16)) - .01, abs(f.x - .16) - .24);
  float heads = min(abs(q.y - .9 + .75 * abs(q.x)), abs(q.y - 1.6 + .75 * abs(q.x)));
  heads = max(heads, abs(q.x) - .52);
  return 1. - smoothstep(.06, .06 + soft, min(min(wheels, frame), heads));
}
/**
 * East Drive, w metres west of its middle and s along it, 0 where nobody tells: on the museum's side a lane for cars, then one for riders between two white
 * lines, then the runners', paler; a kerb of pale stone along the museum's side.
 */
vec3 landDrive(vec3 tar, float w, float s, vec3 p, float away) {
  tar *= mix(vec3(1.06, .98, .93), vec3(1.26, 1.1, .96), smoothstep(.55, .85, w));
  const vec3 PAINT = vec3(.47, .45, .4);
  tar = landLine(tar, PAINT, w + 2.8, .07, p);
  tar = landLine(tar, PAINT, w - .5, .15, p);
  if (s > 0. && away < 400.) tar = mix(tar, PAINT, .8 * landSign(vec2(w + 1.15, mod(s, ${SIGNS.toFixed(1)}) - ${(SIGNS / 2).toFixed(1)}), max(.02, fwidth(w))));
  return mix(tar, vec3(.25, .22, .18) * (.8 + .4 * landLoose(p.xz * .31).r), 1. - smoothstep(.09, .11 + fwidth(w), abs(w + 5.75)));
}
/** How far inside the court round the Needle a point lies, metres. */
float landCourtIn(vec2 at) {
  vec2 q = at - vec2(${NEEDLE.x.toFixed(2)}, ${NEEDLE.z.toFixed(2)});
  float side = mod(atan(q.y, q.x) - ${NEEDLE.turn.toFixed(3)}, ${EIGHTH}) - .5 * ${EIGHTH};
  return ${COURT_EDGE.toFixed(3)} - length(q) * cos(side);
}
/** The court: pale flags round an octagon of brick, which bands from the corners of the monument's steps cut in four. */
vec3 landCourt(vec2 at, float inside, float away) {
  vec2 q = at - vec2(${NEEDLE.x.toFixed(2)}, ${NEEDLE.z.toFixed(2)});
  const vec2 lay = vec2(${Math.cos(NEEDLE.turn + Math.PI / 8).toFixed(5)}, ${Math.sin(NEEDLE.turn + Math.PI / 8).toFixed(5)});
  vec2 own = vec2(dot(q, lay), dot(q, vec2(-lay.y, lay.x)));
  vec4 broad = landLoose(at * .053);
  vec4 grit = mix(landLoose(at * .9), vec4(.5), smoothstep(14., 50., away));
  float soft = max(.01, .7 * fwidth(inside));
  float near_ = 1. - smoothstep(.02, .09, soft);
  // Bricks 20 by 10 cm on edge, every other row half a brick on.
  vec2 brick = vec2(own.x + .1 * mod(floor(own.y / .1), 2.), own.y) / vec2(.2, .1);
  vec3 one = fract(sin(dot(floor(brick), vec2(12.9898, 78.233))) * vec3(43758.5, 22578.1, 19642.3));
  vec2 joint = .5 - abs(fract(brick) - .5);
  vec3 field = vec3(.168, .117, .097) * (.76 + .4 * broad.r + .1 * grit.r) * (1. + near_ * .3 * (one - .5));
  field *= 1. - near_ * .4 * (1. - smoothstep(.0, .09, min(joint.x * 2., joint.y)));
  // Flags about a metre and a half long, set square to the edge they lie along.
  float turn_ = floor((atan(q.y, q.x) - ${NEEDLE.turn.toFixed(3)}) / ${EIGHTH}) * ${EIGHTH} + ${NEEDLE.turn.toFixed(3)} + .5 * ${EIGHTH};
  vec2 flag = vec2(dot(q, vec2(-sin(turn_), cos(turn_))) / 1.5, inside / 1.45);
  float tone = fract(sin(dot(floor(flag) + turn_, vec2(41.3, 289.1))) * 4373.1);
  vec2 edge = (.5 - abs(fract(flag) - .5)) * 1.45;
  vec3 pale = vec3(.232, .192, .166) * (.78 + .3 * broad.r + .14 * grit.b) * (.93 + .14 * tone) * (1. - .4 * near_ * (1. - smoothstep(.0, .02 + soft, min(edge.x, edge.y))));
  float band = smoothstep(.18 + soft, .18 - soft, min(abs(own.x), abs(own.y)));
  return mix(field, pale, max(band, smoothstep(${NEEDLE.border.toFixed(1)} + soft, ${NEEDLE.border.toFixed(1)} - soft, inside)));
}
`;
