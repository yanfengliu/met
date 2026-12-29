/**
 * The museum's own time (docs/design/spec.md, Life): the visitors, the traffic, the leaves and the fountains follow this clock and nothing else. It passes in whole
 * steps of a sixtieth of a second whatever rate the page draws at, so a run repeats step for step. It can be held, moved one step at a time, and started again.
 * The walker, the doors and the eye keep the visitor's own time: one can walk about a museum that stands still.
 */
import { splitSteps } from '../simu/steps.js';

/** Seconds in a step. */
export const TICK = 1 / 60;
/** Steps one frame may take. A page that falls further behind lets the time go, so that it never spends a frame catching up. */
const MOST = 6;
/** Seconds of slack, so that sixty frames a second give one step each. */
const SLACK = 1e-9;

/** What has passed since the last frame. */
export interface Passing {
  /** Whole steps to take. */
  readonly steps: number;
  /** How far the picture stands from the last step toward the next, from 0 to 1. */
  readonly share: number;
  /** Seconds from the start to the picture, and since the last picture. */
  readonly seconds: number;
  readonly since: number;
  /** The clock went back to the start: everything that follows it does too. */
  readonly again: boolean;
}

export class MuseumClock {
  /** Whole steps since the start. */
  step = 0;
  held = false;
  private due = 0;
  private asked = 0;
  private again = false;
  private shown = 0;

  /** Holds everything still, or lets it go on. */
  toggle(): void {
    this.held = !this.held;
    this.asked = 0;
  }

  /** One step, and still after it. */
  single(): void {
    this.held = true;
    this.asked += 1;
  }

  /** Back to the start; held if it was held. */
  restart(): void {
    this.step = this.due = this.asked = this.shown = 0;
    this.again = true;
  }

  /** The time for a frame that comes `seconds` after the last one. */
  frame(seconds: number): Passing {
    let steps = this.asked;
    if (!this.held) {
      const { steps: whole, remainder } = splitSteps(this.due + Math.max(0, seconds), TICK, SLACK);
      steps = Math.min(MOST, whole);
      this.due = whole > MOST ? 0 : remainder;
    }
    this.asked = 0;
    this.step += steps;
    // Keep the full carry for counting steps. Give the renderer the same fraction
    // when summing different frame intervals leaves a few bits of roundoff.
    const share = Math.round(Math.min(1, Math.max(0, this.due / TICK)) * 1e10) / 1e10;
    const now = (this.step + share) * TICK;
    const passed = { steps, share, seconds: now, since: Math.max(0, now - this.shown), again: this.again };
    this.shown = now;
    this.again = false;
    return passed;
  }
}
