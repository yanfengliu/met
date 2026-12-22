/** View-dependent light on the stone of the sculpture rooms. Reuse the
 * pool's reflected frustum but align it to each supporting surface. No
 * accumulation, no camera history and no reflections from other mirrors. */
import {
  Box3, Frustum, HalfFloatType, LinearMipmapLinearFilter, MathUtils, Matrix4,
  PerspectiveCamera, Vector3, WebGLRenderTarget,
} from 'three';
import type { Scene, WebGLRenderer } from 'three';

import { gloss } from '../model/collection/paving-gloss.js';
import type { Gloss } from '../model/collection/paving-gloss.js';
import { MAIN_FLOOR_Y } from '../model/frame.js';
import { CENTRE, HALFWIDTH, NORTH, SOUTH } from '../model/mmw/jaharis-plan.js';
import { BANK_FRONT_X, BEDS, COURT, TERRACE_Y } from '../model/roche-north/plan.js';
import { CourtReflection } from './court-reflection.js';
import { reflectedView } from './pool-light.js';

const axis = new Box3(new Vector3(SOUTH - 15, MAIN_FLOOR_Y, CENTRE - 10), new Vector3(NORTH + 13, 18, CENTRE + 10));

function panel(a: number, b: number, left: number, right: number, floor: number, plate: Gloss) {
  const area = new Box3(new Vector3(a, floor - .005, left), new Vector3(b, floor + .005, right));
  const room = new Box3(new Vector3(a - 2, floor, left - 1), new Vector3(b + 2, floor + 6, right + 1));
  return { area, room, floor, plate };
}

const greek = panel(SOUTH - 2, NORTH + 2, CENTRE - HALFWIDTH, CENTRE + HALFWIDTH, MAIN_FLOOR_Y, gloss.greek);
const court = panel(COURT.southX, BANK_FRONT_X, COURT.minZ - 8, COURT.maxZ + 8, MAIN_FLOOR_Y, gloss.court);
const lower = panel(BEDS.minX, BANK_FRONT_X, COURT.minZ, COURT.maxZ, TERRACE_Y, gloss.landing);
type Panel = ReturnType<typeof panel>;

function reflectance(p: Panel, eye: Vector3): number {
  if (eye.y <= p.floor) return 0;
  const margin = p === lower ? 14 : 6;
  const fall = 1 - MathUtils.smoothstep(p.room.distanceToPoint(eye), 0, margin);
  return MathUtils.smoothstep(eye.y - p.floor, .015, .28) * fall;
}

class ImagePlane {
  readonly target = new WebGLRenderTarget(512, 288, {
    type: HalfFloatType, minFilter: LinearMipmapLinearFilter, generateMipmaps: true,
  });
  readonly camera = new PerspectiveCamera();

  constructor(readonly panel: Panel) {
    this.target.texture.name = 'polished-stone';
  }

  draw(renderer: WebGLRenderer, scene: Scene, room: CourtReflection, eye: PerspectiveCamera, amount: number): void {
    const { floor, plate } = this.panel;
    if (!reflectedView(eye, this.camera, floor)) return;
    const target = renderer.getRenderTarget(), fog = scene.fog;
    scene.fog = null;
    try {
      renderer.setRenderTarget(this.target);
      // A pending full shadow refresh must include all the other wings.
      const full = renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate;
      renderer.render(full ? scene : room.drawList(), this.camera);
      plate.clip.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
      plate.colour.value = this.target.texture;
      plate.strength.value = amount;
    } finally {
      scene.fog = fog;
      renderer.setRenderTarget(target);
    }
  }
}

export class PavingLight {
  private readonly images = new Map<Panel, ImagePlane>();
  private readonly frustum = new Frustum();
  private readonly projection = new Matrix4();
  private atrium?: CourtReflection;
  private gallery?: CourtReflection;

  constructor(private readonly scene: Scene) {}

  /** Unbind both levels before any mirror pass, including that of the
   * pool. The oblique clip can leave a strip on the plane at grazing
   * angles. Sampling the active target there would be a feedback loop. */
  clear(): void {
    for (const { plate } of [greek, court, lower]) {
      plate.colour.value = null;
      plate.strength.value = 0;
    }
  }

  reflect(renderer: WebGLRenderer, eye: PerspectiveCamera): void {
    const list = eye.position.x < 0 ? [greek] : [court, lower];
    let prepared = false;
    for (const surface of list) {
      const amount = reflectance(surface, eye.position);
      if (amount === 0) continue;
      if (!prepared) {
        eye.updateMatrixWorld();
        this.projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.projection);
        prepared = true;
      }
      if (!this.frustum.intersectsBox(surface.area)) continue;
      const view = surface === greek
        ? this.gallery ??= new CourtReflection(this.scene, axis, false)
        : this.atrium ??= new CourtReflection(this.scene);
      let image = this.images.get(surface);
      if (!image) {
        image = new ImagePlane(surface);
        this.images.set(surface, image);
      }
      image.draw(renderer, this.scene, view, eye, amount);
    }
  }
}
