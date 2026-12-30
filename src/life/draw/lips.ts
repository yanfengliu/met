/** The lips and cheeks in the portrait's own coordinates. The jaw, its shadow and the painted opening use the same width. */
import { glsl } from './glsl.js';

// One float already travels with the jaw. A height below two metres takes 16 bits at 1/32768 m.
// The last byte gives the width relative to a 52 mm mouth. Both fit exactly in a Float32.
const UNITS = 32768, WIDTH = 200;
export function mouthCode(height: number, width: number): number {
  return 256 * Math.round(height * UNITS) + Math.round(width * WIDTH);
}

// Measured from the centre of the lips in the build pose, in millimetres.
// At rest the smile signal reaches 0.15. A phrase can carry it the rest of the way.
export const CHEEK = { rest: 0.15, peak: 0.85, x: 36, y: 29, radiusX: 22, radiusY: 14, depth: 1.55 } as const;

export const LIPS = glsl`
// Multiply a horizontal distance by x to read it on the 52 mm mouth. y is its height in the build pose.
vec2 lipFrame(float code) {
  return vec2(${WIDTH}. / max(1., mod(code, 256.)), floor(code / 256.) / ${UNITS}.);
}
// Keep the corners together. By 24 mm the two rolls in body/features.ts have almost met.
float partLips(float x) {
  return 1. - smoothstep(13., 24., x);
}
float smileLift(float smile) {
  return smoothstep(${CHEEK.rest}, ${CHEEK.peak}, smile);
}
// With the corners relaxed the speaker can round the lips. The same
// small bulge moves the profile and shadow and turns the reflected light.
// q is in millimetres from the centre, x on the standard width. Return
// the minus gradient across that width and up, then the height.
float pucker(vec4 mood) {
  return smoothstep(.045, .6, mood.y) * (1. - smoothstep(.18, .65, mood.z));
}
vec3 pressedLip(vec2 q) {
  vec2 span = vec2(33., 15.);
  vec2 d = q / span;
  float h = max(0., 1. - dot(d, d));
  return 2.25 * h * vec3(4. * d / span, h);
}
// Height on the raised cheek and minus its gradient. Its facing changes as
// the cheek rounds, even between the fairly widely spaced points of the mesh.
vec3 cheekPad(vec2 q) {
  vec2 radii = vec2(${CHEEK.radiusX}., ${CHEEK.radiusY}.);
  vec2 a = (q - vec2(${CHEEK.x}., ${CHEEK.y}.)) / radii;
  float h = max(0., 1. - dot(a, a));
  return ${CHEEK.depth} * h * vec3(4. * a / radii, h);
}
`;

export const MOUTH = glsl`
    if (drawn && abs(vRest.x) < .034 && vRest.z > .053) {
      // The pigment follows the skin, including the corners. Between the lips the opening darkens with the jaw's travel.
      vec2 mouth = lipFrame(mood.w);
      float x = abs(vRest.x) * 1000., height = (vRest.y - mouth.y) * 1000.;
      float across = x * mouth.x;
      float localY = height - gaze.w * (x * x / 676.) + .65 * exp(-pow(abs(x - 4.) / 5., 2.)) - .32 * exp(-pow(abs(x - 14.) / 6., 2.));
      float soft = .25 + min(2.8, 520. * pixel);
      float press = pucker(mood);
      vec3 pad = pressedLip(vec2(across, height));
      gFacing.xy += press * pad.xy * vec2(sign(vRest.x) * mouth.x, 1.);
      float wide = partLips(across * (1. + .26 * press));
      float lips = smoothstep(.31, .81, tint.g) * (1. - smoothstep(4.4, 9., abs(localY))) * (1. - smoothstep(20., 30., across));
      // Keep a warm lower roll. The upper lip turns away and is less glossy.
      float lower = 1. - smoothstep(-2., .5, localY);
      // Fine grooves spread into the lower roll. Break its highlight
      // into ridges that disappear once a pixel spans a pair of them.
      float lane = vRest.x * (608. + 8.3 * localY) + .39 * mottle;
      float groove = GRAIN(vec3(lane, localY * .172, id), .00166);
      float striae = GRAIN(vec3(1.91 * lane + .38 * groove, localY * .318, id), .00088);
      float furrow = smoothstep(.11, .43, .83 * groove + .53 * striae);
      float red = .12 + .88 * fract(id * .76393);
      vec3 upperTint = mix(vec3(.88, .76, .79), vec3(.85, .59, .66), red);
      vec3 lowerTint = mix(vec3(1.03, .86, .9), vec3(1.04, .69, .78), red);
      c *= mix(vec3(1.), mix(upperTint, lowerTint, lower) * (1. + .12 * striae - .15 * furrow), lips);
      gFacing.xy += lips * vec2(.22 * groove + .19 * striae, .082 * lower - .044 * furrow);
      gOpen *= 1. - lips * (.125 * (1. - lower) + .11 * furrow);
      // The jaw also pulls the lower roll down in the mesh, stretching the gap in the original skin.
      float opening = .48 + 2.04 * mood.y * wide;
      float seam = (1. - smoothstep(opening - soft, opening + soft, abs(localY))) * wide;
      // The upper teeth stay under the lip. The centre pair hang a little
      // lower, with a narrow notch which fades below a pixel.
      float teeth = smoothstep(.28, .78, mood.y) * (1. - .71 * press) * (1. - smoothstep(8.7, 17.6, across));
      float notch = (1. - smoothstep(.05, .63 + soft, min(across, abs(across - 8.1)))) / (1. + soft);
      float tip = -.14 + .41 * notch + .51 * smoothstep(7., 12., across) + .064 * vRest.x * 100.;
      teeth *= smoothstep(tip - soft, tip + soft, localY);
      float tongue = mood.y * (1. - smoothstep(-1.55 - soft, -.40 + soft, localY));
      vec3 dark = mix(vec3(.038, .009, .007), vec3(.146, .046, .035), tongue);
      vec3 insideMouth = mix(dark, vec3(.564, .533, .472) * (1. - .124 * notch - .17 * smoothstep(7., 15., across)), teeth);
      c = mix(c, insideMouth, seam * (.18 + .77 * smoothstep(.04, .56, mood.y)));
      // The closed mouth's crease shaded the enamel twice. The edge faces
      // forward and sees a little more of the room than the root.
      float enamel = teeth * seam;
      gFacing = mix(gFacing, normalize(vec3(28. * vRest.x, -.08, 1.)), enamel);
      gOpen = mix(gOpen, vShade * (.76 - .2 * smoothstep(.15, 2.2, localY)), enamel);
      gFlesh *= 1. - enamel;
      gRough = mix(gRough, .536 - .15 * lower + .047 * groove + .136 * furrow - .049 * enamel, max(lips, seam));
    }
`;
