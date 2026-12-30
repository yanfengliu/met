/**
 * What each finish of the Lehman Wing's fit-out looks like (lehman-codes.ts numbers them, lehman-finish.ts holds the material): the shader that draws them
 * from a point's place on its face, in metres along and up. Colours here are shares of the piece's own colour unless a finish has colours of its own.
 */
import { FINISH } from './lehman-codes.js';
import { HUNG, WALLS, WASH } from './lehman-hang.js';
import { letterFunctions } from './lehman-letters.js';
import { canvas, card, maiolica, tapestry } from './lehman-painted.js';

/** The foot of the ring's wall under each picture, in plan, and half its frame's width: the spots light the carpet there as well (#30). */
const feet = HUNG.flatMap((h) => {
  const run = WALLS.get(h.wall);
  if (!run || !/^(?:ring|link)\//.test(h.wall)) return [];
  const [x, z] = run.plan(run.length / 2 + h.at, 0);
  return [`vec3(${x.toFixed(3)}, ${z.toFixed(3)}, ${(h.w / 2).toFixed(3)})`];
});
export const CARPET_SPOTS = feet.length;
const FEET = String(CARPET_SPOTS);

/** The wash of `fitWash`: how far from its aim the spot hangs, and the cosines between which its beam fades (as the light tracer has them). */
const REACH = Math.hypot(WASH.up, WASH.out);
const RIM = Math.cos(WASH.angle);
const glsl = (v: number): string => v.toFixed(4);

/** What every finish starts from: a joint's line, a seed, the slope of a relief. */
export const helpers = /* glsl */ `
  uniform sampler2D fitGrain;
  // The share of the day's light that reaches a point under an arch or a ledge (shaded, in lehman-fit.ts).
  float fitSky = 1.;

  float fitSeed(vec2 cell) {
    vec3 q = fract(cell.xyx * vec3(.1031, .103, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // A line of half width w at distance d, kept in proportion to the part of a pixel it covers.
  float fitLine(float d, float w, float foot) {
    float aa = max(foot * .6, .0001);
    return (1. - smoothstep(max(0., w - aa), w + aa, d)) * min(1., w / aa);
  }
  // How a relief tilts a face whose normal is n, in view space: rise is its height's change to the next pixel across and up, px and py the steps there.
  vec3 fitSlope(vec2 rise, vec3 n, vec3 px, vec3 py) {
    vec3 a = cross(py, n), b = cross(n, px);
    float det = dot(px, a);
    return sign(det) * (rise.x * a + rise.y * b) / max(abs(det), 1e-9);
  }
`;

export const functions = /* glsl */ `${helpers}
  // A picture's pool on the wall: the beam falls from above and in front, so it reaches further under the picture than over it. Beams from the ring's high
  // ceiling are broad: they run together below the pictures' heads, reach the floor, and end in scallops at unlike heights over the pictures (#30).
  float fitPool(vec4 lamp, bool broad) {
    if (lamp.z <= 0. || lamp.w == 0.) return 0.;
    vec3 reach = broad ? vec3(1.2, 1.4 + .5 * fitSeed(37. * lamp.zw), 4.5) : vec3(.72, .82, 1.55);
    float side = lamp.x / (lamp.z + reach.x);
    float high = lamp.y / (abs(lamp.w) + (lamp.y > 0. ? reach.y : reach.z));
    return 1. - smoothstep(broad ? .5 : .36, broad ? 1.35 : 1.2, length(vec2(side, high)));
  }
  // The scallop a spot draws on the bare wall it aims at: brightest near its head, wider and dimmer as the beam falls. A height of 0 marks such a spot.
  float fitWash(vec4 lamp) {
    if (lamp.z <= 0. || lamp.w != 0.) return 0.;
    vec3 v = vec3(lamp.x, lamp.y - ${glsl(WASH.up)}, ${glsl(WASH.out)});
    float d = length(v);
    float c = (${glsl(WASH.out)} * v.z - ${glsl(WASH.up)} * v.y) / (d * ${glsl(REACH)});
    return smoothstep(${glsl(RIM)}, ${glsl(RIM + 0.5 * (1 - RIM))}, c) * ${glsl(REACH * REACH)} / (d * d) * smoothstep(1.76, .9, abs(lamp.x));
  }
  uniform int fitSpots;
  const vec3 FIT_FEET[${FEET}] = vec3[${FEET}](${feet.join(', ')});
  // How much of the ring's picture light falls on the carpet at a place of the plan.
  float fitFeet(vec2 at) {
    float dark = 1.;
    for (int i = 0; i < fitSpots; i++) dark *= smoothstep(.12, 1., distance(at, FIT_FEET[i].xy) / (1.45 + .7 * FIT_FEET[i].z));
    return 1. - dark;
  }
  // Carving in low relief, mirrored about a panel's middle: a rosette there, and round it scrolls that turn one way and the other.
  float fitCarving(vec2 q) {
    float r = length(q), a = atan(q.y, q.x);
    float rose = (.55 + .45 * cos(8. * a)) * smoothstep(.075, .05, r) + .6 * smoothstep(.026, .018, r);
    vec2 c = vec2(abs(q.x), q.y) / .108;
    vec2 k = floor(c + .5);
    vec2 p = c - k;
    p.x *= mod(k.x + k.y, 2.) > .5 ? -1. : 1.;
    float s = length(p), b = atan(p.y, p.x);
    float scroll = (.5 + .5 * cos(b - s * 23.)) * smoothstep(.5, .36, s) + .45 * pow(abs(sin(2.5 * b + 6. * s)), 2.) * smoothstep(.28, .5, s);
    return mix(scroll, rose, smoothstep(.09, .072, r));
  }
  // A bed of ivy: two layers of five-lobed leaves, turned all ways, over the dark between them. x is the light on the leaf at a point, y the leaf's own
  // number, z how far in from its edge that is; lean is how the leaf's face slopes there, along and up: each lies its own way and falls off from its rib.
  uniform int fitSpread;
  vec3 fitIvy(vec2 q, out vec2 lean) {
    vec3 bed = vec3(.12, .5, 0.);
    lean = vec2(0.);
    for (int ki = 0; ki < 2; ki++) {
      float k = float(ki);
      vec2 u = q + k * vec2(.43, .61);
      vec2 cell = floor(u);
      vec3 one = bed;
      vec2 slope = lean;
      float top = -1., dim = 1.;
      for (int i = -1; i < fitSpread; i++) for (int j = -1; j < fitSpread; j++) {
        vec2 c = cell + vec2(i, j);
        float h = fitSeed(c + 31. * k), o = fitSeed(c + 31. * k + 7.3), a = 6.2832 * fract(5.3 * h + 3.1 * o);
        vec2 p = u - c - .5 - .5 * (vec2(h, o) - .5);
        p = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
        float b = atan(p.x, p.y), r = length(p), reach = (.35 + .27 * abs(2. * fract(.79577 * b) - 1.)) * (1. + .22 * cos(b));
        if (r > reach) dim = min(dim, .4 + .6 * smoothstep(0., .24, r - reach));
        else if (h > top) {
          top = h;
          float rib = smoothstep(.04, .012, abs(sin(2.5 * b)) * r), out1 = r / reach;
          one = vec3((.55 + .4 * smoothstep(-.4, .5, p.y)) * (1. - .3 * smoothstep(.7, 1., out1)) + .28 * rib, h, 1. - out1 * out1);
          vec2 g = vec2(-.45 * clamp(p.x * 9., -1., 1.), .2 - .8 * p.y);
          slope = vec2(g.x * cos(a) + g.y * sin(a), g.y * cos(a) - g.x * sin(a)) + 1.3 * (vec2(h, o) - .5);
        }
      }
      bed = top < 0. ? vec3(bed.x * dim, bed.yz) : one;
      lean = slope;
    }
    return bed;
  }
  // Leaves that lap one another along a strip, each with a rib and a turned-up tip: x a point's place along in leaves, y across the strip from -.5 to .5.
  float fitLaurel(vec2 q) {
    float bend = abs(q.y);
    float f = fract(q.x - 1.3 * bend);
    return (.25 + .75 * pow(f, .6)) * (1. - smoothstep(.86, 1., f)) * (1. - 1.7 * bend * bend) * (1. - .22 * smoothstep(.07, .0, bend));
  }
  // A frame stands out of the wall under a steep light, so its shadow falls a hand's breadth below it (#30); a tapestry lies flat. A round frame's height
  // comes below zero.
  float fitShade(vec4 lamp) {
    if (lamp.z <= 0. || lamp.w == 0.) return 0.;
    float fall = lamp.w > 1.3 ? .02 : min(.09, .22 * abs(lamp.w));
    if (lamp.w < 0.) return 1. - smoothstep(.96, 1.12, length(vec2(lamp.x / lamp.z, (lamp.y + fall) / lamp.w)));
    vec2 d = vec2(abs(lamp.x) - lamp.z + .012, abs(lamp.y + fall) - lamp.w - fall);
    return 1. - smoothstep(-.012, .034, length(max(d, 0.)) + min(max(d.x, d.y), 0.));
  }
${letterFunctions}`;

/** How every finish's code begins, and how it ends: a finish sets `tone` and what it needs of the rest. */
export const opening = /* glsl */ `
  int code = int(vFinish.x + .5);
  float seed = vFinish.y;
  vec2 w = vPlace;
  vec2 wdx = dFdx(w), wdy = dFdy(w);
  vec2 foot = abs(wdx) + abs(wdy);
  float pitch = max(foot.x, foot.y);
  float facing = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  float fitRough = .9;
  float fitMetal = 0.;
  float fitGlow = 0.;
  // Its share of the plain gloss every surface has here: cloth, leaves and rough stone scatter light and have little, or they whiten seen aslant.
  float fitShine = 1.;
  // Height of the relief a finish is cut in, in metres, and the slope of a face that lies askew, along and up.
  float relief = 0.;
  vec2 lean = vec2(0.);
  vec3 tone = vec3(1.);
  vec3 own = max(diffuseColor.rgb, vec3(.001));
  if (vLampA.z < -.5) fitSky = 1. - vLampA.x;
  #define fitGrainAt(k, o) textureGrad(fitGrain, w * (k) + (o), wdx * (k), wdy * (k))
`;
export const closing = /* glsl */ `
  diffuseColor.rgb *= tone;
  fitShine *= fitSky;
  // No steeper than a pixel can show: at the edge of a leaf or a cut the height jumps.
  vec2 fitRise = clamp(vec2(dFdx(relief), dFdy(relief)), -pitch, pitch) + vec2(dot(wdx, lean), dot(wdy, lean));
  vec3 fitTilt = fitSlope(fitRise, normalize(vNormal), -dFdx(vViewPosition), -dFdy(vViewPosition));
`;
/** Coursed stone and paving in squares, and the plain coat of paint. */
export const coursed = /* glsl */ `
    // Blocks in half bond, their joints 4 mm wide (#30: fine joints, courses about 0.6 m high). Paving in squares.
    bool floored = code == ${String(FINISH.paving)};
    vec2 size = floored ? vec2(.84) : vec2(1.24, .62);
    vec2 q = w / size;
    if (!floored) q.x += .5 * mod(floor(q.y), 2.);
    vec2 id = floor(q);
    vec2 e = abs(fract(q - .5) - .5) * size;
    float line = max(fitLine(e.x, .0024, foot.x), fitLine(e.y, .0024, foot.y));
    float near = 1. - smoothstep(.12, .6, pitch / size.y);
    vec4 g = fitGrainAt(.54, vec2(0.));
    vec4 broad = fitGrainAt(.093, vec2(.31));
    // Each block has its own tone, some warmer and some greyer (exterior-images.md #60 and #62); the squares of a floor differ less.
    float block = (fitSeed(id + seed) - .5) * (floored ? .55 : 1.), warm = (fitSeed(id + seed + 7.3) - .5) * (floored ? .4 : 1.);
    tone = vec3(1.) + (.17 * (g.r - .5) + .15 * (g.b - .5) + .2 * (broad.r - .5)) * vec3(1., 1.04, 1.1)
      + near * (block * vec3(.16, .18, .22) + warm * vec3(.03, 0., -.08) - line * .42);
    fitRough = .84 + .1 * line;
    fitShine = .5;
`;
export const paint = /* glsl */ `
    vec4 g = fitGrainAt(.54, vec2(0.));
    tone = vec3(1. + .05 * (g.r - .5) + .06 * (g.b - .5));
`;

/** Cloth. */
export const cloth = /* glsl */ `
    // Stretched cloth: threads both ways and the faint cloud of a dyed piece.
    vec4 warp = fitGrainAt(vec2(9.7, .8), vec2(0.));
    vec4 weft = fitGrainAt(vec2(.8, 9.7), vec2(.4, .1));
    vec4 g = fitGrainAt(.21, vec2(0.));
    tone = vec3(1. + .11 * (warp.r - .5) + .11 * (weft.r - .5) + .07 * (g.r - .5));
    fitRough = .95;
    fitShine = .3;
    if (seed > 2.5) {
      // It hangs loose: folds of two widths run down it and drift a little as they fall.
      float a = 10.5 * w.x + 2.1 * sin(w.x * 3.1 + .3 * w.y), b = 31. * w.x + 2.6 * sin(w.x * 2.3 - .5 * w.y);
      float soft = .45 + .55 * sin(w.x * 1.9 + 1.);
      tone *= .94 + .1 * cos(a) + .035 * soft * cos(b);
      lean.x = .3 * sin(a) + .13 * soft * sin(b);
    }
`;

export const surface = /* glsl */ `${opening}
  const vec3 leaf = vec3(.66, .4, .13);
  if (code == ${String(FINISH.ashlar)} || code == ${String(FINISH.paving)}) {${coursed}  } else if (code == ${String(FINISH.band)}) {
    // The band of pale stone at the wall's head and foot: upright joints only, and the brown bloom of the stone run downward (#30).
    vec2 e = abs(fract(vec2(w.x / 1.24, .5) - .5) - .5) * vec2(1.24, 1.);
    float line = fitLine(e.x, .0024, foot.x);
    vec4 g = fitGrainAt(vec2(.54), vec2(0.));
    vec4 run = fitGrainAt(vec2(.72, .14), vec2(.17, .4));
    float bloom = smoothstep(.42, .78, run.r);
    float block = fitSeed(vec2(floor(w.x / 1.24), seed)) - .5;
    tone = (1. + .2 * (g.r - .5) + .14 * (g.b - .5) + .12 * block - .4 * line) * mix(vec3(1.04), vec3(.8, .73, .63), bloom);
    fitRough = .86;
    fitShine = .5;
  } else if (code == ${String(FINISH.cloth)}) {${cloth}  } else if (code == ${String(FINISH.velvet)} || code == ${String(FINISH.curtain)}) {
    // Velvet turns dark face on and lights up along its edges. Each width hangs a little differently, and a seam runs between two widths; a cushion's
    // (seed 9) is one piece.
    float width = 1.24;
    float piece = floor(w.x / width);
    float e = abs(fract(w.x / width - .5) - .5) * width;
    bool hung = code == ${String(FINISH.velvet)} && seed < 8.5;
    vec4 nap = fitGrainAt(vec2(2.9, .33), vec2(seed * .37));
    vec4 g = fitGrainAt(vec2(.37, .19), vec2(.2, seed * .23));
    float sheen = pow(1. - facing, 2.2);
    float lie = .3 * (nap.r - .5) + .34 * (g.r - .5);
    tone = vec3(.82 + lie + (hung ? .13 * (fitSeed(vec2(piece, seed)) - .5) : 0.)) + sheen * vec3(.8, 1.05, 1.);
    if (hung) tone *= 1. - .5 * fitLine(e, .0035, foot.x) + .12 * fitLine(abs(e - .011), .006, foot.x);
    fitRough = .92;
    fitShine = .2;
    if (code == ${String(FINISH.curtain)} && (w.x < .05 || w.y < .085)) {
      // A green-gold braid down the inner edge and a fringe along the foot (#170).
      float strand = w.x < .05 ? abs(sin(w.y * 290.)) : abs(sin(w.x * 520.));
      tone = vec3(.17, .145, .055) / own * mix(.7, .45 + .75 * strand, 1. - smoothstep(.002, .01, pitch));
    }
  } else if (code == ${String(FINISH.carpet)}) {
    // Two samples of the pile, one turned aside, so that the tile's repeat does not show.
    const mat2 aside = mat2(1.79, -1.34, 1.34, 1.79);
    vec4 pile = .5 * (fitGrainAt(3.7, vec2(0.)) + textureGrad(fitGrain, aside * w, aside * wdx, aside * wdy));
    vec4 g = fitGrainAt(.17, vec2(.13));
    tone = vec3(1. + mix(.62, .2, smoothstep(.004, .02, pitch)) * (pile.b - .5) + .26 * (pile.r - .5) + .13 * (g.r - .5));
    // Round the ring the pictures' spots light it along the wall's foot (#30).
    if (seed > .5) tone *= 1. + fitFeet(w) * vec3(3.1, 2.75, 2.05);
    fitRough = 1.;
    fitShine = .15;
  } else if (code == ${String(FINISH.wood)}) {
    // Seeds from 20 on stand upright: their grain runs up.
    bool stands = seed > 19.5;
    vec2 u = stands ? w.yx : w, udx = stands ? wdx.yx : wdx, udy = stands ? wdy.yx : wdy;
    vec4 g = textureGrad(fitGrain, u * vec2(.43, 3.1) + vec2(seed * .61, seed * .37), udx * vec2(.43, 3.1), udy * vec2(.43, 3.1));
    vec4 fine = textureGrad(fitGrain, u * vec2(1.7, 13.) + vec2(seed * .29, .2), udx * vec2(1.7, 13.), udy * vec2(1.7, 13.));
    tone = (1. + .62 * (g.a - .5) + .3 * (fine.a - .5) + .3 * (g.r - .5)) * vec3(1., .98, .95);
    fitRough = .46 + .16 * (g.a - .5);
    fitShine = .5;
  } else if (code == ${String(FINISH.planks)}) {
    // Oak boards 0.12 m wide, each its own length and tone, laid along the finish's length.
    float row = floor(w.y / .12);
    float own = fitSeed(vec2(row, 3. + seed));
    float len = 1.5 + 1.1 * own;
    float at = w.x / len + 7.3 * own;
    float board = fitSeed(vec2(row, floor(at)) + 11.);
    vec2 e = abs(fract(vec2(at, w.y / .12) - .5) - .5) * vec2(len, .12);
    float line = max(fitLine(e.x, .0008, foot.x), fitLine(e.y, .0009, foot.y));
    vec2 shift = vec2(board * 5.1, board * 3.3);
    vec4 g = fitGrainAt(vec2(.51, 3.4), shift);
    vec4 fine = fitGrainAt(vec2(2.3, 15.), shift);
    tone = (1. + .36 * (board - .5) + .44 * (g.a - .5) + .13 * (fine.a - .5) - .62 * line) * mix(vec3(1.03, 1., .95), vec3(.97, .93, .86), board);
    fitRough = .4 + .2 * (g.a - .5) + .3 * line;
  } else if (code == ${String(FINISH.gilt)}) {
    vec4 g = fitGrainAt(3.1, vec2(seed));
    vec4 worn = fitGrainAt(.83, vec2(.1, seed));
    float rub = smoothstep(.56, .8, worn.r);
    tone = (1. + .5 * (g.r - .5) + .4 * (g.b - .5)) * mix(vec3(1.), vec3(.62, .42, .36), rub);
    fitRough = .36 + .2 * (g.r - .5) + .2 * rub;
    fitMetal = .55 * (1. - .6 * rub);
  } else if (code == ${String(FINISH.bronze)}) {
    vec4 g = fitGrainAt(1.7, vec2(seed));
    tone = vec3(1. + .4 * (g.r - .5));
    // Seed 2: a convex mirror, which holds the whole room, small and bent: its ceiling, its walls with a door, its floor.
    if (seed > 1.5 && seed < 2.5) {
      float r = length(w) / .35;
      vec2 q = w / .35 * (1. + .5 * r * r);
      float soft = .03 + 4. * pitch;
      float door = smoothstep(-soft, soft, .17 - abs(q.x - .16)) * smoothstep(-soft, soft, .2 - q.y);
      tone = mix(vec3(.74, .7, .62), vec3(.13, .1, .08), door);
      tone = mix(tone, vec3(1.25, 1.2, 1.08), smoothstep(-soft, soft, q.y - .5 - .12 * q.x * q.x));
      tone = mix(vec3(.5, .33, .19) * (1. + .3 * q.y), tone, smoothstep(-soft, soft, q.y + .5 - .16 * q.x * q.x));
      tone *= (1. - .4 * r * r * r * r) * (1. + .3 * (g.r - .5));
    }
    // Seed 5: cast in level coils.
    if (seed > 4.5 && w.y < 1.33) tone *= 1. + (1. - smoothstep(.006, .03, pitch)) * .55 * (sin(w.y * 175. + .8 * sin(w.x * 9.)) - .25);
    fitRough = .34 + .22 * (g.r - .5);
    fitMetal = .82;
  } else if (code == ${String(FINISH.marble)}) {
    vec4 g = fitGrainAt(.61, vec2(seed));
    vec4 fine = fitGrainAt(2.7, vec2(.3));
    tone = 1. + .1 * (g.r - .5) + .08 * (fine.b - .5) - vec3(.2, .19, .17) * g.g * g.g;
    fitRough = .5;
  } else if (code == ${String(FINISH.panel)}) {
    vec2 q = vLampA.xy;
    vec2 in2 = vLampA.zw - abs(q);
    float e = min(in2.x, in2.y);
    vec4 g = textureGrad(fitGrain, w.yx * vec2(.43, 3.1) + floor(w.x / .9) * .37, wdx.yx * vec2(.43, 3.1), wdy.yx * vec2(.43, 3.1));
    tone = vec3(1. + .62 * (g.a - .5) + .25 * (g.r - .5));
    fitRough = .46 + .16 * (g.a - .5);
    // The moulding round the panel rises and falls again; what faces up is lit, what faces down is not.
    const float broad = .042;
    float near = 1. - smoothstep(.006, .03, pitch);
    float t = clamp(e / broad, 0., 1.);
    float rise = in2.y < in2.x ? sign(q.y) : .35 * sign(q.x);
    float swell = sin(6.2832 * t) * rise * near;
    bool gilded = seed > .5 && seed < 2.5;
    if (e > 0. && e < broad) {
      if (gilded) {
        tone = leaf / own * (1. + .5 * (g.r - .5));
        fitMetal = .5;
        fitRough = .4;
      }
      tone *= 1. + .62 * swell - .4 * (1. - smoothstep(0., .006 + pitch, e)) * near;
    } else if (e >= broad) {
      tone *= 1. - .42 * exp(-(e - broad) / .016) * near;
      if (seed > 1.5) {
        float h = fitCarving(q);
        float close = 1. - smoothstep(.003, .014, pitch);
        // Lit from above: what faces up is light, what faces down and the ground between are dark.
        tone *= mix(.92, .62 + .5 * h + 1.5 * clamp(h - fitCarving(q + vec2(.0015, .0042)), -.4, .55), close);
      }
    }
  } else if (code == ${String(FINISH.fluted)}) {
    float f = fract(w.x / .0317);
    float near = 1. - smoothstep(.22, .8, pitch / .0317);
    vec4 g = fitGrainAt(vec2(5.3, .7), vec2(0.));
    float arris = smoothstep(.36, .43, abs(f - .5));
    float hollow = seed > .5 ? .62 + .62 * sin(3.1416 * f) : mix(.42, 1.35, f);
    vec3 fillet = seed > 1.5 ? vec3(.35) : leaf / own * .8;
    tone = (1. + .5 * (g.r - .5)) * mix(vec3(1.), mix(vec3(hollow), fillet, arris * .85), near);
    fitRough = .5;
    fitMetal = seed > 1.5 ? 0. : .3 * arris * near;
  } else if (code == ${String(FINISH.ornament)}) {
    // Cut in relief: h is its height as a share of the cut's depth, close how much of it a pixel can still show.
    vec4 g = fitGrainAt(4.3, vec2(seed * .3));
    float h, depth, close, far = 1.;
    if (seed > 2.5) {
      bool swept = seed > 3.5;
      h = min(1.1, fitCarving(swept ? w * 1.7 : w + 54.));
      depth = swept ? .009 : .006;
      close = 1. - (swept ? smoothstep(.0025, .012, pitch) : smoothstep(.004, .02, pitch));
      // Further off one still sees that a swept frame is cut in lumps, light and dark.
      if (swept) far += .5 * (1. - smoothstep(.012, .03, pitch)) * cos(w.x * 98.9) * cos(w.y * 71. + 1.6 * sin(w.x * 23.));
    } else {
      float size = seed > 1.5 ? .023 : .038;
      h = fitLaurel(vec2(abs(w.x) / size, fract(w.y / (1.6 * size)) - .5));
      depth = .16 * size;
      close = 1. - smoothstep(.2, .7, pitch / size);
    }
    // The hollows are dark, and brown where gilding has gone from them.
    vec3 low = seed > .5 ? vec3(.24, .14, .08) : vec3(.42);
    tone = (1. + .4 * (g.r - .5) + .25 * (g.b - .5)) * mix(vec3(.84, .79, .72) * far, mix(low, vec3(1.36, 1.32, 1.2), smoothstep(.04, .66, h)), close);
    relief = h * depth * close;
    fitRough = .4;
    fitMetal = seed > .5 ? .45 : 0.;
  } else if (code == ${String(FINISH.lining)}) {
    vec4 warp = fitGrainAt(vec2(9.7, 9.1), vec2(0.));
    tone = vec3(1. + .12 * (warp.r - .5)) * mix(vec3(1.35), vec3(2.55, 2.45, 2.25), smoothstep(.95, 2.3, w.y));
    fitRough = .95;
  } else if (code == ${String(FINISH.glass)}) {
    // A wall of glass seen edge on is dark, and a lamp runs down it in a line.
    float edge = pow(1. - facing, 2.2);
    vec3 n = normalize(vNormal);
    tone = vec3(1.) * mix(1.62, .3, edge) + 1.1 * smoothstep(.1, .02, abs(n.x + .52)) + .5 * smoothstep(.07, .01, abs(n.x - .68));
    if (seed > .5 && w.y > .86) {
      tone = mix(tone, leaf * 1.25 / own, .85);
      fitMetal = .5;
    }
    fitRough = .12;
    if (own.b < own.r * .5) {
      // A vessel of gilt silver.
      tone = vec3(1.) * (1. - .4 * edge) * (.8 + .3 * sin(w.x * 8.) * smoothstep(.3, .5, w.y));
      fitMetal = .6;
      fitRough = .32;
    }
  } else if (code == ${String(FINISH.leaf)}) {
    if (seed > 1.5) {
      vec3 leaves = fitIvy(w / .088, lean);
      float near = 1. - smoothstep(.12, .6, sqrt(foot.x * foot.y) / .088);
      vec4 g = fitGrainAt(vec2(.83, 1.3), vec2(.2));
      tone = mix(vec3(.5, .54, .4), mix(vec3(.62, .72, .55), vec3(1.5, 1.4, .9), leaves.y) * leaves.x * (.8 + .35 * leaves.z), near) * (.62 + .76 * g.r);
      lean *= near * .8;
      fitShine = .2;
    } else if (seed > .99) {
      // One ivy leaf: dark in the notches between its lobes, pale along the ribs that run to them.
      vec2 p = vec2(abs(w.x), w.y);
      float t = (p.y - .34) / .66, limb = p.y > .34 ? .5 * (1. - p.y) / .66 : .5 * p.y / .34;
      float notch = 1. - .42 * sin(3.1416 * clamp(t, 0., 1.)), soft = .04 + 2. * foot.x;
      float rib = min(p.x, min(abs(p.x * .29 - (p.y - .05) * .5) / .578, abs(p.x * .62 - (p.y - .05) * .2) / .65));
      tone = vec3(.55 + 1.5 * (seed - 1.)) * mix(vec3(1.), vec3(1.6, 1.55, 1.2), .7 * smoothstep(.035, .01, rib));
      tone *= mix(1., .2, smoothstep(notch - soft, notch + soft, p.x / max(limb, .001)));
    } else {
      float rib = smoothstep(.09, .02, abs(w.x));
      float vein = smoothstep(.35, .0, abs(fract(w.y * 7. - 1.8 * abs(w.x)) - .5));
      tone = vec3(.62 + .7 * seed) * (1. - .16 * vein) * mix(vec3(1.), vec3(1.5, 1.45, 1.1), rib);
    }
    fitRough = seed > .99 ? .7 : .55;
    if (seed <= 1.5) fitShine = .6;
  } else if (code == ${String(FINISH.card)}) {${card}  } else if (code == ${String(FINISH.glow)}) {
    fitGlow = seed;
  } else {${paint}  }
  if (code != ${String(FINISH.panel)} && (vLampA.z > 0. || vLampB.z > 0.)) {
    // Broad: the ring's stretched cloth (seed 1), the band over it and the base under it. A room hung with light cloth throws the light about; velvet keeps it.
    bool broad = code == ${String(FINISH.band)} || (code == ${String(FINISH.cloth)} && seed > .5);
    vec3 off = broad ? vec3(.7, .69, .68) : code == ${String(FINISH.cloth)} ? vec3(.93, .93, .94) : vec3(.45, .45, .46);
    vec3 lit = broad ? vec3(2.35, 2.13, 1.68) : code == ${String(FINISH.cloth)} ? vec3(1.52, 1.48, 1.38) : vec3(1.72, 1.68, 1.58);
    float pa = fitPool(vLampA, broad), pb = fitPool(vLampB, broad);
    float pool = 1. - (1. - pa) * (1. - pb);
    float shade = max(fitShade(vLampA), fitShade(vLampB));
    // The field's probes stand too far apart to show a spot's own light on a bare wall; the scallop adds it. What falls there, and on a wall without
    // pictures, is no picture's to share out.
    float wash = fitWash(vLampA) + fitWash(vLampB);
    bool bare = max(vLampA.z, vLampB.z) < .75 && vLampA.w == 0. && vLampB.w == 0.;
    off = mix(off, vec3(1.), bare ? 1. : .6 * min(wash, 1.));
    tone *= mix(off, lit, pool) * (1. - .52 * shade) * (1. + .6 * wash);
  }
${closing}`;

/** The tapestries on their cloth backs, and the painted ware, which share their robed figures. */
export const wovenSurface = /* glsl */ `${opening}
  if (code == ${String(FINISH.tapestry)}) {${tapestry}  } else if (code == ${String(FINISH.maiolica)}) {${maiolica}  } else {${cloth}  }
${closing}`;
/** The canvases without an image, in painted frames. */
export const pictureSurface = /* glsl */ `${opening}
  if (code == ${String(FINISH.canvas)}) {${canvas}  } else {${paint}  }
${closing}`;
