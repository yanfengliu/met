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
// Height on the raised cheek and minus its gradient. Its facing changes as
// the cheek rounds, even between the fairly widely spaced points of the mesh.
vec3 cheekPad(vec2 q) {
  vec2 radii = vec2(${CHEEK.radiusX}., ${CHEEK.radiusY}.);
  vec2 a = (q - vec2(${CHEEK.x}., ${CHEEK.y}.)) / radii;
  float h = max(0., 1. - dot(a, a));
  return ${CHEEK.depth} * h * vec3(4. * a / radii, h);
}
`;
