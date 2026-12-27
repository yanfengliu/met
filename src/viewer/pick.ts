/**
 * What a ray meets in the drawn model (docs/design/spec.md, Camera and Walk mode: Look target). Two queries over the same pieces:
 * - `distance`, what the zoom heads for: the distance to the first model surface drawn on screen, or to the workspace ground. Every surface stops the
 *   ray, glass included, so the zoom stops at a window as it does at a wall.
 * - `hit`, what a visitor looks at or points to: the nearest piece a query accepts (by its tag, src/build/types.ts `PieceTag`, and its distance),
 *   with its mesh, instance, distance and tag. A surface the query does not accept stops the ray, unless the query passes through transparent pieces
 *   and it is an untagged one (glass, water): an artwork in a vitrine is found through the glass, never through a wall or a glass door the query
 *   rejects. The walking eye's look target (src/walk/look.ts) runs it every frame; a pointer ray from an orbit-view click runs it the same way.
 * Only drawn instances count (the first `count` of a visible mesh, in a material three.js draws, on a layer the camera draws), at their current matrices, so a stand-in is met where
 * it is shown and landscape a floor view hides (src/viewer/floor-view.ts) is passed through; with the section cut on, a hit above the
 * cut on a material the cut clips is passed through, as the eye sees through the removed part.
 * Meshes the timeline did not build, viewer-side stand-ins such as a door's moving leaves, join with their own tags through `register` and leave
 * through `unregister`. They count as the timeline's do: drawn instances only, so an original hidden by the camera's layers drops out while its
 * stand-in counts; instance matrices in world space (the mesh itself untransformed); a mesh's bounding sphere, when it has one, trusted as the
 * renderer's culling trusts it, so a stand-in that moves keeps it current. One registered for the hit query alone (`zoom: false`), a closed door's
 * doorway that no camera draws for one (src/viewer/doorways.ts), is passed by `distance`, so the zoom heads only for what is drawn.
 * Each candidate instance is found by its bounding sphere, the ray taken into its frame and cast against its geometry's BVH (src/walk/bvh-cache.ts).
 * Reads the scene only.
 */
import { Box3, DoubleSide, Matrix4, Ray, Sphere, Vector3 } from 'three';
import type { BufferGeometry, Intersection, InstancedMesh, Layers, Material } from 'three';

import type { PieceTag } from '../build/types.js';
import type { GeometryBvhs } from '../walk/bvh-cache.js';
import { cutBySection } from './section-cut.js';

export interface PickCut {
  readonly enabled: boolean;
  readonly height: number;
}

/** A piece's tag by its mesh and instance (src/build/timeline.ts `Timeline.tagOf`). */
export type TagOf = (mesh: InstancedMesh, instance: number) => PieceTag | null;

/** What `hit` looks for. */
export interface HitQuery {
  /** Pass through untagged transparent pieces (glass, water); a tagged piece the query does not accept and every other surface still stop the ray. Default false: every surface stops it. */
  readonly throughTransparent?: boolean;
  /** Only surfaces nearer than this count, metres. Default: no limit. */
  readonly far?: number;
  /** Whether the query looks for this piece, met at this distance. Default: every piece. */
  readonly accept?: (tag: PieceTag | null, distance: number) => boolean;
}

/** The nearest accepted piece: its mesh, its instance, its distance along the ray (unit direction) and its tag. */
export interface PickHit {
  readonly mesh: InstancedMesh;
  readonly instance: number;
  readonly distance: number;
  readonly tag: PieceTag | null;
}

/** Called with each drawn instance's nearest surface along a ray, with its material. */
type Visit = (mesh: InstancedMesh, instance: number, distance: number, material: Material) => void;

const noTags: TagOf = () => null;
const acceptAll = (): boolean => true;
/**
 * Whether the ray goes on past a piece the query did not accept. Accepting a target and passing through are apart: only an untagged transparent piece
 * (glass, water) lets it on, and only when the query asks; a tagged piece the query rejects, a glass door out of reach for one, stops it as a wall does.
 */
const passes = (tag: PieceTag | null, material: Material, through: boolean): boolean => through && tag === null && material.transparent;

const GROUP = 16;

export class ModelPicker {
  private readonly groups = new WeakMap<InstancedMesh, { version: number; bounds: Sphere[] }>();
  private readonly spheres = new WeakMap<BufferGeometry, Sphere>();
  private readonly matrix = new Matrix4();
  private readonly inverse = new Matrix4();
  private readonly sphere = new Sphere();
  private readonly local = new Ray();
  private readonly point = new Vector3();
  private readonly hits: Intersection[] = [];
  /** Meshes registered after the picker was built, each with its tags, and those of them for the hit query alone. */
  private readonly registered = new Map<InstancedMesh, TagOf>();
  private readonly hitOnly = new Set<InstancedMesh>();

  constructor(
    private readonly meshes: readonly InstancedMesh[],
    private readonly bvhs: GeometryBvhs,
    private readonly groundY: number,
    private readonly cut: PickCut,
    /** The camera's layers: a mesh on none of them is not drawn, so the ray passes through it. */
    private readonly layers: Layers,
    private readonly tagOf: TagOf = noTags,
  ) {}

