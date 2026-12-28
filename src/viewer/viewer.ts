/**
 * The viewer: renderer, scene, environment, camera rig and section cut around one model root.
 * Renderer: WebGL2, MSAA, `preserveDrawingBuffer: true` (headless capture reads a blank canvas without it), the page's own film curve (./light/film.ts), sRGB output,
 * the sun's shadows in three maps, the still ones drawn again only when the model or the cut changed (./light/sun-shadows.ts), and local clipping for the section cut.
 */
import { BackSide, Color, CustomToneMapping, Group, InstancedMesh, Mesh, MeshDepthMaterial, PCFShadowMap, PlaneGeometry, SRGBColorSpace, Scene, Vector3, WebGLRenderer } from 'three';
import type { Box3, Material, Object3D, Ray } from 'three';

import { configureStage, resizeViewport } from '../simu/render.js';
import type { BuiltStep } from '../build/timeline.js';
import type { Grown } from '../planting/grow.js';
import { SEEDLING } from '../planting/seedling.js';
import { Avenue } from './avenue.js';
import { flatFromFirstCorner } from './flat-corner.js';
import { AvenueMirror } from './avenue-mirror.js';
import { FloorMirror } from './floor-mirror.js';
import { PavingLight } from './paving-light.js';
import { PlazaRound } from './plaza-round.js';
import { EngelhardWater } from './engelhard-water.js';
import { CameraRig } from './camera-rig.js';
import { Arrivals, atOnce } from './arrivals.js';
import { CapPass } from './cap-pass.js';
import { ContactShading, supportsContactShading } from './contact-shading.js';
import { EarlyLinks } from './early-links.js';
import type { Drawn } from './early-links.js';
import { createEnvironment, groundMaterial } from './environment.js';
import type { Environment } from './environment.js';
import { Eye } from './light/eye.js';
import { Gaze } from './light/gaze.js';
import { installField } from './light/field-shader.js';
import { FIELD_GRIDS, FIELD_OPEN } from './light/field-shape.js';
import { installFrame } from './light/frame-shader.js';
import { FieldUniforms, LightField } from './light/light-field.js';
import type { LoadedField } from './light/light-field.js';
import { skyDome } from './light/sky-dome.js';
import { installSunShadows } from './light/sun-shadows.js';
import { MAX_PIXELS, pixelRatio } from './pixel-ratio.js';
import { ProgramCheck } from './program-check.js';
import { RendererError, rendererFailureMessage } from './renderer-error.js';
import { SectionCut } from './section-cut.js';
import { withSkyPrograms } from './startup.js';
import { mirrorSteel, steelFacts } from './steel-environment.js';
import type { DetailBlend } from './detail-blend.js';
import type { SteelFacts } from './steel-environment.js';

export interface ViewerModel {
  readonly fountains?: boolean;
  readonly showAvenue?: boolean;
  /** What the surroundings are made of (./head-start.ts); without it they are grown when they are made. */
  readonly grown?: Grown | undefined;
  /** The traced light (./light/light-field.ts). */
  readonly light: LoadedField;
  readonly root: Object3D;
  readonly bounds: Box3;
  readonly casterBounds: Box3;
  readonly materials: Iterable<Material>;
  /** The meshes the section cap pass may draw (not transparent, cut by the plane): of each, only the pieces the cut passes through (./cap-pass.ts). */
  readonly capped: readonly InstancedMesh[];
}

/** The farthest a camera travels in one frame, in metres; past it, it was put there, and the eye has had its time. */
const CARRIED = 6;

/** The WebGL 2 renderer, or a RendererError that says WebGL 2 could not start and what to do (src/viewer/renderer-error.ts). */
function startRenderer(): WebGLRenderer {
  try {
    const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    flatFromFirstCorner(renderer.getContext());
    return renderer;
  } catch (error) {
    throw new RendererError(rendererFailureMessage(error), { cause: error });
  }
}

/** What the page has of the renderer while it builds the model. */
export interface Boot {
  readonly mount: (container: HTMLElement, model: ViewerModel) => Viewer;
  /** Asks for the shader programs of one step's pieces, as soon as the step is collected, but for those that `waits` keeps for after the first picture (./early-links.ts). */
  readonly drawn: (pieces: Iterable<Drawn>, waits?: (piece: Drawn) => boolean) => void;
  /** Asks for the programs of all that stands round the museum (./avenue.ts). */
  readonly surrounded: () => void;
  /** Resolves when the driver has every program asked for by now, and tells how large a share it has meanwhile. */
  readonly linked: (tell: (share: number) => void) => Promise<void>;
  /** What was kept for after the first picture (./arrivals.ts). */
  readonly later: (steps: readonly BuiltStep[]) => Arrivals | null;
}

