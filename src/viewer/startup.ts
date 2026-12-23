/** Start linking the shaders of the sky, its clouds and the reflection maps while
 * the CPU builds the model. The real sky and the steel's court still draw once,
 * at full size, in createEnvironment. */
import { Mesh, PMREMGenerator, Vector3, WebGLRenderTarget } from 'three';
import type { BufferGeometry, Material, Scene, WebGLRenderer } from 'three';
import type { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

import { supportsRoomReflections } from './environment.js';
import { Clouds } from './light/clouds.js';
import { skyDome, withReflectedGround } from './light/sky-dome.js';
import { steelEnvironmentScene } from './steel-environment.js';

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

/** Stand-ins for what the environment draws before the first frame. Only their
 * programs count, so the sun stands anywhere and the sky has no picture yet. */
interface Sources {
  readonly clouds: Clouds;
  readonly dome: Mesh;
  readonly court: Scene;
}

function sources(): Sources {
  const up = new Vector3(0, 1, 0);
  return { clouds: new Clouds(up), dome: skyDome(null, null, up, [0, 0, 0]), court: steelEnvironmentScene() };
}

function release({ clouds, dome, court }: Sources): void {
  clouds.dispose();
  for (const root of [dome, court]) {
    root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      (object.geometry as BufferGeometry).dispose();
      (object.material as Material).dispose();
    });
  }
}

/** Compile for the same linear output as the reflection passes. The texture size
 * defines in the shaders still come from the full-size PMREM. A single pixel is
 * enough to select the program without allocating a second set of reflection maps. */
function submit(renderer: WebGLRenderer, generator: PMREMGenerator, { clouds, dome, court }: Sources): void {
  const target = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const level = renderer.getActiveMipmapLevel();
  const xr = renderer.xr.enabled;
  const linear = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  try {
    renderer.setRenderTarget(linear);
    clouds.link(renderer);
    withReflectedGround(dome, (sky) => { generator.fromScene(sky).dispose(); });
    generator.fromScene(court, 0.02).dispose();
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
export async function withSkyPrograms(renderer: WebGLRenderer, build: () => void | Promise<void>): Promise<void> {
  if (!supportsRoomReflections(renderer.extensions)) {
    await build();
    return;
  }
  const drawn = sources();
  const generator = new PMREMGenerator(compiler(renderer));
  try {
    submit(renderer, generator, drawn);
    await build();
  } finally {
    generator.dispose();
    release(drawn);
  }
}
