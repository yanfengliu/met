/**
 * What skin, hair and cloth show and how they take the light, for the fragment shaders of ./material.ts. three's standard material does the rest.
 * Skin lets light through its upper layer: red comes back out of the shade beside a lit place. Hair is a sheaf of glossy threads and shines along rings round the head. Cloth is made of yarns that differ, with loose fibres on it.
 */
import { EYE_HALF } from '../body/features.js';
import { STUFF } from '../cast/guise.js';
import { DOME, IRIS, LASHES } from './cornea.js';
import { glsl } from './glsl.js';
import { COMPLEXION } from './complexion.js';
import { CLEAR, LENS, WIRE } from './lenses.js';
import { LIPS, MOUTH } from './lips.js';
import { PHONE } from './phone.js';
import { PROFILE } from './profile.js';
import { SHADE, shadeShader } from './shade.js';
import { SLOT, SLOTS } from './slots.js';
import { WINDOW_LIGHT } from './window-light.js';

/** What is left of the light among people, for what faces down and for what faces level, at the knee and at the eye. See `IN_THE_AIR`. */
const HALL = { down: 0.22, knee: 0.22, eye: 0.28 } as const, OPEN = { down: 0.35, knee: 0.42, eye: 0.63 } as const, OUTSIDE = { down: 0.4, knee: 0.5, eye: 0.72 } as const;

/**
 * Someone who is only coming into being, or into whom the eye has walked, is there in part of the pixels: in others with each picture, so that the eye sees a dissolve and no pattern.
 * Their shadow comes with them, in part of its map's texels. The noise is Jimenez's, with his step from one picture to the next.
 */
export const PARTLY = glsl`
uniform float uTick;
bool away(float there) {
  return there < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uTick, vec2(.06711056, .00583715)))) >= there;
}
`;

/** `rods`: the texel in a person's row where what throws shade begins. */
export const FRAGMENT = (rods: number): string => glsl`
${LIPS}
uniform highp sampler2D uLooks;
const int EXPRESSION = ${rods - 3};
const int NEIGHBOURS = ${rods - 2};
const int PHONE_POWER = ${rods + SHADE - 1};
uniform mediump sampler2DArray uFacing;
uniform mediump sampler2DArray uTint;
varying vec4 vAcross, vUpright, vForward;
mat3 vTurn;
varying vec2 vChart;
varying vec3 vRest;
vec3 vFace;
flat varying ivec4 vKind;
flat varying vec4 vLive;
varying float vShade;
vec4 gOrigin;
vec4 gLens;
float gLensBand;
float gFootprint;
float gOpen;
float gRough;
vec3 gFacing;
// How far a hair's own thread turns the facing; the way the hair runs, from root to end.
vec3 gComb;
vec3 gStrand;
// How far this strand leans out of the sheaf, which moves its shine toward the root or the end.
float gLean;
// How much a cloth's loose fibres send back at its edge; 1 on living skin; how much of a glint the wet of the eye has here.
float gDown;
float gFlesh;
float gGlint;
vec3 gDome;
float gWet;
float gBelowLid;
float gEyeScatter;
// Average facing beneath the surface in world space and the share of
// light that diffuses over this patch. The epidermis reflects separately.
vec3 gBeneath;
float gScatter;
const vec3 SPREAD = vec3(.48, .187, .085);
// How much of a place on the skin is hair: brows, whiskers, the roots at the hairline.
float gHairy;
// Light that comes through a cloth whose inside one sees: up a sleeve, under a hem that stands off.
float gThin;
float grainAt(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 k = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., 113.));
  vec4 a = fract(sin(k) * 43758.5453), b = fract(sin(k + 113.) * 43758.5453);
  vec4 z = mix(a, b, f.z);
  return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}
// Which way the same rises, and how high it is there.
vec4 riseAt(vec3 p, float stepZ) {
  vec3 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  vec4 k = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., stepZ));
  vec4 a = fract(sin(k) * 43758.5453), b = fract(sin(k + stepZ) * 43758.5453);
  vec4 z = mix(a, b, u.z), dz = b - a;
  vec2 y = mix(z.xz, z.yw, u.x), dx = z.yw - z.xz, dy = mix(dz.xz, dz.yw, u.x);
  return vec4(6. * f * (1. - f) * vec3(mix(dx.x, dx.y, u.y), y.y - y.x, mix(dy.x, dy.y, u.y)), mix(y.x, y.y, u.y));
}
// How steep a cloth is where it creases along d, by a pattern whose creases are one unit wide and seven long: only what rises highest shows, so they lie apart.
vec3 creaseAlong(vec3 p, vec3 d) {
  vec4 rise = riseAt(p - .86 * d * dot(p, d), 113.);
  return (rise.xyz - .86 * d * dot(rise.xyz, d)) * 3. * rise.w * rise.w;
}
${WIRE}${PROFILE}${PARTLY}${shadeShader(rods)}`;

