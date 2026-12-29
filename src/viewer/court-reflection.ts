/** Reflected rays from the pool see the atrium, arcade, adjacent
 * galleries, cafe and park. The mass of the surrounding wings hides
 * the rest of the collection. Clip the gallery batches to that volume. */
import { Box3, Color, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Scene, StaticDrawUsage, Vector3 } from 'three';
import type { Camera, Object3D, WebGLRenderer } from 'three';
import { COURT, COURT_EAVE_Y, COURT_WATER } from '../model/roche-north/plan.js';

const court = new Box3(
  new Vector3(COURT.southX - 9, COURT_WATER - .01, COURT.minZ - 20),
  new Vector3(COURT.maxX + 6, COURT_EAVE_Y + 12, COURT.maxZ + 14),
);

function inRoom(room: Box3, mesh: InstancedMesh, matrix: Matrix4, box: Box3): InstancedMesh | null {
  const all = mesh.boundingBox;
  if (!all) return mesh;
  if (!room.intersectsBox(all)) return null;
  if (mesh.count === 1 || room.containsBox(all)) return mesh;
  // Keep custom instance attributes paired with their original slots,
  // including the folded proxies of the streamed figures.
  const local = mesh.geometry.boundingBox;
  if (!local || Object.values(mesh.geometry.attributes).some(a => a instanceof InstancedBufferAttribute)) return mesh;
  const slots: number[] = [];
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    if (room.intersectsBox(box.copy(local).applyMatrix4(matrix))) slots.push(i);
  }
  if (slots.length === 0) return null;
  if (slots.length === mesh.count) return mesh;
  const group = new InstancedMesh(mesh.geometry, mesh.material, slots.length);
  const color = new Color();
  group.layers = mesh.layers;
  group.receiveShadow = mesh.receiveShadow;
  group.renderOrder = mesh.renderOrder;
  slots.forEach((slot, i) => {
    mesh.getMatrixAt(slot, matrix);
    group.setMatrixAt(i, matrix);
    if (mesh.instanceColor) {
      mesh.getColorAt(slot, color);
      group.setColorAt(i, color);
    }
  });
  return group;
}

const identity = new Matrix4();

/** The Hall's long, flat batches often reach the mirror with a corner of their bounding sphere alone.
 * Use the timeline's world boxes for its fixed stonework and fittings, with room for the float instance matrices.
 * Leave the live layers, folded slots, clipped copies and anything that can move vertices to their usual tests. */
function hallBox(mesh: InstancedMesh): Box3 | null {
  if (!mesh.name.startsWith('hunt-') && !mesh.name.startsWith('great-hall-')) return null;
  if (!mesh.frustumCulled || mesh.matrixAutoUpdate || mesh.children.length > 0 || mesh.instanceMatrix.usage !== StaticDrawUsage) return null;
  if (!(mesh.material instanceof MeshStandardMaterial) || mesh.material.displacementMap || mesh.morphTexture) return null;
  if (!mesh.boundingBox || Object.values(mesh.geometry.attributes).some(a => a instanceof InstancedBufferAttribute)) return null;
  return mesh.boundingBox.clone().expandByScalar(0.025);
}

/** A read-only draw list over the existing objects. Three's add() would
 * reparent them. Leave the actual graph, matrices and masks with the main
 * scene. Include the live door and detail groups and keep every light.
 * A full shadow map always sees the original scene, even when the floor draws first. */
export class CourtReflection {
  private readonly view = new Scene();
  private readonly keep: Object3D[] = [];
  private readonly root: Object3D | undefined;
  private readonly hall: { boxes: (Box3 | null)[]; frustum: Frustum; clip: Matrix4 } | null;

  constructor(private readonly scene: Scene, room: Box3 = court, exterior = true, greatHall = false) {
    const box = new Box3(), matrix = new Matrix4();
    this.root = scene.children.find(child => child.name === 'model');
    for (const group of this.root?.children ?? []) {
      // The west curtain wall faces Central Park. Even trees beyond
      // the museum reflect in the water between the vertical mullions.
      if (group.name.startsWith('site-')) {
        if (exterior) this.keep.push(group);
        continue;
      }
      for (const child of group.children) {
        const item = child instanceof InstancedMesh ? inRoom(room, child as InstancedMesh, matrix, box) : child;
        if (item) this.keep.push(item);
      }
    }
    this.hall = greatHall ? {
      boxes: this.keep.map(item => item instanceof InstancedMesh ? hallBox(item as InstancedMesh) : null),
      frustum: new Frustum(), clip: new Matrix4(),
    } : null;
    this.view.background = scene.background;
    this.view.environment = scene.environment;
    this.view.environmentIntensity = scene.environmentIntensity;
    this.view.environmentRotation.copy(scene.environmentRotation);
  }

  /**
   * Keep the renderer's set of sun lights for both the reflection and the next view. It keeps one set per Scene and otherwise
   * has to look up the program for each material twice, even though the same six lights are present in both.
   * A new shadow of the building still needs the full graph. Moving shadows need only the movers, in both lists.
   */
  render(renderer: WebGLRenderer, camera: Camera, needsBuilding: boolean, ...extra: Object3D[]): void {
    const view = this.drawList(camera);
    view.children.push(...extra);
    if (needsBuilding) {
      renderer.render(view, camera);
      return;
    }
    const { scene } = this, all = scene.children;
    scene.children = view.children;
    try {
      renderer.render(scene, camera);
    } finally {
      scene.children = all;
    }
  }

  drawList(camera?: Camera): Scene {
    const draws = this.view.children;
    draws.length = 0;
    for (const child of this.scene.children) {
      if (child !== this.root) draws.push(child);
      else if (!this.hall || !camera) draws.push(...this.keep);
      else {
        // This is the widened reflected camera, including its tilted near plane at the floor.
        const { boxes, frustum, clip } = this.hall;
        frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
        for (let i = 0; i < this.keep.length; i++) {
          const item = this.keep[i], box = boxes[i];
          if (item && (!box || frustum.intersectsBox(box) || !item.matrix.equals(identity) || !item.matrixWorld.equals(identity))) draws.push(item);
        }
      }
    }
    return this.view;
  }
}
