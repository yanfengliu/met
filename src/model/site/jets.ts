/**
 * How the fountains' 48 jets run: how high each rises at a moment, and the arc its water takes. A nozzle throws its water inward at about 55 degrees, a hard push a
 * little steeper, so a tall jet lands near the middle and a low one at its own foot (Hałun 2023, docs/research/exterior-images.md #5: with its camera solved,
 * five single jets leave at a rise over run of 1.3 to 1.6, the tallest at 1.8 to 2.2). In that photograph some two fifths of the ring stand up, lower in their
 * middle than toward their two ends, and the rest only bubble over their lips; that swell goes slowly round, and at second 0, the still picture, it stands where
 * the photograph has it. The heights are read off it too, and the pace: the water of the two jets the swell is just leaving flies on nearly level for two metres,
 * since what is far out was pushed harder than what follows it, by a metre of height for each second between them. No two jets are pushed quite alike, and no push holds
 * still: each has a share of its own and a slow and a quick tremble. The same rule in the shaders' own words: JETS_GLSL.
 */
import { FOUNTAIN_JETS } from '../frame.js';

/**
 * The jets' feet stand on a ring of this radius, metres. Solving Hałun 2023's camera from the building and 24 corners of the nozzles together puts the nozzles'
 * outer ends 5.9 to 6.1 m from the middle; the water leaves them a quarter of their length further in.
 */
export const NOZZLE_RADIUS = 5.9;
/** Rise over run where the water leaves a nozzle: that of the least push, and what each metre of height adds. */
const SLOPE = 1.45;
const STEEPER = 0.25;
/** The lowest and the highest the swell pushes a jet, metres above its nozzle: with what is each jet's own, the tallest reach the photograph's 3.1 m, and land short of the middle. */
// The weakest push must still clear 24 cm of open bronze channel before it stirs the film on the granite.
const JET_LOW = 0.16;
const JET_FULL = 2.84;
/** How much one jet's push differs from the next, how much more among the low ones, and how far it trembles, slowly and quickly, as shares of its height. */
const OWN = 0.045;
const LOW_OWN = 0.29;
const SWAY = 0.03;
const SHAKE = 0.02;
/** The highest any jet rises. */
export const JET_HIGH = JET_FULL * (1 + OWN + SWAY + SHAKE);
/** Where the middle of the swell stands at second 0, radians, and how fast it turns. The fountain's angles run from +X toward −Z. */
const MIDDLE = -2.5;
const TURN = -0.16;
/** The swell round the ring: the cosines of the angles from its middle where it has died away and from where on it is full, and how much it sags in the middle. */
const ENDS = -0.05;
const STANDS = 0.62;
const SAG = 0.42;
export const G = 9.81;

/**
 * Seconds for the spray shaders. A long-running clock loses the fractions of a second between guesses at the landing.
 * In 100π seconds the swell makes eight turns, the sway 85 and the shake 205. Centre that period on zero for more precision.
 */
const PERIOD = 100 * Math.PI;
export const jetTime = (seconds: number): number => seconds - PERIOD * Math.round(seconds / PERIOD);
/** Jet k's angle round the ring. */
export const jetAngle = (k: number): number => (2 * Math.PI * (k + 0.5)) / FOUNTAIN_JETS;

/** How high the jet at angle `a` rises when it is pushed at `seconds`. */
export function jetHeight(a: number, seconds: number): number {
  const near = Math.cos(a - MIDDLE - TURN * seconds);
  const x = Math.min(1, Math.max(0, (near - ENDS) / (STANDS - ENDS)));
  const swell = x * x * (3 - 2 * x);
  const own = 1 + (OWN + LOW_OWN * (1 - swell)) * Math.sin(17 * a + 0.6) + SWAY * Math.sin(1.7 * seconds + 23 * a) + SHAKE * Math.sin(4.1 * seconds + 57 * a);
  return own * (JET_LOW + (JET_FULL - JET_LOW) * swell * (1 - SAG * near ** 8));
}

/** Where the water of a jet that rises `height` is `age` seconds after it left the nozzle: metres out from the fountain's middle, and up from the nozzle. */
export function jetAt(height: number, age: number): readonly [out: number, up: number] {
  const push = Math.sqrt(2 * G * height);
  return [NOZZLE_RADIUS - (push / (SLOPE + STEEPER * height)) * age, push * age - (G / 2) * age * age];
}

/** How long that water flies until it is `below` metres under its nozzle. */
export const jetFlight = (height: number, below: number): number => (Math.sqrt(2 * G * height) + Math.sqrt(2 * G * (height + below))) / G;

/** How long the water flew that lands at `seconds`, `below` metres under the nozzle of the jet at angle `a`: it was pushed as the jet was then. */
export function jetLanded(a: number, seconds: number, below: number): number {
  let flight = jetFlight(jetHeight(a, seconds), below);
  // The jet can be rising or dying away fast enough for four guesses to leave the stream above the pool.
  // Use the change in two successive corrections to estimate the remaining one (Aitken's delta-squared process).
  // If the guesses have nearly stopped converging, rounding can overwhelm that estimate. Keep the last guess then.
  for (let k = 0; k < 2; k += 1) {
    const next = jetFlight(jetHeight(a, seconds - flight), below);
    const last = jetFlight(jetHeight(a, seconds - next), below);
    const first = next - flight;
    const second = last - next;
    flight = Math.abs(second) < 0.8 * Math.abs(first) ? next + (first * second) / (first - second) : last;
  }
  return flight;
}

export const JETS_GLSL = /* glsl */ `
#define JET_STEP ${((2 * Math.PI) / FOUNTAIN_JETS).toFixed(6)}
float jetHeight(float a, float t) {
  float near = cos(a - (${MIDDLE.toFixed(3)}) - (${TURN.toFixed(2)}) * t);
  float swell = smoothstep(${ENDS.toFixed(3)}, ${STANDS.toFixed(3)}, near);
  float own = 1. + (${OWN.toFixed(3)} + ${LOW_OWN.toFixed(3)} * (1. - swell)) * sin(17. * a + .6) + ${SWAY.toFixed(3)} * sin(1.7 * t + 23. * a) + ${SHAKE.toFixed(3)} * sin(4.1 * t + 57. * a);
  near *= near;
  near *= near;
  return own * (${JET_LOW.toFixed(3)} + ${(JET_FULL - JET_LOW).toFixed(3)} * swell * (1. - ${SAG.toFixed(3)} * near * near));
}
/** How fast water that rises "height" flies inward, metres a second. */
float jetInward(float height) {
  return sqrt(${(2 * G).toFixed(2)} * height) / (${SLOPE.toFixed(3)} + ${STEEPER.toFixed(3)} * height);
}
vec2 jetAt(float height, float age) {
  float push = sqrt(${(2 * G).toFixed(2)} * height);
  return vec2(${NOZZLE_RADIUS.toFixed(2)} - jetInward(height) * age, push * age - ${(G / 2).toFixed(3)} * age * age);
}
float jetFlight(float height, float below) {
  return (sqrt(${(2 * G).toFixed(2)} * height) + sqrt(${(2 * G).toFixed(2)} * (height + below))) / ${G.toFixed(2)};
}
float jetLanded(float a, float t, float below) {
  float flight = jetFlight(jetHeight(a, t), below);
  for (int k = 0; k < 2; k++) {
    float next = jetFlight(jetHeight(a, t - flight), below);
    float last = jetFlight(jetHeight(a, t - next), below);
    float first = next - flight;
    float second = last - next;
    flight = abs(second) < .8 * abs(first) ? next + first * second / (first - second) : last;
  }
  return flight;
}
`;
