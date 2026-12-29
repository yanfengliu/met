/**
 * What the city's boxes are painted with, per pixel (./city-material.ts): the windows of each kind of wall counted out from its own size, set back in their
 * reveals and with their sashes, blinds and the sky in their glass, stone joints and brick, the blind walls between houses, balconies, a mansard's seams, a
 * tank's staves, and roofs with their parapets, skins and litter. Whatever is finer than a pixel fades to its average, so distant walls lie still.
 * Styles, cuts and sides are ./city-kit.ts's. Colours are linear reflectances. Bays, storeys and window shares come with the house; the rest is estimates.
 */
import { GROUND_FLOOR, LOT, PARAPET, STYLE } from './city-kit.js';
import { ENTRY, PANE_FOOTPRINT, RECESS, ROOMS, SILL } from './city-openings.js';

const f = (x: number): string => x.toFixed(4);
const is = (style: number): string => `style == ${String(style)}`;

export const WALL_PARS = /* glsl */ `
uniform sampler2D landGrain;
float cityGlass;
float cityOpen;
float cityLit;
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/** The share of a strip w wide about x that lies within half_ of 0. */
float strip(float x, float half_, float w) { return clamp((half_ - abs(x)) / w + .5, 0., 1.); }
/** How far x lies from the middle of its cell of a row of cells wide each. */
float across(float x, float wide) { return (fract(x / wide) - .5) * wide; }
/** The bricks behind a dressed front, which show on the sides and at the back: tan, grey-buff, dull red or brown. */
vec3 commonBrick(float r) { return r < .34 ? vec3(.35, .27, .19) : r < .56 ? vec3(.31, .262, .2) : r < .8 ? vec3(.25, .15, .108) : vec3(.215, .155, .118); }
`;

/** A roof: its skin inside a parapet that throws a line of shade, seams and patches, fans and hatches with their shadows. Rows show each house's own. */
const ROOF = /* glsl */ `
vec2 size = vHouse.xy;
vec2 edge = min(at, size - at);
float rim = min(edge.x, edge.y);
if (style < 5 || ${is(STYLE.row)}) {
  float own_ = seed;
  if (${is(STYLE.row)}) {
    float run = vSide.z > 1.5 ? at.x : at.y;
    own_ = hash21(vec2(floor(run / ${f(LOT)}), seed * 91.));
    rim = min(rim, .5 * ${f(LOT)} - abs(across(run, ${f(LOT)})));
  }
  float kind = fract(own_ * 7.3);
  // Tar, old gravel, pavers and tan ballast; a silvered one now and then.
  vec3 skin = kind < .4 ? vec3(.088, .085, .083) : kind < .62 ? vec3(.15, .143, .135) : kind < .82 ? vec3(.2, .186, .166) : kind < .94 ? vec3(.27, .252, .228) : vec3(.36, .358, .35);
  skin *= .7 + .4 * broad.r + .2 * fine.r;
  float flat_ = 1. - smoothstep(.35, 1.1, dot_);
  float seam = 1. - strip(across(at.x, 2.9), 1.4, dot_);
  skin *= 1. - .16 * seam * flat_;
  skin *= mix(1., mix(.72, 1.25, hash21(floor(at / vec2(5.1, 3.7)) + own_ * 17.)), .8 * step(.74, hash21(floor(at / vec2(5.1, 3.7)) + own_ * 31.)));
  // Drains, pads and what people leave up there: spots of any size, light and dark.
  vec2 spot = floor(at / vec2(2.1, 1.7));
  float speck = hash21(spot + own_ * 71.), more = hash21(spot.yx + own_ * 23.);
  vec2 off = at - (spot + .5) * vec2(2.1, 1.7) - (vec2(more, fract(more * 9.)) - .5) * vec2(.9, .7);
  float lies = strip(off.x, .2 + .5 * fract(more * 17.), px.x) * strip(off.y, .2 + .4 * fract(more * 31.), px.y);
  skin *= 1. + lies * (1. - smoothstep(.5, 1.5, dot_)) * (1.2 * step(.86, speck) - .5 * step(speck, .2));
  // Fans, hatches and sheds, each with its shadow to the north and west.
  vec2 grid = vec2(3.9, 4.7);
  vec2 cell = floor(at / grid);
  float there = hash21(cell + own_ * 47.), r2 = hash21(cell.yx + own_ * 13.);
  vec2 c = (at / grid - cell - .5) * grid - (vec2(r2, fract(r2 * 7.)) - .5) * vec2(1.4, 1.8);
  vec2 half_ = vec2(.35, .3) + vec2(.6, .7) * vec2(fract(r2 * 13.), fract(r2 * 29.));
  float stands = step(.5, there) * step(1.6, rim) * (1. - smoothstep(.7, 1.9, dot_));
  vec2 cast_ = c - vec2(.2, -.52);
  float shade_ = strip(cast_.x, half_.x + .2, px.x) * strip(cast_.y, half_.y + .5, px.y);
  float body = strip(c.x, half_.x, px.x) * strip(c.y, half_.y, px.y);
  skin *= 1. - .62 * shade_ * stands * (1. - body);
  skin = mix(skin, mix(vec3(.2, .205, .21), vec3(.36, .36, .355), fract(there * 17.)), body * stands);
  // The parapet keeps the sun off a strip along the river side and the south, and dirt gathers at its foot.
  float dark = max(1. - smoothstep(.75, 1.25, size.y - at.y), 1. - smoothstep(.2, .5, at.x));
  skin *= 1. - .5 * dark * (1. - smoothstep(.8, 2.4, dot_));
  skin *= mix(.74, 1., smoothstep(.3, 2., rim));
  vec3 coping = mix(wall * 1.02, vec3(.38, .355, .31), .45);
  wall = mix(skin, coping, clamp((.42 - rim) / dot_ + .5, 0., 1.) * min(1., .9 / max(dot_, .9)));
} else {
  // A bulkhead's lid is tarred, a cornice's is not.
  wall = mix(wall, vec3(.135, .13, .125), .8 * step(2.2, min(size.x, size.y)) * (${is(STYLE.plain)} ? 1. : 0.));
  wall *= .8 + .3 * broad.r + .1 * fine.r;
  wall *= mix(1.25, 1., smoothstep(.12, .3, rim));
}
`;

