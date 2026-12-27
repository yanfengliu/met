/** Motion clips as the page plays them. */
import { JOINTS } from '../rig/skeleton.js';
import { unpackTurn } from './pack.js';

/** One looping motion: how the hips move from their rest and how each joint turns. */
export class Clip {
  readonly turns: Float32Array;
  readonly hips: Float32Array;

  constructor(readonly seconds: number, readonly frames: number, data: string) {
    const text = atob(data), view = new DataView(new ArrayBuffer(text.length));
    for (let i = 0; i < text.length; i++) view.setUint8(i, text.charCodeAt(i));
    this.turns = new Float32Array(frames * JOINTS * 4);
    this.hips = new Float32Array(frames * 3);
    let at = 0;
    for (let f = 0; f < frames; f++) {
      for (let c = 0; c < 3; c++, at += 2) this.hips[f * 3 + c] = view.getInt16(at, true) / 10000;
      for (let j = 0; j < JOINTS; j++, at += 4) unpackTurn(view.getUint32(at, true), this.turns, (f * JOINTS + j) * 4);
    }
  }

  /** Adds `share` of the pose at `phase` (whole loops), up to the first joint the caller will place by hand. Start from zeros; the caller makes the sums into turns again. */
  add(phase: number, share: number, turns: Float32Array, hips: Float32Array, joints: number = JOINTS): void {
    const u = (phase - Math.floor(phase)) * this.frames, i = Math.floor(u) % this.frames, k = (i + 1) % this.frames, t = u - Math.floor(u);
    for (let c = 0; c < 3; c++) hips[c] = (hips[c] ?? 0) + share * ((this.hips[i * 3 + c] ?? 0) * (1 - t) + (this.hips[k * 3 + c] ?? 0) * t);
    for (let j = 0; j < joints; j++) {
      const a = (i * JOINTS + j) * 4, b = (k * JOINTS + j) * 4, o = j * 4;
      const ax = this.turns[a] ?? 0, ay = this.turns[a + 1] ?? 0, az = this.turns[a + 2] ?? 0, aw = this.turns[a + 3] ?? 0;
      const bx = this.turns[b] ?? 0, by = this.turns[b + 1] ?? 0, bz = this.turns[b + 2] ?? 0, bw = this.turns[b + 3] ?? 0;
      const near = ax * bx + ay * by + az * bz + aw * bw < 0 ? -t : t, far = 1 - t;
      const x = ax * far + bx * near, y = ay * far + by * near, z = az * far + bz * near, w = aw * far + bw * near;
      const same = x * (turns[o] ?? 0) + y * (turns[o + 1] ?? 0) + z * (turns[o + 2] ?? 0) + w * (turns[o + 3] ?? 0) < 0 ? -share : share;
      turns[o] = (turns[o] ?? 0) + x * same;
      turns[o + 1] = (turns[o + 1] ?? 0) + y * same;
      turns[o + 2] = (turns[o + 2] ?? 0) + z * same;
      turns[o + 3] = (turns[o + 3] ?? 0) + w * same;
    }
  }
}