  /**
   * Adds meshes the timeline did not build, whose pieces' tags `tagOf` gives, to both queries, or with `zoom: false` to the hit query alone, the zoom's
   * `distance` passing them; their BVHs are built now, in the shared cache. A mesh registered again takes the new `tagOf` and `zoom`.
   */
  register(meshes: readonly InstancedMesh[], tagOf: TagOf, options: { readonly zoom?: boolean } = {}): void {
    for (const mesh of meshes) {
      this.registered.set(mesh, tagOf);
      if (options.zoom === false) this.hitOnly.add(mesh);
      else this.hitOnly.delete(mesh);
      this.bvhs.get(mesh.geometry);
    }
  }

  /** Takes registered meshes out of both queries. */
  unregister(meshes: readonly InstancedMesh[]): void {
    for (const mesh of meshes) {
      this.registered.delete(mesh);
      this.hitOnly.delete(mesh);
    }
  }

  /** The distance along `ray` (unit direction, world metres) to the first surface it meets, or null when it meets none. */
  distance(ray: Ray): number | null {
    let best = Number.POSITIVE_INFINITY;
    if (ray.direction.y < -1e-9) {
      const t = (this.groundY - ray.origin.y) / ray.direction.y;
      if (t > 0) best = t;
    }
    this.each(ray, false, () => best, (_mesh, _instance, t) => {
      best = Math.min(best, t);
    });
    return Number.isFinite(best) ? best : null;
  }

  /**
   * The nearest piece along `ray` (unit direction, world metres) that `query` accepts, before the ray stops: at the first surface it does not accept,
   * or with `throughTransparent` at the first such surface that is not an untagged transparent one. Null when there is none within `far`. The workspace
   * ground is no piece.
   */
  hit(ray: Ray, query: HitQuery = {}): PickHit | null {
    const accept = query.accept ?? acceptAll;
    const through = query.throughTransparent === true;
    // Where the ray stops (the nearest surface not accepted that it cannot pass), and the nearest accepted surface so far.
    const best: { stop: number; found: PickHit | null } = { stop: query.far ?? Number.POSITIVE_INFINITY, found: null };
    this.each(ray, true, () => Math.min(best.stop, best.found?.distance ?? Number.POSITIVE_INFINITY), (mesh, instance, t, material) => {
      const tag = (this.registered.get(mesh) ?? this.tagOf)(mesh, instance);
      if (accept(tag, t)) {
        if (best.found === null || t < best.found.distance) best.found = { mesh, instance, distance: t, tag };
      } else if (!passes(tag, material, through)) {
        best.stop = Math.min(best.stop, t);
      }
    });
    return best.found !== null && best.found.distance <= best.stop ? best.found : null;
  }

  /**
   * Calls `visit` with the nearest surface along `ray` of each drawn instance whose bounding sphere starts before `limit()` along it, nearer than that
   * limit, with its material; the meshes registered for the hit query alone only when it is the hit query's (`hit`).
   */
  private each(ray: Ray, hit: boolean, limit: () => number, visit: Visit): void {
    for (const mesh of this.meshes) this.eachInstance(mesh, ray, limit, visit);
    for (const mesh of this.registered.keys()) if (hit || !this.hitOnly.has(mesh)) this.eachInstance(mesh, ray, limit, visit);
  }

  private eachInstance(mesh: InstancedMesh, ray: Ray, limit: () => number, visit: Visit): void {
    if (!mesh.visible || mesh.count === 0 || !mesh.layers.test(this.layers)) return;
    let before = limit(); // Only visit can shorten the ray.
    if (mesh.boundingSphere !== null && !this.reaches(ray, mesh.boundingSphere, before)) return;
    const material = mesh.material;
    // A material three.js does not draw (an armour's walk proxy, src/model/collection/armour/far.ts) is no surface on screen.
    if (Array.isArray(material) || !material.visible) return;
    const geometry = mesh.geometry;
    const local = this.localSphere(geometry);
    const clipped = this.cut.enabled && cutBySection(material);
    const array = mesh.instanceMatrix.array;
    // Timeline instances are immutable and the hang is in room order. Skip distant rooms before
    // transforming individual instances. A moving door registered later always uses its live matrices.
    const groups = mesh.count >= GROUP * 2 && geometry.boundingBox && !this.registered.has(mesh)
      ? this.groupBounds(mesh, geometry.boundingBox) : undefined;
    for (let first = 0; first < mesh.count; first += GROUP) {
      const group = groups?.[first / GROUP];
      if (group && !this.reaches(ray, group, before)) continue;
      const end = Math.min(first + GROUP, mesh.count);
      for (let i = first; i < end; i++) {
        const offset = i * 16;
        if (!this.reachesInstance(ray, local, array, offset, before)) continue;
        this.matrix.fromArray(array, offset);
        const t = this.castInstance(ray, geometry, clipped, before);
        if (t < before) {
          visit(mesh, i, t, material);
          before = limit();
        }
      }
    }
  }

