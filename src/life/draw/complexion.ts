/** Surface of the face in its rest pose, so pigment, whiskers and pores follow the moving skin.
 * The sheet carries the large features. This part resolves smaller variations that depend on the
 * particular visitor or would cover less than a texel of the sheet. Colour here is linear.
 */
import { glsl } from './glsl.js';

export const COMPLEXION = glsl`
    float blood = tint.g;
    float stray = 1.;
    // The skin slot carries the visitor's base roughness, greatest on older skin.
    float mature = smoothstep(.54, .68, colourA.w);
    // Irregular pigment in two layers. Turn the short grain away from the axes of the long one
    // and disturb its coordinates to keep it from making rows across the forehead.
    float id = float(person);
    vec3 salt = fract(id * vec3(.1659, .1771, .3757)) * 19.;
    vec3 skin = vec3(.8 * vRest.x + .6 * vRest.y, .8 * vRest.y - .6 * vRest.x, vRest.z);
    float bloom = grainAt(34. * skin + salt) - .5;
    float mottle = GRAIN(105. * vRest + salt.yzx + vec3(bloom), .0095);
    // Fade the steep edges of the pores first, then the wider changes of
    // colour. Skip the fine noise entirely when too far away to see it.
    float grain = pixel < .0031 ? GRAIN(vRest * 298. + salt + vec3(mottle, -.56 * bloom, bloom), .00334) : 0.;
    float pores = 0.;
    float close = 1. - smoothstep(.0013, .0037, pixel);
    blood = clamp(blood + (.26 * bloom + .15 * mottle) * (1. - blood), 0., 1.);
    c = mix(c, colourB.rgb, blood);
    c *= 1. + .105 * bloom + .072 * mottle + .059 * grain;
    if (drawn && pixel < .0046) {
      float coarse = smoothstep(.435, .695, colourA.w);
      float amount = (.48 + .73 * coarse) * (1. - smoothstep(.0016, .0046, pixel));
      float pits = 0.;
      if (pixel < .00119) {
        // A shallow hollow catches less sky. Its rim, together with the finer
        // pits, tips the normal to break a broad highlight into tiny glints.
        vec3 shift = mottle * vec3(1.3, 2.7, -1.) + grain * vec3(-1.18, .64, .98);
        // With a step of 379 along Z the closest identical noise samples
        // lie over twenty cells apart. A short repeat draws rows of pores.
        vec4 relief = riseAt(skin * 754. + salt.zxy + shift, 379.);
        float resolved = 1. - smoothstep(.00043, .00119, pixel);
        pores = (relief.w - .5) * resolved;
        vec3 slope = vec3(.8 * relief.x - .6 * relief.y, .6 * relief.x + .8 * relief.y, relief.z);
        if (pixel < .00091) {
          float fine = 1. - smoothstep(.00028, .00091, pixel);
          vec4 dimples = riseAt(1193. * vRest + salt.yxz + vec3(grain, mottle, -grain), 379.);
          slope += .79 * fine * dimples.xyz;
          pits = fine * (dimples.w - .5);
        }
        gFacing -= amount * .099 * resolved * slope;
      }
      float hollow = 1. - smoothstep(-.39, -.16, pores + .39 * pits);
      float pigment = .083 * mottle + .171 * grain + .214 * pores + .219 * pits - .066 * hollow;
      c *= 1. + amount * vec3(.76, 1., 1.08) * pigment;
      tint.a = clamp(tint.a + amount * (.175 * pores + .145 * pits + .12 * grain - .068 * hollow), 0., 1.);
    }
    c = mix(c, vec3(.62, .43, .36) * (c.r * .6 + .4), .55 * nail);
    if (drawn && vRest.z > .04) {
      vec2 face = vec2(place.x + 31.5, place.y);
      float side = sign(vRest.x);
      // Warm cheek and nose, cooler lower face. Vary the height of the flush with a smile.
      vec2 underEye = (face - vec2(34., -29. + 4. * mood.z)) / vec2(22., 15.);
      float cheeks = exp(-dot(underEye, underEye));
      vec2 tip = (face - vec2(0., -40.)) / vec2(15., 10.);
      float heat = (cheeks + .53 * exp(-dot(tip, tip))) * smoothstep(.04, .055, vRest.z);
      float edge = smoothstep(.041, .058, vRest.z);
      float nose = 1. - smoothstep(9., 21., face.x);
      float cool = smoothstep(54., 103., -face.y) * edge;
      c *= vec3(1. + .17 * heat - .045 * cool, 1. - .035 * heat, 1. - .079 * heat + .052 * cool);
      // Some of the red shows through more clearly at a corner of a grin.
      c = mix(c, colourB.rgb, .13 * cheeks * max(0., .4 + .76 * mood.z + mottle));
      // The mouth corner is already moving with the mesh. Keep the dimple
      // on the end of this person's own lip, including on narrower faces.
      vec2 frame = lipFrame(mood.w);
      vec2 q = vec2(abs(vRest.x), vRest.y - frame.y) * 1000.;
      float grin = smileLift(mood.z);
      vec2 corner = (q - vec2(25.3 / frame.x, gaze.w)) / vec2(2.65, 3.3);
      gOpen *= 1. - (.07 + .25 * grin) * exp(-dot(corner, corner));
      if (grin > 0. && pixel < .005) {
        float press = grin * smoothstep(.041, .068, vRest.z) * (1. - smoothstep(.002, .005, pixel));
        gFacing.xy += press * vec2(side, 1.) * cheekPad(q).xy;
        // Deepen the fold already on the face (body/features.ts). Between
        // nose and mouth the hollow turns up into a soft bank of cheek.
        float t = clamp((-face.y - 36.) / 44., 0., 1.);
        float across = (face.x - (17.9 + 19.4 * t - 6. * t * t)) / 3.4;
        float bank = across - 1.95;
        float line = exp(-across * across);
        float run = smoothstep(.01, .29, t) * (1. - smoothstep(.71, 1., t));
        float gather = press * (.62 + .38 * smoothstep(.44, .49, colourA.w)) * (1. - .28 * smoothstep(.53, .66, colourA.w));
        float slope = -.31 * across * line + .127 * bank * exp(-.4 * bank * bank);
        gFacing.xy += gather * run * slope * vec2(side, (19.4 - 12. * t) / 44.);
        gOpen *= 1. - .135 * gather * run * line;
        // Gather a little skin under the outer half of the lower lid.
        float x = face.x - 34.;
        vec2 rimFold = vec2((x - 3.) / 11., (face.y + 8.4 - .016 * x * x) / 2.15);
        float crease = gather * exp(-dot(rimFold, rimFold));
        gFacing.xy -= .23 * crease * rimFold.y * vec2(-.032 * x * side, 1.);
        gOpen *= 1. - .09 * crease;
      }
      // Pigment gathers on the cheeks, bridge and forehead, with more
      // scattered flecks toward the temples as the skin ages. Broad changes
      // in tone alone must stay below the threshold for a distinct spot.
      float freckles = smoothstep(.23, .82, fract(.381966 * id));
      float exposed = max(heat, smoothstep(-36., 25., face.y) * edge);
      float seed = -.72 * grain + .155 * mottle + .61 * pores;
      float flecks = smoothstep(.201, .405, seed) * exposed * close;
      float pigmentLoss = flecks * (.147 * freckles * heat + mature * (.102 + .092 * smoothstep(24., 53., face.x)));
      c *= 1. - vec3(.71, 1., 1.18) * pigmentLoss + vec3(.06, -.03, -.075) * mottle * exposed;
      // The thin skin below the eye reads a little cooler than the cheek.
      vec2 hollow = (face - vec2(26., -11.)) / vec2(17., 6.6);
      float socket = exp(-dot(hollow, hollow)) * (.52 + .48 * mature) * edge;
      c *= 1. - vec3(.083, .119, .027) * socket;
      // The narrow part of a fold loses a little more light. Let the
      // ridge of the nose and high cheek catch a broken reflection.
      float upperFace = max(smoothstep(12., 29., face.y), smoothstep(42., 55., face.x) * (1. - smoothstep(6., 18., abs(face.y))));
      float creased = mature * close * edge * upperFace * smoothstep(.035, .155, 1. - facing.w);
      gOpen *= 1. - .098 * creased * (1. + .69 * grain);
      float pit = (1. - smoothstep(-.39, -.16, pores)) * (.6 + .4 * nose);
      float oil = smoothstep(.45, .74, tint.a) * (nose + .36 * cheeks);
      gFacing.xy += vec2(.027 * grain, .021 * mottle);
      tint.a = clamp(tint.a + close * (.095 * grain + .105 * oil - .136 * pit - .07 * creased) - .05 * cool, .24, 1.);
      // Unroll the jaw around the head and carry strokes round the
      // underside of the chin. In a frontal projection one whisker
      // used to stretch into a dark line under the chin in profile.
      float beard = smoothstep(9., 37., -face.y) * edge;
      if (beard > 0. && tint.r > .002 && pixel < .00245) {
        float z = 1000. * (vRest.z - gOrigin.y);
        float arc = 76. * atan(face.x, z + 7.);
        float under = smoothstep(87., 123., -face.y);
        float jaw = face.y + .69 * min(0., z - 69.) * under;
        float upper = 1. - smoothstep(60., 74., -face.y);
        float flow = (.43 * upper + .09) * smoothstep(1., 18., face.x);
        float curl = .45 * grain + .98 * mottle + .29 * bloom;
        float along = arc + flow * clamp(face.y + 57., -24., 8.) + curl;
        vec3 at = vec3(along, jaw + .17 * arc + .69 * grain, .67 * z + side);
        float full = smoothstep(.16, .67, tint.r);
        float coverage = min(1., tint.r * 6.);
        float thin = 1. - smoothstep(.00031, .00125, pixel);
        float fade = (1. - smoothstep(.00055, .00245, pixel)) * beard;
        // Small groups of roots under shorter, finer tips. Preserve the
        // mean coverage at the temple where the beard joins the hair.
        float patchy = grainAt(at * vec3(.58, .39, .49) + salt.zxy) - .5;
        float lock = grainAt(at * vec3(1.37, .68, .82) + salt.yxz + patchy) - .5;
        float tip = grainAt(at * vec3(2.17, 1.19, 1.31) + salt + lock) - .5;
        float hairs = .11 * patchy + .23 * lock + .31 * thin * tip;
        float beardMix = tint.r + coverage * (hairs + .075 * full);
        tint.r = mix(tint.r, clamp(beardMix, 0., .887), fade);
        stray *= 1. - fade;
        gOpen *= 1. - fade * (.066 * coverage + .14 * full);
        c *= 1. - coverage * fade * (.109 + .091 * lock) * vec3(1.09, .98, .78);
        // Greying bristles are strongest on the chin and beside the lips.
        float silver = smoothstep(.033, .126, texelFetch(uLooks, ivec2(2, person), 0).b);
        float tips = smoothstep(.22, .408, tip) * smoothstep(.03, .28, lock);
        c += (silver * .164 + .021) * coverage * tips * fade * thin * vec3(.96, .94, .91);
        gFacing.xy += fade * coverage * vec2(.142 * side * lock, .091 * tip);
      }
      // Eyebrows stand up near the bridge, run along the ridge, then bend
      // down towards the temple. The sheet gives each visitor a different
      // outline. Its softer edges let individual hairs stand out there.
      if (face.y > 9. && face.y < 36. && face.x < 57. && tint.r > .004) {
        float brow = smoothstep(9., 13., face.y) * (1. - smoothstep(29., 36., face.y))
          * (1. - smoothstep(52., 57., face.x)) * edge;
        float fill = smoothstep(.09, .74, tint.r);
        float lock = 0.;
        if (pixel < .0022) {
          float dxBrow = face.x - 35.;
          float inner = max(0., 23. - face.x);
          float arc = face.y + .014 * dxBrow * dxBrow + .044 * inner * inner;
          float run = .17 * face.x + .056 * face.y;
          vec3 at = vec3(.85 * (arc + .58 * mottle), run, side) + salt.zxy;
          float tuft = grainAt(at) - .5;
          float strand = grainAt(vec3(1.86 * arc + .59 * tuft + .81 * mottle, run + .34 * grain, side) + salt) - .5;
          float width = pixel * (1. + .055 * inner);
          float single = 1. - smoothstep(.00028, .00086, width);
          float nearBrow = 1. - smoothstep(.00065, .0022, width);
          lock = (.73 * tuft + .96 * single * strand) * nearBrow;
          // Catch the light along each lock. The edges thin into the skin.
          gFacing.xy += brow * lock * tint.r * .17 * vec2(side * (.028 * dxBrow - .088 * inner), 1.);
        }
        float roots = mix(tint.r, fill, .38);
        float hairs = clamp(roots + (.68 - .27 * fill) * lock * smoothstep(.004, .22, tint.r), 0., 1.);
        tint.r = mix(tint.r, hairs, brow);
        gOpen *= 1. - .25 * brow * tint.r;
        stray = 1. - brow;
      }
    }
    // Keep the coarser grain at the hairline. Crossing it with the
    // combed brows or whiskers would break them into a grid.
    if (tint.r > 0. && stray > 0. && pixel < .00108) {
      tint.r *= 1. + 1.5 * stray * GRAIN(vRest * vec3(1100., 420., 1100.), .0012);
    }
    gHairy = clamp(tint.r, 0., 1.);
`;
