/**
 * The water that lies on a fountain's block, worked out at each point of its top (./pool.ts): the basin inside the nozzles, whose surface the landing water
 * keeps in chop, and the film that runs from it over the granite, smooth but for its fine ripples and the long low fronts that run outward in it (Hałun 2023,
 * Adam Jones 2018, docs/research/exterior-images.md #5, #106). Where a jet lands (./landings.ts) rings run out, foam lies and drifts, and a haze of bubbles
 * stands under it; the drops that fall short of the landing pock the water between it and the nozzles.
 */
import { FOUNTAIN_JETS, FOUNTAIN_SIZE } from '../model/frame.js';
import { ARRIS, BASIN_RADIUS, JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { JETS_GLSL, NOZZLE_RADIUS } from '../model/site/jets.js';
import { WAVE_LEAN } from '../model/site/wave-tiles.js';
import { AGE, AGES, HEAPS, SPRAY_RADIUS_SQ } from './landings.js';

const f = (x: number, digits = 4): string => x.toFixed(digits);
const HALF = FOUNTAIN_SIZE / 2 - ARRIS;

export const POOL_PARS = /* glsl */ `
varying vec3 vPool;
varying vec3 vPoolAt;
uniform sampler2D waves;
uniform float packPhase;
uniform sampler2D poolGrain;
uniform sampler2D landings;
uniform vec4 spume[${String(HEAPS)}];
/** How far the water leans at this point, along x and z, and the mean square of what a pixel cannot tell apart of that. */
vec2 poolLean = vec2(0.);
float poolLoose = 0.;
/** Shares of this point: under water, in the basin, white with foam, milky with bubbles. */
float poolWet = 0.;
float poolDeep = 0.;
float poolFoam = 0.;
float poolAir = 0.;
/** The low spray that stands over landing water, between the eye and this point, as the part of the light it stops. */
float poolHaze = 0.;
/** What the stone under the water sends back, and how strongly the sun's net of light lies on it. */
vec3 poolStone = vec3(.1);
float poolNet = 1.;
${JETS_GLSL}

/** One field of waves: the tile, "size" metres a side, turned by the angle whose cosine and sine are "turn", moving by "go" tiles a second. */
void waveField(vec2 p, float size, vec2 turn, vec2 go, float strength) {
  vec2 q = vec2(turn.x * p.x - turn.y * p.y, turn.y * p.x + turn.x * p.y) / size + fract(go * fountainTime);
  vec3 tile = texture2D(waves, q).rgb;
  vec2 lean = (2. * tile.rg - 1.) * ${f(WAVE_LEAN)} * strength;
  poolLoose += max(0., tile.b * tile.b * ${f(WAVE_LEAN * WAVE_LEAN)} * strength * strength - .5 * dot(lean, lean));
  poolLean += vec2(turn.x * lean.x + turn.y * lean.y, turn.x * lean.y - turn.y * lean.x);
}

/** Falling drops, one to a square of a grid at a time of its own: the ring that runs out from it, and the white fleck where it falls. */
float drops(vec2 p, float size, int row, float share, float pixel) {
  vec2 q = p / size + .37 * float(row);
  ivec2 cell = ivec2(floor(q));
  vec4 own = texelFetch(chances, (cell + ivec2(19 * row, 7 * row)) & ivec2(255, 63), 0);
  float turn = 2. * fountainBeat + own.w;
  int round_ = int(floor(turn));
  vec4 luck = texelFetch(chances, (cell * ivec2(3, 5) + ivec2(6 * round_ + 11 * row, 13 * round_)) & ivec2(255, 63), 0);
  if (luck.z >= share) return 0.;
  float age = .5 * fract(turn);
  vec2 from = (fract(q) - .5 - .4 * (luck.xy - .5)) * size;
  float away = max(1e-4, length(from));
  // The smallest waves water has are 1.7 cm long and run at 23 cm a second.
  float at = away - .23 * age;
  float ring = cos(370. * at) * exp(-at * at * 9000.) * (1. - 2. * age) * smoothstep(.5 * size, .4 * size, away);
  poolLean += from / away * ring * .55 * (.4 + .6 * luck.w) * (1. - smoothstep(.002, .008, pixel));
  return smoothstep(.008 + .5 * pixel, .003, away) * step(age, .06);
}

/** The white flecks small drops beat up all over the water under a tall jet, each gone after a quarter of a second. */
float flecks(vec2 p, float share, float pixel) {
  vec2 q = p / .045;
  ivec2 cell = ivec2(floor(q));
  vec4 own = texelFetch(chances, cell & ivec2(255, 63), 0);
  float turn = 4. * fountainBeat + own.w;
  int round_ = int(floor(turn));
  vec4 luck = texelFetch(chances, (cell * ivec2(5, 3) + ivec2(4 * round_, 9 * round_)) & ivec2(255, 63), 0);
  float size = .04 + .1 * luck.w * luck.w;
  float one = step(luck.z + .004, share) * smoothstep(size + pixel / .09, size - pixel / .09, length(fract(q) - .5 - .7 * (luck.xy - .5))) * (1. - fract(turn)) * (.2 + .6 * own.x);
  // Too small to tell apart they are a grey over the water.
  return mix(one, .035 * share, smoothstep(.012, .04, pixel));
}

/** What hard jets beat up round the point q: foam on the water, how far it stirs that, and how thick the low spray stands there. */
vec3 beaten(vec2 q) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < ${String(HEAPS)}; i++) {
    vec2 off = q - spume[i].xy;
    float away = dot(off, off);
    // The wider chop still takes the whole force of the jets, even where little spray hangs in the air.
    float force = spume[i].w / ${f(SPRAY_RADIUS_SQ)};
    sum += spume[i].z * vec3(exp(-away / spume[i].w) + .15 * exp(-.25 * away / spume[i].w), force * exp(-away / 1.9), exp(-.8 * away / spume[i].w));
  }
  return sum;
}

/** How much spray stands over the landings on the way from the point "at" back to the eye. */
float landingHaze(vec3 at, vec3 look) {
  float steep = max(.03, -look.y);
  float full = 0., low = 0.;
  for (int i = 1; i <= 5; i++) {
    float high = .018 * float(i * i);
    float middle = .5 * (low + high);
    vec2 q = at.xz - look.xz / steep * middle;
    float torn = .4 + 1.2 * texture2D(waves, q * .83 + vec2(.13, -.21) * fountainTime).a;
    full += (high - low) / steep * torn * beaten(q).z * exp(-middle / .1);
    low = high;
  }
  return 1. - exp(-.25 * full);
}

/** The walls between the bubbles of a foam whose cells are "size" wide, 1 on a wall; the cells jostle. */
float lace(vec2 p, float size, int row) {
  vec2 q = p / size;
  vec2 cell = floor(q);
  float one = 9., two = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec4 h = texelFetch(chances, (ivec2(cell) + ivec2(i + 31 * row, j + 7 * row)) & ivec2(255, 63), 0);
    vec2 d = cell + vec2(float(i), float(j)) + .5 + .4 * sin(6.2832 * (h.xy + fountainBeat * floor(12. + 24. * h.zw) / 64.)) - q;
    float away = dot(d, d);
    if (away < one) { two = one; one = away; } else two = min(two, away);
  }
  return 1. - clamp(1.7 * (sqrt(two) - sqrt(one)), 0., 1.);
}

/** Low crests a centimetre wide that run out over the film from round "from", one after the other, each a stretch of an arc: how the water leans there. */
vec2 fronts(vec2 p, vec2 from, int row, float strength, float pixel) {
  vec2 out_ = p - from;
  float away = max(.01, length(out_));
  float bend = .5 * (texture2D(waves, p * .17 + .13 * float(row)).a - .5) + .07 * (texture2D(waves, p * .71 + .29 * float(row)).a - .5);
  float x = (away + bend) / .13 - 2. * fountainBeat;
  float cell = floor(x);
  int number = int(cell) & 127;
  vec4 own = texelFetch(chances, ivec2(number, row), 0);
  vec4 slope;
  float high = max(0., .25 + chanceAt(4. * atan(out_.y, out_.x) + 200. * own.y, row + 1, slope).x);
  float wide = .005 + .009 * own.z + .5 * pixel;
  float d = ((x - cell) - .3 - .4 * own.x) * .13 / wide;
  return out_ / away * -d * exp(.5 - .5 * d * d) * high * strength * .13 * (.4 + own.w) * .005 / (.005 + .5 * pixel);
}
`;

/** Everything the water is at this point, before the lights; it fills the variables above. */
export const POOL_SURFACE = /* glsl */ `
{
  vec2 p = vPool.xz;
  float r = length(p);
  vec2 px = dFdx(p), py = dFdy(p);
  float pixel = max(1e-5, min(length(px), length(py)));
  float long_ = max(length(px), length(py));

  // ------------------------------------------------------------ where jets land
  vec3 hard = beaten(p);
  float foam = .28 * hard.x, stir = .14 * hard.y, rain = 0.;
  float splash = 0.;
  float deep = 1. - smoothstep(-.5 * pixel, .5 * pixel, r - ${f(BASIN_RADIUS)});
  float home = atan(-p.y, p.x) / JET_STEP;
  for (int i = -2; i <= 2; i++) {
    float k = floor(home) + float(i);
    // A jet's share comes and goes smoothly with the way round, so that no edge shows where the next five take over.
    float share = smoothstep(2.5, 1.3, abs(home - k - .5));
    int column = int(mod(k, ${f(FOUNTAIN_JETS, 1)}));
    float angle = (k + .5) * JET_STEP;
    vec2 toward = vec2(cos(angle), -sin(angle));
    vec4 land = texelFetch(landings, ivec2(column, 0), 0);
    float before = land.x;
    // The low jets' own foam, and the trail that a jet leaves whose push falls.
    for (int j = 0; j < ${String(AGES)} && abs(i) < 2; j++) {
      vec4 was = j == 0 ? land : texelFetch(landings, ivec2(column, j), 0);
      float age = float(j) * ${f(AGE)};
      float big = was.y * was.y;
      // It is carried on the way the jet flew, and spreads; where the jet's end has wandered since the row before, it lies all along that way.
      vec2 off = p - toward * (.5 * (was.x + before) - .45 * big * age);
      float wide = .045 + .3 * big + (.05 + .3 * big) * age;
      float along = dot(off, toward) / (wide + .55 * abs(was.x - before));
      float beside = dot(off, vec2(-toward.y, toward.x)) / wide;
      foam += share * (.13 + big) * (1. - big) * exp(-along * along - beside * beside - .8 * age);
      before = was.x;
    }
    float big = land.y * land.y;
    vec2 from = p - toward * land.x;
    float away = max(.004, length(from));
    // A fresh splash follows the landing point even while an older patch of foam lingers behind it.
    // At grazing angles average the small patch over the depth of a pixel.
    float width = .044 + .104 * land.y;
    float area = width * width;
    float footprint = area + .17 * long_ * long_;
    vec4 slope;
    float pulse = 1.;
    if (away < .65) {
      float left = fountainBeat - jetFlight(land.w, ${f(JET_LIP - POOL_Y)});
      pulse += .6 * jetPacket(left, float(column), slope).w * (1. - smoothstep(.45, .65, away));
    }
    float core = exp(-away * away / footprint);
    splash += share * (1. - .2 * big) * pulse * (area / footprint) * core;
    stir += share * .06 * exp(-away * away / 1.9);
    float lane = dot(p, vec2(-toward.y, toward.x));
    rain += share * big * smoothstep(land.x - .5, land.x + .1, dot(p, toward)) * smoothstep(${f(NOZZLE_RADIUS)}, ${f(NOZZLE_RADIUS - 1.6)}, r) * exp(-lane * lane / .07);
    // A jet that comes down in lumps sends its rings out in packs, those of a low one some 3 mm high and 8 cm from crest to crest.
    // Index both axes by column so the noise agrees across the angle seam behind the middle of the pool.
    float pack = max(0., .5 + chanceAt(away / .17 - packPhase + 13. * float(column), 40 + (column & 7), slope).x);
    // At grazing angles a pixel can span a whole ring in depth while still resolving its sides.
    vec2 radial = from / away;
    vec2 step_ = vec2(dot(px, radial), dot(py, radial));
    float seen = exp(-676. * dot(step_, step_));
    float lean = share * (.42 + .1 * big) * pack * exp(-away / (.8 + .4 * big)) / sqrt(1. + 14. * away) * smoothstep(.0, .05, away);
    lean *= mix(.26 * core, 1., deep);
    poolLean += radial * lean * seen * cos(78.539816 * (away - .3125 * fountainBeat));
    poolLoose += .25 * lean * lean * (1. - seen * seen);
  }
  float calm = 1. - exp(-2.5 * stir);

  // ------------------------------------------------------------ how far the water reaches
  vec4 broad = texture2D(waves, p * .19 + vec2(.31, .77));
  vec4 middle = texture2D(waves, p * .63 + vec2(.11, .53));
  // The film runs to a hand's breadth from the avenue's side and leaves a seat's width dry toward the museum, where people sit.
  float wavy = 1.4 * (broad.a - .5) + .5 * (middle.a - .5) + .12 * (texture2D(waves, p * 2.3).a - .5);
  float dry = mix(.33, .05, smoothstep(-${f(HALF)}, ${f(HALF)}, p.y));
  float edge = min(${f(HALF)} - abs(p.x) - dry * (1. + wavy), min(${f(HALF)} + p.y - .4 - .16 * wavy, ${f(HALF)} - p.y - .035 - .03 * wavy));
  float film = clamp(.5 + edge / max(pixel, .0015), 0., 1.);

  // ------------------------------------------------------------ how it leans
  // The pool's waves run out on to the film and die there; toward its margin the film wrinkles.
  // The falling water keeps them up: high where the tall jets land, low enough beyond that rings show in them.
  float chop = (.13 + 1.37 * calm) * exp(-max(0., r - ${f(BASIN_RADIUS)}) / .1);
  float ripple = (1. - deep) * (1. + 2.5 * smoothstep(.45, .05, edge));
  waveField(p, 2.6, vec2(.921, .391), vec2(.045, .028), .16 * chop + .004 * ripple);
  waveField(p, 1.13, vec2(.174, .985), vec2(-.17, .12), .2 * chop + .005 * ripple);
  waveField(p, 1.01, vec2(-.766, .643), vec2(.13, .19), .2 * chop + .005 * ripple);
  waveField(p, .37, vec2(.5, -.866), vec2(.53, -.31), .15 * chop * chop + .013 * ripple);
  waveField(p, .33, vec2(-.985, -.174), vec2(.37, .61), .15 * chop * chop + .013 * ripple);
  float run = 1. - .75 * deep;
  poolLean += run * fronts(p, vec2(.6, -.4), 52, 1., long_);
  poolLean += run * fronts(p, vec2(-1.9, 1.5), 55, .8, long_);
  poolLean += run * fronts(p, vec2(2.2, 1.1), 58, .8, long_);
  float dense = min(1., 1.6 * rain * deep);
  float pocks = flecks(p, dense, long_);
  if (long_ < .03) {
    pocks = max(pocks, max(drops(p, .15, 1, dense, long_), max(drops(p, .11, 2, dense, long_), drops(p, .17, 3, dense, long_))));
  }
  // It climbs a little up whatever stands in it, and stands with a round edge where it ends.
  float angle = (floor(home) + .5) * JET_STEP;
  vec2 toward = vec2(cos(angle), -sin(angle));
  vec2 nozzle = vec2(dot(p, vec2(-toward.y, toward.x)), dot(p, toward) - ${f(NOZZLE_RADIUS - 0.075)});
  vec2 past = max(abs(nozzle) - vec2(.036, .165), 0.);
  float foot = length(past);
  vec2 off = foot > 1e-4 ? (vec2(-toward.y, toward.x) * past.x * sign(nozzle.x) + toward * past.y * sign(nozzle.y)) / foot : vec2(0.);
  float stands = texture2D(waves, p * 2.9 + vec2(.05, .03) * fountainTime).a;
  poolLean -= off * (.7 * exp(-foot / .006) - .09 * smoothstep(.35, .75, stands) * cos(260. * foot + 9. * stands) * exp(-foot / .04)) * (1. - smoothstep(.004, .015, long_));
  poolLean += (abs(p.x) > abs(p.y) ? vec2(sign(p.x), 0.) : vec2(0., sign(p.y))) * .45 * smoothstep(.014, 0., edge) * (1. - deep) * (1. - smoothstep(.006, .02, long_));

  // ------------------------------------------------------------ foam
  float held = .86 * (1. - exp(-1.1 * (foam + splash)));
  if (held > .01) {
    // The waves pull it about, so that its bubbles lie in strings.
    vec2 q = p + .11 * (middle.rg - .5) + .05 * (broad.gr - .5);
    float fine = 1. - smoothstep(.012, .05, long_);
    float coarse = 1. - smoothstep(.03, .12, long_);
    vec4 speck = texture2D(poolGrain, q * 1.9);
    float web = .34 * mix(.5, lace(q, .12, 1), coarse) + .3 * mix(.5, lace(q + 3.7, .043, 2), fine) + .36 * mix(.5, speck.b, fine);
    web += .55 * (middle.r - .5) + .5 * (broad.g - .5);
    poolFoam = smoothstep(1.02 - held, 1.45 - .85 * held, web) * smoothstep(.01, .12, held);
  }
  // The film is only millimetres deep. It carries a little froth at the point of impact, with no submerged haze.
  poolFoam = clamp(max(poolFoam * max(deep, min(1., 1.6 * splash)), .85 * pocks) * film, 0., 1.);
  poolAir = deep * (1. - exp(-1.1 * (foam + splash)));
  // Fade out the low mist before skipping the ray integral. A hard boundary shows against dark reflections.
  poolHaze = stir > .02 ? landingHaze(vPool, normalize(vPoolAt - cameraPosition)) * smoothstep(.02, .06, stir) : 0.;
  poolWet = film;
  poolDeep = deep;

  // ------------------------------------------------------------ the stone, seen through the water, which bends the look down
  vec3 look = normalize(vPoolAt - cameraPosition);
  vec3 under = refract(look, normalize(vec3(-poolLean.x, 1., -poolLean.y)), .75);
  vec2 b = p + under.xz / max(.3, -under.y) * mix(.003, mix(.12, .16, smoothstep(0., ${f(BASIN_RADIUS)}, r)), deep);
  vec4 speck = texture2D(poolGrain, b * 1.31);
  vec4 cloud = texture2D(poolGrain, b * .21 + .4);
  float way = atan(-b.y, b.x) / JET_STEP;
  // Each nozzle stands in the middle of a stone of its own, cut toward the middle of the pool.
  float number = floor(way);
  float joint = abs(way - floor(way + .5)) * JET_STEP * length(b);
  float grain = 1. + .55 * (speck.b - .5) + .3 * (cloud.r - .5) + .16 * (fract(sin(number * 12.99) * 437.585) - .5);
  float cut = clamp((.0035 + .5 * pixel - joint) / pixel, 0., min(1., .007 / pixel));
  vec3 granite = vec3(.158, .15, .139) * grain;
  // Wet, it swallows light that would have come off its grains; the damp reaches a little past the film.
  float damp = smoothstep(-.1 - .1 * middle.r, .0, edge);
  granite *= mix(vec3(1.), vec3(.41, .375, .335), damp) * (1. - .6 * cut);
  // Between a nozzle's plates it runs over bronze, in streaks.
  float channel = clamp(.5 + (.0305 - abs(nozzle.x)) / pixel, 0., 1.) * step(abs(nozzle.y), .165);
  granite = mix(granite, vec3(.021, .036, .031) * (.8 + .9 * speck.b), channel);
  vec3 silt = vec3(.042, .043, .033) * (1. + .5 * (cloud.r - .5) + .35 * (speck.r - .5) + .5 * (cloud.g - .3));
  poolStone = mix(granite, silt, deep);
  // The sun draws a net of light on the floor under the waves.
  vec2 lit = b * .83;
  float cross_ = texture2D(waves, lit + vec2(.021, .013) * fountainTime).a + texture2D(waves, lit.yx * 1.17 - vec2(.017, .024) * fountainTime).a - 1.;
  // Its lines are never thinner than a pixel, but the fainter for it.
  float line = .2 + 1.5 * fwidth(cross_);
  float net = 1. - abs(cross_) / line;
  // In the film, a few millimetres deep, it is faint.
  float thin = 1. - abs(texture2D(waves, b * 1.1 + vec2(.05, -.04) * fountainTime).a + texture2D(waves, b.yx * 1.3 - vec2(.03, .06) * fountainTime).a - 1.) * 4.;
  float veins = .93 + .22 * pow(max(0., thin), 3.);
  // It comes and goes, as the waves over it draw it together.
  float drawn = (.3 + 1.2 * smoothstep(.3, .7, texture2D(waves, b * .47 + vec2(.03, -.05) * fountainTime).a)) * .2 / line;
  poolNet = mix(veins, .7 + 1.6 * drawn * pow(max(0., net), 4.) * (1. - smoothstep(.015, .08, long_)) + .3 * smoothstep(.015, .08, long_), deep);
}
`;
