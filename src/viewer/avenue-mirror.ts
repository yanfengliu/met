/**
 * The picture of Fifth Avenue that the front's glass mirrors (src/model/avenue-glass.ts): the houses across it, 82nd Street between them, the trees and the sky, seen from before the
 * middle doors through a window as wide as the houses' line. It is taken once, after the first frame that stands before the front, and once more when the clouds are painted to the end;
 * what moves is left out of it, since it would stand still there.
 */
import { DepthTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, PerspectiveCamera, RGBFormat, UnsignedInt101111Type, WebGLRenderTarget } from 'three';
import type { Object3D, Scene, Vector3, WebGLRenderer } from 'three';

import { AVENUE_VIEW, avenuePicture } from '../model/avenue-glass.js';

const WIDTH = 3072;
const HEIGHT = 1280;
/** An eye west of this sees no pane's outer face. */
const BEFORE = -1.5;
/** What moves, by its name in the scene: the crowd, the street's cars and the fountains' water. */
const MOVES: ReadonlySet<string> = new Set(['movers', 'cars', 'fountain-spray']);

/** The camera that sees the houses' line from −`x` to `x` and `y[0]` to `y[1]`, wherever that lies off its own axis. */
export function avenueCamera(): PerspectiveCamera {
  const { eye, line, x, y, near, far } = AVENUE_VIEW;
  const camera = new PerspectiveCamera(75, WIDTH / HEIGHT, near, far);
  camera.position.set(...eye);
  // It looks east, so its right is south.
  camera.rotation.set(0, Math.PI, 0);
  const share = near / (line - eye[2]);
  camera.projectionMatrix.makePerspective((eye[0] - x) * share, (eye[0] + x) * share, (y[1] - eye[1]) * share, (y[0] - eye[1]) * share, near, far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld(true);
  return camera;
}

export class AvenueMirror {
  private taken: 'none' | 'first' | 'whole' = 'none';
  private target: WebGLRenderTarget | null = null;

  constructor(private readonly scene: Scene) {}

  /** Takes the picture if the eye stands before the front and there is none yet, or none under the whole sky (`whole`). Call after a frame, whose shadows it needs. Says whether it did. */
  take(renderer: WebGLRenderer, eye: Vector3, whole: boolean): boolean {
    if (eye.z < BEFORE || this.taken === 'whole' || (this.taken === 'first' && !whole)) return false;
    this.taken = whole ? 'whole' : 'first';
    const { scene } = this;
    const still: Object3D[] = [];
    scene.traverse((object) => { if (object.visible && MOVES.has(object.name)) still.push(object); });
    const { fog } = scene;
    const before = renderer.getRenderTarget(), exposure = renderer.toneMappingExposure;
    const target = this.target ??= picture();
    avenuePicture.shown.value = 0;
    avenuePicture.picture.value = avenuePicture.depth.value = null;
    for (const object of still) object.visible = false;
    scene.fog = null;
    // Plain light, as in every mirror (./light/frame-shader.ts).
    renderer.toneMappingExposure = 0;
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, avenueCamera());
    } finally {
      for (const object of still) object.visible = true;
      scene.fog = fog;
      renderer.toneMappingExposure = exposure;
      renderer.setRenderTarget(before);
    }
    avenuePicture.picture.value = target.texture;
    avenuePicture.depth.value = target.depthTexture;
    avenuePicture.shown.value = 1;
    return true;
  }
}

function picture(): WebGLRenderTarget {
  const depthTexture = new DepthTexture(WIDTH, HEIGHT, FloatType);
  depthTexture.minFilter = depthTexture.magFilter = NearestFilter;
  const target = new WebGLRenderTarget(WIDTH, HEIGHT, {
    format: RGBFormat, type: UnsignedInt101111Type, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 8, depthTexture,
  });
  target.texture.name = 'avenue';
  return target;
}