/** Metal, slate and tile on a mansard or a hip. */
const SKIN = /* glsl */ `
bool copper = wall.g > 1.2 * wall.r, tile = wall.r > 2.2 * wall.b;
float near_ = 1. - smoothstep(.08, .3, dot_);
float streak = texture2D(landGrain, at * vec2(.33, .05) + seed).r;
if (copper) {
  wall *= .72 + .34 * streak + .24 * broad.r;
  wall = mix(wall, vec3(.16, .15, .11), .35 * smoothstep(.52, .8, texture2D(landGrain, at * vec2(.21, .035) + seed * 3.).r));
  wall *= 1. - .34 * near_ * (1. - strip(across(at.x, .56), .25, px.x));
} else {
  float course = tile ? .3 : .24;
  float k = floor(at.y / course);
  float stone = hash21(vec2(floor(at.x / .28 + .5 * mod(k, 2.)), k) + seed * 7.);
  wall *= .8 + .3 * streak;
  wall *= mix(1., (.74 + .5 * stone) * (1. - .3 * (1. - strip(across(at.y, course), .42 * course, px.y))), near_);
}
wall *= mix(.62, 1., smoothstep(0., .5, at.y));
`;

/** A tank's staves and hoops, or a drum's sheets; its lid; its legs. */
const ROUND = /* glsl */ `
if (own == 5) wall = vec3(.045, .042, .04);
else {
  float turn = atan(vWall.z, vWall.x), r = .5 * vHouse.x;
  float near_ = 1. - smoothstep(.05, .16, dot_);
  float weather = texture2D(landGrain, vec2(turn * r * .35 + seed, at.y * .03)).r;
  wall *= .62 + .7 * weather;
  if (vWall.y > .25) wall = (${is(STYLE.tub)} ? mix(wall * .8, vec3(.17, .16, .15), .45) : mix(wall, vec3(.47, .47, .46), .7)) * (1. - .3 * near_ * (1. - strip(across(turn, .57), .27, dot_ / max(r, .1))));
  else if (${is(STYLE.tub)}) {
    wall *= 1. - .4 * near_ * (1. - strip(across(turn * r, .17), .07, dot_));
    wall *= 1. - .45 * strip(across(at.y, .46), .035, px.y);
  } else wall = mix(wall, vec3(.5, .47, .44), .8 * step(.8, at.y / vHouse.y) * step(20., vHouse.y));
}
cityOpen = .9;
`;

