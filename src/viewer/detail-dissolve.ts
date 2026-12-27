/**
 * How a work of the numbered galleries passes from its far shape to its near form, and back (docs/design/spec.md, Page: Detail layer). As one comes within
 * its reach the near form takes a growing share of the pixels, evenly strewn, and the far shape keeps the rest: STEPS steps, one every PACE frames, so
 * that no frame differs from the last by more than one part in STEPS of the work, and that no work stands half made before one who stands still. The near
 * form is drawn by a material of that step, all of one program, and the far shape reads the step in the fold's state
 * (src/model/galleries/forms/far-material.ts). It goes back the same way a little beyond its reach, before the layer lets it go (./detail-near.ts `hold`),
 * and when nearer works are about to take its place. A still page shows each work's last step at once.
 */
import type { Mesh, MeshStandardMaterial, Vector3 } from 'three';

import type { DetailObject } from '../build/detail.js';
import { STEP, STEPS } from '../model/galleries/forms/far-material.js';
import { detailMaterial } from './detail-material.js';
import { distanceTo } from './detail-near.js';
import type { NearSet } from './detail-near.js';

/** Frames from one step to the next. */
const PACE = 3;
/** Beyond this many times its reach a work goes back to its far shape; within the reach it comes: between the two it stays as it is, or ends what it began. */
export const OUTER = 1.03;
/** The last of the wanted, in rank order, that stand in their far shapes when the layer draws all it may: the next to go are gone before they must. */
const LAST = 2;

/** Whether an object is one of the galleries' works, which dissolve; the great sculptures have a blend of their own (./detail-blend.ts). */
export const dissolves = (o: DetailObject | undefined): boolean => o?.detail.record['work'] !== undefined;

export class Dissolve {
  /** The near form's materials for the steps between, the first for one step; none in a layer without `works`. */
  readonly materials: readonly MeshStandardMaterial[];
  private readonly steps = new Map<number, number>();
  private frames = 0;

  constructor(private readonly whole: MeshStandardMaterial, works: boolean) {
    this.materials = works ? Array.from({ length: STEPS - 1 }, (_, k) => detailMaterial(undefined, (k + 1) / STEPS)) : [];
  }

  /** Sets each drawn work's step in its mesh and in the fold's `state`; returns whether any changed, or is still on its way. */
  set(objects: readonly DetailObject[], meshes: ReadonlyMap<number, Mesh>, chosen: NearSet, calls: number, state: Uint8Array, eye: Vector3, still: boolean): boolean {
    this.frames += 1;
    let busy = false;
    for (const i of this.steps.keys()) if (!meshes.has(i)) this.steps.delete(i);
    const crowded = new Set(chosen.wanted.length >= calls ? chosen.wanted.slice(-LAST) : []), turn = still || this.frames % PACE === 0;
    for (const [i, mesh] of meshes) {
      const o = objects[i];
      if (!o || !dissolves(o)) continue;
      const was = this.steps.get(i), at = was ?? 0, far = distanceTo(o.box, eye) / o.detail.reach;
      const due = crowded.has(i) || far > OUTER ? 0 : far <= 1 || at > 0 ? STEPS : 0;
      const now = still ? due : turn ? at + Math.sign(due - at) : at;
      if (now !== due) busy = true;
      if (now === was) continue;
      this.steps.set(i, now);
      mesh.visible = now > 0;
      mesh.material = this.materials[now - 1] ?? this.whole;
      state[i] = now >= STEPS ? 255 : now * STEP;
      busy = true;
    }
    return busy;
  }

  dispose(): void { for (const material of this.materials) material.dispose(); }
}
