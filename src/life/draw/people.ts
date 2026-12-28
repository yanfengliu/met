/** Everyone in two batches, one for hair and one for the rest: a mesh for each part and distance, a row of bones and a row of colours for each person. */
import { BatchedMesh, BufferAttribute, BufferGeometry, DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, NearestFilter, RGBAFormat, UnsignedByteType } from 'three';
import type { Camera, Material, Object3D, Scene } from 'three';
import { SHEET_H, SHEET_W } from './atlas.js';
import type { Picture } from './atlas.js';
import { LOOK } from '../cast/guise.js';
import { HIDDEN } from './level.js';
import { LIVE, PARTS, ROW, visitorDepth, visitorMaterial } from './material.js';
import type { Tables } from './material.js';
import type { Mesh } from './mesh.js';

function table(width: number, height: number): DataTexture {
  const t = new DataTexture(new Float32Array(width * height * 4), width, height, RGBAFormat, FloatType);
  t.minFilter = t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** A stack of `depth` pictures, all empty. */
function stack(depth: number): DataArrayTexture {
  const t = new DataArrayTexture(new Uint8Array(SHEET_W * SHEET_H * 4 * depth), SHEET_W, SHEET_H, depth);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}

/**
 * A stack on its way to the graphics card, a few pictures with each frame that draws: all at once would hold one up. Nothing of it stays behind.
 *
 * No setting of the texture may change on the way: three.js looks a texture up by its settings, and a changed one gets an empty texture of its own that only the pictures still to come reach.
 */
class Pictures {
  readonly stack: DataArrayTexture;
  private sent = 0;

  /** `to`: what the materials read, from the first picture on. */
  constructor(private readonly list: (Uint8Array | undefined)[], private readonly to: { value: DataArrayTexture }) {
    this.stack = stack(Math.max(1, list.length));
  }

  /** Sends up to `most` more; true when all are on the card. */
  send(most: number): boolean {
    const { list, stack: t } = this, from = this.sent, to = this.sent = Math.min(list.length, from + most), image = t.image as { data: Uint8Array | null };
    if (from >= list.length) return true;
    this.to.value = t;
    for (let i = from; i < to; i++) {
      image.data?.set(list[i] ?? [], i * SHEET_W * SHEET_H * 4);
      list[i] = undefined;
      t.addLayerUpdate(i);
    }
    if (to === list.length) t.onUpdate = () => { image.data = null; };
    t.needsUpdate = true;
    return false;
  }
}

/** A batch that can show one choice of meshes to the eye and another to the sun. */
class Batch extends BatchedMesh {
  /** The sun's camera for a shadow, or the viewing camera and the target height for a picture. */
  before?: (sun: Camera | undefined, view?: Camera, height?: number) => void;

  override onBeforeRender(...all: Parameters<BatchedMesh['onBeforeRender']>): void {
    // The batch calls this itself for a shadow map, and then has no scene to give.
    if ((all[1] as Scene | null) !== null) this.before?.(undefined, all[2], all[0].getRenderTarget()?.height);
    super.onBeforeRender(...all);
  }

  override onBeforeShadow(...all: Parameters<BatchedMesh['onBeforeShadow']>): void {
    this.before?.(all[3]);
    super.onBeforeShadow(...all);
  }
}

/** The materials everyone is drawn with. They outlive any crowd, so that their programs can be linked before there is one to draw. */
export class Cloths {
  readonly tables = { bones: { value: table(ROW / 4, 1) }, looks: { value: table(LOOK, 1) }, facing: { value: stack(1) }, tint: { value: stack(1) }, tick: { value: 0 } } satisfies Tables;
  readonly body = visitorMaterial(this.tables, false);
  readonly bodyDepth = visitorDepth(this.tables, false);
  readonly hair = visitorMaterial(this.tables, true);
  readonly hairDepth = visitorDepth(this.tables, true);

  constructor() {
    this.tables.facing.value.needsUpdate = this.tables.tint.value.needsUpdate = true;
  }

  /** Batches of nothing in each of the four materials, to link their programs with. */
  samples(): Object3D[] {
    return [this.body, this.bodyDepth, this.hair, this.hairDepth].map((material) => {
      const mesh = new Batch(1, 3, 3, material);
      mesh.receiveShadow = true;
      mesh.addInstance(mesh.addGeometry(geometryOf({
        position: new Float32Array(9), normal: new Int16Array(12), bone: new Uint8Array(12), weight: new Uint8Array(12), chart: new Uint16Array(6), kind: new Uint8Array(12), index: new Uint32Array([0, 1, 2]),
      })));
      return mesh;
    });
  }
}

function geometryOf(m: Mesh): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.position, 3));
  g.setAttribute('normal', new BufferAttribute(m.normal, 4, true));
  g.setAttribute('aBone', new BufferAttribute(m.bone, 4));
  g.setAttribute('aShare', new BufferAttribute(m.weight, 4, true));
  g.setAttribute('aChart', new BufferAttribute(m.chart, 2, true));
  g.setAttribute('aKind', new BufferAttribute(m.kind, 4));
  g.setIndex(new BufferAttribute(m.index, 1));
  return g;
}

/** One part awaiting its place in a batch. */
interface Pending { readonly size: number; readonly add: () => void }

