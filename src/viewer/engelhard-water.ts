/** A separate display layer, like the door leaves. The installed solids,
 * stance, unobstructed pick and collision stay in the building. Keep this
 * layer out of unrelated views and the section, including its GPU work. */
import { Box3, Frustum, Matrix4, Vector3 } from 'three';
import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';

import { makeJets } from '../model/roche-north/fountain-flow.js';
import { COURT, COURT_EAVE_Y, COURT_POOL, COURT_WATER } from '../model/roche-north/plan.js';
import { PoolWaves } from '../model/roche-north/pool-waves.js';
import { PoolLight } from './pool-light.js';
import { PoolSpray } from './pool-spray.js';

const bounds = new Box3(
  new Vector3(COURT_POOL.minX + .29, COURT_WATER, COURT_POOL.minZ + .29),
  new Vector3(COURT_POOL.maxX - .29, COURT_WATER + 1.62, COURT_POOL.maxZ - .29),
);

export interface WaterFacts {
  readonly visible: boolean;
  readonly time: number;
  readonly drops: number;
  readonly jets: number;
}

class Water {
  readonly waves = new PoolWaves(makeJets());
  readonly spray = new PoolSpray(this.waves.jets);
  readonly light: PoolLight;

  constructor(scene: Scene, hdr: boolean) {
    this.light = new PoolLight(this.waves, hdr);
    scene.add(this.light.surface, this.spray.root);
    this.draw();
  }

  draw(): void {
    this.light.update();
    this.spray.update(this.waves.time);
  }
}

export class EngelhardWater {
  private visible = false;
  private water: Water | null = null;
  private readonly frustum = new Frustum();
  private readonly projection = new Matrix4();

  constructor(private readonly scene: Scene, private readonly hdr: boolean) {}

  /** Eye within the building or its colonnade, with at least part of the
   * pool or an arc in view. The frustum check includes oblique walk views. */
  private inView(eye: PerspectiveCamera): boolean {
    const { x, y, z } = eye.position;
    if (x < COURT.southX - 3 || x > COURT.maxX + 1 || y < COURT_WATER || y > COURT_EAVE_Y + 2
      || z < COURT.minZ - 3 || z > COURT.maxZ + 3) return false;
    eye.updateMatrixWorld();
    this.projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    return this.frustum.setFromProjectionMatrix(this.projection).intersectsBox(bounds);
  }

  frame(eye: PerspectiveCamera, cut: boolean, seconds: number): boolean {
    const show = !cut && this.inView(eye);
    const changed = show !== this.visible;
    this.visible = show;
    if (show && !this.water) this.water = new Water(this.scene, this.hdr);
    if (!this.water) return false;
    const { light, spray, waves } = this.water;
    if (changed) {
      light.surface.visible = show;
      spray.root.visible = show;
    }
    if (show && !changed && waves.step(seconds)) {
      this.water.draw();
      return true;
    }
    return changed;
  }

  /** The jets and rings as they were at the start. */
  restart(): void {
    this.water?.waves.reset();
    this.water?.draw();
  }

  reflect(renderer: WebGLRenderer, eye: PerspectiveCamera): void {
    if (this.visible) this.water?.light.reflect(renderer, this.scene, eye);
  }

  get facts(): WaterFacts | null {
    if (!this.water) return null;
    return { visible: this.visible, time: this.water.waves.time, drops: this.water.spray.drops.count,
      jets: this.water.waves.jets.length };
  }
}