/** Cornices, piers, bulkheads and chimneys: a bulkhead, which is neither very high nor very wide, has a door or a louvre. */
const PLAIN = /* glsl */ `
wall *= .8 + .24 * broad.r + .16 * fine.r;
float W = vHouse.x, H = vHouse.y;
if (H > 2.1 && W > 1.9) wall *= 1. - .08 * smoothstep(.45, .8, texture2D(landGrain, at * vec2(.31, .03) + seed).r);
if (own == 1 && vPlan.z > 0.) {
  ${ENTRY}
} else if (H > 2.1 && W > 1.9 && H < 12. && W < 15.) {
  float fit = 1. - smoothstep(.3, .9, dot_), r = fract(seed * 23. + vWall.x * .31 + vWall.z * .17);
  vec2 d = at - vec2(mix(.8, W - .8, .2 + .6 * r), 1.05);
  float door = strip(d.x, .48, px.x) * strip(d.y, 1.05, px.y) * step(.4, r);
  wall = mix(wall, vec3(.05, .048, .046) + .1 * step(.8, r), .85 * door * fit);
  if (H > 3.2) {
    vec2 g = at - vec2(W * (.3 + .4 * fract(r * 5.)), H - 1.3);
    wall = mix(wall, vec3(.04), .8 * fit * strip(g.x, .16 * W, px.x) * strip(g.y, .42, px.y) * step(.5, fract(r * 3.7)));
  }
  wall = mix(wall, wall * 1.28, strip(H - at.y, .14, px.y));
}
`;

/**
 * A wall with windows. `share` is what a window takes of its cell and `open_` what all of a bay's windows take together, for walls whose bays are finer
 * than a pixel. Everything is measured from a window's middle, `d`; `g` is the same on the glass, which lies behind the wall's face.
 */
