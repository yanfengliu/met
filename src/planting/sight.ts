/**
 * What the camera can see of the planting and the street: a plant, a car or a lamp outside the frame is not drawn, nor one wholly behind the museum, nor, from
 * inside it, one that no window faces (./outlook.ts). three.js hands an `LOD` the camera just before it lists that object's children (WebGLRenderer,
 * projectObject), so a layer that extends it always sorts for the picture about to be drawn, and the viewer has nothing to call.
 */
import { Box3, Frustum, Matrix4, Ray, Vector3 } from 'three';
import type { Camera, Object3D, Sphere } from 'three';

import { ALL_WAYS, WAYS_ROUND, indoors, outlook } from './outlook.js';

const wall = (x0: number, x1: number, z0: number, z1: number, top: number): Box3 => new Box3(new Vector3(x0, -5, z0), new Vector3(x1, top, z1));

/**
 * The museum's outer walls that no ray from outside passes, metres. Each stops under the lowest point of the roofs along it, measured on the finished model from above on
 * a 2 m grid: the east front 17.7 m, the south end 18.9, the north end 20.2, the American Wing's west front 18.8 and the southwest wing's 18.
 */
const WALLS: readonly Box3[] = [wall(-150, 150, -3, -1, 17.4), wall(-147, -145, -104, 6, 18.5), wall(139, 141, -100, 8, 19.8), wall(60, 140, -115, -113, 18.4), wall(-140, -100, -141, -139, 17.6)];

/** What stands at the top of an object's tree: the scene, once the page has added it. */
export function rootOf(object: Object3D): Object3D {
  let top = object;
  while (top.parent !== null) top = top.parent;
  return top;
}

export class Sight {
  readonly eye = new Vector3(Infinity, Infinity, Infinity);
  /** How strongly the lens magnifies: half the picture's height over the tangent it takes in. */
  lens = 1;
  private readonly frustum = new Frustum();
  private readonly view = new Matrix4();
  private readonly ray = new Ray();
  private readonly corner = new Vector3();
  private readonly hit = new Vector3();
  private walls: readonly Box3[] = [];
  /** The ways in which the outside shows. */
  private ways = ALL_WAYS;
  private whole = true;
  private count = 0;

  /** Whether the museum stands whole: in a section or on a floor's plan its walls hide nothing. */
  set standing(whole: boolean) {
    if (whole === this.whole) return;
    this.whole = whole;
    this.view.identity();
  }

  get standing(): boolean {
    return this.whole;
  }

  /** Turns to `camera` and returns how many times the view has changed so far, so that each layer knows whether it has sorted for this one. */
  look(camera: Camera): number {
    const view = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (view.equals(this.view)) return this.count;
    this.view.copy(view);
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.lens = Math.abs(camera.projectionMatrix.elements[5]);
    this.frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth);
    const { x, y, z } = this.eye;
    const inside = this.whole && indoors(x, y, z);
    this.ways = inside ? outlook(x, y, z) : ALL_WAYS;
    // From inside a wall's own box nothing can be said of what lies beyond it.
    this.walls = this.whole && !inside ? WALLS.filter((w) => w.distanceToPoint(this.eye) > 0.5) : [];
    this.count += 1;
    return this.count;
  }

  /** Whether any of the ball could be in the picture. */
  sees(ball: Sphere): boolean {
    return this.ways !== 0 && this.frustum.intersectsSphere(ball) && this.faces(ball) && !this.walls.some((w) => this.hides(w, ball));
  }

  /** Whether the outside shows in any of the ways the ball lies in. */
  private faces({ center, radius }: Sphere): boolean {
    if (this.ways === ALL_WAYS) return true;
    const [x, z] = [center.x - this.eye.x, center.z - this.eye.z];
    const away = Math.hypot(x, z);
    if (away <= radius) return true;
    const turn = WAYS_ROUND / (2 * Math.PI);
    const [middle, half] = [Math.atan2(z, x) * turn, Math.asin(radius / away) * turn];
    for (let k = Math.floor(middle - half); k <= middle + half; k += 1) {
      if ((this.ways >> ((k + 2 * WAYS_ROUND) % WAYS_ROUND)) & 1) return true;
    }
    return false;
  }

  /** Whether `w` stands between the eye and all of the ball: what a convex box hides from a point is convex, so the corners of the ball's box tell. */
  private hides(w: Box3, { center, radius }: Sphere): boolean {
    this.ray.origin.copy(this.eye);
    for (let k = 0; k < 8; k += 1) {
      this.corner.set(center.x + (k & 1 ? radius : -radius), center.y + (k & 2 ? radius : -radius), center.z + (k & 4 ? radius : -radius));
      const away = this.corner.distanceTo(this.eye);
      this.ray.direction.copy(this.corner).sub(this.eye).divideScalar(Math.max(away, 1e-6));
      const at = this.ray.intersectBox(w, this.hit);
      if (at === null || at.distanceTo(this.eye) > away) return false;
    }
    return true;
  }
}
