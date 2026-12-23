/**
 * The viewer: renderer, scene, environment, camera rig and section cut around one model root.
 * Renderer: WebGL2, MSAA, `preserveDrawingBuffer: true` (headless capture reads a blank canvas without it), ACES filmic tone mapping, sRGB output,
 * PCF soft shadows re-rendered only when the model or the cut changed, and local clipping for the section cut.
 */
import { ACESFilmicToneMapping, Mesh, PCFShadowMap, SRGBColorSpace, Scene, WebGLRenderer } from 'three';
import type { Box3, InstancedMesh, Material, Object3D, Texture } from 'three';

import { configureStage, resizeViewport } from '../simu/render.js';
import { Avenue } from './avenue.js';
import { PavingLight } from './paving-light.js';
import { EngelhardWater } from './engelhard-water.js';
import { CameraRig } from './camera-rig.js';
import { CapPass } from './cap-pass.js';
import { ContactShading, MAX_PIXELS, supportsContactShading } from './contact-shading.js';
import { createEnvironment } from './environment.js';
import type { Environment } from './environment.js';
import { RendererError, rendererFailureMessage } from './renderer-error.js';
import { SectionCut } from './section-cut.js';
import { withRoomPrograms } from './startup.js';
import { mirrorSteel, steelFacts } from './steel-environment.js';
import type { DetailBlend } from './detail-blend.js';
import type { SteelFacts } from './steel-environment.js';

export interface ViewerModel {
  readonly fountains?: boolean;
  readonly showAvenue?: boolean;
  readonly root: Object3D;
  readonly bounds: Box3;
  readonly casterBounds: Box3;
  readonly materials: Iterable<Material>;
  /** The meshes the section cap pass may draw (not transparent, cut by the plane): of each, only the pieces the cut passes through (./cap-pass.ts). */
  readonly capped: readonly InstancedMesh[];
}

const MAX_PIXEL_RATIO = 2;

/** The WebGL 2 renderer, or a RendererError that says WebGL 2 could not start and what to do (src/viewer/renderer-error.ts). */
function startRenderer(): WebGLRenderer {
  try {
    return new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  } catch (error) {
    throw new RendererError(rendererFailureMessage(error), { cause: error });
  }
}

export type MountViewer = (container: HTMLElement, model: ViewerModel) => Viewer;
export type UploadTexture = (map: Texture) => void;

export class Viewer {
  readonly water: EngelhardWater | null;
  private readonly paving: PavingLight | null;
  private readonly street: Avenue | null;
  readonly scene = new Scene();
  readonly rig: CameraRig;
  readonly cut = new SectionCut();
  readonly env: Environment;
  private readonly capPass: CapPass;
  private readonly contacts: ContactShading | null;
  private shadowsDirty = true;

  /** The renderer can submit the room's shader programs before the model is
   * ready. Attach its canvas and draw the environment once boot has the bounds. */
  static async start(boot: (mount: MountViewer, upload: UploadTexture) => Promise<void>): Promise<void> {
    const renderer = startRenderer();
    try {
      configureStage(renderer, {
        pixelRatio: window.devicePixelRatio, pixelRatioCap: MAX_PIXEL_RATIO,
        toneMapping: ACESFilmicToneMapping, exposure: 1, colorSpace: SRGBColorSpace,
        shadowType: PCFShadowMap, shadowAutoUpdate: false,
      });
      renderer.localClippingEnabled = true;
      await withRoomPrograms(renderer, () => {
        return boot((container, model) => new Viewer(container, model, renderer), map => {
          renderer.initTexture(map);
          renderer.getContext().flush();
        });
      });
    } catch (error) {
      renderer.dispose();
      throw error;
    }
  }

  private constructor(
    private readonly container: HTMLElement,
    private readonly model: ViewerModel,
    readonly renderer: WebGLRenderer,
  ) {
    const r = this.renderer;
    r.domElement.setAttribute('aria-label', 'The model of the building; drag to orbit, wheel or pinch to zoom, right-drag to pan');
    r.domElement.setAttribute('role', 'img');
    r.domElement.dataset['testid'] = 'canvas';
    container.appendChild(r.domElement);

    this.env = createEnvironment(r, this.scene, model.bounds, model.casterBounds);
    this.street = model.showAvenue ? new Avenue() : null;
    if (this.street) this.scene.add(this.street);
    this.contacts = supportsContactShading(r) ? new ContactShading() : null;
    this.paving = this.contacts && model.fountains ? new PavingLight(this.scene) : null;
    this.water = model.fountains ? new EngelhardWater(this.scene, this.contacts !== null) : null;
    this.attach(model.materials);
    this.capPass = new CapPass(model.capped, this.cut.capMaterial);
    this.scene.add(model.root);
    this.rig = new CameraRig(r.domElement, this.env.groundY);
    this.resize();
  }