const WINDOWS = /* glsl */ `
float W = vHouse.x, H = vHouse.y;
bool rowed = ${is(STYLE.row)}, small = ${is(STYLE.house)} || rowed, front = own == 1, slab = ${is(STYLE.slab)}, curtainWall = ${is(STYLE.glass)};
bool masonry = !slab && !curtainWall;
bool standing = mod(vSide.z, 2.) > .5, dressed = vSide.z > 3.5;
// The measured row and its returns. On a return at.x runs from the park along the side street.
float frontZ = vCity.z - (vSide.w > .5 ? at.x : 0.);
bool avenue = front && vWall.z < .5 && frontZ > 49. && frontZ < 60. && vCity.x > -295. && vCity.x < 378. && H > 2.;
float base = standing ? (small ? ${f(GROUND_FLOOR.house)} : ${f(GROUND_FLOOR.tall)}) : 0.;
float cap = H < 5. ? .3 : small ? ${f(PARAPET.house)} : ${f(PARAPET.tall)};
vec4 plan = vPlan;
float lot = seed;
if (rowed && own < 3) {
  // Each house of a row in its own stuff; walk-ups often go by twos.
  float n = floor(at.x / ${f(LOT)});
  lot = hash21(vec2(cut > .5 ? floor(n * .5) : n, seed * 57.));
  float t = fract(lot * 5.7);
  wall = t < .34 ? wall : t < .52 ? vec3(.25, .138, .1) : t < .66 ? vec3(.2, .132, .098) : t < .84 ? vec3(.4, .335, .25) : t < .93 ? vec3(.33, .25, .175) : vec3(.48, .455, .4);
  wall *= .86 + .28 * fract(lot * 11.3);
  plan.x = ${f(LOT)} / (cut > .5 ? 4. : 3.);
  cap += .9 * fract(lot * 3.1);
}
vec3 stuff = wall;
if (!front && masonry && W > 2.6) wall = mix(commonBrick(fract(lot * 7.7)), wall, ${is(STYLE.brick)} ? .6 : 0.) * (.9 + .2 * fract(lot * 3.3));
if (own == 3) { plan.x = 4.9; plan.z = .2; plan.w = .42; }
else if (own == 2 && masonry) { plan.z = min(plan.z, .38); cut = 0.; }
// Blank piers at the corners of a dressed front, and the bays between them.
float pier = front && masonry && !rowed ? extra : 0.;
float bays = max(1., floor(W / plan.x - 2. * pier + .35)), bay = W / (bays + 2. * pier), run_ = at.x - pier * bay;
float rows = max(1., floor((H - base - cap) / plan.y + .5)), storey = max(1., (H - base - cap) / rows);
bool ground = at.y < base;
float up = ground ? at.y / base : (at.y - base) / storey;
vec2 id = vec2(clamp(floor(run_ / bay), 0., bays - 1.), ground ? -1. : floor(up));
float high_ = ground ? base : storey;
bool grand = masonry && !small && rows > 7. && front;
bool inBase = grand && standing && id.y < 2., inTop = grand && id.y > rows - 2.5;
vec2 share = ground ? vec2(small ? .5 : .56, .6) : plan.zw;
vec2 d = vec2(run_ - (id.x + .5) * bay, (fract(up) - .5) * high_);
float edge_ = min(id.x, bays - 1. - id.x), side_ = 1., open_ = share.x, col = hash21(vec2(edge_, seed * 31.));
if (masonry && front && !ground && bays > 1.5) {
  if (cut > .5 && cut < 1.5) {
    // Two sashes side by side with a pier of a hand's breadth between them.
    float one = .5 * (share.x * bay - .28);
    side_ = d.x < 0. ? -1. : 1.;
    d.x = abs(d.x) - .5 * one - .14;
    share.x = one / bay;
    open_ = 2. * share.x;
  } else if (cut > 1.5 && cut < 2.5) {
    // Bathrooms' and parlours' columns among the ordinary ones, by lot or where the front says so.
    if (narrow_ > .5) col = mod(floor(narrow_ / exp2(edge_)), 2.) > .5 ? 0. : .5;
    share *= col < .3 ? vec2(.55, .72) : col < .76 ? vec2(1.) : vec2(1.5, 1.);
    d.y -= col < .3 ? .06 * high_ : 0.;
  } else if (cut > 2.5 && cut < 3.5 && bays > 2.5) {
    // The end bays are broader than the rest, and their windows broader still.
    bay *= bays / (bays + 1.2);
    run_ /= bay;
    id.x = clamp(floor(run_ - .6), 0., bays - 1.);
    edge_ = min(id.x, bays - 1. - id.x);
    d.x = (run_ - (edge_ > .5 ? id.x + 1.1 : id.x < .5 ? .8 : bays + .4)) * bay;
    share.x *= edge_ < .5 ? 1.75 : .9;
  }
}
// A slab's columns by turns wide, narrow and narrow, the same from both ends.
if (slab && cut < .5 && !ground && bays > 2.5) share.x *= col < .34 ? 1.28 : col < .7 ? .92 : .6;
if (small && !ground && !rowed) share.y *= id.y < .5 ? 1.12 : id.y > rows - 1.5 ? .8 : 1.;
d.y -= (ground ? -.02 : .03) * high_;
vec2 half_ = .5 * share * vec2(bay, high_);
float still = 1. - smoothstep(.3, .75, max(px.x / bay, px.y / high_));
float r1 = mix(.5, hash21(id + seed * 77.), still), r2 = mix(.5, hash21(id.yx * 1.7 + seed * 53.), still), r3 = mix(.5, hash21(id * 2.3 + seed * 19.), still);
float inside = (own == 0 ? 0. : own == 3 ? step(.5, col) : 1.) * step(0., at.y) * step(at.y, H - cap * .8);
float close_ = 1. - smoothstep(.05, .22, dot_), near_ = 1. - smoothstep(.03, .1, dot_);
${PANE_FOOTPRINT}
vec2 cover = vec2(strip(d.x, half_.x, px.x), strip(d.y, half_.y, px.y));
cover = mix(cover, vec2(open_, share.y), smoothstep(vec2(.4), vec2(.9), px / vec2(bay, high_)));
// Balconies: every other bay or two of a slab open in a dark recess behind a breast, one over the other.
float porch = slab && cut > 1.5 && cut < 2.5 && !ground ? step(mod(id.x + floor(seed * 3.), bays > 5. ? 3. : 2.), .5) : 0.;
porch = max(porch, slab && cut > 1.5 && cut < 2.5 && !ground && plan.z > .85 ? 1. : 0.);
// Strips of glass and dark panel from the first floor to the roof.
float striped = slab && cut > 2.5 && !ground ? 1. : curtainWall && !ground ? 1. : 0.;
float window = cover.x * cover.y * inside;

// Stone, or brick over a stone base. Red town houses are brick to the ground.
bool red = small && stuff.r > 1.75 * stuff.b && front;
bool brick = (${is(STYLE.brick)} && (!standing || at.y > base + 2. * storey || !front)) || (red && at.y > .9) || (!front && W > 2.6) || (rowed && cut > .5);
if (${is(STYLE.brick)} && !brick) wall = vec3(.45, .41, .335);
if (red && at.y < .9) wall = vec3(.36, .33, .28);
wall *= .8 + .24 * broad.r + .16 * fine.r;
// Rain streaks below ledges, a dirtier foot, and on the walls between houses patches, old flues and whole stretches of another brick.
float rain = texture2D(landGrain, at * vec2(.21, .013) + seed).r;
wall *= 1. - (front ? .06 : .11) * smoothstep(.42, .75, rain) - (standing ? .14 * smoothstep(5., 0., at.y) : 0.);
if (own == 0 || own == 3) {
  vec2 patch_ = floor(at / vec2(6.3, 9.1) + vec2(seed * 7., 0.));
  wall *= mix(1., mix(.76, 1.22, hash21(patch_ + seed)), .7 * step(.55, hash21(patch_ * 1.7 + seed * 5.)));
}
if (brick) {
  vec2 b = at / vec2(.215, .076);
  b.x += .5 * mod(floor(b.y), 2.);
  float tone = hash21(floor(b));
  float mortar = max(1. - strip((fract(b.y) - .5) * .076, .033, px.y), 1. - strip((fract(b.x) - .5) * .215, .102, px.x));
  float seen = 1. - smoothstep(.01, .035, dot_);
  wall *= mix(1., (.82 + .36 * tone), seen);
  wall = mix(wall, vec3(.33, .3, .26), .5 * mortar * seen);
} else if (masonry && close_ > 0.) {
  // Coursed stone; the base is cut in deep channels.
  float course = inBase || ground ? .55 : .62, long_ = 1.3, gap = (inBase || ground) && !small ? .024 : .008;
  float k = floor(at.y / course);
  float bed = 1. - strip((fract(at.y / course) - .5) * course, course * .5 - gap, px.y);
  float rise = 1. - strip((fract(at.x / long_ + .5 * mod(k, 2.)) - .5) * long_, long_ * .5 - gap, px.x);
  wall *= 1. - close_ * (gap > .01 ? .55 : .26) * max(bed, .7 * rise);
  wall *= .94 + .12 * hash21(vec2(k, floor(at.x / long_ + .5 * mod(k, 2.))) + seed);
}
// Belts between the parts of an old front, each with its shadow under it; and its cornice.
if (front && masonry && !dressed) {
  if (grand && standing) {
    float low_ = base + 2. * storey - at.y, top_ = base + (rows - 2.) * storey - at.y;
    float under = min(low_ > 0. ? low_ : 9., top_ > 0. ? top_ : 9.);
    wall *= 1. - .34 * (1. - smoothstep(.2, .62, under));
    wall = mix(wall, vec3(.48, .445, .37), .7 * strip(min(abs(low_), abs(top_)), .17, px.y));
  }
  if (H > 5.) {
    float to = H - cap - at.y;
    wall *= 1. - .5 * smoothstep(1.25, .15, to) * step(0., to);
    wall = mix(wall, mix(wall * 1.2, vec3(.45, .415, .345), .45), strip(at.y - H + .62 * cap, .3 * cap, px.y));
  }
}
// Sills, lintels and frames stand lighter than the wall.
vec2 trim = half_ + (masonry ? vec2(.14, .17) : vec2(.02));
float surround = strip(d.x, trim.x, px.x) * strip(d.y, trim.y, px.y) * inside * close_;
if (masonry && front) wall = mix(wall, mix(wall, vec3(.48, .445, .37), .6) * (d.y < -half_.y ? 1.12 : 1.), surround * (1. - window));
if (inTop || (small && id.y < 1. && front)) {
  float head = strip(d.x, trim.x + .12, px.x) * strip(d.y - half_.y - .3, .12, px.y) * inside * close_;
  wall = mix(wall, vec3(.5, .465, .39), .75 * head);
  wall *= 1. - .3 * strip(d.x, trim.x + .1, px.x) * strip(d.y - half_.y - .12, .06, px.y) * inside * close_;
}
if (avenue && masonry && max(close_, readable) > 0.) {
  ${SILL}
} else wall *= 1. - .3 * close_ * inside * strip(d.y + half_.y + .32, .1, px.y) * strip(d.x, trim.x, px.x) * (masonry ? 1. : 0.);
if (slab && !ground) {
  // A course of the floor's edge, and the sleeve of an air conditioner under a window.
  wall *= 1. - .1 * strip(fract(up) * storey - .1, .1, px.y) * close_;
  wall = mix(wall, vec3(.09), .8 * close_ * inside * (1. - porch) * (cut < .5 ? 1. : 0.) * strip(d.x - .35 * half_.x * (col < .5 ? -1. : 1.), .4, px.x) * strip(d.y + half_.y + .3, .17, px.y));
}

// The glass lies back in the wall: what of it the opening shows, and of the reveal round it.
${RECESS}
// A dark room, a blind drawn part of the way, a bright curtain, the bars of the sash.
vec3 room = vec3(.026, .028, .031) + .045 * r3 * vec3(1., .88, .68);
bool sheet = curtainWall || striped > .5;
float drawn = sheet ? .25 * r2 * step(.6, r1) : (r1 < .6 ? .2 + .8 * r2 : 0.);
drawn = mix(.34, drawn, still);
float blind = mix(drawn, smoothstep(-px.y, px.y, g.y - half_.y * (1. - 2. * drawn)), still);
room = mix(room, mix(vec3(.27, .245, .2), vec3(.4, .39, .37), r3) * .74, blind * .85);
float curtain = step(.5, r2) * step(.35, abs(g.x) / half_.x) * step(drawn, .3) * (sheet ? 0. : 1.) * still;
room = mix(room, vec3(.17, .155, .13), .7 * curtain);
// The broad panes of a strip or a curtain wall are tinted, and let less of the room out.
if (sheet) room = mix(room, vec3(.018, .031, .04), .7);
room *= 1. - .6 * smoothstep(half_.y - .34, half_.y - .02, g.y) * close_;
vec3 frame = curtainWall ? vec3(.09) : slab ? vec3(.19) : mix(vec3(.05, .055, .05), vec3(.42, .41, .38), step(.45, fract(seed * 13.)));
float bars = 1. - strip(g.x, half_.x - .06, px.x) * strip(g.y, half_.y - .07, px.y);
if (masonry) bars = max(bars, strip(g.y - .04 * high_, .035, px.y));
if (masonry && cut > 3.5 && front) bars = max(bars, strip(abs(g.x) - half_.x * .36, .07, px.x));
else if (share.x * bay > 1.75 || slab) bars = max(bars, strip(slab && cut > .5 ? across(g.x, 1.55) : abs(g.x) - half_.x * .42, .035, px.x));
if (${is(STYLE.brick)} || small) bars = max(bars, .8 * strip(g.x, .018, px.x));
// An air conditioner in a sash, here and there.
float cooler = step(.88, r3) * (${is(STYLE.brick)} || rowed ? 1. : 0.) * (ground ? 0. : 1.) * strip(d.x, .33, px.x) * strip(d.y + half_.y - .22, .2, px.y) * close_ * still;
float glint = 1.;
if (readable > 0. && window > 0. && pane > 0.) {
  ${ROOMS}
}
bars *= max(close_, readable);
// A street door in the middle of a ground floor.
if (ground && front && (!avenue || small || vSide.w > .5) && abs(id.x - floor(bays * .5)) < .5) {
  room = mix(vec3(.05, .032, .02), vec3(.02, .035, .03), step(.5, seed));
  bars = max(bars, close_ * strip(g.x, .03, px.x));
}
vec3 filled = mix(mix(room, frame, bars), vec3(.33, .33, .32) * mix(.7 + .3 * step(.5, fract(d.y * 22.)), .85, smoothstep(.006, .016, px.y)), cooler);
vec3 reveal = wall * (g.y > half_.y ? .3 : g.y < -half_.y ? .95 : .55);
filled = mix(mix(reveal, lining, readable), filled, max(pane, cooler));
vec3 bare = wall;
wall = mix(wall, filled, window);
cityGlass = glint * window * pane * (1. - bars) * (1. - cooler) * (1. - .45 * blind);
if (striped > .5) {
  // Between the windows of a strip or a curtain wall lie panels. Where a dressed strip has pale ones, it is their sills that are pale: from below they are dark.
  float above = smoothstep(-.02, .12, (cameraPosition.y - vCity.y) / distance(cameraPosition, vCity));
  float pale_ = extra > .25 ? (dressed ? above : 1.) : dressed ? 0. : step(.5, fract(seed * 5.3));
  vec3 panel = curtainWall ? stuff * (.55 + .2 * fine.r) : mix(vec3(.055, .055, .058), stuff * .42, pale_);
  // The pale ones lie between two dark lights, 60 cm wide, that run the whole height.
  if (dressed && extra > .25) panel = mix(vec3(.05, .055, .06), panel, strip(d.x, .5 * bay - .6, px.x));
  float gap = cover.x * (1. - cover.y) * inside;
  wall = mix(wall, panel, gap);
  // Broad sheets are coated, and mirror the sky more than old panes do.
  cityGlass = 2.4 * cityGlass + .55 * gap * (curtainWall ? 1. : .5 * pale_);
}
if (porch > .5) {
  float wide_ = strip(d.x, .5 * bay * min(.94, plan.z + .32), px.x), at_ = fract(up) * storey;
  vec3 deep_ = mix(vec3(.03, .031, .033), vec3(.12, .11, .1), .6 * r3 * step(1.1, at_));
  // The slab over it, the breast before it, and what the sky shows of the room's back.
  vec3 breast = mix(stuff * 1.06, vec3(.42, .41, .39), step(.55, fract(seed * 9.1)));
  float low_ = strip(at_ - .62, .5, px.y), lip_ = strip(at_ - .08, .13, px.y);
  low_ = mix(low_, 1. / storey, smoothstep(.4, .9, px.y / storey)); lip_ = mix(lip_, .26 / storey, smoothstep(.4, .9, px.y / storey));
  vec3 hole = mix(mix(deep_, breast * .82, low_), breast, lip_);
  wall = mix(bare, hole, wide_ * inside);
  cityGlass *= 1. - wide_;
  cityGlass += .3 * wide_ * inside * (1. - low_) * (1. - lip_);
}
// Iron rails before the tall windows of the first floor over the base.
if (grand && standing && id.y > 1.5 && id.y < 2.5) {
  float rail = max(strip(d.y + half_.y - .95, .03, px.y), strip(across(d.x, .13), .012, px.x) * step(d.y, .95 - half_.y)) * strip(d.x, trim.x + .06, px.x) * step(-half_.y, d.y) * step(.45, fract(seed * 5.1));
  wall = mix(wall, vec3(.025), rail * close_ * inside);
  cityGlass *= 1. - rail * close_;
}
cityOpen = 1. - .35 * window;
if (!front && standing) cityOpen *= .88;
`;

