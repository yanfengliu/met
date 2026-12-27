/**
 * `window.__met`: read-only facts about the page for tests and capture scripts (docs/design/spec.md, Query contract).
 * Every value is a detached, deeply frozen snapshot (`snapshot`) or a getter that returns one; none is an object the page itself uses, so nothing
 * done to `window.__met`, however deep, reaches the page's state, and tests still drive it through its real controls.
 */
import type { Vec3 } from '../build/types.js';
import type { LifeFacts } from '../life/visitors.js';
import type { WalkFacts } from '../walk/walk-mode.js';
import type { DetailFacts } from './detail-layer.js';
import type { WaterFacts } from './engelhard-water.js';
import type { DoorDrawn, DoorFacts } from './doors.js';
import type { SteelFacts } from './steel-environment.js';

/** A detached copy of plain data `value`, frozen all the way down: no part of it is shared with the original. */
export function snapshot<T>(value: T): T {
  return deepFreeze(structuredClone(value));
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

export interface MetFacts {
  /** Each step the model is built from, in order, with `bounds` its pieces' world bounds at their final matrices. */
  readonly steps: readonly {
    readonly id: string;
    readonly title: string;
    readonly chapter: string;
    readonly year: string | null;
    readonly detail: string | null;
    readonly bounds: { readonly min: Vec3; readonly max: Vec3 };
  }[];
  /** Every chapter of src/build/chapters.ts in order; `count` is 0 for a chapter with no steps (yet, or not built by `solo=`), whose `first` is where its steps would start. */
  readonly chapters: readonly { readonly id: string; readonly title: string; readonly years: string; readonly summary: string; readonly first: number; readonly count: number }[];
  readonly presets: readonly { readonly id: string; readonly label: string; readonly group: string }[];
  /** The floor picker's floors (src/viewer/floors.ts) from the lowest up: each one's level and the section-cut height that shows it, in metres. */
  readonly floors: readonly { readonly id: string; readonly label: string; readonly name: string; readonly level: number; readonly cut: number }[];
  /** World bounds of the built steps at their final matrices. */
  readonly bounds: { readonly min: Vec3; readonly max: Vec3 };
  readonly stats: { readonly steps: number; readonly pieces: number; readonly meshes: number; readonly triangles: number; readonly lights: number };
  /** Query warnings: parameters that were malformed or named nothing. */
  readonly warnings: readonly string[];
  /** The GPU WebGL reports. */
  readonly gpu: string;
  readonly cut: { readonly enabled: boolean; readonly height: number };
  /**
   * The floor view (src/viewer/floor-mode.ts): the picker's choice in view (`all` or a floor id), how many landscape meshes it hides, and the user's own
   * cut it gives back when All is chosen (null when every floor shows).
   */
  readonly floor: { readonly id: string; readonly hidden: number; readonly ownCut: { readonly enabled: boolean; readonly height: number } | null };
  /** The preset in view, or null once the user moved the camera. */
  readonly view: string | null;
  /** `fov` is the vertical field of view in degrees and `aspect` the canvas's width over its height. */
  readonly camera: { readonly position: Vec3; readonly target: Vec3; readonly near: number; readonly far: number; readonly fov: number; readonly aspect: number };
  /** Walk mode (src/walk/walk-mode.ts, `WalkFacts`): the mode, the eye and look direction, the ground contact, the collision build and the spawn ids. */
  readonly walk: WalkFacts;
  /**
   * The artwork whose card the last frame showed (docs/design/spec.md, Collection: Labels): its Met object ID, as its pieces' tag gives it, and its
   * title; null when no card shows.
   */
  readonly label: { readonly id: string; readonly title: string } | null;
  /** Every door the model holds, in step order (src/viewer/doors.ts, `DoorFacts`): its id, state, angle in degrees and locked flag. */
  readonly doors: readonly DoorFacts[];
  /**
   * The detail layer after the last frame (src/viewer/detail-layer.ts, `DetailFacts`): the objects with a detailed form, those the eye wants drawn by
   * the layer and those drawn, of which those drawn in their mid forms, their triangles and draw calls, and the forms being built, kept and failed,
   * with the bytes kept.
   */
  readonly detail: DetailFacts;
  /** The same reading for the court armours, the large carvings and the Great Hall king alone. */
  readonly featured: DetailFacts;
  /** The sculpture pool, null before its first appearance. */
  readonly water: WaterFacts | null;
  /** The museum's own time (src/viewer/museum-clock.ts): whole steps of 1/60 s since the start, and whether it is held. */
  readonly time: { readonly step: number; readonly held: boolean };
  /**
   * What the page's polished steel, the armours' materials, mirrors and is lit by (src/viewer/steel-environment.ts, `SteelFacts`): whether the page
   * mirrors its room at all, the polished-steel materials it draws by name, and how many of them mirror the court and take the room's light.
   */
  readonly steel: SteelFacts;
  /**
   * The visitor's eye (src/viewer/light/eye.ts): its exposure in stops, the one it is settling to, the light in view it read that from, what it multiplies red,
   * green and blue by so that the light it is used to is drawn nearly white, and whether it has settled.
   */
  readonly eye: { readonly stops: number; readonly target: number; readonly light: number; readonly white: readonly number[]; readonly still: boolean };
  /** Whether the clouds are painted to the end (src/viewer/light/clouds.ts): a second or so after the first frame. */
  readonly sky: { readonly whole: boolean };
  /** The visitors (src/life/visitors.ts, `LifeFacts`): how many, their seed, step and digest, and what the last frame drew of them; null with `life=0`. */
  readonly life: LifeFacts | null;
  readonly perf: {
    /**
     * Milliseconds of the model's build: every step's `build` and its meshes (performance marks met:build-start, met:build-end).
     * Geometry a module builds when it is imported comes before this and is not in it; `readyMs` covers it.
     */
    readonly buildMs: number;
    /** Milliseconds from navigation start to the first usable picture (met:ready), or null before. The remaining rooms are present at met:whole and `__shotReady`. */
    readonly readyMs: number | null;
    readonly framesRendered: number;
    /**
     * The last frame drawn: its number (`framesRendered` once it was drawn), the camera position it was rendered from, and its doors as the meshes drew
     * them (`DoorDrawn`, read back from the stand-ins' matrices and the closed leaves' layers), each copied right after the render.
     */
    readonly lastDrawn: { readonly frame: number; readonly camera: Vec3; readonly doors: readonly DoorDrawn[] };
  };
  /** Renders `frames` frames with a shadow update and GPU sync each; returns mean milliseconds per frame. Leaves the model as it was. */
  benchmark(frames: number): number;
}

declare global {
  interface Window {
    /** Capture contract (docs/design/spec.md, Query contract): true once at least 5 frames have rendered at the requested state. */
    __shotReady?: boolean;
    readonly __met?: MetFacts;
  }
}

export function publishFacts(facts: MetFacts): void {
  Object.defineProperty(window, '__met', { value: Object.freeze(facts), writable: false, configurable: false, enumerable: true });
}