  /**
   * Gives `materials` what every material the viewer draws takes: the section cut's plane (./section-cut.ts) and, to polished steel
   * (src/build/steel.ts), the steel environment (./steel-environment.ts): the model's as the viewer is made, the detail layer's (src/main.ts) and
   * the stand-ins `compile` links.
   */
  attach(materials: Iterable<Material>): void {
    const all = [...materials];
    this.cut.attach(all);
    mirrorSteel(all, this.env.steel);
  }

  /** What polished steel among `materials` mirrors and is lit by (./steel-environment.ts `steelFacts`): `window.__met.steel`. */
  steelFacts(materials: Iterable<Material>): SteelFacts {
    return steelFacts(materials, this.env.steel, this.scene);
  }

  resize(): void {
    const { width, height } = resizeViewport(this.renderer, this.container, true);
    this.rig.resize(width, height);
  }

  /** The room pass links its linear programs at the first draw. A section, a
   * floor or a canvas outside its limits starts with fog and tone mapping.
   * Submit those links together once the initial camera and cut are in place. */
  prepareCanvas(): void {
    const { width, height } = this.renderer.domElement;
    if (this.contacts && !this.cut.enabled && width * height <= MAX_PIXELS) return;
    this.renderer.compile(this.scene, this.rig.camera);
  }

  /**
   * Links the programs of the materials of the stand-ins `make` gives, for each way a frame draws the scene: on the canvas, with the fog and the tone
   * mapping, and with contact shading into its room, without them (./contact-shading.ts); each against the scene's lights and with the cut's plane,
   * as `attach` gives it, so that drawing them later links no program (src/viewer/detail-layer.ts). Each way takes a stand-in of its own, since three.js
   * waits on a material's latest program alone. Resolves when every program is linked, through three.js's `compileAsync`, which waits on the
   * GPU's parallel compile where the browser has it.
   */
  compile(make: () => Object3D): Promise<unknown> {
    const { renderer, scene, rig } = this;
    const cut = (object: Object3D): Object3D => {
      object.traverse((o) => { if (o instanceof Mesh) this.attach(Array.isArray(o.material) ? o.material : [o.material as Material]); });
      return object;
    };
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(null);
    try {
      const waits: Promise<unknown>[] = [renderer.compileAsync(cut(make()), rig.camera, scene)];
      if (this.contacts) waits.push(this.contacts.compile(renderer, scene, rig.camera, cut(make())));
      return Promise.all(waits);
    } finally {
      renderer.setRenderTarget(target);
    }
  }

  /** The shadow map is re-rendered on the next frame; call after the model moved or the cut changed. */
  markShadowsDirty(): void {
    this.shadowsDirty = true;
  }

  render(blends: readonly DetailBlend[] = []): void {
    const { renderer, scene, rig } = this;
    rig.updateClipping();
    this.street?.update(rig.camera.position, this.cut.enabled);
    if (this.shadowsDirty) {
      renderer.shadowMap.needsUpdate = true;
      this.shadowsDirty = false;
    }
    this.paving?.clear();
    this.water?.reflect(renderer, rig.camera);
    if (!this.cut.enabled) this.paving?.reflect(renderer, rig.camera);
    if (this.contacts && !this.cut.enabled) this.contacts.render(renderer, scene, rig.camera, blends);
    else {
      renderer.render(scene, rig.camera);
      if (this.cut.enabled) this.renderCap();
    }
  }

  /** Renders `frames` frames, each with a shadow update and a GPU sync, and returns the mean milliseconds per frame. Changes no model state. */
  benchmark(frames: number): number {
    const gl = this.renderer.getContext();
    const pixel = new Uint8Array(4);
    this.render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const start = performance.now();
    for (let i = 0; i < frames; i += 1) {
      this.renderer.shadowMap.needsUpdate = true;
      this.render();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
    return (performance.now() - start) / Math.max(1, frames);
  }

  /** The GPU and driver the page renders with, as WebGL reports them. */
  gpu(): string {
    const gl = this.renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return String(info === null ? gl.getParameter(gl.RENDERER) : gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  }

  /** The back-face pass that makes cut solids read as solid (src/viewer/section-cut.ts), over the pieces the cut passes through (./cap-pass.ts). */
  private renderCap(): void {
    if (this.capPass.update(this.cut.height) === 0) return;
    const { renderer } = this;
    renderer.autoClear = false;
    renderer.render(this.capPass.scene, this.rig.camera);
    renderer.autoClear = true;
  }
}
