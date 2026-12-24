/**
 * The sight filter (docs/design/spec.md, Page: Sight distance). A material may carry a sight distance (src/build/sight.ts): in walk mode a mesh of such
 * a material is drawn only while the walker's eye is within that distance of the mesh, and the orbit view always draws it. A detailed object that is
 * one of a kind, a mesh of its own, then adds nothing to a walking frame from across the building: at the plaza, where the walking frame budget is
 * tightest, none is drawn.
 * - Distance: from the eye to the mesh's world bounds as the timeline gives them (src/build/batch.ts `setCullBounds`: the union of its pieces' boxes),
 *   zero inside them. Farther than the sight distance the mesh's layer mask is none; otherwise, and always in the orbit view, the default mask.
 * - Like the floor view and the door layer it is a view filter: it owns the layer masks of the meshes whose material carries a sight distance and of
 *   no other mesh, and never writes what the timeline built (matrices, counts, visibility). What the camera does not draw it does not meet: the
 *   zoom's pick, the hit query, the artwork's card and the cut's cap pass read the camera's layers (./pick.ts, ./art-label.ts, ./cap-pass.ts).
 * - Guards, when it is set up, each naming the material: one with a sight distance is not solid for the walker, whose collision is built once from
 *   every solid piece and reads no filter, so it would stop him where nothing is drawn; casts no shadow, since the shadow map is drawn again only
 *   when the model or the cut changed (./viewer.ts) and would keep the shadow of a mesh hidden since; is not landscape, whose layer masks the floor
 *   view owns (./floor-view.ts); and is no door leaf's, whose layer masks the door layer owns (./doors.ts).
 * - The page calls `frame` once a frame, after the walker has moved and before the frame is drawn (src/main.ts), so every frame is drawn with the
 *   masks of the eye it is drawn from.
 * - The drawn-cost reading (`drawnCost`) tells what the filter leaves drawn for a walking eye; src/model/sight.test.ts holds the finished model's
 *   from every walk spawn, route end and gallery visit's eye (docs/design/spec.md, Budgets).
 * Bound: a mesh hides whole, by its whole bounds, so one whose pieces stand far apart is drawn from anywhere between them: the flag is for a mesh of
 * one object. A walking frame's look target (src/walk/walk-mode.ts) is found before the page calls `frame`, with the masks of the frame before. It
 * reaches 6 m (src/walk/look.ts), so only a mesh whose sight distance is no more than a frame's move over that can be met or missed a frame late.
 */
import { Layers } from 'three';
import type { Box3, InstancedMesh, Material, Vector3 } from 'three';

import { castsShadow } from '../build/batch.js';
import { materialName, sightOf } from '../build/sight.js';
import type { BuiltStep } from '../build/timeline.js';
import { isSolid } from '../walk/collision.js';
import { WAITING_MASK } from './arrivals.js';
import { cutBySection } from './section-cut.js';

/** The layer mask three.js gives every object: the one the timeline's meshes are built with and the page's camera draws. */
const DEFAULT_MASK = new Layers().mask;

/** A mesh whose material carries a sight distance. */
export interface SightMesh {
  readonly mesh: InstancedMesh;
  readonly material: Material;
  /** Its material's sight distance, metres. */
  readonly sight: number;
  /** Its world bounds, as the timeline gave them. */
  readonly bounds: Box3;
}

/**
 * The meshes of `steps` whose material carries a sight distance, in the steps' order. A material the guards of the header name is refused, with the
 * step and the mesh it was met in and what to change.
 */
export function sightMeshes(steps: readonly BuiltStep[]): SightMesh[] {
  const found: SightMesh[] = [];
  for (const step of steps) {
    step.meshes.forEach((mesh, m) => {
      const material = mesh.material;
      if (Array.isArray(material)) return;
      const sight = sightOf(material);
      if (sight === null) return;
      const lead = `Material ${materialName(material)} carries a sight distance (userData.sight, ${String(sight)} m; step "${step.def.id}", mesh ${mesh.name})`;
      if (isSolid(material)) {
        throw new Error(`${lead} and is solid for the walker: the walk's collision is built once from every solid piece and reads no filter (src/walk/collision.ts), so it would stop the walker where walk mode draws nothing. Set userData.solid = false on it, and give the walker a plain solid of another material to meet.`);
      }
      if (castsShadow(material)) {
        throw new Error(`${lead} and casts shadows: the shadow map is drawn again only when the model or the cut changed (src/viewer/viewer.ts), so it would keep the shadow of a mesh the sight filter has hidden since. Set userData.castShadow = false on it.`);
      }
      if (!cutBySection(material)) {
        throw new Error(`${lead} and is landscape (userData.sectionCut === false), and the floor view owns the layer masks of landscape meshes (src/viewer/floor-view.ts). Take one of the two flags off it.`);
      }
      const door = step.tags[m]?.find((tag) => tag?.kind === 'door');
      if (door != null) {
        throw new Error(`${lead} and is the material of door "${door.id}"'s leaves, whose layer masks the door layer owns (src/viewer/doors.ts). Give the leaves a material without a sight distance.`);
      }
      const bounds = mesh.boundingBox;
      if (bounds === null) throw new Error(`${lead}, but the mesh has no bounds to measure the eye's distance to; the timeline gives every mesh its own (src/build/batch.ts setCullBounds).`);
      found.push({ mesh, material, sight, bounds: bounds.clone() });
    });
  }
  return found;
}

