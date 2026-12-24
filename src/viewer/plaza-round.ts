/**
 * What stands round a fountain, in all directions at once, for its water to mirror where the page's own frame does not hold it (src/planting/behind.ts `ROUND`):
 * the museum's front, the steps, the trees, the avenue's houses and the sky, taken once from over the middle of the north fountain. The south fountain reads the
 * same picture left for right: the plaza is laid out alike on both sides of its steps. Whoever walks about is not in it, and trees stand in it as their masses.
 */
import { CubeCamera, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Scene, Vector3, WebGLCubeRenderTarget } from 'three';
import type { Object3D, PerspectiveCamera, WebGLRenderer } from 'three';

import { FOUNTAIN_FRAMES } from '../model/site/plaza.js';
import { ROUND, ROUND_UP } from '../planting/behind.js';
import { indoors } from '../planting/outlook.js';
import { LEAVES } from '../planting/presence.js';

/** Pixels along each side of the six faces: what a wave shows of the plaza is never sharp. */
const SIDE = 256;
/** From farther off than this no water shows what it mirrors, metres. */
const REACH = 260;

/** The model's steps that stand round the fountains, by the beginnings of their names; what a room holds behind the front's windows is none of them. */
const STANDS = /^(hunt-(?!roof|galleries)|mmw-(north|south)-(orders|walls|cornices|windows)|steps-|plaza-(?!fountain-water))/;
/** Of the page's own things (./avenue.ts), and of the scene's, what stands still. */
const STILL = new Set(['outskirts', 'sky', 'sun', '']);

export class PlazaRound {
  private readonly view = new Scene();
  private readonly middle = new Vector3();
  private stands: readonly Object3D[] | null = null;
  private camera: CubeCamera | null = null;
  private frames = 0;
  private taken = false;

  constructor(private readonly scene: Scene) {
    FOUNTAIN_FRAMES.forEach((frame) => {
      const at = new Vector3().setFromMatrixPosition(frame);
      if (at.x > 0) this.middle.copy(at).setY(at.y + ROUND_UP);
    });
  }

  /**
   * Takes the picture if the eye may need it and it is not there yet; call before a frame is drawn, with the exposure at 0 (./light/frame-shader.ts). The page's
   * second frame takes it: the clouds are then painted small (./light/clouds.ts), which is as fine as this picture is.
   */
  take(renderer: WebGLRenderer, eye: PerspectiveCamera): void {
    // The page's first frame links its programs all at once (./contact-shading.ts); this would ask for them one by one.
    this.frames += 1;
    if (this.taken || this.frames === 1) return;
    const { x, y, z } = eye.position;
    if (eye.position.distanceTo(this.middle) > REACH || indoors(x, y, z)) return;
    const camera = (this.camera ??= this.make());
    const { fog } = this.scene;
    const leaves = LEAVES.shown.value;
    this.scene.fog = null;
    LEAVES.shown.value = 0;
    try {
      camera.update(renderer, this.drawList());
    } finally {
      this.scene.fog = fog;
      LEAVES.shown.value = leaves;
    }
    ROUND.picture.value = camera.renderTarget.texture;
    ROUND.shown.value = 1;
    this.taken = true;
  }

  private make(): CubeCamera {
    const target = new WebGLCubeRenderTarget(SIDE, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
    target.texture.name = 'plaza-round';
    const camera = new CubeCamera(0.2, 4000, target);
    camera.position.copy(this.middle);
    return camera;
  }

  /** The scene's own objects in another scene's list: they stay where they are, and keep their parents (./court-reflection.ts). */
  private drawList(): Scene {
    const { scene, view } = this;
    view.background = scene.background;
    view.environment = scene.environment;
    view.environmentIntensity = scene.environmentIntensity;
    view.environmentRotation.copy(scene.environmentRotation);
    const draws = view.children;
    draws.length = 0;
    for (const child of scene.children) {
      if (child.name === 'model') draws.push(...(this.stands ??= child.children.filter(({ name }) => STANDS.test(name))));
      else if (child.name === 'fifth-avenue-environment') draws.push(...child.children.filter(({ name }) => STILL.has(name)));
      else if (STILL.has(child.name) || child.name.startsWith('sun-')) draws.push(child);
    }
    return view;
  }
}
