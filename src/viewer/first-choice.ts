/**
 * A place chosen while the rooms are still coming in (./arrivals.ts). The current picture stays live until the next can be drawn whole.
 * A second choice replaces the first. Keep the pending floor or cut in the controls, so two keystrokes can move two floors and a second
 * press of Cut can call off the first. Walk mode must take the pointer in the input event itself. It waits at the placement step instead.
 */
import type { UiActions, UiState } from '../ui/ui.js';
import type { Arrivals } from './arrivals.js';
import { ALL_FLOORS, floorStep } from './floors.js';
import { DEFAULT_PRESET } from './presets.js';

type Selection = Partial<Pick<UiState, 'floor' | 'cutEnabled' | 'cutHeight' | 'preset'>>;
type Destination = Omit<UiActions, 'floorUp' | 'floorDown'>;

export class FirstChoice {
  private pending: { readonly show: () => void; readonly selection: Selection } | null = null;

  constructor(private readonly arrivals: Pick<Arrivals, 'left'> | null) {}

  get ready(): boolean { return !this.arrivals?.left; }

  get selection(): Selection & { preparingView: boolean } {
    return { ...this.pending?.selection, preparingView: this.pending !== null };
  }

  cancel(): void { this.pending = null; }

  /** Once per frame, before updating the view. Clear the request first, since placing a camera can itself change the controls. */
  frame(): void {
    if (this.pending === null || !this.ready) return;
    const { show } = this.pending;
    this.cancel();
    show();
  }

  private choose(wait: boolean, selection: Selection, show: () => void): void {
    if (wait && !this.ready) this.pending = { show, selection };
    else {
      this.cancel();
      show();
    }
  }

  actions(given: Destination, floor: () => string, walking: () => boolean): UiActions {
    const chooseFloor = (id: string): void => {
      if (!walking()) this.choose(id !== ALL_FLOORS, { floor: id }, () => { given.chooseFloor(id); });
    };
    const step = (direction: 1 | -1): void => {
      const from = this.pending?.selection.floor ?? floor();
      const next = floorStep(from, direction);
      if (next !== from) chooseFloor(next);
    };
    return {
      ...given,
      chooseFloor,
      floorUp: () => { step(1); },
      floorDown: () => { step(-1); },
      setCut: (enabled, height) => {
        this.choose(enabled, { cutEnabled: enabled, cutHeight: height }, () => { given.setCut(enabled, height); });
      },
      applyPreset: (id) => {
        if (walking()) given.toggleWalk();
        this.choose(id !== DEFAULT_PRESET, { preset: id }, () => { given.applyPreset(id); });
      },
      toggleWalk: () => { this.cancel(); given.toggleWalk(); },
      walkFrom: (id) => { this.cancel(); given.walkFrom(id); },
    };
  }
}
