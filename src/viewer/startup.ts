/** Start linking the room's shaders while the CPU builds the model. The real room
 * and polished steel still draw once, at full size, in createEnvironment. */
import { PMREMGenerator, WebGLRenderTarget } from 'three';
import type { WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

import { supportsRoomReflections } from './environment.js';

/** PMREMGenerator exposes the conversion shaders for imported maps, but the
 * scene blur and GGX convolution are made only by fromScene. Give that traversal
 * a private receiver whose draws submit the real materials to compile. It inherits
 * the context and read methods. Nothing replaces a method on the page's renderer. */
function compiler(renderer: WebGLRenderer): WebGLRenderer {
  const pass = Object.create(renderer) as WebGLRenderer;
  pass.render = (objects, camera) => { renderer.compile(objects, camera); };
  pass.setRenderTarget = () => { /* Keep the linear target bound for every pass. */ };
  return pass;
}

/** The contact estimate and saved patch use linear output. The final composite
 * uses the canvas colour space. Ask each quad for its actual mesh and camera. */
export function linkContactPasses(renderer: WebGLRenderer, estimate: FullScreenQuad, save: FullScreenQuad, display: FullScreenQuad): void {
  const pass = compiler(renderer);
  estimate.render(pass);
  save.render(pass);
  const target = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const level = renderer.getActiveMipmapLevel();
  try {
    renderer.setRenderTarget(null);
    display.render(pass);
  } finally {
    renderer.setRenderTarget(target, face, level);
  }
}

/** Compile for the same linear output as the reflection passes. The texture size
 * defines in the shaders still come from the full-size PMREM. A single pixel is
 * enough to select the program without allocating a second set of reflection maps. */
function submit(renderer: WebGLRenderer, generator: PMREMGenerator, room: RoomEnvironment): void {
  const target = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const level = renderer.getActiveMipmapLevel();
  const xr = renderer.xr.enabled;
  const linear = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  try {
    renderer.setRenderTarget(linear);
    generator.fromScene(room, 0.04).dispose();
    // Issue the links now. Waiting for the frame loop to flush would lose the
    // overlap with the synchronous Timeline. No readback or fence waits here.
    renderer.getContext().flush();
  } finally {
    renderer.xr.enabled = xr;
    renderer.setRenderTarget(target, face, level);
    linear.dispose();
  }
}

/** Keep the prelinked materials alive until the real environment has acquired
 * its programs. Disposing them earlier drops the program cache's last references. */
export async function withRoomPrograms(renderer: WebGLRenderer, build: () => void | Promise<void>): Promise<void> {
  if (!supportsRoomReflections(renderer.extensions)) {
    await build();
    return;
  }
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(compiler(renderer));
  try {
    submit(renderer, generator, room);
    await build();
  } finally {
    generator.dispose();
    room.dispose();
  }
}
