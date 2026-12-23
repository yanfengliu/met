/**
 * How the fountains' 48 jets run: how high each rises at a moment, and the arc its water takes. Every jet leaves its trough at one steep angle and only its
 * push changes, so a tall one lands near the middle and a low one at its own foot, as Hałun 2023 shows (docs/research/exterior-images.md #5). Two swells go slowly
 * round the ring; at second 0, the still picture, the tall jets stand toward the avenue and frame the steps, as in that photograph. The heights are read off it
 * against the people beside it (E); the swells' pace is a choice. The same rule in the shaders' own words: JETS_GLSL.
 */
import { FOUNTAIN_JETS } from '../frame.js';

/** The troughs stand on a ring of this radius, metres (Hałun 2023, E). */
export const NOZZLE_RADIUS = 5.75;
/** Rise over run where the water leaves a trough. */
const SLOPE = 3;
/** The lowest and the highest a jet rises, metres above its trough. */
const JET_LOW = 0.28;
export const JET_HIGH = 3.1;
/** Where the two swells stand at second 0, radians, and how fast they turn. The fountain's angles run from +X toward −Z. */
const FIRST = -2.156;
const SECOND = -4.186;
const TURN = 0.3;
const G = 9.81;
/** Jet k's angle round the ring. */
export const jetAngle = (k: number): number => (2 * Math.PI * (k + 0.5)) / FOUNTAIN_JETS;

/** How high the jet at angle `a` rises when it is pushed at `seconds`. */
export function jetHeight(a: number, seconds: number): number {
  const one = (0.5 + 0.5 * Math.cos(a - FIRST - TURN * seconds)) ** 6;
  const two = (0.5 + 0.5 * Math.cos(a - SECOND - TURN * seconds)) ** 8;
  return JET_LOW + (JET_HIGH - JET_LOW) * Math.min(1, one + 0.55 * two);
}

/** Where the water of a jet that rises `height` is `age` seconds after it left the trough: metres out from the fountain's middle, and up from the trough. */
export function jetAt(height: number, age: number): readonly [out: number, up: number] {
  const push = Math.sqrt(2 * G * height);
  return [NOZZLE_RADIUS - (push / SLOPE) * age, push * age - (G / 2) * age * age];
}

/** How long that water flies until it is `below` metres under its trough. */
export const jetFlight = (height: number, below: number): number => (Math.sqrt(2 * G * height) + Math.sqrt(2 * G * (height + below))) / G;

export const JETS_GLSL = /* glsl */ `
#define JET_STEP ${((2 * Math.PI) / FOUNTAIN_JETS).toFixed(6)}
float jetHeight(float a, float t) {
  float one = .5 + .5 * cos(a - ${FIRST.toFixed(3)} - ${TURN.toFixed(2)} * t);
  float two = .5 + .5 * cos(a - ${SECOND.toFixed(3)} - ${TURN.toFixed(2)} * t);
  one *= one * one;
  two *= two;
  two *= two;
  return ${JET_LOW.toFixed(2)} + ${(JET_HIGH - JET_LOW).toFixed(2)} * min(1., one * one + .55 * two * two);
}
vec2 jetAt(float height, float age) {
  float push = sqrt(${(2 * G).toFixed(2)} * height);
  return vec2(${NOZZLE_RADIUS.toFixed(2)} - push / ${SLOPE.toFixed(1)} * age, push * age - ${(G / 2).toFixed(3)} * age * age);
}
float jetFlight(float height, float below) {
  return (sqrt(${(2 * G).toFixed(2)} * height) + sqrt(${(2 * G).toFixed(2)} * (height + below))) / ${G.toFixed(2)};
}
`;
