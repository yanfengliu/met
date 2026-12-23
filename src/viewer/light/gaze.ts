/**
 * The light a visitor's eye settles to, and its colour: in stops, half what falls on the eye where it stands and half what it looks at. For the second, five lines of sight, one ahead
 * and four round it, are followed to the first thing they meet, and the traced field is read there for the light coming from that way: near a surface what the surface
 * sends back, near a window what comes in at it. A line costs as much as the crosshair's own ray, so a moving eye reads one each sixtieth of a second and keeps the
 * others' last readings; a jump or a still picture reads all five at once. Everything follows from where the eye stands and looks, by the page's clock and from nothing
 * drawn, so a walk gives the same light whatever the screen's rate. Limits: a visitor or a car is not met, and an order-one field blurs a small bright thing.
 */
import { Ray, Vector3 } from 'three';
import type { Quaternion } from 'three';

import { lightInView, meanLight, tintOf } from './eye.js';
import type { Tint } from './eye.js';
import type { FieldReader } from './field.js';

/** A line that meets nothing nearer ends in the open, metres. */
const FAR = 60;
/** The light is read this far before the thing met, or a third of the way back from a nearer one. */
const BEFORE = 0.6;
const LINES_A_SECOND = 60;

/** The distance along a ray to the first thing it meets, or null. */
export type Meets = (ray: Ray) => number | null;

/** Ahead, and toward the four corners of the view, in the camera's own frame. */
const LINES = [[0, 0], [0.42, 0.24], [-0.42, 0.24], [0.42, -0.24], [-0.42, -0.24]].map(([x = 0, y = 0]) => new Vector3(x, y, -1).normalize());

const inStops = (light: number): number => Math.log2(Math.max(1e-5, light));

export class Gaze {
  /** The colour of the light last given. */
  readonly tint: Tint = [0, 0, 0];
  private readonly met = new Float64Array(LINES.length);
  private readonly tints: Tint[] = LINES.map(() => [0, 0, 0]);
  private readonly open: number;
  /** The line to read next, how many are still to read for the eye as it stands now, and the time not yet spent on reading. */
  private next = 0;
  private left = LINES.length;
  private spare = 0;
  private readonly from = new Vector3(Number.NaN);
  private readonly ahead = new Vector3();
  private readonly look = new Vector3();
  private readonly ray = new Ray();
  private readonly at = new Vector3();

  constructor(private readonly field: FieldReader) {
    this.open = meanLight(field.open);
  }

  /** The light for an eye at `from` turned as `turned`, `seconds` after the last; `all` reads every line now, `stirred` says something it looks at moved. */
  light(from: Vector3, turned: Quaternion, meets: Meets, seconds: number, all: boolean, stirred = false): number {
    this.look.set(0, 0, -1).applyQuaternion(turned);
    if (stirred || !this.from.equals(from) || !this.ahead.equals(this.look)) this.left = LINES.length;
    this.from.copy(from);
    this.ahead.copy(this.look);
    this.spare = Math.min(LINES.length, this.spare + seconds * LINES_A_SECOND);
    let reads = all ? LINES.length : Math.min(this.left, Math.floor(this.spare + 1e-6));
    for (; reads > 0; reads -= 1) {
      this.read(this.next, turned, meets);
      this.next = (this.next + 1) % LINES.length;
      this.left = Math.max(0, this.left - 1);
      this.spare = Math.max(0, this.spare - 1);
    }
    if (this.left === 0) this.spare = 0;
    let ahead = 0;
    for (const stops of this.met) ahead += stops / LINES.length;
    const here = this.field.read(from.x, from.y, from.z, 0, 0, 0);
    const own = tintOf(here, this.open);
    for (const c of [0, 1, 2] as const) this.tint[c] = (own[c] + this.tints.reduce((sum, t) => sum + t[c] / LINES.length, 0)) / 2;
    return 2 ** ((ahead + inStops(lightInView(here, this.look.x, this.look.y, this.look.z))) / 2);
  }

  private read(line: number, turned: Quaternion, meets: Meets): void {
    const { ray, at } = this;
    const { x, y, z } = ray.direction.copy(LINES[line] ?? this.look).applyQuaternion(turned);
    ray.origin.copy(this.from);
    const far = Math.min(FAR, meets(ray) ?? FAR);
    ray.at(far - Math.min(BEFORE, far / 3), at);
    const there = this.field.read(at.x, at.y, at.z, 0, 0, 0);
    this.met[line] = inStops(lightInView(there, x, y, z));
    this.tints[line] = tintOf(there, this.open);
  }
}