/**
 * The page's traced light (src/viewer/light/field-shader.ts) looks for its probes on the side a surface faces, as walls and floors need it: the back of someone who sits on the steps
 * would be lit by probes inside the stone behind them. People stand in the open, so they take the light of the air round a place as it is, and only then turn it to where they face.
 * That light was traced through rooms with nobody in them. Where people stand, the floor lies in their shade and sends back less, and what comes level is stopped by the next of them, the more the nearer to the floor.
 * In P2 (docs/research/interior-images.md) a pale cardigan has 0.43 of the open floor's light on its shoulder and 0.15 on its front, a third as much, the brightest forehead is a quarter as bright as the pale wall behind it, and the floor between the feet has 0.22 of its light. Outside they stand farther apart.
 * In a closely packed hall, use P2's low transmission. In an open patch
 * the same skylight reaches more of the cheeks and coats, especially on
 * the side facing away from the nearest shoulders. The two limits are estimates.
 * Skin takes part of its red, and a little of its green, from all round instead of from where it faces.
 */
export const IN_THE_AIR = glsl`
#ifdef USE_LIGHT_PROBES_GRID
  vec4 nearby;
  float amongPeople(vec3 n) {
    float daylight = 1. / (1. + max(0., nearby.x + dot(nearby.yz, n.xz)));
    vec3 hall = mix(vec3(${HALL.down}, ${HALL.knee}, ${HALL.eye}), vec3(${OPEN.down}, ${OPEN.knee}, ${OPEN.eye}), daylight);
    vec3 through = mix(vec3(${OUTSIDE.down}, ${OUTSIDE.knee}, ${OUTSIDE.eye}), hall, nearby.w);
    float level = mix(through.y, through.z, smoothstep(.3, 1.6, vRest.y));
    return n.y < 0. ? mix(level, through.x, -n.y) : mix(level, 1., n.y);
  }
  vec3 lightInTheAir(vec3 p, vec3 n) {
    getLightProbeGridIrradiance(p, vec3(0., 1., 0.));
    nearby = texelFetch(uBones, ivec2(NEIGHBOURS, vKind.w), 0);
    vec3 e = fieldFacing(n) * amongPeople(n);
    if (gScatter > 0.) e = mix(e, fieldFacing(gBeneath) * amongPeople(gBeneath), SPREAD * gScatter);
    // Red reaching through skin comes from all sides. The crowd's transmission
    // varies linearly in the vertical component on each half of the sphere.
    float around = .5 * (amongPeople(vec3(0., .5, 0.)) + amongPeople(vec3(0., -.5, 0.)));
    // The rim of the iris and the white take part of their light from the whole room.
    return PI * mix(e, fieldMean * around, gFlesh * vec3(.3, .1, .04) + gEyeScatter);
  }
  #define getLightProbeGridIrradiance(p, n) lightInTheAir(p, n)
  // Cloth is too rough to mirror a picture: it shows how bright each side is and no more. The sky map's picture, brought to a place channel by channel, is red toward the ground.
  vec3 mirroredByPeople(vec3 picture, float intensity, vec3 d, float metal) {
    // Loose fibres scatter a broad patch of sky. At the roughest end use the
    // mean radiance under the cosine lobe already integrated for matt surfaces.
    vec3 here = fieldToward(d);
    if (gDown > 0.) here = mix(here, fieldFacing(d), smoothstep(.55, 1., gRough));
    return mix(fieldMirrored(picture, intensity, d, metal), here * intensity, smoothstep(.4, .7, gRough));
  }
  #define fieldMirrored(picture, intensity, d, metal) mirroredByPeople(picture, intensity, d, metal)
#endif
`;

