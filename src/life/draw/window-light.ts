/** The light the Great Hall's high windows and skylights throw on visitors.
 * The probe holds a mean and first moment per colour. Recover a soft patch
 * in that direction and leave the balance to the room. No new light.
 */
import { glsl } from './glsl.js';

/** After three has integrated the probe, before the cornea, local shade and sunlight in KEPT. */
export const WINDOW_LIGHT = glsl`
    {
      // Cross the doors with the visitor. The wet eye and hair keep their own reflections.
      float skin = gFlesh * (1. - gHairy) * (1. - gWet);
      float room = nearby.w * (gDown > 0. ? 1. : skin);
      if (room > 0.) {
        vec3 size = vec3(length(fieldLean[0]), length(fieldLean[1]), length(fieldLean[2]));
        vec3 span = max(size, vec3(1e-7));
        vec3 cosine = clamp((out_ * fieldLean) / span, -1., 1.);
        // A patch with a soft edge over +/- .3 in cosine. The spherical
        // average of 4 times this rounded cosine is 1 + .3*.3/3 = 1.03.
        vec3 edge = max(.3 - abs(cosine), vec3(0.));
        vec3 aperture = 4. * max(cosine, vec3(0.)) + edge * edge / .3;
        vec3 beam = min(size, fieldMean / 1.03);
        // Another visitor stops light arriving level more than light from
        // above, even on a vertical cheek. Use the same sky side as the eye.
        float through = amongPeople(out_);
        float above = amongPeople(fieldLean[1] / span.g);
        vec3 light = (fieldMean - 1.03 * beam) * through + beam * aperture * above;
        // Keep the existing red scatter, which sees the whole room. Change
        // only the directional part of the probe, retaining the material BRDF.
        vec3 directional = 1. - gFlesh * vec3(.3, .1, .04) - gEyeScatter;
        vec3 change = (light - fieldFacing(out_) * through) * directional;
        reflectedLight.indirectDiffuse *= 1. + .97 * room * change / max(irradiance * RECIPROCAL_PI, vec3(1e-6));
        #ifdef USE_ENVMAP
          if (skin > 0.) {
            // A dry cheek still sees the room. On oilier skin the brightest
            // patch narrows. For u=(1+cos)/2, (p+1)*u^p has mean 1 and
            // first moment p/(p+2). Keep both as we narrow the p=4 lobe.
            vec3 u = clamp(.5 + .5 * (mirrored * fieldLean) / span, 0., 1.);
            vec3 u4 = u*u*u*u, u8 = u4*u4;
            vec3 q = size / max(fieldMean, vec3(1e-6));
            vec3 broad = 1. + min(1.5*q, vec3(.94)) * (5.*u4 - 1.);
            vec3 soft = 1. + min(1.25*q, vec3(1.)) * (9.*u8 - 1.);
            vec3 fine = 1. + min(1.125*q, vec3(1.)) * (17.*u8*u8 - 1.);
            float oil = 1. - smoothstep(.365, .62, material.roughness);
            // A smaller reflection from surface oils breaks into glints as
            // the skin tilts. Use the p=64 lobe with the same mean.
            // All three colours reflect the same window. Otherwise the warm
            // and cool parts of the room split into separate spots on skin.
            float u16 = u8.g * u8.g, u32 = u16 * u16;
            vec3 glaze = 1. + min(1.03125*q, vec3(1.)) * (65.*u32*u32 - 1.);
            vec3 coat = mix(mix(soft, fine, oil), glaze, .39 * oil);
            reflectedLight.indirectSpecular *= mix(vec3(1.), coat / broad, room * (.48 + .47 * oil));
          }
        #endif
      }
    }
`;
