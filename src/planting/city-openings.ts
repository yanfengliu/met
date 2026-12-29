/**
 * Street-side details of the measured Fifth Avenue row (./city-front.ts). Distances are in metres on the wall. The architectural rhythms come from the
 * portraits, the sash and sill treatment from the Fifth Avenue view in docs/research/surroundings.md. The individual rooms and vestibules are estimates.
 */

import { HUNT_ARCH_SPAN, HUNT_ARCH_SPRING_Y, HUNT_ATTIC_TOP_Y, HUNT_BAY, HUNT_COLUMN_AXIS_Z, HUNT_CORNICE_TOP_Y, HUNT_EXTENSION_PARAPET_Y, HUNT_PAVILION_HALF_WIDTH_ROOF, MMW_CORNICE_Y } from '../model/frame.js';

/** Estimated setbacks in metres. On the returns the sashes are closer to the face. Both glass and reveal show from the west end of 82nd Street. */
export const PANE = { masonry: 0.16, side: 0.105, sheet: 0.075, grazing: 0.125, lost: 1.05, clear: 3.85 } as const;
const f = (n: number): string => n.toFixed(3);

/** Paint on the shallow stone surround of each entrance. The two leaves sit back from the piers and under the cloth canopy. */
export const ENTRY = /* glsl */ `
float x = at.x - vPlan.x, y = at.y;
float jamb = W * vPlan.z * .5, head = H * vPlan.w;
float near_ = 1. - smoothstep(.05, .16, dot_);
float fine_ = 1. - smoothstep(.012, .055, dot_);
vec3 metal = seed < .42 ? vec3(.065, .068, .063) : vec3(.135, .088, .039);
vec3 gold = vec3(.71, .47, .19);
vec3 stone = wall * (.97 + .11 * broad.r);
// Dressed stone raised either side of the opening, channelled courses and a projecting cap.
float courses = strip(across(y, .55), .014, px.y);
float edge = min(at.x, W - at.x);
float upright = max(strip(edge - .14, .11, px.x), strip(abs(x) - jamb - .14, .11, px.x));
wall = stone * (1. - .2 * near_ * courses);
wall *= 1. + near_ * (.21 * upright - .21 * strip(abs(x) - jamb - .29, .031, px.x));
wall = mix(wall, stone * 1.22, strip(y - H + .12, .12, px.y));
wall *= 1. - .35 * near_ * strip(y - H + .32, .07, px.y);
// A second window beside a broad entrance. On the widest fronts it breaks into several lights.
float span = (x < 0. ? vPlan.x : W - vPlan.x) - jamb - .66;
float light = strip(abs(x) - jamb - .33 - .5 * span, .5 * max(0., span), px.x) * strip(y - 1.58, 1.12, px.y) * step(.44, span);
float lightWidth = max(.5, span / max(1., floor(span / .72 + .5)));
float mullion = 1. - strip(across(abs(x) - jamb - .33, lightWidth), .5 * lightWidth - .024, px.x);
float rail = strip(y - 2.25, .046, px.y);
float glass = strip(abs(x) - jamb - .33 - .5 * span, max(.001, .5 * span - .09), px.x) * strip(y - 1.58, 1.03, px.y) * (1. - near_ * max(mullion, rail));
vec3 behind = mix(vec3(.041, .051, .053), vec3(.14, .123, .087), smoothstep(.6, 2.7, y));
wall = mix(wall, mix(metal, behind, glass), light);
// Offset the glazed doors down the ray to the plane of their hinges. A broad reveal remains at grazing angles.
vec3 ray = vCity - cameraPosition;
vec2 leaf = vec2(x, y) + .32 * near_ * ray.xy / max(abs(ray.z), .18 * length(ray));
float hole = strip(x, jamb, px.x) * strip(y - .5 * head, .5 * head, px.y);
float door = strip(leaf.x, jamb, px.x) * strip(leaf.y - .5 * head, .5 * head, px.y);
float stile = abs(leaf.x);
float pane = strip(stile - .5 * jamb, .5 * jamb - .094, px.x) * strip(leaf.y - .5 * (vPlan.y + .25), .5 * (vPlan.y - .46), px.y);
float over = strip(leaf.x, jamb - .11, px.x) * strip(leaf.y - .5 * (vPlan.y + head), .5 * (head - vPlan.y) - .055, px.y);
float glazed = max(pane, over);
float kick = strip(stile - .5 * jamb, .5 * jamb - .065, px.x) * strip(leaf.y - .22, .096, px.y);
float pull = max(strip(stile - .145, .02, px.x) * strip(leaf.y - 1.12, .27, px.y), strip(stile - .145, .038, px.x) * strip(abs(leaf.y - 1.12) - .245, .03, px.y));
vec3 leaves = mix(metal, behind * (.6 + .4 * seed), glazed);
leaves = mix(leaves, gold, max(.62 * kick, near_ * pull));
leaves += gold * fine_ * .36 * strip(stile - .012, .008, px.x);
vec3 recess = stone * (leaf.y < 0. ? .77 : .36);
wall = mix(wall, mix(recess, leaves, door), hole);
cityOpen *= 1. - .4 * hole - .27 * light;
cityOpen *= 1. - .36 * strip(x, 1.25, .21) * (1. - smoothstep(2.64, 2.91, y)) * smoothstep(-.3, 1.3, y);
cityGlass = 1.85 * (hole * door * glazed * (1. - pull * near_) + glass * light);
`;

