/**
 * What skin, hair and cloth show and how they take the light, for the fragment shaders of ./material.ts. three's standard material does the rest.
 * Skin lets light through its upper layer: red comes back out of the shade beside a lit place. Hair is a sheaf of glossy threads and shines along rings round the head. Cloth is made of yarns that differ, with loose fibres on it.
 */
import { EYE_HALF, EYE_X } from '../body/features.js';
import { STUFF } from '../cast/guise.js';
import { glsl } from './glsl.js';
import { PHONE } from './phone.js';
import { SHADE, shadeShader } from './shade.js';
import { SLOT, SLOTS } from './slots.js';

/** What is left of the light among people, for what faces down and for what faces level, at the knee and at the eye: see `IN_THE_AIR`. The hall lies behind this line. */
const HALL = { down: 0.22, knee: 0.22, eye: 0.28 } as const, OUTSIDE = { down: 0.4, knee: 0.5, eye: 0.72 } as const, SCREEN = -1.2;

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
uniform highp sampler2D uLooks;
const int EXPRESSION = ${rods - 1};
const int PHONE_POWER = ${rods + SHADE - 1};
uniform mediump sampler2DArray uFacing;
uniform mediump sampler2DArray uTint;
varying mat3 vTurn;
varying vec2 vChart;
varying vec3 vRest;
flat varying ivec4 vKind;
flat varying vec4 vLive;
varying float vShade;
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
float gWet;
float gEyeScatter;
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
vec4 riseAt(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  vec4 k = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., 113.));
  vec4 a = fract(sin(k) * 43758.5453), b = fract(sin(k + 113.) * 43758.5453);
  vec4 z = mix(a, b, u.z), dz = b - a;
  vec2 y = mix(z.xz, z.yw, u.x), dx = z.yw - z.xz, dy = mix(dz.xz, dz.yw, u.x);
  return vec4(6. * f * (1. - f) * vec3(mix(dx.x, dx.y, u.y), y.y - y.x, mix(dy.x, dy.y, u.y)), mix(y.x, y.y, u.y));
}
// How steep a cloth is where it creases along d, by a pattern whose creases are one unit wide and seven long: only what rises highest shows, so they lie apart.
vec3 creaseAlong(vec3 p, vec3 d) {
  vec4 rise = riseAt(p - .86 * d * dot(p, d));
  return (rise.xyz - .86 * d * dot(rise.xyz, d)) * 3. * rise.w * rise.w;
}
${PARTLY}${shadeShader(rods)}`;

/**
 * The page's traced light (src/viewer/light/field-shader.ts) looks for its probes on the side a surface faces, as walls and floors need it: the back of someone who sits on the steps
 * would be lit by probes inside the stone behind them. People stand in the open, so they take the light of the air round a place as it is, and only then turn it to where they face.
 * That light was traced through rooms with nobody in them. Where people stand, the floor lies in their shade and sends back less, and what comes level is stopped by the next of them, the more the nearer to the floor.
 * In P2 (docs/research/interior-images.md) a pale cardigan has 0.43 of the open floor's light on its shoulder and 0.15 on its front, a third as much, the brightest forehead is a quarter as bright as the pale wall behind it, and the floor between the feet has 0.22 of its light. Outside they stand farther apart.
 * Skin takes part of its red, and a little of its green, from all round instead of from where it faces.
 */
export const IN_THE_AIR = glsl`
#ifdef USE_LIGHT_PROBES_GRID
  float amongPeople(vec3 p, vec3 n) {
    bool hall = p.z < ${SCREEN.toFixed(1)};
    float high = smoothstep(.3, 1.6, vRest.y), level = hall ? mix(${HALL.knee.toFixed(2)}, ${HALL.eye.toFixed(2)}, high) : mix(${OUTSIDE.knee.toFixed(2)}, ${OUTSIDE.eye.toFixed(2)}, high);
    return n.y < 0. ? mix(level, hall ? ${HALL.down.toFixed(2)} : ${OUTSIDE.down.toFixed(2)}, -n.y) : mix(level, 1., n.y);
  }
  vec3 lightInTheAir(vec3 p, vec3 n) {
    getLightProbeGridIrradiance(p, vec3(0., 1., 0.));
    vec3 e = fieldFacing(n) * amongPeople(p, n);
    // Red reaching through skin comes from all sides. The crowd's transmission
    // varies linearly in the vertical component on each half of the sphere.
    float around = .5 * (amongPeople(p, vec3(0., .5, 0.)) + amongPeople(p, vec3(0., -.5, 0.)));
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
  int slot = vKind.x, person = vKind.w;
  if (away(vLive.w)) discard;
  vec4 colourA = texelFetch(uLooks, ivec2(slot * 2, person), 0), colourB = texelFetch(uLooks, ivec2(slot * 2 + 1, person), 0);
  vec4 facing = texture(uFacing, vec3(vChart, float(vKind.y))), tint = texture(uTint, vec3(vChart, float(vKind.y)));
  bool drawn = vKind.z == 1 || vKind.z == 2;
  gFacing = drawn ? facing.xyz * 2. - 1. : vec3(0.);
  gComb = gStrand = vec3(0.);
  gLean = 0.;
  gDown = gFlesh = gGlint = gWet = gEyeScatter = gHairy = gThin = 0.;
  if (vKind.z == 2) gFacing.x = -gFacing.x;
  if (!drawn) tint = vec4(vKind.z == 3 ? 1. : vKind.z == 4 ? tint.r : 0., 0., 0., 0.);
  gOpen = vShade * (drawn ? facing.w : 1.) * (gl_FrontFacing ? 1. : .6);
  gRough = colourA.w;
  int stuff = int(colourB.w + 0.5);
  vec3 c = colourA.rgb, dx = dFdx(vRest), dy = dFdy(vRest);
  vec2 upPage = vec2(dFdx(vChart.y), dFdy(vChart.y));
  // Metres a pixel covers here. What is finer than a pixel is left out, whatever the distance.
  float pixel = length(vec2(length(dx), length(dy)));
  #define GRAIN(at, wide) ((grainAt(at) - .5) * (1. - smoothstep(.35, .9, pixel / (wide))))
#ifdef HAIR
  // On the surface, straight across the sheet's height: across the strands; and along its height: from root to end.
  vec2 du = vec2(dFdx(vChart.x), dFdy(vChart.x)), dv = vec2(dFdx(vChart.y), dFdy(vChart.y));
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
    float fine = max(fwidth(tint.a), 0.02);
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
      place = (vec2(abs(vRest.x), vRest.y) - vec2(eyes.w, gaze.z)) * (${EYE_X.toFixed(1)} / eyes.w);
      mood = texelFetch(uBones, ivec2(EXPRESSION, person), 0);
      // Upper lid travel includes the final gaze at the other person's eyes.
      float u = place.x / ${EYE_HALF.toFixed(1)}, k = max(0., 1. - u * u), axis = .3 + 1.2 * u, down = vLive.z;
      float upper = axis + gaze.x * (1. - .137 * u) * pow(k, .6), lower = axis - gaze.y * (1. + .14 * u) * pow(k, .72);
      // The lower lid rises with the cheek. It follows a downward gaze by up to .8 mm.
      // The edge in the feature sheet spans 2.4 mm (body/features.ts).
      float rise = k * (1.08 * smoothstep(.14, .85, mood.z) - .8 * smoothstep(.45, 5., -vLive.y));
      tint.b -= rise * (.5 / 1.2) * smoothstep(-.5, 1.5, axis - place.y) * smoothstep(.035, .2, tint.b);
      lower += rise;
      rim = lower;
      if (down > 0. && abs(u) < 1.16) {
        // Its lashes go down with it, from where the sheet has them.
        lid = mix(upper, lower, down);
        shut = smoothstep(.01, .15, down);
        float past = (place.y - lid - .1) / 1.15, there = 1. - smoothstep(.96, 1.12, abs(u));
        tint.r *= 1. - shut * smoothstep(lower + .8, lower + 2.2, place.y) * (1. - smoothstep(upper + 4., upper + 6., place.y));
        // The lashes and the crease above them follow the lid. Both thin towards the tear duct.
        float fold = (place.y - mix(upper + 3.8, lid + 6., .38) - .25 * u) / 1.36;
        float lash = (.53 + .21 * u) * there * exp(-past * past);
        tint.r = max(tint.r, lash * shut);
        gOpen *= 1. - .09 * there * exp(-fold * fold) * (1. - .6 * down);
        // The upper lid rolls back under the brow. Keep its highlight narrow as it descends.
        float cover = there * smoothstep(-.7, 1.8, past) * (1. - smoothstep(4., 10., past));
        tint.a *= 1. - .38 * cover;
        gOpen *= 1. - .11 * cover;
      }
    }
    float blotch = grainAt(vRest * 36.) - .5, mottle = GRAIN(vRest * 115., .0087);
    // Blood shows in lips, cheeks, ears, knuckles and the tip of the nose, and unevenly everywhere.
    c = mix(c, colourB.rgb, clamp(tint.g + (.42 * blotch + .26 * mottle) * (1. - tint.g), 0., 1.));
    c *= 1. + .14 * (grainAt(vRest * 15.) - .5) + .1 * blotch + .08 * mottle + .13 * GRAIN(vRest * 430., .0023);
    c = mix(c, vec3(.62, .43, .36) * (c.r * .6 + .4), .55 * nail);
    // Single hairs, two to the millimetre, once they are wider than a pixel.
    if (drawn && vRest.z > .04) {
      // Low-contrast pores break up the waxy highlights. Fine pigment varies faster than the broader flush in the cheeks.
      float pores = GRAIN(vRest * 650., .00153);
      // Pigment sits under the skin. Break up the flush on the cheeks with a few small, fixed marks.
      float freckles = GRAIN(vRest * 380. + vec3(.63, 1.6, 1.21) * float(person), .0026);
      float cheeks = smoothstep(-52., -29., place.y) * (1. - smoothstep(-15., -6., place.y));
      float scatter = smoothstep(.15, .41, freckles) * smoothstep(.31, .77, fract(.381966 * float(person)));
      c *= 1. + .19 * pores + .13 * mottle;
      c *= 1. - vec3(.31, .43, .48) * cheeks * scatter;
      // Let the corners of a smile carry a little of the colour of the lips up to the cheeks.
      c = mix(c, colourB.rgb, .085 * cheeks * max(0., .5 + .79 * mood.z + mottle));
      gFacing.xy += vec2(mottle - .4 * pores, .48 * pores + .45 * blotch) * .047;
    }
    gHairy = clamp(tint.r * (1. + 1.5 * GRAIN(vRest * vec3(1100., 420., 1100.), .0012)), 0., 1.);
    c = mix(c, texelFetch(uLooks, ivec2(2, person), 0).rgb, gHairy);
    // From farther off the wet rim of a lid is narrower than a pixel: spread over one, it would shine like a tear.
    gRough = mix(mix(.65, .49, smoothstep(.3, .75, tint.a)), .39, max(nail, smoothstep(.8, 1., tint.a) * (1. - smoothstep(.0012, .0035, pixel))));
    if (drawn && abs(vRest.x) < .034 && vRest.z > .053) {
      // The pigment follows the skin, including the corners. Between the lips the opening darkens with the jaw's travel.
      float x = abs(vRest.x) * 1000., height = (vRest.y - mood.w) * 1000.;
      float localY = height - gaze.w * (x * x / 676.) + .65 * exp(-pow(abs(x - 4.) / 5., 2.)) - .32 * exp(-pow(abs(x - 14.) / 6., 2.));
      float soft = .25 + min(2.8, 520. * pixel);
      float wide = 1. - smoothstep(13., 25., x);
      float lips = smoothstep(.45, .8, tint.g) * (1. - smoothstep(4.1, 8.5, abs(localY))) * (1. - smoothstep(20., 29., x));
      c *= mix(vec3(1.), vec3(.89, .76, .82), lips);
      // The jaw also pulls the lower roll down in the mesh, stretching the gap in the original skin.
      float opening = .48 + 2.04 * mood.y * wide;
      float seam = (1. - smoothstep(opening - soft, opening + soft, abs(localY))) * wide;
      // The upper teeth stay under the lip. The centre pair hang a little
      // lower, with a narrow notch which fades below a pixel.
      float teeth = smoothstep(.3, .8, mood.y) * (1. - smoothstep(8., 16., x));
      float notch = (1. - smoothstep(.06, .62 + soft, min(x, abs(x - 8.1)))) / (1. + soft);
      float tip = -.14 + .7 * notch + .54 * smoothstep(7., 12., x);
      teeth *= smoothstep(tip - soft, tip + soft, localY);
      float tongue = mood.y * (1. - smoothstep(-1.55 - soft, -.40 + soft, localY));
      vec3 dark = mix(vec3(.038, .009, .007), vec3(.146, .046, .035), tongue);
      vec3 insideMouth = mix(dark, vec3(.51, .46, .39) * (1. - .23 * notch), teeth);
      c = mix(c, insideMouth, seam * (.27 + .68 * smoothstep(.06, .52, mood.y)));
      // The closed mouth's crease shaded the enamel twice. The edge faces
      // forward and sees a little more of the room than the root.
      float enamel = teeth * seam;
      gFacing = mix(gFacing, normalize(vec3(28. * vRest.x, -.08, 1.)), enamel);
      gOpen = mix(gOpen, vShade * (.76 - .2 * smoothstep(.15, 2.2, localY)), enamel);
      gFlesh *= 1. - enamel;
      gRough = mix(gRough, .56 - .17 * enamel, max(lips, seam));
    }
    if (tint.b > 0.02 && vRest.z > .04) {
      float inward = mood.x;
      vec2 at = vec2((place.x + inward) * sign(vRest.x), place.y) - vLive.xy;
      float r = length(at), fine = max(.4, fwidth(r) + .05), edge = clamp(fwidth(tint.b), 0.05, 0.5), within = smoothstep(0.5 - edge, 0.5 + edge, tint.b), open = within * (1. - smoothstep(lid - fine, lid + fine, place.y));
      // The two blurred edges meet at full closure. No wet eye shows through.
      open *= smoothstep(0., 1.2, lid - rim);
      // The wet ball curves out of the socket, as does the lid when it closes. Its shade comes from the lashes below, once.
      gFacing = mix(gFacing, normalize(vec3(.039 * place.x * sign(vRest.x), .049 * (place.y + 1.), 1.)), within);
      float corner = smoothstep(6., 14.5, abs(place.x));
      float lashes = smoothstep(-1., 5., lid - place.y);
      float edgeLight = smoothstep(0., 2.4, place.y - rim);
      gOpen = mix(gOpen, vShade * (.76 + .19 * lashes - .16 * corner), within);
      // The white is pink toward its corners.
      vec3 white = mix(vec3(.37, .354, .34), vec3(.20, .116, .106), corner);
      white *= .8 + .2 * edgeLight;
      vec3 iris = eyes.rgb * (1.3 - .5 * smoothstep(2.4, 5., r) + .5 * (grainAt(vec3(atan(at.y, at.x) * 7., 0., 4.)) - .5));
      float sclera = smoothstep(5.6 - fine, 6.1 + fine, r);
      vec3 ball = mix(iris * 0.3, white, sclera);
      ball = mix(ball, iris, 1. - smoothstep(4.8 - fine, 5.4 + fine, r));
      float outsidePupil = smoothstep(1.9 - fine, 2.3 + fine, r);
      ball = mix(vec3(0.005, 0.004, 0.003), ball, outsidePupil);
      // The lower iris turns up into the light which passes under the lashes.
      // Keep a darker limbal ring and filter the crescent away at a distance.
      float cup = outsidePupil * (1. - smoothstep(4.65 - fine, 5.42 + fine, r)) * (1. - smoothstep(.9, 3.5, fine));
      cup *= (.45 + .55 * smoothstep(-2., 2., -at.y));
      // Lash shade is already present in gOpen. Keep the darkest strip near the top lid.
      c = mix(c, ball * (.55 + .45 * lashes + .5 * cup), open);
      gRough = mix(gRough, 0.12, open);
      gFlesh *= 1. - open;
      gWet = open;
      gEyeScatter = open * (.5 * sclera + .68 * cup);
      // What is mirrored there is a millimetre wide: a wider pixel gets only its share of it, or the sky would tint the whole iris.
      float share = .9 / (.9 + .5 * fine);
      gGlint = open * share * share * (1. - smoothstep(.24, .72 + fine, length(at - vec2(1.48, .96))));
    }
  } else {
    c = mix(c, colourB.rgb, tint.r);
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
  material.specularColor *= 1. - .85 * gHairy;
  material.specularColorBlended *= 1. - .85 * gHairy;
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
    if (gFlesh > 0.) reflectedLight.directDiffuse += gFlesh * vec3(.1, .03, .012) * exp(-12. * facing * facing) * sun * BRDF_Lambert(material.diffuseColor);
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
    reflectedLight.indirectSpecular += amongPeople(place, out_) * (.03 * fieldToward(across_(out_, a) * sqrt(1. - va * va) - a * va) + mix(.5, .2, min(1., diffuseColor.g * 2.4)) * diffuseColor.rgb * fieldToward(across_(out_, b) * sqrt(1. - vb * vb) - b * vb));
  }
  #else
    // The brightest side of the room, small and sharp in the wet of the eye.
    // Lids and lashes stand before most of the rest: an eye that mirrored the whole sky would be blue.
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(.12 * dot(reflectedLight.indirectSpecular, vec3(.2126, .7152, .0722))), gWet);
    if (gGlint > 0.) reflectedLight.indirectSpecular += gGlint * .53 * fieldToward(normalize(fieldLean[1] + vec3(0., 1e-4, 0.)));
  #endif