export const WALLS = /* glsl */ `
vec3 wall = vPaint.rgb;
float seed = vPaint.a, cut = floor(vSide.y), extra = vSide.y - cut, narrow_ = max(0., cut - 8.);
if (cut > 7.5) cut = 2.;
int style = int(vHouse.z + .5), own = int(vSide.x + .5);
vec2 at = vFace.xy;
vec2 px = max(fwidth(at), 1e-3);
float dot_ = max(px.x, px.y);
vec4 broad = texture2D(landGrain, at * .031 + seed * 9.);
vec4 fine = texture2D(landGrain, at * .43 + seed * 5.);
cityGlass = 0.;
cityOpen = 1.;
if (${is(STYLE.hedge)}) {
  // Clipped box and yew at the foot of a house.
  vec4 leaf = texture2D(landGrain, (vCity.xz + vCity.y * vec2(.7, .4)) * 1.9);
  wall *= .35 + 1.3 * leaf.b + .5 * (leaf.r - .5) + .25 * vWall.y;
} else if (style > 8) {${ROUND}
} else if (own == 6) {
  // Undersides see the street, not the sky.
  wall *= .8 + .2 * broad.r;
  cityOpen = .55;
} else if (own == 4) {${ROOF}
} else if (${is(STYLE.roofing)}) {${SKIN}
} else if (${is(STYLE.plain)}) {${PLAIN}
} else {${WINDOWS}
}
if (own != 6) cityOpen *= citySky(vCity, vWall, vFace.z);
cityLit = citySun(vCity, vWall, vFace.z);
diffuseColor.rgb = wall;
`;
