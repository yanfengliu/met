/** Approaching a sculpture. The display combines the light from the two
 * complete, opaque views at the same instant. This preserves thin fingers,
 * negative space, reflections, the surfaces seen through them and the
 * lighting on both. The mixer has no history and never asks for a form or
 * holds it after the normal detail budget retires it. */
import { Matrix4, Vector4 } from 'three';
import type { Box3, Mesh, PerspectiveCamera, Texture, Vector3 } from 'three';

import type { DetailObject } from '../build/detail.js';
import { dissolves } from './detail-dissolve.js';
import { distanceTo } from './detail-near.js';

export interface DetailBlend {
  readonly box: Box3;
  readonly far: number;
  readonly mesh: Mesh;
  readonly slot: number;
  readonly table: Uint8Array;
  readonly state: Texture;
}

/** Weight of the distant form. The full close view starts a short walk
 * inside the reach. A retreat past the reach can still hold the mesh. */
export function distantShare(distance: number, reach: number): number {
  const width = Math.min(.8, .2 * reach);
  const t = Math.max(0, Math.min(1, 1 + (distance - reach) / width));
  return t * t * (3 - 2 * t);
}

export function blendsFor(objects: readonly DetailObject[], eye: Vector3, meshes: ReadonlyMap<number, Mesh>,
  table: Uint8Array, state: Texture | null): DetailBlend[] {
  const result: DetailBlend[] = [];
  if (!state) return result;
  for (const [slot, mesh] of meshes) {
    const o = objects[slot];
    // The galleries' works dissolve one by one instead (./detail-dissolve.ts).
    if (o?.detail.record.kind !== 'sculpture' || dissolves(o)) continue;
    const far = distantShare(distanceTo(o.box, eye), o.detail.reach);
    if (far > 0) result.push({ box: o.box, far, slot, table, state, mesh });
  }
  return result;
}

/** Show the original instances for this draw only. Nothing in the build
 * changes. Restore the detail layer even when the renderer throws. */
export function drawDistant(forms: readonly DetailBlend[], draw: () => void): void {
  const saved = forms.map(({ table, slot, mesh }) => ({ byte: table[slot] ?? 0, visible: mesh.visible }));
  try {
    for (const { table, slot, state, mesh } of forms) {
      table[slot] = 0;
      mesh.visible = false;
      state.needsUpdate = true;
    }
    draw();
  } finally {
    forms.forEach(({ table, slot, mesh, state }, i) => {
      table[slot] = saved[i]?.byte ?? 255;
      mesh.visible = saved[i]?.visible ?? true;
      state.needsUpdate = true;
    });
  }
}

export interface Patch {
  readonly forms: DetailBlend[];
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** Four slots cover every combination within the 250k budget. Bounds
 * include the penumbra of the contact filter round the projected box. */
export class BlendWindow {
  readonly weights = new Vector4(0, 0, 0, 0);
  readonly boxes = Array.from({ length: 4 }, () => new Vector4());
  readonly origin = new Vector4();

  project(changes: readonly DetailBlend[], camera: PerspectiveCamera, width: number, height: number): Patch | null {
    this.weights.set(0, 0, 0, 0);
    if (!changes.length) return null;
    camera.updateMatrixWorld();
    const projection = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const forms: DetailBlend[] = [];
    let left = width, right = 0, bottom = height, top = 0;
    const pad = Math.ceil(.024 * height) + 4;
    for (const f of [...changes].sort((a, b) => a.box.distanceToPoint(camera.position) - b.box.distanceToPoint(camera.position))) {
      const { min, max } = f.box.clone().applyMatrix4(projection);
      const l = Math.max(0, Math.floor(.5 * (1 + min.x) * width) - pad);
      const r = Math.min(width, Math.ceil(.5 * (1 + max.x) * width) + pad);
      const b = Math.max(0, Math.floor(.5 * (1 + min.y) * height) - pad);
      const t = Math.min(height, Math.ceil(.5 * (1 + max.y) * height) + pad);
      if (l >= r || b >= t || min.z > 1 || max.z < -1 || forms.length >= this.boxes.length) continue;
      this.boxes[forms.length]?.set(l, b, r, t);
      this.weights.setComponent(forms.length, f.far);
      forms.push(f);
      left = Math.min(left, l);
      right = Math.max(right, r);
      bottom = Math.min(bottom, b);
      top = Math.max(top, t);
    }
    if (!forms.length) return null;
    this.origin.set(left, bottom, right, top);
    return { forms, left, right, bottom, top };
  }
}