/** A bright drip edge over a dark fillet. A soft cast begins at that fillet, so the sill stays attached even when the lip is smaller than a pixel. */
export const SILL = /* glsl */ `
float lip = -d.y - half_.y;
float width = strip(d.x, trim.x + .047, px.x) * max(close_, readable) * inside;
float dark = strip(lip - .24, .139, px.y) * (1. - smoothstep(.14, .43, lip));
wall *= 1. - .5 * dark * width;
wall = mix(wall, vec3(.54, .51, .44), .81 * width * strip(lip - .062, .062, px.y));
wall *= 1. - .4 * width * strip(lip - .13, .022, px.y) * near_;
wall += vec3(.14, .128, .11) * width * strip(lip - .04, .019, px.y) * near_;
// The bottom of the lintel shades the top of the recess. A thin edge of light on the return.
float lintel = d.y - half_.y;
wall *= 1. - .32 * width * strip(lintel - .014, .034, px.y);
wall += vec3(.09, .08, .07) * width * strip(lintel - .095, .035, px.y) * near_;
`;

/** A side window viewed obliquely can be four pixels across and forty tall. Let the horizontal rails outlive the vertical bars. */
export const PANE_FOOTPRINT = /* glsl */ `
float readable = avenue ? smoothstep(${f(PANE.lost)}, ${f(PANE.clear)}, 2. * half_.x / px.x) * (1. - smoothstep(.105, .245, px.y)) : 0.;
float upright = 1. - smoothstep(.048, .18, px.x), level = 1. - smoothstep(.045, .15, px.y);
`;

/** Trace the view to the sash and, where the stone hides it, to the first return of the opening. Shade deepens from the arris to the frame. */
export const RECESS = /* glsl */ `
vec2 g = d, slope = vec2(0.);
float pane = 1., incidence = 1.;
vec3 lining = wall;
if ((near_ > 0. || readable > 0.) && window > 0.) {
  vec3 ray = vCity - cameraPosition;
  float direct = abs(dot(ray, vWall)), distance_ = max(.001, length(ray));
  incidence = clamp(direct / distance_, 0., 1.);
  slope = vec2((vSide.w > .5 ? ray.z : ray.x) * side_, ray.y) / max(direct, distance_ * (avenue ? ${f(PANE.grazing)} : .16));
  float depth = masonry ? (vSide.w > .5 ? ${f(PANE.side)} : ${f(PANE.masonry)}) : ${f(PANE.sheet)};
  vec2 travel = mix(near_ * (masonry ? .26 : .1), depth, readable) * slope;
  g += travel;
  pane = strip(g.x, half_.x, px.x) * strip(g.y, half_.y, px.y);
  if (readable > 0. && pane < 1.) {
    vec2 through = (half_ - sign(travel) * d) / max(abs(travel), vec2(.0001));
    float at_ = clamp(min(through.x, through.y), 0., 1.);
    float face = through.y < through.x ? (travel.y > 0. ? .41 : 1.15) : .72;
    lining *= face * (1.12 - .62 * at_);
  }
}
`;

