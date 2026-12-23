/**
 * The day: how much light the sun and the sky send, and from where. One unit of light is 10,000 lux (of radiance, 10,000 candela a square metre), so a
 * white wall square to the sun sends about 3 units. The page's sun, its sky, the traced field and the visitor's eye all read these numbers.
 * Figures for a clear late morning in spring with the sun 46 degrees up, after the CIE's clear sky (general sky type 12) and usual daylight tables: about 90,000 lux
 * square to the sun, 15,000 from the blue sky on level ground, and fair-weather clouds over about a quarter of the sky, near white where the sun is on them.
 * This module imports nothing, so the bake's workers can load it as it is.
 */

export type Colour = readonly [number, number, number];

/** The sun's light on a surface square to it, linear RGB: warm against the sky's blue, the two together near white on level ground. */
export const SUN_LIGHT: Colour = [9.55, 8.86, 7.75];
/** The blue sky's light on level ground. */
const SKY_ON_GROUND = 1.55;
/** How much of the sky the clouds cover, and the mean light they send. */
export const CLOUD_COVER = 0.24;
export const CLOUD_LIGHT: Colour = [1.62, 1.68, 1.78];
/** What the ground past the model sends back of the light on it: streets, roofs and trees together. */
export const GROUND_ALBEDO: Colour = [0.2, 0.2, 0.17];

const ZENITH: Colour = [0.19, 0.46, 1];
const HORIZON: Colour = [0.74, 0.9, 1];

const luminance = (c: Colour): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** CIE general sky type 12, over its value at the zenith: up is the direction's height (its sine), toSun the cosine of its angle to the sun. */
function relativeLuminance(up: number, toSun: number, sunUp: number): number {
  const gradation = (u: number): number => 1 - Math.exp(-0.32 / Math.max(u, 0.02));
  const scatter = (cosine: number): number => 1 + 10 * (Math.exp(-3 * Math.acos(Math.min(1, Math.max(-1, cosine)))) - Math.exp((-3 * Math.PI) / 2)) + 0.45 * cosine * cosine;
  return (gradation(up) * scatter(toSun)) / (gradation(1) * scatter(sunUp));
}

/** The zenith's luminance that makes the sky send SKY_ON_GROUND to level ground, for the sun at height `sunUp`; found once by summing over the sky. */
function zenithFor(sunUp: number): number {
  let sum = 0;
  const rows = 48;
  const turns = 96;
  const sunSide = Math.sqrt(1 - sunUp * sunUp);
  for (let i = 0; i < rows; i += 1) {
    // Even steps in the square of the height weigh each strip by the light it lays on level ground.
    const up = Math.sqrt((i + 0.5) / rows);
    const side = Math.sqrt(1 - up * up);
    for (let j = 0; j < turns; j += 1) sum += relativeLuminance(up, up * sunUp + side * sunSide * Math.cos((2 * Math.PI * (j + 0.5)) / turns), sunUp);
  }
  return SKY_ON_GROUND / ((Math.PI * sum) / (rows * turns));
}

/** The clear sky for a sun toward `sun` (a unit vector). */
export class ClearSky {
  private readonly sun: Colour;
  private readonly zenith: number;

  constructor(sun: Colour) {
    this.sun = sun;
    this.zenith = zenithFor(sun[1]);
  }

  /** The blue sky's radiance from a direction at or above the horizon, without clouds or the sun's disc. */
  blue(x: number, y: number, z: number): [number, number, number] {
    // A direction can come a rounding step over unit length; a power of a negative number has no value.
    const up = Math.min(1, Math.max(y, 0));
    const toSun = Math.min(1, x * this.sun[0] + y * this.sun[1] + z * this.sun[2]);
    const light = this.zenith * relativeLuminance(up, toSun, this.sun[1]);
    // Paler toward the horizon and round the sun.
    const pale = Math.min(1, (1 - up) ** 2.6 + 0.55 * Math.max(0, toSun) ** 9);
    const colour: Colour = [ZENITH[0] + (HORIZON[0] - ZENITH[0]) * pale, ZENITH[1] + (HORIZON[1] - ZENITH[1]) * pale, ZENITH[2] + (HORIZON[2] - ZENITH[2]) * pale];
    const scale = light / luminance(colour);
    return [colour[0] * scale, colour[1] * scale, colour[2] * scale];
  }

  /** The sky's mean radiance from a direction, clouds taken as an even veil: what surfaces gather, whichever clouds are drawn. */
  mean(x: number, y: number, z: number): [number, number, number] {
    const clear = this.blue(x, y, z);
    const cover = CLOUD_COVER * Math.min(1, Math.max(0, y) * 6);
    return [clear[0] + (CLOUD_LIGHT[0] - clear[0]) * cover, clear[1] + (CLOUD_LIGHT[1] - clear[1]) * cover, clear[2] + (CLOUD_LIGHT[2] - clear[2]) * cover];
  }

  /** All the light on open level ground: the sun's and the mean sky's. */
  onGround(): [number, number, number] {
    const rows = 32;
    const turns = 48;
    const sum: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < rows; i += 1) {
      const up = Math.sqrt((i + 0.5) / rows);
      const side = Math.sqrt(1 - up * up);
      for (let j = 0; j < turns; j += 1) {
        const a = (2 * Math.PI * (j + 0.5)) / turns;
        const c = this.mean(side * Math.cos(a), up, side * Math.sin(a));
        sum[0] += c[0];
        sum[1] += c[1];
        sum[2] += c[2];
      }
    }
    const share = Math.PI / (rows * turns);
    return [sum[0] * share + SUN_LIGHT[0] * this.sun[1], sum[1] * share + SUN_LIGHT[1] * this.sun[1], sum[2] * share + SUN_LIGHT[2] * this.sun[1]];
  }
}