export const SURFACE = glsl`
{
  vTurn = mat3(vAcross.xyz, vUpright.xyz, vForward.xyz);
  vFace = vec3(vAcross.w, vUpright.w, vForward.w);
  int slot = vKind.x, person = vKind.w;
  vec4 colourA = texelFetch(uLooks, ivec2(slot * 2, person), 0), colourB = texelFetch(uLooks, ivec2(slot * 2 + 1, person), 0);
  vec4 facing = texture(uFacing, vec3(vChart, float(vKind.y))), tint = texture(uTint, vec3(vChart, float(vKind.y)));
  bool drawn = vKind.z == 1 || vKind.z == 2;
  gFacing = drawn ? facing.xyz * 2. - 1. : vec3(0.);
  gComb = gStrand = vec3(0.);
  gLean = 0.;
  gDome = gBeneath = vec3(0.);
  gScatter = 0.;
  gDown = gFlesh = gGlint = gWet = gBelowLid = gEyeScatter = gHairy = gThin = 0.;
  if (vKind.z == 2) gFacing.x = -gFacing.x;
  if (!drawn) tint = vec4(vKind.z == 3 ? 1. : vKind.z == 4 ? tint.r : 0., 0., 0., 0.);
  gOpen = vShade * (drawn ? facing.w : 1.) * (gl_FrontFacing ? 1. : .6);
  gRough = colourA.w;
  int stuff = int(colourB.w + 0.5);
  vec3 c = colourA.rgb, dx = dFdx(vRest), dy = dFdy(vRest);
  vec2 upPage = vec2(dFdx(vChart.y), dFdy(vChart.y));
  // Read the derivatives while all four fragments are still present.
  float lidFilter = clamp(fwidth(tint.b), .05, .5);
  // Metres a pixel covers here. What is finer than a pixel is left out, whatever the distance.
  float pixel = length(vec2(length(dx), length(dy)));
  gOrigin = vec4(0.);
  gLens = gWire = vec4(0.);
  gLensBand = min(.14, pixel * 7.);
  gFootprint = pixel;
  #define GRAIN(at, wide) ((grainAt(at) - .5) * (1. - smoothstep(.35, .9, pixel / (wide))))
#ifdef HAIR
  // On the surface, straight across the sheet's height: across the strands; and along its height: from root to end.
  vec2 du = vec2(dFdx(vChart.x), dFdy(vChart.x)), dv = vec2(dFdx(vChart.y), dFdy(vChart.y));
  float strandFilter = max(fwidth(tint.a), .02);
  if (away(vLive.w)) discard;
  vec3 across = dx * dv.y - dy * dv.x, along = dx * du.y - dy * du.x;
  float long_ = length(along);
  gStrand = long_ > 1e-12 ? along * (dv.x * du.y - dv.y * du.x < 0. ? -1. : 1.) / long_ : vec3(0., -1., 0.);
  float wide = length(du);
  #define THREAD(n, long, salt) ((grainAt(vec3(vChart.x * n, vChart.y * long, salt)) - .5) * (1. - smoothstep(.3, .9, wide * n)))
  if (vKind.z == 5) {
    // Loose hairs over the rest: each runs its own part of the way, a little aslant, and is mostly thinner than a pixel.
    float lane = vChart.x * 150. + 1.6 * (grainAt(vec3(vChart.x * 24., vChart.y * 3., 1.)) - .5) * 4., one = floor(lane);
    vec3 luck = fract(sin(vec3(one) * vec3(12.9898, 78.233, 37.719)) * 43758.5453);
    float off = abs(fract(lane) - .5 - .3 * (luck.x - .5)) / max(wide * 150., 1e-5), here = smoothstep(luck.y - .1, luck.y + .05, vChart.y) * (1. - smoothstep(luck.y + .25, luck.y + .3 + .5 * luck.z, vChart.y));
    diffuseColor.a = step(.35, luck.z) * here * clamp(1. - off, 0., 1.) * clamp(.0045 / max(wide, 1e-5) * .3, .12, .8);
    if (diffuseColor.a < .06) discard;
    c = mix(c, colourB.rgb, .3 + .5 * luck.x);
    // One hair alone has no sheaf behind it that shines with it, and none that shades it.
    gOpen = .8;
  } else {
    c = mix(c, colourB.rgb, .55 * tint.r);
    // Strands thin out to nothing at the ends; the edge is as wide as a pixel, whatever the distance.
    float fine = strandFilter;
    // Noise spans half a unit either side of zero. A fixed change in coverage
    // cut deep teeth into sparse roots. Limit the shift to about two pixels.
    float fray = min(.5, 3. * fine);
    diffuseColor.a = smoothstep(0.5 - fine, 0.5 + fine, tint.a + fray * THREAD(420., 5., 9.) * step(tint.a, .98));
    if (diffuseColor.a < 0.05) discard;
    // Single hairs run along the sheet's height, some paler and some darker, and each turns the light by itself.
    float thread = THREAD(1300., 11., 3.) + THREAD(520., 7., 7.) + .6 * THREAD(260., 4., 5.);
    c *= max(.25, 1. + .95 * thread);
    c = mix(c, colourB.rgb, clamp(.5 * thread, 0., .35));
    gComb = across / (length(across) + 1e-12) * thread * .8 * (1. - tint.b);
    gLean = .5 * thread + .22 * THREAD(90., 3., 11.);
    // Between two locks one looks into the sheaf, where little light is left.
    c *= mix(.45, 1.05, smoothstep(.6, .97, facing.w));
    // In a parting the scalp shows, paler than a face and in the shade of what stands on either side.
    c = mix(c, vec3(.42, .5, .54) * texelFetch(uLooks, ivec2(${SLOT.skin * 2}, person), 0).rgb, tint.g);
  }
  gRough = clamp(gRough + .35 * tint.b, .08, 1.);
#else
  if (away(vLive.w)) discard;
  if (stuff == ${STUFF.skin}) {
    gFlesh = 1.;
    // Arms and hands have no sheet: their points say where blood shows and where nails are. They see more sun than a face.
    float nail = 0.;
    if (vKind.z == 0) {
      tint = vec4(0., vChart.x, 0., .3);
      nail = smoothstep(.45, .55, vChart.y);
      c *= vec3(.95, .9, .87);
    }
    // A face's lids, by the curves of their edges (../body/features.ts), in its millimetres from the pupil, outward and up. The upper one follows a look down, and comes all the way in a blink.
    vec4 eyes = vec4(1.), gaze = vec4(0.), mood = vec4(0.);
    vec2 place = vec2(99.);
    float lid = 99., rim = -99., shut = 0.;
    // The back of the head shares the face’s x and y. Only its front blinks.
    if (drawn && vRest.z > .04) {
      eyes = texelFetch(uLooks, ivec2(${SLOTS * 2}, person), 0);
      gaze = texelFetch(uLooks, ivec2(${SLOTS * 2 + 1}, person), 0);
      gOrigin = texelFetch(uLooks, ivec2(${SLOTS * 2 + 3}, person), 0);
      place = (vec2(abs(vRest.x), vRest.y) - vec2(eyes.w, gOrigin.x)) * gOrigin.z;
      mood = texelFetch(uBones, ivec2(EXPRESSION, person), 0);
      // Upper lid travel includes the final gaze at the other person's eyes.
      float u = place.x / ${EYE_HALF.toFixed(1)}, k = max(0., 1. - u * u), down = vLive.z;
      vec4 shape = texelFetch(uLooks, ivec2(${SLOTS * 2 + 5}, person), 0);
      float bias = shape.y * vRest.x * gOrigin.z / 42.;
      float turn = (.5 * shape.x - 1.2 + .21 * bias) * u * abs(u) * (2. - abs(u));
      float axis = .3 + 1.2 * u - .63 * u * u + turn;
      float upper = axis + gaze.x * (1. - .328 * u) * pow(k, .79), lower = axis - gaze.y * (1. + .365 * u) * pow(k, .88);
      // The sheet is painted before the face shortens below the pupils
      // (body/head.ts). Bring both lids and the 2.4 mm edge into mesh space.
      float below = lower < 0. ? gaze.z : 1.;
      float gradient = (.5 / 1.2) / below;
      axis *= axis < 0. ? gaze.z : 1.;
      upper *= upper < 0. ? gaze.z : 1.;
      lower *= below;
      // The lower lid rises with the cheek. It follows a downward gaze by up to .8 mm.
      float rise = k * (1.08 * smoothstep(.14, .85, mood.z) + (.39 + .24 * u) * smileLift(mood.z) - .8 * smoothstep(.45, 5., -vLive.y));
      lower += rise;
      rim = lower;
      // Once the rim has risen a millimetre it reaches the solid white
      // of the sheet. Carry the edge with it without fading the whole iris.
      float edge = tint.b - rise * gradient * smoothstep(-.5, 1.5, axis - place.y) * smoothstep(.035, .2, tint.b);
      tint.b = mix(edge, min(tint.b, .5 + (place.y - rim) * gradient), smoothstep(.32, .94, rise));
      if (abs(u) < 1.16) {
        // Its lashes go down with it, from where the sheet has them.
        lid = mix(upper, lower, down);
        shut = smoothstep(.01, .15, down);
        float past = (place.y - lid - .064) / 1.08, there = 1. - smoothstep(.9, 1.055, abs(u));
        tint.r *= 1. - shut * smoothstep(lower + .8, lower + 2.2, place.y) * (1. - smoothstep(upper + 4., upper + 6., place.y));
        // The lashes and the crease above them follow the lid. Both thin towards the tear duct.
        float arch = 4.25 + shape.z - 3.62 * u * u - .38 * u + .37 * bias;
        float fold = (place.y - mix(arch, lid + 1.21 + shape.z + 1.12 * u, .33)) / 1.21;
        ${LASHES}
        // The upper lid rolls back under the brow. Keep its highlight narrow as it descends.
        float cover = there * min(1., 5. / mm) * smoothstep(-.7, 1.8, past) * (1. - smoothstep(4., 10., past));
        tint.a *= 1. - .38 * cover;
        gOpen *= 1. - .078 * cover;
      }
    }
    ${CLEAR}
    ${COMPLEXION}
    c = mix(c, texelFetch(uLooks, ivec2(2, person), 0).rgb, gHairy);
    // From farther off the wet rim of a lid is narrower than a pixel: spread over one, it would shine like a tear.
    gRough = mix(mix(.62, .409, smoothstep(.3, .75, tint.a)), .347, max(nail, smoothstep(.8, 1., tint.a) * (1. - smoothstep(.0012, .0035, pixel))));
    ${MOUTH}
    if (tint.b > 0.02 && vRest.z > .04) {
      ${IRIS}
    }
    // In the central face the finer texels of the normal sheet are
    // roughly .6 mm apart. Its mip chain averages a patch several mm
    // across. Use the broad facing only for the diffuse part of the
    // light. Eyelashes, iris, enamel and the glints on pores stay sharp.
    if (drawn && gFlesh > 0. && vRest.z > .041 && pixel < .0039) {
      float front = smoothstep(.041, .063, vRest.z);
      float resolved = 1. - smoothstep(.0012, .0039, pixel);
      gScatter = gFlesh * (1. - gHairy) * front * resolved;
      vec4 soft = textureLod(uFacing, vec3(vChart, float(vKind.y)), 2.38);
      vec3 n = soft.xyz * 2. - 1.;
      // Retain the roll of a moving cheek or lip in both layers.
      n += .72 * (gFacing - (facing.xyz * 2. - 1.));
      vec3 w = faceNormal(vTurn, n);
      gBeneath = w * inversesqrt(max(1e-5, dot(w, w)));
      // Borrow a little light across the narrow creases. Keep deep
      // openings, particularly the nostrils, dark.
      gOpen += .29 * gScatter * smoothstep(.14, .59, gOpen) * max(0., soft.w - facing.w);
    }
  } else {
    c = mix(c, colourB.rgb, tint.r);
    if (slot == ${SLOT.glass} && vKind.z == 3) gRough = .155;
    if (slot == ${SLOT.prop} && vKind.z == 3) {
      ${PHONE}
    }
    // Its inside is the back of the cloth, or a hem turned in, which has no sheet and says by its shade how deep it lies.
    if (stuff <= ${STUFF.knit}) gThin = .28 * (!gl_FrontFacing ? 1. : drawn ? 0. : 1. - smoothstep(.5, .85, vShade));
    // Yarns differ, take dye unevenly and wear.
    float yarn = 0.;
    if (stuff == ${STUFF.denim}) {
      // Twill: pale weft shows through dyed warp, whose yarns are thick and thin along their length, and wear lifts the dye on the thighs and seams.
      c = mix(c, colourB.rgb, .5 * tint.g);
      yarn = .42 * GRAIN(vec3(vRest.x * 900. + vRest.y * 700., vRest.y * 90., vRest.z * 900.), .0012) + .3 * GRAIN(vRest * vec3(420., 26., 420.), .0026) + .16 * GRAIN(vRest * vec3(110., 60., 110.), .009);
      c = mix(c, colourB.rgb, clamp(.35 * yarn, 0., .2));
      gDown = .03;
    } else if (stuff == ${STUFF.knit}) {
      yarn = .34 * GRAIN(vRest * vec3(420., 300., 420.), .0026) + .22 * GRAIN(vRest * vec3(230., 34., 230.), .0045) + .12 * GRAIN(vRest * 95., .0105);
      gDown = .09;
    } else if (stuff == ${STUFF.cloth}) {
      yarn = .16 * GRAIN(vRest * 700., .0015) + .12 * GRAIN(vRest * vec3(300., 120., 300.), .0035) + .09 * GRAIN(vRest * 90., .011);
      gDown = .04;
    }
    c *= 1. + yarn;
    // Worn cloth is never smooth: creases a finger wide, more in one place than in the next, too fine for the folds on the sheet.
    float limp = drawn && gl_FrontFacing ? (stuff == ${STUFF.cloth} ? .13 : stuff == ${STUFF.denim} ? .11 : stuff == ${STUFF.knit} ? .07 : stuff == ${STUFF.leather} ? .05 : 0.) * (1. - smoothstep(.35, .9, pixel / .016)) : 0.;
    if (limp > 0.) {
      float here = grainAt(vRest * 6.5 + 3.), bent = 1.6 * grainAt(vRest * 14. + 9.);
      vec3 p = vRest / .016 + bent;
      gFacing -= limp * (smoothstep(.35, .75, here) * creaseAlong(p, vec3(.46, .85, .26)) + (1. - smoothstep(.25, .65, here)) * creaseAlong(p + 40., vec3(-.52, .81, -.27)) + .8 * smoothstep(.45, .8, grainAt(vRest * 8. + 21.)) * creaseAlong(p * 1.3 + 80., vec3(.93, .21, -.3)));
    }
    c *= 1. - 0.5 * tint.b;
    gRough = clamp(gRough + (tint.a - 0.5) * step(0.01, tint.a) * 0.6, 0.08, 1.);
  }
#endif
  diffuseColor.rgb = c;
}
`;