/** The reflected ray meets the museum's coupled columns, or a building across the side street. The skyline and bays are broad filtered bands only. */
const REFLECTION = /* glsl */ `
float upper = smoothstep(.04 * high_ - px.y, .04 * high_ + px.y, g.y);
float lean = (r1 - .5) * .042 + (upper - .5) * (r2 - .5) * .063;
vec2 away = vec2(slope.x * side_, slope.y + lean);
float skyline, stone;
vec2 hit;
if (vSide.w < .5) {
  hit = vCity.xy + away * (vCity.z - ${f(HUNT_COLUMN_AXIS_Z)});
  float north = abs(hit.x), centre = 1. - smoothstep(${f(HUNT_PAVILION_HALF_WIDTH_ROOF - 1)}, ${f(HUNT_PAVILION_HALF_WIDTH_ROOF + 1)}, north);
  float wing = mix(${f(HUNT_EXTENSION_PARAPET_Y)}, ${f(MMW_CORNICE_Y)}, smoothstep(46., 54., north));
  skyline = mix(wing, ${f(HUNT_ATTIC_TOP_Y)}, centre);
  float bayX = abs(across(hit.x + ${f(HUNT_BAY / 2)}, ${f(HUNT_BAY)}));
  float arch = length(vec2(bayX, max(0., hit.y - ${f(HUNT_ARCH_SPRING_Y)})));
  float dark = 1. - smoothstep(${f(HUNT_ARCH_SPAN / 2 - 0.75)}, ${f(HUNT_ARCH_SPAN / 2 + 0.75)}, arch);
  stone = (.89 - .62 * dark * centre - .26 * strip(hit.y - ${f(HUNT_CORNICE_TOP_Y - 0.9)}, .8, 1.)) * (1. - smoothstep(144., 161., north));
  skyline = mix(skyline, 15., smoothstep(144., 161., north));
} else {
  // Across 82nd Street: warm light from stone, behind that the higher strip of open sky.
  hit = vCity.zy + 18. * away;
  skyline = mix(33., 22., smoothstep(81., 94., hit.x));
  stone = .48 - .17 * strip(across(hit.y, 3.2), .88, .75);
}
float sky = smoothstep(-1.6, 1.6, hit.y - skyline);
vec3 facing = mix(vec3(.075, .109, .087), vec3(.83, .73, .54), stone * smoothstep(1.8, 5.3, hit.y));
vec3 reflection = mix(facing, vec3(.37, .62, .9), sky);
// Coated sheets reflect more of the surroundings than old double-hung windows. The material supplies the sky's specular component separately.
float edge = 1. - incidence;
float amount = (sheet ? .21 : .089) + .37 * edge * edge * edge * edge;
inner = mix(inner, reflection, amount);
glint = mix(glint, (.14 + .76 * sky) * (sheet ? .65 : 1.), readable);
`;

