/**
 * What comes after the first picture (./opening.ts). A batch the opening view does not show waits until its shader program is linked: it stands on a layer that the
 * sun's maps see (./light/sun-shadows.ts) and no eye does, so its shadow falls where it always will, and the driver is never waited for. Once the page has drawn, the
 * programs are asked for a few at a time, so that the visitor's own frames keep most of the machine, the nearest batch to the eye first: by the time somebody has
 * crossed the plaza, the rooms behind the doors are there. Like the sight filter this writes layer masks and nothing else of what the timeline built.
 */
import { Group, Layers } from 'three';
import type { InstancedMesh, Material, Object3D, Vector3 } from 'three';

import type { BuiltStep } from '../build/timeline.js';

/** The layer of the batches that wait. three.js draws layer 0 unless told otherwise. */
export const WAITING_LAYER = 7;
const waiting = new Layers();
waiting.set(WAITING_LAYER);
/** The layer mask of a batch that waits. */
export const WAITING_MASK = waiting.mask;

/** One kind of batch: a material, with colours of its own or without. Each has its own program. */
export const kindOf = (material: Material, coloured: boolean): string => `${material.uuid} ${String(coloured)}`;

/** All that `scene` draws and that does not wait, side by side, for three.js to link the programs of: when it links it looks at no layers. The lights stay out, or it would count them twice. */
export function withoutWaiting(scene: Object3D): Object3D {
  const all = new Group();
  scene.traverse((object) => {
    const { isMesh, isPoints, isLine, isSprite } = object as { isMesh?: true; isPoints?: true; isLine?: true; isSprite?: true };
    if ((isMesh ?? isPoints ?? isLine ?? isSprite) === true && object.layers.mask !== WAITING_MASK) all.children.push(object);
  });
  return all;
}

/** What this uses of ./early-links.ts. */
export interface Links {
  /** Whether nobody has asked for this kind's program yet. */
  waits(kind: string): boolean;
  ask(kind: string): void;
  /** Whether the driver has it. */
  has(kind: string): boolean;
}

/** How many programs the driver is given at once: under half of the machine. */
export const atOnce = (threads: number): number => Math.max(1, Math.floor(threads / 2) - 1);

/** Milliseconds a linked program rests before its first draw. The card's own driver compiles it once more behind the link, and a draw that comes at once holds the page until that is done. */
export const REST = 1000;

/** The batches of one kind, and when their program was first seen linked, in milliseconds. */
interface Coming { readonly meshes: readonly InstancedMesh[]; linked: number | null }

export class Arrivals {
  /** The batches of each kind nobody has asked for, and of each the driver has been asked for. */
  private readonly still = new Map<string, InstancedMesh[]>();
  private readonly coming = new Map<string, Coming>();

  constructor(steps: readonly BuiltStep[], private readonly links: Links, private readonly most: number) {
    for (const { meshes } of steps) {
      for (const mesh of meshes) {
        if (Array.isArray(mesh.material)) continue;
        const kind = kindOf(mesh.material, mesh.instanceColor !== null);
        if (!links.waits(kind)) continue;
        mesh.layers.mask = WAITING_MASK;
        const kin = this.still.get(kind);
        if (kin === undefined) this.still.set(kind, [mesh]);
        else kin.push(mesh);
      }
    }
  }

  /** How many kinds of batch are not drawn yet. */
  get left(): number {
    return this.still.size + this.coming.size;
  }

  /** The frame at `now`, in milliseconds, for an eye at `eye`: at most one kind comes in, since its first draw takes its pictures to the card, and one is asked for. Says whether one came. */
  frame(eye: Vector3, now: number): boolean {
    let busy = 0;
    let came = false;
    for (const [kind, coming] of this.coming) {
      if (coming.linked === null && this.links.has(kind)) coming.linked = now;
      if (coming.linked === null) busy += 1;
      else if (!came && now - coming.linked >= REST) {
        for (const mesh of coming.meshes) mesh.layers.set(0);
        this.coming.delete(kind);
        came = true;
      }
    }
    if (busy < this.most) this.askNearest(eye);
    return came;
  }

  private askNearest(eye: Vector3): void {
    let nearest: readonly [string, InstancedMesh[]] | null = null;
    let least = Infinity;
    for (const entry of this.still) {
      const away = Math.min(...entry[1].map((mesh) => mesh.boundingBox?.distanceToPoint(eye) ?? 0));
      if (away >= least && nearest !== null) continue;
      least = away;
      nearest = entry;
    }
    if (nearest === null) return;
    const [kind, meshes] = nearest;
    this.links.ask(kind);
    this.coming.set(kind, { meshes, linked: null });
    this.still.delete(kind);
  }
}
