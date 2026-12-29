/**
 * The creases of the three banners: long folds strung between the corners that the cords pull at, and a field of level wrinkles under each painting's head.
 * Evidence: Schneider 2019 (front-axis, zoomed), crease by crease. On the red cloth one swag hangs from corner to corner 0.3 m deep, with a second fold under its
 * north half, a flatter swag crosses the middle, and short ones run in from the lower corners; each is a pale line over a dark one, 0.15 m wide. The
 * paintings have two sharp folds from an upper corner and thin level wrinkles 0.2 m apart below the head. The marks a cloth keeps from lying folded, level and 1.2 m
 * apart, are Epicgenius 2023's (frame 45); the short puckers at the red one's foot PerpetualTraveler 2022's (entrance-up).
 */
import { Vector4 } from 'three';

import { CENTRE_CLOTH, SIDE_CLOTH } from './banner-works.js';

/**
 * A fold as a ridge on the cloth, metres from its lower left corner: [x, y] where it starts, its direction in degrees and its reach, how it bends (1/m), its
 * half-width there and how much it widens each metre, and its height. One that widens runs out from a tie; one that does not is a swag, slung from both sides about its middle.
 */
type Fold = readonly [x: number, y: number, degrees: number, reach: number, bend: number, half: number, widen: number, height: number];
/** Every cloth has as many, for the shader's loop. */
export const FOLDS = 13;
const { w: SW, h: SH } = SIDE_CLOTH;
const { h: CH } = CENTRE_CLOTH;
const folds: readonly (readonly Fold[])[] = [
  [
    // Schneider 2019 and PerpetualTraveler 2022. The upper fold crosses the tall strokes, the middle one crosses the next line.
    // Let the creases from the lower eyelets die away before they reach the lettering.
    [3.84, 1.532, 0.75, 5.9, 0.023, 0.065, -0.0075, 0.043], [7.6, 1.87, 198.4, 3.6, -0.045, 0.022, 0.021, 0.026],
    [4.14, 0.79, 2.5, 4.4, 0.0145, 0.056, -0.006, 0.034], [7.55, 1.11, 200, 2.4, -0.041, 0.024, 0.018, 0.019],
    [7.5, 0.48, 189, 2, -0.005, 0.022, 0.016, 0.016], [7.5, 0.29, 185, 1.3, 0, 0.02, 0.014, 0.013],
    [0.08, 0.65, -8, 3.26, 0.0105, 0.024, 0.019, 0.028], [0.08, 0.48, -11.5, 2.4, 0.006, 0.022, 0.018, 0.019], [0.08, 0.32, -10.6, 1.32, 0, 0.02, 0.012, 0.012],
    [0.08, CH - 0.07, -7, 3.4, 0.02, 0.022, 0.014, 0.02],
    [0.5, 0.36, -34, 0.95, 0, 0.018, 0.012, 0.01], [0.95, 0.3, -30, 0.95, 0, 0.018, 0.012, 0.01], [6.6, 0.26, 208, 0.9, 0, 0.018, 0.012, 0.009],
  ],
  [
    [0.08, SH - 0.06, -10.5, 5.2, 0.014, 0.026, 0.022, 0.04], [0.08, SH - 0.1, -25, 3.4, 0.04, 0.026, 0.026, 0.03], [0.08, SH - 0.2, -47, 2.6, 0.05, 0.026, 0.03, 0.018],
    [SW - 0.08, SH - 0.06, 188, 5, -0.014, 0.026, 0.022, 0.036], [SW - 0.08, SH - 0.1, 203, 3.6, -0.036, 0.026, 0.026, 0.03], [SW - 0.08, SH - 0.2, 224, 2.6, -0.05, 0.026, 0.03, 0.018],
    [0.08, 0.1, 9, 3.6, -0.02, 0.026, 0.026, 0.022], [SW - 0.08, 0.1, 168, 3.9, 0.02, 0.026, 0.026, 0.022],
    [SW * 0.5, SH - 0.62, 1, 5, 0.026, 0.1, -0.012, 0.03], [SW * 0.55, SH * 0.72, -1, 4.4, 0.022, 0.15, -0.012, 0.032], [SW * 0.45, SH * 0.52, 1, 4.2, 0.018, 0.17, -0.012, 0.028], [SW * 0.52, SH * 0.3, 0, 4, 0.014, 0.17, -0.012, 0.024],
    [SW * 0.4, SH * 0.13, 1, 3, 0.008, 0.12, -0.01, 0.014],
  ],
  [
    [SW - 0.08, SH - 0.05, 189.9, 5.4, -0.012, 0.026, 0.022, 0.04], [SW - 0.08, SH - 0.09, 202, 4.4, -0.016, 0.026, 0.028, 0.044], [SW - 0.08, SH - 0.2, 226, 2.7, -0.05, 0.026, 0.03, 0.02],
    [0.08, SH - 0.06, -9.7, 4, 0.016, 0.026, 0.022, 0.034], [0.08, SH - 0.1, -27, 3, 0.05, 0.026, 0.026, 0.024],
    [0.08, 0.1, 12, 3.8, -0.026, 0.026, 0.026, 0.022], [SW - 0.08, 0.1, 171, 3.4, 0.02, 0.026, 0.026, 0.02],
    [SW * 0.46, SH - 0.7, -1, 5, 0.026, 0.11, -0.012, 0.03], [SW * 0.44, SH * 0.66, 1, 4.4, 0.02, 0.15, -0.012, 0.03], [SW * 0.54, SH * 0.45, -1, 4.2, 0.018, 0.17, -0.012, 0.027], [SW * 0.47, SH * 0.24, 1, 3.8, 0.012, 0.16, -0.012, 0.02],
    [SW * 0.3, SH * 0.55, -3, 2.4, 0.01, 0.06, -0.006, 0.01], [SW * 0.7, SH * 0.36, 3, 2.4, 0.01, 0.06, -0.006, 0.01],
  ],
];
/** Each cloth's field of level wrinkles: its middle, how far it spreads each way, then the wrinkles' pitch, how they sag (1/m) and their height, metres. */
const wrinkles: readonly (readonly [x: number, y: number, across: number, up: number, pitch: number, sag: number, height: number])[] = [
  [3.9, 1.1, 2.6, 0.5, 0.16, 0.016, 0.0016], [3.6, SH - 0.85, 3, 0.75, 0.21, 0.022, 0.0042], [3, SH - 1.6, 2.4, 1, 0.23, 0.018, 0.0036],
];

