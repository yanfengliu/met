/** Surface of the face in its rest pose, so pigment, whiskers and pores follow the moving skin.
 * The sheet carries the large features. This part resolves smaller variations that depend on the
 * particular visitor or would cover less than a texel of the sheet. Colour here is linear.
 */
import { glsl } from './glsl.js';

export const COMPLEXION = glsl`
    float blood = tint.g;
    // Irregular pigment in two layers. Turn the short grain away from the axes of the long one
    // and disturb its coordinates to keep it from making rows across the forehead.
    float id = float(person);
    vec3 salt = fract(id * vec3(.1659, .1771, .3757)) * 19.;
    vec3 skin = vec3(.8 * vRest.x + .6 * vRest.y, .8 * vRest.y - .6 * vRest.x, vRest.z);
    float bloom = grainAt(34. * skin + salt) - .5;
    float mottle = GRAIN(105. * vRest + salt.yzx + vec3(bloom), .0095);
    float pores = GRAIN(skin * 1090. + salt.zxy + mottle * vec3(1.3, 2.7, -1.), .00092);
    float grain = GRAIN(vRest * 298. + salt + vec3(mottle, -.56 * bloom, bloom), .00334);
    float close = 1. - smoothstep(.0013, .0037, pixel);
    blood = clamp(blood + (.26 * bloom + .15 * mottle) * (1. - blood), 0., 1.);
    c = mix(c, colourB.rgb, blood);
    c *= 1. + .105 * bloom + .072 * mottle + .059 * grain;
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
      vec2 corner = (face - vec2(26. + 3. * mood.z, -67.5)) / vec2(2.65, 3.3);
      gOpen *= 1. - (.2 + .21 * mood.z) * exp(-dot(corner, corner));
      // Tiny depressions break up the broad oily highlights. Duller at the jaw.
      float skinTone = .72 + .28 * smoothstep(.07, .38, c.r);
      float pit = (1. - smoothstep(-.38, -.125, pores)) * (.6 + .4 * nose);
      float sunspots = smoothstep(.19, .44, grain) * smoothstep(.25, .84, fract(.381966 * id));
      float scatter = heat * (.095 * mottle - .18 * sunspots);
      c *= 1. + vec3(.63, 1., 1.25) * scatter + skinTone * (.042 * mottle - .102 * pit + .04 * pores);
      gFacing.xy += vec2(.035 * grain - .041 * pores, .046 * pores + .021 * mottle);
      tint.a = clamp(tint.a + close * (.082 * grain - .105 * pit) - .05 * cool, .24, 1.);
      // Brows run up and out from the bridge. Hairs in the centre overlap and make a softer line.
      if (face.y > 9. && face.y < 36. && face.x < 57. && tint.r > .015) {
        float lift = face.x - .8 * face.y;
        float drift = .52 * (face.x - 32.) + .026 * (face.x - 32.) * (face.x - 32.);
        vec3 p = vec3(.25 * lift, 1.48 * (face.y + drift), 3. * id + side);
        float tufts = (grainAt(p) - .5) * (1. - smoothstep(.0003, .0012, pixel));
        tint.r = clamp(tint.r * (1. + 1.5 * tufts), 0., 1.);
        gOpen *= 1. - .16 * tint.r;
      }
    }
`;
