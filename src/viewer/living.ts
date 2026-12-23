/** Everything in the museum that moves by itself, on one clock (./museum-clock.ts). The page brings it up to each frame and asks what has changed in the picture. */
import type { PerspectiveCamera } from 'three';

import type { EngelhardWater } from './engelhard-water.js';
import { MuseumClock } from './museum-clock.js';
import type { Passing } from './museum-clock.js';

/** Whether the picture has to be drawn again, and whether the shadows of what moves have to. */
export type Change = 'none' | 'seen' | 'shadows';

export interface Moment extends Passing {
  readonly camera: PerspectiveCamera;
  /** Height of the section cut, or null without one. */
  readonly cut: number | null;
}

/** Something that follows the clock: brought to a moment, it says what has changed. */
export type Follower = (moment: Moment) => Change;

/** The Engelhard Court's pool and jets. */
export const courtWater = (water: EngelhardWater | null): Follower => ({ camera, cut, since, again }) => {
  if (again) water?.restart();
  return water?.frame(camera, cut !== null, since) || again ? 'seen' : 'none';
};

const WEIGHT: Readonly<Record<Change, number>> = { none: 0, seen: 1, shadows: 2 };

export class Living {
  readonly clock = new MuseumClock();

  constructor(private readonly followers: readonly Follower[]) {}

  /** Brings everything to the frame that comes `seconds` after the last. */
  frame(seconds: number, camera: PerspectiveCamera, cut: number | null): Change {
    const moment: Moment = { ...this.clock.frame(seconds), camera, cut };
    let most: Change = 'none';
    for (const follow of this.followers) {
      const change = follow(moment);
      if (WEIGHT[change] > WEIGHT[most]) most = change;
    }
    return most;
  }

  get facts(): { readonly step: number; readonly held: boolean } {
    return { step: this.clock.step, held: this.clock.held };
  }
}