/** Whether a mesh with world bounds `bounds` and sight distance `sight` is drawn for a walking eye at `eye`: no farther from the bounds than the distance, zero inside them. */
export function withinSight(bounds: Box3, sight: number, eye: Vector3): boolean {
  return bounds.distanceToPoint(eye) <= sight;
}

/** Refuses an eye that is not a place: `who` names the caller in the message. */
function checkEye(who: string, eye: Vector3): void {
  if (Number.isFinite(eye.x) && Number.isFinite(eye.y) && Number.isFinite(eye.z)) return;
  throw new Error(`${who}: the eye (${String(eye.x)}, ${String(eye.y)}, ${String(eye.z)}) is not a place in finite metres; pass the walking eye.`);
}

/** A number of meshes and the triangles they draw, every instance counted. */
export interface DrawnCount {
  readonly meshes: number;
  readonly triangles: number;
}

/** What the sight filter leaves drawn for a walking eye (`drawnCost`). */
export interface DrawnCost {
  /** The meshes with a sight distance that the eye is in sight of. */
  readonly sight: DrawnCount;
  /** The meshes without one, which the filter never hides: all of them. */
  readonly rest: DrawnCount;
}

/** The triangles `mesh` draws, every instance counted, as `Timeline.stats` counts them. */
function trianglesOf(mesh: InstancedMesh): number {
  const geometry = mesh.geometry;
  const vertices = geometry.index !== null ? geometry.index.count : geometry.getAttribute('position').count;
  return Math.floor(vertices / 3) * mesh.instanceMatrix.count;
}

/**
 * The drawn-cost reading: the meshes and triangles of `steps` that the sight filter leaves drawn for a walking eye at `eye`, those with a sight
 * distance apart from the rest. It is worked out from the steps and the eye alone and reads and writes no mask, so it is what `SightView.apply(eye)`
 * leaves on the camera's layer whatever the filter did last.
 * Bound: the sight filter's layer masks only, so the most a walking frame draws of the timeline's meshes, not what one frame draws: the camera's
 * frustum culls more, a floor view is never on while walking, and the door layer draws a door's leaves as stand-ins of the same triangles.
 */
export function drawnCost(steps: readonly BuiltStep[], eye: Vector3): DrawnCost {
  checkEye('drawnCost', eye);
  const owned = new Map(sightMeshes(steps).map((own) => [own.mesh, own]));
  const sight = { meshes: 0, triangles: 0 };
  const rest = { meshes: 0, triangles: 0 };
  for (const step of steps) {
    for (const mesh of step.meshes) {
      const own = owned.get(mesh);
      if (own !== undefined && !withinSight(own.bounds, own.sight, eye)) continue;
      const into = own === undefined ? rest : sight;
      into.meshes += 1;
      into.triangles += trianglesOf(mesh);
    }
  }
  return { sight, rest };
}

/** Walk mode as the filter reads it each frame (src/walk/walk-mode.ts `WalkMode`): whether it is on, and whether it still prepares, its walker not yet placed. */
export interface WalkState {
  readonly active: boolean;
  readonly preparing: boolean;
}

export class SightView {
  /** The meshes whose layer masks the filter owns: those whose material carries a sight distance. */
  readonly meshes: readonly InstancedMesh[];
  private readonly owned: readonly SightMesh[];
  private count = 0;

  /** `steps` are the timeline's: the filter takes each mesh of theirs whose material carries a sight distance (`sightMeshes`, which refuses a material the guards name). */
  constructor(steps: readonly BuiltStep[]) {
    this.owned = sightMeshes(steps);
    this.meshes = this.owned.map((own) => own.mesh);
  }

  /** How many of them it hides now. */
  get hidden(): number {
    return this.count;
  }

  /**
   * Sets the masks for a walking eye at `eye`, hiding each mesh farther from it than its sight distance and showing the rest, or for the orbit view
   * (null), showing them all. Returns whether any mask changed.
   */
  apply(eye: Vector3 | null): boolean {
    if (eye !== null) checkEye('SightView.apply', eye);
    let changed = false;
    let count = 0;
    for (const { mesh, bounds, sight } of this.owned) {
      const hide = eye !== null && !withinSight(bounds, sight, eye);
      const mask = hide ? 0 : DEFAULT_MASK;
      // One that waits for its program is not the filter's yet (./arrivals.ts).
      if (mesh.layers.mask !== mask && mesh.layers.mask !== WAITING_MASK) {
        mesh.layers.mask = mask;
        changed = true;
      }
      if (hide) count += 1;
    }
    this.count = count;
    return changed;
  }

  /**
   * One frame of the page, called once the walker has moved and before the frame is drawn (src/main.ts): walking, the masks for the eye at `camera`,
   * where walk mode has put the camera; in the orbit view, every mesh shown. While walk mode prepares, its walker not yet placed, the masks stand: the
   * camera has not moved, so they are the orbit view's when walk mode is entered from it, and the last eye's when it is entered again at a spawn.
   * Returns whether any mask changed, for the page to draw the frame.
   */
  frame(walk: WalkState, camera: Vector3): boolean {
    if (walk.active && walk.preparing) return false;
    return this.apply(walk.active ? camera : null);
  }
}