export class Viewer {
  readonly water: EngelhardWater | null;
  private readonly paving: PavingLight | null;
  private readonly floors: FloorMirror | null;
  private readonly across: AvenueMirror | null;
  private readonly plaza: PlazaRound | null;
  private readonly street: Avenue | null;
  readonly scene = new Scene();
  readonly rig: CameraRig;
  readonly env: Environment;
  private readonly capPass: CapPass;
  /** How bright the page draws the world (./light/eye.ts). */
  readonly eye = new Eye();
  private readonly gaze: Gaze;
  private readonly meets = (ray: Ray): number | null => this.rig.pick?.(ray) ?? null;
  private readonly lookedFrom = new Vector3(Infinity, 0, 0);
  private readonly toward = new Vector3();
  private lookedInCut = false;
  private drawnStops = Infinity;
  private drawnWhite: readonly number[] = [1, 1, 1];

  /** The renderer can submit the sky's shader programs before the model is
   * ready. Attach its canvas and draw the environment once boot has the bounds. */
  static async start(boot: (stage: Boot) => Promise<void>): Promise<void> {
    const renderer = startRenderer();
    try {
      configureStage(renderer, {
        // Until the canvas has its size (`resize`).
        pixelRatio: 1, pixelRatioCap: 1,
        // Until the first frame sets the eye's: the reflection maps drawn before it hold plain light (./light/frame-shader.ts).
        toneMapping: CustomToneMapping, exposure: 0, colorSpace: SRGBColorSpace,
        shadowType: PCFShadowMap, shadowAutoUpdate: false,
      });
      renderer.localClippingEnabled = true;
      const programs = new ProgramCheck(renderer);
      installFrame();
      installSunShadows();
      installField(FIELD_GRIDS, FIELD_OPEN);
      const uniforms = new FieldUniforms();
      const cut = new SectionCut();
      const contacts = supportsContactShading(renderer) ? new ContactShading() : null;
      contacts?.link(renderer);
      const early = contacts === null ? null : new EarlyLinks(renderer, cut);
      // The sky here sees the sun's maps. The reflection pass in withSkyPrograms links a different program and releases its stand-in before the first frame.
      early?.link(new Group().add(new Mesh(new PlaneGeometry(), groundMaterial()), skyDome(null, null, new Vector3(0, 1, 0), [0, 0, 0])));
      await withSkyPrograms(renderer, () => boot({
        mount: (container, model) => new Viewer(container, model, renderer, cut, contacts, uniforms, programs),
        drawn: (pieces, waits) => { early?.take(pieces, waits); },
        surrounded: () => {
          if (!early) return;
          // The street stems and far curb have instance colours and cast from their back faces (../planting/street-shade.ts). The model casts from both.
          const shadow = new InstancedMesh(new PlaneGeometry(), new MeshDepthMaterial({ side: BackSide }), 1);
          shadow.setColorAt(0, new Color());
          early.link(new Avenue(cut, SEEDLING).add(shadow));
        },
        linked: (tell) => early?.linked(tell) ?? Promise.resolve(),
        later: (steps) => (early === null ? null : new Arrivals(steps, early, atOnce(navigator.hardwareConcurrency))),
      }));
      early?.close();
    } catch (error) {
      renderer.dispose();
      throw error;
    }
  }

  private constructor(
    private readonly container: HTMLElement,
    private readonly model: ViewerModel,
    readonly renderer: WebGLRenderer,
    readonly cut: SectionCut,
    private readonly contacts: ContactShading | null,
    uniforms: FieldUniforms,
    private readonly programs: ProgramCheck,
  ) {
    const r = this.renderer;
    r.domElement.setAttribute('aria-label', 'The model of the building; drag to orbit, wheel or pinch to zoom, right-drag to pan');
    r.domElement.setAttribute('role', 'img');
    r.domElement.dataset['testid'] = 'canvas';
    container.appendChild(r.domElement);

    this.env = createEnvironment(r, this.scene, model.bounds, model.casterBounds, new LightField(uniforms, model.light));
    this.gaze = new Gaze(this.env.field.reader);
    this.street = model.showAvenue ? new Avenue(cut, model.grown) : null;
    if (this.street) this.scene.add(this.street);
    this.contacts?.under(this.env.clearSky);
    this.paving = this.contacts && model.fountains ? new PavingLight(this.scene) : null;
    this.floors = this.contacts && model.fountains ? new FloorMirror(this.scene, this.env.field.reader) : null;
    this.across = this.contacts && this.street ? new AvenueMirror(this.scene) : null;
    this.plaza = this.contacts && model.showAvenue ? new PlazaRound(this.scene) : null;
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
    const { clientWidth, clientHeight } = this.container;
    const ratio = pixelRatio(window.devicePixelRatio, clientWidth * clientHeight);
    if (ratio !== this.renderer.getPixelRatio()) this.renderer.setPixelRatio(ratio);
    const { width, height } = resizeViewport(this.renderer, this.container, true);
    this.rig.resize(width, height);
  }

