/**
 * The model's shader programs, asked for while the model is still being built. The driver links programs on threads of its own and needs about two seconds for the
 * whole museum's; asked for at the first frame, that was two seconds of standing still. What three.js writes a program from is known sooner: the material, whether
 * its batch has colours of its own, how many maps the sun has, how large the reflection maps are, and the cut's plane. So each step's materials are compiled as
 * the step is collected, on stand-ins in a stage lit as the page's scene will be, and the first frame finds its programs there: three.js keeps one program for
 * equal parameters. Nothing here is drawn, and a program this misses is linked at the first frame as all were before, so it changes how long the page takes and
 * never what it shows (tests/e2e/links.spec.ts counts what it misses). What the page's first picture does not show may wait until it is drawn (./arrivals.ts).
 */
import {
  CubeUVReflectionMapping, DirectionalLight, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, MeshDepthMaterial, PerspectiveCamera, Scene, Texture, WebGLRenderTarget,
} from 'three';
import type { Material, Object3D, WebGLRenderer } from 'three';

import { castsShadow } from '../build/batch.js';
import { foldMaterial } from '../build/detail.js';
import type { CollectedPiece } from '../build/kit.js';
import { kindOf } from './arrivals.js';
import type { Links } from './arrivals.js';
import { castShadows } from './light/glazing.js';
import { SUN_MAPS } from './light/sun-shadows.js';
import { cutBySection } from './section-cut.js';
import type { SectionCut } from './section-cut.js';

/** The page's reflection maps as PMREMGenerator lays them out for faces of 256 texels; their size is written into every program that reads one. */
const REFLECTIONS = { width: 768, height: 1024 } as const;

/** What `EarlyLinks` reads of a piece. */
export type Drawn = Pick<CollectedPiece, 'geometry' | 'material' | 'colour' | 'detail' | 'tag'>;

/** What three.js keeps of a program; its types leave out `isReady`. */
interface Program { isReady(): boolean }

/** Milliseconds between two looks at how far the driver is. */
const LOOKS = 25;

export class EarlyLinks implements Links {
  private readonly stage = new Scene();
  private readonly camera = new PerspectiveCamera();
  /** The room is drawn into a linear target (./contact-shading.ts), and so are the sun's maps. */
  private readonly target = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly sent = new Set<string>();
  /** The stand-ins of the kinds of batch that wait, and the programs of those asked for. */
  private readonly kept = new Map<string, InstancedMesh>();
  private readonly asked = new Map<string, readonly Program[]>();

  constructor(private readonly renderer: WebGLRenderer, private readonly cut: SectionCut) {
    for (let i = 0; i < SUN_MAPS; i += 1) {
      const light = new DirectionalLight();
      light.castShadow = true;
      this.stage.add(light);
    }
    const reflections = new Texture(REFLECTIONS as unknown as HTMLImageElement);
    reflections.mapping = CubeUVReflectionMapping;
    this.stage.environment = reflections;
  }

  /**
   * Asks for the programs that draw `pieces`, one step's, batched as src/build/batch.ts will batch them, and their shadows. Those that `waits` names are kept for
   * `ask`, but never their shadows', the landscape's or a door's, whose layer masks have owners of their own (./floor-view.ts, ./doors.ts).
   */
  take(pieces: Iterable<Drawn>, waits?: (piece: Drawn) => boolean): void {
    const batches = new Group();
    for (const piece of pieces) {
      const { geometry, material, colour, detail, tag } = piece;
      const coloured = colour !== null;
      // The timeline will make it fold (src/build/timeline.ts), which is another program.
      if (detail !== null) foldMaterial(material);
      const kind = kindOf(material, coloured);
      const later = waits !== undefined && cutBySection(material) && tag?.kind !== 'door' && waits(piece);
      if (!later && this.kept.has(kind)) this.ask(kind);
      if (!this.first(kind)) continue;
      this.cut.attach([material]);
      const mesh = new InstancedMesh(geometry, material, 1);
      if (coloured) mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(3), 3);
      mesh.castShadow = castsShadow(material);
      castShadows([mesh]);
      if (later) this.kept.set(kind, mesh);
      else batches.add(mesh);
      const depth = this.depth(mesh, material, coloured);
      if (depth === null) continue;
      const shadow = new InstancedMesh(geometry, depth, 1);
      shadow.instanceColor = mesh.instanceColor;
      batches.add(shadow);
    }
    if (batches.children.length > 0) this.link(batches);
  }

  /** Asks for the programs that draw `object`, as it is: what the page adds to the model. Its materials are not to be disposed of before the real ones are drawn. */
  link(object: Object3D): void {
    const { renderer } = this;
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    try {
      renderer.compile(object, this.camera, this.stage);
      // The driver starts when it has the orders, not when the page comes to rest.
      renderer.getContext().flush();
    } finally {
      renderer.setRenderTarget(target);
    }
  }

  waits(kind: string): boolean {
    return this.kept.has(kind);
  }

  ask(kind: string): void {
    const mesh = this.kept.get(kind);
    if (mesh === undefined) return;
    this.kept.delete(kind);
    const { info, properties } = this.renderer;
    const before = info.programs?.length ?? 0;
    this.link(mesh);
    // Those made for it, and the one it shares with others.
    const { currentProgram } = properties.get(mesh.material) as { readonly currentProgram?: Program };
    const made = ((info.programs ?? []) as unknown as Program[]).slice(before);
    this.asked.set(kind, currentProgram === undefined ? made : [...made, currentProgram]);
  }

  has(kind: string): boolean {
    return this.asked.get(kind)?.every((program) => program.isReady()) ?? false;
  }

  /** Resolves when the driver has every program asked for by now, and tells how large a share it has meanwhile. A page that drew at once would stand still for them. */
  async linked(tell: (share: number) => void): Promise<void> {
    const all = [...(this.renderer.info.programs ?? [])] as unknown as Program[];
    for (let left = all; ;) {
      left = left.filter((program) => !program.isReady());
      if (left.length === 0) return;
      tell(1 - left.length / all.length);
      await new Promise((resolve) => { setTimeout(resolve, LOOKS); });
    }
  }

  /** The model is built, and the first picture has all it needs. */
  close(): void {
    this.sent.clear();
  }

  /** The depth material three.js will draw `mesh`'s shadow in, set as its WebGLShadowMap sets it, or null when there is no shadow or its program is asked for. */
  private depth(mesh: InstancedMesh, material: Material, coloured: boolean): Material | null {
    if (!mesh.castShadow) return null;
    const own = mesh.customDepthMaterial as MeshDepthMaterial | undefined;
    const { map = null, alphaMap = null } = material as { map?: Texture | null; alphaMap?: Texture | null };
    // WebGLShadowMap gives alpha-to-coverage materials (the boxed pedestals) a fixed cutoff in the depth pass.
    const alphaTest = material.alphaToCoverage ? 0.5 : material.alphaTest;
    const has = [coloured, material.clippingPlanes !== null, map !== null, alphaMap !== null, alphaTest > 0];
    if (!this.first(`depth ${own?.name ?? ''} ${has.join()}`)) return null;
    // Never disposed: three.js drops a program with the last material disposed of that has it.
    const depth = own ?? new MeshDepthMaterial();
    depth.side = DoubleSide;
    depth.alphaTest = alphaTest;
    depth.map = map;
    depth.alphaMap = alphaMap;
    depth.clipShadows = material.clipShadows;
    depth.clippingPlanes = material.clippingPlanes;
    return depth;
  }

  private first(key: string): boolean {
    if (this.sent.has(key)) return false;
    this.sent.add(key);
    return true;
  }
}
