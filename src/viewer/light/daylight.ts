/**
 * The day: how much light the sun and the sky send, and from where. One unit of light is 10,000 lux (of radiance, 10,000 candela a square metre), so a
 * white wall square to the sun sends about 3 units. The page's sun, its sky, the traced field and the visitor's eye all read these numbers.
 * Figures for a bright late morning in spring with the sun 46 degrees up, after the CIE's clear sky (general sky type 12) and usual daylight tables: about 90,000 lux
 * square to the sun and 21,000 from the blue sky on level ground: air with some moisture in it, as over a city by the sea (the clearest gives 15,000, a sky with
 * broken cloud over 30,000). With it, against the sunlit wall, the blue over the front is as bright as in a photograph of a June noon (exterior-images.md #18).
 * Fair-weather clouds and a high veil hide an eighth of the light the sky sends down: read off the sky as it is drawn (./clouds.ts).
 * This module imports nothing, so the bake's workers can load it as it is.
 */

export type Colour = readonly [number, number, number];

/** The sun's light on a surface square to it, linear RGB: warm against the sky's blue, the two together near white on level ground. */
export const SUN_LIGHT: Colour = [9.55, 8.86, 7.75];
/** The blue sky's light on level ground. */
const SKY_ON_GROUND = 2.1;
/** How much of the sky the clouds cover, weighed as level ground sees it, and the mean light they send: both summed over the picture ./clouds.ts paints. */
export const CLOUD_COVER = 0.12;
export const CLOUD_LIGHT: Colour = [1.66, 1.63, 1.61];
/** What the ground past the model sends back of the light on it: streets, roofs and trees together. */
export const GROUND_ALBEDO: Colour = [0.2, 0.2, 0.17];

/** The sky's two ends as a photograph shows them, which is how it is drawn: a camera deepens a blue. */
const DRAWN = { zenith: [0.12, 0.465, 1], horizon: [0.66, 0.845, 1] } as const;
/**
 * The same as light falls from them. No sky's light has less red than .65 of its green; a clear one sends level ground light like a 10,500 K lamp's, so that shade is cool and not blue.
 */
const FALLING = { zenith: [0.36, 0.55, 1], horizon: [0.79, 0.92, 1] } as const;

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

/** A clear sky's radiance at height `y` with the clouds before it as an even veil. */
function veiled(clear: Colour, y: number): [number, number, number] {
  const cover = CLOUD_COVER * Math.min(1, Math.max(0, y) * 6);
  return [clear[0] + (CLOUD_LIGHT[0] - clear[0]) * cover, clear[1] + (CLOUD_LIGHT[1] - clear[1]) * cover, clear[2] + (CLOUD_LIGHT[2] - clear[2]) * cover];
}

/** The clear sky for a sun toward `sun` (a unit vector). */
export class ClearSky {
  private readonly sun: Colour;
  private readonly zenith: number;

  constructor(sun: Colour) {
    this.sun = sun;
    this.zenith = zenithFor(sun[1]);
  }

  /** The blue sky's radiance from a direction at or above the horizon as it is drawn, without clouds or the sun's disc. */
  blue(x: number, y: number, z: number): [number, number, number] {
    return this.clear(x, y, z, DRAWN);
  }

  private clear(x: number, y: number, z: number, { zenith, horizon }: typeof DRAWN | typeof FALLING): [number, number, number] {
    // A direction can come a rounding step over unit length; a power of a negative number has no value.
    const up = Math.min(1, Math.max(y, 0));
    const toSun = Math.min(1, x * this.sun[0] + y * this.sun[1] + z * this.sun[2]);
    // The lowest few degrees look through the city's own haze, which dims them.
    const light = this.zenith * relativeLuminance(up, toSun, this.sun[1]) * (1 - 0.3 * Math.exp(-up / 0.09));
    // Paler toward the horizon and round the sun.
    const pale = Math.min(1, (1 - up) ** 3.1 + 0.55 * Math.max(0, toSun) ** 9);
    const colour: Colour = [zenith[0] + (horizon[0] - zenith[0]) * pale, zenith[1] + (horizon[1] - zenith[1]) * pale, zenith[2] + (horizon[2] - zenith[2]) * pale];
    const scale = light / luminance(colour);
    return [colour[0] * scale, colour[1] * scale, colour[2] * scale];
  }

  /** The sky's mean radiance from a direction, clouds taken as an even veil: what surfaces gather, whichever clouds are drawn. */
  mean(x: number, y: number, z: number): [number, number, number] {
    return veiled(this.clear(x, y, z, FALLING), y);
  }

  /** The same as it is drawn, for haze that has to meet the sky. */
  drawn(x: number, y: number, z: number): [number, number, number] {
    return veiled(this.blue(x, y, z), y);
  }

  /** All the light on open level ground: the sun's and the mean sky's. */
  onGround(): [number, number, number] {
    const sky = this.fromAbove((x, y, z) => this.mean(x, y, z));
    return [sky[0] + SUN_LIGHT[0] * this.sun[1], sky[1] + SUN_LIGHT[1] * this.sun[1], sky[2] + SUN_LIGHT[2] * this.sun[1]];
  }

  /** The sky's light on level ground over what it would be if it fell in the colours it is drawn in. */
  overDrawn(): [number, number, number] {
    const [falls, drawn] = [this.fromAbove((x, y, z) => this.mean(x, y, z)), this.fromAbove((x, y, z) => this.drawn(x, y, z))];
    return [falls[0] / drawn[0], falls[1] / drawn[1], falls[2] / drawn[2]];
  }

  /** What a sky of this radiance lays on level ground. */
  private fromAbove(radiance: (x: number, y: number, z: number) => Colour): [number, number, number] {
    const rows = 32;
    const turns = 48;
    const sum: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < rows; i += 1) {
      const up = Math.sqrt((i + 0.5) / rows);
      const side = Math.sqrt(1 - up * up);
      for (let j = 0; j < turns; j += 1) {
        const a = (2 * Math.PI * (j + 0.5)) / turns;
        const c = radiance(side * Math.cos(a), up, side * Math.sin(a));
        sum[0] += c[0];
        sum[1] += c[1];
        sum[2] += c[2];
      }
    }
    const share = Math.PI / (rows * turns);
    return [sum[0] * share, sum[1] * share, sum[2] * share];
  }
}