/** Once the facing is known: loose fibres stand on every cloth, so seen along it, it is paler than its dye. */
export const EDGE = glsl`
#ifndef HAIR
  if (gDown > 0.) diffuseColor.rgb += gDown * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.) * (1. - diffuseColor.rgb);
#endif
`;

/** Hair has no skin of its own that mirrors: its threads do (below). */
export const COAT = glsl`
#ifdef HAIR
  material.specularColor = material.specularColorBlended = vec3(.006);
  material.specularF90 = .1;
#else
  // Normal-incidence reflectance of skin about .028, after d'Eon
  // and Luebke. The base dielectric in MeshStandardMaterial is .04.
  float surface = (1. - .3 * gFlesh) * (1. - .85 * gHairy);
  material.specularColor *= surface;
  material.specularColorBlended *= surface;
#endif
`;

/**
 * The sun on hair and skin. A thread mirrors light into a cone round itself (Kajiya and Kay): once from its outside, a little toward the root, white, and once from its far wall, toward the end, in the hair's own colour.
 * Under skin red light spreads some millimetres, so the edge of a shadow that curves away is red (after d'Eon and Luebke's profiles, by eye).
 */
export const LIT = glsl`
// Across a facing, whatever the two are.
vec3 across_(vec3 t, vec3 n) {
  vec3 a = t - n * dot(t, n);
  float l = length(a);
  return l > 1e-4 ? a / l : normalize(cross(n, vec3(.36, .48, .8)));
}
#ifdef HAIR
  vec3 strandShine(vec3 t, vec3 n, vec3 l, vec3 v, vec3 dye) {
    vec3 h = normalize(l + v);
    float a = dot(normalize(t + (gLean - .1) * n), h), b = dot(normalize(t + (gLean + .16) * n), h);
    // Threads cross and shade one another, so of a single thread's white line about a third is left; pale hair, whose light comes through many threads, has less of a line of its own colour.
    float pale = dot(dye, vec3(.2126, .7152, .0722));
    return vec3(.009) * pow(max(0., 1. - a * a), 30.) + dye * mix(.5, .12, min(1., pale * 2.4)) * pow(max(0., 1. - b * b), 11.);
  }
#endif
void RE_Direct_Visitor(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  float facing = dot(geometryNormal, directLight.direction);
  if (facing < -.35 && gThin == 0.) return;
  vec3 sun = directLight.color;
  // The page asks its shadow maps only for what faces the sun.
  #if NUM_DIR_LIGHTS > 0 && defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS == 6
    if (facing <= 0.) sun *= sunShare();
  #endif
  #ifdef HAIR
    reflectedLight.directSpecular += sun * smoothstep(-.15, .35, facing) * strandShine(across_((viewMatrix * vec4(vTurn * gStrand, 0.)).xyz, geometryNormal), geometryNormal, directLight.direction, geometryViewDir, material.diffuseColor);
  #else
    if (gThin > 0.) reflectedLight.directDiffuse += gThin * max(0., -facing) * sun * BRDF_Lambert(material.diffuseColor);
    if (gFlesh > 0.) {
      vec3 dusk = gFlesh * vec3(.1, .03, .012) * exp(-12. * facing * facing);
      if (gScatter > 0.) {
        vec3 broad = (viewMatrix * vec4(gBeneath, 0.)).xyz;
        float mean = max(0., dot(broad, directLight.direction));
        // Keep the same Fresnel split between reflection and diffuse light
        // as RE_Direct_Physical. Only the apparent slope is different.
        vec3 halfDir = normalize(directLight.direction + geometryViewDir);
        vec3 transmit = 1. - F_Schlick(material.specularColor, material.specularF90, saturate(dot(geometryViewDir, halfDir)));
        dusk += transmit * SPREAD * gScatter * (mean - max(0., facing));
      }
      reflectedLight.directDiffuse += dusk * sun * BRDF_Lambert(material.diffuseContribution);
    }
  #endif
}
#undef RE_Direct
#define RE_Direct RE_Direct_Visitor
`;