  /** Sections and floors use the same linear programs as the uncut room. Only the
   * direct fallback needs programs with their own fog and tone mapping. */
  prepareCanvas(): void {
    const { width, height } = this.renderer.domElement;
    if (this.contacts && width * height <= MAX_PIXELS) return;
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

  /** Every shadow map is drawn again with the next frame; call after the model or the cut changed. */
  markShadowsDirty(): void {
    this.env.shadows.changed();
  }

  /** The moving things' shadows are drawn again with the next frame; call after a door, a visitor or a car moved. */
  markMoved(): void {
    this.env.shadows.moved();
  }

  /**
   * The eye looks from where the camera stands for `seconds` of the page's time, and settles at once when `jump` says so or the camera was put somewhere else
   * rather than carried there. `stirred` says a door it may look through moved. Returns whether its exposure changed enough to draw again.
   */
  look(seconds: number, jump = false, stirred = false): boolean {
    const { camera } = this.rig;
    const put = jump || camera.position.distanceTo(this.lookedFrom) > CARRIED;
    const { field } = this.env;
    field.openedUp(this.cut.enabled);
    // A building cut open is looked at from outside it, in daylight.
    const light = this.cut.enabled ? field.outside : this.gaze.light(camera.position, camera.quaternion, this.meets, seconds, put || this.lookedInCut, stirred);
    this.lookedFrom.copy(camera.position);
    this.lookedInCut = this.cut.enabled;
    this.eye.look(light, seconds, put, this.cut.enabled ? undefined : this.gaze.tint);
    const { stops, white } = this.eye;
    const changed = Math.abs(stops - this.drawnStops) > 0.004 || white.some((v, c) => Math.abs(v / (this.drawnWhite[c] ?? 1) - 1) > 0.002);
    if (changed) {
      this.drawnStops = stops;
      this.drawnWhite = white;
    }
    return changed;
  }

  /** Moves the avenue's leaves, jets and cars to `seconds` on the museum's clock. */
  animate(seconds: number): 'none' | 'seen' {
    return this.street?.animate(seconds) === true ? 'seen' : 'none';
  }

  /** Draws a frame. Says whether the next would look different by itself, since the glass of the front has only now something to mirror. */
  render(blends: readonly DetailBlend[] = []): boolean {
    const { renderer, scene, rig } = this;
    rig.updateClipping();
    // The reflections come first, as plain light (./light/frame-shader.ts).
    renderer.toneMappingExposure = 0;
    if (!this.cut.enabled) this.env.shadows.follow(rig.camera.position, rig.camera.getWorldDirection(this.toward));
    this.street?.update(rig.camera.position, this.cut.enabled);
    this.paving?.clear();
    this.floors?.clear();
    this.water?.reflect(renderer, rig.camera);
    if (!this.cut.enabled) {
      this.paving?.reflect(renderer, rig.camera);
      this.floors?.reflect(renderer, rig.camera, this.env.shadows.needsBuilding);
      this.plaza?.take(renderer, rig.camera);
    }
    renderer.toneMappingExposure = this.eye.exposure;
    if (this.contacts) {
      this.contacts.exposure.value = this.eye.exposure;
      this.contacts.white.value.fromArray(this.eye.white);
    }
    const caps = this.contacts && this.cut.enabled ? this.capPass.scene : undefined;
    if (caps) {
      scene.updateMatrixWorld();
      this.capPass.update(this.cut.height, this.cut.capMask);
    }
    if (!this.contacts?.render(renderer, scene, rig.camera, blends, caps)) {
      renderer.render(scene, rig.camera);
      if (this.cut.enabled) this.renderCap();
    }
    this.programs.frame();
    return !this.cut.enabled && this.across?.take(renderer, rig.camera.position, this.env.skyWhole()) === true;
  }

  /** Renders `frames` frames as a walk does, each with the moving things' shadows and a GPU sync, and returns the mean milliseconds per frame. Changes no model state. */
  benchmark(frames: number): number {
    const gl = this.renderer.getContext();
    const pixel = new Uint8Array(4);
    this.render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const start = performance.now();
    for (let i = 0; i < frames; i += 1) {
      this.markMoved();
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