#endif
// Between two sleeves the light goes to and fro, and the paler they are the more of it is left; under skin red goes farther round than the rest.
float kept = max(gOpen * air, max(gThin, 1e-3));
reflectedLight.indirectDiffuse *= pow(vec3(kept), mix(vec3(1.), vec3(.7, .98, 1.08), gFlesh)) / (1. - diffuseColor.rgb * (1. - air));
reflectedLight.indirectSpecular *= gOpen * gOpen * air;
reflectedLight.directSpecular *= smoothstep(0.1, 0.7, gOpen);
#if NUM_DIR_LIGHTS > 0
  if (reflectedLight.directDiffuse.r + reflectedLight.directSpecular.g > 0.) {
    vec3 toSun = (vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz;
    // A dent that sees less of the sky sees the sun only if it stands high over it: the shade that a fold or a lock throws on itself (after Chan's micro shadowing).
    float dent = clamp(dot(normal, directionalLights[0].direction) + 2. * gOpen * gOpen - 1., 0., 1.);
    float sun = (gThin > 0. ? 1. : smoothstep(.1, .4, gOpen) * dent) * sunLeft(place, toSun, vKind.w, vKind.x == ${SLOT.skin} || vKind.x == ${SLOT.hair}, vKind.x == ${SLOT.hat});
    reflectedLight.directDiffuse *= sun;
    reflectedLight.directSpecular *= sun;
  }
#endif
`;
