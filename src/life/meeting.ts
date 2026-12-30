/**
 * How the crowd meets the one who looks: where they stand and how fast they go, if their eye is as high over a floor as somebody's. People make way for them. The crowd looks up at
 * every second step of its own, and to a micrometre, so that it does the same at thirty frames a second as at sixty, and the last digits of a frame's time do not tell.
 */
import { SCREEN_Z } from '../model/hunt/dims.js';
import { HALL, OUTSIDE } from './plan.js';
import type { Plan } from './sim/plan.js';
import type { Visitor } from './sim/steer.js';

/** How high over the floor an eye may be, in metres, for the crowd to take it for somebody's. */
const EYES = [0.7, 2.3] as const;
/** Faster than this, in metres a second, nobody walks: they were put there. */
const PUT = 12;

export class Meeting {
  /** The visitor as the crowd last met them. */
  who: Visitor | undefined;
  private readonly going = { x: 0, y: 0, z: 0, vx: 0, vz: 0, floor: OUTSIDE };
  private x = Infinity;
  private z = 0;
  private at = 0;

  constructor(private readonly plan: Plan) {}

  /** The crowd starts again: they have not met. */
  restart(): void {
    this.who = undefined;
    this.x = Infinity;
    this.going.vx = this.going.vz = this.at = 0;
  }

  /** After the crowd's step `ticks`, with the eye at (x, y, z). */
  look(ticks: number, eye: { readonly x: number; readonly y: number; readonly z: number }): void {
    const passed = (ticks - this.at) / 60;
    if (ticks % 2 !== 0 || passed <= 0) return;
    const [x, y, z] = [eye.x, eye.y, eye.z].map((v) => Math.round(v * 1e6) / 1e6) as [number, number, number], { going } = this;
    const dx = (x - this.x) / passed, dz = (z - this.z) / passed, put = !(Math.hypot(dx, dz) < PUT), k = Math.min(1, passed * 10);
    going.vx = put ? 0 : going.vx + (dx - going.vx) * k;
    going.vz = put ? 0 : going.vz + (dz - going.vz) * k;
    this.at = ticks;
    this.x = going.x = x;
    going.y = y;
    this.z = going.z = z;
    going.floor = z < SCREEN_Z ? HALL : OUTSIDE;
    const inside = going.floor === HALL ? Math.abs(x) < 36 && z > -38 : Math.abs(x) < 110 && z < 32, over = y - (this.plan.floors[going.floor]?.height(x, z) ?? 0);
    this.who = inside && over > EYES[0] && over < EYES[1] ? going : undefined;
  }
}
