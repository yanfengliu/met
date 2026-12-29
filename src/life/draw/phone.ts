/** A phone wakes as its owner raises it, including the handover from reading to framing a photograph. */
import { grip } from '../rig/framing.js';
import type { Doing } from '../rig/pose.js';
import { glsl } from './glsl.js';

/** Two shares in the spare float after the brim's direction. The eyes may look away while the hands stay up. */
export function phoneLight(d: Doing): number {
  const reading = grip(d, 'phone') + grip(d, 'phoneTwo');
  return Math.round(255 * reading) + 256 * Math.round(255 * grip(d, 'photo'));
}

/** The display adds light under the existing reflection. Coordinates and the width of a softened edge are in mm. */
export const PHONE = glsl`
// On the glass alone, vShade = .42 + .4 * vChart.y + .18 * depth (wear/held.ts). Keep the back and the rim dark.
if (gl_FrontFacing && vChart.y > 0. && vShade > .44 + .4 * vChart.y && pixel < .018) {
  int power = int(texelFetch(uBones, ivec2(PHONE_POWER, person), 0).w);
  if (power > 0) {
    vec2 p = (vChart - .5) * vec2(66., 140.);
    float aa = clamp(500. * pixel, .16, 2.4);
    // The top stops below the earpiece. At a distance lose the fine marks before the light itself.
    vec2 edge = abs(p + vec2(0., 2.)) - vec2(27., 58.);
    float on = 1. - smoothstep(3. - aa, 3. + aa, length(max(edge, vec2(0.))));
    float fine = 1. - smoothstep(.003, .008, pixel);
    vec3 glow = vec3(0.);
    if ((power & 255) != 0) {
      // A dark title band over two paragraphs, with a shorter last line apiece.
      float title = smoothstep(37. - aa, 37. + aa, p.y);
      vec3 page = mix(vec3(.029, .033, .036), vec3(.003, .012, .022), title);
      float heading = max(abs(p.x + 7.) - 16., abs(p.y - 47.) - 1.8);
      page += vec3(.024, .028, .032) * (1. - smoothstep(-aa, aa, heading));
      float y = p.y + (p.y < -2. ? 34. : 0.);
      float line = min(abs(y - 25.), abs(y - 17.));
      float ink = min(max(line - 1.2, abs(p.x) - 22.), max(abs(y - 9.) - 1.2, abs(p.x + 6.) - 16.));
      page *= 1. - .78 * fine * (1. - smoothstep(-aa, aa, ink));
      glow += page * (float(power & 255) / 255.);
    }
    if (power >= 256) {
      // The framing marks stay on the glass while the preview moves below them.
      vec2 q = abs(p - vec2(0., 4.));
      float bracket = max(abs(max(q.x, q.y) - 10.) - .8, 5. - min(q.x, q.y));
      float shutter = length(p + vec2(0., 51.));
      float button = min(shutter - 6.2, abs(shutter - 8.7) - .7);
      // A coarse viewfinder tied to the plane of the glass. Project
      // onto the nearest wall of the nave or the front, using the
      // visitor's position and the direction and roll of this phone.
      vec3 lensDir = normalize(vTurn * cross(dy, dx));
      vec3 right_ = normalize(vTurn * (dx * upPage.y - dy * upPage.x));
      vec3 up_ = cross(right_, lensDir);
      vec3 eye_ = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz - (right_ * p.x + up_ * p.y) * .001;
      vec3 ray_ = normalize(lensDir * 54. + right_ * p.x + up_ * (p.y - 4.));
      bool hall = eye_.z < -3.;
      float wall_ = hall ? (ray_.z > 0. ? -9.4 : -25.9) : 0.;
      float range_ = min(19., abs(wall_ - eye_.z) / max(.05, abs(ray_.z)));
      vec3 hit_ = eye_ + ray_ * range_;
      // Bays, bright openings and the loose sprays of flowers on the
      // four piers facing the information desk (plan.ts). Only these
      // large shapes survive at a few dozen pixels across.
      float pier = abs(mod(hit_.x, 17.28) - 8.64);
      float lintel = hall ? 14. : 18.;
      float arch_ = length(vec2(8.64 - pier, max(0., hit_.y - lintel)));
      float opening = (1. - smoothstep(4.3, 5.4, arch_)) * smoothstep(4.3, 5.1, hit_.y);
      float shade_ = .46 + .54 * smoothstep(0., 1.4, abs(pier - 1.6));
      vec3 finder = mix(vec3(.026, .018, .009) * shade_, vec3(.007, .004, .002), opening);
      if (hall) {
        if (ray_.z > 0.) finder += vec3(.035, .039, .043) * opening;
        vec2 flower = vec2(abs(hit_.x) - 8.64, hit_.y - 7.);
        float petal = grainAt(vec3(flower * 6., 1.));
        float cover = 1. - smoothstep(.62, 1.12, length(flower * vec2(1.08, .84)) + .45 * (.54 - petal));
        finder = mix(finder, mix(vec3(.004, .005, .001), vec3(.046, .037, .024), smoothstep(.35, .69, petal)), cover);
      } else {
        finder = mix(finder, vec3(.016, .031, .05), max(smoothstep(27., 30., hit_.y), smoothstep(.0, .15, ray_.z) * smoothstep(-.04, .025, ray_.y)));
      }
      float bars = smoothstep(42. - aa, 42. + aa, q.y);
      vec3 camera = mix(finder, vec3(.0015, .0017, .002), bars);
      camera += vec3(.046, .033, .009) * fine * (1. - smoothstep(-aa, aa, bracket));
      camera += vec3(.051, .054, .055) * (1. - smoothstep(-aa, aa, button));
      glow += camera * (float(power >> 8) / 255.);
    }
    totalEmissiveRadiance += glow * on * (1. - smoothstep(.007, .018, pixel));
  }
}
`;