/** What folds, limbs, the head and a hat leave of the light, and the shine that needs all of it. */
export const KEPT = glsl`
vec3 place = ((vec4(-vViewPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz, out_ = (vec4(normal, 0.) * viewMatrix).xyz;
float air = airLeft(place, out_, vKind.w);
#if defined(USE_LIGHT_PROBES_GRID)
  #ifdef HAIR
  {
    // The room's light on threads: what comes in along the cone that they mirror toward the eye.
    vec3 t = across_(vTurn * gStrand, out_), v = (vec4(geometryViewDir, 0.) * viewMatrix).xyz, a = normalize(t + (gLean - .1) * out_), b = normalize(t + (gLean + .16) * out_);
    float va = clamp(dot(a, v), -1., 1.), vb = clamp(dot(b, v), -1., 1.);
    reflectedLight.indirectSpecular += amongPeople(out_) * (.03 * fieldToward(across_(out_, a) * sqrt(1. - va * va) - a * va) + mix(.5, .2, min(1., diffuseColor.g * 2.4)) * diffuseColor.rgb * fieldToward(across_(out_, b) * sqrt(1. - vb * vb) - b * vb));
  }
  #else
    // The skylight reaches a cheek over a much wider angle than the sun.
    if (gWire.w > 0.) {
      vec3 patchLight = normalize(fieldLean[1] + vec3(0., 1e-5, 0.));
      float patchShade = behindWire(patchLight, .28);
      float contact = behindWire(normalize(vTurn[2]), .69);
      gOpen *= 1. - .4 * patchShade - .32 * contact;
    }
    ${WINDOW_LIGHT}
    // The brightest side of the room, small and sharp in the wet of the eye.
    // Lids and lashes stand before most of the rest: an eye that mirrored the whole sky would be blue.
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(.12 * dot(reflectedLight.indirectSpecular, vec3(.2126, .7152, .0722))), gWet);
    ${DOME}
  #endif
#endif
// Between two sleeves the light goes to and fro, and the paler they are the more of it is left; under skin red goes farther round than the rest.
float kept = max(gOpen * air, max(gThin, 1e-3));
reflectedLight.indirectDiffuse *= pow(vec3(kept), mix(vec3(1.), vec3(.7, .98, 1.08), gFlesh)) / (1. - diffuseColor.rgb * (1. - air));
reflectedLight.indirectSpecular *= gOpen * gOpen * air;
${LENS}
reflectedLight.directSpecular *= smoothstep(0.1, 0.7, gOpen);
#if NUM_DIR_LIGHTS > 0
  if (reflectedLight.directDiffuse.r + reflectedLight.directSpecular.g > 0.) {
    vec3 toSun = (vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz;
    // A dent that sees less of the sky sees the sun only if it stands high over it: the shade that a fold or a lock throws on itself (after Chan's micro shadowing).
    float dent = clamp(dot(normal, directionalLights[0].direction) + 2. * gOpen * gOpen - 1., 0., 1.);
    float sun = (gThin > 0. ? 1. : smoothstep(.1, .4, gOpen) * dent) * sunLeft(place, toSun, vKind.w, vKind.x == ${SLOT.skin} || vKind.x == ${SLOT.hair}, vKind.x == ${SLOT.hat});
    // The visible part of the globe has a raised lid in front of it. Follow
    // the ray towards the sun in the head frame. Allow 3 mm of overhang,
    // with a soft edge from the lashes. The light of the room is unchanged.
    if (gWet > .001) {
      vec3 fromHead = normalize(faceNormal(transpose(vTurn), toSun));
      float drop = 3. * max(0., fromHead.y) / max(.19, fromHead.z);
      float spread = .82 + gDome.z;
      float blocked = 1. - smoothstep(drop - spread, drop + spread, gBelowLid);
      sun *= 1. - gWet * (.23 + .69 * blocked);
    }
    #ifndef HAIR
      // Direct light only. Some of the red crosses a fold through the skin.
      float cover = max(faceCover(toSun, gFootprint), .91 * behindWire(toSun, .046));
      reflectedLight.directDiffuse *= 1. - cover * (1. - gFlesh * vec3(.14, .044, .025));
      reflectedLight.directSpecular *= 1. - cover;
    #endif
    reflectedLight.directDiffuse *= sun;
    reflectedLight.directSpecular *= sun;
  }
#endif
`;