  /** Sphere.applyMatrix4 for an affine matrix, including the largest axis scale. Read its columns in place so a miss copies no matrix. */
  private reachesInstance(ray: Ray, local: Sphere, a: ArrayLike<number>, i: number, limit: number): boolean {
    if (a[i + 3] !== 0 || a[i + 7] !== 0 || a[i + 11] !== 0 || a[i + 15] !== 1) {
      this.matrix.fromArray(a, i);
      return this.reaches(ray, this.sphere.copy(local).applyMatrix4(this.matrix), limit);
    }
    const { x, y, z } = local.center;
    const xx = a[i] ?? 0, xy = a[i + 1] ?? 0, xz = a[i + 2] ?? 0;
    const yx = a[i + 4] ?? 0, yy = a[i + 5] ?? 0, yz = a[i + 6] ?? 0;
    const zx = a[i + 8] ?? 0, zy = a[i + 9] ?? 0, zz = a[i + 10] ?? 0;
    const radius = local.radius * Math.sqrt(Math.max(
      xx * xx + xy * xy + xz * xz,
      yx * yx + yy * yy + yz * yz,
      zx * zx + zy * zy + zz * zz,
    ));
    return reachesSphere(ray,
      xx * x + yx * y + zx * z + (a[i + 12] ?? 0),
      xy * x + yy * y + zy * z + (a[i + 13] ?? 0),
      xz * x + yz * y + zz * z + (a[i + 14] ?? 0),
      radius, limit);
  }

  private groupBounds(mesh: InstancedMesh, box: Box3): Sphere[] {
    const { version, count } = mesh.instanceMatrix;
    const saved = this.groups.get(mesh);
    if (saved?.version === version) return saved.bounds;
    const bounds: Sphere[] = [];
    const piece = new Box3();
    const group = new Box3();
    for (let i = 0; i < count; i++) {
      mesh.getMatrixAt(i, this.matrix);
      group.union(piece.copy(box).applyMatrix4(this.matrix));
      if ((i + 1) % GROUP === 0 || i === count - 1) {
        bounds.push(group.getBoundingSphere(new Sphere()));
        group.makeEmpty();
      }
    }
    this.groups.set(mesh, { version, bounds });
    return bounds;
  }

  /** Whether `ray` passes through `sphere` with some of it nearer than `limit`. */
  private reaches(ray: Ray, sphere: Sphere, limit: number): boolean {
    const { center, radius } = sphere;
    return reachesSphere(ray, center.x, center.y, center.z, radius, limit);
  }

  /** The nearest hit on one instance (matrix in `this.matrix`), or `best` when it has none nearer. */
  private castInstance(ray: Ray, geometry: BufferGeometry, clipped: boolean, best: number): number {
    const local = this.local;
    this.inverse.copy(this.matrix).invert();
    // Ray.applyMatrix4 moves the origin and turns and normalizes the direction.
    local.copy(ray).applyMatrix4(this.inverse);
    const bvh = this.bvhs.get(geometry);
    this.hits.length = 0;
    if (clipped) bvh.raycast(local, DoubleSide).forEach((h) => this.hits.push(h));
    else {
      const first = bvh.raycastFirst(local, DoubleSide);
      if (first !== null) this.hits.push(first);
    }
    let nearest = best;
    for (const hit of this.hits) {
      const p = this.point.copy(hit.point).applyMatrix4(this.matrix);
      if (clipped && p.y > this.cut.height) continue;
      const t = p.sub(ray.origin).dot(ray.direction);
      if (t > 1e-4 && t < nearest) nearest = t;
    }
    return nearest;
  }

  /** A sphere round the geometry's bounding box, kept per geometry; the geometry itself is not touched. */
  private localSphere(geometry: BufferGeometry): Sphere {
    const known = this.spheres.get(geometry);
    if (known !== undefined) return known;
    const box = geometry.boundingBox;
    const sphere = box === null ? new Sphere(new Vector3(), Number.POSITIVE_INFINITY) : box.getBoundingSphere(new Sphere());
    this.spheres.set(geometry, sphere);
    return sphere;
  }
}

/** Reject a sphere beyond the limit before finding the closest point, sharing the projection between the tests. */
function reachesSphere(ray: Ray, cx: number, cy: number, cz: number, radius: number, limit: number): boolean {
  const { origin, direction } = ray;
  const dx = cx - origin.x;
  const dy = cy - origin.y;
  const dz = cz - origin.z;
  const along = dx * direction.x + dy * direction.y + dz * direction.z;
  if (!(radius >= 0 && along - radius <= limit)) return false;
  if (along < 0) return dx * dx + dy * dy + dz * dz <= radius * radius;
  // Keep Ray.distanceSqToPoint's arithmetic at a tangent, including the addition before the subtraction.
  const x = origin.x + direction.x * along - cx;
  const y = origin.y + direction.y * along - cy;
  const z = origin.z + direction.z * along - cz;
  return x * x + y * y + z * z <= radius * radius;
}