export const foldUniform = folds.flatMap((cloth) => {
  if (cloth.length !== FOLDS) throw new Error(`A banner has ${String(cloth.length)} folds; the shader reads ${String(FOLDS)} from each.`);
  return cloth.flatMap(([x, y, degrees, reach, bend, half, widen, height]) => {
    const a = (degrees * Math.PI) / 180;
    return [new Vector4(x, y, reach * Math.cos(a), reach * Math.sin(a)), new Vector4(bend, half, widen, height)];
  });
});
const n = (x: number): string => x.toFixed(4);
const table = (rows: readonly (readonly number[])[]): string => `vec4[3](${rows.map((r) => `vec4(${r.map(n).join(', ')})`).join(', ')})`;

/**
 * From a place m on the cloth `which`, how far its folds lift it (`lift`, metres) and their `slope`. The cloth hangs in a plane of constant z, so x and y are
 * the world's. A fold narrower than a pixel fades out.
 */
export const foldsGlsl = /* glsl */ `
  vec2 slope = vec2(0.);
  float lift = 0.;
  // The same slack that gathers in short wrinkles also bends the long folds a little and lets them die away unevenly.
  vec2 loose = texture(finishGrain, m * vec2(.09, .31)).rb - .5;
  float slack = texture(finishGrain, vec2(m.x * .045, m.y * .09) + .37 * float(which)).r - .5;
  float pull = clamp(.84 + 1.6 * loose.x, .38, 1.2);
  for (int i = 0; i < ${String(FOLDS)}; i++) {
    int f = 2 * (which * ${String(FOLDS)} + i);
    vec4 a = bannerFolds[f], b = bannerFolds[f + 1];
    float reach = length(a.zw);
    vec2 along = a.zw / reach, off = vec2(-along.y, along.x), q = m - a.xy;
    float r = dot(q, along), d = dot(q, off) - b.x * r * r + .083 * slack;
    float wide = max(b.y + b.z * abs(r), .02), u = d / wide;
    float swell = 1. - smoothstep(.42 * reach, reach, abs(r));
    if (b.z > 0.) swell *= smoothstep(0., .12 * reach, r);
    float rise = b.w * pull * swell * exp(-u * u) * (1. - smoothstep(.4, 1.3, grainSize / wide));
    lift += rise;
    slope -= (off - 2. * b.x * r * along) * 2. * u / wide * rise;
  }
  const vec4 fieldAt[3] = ${table(wrinkles.map((w) => w.slice(0, 4)))};
  const vec4 fieldOf[3] = ${table(wrinkles.map((w) => [...w.slice(4), 0]))};
  vec4 where = fieldAt[which], sort = fieldOf[which];
  vec2 from = m - where.xy;
  // They run together and part again, and lie flat in places.
  float wave = 6.2832 / sort.x, level = (from.y - sort.y * from.x * from.x) * wave + 14. * slack;
  float shown = exp(-dot(from / where.zw, from / where.zw)) * (1. - smoothstep(.15, .4, grainSize / sort.x)) * clamp(.7 + 4. * loose.x, 0., 1.6);
  slope.y += sort.z * wave * shown * (cos(level) + .5 * cos(2.3 * level + 1.));
  // The marks of its folding, a sharp ridge each.
  float mark = which == 0 ? 1. : (fract(m.y / 1.19 + .3) - .5) * 1.19 - .012 * sin(m.x * 1.3);
  slope.y -= sign(mark) * .13 * exp(-abs(mark) / .02) * (1. - smoothstep(.006, .03, grainSize)) * (.6 + loose.y);
`;
