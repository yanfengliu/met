/**
 * The display curve: scene light, already multiplied by the exposure, to what the screen shows, once and in linear light. The brightest channel goes through a
 * filmic curve (after Lottes, "Advanced Techniques and Optimization of HDR Color Pipelines", GDC 2016) and the other two keep their share of it, so a
 * colour stays its own hue as it brightens and only pales near white. The shader text and the function here share their constants.
 */

/** Contrast, and the shoulder's softness. */
const CONTRAST = 1.32;
const SHOULDER = 0.985;
/** The light that shows as white. */
const WHITE = 9;
/** Middle grey in, and what it shows as. */
const GREY_IN = 0.18;
const GREY_OUT = 0.2;
/** How soon a bright colour pales, and how much of its colour a middling one keeps over a plain curve. */
const PALE = 3.4;
const SATURATION = 1.06;
const SPREAD = 1.7;

const a = CONTRAST;
const d = SHOULDER;
const b = (-(GREY_IN ** a) + WHITE ** a * GREY_OUT) / ((WHITE ** (a * d) - GREY_IN ** (a * d)) * GREY_OUT);
const c = (WHITE ** (a * d) * GREY_IN ** a - WHITE ** a * GREY_IN ** (a * d) * GREY_OUT) / ((WHITE ** (a * d) - GREY_IN ** (a * d)) * GREY_OUT);

/** The curve for one channel, 0 to 1. */
export function curve(x: number): number {
  const v = Math.min(WHITE, Math.max(0, x));
  return Math.min(1, v ** a / (v ** (a * d) * b + c));
}

/** The light that shows as `shown` (0 to 1): the curve run backward, by halving. */
export function uncurve(shown: number): number {
  let low = 0;
  let high = WHITE;
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2;
    if (curve(mid) < shown) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** What the screen shows for linear light `rgb`, in linear display light. */
export function film(rgb: readonly [number, number, number]): [number, number, number] {
  const peak = Math.max(1e-6, rgb[0], rgb[1], rgb[2]);
  const shown = curve(peak);
  const pale = shown ** PALE;
  return rgb.map((v) => {
    const share = Math.max(0, v / peak) ** (SATURATION / SPREAD);
    return shown * (share + (1 - share) * pale) ** SPREAD;
  }) as [number, number, number];
}

/** Exposed light over KNEE is squeezed toward KNEE + SPAN while the samples of a pixel are averaged; see `squeeze`. */
const KNEE = 1;
const SPAN = 3;

/**
 * What a sample of `peak` (its brightest channel, exposed) counts as while the four samples of a pixel are averaged. One sample of a sky thirty times as bright as the
 * screen's white would drown three of the dark bar in front of it, and the bar's edge would show as steps. Below the knee light adds up as light.
 */
export function squeeze(peak: number): number {
  const over = peak - KNEE;
  return over > 0 ? KNEE + over / (1 + over / SPAN) : peak;
}

/** The reverse of `squeeze`. */
export function release(peak: number): number {
  const over = peak - KNEE;
  return over > 0 ? KNEE + over / Math.max(0.02, 1 - over / SPAN) : peak;
}

const n = (v: number): string => v.toFixed(6);

/** GLSL for both, on light times an exposure; at exposure 0 they leave the light alone. */
export const squeezeShader = /* glsl */ `
  vec3 squeezeLight(vec3 light, float exposure) {
    float over = exposure * max(light.r, max(light.g, light.b)) - ${n(KNEE)};
    return over > 0. ? light * (${n(KNEE)} + over / (1. + over / ${n(SPAN)})) / (${n(KNEE)} + over) : light;
  }
  vec3 releaseLight(vec3 light, float exposure) {
    float over = exposure * max(light.r, max(light.g, light.b)) - ${n(KNEE)};
    return over > 0. ? light * (${n(KNEE)} + over / max(.02, 1. - over / ${n(SPAN)})) / (${n(KNEE)} + over) : light;
  }
`;

/** GLSL for `film`, given linear light times the exposure. */
export const filmShader = /* glsl */ `
  vec3 filmCurve(vec3 light) {
    float peak = max(1e-6, max(light.r, max(light.g, light.b)));
    vec3 share = pow(max(light, 0.) / peak, vec3(${n(SATURATION / SPREAD)}));
    float x = min(peak, ${n(WHITE)});
    float shown = min(1., pow(x, ${n(a)}) / (pow(x, ${n(a * d)}) * ${n(b)} + ${n(c)}));
    return shown * pow(mix(share, vec3(1.), pow(shown, ${n(PALE)})), vec3(${n(SPREAD)}));
  }
`;