/** Three depths: the blind at 9 cm, fabric at 21 cm and the first wall of a room beyond. Paired leaves can have their blinds at different heights. */
export const ROOMS = /* glsl */ `
vec2 shade = g + .09 * slope;
vec2 linen = g + .21 * slope;
float count = sheet ? max(1., floor(2. * half_.x / 1.26 + .5)) : 1.;
float pitch = 2. * half_.x / count;
float light = clamp(floor((g.x + half_.x) / pitch), 0., count - 1.);
// The room identity is independent of the screen footprint, even while a narrow return fades out.
float panel = hash21(vec2(id.x + .73 * light, id.y + .37 * side_) + seed * 13. + vSide.w);
float roll = sheet ? clamp(.83 * r2 + .43 * (panel - .5), .07, .94) * step(.22, r1) : min(.98, drawn * (.88 + .25 * panel));
float hem = shade.y - half_.y * (1. - 2. * roll);
float covered = smoothstep(-px.y, px.y, hem) * step(.02, roll);
float slat = strip(across(hem, .056), .008, px.y) * (1. - smoothstep(.013, .047, px.y));
vec3 fabric = mix(vec3(.365, .316, .235), vec3(.74, .736, .69), r3);
fabric *= 1. - .23 * slat - .36 * strip(hem - .035, .026, px.y) * level;
// Drapes drawn in at the waist, with a dark trough between folds.
float pinch = 1. - smoothstep(.1, .89, abs(linen.y / half_.y + .15));
float fold = abs(linen.x + (.12 - .24 * r3) * half_.x) - (.16 + .34 * r1 + .23 * pinch) * half_.x;
float cloth = smoothstep(-px.x, px.x, fold) * step(.47, r2) * (sheet ? 0. : 1.);
float pleat = min(1., abs(across(fold, .14)) * 14.);
vec3 white = mix(vec3(.295, .262, .219), vec3(.61, .62, .59), r3) * (1. + (.51 - pleat) * upright * .62);
// Oblique rays see the nearer side wall, a rising ray the ceiling, a straight one the darker wall at the back.
vec2 exits = (half_ + vec2(.64, .42) - sign(slope) * g) / max(abs(slope), vec2(.001));
float inside_ = clamp(min(exits.x, exits.y), 0., 2.9);
vec2 rear = g + inside_ * slope;
float ceiling = smoothstep(half_.y + .29, half_.y + .42, rear.y);
float side = smoothstep(half_.x + .53, half_.x + .64, abs(rear.x));
vec3 inner = mix(vec3(.132, .137, .135), vec3(.237, .183, .123), r3) * (1. - .81 * smoothstep(.0, 2.9, inside_));
inner *= .76 + .56 * ceiling - .19 * side;
float furniture = (1. - smoothstep(-.48, -.3, rear.y)) * smoothstep(.13, .27, rear.x * (r1 < .5 ? -1. : 1.));
inner *= 1. - .63 * furniture;
inner = mix(mix(inner, white, cloth), fabric, covered);
if (sheet) inner = mix(inner, vec3(.012, .025, .041), .5);
// Shadow below the head and under the meeting rail lies on the blind, not on the reflected sky.
inner *= 1. - .68 * smoothstep(half_.y - .34, half_.y - .02, shade.y);
inner *= 1. - .46 * level * strip(shade.y - .04 * high_ + .065, .052, px.y) * (masonry ? 1. : 0.);
${REFLECTION}
room = mix(room, inner, readable);
blind = mix(blind, covered, readable);
if (masonry) {
  float extraBar = upper * strip(abs(g.x) - .5 * half_.x, .015, px.x) * step(.62, half_.x);
  bars = max(bars, extraBar * near_ * step(.47, fract(seed * 7.)));
  frame = mix(frame, frame * (1.17 - .46 * upper), readable);
} else if (sheet) {
  // A dark outer extrusion and a finer return on the aluminium. Each broad light has its own roller, hung from a common head.
  float stile = abs(g.x - ((light + .5) * pitch - half_.x));
  float rail = max(strip(g.y - .22 * high_, .032, px.y), 1. - strip(g.y, half_.y - .077, px.y));
  float mullion = 1. - strip(stile, .5 * pitch - .036, px.x);
  bars = mix(bars, max(mullion, rail), readable);
  frame = mix(frame, vec3(.074, .082, .087) + .18 * strip(stile - .5 * pitch + .025, .012, px.x) * upright, readable);
}
`;