/** One of the two batches: `each` instances for a person, all hidden at first. */
function batch(count: number, each: number, meshes: readonly (Mesh | undefined)[], surface: Material, depth: Material, name: string, pending?: Pending[]): { mesh: Batch; geometry: number[]; instances: number[] } {
  const own = meshes.filter((m) => m !== undefined), vertices = own.reduce((n, m) => n + m.position.length / 3, 0), indices = own.reduce((n, m) => n + m.index.length, 0);
  const mesh = new Batch(count * each, Math.max(3, vertices), Math.max(3, indices), surface), still = new Matrix4();
  mesh.customDepthMaterial = depth;
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = mesh.perObjectFrustumCulled = mesh.sortObjects = false;
  const geometry = Array<number>(meshes.length).fill(-1), instances: number[] = [];
  const schedule = (size: number, add: () => void): void => {
    if (pending) pending.push({ size, add });
    else add();
  };
  meshes.forEach((part, slot) => {
    if (part) schedule(1 + part.position.length + part.index.length, () => { geometry[slot] = mesh.addGeometry(geometryOf(part)); });
  });
  // Keep the matrix writes with the batch they belong to, after copying all its geometry.
  schedule(1 + 16 * count * each, () => {
    const first = geometry.find((g) => g >= 0);
    if (first === undefined) return;
    for (let i = 0; i < count * each; i++) {
      const id = mesh.addInstance(first);
      instances.push(id);
      mesh.setMatrixAt(id, still);
      mesh.setVisibleAt(id, false);
    }
  });
  return { mesh, geometry, instances };
}

export class People {
  readonly body: Batch;
  readonly hair: Batch;
  /** A row of `ROW` numbers and one of `LOOK` texels for each person. */
  readonly bones: Float32Array;
  readonly looks: Float32Array;
  private readonly bonesTable: DataTexture;
  private readonly pictures: readonly Pictures[];
  /** For every mesh, its place in either batch: -1 in the one it is not in. */
  private readonly inBody: readonly number[];
  private readonly inHair: readonly number[];
  private readonly bodies: readonly number[];
  private readonly heads: readonly number[];
  private readonly pending: Pending[] = [];
  private readonly portion: number;

  /** `hairy[i]`: mesh `i` is somebody's hair. A person has one such part at most. */
  constructor(readonly count: number, meshes: readonly Mesh[], hairy: readonly boolean[], layers: readonly Picture[], cloths = new Cloths(), uploads = 0) {
    this.bonesTable = table(ROW / 4, count);
    const looks = table(LOOK, count);
    this.bones = this.bonesTable.image.data as Float32Array;
    this.looks = looks.image.data as Float32Array;
    for (let i = 0; i < count; i++) this.bones[i * ROW + LIVE * 4 + 3] = 1;
    const { tables } = cloths;
    this.pictures = [new Pictures(layers.map((p) => p.facing), tables.facing), new Pictures(layers.map((p) => p.tint), tables.tint)];
    tables.bones.value = this.bonesTable;
    // Everyone's colours are written before the first draw and never change after it.
    tables.looks.value = looks;
    const pending = uploads > 0 ? this.pending : undefined;
    ({ mesh: this.body, geometry: this.inBody, instances: this.bodies } = batch(count, PARTS, meshes.map((m, i) => (hairy[i] === true ? undefined : m)), cloths.body, cloths.bodyDepth, 'visitors', pending));
    ({ mesh: this.hair, geometry: this.inHair, instances: this.heads } = batch(count, 1, meshes.map((m, i) => (hairy[i] === true ? m : undefined)), cloths.hair, cloths.hairDepth, 'visitors-hair', pending));
    // The existing picture uploads determine how many frames there are to copy vertices and offset indices.
    this.portion = Math.ceil(this.pending.reduce((n, p) => n + p.size, 0) / Math.max(1, uploads));
    this.pending.reverse();
  }

  /** Make at least a frame's share, in the original order. The batches stay off the card until complete. */
  fit(): boolean {
    for (let left = this.portion; left > 0;) {
      const part = this.pending.pop();
      if (!part) break;
      part.add();
      left -= part.size;
    }
    return this.pending.length === 0;
  }

  /** Sends up to `most` more pictures to the graphics card with the next frame drawn, or all of them; true when there are none left. */
  send(most = Infinity, upload?: (picture: DataArrayTexture) => void): boolean {
    let none = true;
    for (const p of this.pictures) {
      if (p.send(most)) continue;
      upload?.(p.stack);
      none = false;
      if (most < Infinity) break;
    }
    return none;
  }

  /** Hair has one slot of its own. Count only the other parts against this person's body slots. */
  show(person: number, parts: readonly number[], level: number): void {
    let used = 0;
    for (const part of parts) {
      const mesh = part * 3 + Math.max(0, level), hair = this.inHair[mesh] ?? -1;
      if (hair < 0 && used >= PARTS) throw new RangeError('Too many parts for visitor ' + String(person));
      const batch = hair >= 0 ? this.hair : this.body;
      const id = hair >= 0 ? this.heads[person] : this.bodies[person * PARTS + used++];
      if (id === undefined) throw new RangeError('Missing slot for visitor ' + String(person));
      batch.setVisibleAt(id, level !== HIDDEN);
      if (level !== HIDDEN) batch.setGeometryIdAt(id, hair >= 0 ? hair : (this.inBody[mesh] ?? 0));
    }
  }

  update(): void {
    this.bonesTable.needsUpdate = true;
  }
}
