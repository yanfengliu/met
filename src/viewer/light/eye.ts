/**
 * The visitor's eye: how bright the page draws the world and what it draws as white, as an eye that settles. State apart from drawing: it reads the light that comes
 * to the camera from the traced field (./field.ts), never the picture, so the same walk gives the same pictures whatever the screen's rate.
 * Exposure moves in stops (powers of two) toward what the place asks for, at one speed into brighter light and a slower one into darker; white moves toward the
 * colour of the place's light. Each step is the exact solution over its time, so ten small steps end where one long one does. Limits: one exposure and one white for
 * the whole picture, no glare.
 */
import { SUN_LIGHT } from './daylight.js';

/** Time for about two thirds of a change, in seconds: into light, and into the dark. Real eyes and cameras take longer in the dark; this is what a visitor waits for. */
export const TO_LIGHT = 0.28;
// A quick step into shade still reads dark. With the baked vestibule the room must
// also become readable while its light keeps falling, on the way to the desk.
export const TO_DARK = 0.52;
/** How much of a change of light the eye makes up for: all of it would hide that the hall is dimmer than the street. */
const FOLLOWS = 0.87;
/** The light (./gaze.ts) that a settled eye draws as `KEY`: across the avenue, facing the sunlit front. */
const REFERENCE = 0.68;
const KEY = 0.58;
/** This near its goal, in stops, the eye has arrived: a third of a per cent of the light, which nobody sees. */
const THERE = 0.005;
const MIN = -3;
const MAX = 7;
/** How much of a light's colour the eye takes out: in a while lamp light looks white, though never quite. And the time for about two thirds of it, in seconds. */
const WHITENS = 0.7;
export const TO_WHITE = 1.2;
/** A white this near its goal, in stops of one colour, has arrived. */
const WHITE_THERE = 0.003;

/** How bright each of the screen's colours is. */
const BRIGHT = [0.2126, 0.7152, 0.0722] as const;
/** The sun's beam as light from all round, the way the field keeps light. The field itself leaves the beam out. */
const BEAM = SUN_LIGHT.map((v) => v / (4 * Math.PI));

/** A light's colour: how far each of red, green and blue stands over its brightness, in stops. */
export type Tint = [number, number, number];

/** The brightness of the mean light in a reading `l` of the field (./field.ts FieldReader.read). */
export const meanLight = (l: ArrayLike<number>): number => BRIGHT.reduce((sum, weight, c) => sum + weight * (l[4 * c] ?? 0), 0);

/**
 * The colour of the light at a place, from the reading `l` of the field there. A place as light as open air (`open`) has the sun's beam too, and a dimmer one less
 * and less of it: so daylight, sun and sky together, is white, and the page's outdoors keeps its colours.
 */
export function tintOf(l: ArrayLike<number>, open: number): Tint {
  const sunny = Math.min(1, meanLight(l) / Math.max(1e-6, open)) ** 2;
  const light = BRIGHT.map((_, c) => (l[4 * c] ?? 0) + sunny * (BEAM[c] ?? 0) + 1e-6);
  const bright = BRIGHT.reduce((sum, weight, c) => sum + weight * (light[c] ?? 0), 0);
  return light.map((v) => Math.log2(v / bright)) as Tint;
}

/** What each colour is multiplied by for an eye used to light of colour `tint`: WHITENS of the colour is taken out, and the light keeps its brightness. */
export function balance(tint: Readonly<Tint>): Tint {
  const kept = BRIGHT.reduce((sum, weight, c) => sum + weight * 2 ** ((1 - WHITENS) * (tint[c] ?? 0)), 0);
  return tint.map((stops) => 2 ** (-WHITENS * stops) / kept) as Tint;
}

/** Of a reading `l` of the field, the light from the half of the world the eye looks at, `dx, dy, dz` its unit view direction: one number, by its brightness. */
export function lightInView(l: ArrayLike<number>, dx: number, dy: number, dz: number): number {
  let sum = 0;
  BRIGHT.forEach((weight, c) => {
    const mean = l[4 * c] ?? 0;
    // Half from all round, half from ahead: order-one harmonics lean no more sharply than this.
    sum += weight * Math.max(mean * 0.25, mean + 1.2 * ((l[4 * c + 1] ?? 0) * dx + (l[4 * c + 2] ?? 0) * dy + (l[4 * c + 3] ?? 0) * dz));
  });
  return sum;
}

/** The exposure a settled eye takes for `light`, in stops. */
export function settled(light: number): number {
  return Math.min(MAX, Math.max(MIN, Math.log2(KEY / REFERENCE) + FOLLOWS * Math.log2(REFERENCE / Math.max(1e-4, light))));
}

export class Eye {
  private at: number | null = null;
  private goal = 0;
  private seen = 0;
  /** The colour it takes for white, and the one it is getting used to. */
  private readonly tint: Tint = [0, 0, 0];
  private readonly tintGoal: Tint = [0, 0, 0];
  /** Held, the eye keeps the exposure it has: the control run that shows what adapting does. */
  held = false;

  /** What the scene's light is multiplied by. */
  get exposure(): number {
    return 2 ** (this.at ?? this.goal);
  }

  /** The exposure in stops, and the one the eye is moving to. */
  get stops(): number { return this.at ?? this.goal; }
  get target(): number { return this.goal; }
  /** The light in view it last looked at. */
  get light(): number { return this.seen; }
  /** What the scene's red, green and blue are multiplied by, beside the exposure, so that the light the eye is used to is drawn nearly white. */
  get white(): Tint { return balance(this.tint); }

  /** Whether it has arrived. */
  get still(): boolean {
    return this.held || this.at === null || (this.at === this.goal && this.tint.every((v, c) => v === this.tintGoal[c]));
  }

  /** Looks at `light`, of colour `tint`, and moves toward both for `seconds`; the first look, and a jump to a new place, settle at once. */
  look(light: number, seconds: number, jump = false, tint: Readonly<Tint> = [0, 0, 0]): void {
    this.seen = light;
    this.goal = settled(light);
    for (const c of [0, 1, 2] as const) this.tintGoal[c] = tint[c];
    if (this.held && this.at !== null) return;
    const keeps = this.at === null || jump ? 0 : Math.exp(-Math.max(0, seconds) / TO_WHITE);
    for (const c of [0, 1, 2] as const) {
      const left = (this.tint[c] - tint[c]) * keeps;
      this.tint[c] = Math.abs(left) < WHITE_THERE ? tint[c] : tint[c] + left;
    }
    if (this.at === null || jump) {
      this.at = this.goal;
      return;
    }
    const gap = this.at - this.goal;
    // A falling exposure is an eye meeting light.
    const left = gap * Math.exp(-Math.max(0, seconds) / (gap > 0 ? TO_LIGHT : TO_DARK));
    // It ends at its goal and not merely near it, so that the same place looks the same however one came to it.
    this.at = Math.abs(left) < THERE ? this.goal : this.goal + left;
  }

  reset(): void {
    this.at = null;
    this.goal = 0;
    this.seen = 0;
    this.tint.fill(0);
    this.tintGoal.fill(0);
  }
}
