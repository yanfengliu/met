/**
 * The tones the park's crowns come in: what each sends back of white light on the whole, linear. They were read from sixty crowns of the architects'
 * photograph from the air (docs/research/exterior-images.md #74) in late April, each as a share of the pale roof deck in the same sun, and set so that the
 * page's crowns stand in the same shares to the same deck (docs/research/surroundings.md [K5]).
 */
import type { Rgb } from './crown.js';
import { ELM, MAPLE, OAK, OPEN, PARK_TONE, PINE, SHRUB } from './park-kinds.js';

export const TONES = {
  middle: [0.074, 0.124, 0.011], bright: [0.112, 0.18, 0.012], light: [0.128, 0.176, 0.018], deep: [0.047, 0.086, 0.012], yellow: [0.195, 0.224, 0.012],
  olive: [0.108, 0.127, 0.012], goldOlive: [0.097, 0.096, 0.01], gold: [0.176, 0.184, 0.02], sage: [0.158, 0.164, 0.042], blue: [0.064, 0.108, 0.026],
  pine: [0.062, 0.081, 0.024], bronze: [0.088, 0.078, 0.02], russet: [0.15, 0.108, 0.048], purple: [0.055, 0.045, 0.018], mauve: [0.09, 0.08, 0.036],
  blossom: [0.2, 0.225, 0.11], bare: [0.142, 0.12, 0.082],
} as const satisfies Readonly<Record<string, Rgb>>;
export type ToneName = keyof typeof TONES;

/** What each kind may wear where no photograph says, the usual ones more than once. */
const WORN: Readonly<Record<number, readonly ToneName[]>> = {
  [ELM]: ['middle', 'middle', 'middle', 'light', 'olive', 'olive', 'yellow', 'bright', 'deep', 'sage'],
  [MAPLE]: ['middle', 'middle', 'bright', 'bright', 'yellow', 'deep', 'goldOlive', 'light', 'bronze', 'russet'],
  [OAK]: ['olive', 'olive', 'goldOlive', 'middle', 'middle', 'gold', 'light', 'deep', 'yellow', 'olive'],
  [PINE]: ['pine', 'pine', 'blue', 'pine'],
  [OPEN]: ['sage', 'olive', 'bare', 'mauve', 'light', 'gold', 'russet'],
  [SHRUB]: ['sage', 'middle', 'deep', 'mauve', 'light', 'blossom', 'middle'],
};

/** A crown's own shade of a tone: `a` and `b`, 0 to 1, make it lighter or darker by a seventh, and yellower or greener by a little less. */
export function shaded(tone: Rgb, a: number, b: number): Rgb {
  const [light, warm] = [0.86 + 0.28 * a, 0.2 * (b - 0.5)];
  return [tone[0] * light * (1 + warm), tone[1] * light, tone[2] * light * (1 - warm)];
}

/** A tone for a tree of `kind`: `pick`, `a` and `b` are its own draws, 0 to 1. */
export function toneFor(kind: number, pick: number, a: number, b: number): Rgb {
  const worn = WORN[kind] ?? ['middle'];
  return shaded(TONES[worn[Math.min(worn.length - 1, Math.floor(pick * worn.length))] ?? 'middle'], a, b);
}

/**
 * The tone of a tree beside the avenue or in the city's streets, `hue` from blue-green, 0, to yellow-green, 1, and `light` likewise from dark to pale. Set so
 * that the street trees of the same photograph stand in the same share to the same deck: .17 of it, taking the middling pixel of those beyond 82nd Street.
 */
export function streetTone(hue: number, light: number): Rgb {
  const own = 0.74 + 0.52 * light;
  return [0.127 * (0.72 + 0.7 * hue) * own, 0.232 * (0.86 + 0.27 * hue) * own, 0.055 * (0.92 - 0.1 * hue) * own];
}

/** A tone as the tint of a plant of ./park-kinds.ts, whose leaves are grown in PARK_TONE; and back. */
export const tintOf = (tone: Rgb): Rgb => [tone[0] / PARK_TONE[0], tone[1] / PARK_TONE[1], tone[2] / PARK_TONE[2]];
export const toneOf = (tint: Rgb = [1, 1, 1]): Rgb => [tint[0] * PARK_TONE[0], tint[1] * PARK_TONE[1], tint[2] * PARK_TONE[2]];
