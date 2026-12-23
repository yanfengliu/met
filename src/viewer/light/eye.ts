/**
 * The visitor's eye: how bright the page draws the world, as an eye that settles. State apart from drawing: it reads the light that comes to the camera from the
 * traced field (./field.ts), never the picture, so the same walk gives the same exposures whatever the screen's rate.
 * Exposure moves in stops (powers of two) toward what the place asks for, at one speed into brighter light and a slower one into darker, and each step is the exact
 * solution over its time, so ten small steps end where one long one does. Limits: one exposure for the whole picture, no glare, no colour adaptation.
 */
import type { FieldReader } from './field.js';

/** Time for about two thirds of a change, in seconds: into light, and into the dark. Real eyes and cameras take longer in the dark; this is what a visitor waits for. */
export const TO_LIGHT = 0.28;
export const TO_DARK = 0.5;
/** How much of a change of light the eye makes up for: all of it would hide that the hall is dimmer than the street. */
const FOLLOWS = 0.87;
/** The light (./gaze.ts) that a settled eye draws as `KEY`: across the avenue, facing the sunlit front. */
const REFERENCE = 0.68;
const KEY = 0.58;
/** This near its goal, in stops, the eye has arrived: a third of a per cent of the light, which nobody sees. */
const THERE = 0.005;
const MIN = -3;
const MAX = 7;

/** The light arriving at (x, y, z) from the half of the world the eye looks at, `dx, dy, dz` its unit view direction: one number, by its brightness. */
export function lightInView(field: FieldReader, x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  const l = field.read(x, y, z, 0, 0, 0);
  let sum = 0;
  [0.2126, 0.7152, 0.0722].forEach((weight, c) => {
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

  /** Whether it has arrived. */
  get still(): boolean {
    return this.held || this.at === null || this.at === this.goal;
  }

  /** Looks at `light` and moves toward it for `seconds`; the first look, and a jump to a new place, settle at once. */
  look(light: number, seconds: number, jump = false): void {
    this.seen = light;
    this.goal = settled(light);
    if (this.held && this.at !== null) return;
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
  }
}
